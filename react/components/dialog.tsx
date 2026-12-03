"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// dialog, so the agent bridge can read, open and close it. Same exports, same
// `.ds-dialog-*` classes and `data-slot`s, same `data-open`/`data-closed`.
// UI SDK has no Portal part: popups render in the top layer, and the content
// renders into <body> (`container`) where Base UI's portal put it.
import * as React from "react"
import {
  Dialog as DialogPrimitive,
  DialogBackdrop as DialogBackdropPrimitive,
  DialogClose as DialogClosePrimitive,
  DialogContent as DialogContentPrimitive,
  DialogDescription as DialogDescriptionPrimitive,
  DialogTitle as DialogTitlePrimitive,
  DialogTrigger as DialogTriggerPrimitive,
  type DialogProps as DialogPrimitiveProps,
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

export type DialogProps = DialogPrimitiveProps
export type DialogTriggerProps = React.ComponentProps<
  typeof DialogTriggerPrimitive
> & {
  /** Accepted for Base UI compatibility and ignored. */
  nativeButton?: boolean
}
export type DialogCloseProps = React.ComponentProps<
  typeof DialogClosePrimitive
> & {
  /** Accepted for Base UI compatibility and ignored. */
  nativeButton?: boolean
}
export type DialogOverlayProps = Omit<
  React.ComponentProps<typeof DialogBackdropPrimitive>,
  "className"
> &
  Cls
export type DialogContentProps = Omit<
  React.ComponentProps<typeof DialogContentPrimitive>,
  "className" | "children"
> &
  Cls & {
    children?: React.ReactNode
    showCloseButton?: boolean
  }

function Dialog({ container, ...props }: DialogProps) {
  return (
    <DialogPrimitive
      container={container === undefined ? bodyContainer() : container}
      {...props}
    />
  )
}

function DialogTrigger({
  nativeButton: _n,
  render,
  ...props
}: DialogTriggerProps) {
  return <DialogTriggerPrimitive {...props} render={plainTriggerButton(render)} />
}

/* Base UI's Portal. UI SDK renders popups in the top layer and the root's
   `container` (<body> by default) already moves them, so this only keeps the
   export. */
function DialogPortal({
  children,
}: {
  children?: React.ReactNode
  container?: unknown
  keepMounted?: boolean
}) {
  return <>{children}</>
}

function DialogClose({ nativeButton: _n, ...props }: DialogCloseProps) {
  return <DialogClosePrimitive {...props} />
}

function DialogOverlay({ className, render, ...props }: DialogOverlayProps) {
  return (
    <DialogBackdropPrimitive
      className={cn("ds-dialog-overlay", className)}
      {...props}
      render={authorWins("div", { "data-slot": "dialog-overlay" }, render)}
    />
  )
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  render,
  "data-slot": dataSlot,
  ...props
}: DialogContentProps & { "data-slot"?: string }) {
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogContentPrimitive
        className={cn(
          "ds-dialog-content top-1/2 -translate-x-1/2 rtl:translate-x-1/2 -translate-y-1/2 p-6",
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
              <DialogClosePrimitive
                render={
                  <Button
                    variant="ghost"
                    className="ds-dialog-close"
                    size="icon-sm"
                  />
                }
              >
                <XIcon />
                <span className="sr-only">Close</span>
              </DialogClosePrimitive>
            )}
          </>
        )}
      </DialogContentPrimitive>
    </DialogPortal>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("ds-dialog-header", className)}
      {...props}
    />
  )
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn("ds-dialog-footer", className)}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogClosePrimitive render={<Button variant="outline" />}>
          Close
        </DialogClosePrimitive>
      )}
    </div>
  )
}

function DialogTitle({
  className,
  ...props
}: Omit<React.ComponentProps<typeof DialogTitlePrimitive>, "className"> &
  Cls) {
  return (
    <DialogTitlePrimitive
      className={cn("ds-dialog-title", className)}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: Omit<React.ComponentProps<typeof DialogDescriptionPrimitive>, "className"> &
  Cls) {
  return (
    <DialogDescriptionPrimitive
      className={cn("ds-dialog-description", className)}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
