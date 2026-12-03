"use client"

// Owned here since ADR 0004: built on UI SDK's menu rather than incoming's
// Base UI menu, so the agent bridge can read the dial and press its actions.
// Same exports, `.ds-speed-dial-*` classes and `data-slot`s, same
// `aria-expanded`/`data-open`/`data-closed`/`data-side`. UI SDK has no
// Positioner or Portal part: the actions position themselves in the top layer
// (the `.ds-speed-dial-positioner` wrapper is gone; it only carried a z-index)
// and render into <body> (`container`) where Base UI's portal put them. An
// action's `onClick` fires once for a pointer, a key or the agent.
import * as React from "react"
import {
  Menu as MenuPrimitive,
  MenuContent as MenuContentPrimitive,
  MenuItem as MenuItemPrimitive,
  MenuTrigger as MenuTriggerPrimitive,
  type MenuProps,
} from "@ui-sdk/react/menu"
import { XIcon } from "@phosphor-icons/react"

import { Button, buttonVariants } from "./button.js"
import { selectWithClick, slotted, type CloseCompat } from "../lib/menu-slot.js"
import { bodyContainer, declareUiSdkLayerFirst } from "../lib/ui-sdk.js"
import { plainTriggerButton } from "../lib/trigger-button.js"
import { cn } from "../lib/utils.js"

declareUiSdkLayerFirst()

// A floating action button whose actions fan out on open, ported from daisyUI's
// `fab` (https://daisyui.com/components/fab/). daisyUI builds it out of CSS
// alone: a `tabindex="0"` div plus `:focus-within`, which has no Escape, no
// focus return and no menu role. That mechanism is dropped for UI SDK's Menu —
// the same primitive `DropdownMenu` runs on — so the keyboard contract comes
// free and only the layout is ported.
//
// The trigger is the root: it carries the positioning, so `className` moves the
// dial. The default is `fixed`, which is what a FAB wants; a demo or a scoped
// region overrides it with `absolute` and tailwind-merge drops the `fixed`.
function SpeedDial({
  label,
  icon,
  tone,
  children,
  side = "top",
  sideOffset = 8,
  className,
  container,
  ...props
}: Omit<MenuProps, "children"> & {
  /** `SpeedDialAction`s, revealed on open. */
  children?: React.ReactNode
  /** Accessible name for the trigger, which has no visible text. */
  label: string
  /** The closed-state glyph. Swapped for an X while open. */
  icon?: React.ReactNode
  tone?: React.ComponentProps<typeof Button>["tone"]
  /** Which way the column fans out. `align` is fixed to the trigger's end
   *  edge — that edge is what the action boxes line up against. */
  side?: "top" | "bottom"
  sideOffset?: number
  className?: string
}) {
  return (
    <MenuPrimitive
      container={container === undefined ? bodyContainer() : container}
      {...props}
    >
      <MenuTriggerPrimitive
        render={slotted(
          "button",
          "speed-dial",
          plainTriggerButton(
          <Button
            data-slot="speed-dial"
            size="icon-lg"
            tone={tone}
            aria-label={label}
            className={cn("fixed end-6 bottom-6 z-40", className)}
          >
            {/* Both glyphs render and CSS picks one: `aria-expanded` lands on
                the trigger, so the swap needs no open state of its own. */}
            <span className="ds-speed-dial-icon">{icon}</span>
            <XIcon className="ds-speed-dial-icon-close" />
          </Button>
          )
        )}
      />
      <MenuContentPrimitive
        side={side}
        align="end"
        sideOffset={sideOffset}
        className="ds-speed-dial-actions"
        render={slotted("div", "speed-dial-actions")}
      >
        {children}
      </MenuContentPrimitive>
    </MenuPrimitive>
  )
}

// One action: its label as a plate and its glyph in a box the size of the
// trigger, so the column lines up under the dial. The whole row is the
// menuitem — the visible label is the accessible name, which is why the glyph
// needs none of its own.
function SpeedDialAction({
  icon,
  children,
  className,
  onClick,
  onSelect,
  closeOnClick,
  closeOnSelect = closeOnClick,
  render,
  ...props
}: Omit<
  React.ComponentProps<typeof MenuItemPrimitive>,
  "className" | "onClick" | "children"
> &
  CloseCompat & {
    icon?: React.ReactNode
    children?: React.ReactNode
    className?: string
    /** Fires for a pointer, a key (Enter, Space) or the agent, once. */
    onClick?: (event: Event) => void
  }) {
  return (
    <MenuItemPrimitive
      className={cn("ds-speed-dial-action", className)}
      closeOnSelect={closeOnSelect}
      onSelect={selectWithClick(onClick, onSelect)}
      {...props}
      render={slotted("div", "speed-dial-action", render)}
    >
      {/* The plate is the quiet half and the box the loud one, so the column
          reads as buttons under the trigger rather than as a stack of chips. */}
      <span className="ds-speed-dial-action-label">{children}</span>
      {/* Styled by `buttonVariants` rather than hand-picked tokens, so the box
          sits on the same fill scale as the trigger — a raw `bg-foreground`
          reads louder than any button in the system once dark mode inverts it.
          It is a span, not a Button: the whole row is already the menu item. */}
      <span
        className={buttonVariants({
          size: "icon-lg",
          className: "ds-speed-dial-action-icon",
        })}
      >
        {icon}
      </span>
    </MenuItemPrimitive>
  )
}

export { SpeedDial, SpeedDialAction }
