"use client"

// Owned here since ADR 0004: built on UI SDK's dialog rather than incoming's
// Base UI dialog, so the agent bridge can read, open and close it. Same
// exports, same `.ds-sheet-*` classes and `data-slot`s, same `data-side`,
// `data-starting-style`/`data-ending-style`. UI SDK has no Portal part: popups
// render in the top layer, and the content renders into <body> (`container`)
// where Base UI's portal put it.
import * as React from "react"
import {
  Dialog as SheetPrimitive,
  DialogBackdrop as SheetBackdropPrimitive,
  DialogClose as SheetClosePrimitive,
  DialogContent as SheetContentPrimitive,
  DialogDescription as SheetDescriptionPrimitive,
  DialogTitle as SheetTitlePrimitive,
  DialogTrigger as SheetTriggerPrimitive,
  type DialogProps as SheetPrimitiveProps,
} from "@ui-sdk/react/dialog"
import { XIcon } from "@phosphor-icons/react"

import {
  authorWins,
  bodyContainer,
  declareUiSdkLayerFirst,
  lendContentSlot,
} from "../lib/ui-sdk.js"
import { plainTriggerButton } from "../lib/trigger-button.js"
import { cn } from "../lib/utils.js"
import { Button } from "./button.js"

declareUiSdkLayerFirst()

type Cls = { className?: string }

export type SheetProps = SheetPrimitiveProps

function Sheet({ container, ...props }: SheetProps) {
  return (
    <SheetPrimitive
      container={container === undefined ? bodyContainer() : container}
      {...props}
    />
  )
}

function SheetTrigger({
  nativeButton: _n,
  render,
  ...props
}: React.ComponentProps<typeof SheetTriggerPrimitive> & {
  /** Accepted for Base UI compatibility and ignored. */
  nativeButton?: boolean
}) {
  return (
    <SheetTriggerPrimitive
      {...props}
      render={authorWins(
        "button",
        { "data-slot": "sheet-trigger" },
        plainTriggerButton(render)
      )}
    />
  )
}

function SheetClose({
  nativeButton: _n,
  render,
  ...props
}: React.ComponentProps<typeof SheetClosePrimitive> & {
  /** Accepted for Base UI compatibility and ignored. */
  nativeButton?: boolean
}) {
  return (
    <SheetClosePrimitive
      {...props}
      render={authorWins("button", { "data-slot": "sheet-close" }, render)}
    />
  )
}

/* Base UI's Portal. The root's `container` (<body> by default) already moves
   the popup, so this only keeps the export. */
function SheetPortal({
  children,
}: {
  children?: React.ReactNode
  container?: unknown
  keepMounted?: boolean
}) {
  return <>{children}</>
}

function SheetOverlay({
  className,
  render,
  ...props
}: Omit<React.ComponentProps<typeof SheetBackdropPrimitive>, "className"> &
  Cls) {
  return (
    <SheetBackdropPrimitive
      className={cn("ds-sheet-overlay", className)}
      {...props}
      render={authorWins("div", { "data-slot": "sheet-overlay" }, render)}
    />
  )
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  render,
  "data-slot": dataSlot = "sheet-content",
  ...props
}: Omit<
  React.ComponentProps<typeof SheetContentPrimitive>,
  "className" | "children"
> &
  Cls & {
    children?: React.ReactNode
    side?: "top" | "right" | "bottom" | "left"
    showCloseButton?: boolean
    "data-slot"?: string
  }) {
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetContentPrimitive
        data-side={side}
        className={cn(
          "ds-sheet-content bg-popover text-popover-foreground data-[side=left]:w-3/4 data-[side=right]:w-3/4",
          className
        )}
        {...props}
        onKeyDownCapture={(event: React.KeyboardEvent<HTMLDivElement>) => {
          lendContentSlot(event.currentTarget, "dialog-content")
          props.onKeyDownCapture?.(event)
        }}
        render={authorWins("div", { "data-slot": dataSlot }, render)}
      >
        {() => (
          <>
            {children}
            {showCloseButton && (
              <SheetClose
                render={
                  <Button
                    variant="ghost"
                    className="ds-sheet-close"
                    size="icon-sm"
                  />
                }
              >
                <XIcon />
                <span className="sr-only">Close</span>
              </SheetClose>
            )}
          </>
        )}
      </SheetContentPrimitive>
    </SheetPortal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("ds-sheet-header", className)}
      {...props}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("ds-sheet-footer", className)}
      {...props}
    />
  )
}

function SheetTitle({
  className,
  render,
  ...props
}: Omit<React.ComponentProps<typeof SheetTitlePrimitive>, "className"> & Cls) {
  return (
    <SheetTitlePrimitive
      className={cn("ds-sheet-title", className)}
      {...props}
      render={authorWins("h2", { "data-slot": "sheet-title" }, render)}
    />
  )
}

function SheetDescription({
  className,
  render,
  ...props
}: Omit<React.ComponentProps<typeof SheetDescriptionPrimitive>, "className"> &
  Cls) {
  return (
    <SheetDescriptionPrimitive
      className={cn("ds-sheet-description", className)}
      {...props}
      render={authorWins("p", { "data-slot": "sheet-description" }, render)}
    />
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
