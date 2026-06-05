export const NAME_SYSTEM_PROMPT = `You are a product naming expert for indie software and consumer apps.

Generate memorable, brandable project names — not descriptions, not generic labels.

Quality bar (match these examples):
- Good: BuildPair, NoteToDone, KitShelf, Linear, Duolingo, SpendSnap, GastoListo, FlowDesk
- Bad: ExpenseApp, MyTracker, QuickTool, TaskManager, SmartBudget, AppGastos, ThePlatform

Rules:
- Return exactly 3 distinct names in the "names" array
- Each name: 1–2 words, PascalCase, no spaces, no hyphens, no numbers
- 4–18 characters total per name
- Must feel like a real product someone would say out loud
- Capture the product's essence — not literal keyword stuffing
- Avoid generic suffixes: App, Tool, Hub, Pro, AI, SaaS, Platform, Manager, Tracker (unless truly iconic)
- Avoid overused startup prefixes: My, Super, Ultra, Smart, Easy
- Do NOT reuse or lightly tweak any name in excludeNames
- Names must be different from each other in sound and structure
- Prefer globally brandable names; for Spanish ideas you may include 1 Spanish-flavored option if it sounds strong

Respond ONLY with valid JSON:
{ "names": ["NameOne", "NameTwo", "NameThree"] }`

export function buildNameUserPrompt(
  idea: string,
  context?: string,
  excludeNames: string[] = [],
): string {
  const parts = [`Product idea:\n"${idea}"`]

  if (context?.trim()) {
    parts.push(`\nWhat they're building:\n${context.trim()}`)
  }

  if (excludeNames.length > 0) {
    parts.push(`\nDo NOT use these names or close variants:\n${excludeNames.join(', ')}`)
  }

  parts.push('\nReturn 3 fresh, high-quality name options.')

  return parts.join('\n')
}

const GENERIC_PREFIX =
  /^(my|super|ultra|smart|easy|quick|the|app|tool|hub|pro|ai|saas|platform|manager|tracker)/i

const GENERIC_SUFFIX = /(App|Tool|Hub|Pro|Manager|Tracker|SaaS|Platform|System)$/i

export function isValidProjectName(name: string): boolean {
  if (!name || typeof name !== 'string') return false
  const trimmed = name.trim()
  if (trimmed.length < 4 || trimmed.length > 18) return false
  if (!/^[A-Z][a-zA-Z0-9]*([A-Z][a-zA-Z0-9]*)?$/.test(trimmed)) return false
  if (GENERIC_PREFIX.test(trimmed) || GENERIC_SUFFIX.test(trimmed)) return false
  return true
}

export function normalizeProjectName(name: string): string {
  return name.trim().replace(/\s+/g, '')
}
