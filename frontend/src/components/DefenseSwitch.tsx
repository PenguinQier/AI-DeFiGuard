import { Card, Space, Switch, Tag, Typography } from 'antd';

const { Text } = Typography;

interface DefenseSwitchProps {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
}

const DefenseSwitch = ({ enabled, onChange }: DefenseSwitchProps) => {
  return (
    <Card>
      <Space align="center" size={16}>
        <Text strong>Defense Mode</Text>
        <Switch checked={enabled} onChange={onChange} checkedChildren="ON" unCheckedChildren="OFF" />
        <Tag color={enabled ? 'green' : 'default'}>
          {enabled ? '使用 DefenseDEX' : '使用 SimpleDEX'}
        </Tag>
      </Space>
    </Card>
  );
};

export default DefenseSwitch;
