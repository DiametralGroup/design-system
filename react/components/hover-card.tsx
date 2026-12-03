"use client"

// Owned here since ADR 0004: built on UI SDK's hover card rather than
// incoming's Base UI preview card, so the agent bridge can read it. Same
// exports, same `.ds-hover-card-*` classes and `data-slot`s, same `data-open`/
// `data-closed`/`data-side`. UI SDK has no Positioner or Portal part: the
// content positions itself in the top layer (the `.ds-hover-card-positioner`
// wrapper is gone; it only carried a z-index) and renders into <body>
// (`container`) where Base UI's portal put it.
import * as React from "react"
import {
  HoverCard as HoverCardPrimitive,
  HoverCardContent as HoverCardContentPrimitive,
  HoverCardTrigger as HoverCardTriggerPrimitive,
  type HoverCardProps as HoverCardPrimitiveProps,
} from "@ui-sdk/react/hover-card"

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
type Delays = { delay?: number; closeDelay?: number }

/* Base UI took `delay`/`closeDelay` on the trigger; UI SDK takes them on the
   root. The trigger reports its own up to the root. */
const ReportDelays = React.createContext<(delays: Delays) => void>(() => {})

export type HoverCardProps = HoverCardPrimitiveProps

function HoverCard({ container, delay, closeDelay, ...props }: HoverCardProps) {
  const [fromTrigger, setFromTrigger] = React.useState<Delays>({})
  const report = React.useCallback(
    (next: Delays) =>
      setFromTrigger((current) =>
        current.delay === next.delay && current.closeDelay === next.closeDelay
          ? current
          : next
      ),
    []
  )
  return (
    <ReportDelays.Provider value={report}>
      <HoverCardPrimitive
        container={container === undefined ? bodyContainer() : container}
        delay={delay ?? fromTrigger.delay}
        closeDelay={closeDelay ?? fromTrigger.closeDelay}
        {...props}
      />
    </ReportDelays.Provider>
  )
}

function HoverCardTrigger({
  delay,
  closeDelay,
  render,
  ...props
}: Omit<React.ComponentProps<typeof HoverCardTriggerPrimitive>, "children"> &
  Delays & {
    children?: React.ReactNode
  }) {
  const report = React.useContext(ReportDelays)
  React.useEffect(() => {
    report({ delay, closeDelay })
  }, [report, delay, closeDelay])
  return (
    <HoverCardTriggerPrimitive
      {...props}
      render={authorWins(
        "a",
        { "data-slot": (props as { "data-slot"?: string })["data-slot"] },
        plainTriggerButton(render)
      )}
    />
  )
}

function HoverCardContent({
  className,
  side = "bottom",
  sideOffset = 4,
  align = "center",
  alignOffset = 4,
  render,
  ...props
}: Omit<
  React.ComponentProps<typeof HoverCardContentPrimitive>,
  "className" | "side" | "children"
> &
  Cls & {
    side?: PopoverSide
    children?: React.ReactNode
    "data-slot"?: string
  }) {
  return (
    <HoverCardContentPrimitive
      align={align}
      alignOffset={alignOffset}
      side={toSdkSide(side)}
      sideOffset={sideOffset}
      className={cn("ds-hover-card-content", className)}
      {...props}
      render={authorWins("div", { "data-slot": props["data-slot"] }, render)}
    />
  )
}

export { HoverCard, HoverCardTrigger, HoverCardContent }
