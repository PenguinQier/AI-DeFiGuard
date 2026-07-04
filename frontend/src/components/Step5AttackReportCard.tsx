import { Button, Space } from 'antd';
import AttackReportCard from './AttackReportCard';
import StepExperimentCard from './StepExperimentCard';
import type { AttackReportView } from './AttackReportCard';
import type { StepCardData, StepStatus } from '@/store/mevExperimentStore';

interface Props {
  data: StepCardData | null;
  report: AttackReportView | null;
  status?: StepStatus;
  disabled?: boolean;
  loading?: boolean;
  onRun: () => void;
  onCopy: () => void;
  onExport: () => void;
}

const Step5AttackReportCard = ({
  report,
  onCopy,
  onExport,
  ...props
}: Props) => (
  <StepExperimentCard
    index={5}
    title="攻击报告"
    description="汇总攻击前后价格、攻击者利润、受害者损失和价格冲击。"
    buttonText="生成攻击报告"
    {...props}
    extra={
      <Space orientation="vertical" size={12} style={{ width: '100%' }}>
        <AttackReportCard report={report} />
        <Space>
          <Button disabled={!report} onClick={onCopy}>
            复制报告
          </Button>
          <Button disabled={!report} onClick={onExport}>
            导出报告
          </Button>
        </Space>
      </Space>
    }
  />
);

export default Step5AttackReportCard;
