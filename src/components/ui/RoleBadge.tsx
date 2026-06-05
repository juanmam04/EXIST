interface RoleBadgeProps {
  role: 'admin' | 'user'
  size?: 'sm' | 'md'
}

export function RoleBadge({ role, size = 'sm' }: RoleBadgeProps) {
  const isAdmin = role === 'admin'
  const sizeCls = size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[11px]'

  return (
    <span
      className={`inline-flex items-center rounded-md border font-medium uppercase tracking-wide ${sizeCls} ${
        isAdmin
          ? 'border-exist-accent/35 bg-exist-accent/10 text-exist-accent'
          : 'border-exist-border bg-white/[0.03] text-exist-muted'
      }`}
    >
      {isAdmin ? 'Admin' : 'User'}
    </span>
  )
}
