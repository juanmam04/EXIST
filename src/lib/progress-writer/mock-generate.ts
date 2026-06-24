import type { ProgressGenerateInput, ProgressOutputs } from './types'

function summarize(input: string, max = 120): string {
  const trimmed = input.trim().replace(/\s+/g, ' ')
  if (trimmed.length <= max) return trimmed
  return `${trimmed.slice(0, max - 1)}…`
}

function toneFlavor(tone: string): string {
  switch (tone) {
    case 'funny':
      return 'Not gonna lie, today was a bit chaotic.'
    case 'technical':
      return 'Shipped some concrete changes today.'
    case 'indie_hacker':
      return 'Another day building in public.'
    case 'serious':
      return 'Progress update on the build.'
    case 'chaotic_but_smart':
      return 'Messy day, but something actually moved.'
    default:
      return 'Quick honest update from the build.'
  }
}

export async function mockGenerateProgress(input: ProgressGenerateInput): Promise<ProgressOutputs> {
  await new Promise((r) => setTimeout(r, 600))

  const name = input.build_context.build_name || 'the build'
  const snippet = summarize(input.raw_input, 90)
  const flavor = toneFlavor(input.tone)

  return {
    casual_tweet: `${flavor} On ${name}: ${snippet}`,
    founder_tweet: `Building ${name}.\n\nToday: ${snippet}\n\nStill figuring things out — sharing the real version, not the highlight reel.`,
    technical_tweet: `${name} — ${snippet}\n\nFocused on what actually shipped, not what sounds good in a demo.`,
    changelog: `## ${name}\n\n- ${input.raw_input.trim().split(/[,.;]/)[0]?.trim() || snippet}`,
    linkedin_post: `${flavor}\n\nWorking on ${name}. ${snippet}\n\nNo invented metrics — just the work from today and what still feels hard.`,
  }
}
