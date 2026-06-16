import { useCallback, useState } from 'react'
import type { Build } from '../types/build'
import type { BuildAgentMessage, StudioActivityEntry, StudioChatImage } from '../types/buildAgent'
import type { StudioState } from '../types/studio'
import { normalizeStudioState } from '../types/studio'
import { createInitialStudio, restoreStudioVersion } from '../lib/studioEngine'
import { applyBuildAgentPlan } from '../services/buildAgent/buildAgentEngine'
import {
  createUserMessage,
  loadImageFile,
  processBuildAgentRequest,
} from '../services/buildAgent/buildAgentService'
import { createPullRequest } from '../services/buildAgent/builderTools'

function logActivity(
  log: StudioActivityEntry[],
  type: StudioActivityEntry['type'],
  message: string,
): StudioActivityEntry[] {
  return [
    { id: crypto.randomUUID(), type, message, createdAt: new Date().toISOString() },
    ...log,
  ].slice(0, 100)
}

interface UseBuildStudioAgentOptions {
  build: Build
  studio: StudioState
  onStudioChange: (studio: StudioState) => void
}

export function useBuildStudioAgent({ build, studio, onStudioChange }: UseBuildStudioAgentOptions) {
  const [input, setInput] = useState('')
  const [attachedImages, setAttachedImages] = useState<StudioChatImage[]>([])
  const [loading, setLoading] = useState(false)
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>(studio.previewMode ?? 'desktop')

  const messages = studio.chatMessages

  const persist = useCallback(
    (next: StudioState) => {
      onStudioChange({ ...next, previewMode })
    },
    [onStudioChange, previewMode],
  )

  const addImages = useCallback(async (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => f.type.startsWith('image/'))
    const loaded = await Promise.all(list.map(loadImageFile))
    setAttachedImages((prev) => [...prev, ...loaded].slice(0, 6))
  }, [])

  const removeImage = useCallback((id: string) => {
    setAttachedImages((prev) => prev.filter((i) => i.id !== id))
  }, [])

  const sendMessage = useCallback(async () => {
    const trimmed = input.trim()
    if (!trimmed && attachedImages.length === 0) return

    const userMsg = createUserMessage(trimmed || '(imagen adjunta)', attachedImages)
    const studioWithUser: StudioState = {
      ...studio,
      chatMessages: [...messages, userMsg],
      previewMode,
    }
    persist(studioWithUser)
    setInput('')
    setAttachedImages([])
    setLoading(true)

    try {
      const { agentMessage } = await processBuildAgentRequest(
        trimmed || 'Analizá esta imagen y proponé cambios.',
        userMsg.images ?? [],
        build,
        studioWithUser,
      )
      const activityType: StudioActivityEntry['type'] = userMsg.images?.length ? 'image-analysis' : 'command'
      persist({
        ...studioWithUser,
        chatMessages: [...studioWithUser.chatMessages, agentMessage],
        activityLog: logActivity(studioWithUser.activityLog, activityType, trimmed.slice(0, 120) || 'Imagen enviada'),
      })
    } finally {
      setLoading(false)
    }
  }, [input, attachedImages, messages, studio, build, persist, previewMode])

  const applyPlan = useCallback(
    (message: BuildAgentMessage) => {
      if (!message.plan || message.plan.status !== 'pending') return
      const userMsg = [...studio.chatMessages].reverse().find((m) => m.role === 'user')
      const command = userMsg?.content ?? message.plan.understanding
      const result = applyBuildAgentPlan(studio, message.plan, command, build.name)

      const updatedMessages = studio.chatMessages.map((m) =>
        m.id === message.id
          ? {
              ...m,
              plan: { ...message.plan!, status: 'applied' as const },
              content: `${m.content}\n\n✅ **Cambios aplicados.** Preview actualizado. Versión ${result.version.id.slice(0, 8)} creada.`,
            }
          : m,
      )

      persist({
        ...result.studio,
        chatMessages: updatedMessages,
        previewMode,
      })
    },
    [studio, messages, build.name, persist, previewMode],
  )

  const cancelPlan = useCallback(
    (message: BuildAgentMessage) => {
      if (!message.plan) return
      persist({
        ...studio,
        chatMessages: studio.chatMessages.map((m) =>
          m.id === message.id
            ? { ...m, plan: { ...message.plan!, status: 'cancelled' as const } }
            : m,
        ),
      })
    },
    [studio, persist],
  )

  const restoreVersion = useCallback(
    (versionId: string) => {
      const version = studio.versions.find((v) => v.id === versionId)
      const restored = restoreStudioVersion(studio, versionId)
      persist({
        ...restored,
        theme: version?.theme ?? studio.theme,
        modules: version?.modules ?? studio.modules,
        activityLog: logActivity(studio.activityLog, 'restore', `Restaurado: ${version?.summary ?? versionId}`),
      })
    },
    [studio, persist],
  )

  const createPr = useCallback(() => {
    const result = createPullRequest(studio, {
      title: `Update ${build.name} from EXIST Studio`,
      body: 'Changes applied via EXIST Build Studio multimodal agent.',
      branch: `exist/studio-${Date.now()}`,
    })
    if (result.ok && result.data) {
      persist({
        ...result.data,
        activityLog: logActivity(studio.activityLog, 'git', 'PR creado (mock)'),
      })
    }
  }, [studio, build.name, persist])

  const togglePreviewMode = useCallback(() => {
    const next = previewMode === 'desktop' ? 'mobile' : 'desktop'
    setPreviewMode(next)
    persist({ ...studio, previewMode: next })
  }, [previewMode, studio, persist])

  return {
    input,
    setInput,
    attachedImages,
    addImages,
    removeImage,
    loading,
    messages,
    sendMessage,
    applyPlan,
    cancelPlan,
    restoreVersion,
    createPr,
    previewMode,
    togglePreviewMode,
  }
}

export function getStudioForBuild(build: Build): StudioState {
  return normalizeStudioState(build.workspace.studio ?? createInitialStudio(build), build.name)
}
