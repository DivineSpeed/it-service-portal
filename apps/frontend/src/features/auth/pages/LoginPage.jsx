import { useState, useMemo } from 'react';
import { Form, Input, Button, Alert } from 'antd';
import { LockOutlined, IdcardOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import useAuthStore from '../../../store/authStore';
import { login as apiLogin } from '../../../services/authService';
import { zodValidator } from '../../../lib/zodValidator';
import LanguageToggle from '../../../components/LanguageToggle/LanguageToggle';
import { resolveHomeRoute } from '../../../constants/roles';
import { ROUTES } from '../../../constants/routes';
import { ERROR_CODES, isApiErrorCode } from '../../../utils/errors';
import pghLogo from '../../../assets/pgh.svg';
import dickLogo from '../../../assets/dick.png';
import bgWatermark from '../../../assets/background.png';
import './LoginPage.css';

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);
  const navigate   = useNavigate();
  const loginStore = useAuthStore((s) => s.login);
  const { t, i18n } = useTranslation('auth');

  // Schemas in useMemo — recreate only when language changes, not on every render
  const { CinSchema, PasswordSchema } = useMemo(() => ({
    CinSchema: z
      .string({ required_error: t('login.errors.cinRequired') })
      .min(1, t('login.errors.cinRequired'))
      .regex(/^\d+$/, t('login.errors.cinNumeric')),
    PasswordSchema: z
      .string({ required_error: t('login.errors.passwordRequired') })
      .min(1, t('login.errors.passwordRequired')),
  }), [i18n.language]); // eslint-disable-line react-hooks/exhaustive-deps

  async function onFinish({ cin, password }) {
    setLoading(true);
    setError(null);
    try {
      const { user } = await apiLogin({ cin, password });
      loginStore(user);
      navigate(resolveHomeRoute(user.role) || ROUTES.root);
    } catch (err) {
      const status = err.response?.status;
      if      (isApiErrorCode(err, ERROR_CODES.ACCOUNT_INACTIVE))    setError(t('login.errors.accountInactive'));
      else if (isApiErrorCode(err, ERROR_CODES.ACCOUNT_DELETED))     setError(t('login.errors.accountDeleted'));
      else if (isApiErrorCode(err, ERROR_CODES.INVALID_CREDENTIALS)) setError(t('login.errors.invalidCredentials'));
      else if (status === 429)                 setError(t('login.errors.rateLimited'));
      else if (status === 401)                 setError(t('login.errors.invalidCredentials'));
      else                                     setError(t('login.errors.generic'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-root">

      {/* ── Left — Brand Panel ─────────────────────────────────────────── */}
      <div className="login-brand" aria-hidden="true">
        {/* Background watermark */}
        <div className="login-brand__watermark">
          <img src={bgWatermark} alt="" />
        </div>

        {/* Logo + content */}
        <div className="login-brand__content">

          {/* ── Dual logo row: DICK | divider | PGH ── */}
          <div className="login-brand__logos">
            {/* LEFT — DICK Group */}
            <div className="login-brand__org">
              <img
                src={dickLogo}
                alt="DICK Group"
                className="login-brand__org-logo"
              />
              <div className="login-brand__org-text">
                <span className="login-brand__org-name">DICK GROUP</span>
                <span className="login-brand__org-sub">{t('login.subsidiary')}</span>
              </div>
            </div>

            {/* Vertical divider */}
            <div className="login-brand__logos-divider" aria-hidden="true" />

            {/* RIGHT — Poulina Group Holding */}
            <img
              src={pghLogo}
              alt="Poulina Group Holding"
              className="login-brand__pgh-logo"
            />
          </div>

          <div className="login-brand__text">
            <h1 className="login-brand__title">{t('login.title')}</h1>
          </div>

          <p className="login-brand__hint">{t('login.hint')}</p>

          {/* Capability pills */}
          <div className="login-brand__pills">
            {['requests', 'approvals', 'kb', 'tracking'].map((key) => (
              <span key={key} className="login-brand__pill">
                {t(`features.${key}.title`)}
              </span>
            ))}
          </div>

        </div>

      </div>

      {/* ── Right — Form Panel ─────────────────────────────────────────── */}
      <div className="login-form-panel">

        {/* Language toggle — top-right corner */}
        <div className="login-form-panel__lang">
          <LanguageToggle />
        </div>

        <div className="login-form-panel__inner">
          {/* Form header */}
          <div className="login-form-panel__header">
            <h2 className="login-form-panel__heading">{t('login.formHeading', 'Connexion')}</h2>
            <p  className="login-form-panel__subtext">{t('login.hint')}</p>
          </div>

          {/* Error alert */}
          {error && (
            <Alert
              title={error}
              type="error"
              showIcon
              className="login-form-panel__error"
            />
          )}

          {/* Login form */}
          <Form
            layout="vertical"
            onFinish={onFinish}
            requiredMark={false}
            size="large"
          >
            <Form.Item
              name="cin"
              label={t('login.cinLabel')}
              rules={[
                { required: true, message: t('login.errors.cinRequired') },
                { validator: zodValidator(CinSchema) },
              ]}
            >
              <Input
                prefix={<IdcardOutlined className="login-input-icon" />}
                placeholder={t('login.cinPlaceholder')}
                autoComplete="username"
                autoFocus
              />
            </Form.Item>

            <Form.Item
              name="password"
              label={t('login.passwordLabel')}
              rules={[
                { required: true, message: t('login.errors.passwordRequired') },
                { validator: zodValidator(PasswordSchema) },
              ]}
            >
              <Input.Password
                prefix={<LockOutlined className="login-input-icon" />}
                placeholder={t('login.passwordPlaceholder')}
                autoComplete="current-password"
              />
            </Form.Item>

            <Form.Item style={{ marginTop: 8, marginBottom: 0 }}>
              <Button
                type="primary"
                htmlType="submit"
                loading={loading}
                block
                className="login-submit-btn"
              >
                {loading ? t('login.submitting') : t('login.submit')}
              </Button>
            </Form.Item>
          </Form>

        </div>
      </div>

    </div>
  );
}
