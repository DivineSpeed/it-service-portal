/**
 * ApprovalPresetsPage — read-only reference for the dispatcher explaining
 * the currently-fixed approval-chain presets and their step order. Not
 * editable yet — a placeholder for a future "customize approval presets"
 * feature; this just documents what already exists.
 */

import { Typography, Empty, Button, Alert } from 'antd';
import { ArrowLeftOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import useAuthStore from '../../../../store/authStore';
import { isAdminManager as checkIsAdminManager } from '../../../../constants/roles';
import { CHAIN_STEP_SEQUENCES } from '../../../../constants/approvalChain';
import ApprovalPresetBadge from '../../../../components/ApprovalPresetBadge/ApprovalPresetBadge';
import './RequestCatalog.css';
import './ApprovalPresetsPage.css';

const { Title } = Typography;

export default function ApprovalPresetsPage() {
  const { t } = useTranslation('requests');
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const isAdminManager = checkIsAdminManager(user?.role);

  if (!isAdminManager) return null;

  const presetKeys = Object.keys(CHAIN_STEP_SEQUENCES);

  return (
    <div className="admin-dashboard">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/admin/request-catalog')}>
          {t('catalog.backToCategories')}
        </Button>
        <Title level={3} style={{ margin: 0 }}>{t('catalog.approvalPresets.title')}</Title>
      </div>

      <Alert
        type="info"
        showIcon
        message={t('catalog.approvalPresets.intro')}
        style={{ marginTop: 8}}
      />

      <div className="approval-presets__list">
        {presetKeys.map((preset) => {
          const steps = CHAIN_STEP_SEQUENCES[preset];
          const flowNodes = [];
          steps.forEach((step, i) => {
            if (i > 0) {
              flowNodes.push(
                <ArrowRightOutlined key={`arrow-${step}`} className="approval-presets__arrow" aria-hidden />,
              );
            }
            flowNodes.push(
              <div key={step} className="approval-presets__step">
                {t(`stepTypes.${step}`)}
              </div>,
            );
          });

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
                <div className="approval-presets__flow">{flowNodes}</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
