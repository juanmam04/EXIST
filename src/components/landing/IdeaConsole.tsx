import { useState } from 'react'
import { DEFAULT_IDEA } from '../../constants/defaultIdea'
import { onEnterSubmit } from '../../lib/onEnterSubmit'
import { assessIdeaInput } from '../../services/assessIdeaInput'
import { quickValidateIdeaInput } from '../../lib/validateIdeaInput'
import { useTranslation } from 'react-i18next'

interface IdeaConsoleProps {
  onSubmit: (idea: string) => void
  isLoading?: boolean
  error?: string | null
  placeholder?: string
  hintText?: string
  inputLabel?: string
  id?: string
  useDefaultIfEmpty?: boolean
  requireNonEmpty?: boolean
  defaultValue?: string
}

export function IdeaConsole({
  onSubmit,
  isLoading = false,
  error,
  placeholder,
  hintText,
  inputLabel,
  id = 'idea-console',
  useDefaultIfEmpty = true,
  requireNonEmpty = false,
  defaultValue = '',
}: IdeaConsoleProps) {
  const { t } = useTranslation()
  const [idea, setIdea] = useState(defaultValue)
  const [localError, setLocalError] = useState<string | null>(null)
  const [assessing, setAssessing] = useState(false)

  const busy = isLoading || assessing
  const displayError = error ?? localError

  const handleSubmit = async () => {
    const value = idea.trim()
    if (requireNonEmpty && !value) return
    if (busy) return

    const toSubmit = value || (useDefaultIfEmpty ? DEFAULT_IDEA : '')
    if (!toSubmit) return

    setLocalError(null)
    setAssessing(true)
    try {
      const quick = quickValidateIdeaInput(toSubmit)
      if (!quick.valid) {
        setLocalError(quick.reason)
        return
      }

      const assessment = await assessIdeaInput(toSubmit)
      if (!assessment.valid) {
        setLocalError(assessment.reason)
        return
      }

      onSubmit(toSubmit)
    } finally {
      setAssessing(false)
    }
  }

  const canSubmit =
    !busy && (!requireNonEmpty || idea.trim().length > 0) && (idea.trim().length > 0 || useDefaultIfEmpty)

  return (
    <div className="w-full">
      <div className="landing-input-shell group rounded-2xl border border-white/[0.1] bg-[#0c0c0f] shadow-[0_0_0_1px_rgba(255,255,255,0.02)_inset,0_8px_40px_rgba(0,0,0,0.35)] transition-[border-color,box-shadow] duration-300 focus-within:border-exist-accent/35 focus-within:shadow-[0_0_48px_rgba(10,132,255,0.08),0_8px_40px_rgba(0,0,0,0.35),inset_0_1px_0_0_rgba(255,255,255,0.05)]">
        <div className="border-b border-white/[0.05] px-5 py-3 sm:px-6">
          <label htmlFor={id} className="text-xs font-medium tracking-wide text-zinc-500">
            {inputLabel ?? t('generation.input')}
          </label>
        </div>

        <div className="p-5 sm:p-6">
          <p className="mb-3.5 text-base font-medium text-zinc-300 sm:text-[15px]">
            {hintText ?? t('generation.startMessy')}
          </p>

          <textarea
            id={id}
            value={idea}
            onChange={(e) => {
              setIdea(e.target.value)
              if (localError) setLocalError(null)
            }}
            placeholder={placeholder ?? t('generation.wantToBuild')}
            rows={6}
            disabled={busy}
            className="min-h-[140px] w-full resize-none bg-transparent text-base leading-relaxed text-exist-text placeholder:text-zinc-600 focus:outline-none disabled:opacity-50 sm:min-h-[156px]"
            onKeyDown={(e) => onEnterSubmit(e, () => void handleSubmit(), { disabled: !canSubmit })}
          />
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-white/[0.06] px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={!canSubmit}
            className="group inline-flex items-center gap-1.5 rounded-lg border border-exist-accent/40 bg-exist-accent/10 px-4 py-3 text-base font-medium text-white transition-all duration-200 hover:border-exist-accent/60 hover:bg-exist-accent/20 disabled:cursor-not-allowed disabled:opacity-50 sm:py-2.5 sm:text-sm"
          >
            {assessing ? (
              <>
                <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                {t('generation.checkIdea')}
              </>
            ) : isLoading ? (
              <>
                <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                {t('generation.generating')}
              </>
            ) : (
              <>
                {t('generation.makeItExist')}
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 14 14"
                  fill="none"
                  aria-hidden="true"
                  className="text-exist-accent transition-transform duration-200 group-hover:translate-x-0.5"
                >
                  <path
                    d="M2.5 7h7M6.5 4.5 9 7l-2.5 2.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </>
            )}
          </button>
        </div>
      </div>

      {displayError && (
        <p className="mt-3 rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-left text-sm text-red-400">
          {displayError}
        </p>
      )}
    </div>
  )
}
