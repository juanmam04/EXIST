import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { BuildConfig, ProductType } from '../../types/buildConfig'
import { BUILD_MODULES, COUNTRIES, CURRENCIES, LANGUAGES, STACK_OPTIONS } from '../../types/buildConfig'
import {
  BADGE_LABELS,
  defaultModuleIdsForProductType,
  friendlyModuleLabels,
  getNotInV1For,
  getUserModulesForProductType,
  marketDefaultsForCountry,
  MODULE_GROUP_LABELS,
  PRODUCT_TYPE_META,
  recommendBuildFromIdea,
  userModulesToTechnical,
  type RecommendationBadge,
} from '../../lib/buildRecommendationEngine'
import { Button } from '../ui/Button'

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

const STEPS = ['Tu idea', 'Tipo de producto', 'Mercado', 'Módulos MVP', 'Stack', 'Blueprint'] as const

const BADGE_STYLES: Record<RecommendationBadge, string> = {
  recommended: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  'also-relevant': 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  'not-for-mvp': 'border-zinc-500/40 bg-zinc-800/60 text-zinc-400',
}

function Badge({ type }: { type: RecommendationBadge }) {
  return (
    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${BADGE_STYLES[type]}`}>
      {BADGE_LABELS[type]}
    </span>
  )
}

export function NewBuildWizard({ initialIdea, ideaId, isLoading, error, onSubmit }: NewBuildWizardProps) {
  const [step, setStep] = useState(0)
  const [idea, setIdea] = useState(initialIdea)
  const [appliedRecommendation, setAppliedRecommendation] = useState(false)
  const [productType, setProductType] = useState<ProductType>('saas')
  const [country, setCountry] = useState('Global')
  const [market, setMarket] = useState('')
  const [language, setLanguage] = useState('Spanish')
  const [currency, setCurrency] = useState('USD')
  const [moduleIds, setModuleIds] = useState<string[]>([])
  const [stack, setStack] = useState<string[]>(['Next.js + Supabase'])
  const [showTechnicalModules, setShowTechnicalModules] = useState(false)
  const [showOtherProductTypes, setShowOtherProductTypes] = useState(false)

  const recommendation = useMemo(() => recommendBuildFromIdea(idea), [idea])

  const sortedProductTypes = useMemo(() => {
    const order: Record<RecommendationBadge, number> = {
      recommended: 0,
      'also-relevant': 1,
      'not-for-mvp': 2,
    }
    return [...recommendation.productRankings].sort(
      (a, b) => order[a.badge] - order[b.badge] || b.score - a.score,
    )
  }, [recommendation])

  const applyRecommendation = () => {
    const r = recommendBuildFromIdea(idea)
    setProductType(r.primaryProductType)
    setCountry(r.suggestedCountry)
    setMarket(r.suggestedMarket)
    setLanguage(r.suggestedLanguage)
    setCurrency(r.suggestedCurrency)
    setModuleIds(r.defaultModuleIds)
    setStack([r.stackRecommendation])
    setAppliedRecommendation(true)
  }

  useEffect(() => {
    if (initialIdea.trim() && !appliedRecommendation) {
      applyRecommendation()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (moduleIds.length === 0 && recommendation.defaultModuleIds.length) {
      setModuleIds(recommendation.defaultModuleIds)
    }
  }, [recommendation.defaultModuleIds, moduleIds.length])

  const onProductTypeChange = (pt: ProductType) => {
    setProductType(pt)
    setModuleIds(defaultModuleIdsForProductType(pt))
    if (pt === 'landing') setStack(['Astro + headless CMS'])
    else setStack(['Next.js + Supabase'])
  }

  const onCountryChange = (next: string) => {
    setCountry(next)
    const defaults = marketDefaultsForCountry(next)
    setLanguage(defaults.language)
    setCurrency(defaults.currency)
    if (!market.trim() || market === recommendation.suggestedMarket) {
      setMarket(next === 'Global' ? recommendation.suggestedMarket : next)
    }
  }

  const toggleModule = (id: string) => {
    setModuleIds((prev) => (prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]))
  }

  const technicalModules = useMemo(
    () => userModulesToTechnical(moduleIds, productType),
    [moduleIds, productType],
  )

  const friendlyModules = useMemo(
    () => friendlyModuleLabels(moduleIds, productType),
    [moduleIds, productType],
  )

  const config = useMemo<BuildConfig>(
    () => ({
      ideaId,
      productType,
      country,
      market: market.trim() || country,
      language,
      currency,
      modules: [...friendlyModules, ...technicalModules.filter((t) => !friendlyModules.includes(t))],
      stack,
    }),
    [ideaId, productType, country, market, language, currency, friendlyModules, technicalModules, stack],
  )

  const notInV1 = useMemo(() => getNotInV1For(productType, idea), [productType, idea])

  const productMeta = PRODUCT_TYPE_META[productType]
  const rankingForSelected = recommendation.productRankings.find((r) => r.type === productType)
  const primaryRanking = recommendation.productRankings.find((r) => r.badge === 'recommended')
  const secondaryRanking = recommendation.productRankings.find((r) => r.badge === 'also-relevant')
  const relevantTypes = sortedProductTypes.filter((r) => r.badge !== 'not-for-mvp')
  const otherTypes = sortedProductTypes.filter((r) => r.badge === 'not-for-mvp')

  const renderProductCard = (type: ProductType, badge: RecommendationBadge, fitReason: string) => {
    const meta = PRODUCT_TYPE_META[type]
    const selected = productType === type
    return (
      <button
        key={type}
        type="button"
        onClick={() => onProductTypeChange(type)}
        className={`rounded-xl border p-4 text-left transition-all ${
          selected
            ? 'border-exist-accent/50 bg-exist-accent/10 ring-1 ring-exist-accent/30 sm:col-span-2'
            : badge === 'not-for-mvp'
              ? 'border-exist-border/60 bg-transparent opacity-80 hover:opacity-100'
              : 'border-exist-border bg-white/[0.02] hover:border-zinc-600'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className={`font-medium ${selected ? 'text-lg text-white' : 'text-sm text-zinc-200'}`}>
            {meta.label}
          </span>
          <Badge type={badge} />
        </div>
        <p className="mt-2 text-sm text-zinc-400">{meta.shortDescription}</p>
        <p className="mt-2 text-xs text-zinc-500">
          <span className="text-zinc-600">Cuándo usar:</span> {meta.whenToUse}
        </p>
        <p className="mt-1.5 text-xs text-exist-accent/80">¿Por qué? {fitReason}</p>
      </button>
    )
  }

  const next = () => {
    if (step === 0 && idea.trim()) applyRecommendation()
    setStep((s) => Math.min(s + 1, STEPS.length - 1))
  }
  const back = () => setStep((s) => Math.max(s - 1, 0))

  const modulesByGroup = useMemo(() => {
    const catalog = getUserModulesForProductType(productType)
    return {
      client: catalog.filter((m) => m.group === 'client'),
      business: catalog.filter((m) => m.group === 'business'),
      system: catalog.filter((m) => m.group === 'system'),
    }
  }, [productType])

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <div className="h-1 overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className="h-full rounded-full bg-exist-accent transition-all duration-300"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {STEPS.map((label, i) => (
            <span
              key={label}
              className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                i === step
                  ? 'border-exist-accent/50 bg-exist-accent/15 text-exist-accent'
                  : i < step
                    ? 'border-zinc-600 text-zinc-400'
                    : 'border-exist-border text-zinc-600'
              }`}
            >
              {i + 1}. {label}
            </span>
          ))}
        </div>
      </div>

      {step > 0 && idea.trim() && (
        <ExistInsightBar
          productLabel={productMeta.label}
          market={`${config.market} · ${language}`}
          moduleCount={moduleIds.length}
          primaryLabel={primaryRanking ? PRODUCT_TYPE_META[primaryRanking.type].label : undefined}
        />
      )}

      {step === 0 && (
        <div className="space-y-5">
          <div>
            <p className="text-sm font-medium text-white">¿Qué querés construir?</p>
            <p className="mt-1 text-sm text-zinc-500">
              Contalo en tus palabras. EXIST va a inferir tipo de producto, mercado y MVP.
            </p>
            <textarea
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              rows={5}
              placeholder="Ej: App de reservas para peluquerías — clientes ven horarios y reservan sin llamar; dueños dejan el cuaderno."
              className="mt-3 w-full resize-none rounded-xl border border-exist-border bg-exist-bg px-4 py-3 text-sm leading-relaxed text-white placeholder:text-zinc-600"
            />
          </div>
          {idea.trim().length > 20 && (
            <div className="rounded-xl border border-exist-accent/20 bg-gradient-to-br from-exist-accent/10 to-transparent p-5">
              <p className="text-[10px] font-medium uppercase tracking-wider text-exist-accent">EXIST ya entendió tu idea</p>
              <p className="mt-2 text-sm leading-relaxed text-zinc-100">{recommendation.blueprintSummary}</p>
              <dl className="mt-4 grid gap-2 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-zinc-600">Recomendado</dt>
                  <dd className="mt-0.5 font-medium text-emerald-300">
                    {PRODUCT_TYPE_META[recommendation.primaryProductType].label}
                  </dd>
                </div>
                {recommendation.secondaryProductType && (
                  <div>
                    <dt className="text-zinc-600">También relevante</dt>
                    <dd className="mt-0.5 font-medium text-sky-300">
                      {PRODUCT_TYPE_META[recommendation.secondaryProductType].label}
                    </dd>
                  </div>
                )}
                <div className="sm:col-span-2">
                  <dt className="text-zinc-600">Usuarios</dt>
                  <dd className="mt-0.5 text-zinc-300">{recommendation.targetUsers}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-zinc-600">No en V1</dt>
                  <dd className="mt-0.5 text-zinc-500">{recommendation.notInV1.slice(0, 2).join(' · ')}</dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <div>
            <p className="text-sm font-medium text-white">Tipo de producto</p>
            <p className="mt-1 text-sm text-zinc-500">
              EXIST analizó tu idea. El más recomendado aparece primero — podés cambiarlo en cualquier momento.
            </p>
            {primaryRanking && (
              <p className="mt-2 text-xs text-emerald-300/90">
                Recomendación: {PRODUCT_TYPE_META[primaryRanking.type].label}
                {secondaryRanking ? ` · También: ${PRODUCT_TYPE_META[secondaryRanking.type].label}` : ''}
              </p>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {relevantTypes.map(({ type, badge, fitReason }) => renderProductCard(type, badge, fitReason))}
          </div>
          {otherTypes.length > 0 && (
            <div>
              <button
                type="button"
                onClick={() => setShowOtherProductTypes((v) => !v)}
                className="text-xs text-zinc-500 hover:text-white"
              >
                {showOtherProductTypes ? '▲ Ocultar tipos no recomendados para V1' : `▼ Ver ${otherTypes.length} tipo(s) no recomendados para V1`}
              </button>
              {showOtherProductTypes && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {otherTypes.map(({ type, badge, fitReason }) => renderProductCard(type, badge, fitReason))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-5">
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
            <p className="text-sm text-zinc-300">{recommendation.marketInsight}</p>
            <p className="mt-2 text-xs text-zinc-500">
              EXIST usa esto para sugerir pagos, moneda, recordatorios legales y estrategia de lanzamiento.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-[10px] uppercase tracking-wider text-zinc-500">País / región</label>
              <select
                value={country}
                onChange={(e) => onCountryChange(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-exist-border bg-exist-bg px-3 py-2.5 text-sm text-white"
              >
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-zinc-500">Mercado (opcional)</label>
              <input
                value={market}
                onChange={(e) => setMarket(e.target.value)}
                placeholder="Ej: Peluquerías de barrio en Montevideo"
                className="mt-1.5 w-full rounded-lg border border-exist-border bg-exist-bg px-3 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-zinc-500">Idioma del producto</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-exist-border bg-exist-bg px-3 py-2.5 text-sm text-white"
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-zinc-500">Moneda</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-exist-border bg-exist-bg px-3 py-2.5 text-sm text-white"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-5">
          <div>
            <p className="text-sm font-medium text-white">Módulos para tu V1</p>
            <p className="mt-1 text-sm text-zinc-500">
              Arma el MVP de {productMeta.label.toLowerCase()} — sin ruido técnico innecesario.
            </p>
          </div>
          {(['client', 'business', 'system'] as const).map((group) => (
            <div key={group}>
              <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                {MODULE_GROUP_LABELS[group]}
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {modulesByGroup[group].map((mod) => {
                  const on = moduleIds.includes(mod.id)
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => toggleModule(mod.id)}
                      className={`rounded-xl border px-4 py-3 text-left transition-colors ${
                        on
                          ? 'border-exist-accent/40 bg-exist-accent/10'
                          : 'border-exist-border hover:border-zinc-600'
                      }`}
                    >
                      <span className={`text-sm font-medium ${on ? 'text-white' : 'text-zinc-300'}`}>{mod.label}</span>
                      <p className="mt-1 text-xs text-zinc-500">{mod.description}</p>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setShowTechnicalModules((v) => !v)}
            className="text-xs text-exist-accent hover:underline"
          >
            {showTechnicalModules ? 'Ocultar módulos técnicos' : 'Ver módulos técnicos'}
          </button>
          {showTechnicalModules && (
            <div className="rounded-xl border border-dashed border-zinc-700 bg-black/20 p-4">
              <p className="text-[10px] uppercase tracking-wider text-zinc-600">Detrás del escenario</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {technicalModules.length ? (
                  technicalModules.map((t) => (
                    <span key={t} className="rounded-full border border-zinc-700 px-2.5 py-1 text-xs text-zinc-400">{t}</span>
                  ))
                ) : (
                  <span className="text-xs text-zinc-600">Sin módulos técnicos extra por ahora</span>
                )}
              </div>
              <p className="mt-3 text-xs text-zinc-600">
                Todos los técnicos: {BUILD_MODULES.join(' · ')}
              </p>
            </div>
          )}
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4">
          <div>
            <p className="text-sm font-medium text-white">Stack recomendado</p>
            <p className="mt-1 text-sm text-zinc-500">Una sola recomendación clara. Alternativas solo si las necesitás.</p>
          </div>
          <button
            type="button"
            onClick={() => setStack([recommendation.stackRecommendation])}
            className={`w-full rounded-xl border p-5 text-left transition-all ${
              stack[0] === recommendation.stackRecommendation
                ? 'border-exist-accent/50 bg-exist-accent/10 ring-1 ring-exist-accent/30'
                : 'border-exist-border'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="text-lg font-medium text-white">{recommendation.stackRecommendation}</span>
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-300">
                Recomendado
              </span>
            </div>
            <p className="mt-2 text-sm text-zinc-400">{recommendation.stackReason}</p>
          </button>
          <button
            type="button"
            onClick={() => setShowAdvancedStack((v) => !v)}
            className="text-xs text-zinc-500 hover:text-white"
          >
            {showAdvancedStack ? '▲ Ocultar alternativas' : '▼ Avanzado: elegir otro stack'}
          </button>
          {showAdvancedStack && (
            <div className="space-y-2">
              {STACK_OPTIONS.filter((s) => s !== recommendation.stackRecommendation).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStack([s])}
                  className={`block w-full rounded-xl border px-4 py-3 text-left text-sm ${
                    stack.includes(s) ? 'border-exist-accent/40 bg-exist-accent/10 text-white' : 'border-exist-border text-zinc-400'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {step === 5 && (
        <div className="space-y-5">
          <div className="rounded-xl border border-exist-accent/25 bg-gradient-to-b from-exist-accent/10 to-transparent p-6">
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-exist-accent">Build Blueprint</p>
            <h3 className="mt-3 text-xl font-semibold leading-snug text-white">{recommendation.blueprintSummary}</h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <BlueprintSection title="Qué estás construyendo">
              <p className="text-sm text-zinc-300">{idea}</p>
            </BlueprintSection>
            <BlueprintSection title="Tipo recomendado">
              <p className="text-sm font-medium text-white">{productMeta.label}</p>
              {rankingForSelected && (
                <p className="mt-1 text-xs text-zinc-500">{rankingForSelected.fitReason}</p>
              )}
            </BlueprintSection>
            <BlueprintSection title="Usuarios objetivo">
              <p className="text-sm text-zinc-300">{recommendation.targetUsers}</p>
            </BlueprintSection>
            <BlueprintSection title="Mercado">
              <p className="text-sm text-zinc-300">
                {config.market} · {language} · {currency}
              </p>
            </BlueprintSection>
            <BlueprintSection title="Módulos MVP" className="sm:col-span-2">
              <p className="text-sm text-zinc-300">{friendlyModules.join(' · ')}</p>
            </BlueprintSection>
            <BlueprintSection title="No en V1">
              <ul className="space-y-1 text-sm text-zinc-500">
                {notInV1.map((item) => (
                  <li key={item}>· {item}</li>
                ))}
              </ul>
            </BlueprintSection>
            <BlueprintSection title="Stack">
              <p className="text-sm text-zinc-300">{stack.join(', ')}</p>
              <p className="mt-1 text-xs text-zinc-600">{recommendation.stackReason}</p>
            </BlueprintSection>
            <BlueprintSection title="Setup externo probable" className="sm:col-span-2">
              <ul className="space-y-1 text-sm text-zinc-400">
                {recommendation.externalSetup.map((item) => (
                  <li key={item}>· {item}</li>
                ))}
              </ul>
            </BlueprintSection>
          </div>

          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
            <p className="text-sm font-medium text-emerald-200">Próximo paso</p>
            <p className="mt-1 text-sm text-emerald-100/80">
              Abrí Build Studio para generar el MVP con preview en vivo y seguir iterando con prompts.
            </p>
          </div>
        </div>
      )}

      {error && <p className="text-sm text-red-400">{error}</p>}

      <div className="flex flex-wrap gap-3 border-t border-exist-border pt-6">
        {step > 0 && (
          <Button variant="secondary" onClick={back} disabled={isLoading}>
            Atrás
          </Button>
        )}
        {step < STEPS.length - 1 ? (
          <Button onClick={next} disabled={step === 0 && !idea.trim()}>
            Continuar
          </Button>
        ) : (
          <Button onClick={() => onSubmit({ idea: idea.trim(), config })} disabled={isLoading || !idea.trim()}>
            {isLoading ? 'Creando Build…' : 'Abrir Build Studio'}
          </Button>
        )}
      </div>
    </div>
  )
}

function BlueprintSection({
  title,
  children,
  className = '',
}: {
  title: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`rounded-xl border border-exist-border bg-exist-surface/20 p-4 ${className}`}>
      <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">{title}</p>
      <div className="mt-2">{children}</div>
    </div>
  )
}
