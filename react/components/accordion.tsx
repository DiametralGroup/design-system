"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// accordion, so the agent bridge can read, open and close it. Same exports,
// same `.ds-accordion-*` classes and `data-slot`s (`AccordionContent` is UI
// SDK's `AccordionPanel`, kept as `accordion-content`). UI SDK sets the same
// `--accordion-panel-height`, `data-open`/`data-closed` and `aria-expanded`
// the CSS selects.
import type * as React from "react"
import {
  Accordion as AccordionPrimitive,
  AccordionHeader as AccordionHeaderPrimitive,
  AccordionItem as AccordionItemPrimitive,
  AccordionPanel as AccordionPanelPrimitive,
  AccordionTrigger as AccordionTriggerPrimitive,
} from "@ui-sdk/react/accordion"

import { authorWins } from "../lib/ui-sdk.js"
import { cn } from "../lib/utils.js"
import { CaretDownIcon, CaretUpIcon } from "@phosphor-icons/react"

function Accordion({
  className,
  ...props
}: React.ComponentProps<typeof AccordionPrimitive>) {
  return (
    <AccordionPrimitive
      data-slot="accordion"
      className={cn("ds-accordion", className)}
      {...props}
    />
  )
}

function AccordionItem({
  className,
  ...props
}: React.ComponentProps<typeof AccordionItemPrimitive>) {
  return (
    <AccordionItemPrimitive
      data-slot="accordion-item"
      className={cn("ds-accordion-item", className)}
      {...props}
    />
  )
}

function AccordionTrigger({
  className,
  children,
  render,
  tabIndex,
  ...props
}: Omit<React.ComponentProps<typeof AccordionTriggerPrimitive>, "children"> & {
  children?: React.ReactNode
}) {
  return (
    <AccordionHeaderPrimitive className="ds-accordion-header">
      <AccordionTriggerPrimitive
        className={cn("ds-accordion-trigger", className)}
        {...props}
        render={authorWins(
          "button",
          { "data-slot": "accordion-trigger", tabIndex },
          render
        )}
      >
        {children}
        <CaretDownIcon
          data-slot="accordion-trigger-icon"
          className="ds-accordion-trigger-icon ds-accordion-trigger-icon--down"
        />
        <CaretUpIcon
          data-slot="accordion-trigger-icon"
          className="ds-accordion-trigger-icon ds-accordion-trigger-icon--up"
        />
      </AccordionTriggerPrimitive>
    </AccordionHeaderPrimitive>
  )
}

function AccordionContent({
  className,
  children,
  render,
  ...props
}: Omit<React.ComponentProps<typeof AccordionPanelPrimitive>, "children"> & {
  children?: React.ReactNode
}) {
  return (
    <AccordionPanelPrimitive
      className="ds-accordion-content"
      {...props}
      render={authorWins("div", { "data-slot": "accordion-content" }, render)}
    >
      <div className={cn("ds-accordion-content-inner", className)}>
        {children}
      </div>
    </AccordionPanelPrimitive>
  )
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent }
