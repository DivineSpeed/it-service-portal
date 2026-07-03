import { Outlet } from 'react-router-dom';
import { Layout } from 'antd';

const { Content } = Layout;

/**
 * PlaceholderLayout — temporary shell used by all role-specific layouts.
 *
 * This will be replaced in Sprint 2 with proper sidebars and headers
 * per role. Until then, all three layouts (Employee, Manager, Admin)
 * share this single component to avoid triplicating boilerplate.
 */
const PlaceholderLayout = () => (
  <Layout style={{ minHeight: '100vh' }}>
    <Content style={{ padding: 'var(--space-6)' }}>
      <Outlet />
    </Content>
  </Layout>
);

export default PlaceholderLayout;
