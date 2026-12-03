"use client"

// Owned here since ADR 0004: built on UI SDK's menu (with its context-menu
// trigger) rather than incoming's Base UI context menu, so the agent bridge
// can read it. Same exports, same `.ds-context-menu-*` classes and
// `data-slot`s, same `data-open`/`data-closed`/`data-side`/`data-disabled`/
// `data-popup-open`. UI SDK has no Positioner or Portal part: the content
// positions itself at the pointer in the top layer (the
// `.ds-context-menu-positioner` wrapper is gone; it only carried a z-index)
// and renders into <body> (`container`) where Base UI's portal put it. An
// item's `onClick` fires once for a pointer, a key or the agent (see
// `selectWithClick` in ../lib/menu-slot.ts).
import * as React from "react"
import {
  Menu as MenuPrimitive,
  MenuCheckboxItem as MenuCheckboxItemPrimitive,
  MenuContent as MenuContentPrimitive,
  MenuContextTrigger as MenuContextTriggerPrimitive,
  MenuGroup as MenuGroupPrimitive,
  MenuGroupLabel as MenuGroupLabelPrimitive,
  MenuItem as MenuItemPrimitive,
  MenuItemIndicator as MenuItemIndicatorPrimitive,
  MenuRadioGroup as MenuRadioGroupPrimitive,
  MenuRadioItem as MenuRadioItemPrimitive,
  MenuSeparator as MenuSeparatorPrimitive,
  MenuSub as MenuSubPrimitive,
  MenuSubTrigger as MenuSubTriggerPrimitive,
  type MenuProps,
  type MenuSubProps,
} from "@ui-sdk/react/menu"
import { renderElement, type RenderProp } from "@ui-sdk/react/primitive"

import {
  InMenuGroup,
  selectWithClick,
  slotted,
  useItemValue,
  type CloseCompat,
} from "../lib/menu-slot.js"
import {
  bodyContainer,
  declareUiSdkLayerFirst,
  toSdkSide,
  type PopoverSide,
} from "../lib/ui-sdk.js"
import { cn } from "../lib/utils.js"
import { CaretRightIcon, CheckIcon } from "@phosphor-icons/react"

declareUiSdkLayerFirst()

type Slot = { "data-slot"?: string }

function ContextMenu({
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
function ContextMenuPortal({
  children,
}: {
  children?: React.ReactNode
  container?: unknown
  keepMounted?: boolean
} & Slot) {
  return <>{children}</>
}

function ContextMenuTrigger({
  className,
  render,
  "data-slot": slot = "context-menu-trigger",
  ...props
}: Omit<React.ComponentProps<typeof MenuContextTriggerPrimitive>, "className"> &
  Slot & { className?: string }) {
  return (
    <MenuContextTriggerPrimitive
      className={cn("ds-context-menu-trigger", className)}
      {...props}
      render={slotted("div", slot, render, true)}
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

function ContextMenuContent({
  className,
  align = "start",
  alignOffset = 4,
  side = "inline-end",
  sideOffset = 0,
  render,
  "data-slot": slot = "context-menu-content",
  ...props
}: ContentProps) {
  return (
    <MenuContentPrimitive
      align={align}
      alignOffset={alignOffset}
      side={toSdkSide(side)}
      sideOffset={sideOffset}
      className={cn("ds-context-menu-content", className)}
      {...props}
      render={slotted("div", slot, render)}
    />
  )
}

function ContextMenuGroup({
  render,
  "data-slot": slot = "context-menu-group",
  ...props
}: React.ComponentProps<typeof MenuGroupPrimitive> & Slot) {
  return (
    <InMenuGroup.Provider value>
      <MenuGroupPrimitive {...props} render={slotted("div", slot, render)} />
    </InMenuGroup.Provider>
  )
}

function ContextMenuLabel({
  className,
  inset,
  render,
  "data-slot": slot = "context-menu-label",
  ...props
}: React.ComponentProps<typeof MenuGroupLabelPrimitive> &
  Slot & {
    className?: string
    inset?: boolean
  }) {
  const inGroup = React.useContext(InMenuGroup)
  if (!inGroup) {
    return renderElement(
      "div",
      {
        ...(props as React.ComponentProps<"div">),
        "data-slot": slot,
        "data-inset": inset,
        role: "presentation",
        className: cn("ds-context-menu-label", className),
      },
      render as RenderProp<{}>,
      {}
    )
  }
  return (
    <MenuGroupLabelPrimitive
      data-inset={inset}
      className={cn("ds-context-menu-label", className)}
      {...props}
      render={slotted("div", slot, render)}
    />
  )
}

function ContextMenuItem({
  className,
  inset,
  variant = "default",
  onClick,
  onSelect,
  closeOnClick,
  closeOnSelect = closeOnClick,
  render,
  "data-slot": slot = "context-menu-item",
  ...props
}: Omit<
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
  }) {
  return (
    <MenuItemPrimitive
      data-inset={inset}
      data-variant={variant}
      destructive={variant === "destructive"}
      closeOnSelect={closeOnSelect}
      className={cn("ds-context-menu-item", className)}
      onSelect={selectWithClick(onClick, onSelect)}
      {...props}
      render={slotted("div", slot, render)}
    />
  )
}

function ContextMenuSub({
  "data-slot": _slot,
  ...props
}: MenuSubProps & Slot) {
  return <MenuSubPrimitive {...props} />
}

function ContextMenuSubTrigger({
  className,
  inset,
  children,
  render,
  "data-slot": slot = "context-menu-sub-trigger",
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
      className={cn("ds-context-menu-sub-trigger", className)}
      {...props}
      render={slotted("div", slot, render, true)}
    >
      {children}
      <CaretRightIcon className="ds-context-menu-sub-trigger-icon" />
    </MenuSubTriggerPrimitive>
  )
}

function ContextMenuSubContent({ ...props }: ContentProps) {
  return (
    <ContextMenuContent
      data-slot="context-menu-sub-content"
      className="ds-context-menu-shadow-md"
      side="inline-end"
      {...props}
    />
  )
}

function ContextMenuCheckboxItem({
  className,
  children,
  inset,
  value,
  closeOnClick,
  closeOnSelect = closeOnClick,
  render,
  "data-slot": slot = "context-menu-checkbox-item",
  ...props
}: Omit<
  React.ComponentProps<typeof MenuCheckboxItemPrimitive>,
  "className" | "value" | "children"
> &
  Slot &
  CloseCompat & {
    className?: string
    value?: string
    inset?: boolean
    children?: React.ReactNode
  }) {
  return (
    <MenuCheckboxItemPrimitive
      value={useItemValue(value)}
      data-inset={inset}
      closeOnSelect={closeOnSelect}
      className={cn("ds-context-menu-checkbox-item", className)}
      {...props}
      render={slotted("div", slot, render)}
    >
      <span className="ds-context-menu-item-indicator">
        <MenuItemIndicatorPrimitive>
          <CheckIcon />
        </MenuItemIndicatorPrimitive>
      </span>
      {children}
    </MenuCheckboxItemPrimitive>
  )
}

function ContextMenuRadioGroup({
  render,
  "data-slot": slot = "context-menu-radio-group",
  ...props
}: React.ComponentProps<typeof MenuRadioGroupPrimitive> & Slot) {
  return (
    <InMenuGroup.Provider value>
      <MenuRadioGroupPrimitive
        {...props}
        render={slotted("div", slot, render)}
      />
    </InMenuGroup.Provider>
  )
}

function ContextMenuRadioItem({
  className,
  children,
  inset,
  closeOnClick,
  closeOnSelect = closeOnClick,
  render,
  "data-slot": slot = "context-menu-radio-item",
  ...props
}: Omit<
  React.ComponentProps<typeof MenuRadioItemPrimitive>,
  "className" | "children"
> &
  Slot &
  CloseCompat & {
    className?: string
    inset?: boolean
    children?: React.ReactNode
  }) {
  return (
    <MenuRadioItemPrimitive
      data-inset={inset}
      closeOnSelect={closeOnSelect}
      className={cn("ds-context-menu-radio-item", className)}
      {...props}
      render={slotted("div", slot, render)}
    >
      <span className="ds-context-menu-item-indicator">
        <MenuItemIndicatorPrimitive>
          <CheckIcon />
        </MenuItemIndicatorPrimitive>
      </span>
      {children}
    </MenuRadioItemPrimitive>
  )
}

function ContextMenuSeparator({
  className,
  render,
  "data-slot": slot = "context-menu-separator",
  ...props
}: Omit<React.ComponentProps<typeof MenuSeparatorPrimitive>, "className"> &
  Slot & { className?: string }) {
  return (
    <MenuSeparatorPrimitive
      className={cn("ds-context-menu-separator", className)}
      {...props}
      render={slotted("div", slot, render)}
    />
  )
}

function ContextMenuShortcut({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="context-menu-shortcut"
      className={cn("ds-context-menu-shortcut", className)}
      {...props}
    />
  )
}

export {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuCheckboxItem,
  ContextMenuRadioItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuGroup,
  ContextMenuPortal,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuRadioGroup,
}
