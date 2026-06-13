/**
 * Configura Google OAuth en Supabase (hosted) vía Management API.
 *
 * Requiere en .env o supabase/.env.local:
 *   GOOGLE_CLIENT_ID
 *   GOOGLE_CLIENT_SECRET
 *   SUPABASE_ACCESS_TOKEN  → https://supabase.com/dashboard/account/tokens
 *   VITE_SUPABASE_URL      → para inferir project ref
 *
 * Uso: npm run setup:google-oauth
 */
import dotenv from 'dotenv'

dotenv.config()
dotenv.config({ path: 'supabase/.env.local' })

const clientId = process.env.GOOGLE_CLIENT_ID?.trim()
const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim()
const accessToken = process.env.SUPABASE_ACCESS_TOKEN?.trim()
const supabaseUrl = process.env.VITE_SUPABASE_URL?.trim() ?? ''

function projectRefFromUrl(url: string): string | null {
  const match = url.match(/https:\/\/([^.]+)\.supabase\.co/)
  return match?.[1] ?? null
}

const appUrl = (process.env.VITE_APP_URL ?? 'http://localhost:5173').replace(/\/$/, '')
const projectRef = projectRefFromUrl(supabaseUrl)

if (!clientId || !clientSecret) {
  console.error('Faltan GOOGLE_CLIENT_ID o GOOGLE_CLIENT_SECRET en .env')
  process.exit(1)
}

if (!accessToken) {
  console.error(`
Falta SUPABASE_ACCESS_TOKEN en .env.

1. Creá un token en: https://supabase.com/dashboard/account/tokens
2. Agregalo a .env: SUPABASE_ACCESS_TOKEN=sbp_...
3. Volvé a correr: npm run setup:google-oauth

O configurá manualmente en Supabase → Authentication → Providers → Google:
  Client ID:     ${clientId}
  Client Secret: (el valor de GOOGLE_CLIENT_SECRET)

Y en Google Cloud → Credentials → Authorized redirect URI:
  ${supabaseUrl ? `${supabaseUrl.replace(/\/$/, '')}/auth/v1/callback` : 'https://<project>.supabase.co/auth/v1/callback'}
`)
  process.exit(1)
}

if (!projectRef) {
  console.error('No se pudo inferir el project ref desde VITE_SUPABASE_URL')
  process.exit(1)
}

const redirectAllowList = [
  `${appUrl}/auth/callback`,
  `${appUrl}/**`,
].join(',')

async function main() {
  const res = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/config/auth`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      external_google_enabled: true,
      external_google_client_id: clientId,
      external_google_secret: clientSecret,
      site_url: appUrl,
      uri_allow_list: redirectAllowList,
    }),
  })

  const body = await res.text()
  if (!res.ok) {
    console.error(`Error ${res.status}: ${body}`)
    process.exit(1)
  }

  console.log('Google OAuth configurado en Supabase.')
  console.log(`  Project:     ${projectRef}`)
  console.log(`  Site URL:    ${appUrl}`)
  console.log(`  Redirects:   ${redirectAllowList}`)
  console.log(`
Verificá en Google Cloud Console que exista este redirect URI:
  https://${projectRef}.supabase.co/auth/v1/callback
`)
}

void main()
