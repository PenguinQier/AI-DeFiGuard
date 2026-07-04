import type { AttackReportView } from '@/components';
import type { ContractAddresses } from '@/config/network';

const STORAGE_KEY = 'ai-defiguard.mev.stepExperiment';

export type StepStatus = 'wait' | 'process' | 'finish';

export interface StepMetric {
  label: string;
  value: string;
}

export interface StepCardData {
  status: StepStatus;
  metrics: StepMetric[];
  txHash?: string;
}

export interface MevExperimentState {
  rpcUrl: string;
  accounts: string[];
  attacker?: string;
  victim?: string;
  addresses: ContractAddresses;
  attackerEthIn: number;
  victimEthIn: number;
  minTokenOut: number;
  step1Data: StepCardData | null;
  step2Data: StepCardData | null;
  step3Data: StepCardData | null;
  step4Data: StepCardData | null;
  step5Data: StepCardData | null;
  attackReport: AttackReportView | null;
  attackTime?: string;
  logs: string[];
  connected: boolean;
}

const serialize = (state: MevExperimentState) =>
  JSON.stringify(state, (_, value) =>
    typeof value === 'bigint' ? { __type: 'bigint', value: value.toString() } : value,
  );

const deserialize = (raw: string) =>
  JSON.parse(raw, (_, value) => {
    if (value && typeof value === 'object' && value.__type === 'bigint') {
      return BigInt(value.value);
    }
    return value;
  }) as MevExperimentState;

export const mevExperimentStore = {
  load: () => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    try {
      return deserialize(raw);
    } catch {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
  },
  save: (state: MevExperimentState) => {
    localStorage.setItem(STORAGE_KEY, serialize(state));
  },
  clear: () => {
    localStorage.removeItem(STORAGE_KEY);
  },
};
