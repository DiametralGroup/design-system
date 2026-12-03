// SpeedDial moved from Base UI's menu to UI SDK's (ADR 0004). It must keep its
// menu keyboard contract — Enter opens on the first action, arrows move,
// Escape closes and returns focus to the trigger — its glyph swap off
// aria-expanded, its slots, and fire an action's onClick exactly once. It must
// now be visible to the agent bridge: readable through snapshot(), operable
// through act(), with allow() able to refuse a step.

import { expect, test, type Page } from "@playwright/test"

import { routePath, settle } from "./harness"

test.beforeEach(async ({ page }) => {
  await page.goto(routePath("/docs/speed-dial"))
  await settle(page)
})

const dial = (page: Page) =>
  page.getByRole("button", { name: "Report actions", exact: true })
const actions = (page: Page) => page.getByRole("menu")
const history = (page: Page) => page.getByLabel("Report history")

test.describe("speed dial keyboard, focus and ARIA", () => {
  test("Enter opens on the first action, arrows move, Escape returns focus", async ({
    page,
  }) => {
    const trigger = dial(page)
    await trigger.focus()
    await page.keyboard.press("Shift+Tab")
    await page.keyboard.press("Tab")
    await expect(trigger).toBeFocused()
    await expect(trigger).toHaveAttribute("data-slot", "speed-dial")
    await expect(trigger).toHaveClass(/\bds-button\b/)
    await expect(trigger).toHaveAttribute("aria-expanded", "false")

    await page.keyboard.press("Enter")
    await expect(actions(page)).toBeVisible()
    await expect(actions(page)).toHaveAttribute("data-slot", "speed-dial-actions")
    await expect(actions(page)).toHaveClass(/ds-speed-dial-actions\b/)
    await expect(actions(page)).toHaveAttribute("data-side", "bottom")
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await expect(trigger.locator(".ds-speed-dial-icon-close")).toBeVisible()

    const items = actions(page).getByRole("menuitem")
    await expect(items).toHaveCount(3)
    await expect(items.first()).toHaveAttribute("data-slot", "speed-dial-action")
    await expect(items.first()).toBeFocused()
    await page.keyboard.press("ArrowDown")
    await expect(items.nth(1)).toBeFocused()

    await page.keyboard.press("Escape")
    await expect(actions(page)).toHaveCount(0)
    await expect(trigger).toBeFocused()
    await expect(trigger.locator(".ds-speed-dial-icon-close")).toBeHidden()
  })

  test("an action's onClick fires once for Enter and once for a click", async ({
    page,
  }) => {
    await dial(page).focus()
    await page.keyboard.press("Enter")
    await expect(actions(page).getByRole("menuitem").first()).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(actions(page)).toHaveCount(0)
    await expect(history(page)).toHaveText("Link copied")

    await dial(page).click()
    await actions(page).getByRole("menuitem", { name: "Archive" }).click()
    await expect(actions(page)).toHaveCount(0)
    await expect(history(page)).toHaveText("Link copied, Archived")
  })
})

test.describe("speed dial through the agent bridge", () => {
  test("snapshot reads the dial by its label, closed, with setOpen and press", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    expect(snapshot).toEqual([
      {
        component: "menu",
        label: "Report actions",
        open: false,
        actions: ["setOpen", "press"],
      },
    ])
  })

  test("act opens the dial and presses an action: its onClick runs once", async ({
    page,
  }) => {
    await page
      .getByRole("button", { name: "Agent: archive the report" })
      .click()
    const done = page.getByRole("status").filter({ hasText: "Done" })
    await expect(done).toContainText("The agent chose Archive.")
    await expect(history(page)).toHaveText("Archived")
    await expect(
      page.getByText(/Report actions (opened|closed) by the agent/)
    ).toBeVisible()
  })

  test("allow() refuses pressing Delete report: nothing is deleted", async ({
    page,
  }) => {
    await page
      .getByRole("button", { name: "Agent: delete the report" })
      .click()
    const refused = page.getByRole("status").filter({ hasText: "Refused" })
    await expect(refused).toBeVisible()
    await expect(refused).toContainText("Delete report did not run")
    await expect(history(page)).toHaveText("Nothing done to the report yet.")
  })
})
