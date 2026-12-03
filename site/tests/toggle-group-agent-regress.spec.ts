// ToggleGroup and Toggle moved from Base UI to UI SDK (ADR 0004). They must
// keep the toggle's keyboard, focus and ARIA contract (aria-pressed, Enter and
// Space press, one tab stop and arrows in a group) and now be visible to the
// agent bridge: readable through snapshot(), changed through act(), with
// allow() able to refuse a step. One spec covers both (Toggle is the group's
// item).

import { expect, test } from "@playwright/test"

import { routePath, settle } from "./harness"

test.describe("toggle group keyboard, focus and ARIA", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(routePath("/docs/toggle-group-primitive"))
    await settle(page)
  })

  test("items are buttons with aria-pressed and their slots", async ({
    page,
  }) => {
    const group = page.getByRole("group", { name: "Text style" })
    await expect(group).toHaveAttribute("data-slot", "toggle-group")
    const bold = group.getByRole("button", { name: "Bold" })
    await expect(bold).toHaveAttribute("aria-pressed", "true")
    await expect(bold).toHaveAttribute("data-slot", "toggle-group-item")
    await expect(bold).toHaveClass(/ds-toggle-group-item/)
    await expect(group.getByRole("button", { name: "Italic" })).toHaveAttribute(
      "aria-pressed",
      "false"
    )
  })

  test("one tab stop; arrows move; Space and Enter press", async ({ page }) => {
    const group = page.getByRole("group", { name: "Text style" })
    const bold = group.getByRole("button", { name: "Bold" })
    const italic = group.getByRole("button", { name: "Italic" })
    await bold.focus()
    await page.keyboard.press("ArrowRight")
    await expect(italic).toBeFocused()
    await page.keyboard.press("Space")
    await expect(italic).toHaveAttribute("aria-pressed", "true")
    await expect(page.getByText("Text style set to bold, italic by you")).toBeVisible()
    await page.keyboard.press("Enter")
    await expect(italic).toHaveAttribute("aria-pressed", "false")
    await page.keyboard.press("Tab")
    await expect(page.getByRole("button", { name: "Track changes" })).toBeFocused()
  })

  test("a single group swaps its pressed item", async ({ page }) => {
    const left = page.getByRole("button", { name: "Align left" }).first()
    const center = page.getByRole("button", { name: "Align center" }).first()
    await expect(left).toHaveAttribute("aria-pressed", "true")
    await center.click()
    await expect(center).toHaveAttribute("aria-pressed", "true")
    await expect(left).toHaveAttribute("aria-pressed", "false")
  })
})

test.describe("toggle group through the agent bridge", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(routePath("/docs/toggle-group-primitive"))
    await settle(page)
  })

  test("snapshot reads the group and the toggle", async ({ page }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    const group = snapshot.find((entry: { label: string }) => entry.label === "Text style")
    expect(group).toMatchObject({ value: ["bold"] })
    expect(group.actions).toContain("setValue")
    const toggle = snapshot.find(
      (entry: { label: string }) => entry.label === "Track changes"
    )
    expect(toggle.actions).toContain("setPressed")
  })

  test("act sets the group and the app sees the agent", async ({ page }) => {
    await page.getByRole("button", { name: "Agent: add italic" }).click()
    await expect(
      page
        .getByRole("group", { name: "Text style" })
        .getByRole("button", { name: "Italic" })
    ).toHaveAttribute("aria-pressed", "true")
    await expect(
      page.getByText("Text style set to bold, italic by the agent")
    ).toBeVisible()
  })

  test("allow() refuses Track changes: it stays off", async ({ page }) => {
    await page.getByRole("button", { name: "Agent: turn on tracking" }).click()
    await expect(
      page.getByRole("status").filter({ hasText: "Refused" })
    ).toContainText("Track changes stays as it was")
    await expect(
      page.getByRole("button", { name: "Track changes" })
    ).toHaveAttribute("aria-pressed", "false")
  })
})

test.describe("toggle", () => {
  test("pressing toggles aria-pressed; Enter and Space both press", async ({
    page,
  }) => {
    await page.goto(routePath("/docs/toggle"))
    await settle(page)
    const toggle = page.locator('[data-slot="toggle"]').first()
    const before = await toggle.getAttribute("aria-pressed")
    await toggle.click()
    await expect(toggle).not.toHaveAttribute("aria-pressed", before!)
    await toggle.focus()
    await page.keyboard.press("Enter")
    await expect(toggle).toHaveAttribute("aria-pressed", before!)
    await page.keyboard.press("Space")
    await expect(toggle).not.toHaveAttribute("aria-pressed", before!)
  })
})
