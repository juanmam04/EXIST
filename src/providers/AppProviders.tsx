import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AuthProvider, useAuth } from '../context/AuthContext'
import { BuildsProvider, useBuilds } from '../context/BuildsContext'
import { GenerationProvider } from '../context/GenerationContext'
import { AuthModal } from '../components/auth/AuthModal'
import { UpgradeModal } from '../components/build/UpgradeModal'
import { GenerationOverlay } from '../components/generation/GenerationOverlay'
import { useGeneration } from '../context/GenerationContext'

function AuthRedirectHandler() {
  const location = useLocation()
  const navigate = useNavigate()
  const { openAuth, isAuthenticated } = useAuth()
  const handled = useRef(false)

  useEffect(() => {
    const state = location.state as { requireAuth?: boolean; from?: string } | null
    if (state?.requireAuth && !handled.current) {
      handled.current = true
      openAuth('signin')
    }
  }, [location.state, openAuth])

  useEffect(() => {
    const state = location.state as { from?: string } | null
    if (isAuthenticated && state?.from) {
      navigate(state.from, { replace: true, state: {} })
    }
  }, [isAuthenticated, location.state, navigate])

  return null
}

function UpgradeModalHost() {
  const { upgradeModalOpen, closeUpgradeModal } = useBuilds()
  return <UpgradeModal open={upgradeModalOpen} onClose={closeUpgradeModal} />
}

function GenerationOverlayHost() {
  const { isGenerating, generatingIdea } = useGeneration()
  return <GenerationOverlay open={isGenerating} idea={generatingIdea} />
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <BuildsProvider>
        <GenerationProvider>
          <AuthModal />
          <UpgradeModalHost />
          <GenerationOverlayHost />
          <AuthRedirectHandler />
          {children}
        </GenerationProvider>
      </BuildsProvider>
    </AuthProvider>
  )
}
