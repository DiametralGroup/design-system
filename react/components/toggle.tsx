"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// toggle, so the agent bridge can read and press it. Same export, same
// `.ds-toggle` classes and variants, same `data-slot`, same `aria-pressed`
// and pressed/defaultPressed/onPressedChange props.
import * as React from "react"
import { Toggle as TogglePrimitive } from "@ui-sdk/react/toggle"
import { cva, type VariantProps } from "class-variance-authority"

import { authorWins } from "../lib/ui-sdk.js"
import { cn } from "../lib/utils.js"

const toggleVariants = cva("group/toggle ds-toggle", {
  variants: {
    variant: {
      default: "ds-toggle--default",
      outline: "ds-toggle--outline",
    },
    size: {
      default: "ds-toggle--size-default",
      sm: "ds-toggle--size-sm",
      lg: "ds-toggle--size-lg",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "default",
  },
})

// DiametralGroup addition: the props type, named for callers.
export type ToggleProps = Omit<
  React.ComponentProps<typeof TogglePrimitive>,
  "className"
> &
  VariantProps<typeof toggleVariants> & {
    className?: string
    /** Accepted for Base UI compatibility and ignored: the root is a <button>. */
    nativeButton?: boolean
    "data-slot"?: string
  }

function Toggle({
  className,
  variant = "default",
  size = "default",
  nativeButton: _nativeButton,
  render,
  tabIndex,
  "data-slot": dataSlot = "toggle",
  ...props
}: ToggleProps) {
  return (
    <TogglePrimitive
      className={cn(toggleVariants({ variant, size, className }))}
      {...props}
      render={authorWins("button", { "data-slot": dataSlot, tabIndex }, render)}
    />
  )
}

// DiametralGroup addition: the axis unions, named for callers.
export type ToggleVariant = NonNullable<
  VariantProps<typeof toggleVariants>["variant"]
>
export type ToggleSize = NonNullable<VariantProps<typeof toggleVariants>["size"]>

export { Toggle, toggleVariants }
