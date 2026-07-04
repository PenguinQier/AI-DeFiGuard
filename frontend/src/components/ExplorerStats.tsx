import { Card, Col, Row, Statistic, Tag, Typography } from 'antd';

const { Text } = Typography;

interface ExplorerStatsProps {
  chainId: string;
  latestBlock: number | null;
  rpcUrl: string;
  connected: boolean;
}

const ExplorerStats = ({ chainId, latestBlock, rpcUrl, connected }: ExplorerStatsProps) => {
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} md={12} xl={6}>
        <Card>
          <Statistic title="Chain ID" value={chainId || '--'} />
        </Card>
      </Col>
      <Col xs={24} md={12} xl={6}>
        <Card>
          <Statistic title="最新区块高度" value={latestBlock ?? '--'} />
        </Card>
      </Col>
      <Col xs={24} md={12} xl={6}>
        <Card>
          <Statistic
            title="连接状态"
            valueRender={() => <Tag color={connected ? 'green' : 'default'}>{connected ? '已连接' : '未连接'}</Tag>}
          />
        </Card>
      </Col>
      <Col xs={24} md={12} xl={6}>
        <Card>
          <Text type="secondary">当前 RPC</Text>
          <div style={{ marginTop: 8 }}>
            <Text code copyable style={{ wordBreak: 'break-all' }}>
              {rpcUrl}
            </Text>
          </div>
        </Card>
      </Col>
    </Row>
  );
};

export default ExplorerStats;
