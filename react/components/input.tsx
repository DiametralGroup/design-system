"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// input, so the agent bridge can read and fill it. Same export, same
// `.ds-input` classes and `data-slot` (a caller's own slot still wins, as
// InputGroupInput and Editable rename it), same native props.
import * as React from "react"
import {
  Input as InputPrimitive,
  type InputController,
  type InputValueChangeReason,
} from "@ui-sdk/react/input"
import type { ChangeDetails } from "@ui-sdk/core"

import { authorWins } from "../lib/ui-sdk.js"
import { cn } from "../lib/utils.js"

type NativeValue = React.ComponentProps<"input">["value"]

// DiametralGroup addition: `number` applies the 0.x right-aligned numeric
// treatment (`.ds-input--number`); the props are exported by name.
type InputProps = Omit<React.ComponentProps<"input">, "value" | "defaultValue"> & {
  /** Right-aligned, fixed-width numeric field (`.ds-input--number`). */
  number?: boolean
  /** The value, for a controlled field. Numbers are written as text. */
  value?: NativeValue
  /** The value it starts with. A form reset returns here. */
  defaultValue?: NativeValue
  /** Called when the value changes, by typing, a reset, a controller or the
      agent bridge (`details.source === "agent"`). `details.cancel()` keeps
      the value as it was. Native `onChange` still fires for typing. */
  onValueChange?: (
    value: string,
    details: ChangeDetails<InputValueChangeReason>
  ) => void
  /** Reads and writes the field from anywhere (`createInputController()`). */
  controller?: InputController
  "data-slot"?: string
}

const text = (value: NativeValue) =>
  value === undefined || value === null ? undefined : String(value)

function Input({
  className,
  type,
  number,
  value,
  defaultValue,
  tabIndex,
  "data-slot": dataSlot = "input",
  ...props
}: InputProps) {
  return (
    <InputPrimitive
      type={type}
      value={text(value)}
      defaultValue={text(defaultValue)}
      className={cn(
        "ds-input border border-transparent border-b-input px-0",
        number && "ds-input--number",
        className
      )}
      {...props}
      render={authorWins("input", { "data-slot": dataSlot, tabIndex })}
    />
  )
}

export { Input }
export type { InputProps }
