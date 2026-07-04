import addressesByNetwork from '@/contracts/addresses.json';

export type SupportedNetworkName = 'localhost' | 'geth';

export interface ContractAddresses {
  MockToken: string;
  SimpleDEX: string;
  DefenseDEX: string;
  MultiCall: string;
  MEVSimulator: string;
}

export interface NetworkConfig {
  name: SupportedNetworkName;
  label: string;
  rpcUrl: string;
  chainId: number;
  contracts: ContractAddresses;
}

const emptyContracts: ContractAddresses = {
  MockToken: '',
  SimpleDEX: '',
  DefenseDEX: '',
  MultiCall: '',
  MEVSimulator: '',
};

type AddressBook = Partial<Record<SupportedNetworkName, Partial<NetworkConfig>>>;

const addressBook = addressesByNetwork as AddressBook;

export const NETWORKS: Record<SupportedNetworkName, NetworkConfig> = {
  localhost: {
    name: 'localhost',
    label: 'Hardhat Localhost',
    rpcUrl: 'http://127.0.0.1:8545',
    chainId: 31337,
    contracts: {
      ...emptyContracts,
      ...addressBook.localhost?.contracts,
    },
  },
  geth: {
    name: 'geth',
    label: 'Geth Dev Chain',
    rpcUrl: 'http://127.0.0.1:8888',
    chainId: 1337,
    contracts: {
      ...emptyContracts,
      ...addressBook.geth?.contracts,
    },
  },
};

export const getNetworkByChainId = (chainId: bigint | number | string) => {
  const normalizedChainId = Number(chainId);
  return Object.values(NETWORKS).find((network) => network.chainId === normalizedChainId);
};

export const getNetworkByRpcUrl = (rpcUrl: string) => {
  const normalizedRpcUrl = rpcUrl.trim().replace(/\/$/, '');
  return Object.values(NETWORKS).find(
    (network) => network.rpcUrl.replace(/\/$/, '') === normalizedRpcUrl,
  );
};

export const getDefaultNetwork = () => NETWORKS.localhost;
