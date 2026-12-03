"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// scroll area, the last Base UI imports to go. Same exports, `.ds-scroll-area*`
// classes, `data-slot`s and `data-orientation`. Not interactive, so it has no
// agent demo.
import type * as React from "react"
import {
  ScrollArea as ScrollAreaRoot,
  ScrollAreaCorner,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from "@ui-sdk/react/scroll-area"

import { cn } from "../lib/utils.js"

type WithClassName<T> = Omit<T, "className"> & { className?: string }

function ScrollArea({
  className,
  children,
  ...props
}: WithClassName<React.ComponentProps<typeof ScrollAreaRoot>>) {
  return (
    <ScrollAreaRoot
      data-slot="scroll-area"
      className={cn("ds-scroll-area", className)}
      {...props}
    >
      <ScrollAreaViewport
        data-slot="scroll-area-viewport"
        className="ds-scroll-area-viewport"
      >
        {children as React.ReactNode}
      </ScrollAreaViewport>
      <ScrollBar />
      <ScrollAreaCorner />
    </ScrollAreaRoot>
  )
}

function ScrollBar({
  className,
  orientation = "vertical",
  ...props
}: WithClassName<React.ComponentProps<typeof ScrollAreaScrollbar>>) {
  return (
    <ScrollAreaScrollbar
      data-slot="scroll-area-scrollbar"
      data-orientation={orientation}
      orientation={orientation}
      className={cn("ds-scroll-area-scrollbar", className)}
      {...props}
    >
      <ScrollAreaThumb
        data-slot="scroll-area-thumb"
        className="ds-scroll-area-thumb"
      />
    </ScrollAreaScrollbar>
  )
}

export { ScrollArea, ScrollBar }
