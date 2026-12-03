"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// autocomplete, so the agent bridge can read and change it. Same exports, same
// `.ds-autocomplete-*` classes and `data-slot`s. Base UI's shapes are kept:
// `items` (strings, or `{ value, items }` groups) feeds a function child of
// AutocompleteList / AutocompleteCollection; `filter={null}` means no
// filtering (UI SDK's `false`) and `mode="both"`/`"inline"` turns on UI SDK's
// `inlineComplete`. The `data-empty` the CSS selects on the content and list
// is bridged from the AutocompleteEmpty part (see ../lib/list-bridge).
import * as React from "react"
import {
  Autocomplete as AutocompletePrimitive,
  AutocompleteClear as AutocompleteClearPrimitive,
  AutocompleteContent as AutocompleteContentPrimitive,
  AutocompleteEmpty as AutocompleteEmptyPrimitive,
  AutocompleteGroup as AutocompleteGroupPrimitive,
  AutocompleteGroupLabel as AutocompleteGroupLabelPrimitive,
  AutocompleteInput as AutocompleteInputPrimitive,
  AutocompleteItem as AutocompleteItemPrimitive,
  AutocompleteList as AutocompleteListPrimitive,
  AutocompleteSeparator as AutocompleteSeparatorPrimitive,
  AutocompleteStatus as AutocompleteStatusPrimitive,
} from "@ui-sdk/react/autocomplete"

import {
  bodyContainer,
  Collection,
  GroupItemsContext,
  mergeRefs,
  physicalSide,
  renderEach,
  useEmptyBridge,
  useEmptyReporter,
  useListEmpty,
  type BaseSide,
  type ListItems,
} from "../lib/list-bridge.js"
import { authorWins } from "../lib/ui-sdk.js"
import { cn } from "../lib/utils.js"
import { InputGroup, InputGroupAddon } from "./input-group.js"
import { XIcon } from "@phosphor-icons/react"

type PrimitiveProps = React.ComponentProps<typeof AutocompletePrimitive>

export type AutocompleteProps = Omit<PrimitiveProps, "items" | "filter"> & {
  /** What a function child of AutocompleteList maps over (Base UI). */
  items?: ListItems
  /** UI SDK's filter, or `null` (Base UI) for none. */
  filter?: PrimitiveProps["filter"] | null
  /** Base UI's inline completion: `"both"` and `"inline"` complete the text
      in the field (UI SDK's `inlineComplete`). */
  mode?: "list" | "both" | "inline" | "none"
}

const ItemsContext = React.createContext<ListItems | undefined>(undefined)

function Autocomplete({
  items,
  filter,
  mode,
  inlineComplete,
  ...props
}: AutocompleteProps) {
  return (
    <ItemsContext.Provider value={items}>
      <AutocompletePrimitive
        filter={filter === null || mode === "none" ? false : filter}
        inlineComplete={
          inlineComplete ?? (mode === "both" || mode === "inline" || undefined)
        }
        {...props}
      />
    </ItemsContext.Provider>
  )
}

// The classes and size the input group's ghost buttons wore under Base UI.
const groupButton =
  "group/button ds-button ds-button--ghost ds-button--tone-black ds-button--size-default ds-input-group-button"

function AutocompleteClear({
  className,
  render,
  "aria-label": ariaLabel = "Clear",
  ...props
}: React.ComponentProps<typeof AutocompleteClearPrimitive>) {
  return (
    <AutocompleteClearPrimitive
      data-size="icon-xs"
      // DiametralGroup addition: the icon-only clear button's accessible name.
      aria-label={ariaLabel}
      className={cn(groupButton, className as string)}
      {...props}
      render={authorWins(
        "button",
        { "data-slot": "autocomplete-clear" },
        render
      )}
    >
      <XIcon className="ds-autocomplete-clear-icon" />
    </AutocompleteClearPrimitive>
  )
}

function AutocompleteInput({
  className,
  children,
  disabled = false,
  showClear = false,
  id,
  render,
  ...props
}: React.ComponentProps<typeof AutocompleteInputPrimitive> & {
  showClear?: boolean
  disabled?: boolean
  children?: React.ReactNode
}) {
  return (
    <InputGroup className={cn("w-auto", className as string)}>
      <AutocompleteInputPrimitive
        className="ds-input border-transparent border-b-input px-0 ds-input-group-input border-0"
        {...props}
        render={authorWins(
          "input",
          {
            "data-slot": "input-group-control",
            id,
            disabled: disabled || undefined,
          },
          render
        )}
      />
      {showClear && (
        <InputGroupAddon align="inline-end">
          <AutocompleteClear disabled={disabled || undefined} />
        </InputGroupAddon>
      )}
      {children}
    </InputGroup>
  )
}

function AutocompleteContent({
  className,
  side = "bottom",
  sideOffset = 6,
  align = "start",
  alignOffset = 0,
  container,
  render,
  children,
  ...props
}: Omit<React.ComponentProps<typeof AutocompleteContentPrimitive>, "side"> & {
  /** `inline-start`/`inline-end` (Base UI) map to the reading direction. */
  side?: BaseSide
}) {
  const { dataEmpty, wrap } = useEmptyBridge()
  return wrap(
    <AutocompleteContentPrimitive
      side={physicalSide(side)}
      sideOffset={sideOffset}
      align={align}
      alignOffset={alignOffset}
      container={container ?? bodyContainer()}
      data-empty={dataEmpty}
      className={cn("ds-autocomplete-content", className as string)}
      {...props}
      render={authorWins(
        "div",
        { "data-slot": "autocomplete-content" },
        render
      )}
    >
      {children}
    </AutocompleteContentPrimitive>
  )
}

function AutocompleteList({
  className,
  children,
  render,
  ...props
}: Omit<React.ComponentProps<typeof AutocompleteListPrimitive>, "children"> & {
  /** Content, or a function of each item of the root's `items` (Base UI). */
  children?: React.ReactNode | ((item: any, index: number) => React.ReactNode)
}) {
  const items = React.useContext(ItemsContext)
  return (
    <AutocompleteListPrimitive
      data-empty={useListEmpty()}
      className={cn("ds-autocomplete-list", className as string)}
      {...props}
      render={authorWins("div", { "data-slot": "autocomplete-list" }, render)}
    >
      {typeof children === "function"
        ? renderEach(
            items,
            children as (item: unknown, index: number) => React.ReactNode
          )
        : children}
    </AutocompleteListPrimitive>
  )
}

function AutocompleteItem({
  className,
  ...props
}: React.ComponentProps<typeof AutocompleteItemPrimitive>) {
  return (
    <AutocompleteItemPrimitive
      data-slot="autocomplete-item"
      className={cn("ds-autocomplete-item", className as string)}
      {...props}
    />
  )
}

function AutocompleteGroup({
  className,
  items,
  ...props
}: React.ComponentProps<typeof AutocompleteGroupPrimitive> & {
  /** What a function child of AutocompleteCollection maps over (Base UI). */
  items?: ListItems
}) {
  return (
    <GroupItemsContext.Provider value={items}>
      <AutocompleteGroupPrimitive
        data-slot="autocomplete-group"
        className={className}
        {...props}
      />
    </GroupItemsContext.Provider>
  )
}

function AutocompleteLabel({
  className,
  render,
  ...props
}: React.ComponentProps<typeof AutocompleteGroupLabelPrimitive>) {
  return (
    <AutocompleteGroupLabelPrimitive
      className={cn("ds-autocomplete-label", className as string)}
      {...props}
      render={authorWins("div", { "data-slot": "autocomplete-label" }, render)}
    />
  )
}

/** Renders its group's `items` through a function child (Base UI). */
const AutocompleteCollection = Collection

function AutocompleteEmpty({
  className,
  ref,
  ...props
}: React.ComponentProps<typeof AutocompleteEmptyPrimitive>) {
  const observe = useEmptyReporter()
  return (
    <AutocompleteEmptyPrimitive
      data-slot="autocomplete-empty"
      className={cn("ds-autocomplete-empty", className as string)}
      {...props}
      ref={React.useMemo(() => mergeRefs(ref, observe), [ref, observe])}
    />
  )
}

function AutocompleteStatus({
  className,
  ...props
}: React.ComponentProps<typeof AutocompleteStatusPrimitive>) {
  return (
    <AutocompleteStatusPrimitive
      data-slot="autocomplete-status"
      className={cn("ds-autocomplete-status", className as string)}
      {...props}
    />
  )
}

function AutocompleteSeparator({
  className,
  ...props
}: React.ComponentProps<typeof AutocompleteSeparatorPrimitive>) {
  return (
    <AutocompleteSeparatorPrimitive
      data-slot="autocomplete-separator"
      className={cn("ds-autocomplete-separator", className as string)}
      {...props}
    />
  )
}

export {
  Autocomplete,
  AutocompleteInput,
  AutocompleteClear,
  AutocompleteContent,
  AutocompleteList,
  AutocompleteItem,
  AutocompleteGroup,
  AutocompleteLabel,
  AutocompleteCollection,
  AutocompleteEmpty,
  AutocompleteStatus,
  AutocompleteSeparator,
}
