// NavigationMenu on UI SDK (ADR 0004). It must keep the keyboard, focus and
// ARIA contract the Base UI navigation menu had (a nav landmark of disclosure
// buttons, Enter opening a panel with aria-expanded, Tab moving into the
// panel's links, Escape closing it and returning focus to its trigger, hover
// opening it) and the state attributes its CSS selects, and be visible to the
// agent bridge: readable through snapshot(), operable through act(), with
// allow() able to refuse a step. The "Operated by an agent" example drives the
// real bridge.

import { expect, test } from "@playwright/test"

import { routePath, settle } from "./harness"

test.beforeEach(async ({ page }) => {
  await page.goto(routePath("/docs/navigation-menu"))
  await settle(page)
})

const docs = (page: import("@playwright/test").Page) =>
  page.getByRole("navigation", { name: "Docs", exact: true })

test.describe("navigation menu keyboard, focus and ARIA", () => {
  test("a named nav of disclosure buttons", async ({ page }) => {
    const nav = docs(page)
    await expect(nav).toHaveAttribute("data-slot", "navigation-menu")
    const trigger = nav.getByRole("button", { name: "Components" })
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await expect(trigger).toHaveAttribute("data-slot", "navigation-menu-trigger")
  })

  test("Enter opens the panel, Tab enters it, Escape returns to the trigger", async ({
    page,
  }) => {
    const trigger = docs(page).getByRole("button", { name: "Components" })
    await trigger.focus()
    await page.keyboard.press("Enter")
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await expect(trigger).toHaveAttribute("data-popup-open", "")
    await expect(trigger).toBeFocused()

    const popup = page.locator(".ds-navigation-menu-popup[data-open]")
    await expect(popup).toBeVisible()
    const content = popup.locator('[data-slot="navigation-menu-content"]')
    await expect(content).toHaveAttribute(
      "id",
      (await trigger.getAttribute("aria-controls"))!
    )

    await page.keyboard.press("Tab")
    await expect(popup.getByRole("link", { name: "Button" })).toBeFocused()

    await page.keyboard.press("Escape")
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await expect(trigger).not.toHaveAttribute("data-popup-open", "")
    await expect(trigger).toBeFocused()
  })

  test("arrow keys move between the triggers", async ({ page }) => {
    const nav = docs(page)
    await nav.getByRole("button", { name: "Guides" }).focus()
    await page.keyboard.press("ArrowRight")
    await expect(nav.getByRole("button", { name: "Components" })).toBeFocused()
  })

  test("hovering a trigger opens its panel under it", async ({ page }) => {
    const trigger = docs(page).getByRole("button", { name: "Guides" })
    await trigger.hover()
    const popup = page.locator(".ds-navigation-menu-popup[data-open]")
    await expect(popup).toBeVisible()
    await expect(popup.getByRole("link", { name: "Installation" })).toBeVisible()
    const t = (await trigger.boundingBox())!
    const p = (await popup.boundingBox())!
    expect(Math.round(p.y - (t.y + t.height))).toBe(8)
    expect(Math.round(p.x)).toBe(Math.round(t.x))
  })
})

test.describe("navigation menu through the agent bridge", () => {
  test("snapshot reads the menu by its label", async ({ page }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    expect(snapshot).toHaveLength(1)
    expect(snapshot[0]).toMatchObject({
      label: "Docs",
      component: "navigation-menu",
    })
    expect(snapshot[0].value ?? null).toBe(null)
    expect(snapshot[0].actions).toContain("setValue")
  })

  test("act opens an item and the app sees the agent as the source", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: open Components" }).click()
    await expect(
      page.getByRole("status").filter({ hasText: "Done" })
    ).toBeVisible()
    await expect(
      docs(page).getByRole("button", { name: "Components" })
    ).toHaveAttribute("aria-expanded", "true")
    await expect(page.getByText("components opened by the agent")).toBeVisible()
  })

  test("allow() refuses the step: the menu stays closed and the refusal shows", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: open Billing" }).click()
    const refused = page.getByRole("status").filter({ hasText: "Refused" })
    await expect(refused).toBeVisible()
    await expect(
      docs(page).getByRole("button", { name: "Billing" })
    ).toHaveAttribute("aria-expanded", "false")
    await expect(page.getByText("No change by the agent yet.")).toBeVisible()
  })
})
