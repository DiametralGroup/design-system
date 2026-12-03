"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// radio group, so the agent bridge can read and set it. Same exports, same
// `.ds-radio-group*` classes and `data-slot`s, same `data-checked`, same
// value/defaultValue/onValueChange props.
import * as React from "react"
import {
  Radio as RadioPrimitive,
  RadioGroup as RadioGroupPrimitive,
  RadioIndicator,
} from "@ui-sdk/react/radio"

import { authorWins, useWrappingLabel } from "../lib/ui-sdk.js"
import { cn } from "../lib/utils.js"

// DiametralGroup addition: the props types, named for callers.
export type RadioGroupProps = Omit<
  React.ComponentProps<typeof RadioGroupPrimitive>,
  "className"
> & {
  className?: string
  "data-slot"?: string
}

export type RadioGroupItemProps = Omit<
  React.ComponentProps<typeof RadioPrimitive>,
  "className" | "children"
> & {
  className?: string
  children?: React.ReactNode
  /** Accepted for Base UI compatibility and ignored: the root is a <button>. */
  nativeButton?: boolean
  "data-slot"?: string
}

function RadioGroup({
  className,
  name,
  render,
  "data-slot": dataSlot = "radio-group",
  ...props
}: RadioGroupProps) {
  // DiametralGroup addition: without a `name` the group submits nothing.
  // Default it to a generated id so a group works in a native form.
  const generatedName = React.useId()
  return (
    <RadioGroupPrimitive
      name={name ?? generatedName}
      className={cn("ds-radio-group w-full gap-3", className)}
      {...props}
      render={authorWins("div", { "data-slot": dataSlot }, render)}
    />
  )
}

function RadioGroupItem({
  className,
  nativeButton: _nativeButton,
  render,
  tabIndex,
  ref,
  "data-slot": dataSlot = "radio-group-item",
  ...props
}: RadioGroupItemProps) {
  const labelRef = useWrappingLabel<HTMLButtonElement>(props, ref)
  return (
    <RadioPrimitive
      ref={labelRef}
      className={cn("peer ds-radio-group-item", className)}
      {...props}
      render={authorWins("button", { "data-slot": dataSlot, tabIndex }, render)}
    >
      <RadioIndicator
        className="ds-radio-group-indicator"
        render={authorWins("span", { "data-slot": "radio-group-indicator" })}
      >
        <span className="ds-radio-group-dot" />
      </RadioIndicator>
    </RadioPrimitive>
  )
}

export { RadioGroup, RadioGroupItem }
