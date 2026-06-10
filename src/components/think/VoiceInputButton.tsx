import type { VoiceInputStatus } from '../../hooks/useVoiceInput'

interface VoiceInputButtonProps {
  status: VoiceInputStatus
  supported: boolean
  disabled?: boolean
  onToggle: () => void
}

export function VoiceInputButton({ status, supported, disabled, onToggle }: VoiceInputButtonProps) {
  if (!supported) return null

  const isRecording = status === 'recording'
  const isTranscribing = status === 'transcribing'

  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled || isTranscribing}
      aria-label={
        isTranscribing ? 'Transcribiendo' : isRecording ? 'Detener grabación' : 'Grabar audio'
      }
      className={`mb-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors disabled:opacity-30 ${
        isRecording
          ? 'bg-red-500/20 text-red-400 ring-2 ring-red-500/40'
          : 'text-zinc-500 hover:bg-zinc-800 hover:text-white'
      }`}
    >
      {isTranscribing ? (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-zinc-600 border-t-zinc-300" />
      ) : isRecording ? (
        <span className="relative flex h-3 w-3 items-center justify-center">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-60" />
          <span className="relative h-2.5 w-2.5 rounded-sm bg-red-400" />
        </span>
      ) : (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <rect x="5.5" y="2" width="5" height="8" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="M3.5 8a4.5 4.5 0 009 0M8 12.5V14"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      )}
    </button>
  )
}
