/* A popup trigger rendered as `render={<Button … />}` (ADR 0004).

   Since Button moved to UI SDK it is a primitive of its own, so a Dialog or
   Popover trigger rendered through it put two components on one element: the
   agent bridge listed "Rename slide" twice, once as a `button` with `press`
   and once as the `dialog` with `setOpen`/`press`. A trigger already is a
   button to the bridge, so when its `render` is a Button element this swaps it
   for a plain <button> carrying the same `.ds-button` classes and props. Any
   other `render` passes through untouched. */

import * as React from "react"
import { mergeProps, type RenderProp } from "@ui-sdk/react/primitive"

import { Button, buttonVariants, type ButtonProps } from "../components/button.js"
import { cn } from "./utils.js"

export function plainTriggerButton<State>(
  render: RenderProp<State> | undefined
): RenderProp<State> | undefined {
  if (!React.isValidElement(render) || render.type !== Button) return render
  const {
    variant,
    size,
    tone,
    className,
    loading,
    block,
    nativeButton: _nativeButton,
    children,
    onClick,
    ...rest
  } = render.props as ButtonProps
  return (props) => {
    const merged = mergeProps(props, rest, {
      onClick: onClick as React.MouseEventHandler<HTMLButtonElement> | undefined,
    }) as React.ComponentProps<"button">
    return (
      <button
        {...merged}
        disabled={merged.disabled || loading || undefined}
        aria-busy={loading || undefined}
        className={cn(
          buttonVariants({ variant, size, tone, className }),
          loading && "ds-button--loading",
          block && "ds-button--block",
          (props as { className?: string }).className
        )}
      >
        {(props as { children?: React.ReactNode }).children ?? children}
      </button>
    )
  }
}
