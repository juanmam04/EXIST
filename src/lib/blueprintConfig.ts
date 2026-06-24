import type { BlueprintInput } from '../types/blueprint'

export const BLUEPRINT_EXAMPLE: BlueprintInput = {
  idea:
    'A tool that turns messy voice notes into structured product specs for indie hackers who think faster than they can write.',
  target_user: 'Solo founders and indie hackers juggling too many half-formed ideas',
  problem: 'Ideas die in Notes app chaos — never scoped enough to start building',
  stage: 'just an idea',
  goal: 'define MVP',
}

export function getPaymentLink(): string | null {
  const link = import.meta.env.VITE_PAYMENT_LINK?.trim()
  return link || null
}

export function getUnlockHref(): string {
  const payment = getPaymentLink()
  if (payment) return payment
  return 'mailto:hello@exist.app?subject=Early%20access%20%E2%80%94%20full%20blueprint'
}

export function getUnlockLabel(): string {
  return getPaymentLink() ? 'Unlock full blueprint for $9' : 'Join early access'
}
