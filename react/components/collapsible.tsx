"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// collapsible, so the agent bridge can read and open it. Same exports and
// `data-slot`s; `CollapsibleContent` is UI SDK's `CollapsiblePanel`. The
// trigger keeps Base UI's `data-panel-open` beside UI SDK's `data-open`, so
// `group-data-panel-open:` styles still match. A caller's `data-slot` and
// `tabIndex` win, as with Base UI (SidebarMenuButton renders the trigger).
import type * as React from "react"
import {
  Collapsible as CollapsiblePrimitive,
  CollapsiblePanel as CollapsiblePanelPrimitive,
  CollapsibleTrigger as CollapsibleTriggerPrimitive,
  type CollapsibleTriggerState,
} from "@ui-sdk/react/collapsible"
import { renderElement, type RenderProp } from "@ui-sdk/react/primitive"

import { authorWins } from "../lib/ui-sdk.js"

type Slotted = { "data-slot"?: string }

function Collapsible({
  render,
  "data-slot": dataSlot = "collapsible",
  ...props
}: React.ComponentProps<typeof CollapsiblePrimitive> & Slotted) {
  return (
    <CollapsiblePrimitive
      {...props}
      render={authorWins("div", { "data-slot": dataSlot }, render)}
    />
  )
}

function CollapsibleTrigger({
  render,
  tabIndex,
  "data-slot": dataSlot = "collapsible-trigger",
  ...props
}: React.ComponentProps<typeof CollapsibleTriggerPrimitive> & Slotted) {
  const own = authorWins("button", { "data-slot": dataSlot, tabIndex }, render)
  const bridged: RenderProp<CollapsibleTriggerState> = (props, state) =>
    renderElement(
      "button",
      { ...props, "data-panel-open": state.open ? "" : undefined },
      own,
      state
    )
  return <CollapsibleTriggerPrimitive {...props} render={bridged} />
}

function CollapsibleContent({
  render,
  "data-slot": dataSlot = "collapsible-content",
  ...props
}: React.ComponentProps<typeof CollapsiblePanelPrimitive> & Slotted) {
  return (
    <CollapsiblePanelPrimitive
      {...props}
      render={authorWins("div", { "data-slot": dataSlot }, render)}
    />
  )
}

export { Collapsible, CollapsibleTrigger, CollapsibleContent }
