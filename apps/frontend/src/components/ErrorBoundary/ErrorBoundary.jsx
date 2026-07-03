import { Component } from 'react';
import { useTranslation } from 'react-i18next';
import './ErrorBoundary.css';

// ─── Functional fallback UI — can use hooks ───────────────────────────────────
function ErrorFallback({ error }) {
  const { t } = useTranslation('common');
  return (
    <div className="error-boundary">
      <div className="error-boundary__card">
        <div className="error-boundary__icon">⚠️</div>
        <h2 className="error-boundary__title">{t('errorBoundary.title')}</h2>
        <p className="error-boundary__message">{t('errorBoundary.message')}</p>
        <button className="error-boundary__button" onClick={() => window.location.reload()}>
          {t('errorBoundary.refresh')}
        </button>
        {import.meta.env.DEV && (
          <pre className="error-boundary__stack">{error?.toString()}</pre>
        )}
      </div>
    </div>
  );
}

// ─── Class component boundary (React requires a class for componentDidCatch) ──
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary] Uncaught render error:', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return <ErrorFallback error={this.state.error} />;
  }
}
