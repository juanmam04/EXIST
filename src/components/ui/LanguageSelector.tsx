import { useTranslation } from 'react-i18next'
import { setAppLanguage } from '../../i18n'

const LOCALES = [
  { id: 'es' as const, label: 'ES' },
  { id: 'en' as const, label: 'EN' },
]

interface LanguageSelectorProps {
  className?: string
  compact?: boolean
}

export function LanguageSelector({ className = '', compact = false }: LanguageSelectorProps) {
  const { i18n } = useTranslation()
  const current = i18n.language === 'es' ? 'es' : 'en'

  return (
    <div
      className={`inline-flex rounded-lg border border-exist-border bg-black/20 p-0.5 ${className}`}
      role="group"
      aria-label="Language"
    >
      {LOCALES.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          onClick={() => setAppLanguage(id)}
          className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
            current === id
              ? 'bg-white/10 text-white'
              : 'text-zinc-500 hover:text-zinc-300'
          }`}
          aria-pressed={current === id}
          title={id === 'es' ? 'Español' : 'English'}
        >
          {compact ? label : id === 'es' ? 'Español' : 'English'}
        </button>
      ))}
    </div>
  )
}
