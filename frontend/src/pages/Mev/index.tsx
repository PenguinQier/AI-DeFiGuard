import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Input,
  InputNumber,
  Row,
  Select,
  Space,
  Statistic,
  Tag,
  Timeline,
  Typography,
  message,
} from 'antd';
import { ApiOutlined, ReloadOutlined } from '@ant-design/icons';
import { Contract, formatEther, JsonRpcProvider, parseEther } from 'ethers';
import {
  PageHeader,
  Step1InitialStateCard,
  Step2FrontRunCard,
  Step3VictimBuyCard,
  Step4BackRunCard,
  Step5AttackReportCard,
  type AttackReportView,
} from '@/components';
import { getDefaultNetwork, getNetworkByRpcUrl } from '@/config/network';
import { getStoredRpcUrl, resolveBrowserRpcUrl, setStoredRpcUrl } from '@/services';
import { saveAttackExperiment } from '@/store/mevStore';
import {
  mevExperimentStore,
  type MevExperimentState,
  type StepCardData,
} from '@/store/mevExperimentStore';

const { Paragraph, Text } = Typography;

const getInitialAddresses = (rpcUrl: string) =>
  (getNetworkByRpcUrl(rpcUrl) ?? getDefaultNetwork()).contracts;

const DEX_ABI = [
  'function getPrice() view returns (uint256)',
  'function getReserves() view returns (uint256,uint256)',
];

const TOKEN_ABI = ['function balanceOf(address account) view returns (uint256)'];

//MEV 分步接口在前端这里定义
const SIMULATOR_ABI = [
  'function resetExperiment()',
  'function initializeExperiment(address victim,uint256 attackerEthIn,uint256 victimEthIn) returns ((address attacker,address victim,uint256 priceBefore,uint256 priceAfterFrontrun,uint256 priceAfterVictim,uint256 priceAfterBackrun,uint256 attackerEthIn,uint256 attackerTokensBought,uint256 attackerEthOut,int256 attackerProfitWei,uint256 victimEthIn,uint256 victimTokensReceived,uint256 victimTokensExpected,uint256 victimLossTokens,uint256 priceImpactBps,uint8 step,bool active))',
  'function executeFrontRun() payable returns (uint256 tokenOut,uint256 priceAfter)',
  'function executeVictimBuy() payable returns (uint256 tokenOut,uint256 priceAfter)',
  'function executeBackRun() returns (uint256 ethOut,int256 profitWei,uint256 priceAfter)',
  'function generateStepReport() returns ((uint256 priceBefore,uint256 priceAfterFrontrun,uint256 priceAfterVictim,uint256 priceAfterBackrun,uint256 attackerEthIn,uint256 attackerTokensBought,uint256 attackerEthOut,int256 attackerProfitWei,uint256 victimEthIn,uint256 victimTokensReceived,uint256 victimTokensExpected,uint256 victimLossTokens,uint256 priceImpactBps))',
  'function getExperiment(address attacker) view returns ((address attacker,address victim,uint256 priceBefore,uint256 priceAfterFrontrun,uint256 priceAfterVictim,uint256 priceAfterBackrun,uint256 attackerEthIn,uint256 attackerTokensBought,uint256 attackerEthOut,int256 attackerProfitWei,uint256 victimEthIn,uint256 victimTokensReceived,uint256 victimTokensExpected,uint256 victimLossTokens,uint256 priceImpactBps,uint8 step,bool active))',
  'event Step2FrontRun(address indexed attacker,uint256 ethIn,uint256 tokenOut,uint256 priceAfter)',
  'event Step3VictimBuy(address indexed attacker,address indexed victim,uint256 ethIn,uint256 tokenOut,uint256 priceAfter)',
  'event Step4BackRun(address indexed attacker,uint256 tokenIn,uint256 ethOut,int256 profitWei)',
  'event Step5ReportGenerated(address indexed attacker,address indexed victim,int256 profitWei,uint256 victimLossTokens,uint256 priceImpactBps)',
];

interface PoolSnapshot {
  ethReserve: bigint;
  tokenReserve: bigint;
  price: bigint;
}

interface AttackMetrics {
  priceBefore: string;
  priceAfterBackrun: string;
  attackerProfit: string;
  victimLoss: string;
  priceImpact: string;
}

const defaultMetrics: AttackMetrics = {
  priceBefore: '--',
  priceAfterBackrun: '--',
  attackerProfit: '--',
  victimLoss: '--',
  priceImpact: '--',
};

const formatAmount = (value: bigint, fractionDigits = 6) =>
  Number(formatEther(value)).toLocaleString(undefined, {
    maximumFractionDigits: fractionDigits,
  });

const formatSignedEth = (value: bigint) => {
  const prefix = value < 0n ? '-' : '';
  const absolute = value < 0n ? -value : value;
  return `${prefix}${formatAmount(absolute)} ETH`;
};

const formatPrice = (value: bigint) => `${formatAmount(value, 10)} ETH / MTK`;

const priceChange = (before: bigint, after: bigint) => {
  if (before === 0n) return '0 bps';
  const diff = after > before ? after - before : before - after;
  const bps = (diff * 10_000n) / before;
  return `${after >= before ? '+' : '-'}${bps.toString()} bps`;
};

const reportToText = (report: AttackReportView) =>
  [
    `攻击状态：${report.success ? '攻击成功' : '攻击失败'}`,
    `攻击前价格：${report.priceBefore}`,
    `攻击后价格：${report.priceAfter}`,
    `价格变化：${report.priceChange}`,
    `攻击者利润：${report.attackerProfit}`,
    `受害者损失：${report.victimLoss}`,
  ].join('\n');

const Mev = () => {
  const [messageApi, contextHolder] = message.useMessage();
  const cachedState = mevExperimentStore.load();
  const [rpcUrl, setRpcUrl] = useState(cachedState?.rpcUrl ?? getStoredRpcUrl);
  const [provider, setProvider] = useState<JsonRpcProvider | null>(null);
  const [accounts, setAccounts] = useState<string[]>(cachedState?.accounts ?? []);
  const [attacker, setAttacker] = useState<string | undefined>(cachedState?.attacker);
  const [victim, setVictim] = useState<string | undefined>(cachedState?.victim);
  const [addresses, setAddresses] = useState(() => cachedState?.addresses ?? getInitialAddresses(getStoredRpcUrl()));
  const [attackerEthIn, setAttackerEthIn] = useState(cachedState?.attackerEthIn ?? 1);
  const [victimEthIn, setVictimEthIn] = useState(cachedState?.victimEthIn ?? 1);
  const [minTokenOut, setMinTokenOut] = useState(cachedState?.minTokenOut ?? 0);
  const [step1Data, setStep1Data] = useState<StepCardData | null>(cachedState?.step1Data ?? null);
  const [step2Data, setStep2Data] = useState<StepCardData | null>(cachedState?.step2Data ?? null);
  const [step3Data, setStep3Data] = useState<StepCardData | null>(cachedState?.step3Data ?? null);
  const [step4Data, setStep4Data] = useState<StepCardData | null>(cachedState?.step4Data ?? null);
  const [step5Data, setStep5Data] = useState<StepCardData | null>(cachedState?.step5Data ?? null);
  const [attackReport, setAttackReport] = useState<AttackReportView | null>(cachedState?.attackReport ?? null);
  const [attackTime, setAttackTime] = useState(cachedState?.attackTime);
  const [logs, setLogs] = useState<string[]>(cachedState?.logs ?? ['等待连接 RPC。']);
  const [metrics, setMetrics] = useState<AttackMetrics>(
    cachedState?.attackReport
      ? {
          priceBefore: cachedState.attackReport.priceBefore,
          priceAfterBackrun: cachedState.attackReport.priceAfter,
          attackerProfit: cachedState.attackReport.attackerProfit,
          victimLoss: cachedState.attackReport.victimLoss,
          priceImpact: cachedState.attackReport.priceChange,
        }
      : defaultMetrics,
  );
  const [connected, setConnected] = useState(cachedState?.connected ?? false);
  const [busyStep, setBusyStep] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const state: MevExperimentState = {
      rpcUrl,
      accounts,
      attacker,
      victim,
      addresses,
      attackerEthIn,
      victimEthIn,
      minTokenOut,
      step1Data,
      step2Data,
      step3Data,
      step4Data,
      step5Data,
      attackReport,
      attackTime,
      logs,
      connected,
    };
    mevExperimentStore.save(state);
  }, [accounts, addresses, attackReport, attackTime, attacker, attackerEthIn, connected, logs, minTokenOut, rpcUrl, step1Data, step2Data, step3Data, step4Data, step5Data, victim, victimEthIn]);

  const appendLog = useCallback((line: string) => {
    setLogs((current) => [`${new Date().toLocaleTimeString()} ${line}`, ...current].slice(0, 10));
  }, []);

  const requireReady = () => {
    if (!provider || !attacker || !victim) {
      throw new Error('请先连接 RPC，并选择攻击者和受害者账户。');
    }
    return { provider, attacker, victim };
  };

  const readPoolSnapshot = useCallback(
    async (rpcProvider = provider): Promise<PoolSnapshot | null> => {
      if (!rpcProvider) return null;
      const dex = new Contract(addresses.SimpleDEX, DEX_ABI, rpcProvider);
      const [[ethReserve, tokenReserve], price] = await Promise.all([
        dex.getReserves() as Promise<[bigint, bigint]>,
        dex.getPrice() as Promise<bigint>,
      ]);
      return { ethReserve, tokenReserve, price };
    },
    [addresses.SimpleDEX, provider],
  );

  const handleConnect = async () => {
    setBusyStep(0);
    setErrorMessage(null);

    try {
      const nextProvider = new JsonRpcProvider(resolveBrowserRpcUrl(rpcUrl));
      await nextProvider.getNetwork();
      const nextAccounts = (await nextProvider.send('eth_accounts', [])) as string[];
      const networkConfig = getNetworkByRpcUrl(rpcUrl);
      if (networkConfig) {
        setAddresses(networkConfig.contracts);
      }
      setStoredRpcUrl(rpcUrl);
      setProvider(nextProvider);
      setAccounts(nextAccounts);
      setAttacker(nextAccounts[1] ?? nextAccounts[0]);
      setVictim(nextAccounts[2] ?? nextAccounts[0]);
      setConnected(true);
      appendLog(`RPC 已连接，读取到账户 ${nextAccounts.length} 个。`);
    } catch (error) {
      setConnected(false);
      setProvider(null);
      setAccounts([]);
      setErrorMessage(error instanceof Error ? error.message : 'RPC 连接失败，请检查节点地址。');
    } finally {
      setBusyStep(null);
    }
  };

  const handleRefresh = async () => {
    setErrorMessage(null);
    try {
      const snapshot = await readPoolSnapshot();
      if (!snapshot) return;
      appendLog(`池子快照：${formatAmount(snapshot.ethReserve)} ETH / ${formatAmount(snapshot.tokenReserve)} MTK。`);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : '读取池子状态失败。');
    }
  };

  const handleStep1 = async () => {
    setBusyStep(1);
    setErrorMessage(null);

    try {
      const ready = requireReady();
      const signer = await ready.provider.getSigner(ready.attacker);
      const simulator = new Contract(addresses.MEVSimulator, SIMULATOR_ABI, signer);
      const token = new Contract(addresses.MockToken, TOKEN_ABI, ready.provider);
      const snapshot = await readPoolSnapshot(ready.provider);
      if (!snapshot) throw new Error('无法读取 DEX 池子状态。');

      await (await simulator.resetExperiment()).wait();
      const tx = await simulator.initializeExperiment(
        ready.victim,
        parseEther(String(attackerEthIn)),
        parseEther(String(victimEthIn)),
      );
      const receipt = await tx.wait();
      const [attackerEth, attackerToken, victimEth, victimToken] = await Promise.all([
        ready.provider.getBalance(ready.attacker),
        token.balanceOf(ready.attacker) as Promise<bigint>,
        ready.provider.getBalance(ready.victim),
        token.balanceOf(ready.victim) as Promise<bigint>,
      ]);

      setStep1Data({
        status: 'finish',
        txHash: receipt?.hash ?? tx.hash,
        metrics: [
          { label: '攻击前价格', value: formatPrice(snapshot.price) },
          { label: '攻击者 ETH 余额', value: `${formatAmount(attackerEth)} ETH` },
          { label: '攻击者 TOKEN 余额', value: `${formatAmount(attackerToken)} MTK` },
          { label: '受害者 ETH 余额', value: `${formatAmount(victimEth)} ETH` },
          { label: '受害者 TOKEN 余额', value: `${formatAmount(victimToken)} MTK` },
          { label: '池子 ETH 储备', value: `${formatAmount(snapshot.ethReserve)} ETH` },
          { label: '池子 TOKEN 储备', value: `${formatAmount(snapshot.tokenReserve)} MTK` },
        ],
      });
      setStep2Data(null);
      setStep3Data(null);
      setStep4Data(null);
      setStep5Data(null);
      setAttackReport(null);
      setMetrics((current) => ({ ...current, priceBefore: formatPrice(snapshot.price) }));
      appendLog('Step1 完成：初始状态已读取。');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Step1 执行失败。');
    } finally {
      setBusyStep(null);
    }
  };

  const handleStep2 = async () => {
    setBusyStep(2);
    setErrorMessage(null);

    try {
      const ready = requireReady();
      const signer = await ready.provider.getSigner(ready.attacker);
      const simulator = new Contract(addresses.MEVSimulator, SIMULATOR_ABI, signer);
      const before = await readPoolSnapshot(ready.provider);
      if (!before) throw new Error('无法读取前置买入前价格。');
      const tx = await simulator.executeFrontRun({ value: parseEther(String(attackerEthIn)) });
      const receipt = await tx.wait();
      const experiment = await simulator.getExperiment(ready.attacker);
      const tokenOut = experiment.attackerTokensBought as bigint;
      const afterPrice = experiment.priceAfterFrontrun as bigint;

      setStep2Data({
        status: 'finish',
        txHash: receipt?.hash ?? tx.hash,
        metrics: [
          { label: '买入 ETH 数量', value: `${attackerEthIn} ETH` },
          { label: '获得 Token', value: `${formatAmount(tokenOut)} MTK` },
          { label: '买入前价格', value: formatPrice(before.price) },
          { label: '买入后价格', value: formatPrice(afterPrice) },
          { label: '价格变化', value: priceChange(before.price, afterPrice) },
        ],
      });
      appendLog('Step2 完成：攻击者前置买入，价格被抬高。');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Step2 执行失败。');
    } finally {
      setBusyStep(null);
    }
  };

  const handleStep3 = async () => {
    setBusyStep(3);
    setErrorMessage(null);

    try {
      const ready = requireReady();
      const signer = await ready.provider.getSigner(ready.attacker);
      const simulator = new Contract(addresses.MEVSimulator, SIMULATOR_ABI, signer);
      const before = await readPoolSnapshot(ready.provider);
      if (!before) throw new Error('无法读取受害者买入前价格。');
      const tx = await simulator.executeVictimBuy({ value: parseEther(String(victimEthIn)) });
      const receipt = await tx.wait();
      const experiment = await simulator.getExperiment(ready.attacker);
      const tokenOut = experiment.victimTokensReceived as bigint;
      const afterPrice = experiment.priceAfterVictim as bigint;

      setStep3Data({
        status: 'finish',
        txHash: receipt?.hash ?? tx.hash,
        metrics: [
          { label: '受害者买入 ETH', value: `${victimEthIn} ETH` },
          { label: '受害者获得 Token', value: `${formatAmount(tokenOut)} MTK` },
          { label: '成交前价格', value: formatPrice(before.price) },
          { label: '成交后价格', value: formatPrice(afterPrice) },
          { label: '价格变化', value: priceChange(before.price, afterPrice) },
          { label: '说明', value: '受害者在更高价格成交，获得 Token 数量减少。' },
        ],
      });
      appendLog('Step3 完成：受害者在更高价格买入。');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Step3 执行失败。');
    } finally {
      setBusyStep(null);
    }
  };

  const handleStep4 = async () => {
    setBusyStep(4);
    setErrorMessage(null);

    try {
      const ready = requireReady();
      const signer = await ready.provider.getSigner(ready.attacker);
      const simulator = new Contract(addresses.MEVSimulator, SIMULATOR_ABI, signer);
      const tx = await simulator.executeBackRun();
      const receipt = await tx.wait();
      const experiment = await simulator.getExperiment(ready.attacker);
      const tokenIn = experiment.attackerTokensBought as bigint;
      const ethOut = experiment.attackerEthOut as bigint;
      const profit = experiment.attackerProfitWei as bigint;
      const attackerBalance = await ready.provider.getBalance(ready.attacker);

      setStep4Data({
        status: 'finish',
        txHash: receipt?.hash ?? tx.hash,
        metrics: [
          { label: '卖出 Token 数量', value: `${formatAmount(tokenIn)} MTK` },
          { label: '获得 ETH 数量', value: `${formatAmount(ethOut)} ETH` },
          { label: '攻击者最终 ETH 余额', value: `${formatAmount(attackerBalance)} ETH` },
          { label: '攻击者利润', value: formatSignedEth(profit) },
        ],
      });
      appendLog('Step4 完成：攻击者后置卖出并获得 ETH。');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Step4 执行失败。');
    } finally {
      setBusyStep(null);
    }
  };

  const handleStep5 = async () => {
    setBusyStep(5);
    setErrorMessage(null);

    try {
      const ready = requireReady();
      const signer = await ready.provider.getSigner(ready.attacker);
      const simulator = new Contract(addresses.MEVSimulator, SIMULATOR_ABI, signer);
      const tx = await simulator.generateStepReport();
      const receipt = await tx.wait();
      const experiment = await simulator.getExperiment(ready.attacker);
      const reportTime = new Date().toISOString();
      const profit = experiment.attackerProfitWei as bigint;
      const loss = experiment.victimLossTokens as bigint;
      const impact = experiment.priceImpactBps as bigint;
      const priceBefore = experiment.priceBefore as bigint;
      const priceAfter = experiment.priceAfterBackrun as bigint;

      const nextAttackReport: AttackReportView = {
        title: 'SimpleDEX',
        //页面报告数字来自这里
        priceBefore: formatPrice(priceBefore),
        priceAfter: formatPrice(priceAfter),
        attackerProfit: formatSignedEth(profit),
        victimLoss: `${formatAmount(loss)} MTK`,
        priceChange: `${impact.toString()} bps`,
        success: profit > 0n,
      };

      setAttackReport(nextAttackReport);
      setAttackTime(reportTime);
      setMetrics({
        priceBefore: nextAttackReport.priceBefore,
        priceAfterBackrun: nextAttackReport.priceAfter,
        attackerProfit: nextAttackReport.attackerProfit,
        victimLoss: nextAttackReport.victimLoss,
        priceImpact: nextAttackReport.priceChange,
      });
      saveAttackExperiment({
        lastAttackParams: {
          rpcUrl,
          addresses,
          attacker: ready.attacker,
          victim: ready.victim,
          attackerEthIn,
          victimEthIn,
          minTokenOut,
        },
        lastAttackReport: nextAttackReport,
        lastAttackTime: reportTime,
      });
      setLogs((current) => current);
      appendLog('Step5 完成：攻击报告已生成并保存，可前往 Defense 实验室分析。');
      messageApi.success('攻击报告已生成。');

      const metricsList = [
        { label: '攻击前价格', value: nextAttackReport.priceBefore },
        { label: '攻击后价格', value: nextAttackReport.priceAfter },
        { label: '价格上涨百分比', value: `${Number(impact) / 100}%` },
        { label: '价格冲击', value: nextAttackReport.priceChange },
        { label: '攻击者利润', value: nextAttackReport.attackerProfit },
        { label: '受害者损失', value: nextAttackReport.victimLoss },
        { label: '攻击是否成功', value: nextAttackReport.success ? '成功' : '失败' },
        { label: '攻击时间', value: new Date(reportTime).toLocaleString() },
      ];

      const step5Data: StepCardData = {
        status: 'finish',
        txHash: receipt?.hash ?? tx.hash,
        metrics: metricsList,
      };
      mevExperimentStore.save({
        rpcUrl,
        accounts,
        attacker: ready.attacker,
        victim: ready.victim,
        addresses,
        attackerEthIn,
        victimEthIn,
        minTokenOut,
        step1Data,
        step2Data,
        step3Data,
        step4Data,
        step5Data,
        attackReport: nextAttackReport,
        attackTime: reportTime,
        logs,
        connected,
      });
      return step5Data;
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Step5 执行失败。');
      return null;
    } finally {
      setBusyStep(null);
    }
  };

  const handleGenerateReport = async () => {
    const data = await handleStep5();
    if (data) setStep5Data(data);
  };

  const handleCopyReport = async () => {
    if (!attackReport) return;
    await navigator.clipboard.writeText(reportToText(attackReport));
    messageApi.success('报告已复制。');
  };

  const handleExportReport = () => {
    if (!attackReport) return;
    const blob = new Blob([reportToText(attackReport)], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `attack-report-${Date.now()}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleClearCache = () => {
    mevExperimentStore.clear();
    setStep1Data(null);
    setStep2Data(null);
    setStep3Data(null);
    setStep4Data(null);
    setStep5Data(null);
    setAttackReport(null);
    setAttackTime(undefined);
    setMetrics(defaultMetrics);
    setLogs(['等待连接 RPC。']);
    setErrorMessage(null);
  };

  const canStep2 = connected && !!step1Data && !step2Data;
  const canStep3 = connected && !!step2Data && !step3Data;
  const canStep4 = connected && !!step3Data && !step4Data;
  const canStep5 = connected && !!step4Data && !attackReport;

  return (
    <>
      {contextHolder}
      <PageHeader
        title="MEV 三明治攻击实验室"
        description="按照 Step1 到 Step5 分步执行三明治攻击，每一步独立展示结果，便于录屏截图。"
        extra={<Tag color={connected ? 'green' : 'default'}>{connected ? '已连接' : '未连接'}</Tag>}
      />

      <Space orientation="vertical" size={16} style={{ width: '100%' }}>
        <Alert
          type="warning"
          showIcon
          title="本地教学实验"
          description="请按顺序执行 Step1 到 Step5。每一步都会真实调用链上合约并保存结果。"
        />

        <Card title="实验配置">
          <Space orientation="vertical" size={16} style={{ width: '100%' }}>
            <Row gutter={[16, 16]}>
              <Col xs={24} lg={12}>
                <Space.Compact style={{ width: '100%' }}>
                  <Button disabled>RPC</Button>
                  <Input value={rpcUrl} onChange={(event) => setRpcUrl(event.target.value)} />
                </Space.Compact>
              </Col>
              <Col xs={24} lg={6}>
                <Button type="primary" icon={<ApiOutlined />} loading={busyStep === 0} onClick={handleConnect}>
                  连接
                </Button>
              </Col>
              <Col xs={24} lg={6}>
                <Button icon={<ReloadOutlined />} disabled={!connected} onClick={handleRefresh}>
                  刷新池子
                </Button>
              </Col>
            </Row>

            <Row gutter={[16, 16]}>
              <Col xs={24} lg={12}>
                <Select
                  style={{ width: '100%' }}
                  placeholder="选择攻击者"
                  value={attacker}
                  onChange={setAttacker}
                  options={accounts.map((account) => ({ label: account, value: account }))}
                />
              </Col>
              <Col xs={24} lg={12}>
                <Select
                  style={{ width: '100%' }}
                  placeholder="选择受害者"
                  value={victim}
                  onChange={setVictim}
                  options={accounts.map((account) => ({ label: account, value: account }))}
                />
              </Col>
            </Row>

            <Row gutter={[16, 16]}>
              <Col xs={24} lg={8}>
                <Space.Compact style={{ width: '100%' }}>
                  <Button disabled>SimpleDEX</Button>
                  <Input
                    value={addresses.SimpleDEX}
                    onChange={(event) => setAddresses((current) => ({ ...current, SimpleDEX: event.target.value }))}
                  />
                </Space.Compact>
              </Col>
              <Col xs={24} lg={8}>
                <Space.Compact style={{ width: '100%' }}>
                  <Button disabled>MEVSimulator</Button>
                  <Input
                    value={addresses.MEVSimulator}
                    onChange={(event) => setAddresses((current) => ({ ...current, MEVSimulator: event.target.value }))}
                  />
                </Space.Compact>
              </Col>
              <Col xs={24} lg={8}>
                <Space.Compact style={{ width: '100%' }}>
                  <Button disabled>MultiCall</Button>
                  <Input
                    value={addresses.MultiCall}
                    onChange={(event) => setAddresses((current) => ({ ...current, MultiCall: event.target.value }))}
                  />
                </Space.Compact>
              </Col>
            </Row>

            <Row gutter={[16, 16]}>
              <Col xs={24} md={8}>
                <Text type="secondary">攻击者前置买入 ETH</Text>
                <InputNumber min={0} step={0.1} value={attackerEthIn} onChange={(value) => setAttackerEthIn(value ?? 0)} style={{ width: '100%' }} />
              </Col>
              <Col xs={24} md={8}>
                <Text type="secondary">受害者买入 ETH</Text>
                <InputNumber min={0} step={0.1} value={victimEthIn} onChange={(value) => setVictimEthIn(value ?? 0)} style={{ width: '100%' }} />
              </Col>
              <Col xs={24} md={8}>
                <Text type="secondary">minTokenOut</Text>
                <InputNumber min={0} step={1} value={minTokenOut} onChange={(value) => setMinTokenOut(value ?? 0)} style={{ width: '100%' }} />
              </Col>
            </Row>
          </Space>
        </Card>

        {errorMessage ? <Alert type="error" showIcon title="执行失败" description={errorMessage} /> : null}

        <Row gutter={[16, 16]}>
          <Col xs={24} md={12} xl={6}>
            <Card>
              <Statistic title="攻击前价格" value={metrics.priceBefore} />
            </Card>
          </Col>
          <Col xs={24} md={12} xl={6}>
            <Card>
              <Statistic title="攻击后价格" value={metrics.priceAfterBackrun} />
            </Card>
          </Col>
          <Col xs={24} md={12} xl={6}>
            <Card>
              <Statistic title="攻击者利润" value={metrics.attackerProfit} />
            </Card>
          </Col>
          <Col xs={24} md={12} xl={6}>
            <Card>
              <Statistic title="受害者损失" value={metrics.victimLoss} />
            </Card>
          </Col>
        </Row>

        <Row gutter={[16, 16]}>
          <Col xs={24} xl={12}>
            <Step1InitialStateCard
              data={step1Data}
              status={busyStep === 1 ? 'process' : step1Data?.status}
              disabled={!connected || busyStep !== null}
              loading={busyStep === 1}
              onRun={() => void handleStep1()}
            />
          </Col>
          <Col xs={24} xl={12}>
            <Step2FrontRunCard
              data={step2Data}
              status={busyStep === 2 ? 'process' : step2Data?.status}
              disabled={!canStep2 || busyStep !== null}
              loading={busyStep === 2}
              onRun={() => void handleStep2()}
            />
          </Col>
          <Col xs={24} xl={12}>
            <Step3VictimBuyCard
              data={step3Data}
              status={busyStep === 3 ? 'process' : step3Data?.status}
              disabled={!canStep3 || busyStep !== null}
              loading={busyStep === 3}
              onRun={() => void handleStep3()}
            />
          </Col>
          <Col xs={24} xl={12}>
            <Step4BackRunCard
              data={step4Data}
              status={busyStep === 4 ? 'process' : step4Data?.status}
              disabled={!canStep4 || busyStep !== null}
              loading={busyStep === 4}
              onRun={() => void handleStep4()}
            />
          </Col>
          <Col xs={24}>
            <Step5AttackReportCard
              data={step5Data}
              report={attackReport}
              status={busyStep === 5 ? 'process' : step5Data?.status}
              disabled={!canStep5 || busyStep !== null}
              loading={busyStep === 5}
              onRun={() => void handleGenerateReport()}
              onCopy={() => void handleCopyReport()}
              onExport={handleExportReport}
            />
          </Col>
        </Row>

        <Card>
          <Button onClick={handleClearCache}>清空实验结果</Button>
        </Card>

        <Card title="攻击日志">
          <Timeline
            items={logs.map((log) => ({
              children: (
                <Paragraph style={{ marginBottom: 0 }} copyable>
                  {log}
                </Paragraph>
              ),
            }))}
          />
        </Card>
      </Space>
    </>
  );
};

export default Mev;
