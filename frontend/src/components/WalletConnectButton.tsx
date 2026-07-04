import { Button, Dropdown, Space, Tag, Tooltip, message, type MenuProps } from 'antd';
import { DisconnectOutlined, WalletOutlined } from '@ant-design/icons';
import { useBlockchain } from '@/context/BlockchainContext';

const shortenAddress = (address: string) => `${address.slice(0, 6)}...${address.slice(-4)}`;

const WalletConnectButton = () => {
  const [messageApi, contextHolder] = message.useMessage();
  const {
    walletAddress,
    walletChainId,
    isWalletConnected,
    isConnectingWallet,
    connectWallet,
    disconnectWallet,
  } = useBlockchain();

  const handleConnect = async () => {
    try {
      await connectWallet();
      messageApi.success('MetaMask connected');
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : 'MetaMask connection failed');
    }
  };

  const handleDisconnect = () => {
    disconnectWallet();
    messageApi.success('Wallet disconnected');
  };

  const menuItems: MenuProps['items'] = [
    {
      key: 'address',
      disabled: true,
      label: walletAddress ? (
        <span style={{ fontFamily: 'monospace' }}>{walletAddress}</span>
      ) : (
        'No wallet connected'
      ),
    },
    {
      type: 'divider',
    },
    {
      key: 'disconnect',
      icon: <DisconnectOutlined />,
      label: 'Disconnect',
      onClick: handleDisconnect,
    },
  ];

  const walletButton = (
    <Button
      type={isWalletConnected ? 'default' : 'primary'}
      icon={<WalletOutlined />}
      loading={isConnectingWallet}
      onClick={isWalletConnected ? undefined : () => void handleConnect()}
    >
      {walletAddress ? shortenAddress(walletAddress) : 'Connect Wallet'}
    </Button>
  );

  return (
    <>
      {contextHolder}
      <Space size={8} align="center">
        <Tag color={isWalletConnected ? 'green' : 'default'}>
          {walletChainId ? `Wallet ${walletChainId}` : 'Wallet disconnected'}
        </Tag>
        {isWalletConnected ? (
          <Dropdown menu={{ items: menuItems }} trigger={['click']} placement="bottomRight">
            <Tooltip title={walletAddress}>{walletButton}</Tooltip>
          </Dropdown>
        ) : (
          <Tooltip title="Connect MetaMask wallet">{walletButton}</Tooltip>
        )}
      </Space>
    </>
  );
};

export default WalletConnectButton;
