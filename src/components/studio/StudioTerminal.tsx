import { useEffect, useRef } from 'react'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import '@xterm/xterm/css/xterm.css'
import { useTranslation } from 'react-i18next'

interface StudioTerminalProps {
  logs: string[]
  agentLogs?: string[]
}

export function StudioTerminal({ logs, agentLogs = [] }: StudioTerminalProps) {
  const { t } = useTranslation()
  const containerRef = useRef<HTMLDivElement>(null)
  const termRef = useRef<Terminal | null>(null)
  const fitRef = useRef<FitAddon | null>(null)
  const prevCount = useRef(0)

  useEffect(() => {
    if (!containerRef.current || termRef.current) return

    const term = new Terminal({
      theme: {
        background: '#0a0a0c',
        foreground: '#a1a1aa',
        cursor: '#0a84ff',
        selectionBackground: '#0a84ff44',
      },
      fontSize: 11,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
      cursorBlink: true,
      scrollback: 800,
    })
    const fit = new FitAddon()
    term.loadAddon(fit)
    term.open(containerRef.current)
    fit.fit()
    term.writeln('\x1b[36m── EXIST Build Studio terminal ──\x1b[0m')
    termRef.current = term
    fitRef.current = fit

    const onResize = () => fit.fit()
    window.addEventListener('resize', onResize)

    return () => {
      window.removeEventListener('resize', onResize)
      term.dispose()
      termRef.current = null
      fitRef.current = null
    }
  }, [])

  useEffect(() => {
    const term = termRef.current
    if (!term) return

    const combined = [
      ...agentLogs.map((l) => `[agent] ${l}`),
      ...logs.map((l) => `[preview] ${l}`),
    ]

    if (combined.length <= prevCount.current) return
    const fresh = combined.slice(prevCount.current)
    prevCount.current = combined.length
    for (const line of fresh) {
      term.writeln(line.replace(/\r/g, ''))
    }
  }, [logs, agentLogs])

  return (
    <div className="space-y-2">
      <p className="text-[10px] text-zinc-600">{t('studio.terminal.hint')}</p>
      <div
        ref={containerRef}
        className="h-[min(280px,40vh)] min-h-[180px] overflow-hidden rounded-xl border border-white/[0.06] bg-[#0a0a0c] p-1"
      />
    </div>
  )
}
