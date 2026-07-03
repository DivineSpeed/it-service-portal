import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import './LanguageToggle.css';
import frFlag from '../../assets/flags/fr.svg';
import ukFlag from '../../assets/flags/uk.svg';

/**
 * Language toggle button — place it wherever the layout needs it.
 *
 * This component is NOT self-positioning (no fixed/absolute inside).
 * The parent layout/page is responsible for positioning it.
 *
 * Applies the `.lang-toggle` CSS class (see LanguageToggle.css).
 * Context-specific style overrides belong in the parent's CSS file:
 *   .my-header .lang-toggle { border-color: transparent; }
 */
export default function LanguageToggle() {
  const { i18n } = useTranslation();
  const [animating, setAnimating] = useState(false);

  const currentLang = i18n.language?.startsWith('fr') ? 'fr' : 'en';
  const nextLang = currentLang === 'fr' ? 'en' : 'fr';

  function toggle() {
    if (animating) return;
    setAnimating(true);
    i18n.changeLanguage(nextLang).then(() => {
      setTimeout(() => setAnimating(false), 300);
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      title={`Switch to ${nextLang.toUpperCase()}`}
      className={`lang-toggle${animating ? ' lang-toggle--animating' : ''}`}
    >
      <span className="lang-toggle__flag" aria-hidden="true">
        {currentLang === 'fr' ? (
          <img src={frFlag} alt="" width="20" height="15" />
        ) : (
          <img src={ukFlag} alt="" width="20" height="15" />
        )}
      </span>
      <span className="lang-toggle__label">{currentLang.toUpperCase()}</span>
    </button>
  );
}
