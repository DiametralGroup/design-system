// RadioGroup moved from Base UI to UI SDK (ADR 0004). It must keep the radio
// group's keyboard, focus and ARIA contract (one tab stop, arrows move and
// check, Space checks) and now be visible to the agent bridge: readable
// through snapshot(), set through act(), with allow() able to refuse a step.

import { expect, test } from "@playwright/test"

import { routePath, settle } from "./harness"

test.beforeEach(async ({ page }) => {
  await page.goto(routePath("/docs/radio-group"))
  await settle(page)
})

const group = (page: import("@playwright/test").Page) =>
  page.getByRole("radiogroup", { name: "Share with" })

test.describe("radio group keyboard, focus and ARIA", () => {
  test("is a named radiogroup of named radios with data-checked", async ({
    page,
  }) => {
    await expect(group(page)).toHaveAttribute("data-slot", "radio-group")
    const team = page.getByRole("radio", { name: "My team" })
    await expect(team).toHaveAttribute("aria-checked", "true")
    await expect(team).toHaveAttribute("data-checked", "")
    await expect(team).toHaveAttribute("data-slot", "radio-group-item")
    await expect(
      team.locator('[data-slot="radio-group-indicator"]')
    ).toBeVisible()
  })

  test("one tab stop; arrows move and check; Tab leaves the group", async ({
    page,
  }) => {
    const team = page.getByRole("radio", { name: "My team" })
    await team.focus()
    await page.keyboard.press("ArrowDown")
    const company = page.getByRole("radio", { name: "Whole company" })
    await expect(company).toBeFocused()
    await expect(company).toHaveAttribute("aria-checked", "true")
    await expect(team).toHaveAttribute("aria-checked", "false")
    await expect(page.getByText("Audience set to company by you")).toBeVisible()
    await page.keyboard.press("Tab")
    await expect(page.getByRole("radio", { name: "Anyone with the link" })).not.toBeFocused()
  })

  test("clicking a label checks its radio", async ({ page }) => {
    await page.getByText("Anyone with the link", { exact: true }).click()
    await expect(
      page.getByRole("radio", { name: "Anyone with the link" })
    ).toHaveAttribute("aria-checked", "true")
  })
})

test.describe("radio group through the agent bridge", () => {
  test("snapshot reads the group with its value and items", async ({ page }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const [entry] = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    expect(entry).toMatchObject({ label: "Share with", value: "team" })
    expect(entry.actions).toContain("setValue")
    expect(entry.items.map((item: { value: string }) => item.value)).toEqual([
      "team",
      "company",
      "public",
    ])
  })

  test("act picks an item by its label; the app sees the agent", async ({
    page,
  }) => {
    await page
      .getByRole("button", { name: "Agent: share with the company" })
      .click()
    await expect(
      page.getByRole("radio", { name: "Whole company" })
    ).toHaveAttribute("aria-checked", "true")
    await expect(page.getByText("Audience set to company by the agent")).toBeVisible()
  })

  test("allow() refuses the public option: nothing changes", async ({ page }) => {
    await page.getByRole("button", { name: "Agent: share publicly" }).click()
    await expect(
      page.getByRole("status").filter({ hasText: "Refused" })
    ).toBeVisible()
    await expect(page.getByRole("radio", { name: "My team" })).toHaveAttribute(
      "aria-checked",
      "true"
    )
    await expect(page.getByText("No change yet.")).toBeVisible()
  })
})
