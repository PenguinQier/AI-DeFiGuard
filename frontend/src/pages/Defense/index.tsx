import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Collapse,
  Descriptions,
  Empty,
  Form,
  Input,
  InputNumber,
  Row,
  Space,
  Statistic,
  Typography,
  message,
} from 'antd';
import { ApiOutlined, PlayCircleOutlined, ReloadOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { Contract, formatEther } from 'ethers';
import {
  AttackReportCard,
  ComparePanel,
  DefenseReportCard,
  DefenseSwitch,
  PageHeader,
} from '@/components';
import { getProvider, getStoredRpcUrl, setStoredRpcUrl } from '@/services';
import { getDefaultNetwork, getNetworkByRpcUrl } from '@/config/network';
import { useAttackDefense } from '@/hooks/useAttackDefense';
import { loadAttackExperiment, type LastAttackExperiment } from '@/store/mevStore';
import { defenseStore } from '@/store/persistentState';

const { Paragraph } = Typography;

const getInitialAddresses = (rpcUrl: string) =>
  (getNetworkByRpcUrl(rpcUrl) ?? getDefaultNetwork()).contracts;

const DEX_ABI = [
  'function getPrice() view returns (uint256)',
  'function getReserves() view returns (uint256,uint256)',
];

interface DefenseFormValues {
  minTokenOut: number;
}

const formatAmount = (value: bigint, fractionDigits = 6) =>
  Number(formatEther(value)).toLocaleString(undefined, {
    maximumFractionDigits: fractionDigits,
  });

const formatAttackTime = (isoTime: string) =>
  new Date(isoTime).toLocaleString(undefined, {
    hour12: false,
  });

const Defense = () => {
  const [form] = Form.useForm<DefenseFormValues>();
  const [messageApi, contextHolder] = message.useMessage();
  const cachedState = defenseStore.load();
  const [rpcUrl, setRpcUrl] = useState(cachedState?.rpcUrl ?? getStoredRpcUrl);
  const [addresses, setAddresses] = useState(() => cachedState?.addresses ?? getInitialAddresses(getStoredRpcUrl()));
  const [connected, setConnected] = useState(cachedState?.connected ?? false);
  const [defenseMode, setDefenseMode] = useState(cachedState?.defenseMode ?? true);
  const [loading, setLoading] = useState(false);
  const [simplePrice, setSimplePrice] = useState(cachedState?.simplePrice ?? '--');
  const [defensePrice, setDefensePrice] = useState(cachedState?.defensePrice ?? '--');
  const [experiment, setExperiment] = useState<LastAttackExperiment | null>(cachedState?.experiment ?? null);
  const {
    defenseReport,
    loading: runningDefense,
    runDefenseAnalysis,
    setDefenseReport,
  } = useAttackDefense(cachedState?.defenseReport ?? null);

  useEffect(() => {
    defenseStore.save({
      rpcUrl,
      addresses,
      connected,
      defenseMode,
      simplePrice,
      defensePrice,
      experiment,
      defenseReport,
      minTokenOut: (form.getFieldValue('minTokenOut') as number | undefined) ?? cachedState?.minTokenOut ?? 0,
    });
  }, [addresses, cachedState?.minTokenOut, connected, defenseMode, defensePrice, defenseReport, experiment, form, rpcUrl, simplePrice]);

  const refreshPrices = useCallback(
    async (targetRpcUrl = rpcUrl, targetAddresses = addresses) => {
      const provider = getProvider(targetRpcUrl);
      const simpleDex = new Contract(targetAddresses.SimpleDEX, DEX_ABI, provider);
      const defenseDex = new Contract(targetAddresses.DefenseDEX, DEX_ABI, provider);

      const [simpleCode, defenseCode] = await Promise.all([
        provider.getCode(targetAddresses.SimpleDEX),
        provider.getCode(targetAddresses.DefenseDEX),
      ]);
      if (simpleCode === '0x' || defenseCode === '0x') {
        throw new Error('SimpleDEX 或 DefenseDEX 地址在当前链上没有合约代码，请确认部署地址。');
      }

      const [simplePriceNow, defensePriceNow] = await Promise.all([
        simpleDex.getPrice() as Promise<bigint>,
        defenseDex.getPrice() as Promise<bigint>,
      ]);
      setSimplePrice(`${formatAmount(simplePriceNow, 10)} ETH / MTK`);
      setDefensePrice(`${formatAmount(defensePriceNow, 10)} ETH / MTK`);
    },
    [addresses, rpcUrl],
  );

  const loadNetwork = useCallback(
    async (targetRpcUrl = rpcUrl) => {
      setLoading(true);

      try {
        const provider = getProvider(targetRpcUrl);
        await provider.getNetwork();
        const networkConfig = getNetworkByRpcUrl(targetRpcUrl);
        const nextAddresses = networkConfig?.contracts ?? addresses;
        if (networkConfig) {
          setAddresses(nextAddresses);
        }
        setConnected(true);
        setStoredRpcUrl(targetRpcUrl);
        setRpcUrl(targetRpcUrl);
        await refreshPrices(targetRpcUrl, nextAddresses);
        messageApi.success('Defense Laboratory 已连接');
      } catch (error) {
        setConnected(false);
        messageApi.error(error instanceof Error ? error.message : 'RPC 连接失败');
      } finally {
        setLoading(false);
      }
    },
    [addresses, messageApi, refreshPrices, rpcUrl],
  );

  useEffect(() => {
    const savedExperiment = loadAttackExperiment();
    setExperiment(savedExperiment ?? cachedState?.experiment ?? null);
    form.setFieldsValue({
      minTokenOut: cachedState?.minTokenOut ?? savedExperiment?.lastAttackParams.minTokenOut ?? 0,
    });
    void loadNetwork(savedExperiment?.lastAttackParams.rpcUrl ?? rpcUrl);
    // Initial page load only; button handles later RPC edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRunDefense = async () => {
    if (!experiment) {
      messageApi.warning('请先前往 MEV 实验室完成一次攻击实验。');
      return;
    }

    setLoading(true);

    try {
      const values = await form.validateFields();
      const nextDefenseReport = await runDefenseAnalysis({
        ...experiment.lastAttackParams,
        rpcUrl,
        addresses,
        minTokenOut: values.minTokenOut,
      });
      await refreshPrices();

      if (nextDefenseReport.slippageTriggered) {
        messageApi.warning('DefenseDEX 已触发滑点保护，受害者交易会被阻断。');
      } else {
        messageApi.success('防御分析完成，当前参数下仍存在攻击风险。');
      }
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : '防御分析执行失败');
    } finally {
      setLoading(false);
    }
  };

  const handleClearCache = () => {
    defenseStore.clear();
    setDefenseReport(null);
    setExperiment(null);
    form.setFieldValue('minTokenOut', 0);
  };

  return (
    <>
      {contextHolder}
      <PageHeader
        title="Defense Laboratory"
        description="读取最近一次 MEV 攻击实验，并在用户主动触发后生成 DefenseDEX 防御分析。"
      />

      <Space orientation="vertical" size={16} style={{ width: '100%' }}>
        <Alert
          type="info"
          showIcon
          title="职责边界"
          description="MEV 实验室只负责执行攻击并保存 AttackReport；Defense 实验室读取该结果，并在此页面独立执行防御分析。"
        />

        <DefenseSwitch
          enabled={defenseMode}
          onChange={(enabled) => {
            setDefenseMode(enabled);
            setDefenseReport(null);
          }}
        />

        <Card title="连接与合约信息">
          <Space orientation="vertical" size={16} style={{ width: '100%' }}>
            <Row gutter={[16, 16]}>
              <Col xs={24} lg={16}>
                <Space.Compact style={{ width: '100%' }}>
                  <Button disabled>RPC</Button>
                  <Input
                    value={rpcUrl}
                    onChange={(event) => {
                      setRpcUrl(event.target.value);
                      setStoredRpcUrl(event.target.value);
                    }}
                  />
                </Space.Compact>
              </Col>
              <Col xs={24} lg={8}>
                <Button block type="primary" icon={<ApiOutlined />} loading={loading} onClick={() => void loadNetwork(rpcUrl)}>
                  连接 / 刷新
                </Button>
              </Col>
            </Row>

            {Object.entries(addresses).map(([key, value]) => (
              <Space.Compact key={key} style={{ width: '100%' }}>
                <Button disabled style={{ width: 150 }}>
                  {key}
                </Button>
                <Input
                  value={value}
                  onChange={(event) =>
                    setAddresses((current) => ({
                      ...current,
                      [key]: event.target.value,
                    }))
                  }
                />
              </Space.Compact>
            ))}
          </Space>
        </Card>

        <Row gutter={[16, 16]}>
          <Col xs={24} md={12}>
            <Card>
              <Statistic title="SimpleDEX 当前价格" value={simplePrice} />
            </Card>
          </Col>
          <Col xs={24} md={12}>
            <Card>
              <Statistic title="DefenseDEX 当前价格" value={defensePrice} />
            </Card>
          </Col>
        </Row>

        {experiment ? (
          <Card title="最近一次 MEV 实验">
            <Descriptions column={1} size="small" bordered>
              <Descriptions.Item label="攻击时间">{formatAttackTime(experiment.lastAttackTime)}</Descriptions.Item>
              <Descriptions.Item label="攻击者">{experiment.lastAttackParams.attacker}</Descriptions.Item>
              <Descriptions.Item label="受害者">{experiment.lastAttackParams.victim}</Descriptions.Item>
              <Descriptions.Item label="攻击者前置买入">{experiment.lastAttackParams.attackerEthIn} ETH</Descriptions.Item>
              <Descriptions.Item label="受害者买入">{experiment.lastAttackParams.victimEthIn} ETH</Descriptions.Item>
              <Descriptions.Item label="攻击者利润">{experiment.lastAttackReport.attackerProfit}</Descriptions.Item>
              <Descriptions.Item label="受害者损失">{experiment.lastAttackReport.victimLoss}</Descriptions.Item>
              <Descriptions.Item label="价格变化">{experiment.lastAttackReport.priceChange}</Descriptions.Item>
            </Descriptions>
          </Card>
        ) : (
          <Card>
            <Empty
              description="请先前往 MEV 实验室完成一次攻击实验"
              image={Empty.PRESENTED_IMAGE_SIMPLE}
            >
              <Link to="/mev">
                <Button type="primary">进入 MEV 实验室</Button>
              </Link>
            </Empty>
          </Card>
        )}

        <Card title="防御分析参数">
          <Form form={form} layout="vertical">
            <Row gutter={[16, 16]}>
              <Col xs={24} md={12}>
                <Form.Item label="minTokenOut" name="minTokenOut" rules={[{ required: true }]}>
                  <InputNumber min={0} step={1} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col xs={24} md={12} style={{ display: 'flex', alignItems: 'end', gap: 12 }}>
                <Button
                  type="primary"
                  icon={<PlayCircleOutlined />}
                  loading={loading || runningDefense}
                  disabled={!connected || !experiment || !defenseMode}
                  onClick={handleRunDefense}
                >
                  开始防御分析
                </Button>
                <Button icon={<ReloadOutlined />} onClick={() => void refreshPrices()}>
                  刷新数据
                </Button>
              </Col>
            </Row>
          </Form>
        </Card>

        <Row gutter={[16, 16]}>
          <Col xs={24} xl={12}>
            <AttackReportCard report={experiment?.lastAttackReport ?? null} />
          </Col>
          <Col xs={24} xl={12}>
            <DefenseReportCard report={defenseReport} />
          </Col>
        </Row>

        <ComparePanel attackReport={experiment?.lastAttackReport ?? null} defenseReport={defenseReport} />

        <Card>
          <Button onClick={handleClearCache}>清空防御分析结果</Button>
        </Card>

        <Card title="Defense Knowledge">
          <Collapse
            items={[
              {
                key: 'sandwich',
                label: '什么是三明治攻击',
                children: (
                  <Paragraph>
                    攻击者先在受害者交易前买入抬高价格，受害者以更差价格成交后，攻击者再卖出获利。
                  </Paragraph>
                ),
              },
              {
                key: 'profit',
                label: '为什么攻击者能够获利',
                children: (
                  <Paragraph>
                    AMM 使用储备量定价。前置买入会增加 ETH 储备、减少 Token 储备，导致价格上升；后置卖出把高价变成攻击者收益。
                  </Paragraph>
                ),
              },
              {
                key: 'slippage',
                label: '什么是滑点保护',
                children: (
                  <Paragraph>
                    滑点保护要求交易结果不能低于用户设置的最小可接受输出量。如果实际可得 Token 小于 minTokenOut，交易会回滚。
                  </Paragraph>
                ),
              },
              {
                key: 'minout',
                label: '为什么 minTokenOut 能降低风险',
                children: (
                  <Paragraph>
                    当前置买入导致受害者可得 Token 下降时，minTokenOut 会把高价成交变成交易失败，从而避免受害者被动接受恶化价格。
                  </Paragraph>
                ),
              },
            ]}
          />
        </Card>
      </Space>
    </>
  );
};

export default Defense;
