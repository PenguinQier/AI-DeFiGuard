import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Form,
  Input,
  InputNumber,
  Radio,
  Row,
  Select,
  Space,
  Statistic,
  Tag,
  Typography,
} from 'antd';
import { ApiOutlined, ReloadOutlined, SwapOutlined } from '@ant-design/icons';
import { Contract, formatEther, JsonRpcProvider, parseEther } from 'ethers';
import { DexCard, PageHeader } from '@/components';
import { getDefaultNetwork, getNetworkByRpcUrl } from '@/config/network';
import { getStoredRpcUrl } from '@/services';
import { dexStore } from '@/store/persistentState';

const { Text } = Typography;

const LOCAL_RPC_PATTERN = /^https?:\/\/(127\.0\.0\.1|localhost):8545\/?$/i;

const getInitialAddresses = (rpcUrl: string) =>
  (getNetworkByRpcUrl(rpcUrl) ?? getDefaultNetwork()).contracts;

const TOKEN_ABI = [
  'function approve(address spender, uint256 amount) returns (bool)',
  'function balanceOf(address account) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
];

const DEX_ABI = [
  'function addLiquidity(uint256 tokenAmount) payable',
  'function buyToken(uint256 minTokenOut) payable returns (uint256)',
  'function buyTokenProtected(uint256 minTokenOut) payable returns (uint256)',
  'function sellToken(uint256 tokenAmount, uint256 minEthOut) returns (uint256)',
  'function getPrice() view returns (uint256)',
  'function getReserves() view returns (uint256,uint256)',
];

type DexKind = 'SimpleDEX' | 'DefenseDEX';
type TxStatus = 'info' | 'pending' | 'success' | 'error';

interface PoolState {
  ethReserve: string;
  tokenReserve: string;
  price: string;
}

interface TxInfo {
  title: string;
  status: TxStatus;
  description?: string;
  hash?: string;
}

interface LiquidityChange {
  before: PoolState;
  after: PoolState;
}

const resolveBrowserRpcUrl = (url: string) => {
  const normalizedUrl = url.trim();
  if (import.meta.env.DEV && LOCAL_RPC_PATTERN.test(normalizedUrl)) {
    return new URL('/rpc', window.location.origin).toString();
  }
  return normalizedUrl;
};

const formatAmount = (value: bigint, fractionDigits = 6) =>
  Number(formatEther(value)).toLocaleString(undefined, {
    maximumFractionDigits: fractionDigits,
  });

const formatPoolState = (ethReserve: bigint, tokenReserve: bigint): PoolState => ({
  ethReserve: `${formatAmount(ethReserve)} ETH`,
  tokenReserve: `${formatAmount(tokenReserve)} MTK`,
  price:
    ethReserve > 0n && tokenReserve > 0n
      ? `${formatAmount((ethReserve * 10n ** 18n) / tokenReserve, 10)} ETH / MTK`
      : '--',
});

const makeAddressError = (label: string, address: string) =>
  `${label} 地址 ${address} 在当前 RPC 链上没有合约代码。请确认已经在这条链部署合约，并填入最新部署地址。`;

const Dex = () => {
  const cachedState = dexStore.load();
  const [rpcUrl, setRpcUrl] = useState(cachedState?.rpcUrl ?? getStoredRpcUrl);
  const [provider, setProvider] = useState<JsonRpcProvider | null>(null);
  const [accounts, setAccounts] = useState<string[]>(cachedState?.accounts ?? []);
  const [selectedAccount, setSelectedAccount] = useState<string | undefined>(cachedState?.selectedAccount);
  const [dexKind, setDexKind] = useState<DexKind>(cachedState?.dexKind ?? 'SimpleDEX');
  const [addresses, setAddresses] = useState(() => cachedState?.addresses ?? getInitialAddresses(getStoredRpcUrl()));
  const [poolState, setPoolState] = useState<PoolState>(cachedState?.poolState ?? {
    ethReserve: '--',
    tokenReserve: '--',
    price: '--',
  });
  const [tokenBalance, setTokenBalance] = useState(cachedState?.tokenBalance ?? '--');
  const [ethBalance, setEthBalance] = useState(cachedState?.ethBalance ?? '--');
  const [connected, setConnected] = useState(cachedState?.connected ?? false);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [liquidityChange, setLiquidityChange] = useState<LiquidityChange | null>(cachedState?.liquidityChange ?? null);
  const [txInfo, setTxInfo] = useState<TxInfo>({
    title: '等待交易',
    status: 'info',
    description: '连接 RPC 并选择账户后即可执行 DEX 操作。',
  });

  useEffect(() => {
    dexStore.save({
      rpcUrl,
      accounts,
      selectedAccount,
      dexKind,
      addresses,
      poolState,
      tokenBalance,
      ethBalance,
      connected,
      txInfo,
      liquidityChange,
    });
  }, [accounts, addresses, connected, dexKind, ethBalance, liquidityChange, poolState, rpcUrl, selectedAccount, tokenBalance, txInfo]);

  const dexAddress = useMemo(() => addresses[dexKind], [addresses, dexKind]);

  const getSigner = useCallback(async () => {
    if (!provider || !selectedAccount) {
      throw new Error('请先连接 RPC 并选择账户。');
    }
    return provider.getSigner(selectedAccount);
  }, [provider, selectedAccount]);

  const refreshState = useCallback(
    async (rpcProvider = provider, account = selectedAccount) => {
      if (!rpcProvider) return;

      try {
        const [dexCode, tokenCode] = await Promise.all([
          rpcProvider.getCode(dexAddress),
          rpcProvider.getCode(addresses.MockToken),
        ]);
        if (dexCode === '0x') {
          throw new Error(makeAddressError(dexKind, dexAddress));
        }
        if (tokenCode === '0x') {
          throw new Error(makeAddressError('MockToken', addresses.MockToken));
        }

        const dex = new Contract(dexAddress, DEX_ABI, rpcProvider);
        const token = new Contract(addresses.MockToken, TOKEN_ABI, rpcProvider);
        const [ethReserve, tokenReserve] = (await dex.getReserves()) as [bigint, bigint];
        const price =
          ethReserve > 0n && tokenReserve > 0n
            ? ((await dex.getPrice()) as bigint)
            : null;

        setPoolState({
          ethReserve: `${formatAmount(ethReserve)} ETH`,
          tokenReserve: `${formatAmount(tokenReserve)} MTK`,
          price: price === null ? '未初始化流动性' : `${formatAmount(price, 10)} ETH / MTK`,
        });

        if (account) {
          const [walletEth, walletToken] = await Promise.all([
            rpcProvider.getBalance(account),
            token.balanceOf(account) as Promise<bigint>,
          ]);
          setEthBalance(`${formatAmount(walletEth)} ETH`);
          setTokenBalance(`${formatAmount(walletToken)} MTK`);
        }
      } catch (error) {
        setPoolState({
          ethReserve: '--',
          tokenReserve: '--',
          price: '--',
        });
        setEthBalance('--');
        setTokenBalance('--');
        const fallback = '读取池子状态失败。请确认 RPC、DEX 地址和 MockToken 地址属于同一次部署。';
        setErrorMessage(error instanceof Error ? error.message : fallback);
      }
    },
    [addresses.MockToken, dexAddress, provider, selectedAccount],
  );

  useEffect(() => {
    if (connected) {
      void refreshState();
    }
  }, [connected, dexKind, selectedAccount, refreshState]);

  const handleConnect = async () => {
    setBusy(true);
    setErrorMessage(null);

    try {
      const nextProvider = new JsonRpcProvider(resolveBrowserRpcUrl(rpcUrl));
      await nextProvider.getNetwork();
      const nextAccounts = (await nextProvider.send('eth_accounts', [])) as string[];
      const networkConfig = getNetworkByRpcUrl(rpcUrl);
      if (networkConfig) {
        setAddresses(networkConfig.contracts);
      }

      setProvider(nextProvider);
      setAccounts(nextAccounts);
      setSelectedAccount(nextAccounts[0]);
      setConnected(true);
      setTxInfo({
        title: 'RPC 已连接',
        status: 'success',
        description: `已读取 ${nextAccounts.length} 个账户。`,
      });
      await refreshState(nextProvider, nextAccounts[0]);
    } catch (error) {
      setProvider(null);
      setAccounts([]);
      setSelectedAccount(undefined);
      setConnected(false);
      setErrorMessage(error instanceof Error ? error.message : 'RPC 连接失败，请检查节点地址。');
    } finally {
      setBusy(false);
    }
  };

  const handleClearCache = () => {
    dexStore.clear();
    setAccounts([]);
    setSelectedAccount(undefined);
    setPoolState({ ethReserve: '--', tokenReserve: '--', price: '--' });
    setTokenBalance('--');
    setEthBalance('--');
    setConnected(false);
    setLiquidityChange(null);
    setErrorMessage(null);
    setTxInfo({
      title: '等待交易',
      status: 'info',
      description: '连接 RPC 并选择账户后即可执行 DEX 操作。',
    });
  };

  const handleAddLiquidity = async (values: { ethAmount: number; tokenAmount: number }) => {
    setBusy(true);
    setErrorMessage(null);
    setTxInfo({ title: '添加流动性', status: 'pending', description: '正在提交授权和流动性交易...' });

    try {
      const signer = await getSigner();
      const token = new Contract(addresses.MockToken, TOKEN_ABI, signer);
      const dex = new Contract(dexAddress, DEX_ABI, signer);
      const [beforeEthReserve, beforeTokenReserve] = (await dex.getReserves()) as [bigint, bigint];
      const tokenAmount = parseEther(String(values.tokenAmount));
      const approveTx = await token.approve(dexAddress, tokenAmount);
      await approveTx.wait();
      const tx = await dex.addLiquidity(tokenAmount, { value: parseEther(String(values.ethAmount)) });
      const receipt = await tx.wait();
      const [afterEthReserve, afterTokenReserve] = (await dex.getReserves()) as [bigint, bigint];

      setTxInfo({
        title: '添加流动性成功',
        status: 'success',
        description: '池子储备已更新。',
        hash: receipt?.hash ?? tx.hash,
      });
      setLiquidityChange({
        before: formatPoolState(beforeEthReserve, beforeTokenReserve),
        after: formatPoolState(afterEthReserve, afterTokenReserve),
      });
      await refreshState();
    } catch (error) {
      const message = error instanceof Error ? error.message : '添加流动性失败。';
      setErrorMessage(message);
      setTxInfo({ title: '添加流动性失败', status: 'error', description: message });
    } finally {
      setBusy(false);
    }
  };

  const handleBuy = async (values: { ethAmount: number; minTokenOut?: number }) => {
    setBusy(true);
    setErrorMessage(null);
    setTxInfo({ title: '买入 Token', status: 'pending', description: '正在提交 ETH -> MTK 兑换...' });

    try {
      const signer = await getSigner();
      const dex = new Contract(dexAddress, DEX_ABI, signer);
      const minOut = parseEther(String(values.minTokenOut ?? 0));
      const ethIn = parseEther(String(values.ethAmount));
      const tx =
        dexKind === 'DefenseDEX'
          ? await dex.buyTokenProtected(minOut, { value: ethIn })
          : await dex.buyToken(minOut, { value: ethIn });
      const receipt = await tx.wait();

      setTxInfo({
        title: '买入成功',
        status: 'success',
        description: `${values.ethAmount} ETH 已兑换为 MTK。`,
        hash: receipt?.hash ?? tx.hash,
      });
      await refreshState();
    } catch (error) {
      const message = error instanceof Error ? error.message : '买入 Token 失败。';
      setErrorMessage(message);
      setTxInfo({ title: '买入失败', status: 'error', description: message });
    } finally {
      setBusy(false);
    }
  };

  const handleSell = async (values: { tokenAmount: number; minEthOut?: number }) => {
    setBusy(true);
    setErrorMessage(null);
    setTxInfo({ title: '卖出 Token', status: 'pending', description: '正在提交 MTK -> ETH 兑换...' });

    try {
      const signer = await getSigner();
      const token = new Contract(addresses.MockToken, TOKEN_ABI, signer);
      const dex = new Contract(dexAddress, DEX_ABI, signer);
      const tokenAmount = parseEther(String(values.tokenAmount));
      const approveTx = await token.approve(dexAddress, tokenAmount);
      await approveTx.wait();
      const tx = await dex.sellToken(tokenAmount, parseEther(String(values.minEthOut ?? 0)));
      const receipt = await tx.wait();

      setTxInfo({
        title: '卖出成功',
        status: 'success',
        description: `${values.tokenAmount} MTK 已兑换为 ETH。`,
        hash: receipt?.hash ?? tx.hash,
      });
      await refreshState();
    } catch (error) {
      const message = error instanceof Error ? error.message : '卖出 Token 失败。';
      setErrorMessage(message);
      setTxInfo({ title: '卖出失败', status: 'error', description: message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="DEX 交易"
        description="基于 SimpleDEX / DefenseDEX 的恒定乘积做市演示，支持流动性注入和 ETH-MTK 兑换。"
        extra={<Tag color={connected ? 'green' : 'default'}>{connected ? '已连接' : '未连接'}</Tag>}
      />

      <Space orientation="vertical" size={16} style={{ width: '100%' }}>
        <Card title="连接与合约配置">
          <Space orientation="vertical" size={16} style={{ width: '100%' }}>
            <Row gutter={[16, 16]}>
              <Col xs={24} lg={12}>
                <Space.Compact style={{ width: '100%' }}>
                  <Button disabled>RPC</Button>
                  <Input
                    value={rpcUrl}
                    onChange={(event) => setRpcUrl(event.target.value)}
                  />
                </Space.Compact>
              </Col>
              <Col xs={24} lg={6}>
                <Button type="primary" icon={<ApiOutlined />} loading={busy} onClick={handleConnect}>
                  连接
                </Button>
              </Col>
              <Col xs={24} lg={6}>
                <Button icon={<ReloadOutlined />} disabled={!connected} onClick={() => void refreshState()}>
                  刷新池子
                </Button>
              </Col>
            </Row>

            <Row gutter={[16, 16]}>
              <Col xs={24} lg={8}>
                <Select
                  style={{ width: '100%' }}
                  placeholder="选择交易账户"
                  value={selectedAccount}
                  onChange={setSelectedAccount}
                  options={accounts.map((account) => ({ label: account, value: account }))}
                />
              </Col>
              <Col xs={24} lg={8}>
                <Radio.Group value={dexKind} onChange={(event) => setDexKind(event.target.value)}>
                  <Radio.Button value="SimpleDEX">SimpleDEX</Radio.Button>
                  <Radio.Button value="DefenseDEX">DefenseDEX</Radio.Button>
                </Radio.Group>
              </Col>
              <Col xs={24} lg={8}>
                <Space.Compact style={{ width: '100%' }}>
                  <Button disabled>{dexKind}</Button>
                  <Input
                    value={dexAddress}
                    onChange={(event) =>
                      setAddresses((current) => ({
                        ...current,
                        [dexKind]: event.target.value,
                      }))
                    }
                  />
                </Space.Compact>
              </Col>
            </Row>

            <Space.Compact style={{ width: '100%' }}>
              <Button disabled>MockToken</Button>
              <Input
                value={addresses.MockToken}
                onChange={(event) =>
                  setAddresses((current) => ({
                    ...current,
                    MockToken: event.target.value,
                  }))
                }
              />
            </Space.Compact>
          </Space>
        </Card>

        {errorMessage ? <Alert type="error" showIcon title="操作失败" description={errorMessage} /> : null}

        <Row gutter={[16, 16]}>
          <Col xs={24} md={12} xl={6}>
            <Card>
              <Statistic title="ETH 储备" value={poolState.ethReserve} />
            </Card>
          </Col>
          <Col xs={24} md={12} xl={6}>
            <Card>
              <Statistic title="MTK 储备" value={poolState.tokenReserve} />
            </Card>
          </Col>
          <Col xs={24} md={12} xl={6}>
            <Card>
              <Statistic title="当前价格" value={poolState.price} />
            </Card>
          </Col>
          <Col xs={24} md={12} xl={6}>
            <Card>
              <Space orientation="vertical" size={4}>
                <Text type="secondary">账户余额</Text>
                <Text strong>{ethBalance}</Text>
                <Text strong>{tokenBalance}</Text>
              </Space>
            </Card>
          </Col>
        </Row>

        {liquidityChange ? (
          <Card title="储备量变化">
            <Row gutter={[16, 16]}>
              <Col xs={24} md={12}>
                <Card size="small" title="Before">
                  <Statistic title="ETH Reserve" value={liquidityChange.before.ethReserve} />
                  <Statistic title="Token Reserve" value={liquidityChange.before.tokenReserve} />
                  <Statistic title="Price" value={liquidityChange.before.price} />
                </Card>
              </Col>
              <Col xs={24} md={12}>
                <Card size="small" title="After">
                  <Statistic title="ETH Reserve" value={liquidityChange.after.ethReserve} />
                  <Statistic title="Token Reserve" value={liquidityChange.after.tokenReserve} />
                  <Statistic title="Price" value={liquidityChange.after.price} />
                </Card>
              </Col>
            </Row>
          </Card>
        ) : null}

        <Row gutter={[16, 16]}>
          <Col xs={24} xl={8}>
            <Card title="添加流动性">
              <Form layout="vertical" onFinish={handleAddLiquidity}>
                <Form.Item label="ETH 数量" name="ethAmount" rules={[{ required: true }]}>
                  <InputNumber min={0} step={0.1} style={{ width: '100%' }} />
                </Form.Item>
                <Form.Item label="MTK 数量" name="tokenAmount" rules={[{ required: true }]}>
                  <InputNumber min={0} step={100} style={{ width: '100%' }} />
                </Form.Item>
                <Button block type="primary" htmlType="submit" loading={busy} disabled={!connected}>
                  添加流动性
                </Button>
              </Form>
            </Card>
          </Col>

          <Col xs={24} xl={8}>
            <Card title="买入 Token">
              <Form layout="vertical" onFinish={handleBuy}>
                <Form.Item label="支付 ETH" name="ethAmount" rules={[{ required: true }]}>
                  <InputNumber min={0} step={0.1} style={{ width: '100%' }} />
                </Form.Item>
                <Form.Item label="最少获得 MTK" name="minTokenOut" initialValue={0}>
                  <InputNumber min={0} step={1} style={{ width: '100%' }} />
                </Form.Item>
                <Button block type="primary" icon={<SwapOutlined />} htmlType="submit" loading={busy} disabled={!connected}>
                  ETH 转 MTK
                </Button>
              </Form>
            </Card>
          </Col>

          <Col xs={24} xl={8}>
            <Card title="卖出 Token">
              <Form layout="vertical" onFinish={handleSell}>
                <Form.Item label="卖出 MTK" name="tokenAmount" rules={[{ required: true }]}>
                  <InputNumber min={0} step={1} style={{ width: '100%' }} />
                </Form.Item>
                <Form.Item label="最少获得 ETH" name="minEthOut" initialValue={0}>
                  <InputNumber min={0} step={0.001} style={{ width: '100%' }} />
                </Form.Item>
                <Button block type="primary" icon={<SwapOutlined />} htmlType="submit" loading={busy} disabled={!connected}>
                  MTK 转 ETH
                </Button>
              </Form>
            </Card>
          </Col>
        </Row>

        <DexCard
          title={txInfo.title}
          status={txInfo.status}
          description={txInfo.description}
          hash={txInfo.hash}
          rows={[
            { label: '当前 DEX', value: dexKind },
            { label: '交易账户', value: selectedAccount ?? '--' },
          ]}
        />
        <Card>
          <Button onClick={handleClearCache}>清空 DEX 缓存</Button>
        </Card>
      </Space>
    </>
  );
};

export default Dex;
