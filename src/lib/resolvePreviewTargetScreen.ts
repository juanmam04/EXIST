/** Map studio.previewRoute → build plan screen id / page file key */
export function resolvePreviewTargetScreen(
  previewRoute: string | undefined,
  pageIds: string[] | undefined,
  explicitScreen?: string,
): string {
  if (explicitScreen) return explicitScreen === 'book' ? 'booking' : explicitScreen

  const route = (previewRoute ?? 'home').toLowerCase()
  const mapped = route === 'book' ? 'booking' : route

  const known = ['home', 'login', 'dashboard', 'admin', 'checkout', 'booking', 'pricing', 'products', 'listings']
  if (known.includes(mapped)) return mapped
  if (pageIds?.includes(mapped)) return mapped
  if (pageIds?.includes(route)) return route === 'book' ? 'booking' : route

  return 'home'
}

export function screenToPagePath(screen: string): string {
  switch (screen) {
    case 'login':
      return 'src/pages/Login.tsx'
    case 'checkout':
      return 'src/pages/Checkout.tsx'
    case 'admin':
      return 'src/pages/Admin.tsx'
    case 'dashboard':
      return 'src/pages/Dashboard.tsx'
    case 'booking':
      return 'src/pages/Booking.tsx'
    case 'pricing':
      return 'src/pages/Pricing.tsx'
    default:
      return 'src/pages/Home.tsx'
  }
}
