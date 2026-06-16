const WHISPER_URL = 'https://api.openai.com/v1/audio/transcriptions'

export async function transcribeWithWhisper(
  audioBuffer: Buffer,
  mimeType: string,
  language?: string,
): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    throw new Error(
      'Transcripción por audio no disponible en este navegador. Usa Chrome/Edge o configura OPENAI_API_KEY.',
    )
  }

  const ext = mimeType.includes('mp4') || mimeType.includes('aac') ? 'm4a' : 'webm'
  const file = new File([audioBuffer], `recording.${ext}`, { type: mimeType || 'audio/webm' })

  const form = new FormData()
  form.append('file', file)
  form.append('model', 'whisper-1')
  if (language && language !== 'auto') {
    form.append('language', language.slice(0, 2).toLowerCase())
  }
  form.append('response_format', 'json')

  const res = await fetch(WHISPER_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  })

  if (!res.ok) {
    const err = (await res.json().catch(() => null)) as { error?: { message?: string } } | null
    throw new Error(err?.error?.message ?? 'Whisper transcription failed.')
  }

  const data = (await res.json()) as { text?: string }
  const text = typeof data.text === 'string' ? data.text.trim() : ''
  if (!text) throw new Error('No se detectó voz en la grabación.')
  return text
}
