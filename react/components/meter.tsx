"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// meter, so the agent bridge reads its value (a meter has no actions). Same
// exports, same `.ds-meter*` classes and `data-slot`s, same `tone` axis and
// value/min/max/format props.
import * as React from "react"
import {
  Meter as MeterPrimitive,
  MeterIndicator as MeterIndicatorPrimitive,
  MeterLabel as MeterLabelPrimitive,
  MeterTrack as MeterTrackPrimitive,
  MeterValue as MeterValuePrimitive,
} from "@ui-sdk/react/meter"
import { cva, type VariantProps } from "class-variance-authority"

import { authorWins } from "../lib/ui-sdk.js"
import { cn } from "../lib/utils.js"

// Tone rides on the root as --tone so the internally-rendered indicator can
// read it — the caller never gets a handle on MeterIndicator when using the
// composed <Meter>. Left unset by default so the bar stays --primary; the
// six keys are the shared family from globals.css, the same one
// status/tag/banner read.
const meterVariants = cva("ds-meter", {
  variants: {
    tone: {
      neutral: "ds-meter--tone-neutral",
      success: "ds-meter--tone-success",
      warning: "ds-meter--tone-warning",
      danger: "ds-meter--tone-danger",
      critical: "ds-meter--tone-critical",
      info: "ds-meter--tone-info",
    },
  },
})

// DiametralGroup addition: the tone union as a named export.
export type MeterTone = NonNullable<VariantProps<typeof meterVariants>["tone"]>

type Slotted = { className?: string; "data-slot"?: string }

// DiametralGroup addition: the props type, named for callers.
export type MeterProps = Omit<
  React.ComponentProps<typeof MeterPrimitive>,
  "className" | "children"
> &
  VariantProps<typeof meterVariants> &
  Slotted & { children?: React.ReactNode }

function Meter({
  className,
  children,
  tone,
  render,
  "data-slot": dataSlot = "meter",
  ...props
}: MeterProps) {
  return (
    <MeterPrimitive
      className={cn(meterVariants({ tone }), className)}
      {...props}
      render={authorWins("div", { "data-slot": dataSlot }, render)}
    >
      {children}
      <MeterTrack>
        <MeterIndicator />
      </MeterTrack>
    </MeterPrimitive>
  )
}

function MeterTrack({
  className,
  render,
  ...props
}: Omit<React.ComponentProps<typeof MeterTrackPrimitive>, "className"> &
  Slotted) {
  return (
    <MeterTrackPrimitive
      className={cn("ds-meter-track", className)}
      {...props}
      render={authorWins("div", { "data-slot": "meter-track" }, render)}
    />
  )
}

function MeterIndicator({
  className,
  render,
  ...props
}: Omit<React.ComponentProps<typeof MeterIndicatorPrimitive>, "className"> &
  Slotted) {
  return (
    <MeterIndicatorPrimitive
      className={cn("ds-meter-indicator", className)}
      {...props}
      render={authorWins("div", { "data-slot": "meter-indicator" }, render)}
    />
  )
}

function MeterLabel({
  className,
  render,
  ...props
}: Omit<React.ComponentProps<typeof MeterLabelPrimitive>, "className"> &
  Slotted) {
  return (
    <MeterLabelPrimitive
      className={cn("ds-meter-label", className)}
      {...props}
      render={authorWins("span", { "data-slot": "meter-label" }, render)}
    />
  )
}

/** Base UI's function child: the formatted value and the raw one. */
type MeterValueRender = (formatted: string, value: number) => React.ReactNode

function MeterValue({
  className,
  render,
  children,
  ...props
}: Omit<
  React.ComponentProps<typeof MeterValuePrimitive>,
  "className" | "children"
> &
  Slotted & { children?: React.ReactNode | MeterValueRender }) {
  return (
    <MeterValuePrimitive
      className={cn("ds-meter-value", className)}
      {...props}
      render={authorWins("span", { "data-slot": "meter-value" }, render)}
    >
      {typeof children === "function"
        ? (state) => children(state.text, state.value)
        : children}
    </MeterValuePrimitive>
  )
}

export {
  Meter,
  MeterTrack,
  MeterIndicator,
  MeterLabel,
  MeterValue,
  meterVariants,
}
