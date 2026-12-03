"use client"

// Owned here since ADR 0004: built on UI SDK's Textarea rather than a bare
// <textarea>, so the agent bridge can read and fill it. Same export, same
// `.ds-textarea` classes and `data-slot` (a caller's own slot still wins, as
// InputGroupTextarea renames it), same native props and `rows` floor.
import * as React from "react"
import {
  Textarea as TextareaPrimitive,
  type InputController,
  type InputValueChangeReason,
} from "@ui-sdk/react/textarea"
import type { ChangeDetails } from "@ui-sdk/core"

import { authorWins } from "../lib/ui-sdk.js"
import { cn } from "../lib/utils.js"

type NativeValue = React.ComponentProps<"textarea">["value"]

// DiametralGroup addition: the props type, named for callers.
export type TextareaProps = Omit<
  React.ComponentProps<"textarea">,
  "value" | "defaultValue"
> & {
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

// DiametralGroup addition: forwardRef, kept so existing ref callers type-check.
const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(
    {
      className,
      rows,
      style,
      value,
      defaultValue,
      tabIndex,
      onSubmit,
      "data-slot": dataSlot = "textarea",
      ...props
    },
    ref
  ) {
    return (
      <TextareaPrimitive
        ref={ref}
        rows={rows}
        value={text(value)}
        defaultValue={text(defaultValue)}
        // field-sizing-content makes the browser ignore `rows`, so re-create it as a
        // floor: `rows` line boxes plus --textarea-chrome (this element's own vertical
        // padding + border, which border-box min-height has to account for).
        style={
          rows
            ? {
                minHeight: `calc(${rows} * 1lh + var(--textarea-chrome))`,
                ...style,
              }
            : style
        }
        className={cn(
          "ds-textarea border border-transparent border-b-input py-3 [--textarea-chrome:calc(1.5rem+2px)]",
          className
        )}
        {...props}
        // UI SDK's own `onSubmit` is a submit-shortcut callback; a caller's
        // native form-event `onSubmit` goes on the element as before.
        render={authorWins("textarea", {
          "data-slot": dataSlot,
          tabIndex,
          onSubmit,
        })}
      />
    )
  }
)

export { Textarea }
