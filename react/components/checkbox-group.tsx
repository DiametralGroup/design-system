"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// checkbox group, so the agent bridge sees the group and its checkboxes. Same
// export, same `.ds-checkbox-group` classes and `data-slot`, same
// `value`/`defaultValue`/`onValueChange`/`allValues` props.
import type { ComponentProps } from "react"
import { CheckboxGroup as CheckboxGroupPrimitive } from "@ui-sdk/react/checkbox"

import { authorWins } from "../lib/ui-sdk.js"
import { cn } from "../lib/utils.js"

/* DiametralGroup addition: `orientation`, which lays the group out as a
   wrapping row by deduping incoming's literal `flex-col gap-3` through `cn`. */
export type CheckboxGroupProps = Omit<
  ComponentProps<typeof CheckboxGroupPrimitive>,
  "className"
> & {
  className?: string
  orientation?: "vertical" | "horizontal"
  "data-slot"?: string
}

function CheckboxGroup({
  className,
  orientation,
  render,
  "data-slot": dataSlot = "checkbox-group",
  ...props
}: CheckboxGroupProps) {
  return (
    <CheckboxGroupPrimitive
      className={cn(
        "ds-checkbox-group flex-col gap-3",
        orientation === "horizontal" && "flex-row flex-wrap gap-x-6",
        className
      )}
      {...props}
      render={authorWins("div", { "data-slot": dataSlot }, render)}
    />
  )
}

export { CheckboxGroup }
