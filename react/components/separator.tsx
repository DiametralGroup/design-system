"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// separator, so Base UI can leave once its last import goes. Not something an
// agent operates: UI SDK's separator is never in a snapshot. Same export,
// same `.ds-separator` classes, `data-slot` and `data-orientation`.
import * as React from "react"
import { Separator as SeparatorPrimitive } from "@ui-sdk/react/separator"

import { authorWins } from "../lib/ui-sdk.js"
import { cn } from "../lib/utils.js"

// DiametralGroup addition: the props type, named for callers.
export type SeparatorProps = Omit<
  React.ComponentProps<typeof SeparatorPrimitive>,
  "className"
> & { className?: string; "data-slot"?: string }

function Separator({
  className,
  orientation = "horizontal",
  render,
  "data-slot": dataSlot = "separator",
  ...props
}: SeparatorProps) {
  return (
    <SeparatorPrimitive
      orientation={orientation}
      className={cn(
        "ds-separator bg-border data-horizontal:h-px data-horizontal:w-full data-vertical:w-px data-vertical:self-stretch",
        className
      )}
      {...props}
      render={authorWins("div", { "data-slot": dataSlot }, render)}
    />
  )
}

export { Separator }
