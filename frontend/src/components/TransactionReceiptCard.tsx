import { Card, Descriptions, Tag } from 'antd';
import type { TransactionReceipt } from 'ethers';

interface TransactionReceiptCardProps {
  receipt: TransactionReceipt | null;
  confirmations: number | null;
}

const getStatusTag = (receipt: TransactionReceipt | null) => {
  if (!receipt) return <Tag color="gold">Pending</Tag>;
  if (receipt.status === 1) return <Tag color="green">Success</Tag>;
  if (receipt.status === 0) return <Tag color="red">Failed</Tag>;
  return <Tag color="gold">Pending</Tag>;
};

const TransactionReceiptCard = ({ receipt, confirmations }: TransactionReceiptCardProps) => {
  return (
    <Card title="Receipt">
      <Descriptions column={1} size="small" bordered>
        //交易执行状态
        <Descriptions.Item label="Status">{getStatusTag(receipt)}</Descriptions.Item>
        //交易实际消耗的Gas量
        <Descriptions.Item label="Gas Used">{receipt?.gasUsed?.toString() ?? '--'}</Descriptions.Item>
        //交易实际支付的Gas价格
        <Descriptions.Item label="Effective Gas Price">
          {receipt?.gasPrice?.toString() ?? '--'}
        </Descriptions.Item>
        <Descriptions.Item label="Block Number">{receipt?.blockNumber ?? '--'}</Descriptions.Item>
        //交易在区块中的索引
        <Descriptions.Item label="Transaction Index">
          {receipt?.index ?? '--'}
        </Descriptions.Item>
        //当前确认数（多少个区块已确认此交易）
        <Descriptions.Item label="Confirmations">{confirmations ?? '--'}</Descriptions.Item>
      </Descriptions>
    </Card>
  );
};

export default TransactionReceiptCard;
