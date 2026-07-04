import StepExperimentCard from './StepExperimentCard';
import type { StepCardData, StepStatus } from '@/store/mevExperimentStore';

interface Props {
  data: StepCardData | null;
  status?: StepStatus;
  disabled?: boolean;
  loading?: boolean;
  onRun: () => void;
}

const Step3VictimBuyCard = (props: Props) => (
  <StepExperimentCard
    index={3}
    title="受害者买入"
    description="受害者在被抬高后的价格买入 Token，获得数量减少。"
    buttonText="执行受害者买入"
    {...props}
  />
);

export default Step3VictimBuyCard;
