// Popover moved to UI SDK (ADR 0004). It must keep the keyboard, focus and
// ARIA contract the Base UI popover had, and it must now be visible to the
// agent bridge: readable through snapshot(), openable through act(), with the
// bridge's allow() able to refuse a step. The "Operated by an agent" example
// drives the real createAgent() bridge from its buttons.

import { expect, test } from "@playwright/test"

import { routePath, settle } from "./harness"

test.beforeEach(async ({ page }) => {
  await page.goto(routePath("/docs/popover"))
  await settle(page)
})

const trigger = (page: import("@playwright/test").Page, name: string) =>
  page.getByRole("button", { name, exact: true })

test.describe("popover keyboard, focus and ARIA", () => {
  test("the trigger reports its state and keeps its slot", async ({ page }) => {
    const notes = trigger(page, "Speaker notes")
    await expect(notes).toHaveAttribute("data-slot", "popover-trigger")
    await expect(notes).toHaveAttribute("aria-expanded", "false")
    await notes.click()
    await expect(notes).toHaveAttribute("aria-expanded", "true")
    await expect(notes).toHaveAttribute("data-open", "")
  })

  test("Enter opens a named panel with a side, and focus moves in", async ({
    page,
  }) => {
    await trigger(page, "Speaker notes").focus()
    await page.keyboard.press("Enter")

    const panel = page.getByRole("dialog", { name: "Speaker notes" })
    await expect(panel).toBeVisible()
    await expect(panel).toHaveAttribute("data-slot", "popover-content")
    await expect(panel).toHaveAttribute("data-side", "bottom")
    await expect(panel.getByRole("button", { name: "Edit" })).toBeFocused()
  })

  test("Escape closes it and focus returns to the trigger", async ({
    page,
  }) => {
    const notes = trigger(page, "Speaker notes")
    await notes.click()
    const panel = page.getByRole("dialog", { name: "Speaker notes" })
    await expect(panel).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(panel).toHaveCount(0)
    await expect(notes).toBeFocused()
  })

  test("an outside press closes it", async ({ page }) => {
    await trigger(page, "Speaker notes").click()
    const panel = page.getByRole("dialog", { name: "Speaker notes" })
    await expect(panel).toBeVisible()
    await page.mouse.click(5, 5)
    await expect(panel).toHaveCount(0)
  })
})

test.describe("popover through the agent bridge", () => {
  test("snapshot reads each popover by its title, closed", async ({ page }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )

    expect(snapshot).toEqual([
      {
        component: "popover",
        label: "Speaker notes",
        open: false,
        actions: ["setOpen", "press"],
      },
      {
        component: "popover",
        label: "Billing",
        open: false,
        actions: ["setOpen", "press"],
      },
    ])
  })

  test("act opens the popover and the app sees the agent as the source", async ({
    page,
  }) => {
    await page
      .getByRole("button", { name: "Agent: open Speaker notes" })
      .click()

    await expect(
      page.getByRole("dialog", { name: "Speaker notes" })
    ).toBeVisible()
    await expect(
      page.getByText("Speaker notes opened by the agent")
    ).toBeVisible()
    await expect(page.getByRole("status").filter({ hasText: "Done" })).toBeAttached()
  })

  test("a person's open is reported as theirs", async ({ page }) => {
    await trigger(page, "Speaker notes").click()
    await expect(page.getByText("Speaker notes opened by you")).toBeVisible()
  })

  test("allow() refuses the step: the popover stays closed", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: open Billing" }).click()

    const refused = page.getByRole("status").filter({ hasText: "Refused" })
    await expect(refused).toBeVisible()
    await expect(refused).toContainText("Billing stays closed")
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(page.getByText("No change yet.")).toBeVisible()
  })
})
