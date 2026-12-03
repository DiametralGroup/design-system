/* Base UI shapes kept over UI SDK's list popups (Combobox, Autocomplete),
   ADR 0004. Base UI took the collection as `items` on the root and rendered
   it through a function child of the list (and of a group's Collection);
   UI SDK filters the items it finds rendered. These helpers keep the first
   shape on top of the second, and bridge the `data-empty` the CSS selects on
   the popup and the list (UI SDK sets it only on the Empty part). */

import * as React from "react"

/** Base UI's collection: strings, `{ value, label }` objects, or groups of
    either as `{ value, items }`. */
export type ListItems = ReadonlyArray<unknown>

type Labelled = { value?: unknown; label?: unknown; items?: unknown }

const isObject = (value: unknown): value is Labelled =>
  typeof value === "object" && value !== null

/** The string an item is known by: itself, or its `value`/`id`. */
export const keyOf = (value: unknown) =>
  isObject(value)
    ? String(value.value ?? (value as { id?: unknown }).id ?? "")
    : String(value ?? "")

/** A value → label lookup over `items`, groups included. */
export function labelsOf(items: ListItems | undefined) {
  const map = new Map<string, string>()
  const walk = (list: ReadonlyArray<unknown>) => {
    for (const item of list) {
      if (isObject(item) && Array.isArray(item.items)) walk(item.items)
      else if (isObject(item) && typeof item.label === "string")
        map.set(keyOf(item), item.label)
    }
  }
  if (items) walk(items)
  return (value: unknown): string | undefined =>
    isObject(value) && typeof value.label === "string"
      ? value.label
      : map.get(keyOf(value))
}

/** Calls a Base UI function child once per item, keyed. */
export function renderEach(
  items: ListItems | undefined,
  render: (item: any, index: number) => React.ReactNode
) {
  return (items ?? []).map((item, index) => (
    <React.Fragment key={keyOf(item) || index}>
      {render(item, index)}
    </React.Fragment>
  ))
}

/** The `items` of the nearest group, for its Collection's function child. */
export const GroupItemsContext = React.createContext<ListItems | undefined>(
  undefined
)

export function Collection({
  children,
}: {
  children: (item: any, index: number) => React.ReactNode
}) {
  return <>{renderEach(React.useContext(GroupItemsContext), children)}</>
}

/* -- data-empty ----------------------------------------------------------- */

const ReportEmpty = React.createContext<(empty: boolean) => void>(() => {})
const EmptyState = React.createContext(false)

/** Wraps a popup's children; returns the `data-empty` value for the popup. */
export function useEmptyBridge() {
  const [empty, setEmpty] = React.useState(false)
  const wrap = (children: React.ReactNode) => (
    <ReportEmpty.Provider value={setEmpty}>
      <EmptyState.Provider value={empty}>{children}</EmptyState.Provider>
    </ReportEmpty.Provider>
  )
  return { dataEmpty: empty ? "" : undefined, wrap }
}

/** The `data-empty` value for a list inside a bridged popup. */
export function useListEmpty() {
  return React.useContext(EmptyState) ? "" : undefined
}

/** A ref for the Empty part: mirrors its `data-empty` up to the popup. */
export function useEmptyReporter() {
  const report = React.useContext(ReportEmpty)
  return React.useCallback(
    (el: HTMLElement | null) => {
      if (!el) return
      const sync = () => report(el.hasAttribute("data-empty"))
      sync()
      const observer = new MutationObserver(sync)
      observer.observe(el, { attributeFilter: ["data-empty"] })
      return () => {
        observer.disconnect()
        report(false)
      }
    },
    [report]
  )
}

/* -- positioning ---------------------------------------------------------- */

export type BaseSide =
  | "top"
  | "bottom"
  | "left"
  | "right"
  | "inline-start"
  | "inline-end"

/** Base UI's logical sides, mapped to the reading direction. */
export function physicalSide(side: BaseSide) {
  const rtl =
    typeof document !== "undefined" && document.documentElement.dir === "rtl"
  if (side === "inline-start") return rtl ? "right" : "left"
  if (side === "inline-end") return rtl ? "left" : "right"
  return side
}

/** Base UI portaled popups to <body>; UI SDK renders them in place, where a
    parent's rules (a Field's `> * { width: 100% }`) would reach them. */
export function bodyContainer() {
  return typeof document !== "undefined" ? document.body : undefined
}

/** Joins a caller's ref with a callback ref that may return a cleanup. */
export function mergeRefs<T>(
  ...refs: Array<React.Ref<T> | undefined>
): React.RefCallback<T> {
  return (el) => {
    const cleanups: Array<() => void> = []
    for (const ref of refs) {
      if (typeof ref === "function") {
        const cleanup = ref(el)
        cleanups.push(typeof cleanup === "function" ? cleanup : () => ref(null))
      } else if (ref) {
        ref.current = el
        cleanups.push(() => (ref.current = null))
      }
    }
    return () => cleanups.forEach((cleanup) => cleanup())
  }
}
