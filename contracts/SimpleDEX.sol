// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title SimpleDEX — minimal ETH<->Token constant-product AMM.
 * @notice Educational only. No LP tokens, no fees, no slippage protection
 *         beyond the user-supplied min-out. Designed to be MEV-attackable
 *         so AI-DeFiGuard can demonstrate sandwich / front-running.
 */
contract SimpleDEX {
    IERC20 public immutable token;
    address public immutable owner;

    //这里 x = ethReserve，y = tokenReserve，AMM 的核心思想是池子乘积 x * y = k 尽量保持不变。
    //用户买 Token 时，往池子里放入 ETH，ETH 储备增加；为了维持乘积关系，Token 储备减少，减少的部分就是用户得到的 tokenOut。
    uint256 public ethReserve;
    uint256 public tokenReserve;

    event LiquidityAdded(address indexed provider, uint256 ethIn, uint256 tokenIn);
    event TokenBought(address indexed buyer, uint256 ethIn, uint256 tokenOut);
    event TokenSold(address indexed seller, uint256 tokenIn, uint256 ethOut);

    error NotOwner();
    error ZeroAmount();
    error InsufficientLiquidity();
    error SlippageExceeded();
    error TransferFailed();

    constructor(address tokenAddress) {
        require(tokenAddress != address(0), "token=0");
        token = IERC20(tokenAddress);
        owner = msg.sender;
    }

    /// @notice Owner adds ETH and token liquidity. Can be called repeatedly.
    function addLiquidity(uint256 tokenAmount) external payable {
        if (msg.sender != owner) revert NotOwner();
        if (msg.value == 0 || tokenAmount == 0) revert ZeroAmount();

        bool ok = token.transferFrom(msg.sender, address(this), tokenAmount);
        if (!ok) revert TransferFailed();

        ethReserve += msg.value;
        tokenReserve += tokenAmount;
        emit LiquidityAdded(msg.sender, msg.value, tokenAmount);
    }

    /// @notice Buy `token` with ETH. `minTokenOut` is user-side slippage protection.
    function buyToken(uint256 minTokenOut) external payable returns (uint256 tokenOut) {
        if (msg.value == 0) revert ZeroAmount();
        if (ethReserve == 0 || tokenReserve == 0) revert InsufficientLiquidity();

        //买入
        tokenOut = _getAmountOut(msg.value, ethReserve, tokenReserve);
        //如果实际输出的代币数量 小于 用户设定的最小可接受输出数量
        //直接回滚交易，抛出滑点超限错误
        if (tokenOut < minTokenOut) revert SlippageExceeded();
        if (tokenOut >= tokenReserve) revert InsufficientLiquidity();

        //买完后更新储备量
        ethReserve += msg.value;
        tokenReserve -= tokenOut;

        bool ok = token.transfer(msg.sender, tokenOut);
        if (!ok) revert TransferFailed();
        emit TokenBought(msg.sender, msg.value, tokenOut);
    }

    /// @notice Sell `tokenAmount` for ETH. `minEthOut` is user-side slippage protection.
    function sellToken(uint256 tokenAmount, uint256 minEthOut) external returns (uint256 ethOut) {
        if (tokenAmount == 0) revert ZeroAmount();
        if (ethReserve == 0 || tokenReserve == 0) revert InsufficientLiquidity();

        ethOut = _getAmountOut(tokenAmount, tokenReserve, ethReserve);
        if (ethOut < minEthOut) revert SlippageExceeded();
        if (ethOut >= ethReserve) revert InsufficientLiquidity();

        bool ok = token.transferFrom(msg.sender, address(this), tokenAmount);
        if (!ok) revert TransferFailed();

        tokenReserve += tokenAmount;
        ethReserve -= ethOut;

        (bool sent, ) = msg.sender.call{value: ethOut}("");
        if (!sent) revert TransferFailed();
        emit TokenSold(msg.sender, tokenAmount, ethOut);
    }

    /// @notice Spot price = how many wei one whole token (1e18 units) costs right now.
    function getPrice() external view returns (uint256 priceWeiPerToken) {
        if (tokenReserve == 0) revert InsufficientLiquidity();
        priceWeiPerToken = (ethReserve * 1e18) / tokenReserve;
    }

    function getReserves() external view returns (uint256 _ethReserve, uint256 _tokenReserve) {
        return (ethReserve, tokenReserve);
    }

    /// @dev Constant-product formula without fees: out = (in * outRes) / (inRes + in).
    function _getAmountOut(
        uint256 amountIn,
        uint256 reserveIn,
        uint256 reserveOut
    ) internal pure returns (uint256) {
        //公式
        return (amountIn * reserveOut) / (reserveIn + amountIn);
    }

    receive() external payable {
        revert("use buyToken");
    }
}
