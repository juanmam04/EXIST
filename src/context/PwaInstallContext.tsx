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

async function detectInstalledApp(): Promise<boolean> {
  if (!('getInstalledRelatedApps' in navigator)) return false
  try {
    const nav = navigator as Navigator & {
      getInstalledRelatedApps: () => Promise<{ id?: string; platform: string }[]>
    }
    const apps = await nav.getInstalledRelatedApps()
    return apps.length > 0
  } catch {
    return false
  }
}

interface PwaInstallContextValue {
  install: () => Promise<boolean>
  runningStandalone: boolean
  alreadyInstalled: boolean
  platform: InstallPlatform
  hasNativePrompt: boolean
  refreshInstallState: () => Promise<void>
}

const PwaInstallContext = createContext<PwaInstallContextValue | null>(null)

export function PwaInstallProvider({ children }: { children: ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [runningStandalone, setRunningStandalone] = useState(isStandalone)
  const [alreadyInstalled, setAlreadyInstalled] = useState(false)
  const [platform] = useState(detectPlatform)

  const refreshInstallState = useCallback(async () => {
    setRunningStandalone(isStandalone())
    const installed = await detectInstalledApp()
    setAlreadyInstalled(installed)
  }, [])

  useEffect(() => {
    void refreshInstallState()

    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }

    const onInstalled = () => {
      void refreshInstallState()
      setDeferredPrompt(null)
    }

    const onVisible = () => {
      if (document.visibilityState === 'visible') void refreshInstallState()
    }

    const onFocus = () => void refreshInstallState()

    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onFocus)
    window.addEventListener('pageshow', onFocus)

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('pageshow', onFocus)
    }
  }, [refreshInstallState])

  const install = useCallback(async () => {
    if (!deferredPrompt) return false
    try {
      await deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice
      setDeferredPrompt(null)
      if (outcome === 'accepted') await refreshInstallState()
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
      alreadyInstalled,
      platform,
      hasNativePrompt: Boolean(deferredPrompt),
      refreshInstallState,
    }),
    [install, runningStandalone, alreadyInstalled, platform, deferredPrompt, refreshInstallState],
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
