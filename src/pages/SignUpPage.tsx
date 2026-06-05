import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { AuthForm, AuthPageShell } from '../components/auth/AuthForm'
import { AuthLoadingScreen } from '../components/auth/AuthLoadingScreen'

export function SignUpPage() {
  const { isAuthenticated, loading } = useAuth()

  if (loading) return <AuthLoadingScreen />
  if (isAuthenticated) return <Navigate to="/app/builds" replace />

  return (
    <AuthPageShell
      title="Create account"
      subtitle="Save your execution systems and pick up where you left off."
    >
      <AuthForm mode="signup" />
    </AuthPageShell>
  )
}
