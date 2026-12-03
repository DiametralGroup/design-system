"use client"

// Owned here since ADR 0004: built on UI SDK's radio group rather than
// incoming's Base UI one, so the agent bridge can read and set the score.
// UI SDK's own Rating nests hidden radios inside each star, which would move
// focus off `.ds-rating-item` (and its `:focus-visible` ring in css/), so each
// star stays a radio itself, as before. Same export, same `.ds-rating*`
// classes, `data-slot`s and `data-shape`, same numeric value props.
import * as React from "react"
import {
  Radio as RadioPrimitive,
  RadioGroup as RadioGroupPrimitive,
  type RadioGroupValueChangeReason,
} from "@ui-sdk/react/radio"
import type { ChangeDetails } from "@ui-sdk/core"
import { StarIcon } from "@phosphor-icons/react"

import { authorWins } from "../lib/ui-sdk.js"
import { cn } from "../lib/utils.js"

// DiametralGroup addition: the props type, named for callers.
export type RatingProps = Omit<
  React.ComponentProps<typeof RadioGroupPrimitive>,
  "value" | "defaultValue" | "onValueChange" | "className" | "children"
> & {
  className?: string
  max?: number
  shape?: "default" | "star"
  value?: number
  defaultValue?: number
  /** The new score. `details.source` is `"agent"` when the agent bridge set
      it; it is optional so `setState`-style handlers still fit. */
  onValueChange?: (
    value: number,
    details?: ChangeDetails<RadioGroupValueChangeReason>
  ) => void
  readOnly?: boolean
}

const score = (value: number) => (value > 0 ? String(value) : null)

function Rating({
  className,
  max = 5,
  shape = "default",
  value,
  defaultValue = 0,
  onValueChange,
  readOnly = false,
  disabled = false,
  render,
  ...props
}: RatingProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue)
  const [hovered, setHovered] = React.useState<number | null>(null)

  const selected = value ?? uncontrolled
  const shown = hovered ?? selected
  const interactive = !readOnly && !disabled

  return (
    <RadioGroupPrimitive
      value={score(selected)}
      disabled={disabled}
      onValueChange={(next, details) => {
        const rank = next === null ? 0 : Number(next)
        if (value === undefined) {
          setUncontrolled(rank)
        }
        onValueChange?.(rank, details)
      }}
      onMouseLeave={() => setHovered(null)}
      className={cn(
        "ds-rating",
        shape === "star" ? "ds-rating--star" : "ds-rating--default",
        className
      )}
      {...props}
      render={authorWins("div", { "data-slot": "rating" }, render)}
    >
      {Array.from({ length: max }, (_, index) => {
        const rank = index + 1

        return (
          <RadioPrimitive
            key={rank}
            data-shape={shape}
            value={String(rank)}
            disabled={!interactive}
            aria-label={String(rank)}
            onMouseEnter={interactive ? () => setHovered(rank) : undefined}
            className={cn(
              "ds-rating-item",
              rank <= shown && "ds-rating-item--active",
              interactive && shape !== "star" && "ds-rating-item--hover-lift",
              interactive ? "ds-rating-item--interactive" : "ds-rating-item--disabled"
            )}
            render={authorWins("button", { "data-slot": "rating-item" })}
          >
            {shape === "star" && (
              <StarIcon
                className="ds-rating-star-icon"
                weight={rank <= shown ? "fill" : "regular"}
              />
            )}
          </RadioPrimitive>
        )
      })}
    </RadioGroupPrimitive>
  )
}

export { Rating }
