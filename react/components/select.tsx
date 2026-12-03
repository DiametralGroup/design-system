"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// select, so the agent bridge can read and change it. Same exports, same
// `.ds-select-*` classes and `data-slot`s, same `data-open`/`data-closed`/
// `data-side`/`data-placeholder` the CSS selects. `items` (a value→label map
// or `{ value, label }[]`, as Base UI took it) becomes UI SDK's `itemToLabel`;
// a function child of SelectValue still receives the value.
import * as React from "react"
import {
  Select as SelectPrimitive,
  SelectContent as SelectContentPrimitive,
  SelectGroup as SelectGroupPrimitive,
  SelectGroupLabel as SelectGroupLabelPrimitive,
  SelectItem as SelectItemPrimitive,
  SelectItemIndicator as SelectItemIndicatorPrimitive,
  SelectSeparator as SelectSeparatorPrimitive,
  SelectTrigger as SelectTriggerPrimitive,
  SelectValue as SelectValuePrimitive,
  type SelectProps as SelectPrimitiveProps,
  type SelectValueState,
} from "@ui-sdk/react/select"

import { authorWins } from "../lib/ui-sdk.js"
import { cn } from "../lib/utils.js"
import { CaretDownIcon, CheckIcon } from "@phosphor-icons/react"

/** Base UI's `items`: a value→label map, or a list of `{ value, label }`. */
export type SelectItems =
  | Record<string, string>
  | ReadonlyArray<{ value: unknown; label: string }>

// UI SDK's options are a union (single / multiple); a plain Omit would
// flatten it and lose `onValueChange`'s contextual parameter type.
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never

export type SelectProps<
  T = string,
  Multiple extends boolean | undefined = false,
> = DistributiveOmit<SelectPrimitiveProps<T, Multiple>, "items"> & {
  /** Labels the closed trigger shows for each value. */
  items?: SelectItems
}

function labelsOf(items: SelectItems): (value: unknown) => string {
  const map = new Map<string, string>()
  if (Array.isArray(items)) {
    for (const item of items as ReadonlyArray<{ value: unknown; label: string }>)
      map.set(String(item.value), item.label)
  } else {
    for (const [value, label] of Object.entries(items)) map.set(value, label)
  }
  return (value) => map.get(String(value)) ?? String(value ?? "")
}

function Select<T = string, Multiple extends boolean | undefined = false>({
  items,
  itemToLabel,
  ...props
}: SelectProps<T, Multiple>) {
  const fromItems = React.useMemo(
    () => (items ? labelsOf(items) : undefined),
    [items]
  )
  return (
    <SelectPrimitive<T, Multiple>
      itemToLabel={itemToLabel ?? (fromItems as ((value: T) => string) | undefined)}
      {...(props as SelectPrimitiveProps<T, Multiple>)}
    />
  )
}

function SelectGroup({
  className,
  ...props
}: React.ComponentProps<typeof SelectGroupPrimitive>) {
  return (
    <SelectGroupPrimitive
      data-slot="select-group"
      className={cn("ds-select-group", className)}
      {...props}
    />
  )
}

type SelectValueProps = Omit<
  React.ComponentProps<typeof SelectValuePrimitive>,
  "children"
> & {
  /** Content, or a function of the selected value (Base UI's signature). */
  children?: React.ReactNode | ((value: any) => React.ReactNode)
}

function SelectValue({
  className,
  children,
  id,
  render,
  ...props
}: SelectValueProps) {
  return (
    <SelectValuePrimitive
      className={cn("ds-select-value", className)}
      {...props}
      render={authorWins("span", { "data-slot": "select-value", id }, render)}
    >
      {typeof children === "function"
        ? (state: SelectValueState) =>
            (children as (value: unknown) => React.ReactNode)(state.value)
        : children}
    </SelectValuePrimitive>
  )
}

function SelectTrigger({
  className,
  size = "default",
  children,
  id,
  render,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...props
}: Omit<React.ComponentProps<typeof SelectTriggerPrimitive>, "children"> & {
  children?: React.ReactNode
  size?: "sm" | "default"
  "data-slot"?: string
}) {
  // role="combobox" is not name-from-content, so the visible SelectValue text
  // wouldn't otherwise count as the trigger's accessible name.
  const valueId = React.useId()
  const labelledBy = ariaLabel || ariaLabelledBy ? ariaLabelledBy : valueId
  const { "data-slot": dataSlot = "select-trigger", ...rest } = props

  return (
    <SelectTriggerPrimitive
      data-size={size}
      aria-label={ariaLabel}
      aria-labelledby={labelledBy}
      className={cn("ds-select-trigger w-fit border px-0", className)}
      {...rest}
      render={authorWins("button", { "data-slot": dataSlot, id }, render)}
    >
      {React.Children.map(children, (child) =>
        React.isValidElement(child) && child.type === SelectValue
          ? React.cloneElement(child as React.ReactElement<{ id?: string }>, {
              id: valueId,
            })
          : child
      )}
      <CaretDownIcon className="ds-select-trigger-icon" aria-hidden />
    </SelectTriggerPrimitive>
  )
}

type Side = "top" | "bottom" | "left" | "right" | "inline-start" | "inline-end"

function SelectContent({
  className,
  children,
  side = "bottom",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  alignItemWithTrigger = true,
  render,
  ...props
}: Omit<React.ComponentProps<typeof SelectContentPrimitive>, "side"> & {
  /** `inline-start`/`inline-end` (Base UI) map to the reading direction. */
  side?: Side
}) {
  const rtl =
    typeof document !== "undefined" && document.documentElement.dir === "rtl"
  const physical =
    side === "inline-start"
      ? rtl
        ? "right"
        : "left"
      : side === "inline-end"
        ? rtl
          ? "left"
          : "right"
        : side
  return (
    <SelectContentPrimitive
      side={physical}
      sideOffset={sideOffset}
      align={align}
      alignOffset={alignOffset}
      alignItemWithTrigger={alignItemWithTrigger}
      data-align-trigger={alignItemWithTrigger}
      className={cn("ds-select-content", className)}
      {...props}
      render={authorWins("div", { "data-slot": "select-content" }, render)}
    >
      {children}
    </SelectContentPrimitive>
  )
}

function SelectLabel({
  className,
  render,
  ...props
}: React.ComponentProps<typeof SelectGroupLabelPrimitive>) {
  return (
    <SelectGroupLabelPrimitive
      className={cn("ds-select-label", className)}
      {...props}
      render={authorWins("div", { "data-slot": "select-label" }, render)}
    />
  )
}

function SelectItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof SelectItemPrimitive>) {
  return (
    <SelectItemPrimitive
      data-slot="select-item"
      className={cn("ds-select-item", className)}
      {...props}
    >
      <span className="ds-select-item-text">
        {children as React.ReactNode}
      </span>
      <SelectItemIndicatorPrimitive className="ds-select-item-indicator">
        <CheckIcon className="ds-select-item-indicator-icon" />
      </SelectItemIndicatorPrimitive>
    </SelectItemPrimitive>
  )
}

function SelectSeparator({
  className,
  ...props
}: React.ComponentProps<typeof SelectSeparatorPrimitive>) {
  return (
    <SelectSeparatorPrimitive
      data-slot="select-separator"
      className={cn("ds-select-separator", className)}
      {...props}
    />
  )
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
}
