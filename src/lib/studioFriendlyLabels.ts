/** Human labels for builders who work in prompts, not file paths. */

const PART_LABELS: Record<string, { es: string; en: string }> = {
  Home: { es: 'Pantalla principal', en: 'Home screen' },
  Landing: { es: 'Página de inicio', en: 'Landing page' },
  Login: { es: 'Inicio de sesión', en: 'Sign in' },
  Dashboard: { es: 'Panel principal', en: 'Dashboard' },
  Admin: { es: 'Panel de administración', en: 'Admin panel' },
  Pricing: { es: 'Precios', en: 'Pricing' },
  Checkout: { es: 'Pago', en: 'Checkout' },
  Booking: { es: 'Reservas', en: 'Booking' },
  Products: { es: 'Productos', en: 'Products' },
  appConfig: { es: 'Ajustes del producto', en: 'Product settings' },
}

export function friendlyPartLabel(path: string, locale: 'es' | 'en'): string {
  const base = path.split('/').pop()?.replace(/\.(tsx|ts|jsx|js|json)$/i, '') ?? path
  return PART_LABELS[base]?.[locale] ?? (locale === 'es' ? `Parte: ${base}` : `Part: ${base}`)
}

export function isTechnicalPath(path: string): boolean {
  return /\.(tsx?|jsx?|json)$/i.test(path) || path.includes('/')
}
