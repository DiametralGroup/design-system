"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// button, so the agent bridge can read and press it. Same export, same
// `.ds-button` classes and `data-slot`, same variants and props.
import * as React from "react"
import {
  Button as ButtonPrimitive,
  type ButtonActionDetails,
} from "@ui-sdk/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { authorWins } from "../lib/ui-sdk.js"
import { cn } from "../lib/utils.js"

const buttonVariants = cva("group/button ds-button", {
  variants: {
    variant: {
      default: "ds-button--default",
      // DiametralGroup addition: 0.x's `primary` (same rule as `default`).
      primary: "ds-button--primary",
      outline: "ds-button--outline",
      secondary: "ds-button--secondary",
      ghost: "ds-button--ghost",
      destructive: "ds-button--destructive",
      // DiametralGroup addition: 0.x's bordered `danger`.
      danger: "ds-button--danger",
      /* --primary is darkened for AA on light surfaces (globals.css); that
         same darkened value drops bare text on dark's near-black --ds-bg
         below 4.5:1 (4.01:1), so dark keeps the original, lighter
         --ds-red-brand, which already cleared 5.13:1 there. */
      link: "ds-button--link",
    },
    /* Palette axis. Sets the fill (--btn) and its contrast pair (--btn-fg);
       the variants above compose off those two vars, so a tone works across
       solid / outline / ghost without a compound-variant matrix. */
    tone: {
      black: "ds-button--tone-black",
      red: "ds-button--tone-red",
      brown: "ds-button--tone-brown",
      khaki: "ds-button--tone-khaki",
      beige: "ds-button--tone-beige",
      green: "ds-button--tone-green",
      blue: "ds-button--tone-blue",
      yellow: "ds-button--tone-yellow",
    },
    size: {
      default: "ds-button--size-default",
      xs: "ds-button--size-xs",
      sm: "ds-button--size-sm",
      lg: "ds-button--size-lg",
      icon: "ds-button--size-icon",
      "icon-xs": "ds-button--size-icon-xs",
      "icon-sm": "ds-button--size-icon-sm",
      "icon-lg": "ds-button--size-icon-lg",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "default",
    tone: "black",
  },
})

/* DiametralGroup additions: the exported `ButtonVariant`/`ButtonTone`/
   `ButtonSize`/`ButtonProps` types, the `primary`/`danger` variants above, the
   0.x `loading` and `block` props (legacy `.ds-button--loading` /
   `.ds-button--block` in button-extras.css), and ref forwarding (IconButton and
   CalendarDayButton pass a ref; React 18 needs forwardRef for it). */
export type ButtonVariant = NonNullable<
  VariantProps<typeof buttonVariants>["variant"]
>
export type ButtonTone = NonNullable<VariantProps<typeof buttonVariants>["tone"]>
export type ButtonSize = NonNullable<VariantProps<typeof buttonVariants>["size"]>

type PrimitiveProps = Omit<
  React.ComponentProps<typeof ButtonPrimitive>,
  "className" | "children" | "onClick"
>

export interface ButtonProps
  extends PrimitiveProps,
    VariantProps<typeof buttonVariants> {
  className?: string
  children?: React.ReactNode
  /** Runs on press. Return a Promise to keep the button pending until it
      settles. `details.source` is `"agent"` when the agent bridge pressed it;
      it is optional so plain `MouseEventHandler`s and direct calls still fit. */
  onClick?: (
    event: React.MouseEvent<HTMLButtonElement>,
    details?: ButtonActionDetails
  ) => unknown
  /** Accepted for Base UI compatibility and ignored: UI SDK's Button detects
      a non-button `render` element itself. */
  nativeButton?: boolean
  /** Shows a spinner in place of the label and disables the button. */
  loading?: boolean
  /** Full-width. */
  block?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className,
    variant = "default",
    size = "default",
    tone = "black",
    loading,
    block,
    disabled,
    nativeButton: _nativeButton,
    onClick,
    render,
    tabIndex,
    "data-slot": dataSlot = "button",
    ...props
  }: ButtonProps & { "data-slot"?: string },
  ref
) {
  return (
    <ButtonPrimitive
      ref={ref}
      className={cn(
        buttonVariants({ variant, size, tone, className }),
        loading && "ds-button--loading",
        block && "ds-button--block"
      )}
      disabled={disabled || loading || undefined}
      aria-busy={loading || undefined}
      onClick={
        onClick as React.ComponentProps<typeof ButtonPrimitive>["onClick"]
      }
      {...props}
      render={authorWins("button", { "data-slot": dataSlot, tabIndex }, render)}
    />
  )
})

export { Button, buttonVariants }
