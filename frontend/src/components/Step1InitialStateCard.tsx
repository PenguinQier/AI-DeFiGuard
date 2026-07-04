import StepExperimentCard from './StepExperimentCard';
import type { StepCardData, StepStatus } from '@/store/mevExperimentStore';

interface Props {
  data: StepCardData | null;
  status?: StepStatus;
  disabled?: boolean;
  loading?: boolean;
  onRun: () => void;
}

const Step1InitialStateCard = (props: Props) => (
  <StepExperimentCard
    index={1}
    title="初始状态"
    description="读取攻击前价格、双方余额和池子储备。"
    buttonText="读取初始状态"
    {...props}
  />
);

export default Step1InitialStateCard;
