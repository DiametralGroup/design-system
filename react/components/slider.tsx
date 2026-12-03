"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// slider, so the agent bridge can read and move it. Same export, same
// `.ds-slider*` classes, `data-slot`s and `data-orientation`, same value
// props. Base UI's `thumbAlignment="edge"` is kept by geometry: UI SDK
// centres thumbs on its track's ends, so its track is an unstyled rail inset
// by half a thumb, laid over the visible `.ds-slider-track` (whose
// `overflow: hidden` would clip a thumb placed inside it).
import * as React from "react"
import {
  Slider as SliderPrimitive,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  type SliderValueCommitDetails,
} from "@ui-sdk/react/slider"

import { authorWins } from "../lib/ui-sdk.js"
import { cn } from "../lib/utils.js"

type Value = number | number[]

// DiametralGroup addition: the props type, named for callers.
export type SliderProps = Omit<
  React.ComponentProps<typeof SliderPrimitive<Value>>,
  "className" | "children"
> & {
  className?: string
  children?: React.ReactNode
  /** Base UI's name for `onValueCommit`; both run. */
  onValueCommitted?: (value: Value, details: SliderValueCommitDetails) => void
  /** Accepted for Base UI compatibility and ignored: thumbs always stay
      inside the track's ends (Base UI's "edge"). */
  thumbAlignment?: "edge" | "center" | "edge-client-only"
}

const HALF_THUMB = "0.375rem" // .ds-slider-thumb is 0.75rem

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  orientation = "horizontal",
  onValueCommit,
  onValueCommitted,
  thumbAlignment: _thumbAlignment,
  render,
  // DiametralGroup addition: the slider forwards its label to each thumb's
  // native <input>, which is what takes focus.
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...props
}: SliderProps) {
  const _values = Array.isArray(value)
    ? value
    : Array.isArray(defaultValue)
      ? defaultValue
      : [(value ?? defaultValue ?? min) as number]
  const singleThumb = _values.length === 1
  const vertical = orientation === "vertical"

  return (
    <SliderPrimitive
      className={cn("ds-slider", className)}
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      orientation={orientation}
      onValueCommit={
        onValueCommit || onValueCommitted
          ? (next, details) => {
              onValueCommit?.(next, details)
              onValueCommitted?.(next, details)
            }
          : undefined
      }
      aria-label={singleThumb ? undefined : ariaLabel}
      aria-labelledby={ariaLabelledBy}
      {...props}
      render={authorWins("div", { "data-slot": "slider" }, render)}
    >
      <SliderControl className="ds-slider-control">
        <div
          data-slot="slider-track"
          data-orientation={orientation}
          className="ds-slider-track"
        >
          <SliderIndicator
            className="ds-slider-range"
            render={authorWins("div", { "data-slot": "slider-range" })}
          />
        </div>
        <SliderTrack
          // UI SDK writes `position: relative` on its track; the rail has to
          // be absolute to lie over the visible track, so its style wins.
          render={authorWins("div", {
            "data-slot": "slider-thumb-rail",
            style: {
              position: "absolute",
              ...(vertical
                ? { insetBlock: HALF_THUMB, insetInline: 0 }
                : { insetInline: HALF_THUMB, insetBlock: 0 }),
            },
          })}
        >
          {Array.from({ length: _values.length }, (_, index) => (
            <SliderThumb
              key={index}
              index={index}
              className="ds-slider-thumb"
              // A range's thumbs carry no label of their own here, so each
              // is named by the slider's label (axe needs every input named).
              aria-label={ariaLabel}
              aria-labelledby={ariaLabelledBy}
            />
          ))}
        </SliderTrack>
      </SliderControl>
    </SliderPrimitive>
  )
}

export { Slider }
