import type { Build } from '../../../types/build'
import { usePublicBuilds } from '../../../hooks/usePublicBuilds'
import { BuildDecisionsTab } from './BuildDecisionsTab'
import { BuildPackTab } from './BuildPackTab'
import { EXPLORE_CATEGORIES } from '../../../lib/mockExplore'

export function BuildSettingsTab({ build }: { build: Build }) {
  const { meta, publicUrl, updateMeta, publish, unpublish } = usePublicBuilds(build)

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-exist-border bg-exist-surface/30 p-5 space-y-4">
        <div>
          <h3 className="text-sm font-medium text-white">Public Build Page</h3>
          <p className="mt-1 text-sm text-exist-muted">
            Share progress instead of posting raw ideas into the void.
          </p>
        </div>

        <label className="flex items-center gap-2 text-sm text-zinc-300">
          <input
            type="checkbox"
            checked={meta.isPublic}
            onChange={(e) => (e.target.checked ? publish() : unpublish())}
          />
          Publish this Build publicly
        </label>

        {meta.isPublic && (
          <p className="text-sm">
            <span className="text-exist-muted">Public URL: </span>
            <a href={publicUrl} className="text-exist-accent hover:underline">
              {publicUrl}
            </a>
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-[10px] uppercase tracking-wider text-zinc-500">Slug</label>
            <input
              value={meta.slug}
              onChange={(e) => updateMeta({ slug: e.target.value })}
              className="mt-1 w-full rounded-lg border border-exist-border bg-exist-bg px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-zinc-500">Category</label>
            <select
              value={meta.category}
              onChange={(e) => updateMeta({ category: e.target.value })}
              className="mt-1 w-full rounded-lg border border-exist-border bg-exist-bg px-3 py-2 text-sm text-white"
            >
              {EXPLORE_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="text-[10px] uppercase tracking-wider text-zinc-500">Demo / product link</label>
            <input
              value={meta.demoUrl ?? ''}
              onChange={(e) => updateMeta({ demoUrl: e.target.value || undefined })}
              placeholder="https://"
              className="mt-1 w-full rounded-lg border border-exist-border bg-exist-bg px-3 py-2 text-sm text-white"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-zinc-300 sm:col-span-2">
            <input
              type="checkbox"
              checked={meta.feedbackWanted}
              onChange={(e) => updateMeta({ feedbackWanted: e.target.checked })}
            />
            Show &quot;Looking for feedback&quot; badge on Explore
          </label>
        </div>
      </section>

      <section>
        <h3 className="mb-4 text-sm font-medium text-white">Decisions</h3>
        <BuildDecisionsTab build={build} />
      </section>

      <section>
        <h3 className="mb-4 text-sm font-medium text-white">Build Pack</h3>
        <BuildPackTab build={build} />
      </section>
    </div>
  )
}
