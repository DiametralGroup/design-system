"use client"

// Owned here since ADR 0004: each TreeItem is this package's Collapsible,
// which is built on UI SDK, so the agent bridge sees every branch (by its
// trigger text, with `open` and `setOpen`). Same exports, classes,
// `data-slot`s and `role`s as incoming's Base UI version, and the trigger
// keeps `data-panel-open`.
//
// Not UI SDK's own Tree: that one moves focus to the `li[role=treeitem]`
// and puts `aria-expanded` there, while tree.css draws the caret swap and
// the focus ring off `.ds-tree-item-trigger[aria-expanded]` and
// `:focus-visible` on the trigger button. Moving to it needs those CSS rules
// re-keyed in incoming first.
import * as React from "react"

import { cn } from "../lib/utils.js"
import { CaretRightIcon, CaretDownIcon } from "@phosphor-icons/react"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "./collapsible.js"

function Tree({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      role="tree"
      data-slot="tree"
      className={cn("ds-tree", className)}
      {...props}
    />
  )
}

function TreeItem({
  className,
  ...props
}: React.ComponentProps<typeof Collapsible>) {
  return (
    <Collapsible
      data-slot="tree-item"
      render={<li role="treeitem" />}
      className={cn("ds-tree-item", className)}
      {...props}
    />
  )
}

function TreeItemTrigger({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof CollapsibleTrigger>, "children"> & {
  children?: React.ReactNode
}) {
  return (
    <CollapsibleTrigger
      data-slot="tree-item-trigger"
      className={cn("ds-tree-item-trigger group/tree-item-trigger", className)}
      {...props}
    >
      <CaretRightIcon className="ds-tree-item-trigger-caret-right" />
      <CaretDownIcon className="ds-tree-item-trigger-caret-down" />
      {children}
    </CollapsibleTrigger>
  )
}

function TreeItemContent({
  className,
  ...props
}: React.ComponentProps<typeof CollapsibleContent>) {
  return (
    <CollapsibleContent
      data-slot="tree-item-content"
      render={<ul role="group" />}
      className={cn("ds-tree-item-content", className)}
      {...props}
    />
  )
}

function TreeLeaf({ className, children, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      role="treeitem"
      data-slot="tree-leaf"
      className={cn("ds-tree-leaf", className)}
      {...props}
    >
      <span className="ds-tree-leaf-spacer" />
      {children}
    </li>
  )
}

export { Tree, TreeItem, TreeItemTrigger, TreeItemContent, TreeLeaf }
