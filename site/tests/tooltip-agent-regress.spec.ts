// Tooltip moved to UI SDK (ADR 0004). tooltip-regress.spec.ts keeps the
// accessibility contract (named triggers, no dangling role=tooltip, Escape,
// hoverable). This spec pins the keyboard and ARIA behaviour UI SDK brings, and
// the agent bridge: readable through snapshot(), openable through act(), with
// allow() able to refuse a step.

import { expect, test, type Page } from "@playwright/test"

import { routePath, settle } from "./harness"

test.beforeEach(async ({ page }) => {
  await page.goto(routePath("/docs/tooltip"))
  await settle(page)
})

const undo = (page: Page) =>
  page.getByRole("button", { name: "Undo", exact: true })
const tip = (page: Page, text: string) =>
  page.locator('[data-slot="tooltip-content"]').filter({ hasText: text })

test.describe("tooltip keyboard, focus and ARIA", () => {
  test("Tab onto the trigger opens it at once; Tab away closes it", async ({
    page,
  }) => {
    await undo(page).focus()
    await page.keyboard.press("Shift+Tab")
    await page.keyboard.press("Tab")
    await expect(undo(page)).toBeFocused()

    const content = tip(page, "Undo")
    await expect(content).toBeVisible()
    await expect(content).toHaveAttribute("role", "tooltip")
    await expect(content).toHaveAttribute("data-side", "top")
    await expect(content.locator(".ds-tooltip-arrow")).toHaveAttribute(
      "data-side",
      "top"
    )

    await page.keyboard.press("Tab")
    await expect(content).toBeHidden()
  })

  test("the tooltip is wired to its trigger, not left dangling", async ({
    page,
  }) => {
    const id = await tip(page, "Undo").getAttribute("id")
    expect(id).toBeTruthy()
    const refs = [
      await undo(page).getAttribute("aria-describedby"),
      await undo(page).getAttribute("aria-labelledby"),
    ].join(" ")
    expect(refs.split(/\s+/)).toContain(id)
  })

  test("hover opens it, and leaving closes it", async ({ page }) => {
    await undo(page).hover()
    await expect(tip(page, "Undo")).toBeVisible()
    await page.mouse.move(2, 2)
    await expect(tip(page, "Undo")).toBeHidden()
  })
})

test.describe("tooltip through the agent bridge", () => {
  test("snapshot reads each tooltip by its text, closed, with setOpen", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    expect(snapshot).toEqual([
      { component: "tooltip", label: "Undo", open: false, actions: ["setOpen", "press"] },
      {
        component: "tooltip",
        label: "Delete slide",
        open: false,
        actions: ["setOpen", "press"],
      },
    ])
  })

  test("act shows the tooltip and the app sees the agent as the source", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: show Undo" }).click()
    await expect(tip(page, "Undo")).toBeVisible()
    await expect(page.getByText("Undo shown by the agent")).toBeVisible()
  })

  test("allow() refuses the step: the tooltip stays hidden", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: show Delete slide" }).click()
    const refused = page.getByRole("status").filter({ hasText: "Refused" })
    await expect(refused).toBeVisible()
    await expect(refused).toContainText("Delete slide stays hidden")
    await expect(tip(page, "Delete slide")).toBeHidden()
    await expect(page.getByText("No change yet.")).toBeVisible()
  })
})
