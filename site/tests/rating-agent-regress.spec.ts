// Rating moved from Base UI's radio group to UI SDK's (ADR 0004). Each star
// stays a radio of its own, so it must keep the radio-group keyboard, focus
// ring and ARIA contract, the hover preview, and now be visible to the agent
// bridge: readable through snapshot(), set through act(), with allow() able
// to refuse a step.

import { expect, test } from "@playwright/test"

import { routePath, settle } from "./harness"

test.beforeEach(async ({ page }) => {
  await page.goto(routePath("/docs/rating"))
  await settle(page)
})

const speaker = (page: import("@playwright/test").Page) =>
  page.getByRole("radiogroup", { name: "Speaker" })

test.describe("rating keyboard, focus and ARIA", () => {
  test("is a named radiogroup of five named star radios", async ({ page }) => {
    await expect(speaker(page)).toHaveAttribute("data-slot", "rating")
    const stars = speaker(page).getByRole("radio")
    await expect(stars).toHaveCount(5)
    await expect(stars.nth(2)).toHaveAttribute("aria-checked", "true")
    await expect(stars.nth(2)).toHaveAttribute("data-slot", "rating-item")
    await expect(stars.nth(2)).toHaveClass(/ds-rating-item--active/)
    await expect(stars.nth(3)).not.toHaveClass(/ds-rating-item--active/)
  })

  test("arrows change the score and the star keeps the focus ring", async ({
    page,
  }) => {
    const stars = speaker(page).getByRole("radio")
    await page.getByRole("button", { name: "Read the page" }).focus()
    await stars.nth(2).focus()
    await page.keyboard.press("ArrowRight")
    await expect(stars.nth(3)).toBeFocused()
    await expect(stars.nth(3)).toHaveAttribute("aria-checked", "true")
    await expect(page.getByText("Speaker rated 4 by you")).toBeVisible()
    const shadow = await stars
      .nth(3)
      .evaluate((el) => getComputedStyle(el).outlineStyle + getComputedStyle(el).boxShadow)
    expect(shadow).not.toBe("nonenone")
  })

  test("hover previews, clicking sets the score", async ({ page }) => {
    const stars = speaker(page).getByRole("radio")
    await stars.nth(4).hover()
    await expect(stars.nth(4)).toHaveClass(/ds-rating-item--active/)
    await stars.nth(4).click()
    await expect(stars.nth(4)).toHaveAttribute("aria-checked", "true")
  })

  test("a read-only rating is out of the tab order", async ({ page }) => {
    const readOnly = page.locator('[data-slot="rating"]').filter({
      has: page.locator(".ds-rating-item--disabled"),
    })
    await expect(readOnly.first().getByRole("radio").first()).toBeDisabled()
  })
})

test.describe("rating through the agent bridge", () => {
  test("snapshot reads each rating's score", async ({ page }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    expect(snapshot).toEqual([
      { label: "Speaker", value: "3", actions: ["setValue"] },
      { label: "Venue", value: "4", actions: ["setValue"] },
    ])
  })

  test("act sets the score and the app sees the agent", async ({ page }) => {
    await page.getByRole("button", { name: "Agent: rate the speaker 5" }).click()
    await expect(speaker(page).getByRole("radio").nth(4)).toHaveAttribute(
      "aria-checked",
      "true"
    )
    await expect(page.getByText("Speaker rated 5 by the agent")).toBeVisible()
  })

  test("allow() refuses a low venue score", async ({ page }) => {
    await page.getByRole("button", { name: "Agent: rate the venue 1" }).click()
    await expect(
      page.getByRole("status").filter({ hasText: "Refused" })
    ).toContainText("Venue stays as it was")
    await expect(
      page
        .getByRole("radiogroup", { name: "Venue" })
        .getByRole("radio")
        .nth(3)
    ).toHaveAttribute("aria-checked", "true")
  })
})
