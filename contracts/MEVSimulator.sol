// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SimpleDEX} from "./SimpleDEX.sol";

/**
 * @title MEVSimulator — sandwich attack orchestrator for AI-DeFiGuard.
 * @notice Runs a full sandwich in a single transaction so the frontend can call
 *         simulateAttack() once and receive a structured AttackReport.
 *
 *         Caller responsibilities BEFORE invoking simulateAttack:
 *           1. token.approve(simulator, attackerEthIn * 2)  // worst-case
 *              actually the simulator only sells the tokens it just bought,
 *              so no pre-approval from the attacker is needed.
 *
 *         The simulator becomes the on-chain "attacker" account. ETH is sent
 *         in via msg.value = attackerEthIn + victimEthIn. Tokens received by
 *         the victim are forwarded to the `victim` address; the attacker's
 *         net ETH proceeds are forwarded to msg.sender at the end.
 *
 *         Simplification vs real MEV: the three swaps happen in one tx instead
 *         of three independent tx (no real mempool). The math is identical
 *         because no other state mutations interleave.
 */
contract MEVSimulator {
    SimpleDEX public immutable dex;
    IERC20 public immutable token;

    struct AttackReport {
        // Pool prices at four checkpoints (wei per 1e18 token).
        uint256 priceBefore;
        uint256 priceAfterFrontrun;
        uint256 priceAfterVictim;
        uint256 priceAfterBackrun;
        // Attacker leg.
        uint256 attackerEthIn;
        uint256 attackerTokensBought;
        uint256 attackerEthOut;
        int256  attackerProfitWei;            // can be negative if pool too thin
        // Victim leg.
        uint256 victimEthIn;
        uint256 victimTokensReceived;
        uint256 victimTokensExpected;         // would-have-received without front-run
        uint256 victimLossTokens;             // expected - received (clamped >= 0)
        // Aggregate.
        uint256 priceImpactBps;               // (priceAfterVictim - priceBefore)*10_000 / priceBefore
    }

    struct StepExperiment {
        address attacker;
        address victim;
        uint256 priceBefore;
        uint256 priceAfterFrontrun;
        uint256 priceAfterVictim;
        uint256 priceAfterBackrun;
        uint256 attackerEthIn;
        uint256 attackerTokensBought;
        uint256 attackerEthOut;
        int256 attackerProfitWei;
        uint256 victimEthIn;
        uint256 victimTokensReceived;
        uint256 victimTokensExpected;
        uint256 victimLossTokens;
        uint256 priceImpactBps;
        uint8 step;
        bool active;
    }

    mapping(address => StepExperiment) public experiments;

    event AttackSimulated(
        address indexed attacker,
        address indexed victim,
        int256 attackerProfitWei,
        uint256 victimLossTokens,
        uint256 priceImpactBps
    );
    event StepExperimentReset(address indexed attacker);
    event Step1Initialized(address indexed attacker, address indexed victim, uint256 priceBefore);
    event Step2FrontRun(address indexed attacker, uint256 ethIn, uint256 tokenOut, uint256 priceAfter);
    event Step3VictimBuy(address indexed attacker, address indexed victim, uint256 ethIn, uint256 tokenOut, uint256 priceAfter);
    event Step4BackRun(address indexed attacker, uint256 tokenIn, uint256 ethOut, int256 profitWei);
    event Step5ReportGenerated(address indexed attacker, address indexed victim, int256 profitWei, uint256 victimLossTokens, uint256 priceImpactBps);

    error ZeroAmount();
    error LengthMismatch();
    error TransferFailed();
    error InvalidStep();

    constructor(address dexAddress) {
        dex = SimpleDEX(payable(dexAddress));
        token = IERC20(SimpleDEX(payable(dexAddress)).token());
    }

    function resetExperiment() external {
        delete experiments[msg.sender];
        emit StepExperimentReset(msg.sender);
    }

    function initializeExperiment(address victim, uint256 attackerEthIn, uint256 victimEthIn)
        external
        returns (StepExperiment memory e)
    {
        if (attackerEthIn == 0 || victimEthIn == 0) revert ZeroAmount();

        (uint256 ethR0, uint256 tokR0) = dex.getReserves();
        e.attacker = msg.sender;
        e.victim = victim;
        e.priceBefore = _spotPrice();
        e.attackerEthIn = attackerEthIn;
        e.victimEthIn = victimEthIn;
        e.victimTokensExpected = _amountOut(victimEthIn, ethR0, tokR0);
        e.step = 1;
        e.active = true;
        experiments[msg.sender] = e;
        emit Step1Initialized(msg.sender, victim, e.priceBefore);
    }

    //前置买入
    function executeFrontRun() external payable returns (uint256 tokenOut, uint256 priceAfter) {
        StepExperiment storage e = experiments[msg.sender];
        if (!e.active || e.step != 1) revert InvalidStep();
        if (msg.value != e.attackerEthIn) revert LengthMismatch();

        //攻击者先买 Token，池子 ETH 增加、Token 减少，所以 Token 价格上涨。
        tokenOut = dex.buyToken{value: e.attackerEthIn}(0);
        priceAfter = _spotPrice();
        e.attackerTokensBought = tokenOut;
        e.priceAfterFrontrun = priceAfter;
        e.step = 2;
        emit Step2FrontRun(msg.sender, e.attackerEthIn, tokenOut, priceAfter);
    }

    function executeVictimBuy() external payable returns (uint256 tokenOut, uint256 priceAfter) {
        StepExperiment storage e = experiments[msg.sender];
        if (!e.active || e.step != 2) revert InvalidStep();
        if (msg.value != e.victimEthIn) revert LengthMismatch();

        //受害者买入。受害者在被抬高后的价格买入，同样的 ETH 得到更少 Token。
        tokenOut = dex.buyToken{value: e.victimEthIn}(0);
        priceAfter = _spotPrice();
        e.victimTokensReceived = tokenOut;
        e.priceAfterVictim = priceAfter;
        e.step = 3;
        if (!token.transfer(e.victim, tokenOut)) revert TransferFailed();
        emit Step3VictimBuy(msg.sender, e.victim, e.victimEthIn, tokenOut, priceAfter);
    }

    function executeBackRun() external returns (uint256 ethOut, int256 profitWei, uint256 priceAfter) {
        StepExperiment storage e = experiments[msg.sender];
        if (!e.active || e.step != 3) revert InvalidStep();

        if (!token.approve(address(dex), e.attackerTokensBought)) revert TransferFailed();
        //后置卖出。攻击者把前面买到的 Token 在高价环境下卖回 ETH，如果 ethOut > attackerEthIn，就获利。
        ethOut = dex.sellToken(e.attackerTokensBought, 0);
        priceAfter = _spotPrice();
        profitWei = int256(ethOut) - int256(e.attackerEthIn);
        e.attackerEthOut = ethOut;
        e.attackerProfitWei = profitWei;
        e.priceAfterBackrun = priceAfter;
        e.step = 4;

        if (ethOut > 0) {
            (bool sent, ) = msg.sender.call{value: ethOut}("");
            if (!sent) revert TransferFailed();
        }
        emit Step4BackRun(msg.sender, e.attackerTokensBought, ethOut, profitWei);
    }

    function generateStepReport() external returns (AttackReport memory r) {
        StepExperiment storage e = experiments[msg.sender];
        if (!e.active || e.step != 4) revert InvalidStep();

        e.victimLossTokens = e.victimTokensExpected > e.victimTokensReceived
            ? e.victimTokensExpected - e.victimTokensReceived
            : 0;
        e.priceImpactBps = e.priceBefore == 0
            ? 0
            : ((e.priceAfterVictim - e.priceBefore) * 10_000) / e.priceBefore;
        e.step = 5;

        r.priceBefore = e.priceBefore;
        r.priceAfterFrontrun = e.priceAfterFrontrun;
        r.priceAfterVictim = e.priceAfterVictim;
        r.priceAfterBackrun = e.priceAfterBackrun;
        r.attackerEthIn = e.attackerEthIn;
        r.attackerTokensBought = e.attackerTokensBought;
        r.attackerEthOut = e.attackerEthOut;
        r.attackerProfitWei = e.attackerProfitWei;
        r.victimEthIn = e.victimEthIn;
        r.victimTokensReceived = e.victimTokensReceived;
        r.victimTokensExpected = e.victimTokensExpected;
        r.victimLossTokens = e.victimLossTokens;
        r.priceImpactBps = e.priceImpactBps;

        emit Step5ReportGenerated(msg.sender, e.victim, e.attackerProfitWei, e.victimLossTokens, e.priceImpactBps);
    }

    function getExperiment(address attacker) external view returns (StepExperiment memory) {
        return experiments[attacker];
    }

    /**
     * @notice Run a full sandwich: front-run buy, victim buy, back-run sell.
     * @param  victim         Address that receives the victim's tokens.
     * @param  attackerEthIn  Attacker's front-run ETH input.
     * @param  victimEthIn    Victim's swap ETH input.
     * @return r              AttackReport snapshot of the whole sequence.
     */
    function simulateAttack(
        address victim,
        uint256 attackerEthIn,
        uint256 victimEthIn
    ) external payable returns (AttackReport memory r) {
        if (attackerEthIn == 0 || victimEthIn == 0) revert ZeroAmount();
        if (msg.value != attackerEthIn + victimEthIn) revert LengthMismatch();

        // ── Step 1: snapshot ──────────────────────────────────────────────
        r.priceBefore = _spotPrice();
        r.attackerEthIn = attackerEthIn;
        r.victimEthIn = victimEthIn;

        // What the victim WOULD receive on a clean pool (no front-run).
        (uint256 ethR0, uint256 tokR0) = dex.getReserves();
        r.victimTokensExpected = (victimEthIn * tokR0) / (ethR0 + victimEthIn);

        // ── Step 2: attacker front-runs ───────────────────────────────────
        r.attackerTokensBought = dex.buyToken{value: attackerEthIn}(0);
        r.priceAfterFrontrun = _spotPrice();

        // ── Step 3: victim buys (we proxy on their behalf) ────────────────
        r.victimTokensReceived = dex.buyToken{value: victimEthIn}(0);
        r.priceAfterVictim = _spotPrice();

        // Forward victim tokens to the victim address.
        if (!token.transfer(victim, r.victimTokensReceived)) revert TransferFailed();

        // ── Step 4: attacker back-runs ────────────────────────────────────
        if (!token.approve(address(dex), r.attackerTokensBought)) revert TransferFailed();
        r.attackerEthOut = dex.sellToken(r.attackerTokensBought, 0);
        r.priceAfterBackrun = _spotPrice();

        // ── Step 5: aggregate metrics ─────────────────────────────────────
        r.attackerProfitWei = int256(r.attackerEthOut) - int256(r.attackerEthIn);
        r.victimLossTokens = r.victimTokensExpected > r.victimTokensReceived
            ? r.victimTokensExpected - r.victimTokensReceived
            : 0;
        r.priceImpactBps = r.priceBefore == 0
            ? 0
            : ((r.priceAfterVictim - r.priceBefore) * 10_000) / r.priceBefore;

        // Forward net ETH back to caller.
        if (r.attackerEthOut > 0) {
            (bool sent, ) = msg.sender.call{value: r.attackerEthOut}("");
            if (!sent) revert TransferFailed();
        }

        emit AttackSimulated(msg.sender, victim, r.attackerProfitWei, r.victimLossTokens, r.priceImpactBps);
    }

    // ── Pure helpers for the frontend (no gas, no state change) ───────────

    /// @notice Predict attacker profit given current reserves + sizes. Pure math.
    function calculateProfit(
        uint256 ethReserve,
        uint256 tokenReserve,
        uint256 attackerEthIn,
        uint256 victimEthIn
    ) external pure returns (int256 profitWei) {
        uint256 attackerTokens = _amountOut(attackerEthIn, ethReserve, tokenReserve);
        uint256 ethR1 = ethReserve + attackerEthIn;
        uint256 tokR1 = tokenReserve - attackerTokens;

        uint256 victimTokens = _amountOut(victimEthIn, ethR1, tokR1);
        uint256 ethR2 = ethR1 + victimEthIn;
        uint256 tokR2 = tokR1 - victimTokens;

        uint256 attackerEthOut = _amountOut(attackerTokens, tokR2, ethR2);
        profitWei = int256(attackerEthOut) - int256(attackerEthIn);
    }

    /// @notice Predict victim's token loss vs the attack-free baseline. Pure math.
    function calculateVictimLoss(
        uint256 ethReserve,
        uint256 tokenReserve,
        uint256 attackerEthIn,
        uint256 victimEthIn
    ) external pure returns (uint256 lossTokens) {
        uint256 expectedClean = _amountOut(victimEthIn, ethReserve, tokenReserve);

        uint256 attackerTokens = _amountOut(attackerEthIn, ethReserve, tokenReserve);
        uint256 ethR1 = ethReserve + attackerEthIn;
        uint256 tokR1 = tokenReserve - attackerTokens;
        uint256 actualWithAttack = _amountOut(victimEthIn, ethR1, tokR1);

        lossTokens = expectedClean > actualWithAttack ? expectedClean - actualWithAttack : 0;
    }

    /// @notice Price impact in basis points seen by the victim. Pure math.
    function calculatePriceImpact(
        uint256 ethReserve,
        uint256 tokenReserve,
        uint256 attackerEthIn,
        uint256 victimEthIn
    ) external pure returns (uint256 bps) {
        if (ethReserve == 0 || tokenReserve == 0) return 0;
        uint256 priceBefore = (ethReserve * 1e18) / tokenReserve;

        uint256 attackerTokens = _amountOut(attackerEthIn, ethReserve, tokenReserve);
        uint256 ethR1 = ethReserve + attackerEthIn;
        uint256 tokR1 = tokenReserve - attackerTokens;

        uint256 victimTokens = _amountOut(victimEthIn, ethR1, tokR1);
        uint256 ethR2 = ethR1 + victimEthIn;
        uint256 tokR2 = tokR1 - victimTokens;

        uint256 priceAfterVictim = tokR2 == 0 ? 0 : (ethR2 * 1e18) / tokR2;
        if (priceAfterVictim <= priceBefore) return 0;
        bps = ((priceAfterVictim - priceBefore) * 10_000) / priceBefore;
    }

    // ── Internals ─────────────────────────────────────────────────────────

    function _spotPrice() internal view returns (uint256) {
        (uint256 e, uint256 t) = dex.getReserves();
        if (t == 0) return 0;
        return (e * 1e18) / t;
    }

    function _amountOut(uint256 amountIn, uint256 reserveIn, uint256 reserveOut)
        internal
        pure
        returns (uint256)
    {
        if (reserveIn == 0 || reserveOut == 0 || amountIn == 0) return 0;
        return (amountIn * reserveOut) / (reserveIn + amountIn);
    }

    receive() external payable {}
}
