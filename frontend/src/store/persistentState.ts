import type { AttackReportView, DefenseReportView } from '@/components';
import type { ContractAddresses } from '@/config/network';
import type { LastAttackExperiment } from './mevStore';

const STORAGE_PREFIX = 'ai-defiguard.module.';

const loadModuleState = <T>(key: string): T | null => {
  const rawState = localStorage.getItem(`${STORAGE_PREFIX}${key}`);
  if (!rawState) return null;

  try {
    return JSON.parse(rawState, (_, value) => {
      if (value && typeof value === 'object' && value.__type === 'bigint') {
        return BigInt(value.value);
      }
      return value;
    }) as T;
  } catch {
    localStorage.removeItem(`${STORAGE_PREFIX}${key}`);
    return null;
  }
};

const saveModuleState = <T>(key: string, state: T) => {
  localStorage.setItem(
    `${STORAGE_PREFIX}${key}`,
    JSON.stringify(state, (_, value) =>
      typeof value === 'bigint' ? { __type: 'bigint', value: value.toString() } : value,
    ),
  );
};

const clearModuleState = (key: string) => {
  localStorage.removeItem(`${STORAGE_PREFIX}${key}`);
};

export interface PersistedAccount {
  address: string;
  balanceEth: string;
}

export interface AccountsState {
  rpcUrl: string;
  chainId: string | null;
  blockNumber: number | null;
  accounts: PersistedAccount[];
  selectedAccount?: string;
  connected: boolean;
  lastCreatedAccount: string | null;
}

export interface TransferState {
  rpcUrl: string;
  accounts: string[];
  connected: boolean;
  lastHash: string | null;
  transaction: unknown | null;
  receipt: unknown | null;
  confirmations: number | null;
  queryHash?: string;
}

export interface DexState {
  rpcUrl: string;
  accounts: string[];
  selectedAccount?: string;
  dexKind: 'SimpleDEX' | 'DefenseDEX';
  addresses: ContractAddresses;
  poolState: {
    ethReserve: string;
    tokenReserve: string;
    price: string;
  };
  tokenBalance: string;
  ethBalance: string;
  connected: boolean;
  txInfo: {
    title: string;
    status: 'info' | 'pending' | 'success' | 'error';
    description?: string;
    hash?: string;
  };
  liquidityChange?: {
    before: {
      ethReserve: string;
      tokenReserve: string;
      price: string;
    };
    after: {
      ethReserve: string;
      tokenReserve: string;
      price: string;
    };
  } | null;
}

export interface MevState {
  rpcUrl: string;
  accounts: string[];
  attacker?: string;
  victim?: string;
  addresses: ContractAddresses;
  attackerEthIn: number;
  victimEthIn: number;
  minTokenOut: number;
  metrics: {
    priceBefore: string;
    priceAfterBackrun: string;
    attackerProfit: string;
    victimLoss: string;
    priceImpact: string;
  };
  attackReport: AttackReportView | null;
  logs: string[];
  connected: boolean;
  lastAttackTime?: string;
}

export interface DefenseState {
  rpcUrl: string;
  addresses: ContractAddresses;
  connected: boolean;
  defenseMode: boolean;
  simplePrice: string;
  defensePrice: string;
  experiment: LastAttackExperiment | null;
  defenseReport: DefenseReportView | null;
  minTokenOut: number;
}

export interface ExplorerState {
  rpcUrl: string;
  connected: boolean;
  chainId: string;
  latestBlock: number | null;
  blocks: unknown[];
  selectedBlock: unknown | null;
  blockTransactions: unknown[];
  selectedTransaction: unknown | null;
  selectedReceipt: unknown | null;
  transactionConfirmations: number | null;
  searchKeyword: string;
}

export const accountsStore = {
  load: () => loadModuleState<AccountsState>('accounts'),
  save: (state: AccountsState) => saveModuleState('accounts', state),
  clear: () => clearModuleState('accounts'),
};

export const transferStore = {
  load: () => loadModuleState<TransferState>('transfer'),
  save: (state: TransferState) => saveModuleState('transfer', state),
  clear: () => clearModuleState('transfer'),
};

export const dexStore = {
  load: () => loadModuleState<DexState>('dex'),
  save: (state: DexState) => saveModuleState('dex', state),
  clear: () => clearModuleState('dex'),
};

export const mevPageStore = {
  load: () => loadModuleState<MevState>('mev'),
  save: (state: MevState) => saveModuleState('mev', state),
  clear: () => clearModuleState('mev'),
};

export const defenseStore = {
  load: () => loadModuleState<DefenseState>('defense'),
  save: (state: DefenseState) => saveModuleState('defense', state),
  clear: () => clearModuleState('defense'),
};

export const explorerStore = {
  load: () => loadModuleState<ExplorerState>('explorer'),
  save: (state: ExplorerState) => saveModuleState('explorer', state),
  clear: () => clearModuleState('explorer'),
};
