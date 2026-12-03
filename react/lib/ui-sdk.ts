/* Helpers for components built on UI SDK (ADR 0004). */

import { renderElement, type RenderProp } from "@ui-sdk/react/primitive"

/**
 * Base UI let a caller's props win over the part's own attributes; UI SDK's
 * parts write some of theirs last (`data-slot`, `tabIndex`). Composites rely on
 * the old order — IconButton renames the slot, a Toolbar item takes
 * `tabIndex={-1}` — so this returns a `render` that puts the caller's values
 * back on top, then renders the caller's own `render`, if any.
 */
export function authorWins<State>(
  tag: string,
  own: Record<string, unknown>,
  render?: RenderProp<State>
): RenderProp<State> {
  const defined: Record<string, unknown> = {}
  for (const key in own) if (own[key] !== undefined) defined[key] = own[key]
  return (props, state) =>
    renderElement(tag, { ...props, ...defined }, render, state)
}
