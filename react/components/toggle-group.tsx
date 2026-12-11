"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// toggle group, so the agent bridge can read and set it. Same exports, same
// `.ds-toggle-group*` classes, `data-slot`s and `data-variant`/`data-size`/
// `data-spacing`/`data-orientation`, same value/multiple props.
import * as React from "react"
import { renderElement } from "@ui-sdk/react/primitive"
import {
  Toggle as TogglePrimitive,
  ToggleGroup as ToggleGroupPrimitive,
  type ToggleState,
} from "@ui-sdk/react/toggle"
import { type VariantProps } from "class-variance-authority"

import { authorWins } from "../lib/ui-sdk.js"
import { cn } from "../lib/utils.js"
import { toggleVariants, type ToggleProps } from "./toggle.js"

const ToggleGroupContext = React.createContext<
  VariantProps<typeof toggleVariants> & {
    spacing?: number
    orientation?: "horizontal" | "vertical"
  }
>({
  size: "default",
  variant: "default",
  spacing: 2,
  orientation: "horizontal",
})

// DiametralGroup addition: the props types, named for callers.
export type ToggleGroupProps = Omit<
  React.ComponentProps<typeof ToggleGroupPrimitive>,
  "className" | "orientation"
> &
  VariantProps<typeof toggleVariants> & {
    className?: string
    spacing?: number
    orientation?: "horizontal" | "vertical"
    /** Base UI's name for `loop`. */
    loopFocus?: boolean
  }

function ToggleGroup({
  className,
  variant,
  size,
  spacing = 2,
  orientation = "horizontal",
  loopFocus,
  loop,
  children,
  render,
  style,
  "data-slot": dataSlot = "toggle-group",
  ...props
}: ToggleGroupProps & { "data-slot"?: string }) {
  return (
    <ToggleGroupPrimitive
      data-variant={variant}
      data-size={size}
      data-spacing={spacing}
      orientation={orientation}
      loop={loop ?? loopFocus}
      style={{ "--gap": spacing, ...(style as object) } as React.CSSProperties}
      className={cn("ds-toggle-group", className)}
      {...props}
      render={authorWins("div", { "data-slot": dataSlot }, render)}
    >
      <ToggleGroupContext.Provider
        value={{ variant, size, spacing, orientation }}
      >
        {children as React.ReactNode}
      </ToggleGroupContext.Provider>
    </ToggleGroupPrimitive>
  )
}

export type ToggleGroupItemProps = ToggleProps

function ToggleGroupItem({
  className,
  children,
  variant = "default",
  size = "default",
  nativeButton: _nativeButton,
  render,
  ...props
}: ToggleGroupItemProps) {
  const context = React.useContext(ToggleGroupContext)

  return (
    <TogglePrimitive
      data-variant={context.variant || variant}
      data-size={context.size || size}
      data-spacing={context.spacing}
      className={cn(
        "ds-toggle-group-item",
        toggleVariants({
          variant: context.variant || variant,
          size: context.size || size,
        }),
        className
      )}
      {...props}
      // UI SDK keeps a disabled toggle in a group focusable with
      // aria-disabled; Base UI disabled it natively, which is what css/'s
      // `.ds-toggle:disabled` styles. Restore the native attribute.
      render={(partProps, state: ToggleState) =>
        renderElement(
          "button",
          {
            ...partProps,
            "data-slot": "toggle-group-item",
            disabled: state.disabled || undefined,
          },
          render,
          state
        )
      }
    >
      {children}
    </TogglePrimitive>
  )
}

export { ToggleGroup, ToggleGroupItem }
