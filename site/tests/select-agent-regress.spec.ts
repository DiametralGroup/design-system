// Select on UI SDK (ADR 0004). It must keep the keyboard, focus and ARIA
// contract the Base UI select had (a role=combobox trigger opening a listbox,
// arrow keys moving focus through the options, Enter committing, Escape
// dismissing back to the trigger) and be visible to the agent bridge:
// readable through snapshot(), changeable through act(), with allow() able to
// refuse a step. The "Operated by an agent" example drives the real bridge.

import { expect, test } from "@playwright/test"

import { routePath, settle } from "./harness"

test.beforeEach(async ({ page }) => {
  await page.goto(routePath("/docs/select"))
  await settle(page)
})

const target = (page: import("@playwright/test").Page) =>
  page.getByRole("combobox", { name: "Deploy target", exact: true })

test.describe("select keyboard, focus and ARIA", () => {
  test("the trigger is a named combobox that shows the selected label", async ({
    page,
  }) => {
    const trigger = target(page)
    await expect(trigger).toHaveAttribute("aria-haspopup", "listbox")
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await expect(trigger).toHaveAttribute("data-slot", "select-trigger")
    await expect(trigger).toContainText("Preview")
  })

  test("an unnamed trigger takes its name from the value it shows", async ({
    page,
  }) => {
    const basic = page
      .locator('[data-slot="select-trigger"][data-placeholder]')
      .first()
    await expect(basic).toHaveAccessibleName("Pick a framework")
  })

  test("the keyboard opens the list, moves through it, and Enter commits", async ({
    page,
  }) => {
    const trigger = target(page)
    await trigger.focus()
    await page.keyboard.press("ArrowDown")
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    const list = page.getByRole("listbox")
    await expect(list).toBeVisible()
    await expect(list).toHaveAttribute("data-open", "")

    // Focus lands on the selected option, then moves with the arrows.
    await expect(page.getByRole("option", { name: "Preview" })).toBeFocused()
    await page.keyboard.press("ArrowDown")
    const staging = page.getByRole("option", { name: "Staging" })
    await expect(staging).toBeFocused()
    await expect(staging).toHaveAttribute("data-highlighted", "")

    await page.keyboard.press("Enter")
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await expect(trigger).toBeFocused()
    await expect(trigger).toContainText("Staging")
    await expect(page.getByText("Target set to Staging by you")).toBeVisible()
  })

  test("Escape closes without committing and returns focus", async ({
    page,
  }) => {
    const trigger = target(page)
    await trigger.click()
    await page.keyboard.press("ArrowDown")
    await page.keyboard.press("Escape")
    await expect(page.getByRole("listbox")).toBeHidden()
    await expect(trigger).toBeFocused()
    await expect(trigger).toContainText("Preview")
  })

  test("the selected option is aria-selected and shows its check", async ({
    page,
  }) => {
    await target(page).click()
    const preview = page.getByRole("option", { name: "Preview" })
    await expect(preview).toHaveAttribute("aria-selected", "true")
    await expect(preview.locator(".ds-select-item-indicator")).toBeVisible()
    await expect(
      page.getByRole("option", { name: "Staging" }).locator(
        ".ds-select-item-indicator"
      )
    ).toHaveCount(0)
  })

  test("keyboard focus draws the trigger's focus rule", async ({ page }) => {
    await page.getByRole("button", { name: "Read the page" }).focus()
    await page.keyboard.press("Shift+Tab")
    const trigger = target(page)
    await expect(trigger).toBeFocused()
    const rule = await trigger.evaluate(
      (el) => getComputedStyle(el).borderBottomColor
    )
    const rest = await page
      .locator('[data-slot="select-trigger"]')
      .first()
      .evaluate((el) => getComputedStyle(el).borderBottomColor)
    expect(rule).not.toBe(rest)
  })
})

test.describe("select through the agent bridge", () => {
  test("snapshot reads the select by its label, value and items", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    expect(snapshot).toHaveLength(1)
    expect(snapshot[0]).toMatchObject({
      label: "Deploy target",
      component: "select",
      value: "preview",
    })
    expect(snapshot[0].actions).toContain("setValue")
  })

  test("act picks an item by label and the app sees the agent as the source", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: pick Staging" }).click()
    await expect(
      page.getByRole("status").filter({ hasText: "Done" })
    ).toBeVisible()
    await expect(target(page)).toContainText("Staging")
    await expect(
      page.getByText("Target set to Staging by the agent")
    ).toBeVisible()
  })

  test("allow() refuses the step: the value stays put and the refusal shows", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: pick Production" }).click()
    const refused = page.getByRole("status").filter({ hasText: "Refused" })
    await expect(refused).toBeVisible()
    await expect(target(page)).toContainText("Preview")
    await expect(page.getByText("No change yet.")).toBeVisible()
  })
})
