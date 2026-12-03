"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// popover, so the agent bridge can read, open and close it. Same exports, same
// `.ds-popover-*` classes and `data-slot`s, same `data-open`/`data-closed`/
// `data-side`. UI SDK has no Positioner or Portal part: the content positions
// itself in the top layer (the `.ds-popover-positioner` wrapper is gone; it only
// carried a z-index) and renders into <body> (`container`) where Base UI's
// portal put it.
import * as React from "react"
import {
  Popover as PopoverPrimitive,
  PopoverContent as PopoverContentPrimitive,
  PopoverDescription as PopoverDescriptionPrimitive,
  PopoverTitle as PopoverTitlePrimitive,
  PopoverTrigger as PopoverTriggerPrimitive,
  type PopoverProps as PopoverPrimitiveProps,
} from "@ui-sdk/react/popover"

import {
  authorWins,
  bodyContainer,
  declareUiSdkLayerFirst,
} from "../lib/ui-sdk.js"
import { plainTriggerButton } from "../lib/trigger-button.js"
import { cn } from "../lib/utils.js"

declareUiSdkLayerFirst()

type Cls = { className?: string }

/** Base UI's sides, logical ones included. */
export type PopoverSide =
  | "top"
  | "bottom"
  | "left"
  | "right"
  | "inline-start"
  | "inline-end"

type PrimitiveSide = React.ComponentProps<typeof PopoverContentPrimitive>["side"]

/** Base UI named the logical sides `inline-start`/`inline-end`; UI SDK
    names them `start`/`end`. */
export function toSdkSide(side: PopoverSide | undefined): PrimitiveSide {
  if (side === "inline-start") return "start"
  if (side === "inline-end") return "end"
  return side
}

/** Base UI took a ref object for initial/final focus; UI SDK takes an element,
    a selector or a function. */
type FocusTarget<T> = T | React.RefObject<HTMLElement | null>
export function toSdkFocus<T>(target: FocusTarget<T> | undefined): T | undefined {
  if (target && typeof target === "object" && "current" in target) {
    const ref = target
    return (() => ref.current ?? undefined) as T
  }
  return target as T | undefined
}

export type PopoverProps = PopoverPrimitiveProps

function Popover({ container, ...props }: PopoverProps) {
  return (
    <PopoverPrimitive
      container={container === undefined ? bodyContainer() : container}
      {...props}
    />
  )
}

function PopoverTrigger({
  nativeButton: _n,
  render,
  ...props
}: Omit<React.ComponentProps<typeof PopoverTriggerPrimitive>, "children"> & {
  children?: React.ReactNode
  /** Accepted for Base UI compatibility and ignored. */
  nativeButton?: boolean
}) {
  return (
    <PopoverTriggerPrimitive
      {...props}
      render={authorWins(
        "button",
        { "data-slot": (props as { "data-slot"?: string })["data-slot"] },
        plainTriggerButton(render)
      )}
    />
  )
}

type ContentProps = React.ComponentProps<typeof PopoverContentPrimitive>

function PopoverContent({
  className,
  align = "center",
  alignOffset = 0,
  side = "bottom",
  sideOffset = 4,
  initialFocus,
  finalFocus,
  render,
  ...props
}: Omit<
  ContentProps,
  "className" | "side" | "initialFocus" | "finalFocus" | "children"
> &
  Cls & {
    side?: PopoverSide
    initialFocus?: FocusTarget<ContentProps["initialFocus"]>
    finalFocus?: FocusTarget<ContentProps["finalFocus"]>
    children?: React.ReactNode
    "data-slot"?: string
  }) {
  return (
    <PopoverContentPrimitive
      align={align}
      alignOffset={alignOffset}
      side={toSdkSide(side)}
      sideOffset={sideOffset}
      initialFocus={toSdkFocus(initialFocus)}
      finalFocus={toSdkFocus(finalFocus)}
      className={cn("ds-popover-content", className)}
      {...props}
      render={authorWins("div", { "data-slot": props["data-slot"] }, render)}
    />
  )
}

function PopoverHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="popover-header"
      className={cn("ds-popover-header", className)}
      {...props}
    />
  )
}

function PopoverTitle({
  className,
  ...props
}: Omit<React.ComponentProps<typeof PopoverTitlePrimitive>, "className"> &
  Cls) {
  return (
    <PopoverTitlePrimitive
      className={cn("ds-popover-title", className)}
      {...props}
    />
  )
}

function PopoverDescription({
  className,
  ...props
}: Omit<React.ComponentProps<typeof PopoverDescriptionPrimitive>, "className"> &
  Cls) {
  return (
    <PopoverDescriptionPrimitive
      className={cn("ds-popover-description", className)}
      {...props}
    />
  )
}

export {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
}
