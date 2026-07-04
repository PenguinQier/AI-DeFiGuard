import StepExperimentCard from './StepExperimentCard';
import type { StepCardData, StepStatus } from '@/store/mevExperimentStore';

interface Props {
  data: StepCardData | null;
  status?: StepStatus;
  disabled?: boolean;
  loading?: boolean;
  onRun: () => void;
}

const Step4BackRunCard = (props: Props) => (
  <StepExperimentCard
    index={4}
    title="后置卖出"
    description="攻击者卖出前置买入得到的 Token，把价格变化转换为 ETH 利润。"
    buttonText="执行后置卖出"
    {...props}
  />
);

export default Step4BackRunCard;
