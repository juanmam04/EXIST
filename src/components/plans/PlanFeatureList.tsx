interface PlanFeatureListProps {
  features: string[]
}

export function PlanFeatureList({ features }: PlanFeatureListProps) {
  return (
    <ul className="space-y-2.5">
      {features.map((feature) => (
        <li key={feature} className="flex gap-2.5 text-sm leading-relaxed text-zinc-400">
          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-exist-accent/70" aria-hidden="true" />
          <span>{feature}</span>
        </li>
      ))}
    </ul>
  )
}
