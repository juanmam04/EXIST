import { addWaitlistEntry } from './adminStorage'
import { isSupabaseConfigured } from './supabase'
import { insertWaitlistEntry } from '../services/supabaseWaitlist'
import { supabase } from './supabase'

const KEYS = {
  builderWaitlist: 'exist_builder_waitlist',
  studioWaitlist: 'exist_studio_waitlist',
} as const

function readFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === 'true'
  } catch {
    return false
  }
}

function writeFlag(key: string, value: boolean) {
  try {
    localStorage.setItem(key, value ? 'true' : 'false')
  } catch {
    /* ignore */
  }
}

async function syncWaitlistRemote(
  plan: 'builder' | 'studio',
  source: 'pricing' | 'upgrade_modal',
): Promise<void> {
  if (!isSupabaseConfigured()) return
  const {
    data: { session },
  } = await supabase.auth.getSession()
  const email = session?.user.email ?? undefined
  const userId = session?.user.id
  if (!email || !userId) return

  await insertWaitlistEntry({
    userId,
    email,
    plan,
    source,
  })
}

export function isBuilderWaitlistJoined(): boolean {
  return readFlag(KEYS.builderWaitlist)
}

export function joinBuilderWaitlist(source: 'pricing' | 'upgrade_modal' = 'pricing'): void {
  writeFlag(KEYS.builderWaitlist, true)
  void supabase.auth.getSession().then(({ data: { session } }) => {
    const email = session?.user.email
    if (email) addWaitlistEntry(email, 'builder', source, session.user.user_metadata?.full_name)
    void syncWaitlistRemote('builder', source)
  })
}

export function isStudioWaitlistJoined(): boolean {
  return readFlag(KEYS.studioWaitlist)
}

export function joinStudioWaitlist(source: 'pricing' | 'upgrade_modal' = 'pricing'): void {
  writeFlag(KEYS.studioWaitlist, true)
  void supabase.auth.getSession().then(({ data: { session } }) => {
    const email = session?.user.email
    if (email) addWaitlistEntry(email, 'studio', source, session.user.user_metadata?.full_name)
    void syncWaitlistRemote('studio', source)
  })
}
