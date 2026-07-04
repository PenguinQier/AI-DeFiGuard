import { useEffect, useState } from 'react';
import { Alert, Button, Card, Descriptions, Space, Tag, Typography } from 'antd';
import { WalletOutlined } from '@ant-design/icons';
import { BrowserProvider, formatEther } from 'ethers';

const { Text } = Typography;

interface EthereumProvider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, listener: (...args: unknown[]) => void) => void;
}

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

interface WalletState {
  address: string;
  chainId: string;
  balanceEth: string;
}

const formatChainId = (chainId: bigint) => `${chainId.toString()} (0x${chainId.toString(16)})`;

const MetaMaskConnectCard = () => {
  const [wallet, setWallet] = useState<WalletState | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const readWallet = async (requestAccounts: boolean) => {
    if (!window.ethereum) {
      throw new Error('未检测到 MetaMask。请先安装浏览器插件，并确认当前页面在浏览器中打开。');
    }

    const browserProvider = new BrowserProvider(window.ethereum);
    const accounts = requestAccounts
      ? ((await browserProvider.send('eth_requestAccounts', [])) as string[])
      : ((await browserProvider.send('eth_accounts', [])) as string[]);

    if (!accounts[0]) {
      setWallet(null);
      return;
    }

    const [network, balance] = await Promise.all([
      browserProvider.getNetwork(),
      browserProvider.getBalance(accounts[0]),
    ]);

    setWallet({
      address: accounts[0],
      chainId: formatChainId(network.chainId),
      balanceEth: Number(formatEther(balance)).toFixed(6),
    });
  };

  const handleConnect = async () => {
    setConnecting(true);
    setErrorMessage(null);

    try {
      await readWallet(true);
    } catch (error) {
      setWallet(null);
      setErrorMessage(error instanceof Error ? error.message : 'MetaMask 连接失败。');
    } finally {
      setConnecting(false);
    }
  };

  useEffect(() => {
    if (!window.ethereum) return;

    void readWallet(false).catch(() => {
      setWallet(null);
    });

    const handleAccountsChanged = () => {
      void readWallet(false).catch(() => setWallet(null));
    };
    const handleChainChanged = () => {
      void readWallet(false).catch(() => setWallet(null));
    };

    window.ethereum.on?.('accountsChanged', handleAccountsChanged);
    window.ethereum.on?.('chainChanged', handleChainChanged);

    return () => {
      window.ethereum?.removeListener?.('accountsChanged', handleAccountsChanged);
      window.ethereum?.removeListener?.('chainChanged', handleChainChanged);
    };
  }, []);

  return (
    <Card
      title="MetaMask 钱包连接"
      extra={<Tag color={wallet ? 'green' : 'default'}>{wallet ? '已连接' : '未连接'}</Tag>}
    >
      <Space orientation="vertical" size={16} style={{ width: '100%' }}>
        <Button
          type="primary"
          icon={<WalletOutlined />}
          loading={connecting}
          onClick={() => void handleConnect()}
        >
          连接 MetaMask
        </Button>

        {errorMessage ? <Alert type="error" showIcon title="钱包连接失败" description={errorMessage} /> : null}

        {wallet ? (
          <Descriptions column={1} size="small" bordered>
            <Descriptions.Item label="Wallet Address">
              <Text code copyable style={{ wordBreak: 'break-all' }}>
                {wallet.address}
              </Text>
            </Descriptions.Item>
            <Descriptions.Item label="Chain ID">{wallet.chainId}</Descriptions.Item>
            <Descriptions.Item label="Balance">{wallet.balanceEth} ETH</Descriptions.Item>
          </Descriptions>
        ) : (
          <Text type="secondary">
            点击按钮会调用 MetaMask 的 eth_requestAccounts，并触发浏览器钱包授权弹窗。
          </Text>
        )}
      </Space>
    </Card>
  );
};

export default MetaMaskConnectCard;
