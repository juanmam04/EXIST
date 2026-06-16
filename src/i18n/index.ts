import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { en } from './locales/en'
import { es } from './locales/es'

const STORAGE_KEY = 'exist_locale'

function initialLanguage(): 'en' | 'es' {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'en' || saved === 'es') return saved
  } catch {
    /* ignore */
  }
  const nav = typeof navigator !== 'undefined' ? navigator.language.toLowerCase() : 'en'
  return nav.startsWith('es') ? 'es' : 'en'
}

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    es: { translation: es },
  },
  lng: initialLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})

i18n.on('languageChanged', (lng) => {
  try {
    localStorage.setItem(STORAGE_KEY, lng)
  } catch {
    /* ignore */
  }
  document.documentElement.lang = lng
})

document.documentElement.lang = i18n.language

export default i18n

export function setAppLanguage(lng: 'en' | 'es') {
  void i18n.changeLanguage(lng)
}

export function getAppLanguage(): 'en' | 'es' {
  return i18n.language === 'es' ? 'es' : 'en'
}
