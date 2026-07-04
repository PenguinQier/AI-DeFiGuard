import { Card, Space, Tag, Typography } from 'antd';

const { Text, Paragraph } = Typography;

type DexCardStatus = 'info' | 'pending' | 'success' | 'error';

interface DexCardProps {
  title: string;
  status: DexCardStatus;
  description?: string;
  hash?: string;
  rows?: Array<{
    label: string;
    value: string;
  }>;
}

const statusColor: Record<DexCardStatus, string> = {
  info: 'blue',
  pending: 'gold',
  success: 'green',
  error: 'red',
};

const statusText: Record<DexCardStatus, string> = {
  info: '信息',
  pending: '执行中',
  success: '成功',
  error: '失败',
};

const DexCard = ({ title, status, description, hash, rows = [] }: DexCardProps) => {
  return (
    <Card
      size="small"
      title={title}
      extra={<Tag color={statusColor[status]}>{statusText[status]}</Tag>}
    >
      <Space orientation="vertical" size={8} style={{ width: '100%' }}>
        {description ? (
          <Paragraph type="secondary" style={{ margin: 0 }}>
            {description}
          </Paragraph>
        ) : null}
        {rows.map((row) => (
          <div
            key={row.label}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <Text type="secondary">{row.label}</Text>
            <Text strong>{row.value}</Text>
          </div>
        ))}
        {hash ? (
          <Text code copyable style={{ wordBreak: 'break-all' }}>
            {hash}
          </Text>
        ) : null}
      </Space>
    </Card>
  );
};

export default DexCard;
