/**
 * ProfileModal — opened from the sidebar settings icon. Left-hand nav list
 * ("Profile" + inert placeholders), right-hand content pane. The Profile
 * pane shows the current user's info (read-only — identity is LDAP-sourced,
 * there's no edit-profile endpoint) plus a signature pad at the bottom so
 * the user can (re)draw their reusable default signature.
 */

import { useEffect, useState } from 'react';
import { Modal, Typography, Button, message } from 'antd';
import { useTranslation } from 'react-i18next';
import useAuthStore from '../../store/authStore';
import { useApiAction } from '../../hooks/useApiAction';
import { saveSignature } from '../../services/signaturesService';
import UserAvatar from '../UserAvatar/UserAvatar';
import RoleBadge from '../RoleBadge/RoleBadge';
import SignaturePad from '../SignaturePad/SignaturePad';
import './ProfileModal.css';

const { Text } = Typography;

const NAV_ITEMS = ['profile', 'notifications', 'security'];

function InfoRow({ label, value }) {
  if (!value) return null;
  return (
    <div className="profile-modal__info-row">
      <Text type="secondary" className="profile-modal__info-label">{label}</Text>
      <Text className="profile-modal__info-value">{value}</Text>
    </div>
  );
}

export default function ProfileModal({ open, onClose }) {
  const { t } = useTranslation('profile');
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);
  const [msgApi, contextHolder] = message.useMessage();
  const run = useApiAction(msgApi);

  const [section, setSection] = useState('profile');
  const [signatureValue, setSignatureValue] = useState(user?.signatureImage ?? null);
  const [signatureDirty, setSignatureDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setSection('profile');
      setSignatureValue(user?.signatureImage ?? null);
      setSignatureDirty(false);
    }
  }, [open, user?.signatureImage]);

  async function handleSaveSignature() {
    setSaving(true);
    await run(
      async () => {
        const { url } = await saveSignature(signatureValue);
        updateUser({ signatureImage: url });
      },
      { successMsg: t('signature.saved'), onSuccess: () => setSignatureDirty(false) },
    );
    setSaving(false);
  }

  return (
    <>
      {contextHolder}
      <Modal
        open={open}
        onCancel={onClose}
        footer={null}
        width="min(760px, 92vw)"
        title={t('title')}
        destroyOnHidden
        className="profile-modal"
      >
        <div className="profile-modal__body">
          <nav className="profile-modal__nav">
            {NAV_ITEMS.map((key) => (
              <button
                key={key}
                type="button"
                className={[
                  'profile-modal__nav-item',
                  section === key ? 'profile-modal__nav-item--active' : '',
                ].join(' ')}
                onClick={() => setSection(key)}
              >
                {t(`nav.${key}`)}
              </button>
            ))}
          </nav>

          <div className="profile-modal__content">
            {section === 'profile' ? (
              <>
                <div className="profile-modal__header">
                  <UserAvatar name={user?.fullName} role={user?.role} size="lg" />
                  <div className="profile-modal__header-text">
                    <Text strong className="profile-modal__name">{user?.fullName}</Text>
                    <RoleBadge role={user?.role} />
                  </div>
                </div>

                <div className="profile-modal__info">
                  <InfoRow label={t('fields.email')} value={user?.email} />
                  <InfoRow label={t('fields.department')} value={user?.department} />
                  <InfoRow label={t('fields.jobTitle')} value={user?.jobTitle} />
                  <InfoRow label={t('fields.subsidiary')} value={user?.subsidiary} />
                  <InfoRow label={t('fields.site')} value={user?.site} />
                </div>

                <div className="profile-modal__signature">
                  <Text strong className="profile-modal__signature-title">{t('signature.title')}</Text>
                  <Text type="secondary" className="profile-modal__signature-hint">{t('signature.hint')}</Text>
                  <SignaturePad
                    value={signatureValue}
                    onChange={(value) => { setSignatureValue(value); setSignatureDirty(true); }}
                  />
                  <Button
                    type="primary"
                    disabled={!signatureDirty}
                    loading={saving}
                    onClick={handleSaveSignature}
                  >
                    {t('signature.save')}
                  </Button>
                </div>
              </>
            ) : (
              <div className="profile-modal__placeholder">
                <Text type="secondary">{t('comingSoon')}</Text>
              </div>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
}
