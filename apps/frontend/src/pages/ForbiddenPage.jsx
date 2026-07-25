import { LockOutlined } from '@ant-design/icons';
import ErrorPage from './ErrorPage/ErrorPage';

export default function ForbiddenPage() {
  return (
    <ErrorPage
      code="403"
      tone="danger"
      icon={<LockOutlined />}
      titleKey="errorPage.forbidden.title"
      messageKey="errorPage.forbidden.message"
    />
  );
}
