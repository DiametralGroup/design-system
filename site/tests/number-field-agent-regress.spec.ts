// NumberField moved from Base UI to UI SDK's number input (ADR 0004). It must
// keep the number field's keyboard, focus and ARIA contract (a named text
// field, arrows step, buttons step, bounds clamp) and now be visible to the
// agent bridge: readable through snapshot(), set and stepped through act(),
// with allow() able to refuse a step.

import { expect, test } from "@playwright/test"

import { routePath, settle } from "./harness"

test.beforeEach(async ({ page }) => {
  await page.goto(routePath("/docs/number-field"))
  await settle(page)
})

const seats = (page: import("@playwright/test").Page) =>
  page.getByRole("textbox", { name: "Seats", exact: true })

test.describe("number field keyboard, focus and ARIA", () => {
  test("is a named field with its slots and classes", async ({ page }) => {
    await expect(seats(page)).toHaveValue("4")
    await expect(seats(page)).toHaveAttribute("data-slot", "number-field-input")
    const root = page.locator('[data-slot="number-field"]').filter({
      has: seats(page),
    })
    await expect(root).toHaveClass(/ds-number-field/)
    await expect(root.locator('[data-slot="number-field-group"]')).toHaveCount(1)
    await expect(
      root.locator('[data-slot="number-field-increment"]')
    ).toHaveClass(/ds-number-field-increment/)
  })

  test("ArrowUp/ArrowDown step it; typing commits on Enter", async ({ page }) => {
    await seats(page).focus()
    await page.keyboard.press("ArrowUp")
    await expect(seats(page)).toHaveValue("5")
    await expect(page.getByText("Seats set to 5 by you")).toBeVisible()
    await page.keyboard.press("ArrowDown")
    await page.keyboard.press("ArrowDown")
    await expect(seats(page)).toHaveValue("3")
    await seats(page).fill("70")
    await page.keyboard.press("Enter")
    await expect(seats(page)).toHaveValue("50")
  })

  test("the step buttons step it and stay out of the tab order", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Increase Seats" }).click()
    await expect(seats(page)).toHaveValue("5")
    await page.getByRole("button", { name: "Decrease Seats" }).click()
    await expect(seats(page)).toHaveValue("4")
    await seats(page).focus()
    await page.keyboard.press("Tab")
    await expect(
      page.getByRole("textbox", { name: "Day rate", exact: true })
    ).toBeFocused()
  })
})

test.describe("number field through the agent bridge", () => {
  test("snapshot reads each field with its value and actions", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    expect(snapshot).toEqual([
      { label: "Seats", value: 4, actions: ["setValue", "increment", "decrement"] },
      {
        label: "Day rate",
        value: 850,
        actions: ["setValue", "increment", "decrement"],
      },
    ])
  })

  test("act sets and steps it; the app sees the agent", async ({ page }) => {
    await page.getByRole("button", { name: "Agent: book 12 seats" }).click()
    await expect(seats(page)).toHaveValue("12")
    await expect(page.getByText("Seats set to 12 by the agent")).toBeVisible()
    await page.getByRole("button", { name: "Agent: one more seat" }).click()
    await expect(seats(page)).toHaveValue("13")
  })

  test("allow() refuses the day rate", async ({ page }) => {
    await page.getByRole("button", { name: "Agent: raise the day rate" }).click()
    await expect(
      page.getByRole("status").filter({ hasText: "Refused" })
    ).toContainText("Day rate stays as it was")
    await expect(
      page.getByRole("textbox", { name: "Day rate", exact: true })
    ).toHaveValue("850")
  })
})
