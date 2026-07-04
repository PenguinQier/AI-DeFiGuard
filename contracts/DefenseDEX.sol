// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {SimpleDEX} from "./SimpleDEX.sol";

/**
 * @title DefenseDEX — SimpleDEX with informative slippage protection.
 * @notice Subclasses SimpleDEX and adds:
 *           - buyTokenProtected(minTokenOut)  reverts with rich error
 *           - isTradeSafe(ethAmount, minTokenOut) read-only pre-check
 *
 *         The base `buyToken` already enforces minTokenOut, but it reverts
 *         with a parameter-less SlippageExceeded(). The new entry point
 *         reverts with ProtectionTriggered(user, expected, actual) so the
 *         frontend can decode and display all three values.
 */
contract DefenseDEX is SimpleDEX {
    /// @notice Custom error carrying victim address + expected + actual amounts.
    /// @dev    Used in place of an event because emit is rolled back on revert,
    ///         which would hide the data from the frontend.
    error ProtectionTriggered(address user, uint256 expected, uint256 actual);

    constructor(address tokenAddress) SimpleDEX(tokenAddress) {}

    /// @notice Buy tokens with ETH, reverting with rich data if slippage > minTokenOut.
    function buyTokenProtected(uint256 minTokenOut)
        external
        payable
        returns (uint256 tokenOut)
    {
        if (msg.value == 0) revert ZeroAmount();
        if (ethReserve == 0 || tokenReserve == 0) revert InsufficientLiquidity();

        tokenOut = _getAmountOut(msg.value, ethReserve, tokenReserve);
        if (tokenOut < minTokenOut) {
            revert ProtectionTriggered(msg.sender, minTokenOut, tokenOut);
        }
        if (tokenOut >= tokenReserve) revert InsufficientLiquidity();

        ethReserve += msg.value;
        tokenReserve -= tokenOut;

        bool ok = token.transfer(msg.sender, tokenOut);
        if (!ok) revert TransferFailed();
        emit TokenBought(msg.sender, msg.value, tokenOut);
    }

    /// @notice Pure pre-check for the frontend. Returns whether a buy with
    ///         (ethAmount, minTokenOut) would currently succeed.
    function isTradeSafe(uint256 ethAmount, uint256 minTokenOut)
        external
        view
        returns (bool safe, uint256 expectedOut)
    {
        if (ethAmount == 0 || ethReserve == 0 || tokenReserve == 0) {
            return (false, 0);
        }
        expectedOut = _getAmountOut(ethAmount, ethReserve, tokenReserve);
        safe = expectedOut >= minTokenOut && expectedOut < tokenReserve;
    }
}
