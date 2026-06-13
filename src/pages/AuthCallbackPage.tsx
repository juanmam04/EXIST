import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { AuthLoadingScreen } from '../components/auth/AuthLoadingScreen'
import { useTranslation } from 'react-i18next'

export function AuthCallbackPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()

  useEffect(() => {
    let mounted = true

    const finish = () => {
      if (!mounted) return
      navigate('/app/builds', { replace: true })
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) finish()
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) finish()
    })

    const timeout = window.setTimeout(() => {
      navigate('/signin', { replace: true })
    }, 12000)

    return () => {
      mounted = false
      subscription.unsubscribe()
      window.clearTimeout(timeout)
    }
  }, [navigate])

  return <AuthLoadingScreen message={t('auth.completingSignIn')} />
}
