import { Card, Descriptions, Tag } from 'antd';
import type { AttackReportView } from './AttackReportCard';

export interface DefenseReportView extends AttackReportView {
  slippageTriggered: boolean;
  expectedOut: string;
  actualOut: string;
}

interface DefenseReportCardProps {
  report: DefenseReportView | null;
}

const DefenseReportCard = ({ report }: DefenseReportCardProps) => {
  return (
    <Card title="Defense Report">
      {report ? (
        <Descriptions column={1} size="small" bordered>
          <Descriptions.Item label="防御后攻击状态">
            <Tag color={report.success ? 'red' : 'green'}>
              {report.success ? '仍有风险' : '攻击失败'}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="滑点保护">
            <Tag color={report.slippageTriggered ? 'gold' : 'default'}>
              {report.slippageTriggered ? '已触发' : '未触发'}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="攻击前价格">{report.priceBefore}</Descriptions.Item>
          <Descriptions.Item label="防御后价格">{report.priceAfter}</Descriptions.Item>
          <Descriptions.Item label="攻击者利润">{report.attackerProfit}</Descriptions.Item>
          <Descriptions.Item label="受害者损失">{report.victimLoss}</Descriptions.Item>
          <Descriptions.Item label="价格变化率">{report.priceChange}</Descriptions.Item>
          <Descriptions.Item label="用户最小可接受 Token">{report.expectedOut}</Descriptions.Item>
          <Descriptions.Item label="攻击后实际可得 Token">{report.actualOut}</Descriptions.Item>
        </Descriptions>
      ) : (
        <span style={{ color: '#9ca3af' }}>点击开始防御分析后展示 DefenseDEX 防御结果。</span>
      )}
    </Card>
  );
};

export default DefenseReportCard;
