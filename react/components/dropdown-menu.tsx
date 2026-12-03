"use client"

// Owned here since ADR 0004: built on UI SDK's menu rather than incoming's
// Base UI menu, so the agent bridge can read it. Same exports, same
// `.ds-dropdown-menu-*` classes and `data-slot`s, same `data-open`/
// `data-closed`/`data-side`/`data-disabled`/`data-popup-open`. UI SDK has no
// Positioner or Portal part: the content positions itself in the top layer
// (the `.ds-dropdown-menu-positioner` wrapper is gone; it only carried a
// z-index) and renders into <body> (`container`) where Base UI's portal put
// it. `data-side` names the physical side it landed on (`right`, not
// `inline-end`); the stylesheet slides the same way for both.
//
// Base UI fired an item's `onClick` for Enter and Space too; UI SDK activates
// an item without a click, through `onSelect`. `onClick` is routed through
// `onSelect` here so it fires once for a pointer, a key or the agent.
import * as React from "react"
import {
  Menu as MenuPrimitive,
  MenuCheckboxItem as MenuCheckboxItemPrimitive,
  MenuContent as MenuContentPrimitive,
  MenuGroup as MenuGroupPrimitive,
  MenuGroupLabel as MenuGroupLabelPrimitive,
  MenuItem as MenuItemPrimitive,
  MenuItemIndicator as MenuItemIndicatorPrimitive,
  MenuRadioGroup as MenuRadioGroupPrimitive,
  MenuRadioItem as MenuRadioItemPrimitive,
  MenuSeparator as MenuSeparatorPrimitive,
  MenuSub as MenuSubPrimitive,
  MenuSubTrigger as MenuSubTriggerPrimitive,
  MenuTrigger as MenuTriggerPrimitive,
  type MenuProps,
  type MenuSubProps,
} from "@ui-sdk/react/menu"
import { renderElement, type RenderProp } from "@ui-sdk/react/primitive"

import {
  bodyContainer,
  declareUiSdkLayerFirst,
  toSdkSide,
  type PopoverSide,
} from "../lib/ui-sdk.js"
import { plainTriggerButton } from "../lib/trigger-button.js"
import { cn } from "../lib/utils.js"
import { CaretRightIcon, CheckIcon } from "@phosphor-icons/react"

declareUiSdkLayerFirst()

type Slot = { "data-slot"?: string }

/** UI SDK writes its own `data-slot` (`menu-item`…) after the caller's; put
    this component's (or the caller's) back on top. Triggers also get Base
    UI's `data-popup-open` while their menu is open. */
function slotted<State>(
  tag: string,
  slot: string,
  render?: RenderProp<State>,
  popupOpen = false
): RenderProp<State> {
  return (props, state) =>
    renderElement(
      tag,
      {
        ...props,
        "data-slot": slot,
        ...(popupOpen && (state as { open?: boolean } | undefined)?.open
          ? { "data-popup-open": "" }
          : {}),
      },
      render,
      state
    )
}

/** `closeOnClick` was Base UI's name for `closeOnSelect`. */
type CloseCompat = { closeOnClick?: boolean; closeOnSelect?: boolean }

/** Lets Menubar's checkable items keep their own indicator class and slot. */
type IndicatorCompat = {
  /** @internal */ indicatorClassName?: string
  /** @internal */ indicatorSlot?: string
}

function DropdownMenu({
  container,
  "data-slot": _slot,
  ...props
}: MenuProps & Slot) {
  return (
    <MenuPrimitive
      container={container === undefined ? bodyContainer() : container}
      {...props}
    />
  )
}

/** UI SDK has no portal part (the content renders into <body> by itself);
    kept so compositions written against Base UI still render. */
function DropdownMenuPortal({
  children,
}: {
  children?: React.ReactNode
  container?: unknown
  keepMounted?: boolean
} & Slot) {
  return <>{children}</>
}

function DropdownMenuTrigger({
  nativeButton: _n,
  render,
  "data-slot": slot = "dropdown-menu-trigger",
  ...props
}: Omit<React.ComponentProps<typeof MenuTriggerPrimitive>, "children"> &
  Slot & {
    children?: React.ReactNode
    /** Accepted for Base UI compatibility and ignored. */
    nativeButton?: boolean
  }) {
  return (
    <MenuTriggerPrimitive
      {...props}
      render={slotted("button", slot, plainTriggerButton(render), true)}
    />
  )
}

type ContentProps = Omit<
  React.ComponentProps<typeof MenuContentPrimitive>,
  "className" | "side" | "children"
> &
  Slot & {
    className?: string
    side?: PopoverSide
    children?: React.ReactNode
  }

function DropdownMenuContent({
  align = "start",
  alignOffset = 0,
  side = "bottom",
  sideOffset = 4,
  className,
  render,
  "data-slot": slot = "dropdown-menu-content",
  ...props
}: ContentProps) {
  return (
    <MenuContentPrimitive
      align={align}
      alignOffset={alignOffset}
      side={toSdkSide(side)}
      sideOffset={sideOffset}
      className={cn(
        "ds-dropdown-menu-content w-(--anchor-width) min-w-48",
        className
      )}
      {...props}
      render={slotted("div", slot, render)}
    />
  )
}

/** Whether a label sits in a group (or radio group) it can name. */
const InGroup = React.createContext(false)

function DropdownMenuGroup({
  render,
  "data-slot": slot = "dropdown-menu-group",
  ...props
}: React.ComponentProps<typeof MenuGroupPrimitive> & Slot) {
  return (
    <InGroup.Provider value>
      <MenuGroupPrimitive {...props} render={slotted("div", slot, render)} />
    </InGroup.Provider>
  )
}

function DropdownMenuLabel({
  className,
  inset,
  render,
  "data-slot": slot = "dropdown-menu-label",
  ...props
}: React.ComponentProps<typeof MenuGroupLabelPrimitive> &
  Slot & {
    className?: string
    inset?: boolean
  }) {
  const inGroup = React.useContext(InGroup)
  // Outside a group both Base UI and UI SDK throw; a plain heading row keeps
  // the menu up (the docs playground puts its label straight in the content).
  if (!inGroup) {
    return renderElement(
      "div",
      {
        ...(props as React.ComponentProps<"div">),
        "data-slot": slot,
        "data-inset": inset,
        role: "presentation",
        className: cn("ds-dropdown-menu-label", className),
      },
      render as RenderProp<{}>,
      {}
    )
  }
  return (
    <MenuGroupLabelPrimitive
      data-inset={inset}
      className={cn("ds-dropdown-menu-label", className)}
      {...props}
      render={slotted("div", slot, render)}
    />
  )
}

type ItemProps = Omit<
  React.ComponentProps<typeof MenuItemPrimitive>,
  "className" | "onClick"
> &
  Slot &
  CloseCompat & {
    className?: string
    inset?: boolean
    variant?: "default" | "destructive"
    /** Fires for a pointer, a key (Enter, Space) or the agent, once. */
    onClick?: (event: Event) => void
  }

function DropdownMenuItem({
  className,
  inset,
  variant = "default",
  onClick,
  onSelect,
  closeOnClick,
  closeOnSelect = closeOnClick,
  render,
  "data-slot": slot = "dropdown-menu-item",
  ...props
}: ItemProps) {
  return (
    <MenuItemPrimitive
      data-inset={inset}
      data-variant={variant}
      destructive={variant === "destructive"}
      closeOnSelect={closeOnSelect}
      className={cn("ds-dropdown-menu-item", className)}
      onSelect={
        onClick
          ? (event: Event) => {
              onClick(event)
              return onSelect?.(event)
            }
          : onSelect
      }
      {...props}
      render={slotted("div", slot, render)}
    />
  )
}

function DropdownMenuSub({
  "data-slot": _slot,
  ...props
}: MenuSubProps & Slot) {
  return <MenuSubPrimitive {...props} />
}

function DropdownMenuSubTrigger({
  className,
  inset,
  children,
  render,
  "data-slot": slot = "dropdown-menu-sub-trigger",
  ...props
}: Omit<
  React.ComponentProps<typeof MenuSubTriggerPrimitive>,
  "className" | "children"
> &
  Slot & {
    className?: string
    inset?: boolean
    children?: React.ReactNode
  }) {
  return (
    <MenuSubTriggerPrimitive
      data-inset={inset}
      className={cn("ds-dropdown-menu-sub-trigger", className)}
      {...props}
      render={slotted("div", slot, render, true)}
    >
      {children}
      <CaretRightIcon className="ds-dropdown-menu-sub-trigger-icon" />
    </MenuSubTriggerPrimitive>
  )
}

function DropdownMenuSubContent({
  align = "start",
  alignOffset = -3,
  side = "inline-end",
  sideOffset = 0,
  className,
  ...props
}: ContentProps) {
  return (
    <DropdownMenuContent
      data-slot="dropdown-menu-sub-content"
      className={cn("w-auto min-w-36", className)}
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      {...props}
    />
  )
}

/** Base UI's checkbox item needed no `value`; UI SDK keys it by one. */
function useItemValue(value: string | undefined) {
  const id = React.useId()
  return value ?? id
}

type CheckboxItemProps = Omit<
  React.ComponentProps<typeof MenuCheckboxItemPrimitive>,
  "className" | "value" | "children"
> &
  Slot &
  CloseCompat &
  IndicatorCompat & {
    className?: string
    value?: string
    inset?: boolean
    children?: React.ReactNode
  }

function DropdownMenuCheckboxItem({
  className,
  children,
  inset,
  value,
  closeOnClick,
  closeOnSelect = closeOnClick,
  indicatorClassName,
  indicatorSlot,
  render,
  "data-slot": slot = "dropdown-menu-checkbox-item",
  ...props
}: CheckboxItemProps) {
  return (
    <MenuCheckboxItemPrimitive
      value={useItemValue(value)}
      data-inset={inset}
      closeOnSelect={closeOnSelect}
      className={cn("ds-dropdown-menu-checkbox-item", className)}
      {...props}
      render={slotted("div", slot, render)}
    >
      <span
        className={indicatorClassName ?? "ds-dropdown-menu-item-indicator"}
        data-slot={indicatorSlot ?? "dropdown-menu-checkbox-item-indicator"}
      >
        <MenuItemIndicatorPrimitive>
          <CheckIcon />
        </MenuItemIndicatorPrimitive>
      </span>
      {children}
    </MenuCheckboxItemPrimitive>
  )
}

function DropdownMenuRadioGroup({
  render,
  "data-slot": slot = "dropdown-menu-radio-group",
  ...props
}: React.ComponentProps<typeof MenuRadioGroupPrimitive> & Slot) {
  return (
    <InGroup.Provider value>
      <MenuRadioGroupPrimitive
        {...props}
        render={slotted("div", slot, render)}
      />
    </InGroup.Provider>
  )
}

type RadioItemProps = Omit<
  React.ComponentProps<typeof MenuRadioItemPrimitive>,
  "className" | "children"
> &
  Slot &
  CloseCompat &
  IndicatorCompat & {
    className?: string
    inset?: boolean
    children?: React.ReactNode
  }

function DropdownMenuRadioItem({
  className,
  children,
  inset,
  closeOnClick,
  closeOnSelect = closeOnClick,
  indicatorClassName,
  indicatorSlot,
  render,
  "data-slot": slot = "dropdown-menu-radio-item",
  ...props
}: RadioItemProps) {
  return (
    <MenuRadioItemPrimitive
      data-inset={inset}
      closeOnSelect={closeOnSelect}
      className={cn("ds-dropdown-menu-radio-item", className)}
      {...props}
      render={slotted("div", slot, render)}
    >
      <span
        className={indicatorClassName ?? "ds-dropdown-menu-item-indicator"}
        data-slot={indicatorSlot ?? "dropdown-menu-radio-item-indicator"}
      >
        <MenuItemIndicatorPrimitive>
          <CheckIcon />
        </MenuItemIndicatorPrimitive>
      </span>
      {children}
    </MenuRadioItemPrimitive>
  )
}

function DropdownMenuSeparator({
  className,
  render,
  "data-slot": slot = "dropdown-menu-separator",
  ...props
}: Omit<React.ComponentProps<typeof MenuSeparatorPrimitive>, "className"> &
  Slot & { className?: string }) {
  return (
    <MenuSeparatorPrimitive
      className={cn("ds-dropdown-menu-separator", className)}
      {...props}
      render={slotted("div", slot, render)}
    />
  )
}

function DropdownMenuShortcut({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={cn("ds-dropdown-menu-shortcut", className)}
      {...props}
    />
  )
}

export {
  DropdownMenu,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
}
