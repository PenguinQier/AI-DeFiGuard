export interface AccountInfo {
  address: string;
  balanceWei: bigint;
  balanceEth: string;
}

export interface TxRecord {
  hash: string;
  from: string;
  to: string | null;
  valueWei: bigint;
  blockNumber: number | null;
  status: 'pending' | 'confirmed' | 'failed';
}

export interface BlockSummary {
  number: number;
  hash: string;
  timestamp: number;
  txCount: number;
}
