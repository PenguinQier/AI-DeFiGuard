import type { ReactNode } from 'react';
import { Typography } from 'antd';

const { Title, Paragraph } = Typography;

interface PageHeaderProps {
  title: string;
  description?: string;
  extra?: ReactNode;
}

const PageHeader = ({ title, description, extra }: PageHeaderProps) => {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        marginBottom: 24,
        gap: 16,
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <Title level={3} style={{ margin: 0, color: '#0b1f3a' }}>
          {title}
        </Title>
        {description ? (
          <Paragraph type="secondary" style={{ margin: '6px 0 0' }}>
            {description}
          </Paragraph>
        ) : null}
      </div>
      {extra ? <div>{extra}</div> : null}
    </div>
  );
};

export default PageHeader;
