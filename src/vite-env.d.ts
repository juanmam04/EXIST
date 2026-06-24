/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string
  readonly VITE_APP_URL?: string
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  readonly VITE_STUDIO_CONSTRUCTION_STEP_MS?: string
  readonly VITE_PAYMENT_LINK?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
