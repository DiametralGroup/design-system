"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// toolbar, so the agent bridge can see it and press its buttons. Same
// exports, same `.ds-toolbar-*` classes and `data-slot`s, still one tab stop
// with a roving focus. ToolbarButton still renders through Button (UI SDK's
// own pattern for a trigger in a toolbar); ToolbarInput wears Input's
// classes itself rather than rendering Input, a second input primitive.
import * as React from "react"
import {
  Toolbar as ToolbarPrimitive,
  ToolbarButton as ToolbarButtonPrimitive,
  ToolbarGroup as ToolbarGroupPrimitive,
  ToolbarInput as ToolbarInputPrimitive,
  ToolbarLink as ToolbarLinkPrimitive,
  ToolbarSeparator as ToolbarSeparatorPrimitive,
} from "@ui-sdk/react/toolbar"
import { type VariantProps } from "class-variance-authority"

import { authorWins } from "../lib/ui-sdk.js"
import { cn } from "../lib/utils.js"
import { Button, buttonVariants } from "./button.js"

function Toolbar({
  className,
  ...props
}: React.ComponentProps<typeof ToolbarPrimitive>) {
  return (
    <ToolbarPrimitive
      data-slot="toolbar"
      className={cn("ds-toolbar", className as string)}
      {...props}
    />
  )
}

function ToolbarGroup({
  className,
  ...props
}: React.ComponentProps<typeof ToolbarGroupPrimitive>) {
  return (
    <ToolbarGroupPrimitive
      data-slot="toolbar-group"
      className={cn("ds-toolbar-group", className as string)}
      {...props}
    />
  )
}

function ToolbarButton({
  className,
  variant = "ghost",
  size = "icon-sm",
  tone,
  render,
  ...props
}: React.ComponentProps<typeof ToolbarButtonPrimitive> &
  VariantProps<typeof buttonVariants>) {
  // Rendered through Button, as under Base UI: the toolbar part owns the
  // roving tab stop and the arrow keys, and Button (a UI SDK primitive of
  // its own) is what the agent bridge presses.
  return (
    <ToolbarButtonPrimitive
      data-slot="toolbar-button"
      className={cn("ds-toolbar-button", className as string)}
      {...props}
      render={render ?? <Button variant={variant} size={size} tone={tone} />}
    />
  )
}

function ToolbarLink({
  className,
  render,
  ...props
}: React.ComponentProps<typeof ToolbarLinkPrimitive>) {
  return (
    <ToolbarLinkPrimitive
      className={cn("ds-toolbar-link", className as string)}
      {...props}
      render={authorWins("a", { "data-slot": "toolbar-link" }, render)}
    />
  )
}

function ToolbarInput({
  className,
  render,
  ...props
}: React.ComponentProps<typeof ToolbarInputPrimitive>) {
  return (
    <ToolbarInputPrimitive
      // Input's classes, as Base UI's `render={<Input />}` produced them.
      className={cn(
        "ds-input border border-transparent border-b-input h-9 w-32 px-2",
        className as string
      )}
      {...props}
      render={authorWins("input", { "data-slot": "toolbar-input" }, render)}
    />
  )
}

function ToolbarSeparator({
  className,
  render,
  ...props
}: React.ComponentProps<typeof ToolbarSeparatorPrimitive>) {
  return (
    <ToolbarSeparatorPrimitive
      className={cn("ds-toolbar-separator", className as string)}
      {...props}
      render={authorWins("div", { "data-slot": "toolbar-separator" }, render)}
    />
  )
}

export {
  Toolbar,
  ToolbarGroup,
  ToolbarButton,
  ToolbarLink,
  ToolbarInput,
  ToolbarSeparator,
}
