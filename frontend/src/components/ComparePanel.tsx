import { Card, Col, Row, Statistic, Tag } from 'antd';
import type { AttackReportView } from './AttackReportCard';
import type { DefenseReportView } from './DefenseReportCard';

interface ComparePanelProps {
  attackReport: AttackReportView | null;
  defenseReport: DefenseReportView | null;
}

const ComparePanel = ({ attackReport, defenseReport }: ComparePanelProps) => {
  return (
    <Card title="对比分析">
      <Row gutter={[16, 16]}>
        <Col xs={24} md={12}>
          <Card size="small" title="SimpleDEX 攻击结果">
            <Statistic
              title="攻击状态"
              valueRender={() => (
                <Tag color={attackReport?.success ? 'red' : 'default'}>
                  {attackReport ? (attackReport.success ? '攻击成功' : '攻击失败') : '--'}
                </Tag>
              )}
            />
            <Statistic title="攻击者利润" value={attackReport?.attackerProfit ?? '--'} />
            <Statistic title="受害者损失" value={attackReport?.victimLoss ?? '--'} />
            <Statistic title="价格变化" value={attackReport?.priceChange ?? '--'} />
            <Statistic title="攻击前价格" value={attackReport?.priceBefore ?? '--'} />
            <Statistic title="攻击后价格" value={attackReport?.priceAfter ?? '--'} />
          </Card>
        </Col>
        <Col xs={24} md={12}>
          <Card size="small" title="DefenseDEX 防御结果">
            <Statistic
              title="防御后攻击状态"
              valueRender={() => (
                <Tag color={defenseReport?.success ? 'red' : 'green'}>
                  {defenseReport ? (defenseReport.success ? '仍有风险' : '已阻断') : '--'}
                </Tag>
              )}
            />
            <Statistic title="攻击者利润" value={defenseReport?.attackerProfit ?? '--'} />
            <Statistic title="受害者损失" value={defenseReport?.victimLoss ?? '--'} />
            <Statistic title="价格变化" value={defenseReport?.priceChange ?? '--'} />
            <Statistic title="攻击前价格" value={defenseReport?.priceBefore ?? '--'} />
            <Statistic title="防御后价格" value={defenseReport?.priceAfter ?? '--'} />
            <Statistic
              title="防御触发"
              valueRender={() => (
                <Tag color={defenseReport?.slippageTriggered ? 'gold' : 'default'}>
                  {defenseReport ? (defenseReport.slippageTriggered ? '滑点保护' : '未触发') : '--'}
                </Tag>
              )}
            />
          </Card>
        </Col>
      </Row>
    </Card>
  );
};

export default ComparePanel;
