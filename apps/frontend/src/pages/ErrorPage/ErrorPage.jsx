/**
 * ErrorPage — shared full-viewport shell for standalone error routes
 * (403, 404). Not itself routed — NotFoundPage/ForbiddenPage each compose
 * it with their own code/tone/icon/copy.
 */

import { Button } from 'antd';
import { HomeOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '../../constants/routes';
import './ErrorPage.css';

export default function ErrorPage({ code, tone, icon, titleKey, messageKey }) {
  const { t } = useTranslation('common');
  const navigate = useNavigate();

  return (
    <div className="error-page">
      <div className={`error-page__card error-page__card--${tone}`}>
        <span className="error-page__icon">{icon}</span>
        <div className="error-page__code">{code}</div>
        <h1 className="error-page__title">{t(titleKey)}</h1>
        <p className="error-page__message">{t(messageKey)}</p>
        <div className="error-page__actions">
          <Button type="primary" icon={<HomeOutlined />} onClick={() => navigate(ROUTES.root)}>
            {t('errorPage.goHome')}
          </Button>
          <Button icon={<ArrowLeftOutlined />} onClick={() => window.history.back()}>
            {t('errorPage.back')}
          </Button>
        </div>
      </div>
    </div>
  );
}
