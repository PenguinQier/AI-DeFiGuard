import StepExperimentCard from './StepExperimentCard';
import type { StepCardData, StepStatus } from '@/store/mevExperimentStore';

interface Props {
  data: StepCardData | null;
  status?: StepStatus;
  disabled?: boolean;
  loading?: boolean;
  onRun: () => void;
}

const Step2FrontRunCard = (props: Props) => (
  <StepExperimentCard
    index={2}
    title="前置买入"
    description="攻击者先买入 Token，抬高受害者即将面对的成交价格。"
    buttonText="执行前置买入"
    {...props}
  />
);

export default Step2FrontRunCard;
