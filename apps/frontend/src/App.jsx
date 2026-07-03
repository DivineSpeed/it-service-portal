import { RouterProvider } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import frFR from 'antd/locale/fr_FR';
import enUS from 'antd/locale/en_US';
import { useTranslation } from 'react-i18next';
import router from './router';
import ErrorBoundary from './components/ErrorBoundary/ErrorBoundary';
import SessionGuard from './components/SessionGuard/SessionGuard';
import { antTheme } from './styles/antTheme';

function App() {
  const { i18n } = useTranslation();
  const antLocale = i18n.language?.startsWith('fr') ? frFR : enUS;

  return (
    <ErrorBoundary>
      <ConfigProvider theme={antTheme} locale={antLocale}>
        <SessionGuard>
          <RouterProvider router={router} />
        </SessionGuard>
      </ConfigProvider>
    </ErrorBoundary>
  );
}

export default App;
