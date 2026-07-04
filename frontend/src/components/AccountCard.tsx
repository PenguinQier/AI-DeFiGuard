import { Card, Space, Typography } from 'antd';
import { WalletOutlined } from '@ant-design/icons';

const { Text } = Typography;

interface AccountCardProps {
  address: string;
  balanceEth: string;
}

const AccountCard = ({ address, balanceEth }: AccountCardProps) => {
  return (
    <Card size="small">
      <Space orientation="vertical" size={6} style={{ width: '100%' }}>
        <Space size={8}>
          <WalletOutlined style={{ color: '#1677ff' }} />
          <Text strong>账户地址</Text>
        </Space>
        <Text code copyable style={{ wordBreak: 'break-all' }}>
          {address}
        </Text>
        <Text type="secondary">ETH 余额</Text>
        <Text strong style={{ fontSize: 18 }}>
          {balanceEth} ETH
        </Text>
      </Space>
    </Card>
  );
};

export default AccountCard;
