"use client";

// Owned here since ADR 0004: built on UI SDK's number input rather than
// incoming's Base UI number field, so the agent bridge can read, set and
// step it. Same exports, same `.ds-number-field*` classes and `data-slot`s,
// same value/format/min/max/step props. The step buttons keep the ghost
// icon-button look by class rather than by rendering `Button` (a nested
// Button would show the agent a second, unrelated control).
import * as React from "react";
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
  NumberInputScrubArea,
  NumberInputScrubAreaCursor,
  type NumberInputValueChangeReason,
} from "@ui-sdk/react/number-input";
import type { CommitDetails } from "@ui-sdk/core";
import { MinusIcon, PlusIcon } from "@phosphor-icons/react";

import { authorWins } from "../lib/ui-sdk.js";
import { cn } from "../lib/utils.js";
import { buttonVariants } from "./button.js";

type Slotted = { "data-slot"?: string };

// DiametralGroup addition: the props types, named for callers.
export type NumberFieldProps = Omit<
  React.ComponentProps<typeof NumberInput>,
  "className"
> &
  Slotted & {
    className?: string;
    /** Base UI's name for `onValueCommit`; both run. */
    onValueCommitted?: (
      value: number | null,
      details: CommitDetails<NumberInputValueChangeReason>,
    ) => void;
    /** Base UI's name for `wheel`. */
    allowWheelScrub?: boolean;
    /** Accepted for Base UI compatibility and ignored: UI SDK always snaps
        committed values to steps from `min`. */
    snapOnStep?: boolean;
  };

// Base UI put the root's `id` on its input, so `<FieldLabel htmlFor>` named
// it; UI SDK keeps an `id` on the root <div>. The root hands it down instead.
const InputIdContext = React.createContext<string | undefined>(undefined);

function NumberField({
  id,
  className,
  onValueCommit,
  onValueCommitted,
  allowWheelScrub,
  snapOnStep: _snapOnStep,
  wheel,
  render,
  "data-slot": dataSlot = "number-field",
  ...props
}: NumberFieldProps) {
  return (
    <InputIdContext.Provider value={id}>
      <NumberInput
        className={cn("ds-number-field w-full", className)}
        wheel={wheel ?? allowWheelScrub}
        onValueCommit={
          onValueCommit || onValueCommitted
            ? (next, details) => {
                onValueCommit?.(next, details);
                onValueCommitted?.(next, details);
              }
            : undefined
        }
        {...props}
        render={authorWins("div", { "data-slot": dataSlot }, render)}
      />
    </InputIdContext.Provider>
  );
}

export type NumberFieldGroupProps = React.ComponentProps<
  typeof NumberInputGroup
> &
  Slotted;

function NumberFieldGroup({
  className,
  render,
  "data-slot": dataSlot = "number-field-group",
  ...props
}: NumberFieldGroupProps) {
  return (
    <NumberInputGroup
      className={cn("ds-number-field-group", className as string)}
      {...props}
      render={authorWins("div", { "data-slot": dataSlot }, render)}
    />
  );
}

export type NumberFieldInputProps = React.ComponentProps<
  typeof NumberInputControl
> &
  Slotted;

function NumberFieldInput({
  className,
  render,
  tabIndex,
  id,
  "data-slot": dataSlot = "number-field-input",
  ...props
}: NumberFieldInputProps) {
  const rootId = React.useContext(InputIdContext);
  return (
    <NumberInputControl
      className={cn(
        "ds-number-field-input px-2 text-center",
        className as string,
      )}
      {...props}
      render={authorWins(
        "input",
        { "data-slot": dataSlot, tabIndex, id: id ?? rootId },
        render,
      )}
    />
  );
}

export type NumberFieldStepProps = React.ComponentProps<
  typeof NumberInputIncrement
> &
  Slotted;

const stepClass = buttonVariants({ variant: "ghost", size: "icon-sm" });

function NumberFieldDecrement({
  className,
  children,
  render,
  "data-slot": dataSlot = "number-field-decrement",
  "aria-label": ariaLabel = "Decrease",
  ...props
}: NumberFieldStepProps) {
  return (
    <NumberInputDecrement
      aria-label={ariaLabel}
      className={cn(
        stepClass,
        "ds-number-field-decrement",
        className as string,
      )}
      {...props}
      render={authorWins("button", { "data-slot": dataSlot }, render)}
    >
      {children ?? <MinusIcon />}
    </NumberInputDecrement>
  );
}

function NumberFieldIncrement({
  className,
  children,
  render,
  "data-slot": dataSlot = "number-field-increment",
  "aria-label": ariaLabel = "Increase",
  ...props
}: NumberFieldStepProps) {
  return (
    <NumberInputIncrement
      aria-label={ariaLabel}
      className={cn(
        stepClass,
        "ds-number-field-increment",
        className as string,
      )}
      {...props}
      render={authorWins("button", { "data-slot": dataSlot }, render)}
    >
      {children ?? <PlusIcon />}
    </NumberInputIncrement>
  );
}

export type NumberFieldScrubAreaProps = Omit<
  React.ComponentProps<typeof NumberInputScrubArea>,
  "children"
> &
  Slotted & { children?: React.ReactNode };

function NumberFieldScrubArea({
  className,
  children,
  render,
  "data-slot": dataSlot = "number-field-scrub-area",
  ...props
}: NumberFieldScrubAreaProps) {
  return (
    <NumberInputScrubArea
      className={cn("ds-number-field-scrub-area", className as string)}
      {...props}
      render={authorWins("span", { "data-slot": dataSlot }, render)}
    >
      {children}
      <NumberInputScrubAreaCursor
        className="ds-number-field-scrub-area-cursor"
        render={authorWins("span", {
          "data-slot": "number-field-scrub-area-cursor",
        })}
      />
    </NumberInputScrubArea>
  );
}

export {
  NumberField,
  NumberFieldGroup,
  NumberFieldInput,
  NumberFieldDecrement,
  NumberFieldIncrement,
  NumberFieldScrubArea,
};
