// Slider moved from Base UI to UI SDK (ADR 0004). It must keep the slider's
// keyboard, focus and ARIA contract (a named role=slider input inside each
// thumb, arrows/Home/End, thumbs that stay inside the track's ends) and now
// be visible to the agent bridge: readable through snapshot(), moved through
// act(), with allow() able to refuse a step.

import { expect, test } from "@playwright/test"

import { routePath, settle } from "./harness"

test.beforeEach(async ({ page }) => {
  await page.goto(routePath("/docs/slider"))
  await settle(page)
})

test.describe("slider keyboard, focus and ARIA", () => {
  test("is a named slider with its value and bounds", async ({ page }) => {
    const opacity = page.getByRole("slider", { name: "Image opacity" })
    await expect(opacity).toHaveValue("60")
    await expect(opacity).toHaveAttribute("min", "0")
    await expect(opacity).toHaveAttribute("max", "100")
    const thumb = page
      .locator('[data-slot="slider-thumb"]')
      .filter({ has: opacity })
    await expect(thumb).toHaveClass(/ds-slider-thumb/)
  })

  test("arrows, Home and End move it; Tab moves on", async ({ page }) => {
    const opacity = page.getByRole("slider", { name: "Image opacity" })
    await opacity.focus()
    await page.keyboard.press("ArrowRight")
    await expect(opacity).toHaveValue("61")
    await expect(page.getByText("Image opacity set to 61 by you")).toBeVisible()
    await page.keyboard.press("Home")
    await expect(opacity).toHaveValue("0")
    await page.keyboard.press("End")
    await expect(opacity).toHaveValue("100")
    await page.keyboard.press("Tab")
    await expect(page.getByRole("slider", { name: "Budget cap" })).toBeFocused()
  })

  test("at its ends the thumb stays inside the track", async ({ page }) => {
    const opacity = page.getByRole("slider", { name: "Image opacity" })
    await opacity.focus()
    const root = page.locator('[data-slot="slider"]').filter({ has: opacity })
    const track = root.locator('[data-slot="slider-track"]')
    const thumb = root.locator('[data-slot="slider-thumb"]')
    for (const key of ["Home", "End"]) {
      await page.keyboard.press(key)
      const t = (await track.boundingBox())!
      const b = (await thumb.boundingBox())!
      expect(b.x).toBeGreaterThanOrEqual(t.x - 0.5)
      expect(b.x + b.width).toBeLessThanOrEqual(t.x + t.width + 0.5)
    }
  })

  test("a press on the track moves the thumb there", async ({ page }) => {
    const opacity = page.getByRole("slider", { name: "Image opacity" })
    const root = page.locator('[data-slot="slider"]').filter({ has: opacity })
    const control = root.locator(".ds-slider-control")
    await control.scrollIntoViewIfNeeded()
    const box = (await control.boundingBox())!
    await page.mouse.click(box.x + box.width * 0.25, box.y + box.height / 2)
    const now = Number(await opacity.inputValue())
    expect(now).toBeGreaterThan(18)
    expect(now).toBeLessThan(32)
  })
})

test.describe("slider through the agent bridge", () => {
  test("snapshot reads each slider's value and bounds", async ({ page }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    expect(snapshot).toEqual([
      { label: "Image opacity", value: 60, min: 0, max: 100, actions: ["setValue"] },
      { label: "Budget cap", value: 40, min: 0, max: 100, actions: ["setValue"] },
    ])
  })

  test("act moves it and the app sees the agent", async ({ page }) => {
    await page.getByRole("button", { name: "Agent: set opacity to 80" }).click()
    await expect(
      page.getByRole("slider", { name: "Image opacity" })
    ).toHaveValue("80")
    await expect(page.getByText("Image opacity set to 80 by the agent")).toBeVisible()
  })

  test("allow() refuses the budget cap", async ({ page }) => {
    await page.getByRole("button", { name: "Agent: raise the budget cap" }).click()
    await expect(
      page.getByRole("status").filter({ hasText: "Refused" })
    ).toContainText("Budget cap stays as it was")
    await expect(
      page.getByRole("slider", { name: "Budget cap" })
    ).toHaveValue("40")
  })
})
