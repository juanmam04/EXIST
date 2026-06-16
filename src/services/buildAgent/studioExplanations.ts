export const STUDIO_EXPLANATIONS: Record<string, { title: string; simple: string; why: string; canSkip: boolean }> = {
  envVars: {
    title: 'Variables de entorno',
    simple: 'Son claves privadas que tu app usa para conectarse a servicios como Supabase o Mercado Pago.',
    why: 'Sin ellas, pagos, login y base de datos no funcionan en producción.',
    canSkip: false,
  },
  webhook: {
    title: 'Webhook',
    simple: 'Le dice a tu app cuando un pago de Mercado Pago fue exitoso.',
    why: 'Sin webhook, tu app no sabe si alguien pagó.',
    canSkip: false,
  },
  github: {
    title: 'GitHub',
    simple: 'GitHub guarda el código real de tu app. EXIST construye en preview primero y después puede guardar los cambios ahí.',
    why: 'Necesitás un repo para deploy, colaboración y respaldo del código.',
    canSkip: true,
  },
  deploy: {
    title: 'Deploy',
    simple: 'Deploy significa poner tu app en internet para que cualquiera la use.',
    why: 'Hasta que no deployás, solo existe en preview.',
    canSkip: true,
  },
  database: {
    title: 'Base de datos',
    simple: 'Es donde tu app guarda usuarios, productos, pedidos, servicios y reseñas.',
    why: 'Sin base de datos, nada se guarda entre sesiones.',
    canSkip: false,
  },
  mercadoPago: {
    title: 'Mercado Pago',
    simple: 'Es la pasarela de pagos para cobrar en Argentina y LATAM.',
    why: 'Necesitás cuenta de vendedor, claves API y webhook configurado.',
    canSkip: true,
  },
  auth: {
    title: 'Autenticación',
    simple: 'Permite que los usuarios creen cuenta, inicien sesión y tengan perfil.',
    why: 'Sin auth, no podés saber quién es cada usuario.',
    canSkip: true,
  },
}

export function explainConcept(key: keyof typeof STUDIO_EXPLANATIONS): string {
  const e = STUDIO_EXPLANATIONS[key]
  return `${e.title}: ${e.simple}`
}
