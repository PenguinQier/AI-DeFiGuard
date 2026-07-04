import { Card, Descriptions, Tag } from 'antd';

export interface AttackReportView {
  title: string;
  priceBefore: string;
  priceAfter: string;
  attackerProfit: string;
  victimLoss: string;
  priceChange: string;
  success: boolean;
}

interface AttackReportCardProps {
  report: AttackReportView | null;
}

const AttackReportCard = ({ report }: AttackReportCardProps) => {
  return (
    <Card title="Attack Report">
      {report ? (
        <Descriptions column={1} size="small" bordered>
          <Descriptions.Item label="攻击状态">
            <Tag color={report.success ? 'red' : 'green'}>
              {report.success ? '攻击成功' : '攻击失败'}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="攻击前价格">{report.priceBefore}</Descriptions.Item>
          <Descriptions.Item label="攻击后价格">{report.priceAfter}</Descriptions.Item>
          <Descriptions.Item label="攻击者利润">{report.attackerProfit}</Descriptions.Item>
          <Descriptions.Item label="受害者损失">{report.victimLoss}</Descriptions.Item>
          <Descriptions.Item label="价格变化率">{report.priceChange}</Descriptions.Item>
        </Descriptions>
      ) : (
        <span style={{ color: '#9ca3af' }}>运行 MEV 实验后展示普通 DEX 攻击结果。</span>
      )}
    </Card>
  );
};

export default AttackReportCard;
