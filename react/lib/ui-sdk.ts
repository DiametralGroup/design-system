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

/**
 * UI SDK popups join the top layer as `[popover]` elements and reset the
 * browser's popover styles (inset, width, margin, padding, border, background…)
 * in a cascade layer named `ui-sdk`, written as an adopted stylesheet. Adopted
 * sheets come after every document sheet, so that layer would land after this
 * package's `components` and `utilities` layers and outrank every `.ds-*`
 * popup rule. Declaring the layer at the very start of <head> makes it the
 * first, lowest layer instead: the reset still beats the browser's defaults,
 * and `.ds-*` beats the reset. Call it from each popup component module.
 */
export function declareUiSdkLayerFirst() {
  if (typeof document === "undefined" || !document.head) return
  if (document.getElementById("ds-ui-sdk-layer")) return
  const style = document.createElement("style")
  style.id = "ds-ui-sdk-layer"
  style.textContent = "@layer ui-sdk;"
  document.head.prepend(style)
}

/**
 * UI SDK's dialog and drawer content route their keydown (Tab wrapping inside
 * the modal, among others) only when the key's target sits in an element whose
 * `data-slot` is one of their own content slots (`dialog-content`,
 * `alert-dialog-content`, `drawer-content`, hard-coded in @ui-sdk/core
 * 0.1.0-beta.17). A content part that keeps Base UI's slot (`sheet-content`,
 * `drawer-popup`) or a caller's (`sidebar`) answers to `own` for the length of
 * one key event: from the capture phase until the event has finished
 * dispatching. Call it from the content's `onKeyDownCapture`.
 */
export function lendContentSlot(el: HTMLElement, own: string) {
  const slot = el.getAttribute("data-slot")
  if (slot === null || slot === own) return
  el.setAttribute("data-slot", own)
  let restored = false
  const restore = () => {
    if (restored) return
    restored = true
    if (el.getAttribute("data-slot") === own) el.setAttribute("data-slot", slot)
  }
  const view = el.ownerDocument.defaultView
  view?.addEventListener("keydown", restore, { once: true })
  view?.setTimeout(restore, 0)
}

/**
 * Where a portalled popup renders. Base UI portalled dialogs, sheets and
 * drawers into <body>; UI SDK renders them in place, in the top layer. The top
 * layer already escapes clipping, but <body> keeps the DOM where callers and
 * the drawer regress gate expect it.
 */
export function bodyContainer(): Element | undefined {
  return typeof document === "undefined" ? undefined : document.body
}

/** Base UI's popup sides, logical ones included. */
export type PopoverSide =
  | "top"
  | "bottom"
  | "left"
  | "right"
  | "inline-start"
  | "inline-end"

/** Base UI named the logical sides `inline-start`/`inline-end`; UI SDK
    names them `start`/`end`. */
export function toSdkSide(
  side: PopoverSide | undefined
): "top" | "bottom" | "left" | "right" | "start" | "end" | undefined {
  if (side === "inline-start") return "start"
  if (side === "inline-end") return "end"
  return side
}

/** Base UI took a ref object for initial/final focus; UI SDK takes an
    element, a selector or a function. */
export type FocusTarget<T> = T | { current: HTMLElement | null }
export function toSdkFocus<T>(target: FocusTarget<T> | undefined): T | undefined {
  if (target && typeof target === "object" && "current" in target) {
    const ref = target as { current: HTMLElement | null }
    return (() => ref.current ?? undefined) as T
  }
  return target as T | undefined
}
