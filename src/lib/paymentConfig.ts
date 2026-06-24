export function getPaymentLink(): string | null {
  const link = import.meta.env.VITE_PAYMENT_LINK?.trim()
  return link || null
}

export function getProCtaHref(): string {
  const payment = getPaymentLink()
  if (payment) return payment
  return 'mailto:hello@exist.app?subject=Early%20access%20%E2%80%94%20Exist%20Pro'
}

export function getProCtaLabel(): string {
  return getPaymentLink() ? 'Upgrade to Pro' : 'Join early access'
}
