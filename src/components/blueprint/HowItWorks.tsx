const STEPS = [
  {
    title: 'Paste your idea',
    body: 'Drop a rough concept — who it’s for, what problem it solves, where you’re stuck.',
  },
  {
    title: 'Get a clear MVP plan',
    body: 'Exist turns the mess into scope, positioning, and what to build first.',
  },
  {
    title: 'Launch with focus',
    body: 'Unlock landing copy, pricing angle, launch tweet, and a 7-day action plan.',
  },
] as const

export function HowItWorks() {
  return (
    <section className="scroll-mt-24">
      <h2 className="text-center text-2xl font-semibold text-white">How it works</h2>
      <div className="mt-10 grid gap-6 sm:grid-cols-3">
        {STEPS.map((step, i) => (
          <div
            key={step.title}
            className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-5 text-center sm:text-left"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-exist-accent/15 text-sm font-semibold text-exist-accent">
              {i + 1}
            </span>
            <h3 className="mt-4 text-base font-medium text-white">{step.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-exist-muted">{step.body}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
