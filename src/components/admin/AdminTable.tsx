import type { ReactNode } from 'react'

interface AdminTableProps {
  columns: string[]
  children: ReactNode
  empty?: string
  isEmpty?: boolean
}

export function AdminTable({ columns, children, empty = 'No data', isEmpty }: AdminTableProps) {
  return (
    <div className="admin-table-wrap overflow-x-auto rounded-xl border border-exist-border bg-exist-surface">
      <table className="admin-table w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-exist-border">
            {columns.map((col) => (
              <th
                key={col}
                className="px-4 py-3 text-[11px] font-medium uppercase tracking-wider text-exist-muted"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {isEmpty ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-12 text-center text-exist-muted">
                {empty}
              </td>
            </tr>
          ) : (
            children
          )}
        </tbody>
      </table>
    </div>
  )
}

export function AdminTableRow({ children }: { children: ReactNode }) {
  return (
    <tr className="border-b border-exist-border/60 transition-colors last:border-0 hover:bg-white/[0.02] [&:has([aria-expanded=true])]:bg-white/[0.03]">
      {children}
    </tr>
  )
}

export function AdminTableCell({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return <td className={`px-4 py-3 align-middle text-exist-text ${className}`}>{children}</td>
}

export function AdminActionButton({
  children,
  onClick,
  variant = 'default',
  disabled,
}: {
  children: ReactNode
  onClick?: () => void
  variant?: 'default' | 'danger'
  disabled?: boolean
}) {
  const cls =
    variant === 'danger'
      ? 'text-red-400 hover:text-red-300 hover:bg-red-500/10'
      : 'text-exist-muted hover:text-white hover:bg-white/5'
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-md px-2 py-1 text-xs transition-colors disabled:opacity-40 ${cls}`}
    >
      {children}
    </button>
  )
}
