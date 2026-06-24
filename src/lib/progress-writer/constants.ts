import type { ProgressOutputMeta } from './types'

export const PROGRESS_TONES = [
  'raw_founder',
  'funny',
  'technical',
  'indie_hacker',
  'serious',
  'chaotic_but_smart',
] as const

export type ProgressTone = (typeof PROGRESS_TONES)[number]

export const PROGRESS_TONE_LABELS: Record<ProgressTone, string> = {
  raw_founder: 'Raw founder',
  funny: 'Funny',
  technical: 'Technical',
  indie_hacker: 'Indie hacker',
  serious: 'Serious',
  chaotic_but_smart: 'Chaotic but smart',
}

export const DEFAULT_VOICE =
  'honest, direct, slightly funny, not overpolished, no corporate bullshit, no AI cringe'

export const MIN_RAW_INPUT_LENGTH = 12

export const PROGRESS_OUTPUT_META: ProgressOutputMeta[] = [
  {
    key: 'casual_tweet',
    title: 'X post',
    description: 'For quick build updates',
  },
  {
    key: 'founder_tweet',
    title: 'Founder update',
    description: 'For build-in-public',
  },
  {
    key: 'technical_tweet',
    title: 'Technical update',
    description: 'For dev/product details',
  },
  {
    key: 'changelog',
    title: 'Changelog',
    description: 'For clean progress logs',
  },
  {
    key: 'linkedin_post',
    title: 'LinkedIn post',
    description: 'For a more professional update',
  },
]

export const PROGRESS_OUTPUT_KEYS = PROGRESS_OUTPUT_META.map((m) => m.key)
