// Toolbar on UI SDK (ADR 0004). It must keep the keyboard, focus and ARIA
// contract the Base UI toolbar had (role=toolbar with aria-orientation, one
// tab stop, arrow keys roving through buttons, fields and links, separators
// running across it) and be visible to the agent bridge: each ToolbarButton
// (rendered through Button) readable through snapshot() and pressable through
// act(), with allow() able to refuse a step. The "Operated by an agent"
// example drives the real bridge.

import { expect, test } from "@playwright/test"

import { routePath, settle } from "./harness"

test.beforeEach(async ({ page }) => {
  await page.goto(routePath("/docs/toolbar"))
  await settle(page)
})

const editing = (page: import("@playwright/test").Page) =>
  page.getByRole("toolbar", { name: "Editing", exact: true })

test.describe("toolbar keyboard, focus and ARIA", () => {
  test("a named horizontal toolbar with a vertical separator", async ({
    page,
  }) => {
    const bar = editing(page)
    await expect(bar).toHaveAttribute("aria-orientation", "horizontal")
    await expect(bar).toHaveAttribute("data-slot", "toolbar")
    const separator = bar.getByRole("separator")
    await expect(separator).toHaveAttribute("aria-orientation", "vertical")
    await expect(separator).toHaveAttribute("data-slot", "toolbar-separator")
  })

  test("one tab stop; arrows rove, Tab leaves and comes back", async ({
    page,
  }) => {
    const bar = editing(page)
    await expect(bar.locator('[tabindex="0"]')).toHaveCount(1)
    await bar.getByRole("button", { name: "Undo edit" }).focus()
    await page.keyboard.press("ArrowRight")
    const redo = bar.getByRole("button", { name: "Redo edit" })
    await expect(redo).toBeFocused()
    await expect(redo).toHaveAttribute("tabindex", "0")
    await page.keyboard.press("End")
    await expect(
      bar.getByRole("button", { name: "Delete draft" })
    ).toBeFocused()

    await page.keyboard.press("Tab")
    await expect(page.getByText("Nothing pressed yet.")).toBeVisible()
    await page.keyboard.press("Shift+Tab")
    await expect(bar.getByRole("button", { name: "Delete draft" })).toBeFocused()
  })

  test("Enter presses the focused button", async ({ page }) => {
    await editing(page).getByRole("button", { name: "Redo edit" }).focus()
    await page.keyboard.press("Enter")
    await expect(page.getByText("Redo edit pressed by you")).toBeVisible()
  })

  test("a field and a link join the same ring", async ({ page }) => {
    const bar = page
      .locator('[data-slot="toolbar"]')
      .filter({ has: page.getByLabel("Filter rows") })
    await bar.getByRole("button", { name: "Search" }).focus()
    await page.keyboard.press("ArrowRight")
    const field = bar.getByLabel("Filter rows")
    await expect(field).toBeFocused()
    await expect(field).toHaveClass(/ds-input/)
    await page.keyboard.press("ArrowRight")
    await page.keyboard.press("ArrowRight")
    await expect(bar.getByRole("link", { name: "Reset" })).toBeFocused()
  })
})

test.describe("toolbar through the agent bridge", () => {
  test("snapshot lists each button by its label", async ({ page }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    const labels = snapshot.map((entry: { label: string }) => entry.label)
    expect(labels).toEqual(
      expect.arrayContaining(["Undo edit", "Redo edit", "Delete draft"])
    )
    const undo = snapshot.find(
      (entry: { label: string }) => entry.label === "Undo edit"
    )
    expect(undo.actions).toContain("press")
  })

  test("act presses a button and the app sees the agent as the source", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: press Undo" }).click()
    await expect(
      page.getByRole("status").filter({ hasText: "Done" })
    ).toBeVisible()
    await expect(page.getByText("Undo edit pressed by the agent")).toBeVisible()
  })

  test("allow() refuses the step: nothing is pressed and the refusal shows", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: press Delete" }).click()
    const refused = page.getByRole("status").filter({ hasText: "Refused" })
    await expect(refused).toBeVisible()
    // Refused by allow(), not for want of a unique target.
    await expect(refused).not.toContainText("names 2 components")
    await expect(page.getByText("Nothing pressed yet.")).toBeVisible()
  })
})
