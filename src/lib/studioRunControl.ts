export class StudioRunCancelled extends Error {
  override name = 'StudioRunCancelled'
}

export function createStudioRunControl() {
  let runId = 0
  let cancelled = false

  return {
    start(): number {
      runId += 1
      cancelled = false
      return runId
    },
    cancel(): void {
      cancelled = true
      runId += 1
    },
    isStale(id: number): boolean {
      return cancelled || id !== runId
    },
    async pause(ms: number, id: number): Promise<void> {
      const step = 80
      for (let elapsed = 0; elapsed < ms; elapsed += step) {
        if (this.isStale(id)) throw new StudioRunCancelled()
        await new Promise((r) => setTimeout(r, Math.min(step, ms - elapsed)))
      }
    },
  }
}
