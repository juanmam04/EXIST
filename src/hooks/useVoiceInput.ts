import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getSpeechRecognition,
  isSpeechRecognitionSupported,
  type SpeechRecognitionEventLike,
  type SpeechRecognitionLike,
} from '../lib/speechRecognition'
import { transcribeAudioBlob } from '../services/transcribeApi'

export type VoiceInputStatus = 'idle' | 'recording' | 'transcribing'

function mergeText(base: string, addition: string): string {
  const a = base.trim()
  const b = addition.trim()
  if (!a) return b
  if (!b) return a
  return `${a} ${b}`
}

function pickRecorderMime(): string {
  const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac']
  for (const type of types) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type)) {
      return type
    }
  }
  return 'audio/webm'
}

function transcriptFromSession(event: SpeechRecognitionEventLike): string {
  let text = ''
  for (let i = 0; i < event.results.length; i++) {
    text += event.results[i]?.[0]?.transcript ?? ''
  }
  return text.trim()
}

interface UseVoiceInputOptions {
  speechLanguageTag: string
  whisperLanguageHint?: string
  getBaseText: () => string
  onTextChange: (value: string) => void
}

export function useVoiceInput({
  speechLanguageTag,
  whisperLanguageHint,
  getBaseText,
  onTextChange,
}: UseVoiceInputOptions) {
  const [status, setStatus] = useState<VoiceInputStatus>('idle')
  const [error, setError] = useState<string | null>(null)
  const [supported, setSupported] = useState(false)

  const baseTextRef = useRef('')
  const chunksRef = useRef<Blob[]>([])
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const speechTranscriptRef = useRef('')
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    setSupported(
      typeof navigator !== 'undefined' &&
        Boolean(navigator.mediaDevices?.getUserMedia) &&
        typeof MediaRecorder !== 'undefined',
    )
  }, [])

  const cleanupStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    mediaRecorderRef.current = null
    recognitionRef.current = null
  }, [])

  const stopRecording = useCallback(async () => {
    const recorder = mediaRecorderRef.current
    const recognition = recognitionRef.current
    const hadLiveSpeech = isSpeechRecognitionSupported()

    if (recognition) {
      try {
        recognition.stop()
      } catch {
        /* ignore */
      }
    }

    if (!recorder || recorder.state === 'inactive') {
      cleanupStream()
      setStatus('idle')
      return
    }

    const blobPromise = new Promise<Blob>((resolve) => {
      recorder.onstop = () => {
        const mime = recorder.mimeType || pickRecorderMime()
        resolve(new Blob(chunksRef.current, { type: mime }))
      }
      recorder.stop()
    })

    setStatus('transcribing')

    try {
      const liveText = speechTranscriptRef.current.trim()
      if (hadLiveSpeech && liveText) {
        onTextChange(mergeText(baseTextRef.current, liveText))
        setStatus('idle')
        cleanupStream()
        return
      }

      const blob = await blobPromise
      if (blob.size < 800) {
        throw new Error('Grabación muy corta. Mantené el micrófono un poco más.')
      }

      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller

      const text = await transcribeAudioBlob(blob, whisperLanguageHint, controller.signal)
      onTextChange(mergeText(baseTextRef.current, text))
      setError(null)
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      const message =
        err instanceof Error
          ? err.message
          : 'No se pudo transcribir. Probá de nuevo o escribí el mensaje.'
      setError(message)
    } finally {
      chunksRef.current = []
      speechTranscriptRef.current = ''
      baseTextRef.current = ''
      cleanupStream()
      setStatus('idle')
    }
  }, [cleanupStream, whisperLanguageHint, onTextChange])

  const startRecording = useCallback(async () => {
    if (!supported || status !== 'idle') return

    setError(null)
    baseTextRef.current = getBaseText()
    speechTranscriptRef.current = ''
    chunksRef.current = []

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream

      const mime = pickRecorderMime()
      const recorder = new MediaRecorder(stream, { mimeType: mime })
      mediaRecorderRef.current = recorder

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }
      recorder.start(250)

      const SpeechRecognition = getSpeechRecognition()
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition()
        recognitionRef.current = recognition
        recognition.lang = speechLanguageTag
        recognition.continuous = true
        recognition.interimResults = true
        recognition.maxAlternatives = 1

        recognition.onresult = (event) => {
          const session = transcriptFromSession(event)
          if (!session) return
          speechTranscriptRef.current = session
          onTextChange(mergeText(baseTextRef.current, session))
        }

        recognition.onerror = (event) => {
          if (event.error === 'not-allowed') {
            setError('Permiso de micrófono denegado.')
          }
        }

        recognition.start()
      }

      setStatus('recording')
    } catch (err) {
      cleanupStream()
      const message =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Necesitamos permiso para usar el micrófono.'
          : 'No se pudo acceder al micrófono.'
      setError(message)
      setStatus('idle')
    }
  }, [cleanupStream, getBaseText, speechLanguageTag, onTextChange, status, supported])

  const toggle = useCallback(() => {
    if (status === 'recording') void stopRecording()
    else void startRecording()
  }, [startRecording, status, stopRecording])

  const cancel = useCallback(() => {
    abortRef.current?.abort()
    const recognition = recognitionRef.current
    if (recognition) {
      try {
        recognition.abort()
      } catch {
        /* ignore */
      }
    }
    const recorder = mediaRecorderRef.current
    if (recorder && recorder.state !== 'inactive') {
      recorder.onstop = null
      recorder.stop()
    }
    chunksRef.current = []
    speechTranscriptRef.current = ''
    baseTextRef.current = ''
    cleanupStream()
    setStatus('idle')
  }, [cleanupStream])

  useEffect(() => () => cancel(), [cancel])

  return {
    status,
    error,
    supported,
    liveSpeech: isSpeechRecognitionSupported(),
    isRecording: status === 'recording',
    isTranscribing: status === 'transcribing',
    toggle,
    cancel,
    clearError: () => setError(null),
  }
}
