import { useEffect, useState } from 'react';
import { getProvider } from '@/services';

export const useBlockNumber = (pollMs: number = 0) => {
  const [blockNumber, setBlockNumber] = useState<number | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const provider = getProvider();
    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | null = null;

    const tick = async () => {
      try {
        const n = await provider.getBlockNumber();
        if (!cancelled) setBlockNumber(n);
      } catch (e) {
        if (!cancelled) setError(e as Error);
      }
    };

    tick();
    if (pollMs > 0) {
      timer = setInterval(tick, pollMs);
    }
    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
    };
  }, [pollMs]);

  return { blockNumber, error };
};
