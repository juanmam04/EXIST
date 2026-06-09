import { AuthProvider } from '../context/AuthContext'
import { BuildsProvider, useBuilds } from '../context/BuildsContext'
import { IdeasProvider } from '../context/IdeasContext'
import { GenerationProvider } from '../context/GenerationContext'
import { UpgradeModal } from '../components/build/UpgradeModal'
import { GenerationOverlay } from '../components/generation/GenerationOverlay'
import { useGeneration } from '../context/GenerationContext'
import { PostAuthRedirectHandler } from '../components/routing/PostAuthRedirectHandler'
import { PwaInstallProvider } from '../context/PwaInstallContext'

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
    <PwaInstallProvider>
    <AuthProvider>
      <IdeasProvider>
        <BuildsProvider>
          <GenerationProvider>
            <UpgradeModalHost />
            <GenerationOverlayHost />
            <PostAuthRedirectHandler />
            {children}
          </GenerationProvider>
        </BuildsProvider>
      </IdeasProvider>
    </AuthProvider>
    </PwaInstallProvider>
  )
}
