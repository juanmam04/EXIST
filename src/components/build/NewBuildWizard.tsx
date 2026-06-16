import { useMemo, useState } from 'react'
import type { BuildConfig, ProductType } from '../../types/buildConfig'
import {
  BUILD_MODULES,
  COUNTRIES,
  CURRENCIES,
  LANGUAGES,
  PRODUCT_TYPES,
  STACK_OPTIONS,
} from '../../types/buildConfig'
import { isSpanishText } from '../../lib/language'
import { Button } from '../ui/Button'
import { useTranslation } from 'react-i18next'

export interface NewBuildWizardResult {
  idea: string
  config: BuildConfig
}

interface NewBuildWizardProps {
  initialIdea: string
  ideaId?: string
  isLoading: boolean
  error: string | null
  onSubmit: (result: NewBuildWizardResult) => void
}

const STEP_KEYS = ['idea', 'product', 'market', 'modules', 'stack', 'summary'] as const

function suggestedModules(productType: ProductType): string[] {
  const map: Partial<Record<ProductType, string[]>> = {
    saas: ['Auth & accounts', 'Payments & billing', 'Admin panel', 'Analytics'],
    marketplace: ['Auth & accounts', 'Search & filters', 'Payments & billing', 'Admin panel'],
    ecommerce: ['Auth & accounts', 'Payments & billing', 'File uploads', 'Admin panel'],
    'ai-tool': ['Auth & accounts', 'API integrations', 'Payments & billing', 'Analytics'],
    directory: ['Search & filters', 'Auth & accounts', 'Admin panel'],
    booking: ['Auth & accounts', 'Payments & billing', 'Notifications'],
    community: ['Auth & accounts', 'Payments & billing', 'Notifications'],
    dashboard: ['Auth & accounts', 'Analytics', 'Team workspaces'],
    'job-board': ['Auth & accounts', 'Search & filters', 'Admin panel'],
    landing: ['Notifications'],
  }
  return map[productType] ?? ['Auth & accounts']
}

function suggestedStack(productType: ProductType): string {
  if (productType === 'landing') return 'Astro + headless CMS'
  if (productType === 'ai-tool') return 'Next.js + Supabase'
  return 'Next.js + Supabase'
}

export function NewBuildWizard({ initialIdea, ideaId, isLoading, error, onSubmit }: NewBuildWizardProps) {
  const { t } = useTranslation()
  const [step, setStep] = useState(0)
  const [idea, setIdea] = useState(initialIdea)
  const [productType, setProductType] = useState<ProductType>('saas')
  const [country, setCountry] = useState('United States')
  const [market, setMarket] = useState('')
  const [language, setLanguage] = useState(
    initialIdea && isSpanishText(initialIdea) ? 'Spanish' : 'English',
  )
  const [currency, setCurrency] = useState(
    initialIdea && isSpanishText(initialIdea) ? 'EUR' : 'USD',
  )
  const [modules, setModules] = useState<string[]>(suggestedModules('saas'))
  const [stack, setStack] = useState<string[]>([suggestedStack('saas')])

  const config = useMemo<BuildConfig>(
    () => ({
      ideaId,
      productType,
      country,
      market: market.trim() || country,
      language,
      currency,
      modules,
      stack,
    }),
    [ideaId, productType, country, market, language, currency, modules, stack],
  )

  const toggleModule = (mod: string) => {
    setModules((prev) =>
      prev.includes(mod) ? prev.filter((m) => m !== mod) : [...prev, mod],
    )
  }

  const toggleStack = (s: string) => {
    setStack((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]))
  }

  const onProductTypeChange = (pt: ProductType) => {
    setProductType(pt)
    setModules(suggestedModules(pt))
    setStack([suggestedStack(pt)])
  }

  const next = () => setStep((s) => Math.min(s + 1, STEP_KEYS.length - 1))
  const back = () => setStep((s) => Math.max(s - 1, 0))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {STEP_KEYS.map((key, i) => (
          <span
            key={key}
            className={`rounded-full border px-3 py-1 text-xs ${
              i === step
                ? 'border-exist-accent/40 bg-exist-accent/10 text-exist-accent'
                : i < step
                  ? 'border-zinc-600 text-zinc-400'
                  : 'border-exist-border text-zinc-600'
            }`}
          >
            {i + 1}. {t(`build.wizard.steps.${key}`)}
          </span>
        ))}
      </div>

      {step === 0 && (
        <div className="space-y-3">
          <label className="text-[10px] uppercase tracking-wider text-zinc-500">{t('build.wizard.refinedIdea')}</label>
          <textarea
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            rows={5}
            className="w-full resize-none rounded-xl border border-exist-border bg-exist-bg px-4 py-3 text-sm text-white"
          />
        </div>
      )}

      {step === 1 && (
        <div className="grid gap-2 sm:grid-cols-2">
          {PRODUCT_TYPES.map((pt) => (
            <button
              key={pt.id}
              type="button"
              onClick={() => onProductTypeChange(pt.id)}
              className={`rounded-xl border px-4 py-3 text-left text-sm ${
                productType === pt.id
                  ? 'border-exist-accent/40 bg-exist-accent/10 text-white'
                  : 'border-exist-border text-zinc-400 hover:text-white'
              }`}
            >
              {pt.label}
            </button>
          ))}
        </div>
      )}

      {step === 2 && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-[10px] uppercase tracking-wider text-zinc-500">{t('build.wizard.country')}</label>
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="mt-1 w-full rounded-lg border border-exist-border bg-exist-bg px-3 py-2 text-sm text-white"
            >
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-zinc-500">{t('build.wizard.marketOptional')}</label>
            <input
              value={market}
              onChange={(e) => setMarket(e.target.value)}
              placeholder="e.g. SMB founders in LATAM"
              className="mt-1 w-full rounded-lg border border-exist-border bg-exist-bg px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-zinc-500">{t('build.wizard.language')}</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="mt-1 w-full rounded-lg border border-exist-border bg-exist-bg px-3 py-2 text-sm text-white"
            >
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-zinc-500">{t('build.wizard.currency')}</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="mt-1 w-full rounded-lg border border-exist-border bg-exist-bg px-3 py-2 text-sm text-white"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="flex flex-wrap gap-2">
          {BUILD_MODULES.map((mod) => (
            <button
              key={mod}
              type="button"
              onClick={() => toggleModule(mod)}
              className={`rounded-full border px-3 py-1.5 text-xs ${
                modules.includes(mod)
                  ? 'border-exist-accent/40 bg-exist-accent/10 text-exist-accent'
                  : 'border-exist-border text-exist-muted'
              }`}
            >
              {mod}
            </button>
          ))}
        </div>
      )}

      {step === 4 && (
        <div className="space-y-2">
          {STACK_OPTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => toggleStack(s)}
              className={`block w-full rounded-xl border px-4 py-3 text-left text-sm ${
                stack.includes(s)
                  ? 'border-exist-accent/40 bg-exist-accent/10 text-white'
                  : 'border-exist-border text-zinc-400'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {step === 5 && (
        <div className="rounded-xl border border-exist-border bg-exist-surface/30 p-5 space-y-3 text-sm">
          <p><span className="text-zinc-500">{t('build.wizard.summaryLabels.idea')}:</span> <span className="text-zinc-300">{idea}</span></p>
          <p><span className="text-zinc-500">{t('build.wizard.summaryLabels.type')}:</span> <span className="text-zinc-300">{PRODUCT_TYPES.find((p) => p.id === productType)?.label}</span></p>
          <p><span className="text-zinc-500">{t('build.wizard.summaryLabels.market')}:</span> <span className="text-zinc-300">{config.market} ┬À {language} ┬À {currency}</span></p>
          <p><span className="text-zinc-500">{t('build.wizard.summaryLabels.modules')}:</span> <span className="text-zinc-300">{modules.join(', ') || t('build.wizard.none')}</span></p>
          <p><span className="text-zinc-500">{t('build.wizard.summaryLabels.stack')}:</span> <span className="text-zinc-300">{stack.join(', ')}</span></p>
        </div>
      )}

      {error && <p className="text-sm text-red-400">{error}</p>}

      <div className="flex flex-wrap gap-3">
        {step > 0 && (
          <Button variant="secondary" onClick={back} disabled={isLoading}>
            {t('build.wizard.back')}
          </Button>
        )}
        {step < STEP_KEYS.length - 1 ? (
          <Button onClick={next} disabled={step === 0 && !idea.trim()}>
            {t('build.wizard.continue')}
          </Button>
        ) : (
          <Button
            onClick={() => onSubmit({ idea: idea.trim(), config })}
            disabled={isLoading || !idea.trim()}
          >
            {isLoading ? t('build.creatingBuild') : t('build.createBuild')}
          </Button>
        )}
      </div>
    </div>
  )
}
