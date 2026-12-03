// DropdownMenu (and Menubar, composed on it) moved from Base UI's menu to UI
// SDK's (ADR 0004). It must keep the menu keyboard contract — Enter opens on
// the first item, arrows move, a submenu opens on ArrowRight and closes on
// ArrowLeft, Escape returns focus to the trigger — keep its slots, and fire an
// item's onClick exactly once for a pointer or a key. It must now be visible to
// the agent bridge: readable through snapshot(), operable through act(), with
// allow() able to refuse a step.

import { expect, test, type Page } from "@playwright/test"

import { routePath, settle } from "./harness"

test.beforeEach(async ({ page }) => {
  await page.goto(routePath("/docs/dropdown-menu"))
  await settle(page)
})

const deckActions = (page: Page) =>
  page.getByRole("button", { name: "Deck actions", exact: true })
const menu = (page: Page) => page.getByRole("menu")
const history = (page: Page) => page.getByLabel("Deck history")

async function keyboardFocus(page: Page, name: string) {
  const trigger = page.getByRole("button", { name, exact: true })
  await trigger.focus()
  await page.keyboard.press("Shift+Tab")
  await page.keyboard.press("Tab")
  await expect(trigger).toBeFocused()
  return trigger
}

test.describe("dropdown menu keyboard, focus and ARIA", () => {
  test("Enter opens on the first item, arrows move, Escape returns focus", async ({
    page,
  }) => {
    const trigger = await keyboardFocus(page, "Deck actions")
    await expect(trigger).toHaveAttribute("data-slot", "dropdown-menu-trigger")
    await expect(trigger).toHaveAttribute("aria-haspopup", "menu")
    await expect(trigger).toHaveAttribute("aria-expanded", "false")

    await page.keyboard.press("Enter")
    await expect(menu(page)).toBeVisible()
    await expect(menu(page)).toHaveAttribute("data-slot", "dropdown-menu-content")
    await expect(menu(page)).toHaveClass(/ds-dropdown-menu-content\b/)
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await expect(trigger).toHaveAttribute("data-popup-open", "")

    const items = menu(page).getByRole("menuitem")
    await expect(items).toHaveCount(3)
    await expect(items.first()).toHaveAttribute("data-slot", "dropdown-menu-item")
    await expect(items.nth(2)).toHaveAttribute("data-variant", "destructive")
    await expect(items.first()).toBeFocused()
    await page.keyboard.press("ArrowDown")
    await expect(items.nth(1)).toBeFocused()

    await page.keyboard.press("Escape")
    await expect(menu(page)).toHaveCount(0)
    await expect(trigger).toBeFocused()
    await expect(trigger).not.toHaveAttribute("data-popup-open", "")
  })

  test("an item's onClick fires once for Enter and once for a click", async ({
    page,
  }) => {
    await keyboardFocus(page, "Deck actions")
    await page.keyboard.press("Enter")
    await expect(menu(page).getByRole("menuitem").first()).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(menu(page)).toHaveCount(0)
    await expect(history(page)).toHaveText("Duplicated")

    await deckActions(page).click()
    await menu(page).getByRole("menuitem", { name: "Rename" }).click()
    await expect(menu(page)).toHaveCount(0)
    await expect(history(page)).toHaveText("Duplicated, Renamed")
  })

  test("a submenu opens on ArrowRight and closes on ArrowLeft", async ({
    page,
  }) => {
    await keyboardFocus(page, "View options")
    await page.keyboard.press("Enter")
    const sub = page.getByRole("menuitem", { name: "Export as…" })
    await sub.focus()
    await expect(sub).toHaveAttribute("data-slot", "dropdown-menu-sub-trigger")
    await page.keyboard.press("ArrowRight")
    const csv = page.getByRole("menuitem", { name: "CSV" })
    await expect(csv).toBeFocused()
    await expect(sub).toHaveAttribute("data-popup-open", "")
    await expect(
      page.locator('[data-slot="dropdown-menu-sub-content"]')
    ).toBeVisible()
    await page.keyboard.press("ArrowLeft")
    await expect(csv).toHaveCount(0)
    await expect(sub).toBeFocused()
  })

  test("checkbox and radio rows keep their roles, slots and state", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "View options", exact: true }).click()
    const grid = page.getByRole("menuitemcheckbox", { name: "Show grid" })
    await expect(grid).toHaveAttribute("data-slot", "dropdown-menu-checkbox-item")
    await expect(grid).toHaveAttribute("aria-checked", "true")
    const comfortable = page.getByRole("menuitemradio", { name: "Comfortable" })
    await expect(comfortable).toHaveAttribute("aria-checked", "true")
    await page.getByRole("menuitemradio", { name: "Compact" }).click()
    // A checkable row keeps the menu open, as Base UI's did.
    await expect(menu(page)).toBeVisible()
    await expect(comfortable).toHaveAttribute("aria-checked", "false")
    await expect(
      page.getByRole("menuitemradio", { name: "Compact" })
    ).toHaveAttribute("aria-checked", "true")
  })
})

test.describe("dropdown menu through the agent bridge", () => {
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
        label: "Deck actions",
        open: false,
        actions: ["setOpen", "press"],
      },
    ])
  })

  test("act opens the menu and presses an item: its onClick runs once", async ({
    page,
  }) => {
    await page
      .getByRole("button", { name: "Agent: duplicate the deck" })
      .click()
    const done = page.getByRole("status").filter({ hasText: "Done" })
    await expect(done).toContainText("The agent chose Duplicate.")
    await expect(history(page)).toHaveText("Duplicated")
    await expect(page.getByText(/Deck actions (opened|closed) by the agent/)).toBeVisible()
  })

  test("allow() refuses pressing Delete: nothing is deleted", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: delete the deck" }).click()
    const refused = page.getByRole("status").filter({ hasText: "Refused" })
    await expect(refused).toBeVisible()
    await expect(refused).toContainText("the deck was not deleted")
    await expect(history(page)).toHaveText("Nothing done to the deck yet.")
  })
})
