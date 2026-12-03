/* Helpers shared by the menus built on UI SDK's menu (ADR 0004):
   DropdownMenu, Menubar and ContextMenu. */

import * as React from "react"
import { renderElement, type RenderProp } from "@ui-sdk/react/primitive"

/** UI SDK writes its own `data-slot` (`menu-item`…) after the caller's; put
    the component's (or the caller's) back on top. Triggers also get Base UI's
    `data-popup-open` while their menu is open. */
export function slotted<State>(
  tag: string,
  slot: string,
  render?: RenderProp<State>,
  popupOpen = false
): RenderProp<State> {
  return (props, state) =>
    renderElement(
      tag,
      {
        ...props,
        "data-slot": slot,
        ...(popupOpen && (state as { open?: boolean } | undefined)?.open
          ? { "data-popup-open": "" }
          : {}),
      },
      render,
      state
    )
}

/** `closeOnClick` was Base UI's name for `closeOnSelect`. */
export type CloseCompat = { closeOnClick?: boolean; closeOnSelect?: boolean }

/** Base UI fired an item's `onClick` for Enter and Space too; UI SDK activates
    an item without a click, through `onSelect`. Routing `onClick` through
    `onSelect` makes it fire once for a pointer, a key or the agent. */
export function selectWithClick(
  onClick: ((event: Event) => void) | undefined,
  onSelect: ((event: Event) => unknown) | undefined
) {
  if (!onClick) return onSelect
  return (event: Event) => {
    onClick(event)
    return onSelect?.(event)
  }
}

/** Base UI's checkbox item needed no `value`; UI SDK keys it by one. */
export function useItemValue(value: string | undefined) {
  const id = React.useId()
  return value ?? id
}

/** Whether a label sits in a group (or radio group) it can name. Outside one,
    Base UI and UI SDK both throw; the menus render a plain label row instead. */
export const InMenuGroup = React.createContext(false)
