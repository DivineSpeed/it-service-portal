/**
 * ComingSoonPage — generic in-layout placeholder for nav items that exist so
 * a role's sidebar shows its full intended shape, but have no real content
 * built yet. Renders inside the normal sidebar/topbar shell (unlike
 * NotFoundPage/ForbiddenPage, which are full-viewport standalone screens).
 */

import { Empty } from 'antd';
import { useTranslation } from 'react-i18next';

export default function ComingSoonPage({ titleKey }) {
  const { t } = useTranslation('common');

  return (
    <div style={{ padding: 48, display: 'flex', justifyContent: 'center' }}>
      <Empty
        description={(
          <div>
            <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 4 }}>{t(titleKey)}</div>
            <div style={{ color: '#6b7280' }}>{t('comingSoon.message')}</div>
          </div>
        )}
      />
    </div>
  );
}
