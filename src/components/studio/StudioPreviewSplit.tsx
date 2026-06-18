import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

const STORAGE_KEY = 'exist-studio-drawer-height'
const DEFAULT_HEIGHT = 240
const MIN_HEIGHT = 88
const MAX_RATIO = 0.75

interface StudioPreviewSplitProps {
  preview: ReactNode
  drawer: ReactNode
}

export function StudioPreviewSplit({ preview, drawer }: StudioPreviewSplitProps) {
  const { t } = useTranslation()
  const containerRef = useRef<HTMLDivElement>(null)
  const heightRef = useRef(DEFAULT_HEIGHT)
  const [bottomHeight, setBottomHeight] = useState(() => readStoredHeight())
  const [dragging, setDragging] = useState(false)
  const dragRef = useRef<{ startY: number; startH: number } | null>(null)

  heightRef.current = bottomHeight

  const clampHeight = useCallback((h: number) => {
    const containerH = containerRef.current?.clientHeight ?? 600
    const max = Math.max(MIN_HEIGHT, Math.floor(containerH * MAX_RATIO))
    return Math.min(max, Math.max(MIN_HEIGHT, Math.round(h)))
  }, [])

  const persistHeight = useCallback((h: number) => {
    try {
      localStorage.setItem(STORAGE_KEY, String(h))
    } catch {
      /* ignore */
    }
  }, [])

  const applyHeight = useCallback(
    (h: number) => {
      const next = clampHeight(h)
      setBottomHeight(next)
      persistHeight(next)
    },
    [clampHeight, persistHeight],
  )

  useEffect(() => {
    const onResize = () => {
      setBottomHeight((h) => clampHeight(h))
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [clampHeight])

  useEffect(() => {
    if (!dragging) return
    const prev = document.body.style.cursor
    const prevSelect = document.body.style.userSelect
    document.body.style.cursor = 'row-resize'
    document.body.style.userSelect = 'none'
    return () => {
      document.body.style.cursor = prev
      document.body.style.userSelect = prevSelect
    }
  }, [dragging])

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault()
    dragRef.current = { startY: e.clientY, startH: heightRef.current }
    setDragging(true)
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return
    const delta = e.clientY - dragRef.current.startY
    // Drag down → more preview (shrink bottom drawer), like VS Code / DevTools splitters
    setBottomHeight(clampHeight(dragRef.current.startH - delta))
  }

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return
    dragRef.current = null
    setDragging(false)
    persistHeight(heightRef.current)
    e.currentTarget.releasePointerCapture(e.pointerId)
  }

  const onDoubleClick = () => {
    const collapsed = heightRef.current <= MIN_HEIGHT + 8
    applyHeight(collapsed ? DEFAULT_HEIGHT : MIN_HEIGHT)
  }

  return (
    <div ref={containerRef} className="flex min-h-0 flex-1 flex-col">
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">{preview}</div>

      <div
        role="separator"
        aria-orientation="horizontal"
        aria-valuenow={bottomHeight}
        aria-label={t('studio.drawerResize')}
        title={t('studio.drawerResizeHint')}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onDoubleClick={onDoubleClick}
        className={`group relative z-10 flex h-3 shrink-0 touch-none items-center justify-center ${
          dragging ? 'bg-exist-accent/10' : 'bg-transparent hover:bg-white/[0.03]'
        }`}
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.stopPropagation()
              applyHeight(MIN_HEIGHT)
            }}
            className="hidden rounded-md border border-white/[0.08] bg-black/40 px-1.5 py-0.5 text-[10px] text-zinc-500 opacity-0 transition-opacity group-hover:opacity-100 hover:border-white/20 hover:text-zinc-300 sm:inline"
            title={t('studio.maximizePreview')}
          >
            ▲
          </button>
          <div
            className={`h-1 rounded-full transition-all ${
              dragging
                ? 'w-24 bg-exist-accent/60'
                : 'w-14 bg-white/20 group-hover:w-20 group-hover:bg-white/35'
            }`}
          />
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.stopPropagation()
              applyHeight(DEFAULT_HEIGHT * 1.35)
            }}
            className="hidden rounded-md border border-white/[0.08] bg-black/40 px-1.5 py-0.5 text-[10px] text-zinc-500 opacity-0 transition-opacity group-hover:opacity-100 hover:border-white/20 hover:text-zinc-300 sm:inline"
            title={t('studio.expandDrawer')}
          >
            ▼
          </button>
        </div>
      </div>

      <div className="exist-studio-panel shrink-0 overflow-hidden" style={{ height: bottomHeight }}>
        <div className="flex h-full min-h-0 flex-col">{drawer}</div>
      </div>
    </div>
  )
}

function readStoredHeight(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const n = Number(raw)
      if (Number.isFinite(n) && n >= MIN_HEIGHT) return n
    }
  } catch {
    /* ignore */
  }
  return DEFAULT_HEIGHT
}
