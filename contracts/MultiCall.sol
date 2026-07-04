// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title MultiCall — 用于模拟 MEV 捆绑包的原子批量执行器
 * @notice 攻击者的机器人将“抢跑买入 + 受害者交易 + 尾跑卖出”捆绑成一个原子批次。
 *         如果任何一个子调用失败，整个批次都会回滚 —— 这等同于 Flashbots 捆绑包的链上原子性。
 *
 *         我们接受 Call[]（目标地址、金额、数据）元组，而不是单纯的 bytes[]。
 *         单纯的 bytes[] 无法编码目标地址，这会导致每个子调用都必须是对本合约的 delegatecall
 *         —— 而这不是 MEV 捆绑包的工作方式。为了完整性，我们保留了一个 `multiCallRaw(bytes[])`
 *         重载函数，它会对自身进行 delegatecall。
 */
contract MultiCall {
    // 调用结构体：定义单个子调用的完整信息
    struct Call {
        address target;   // 调用的目标合约地址
        uint256 value;    // 要发送的 ETH 金额（单位：wei）
        bytes data;       // 调用的 calldata（函数选择器 + 参数）
    }

    // 单个子调用执行完成时触发的事件
    event CallExecuted(uint256 indexed index, address indexed target, uint256 value, bytes returnData);
    // 整个批次执行完成时触发的事件
    event BatchExecuted(address indexed caller, uint256 callsCount, uint256 totalValue);

    // 子调用失败时的自定义错误
    error CallFailed(uint256 index, bytes returnData);
    // 发送的 ETH 与所有子调用的 value 总和不匹配时的自定义错误
    error MismatchedValue(uint256 sent, uint256 required);

    /// @notice 原子性地执行一批子调用。将 msg.value 分配到各个子调用中。
    /// @dev    所有 `calls[i].value` 的总和必须等于 msg.value，以避免 ETH 被卡在合约中。
    function multiCall(Call[] calldata calls) external payable returns (bytes[] memory results) {
        // 第一步：计算所有子调用的 value 总和
        uint256 totalValue;
        for (uint256 i = 0; i < calls.length; i++) {
            totalValue += calls[i].value;
        }
        // 验证：发送的 ETH 必须等于所有子调用的 value 总和
        if (totalValue != msg.value) revert MismatchedValue(msg.value, totalValue);

        // 第二步：初始化返回结果数组
        results = new bytes[](calls.length);

        // 第三步：依次执行每个子调用
        for (uint256 i = 0; i < calls.length; i++) {
            // 使用 low-level call 执行子调用，同时发送指定数量的 ETH
            (bool ok, bytes memory ret) = calls[i].target.call{value: calls[i].value}(calls[i].data);
            // 如果子调用失败，立即回滚整个批次
            if (!ok) revert CallFailed(i, ret);
            // 保存返回数据
            results[i] = ret;
            // 触发子调用事件
            emit CallExecuted(i, calls[i].target, calls[i].value, ret);
        }
        // 触发批次执行完成事件
        emit BatchExecuted(msg.sender, calls.length, totalValue);
    }

    /// @notice 原始规范变体：只接受 bytes[]，对自身进行 delegatecall。
    /// @dev    为完整性而提供，MEV 模拟器不使用此函数。
    function multiCallRaw(bytes[] calldata calls) external returns (bytes[] memory results) {
        results = new bytes[](calls.length);
        for (uint256 i = 0; i < calls.length; i++) {
            // 对自身进行 delegatecall，这意味着被调用的函数必须是本合约内的函数
            (bool ok, bytes memory ret) = address(this).delegatecall(calls[i]);
            if (!ok) revert CallFailed(i, ret);
            results[i] = ret;
            emit CallExecuted(i, address(this), 0, ret);
        }
        emit BatchExecuted(msg.sender, calls.length, 0);
    }

    // 接收 ETH 的回退函数，允许合约接收纯 ETH 转账
    receive() external payable {}
}