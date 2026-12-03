"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// combobox, so the agent bridge can read and change it. Same exports, same
// `.ds-combobox-*` classes and `data-slot`s. Base UI's shapes are kept:
// `items` (strings, `{ value, label }` objects, or `{ value, items }` groups)
// feeds a function child of ComboboxList / ComboboxCollection and the labels
// the closed input shows; ComboboxValue's function child still receives the
// value; a ComboboxChip rendered from it gets its value by position. UI SDK's
// content has no empty state, so the `data-empty` the CSS selects on
// `.ds-combobox-content` and `.ds-combobox-list` is bridged from the
// ComboboxEmpty part's own `data-empty`.
import * as React from "react"
import {
  Combobox as ComboboxPrimitive,
  ComboboxChip as ComboboxChipPrimitive,
  ComboboxChipRemove as ComboboxChipRemovePrimitive,
  ComboboxChips as ComboboxChipsPrimitive,
  ComboboxClear as ComboboxClearPrimitive,
  ComboboxContent as ComboboxContentPrimitive,
  ComboboxEmpty as ComboboxEmptyPrimitive,
  ComboboxGroup as ComboboxGroupPrimitive,
  ComboboxGroupLabel as ComboboxGroupLabelPrimitive,
  ComboboxInput as ComboboxInputPrimitive,
  ComboboxItem as ComboboxItemPrimitive,
  ComboboxItemIndicator as ComboboxItemIndicatorPrimitive,
  ComboboxList as ComboboxListPrimitive,
  ComboboxSeparator as ComboboxSeparatorPrimitive,
  ComboboxTrigger as ComboboxTriggerPrimitive,
  ComboboxValue as ComboboxValuePrimitive,
  type ComboboxProps as ComboboxPrimitiveProps,
  type ComboboxValueState,
} from "@ui-sdk/react/combobox"

import { authorWins } from "../lib/ui-sdk.js"
import { cn } from "../lib/utils.js"
import { buttonVariants } from "./button.js"
import { InputGroup, InputGroupAddon } from "./input-group.js"
import { CaretDownIcon, XIcon, CheckIcon } from "@phosphor-icons/react"

// UI SDK's options are a union (single / multiple); a plain Omit would
// flatten it and lose `onValueChange`'s contextual parameter type.
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never

/** The collection, as Base UI took it: strings, `{ value, label }` objects,
    or groups of either as `{ value, items }`. */
export type ComboboxItems = ReadonlyArray<unknown>

export type ComboboxProps<
  T = any,
  Multiple extends boolean | undefined = false,
> = DistributiveOmit<ComboboxPrimitiveProps<T, Multiple>, "items"> & {
  /** What a function child of ComboboxList maps over, and where the closed
      input finds each value's label. */
  items?: ComboboxItems
}

type Labelled = { value?: unknown; label?: unknown; items?: unknown }

const isObject = (value: unknown): value is Labelled =>
  typeof value === "object" && value !== null

const keyOf = (value: unknown) =>
  isObject(value)
    ? String(value.value ?? (value as { id?: unknown }).id ?? "")
    : String(value ?? "")

function labelsOf(items: ComboboxItems | undefined) {
  const map = new Map<string, string>()
  const walk = (list: ReadonlyArray<unknown>) => {
    for (const item of list) {
      if (isObject(item) && Array.isArray(item.items)) walk(item.items)
      else if (isObject(item) && typeof item.label === "string")
        map.set(keyOf(item), item.label)
    }
  }
  if (items) walk(items)
  return (value: unknown): string | undefined =>
    isObject(value) && typeof value.label === "string"
      ? value.label
      : map.get(keyOf(value))
}

type Shared = { items?: ComboboxItems; labelOf: (value: unknown) => string | undefined }

const ItemsContext = React.createContext<Shared>({ labelOf: () => undefined })
const GroupItemsContext = React.createContext<ComboboxItems | undefined>(
  undefined
)

function Combobox<T = any, Multiple extends boolean | undefined = false>({
  items,
  itemToLabel,
  ...props
}: ComboboxProps<T, Multiple>) {
  const labelOf = React.useMemo(() => labelsOf(items), [items])
  const shared = React.useMemo(() => ({ items, labelOf }), [items, labelOf])
  return (
    <ItemsContext.Provider value={shared}>
      <ComboboxPrimitive<T, Multiple>
        itemToLabel={
          itemToLabel ?? ((value: T) => labelOf(value) ?? String(value ?? ""))
        }
        {...(props as ComboboxPrimitiveProps<T, Multiple>)}
      />
    </ItemsContext.Provider>
  )
}

type ValueProps = Omit<
  React.ComponentProps<typeof ComboboxValuePrimitive>,
  "children"
> & {
  /** Content, or a function of the selected value (Base UI's signature). */
  children?: React.ReactNode | ((value: any) => React.ReactNode)
}

function ComboboxValue({ children, ...props }: ValueProps) {
  if (typeof children !== "function")
    return <ComboboxValuePrimitive {...props}>{children}</ComboboxValuePrimitive>
  const render = children as (value: unknown) => React.ReactNode
  return (
    <ComboboxValuePrimitive {...props}>
      {(state: ComboboxValueState) => {
        const out = render(state.value)
        // Base UI's chips knew their value from the iteration; UI SDK's take
        // it as a prop. A chip rendered per value without one gets it here.
        const values = Array.isArray(state.value) ? state.value : null
        if (!values || !Array.isArray(out)) return out
        return out.map((child, index) =>
          React.isValidElement(child) &&
          child.type === ComboboxChip &&
          (child.props as { value?: unknown }).value === undefined
            ? React.cloneElement(child as React.ReactElement<ChipProps>, {
                value: values[index],
              })
            : child
        )
      }}
    </ComboboxValuePrimitive>
  )
}

// The classes and size the input group's ghost buttons wore under Base UI.
const groupButton =
  "group/button ds-button ds-button--ghost ds-button--tone-black ds-button--size-default ds-input-group-button"

function ComboboxTrigger({
  className,
  children,
  render,
  "aria-label": ariaLabel = "Toggle options",
  "data-slot": dataSlot = "combobox-trigger",
  ...props
}: React.ComponentProps<typeof ComboboxTriggerPrimitive> & {
  "data-slot"?: string
}) {
  return (
    <ComboboxTriggerPrimitive
      aria-label={ariaLabel}
      className={cn("ds-combobox-trigger", className as string)}
      {...props}
      render={authorWins("button", { "data-slot": dataSlot }, render)}
    >
      {children as React.ReactNode}
      <CaretDownIcon className="ds-combobox-trigger-icon" />
    </ComboboxTriggerPrimitive>
  )
}

function ComboboxClear({
  className,
  render,
  "aria-label": ariaLabel = "Clear",
  ...props
}: React.ComponentProps<typeof ComboboxClearPrimitive>) {
  return (
    <ComboboxClearPrimitive
      data-size="icon-xs"
      aria-label={ariaLabel}
      className={cn(groupButton, className as string)}
      {...props}
      render={authorWins(
        "button",
        { "data-slot": "combobox-clear", tabIndex: -1 },
        render
      )}
    >
      <XIcon className="ds-combobox-clear-icon" />
    </ComboboxClearPrimitive>
  )
}

type InputProps = React.ComponentProps<typeof ComboboxInputPrimitive> & {
  showTrigger?: boolean
  showClear?: boolean
  disabled?: boolean
}

function ComboboxInput({
  className,
  children,
  disabled = false,
  showTrigger = true,
  showClear = false,
  id,
  render,
  ...props
}: InputProps & { children?: React.ReactNode }) {
  return (
    <InputGroup className={cn("w-auto", className as string)}>
      <ComboboxInputPrimitive
        className="ds-input border-transparent border-b-input px-0 ds-input-group-input border-0"
        {...props}
        render={authorWins(
          "input",
          { "data-slot": "input-group-control", id, disabled: disabled || undefined },
          render
        )}
      />
      <InputGroupAddon align="inline-end">
        {showTrigger && (
          <ComboboxTrigger
            data-slot="input-group-button"
            data-size="icon-xs"
            className={cn(groupButton, "ds-combobox-input-trigger")}
            disabled={disabled || undefined}
          />
        )}
        {showClear && <ComboboxClear disabled={disabled || undefined} />}
      </InputGroupAddon>
      {children}
    </InputGroup>
  )
}

/** Reports the empty part's `data-empty` up to the content and list. */
const EmptyContext = React.createContext<(empty: boolean) => void>(() => {})

type Side = "top" | "bottom" | "left" | "right" | "inline-start" | "inline-end"

type ContentProps = Omit<
  React.ComponentProps<typeof ComboboxContentPrimitive>,
  "side" | "anchor"
> & {
  /** `inline-start`/`inline-end` (Base UI) map to the reading direction. */
  side?: Side
  /** An element, a ref to one (Base UI's `useComboboxAnchor`), or a point. */
  anchor?:
    | React.ComponentProps<typeof ComboboxContentPrimitive>["anchor"]
    | React.RefObject<HTMLElement | null>
}

const EmptyStateContext = React.createContext(false)

function ComboboxContent({
  className,
  side = "bottom",
  sideOffset = 6,
  align = "start",
  alignOffset = 0,
  anchor,
  children,
  render,
  "data-slot": dataSlot = "combobox-content",
  container,
  ...props
}: ContentProps & { "data-slot"?: string }) {
  const [empty, setEmpty] = React.useState(false)
  // Base UI portaled the popup to <body>; UI SDK renders it in place (in the
  // top layer), where a parent's rules, like a Field's `> * { width: 100% }`,
  // would reach it. Keep it out of them.
  const into =
    container ?? (typeof document !== "undefined" ? document.body : undefined)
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
  const isRef = !!anchor && typeof anchor === "object" && "current" in anchor
  const resolved = React.useMemo(
    () =>
      isRef
        ? {
            getBoundingClientRect: () =>
              (anchor as React.RefObject<HTMLElement | null>).current?.getBoundingClientRect() ??
              new DOMRect(),
          }
        : (anchor as React.ComponentProps<typeof ComboboxContentPrimitive>["anchor"]),
    [anchor, isRef]
  )
  return (
    <EmptyContext.Provider value={setEmpty}>
      <EmptyStateContext.Provider value={empty}>
        <ComboboxContentPrimitive
          side={physical}
          sideOffset={sideOffset}
          align={align}
          alignOffset={alignOffset}
          anchor={resolved}
          container={into}
          data-chips={!!anchor}
          data-empty={empty ? "" : undefined}
          className={cn("ds-combobox-content", className as string)}
          {...props}
          render={authorWins("div", { "data-slot": dataSlot }, render)}
        >
          {children}
        </ComboboxContentPrimitive>
      </EmptyStateContext.Provider>
    </EmptyContext.Provider>
  )
}

type ListProps = Omit<
  React.ComponentProps<typeof ComboboxListPrimitive>,
  "children"
> & {
  /** Content, or a function of each item of the root's `items` (Base UI). */
  children?: React.ReactNode | ((item: any, index: number) => React.ReactNode)
}

function ComboboxList({ className, children, render, ...props }: ListProps) {
  const { items } = React.useContext(ItemsContext)
  const empty = React.useContext(EmptyStateContext)
  return (
    <ComboboxListPrimitive
      data-empty={empty ? "" : undefined}
      className={cn("ds-combobox-list", className as string)}
      {...props}
      render={authorWins("div", { "data-slot": "combobox-list" }, render)}
    >
      {typeof children === "function"
        ? (items ?? []).map((item, index) => (
            <React.Fragment key={keyOf(item) || index}>
              {(children as (item: unknown, index: number) => React.ReactNode)(
                item,
                index
              )}
            </React.Fragment>
          ))
        : children}
    </ComboboxListPrimitive>
  )
}

function ComboboxItem({
  className,
  children,
  label,
  value,
  ...props
}: React.ComponentProps<typeof ComboboxItemPrimitive>) {
  const { labelOf } = React.useContext(ItemsContext)
  return (
    <ComboboxItemPrimitive
      data-slot="combobox-item"
      className={cn("ds-combobox-item", className as string)}
      value={value}
      label={label ?? labelOf(value)}
      {...props}
    >
      {children as React.ReactNode}
      <ComboboxItemIndicatorPrimitive className="ds-combobox-item-indicator">
        <CheckIcon />
      </ComboboxItemIndicatorPrimitive>
    </ComboboxItemPrimitive>
  )
}

function ComboboxGroup({
  className,
  items,
  ...props
}: React.ComponentProps<typeof ComboboxGroupPrimitive> & {
  /** What a function child of ComboboxCollection maps over (Base UI). */
  items?: ComboboxItems
}) {
  return (
    <GroupItemsContext.Provider value={items}>
      <ComboboxGroupPrimitive
        data-slot="combobox-group"
        className={className}
        {...props}
      />
    </GroupItemsContext.Provider>
  )
}

function ComboboxLabel({
  className,
  render,
  ...props
}: React.ComponentProps<typeof ComboboxGroupLabelPrimitive>) {
  return (
    <ComboboxGroupLabelPrimitive
      className={cn("ds-combobox-label", className as string)}
      {...props}
      render={authorWins("div", { "data-slot": "combobox-label" }, render)}
    />
  )
}

/** Renders its group's `items` through a function child (Base UI). */
function ComboboxCollection({
  children,
}: {
  children: (item: any, index: number) => React.ReactNode
}) {
  const items = React.useContext(GroupItemsContext) ?? []
  return (
    <>
      {items.map((item, index) => (
        <React.Fragment key={keyOf(item) || index}>
          {children(item, index)}
        </React.Fragment>
      ))}
    </>
  )
}

function ComboboxEmpty({
  className,
  ref,
  ...props
}: React.ComponentProps<typeof ComboboxEmptyPrimitive>) {
  const report = React.useContext(EmptyContext)
  const observe = React.useCallback(
    (el: HTMLDivElement | null) => {
      if (!el) return
      const sync = () => report(el.hasAttribute("data-empty"))
      sync()
      const observer = new MutationObserver(sync)
      observer.observe(el, { attributeFilter: ["data-empty"] })
      return () => {
        observer.disconnect()
        report(false)
      }
    },
    [report]
  )
  return (
    <ComboboxEmptyPrimitive
      data-slot="combobox-empty"
      className={cn("ds-combobox-empty", className as string)}
      {...props}
      ref={mergeRefs(ref, observe)}
    />
  )
}

function mergeRefs<T>(
  ...refs: Array<React.Ref<T> | ((el: T | null) => void | (() => void)) | undefined>
) {
  return (el: T | null) => {
    const cleanups: Array<() => void> = []
    for (const ref of refs) {
      if (typeof ref === "function") {
        const cleanup = ref(el)
        if (typeof cleanup === "function") cleanups.push(cleanup)
      } else if (ref) (ref as React.RefObject<T | null>).current = el
    }
    return () => {
      for (const cleanup of cleanups) cleanup()
      for (const ref of refs)
        if (ref && typeof ref !== "function")
          (ref as React.RefObject<T | null>).current = null
    }
  }
}

function ComboboxSeparator({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxSeparatorPrimitive>) {
  return (
    <ComboboxSeparatorPrimitive
      data-slot="combobox-separator"
      className={cn("ds-combobox-separator", className as string)}
      {...props}
    />
  )
}

function ComboboxChips({
  className,
  render,
  ...props
}: React.ComponentProps<typeof ComboboxChipsPrimitive>) {
  return (
    <ComboboxChipsPrimitive
      className={cn("ds-combobox-chips", className as string)}
      {...props}
      render={authorWins(
        "div",
        { "data-slot": (props as { "data-slot"?: string })["data-slot"] ?? "combobox-chips" },
        render
      )}
    />
  )
}

type ChipProps = Omit<
  React.ComponentProps<typeof ComboboxChipPrimitive>,
  "value"
> & {
  /** The selected value it stands for. Inside ComboboxValue's function child
      it can be left out: the chip takes the value at its position. */
  value?: unknown
  showRemove?: boolean
}

function ComboboxChip({
  className,
  children,
  value,
  showRemove = true,
  ...props
}: ChipProps) {
  const fallback = typeof children === "string" ? children : undefined
  return (
    <ComboboxChipPrimitive
      data-slot="combobox-chip"
      className={cn("ds-combobox-chip", className as string)}
      value={value ?? fallback}
      {...props}
    >
      {children as React.ReactNode}
      {showRemove && (
        <ComboboxChipRemovePrimitive
          className={cn(
            buttonVariants({ variant: "ghost", size: "icon-xs" }),
            "ds-combobox-chip-remove"
          )}
          aria-label={
            typeof children === "string" ? `Remove ${children}` : "Remove"
          }
          render={authorWins("button", {
            "data-slot": "combobox-chip-remove",
            tabIndex: -1,
          })}
        >
          <XIcon className="ds-combobox-chip-remove-icon" />
        </ComboboxChipRemovePrimitive>
      )}
    </ComboboxChipPrimitive>
  )
}

function ComboboxChipsInput({
  className,
  render,
  ...props
}: React.ComponentProps<typeof ComboboxInputPrimitive>) {
  return (
    <ComboboxInputPrimitive
      className={cn("ds-combobox-chip-input", className as string)}
      {...props}
      render={authorWins("input", { "data-slot": "combobox-chip-input" }, render)}
    />
  )
}

function useComboboxAnchor() {
  return React.useRef<HTMLDivElement | null>(null)
}

export {
  Combobox,
  ComboboxInput,
  ComboboxContent,
  ComboboxList,
  ComboboxItem,
  ComboboxGroup,
  ComboboxLabel,
  ComboboxCollection,
  ComboboxEmpty,
  ComboboxSeparator,
  ComboboxChips,
  ComboboxChip,
  ComboboxChipsInput,
  ComboboxTrigger,
  ComboboxValue,
  useComboboxAnchor,
}
