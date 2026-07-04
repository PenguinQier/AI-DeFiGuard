import { useEffect, useState } from 'react';
import { Card, Col, Row, Space, Statistic, Tag, Typography } from 'antd';
import {
  BankOutlined,
  BlockOutlined,
  SafetyCertificateOutlined,
  SendOutlined,
  ThunderboltOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { PageHeader } from '@/components';
import { getProvider, getStoredRpcUrl } from '@/services';

const { Paragraph, Text } = Typography;

const modules = [
  {
    title: '账户管理',
    description: '连接本地 RPC 节点，读取 Chain ID、区块高度、账户地址与 ETH 余额。',
    icon: <UserOutlined />,
  },
  {
    title: '转账中心',
    description: '发起 ETH 转账，查看交易哈希、Transaction 与 Receipt 状态。',
    icon: <SendOutlined />,
  },
  {
    title: 'DEX交易',
    description: '基于恒定乘积 AMM 展示流动性、买入、卖出与价格变化。',
    icon: <BankOutlined />,
  },
  {
    title: 'MEV实验室',
    description: '执行三明治攻击流程，展示攻击者利润、受害者损失和价格冲击。',
    icon: <ThunderboltOutlined />,
  },
  {
    title: '区块浏览器',
    description: '查看最近区块、区块详情、交易列表与交易 Receipt。',
    icon: <BlockOutlined />,
  },
  {
    title: '防御实验室',
    description: '对比 SimpleDEX 与 DefenseDEX，验证滑点保护对 MEV 风险的缓解作用。',
    icon: <SafetyCertificateOutlined />,
  },
];

const Dashboard = () => {
  const [chainId, setChainId] = useState('--');
  const [latestBlock, setLatestBlock] = useState<string | number>('--');
  const [connected, setConnected] = useState(false);
  const rpcUrl = getStoredRpcUrl();

  useEffect(() => {
    let cancelled = false;

    const loadNetworkStatus = async () => {
      try {
        const provider = getProvider(rpcUrl);
        const [network, blockNumber] = await Promise.all([
          provider.getNetwork(),
          provider.getBlockNumber(),
        ]);

        if (!cancelled) {
          setChainId(network.chainId.toString());
          setLatestBlock(blockNumber);
          setConnected(true);
        }
      } catch {
        if (!cancelled) {
          setChainId('--');
          setLatestBlock('--');
          setConnected(false);
        }
      }
    };

    void loadNetworkStatus();

    return () => {
      cancelled = true;
    };
  }, [rpcUrl]);

  return (
    <>
      <PageHeader
        title="AI-DeFiGuard"
        description="AI驱动的DeFi安全分析与MEV攻击演示平台"
        extra={<Tag color="green">系统已完成</Tag>}
      />

      <Space orientation="vertical" size={16} style={{ width: '100%' }}>
        <Card>
          <Paragraph style={{ marginBottom: 0, color: '#374151', lineHeight: 1.8 }}>
            AI-DeFiGuard 面向区块链教学实验与 DeFi 安全分析场景，提供 DeFi
            交易模拟、MEV 攻击分析、MEV 防御验证和链上数据浏览能力。系统通过
            ethers.js 连接本地 Geth / Hardhat RPC 节点，所有操作均在前端页面完成，便于演示交易生命周期、
            AMM 定价机制、三明治攻击路径与滑点保护效果。
          </Paragraph>
        </Card>

        <Row gutter={[16, 16]}>
          <Col xs={24} md={8}>
            <Card>
              <Statistic title="Chain ID" value={chainId} />
            </Card>
          </Col>
          <Col xs={24} md={8}>
            <Card>
              <Statistic title="最新区块" value={latestBlock} />
            </Card>
          </Col>
          <Col xs={24} md={8}>
            <Card>
              <Statistic
                title="RPC连接状态"
                valueRender={() => (
                  <Tag color={connected ? 'green' : 'default'}>{connected ? '已连接' : '未连接'}</Tag>
                )}
              />
              <div style={{ marginTop: 8 }}>
                <Text code copyable style={{ wordBreak: 'break-all' }}>
                  {rpcUrl}
                </Text>
              </div>
            </Card>
          </Col>
        </Row>

        <Card title="系统功能总览">
          <Row gutter={[16, 16]}>
            {modules.map((module) => (
              <Col xs={24} md={12} xl={8} key={module.title}>
                <Card size="small">
                  <Space align="start" size={12}>
                    <div style={{ color: '#1677ff', fontSize: 22 }}>{module.icon}</div>
                    <div>
                      <Space size={8}>
                        <Text strong>{module.title}</Text>
                        <Tag color="green">已完成</Tag>
                      </Space>
                      <Paragraph type="secondary" style={{ margin: '8px 0 0', lineHeight: 1.6 }}>
                        {module.description}
                      </Paragraph>
                    </div>
                  </Space>
                </Card>
              </Col>
            ))}
          </Row>
        </Card>
      </Space>
    </>
  );
};

export default Dashboard;
