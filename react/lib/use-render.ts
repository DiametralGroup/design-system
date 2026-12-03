/* A drop-in for Base UI's `useRender` and `mergeProps`, built on UI SDK's
   `renderElement` (ADR 0004), so the presentational components that only
   needed a `render` prop no longer import Base UI. Same contract: `state`
   becomes `data-*` attributes (true → "", falsy → omitted), `props` win over
   them, and `render` takes an element or a `(props, state)` function. */

import type * as React from "react"
import { mergeProps, renderElement } from "@ui-sdk/react/primitive"

type RenderFn<State> = (
  props: React.HTMLAttributes<any> & { ref?: React.Ref<any> },
  state: State
) => React.ReactElement

function stateAttributes(state: Record<string, unknown> | undefined) {
  const attrs: Record<string, string> = {}
  for (const key in state) {
    const value = state[key]
    if (value === true) attrs[`data-${key.toLowerCase()}`] = ""
    else if (value) attrs[`data-${key.toLowerCase()}`] = String(value)
  }
  return attrs
}

function useRender<State extends Record<string, unknown> = {}>(params: {
  defaultTagName?: keyof React.JSX.IntrinsicElements
  props?: Record<string, unknown>
  render?: React.ReactElement | RenderFn<State>
  state?: State
}): React.ReactElement {
  const { defaultTagName = "div", props, render, state } = params
  return renderElement(
    defaultTagName,
    { ...stateAttributes(state), ...props },
    render as Parameters<typeof renderElement>[2],
    state
  )
}

// eslint-disable-next-line @typescript-eslint/no-namespace
declare namespace useRender {
  type ComponentProps<
    ElementType extends React.ElementType,
    State = {},
  > = React.ComponentPropsWithRef<ElementType> & {
    render?: React.ReactElement | RenderFn<State>
  }
}

/** Base UI's typed signature, kept so call sites read the same. */
const typedMergeProps = mergeProps as <
  _Tag extends keyof React.JSX.IntrinsicElements = "div",
>(
  ...sources: Array<Record<string, any> | undefined>
) => Record<string, any>

export { typedMergeProps as mergeProps, useRender }
