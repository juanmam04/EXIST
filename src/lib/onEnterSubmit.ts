import type { KeyboardEvent } from 'react'

/** Enter sends; Shift+Enter keeps a new line (textareas). */
export function onEnterSubmit(
  e: KeyboardEvent,
  submit: () => void,
  options?: { disabled?: boolean },
) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    if (!options?.disabled) submit()
  }
}
