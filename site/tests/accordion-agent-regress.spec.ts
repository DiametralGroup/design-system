// Accordion and Collapsible on UI SDK (ADR 0004), one family: both are
// disclosure buttons over a panel. They must keep the keyboard, focus and
// ARIA contract the Base UI versions had (a button with aria-expanded and
// aria-controls, Enter and Space toggling, the panel's data-open/data-closed
// and --accordion-panel-height for the CSS) and be visible to the agent
// bridge: readable through snapshot(), opened through act(), with allow()
// able to refuse a step. Each page's "Operated by an agent" example drives
// the real bridge.

import { expect, test, type Page } from "@playwright/test"

import { routePath, settle } from "./harness"

const status = (page: Page, text: string) =>
  page.getByRole("status").filter({ hasText: text })

test.describe("accordion", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(routePath("/docs/accordion"))
    await settle(page)
  })

  const trigger = (page: Page, name: string) =>
    page.getByRole("button", { name, exact: true })

  test("a trigger is a heading's button with aria-expanded and aria-controls", async ({
    page,
  }) => {
    const scope = trigger(page, "Scope")
    await expect(scope).toHaveAttribute("aria-expanded", "true")
    await expect(scope).toHaveAttribute("data-slot", "accordion-trigger")
    await expect(
      page.getByRole("heading", { name: "Scope", exact: true })
    ).toBeVisible()
    const panelId = await scope.getAttribute("aria-controls")
    const panel = page.locator(`[id="${panelId}"]`)
    await expect(panel).toHaveAttribute("data-slot", "accordion-content")
    await expect(panel).toHaveAttribute("data-open", "")
    await expect(panel).toHaveAttribute("role", "region")
    await expect(panel).toContainText("Two workshops")
    // The up chevron shows while open, the down one while closed.
    await expect(scope.locator(".ds-accordion-trigger-icon--up")).toBeVisible()
    await expect(
      trigger(page, "Budget").locator(".ds-accordion-trigger-icon--down")
    ).toBeVisible()
  })

  test("Enter and Space toggle; Tab moves trigger to trigger", async ({
    page,
  }) => {
    const budget = trigger(page, "Budget")
    await trigger(page, "Scope").focus()
    await page.keyboard.press("Tab")
    await expect(budget).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(budget).toHaveAttribute("aria-expanded", "true")
    await expect(page.getByText("Budget opened by you")).toBeVisible()
    await page.keyboard.press("Space")
    await expect(budget).toHaveAttribute("aria-expanded", "false")
  })

  test("keyboard focus draws the focus ring", async ({ page }) => {
    await trigger(page, "Scope").focus()
    await page.keyboard.press("Tab")
    const shadow = await trigger(page, "Budget").evaluate(
      (el) => getComputedStyle(el).boxShadow
    )
    expect(shadow).not.toBe("none")
  })

  test("snapshot lists the accordion with its open values and sections", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    expect(snapshot).toHaveLength(1)
    expect(snapshot[0]).toMatchObject({
      component: "accordion",
      value: ["scope"],
      items: [
        { value: "scope", label: "Scope" },
        { value: "budget", label: "Budget" },
        { value: "contract", label: "Contract" },
      ],
    })
    expect(snapshot[0].actions).toEqual(
      expect.arrayContaining(["setValue", "open", "close"])
    )
  })

  test("act opens a section by its label, reported as the agent's", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: open Budget" }).click()
    await expect(status(page, "Done")).toBeVisible()
    await expect(trigger(page, "Budget")).toHaveAttribute(
      "aria-expanded",
      "true"
    )
    await expect(page.getByText("Budget opened by the agent")).toBeVisible()
  })

  test("allow() refuses the step: the section stays closed", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: open Contract" }).click()
    await expect(status(page, "Refused")).toBeVisible()
    await expect(trigger(page, "Contract")).toHaveAttribute(
      "aria-expanded",
      "false"
    )
    await expect(page.getByText("No change yet.")).toBeVisible()
  })
})

test.describe("collapsible", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(routePath("/docs/collapsible"))
    await settle(page)
  })

  const headers = (page: Page) =>
    page.getByRole("button", { name: "Response headers", exact: true })

  test("the trigger is a button with aria-expanded; Enter and Space toggle", async ({
    page,
  }) => {
    const trigger = headers(page)
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await expect(trigger).toHaveAttribute("data-slot", "collapsible-trigger")
    await trigger.focus()
    await page.keyboard.press("Enter")
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await expect(trigger).toHaveAttribute("data-panel-open", "")
    const panel = page.locator(
      `[id="${await trigger.getAttribute("aria-controls")}"]`
    )
    await expect(panel).toHaveAttribute("data-slot", "collapsible-content")
    await expect(panel).toContainText("content-type")
    await expect(page.getByText("Response headers opened by you")).toBeVisible()
    await page.keyboard.press("Space")
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await expect(panel).toBeHidden()
  })

  test("a Button rendered as the trigger keeps the trigger's slot and caret", async ({
    page,
  }) => {
    const trigger = page
      .getByRole("button", { name: "Request details" })
      .first()
    await expect(trigger).toHaveAttribute("data-slot", "collapsible-trigger")
    await expect(trigger).toHaveClass(/ds-button/)
    await trigger.click()
    const rotate = await trigger
      .locator("svg")
      .evaluate((el) => getComputedStyle(el).rotate)
    expect(rotate).toBe("180deg")
  })

  test("snapshot reads each collapsible by its trigger text and open state", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    expect(snapshot).toEqual([
      {
        label: "Response headers",
        component: "collapsible",
        open: false,
        actions: ["setOpen", "press"],
      },
      {
        label: "Access token",
        component: "collapsible",
        open: false,
        actions: ["setOpen", "press"],
      },
    ])
  })

  test("act opens it and the app sees the agent as the source", async ({
    page,
  }) => {
    await page
      .getByRole("button", { name: "Agent: open Response headers" })
      .click()
    await expect(status(page, "Done")).toBeVisible()
    await expect(headers(page)).toHaveAttribute("aria-expanded", "true")
    await expect(
      page.getByText("Response headers opened by the agent")
    ).toBeVisible()
  })

  test("allow() refuses the step: the panel stays closed", async ({ page }) => {
    await page.getByRole("button", { name: "Agent: open Access token" }).click()
    await expect(status(page, "Refused")).toBeVisible()
    await expect(
      page.getByRole("button", { name: "Access token", exact: true })
    ).toHaveAttribute("aria-expanded", "false")
    await expect(page.getByText("No change yet.")).toBeVisible()
  })
})
