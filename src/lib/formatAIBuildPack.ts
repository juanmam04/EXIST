import type { AIBuildPackSection } from '../types/executionSystem'

export function formatFullPack(data: AIBuildPackSection): string {
  const sections = [
    ['PROJECT CONTEXT', data.projectContext],
    ['PRODUCT REQUIREMENTS', data.productRequirements.map((r) => `• ${r}`).join('\n')],
    ['BUILD SEQUENCE', data.buildSequence.map((s, i) => `${i + 1}. ${s}`).join('\n')],
    ['IMPLEMENTATION RULES', data.implementationRules.map((r) => `• ${r}`).join('\n')],
    ['FIRST INSTRUCTION', data.firstInstruction],
    ['TESTING CHECKLIST', data.testingChecklist.map((t) => `☐ ${t}`).join('\n')],
  ]

  return sections.map(([title, content]) => `## ${title}\n\n${content}`).join('\n\n')
}
