import { useMemo, useState } from 'react';
import { Layout, Menu, theme as antdTheme, type MenuProps } from 'antd';
import {
  DashboardOutlined,
  UserOutlined,
  SwapOutlined,
  BankOutlined,
  ThunderboltOutlined,
  BlockOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { WalletConnectButton } from '@/components';

const { Header, Sider, Content } = Layout;

type MenuItem = Required<MenuProps>['items'][number];

const menuItems: MenuItem[] = [
  { key: '/', icon: <DashboardOutlined />, label: 'Dashboard' },
  { key: '/accounts', icon: <UserOutlined />, label: '账户管理' },
  { key: '/transfer', icon: <SwapOutlined />, label: '转账中心' },
  { key: '/dex', icon: <BankOutlined />, label: 'DEX交易' },
  { key: '/mev', icon: <ThunderboltOutlined />, label: 'MEV实验室' },
  { key: '/explorer', icon: <BlockOutlined />, label: '区块浏览器' },
  { key: '/defense', icon: <SafetyCertificateOutlined />, label: '防御实验室' },
];

const BasicLayout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const {
    token: { colorBgContainer, colorBorderSecondary },
  } = antdTheme.useToken();

  const selectedKey = useMemo(() => {
    const match = menuItems.find((item) => {
      const key = item?.key?.toString() ?? '';
      if (key === '/') return location.pathname === '/';
      return location.pathname.startsWith(key);
    });
    return match?.key?.toString() ?? '/';
  }, [location.pathname]);

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        width={232}
        style={{
          background: '#0b1f3a',
          boxShadow: '2px 0 8px rgba(0,0,0,0.06)',
          position: 'fixed',
          insetInlineStart: 0,
          top: 0,
          bottom: 0,
          height: '100vh',
          zIndex: 100,
        }}
      >
        <div
          style={{
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontWeight: 700,
            fontSize: collapsed ? 14 : 18,
            letterSpacing: 1,
            background:
              'linear-gradient(135deg, rgba(22,119,255,0.25), rgba(0,0,0,0))',
          }}
        >
          {collapsed ? 'ADG' : 'AI-DeFiGuard'}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{ background: 'transparent', borderInlineEnd: 'none' }}
        />
      </Sider>

      <Layout
        style={{
          marginInlineStart: collapsed ? 80 : 232,
          minHeight: '100vh',
          transition: 'margin-inline-start 0.2s',
        }}
      >
        <Header
          style={{
            padding: '0 24px',
            background: colorBgContainer,
            borderBottom: `1px solid ${colorBorderSecondary}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'sticky',
            top: 0,
            zIndex: 90,
          }}
        >
          <div style={{ fontSize: 16, fontWeight: 600, color: '#0b1f3a' }}>
            AI驱动的DeFi安全分析与MEV攻击演示平台
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ color: '#6b7280', fontSize: 13 }}>
              DeFi Security Console
            </div>
            <WalletConnectButton />
          </div>
        </Header>

        <Content
          style={{
            margin: 24,
            padding: 24,
            background: colorBgContainer,
            borderRadius: 12,
            minHeight: 'calc(100vh - 64px - 48px)',
            boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
          }}
        >
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};

export default BasicLayout;
