"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// checkbox, so the agent bridge can read and check it. Same export, same
// `.ds-checkbox` classes and `data-slot`s, same `data-checked`/
// `data-unchecked`/`data-indeterminate`, same `checked` + `indeterminate`
// props (UI SDK folds the two into one `CheckedState`; mapped below).
import type { ComponentProps, ReactNode } from "react"
import {
  Checkbox as CheckboxPrimitive,
  CheckboxIndicator,
  type CheckboxCheckedChangeReason,
} from "@ui-sdk/react/checkbox"
import type { ChangeDetails } from "@ui-sdk/core"
import { CheckIcon } from "@phosphor-icons/react"

import { authorWins, useWrappingLabel } from "../lib/ui-sdk.js"
import { cn } from "../lib/utils.js"

type PrimitiveProps = Omit<
  ComponentProps<typeof CheckboxPrimitive>,
  "className" | "children" | "checked" | "defaultChecked" | "onCheckedChange"
>

// DiametralGroup addition: the props type, named for callers.
export type CheckboxProps = PrimitiveProps & {
  className?: string
  children?: ReactNode
  /** Whether it's checked. Pass it to control the checkbox. */
  checked?: boolean
  /** Whether it's checked at first, when uncontrolled. */
  defaultChecked?: boolean
  /** Shows the mixed state, as Base UI's prop did. While true it wins over
      `checked`; a press reports `true`. */
  indeterminate?: boolean
  /** Runs when a person, a form reset or the agent bridge
      (`details.source === "agent"`) wants to change it. `details.cancel()`
      stops it. The mixed state reports as `false`. */
  onCheckedChange?: (
    checked: boolean,
    details: ChangeDetails<CheckboxCheckedChangeReason>
  ) => void
  /** Accepted for Base UI compatibility and ignored: the root is a <button>. */
  nativeButton?: boolean
  "data-slot"?: string
}

function Checkbox({
  className,
  checked,
  defaultChecked,
  indeterminate,
  onCheckedChange,
  nativeButton: _nativeButton,
  render,
  tabIndex,
  ref,
  "data-slot": dataSlot = "checkbox",
  ...props
}: CheckboxProps) {
  const labelRef = useWrappingLabel<HTMLButtonElement>(props, ref)
  return (
    <CheckboxPrimitive
      ref={labelRef}
      className={cn("peer ds-checkbox", className)}
      checked={indeterminate ? "indeterminate" : checked}
      defaultChecked={defaultChecked}
      onCheckedChange={
        onCheckedChange &&
        ((next, details) => onCheckedChange(next === true, details))
      }
      {...props}
      render={authorWins("button", { "data-slot": dataSlot, tabIndex }, render)}
    >
      <CheckboxIndicator
        data-slot="checkbox-indicator"
        className="ds-checkbox-indicator"
      >
        <CheckIcon />
      </CheckboxIndicator>
    </CheckboxPrimitive>
  )
}

export { Checkbox }
