import type { ProductType } from '../types/buildConfig'

export type RecommendationBadge = 'recommended' | 'also-relevant' | 'not-for-mvp'

export interface ProductTypeMeta {
  id: ProductType
  label: string
  shortDescription: string
  whenToUse: string
  example: string
}

export interface ProductTypeRanking {
  type: ProductType
  badge: RecommendationBadge
  fitReason: string
  score: number
}

export interface UserModuleOption {
  id: string
  label: string
  description: string
  group: 'client' | 'business' | 'system'
  technicalModules: string[]
  defaultForMvp?: boolean
}

export interface BuildRecommendation {
  primaryProductType: ProductType
  secondaryProductType?: ProductType
  productRankings: ProductTypeRanking[]
  targetUsers: string
  marketInsight: string
  suggestedCountry: string
  suggestedMarket: string
  suggestedLanguage: string
  suggestedCurrency: string
  userModules: UserModuleOption[]
  defaultModuleIds: string[]
  notInV1: string[]
  externalSetup: string[]
  stackRecommendation: string
  stackReason: string
  blueprintSummary: string
}

export const PRODUCT_TYPE_META: Record<ProductType, ProductTypeMeta> = {
  booking: {
    id: 'booking',
    label: 'Booking app',
    shortDescription: 'Turnos, disponibilidad, calendarios y reservas.',
    whenToUse: 'Cuando el dolor es agendar, confirmar o gestionar citas.',
    example: 'Peluquerías, clínicas, talleres, consultorios.',
  },
  saas: {
    id: 'saas',
    label: 'SaaS',
    shortDescription: 'Software con cuentas, planes y panel para el dueño.',
    whenToUse: 'Cuando vendés una herramienta recurrente a negocios o equipos.',
    example: 'CRM, gestión interna, herramientas B2B.',
  },
  marketplace: {
    id: 'marketplace',
    label: 'Marketplace',
    shortDescription: 'Muchos proveedores listados y transacciones entre partes.',
    whenToUse: 'Cuando conectás oferta y demanda en un mismo lugar público.',
    example: 'Directorio de salones, freelancers, servicios locales.',
  },
  ecommerce: {
    id: 'ecommerce',
    label: 'E-commerce',
    shortDescription: 'Catálogo, carrito y checkout de productos.',
    whenToUse: 'Cuando vendés productos físicos o digitales directo al cliente.',
    example: 'Tienda online, merch, cursos descargables.',
  },
  'ai-tool': {
    id: 'ai-tool',
    label: 'AI Tool',
    shortDescription: 'Producto donde la IA hace el trabajo principal.',
    whenToUse: 'Cuando el valor central es generar, analizar o automatizar con IA.',
    example: 'Copilots, generadores, asistentes especializados.',
  },
  directory: {
    id: 'directory',
    label: 'Directory',
    shortDescription: 'Listados, perfiles y búsqueda — sin transacción compleja.',
    whenToUse: 'Cuando el valor es descubrir opciones, no cerrar la reserva adentro.',
    example: 'Guías locales, rankings, comparadores simples.',
  },
  community: {
    id: 'community',
    label: 'Community',
    shortDescription: 'Miembros, contenido y pertenencia recurrente.',
    whenToUse: 'Cuando el núcleo es comunidad, cursos o membresía.',
    example: 'Clubes, membresías, espacios privados.',
  },
  dashboard: {
    id: 'dashboard',
    label: 'Internal tool',
    shortDescription: 'Panel interno para operar un negocio o equipo.',
    whenToUse: 'Cuando el usuario principal es el equipo, no el cliente final.',
    example: 'Ops, reporting, backoffice.',
  },
  'job-board': {
    id: 'job-board',
    label: 'Job board',
    shortDescription: 'Ofertas, postulaciones y matching laboral.',
    whenToUse: 'Cuando conectás empresas con candidatos.',
    example: 'Bolsa de trabajo nicho, freelance gigs.',
  },
  landing: {
    id: 'landing',
    label: 'Landing / Waitlist',
    shortDescription: 'Validar demanda antes de construir el producto completo.',
    whenToUse: 'Cuando todavía necesitás probar interés con algo chico.',
    example: 'Waitlist, early access, pre-launch.',
  },
}

const BOOKING_KW =
  /\b(peluquer|barber|sal[oó]n|turno|reserv|cita|appointment|agenda|calendario|booking|horario|disponibilidad|spa|clinic|consultorio|taller|mec[aá]nico|dentist|odontolog)\b/i
const MARKETPLACE_KW =
  /\b(marketplace|market|varios|muchos|listar|directorio p[uú]blico|proveedores|vendedores|comprar y vender|freelancer)\b/i
const ECOMMERCE_KW = /\b(tienda|shop|ecommerce|e-commerce|producto|carrito|checkout|cat[aá]logo|venta online)\b/i
const AI_KW = /\b(ai|ia|inteligencia artificial|gpt|llm|copilot|generar|automatizar con ai)\b/i
const COMMUNITY_KW = /\b(comunidad|membership|membres[ií]a|suscripci[oó]n|club|curso|foro)\b/i
const DASHBOARD_KW = /\b(dashboard|panel interno|backoffice|ops|reportes internos|equipo interno)\b/i
const JOB_KW = /\b(trabajo|job|empleo|postulaci[oó]n|cv|reclutamiento|hiring)\b/i
const SAAS_KW =
  /\b(saas|software|plataforma|gesti[oó]n|workflow|herramienta para empresas|b2b|suscripci[oó]n mensual)\b/i
const LANDING_KW = /\b(waitlist|lista de espera|validar idea|landing|pre-launch|early access)\b/i

function scoreProductTypes(idea: string): ProductTypeRanking[] {
  const scores: Record<ProductType, number> = {
    booking: 0,
    saas: 0,
    marketplace: 0,
    ecommerce: 0,
    'ai-tool': 0,
    directory: 0,
    community: 0,
    dashboard: 0,
    'job-board': 0,
    landing: 0,
  }

  if (BOOKING_KW.test(idea)) scores.booking += 10
  if (MARKETPLACE_KW.test(idea)) scores.marketplace += 8
  if (ECOMMERCE_KW.test(idea)) scores.ecommerce += 8
  if (AI_KW.test(idea)) scores['ai-tool'] += 9
  if (COMMUNITY_KW.test(idea)) scores.community += 7
  if (DASHBOARD_KW.test(idea)) scores.dashboard += 7
  if (JOB_KW.test(idea)) scores['job-board'] += 8
  if (SAAS_KW.test(idea)) scores.saas += 5
  if (LANDING_KW.test(idea)) scores.landing += 6

  if (BOOKING_KW.test(idea)) {
    scores.saas += 3
    scores.marketplace += 2
    scores.directory += 1
  }
  if (!Object.values(scores).some((s) => s > 0)) {
    scores.saas += 4
    scores.landing += 2
  }

  const sorted = (Object.entries(scores) as [ProductType, number][])
    .sort((a, b) => b[1] - a[1])
    .map(([type, score], index) => {
      let badge: RecommendationBadge = 'not-for-mvp'
      let fitReason = 'No encaja con el MVP que describiste.'
      if (index === 0 && score > 0) {
        badge = 'recommended'
        fitReason = fitReasonFor(type, idea, true)
      } else if (index === 1 && score >= 3) {
        badge = 'also-relevant'
        fitReason = fitReasonFor(type, idea, false)
      } else if (score >= 5) {
        badge = 'also-relevant'
        fitReason = fitReasonFor(type, idea, false)
      }
      return { type, badge, fitReason, score }
    })

  return sorted
}

function fitReasonFor(type: ProductType, idea: string, primary: boolean): string {
  if (type === 'booking' && BOOKING_KW.test(idea)) {
    return primary
      ? 'Tu idea habla de turnos, disponibilidad o reservas — este es el encaje más directo.'
      : 'Podés sumar panel del dueño y cuentas después, pero el núcleo es reservar.'
  }
  if (type === 'saas') {
    return primary
      ? 'Encaja si el valor es una herramienta recurrente con cuentas y configuración.'
      : 'Útil si además del booking querés planes, settings y backoffice del negocio.'
  }
  if (type === 'marketplace') {
    return 'Solo conviene si querés listar muchos negocios públicamente — suele ser más pesado para V1.'
  }
  if (type === 'directory') {
    return 'Mejor si solo querés mostrar opciones, no cerrar la reserva dentro de la app.'
  }
  if (type === 'landing') {
    return 'Ideal si todavía estás validando demanda antes de construir todo.'
  }
  return PRODUCT_TYPE_META[type].whenToUse
}

function inferTargetUsers(idea: string, productType: ProductType): string {
  if (BOOKING_KW.test(idea)) {
    return 'Clientes que reservan + dueños/empleados del negocio que gestionan agenda'
  }
  if (productType === 'marketplace') return 'Compradores y vendedores/proveedores en el mismo mercado'
  if (productType === 'ecommerce') return 'Compradores online y el equipo que opera la tienda'
  if (productType === 'saas') return 'Usuarios finales del producto y el admin del negocio'
  if (productType === 'ai-tool') return 'Personas que quieren resolver una tarea con IA sin fricción'
  return 'Usuarios principales que sufren el problema que describiste'
}

function inferMarket(idea: string): {
  country: string
  market: string
  language: string
  currency: string
  insight: string
} {
  const es = isSpanishIdea(idea)
  const uy = /\b(uruguay|montevideo|uyu)\b/i.test(idea)
  const ar = /\b(argentina|buenos aires|latam|latinoam[eé]rica)\b/i.test(idea)
  const mx = /\b(m[eé]xico|mexico|cdmx)\b/i.test(idea)
  const esCountry = /\b(espa[nñ]a|madrid|barcelona)\b/i.test(idea)
  const us = /\b(usa|united states|eeuu|estados unidos|san francisco|new york)\b/i.test(idea)

  if (uy) {
    return {
      country: 'Uruguay',
      market: 'Negocios locales en Uruguay',
      language: 'Spanish',
      currency: 'UYU',
      insight: 'Detecté contexto uruguayo — español y pesos uruguayos como base.',
    }
  }
  if (ar && es) {
    return {
      country: 'Global',
      market: 'LATAM — Argentina y región',
      language: 'Spanish',
      currency: 'USD',
      insight: 'Idea en español con foco LATAM — USD suele funcionar bien para pagos regionales.',
    }
  }
  if (mx) {
    return {
      country: 'Mexico',
      market: 'México',
      language: 'Spanish',
      currency: 'MXN',
      insight: 'Mercado mexicano detectado — español y MXN.',
    }
  }
  if (esCountry) {
    return {
      country: 'Spain',
      market: 'España',
      language: 'Spanish',
      currency: 'EUR',
      insight: 'Contexto España — español y EUR.',
    }
  }
  if (us) {
    return {
      country: 'United States',
      market: 'United States',
      language: 'English',
      currency: 'USD',
      insight: 'Mercado US — inglés y USD.',
    }
  }
  if (es) {
    return {
      country: 'Global',
      market: 'LATAM / hispanohablante',
      language: 'Spanish',
      currency: 'USD',
      insight: 'Tu idea está en español — sugiero LATAM/global en español. Ajustá país si apuntás a uno solo.',
    }
  }
  return {
    country: 'United States',
    market: 'Global / English-first',
    language: 'English',
    currency: 'USD',
    insight: 'Mercado global en inglés como punto de partida.',
  }
}

function isSpanishIdea(idea: string): boolean {
  return /[áéíóúñ¿¡]|(\b(para|peluquer|turno|reserva|dueñ|cliente|negocio|app|quiero|hacer|gesti[oó]n)\b)/i.test(
    idea,
  )
}

const MODULE_CATALOG: Record<ProductType, UserModuleOption[]> = {
  booking: [
    { id: 'booking-page', label: 'Página de reservas', description: 'Donde el cliente elige servicio y horario.', group: 'client', technicalModules: ['Auth & accounts'], defaultForMvp: true },
    { id: 'time-slots', label: 'Horarios disponibles', description: 'Disponibilidad en tiempo real.', group: 'client', technicalModules: [], defaultForMvp: true },
    { id: 'confirm', label: 'Confirmación de turno', description: 'Resumen y confirmación al cliente.', group: 'client', technicalModules: ['Notifications'], defaultForMvp: true },
    { id: 'cancel', label: 'Cancelar / reprogramar', description: 'Cambios sin llamar por teléfono.', group: 'client', technicalModules: ['Notifications'], defaultForMvp: false },
    { id: 'owner-dashboard', label: 'Panel del dueño', description: 'Vista del día y próximos turnos.', group: 'business', technicalModules: ['Admin panel', 'Analytics'], defaultForMvp: true },
    { id: 'availability', label: 'Gestionar disponibilidad', description: 'Bloqueos, horarios y empleados.', group: 'business', technicalModules: ['Admin panel'], defaultForMvp: true },
    { id: 'appointments', label: 'Gestionar turnos', description: 'Ver, confirmar y marcar atendidos.', group: 'business', technicalModules: ['Admin panel'], defaultForMvp: true },
    { id: 'client-list', label: 'Lista de clientes', description: 'Historial básico por cliente.', group: 'business', technicalModules: ['Admin panel'], defaultForMvp: false },
    { id: 'accounts', label: 'Cuentas y login', description: 'Login para dueño y opcional para clientes.', group: 'system', technicalModules: ['Auth & accounts'], defaultForMvp: true },
    { id: 'database', label: 'Base de datos', description: 'Guardar turnos, clientes y servicios.', group: 'system', technicalModules: [], defaultForMvp: true },
    { id: 'admin', label: 'Admin del sistema', description: 'Configuración y soporte interno.', group: 'system', technicalModules: ['Admin panel'], defaultForMvp: false },
    { id: 'notifications', label: 'Listo para notificaciones', description: 'Recordatorios por email/WhatsApp después.', group: 'system', technicalModules: ['Notifications'], defaultForMvp: true },
  ],
  saas: [
    { id: 'signup', label: 'Registro y login', description: 'Cuentas para usuarios del producto.', group: 'client', technicalModules: ['Auth & accounts'], defaultForMvp: true },
    { id: 'core-app', label: 'Flujo principal', description: 'La acción central que resuelve el dolor.', group: 'client', technicalModules: [], defaultForMvp: true },
    { id: 'billing', label: 'Planes y pagos', description: 'Cobrar suscripción o uso.', group: 'business', technicalModules: ['Payments & billing'], defaultForMvp: false },
    { id: 'admin', label: 'Panel admin', description: 'Usuarios, métricas y settings.', group: 'business', technicalModules: ['Admin panel', 'Analytics'], defaultForMvp: true },
    { id: 'accounts', label: 'Cuentas', description: 'Auth y perfiles.', group: 'system', technicalModules: ['Auth & accounts'], defaultForMvp: true },
    { id: 'notifications', label: 'Notificaciones', description: 'Emails o push para eventos clave.', group: 'system', technicalModules: ['Notifications'], defaultForMvp: false },
  ],
  marketplace: [
    { id: 'listings', label: 'Listados públicos', description: 'Perfiles de proveedores o negocios.', group: 'client', technicalModules: ['Search & filters'], defaultForMvp: true },
    { id: 'search', label: 'Búsqueda y filtros', description: 'Encontrar por zona, precio, rating.', group: 'client', technicalModules: ['Search & filters'], defaultForMvp: true },
    { id: 'provider-dashboard', label: 'Panel del proveedor', description: 'Gestionar perfil y pedidos.', group: 'business', technicalModules: ['Admin panel'], defaultForMvp: true },
    { id: 'payments', label: 'Pagos', description: 'Cobrar comisión o checkout.', group: 'business', technicalModules: ['Payments & billing'], defaultForMvp: false },
    { id: 'accounts', label: 'Cuentas', description: 'Login comprador y vendedor.', group: 'system', technicalModules: ['Auth & accounts'], defaultForMvp: true },
    { id: 'admin', label: 'Admin', description: 'Moderación y operaciones.', group: 'system', technicalModules: ['Admin panel'], defaultForMvp: true },
  ],
  ecommerce: [
    { id: 'catalog', label: 'Catálogo', description: 'Productos con fotos y precios.', group: 'client', technicalModules: ['Search & filters'], defaultForMvp: true },
    { id: 'cart', label: 'Carrito y checkout', description: 'Comprar en pocos pasos.', group: 'client', technicalModules: ['Payments & billing'], defaultForMvp: true },
    { id: 'orders', label: 'Gestión de pedidos', description: 'Panel para ver y despachar.', group: 'business', technicalModules: ['Admin panel'], defaultForMvp: true },
    { id: 'accounts', label: 'Cuentas', description: 'Clientes registrados.', group: 'system', technicalModules: ['Auth & accounts'], defaultForMvp: true },
    { id: 'uploads', label: 'Subida de imágenes', description: 'Fotos de productos.', group: 'system', technicalModules: ['File uploads'], defaultForMvp: true },
  ],
  'ai-tool': [
    { id: 'ai-flow', label: 'Flujo con IA', description: 'Input → resultado útil.', group: 'client', technicalModules: ['API integrations'], defaultForMvp: true },
    { id: 'history', label: 'Historial', description: 'Ver runs anteriores.', group: 'client', technicalModules: [], defaultForMvp: true },
    { id: 'billing', label: 'Créditos o plan', description: 'Monetizar uso.', group: 'business', technicalModules: ['Payments & billing'], defaultForMvp: false },
    { id: 'accounts', label: 'Cuentas', description: 'Login y límites por usuario.', group: 'system', technicalModules: ['Auth & accounts'], defaultForMvp: true },
    { id: 'analytics', label: 'Uso y métricas', description: 'Ver consumo y retención.', group: 'system', technicalModules: ['Analytics'], defaultForMvp: false },
  ],
  directory: [
    { id: 'listings', label: 'Fichas / listados', description: 'Perfiles con info clave.', group: 'client', technicalModules: ['Search & filters'], defaultForMvp: true },
    { id: 'search', label: 'Búsqueda', description: 'Encontrar por categoría o zona.', group: 'client', technicalModules: ['Search & filters'], defaultForMvp: true },
    { id: 'claims', label: 'Reclamar perfil', description: 'Dueños editan su ficha.', group: 'business', technicalModules: ['Auth & accounts'], defaultForMvp: false },
    { id: 'admin', label: 'Admin', description: 'Moderar entradas.', group: 'system', technicalModules: ['Admin panel'], defaultForMvp: true },
  ],
  community: [
    { id: 'feed', label: 'Feed o contenido', description: 'Lo que los miembros ven.', group: 'client', technicalModules: [], defaultForMvp: true },
    { id: 'membership', label: 'Membresía', description: 'Pago recurrente o acceso.', group: 'business', technicalModules: ['Payments & billing'], defaultForMvp: false },
    { id: 'accounts', label: 'Cuentas', description: 'Perfiles de miembros.', group: 'system', technicalModules: ['Auth & accounts'], defaultForMvp: true },
    { id: 'notifications', label: 'Notificaciones', description: 'Nuevo contenido o respuestas.', group: 'system', technicalModules: ['Notifications'], defaultForMvp: true },
  ],
  dashboard: [
    { id: 'dashboard', label: 'Dashboard principal', description: 'Métricas y acciones clave.', group: 'business', technicalModules: ['Analytics'], defaultForMvp: true },
    { id: 'data-tables', label: 'Tablas de datos', description: 'Listas filtrables.', group: 'business', technicalModules: ['Search & filters'], defaultForMvp: true },
    { id: 'team', label: 'Equipos', description: 'Roles y acceso.', group: 'system', technicalModules: ['Team workspaces', 'Auth & accounts'], defaultForMvp: false },
    { id: 'accounts', label: 'Login', description: 'Acceso interno.', group: 'system', technicalModules: ['Auth & accounts'], defaultForMvp: true },
  ],
  'job-board': [
    { id: 'jobs', label: 'Listado de empleos', description: 'Ofertas públicas.', group: 'client', technicalModules: ['Search & filters'], defaultForMvp: true },
    { id: 'apply', label: 'Postulación', description: 'Aplicar a un rol.', group: 'client', technicalModules: ['Auth & accounts'], defaultForMvp: true },
    { id: 'employer', label: 'Panel empleador', description: 'Publicar y revisar candidatos.', group: 'business', technicalModules: ['Admin panel'], defaultForMvp: true },
    { id: 'accounts', label: 'Cuentas', description: 'Candidatos y empresas.', group: 'system', technicalModules: ['Auth & accounts'], defaultForMvp: true },
  ],
  landing: [
    { id: 'landing', label: 'Landing page', description: 'Propuesta de valor clara.', group: 'client', technicalModules: [], defaultForMvp: true },
    { id: 'waitlist', label: 'Waitlist / captura', description: 'Email o WhatsApp.', group: 'client', technicalModules: ['Notifications'], defaultForMvp: true },
    { id: 'analytics', label: 'Analytics básico', description: 'Visitas y conversiones.', group: 'system', technicalModules: ['Analytics'], defaultForMvp: false },
  ],
}

export function getNotInV1For(productType: ProductType, idea: string): string[] {
  const base: string[] = []
  if (productType === 'booking') {
    base.push('Marketplace público con muchos salones', 'Fidelización avanzada', 'App nativa iOS/Android', 'Pagos complejos si no los pediste')
  } else if (productType === 'marketplace') {
    base.push('Ranking algorítmico avanzado', 'Chat en tiempo real', 'Logística integrada')
  } else if (productType === 'saas') {
    base.push('Integraciones enterprise', 'Multi-tenant avanzado', 'Facturación fiscal compleja')
  } else {
    base.push('Features que no mencionaste en la idea', 'Integraciones pesadas', 'Escalado enterprise')
  }
  if (!/\b(pago|payment|mercado|cobrar|billing)\b/i.test(idea)) {
    base.push('Pasarela de pagos completa (si no es core del MVP)')
  }
  return base.slice(0, 4)
}

function externalSetupFor(productType: ProductType, country: string, currency: string): string[] {
  const items = ['Dominio y deploy', 'Base de datos en producción']
  if (productType === 'booking' || productType === 'saas') {
    items.push('Cuenta Supabase (auth + DB)')
  }
  if (country === 'Uruguay' || country === 'Global') {
    items.push('Si cobrás en LATAM: Mercado Pago u otra pasarela local')
  }
  if (currency === 'USD' && country !== 'United States') {
    items.push('Definir moneda de cobro vs moneda de display')
  }
  return items
}

export function userModulesToTechnical(moduleIds: string[], productType: ProductType): string[] {
  const catalog = MODULE_CATALOG[productType] ?? MODULE_CATALOG.saas
  const technical = new Set<string>()
  for (const id of moduleIds) {
    const mod = catalog.find((m) => m.id === id)
    mod?.technicalModules.forEach((t) => technical.add(t))
  }
  return [...technical]
}

export function friendlyModuleLabels(moduleIds: string[], productType: ProductType): string[] {
  const catalog = MODULE_CATALOG[productType] ?? MODULE_CATALOG.saas
  return moduleIds.map((id) => catalog.find((m) => m.id === id)?.label ?? id)
}

export function recommendBuildFromIdea(idea: string): BuildRecommendation {
  const trimmed = idea.trim()
  const rankings = scoreProductTypes(trimmed)
  const primary = rankings[0]?.type ?? 'saas'
  const secondary = rankings.find((r) => r.badge === 'also-relevant')?.type
  const market = inferMarket(trimmed)
  const userModules = MODULE_CATALOG[primary] ?? MODULE_CATALOG.saas
  const defaultModuleIds = userModules.filter((m) => m.defaultForMvp).map((m) => m.id)

  const stackRecommendation = primary === 'landing' ? 'Astro + headless CMS' : 'Next.js + Supabase'
  const stackReason =
    stackRecommendation === 'Next.js + Supabase'
      ? 'Ideal para MVPs rápidos con login, base de datos y deploy.'
      : 'Liviano y perfecto para validar demanda antes del producto completo.'

  const targetUsers = inferTargetUsers(trimmed, primary)
  const blueprintSummary = buildBlueprintOneLiner(trimmed, primary, targetUsers)

  return {
    primaryProductType: primary,
    secondaryProductType: secondary,
    productRankings: rankings,
    targetUsers,
    marketInsight: market.insight,
    suggestedCountry: market.country,
    suggestedMarket: market.market,
    suggestedLanguage: market.language,
    suggestedCurrency: market.currency,
    userModules,
    defaultModuleIds,
    notInV1: getNotInV1For(primary, trimmed),
    externalSetup: externalSetupFor(primary, market.country, market.currency),
    stackRecommendation,
    stackReason,
    blueprintSummary,
  }
}

function buildBlueprintOneLiner(idea: string, productType: ProductType, targetUsers: string): string {
  const meta = PRODUCT_TYPE_META[productType]
  const shortIdea = idea.length > 120 ? `${idea.slice(0, 117)}…` : idea
  return `Un ${meta.label.toLowerCase()} para ${targetUsers.toLowerCase()}: ${shortIdea}`
}

export function marketDefaultsForCountry(country: string): { language: string; currency: string } {
  switch (country) {
    case 'Uruguay':
      return { language: 'Spanish', currency: 'UYU' }
    case 'Spain':
      return { language: 'Spanish', currency: 'EUR' }
    case 'Mexico':
      return { language: 'Spanish', currency: 'MXN' }
    case 'Brazil':
      return { language: 'Portuguese', currency: 'BRL' }
    case 'France':
      return { language: 'French', currency: 'EUR' }
    case 'Germany':
      return { language: 'German', currency: 'EUR' }
    case 'United Kingdom':
      return { language: 'English', currency: 'GBP' }
    case 'Canada':
      return { language: 'English', currency: 'USD' }
    case 'United States':
      return { language: 'English', currency: 'USD' }
    case 'Global':
      return { language: 'Spanish', currency: 'USD' }
    default:
      return { language: 'English', currency: 'USD' }
  }
}

export const BADGE_LABELS: Record<RecommendationBadge, string> = {
  recommended: 'Recomendado',
  'also-relevant': 'También relevante',
  'not-for-mvp': 'No para V1',
}

export const MODULE_GROUP_LABELS: Record<UserModuleOption['group'], string> = {
  client: 'Lado cliente',
  business: 'Lado negocio',
  system: 'Sistema',
}

export function getUserModulesForProductType(productType: ProductType): UserModuleOption[] {
  return MODULE_CATALOG[productType] ?? MODULE_CATALOG.saas
}

export function defaultModuleIdsForProductType(productType: ProductType): string[] {
  return getUserModulesForProductType(productType)
    .filter((m) => m.defaultForMvp)
    .map((m) => m.id)
}
