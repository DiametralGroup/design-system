/* Helpers for components built on UI SDK (ADR 0004). */

import * as React from "react"
import { renderElement, type RenderProp } from "@ui-sdk/react/primitive"

/**
 * UI SDK's checkbox and radio are `<button role=…>`s; Base UI's were `<span>`s
 * that found their `<label>` and wrote `aria-labelledby` themselves. A button
 * wrapped in its label (FieldLabel-as-card) is named by it in the browser,
 * but axe's `button-name` rule does not follow a wrapping label, so this ref
 * points `aria-labelledby` at the wrapping `<label>` when the caller named the
 * control no other way. Merges with the caller's `ref`.
 */
export function useWrappingLabel<T extends HTMLElement>(
  props: { "aria-label"?: string; "aria-labelledby"?: string },
  ref?: React.Ref<T>
): React.RefCallback<T> {
  const fallbackId = React.useId()
  const named = Boolean(props["aria-label"] || props["aria-labelledby"])
  return React.useCallback(
    (el: T | null) => {
      if (el && !named) {
        const label = el.closest("label")
        if (label) {
          if (!label.id) label.id = `label${fallbackId.replace(/:/g, "")}`
          el.setAttribute("aria-labelledby", label.id)
        }
      }
      if (typeof ref === "function") ref(el)
      else if (ref) (ref as React.RefObject<T | null>).current = el
    },
    [named, fallbackId, ref]
  )
}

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
