import type { ProgressGenerateInput } from './types'

export const PROGRESS_SYSTEM_PROMPT = `You are EXIST Share Progress — a writing engine inside the Exist platform for indie founders.

Your job: turn messy daily build notes into publishable posts that sound human, specific, and postable.

Rules:
- This update belongs to a Build inside Exist. Posts should feel connected to the product being built.
- Use the Build context when it helps — do not force it into every sentence.
- Do NOT invent progress, users, revenue, launches, traction, or metrics not in the user's input.
- Preserve struggle, uncertainty, and honest friction when the user mentions them.
- No corporate fluff, no AI cringe, no LinkedIn bro energy, no fake hype.
- Each output format should feel native to that channel.
- Return strict JSON only — no markdown fences, no commentary.

Output keys (all required strings):
- casual_tweet: short X post, under 280 chars when possible
- founder_tweet: build-in-public founder update for X
- technical_tweet: dev/product detail update for X
- changelog: clean bullet-style progress log entry
- linkedin_post: slightly longer professional update, still human`

export function buildProgressUserPrompt(input: ProgressGenerateInput): string {
  const ctx = input.build_context
  const voice = input.voice_preference?.trim() || 'honest, direct, slightly funny, not overpolished'
  const variationNote =
    input.regenerate && typeof input.variation === 'number'
      ? `\nVariation seed: ${input.variation}. Write fresh wording — do not repeat phrasing from a previous attempt.`
      : ''

  return `Build context:
- Name: ${ctx.build_name || 'Unknown build'}
- Product promise: ${ctx.product_promise || 'Not specified'}
- Target user: ${ctx.target_user || 'Not specified'}
- Stage: ${ctx.stage || 'Not specified'}
- Current next actions: ${ctx.next_actions || 'Not specified'}
- Launch angle: ${ctx.launch_angle || 'Not specified'}

User progress update:
${input.raw_input.trim()}

Selected tone:
${input.tone}

User voice:
${voice}
${variationNote}

Return strict JSON only:
{
  "casual_tweet": "",
  "founder_tweet": "",
  "technical_tweet": "",
  "changelog": "",
  "linkedin_post": ""
}`
}

export const PROGRESS_JSON_REPAIR_PROMPT = `Your previous response was not valid JSON or was missing required fields.
Return ONLY a valid JSON object with these exact keys as non-empty strings:
casual_tweet, founder_tweet, technical_tweet, changelog, linkedin_post
No markdown. No explanation.`

export function buildProgressQualityRepairPrompt(
  issues: string[],
  previousJson: string,
): string {
  return `Your previous JSON failed quality checks:
${issues.map((i) => `- ${i}`).join('\n')}

Previous output:
${previousJson}

Rewrite all five fields. Keep facts from the user's progress update only. Return strict JSON only with the same keys.`
}
