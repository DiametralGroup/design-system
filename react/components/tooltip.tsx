"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// tooltip, so the agent bridge can read it. Same exports, same
// `.ds-tooltip-*` classes and `data-slot`s, same `data-open`/`data-closed`/
// `data-side`. UI SDK has no Positioner, Portal or Provider part: the content
// positions itself in the top layer (the `.ds-tooltip-positioner` wrapper is
// gone; it only carried a z-index) and renders into <body> (`container`)
// where Base UI's portal put it. Tooltips group without a provider;
// TooltipProvider now only carries the `delay` its tooltips open after.
import * as React from "react"
import {
  Tooltip as TooltipPrimitive,
  TooltipArrow as TooltipArrowPrimitive,
  TooltipContent as TooltipContentPrimitive,
  TooltipTrigger as TooltipTriggerPrimitive,
  type TooltipProps as TooltipPrimitiveProps,
} from "@ui-sdk/react/tooltip"

import {
  authorWins,
  bodyContainer,
  declareUiSdkLayerFirst,
  toSdkSide,
  type PopoverSide,
} from "../lib/ui-sdk.js"
import { plainTriggerButton } from "../lib/trigger-button.js"
import { cn } from "../lib/utils.js"


declareUiSdkLayerFirst()

type Cls = { className?: string }

/* As with Base UI's provider: inside one, tooltips open at once (delay 0)
   unless it says otherwise; outside one, UI SDK's own 600ms applies. */
const TooltipDelay = React.createContext<{
  delay?: number
  closeDelay?: number
}>({})

function TooltipProvider({
  delay = 0,
  closeDelay,
  children,
}: {
  delay?: number
  closeDelay?: number
  /** Accepted for Base UI compatibility and ignored: UI SDK opens the next
      tooltip in a group at once on its own. */
  timeout?: number
  children?: React.ReactNode
}) {
  const value = React.useMemo(
    () => ({ delay, closeDelay }),
    [delay, closeDelay]
  )
  return <TooltipDelay.Provider value={value}>{children}</TooltipDelay.Provider>
}

export type TooltipProps = TooltipPrimitiveProps

function Tooltip({ container, delay, closeDelay, ...props }: TooltipProps) {
  const inherited = React.useContext(TooltipDelay)
  return (
    <TooltipPrimitive
      container={container === undefined ? bodyContainer() : container}
      delay={delay ?? inherited.delay}
      closeDelay={closeDelay ?? inherited.closeDelay}
      {...props}
    />
  )
}

function TooltipTrigger({
  nativeButton: _n,
  render,
  ...props
}: Omit<React.ComponentProps<typeof TooltipTriggerPrimitive>, "children"> & {
  children?: React.ReactNode
  /** Accepted for Base UI compatibility and ignored. */
  nativeButton?: boolean
  /** Base UI's per-trigger delay; UI SDK takes it on `Tooltip` (or
      TooltipProvider). Accepted and ignored here. */
  delay?: number
}) {
  const { delay: _delay, ...rest } = props as typeof props & { delay?: number }
  return (
    <TooltipTriggerPrimitive
      {...rest}
      render={authorWins(
        "button",
        { "data-slot": (rest as { "data-slot"?: string })["data-slot"] },
        plainTriggerButton(render)
      )}
    />
  )
}

function TooltipContent({
  className,
  side = "top",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  children,
  render,
  ...props
}: Omit<
  React.ComponentProps<typeof TooltipContentPrimitive>,
  "className" | "side" | "children"
> &
  Cls & {
    side?: PopoverSide
    children?: React.ReactNode
    "data-slot"?: string
  }) {
  return (
    <TooltipContentPrimitive
      align={align}
      alignOffset={alignOffset}
      side={toSdkSide(side)}
      sideOffset={sideOffset}
      className={cn("ds-tooltip-content", className)}
      {...props}
      render={authorWins("div", { "data-slot": props["data-slot"] }, render)}
    >
      {children}
      <TooltipArrowPrimitive className="ds-tooltip-arrow" />
    </TooltipContentPrimitive>
  )
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }
