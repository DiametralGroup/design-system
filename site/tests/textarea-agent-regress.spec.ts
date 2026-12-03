// Textarea moved from a bare <textarea> to UI SDK (ADR 0004). It must keep the
// native multi-line contract (a named textbox, Enter adds a line, the `rows`
// floor) and now be visible to the agent bridge: readable through snapshot(),
// rewritten through act(), with allow() able to refuse a step.

import { expect, test } from "@playwright/test"

import { routePath, settle } from "./harness"

test.beforeEach(async ({ page }) => {
  await page.goto(routePath("/docs/textarea"))
  await settle(page)
})

test.describe("textarea keyboard, focus and ARIA", () => {
  test("is a named multi-line textbox with its data-slot", async ({ page }) => {
    const notes = page.getByRole("textbox", { name: "Speaker notes" })
    await expect(notes).toHaveAttribute("data-slot", "textarea")
    await expect(notes).toHaveClass(/ds-textarea/)
    expect(await notes.evaluate((el) => el.tagName)).toBe("TEXTAREA")
  })

  test("Enter adds a line and Tab moves on", async ({ page }) => {
    const notes = page.getByRole("textbox", { name: "Speaker notes" })
    await notes.focus()
    await page.keyboard.press("End")
    await page.keyboard.press("Enter")
    await page.keyboard.type("Then Q4.")
    await expect(notes).toHaveValue("Open with the Q3 numbers.\nThen Q4.")
    await page.keyboard.press("Tab")
    await expect(
      page.getByRole("textbox", { name: "Legal disclaimer" })
    ).toBeFocused()
  })

  test("rows still sets a height floor", async ({ page }) => {
    const notes = page.getByRole("textbox", { name: "Speaker notes" })
    const minHeight = await notes.evaluate((el) => getComputedStyle(el).minHeight)
    expect(parseFloat(minHeight)).toBeGreaterThan(40)
  })
})

test.describe("textarea through the agent bridge", () => {
  test("snapshot reads each textarea by its label and value", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    expect(snapshot.map((entry: { label: string }) => entry.label)).toEqual([
      "Speaker notes",
      "Legal disclaimer",
    ])
    expect(snapshot[1]).toMatchObject({ value: "Figures are unaudited." })
    expect(snapshot[0].actions).toContain("setValue")
  })

  test("act rewrites it and the app sees the agent as the source", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: rewrite the notes" }).click()
    await expect(
      page.getByRole("textbox", { name: "Speaker notes" })
    ).toHaveValue("Open with the Q3 numbers, then the roadmap.")
    await expect(page.getByText("Speaker notes changed by the agent")).toBeVisible()
  })

  test("allow() refuses the step: the disclaimer stays", async ({ page }) => {
    await page
      .getByRole("button", { name: "Agent: clear the disclaimer" })
      .click()
    const refused = page.getByRole("status").filter({ hasText: "Refused" })
    await expect(refused).toContainText("Legal disclaimer stays as it was")
    await expect(
      page.getByRole("textbox", { name: "Legal disclaimer" })
    ).toHaveValue("Figures are unaudited.")
  })
})
