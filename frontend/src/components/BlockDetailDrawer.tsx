import { Descriptions, Drawer, Empty, Table, Tag, Typography } from 'antd';
import { formatEther, type Block, type TransactionReceipt, type TransactionResponse } from 'ethers';

const { Text, Title } = Typography;

interface BlockTransactionRow {
  hash: string;
  from: string;
  to: string;
  value: string;
  gasPrice: string;
  status: 'Pending' | 'Success' | 'Failed';
  transaction: TransactionResponse;
}

interface BlockDetailDrawerProps {
  open: boolean;
  block: Block | null;
  transactions: BlockTransactionRow[];
  onClose: () => void;
  onTransactionClick: (transaction: TransactionResponse) => void;
}

const statusFromReceipt = (receipt: TransactionReceipt | null) => {
  if (!receipt) return 'Pending';
  return receipt.status === 1 ? 'Success' : 'Failed';
};

export const createBlockTransactionRow = (
  transaction: TransactionResponse,
  receipt: TransactionReceipt | null,
): BlockTransactionRow => ({
  hash: transaction.hash,
  from: transaction.from,
  to: transaction.to ?? '--',
  value: `${formatEther(transaction.value)} ETH`,
  gasPrice: transaction.gasPrice.toString(),
  status: statusFromReceipt(receipt),
  transaction,
});

const BlockDetailDrawer = ({
  open,
  block,
  transactions,
  onClose,
  onTransactionClick,
}: BlockDetailDrawerProps) => {
  return (
    <Drawer width={940} title="区块详情" open={open} onClose={onClose}>
      {block ? (
        <>
          <Descriptions column={1} size="small" bordered>
            <Descriptions.Item label="Block Number">{block.number}</Descriptions.Item>
            <Descriptions.Item label="Hash">
              <Text code copyable style={{ wordBreak: 'break-all' }}>
                {block.hash ?? '--'}
              </Text>
            </Descriptions.Item>
            <Descriptions.Item label="Parent Hash">
              <Text code style={{ wordBreak: 'break-all' }}>
                {block.parentHash}
              </Text>
            </Descriptions.Item>
            <Descriptions.Item label="Timestamp">
              {new Date(block.timestamp * 1000).toLocaleString()}
            </Descriptions.Item>
            <Descriptions.Item label="Nonce">{block.nonce}</Descriptions.Item>
            <Descriptions.Item label="Gas Limit">{block.gasLimit.toString()}</Descriptions.Item>
            <Descriptions.Item label="Gas Used">{block.gasUsed.toString()}</Descriptions.Item>
            <Descriptions.Item label="Difficulty">{block.difficulty.toString()}</Descriptions.Item>
            <Descriptions.Item label="Miner">{block.miner}</Descriptions.Item>
            <Descriptions.Item label="Transaction Count">{block.length}</Descriptions.Item>
          </Descriptions>

          <Title level={5} style={{ marginTop: 20, marginBottom: 12 }}>
            区块内交易哈希列表
          </Title>
          <Table
            rowKey="hash"
            size="small"
            dataSource={transactions}
            pagination={{ pageSize: 6 }}
            locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="该区块暂无交易" /> }}
            onRow={(record) => ({
              onClick: () => onTransactionClick(record.transaction),
              style: { cursor: 'pointer' },
            })}
            columns={[
              {
                title: 'Transaction Hash',
                dataIndex: 'hash',
                render: (value: string) => (
                  <Text code copyable style={{ wordBreak: 'break-all' }}>
                    {value}
                  </Text>
                ),
              },
              { title: 'From', dataIndex: 'from', ellipsis: true },
              { title: 'To', dataIndex: 'to', ellipsis: true },
              { title: 'Value', dataIndex: 'value' },
              { title: 'Gas Price', dataIndex: 'gasPrice' },
              {
                title: 'Status',
                dataIndex: 'status',
                render: (value: BlockTransactionRow['status']) => (
                  <Tag color={value === 'Success' ? 'green' : value === 'Failed' ? 'red' : 'gold'}>
                    {value}
                  </Tag>
                ),
              },
            ]}
          />
        </>
      ) : (
        <Text type="secondary">请选择区块查看详情。</Text>
      )}
    </Drawer>
  );
};

export default BlockDetailDrawer;
