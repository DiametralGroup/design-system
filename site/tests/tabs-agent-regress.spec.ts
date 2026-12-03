// Tabs on UI SDK (ADR 0004). They must keep the keyboard, focus and ARIA
// contract the Base UI tabs had (a tablist with roving tabindex, arrows that
// move and select, the selected tab marked for the CSS) and be visible to
// the agent bridge: readable through snapshot(), switched through act(),
// with allow() able to refuse a step. The "Operated by an agent" example
// drives the real bridge. Every docs example frame (Preview/React/HTML) is
// a Tabs too, so the whole site exercises it.

import { expect, test, type Page } from "@playwright/test"

import { routePath, settle } from "./harness"

test.beforeEach(async ({ page }) => {
  await page.goto(routePath("/docs/tabs"))
  await settle(page)
})

const list = (page: Page) =>
  page.getByRole("tablist", { name: "Settings sections" })
const tab = (page: Page, name: string) =>
  list(page).getByRole("tab", { name, exact: true })

test.describe("tabs keyboard, focus and ARIA", () => {
  test("the selected tab is aria-selected, data-active and the only tab stop", async ({
    page,
  }) => {
    const account = tab(page, "Account")
    await expect(account).toHaveAttribute("aria-selected", "true")
    await expect(account).toHaveAttribute("data-active", "")
    await expect(account).toHaveAttribute("data-slot", "tabs-trigger")
    await expect(account).toHaveAttribute("tabindex", "0")
    await expect(tab(page, "Alerts")).toHaveAttribute("tabindex", "-1")
    await expect(tab(page, "Alerts")).not.toHaveAttribute("data-active", "")
    const panel = page.getByRole("tabpanel", { name: "Account" })
    await expect(panel).toHaveAttribute("data-slot", "tabs-content")
    await expect(panel).toContainText("Name, email and sign-in.")
  })

  test("arrow keys move and select; Home and End reach the ends", async ({
    page,
  }) => {
    await tab(page, "Account").focus()
    await page.keyboard.press("ArrowRight")
    await expect(tab(page, "Alerts")).toBeFocused()
    await expect(tab(page, "Alerts")).toHaveAttribute("aria-selected", "true")
    await expect(page.getByText("Alerts opened by you")).toBeVisible()
    await expect(
      page.getByRole("tabpanel", { name: "Alerts" })
    ).toContainText("What reaches you")

    await page.keyboard.press("End")
    await expect(tab(page, "Billing")).toBeFocused()
    await page.keyboard.press("Home")
    await expect(tab(page, "Account")).toBeFocused()
    await page.keyboard.press("ArrowLeft")
    await expect(tab(page, "Billing")).toBeFocused()
  })

  test("Tab leaves the list for the panel", async ({ page }) => {
    await tab(page, "Account").focus()
    await page.keyboard.press("Tab")
    await expect(page.getByRole("tabpanel", { name: "Account" })).toBeFocused()
  })

  test("the selected tab paints differently from the others", async ({
    page,
  }) => {
    const style = (name: string) =>
      tab(page, name).evaluate((el) => {
        const s = getComputedStyle(el)
        return `${s.color} ${s.backgroundColor}`
      })
    expect(await style("Account")).not.toBe(await style("Alerts"))
  })
})

test.describe("tabs through the agent bridge", () => {
  test("snapshot reads the tabs by label, value and items", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    expect(snapshot).toEqual([
      {
        label: "Settings sections",
        component: "tabs",
        value: "account",
        items: [
          { value: "account", label: "Account" },
          { value: "alerts", label: "Alerts" },
          { value: "billing", label: "Billing" },
        ],
        actions: ["setValue"],
      },
    ])
  })

  test("act selects a tab by label and the app sees the agent as the source", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: open Alerts" }).click()
    await expect(
      page.getByRole("status").filter({ hasText: "Done" })
    ).toBeVisible()
    await expect(tab(page, "Alerts")).toHaveAttribute("aria-selected", "true")
    await expect(page.getByText("Alerts opened by the agent")).toBeVisible()
  })

  test("allow() refuses the step: the tab stays put and the refusal shows", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: open Billing" }).click()
    await expect(
      page.getByRole("status").filter({ hasText: "Refused" })
    ).toBeVisible()
    await expect(tab(page, "Account")).toHaveAttribute("aria-selected", "true")
    await expect(page.getByText("No change yet.")).toBeVisible()
  })
})
