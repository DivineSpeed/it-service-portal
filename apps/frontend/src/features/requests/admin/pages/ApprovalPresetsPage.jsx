/**
 * ApprovalPresetsPage — read-only reference for the dispatcher explaining
 * the currently-fixed approval-chain presets and their step order. Not
 * editable yet — a placeholder for a future "customize approval presets"
 * feature; this just documents what already exists.
 */

import { Typography, Empty } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import useAuthStore from '../../../../store/authStore';
import { DISPATCHER_TITLE } from '../../../../constants/requestRouting';
import { CHAIN_STEP_SEQUENCES } from '../../../../constants/approvalChain';
import ApprovalPresetBadge from '../../../../components/ApprovalPresetBadge/ApprovalPresetBadge';
import './RequestCatalog.css';
import './ApprovalPresetsPage.css';

const { Title, Paragraph } = Typography;

export default function ApprovalPresetsPage() {
  const { t } = useTranslation('requests');
  const user = useAuthStore((s) => s.user);
  const isDispatcher = user?.jobTitle === DISPATCHER_TITLE;

  if (!isDispatcher) return null;

  const presetKeys = Object.keys(CHAIN_STEP_SEQUENCES);

  return (
    <div className="admin-dashboard">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Link to="/admin/request-catalog">
          <ArrowLeftOutlined className="adt__icon-btn" />
        </Link>
        <Title level={3} style={{ margin: 0 }}>{t('catalog.approvalPresets.title')}</Title>
      </div>

      <Paragraph type="secondary" style={{ marginTop: 8, maxWidth: 640 }}>
        {t('catalog.approvalPresets.intro')}
      </Paragraph>

      <div className="approval-presets__list">
        {presetKeys.map((preset) => {
          const steps = CHAIN_STEP_SEQUENCES[preset];
          return (
            <div key={preset} className="approval-presets__card">
              <div className="approval-presets__card-header">
                <ApprovalPresetBadge preset={preset} />
              </div>
              {steps.length === 0 ? (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={t('catalog.approvalPresets.noSteps')}
                  className="approval-presets__empty"
                />
              ) : (
                <ol className="approval-presets__steps">
                  {steps.map((step) => (
                    <li key={step}>{t(`stepTypes.${step}`)}</li>
                  ))}
                </ol>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
