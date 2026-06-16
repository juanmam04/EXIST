import type { BuildAgentMessage, BuildAgentPlan, StudioChatImage } from '../../types/buildAgent'
import type { StudioState } from '../../types/studio'
import type { Build } from '../../types/build'
import { buildContextFromBuild } from './builderTools'
import {
  analyzeUploadedImages,
  generateDesignChangePlan,
} from './imageAnalysisService'
import { buildPlanFromPrompt, computePlanFileDiffs } from './buildAgentEngine'

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

function formatAgentResponse(plan: BuildAgentPlan): string {
  const lines = [
    plan.friendlySummary,
    `**Qué voy a cambiar**\n${plan.humanChanges.map((c) => `· ${c}`).join('\n')}`,
  ]
  if (plan.affectedFiles.length) {
    lines.push(`**Archivos**\n${plan.affectedFiles.map((f) => `· ${f}`).join('\n')}`)
  }
  if (plan.nextSteps.length) {
    lines.push(`**Después de aplicar**\n${plan.nextSteps.map((s) => `· ${s}`).join('\n')}`)
  }
  if (plan.imageAnalysis?.length) {
    lines.unshift(
      `**Imágenes**\n${plan.imageAnalysis.map((a) => `· ${a.summary}`).join('\n')}`,
    )
  }
  lines.push('\nRevisá y tocá **Aplicar cambios** para actualizar el preview.')
  return lines.join('\n\n')
}

export async function processBuildAgentRequest(
  prompt: string,
  images: StudioChatImage[],
  build: Build,
  studio: StudioState,
): Promise<{ plan: BuildAgentPlan; agentMessage: BuildAgentMessage }> {
  await delay(350 + Math.random() * 450)

  const context = buildContextFromBuild(build)
  let designPlan = buildPlanFromPrompt(prompt, build.name, studio)
  let imageAnalysis = undefined

  if (images.length > 0) {
    imageAnalysis = analyzeUploadedImages(images, prompt, context, studio)
    const imageDesignPlan = generateDesignChangePlan(imageAnalysis, prompt, context)
    designPlan = {
      ...imageDesignPlan,
      humanChanges: imageDesignPlan.humanChanges?.length ? imageDesignPlan.humanChanges : imageDesignPlan.changes,
      affectedFiles: [...new Set([...(imageDesignPlan.affectedFiles ?? []), ...designPlan.affectedFiles])],
      changes: [...imageDesignPlan.changes, ...designPlan.changes.filter((c) => !imageDesignPlan.changes.includes(c))],
      affectedAreas: [...new Set([...imageDesignPlan.affectedAreas, ...designPlan.affectedAreas])],
      moduleAdds: designPlan.moduleAdds ?? imageDesignPlan.moduleAdds,
      envVarAdds: designPlan.envVarAdds ?? imageDesignPlan.envVarAdds,
      externalSetupAdds: designPlan.externalSetupAdds ?? imageDesignPlan.externalSetupAdds,
      launchBlockerAdds: designPlan.launchBlockerAdds ?? imageDesignPlan.launchBlockerAdds,
      fileWrites: designPlan.fileWrites ?? imageDesignPlan.fileWrites,
      nextSteps: designPlan.nextSteps ?? imageDesignPlan.nextSteps,
    }
  }

  const fileDiffs = computePlanFileDiffs(studio, designPlan, build.name)

  const plan: BuildAgentPlan = {
    id: crypto.randomUUID(),
    understanding: designPlan.understanding,
    friendlySummary: designPlan.humanChanges[0] ?? designPlan.understanding,
    changes: designPlan.changes,
    humanChanges: designPlan.humanChanges,
    affectedAreas: designPlan.affectedAreas,
    affectedFiles: designPlan.affectedFiles,
    fileDiffs,
    nextSteps: designPlan.nextSteps ?? [],
    status: 'pending',
    imageAnalysis,
    designPlan,
    createdAt: new Date().toISOString(),
  }

  const agentMessage: BuildAgentMessage = {
    id: crypto.randomUUID(),
    role: 'agent',
    content: formatAgentResponse(plan),
    plan,
    createdAt: new Date().toISOString(),
  }

  return { plan, agentMessage }
}

export function createUserMessage(
  prompt: string,
  images: StudioChatImage[],
): BuildAgentMessage {
  return {
    id: crypto.randomUUID(),
    role: 'user',
    content: prompt,
    images: images.length ? images : undefined,
    createdAt: new Date().toISOString(),
  }
}

export async function loadImageFile(file: File): Promise<StudioChatImage> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })

  const dimensions = await new Promise<{ width: number; height: number }>((resolve) => {
    const img = new Image()
    img.onload = () => resolve({ width: img.width, height: img.height })
    img.onerror = () => resolve({ width: 0, height: 0 })
    img.src = dataUrl
  })

  return {
    id: crypto.randomUUID(),
    name: file.name,
    dataUrl,
    width: dimensions.width,
    height: dimensions.height,
  }
}
