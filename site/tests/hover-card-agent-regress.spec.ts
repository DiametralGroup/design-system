// HoverCard moved from Base UI's PreviewCard to UI SDK's hover card (ADR
// 0004). It must keep opening on hover and keyboard focus, closing on Escape
// and when the pointer leaves, and it must now be visible to the agent bridge:
// readable through snapshot(), openable through act(), with allow() able to
// refuse a step.

import { expect, test, type Page } from "@playwright/test"

import { routePath, settle } from "./harness"

test.beforeEach(async ({ page }) => {
  await page.goto(routePath("/docs/hover-card"))
  await settle(page)
})

const owner = (page: Page) =>
  page.getByRole("link", { name: "Deck owner", exact: true })
const card = (page: Page, text: string) =>
  page.locator('[data-slot="hover-card-content"]').filter({ hasText: text })

test.describe("hover card keyboard, focus and ARIA", () => {
  test("the trigger keeps its slot and opens on hover", async ({ page }) => {
    await expect(owner(page)).toHaveAttribute("data-slot", "hover-card-trigger")
    await owner(page).hover()
    const content = card(page, "Mira Okafor")
    await expect(content).toBeVisible()
    await expect(content).toHaveAttribute("data-side", "bottom")
    await expect(content).toHaveAttribute("data-open", "")
    // Opening on hover leaves focus where it was.
    await expect(owner(page)).not.toBeFocused()
  })

  test("keyboard focus opens it and Escape closes it, focus staying put", async ({
    page,
  }) => {
    await owner(page).focus()
    await page.keyboard.press("Shift+Tab")
    await page.keyboard.press("Tab")
    await expect(owner(page)).toBeFocused()
    await expect(card(page, "Mira Okafor")).toBeVisible()

    await page.keyboard.press("Escape")
    await expect(card(page, "Mira Okafor")).toHaveCount(0)
    await expect(owner(page)).toBeFocused()
  })

  test("moving the pointer away closes it", async ({ page }) => {
    await owner(page).hover()
    await expect(card(page, "Mira Okafor")).toBeVisible()
    await page.mouse.move(2, 2)
    await expect(card(page, "Mira Okafor")).toHaveCount(0)
  })
})

test.describe("hover card through the agent bridge", () => {
  test("snapshot reads each card by its trigger, closed, with setOpen", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    expect(snapshot).toEqual([
      {
        component: "hover-card",
        label: "Deck owner",
        open: false,
        actions: ["setOpen", "press"],
      },
      {
        component: "hover-card",
        label: "Client contact",
        open: false,
        actions: ["setOpen", "press"],
      },
    ])
  })

  test("act opens the card and the app sees the agent as the source", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: open Deck owner" }).click()
    await expect(card(page, "Mira Okafor")).toBeVisible()
    await expect(page.getByText("Deck owner opened by the agent")).toBeVisible()
  })

  test("allow() refuses the step: the card stays closed", async ({ page }) => {
    await page
      .getByRole("button", { name: "Agent: open Client contact" })
      .click()
    const refused = page.getByRole("status").filter({ hasText: "Refused" })
    await expect(refused).toBeVisible()
    await expect(refused).toContainText("Client contact stays closed")
    await expect(card(page, "NDA")).toHaveCount(0)
    await expect(page.getByText("No change yet.")).toBeVisible()
  })
})
