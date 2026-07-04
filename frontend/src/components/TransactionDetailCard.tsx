import { Card, Descriptions, Tag, Typography } from 'antd';
import { formatEther, type TransactionReceipt, type TransactionResponse } from 'ethers';

const { Text } = Typography;

interface TransactionDetailCardProps {
  transaction: TransactionResponse;
  receipt: TransactionReceipt | null;
}

const getStatusTag = (receipt: TransactionReceipt | null) => {
  if (!receipt) return <Tag color="gold">Pending</Tag>;
  if (receipt.status === 1) return <Tag color="green">Success</Tag>;
  if (receipt.status === 0) return <Tag color="red">Failed</Tag>;
  return <Tag color="gold">Pending</Tag>;
};

const TransactionDetailCard = ({ transaction, receipt }: TransactionDetailCardProps) => {
  return (
    <Card title="交易详情">
      <Descriptions column={1} size="small" bordered>
        <Descriptions.Item label="Transaction Hash">
          <Text code copyable style={{ wordBreak: 'break-all' }}>
            {transaction.hash ?? '--'}
          </Text>
        </Descriptions.Item>
        <Descriptions.Item label="From">{transaction.from ?? '--'}</Descriptions.Item>
        <Descriptions.Item label="To">{transaction.to ?? '--'}</Descriptions.Item>
        <Descriptions.Item label="Value">
          {formatEther(transaction.value)} ETH ({transaction.value.toString()} wei)
        </Descriptions.Item>
        <Descriptions.Item label="Nonce">{transaction.nonce ?? '--'}</Descriptions.Item>
        <Descriptions.Item label="Gas Limit">{transaction.gasLimit?.toString() ?? '--'}</Descriptions.Item>
        <Descriptions.Item label="Gas Price">{transaction.gasPrice?.toString() ?? '--'}</Descriptions.Item>
        <Descriptions.Item label="Block Number">{transaction.blockNumber ?? '--'}</Descriptions.Item>
        <Descriptions.Item label="Data">
          <Text code style={{ wordBreak: 'break-all' }}>
            {transaction.data ?? '0x'}
          </Text>
        </Descriptions.Item>
        <Descriptions.Item label="Status">{getStatusTag(receipt)}</Descriptions.Item>
      </Descriptions>
    </Card>
  );
};

export default TransactionDetailCard;
