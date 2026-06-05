import { Link } from 'react-router-dom'
import { PublicLayout } from '../components/layout/PublicLayout'
import { Button } from '../components/ui/Button'

const examples = [
  {
    idea: 'An app that helps startup builders find accountability partners',
    name: 'BuildPair',
  },
  {
    idea: 'A tool that turns meeting notes into actionable tasks automatically',
    name: 'NoteToDone',
  },
  {
    idea: 'A marketplace for freelance designers to sell UI kits',
    name: 'KitShelf',
  },
]

export function ExamplesPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
        <h1 className="text-3xl font-semibold tracking-tight text-white">Examples</h1>
        <p className="mt-3 text-exist-muted">
          Raw ideas that became execution systems. Try one or write your own.
        </p>

        <div className="mt-12 space-y-4">
          {examples.map((ex) => (
            <div
              key={ex.name}
              className="rounded-xl border border-exist-border bg-exist-surface/50 p-6"
            >
              <p className="text-xs font-medium tracking-wider text-exist-accent uppercase">
                {ex.name}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-zinc-300">&ldquo;{ex.idea}&rdquo;</p>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link to="/">
            <Button size="lg">Try your own idea</Button>
          </Link>
        </div>
      </div>
    </PublicLayout>
  )
}
