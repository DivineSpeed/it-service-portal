import { CompassOutlined } from '@ant-design/icons';
import ErrorPage from './ErrorPage/ErrorPage';

export default function NotFoundPage() {
  return (
    <ErrorPage
      code="404"
      tone="neutral"
      icon={<CompassOutlined />}
      titleKey="errorPage.notFound.title"
      messageKey="errorPage.notFound.message"
    />
  );
}
