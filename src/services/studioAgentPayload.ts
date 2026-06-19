/** Keep agent POST bodies under Vercel's ~4.5MB serverless limit. */

const MAX_TOTAL_CHARS = 2_400_000
const MAX_FILE_CHARS = 48_000

function filePriority(path: string): number {
  if (path.includes('/pages/')) return 0
  if (path.includes('appConfig')) return 1
  if (path.endsWith('.css')) return 2
  if (path.includes('/components/')) return 3
  if (path.includes('/config/')) return 4
  return 5
}

export function prepareFilesForAgent(
  files: { path: string; content: string }[],
): { path: string; content: string }[] {
  const sorted = [...files].sort((a, b) => filePriority(a.path) - filePriority(b.path))
  const out: { path: string; content: string }[] = []
  let total = 0

  for (const file of sorted) {
    let content = file.content
    if (content.length > MAX_FILE_CHARS) {
      content = `${content.slice(0, MAX_FILE_CHARS)}\n/* … truncated for API (${file.content.length} chars) */`
    }
    if (total + content.length > MAX_TOTAL_CHARS) break
    total += content.length
    out.push({ path: file.path, content })
  }

  return out.length > 0 ? out : sorted.slice(0, 1).map((f) => ({
    path: f.path,
    content: f.content.slice(0, MAX_FILE_CHARS),
  }))
}
