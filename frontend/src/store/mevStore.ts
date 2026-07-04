import type { ContractAddresses } from '@/config/network';
import type { AttackReportView } from '@/components';

const ATTACK_EXPERIMENT_KEY = 'ai-defiguard.lastAttackExperiment';

export interface LastAttackParams {
  rpcUrl: string;
  addresses: ContractAddresses;
  attacker: string;
  victim: string;
  attackerEthIn: number;
  victimEthIn: number;
  minTokenOut: number;
}

export interface LastAttackExperiment {
  lastAttackParams: LastAttackParams;
  lastAttackReport: AttackReportView;
  lastAttackTime: string;
}

export const saveAttackExperiment = (experiment: LastAttackExperiment) => {
  localStorage.setItem(ATTACK_EXPERIMENT_KEY, JSON.stringify(experiment));
};

export const loadAttackExperiment = (): LastAttackExperiment | null => {
  const rawExperiment = localStorage.getItem(ATTACK_EXPERIMENT_KEY);
  if (!rawExperiment) return null;

  try {
    return JSON.parse(rawExperiment) as LastAttackExperiment;
  } catch {
    localStorage.removeItem(ATTACK_EXPERIMENT_KEY);
    return null;
  }
};

export const clearAttackExperiment = () => {
  localStorage.removeItem(ATTACK_EXPERIMENT_KEY);
};
