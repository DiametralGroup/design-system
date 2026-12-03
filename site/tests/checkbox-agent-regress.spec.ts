// Checkbox and CheckboxGroup moved from Base UI to UI SDK (ADR 0004). They
// must keep the checkbox keyboard, focus and ARIA contract (Space toggles,
// Enter does not, the mixed state, a parent checkbox) and now be visible to
// the agent bridge: readable through snapshot(), changed through act(), with
// allow() able to refuse a step.

import { expect, test } from "@playwright/test"

import { routePath, settle } from "./harness"

test.describe("checkbox keyboard, focus and ARIA", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(routePath("/docs/checkbox"))
    await settle(page)
  })

  test("is a named role=checkbox whose aria-checked follows its state", async ({
    page,
  }) => {
    const visuals = page.getByRole("checkbox", { name: "Visuals approved" })
    await expect(visuals).toHaveAttribute("aria-checked", "false")
    await expect(visuals).toHaveAttribute("data-unchecked", "")
    await expect(visuals).toHaveAttribute("data-slot", "checkbox")
    await visuals.click()
    await expect(visuals).toHaveAttribute("aria-checked", "true")
    await expect(visuals).toHaveAttribute("data-checked", "")
    await expect(
      visuals.locator('[data-slot="checkbox-indicator"]')
    ).toBeVisible()
  })

  test("clicking its label toggles it", async ({ page }) => {
    await page.getByText("Visuals approved", { exact: true }).click()
    await expect(
      page.getByRole("checkbox", { name: "Visuals approved" })
    ).toHaveAttribute("aria-checked", "true")
  })

  // Same as the native checkbox: Enter submits a form and never toggles.
  test("Space toggles it, Enter does not, Tab moves on", async ({ page }) => {
    const visuals = page.getByRole("checkbox", { name: "Visuals approved" })
    await visuals.focus()
    await page.keyboard.press("Space")
    await expect(visuals).toHaveAttribute("aria-checked", "true")
    await page.keyboard.press("Enter")
    await expect(visuals).toHaveAttribute("aria-checked", "true")
    await page.keyboard.press("Tab")
    await expect(
      page.getByRole("checkbox", { name: "Legal sign-off" })
    ).toBeFocused()
  })

  test("indeterminate shows aria-checked=mixed", async ({ page }) => {
    await expect(
      page.locator('[data-slot="checkbox"][aria-checked="mixed"]').first()
    ).toHaveAttribute("data-indeterminate", "")
  })
})

test.describe("checkbox through the agent bridge", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(routePath("/docs/checkbox"))
    await settle(page)
  })

  test("snapshot reads every checkbox by label, state and action", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    expect(snapshot).toEqual([
      { label: "Outline approved", checked: true, actions: ["setChecked"] },
      { label: "Visuals approved", checked: false, actions: ["setChecked"] },
      { label: "Legal sign-off", checked: false, actions: ["setChecked"] },
    ])
  })

  test("act ticks it and the app sees the agent as the source", async ({
    page,
  }) => {
    await page
      .getByRole("button", { name: "Agent: tick Visuals approved" })
      .click()
    await expect(
      page.getByRole("checkbox", { name: "Visuals approved" })
    ).toHaveAttribute("aria-checked", "true")
    await expect(page.getByText("Visuals approved ticked by the agent")).toBeVisible()
  })

  test("allow() refuses the step: the box stays put", async ({ page }) => {
    await page.getByRole("button", { name: "Agent: tick Legal sign-off" }).click()
    const refused = page.getByRole("status").filter({ hasText: "Refused" })
    await expect(refused).toContainText("Legal sign-off stays as it was")
    await expect(
      page.getByRole("checkbox", { name: "Legal sign-off" })
    ).toHaveAttribute("aria-checked", "false")
    await expect(page.getByText("No change yet.")).toBeVisible()
  })
})

test.describe("checkbox group", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(routePath("/docs/checkbox-group"))
    await settle(page)
  })

  test("a parent checkbox is mixed, then checks every child", async ({
    page,
  }) => {
    const parent = page.getByRole("checkbox", { name: "All scopes" })
    await expect(parent).toHaveAttribute("aria-checked", "mixed")
    await parent.click()
    await expect(parent).toHaveAttribute("aria-checked", "true")
    for (const scope of ["read:tokens", "write:tokens", "publish"]) {
      await expect(
        page.getByRole("checkbox", { name: scope, exact: true })
      ).toHaveAttribute("aria-checked", "true")
    }
  })

  test("snapshot lists the group with its values; act sets them", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    expect(snapshot[0]).toMatchObject({ label: "Export formats", value: ["pdf"] })
    expect(snapshot[0].actions).toContain("setValue")

    await page.getByRole("button", { name: "Agent: add PowerPoint" }).click()
    await expect(
      page.getByRole("checkbox", { name: "PowerPoint" })
    ).toHaveAttribute("aria-checked", "true")
    await expect(
      page.getByText("Formats set to pdf, pptx by the agent")
    ).toBeVisible()
  })

  test("allow() refuses a public link: nothing changes", async ({ page }) => {
    await page.getByRole("button", { name: "Agent: add a public link" }).click()
    await expect(
      page.getByRole("status").filter({ hasText: "Refused" })
    ).toBeVisible()
    await expect(
      page.getByRole("checkbox", { name: "Public link" })
    ).toHaveAttribute("aria-checked", "false")
  })
})
