import { useCallback, useMemo } from 'react'
import type { Build, PublicBuildMeta } from '../types/build'
import { useBuilds } from '../context/BuildsContext'
import { useAuth } from '../context/AuthContext'
import { slugify } from '../lib/normalizeBuild'
import { logActivity } from '../lib/adminStorage'

export function usePublicBuilds(build: Build) {
  const { updateBuild } = useBuilds()
  const { user } = useAuth()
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
    const slug = meta.slug || slugify(build.name)
    updateMeta({ isPublic: true, slug })
    logActivity({
      type: 'build_published',
      label: `Published build "${build.name}"`,
      userEmail: user?.email,
      buildName: build.name,
    })
  }, [updateMeta, meta.slug, build.name, user?.email])

  const unpublish = useCallback(() => {
    updateMeta({ isPublic: false })
  }, [updateMeta])

  const publicUrl = `/p/${meta.slug}`

  return useMemo(
    () => ({ meta, publicUrl, updateMeta, publish, unpublish }),
    [meta, publicUrl, updateMeta, publish, unpublish],
  )
}
