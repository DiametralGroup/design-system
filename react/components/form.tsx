"use client"

// Owned here since ADR 0004: a native <form> rendered through UI SDK's
// renderElement rather than incoming's Base UI form. UI SDK ships no form
// part: its controls take part in a native form by `name`, and the agent
// bridge operates the controls and the submit Button inside it, not the
// form. Same export, same `.ds-form` class and `data-slot`, and `noValidate`
// on by default, as Base UI's form had.
import * as React from "react"
import { renderElement, type RenderProp } from "@ui-sdk/react/primitive"

import { cn } from "../lib/utils.js"

// DiametralGroup addition: the props type, named for callers.
export type FormProps = Omit<React.ComponentProps<"form">, "className"> & {
  className?: string
  /** Renders your own element, as UI SDK parts take it. */
  render?: RenderProp<Record<string, never>>
  /** Base UI's submit callback with the form's values as an object. When
      given, the native submit is prevented. */
  onFormSubmit?: (
    values: Record<string, FormDataEntryValue>,
    event: React.SubmitEvent<HTMLFormElement>
  ) => void
  /** Accepted for Base UI compatibility and ignored: Field here is plain
      markup, so Base UI's field-error wiring never reached it. */
  errors?: Record<string, string | string[]>
  /** Accepted for Base UI compatibility and ignored (see `errors`). */
  onClearErrors?: (errors: Record<string, string | string[]>) => void
  /** Accepted for Base UI compatibility and ignored (see `errors`). */
  validationMode?: "onSubmit" | "onBlur" | "onChange"
  "data-slot"?: string
}

function Form({
  className,
  render,
  onFormSubmit,
  onSubmit,
  errors: _errors,
  onClearErrors: _onClearErrors,
  validationMode: _validationMode,
  noValidate = true,
  "data-slot": dataSlot = "form",
  ...props
}: FormProps) {
  return renderElement(
    "form",
    {
      "data-slot": dataSlot,
      className: cn("ds-form", className),
      noValidate,
      onSubmit: (event: React.SubmitEvent<HTMLFormElement>) => {
        onSubmit?.(event)
        if (onFormSubmit && !event.defaultPrevented) {
          event.preventDefault()
          onFormSubmit(
            Object.fromEntries(new FormData(event.currentTarget)),
            event
          )
        }
      },
      ...props,
    },
    render,
    {}
  )
}

export { Form }
