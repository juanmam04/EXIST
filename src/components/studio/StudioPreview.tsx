import type { StudioBlock } from '../../types/studio'

function BlockView({ block }: { block: StudioBlock }) {
  const base = 'rounded-xl border border-white/[0.08] bg-white/[0.03] p-5'

  switch (block.type) {
    case 'nav':
      return (
        <header className={`${base} flex items-center justify-between py-3`}>
          <span className="font-semibold text-white">{block.title}</span>
          <span className="text-xs text-zinc-500">{block.subtitle}</span>
        </header>
      )
    case 'hero':
      return (
        <section className={`${base} py-12 text-center`}>
          <h1 className="text-3xl font-semibold text-white">{block.title}</h1>
          {block.subtitle && <p className="mt-3 text-zinc-400">{block.subtitle}</p>}
          {block.cta && (
            <button type="button" className="mt-6 rounded-lg bg-exist-accent px-5 py-2 text-sm font-medium text-white">
              {block.cta}
            </button>
          )}
        </section>
      )
    case 'features':
      return (
        <section className={base}>
          <h2 className="text-lg font-medium text-white">{block.title}</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-3">
            {(block.items ?? []).map((item) => (
              <li key={item} className="rounded-lg border border-exist-border bg-black/20 px-3 py-4 text-sm text-zinc-300">
                {item}
              </li>
            ))}
          </ul>
        </section>
      )
    case 'pricing':
      return (
        <section className={base}>
          <h2 className="text-lg font-medium text-white">{block.title}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {(block.items ?? []).map((item) => (
              <div key={item} className="rounded-lg border border-exist-accent/20 bg-exist-accent/5 px-4 py-5 text-sm text-zinc-300">
                {item}
              </div>
            ))}
          </div>
          {block.cta && (
            <button type="button" className="mt-4 rounded-lg border border-exist-border px-4 py-2 text-sm text-white">
              {block.cta}
            </button>
          )}
        </section>
      )
    case 'auth':
      return (
        <section className={`${base} max-w-sm mx-auto`}>
          <h2 className="text-lg font-medium text-white">{block.title}</h2>
          {block.subtitle && <p className="mt-1 text-xs text-zinc-500">{block.subtitle}</p>}
          <div className="mt-4 space-y-2">
            <div className="h-9 rounded-lg border border-exist-border bg-black/30" />
            <div className="h-9 rounded-lg border border-exist-border bg-black/30" />
            <button type="button" className="w-full rounded-lg bg-exist-accent py-2 text-sm text-white">
              Continue
            </button>
          </div>
        </section>
      )
    case 'admin':
      return (
        <section className={base}>
          <h2 className="text-lg font-medium text-white">{block.title}</h2>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            {(block.items ?? []).map((item) => (
              <div key={item} className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-4 text-sm text-emerald-100/80">
                {item}
              </div>
            ))}
          </div>
        </section>
      )
    case 'cta':
      return (
        <section className={`${base} text-center py-8`}>
          <h2 className="text-xl font-medium text-white">{block.title}</h2>
          {block.cta && (
            <button type="button" className="mt-4 rounded-lg bg-exist-secondary px-5 py-2 text-sm font-medium text-white">
              {block.cta}
            </button>
          )}
        </section>
      )
    case 'footer':
      return (
        <footer className={`${base} py-4 text-center text-xs text-zinc-600`}>
          {block.title} · {block.subtitle}
        </footer>
      )
    default:
      return null
  }
}

export function StudioPreview({ blocks }: { blocks: StudioBlock[] }) {
  return (
    <div className="space-y-4 rounded-xl border border-exist-border bg-exist-bg p-4 sm:p-6">
      {blocks.map((b) => (
        <BlockView key={b.id} block={b} />
      ))}
    </div>
  )
}
