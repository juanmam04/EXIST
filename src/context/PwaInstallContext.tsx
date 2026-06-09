import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

export type InstallPlatform =
  | 'ios'
  | 'android'
  | 'chrome-desktop'
  | 'safari-desktop'
  | 'firefox'
  | 'other'

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in navigator &&
      (navigator as Navigator & { standalone?: boolean }).standalone === true)
  )
}

function detectPlatform(): InstallPlatform {
  const ua = navigator.userAgent
  if (/iPad|iPhone|iPod/.test(ua)) return 'ios'
  if (/Android/.test(ua)) return 'android'
  if (/Firefox/i.test(ua)) return 'firefox'
  if (/Safari/i.test(ua) && !/Chrome/i.test(ua)) return 'safari-desktop'
  if (/Chrome|Edg/i.test(ua)) return 'chrome-desktop'
  return 'other'
}

interface PwaInstallContextValue {
  install: () => Promise<boolean>
  runningStandalone: boolean
  platform: InstallPlatform
  hasNativePrompt: boolean
  refreshInstallState: () => void
}

const PwaInstallContext = createContext<PwaInstallContextValue | null>(null)

export function PwaInstallProvider({ children }: { children: ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [runningStandalone, setRunningStandalone] = useState(isStandalone)
  const [platform] = useState(detectPlatform)

  const refreshInstallState = useCallback(() => {
    setRunningStandalone(isStandalone())
  }, [])

  useEffect(() => {
    refreshInstallState()

    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }

    const onInstalled = () => {
      refreshInstallState()
      setDeferredPrompt(null)
    }

    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshInstallState()
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', refreshInstallState)
    window.addEventListener('pageshow', refreshInstallState)

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', refreshInstallState)
      window.removeEventListener('pageshow', refreshInstallState)
    }
  }, [refreshInstallState])

  const install = useCallback(async () => {
    if (!deferredPrompt) return false
    try {
      await deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice
      setDeferredPrompt(null)
      if (outcome === 'accepted') refreshInstallState()
      return outcome === 'accepted'
    } catch {
      setDeferredPrompt(null)
      return false
    }
  }, [deferredPrompt, refreshInstallState])

  const value = useMemo(
    () => ({
      install,
      runningStandalone,
      platform,
      hasNativePrompt: Boolean(deferredPrompt),
      refreshInstallState,
    }),
    [install, runningStandalone, platform, deferredPrompt, refreshInstallState],
  )

  return <PwaInstallContext.Provider value={value}>{children}</PwaInstallContext.Provider>
}

export function usePwaInstall(): PwaInstallContextValue {
  const ctx = useContext(PwaInstallContext)
  if (!ctx) {
    throw new Error('usePwaInstall must be used within PwaInstallProvider')
  }
  return ctx
}
