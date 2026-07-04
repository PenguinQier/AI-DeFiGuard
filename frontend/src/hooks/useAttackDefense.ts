import { useCallback, useState } from 'react';
import { Contract, formatEther, parseEther } from 'ethers';
import type { DefenseReportView } from '@/components';
import { getProvider } from '@/services';
import type { LastAttackParams } from '@/store/mevStore';

const DEX_ABI = [
  'function getReserves() view returns (uint256,uint256)',
  'function isTradeSafe(uint256 ethAmount, uint256 minTokenOut) view returns (bool safe, uint256 expectedOut)',
];

export interface DefenseAnalysisInput extends LastAttackParams {
  minTokenOut: number;
}

const formatAmount = (value: bigint, fractionDigits = 6) =>
  Number(formatEther(value)).toLocaleString(undefined, {
    maximumFractionDigits: fractionDigits,
  });

const amountOut = (amountIn: bigint, reserveIn: bigint, reserveOut: bigint) => {
  if (amountIn === 0n || reserveIn === 0n || reserveOut === 0n) return 0n;
  return (amountIn * reserveOut) / (reserveIn + amountIn);
};

const priceOf = (ethReserve: bigint, tokenReserve: bigint) => {
  if (tokenReserve === 0n) return 0n;
  return (ethReserve * 10n ** 18n) / tokenReserve;
};

export const useAttackDefense = (initialDefenseReport: DefenseReportView | null = null) => {
  const [defenseReport, setDefenseReport] = useState<DefenseReportView | null>(initialDefenseReport);
  const [loading, setLoading] = useState(false);

  const runDefenseAnalysis = useCallback(async (input: DefenseAnalysisInput) => {
    setLoading(true);

    try {
      const provider = getProvider(input.rpcUrl);
      const attackerIn = parseEther(String(input.attackerEthIn));
      const victimIn = parseEther(String(input.victimEthIn));
      const minTokenOut = parseEther(String(input.minTokenOut));
      const defenseDex = new Contract(input.addresses.DefenseDEX, DEX_ABI, provider);
      const [ethReserve, tokenReserve] = (await defenseDex.getReserves()) as [bigint, bigint];

      const defensePriceBefore = priceOf(ethReserve, tokenReserve);
      const cleanVictimOut = amountOut(victimIn, ethReserve, tokenReserve);
      const attackerTokens = amountOut(attackerIn, ethReserve, tokenReserve);
      const ethAfterFront = ethReserve + attackerIn;
      const tokenAfterFront = tokenReserve - attackerTokens;
      const victimOutAfterFront = amountOut(victimIn, ethAfterFront, tokenAfterFront);
      const priceAfterFront = priceOf(ethAfterFront, tokenAfterFront);
      const [, expectedOut] = (await defenseDex.isTradeSafe(victimIn, minTokenOut)) as [boolean, bigint];
      const slippageTriggered = minTokenOut > 0n && victimOutAfterFront < minTokenOut;
      const defenseLoss =
        cleanVictimOut > victimOutAfterFront ? cleanVictimOut - victimOutAfterFront : 0n;
      const priceChange =
        defensePriceBefore === 0n
          ? 0n
          : ((priceAfterFront - defensePriceBefore) * 10_000n) / defensePriceBefore;

      const nextDefenseReport: DefenseReportView = {
        title: 'DefenseDEX',
        priceBefore: `${formatAmount(defensePriceBefore, 10)} ETH / MTK`,
        priceAfter: slippageTriggered
          ? `${formatAmount(defensePriceBefore, 10)} ETH / MTK`
          : `${formatAmount(priceAfterFront, 10)} ETH / MTK`,
        attackerProfit: slippageTriggered ? '0 ETH' : '存在风险',
        victimLoss: slippageTriggered ? '0 MTK' : `${formatAmount(defenseLoss)} MTK`,
        priceChange: slippageTriggered ? '0 bps' : `${priceChange.toString()} bps`,
        success: !slippageTriggered,
        slippageTriggered,
        expectedOut: `${formatAmount(minTokenOut === 0n ? expectedOut : minTokenOut)} MTK`,
        actualOut: `${formatAmount(victimOutAfterFront)} MTK`,
      };

      setDefenseReport(nextDefenseReport);
      return nextDefenseReport;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    defenseReport,
    loading,
    runDefenseAnalysis,
    setDefenseReport,
  };
};
