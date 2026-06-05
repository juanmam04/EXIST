import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { AuthForm, AuthPageShell } from '../components/auth/AuthForm'
import { AuthLoadingScreen } from '../components/auth/AuthLoadingScreen'

export function SignInPage() {
  const { isAuthenticated, loading } = useAuth()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/app/builds'

  if (loading) return <AuthLoadingScreen />
  if (isAuthenticated) return <Navigate to={from} replace />

  return (
    <AuthPageShell title="Sign in" subtitle="Welcome back. Continue building.">
      <AuthForm mode="signin" />
    </AuthPageShell>
  )
}
