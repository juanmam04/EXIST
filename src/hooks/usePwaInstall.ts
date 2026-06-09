import { useCallback, useEffect, useMemo, useState } from 'react'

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
    window.matchMedia('(display-mode: fullscreen)').matches ||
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

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [runningStandalone, setRunningStandalone] = useState(isStandalone)
  const [platform] = useState(detectPlatform)

  const syncStandalone = useCallback(() => {
    setRunningStandalone(isStandalone())
  }, [])

  useEffect(() => {
    syncStandalone()

    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }

    const onInstalled = () => {
      syncStandalone()
      setDeferredPrompt(null)
    }

    const onVisible = () => {
      if (document.visibilityState === 'visible') syncStandalone()
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', syncStandalone)
    window.addEventListener('pageshow', syncStandalone)

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', syncStandalone)
      window.removeEventListener('pageshow', syncStandalone)
    }
  }, [syncStandalone])

  const install = useCallback(async () => {
    if (!deferredPrompt) return false
    try {
      await deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice
      setDeferredPrompt(null)
      if (outcome === 'accepted') syncStandalone()
      return outcome === 'accepted'
    } catch {
      setDeferredPrompt(null)
      return false
    }
  }, [deferredPrompt, syncStandalone])

  return useMemo(
    () => ({
      install,
      /** Only true while running as the installed app */
      runningStandalone,
      platform,
      hasNativePrompt: Boolean(deferredPrompt),
    }),
    [install, runningStandalone, platform, deferredPrompt],
  )
}
