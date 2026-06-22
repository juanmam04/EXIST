import type { StudioChatImage, StudioImageMediaType } from '../types/studio'

export const MAX_STUDIO_CHAT_IMAGES = 3
export const MAX_STUDIO_CHAT_IMAGE_BYTES = 4 * 1024 * 1024

const ALLOWED_TYPES = new Set<StudioImageMediaType>(['image/jpeg', 'image/png', 'image/gif', 'image/webp'])

export function isAllowedStudioImageFile(file: File): boolean {
  return ALLOWED_TYPES.has(file.type as StudioImageMediaType)
}

function uid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function base64FromDataUrl(dataUrl: string): string {
  const idx = dataUrl.indexOf(',')
  return idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl
}

export function studioImagesToApiPayload(images: StudioChatImage[]): {
  mediaType: StudioImageMediaType
  data: string
  name?: string
}[] {
  return images.map((img) => ({
    mediaType: img.mediaType,
    data: base64FromDataUrl(img.dataUrl),
    name: img.name,
  }))
}

export function defaultImageCommand(language: 'es' | 'en'): string {
  return language === 'es'
    ? 'Usá la imagen adjunta como referencia visual y mejorá el diseño de la app.'
    : 'Use the attached image as a visual reference and improve the app design.'
}

export async function fileToStudioChatImage(file: File): Promise<StudioChatImage> {
  if (!isAllowedStudioImageFile(file)) {
    throw new Error('unsupported')
  }
  if (file.size > MAX_STUDIO_CHAT_IMAGE_BYTES) {
    throw new Error('too_large')
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('read_failed'))
    }
    reader.onerror = () => reject(new Error('read_failed'))
    reader.readAsDataURL(file)
  })

  return {
    id: uid(),
    name: file.name || 'image',
    mediaType: file.type as StudioImageMediaType,
    dataUrl,
  }
}

export async function readClipboardImage(item: DataTransferItem): Promise<StudioChatImage | null> {
  const file = item.getAsFile()
  if (!file || !isAllowedStudioImageFile(file)) return null
  try {
    return await fileToStudioChatImage(file)
  } catch {
    return null
  }
}
