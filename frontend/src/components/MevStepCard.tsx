import { Card, Space, Tag, Typography } from 'antd';

const { Text, Paragraph } = Typography;

export type MevStepStatus = 'wait' | 'process' | 'finish' | 'error';

interface MevStepCardProps {
  index: number;
  title: string;
  status: MevStepStatus;
  description: string;
  metrics?: Array<{
    label: string;
    value: string;
  }>;
}

const statusColor: Record<MevStepStatus, string> = {
  wait: 'default',
  process: 'processing',
  finish: 'success',
  error: 'error',
};

const statusText: Record<MevStepStatus, string> = {
  wait: '等待',
  process: '执行中',
  finish: '完成',
  error: '失败',
};

const MevStepCard = ({ index, title, status, description, metrics = [] }: MevStepCardProps) => {
  return (
    <Card
      size="small"
      title={`Step ${index}. ${title}`}
      extra={<Tag color={statusColor[status]}>{statusText[status]}</Tag>}
    >
      <Space orientation="vertical" size={8} style={{ width: '100%' }}>
        <Paragraph type="secondary" style={{ margin: 0 }}>
          {description}
        </Paragraph>
        {metrics.map((metric) => (
          <div
            key={metric.label}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <Text type="secondary">{metric.label}</Text>
            <Text strong>{metric.value}</Text>
          </div>
        ))}
      </Space>
    </Card>
  );
};

export default MevStepCard;
