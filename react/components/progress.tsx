"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// progress, so the agent bridge reads its value (a progress bar has no
// actions). `value={null}` is still the indeterminate state. Same
// exports, same `.ds-progress*` classes and `data-slot`s, same `tone` axis and
// value/min/max/format props.
import * as React from "react"
import {
  Progress as ProgressPrimitive,
  ProgressIndicator as ProgressIndicatorPrimitive,
  ProgressLabel as ProgressLabelPrimitive,
  ProgressTrack as ProgressTrackPrimitive,
  ProgressValue as ProgressValuePrimitive,
} from "@ui-sdk/react/progress"
import { cva, type VariantProps } from "class-variance-authority"

import { authorWins } from "../lib/ui-sdk.js"
import { cn } from "../lib/utils.js"

// Mirrors meter.tsx: --tone on the root, read by the indicator the composed
// <Progress> renders for you. Unset by default, so the bar stays --primary.
const progressVariants = cva("ds-progress", {
  variants: {
    tone: {
      neutral: "ds-progress--tone-neutral",
      success: "ds-progress--tone-success",
      warning: "ds-progress--tone-warning",
      danger: "ds-progress--tone-danger",
      critical: "ds-progress--tone-critical",
      info: "ds-progress--tone-info",
    },
  },
})

// DiametralGroup addition: the tone union as a named export.
export type ProgressTone = NonNullable<VariantProps<typeof progressVariants>["tone"]>

type Slotted = { className?: string; "data-slot"?: string }

// DiametralGroup addition: the props type, named for callers.
export type ProgressProps = Omit<
  React.ComponentProps<typeof ProgressPrimitive>,
  "className" | "children"
> &
  VariantProps<typeof progressVariants> &
  Slotted & { children?: React.ReactNode }

function Progress({
  className,
  children,
  tone,
  render,
  "data-slot": dataSlot = "progress",
  ...props
}: ProgressProps) {
  return (
    <ProgressPrimitive
      className={cn(progressVariants({ tone }), className)}
      {...props}
      render={authorWins("div", { "data-slot": dataSlot }, render)}
    >
      {children}
      <ProgressTrack>
        <ProgressIndicator />
      </ProgressTrack>
    </ProgressPrimitive>
  )
}

function ProgressTrack({
  className,
  render,
  ...props
}: Omit<React.ComponentProps<typeof ProgressTrackPrimitive>, "className"> &
  Slotted) {
  return (
    <ProgressTrackPrimitive
      className={cn("ds-progress-track", className)}
      {...props}
      render={authorWins("div", { "data-slot": "progress-track" }, render)}
    />
  )
}

function ProgressIndicator({
  className,
  render,
  ...props
}: Omit<React.ComponentProps<typeof ProgressIndicatorPrimitive>, "className"> &
  Slotted) {
  return (
    <ProgressIndicatorPrimitive
      className={cn("ds-progress-indicator", className)}
      {...props}
      render={authorWins("div", { "data-slot": "progress-indicator" }, render)}
    />
  )
}

function ProgressLabel({
  className,
  render,
  ...props
}: Omit<React.ComponentProps<typeof ProgressLabelPrimitive>, "className"> &
  Slotted) {
  return (
    <ProgressLabelPrimitive
      className={cn("ds-progress-label", className)}
      {...props}
      render={authorWins("span", { "data-slot": "progress-label" }, render)}
    />
  )
}

/** Base UI's function child: the formatted value and the raw one. While indeterminate,
    `formatted` is the string "indeterminate", as Base UI's was. */
type ProgressValueRender = (formatted: string, value: number | null) => React.ReactNode

function ProgressValue({
  className,
  render,
  children,
  ...props
}: Omit<
  React.ComponentProps<typeof ProgressValuePrimitive>,
  "className" | "children"
> &
  Slotted & { children?: React.ReactNode | ProgressValueRender }) {
  return (
    <ProgressValuePrimitive
      className={cn("ds-progress-value", className)}
      {...props}
      render={authorWins("span", { "data-slot": "progress-value" }, render)}
    >
      {typeof children === "function"
        ? (state) => children(state.value === null ? "indeterminate" : state.text, state.value)
        : children}
    </ProgressValuePrimitive>
  )
}

export {
  Progress,
  ProgressTrack,
  ProgressIndicator,
  ProgressLabel,
  ProgressValue,
  progressVariants,
}
