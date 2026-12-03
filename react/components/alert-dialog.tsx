"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// alert dialog, so the agent bridge can read, open and close it. Same exports,
// same `.ds-alert-dialog-*` classes and `data-slot`s, same `data-open`/
// `data-closed`. UI SDK has no Portal part: popups render in the top layer,
// and the content renders into <body> (`container`) where Base UI's portal
// put it. Opening moves focus to the first Close part (AlertDialogCancel).
import * as React from "react"
import {
  AlertDialog as AlertDialogPrimitive,
  AlertDialogBackdrop as AlertDialogBackdropPrimitive,
  AlertDialogClose as AlertDialogClosePrimitive,
  AlertDialogContent as AlertDialogContentPrimitive,
  AlertDialogDescription as AlertDialogDescriptionPrimitive,
  AlertDialogTitle as AlertDialogTitlePrimitive,
  AlertDialogTrigger as AlertDialogTriggerPrimitive,
  type AlertDialogProps as AlertDialogPrimitiveProps,
} from "@ui-sdk/react/alert-dialog"

import {
  authorWins,
  bodyContainer,
  declareUiSdkLayerFirst,
} from "../lib/ui-sdk.js"
import { plainTriggerButton } from "../lib/trigger-button.js"
import { cn } from "../lib/utils.js"
import { Button } from "./button.js"

declareUiSdkLayerFirst()

type Cls = { className?: string }

export type AlertDialogProps = AlertDialogPrimitiveProps
export type AlertDialogTriggerProps = React.ComponentProps<
  typeof AlertDialogTriggerPrimitive
> & {
  /** Accepted for Base UI compatibility and ignored. */
  nativeButton?: boolean
}
export type AlertDialogOverlayProps = Omit<
  React.ComponentProps<typeof AlertDialogBackdropPrimitive>,
  "className"
> &
  Cls
export type AlertDialogContentProps = Omit<
  React.ComponentProps<typeof AlertDialogContentPrimitive>,
  "className"
> &
  Cls & {
    size?: "default" | "sm"
  }

function AlertDialog({ container, ...props }: AlertDialogProps) {
  return (
    <AlertDialogPrimitive
      container={container === undefined ? bodyContainer() : container}
      {...props}
    />
  )
}

function AlertDialogTrigger({
  nativeButton: _n,
  render,
  ...props
}: AlertDialogTriggerProps) {
  return (
    <AlertDialogTriggerPrimitive
      {...props}
      render={authorWins(
        "button",
        { "data-slot": "alert-dialog-trigger" },
        plainTriggerButton(render)
      )}
    />
  )
}

/* Base UI's Portal. The root's `container` (<body> by default) already moves
   the popup, so this only keeps the export. */
function AlertDialogPortal({
  children,
}: {
  children?: React.ReactNode
  container?: unknown
  keepMounted?: boolean
}) {
  return <>{children}</>
}

function AlertDialogOverlay({
  className,
  render,
  ...props
}: AlertDialogOverlayProps) {
  return (
    <AlertDialogBackdropPrimitive
      className={cn("ds-alert-dialog-overlay", className)}
      {...props}
      render={authorWins(
        "div",
        { "data-slot": "alert-dialog-overlay" },
        render
      )}
    />
  )
}

function AlertDialogContent({
  className,
  size = "default",
  render,
  ...props
}: AlertDialogContentProps) {
  return (
    <AlertDialogPortal>
      <AlertDialogOverlay />
      <AlertDialogContentPrimitive
        data-size={size}
        className={cn("ds-alert-dialog-content", className)}
        {...props}
        render={authorWins(
          "div",
          { "data-slot": "alert-dialog-content" },
          render
        )}
      />
    </AlertDialogPortal>
  )
}

function AlertDialogHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn("ds-alert-dialog-header", className)}
      {...props}
    />
  )
}

function AlertDialogFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn("ds-alert-dialog-footer", className)}
      {...props}
    />
  )
}

function AlertDialogMedia({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-media"
      className={cn("ds-alert-dialog-media", className)}
      {...props}
    />
  )
}

function AlertDialogTitle({
  className,
  render,
  ...props
}: Omit<React.ComponentProps<typeof AlertDialogTitlePrimitive>, "className"> &
  Cls) {
  return (
    <AlertDialogTitlePrimitive
      className={cn("ds-alert-dialog-title", className)}
      {...props}
      render={authorWins("h2", { "data-slot": "alert-dialog-title" }, render)}
    />
  )
}

function AlertDialogDescription({
  className,
  render,
  ...props
}: Omit<
  React.ComponentProps<typeof AlertDialogDescriptionPrimitive>,
  "className"
> &
  Cls) {
  return (
    <AlertDialogDescriptionPrimitive
      className={cn("ds-alert-dialog-description", className)}
      {...props}
      render={authorWins(
        "p",
        { "data-slot": "alert-dialog-description" },
        render
      )}
    />
  )
}

function AlertDialogAction({
  className,
  ...props
}: React.ComponentProps<typeof Button>) {
  return (
    <Button
      data-slot="alert-dialog-action"
      className={cn(className)}
      {...props}
    />
  )
}

function AlertDialogCancel({
  className,
  variant = "outline",
  size = "default",
  nativeButton: _n,
  ...props
}: Omit<React.ComponentProps<typeof AlertDialogClosePrimitive>, "className"> &
  Cls &
  Pick<React.ComponentProps<typeof Button>, "variant" | "size"> & {
    /** Accepted for Base UI compatibility and ignored. */
    nativeButton?: boolean
  }) {
  return (
    <AlertDialogClosePrimitive
      className={cn(className)}
      {...props}
      render={
        <Button
          variant={variant}
          size={size}
          data-slot="alert-dialog-cancel"
        />
      }
    />
  )
}

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogTitle,
  AlertDialogTrigger,
}
