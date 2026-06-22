export type StudioAgentImageMediaType = 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp'

export interface StudioAgentImage {
  mediaType: StudioAgentImageMediaType
  data: string
  name?: string
}

const ALLOWED_MEDIA = new Set<StudioAgentImageMediaType>([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
])

export const MAX_STUDIO_AGENT_IMAGES = 3
export const MAX_STUDIO_IMAGE_BYTES = 4 * 1024 * 1024

function approxBase64Bytes(data: string): number {
  const trimmed = data.replace(/\s/g, '')
  if (!trimmed) return 0
  const padding = trimmed.endsWith('==') ? 2 : trimmed.endsWith('=') ? 1 : 0
  return Math.floor((trimmed.length * 3) / 4) - padding
}

export function readStudioAgentImages(value: unknown): StudioAgentImage[] | undefined {
  if (!Array.isArray(value) || value.length === 0) return undefined

  const images: StudioAgentImage[] = []
  let totalBytes = 0

  for (const item of value.slice(0, MAX_STUDIO_AGENT_IMAGES)) {
    if (!item || typeof item !== 'object') continue
    const mediaType = (item as { mediaType?: string }).mediaType
    const dataRaw = (item as { data?: string }).data
    if (typeof mediaType !== 'string' || !ALLOWED_MEDIA.has(mediaType as StudioAgentImageMediaType)) continue
    if (typeof dataRaw !== 'string' || !dataRaw.trim()) continue

    const data = dataRaw.trim()
    const bytes = approxBase64Bytes(data)
    if (bytes <= 0 || bytes > MAX_STUDIO_IMAGE_BYTES) continue
    if (totalBytes + bytes > MAX_STUDIO_IMAGE_BYTES) break

    totalBytes += bytes
    const name = (item as { name?: string }).name
    images.push({
      mediaType: mediaType as StudioAgentImageMediaType,
      data,
      name: typeof name === 'string' ? name.slice(0, 200) : undefined,
    })
  }

  return images.length ? images : undefined
}
