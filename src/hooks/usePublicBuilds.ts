import { useCallback, useMemo } from 'react'
import type { Build, PublicBuildMeta } from '../types/build'
import { useBuilds } from '../context/BuildsContext'
import { slugify } from '../lib/normalizeBuild'

export function usePublicBuilds(build: Build) {
  const { updateBuild } = useBuilds()
  const meta = build.workspace.publicMeta

  const updateMeta = useCallback(
    (patch: Partial<PublicBuildMeta>) => {
      updateBuild(build.id, (b) => ({
        ...b,
        workspace: {
          ...b.workspace,
          publicMeta: { ...b.workspace.publicMeta, ...patch },
        },
        updatedAt: new Date().toISOString(),
      }))
    },
    [build.id, updateBuild],
  )

  const publish = useCallback(() => {
    updateMeta({ isPublic: true, slug: meta.slug || slugify(build.name) })
  }, [updateMeta, meta.slug, build.name])

  const unpublish = useCallback(() => {
    updateMeta({ isPublic: false })
  }, [updateMeta])

  const publicUrl = `/p/${meta.slug}`

  return useMemo(
    () => ({ meta, publicUrl, updateMeta, publish, unpublish }),
    [meta, publicUrl, updateMeta, publish, unpublish],
  )
}
