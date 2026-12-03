"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// navigation menu, so the agent bridge can read and open it. Same exports,
// same `.ds-navigation-menu-*` classes and `data-slot`s. The root still mounts
// its own popup (NavigationMenuPositioner, now UI SDK's viewport, wearing the
// positioner and popup classes), and the state attributes the CSS selects
// under Base UI's names are bridged from UI SDK's: `data-popup-open` on the
// trigger (from `open`), `data-activation-direction` on the content (from
// `motion`), `data-active` on a link (Base UI's `active`, now UI SDK's
// `current`), `data-state` on the indicator.
import * as React from "react"
import {
  NavigationMenu as NavigationMenuPrimitive,
  NavigationMenuContent as NavigationMenuContentPrimitive,
  NavigationMenuIndicator as NavigationMenuIndicatorPrimitive,
  NavigationMenuItem as NavigationMenuItemPrimitive,
  NavigationMenuLink as NavigationMenuLinkPrimitive,
  NavigationMenuList as NavigationMenuListPrimitive,
  NavigationMenuTrigger as NavigationMenuTriggerPrimitive,
  NavigationMenuViewport as NavigationMenuViewportPrimitive,
  type NavigationMenuContentState,
  type NavigationMenuIndicatorState,
  type NavigationMenuTriggerState,
} from "@ui-sdk/react/navigation-menu"
import { renderElement, type RenderProp } from "@ui-sdk/react/primitive"
import { cva } from "class-variance-authority"

import { bodyContainer } from "../lib/list-bridge.js"
import { authorWins } from "../lib/ui-sdk.js"
import { cn } from "../lib/utils.js"
import { CaretDownIcon } from "@phosphor-icons/react"

type Align = "start" | "center" | "end"

/** A `render` that adds attributes computed from the part's state, then
    the caller's values and `render` on top (see authorWins). */
function withState<State>(
  tag: string,
  fromState: (state: State) => Record<string, unknown>,
  own: Record<string, unknown>,
  render?: RenderProp<State>
): RenderProp<State> {
  const defined: Record<string, unknown> = {}
  for (const key in own) if (own[key] !== undefined) defined[key] = own[key]
  return (props, state) =>
    renderElement(
      tag,
      { ...props, ...fromState(state), ...defined },
      render,
      state
    )
}

function NavigationMenu({
  align = "start",
  className,
  children,
  ...props
}: React.ComponentProps<typeof NavigationMenuPrimitive> & {
  /** How the popup lines up with the open trigger. */
  align?: Align
}) {
  return (
    <NavigationMenuPrimitive
      data-slot="navigation-menu"
      className={cn("ds-navigation-menu", className as string)}
      {...props}
    >
      {children as React.ReactNode}
      <NavigationMenuPositioner align={align} />
    </NavigationMenuPrimitive>
  )
}

function NavigationMenuList({
  className,
  ...props
}: React.ComponentProps<typeof NavigationMenuListPrimitive>) {
  return (
    <NavigationMenuListPrimitive
      data-slot="navigation-menu-list"
      className={cn("ds-navigation-menu-list", className as string)}
      {...props}
    />
  )
}

function NavigationMenuItem({
  className,
  ...props
}: React.ComponentProps<typeof NavigationMenuItemPrimitive>) {
  return (
    <NavigationMenuItemPrimitive
      data-slot="navigation-menu-item"
      className={cn("ds-navigation-menu-item", className as string)}
      {...props}
    />
  )
}

const navigationMenuTriggerStyle = cva("ds-navigation-menu-trigger")

function NavigationMenuTrigger({
  className,
  children,
  render,
  ...props
}: React.ComponentProps<typeof NavigationMenuTriggerPrimitive>) {
  return (
    <NavigationMenuTriggerPrimitive
      className={cn(navigationMenuTriggerStyle(), className as string)}
      {...props}
      render={withState<NavigationMenuTriggerState>(
        "button",
        (state) => ({ "data-popup-open": state.open ? "" : undefined }),
        { "data-slot": "navigation-menu-trigger" },
        render
      )}
    >
      {children as React.ReactNode}{" "}
      <CaretDownIcon
        className="ds-navigation-menu-trigger-icon"
        aria-hidden="true"
      />
    </NavigationMenuTriggerPrimitive>
  )
}

const DIRECTION = {
  "from-start": "left",
  "to-end": "left",
  "from-end": "right",
  "to-start": "right",
} as const

function NavigationMenuContent({
  className,
  render,
  ...props
}: React.ComponentProps<typeof NavigationMenuContentPrimitive>) {
  return (
    <NavigationMenuContentPrimitive
      className={cn("ds-navigation-menu-content", className as string)}
      {...props}
      render={withState<NavigationMenuContentState>(
        "div",
        (state) => ({
          "data-activation-direction": state.motion
            ? DIRECTION[state.motion]
            : undefined,
        }),
        { "data-slot": "navigation-menu-content" },
        render
      )}
    />
  )
}

/** The popup the root mounts: UI SDK's viewport, which holds the open
    content. Not something to mount yourself. */
function NavigationMenuPositioner({
  className,
  side = "bottom",
  sideOffset = 8,
  align = "start",
  alignOffset = 0,
  container,
  style,
  render,
  ...props
}: Omit<
  React.ComponentProps<typeof NavigationMenuViewportPrimitive>,
  "side"
> & {
  side?: "top" | "bottom" | "left" | "right"
}) {
  return (
    <NavigationMenuViewportPrimitive
      side={side}
      sideOffset={sideOffset}
      align={align}
      alignOffset={alignOffset}
      container={container ?? bodyContainer()}
      className={cn("ds-navigation-menu-positioner", className as string)}
      // Base UI clipped the sliding contents in an inner viewport element;
      // UI SDK's viewport is the popup itself, so it clips them.
      style={
        typeof style === "function"
          ? style
          : { overflow: "hidden", ...(style as React.CSSProperties) }
      }
      {...props}
      // UI SDK keeps the viewport in the page, `hidden`, while no panel is
      // shown; Base UI unmounted the popup. It wears the popup's surface only
      // while shown (exit animation included), as Base UI's did.
      render={(ownProps, state) =>
        renderElement(
          "div",
          {
            ...ownProps,
            className: cn(
              ownProps.className as string,
              ownProps.hidden === undefined && "ds-navigation-menu-popup"
            ),
          },
          render,
          state
        )
      }
    />
  )
}

function NavigationMenuLink({
  className,
  active,
  current,
  render,
  ...props
}: React.ComponentProps<typeof NavigationMenuLinkPrimitive> & {
  /** Base UI's name for `current`: the link is the current page. */
  active?: boolean
}) {
  const isCurrent = current ?? active
  return (
    <NavigationMenuLinkPrimitive
      current={isCurrent}
      className={cn("ds-navigation-menu-link flex p-3", className as string)}
      {...props}
      render={authorWins(
        "a",
        {
          "data-slot": "navigation-menu-link",
          "data-active": isCurrent ? "" : undefined,
        },
        render
      )}
    />
  )
}

function NavigationMenuIndicator({
  className,
  render,
  ...props
}: React.ComponentProps<typeof NavigationMenuIndicatorPrimitive>) {
  return (
    <NavigationMenuIndicatorPrimitive
      className={cn("ds-navigation-menu-indicator", className as string)}
      {...props}
      render={withState<NavigationMenuIndicatorState>(
        "div",
        (state) => ({ "data-state": state.open ? "visible" : "hidden" }),
        { "data-slot": "navigation-menu-indicator" },
        render
      )}
    >
      <div className="ds-navigation-menu-indicator-arrow" />
    </NavigationMenuIndicatorPrimitive>
  )
}

export {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
  NavigationMenuPositioner,
}
