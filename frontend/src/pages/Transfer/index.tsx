import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Form,
  Input,
  InputNumber,
  Row,
  Select,
  Space,
  Tag,
  Typography,
  message,
} from 'antd';
import { ApiOutlined, SearchOutlined, SendOutlined } from '@ant-design/icons';
import type { TransactionReceipt, TransactionResponse } from 'ethers';
import { formatEther, parseEther } from 'ethers';
import { PageHeader, TransactionDetailCard, TransactionReceiptCard } from '@/components';
import { getProvider, getStoredRpcUrl, setStoredRpcUrl } from '@/services';
import { transferStore } from '@/store/persistentState';

const { Link, Text } = Typography;

interface SendFormValues {
  from: string;
  to: string;
  amount: number;
}

interface QueryFormValues {
  hash: string;
}

//状态含义
//status = 1 表示 EVM 执行成功，status = 0 表示交易被打包了，但是执行失败，比如 revert。
const getReceiptStatus = (receipt: TransactionReceipt | null) => {
  if (!receipt) return { label: 'Pending', color: 'gold' };
  if (receipt.status === 1) return { label: 'Success', color: 'green' };
  if (receipt.status === 0) return { label: 'Failed', color: 'red' };
  return { label: 'Pending', color: 'gold' };
};

const Transfer = () => {
  const [form] = Form.useForm<SendFormValues>();
  const [queryForm] = Form.useForm<QueryFormValues>();
  const [messageApi, contextHolder] = message.useMessage();
  const cachedState = transferStore.load();
  const [rpcUrl, setRpcUrl] = useState(cachedState?.rpcUrl ?? getStoredRpcUrl);
  const [accounts, setAccounts] = useState<string[]>(cachedState?.accounts ?? []);
  const [connected, setConnected] = useState(cachedState?.connected ?? false);
  const [loadingAccounts, setLoadingAccounts] = useState(false);
  const [sending, setSending] = useState(false);
  const [querying, setQuerying] = useState(false);
  const [lastHash, setLastHash] = useState<string | null>(cachedState?.lastHash ?? null);
  const [transaction, setTransaction] = useState<TransactionResponse | null>((cachedState?.transaction as TransactionResponse | null) ?? null);
  const [receipt, setReceipt] = useState<TransactionReceipt | null>((cachedState?.receipt as TransactionReceipt | null) ?? null);
  const [confirmations, setConfirmations] = useState<number | null>(cachedState?.confirmations ?? null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    transferStore.save({
      rpcUrl,
      accounts,
      connected,
      lastHash,
      transaction,
      receipt,
      confirmations,
      queryHash: queryForm.getFieldValue('hash') as string | undefined,
    });
  }, [accounts, confirmations, connected, lastHash, queryForm, receipt, rpcUrl, transaction]);

  const loadAccounts = useCallback(
    async (targetRpcUrl: string) => {
      setLoadingAccounts(true);
      setErrorMessage(null);

      try {
        const provider = getProvider(targetRpcUrl);
        await provider.getNetwork();
        const nextAccounts = (await provider.send('eth_accounts', [])) as string[];
        setAccounts(nextAccounts);
        setConnected(true);
        setStoredRpcUrl(targetRpcUrl);
        if (nextAccounts[0]) {
          form.setFieldValue('from', nextAccounts[0]);
        }
      } catch (error) {
        setAccounts([]);
        setConnected(false);
        setErrorMessage(error instanceof Error ? error.message : 'RPC 连接失败，请检查节点地址。');
      } finally {
        setLoadingAccounts(false);
      }
    },
    [form],
  );

  useEffect(() => {
    if (cachedState?.queryHash) {
      queryForm.setFieldValue('hash', cachedState.queryHash);
    }
    void loadAccounts(rpcUrl);
  }, []);

  const queryTransaction = async (hash: string) => {
    setQuerying(true);
    setErrorMessage(null);

    try {
      const provider = getProvider(rpcUrl);
      //如果 getTransaction() 有结果，但 getTransactionReceipt() 还是 null，说明交易还没被打包，仍然是 pending。
      const [nextTransaction, nextReceipt] = await Promise.all([
        //getTransaction(hash) 对应 RPC：eth_getTransactionByHash。它返回交易本体。
        //getTransactionReceipt(hash) 对应 RPC：eth_getTransactionReceipt。它返回执行结果。
        provider.getTransaction(hash),
        provider.getTransactionReceipt(hash),
      ]);

      //如果 receipt 不为 null，说明交易已经 mined。
      if (!nextTransaction) {
        setTransaction(null);
        setReceipt(null);
        setConfirmations(null);
        setErrorMessage('交易不存在，请检查交易哈希是否正确，或等待交易进入节点。');
        return;
      }

      const latestBlock = await provider.getBlockNumber();  // 获取当前最新的区块高度
      setTransaction(nextTransaction);
      setReceipt(nextReceipt);

      // 计算确认数：当前最新区块高度 - 交易所在区块高度 + 1
      // 使用 Math.max 确保确认数不会小于 0（最小值设为 null）
      setConfirmations(nextReceipt ? Math.max(latestBlock - nextReceipt.blockNumber + 1, 0) : null);

      queryForm.setFieldValue('hash', hash);
      messageApi.success('交易详情已加载');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : '查询交易失败。');
    } finally {
      setQuerying(false);
    }
  };

  const handleSend = async (values: SendFormValues) => {
    setSending(true);
    setErrorMessage(null);

    try {
      const provider = getProvider(rpcUrl);
      const signer = await provider.getSigner(values.from);
      //发送交易。
      const tx = await signer.sendTransaction({
        to: values.to,
        value: parseEther(String(values.amount)),
      });

      //这一步交易刚发出，拿到 tx.hash，可以理解为 pending。
      setLastHash(tx.hash);
      messageApi.success('交易已发送，正在加载交易详情');
      await queryTransaction(tx.hash);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : '发送交易失败。');
      messageApi.error('发送交易失败');
    } finally {
      setSending(false);
    }
  };

  const handleQuery = async (values: QueryFormValues) => {
    await queryTransaction(values.hash.trim());
  };

  const handleClearCache = () => {
    transferStore.clear();
    setLastHash(null);
    setTransaction(null);
    setReceipt(null);
    setConfirmations(null);
    setErrorMessage(null);
    queryForm.resetFields();
  };

  const status = getReceiptStatus(receipt);

  return (
    <>
      {contextHolder}
      <PageHeader
        title="转账中心"
        description="发送 ETH，展示交易哈希，并查询 Transaction 与 Receipt 详情。"
        extra={<Tag color={connected ? 'green' : 'default'}>{connected ? '已连接' : '未连接'}</Tag>}
      />

      <Space orientation="vertical" size={16} style={{ width: '100%' }}>
        <Card title="RPC 与账户">
          <Row gutter={[16, 16]}>
            <Col xs={24} lg={18}>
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
            <Col xs={24} lg={6}>
              <Button
                block
                type="primary"
                icon={<ApiOutlined />}
                loading={loadingAccounts}
                onClick={() => void loadAccounts(rpcUrl)}
              >
                连接 / 刷新账户
              </Button>
            </Col>
          </Row>
        </Card>

        {errorMessage ? <Alert type="error" showIcon title="操作提示" description={errorMessage} /> : null}

        <Card title="发送交易">
          <Form form={form} layout="vertical" onFinish={handleSend}>
            <Row gutter={[16, 16]}>
              <Col xs={24} lg={8}>
                <Form.Item label="发送方" name="from" rules={[{ required: true, message: '请选择发送方账户' }]}>
                  <Select
                    placeholder="选择发送方账户"
                    options={accounts.map((account) => ({ label: account, value: account }))}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} lg={10}>
                <Form.Item label="接收方" name="to" rules={[{ required: true, message: '请输入接收地址' }]}>
                  <Input placeholder="0x..." />
                </Form.Item>
              </Col>
              <Col xs={24} lg={6}>
                <Form.Item label="金额（ETH）" name="amount" rules={[{ required: true, message: '请输入转账金额' }]}>
                  <InputNumber min={0} step={0.1} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
            </Row>
            <Button type="primary" icon={<SendOutlined />} htmlType="submit" loading={sending} disabled={!connected}>
              发送交易
            </Button>
          </Form>
        </Card>

        <Card title="交易哈希">
          {lastHash ? (
            <Link onClick={() => void queryTransaction(lastHash)} style={{ wordBreak: 'break-all' }}>
              {lastHash}
            </Link>
          ) : (
            <Text type="secondary">发送成功后将在这里显示交易哈希。</Text>
          )}
        </Card>

        <Card title="交易详情查询">
          <Form form={queryForm} layout="inline" onFinish={handleQuery}>
            <Form.Item name="hash" style={{ flex: 1, minWidth: 320 }} rules={[{ required: true, message: '请输入交易哈希' }]}>
              <Input placeholder="输入 Tx Hash" />
            </Form.Item>
            <Form.Item>
              <Button type="primary" icon={<SearchOutlined />} htmlType="submit" loading={querying}>
                查询
              </Button>
            </Form.Item>
          </Form>
        </Card>

        <Card title="状态展示">
          <Space orientation="vertical" size={8}>
            <Tag color={status.color}>{status.label}</Tag>
            {transaction ? <Text>Value: {formatEther(transaction.value)} ETH</Text> : null}
            {transaction?.blockNumber ? <Text>Block: {transaction.blockNumber}</Text> : null}
          </Space>
        </Card>

        <Row gutter={[16, 16]}>
          <Col xs={24} xl={12}>
            {transaction ? (
              <TransactionDetailCard transaction={transaction} receipt={receipt} />
            ) : (
              <Card title="交易详情">
                <Text type="secondary">查询交易后显示 Transaction 信息。</Text>
              </Card>
            )}
          </Col>
          <Col xs={24} xl={12}>
            <TransactionReceiptCard receipt={receipt} confirmations={confirmations} />
          </Col>
        </Row>

        <Card>
          <Button onClick={handleClearCache}>清空交易记录</Button>
        </Card>
      </Space>
    </>
  );
};

export default Transfer;
