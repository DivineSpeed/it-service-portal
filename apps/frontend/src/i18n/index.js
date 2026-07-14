import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// ─── Translation imports ──────────────────────────────────────────────────────
import enCommon from './locales/en/common.json';
import enAuth   from './locales/en/auth.json';
import enUsers  from './locales/en/users.json';
import enRequests from './locales/en/requests.json';
import enProfile from './locales/en/profile.json';
import frCommon from './locales/fr/common.json';
import frAuth   from './locales/fr/auth.json';
import frUsers  from './locales/fr/users.json';
import frRequests from './locales/fr/requests.json';
import frProfile from './locales/fr/profile.json';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { common: enCommon, auth: enAuth, users: enUsers, requests: enRequests, profile: enProfile },
      fr: { common: frCommon, auth: frAuth, users: frUsers, requests: frRequests, profile: frProfile },
    },
    lng:             'fr',     // default language
    fallbackLng:     'en',
    defaultNS:       'common',
    interpolation: {
      escapeValue: false,      // React already escapes
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
    },
  });

export default i18n;
