import { useCallback, useEffect, useState, type Key } from 'react';
import {
  Button,
  Card,
  Col,
  Form,
  Input,
  List,
  Row,
  Skeleton,
  Space,
  Table,
  Typography,
  message,
} from 'antd';
import { ApiOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import type { Block, TransactionReceipt, TransactionResponse } from 'ethers';
import {
  BlockDetailDrawer,
  ExplorerStats,
  PageHeader,
  TransactionDetailDrawer,
  createBlockTransactionRow,
} from '@/components';
import { getProvider, getStoredRpcUrl, setStoredRpcUrl } from '@/services';
import { explorerStore } from '@/store/persistentState';

const { Text } = Typography;

interface SearchValues {
  keyword: string;
}

const Explorer = () => {
  const [messageApi, contextHolder] = message.useMessage();
  const [form] = Form.useForm<SearchValues>();
  const cachedState = explorerStore.load();
  const [rpcUrl, setRpcUrl] = useState(cachedState?.rpcUrl ?? getStoredRpcUrl);
  const [connected, setConnected] = useState(cachedState?.connected ?? false);
  const [chainId, setChainId] = useState(cachedState?.chainId ?? '');
  const [latestBlock, setLatestBlock] = useState<number | null>(cachedState?.latestBlock ?? null);
  const [blocks, setBlocks] = useState<Block[]>((cachedState?.blocks as Block[] | undefined) ?? []);
  const [loading, setLoading] = useState(false);
  const [querying, setQuerying] = useState(false);
  const [selectedBlock, setSelectedBlock] = useState<Block | null>((cachedState?.selectedBlock as Block | null) ?? null);
  const [blockTransactions, setBlockTransactions] = useState<ReturnType<typeof createBlockTransactionRow>[]>(
    (cachedState?.blockTransactions as ReturnType<typeof createBlockTransactionRow>[] | undefined) ?? [],
  );
  const [blockDrawerOpen, setBlockDrawerOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<TransactionResponse | null>(
    (cachedState?.selectedTransaction as TransactionResponse | null) ?? null,
  );
  const [selectedReceipt, setSelectedReceipt] = useState<TransactionReceipt | null>(
    (cachedState?.selectedReceipt as TransactionReceipt | null) ?? null,
  );
  const [transactionConfirmations, setTransactionConfirmations] = useState<number | null>(
    cachedState?.transactionConfirmations ?? null,
  );
  const [transactionDrawerOpen, setTransactionDrawerOpen] = useState(false);
  const cachedSelectedBlock = cachedState?.selectedBlock as Block | null | undefined;
  const [expandedBlockKeys, setExpandedBlockKeys] = useState<Key[]>(
    cachedSelectedBlock ? [String(cachedSelectedBlock.number)] : [],
  );

  useEffect(() => {
    explorerStore.save({
      rpcUrl,
      connected,
      chainId,
      latestBlock,
      blocks,
      selectedBlock,
      blockTransactions,
      selectedTransaction,
      selectedReceipt,
      transactionConfirmations,
      searchKeyword: (form.getFieldValue('keyword') as string | undefined) ?? cachedState?.searchKeyword ?? '',
    });
  }, [
    blockTransactions,
    blocks,
    cachedState?.searchKeyword,
    chainId,
    connected,
    form,
    latestBlock,
    rpcUrl,
    selectedBlock,
    selectedReceipt,
    selectedTransaction,
    transactionConfirmations,
  ]);

  const getReceiptConfirmations = async (receipt: TransactionReceipt | null) => {
    if (!receipt) return null;
    const provider = getProvider(rpcUrl);
    const currentBlock = await provider.getBlockNumber();
    return Math.max(currentBlock - receipt.blockNumber + 1, 0);
  };

  const loadExplorer = useCallback(
    async (targetRpcUrl = rpcUrl) => {
      setLoading(true);

      try {
        const provider = getProvider(targetRpcUrl);
        const [network, blockNumber] = await Promise.all([
          provider.getNetwork(),
          provider.getBlockNumber(),
        ]);

        const start = Math.max(blockNumber - 9, 0);
        const blockNumbers = Array.from(
          { length: blockNumber - start + 1 },
          (_, index) => blockNumber - index,
        );
        const recentBlocks = await Promise.all(blockNumbers.map((number) => provider.getBlock(number)));

        setStoredRpcUrl(targetRpcUrl);
        setRpcUrl(targetRpcUrl);
        setConnected(true);
        setChainId(network.chainId.toString());
        setLatestBlock(blockNumber);
        setBlocks(recentBlocks.filter((block): block is Block => block !== null));
      } catch (error) {
        setConnected(false);
        setBlocks([]);
        messageApi.error(error instanceof Error ? error.message : '区块浏览器加载失败');
      } finally {
        setLoading(false);
      }
    },
    [messageApi, rpcUrl],
  );

  useEffect(() => {
    if (cachedState?.searchKeyword) {
      form.setFieldValue('keyword', cachedState.searchKeyword);
    }
    void loadExplorer(rpcUrl);
    // Initial page load only; the refresh button handles later RPC edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openTransaction = async (transaction: TransactionResponse) => {
    setQuerying(true);

    try {
      const provider = getProvider(rpcUrl);
      const receipt = await provider.getTransactionReceipt(transaction.hash);
      const confirmations = await getReceiptConfirmations(receipt);
      setSelectedTransaction(transaction);
      setSelectedReceipt(receipt);
      setTransactionConfirmations(confirmations);
      setTransactionDrawerOpen(true);
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : '交易详情加载失败');
    } finally {
      setQuerying(false);
    }
  };

  const openBlock = async (blockNumber: number) => {
    setQuerying(true);

    try {
      const provider = getProvider(rpcUrl);
      const block = await provider.getBlock(blockNumber, true);
      if (!block) {
        messageApi.error('未找到对应区块');
        return;
      }

      const transactions = block.prefetchedTransactions;
      const receipts = await Promise.all(
        transactions.map((transaction) => provider.getTransactionReceipt(transaction.hash)),
      );

      setSelectedBlock(block);
      setBlockTransactions(
        transactions.map((transaction, index) => createBlockTransactionRow(transaction, receipts[index])),
      );
      setExpandedBlockKeys([String(block.number)]);
      setBlockDrawerOpen(true);
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : '区块详情加载失败');
    } finally {
      setQuerying(false);
    }
  };

  const handleSearch = async (values: SearchValues) => {
    const keyword = values.keyword.trim();
    if (!keyword) return;

    setQuerying(true);

    try {
      const provider = getProvider(rpcUrl);
      if (/^\d+$/.test(keyword)) {
        await openBlock(Number(keyword));
        return;
      }

      if (/^0x[0-9a-fA-F]{64}$/.test(keyword)) {
        const transaction = await provider.getTransaction(keyword);
        if (!transaction) {
          messageApi.error('未找到对应交易');
          return;
        }
        await openTransaction(transaction);
        return;
      }

      messageApi.error('请输入区块号或 0x 开头的交易哈希');
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : '查询失败，未找到对应数据');
    } finally {
      setQuerying(false);
    }
  };

  const handleClearCache = () => {
    explorerStore.clear();
    setSelectedBlock(null);
    setBlockTransactions([]);
    setSelectedTransaction(null);
    setSelectedReceipt(null);
    setTransactionConfirmations(null);
    setExpandedBlockKeys([]);
    form.resetFields();
  };

  return (
    <>
      {contextHolder}
      <PageHeader
        title="区块浏览器"
        description="展示最近区块、区块内交易列表、交易详情、Receipt 状态与合约调用 ABI 解码。"
      />

      <Space orientation="vertical" size={16} style={{ width: '100%' }}>
        <Card title="Explorer Dashboard">
          <Space orientation="vertical" size={16} style={{ width: '100%' }}>
            <Row gutter={[16, 16]}>
              <Col xs={24} lg={16}>
                <Space.Compact style={{ width: '100%' }}>
                  <Button disabled>RPC</Button>
                  <Input
                    value={rpcUrl}
                    onChange={(event) => {
                      setRpcUrl(event.target.value);
                      setStoredRpcUrl(event.target.value);
                    }}
                  />
                </Space.Compact>
              </Col>
              <Col xs={24} lg={8}>
                <Button
                  block
                  type="primary"
                  icon={<ApiOutlined />}
                  loading={loading}
                  onClick={() => void loadExplorer(rpcUrl)}
                >
                  连接 / 刷新网络
                </Button>
              </Col>
            </Row>

            <Form form={form} layout="inline" onFinish={handleSearch}>
              <Form.Item
                name="keyword"
                style={{ flex: 1, minWidth: 320 }}
                rules={[{ required: true, message: '请输入区块号或交易哈希' }]}
              >
                <Input placeholder="搜索区块号，例如 12；或交易哈希，例如 0x..." />
              </Form.Item>
              <Form.Item>
                <Button type="primary" icon={<SearchOutlined />} htmlType="submit" loading={querying}>
                  搜索
                </Button>
              </Form.Item>
              <Form.Item>
                <Button icon={<ReloadOutlined />} loading={loading} onClick={() => void loadExplorer(rpcUrl)}>
                  刷新
                </Button>
              </Form.Item>
            </Form>
          </Space>
        </Card>

        <Card>
          <Button onClick={handleClearCache}>清空搜索记录</Button>
        </Card>

        <ExplorerStats
          chainId={chainId}
          latestBlock={latestBlock}
          rpcUrl={rpcUrl}
          connected={connected}
        />

        <Card title="最近区块">
          {loading ? (
            <Skeleton active paragraph={{ rows: 8 }} />
          ) : (
            <Table
              rowKey={(block) => String(block.number)}
              size="small"
              dataSource={blocks}
              pagination={false}
              expandable={{
                expandedRowKeys: expandedBlockKeys,
                onExpand: (expanded, record) => {
                  if (expanded) {
                    void openBlock(record.number);
                  } else {
                    setExpandedBlockKeys([]);
                  }
                },
                expandedRowRender: (record) => {
                  if (selectedBlock?.number !== record.number) {
                    return <Text type="secondary">点击区块号加载该区块交易哈希列表。</Text>;
                  }

                  if (blockTransactions.length === 0) {
                    return <Text type="secondary">该区块暂无交易。</Text>;
                  }

                  return (
                    <List
                      size="small"
                      header="区块内交易哈希列表"
                      dataSource={blockTransactions}
                      renderItem={(item) => (
                        <List.Item
                          style={{ cursor: 'pointer' }}
                          onClick={() => void openTransaction(item.transaction)}
                        >
                          <Text code copyable style={{ wordBreak: 'break-all' }}>
                            {item.hash}
                          </Text>
                        </List.Item>
                      )}
                    />
                  );
                },
              }}
              onRow={(record) => ({
                onClick: () => void openBlock(record.number),
                style: { cursor: 'pointer' },
              })}
              columns={[
                {
                  title: 'Block Number',
                  dataIndex: 'number',
                  render: (value: number) => <Button type="link">{value}</Button>,
                },
                {
                  title: 'Block Hash',
                  dataIndex: 'hash',
                  render: (value: string | null) => (
                    <Text code style={{ wordBreak: 'break-all' }}>
                      {value ?? '--'}
                    </Text>
                  ),
                },
                {
                  title: 'Timestamp',
                  dataIndex: 'timestamp',
                  render: (value: number) => new Date(value * 1000).toLocaleString(),
                },
                { title: 'Transaction Count', render: (_: unknown, block: Block) => block.length },
                { title: 'Miner', dataIndex: 'miner', ellipsis: true },
                { title: 'Gas Used', dataIndex: 'gasUsed', render: (value: bigint) => value.toString() },
              ]}
            />
          )}
        </Card>
      </Space>

      <BlockDetailDrawer
        open={blockDrawerOpen}
        block={selectedBlock}
        transactions={blockTransactions}
        onClose={() => setBlockDrawerOpen(false)}
        onTransactionClick={(transaction) => void openTransaction(transaction)}
      />

      <TransactionDetailDrawer
        open={transactionDrawerOpen}
        transaction={selectedTransaction}
        receipt={selectedReceipt}
        confirmations={transactionConfirmations}
        onClose={() => setTransactionDrawerOpen(false)}
      />
    </>
  );
};

export default Explorer;
