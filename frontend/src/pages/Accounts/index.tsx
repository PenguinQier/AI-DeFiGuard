import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Button, Card, Col, Form, Input, Row, Space, Statistic, Tag } from 'antd';
import { ReloadOutlined, ApiOutlined, UserAddOutlined } from '@ant-design/icons';
import { formatEther, JsonRpcProvider, parseEther } from 'ethers';
import { AccountCard, PageHeader } from '@/components';
import { accountsStore } from '@/store/persistentState';

const DEFAULT_RPC_URL = 'http://127.0.0.1:8545';
const LOCAL_RPC_PATTERN = /^https?:\/\/(127\.0\.0\.1|localhost):8545\/?$/i;
const RPC_STORAGE_KEY = 'ai-defiguard.rpcUrl';
const AUTO_CONNECT_STORAGE_KEY = 'ai-defiguard.accounts.autoConnect';

interface ChainAccount {
  address: string;
  balanceEth: string;
}

const resolveBrowserRpcUrl = (url: string) => {
  const normalizedUrl = url.trim();
  if (import.meta.env.DEV && LOCAL_RPC_PATTERN.test(normalizedUrl)) {
    return new URL('/rpc', window.location.origin).toString();
  }
  return normalizedUrl;
};

const Accounts = () => {
  const autoConnectStarted = useRef(false);
  const [createForm] = Form.useForm<{ password: string }>();
  const cachedState = accountsStore.load();
  const [rpcUrl, setRpcUrl] = useState(
    () => cachedState?.rpcUrl ?? localStorage.getItem(RPC_STORAGE_KEY) ?? DEFAULT_RPC_URL,
  );
  const [provider, setProvider] = useState<JsonRpcProvider | null>(null);
  const [chainId, setChainId] = useState<string | null>(cachedState?.chainId ?? null);
  const [blockNumber, setBlockNumber] = useState<number | null>(cachedState?.blockNumber ?? null);
  const [accounts, setAccounts] = useState<ChainAccount[]>(cachedState?.accounts ?? []);
  const [connected, setConnected] = useState(cachedState?.connected ?? false);
  const [connecting, setConnecting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [lastCreatedAccount, setLastCreatedAccount] = useState<string | null>(cachedState?.lastCreatedAccount ?? null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    accountsStore.save({
      rpcUrl,
      chainId,
      blockNumber,
      accounts,
      selectedAccount: accounts[0]?.address,
      connected,
      lastCreatedAccount,
    });
  }, [accounts, blockNumber, chainId, connected, lastCreatedAccount, rpcUrl]);

  const readAccounts = useCallback(async (rpcProvider: JsonRpcProvider) => {
    //读取账户
    const addresses = (await rpcProvider.send('eth_accounts', [])) as string[];

    const accountBalances = await Promise.all(
      //读取余额并从 wei 转 ETH。
      //getBalance() 返回单位是 wei，formatEther(balance) 把 wei 转成 ETH
      addresses.map(async (address) => {
        const balance = await rpcProvider.getBalance(address);
        return {
          address,
          balanceEth: Number(formatEther(balance)).toFixed(6),
        };
      }),
    );

    setAccounts(accountBalances);
  }, []);

  const connectRpc = useCallback(
    async (targetRpcUrl: string, options?: { persist?: boolean; silent?: boolean }) => {
      if (!options?.silent) {
        setConnecting(true);
      }
      setErrorMessage(null);

      try {
        const nextProvider = new JsonRpcProvider(resolveBrowserRpcUrl(targetRpcUrl));
        //连接后读取网络和区块
        const [network, latestBlock] = await Promise.all([
          nextProvider.getNetwork(),
          nextProvider.getBlockNumber(),
        ]);

        await readAccounts(nextProvider);
        setProvider(nextProvider);
        setChainId(network.chainId.toString());
        setBlockNumber(latestBlock);
        setConnected(true);

        if (options?.persist) {
          localStorage.setItem(RPC_STORAGE_KEY, targetRpcUrl);
          localStorage.setItem(AUTO_CONNECT_STORAGE_KEY, 'true');
        }
      } catch (error) {
        setProvider(null);
        setChainId(null);
        setBlockNumber(null);
        setAccounts([]);
        setConnected(false);
        localStorage.removeItem(AUTO_CONNECT_STORAGE_KEY);
        setErrorMessage(error instanceof Error ? error.message : 'RPC 连接失败，请检查节点地址。');
      } finally {
        setConnecting(false);
      }
    },
    [readAccounts],
  );

  useEffect(() => {
    if (autoConnectStarted.current) return;
    autoConnectStarted.current = true;

    if (localStorage.getItem(AUTO_CONNECT_STORAGE_KEY) === 'true') {
      void connectRpc(rpcUrl, { silent: true });
    }
  }, [connectRpc, rpcUrl]);

  const handleConnect = async () => {
    await connectRpc(rpcUrl, { persist: true });
  };

  const handleClearCache = () => {
    accountsStore.clear();
    setProvider(null);
    setChainId(null);
    setBlockNumber(null);
    setAccounts([]);
    setConnected(false);
    setLastCreatedAccount(null);
    setErrorMessage(null);
    localStorage.removeItem(AUTO_CONNECT_STORAGE_KEY);
  };

  const handleRefresh = async () => {
    if (!provider) return;

    setRefreshing(true);
    setErrorMessage(null);

    try {
      const latestBlock = await provider.getBlockNumber();
      await readAccounts(provider);
      setBlockNumber(latestBlock);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : '刷新余额失败，请稍后重试。');
    } finally {
      setRefreshing(false);
    }
  };

  const getCoinbase = async (rpcProvider: JsonRpcProvider) => {
    try {
      const coinbase = (await rpcProvider.send('eth_coinbase', [])) as string;
      if (coinbase) return coinbase;
    } catch {
      // Some clients omit eth_coinbase; fall back to the first account.
    }

    const addresses = (await rpcProvider.send('eth_accounts', [])) as string[];
    if (!addresses[0]) {
      throw new Error('当前节点没有可用于充值的新账户来源。');
    }
    return addresses[0];
  };

  const handleCreateAccount = async ({ password }: { password: string }) => {
    if (!provider) return;

    setCreating(true);
    setErrorMessage(null);
    setLastCreatedAccount(null);

    try {
      const newAccount = (await provider.send('personal_newAccount', [password])) as string;
      const coinbase = await getCoinbase(provider);
      const txHash = (await provider.send('eth_sendTransaction', [
        {
          from: coinbase,
          to: newAccount,
          value: `0x${parseEther('1000').toString(16)}`,
        },
      ])) as string;

      await provider.waitForTransaction(txHash);
      const latestBlock = await provider.getBlockNumber();
      await readAccounts(provider);
      setBlockNumber(latestBlock);
      setLastCreatedAccount(newAccount);
      createForm.resetFields();
    } catch (error) {
      const fallback =
        '新建账户或自动充值失败。请确认 geth 已启用 personal API，且 coinbase/第一个账户已通过 --unlock 解锁。';
      setErrorMessage(error instanceof Error ? `${fallback}\n${error.message}` : fallback);
    } finally {
      setCreating(false);
    }
  };

  return (
    <>
      <PageHeader
        title="账户管理"
        description="连接本地 Geth Dev 链，读取 ChainID、最新区块、账户地址和 ETH 余额。"
        extra={<Tag color={connected ? 'green' : 'default'}>{connected ? '已连接' : '未连接'}</Tag>}
      />
      <Space orientation="vertical" size={16} style={{ width: '100%' }}>
        <Card title="RPC 连接">
          <Form layout="inline" onFinish={handleConnect}>
            <Form.Item label="RPC 地址" style={{ flex: 1, minWidth: 320 }}>
              <Input
                value={rpcUrl}
                onChange={(event) => {
                  const nextRpcUrl = event.target.value;
                  setRpcUrl(nextRpcUrl);
                  localStorage.setItem(RPC_STORAGE_KEY, nextRpcUrl);
                }}
                placeholder="例如：http://127.0.0.1:8545"
              />
            </Form.Item>
            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                icon={<ApiOutlined />}
                loading={connecting}
              >
                连接
              </Button>
            </Form.Item>
          </Form>
        </Card>

        {errorMessage ? (
          <Alert
            type="error"
            showIcon
            title="连接失败"
            description={errorMessage}
          />
        ) : null}

        {!connected ? (
          <Alert
            type="info"
            showIcon
            title="未连接"
            description="请输入 Geth Dev 链 RPC 地址并点击连接。本地 8545 节点会通过 Vite /rpc 代理转发，避免浏览器 CORS 限制。"
          />
        ) : null}

        <Row gutter={[16, 16]}>
          <Col xs={24} md={12}>
            <Card>
              <Statistic title="ChainID" value={chainId ?? '--'} />
            </Card>
          </Col>
          <Col xs={24} md={12}>
            <Card>
              <Statistic title="最新区块号" value={blockNumber ?? '--'} />
            </Card>
          </Col>
        </Row>

        <Card title="新建账户">
          <Form form={createForm} layout="inline" onFinish={handleCreateAccount}>
            <Form.Item
              label="账户密码"
              name="password"
              style={{ flex: 1, minWidth: 320 }}
              rules={[{ required: true, message: '请输入新账户密码' }]}
            >
              <Input.Password placeholder="用于 Geth keystore 加密新账户" />
            </Form.Item>
            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                icon={<UserAddOutlined />}
                loading={creating}
                disabled={!connected}
              >
                新建账户并充值 1000 ETH
              </Button>
            </Form.Item>
          </Form>
          {lastCreatedAccount ? (
            <Alert
              style={{ marginTop: 16 }}
              type="success"
              showIcon
              title="账户创建成功"
              description={
                <Space orientation="vertical" size={4}>
                  <span>coinbase 已自动向新账户转入 1000 ETH。</span>
                  <code style={{ wordBreak: 'break-all' }}>{lastCreatedAccount}</code>
                </Space>
              }
            />
          ) : null}
        </Card>

        <Card
          title="账户列表"
          extra={
            <Button
              icon={<ReloadOutlined />}
              disabled={!connected}
              loading={refreshing}
              onClick={handleRefresh}
            >
              刷新余额
            </Button>
          }
        >
          {accounts.length > 0 ? (
            <Row gutter={[16, 16]}>
              {accounts.map((account) => (
                <Col xs={24} lg={12} xl={8} key={account.address}>
                  <AccountCard address={account.address} balanceEth={account.balanceEth} />
                </Col>
              ))}
            </Row>
          ) : (
            <div style={{ color: '#9ca3af' }}>
              {connected ? '当前 RPC 未返回账户。' : '连接后显示账户数据。'}
            </div>
          )}
        </Card>

        <Card>
          <Button onClick={handleClearCache}>清空账户缓存</Button>
        </Card>
      </Space>
    </>
  );
};

export default Accounts;
