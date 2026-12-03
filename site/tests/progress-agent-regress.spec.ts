// Progress and Meter moved from Base UI to UI SDK (ADR 0004). They must keep
// their ARIA contract (role=progressbar / role=meter, named by their label,
// with value bounds and value text), Base UI's function child on the Value
// part, the indeterminate state, and now be readable by the agent bridge.
// They take no action, so an act() step on one is refused. Neither is
// focusable, so there is no keyboard contract to keep. One spec covers both.

import { expect, test } from "@playwright/test"

import { routePath, settle } from "./harness"

test.describe("progress and meter ARIA", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(routePath("/docs/progress"))
    await settle(page)
  })

  test("a progressbar named by its label, with its value", async ({ page }) => {
    const bar = page.getByRole("progressbar", { name: "Export" })
    await expect(bar).toHaveAttribute("data-slot", "progress")
    await expect(bar).toHaveAttribute("aria-valuenow", "40")
    await expect(bar).toHaveAttribute("aria-valuemax", "100")
    await expect(bar.locator('[data-slot="progress-indicator"]')).toHaveAttribute(
      "style",
      /width: 40%/
    )
    await page.getByRole("button", { name: "Advance the export" }).click()
    await expect(bar).toHaveAttribute("aria-valuenow", "60")
  })

  test("a meter named by its label, with its value", async ({ page }) => {
    const meter = page.getByRole("meter", { name: "Storage used" })
    await expect(meter).toHaveAttribute("aria-valuenow", "72")
    await expect(meter).toHaveClass(/ds-meter--tone-warning/)
  })

  test("indeterminate drops aria-valuenow and marks the indicator", async ({
    page,
  }) => {
    const bar = page.getByRole("progressbar", { name: "Indexing" })
    await expect(bar).not.toHaveAttribute("aria-valuenow", /.*/)
    await expect(
      bar.locator('[data-slot="progress-indicator"]')
    ).toHaveAttribute("data-indeterminate", "")
  })

  test("the Value part's function child still gets (formatted, value)", async ({
    page,
  }) => {
    await expect(
      page.locator('[data-slot="progress-value"]', { hasText: "Done" })
    ).toHaveCount(1)
    await expect(
      page.locator('[data-slot="progress-value"]', { hasText: "64%" }).first()
    ).toBeVisible()
  })
})

test.describe("progress and meter through the agent bridge", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(routePath("/docs/progress"))
    await settle(page)
  })

  test("snapshot reads both, with no actions", async ({ page }) => {
    await page.getByRole("button", { name: "Advance the export" }).click()
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    expect(snapshot).toEqual([
      { label: "Export", component: "progress", value: 60, actions: [] },
      { label: "Storage used", component: "meter", value: 72, actions: [] },
    ])
  })

  test("act on a reading is refused and changes nothing", async ({ page }) => {
    await page.getByRole("button", { name: "Agent: finish the export" }).click()
    await expect(
      page.getByRole("status").filter({ hasText: "Refused" })
    ).toContainText("the export stays at 40%")
    await expect(
      page.getByRole("progressbar", { name: "Export" })
    ).toHaveAttribute("aria-valuenow", "40")
  })
})
