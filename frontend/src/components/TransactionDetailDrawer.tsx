import { Descriptions, Drawer, Empty, Tag, Typography } from 'antd';
import { Interface, formatEther, type TransactionReceipt, type TransactionResponse } from 'ethers';
import DefenseDEXAbi from '@/contracts/abi/DefenseDEX.json';
import MEVSimulatorAbi from '@/contracts/abi/MEVSimulator.json';
import MockTokenAbi from '@/contracts/abi/MockToken.json';
import MultiCallAbi from '@/contracts/abi/MultiCall.json';
import SimpleDEXAbi from '@/contracts/abi/SimpleDEX.json';

const { Text } = Typography;

interface TransactionDetailDrawerProps {
  open: boolean;
  transaction: TransactionResponse | null;
  receipt: TransactionReceipt | null;
  confirmations: number | null;
  onClose: () => void;
}

interface DecodedParam {
  name: string;
  type: string;
  value: string;
}

interface DecodedCall {
  contractName: string;
  functionName: string;
  signature: string;
  params: DecodedParam[];
}

const knownInterfaces = [
  { contractName: 'MockToken', iface: new Interface(MockTokenAbi) },
  { contractName: 'SimpleDEX', iface: new Interface(SimpleDEXAbi) },
  { contractName: 'DefenseDEX', iface: new Interface(DefenseDEXAbi) },
  { contractName: 'MultiCall', iface: new Interface(MultiCallAbi) },
  { contractName: 'MEVSimulator', iface: new Interface(MEVSimulatorAbi) },
];

const getStatusTag = (receipt: TransactionReceipt | null) => {
  if (!receipt) return <Tag color="gold">Pending</Tag>;
  if (receipt.status === 1) return <Tag color="green">Success</Tag>;
  if (receipt.status === 0) return <Tag color="red">Failed</Tag>;
  return <Tag color="gold">Pending</Tag>;
};

const formatDecodedValue = (value: unknown): string => {
  if (typeof value === 'bigint') return value.toString();
  if (Array.isArray(value)) return `[${value.map(formatDecodedValue).join(', ')}]`;
  if (value === null || value === undefined) return '--';
  return String(value);
};

const decodeTransactionInput = (transaction: TransactionResponse): DecodedCall | null => {
  if (!transaction.data || transaction.data === '0x') return null;

  for (const { contractName, iface } of knownInterfaces) {
    try {
      const decoded = iface.parseTransaction({
        data: transaction.data,
        value: transaction.value,
      });

      if (!decoded) continue;

      return {
        contractName,
        functionName: decoded.name,
        signature: decoded.signature,
        params: decoded.fragment.inputs.map((input, index) => ({
          name: input.name || `arg${index}`,
          type: input.type,
          value: formatDecodedValue(decoded.args[index]),
        })),
      };
    } catch {
      // Keep trying the next ABI until one matches this transaction selector.
    }
  }

  return null;
};

const TransactionDetailDrawer = ({
  open,
  transaction,
  receipt,
  confirmations,
  onClose,
}: TransactionDetailDrawerProps) => {
  const decodedCall = transaction ? decodeTransactionInput(transaction) : null;

  return (
    <Drawer width={760} title="交易详情" open={open} onClose={onClose}>
      {transaction ? (
        <>
          <Descriptions column={1} size="small" bordered>
            <Descriptions.Item label="Hash">
              <Text code copyable style={{ wordBreak: 'break-all' }}>
                {transaction.hash}
              </Text>
            </Descriptions.Item>
            <Descriptions.Item label="From">{transaction.from}</Descriptions.Item>
            <Descriptions.Item label="To">{transaction.to ?? '--'}</Descriptions.Item>
            <Descriptions.Item label="Value">
              {formatEther(transaction.value)} ETH ({transaction.value.toString()} wei)
            </Descriptions.Item>
            <Descriptions.Item label="Nonce">{transaction.nonce}</Descriptions.Item>
            <Descriptions.Item label="Block Number">{transaction.blockNumber ?? '--'}</Descriptions.Item>
            <Descriptions.Item label="Gas Limit">{transaction.gasLimit.toString()}</Descriptions.Item>
            <Descriptions.Item label="Gas Price">{transaction.gasPrice.toString()}</Descriptions.Item>
            <Descriptions.Item label="Input Data">
              <Text code style={{ wordBreak: 'break-all' }}>
                {transaction.data || '0x'}
              </Text>
            </Descriptions.Item>
            <Descriptions.Item label="Status">{getStatusTag(receipt)}</Descriptions.Item>
            <Descriptions.Item label="Gas Used">{receipt?.gasUsed.toString() ?? '--'}</Descriptions.Item>
            <Descriptions.Item label="Effective Gas Price">
              {receipt?.gasPrice.toString() ?? '--'}
            </Descriptions.Item>
            <Descriptions.Item label="Confirmations">{confirmations ?? '--'}</Descriptions.Item>
            <Descriptions.Item label="Transaction Index">{receipt?.index ?? transaction.index}</Descriptions.Item>
          </Descriptions>

          <Descriptions
            title="ABI 解码"
            column={1}
            size="small"
            bordered
            style={{ marginTop: 16 }}
          >
            {decodedCall ? (
              <>
                <Descriptions.Item label="Matched ABI">{decodedCall.contractName}</Descriptions.Item>
                <Descriptions.Item label="Function">{decodedCall.functionName}</Descriptions.Item>
                <Descriptions.Item label="Signature">{decodedCall.signature}</Descriptions.Item>
                {decodedCall.params.map((param) => (
                  <Descriptions.Item key={`${param.name}-${param.type}`} label={`${param.name} (${param.type})`}>
                    <Text code style={{ wordBreak: 'break-all' }}>
                      {param.value}
                    </Text>
                  </Descriptions.Item>
                ))}
              </>
            ) : (
              <Descriptions.Item label="Result">
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description="普通 ETH 转账或当前项目 ABI 无法匹配该调用"
                />
              </Descriptions.Item>
            )}
          </Descriptions>
        </>
      ) : (
        <Text type="secondary">请选择一笔交易查看详情。</Text>
      )}
    </Drawer>
  );
};

export default TransactionDetailDrawer;
