import { useTranslation } from 'react-i18next';

const pageStyle = {
  minHeight: '100vh', display: 'flex', flexDirection: 'column',
  alignItems: 'center', justifyContent: 'center',
  background: '#f0f2f5', padding: 24, textAlign: 'center',
};
const codeStyle  = { fontSize: 72, fontWeight: 800, color: '#1d6ff2', lineHeight: 1 };
const titleStyle = { fontSize: 24, fontWeight: 700, color: '#111827', margin: '16px 0 8px' };
const msgStyle   = { color: '#6b7280', marginBottom: 24 };
const btnStyle   = {
  background: '#1d6ff2', color: '#fff', border: 'none', borderRadius: 8,
  padding: '10px 24px', fontSize: 15, fontWeight: 600, cursor: 'pointer',
};

export function NotFoundPage() {
  const { t } = useTranslation('common');
  return (
    <div style={pageStyle}>
      <div style={codeStyle}>404</div>
      <h1 style={titleStyle}>{t('errorPage.notFound.title')}</h1>
      <p style={msgStyle}>{t('errorPage.notFound.message')}</p>
      <button style={btnStyle} onClick={() => window.history.back()}>
        {t('errorPage.back')}
      </button>
    </div>
  );
}

export function ForbiddenPage() {
  const { t } = useTranslation('common');
  return (
    <div style={pageStyle}>
      <div style={codeStyle}>403</div>
      <h1 style={titleStyle}>{t('errorPage.forbidden.title')}</h1>
      <p style={msgStyle}>{t('errorPage.forbidden.message')}</p>
      <button style={btnStyle} onClick={() => window.history.back()}>
        {t('errorPage.back')}
      </button>
    </div>
  );
}
