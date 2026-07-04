import { JsonRpcProvider } from 'ethers';
import { getDefaultNetwork } from '@/config/network';

const DEFAULT_RPC = import.meta.env.VITE_RPC_URL ?? getDefaultNetwork().rpcUrl;
const RPC_STORAGE_KEY = 'ai-defiguard.rpcUrl';

let provider: JsonRpcProvider | null = null;
let providerRpcUrl = '';

export const resolveBrowserRpcUrl = (rpcUrl: string) => {
  const normalizedUrl = rpcUrl.trim();
  if (import.meta.env.DEV && /^https?:\/\/(127\.0\.0\.1|localhost):8545\/?$/i.test(normalizedUrl)) {
    return new URL('/rpc', window.location.origin).toString();
  }
  return normalizedUrl;
};

export const getStoredRpcUrl = () => localStorage.getItem(RPC_STORAGE_KEY) ?? DEFAULT_RPC;

export const setStoredRpcUrl = (rpcUrl: string) => {
  localStorage.setItem(RPC_STORAGE_KEY, rpcUrl);
};

//这里用ethers.js的JsonRpcProvider连接 HTTP-RPC，例如http://127.0.0.1:8888。
//后续所有链上读取都会通过 JSON-RPC 请求发给 Geth。
export const getProvider = (rpcUrl: string = DEFAULT_RPC): JsonRpcProvider => {
  const resolvedUrl = resolveBrowserRpcUrl(rpcUrl);
  if (!provider || providerRpcUrl !== resolvedUrl) {
    provider = new JsonRpcProvider(resolvedUrl);
    providerRpcUrl = resolvedUrl;
  }
  return provider;
};

export const resetProvider = () => {
  provider = null;
  providerRpcUrl = '';
};
