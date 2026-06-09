import { apiBadResponseMessage, apiNetworkErrorMessage, apiUrl } from '../lib/api'

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result
      if (typeof result !== 'string') {
        reject(new Error('No se pudo leer el audio.'))
        return
      }
      const base64 = result.split(',')[1]
      if (!base64) {
        reject(new Error('Audio inválido.'))
        return
      }
      resolve(base64)
    }
    reader.onerror = () => reject(new Error('No se pudo leer el audio.'))
    reader.readAsDataURL(blob)
  })
}

export async function transcribeAudioBlob(
  blob: Blob,
  languageHint?: string,
  signal?: AbortSignal,
): Promise<string> {
  const audio = await blobToBase64(blob)

  const res = await fetch(apiUrl('/api/transcribe'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      audio,
      mimeType: blob.type || 'audio/webm',
      language: languageHint ?? 'auto',
    }),
    signal,
  })

  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { error?: string } | null
    throw new Error(data?.error ?? apiBadResponseMessage())
  }

  const data = (await res.json()) as { text?: string }
  const text = typeof data.text === 'string' ? data.text.trim() : ''
  if (!text) throw new Error('No se detectó voz en la grabación.')
  return text
}

export function transcribeNetworkErrorMessage(): string {
  return apiNetworkErrorMessage()
}
