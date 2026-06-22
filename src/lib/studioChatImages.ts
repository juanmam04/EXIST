import type { StudioChatImage, StudioImageMediaType, StudioMessage } from '../types/studio'
import { isChallengeLastApplyMessage } from './conversationThread'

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

/** User shows broken/unstyled result — fix locally, no vision agent needed. */
export function isUnstyledDesignComplaint(text: string): boolean {
  const c = text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  return (
    /\b(sin css|without css|no css|solo html|just html|plain html|html crudo|unstyled|sin diseno|sin estilo|without design|no style|sin disenar)\b/.test(
      c,
    ) ||
    /\b(no\s+tiene[n]?\s+estilo|sin\s+estilos?|no\s+estilos?)\b/.test(c) ||
    /\b(botones?|inputs?|campos?)\b.*\b(sin\s+estilo|sin\s+css|solo\s+html|plain|crudo)\b/.test(c) ||
    (/\b(lo hiciste|what you made|mira esto|look at this|ves esto|see this)\b/.test(c) &&
      /\b(css|html|diseno|design|estilo|style|feo|mal|horrible|igual|same)\b/.test(c)) ||
    /\b(no viste la foto|foto del login|la foto del login)\b/.test(c)
  )
}

export function mentionsLoginScreen(text: string): boolean {
  const c = text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  return /\b(login|ingresar|inicio de sesion|sign[\s-]?in)\b/.test(c)
}

export function isFrustratedRepeatComplaint(text: string): boolean {
  const c = text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  return (
    /\b(porque|por qué|why)\b/.test(c) &&
    /\b(respondes|respondes|contestas|repites|mismo|igual|again)\b/.test(c)
  )
}

function recentUserStyleComplaints(messages: StudioMessage[]): boolean {
  return messages.slice(-10).some(
    (m) => m.role === 'user' && (isUnstyledDesignComplaint(m.content) || mentionsLoginScreen(m.content)),
  )
}

/** Prefer fixing CSS in code over repeating "refresh the preview" text. */
export function shouldFixStylesNow(
  text: string,
  messages: StudioMessage[],
  previewRoute: string,
): boolean {
  if (isUnstyledDesignComplaint(text)) return true
  if (mentionsLoginScreen(text) && isChallengeLastApplyMessage(text)) return true
  if (previewRoute === 'login' && isChallengeLastApplyMessage(text)) return true
  if (isFrustratedRepeatComplaint(text) && recentUserStyleComplaints(messages)) return true
  if (/\b(no\s+me\s+des|hace\s+el\s+cambio|aplic[aá])\b/.test(text.toLowerCase()) && recentUserStyleComplaints(messages)) {
    return true
  }
  return false
}

export function resolveStyleFixScreen(text: string, previewRoute: string): string {
  if (mentionsLoginScreen(text) || previewRoute === 'login') return 'login'
  return previewRoute || 'home'
}

export function findRecentUserAttachments(messages: StudioMessage[]): StudioChatImage[] {
  const out: StudioChatImage[] = []
  for (const m of [...messages].reverse()) {
    if (m.role !== 'user' || !m.attachments?.length) continue
    for (const a of m.attachments) {
      out.push({ ...a, id: a.id ?? `${m.id}-${out.length}` })
      if (out.length >= MAX_STUDIO_CHAT_IMAGES) return out
    }
  }
  return out
}

const VISION_MAX_EDGE = 1280
const VISION_JPEG_QUALITY = 0.82

/** Shrink images before API — vision models don't need 4MB screenshots. */
export async function compressStudioChatImage(img: StudioChatImage): Promise<StudioChatImage> {
  if (typeof document === 'undefined') return img

  return new Promise((resolve) => {
    const el = new Image()
    el.onload = () => {
      const scale = Math.min(1, VISION_MAX_EDGE / Math.max(el.width, el.height, 1))
      const w = Math.max(1, Math.round(el.width * scale))
      const h = Math.max(1, Math.round(el.height * scale))
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        resolve(img)
        return
      }
      ctx.drawImage(el, 0, 0, w, h)
      try {
        const dataUrl = canvas.toDataURL('image/jpeg', VISION_JPEG_QUALITY)
        resolve({
          ...img,
          mediaType: 'image/jpeg',
          dataUrl,
          name: img.name.replace(/\.[^.]+$/, '') + '.jpg',
        })
      } catch {
        resolve(img)
      }
    }
    el.onerror = () => resolve(img)
    el.src = img.dataUrl
  })
}

export async function prepareStudioImagesForApi(images: StudioChatImage[]): Promise<
  { mediaType: StudioImageMediaType; data: string; name?: string }[]
> {
  const compressed = await Promise.all(images.map((img) => compressStudioChatImage(img)))
  return studioImagesToApiPayload(compressed)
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
