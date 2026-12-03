"use client"

// Owned here since ADR 0004: built on UI SDK rather than incoming's Base UI
// avatar, the last Base UI imports to go. Same exports, `.ds-avatar*` classes
// and `data-slot`s. Not interactive, so it has no agent demo.
import * as React from "react"
import {
  Avatar as AvatarRoot,
  AvatarFallback as AvatarFallbackPrimitive,
  AvatarImage as AvatarImagePrimitive,
} from "@ui-sdk/react/avatar"

import { cn } from "../lib/utils.js"

function Avatar({
  className,
  size = "default",
  ...props
}: Omit<React.ComponentProps<typeof AvatarRoot>, "className"> & {
  className?: string
  size?: "default" | "sm" | "lg"
}) {
  return (
    <AvatarRoot
      data-slot="avatar"
      data-size={size}
      className={cn("ds-avatar", className)}
      {...props}
    />
  )
}

function AvatarImage({
  className,
  ...props
}: Omit<React.ComponentProps<typeof AvatarImagePrimitive>, "className"> & {
  className?: string
}) {
  return (
    <AvatarImagePrimitive
      data-slot="avatar-image"
      className={cn("ds-avatar-image", className)}
      {...props}
    />
  )
}

function AvatarFallback({
  className,
  ...props
}: Omit<React.ComponentProps<typeof AvatarFallbackPrimitive>, "className"> & {
  className?: string
}) {
  return (
    <AvatarFallbackPrimitive
      data-slot="avatar-fallback"
      className={cn("ds-avatar-fallback", className)}
      {...props}
    />
  )
}

function AvatarBadge({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="avatar-badge"
      className={cn("ds-avatar-badge", className)}
      {...props}
    />
  )
}

function AvatarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="avatar-group"
      className={cn("ds-avatar-group", className)}
      {...props}
    />
  )
}

function AvatarGroupCount({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="avatar-group-count"
      className={cn("ds-avatar-group-count", className)}
      {...props}
    />
  )
}

export {
  Avatar,
  AvatarImage,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarBadge,
}
