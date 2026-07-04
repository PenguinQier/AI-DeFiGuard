import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { BrowserProvider, type JsonRpcSigner } from 'ethers';

interface EthereumProvider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, listener: (...args: unknown[]) => void) => void;
}

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

interface BlockchainContextValue {
  walletAddress: string | null;
  walletChainId: string | null;
  isWalletConnected: boolean;
  walletProvider: BrowserProvider | null;
  signer: JsonRpcSigner | null;
  isConnectingWallet: boolean;
  walletError: string | null;
  connectWallet: () => Promise<void>;
  disconnectWallet: () => void;
  resetWallet: () => void;
}

const BlockchainContext = createContext<BlockchainContextValue | undefined>(undefined);

const formatChainId = (chainId: bigint) => `0x${chainId.toString(16)}`;

export const BlockchainProvider = ({ children }: { children: ReactNode }) => {
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [walletChainId, setWalletChainId] = useState<string | null>(null);
  const [walletProvider, setWalletProvider] = useState<BrowserProvider | null>(null);
  const [signer, setSigner] = useState<JsonRpcSigner | null>(null);
  const [isConnectingWallet, setIsConnectingWallet] = useState(false);
  const [walletError, setWalletError] = useState<string | null>(null);
  const userConnectedRef = useRef(false);

  const resetWallet = useCallback(() => {
    setWalletAddress(null);
    setWalletChainId(null);
    setWalletProvider(null);
    setSigner(null);
    setWalletError(null);
  }, []);

  const disconnectWallet = useCallback(() => {
    userConnectedRef.current = false;
    resetWallet();
  }, [resetWallet]);

  const loadWallet = useCallback(async (requestAccounts: boolean) => {
    if (!window.ethereum) {
      throw new Error('Please install MetaMask');
    }

    const provider = new BrowserProvider(window.ethereum);
    const accounts = requestAccounts
      ? ((await provider.send('eth_requestAccounts', [])) as string[])
      : ((await provider.send('eth_accounts', [])) as string[]);

    if (!accounts[0]) {
      resetWallet();
      return;
    }

    const [network, nextSigner] = await Promise.all([
      provider.getNetwork(),
      provider.getSigner(accounts[0]),
    ]);

    setWalletProvider(provider);
    setSigner(nextSigner);
    setWalletAddress(accounts[0]);
    setWalletChainId(formatChainId(network.chainId));
  }, [resetWallet]);

  const connectWallet = useCallback(async () => {
    setIsConnectingWallet(true);
    setWalletError(null);

    try {
      await loadWallet(true);
      userConnectedRef.current = true;
    } catch (error) {
      userConnectedRef.current = false;
      resetWallet();
      const message = error instanceof Error ? error.message : 'MetaMask connection failed';
      setWalletError(message);
      throw new Error(message);
    } finally {
      setIsConnectingWallet(false);
    }
  }, [loadWallet, resetWallet]);

  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = () => {
      if (!userConnectedRef.current) return;
      void loadWallet(false).catch(() => resetWallet());
    };
    const handleChainChanged = () => {
      if (!userConnectedRef.current) return;
      void loadWallet(false).catch(() => resetWallet());
    };

    window.ethereum.on?.('accountsChanged', handleAccountsChanged);
    window.ethereum.on?.('chainChanged', handleChainChanged);

    return () => {
      window.ethereum?.removeListener?.('accountsChanged', handleAccountsChanged);
      window.ethereum?.removeListener?.('chainChanged', handleChainChanged);
    };
  }, [loadWallet, resetWallet]);

  const value = useMemo<BlockchainContextValue>(
    () => ({
      walletAddress,
      walletChainId,
      isWalletConnected: Boolean(walletAddress),
      walletProvider,
      signer,
      isConnectingWallet,
      walletError,
      connectWallet,
      disconnectWallet,
      resetWallet,
    }),
    [
      connectWallet,
      disconnectWallet,
      isConnectingWallet,
      resetWallet,
      signer,
      walletAddress,
      walletChainId,
      walletError,
      walletProvider,
    ],
  );

  return <BlockchainContext.Provider value={value}>{children}</BlockchainContext.Provider>;
};

export const useBlockchain = () => {
  const context = useContext(BlockchainContext);
  if (!context) {
    throw new Error('useBlockchain must be used within BlockchainProvider');
  }
  return context;
};
