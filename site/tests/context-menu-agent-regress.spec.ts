// ContextMenu moved from Base UI's context menu to UI SDK's menu with its
// context-menu trigger (ADR 0004). It must keep opening at the pointer on a
// right-click, the menu keyboard contract once open (focus on the first item,
// arrows move, Escape closes), its slots, and fire an item's onClick exactly
// once. It must now be visible to the agent bridge: readable through
// snapshot(), operable through act(), with allow() able to refuse a step.

import { expect, test, type Page } from "@playwright/test"

import { routePath, settle } from "./harness"

test.beforeEach(async ({ page }) => {
  await page.goto(routePath("/docs/context-menu"))
  await settle(page)
})

const area = (page: Page) =>
  page.locator('[data-slot="context-menu-trigger"]', {
    hasText: "Q3 review.pptx",
  })
const menu = (page: Page) => page.getByRole("menu")
const history = (page: Page) => page.getByLabel("File history")

test.describe("context menu keyboard, focus and ARIA", () => {
  test("a right-click opens it at the pointer, focus moves in, Escape closes", async ({
    page,
  }) => {
    await area(page).scrollIntoViewIfNeeded()
    const box = (await area(page).boundingBox())!
    await page.mouse.click(box.x + 40, box.y + 20, { button: "right" })

    await expect(menu(page)).toBeVisible()
    await expect(menu(page)).toHaveAttribute("data-slot", "context-menu-content")
    await expect(menu(page)).toHaveClass(/ds-context-menu-content\b/)
    const popup = (await menu(page).boundingBox())!
    // At the pointer, not at the trigger's edge.
    expect(Math.abs(popup.x - (box.x + 40))).toBeLessThan(12)
    expect(Math.abs(popup.y - (box.y + 20))).toBeLessThan(12)
    await expect(area(page)).toHaveAttribute("data-popup-open", "")

    const items = menu(page).getByRole("menuitem")
    await expect(items).toHaveCount(3)
    await expect(items.first()).toHaveAttribute("data-slot", "context-menu-item")
    await expect(items.nth(2)).toHaveAttribute("data-variant", "destructive")
    await page.keyboard.press("ArrowDown")
    await expect(items.first()).toBeFocused()
    await page.keyboard.press("ArrowDown")
    await expect(items.nth(1)).toBeFocused()

    await page.keyboard.press("Escape")
    await expect(menu(page)).toHaveCount(0)
    await expect(area(page)).not.toHaveAttribute("data-popup-open", "")
  })

  test("an item's onClick fires once for Enter and once for a click", async ({
    page,
  }) => {
    await area(page).click({ button: "right" })
    await page.keyboard.press("ArrowDown")
    await expect(menu(page).getByRole("menuitem").first()).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(menu(page)).toHaveCount(0)
    await expect(history(page)).toHaveText("Opened")

    await area(page).click({ button: "right" })
    await menu(page).getByRole("menuitem", { name: "Duplicate" }).click()
    await expect(menu(page)).toHaveCount(0)
    await expect(history(page)).toHaveText("Opened, Duplicated")
  })
})

test.describe("context menu through the agent bridge", () => {
  test("snapshot reads the menu by its trigger, closed, with setOpen and press", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    expect(snapshot).toEqual([
      {
        component: "menu",
        label: "Q3 review.pptx",
        open: false,
        actions: ["setOpen", "press"],
      },
    ])
  })

  test("act opens the menu and presses an item: its onClick runs once", async ({
    page,
  }) => {
    await page
      .getByRole("button", { name: "Agent: duplicate the file" })
      .click()
    const done = page.getByRole("status").filter({ hasText: "Done" })
    await expect(done).toContainText("The agent chose Duplicate.")
    await expect(history(page)).toHaveText("Duplicated")
    await expect(page.getByText(/Menu (opened|closed) by the agent/)).toBeVisible()
  })

  test("allow() refuses pressing Delete: nothing is deleted", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: delete the file" }).click()
    const refused = page.getByRole("status").filter({ hasText: "Refused" })
    await expect(refused).toBeVisible()
    await expect(refused).toContainText("Q3 review.pptx was not deleted")
    await expect(history(page)).toHaveText("Nothing done to the file yet.")
  })
})
