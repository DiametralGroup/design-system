"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// tabs, so the agent bridge can read and switch them. Same exports, same
// `.ds-tabs*` classes and `data-slot`s. UI SDK marks the selected tab
// `data-selected`; the CSS selects Base UI's `data-active`, so the trigger
// writes both.
import type * as React from "react"
import {
  Tabs as TabsPrimitive,
  TabsList as TabsListPrimitive,
  TabsPanel as TabsPanelPrimitive,
  TabsTab as TabsTabPrimitive,
  type TabsTabState,
} from "@ui-sdk/react/tabs"
import { renderElement, type RenderProp } from "@ui-sdk/react/primitive"
import { cva, type VariantProps } from "class-variance-authority"

import { authorWins } from "../lib/ui-sdk.js"
import { cn } from "../lib/utils.js"

type TabsProps = React.ComponentProps<typeof TabsPrimitive>

function Tabs({ className, orientation = "horizontal", ...props }: TabsProps) {
  return (
    <TabsPrimitive
      data-slot="tabs"
      orientation={orientation}
      className={cn("ds-tabs", className)}
      {...props}
    />
  )
}

const tabsListVariants = cva("ds-tabs-list", {
  variants: {
    variant: {
      default: "ds-tabs-list--default",
      line: "ds-tabs-list--line",
    },
  },
  defaultVariants: {
    variant: "default",
  },
})

function TabsList({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<typeof TabsListPrimitive> &
  VariantProps<typeof tabsListVariants>) {
  return (
    <TabsListPrimitive
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    />
  )
}

function TabsTrigger({
  className,
  render,
  tabIndex,
  "data-slot": dataSlot = "tabs-trigger",
  ...props
}: React.ComponentProps<typeof TabsTabPrimitive> & { "data-slot"?: string }) {
  const own = authorWins("button", { "data-slot": dataSlot, tabIndex }, render)
  const bridged: RenderProp<TabsTabState> = (props, state) =>
    renderElement(
      "button",
      { ...props, "data-active": state.selected ? "" : undefined },
      own,
      state
    )
  return (
    <TabsTabPrimitive
      className={cn("ds-tabs-trigger", className)}
      {...props}
      render={bridged}
    />
  )
}

function TabsContent({
  className,
  render,
  ...props
}: React.ComponentProps<typeof TabsPanelPrimitive>) {
  return (
    <TabsPanelPrimitive
      className={cn("ds-tabs-content text-sm", className)}
      {...props}
      render={authorWins("div", { "data-slot": "tabs-content" }, render)}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
