import { Link } from 'react-router-dom'
import { PublicLayout } from '../components/layout/PublicLayout'
import { Button } from '../components/ui/Button'

const principles = [
  {
    title: 'Execution, not advice',
    body: 'EXIST does not brainstorm with you. It turns your idea into something you can build this week.',
  },
  {
    title: 'Clarity first',
    body: 'One MVP. Five next actions. No noise. No 40-feature roadmap on day one.',
  },
  {
    title: 'Make it real',
    body: 'Every output includes a build order, launch path, and AI Build Pack — ready to execute.',
  },
]

export function ManifestoPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
        <p className="text-xs font-medium tracking-[0.25em] text-exist-muted uppercase">
          Manifesto
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Ideas are cheap.
          <br />
          Execution is everything.
        </h1>
        <p className="mt-6 text-lg leading-relaxed text-exist-muted">
          Most tools help you think more. EXIST helps you build. You bring a messy idea — we give
          you structure, direction, and the first move.
        </p>

        <div className="mt-16 space-y-10">
          {principles.map((p) => (
            <div key={p.title}>
              <h2 className="text-lg font-medium text-white">{p.title}</h2>
              <p className="mt-2 leading-relaxed text-zinc-400">{p.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 border-t border-exist-border pt-12 text-center">
          <Link to="/">
            <Button size="lg">Make an idea exist</Button>
          </Link>
        </div>
      </div>
    </PublicLayout>
  )
}
