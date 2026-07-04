import { Button, Card, Descriptions, Space, Tag, Typography } from 'antd';
import type { StepCardData, StepStatus } from '@/store/mevExperimentStore';

const { Text } = Typography;

interface StepExperimentCardProps {
  index: number;
  title: string;
  description: string;
  buttonText: string;
  data: StepCardData | null;
  status?: StepStatus;
  disabled?: boolean;
  loading?: boolean;
  onRun: () => void;
  extra?: React.ReactNode;
}

const statusConfig: Record<StepStatus, { color: string; text: string }> = {
  wait: { color: 'default', text: '未开始' },
  process: { color: 'processing', text: '进行中' },
  finish: { color: 'success', text: '已完成' },
};

const StepExperimentCard = ({
  index,
  title,
  description,
  buttonText,
  data,
  status,
  disabled,
  loading,
  onRun,
  extra,
}: StepExperimentCardProps) => {
  const currentStatus = status ?? data?.status ?? 'wait';
  const config = statusConfig[currentStatus];

  return (
    <Card
      title={`Step${index} ${title}`}
      extra={<Tag color={config.color}>{config.text}</Tag>}
    >
      <Space orientation="vertical" size={12} style={{ width: '100%' }}>
        <Text type="secondary">{description}</Text>
        <Button type="primary" loading={loading} disabled={disabled} onClick={onRun}>
          {buttonText}
        </Button>
        {data?.metrics?.length ? (
          <Descriptions column={1} size="small" bordered>
            {data.metrics.map((metric) => (
              <Descriptions.Item key={metric.label} label={metric.label}>
                {metric.value}
              </Descriptions.Item>
            ))}
            {data.txHash ? (
              <Descriptions.Item label="交易哈希">
                <Text code copyable style={{ wordBreak: 'break-all' }}>
                  {data.txHash}
                </Text>
              </Descriptions.Item>
            ) : null}
          </Descriptions>
        ) : (
          <Text type="secondary">等待执行本步骤。</Text>
        )}
        {extra}
      </Space>
    </Card>
  );
};

export default StepExperimentCard;
