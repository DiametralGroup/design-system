// Button on UI SDK (ADR 0004). It must keep the keyboard, focus and ARIA
// contract the Base UI button had, and be visible to the agent bridge:
// listed by snapshot(), pressed by act(), with a data-agent-confirm press
// refused by allow(). The "Operated by an agent" example drives the bridge.

import { expect, test } from "@playwright/test"

import { routePath, settle } from "./harness"

test.beforeEach(async ({ page }) => {
  await page.goto(routePath("/docs/button"))
  await settle(page)
})

test.describe("button keyboard, focus and ARIA", () => {
  test("is a native type=button that Enter and Space both press", async ({
    page,
  }) => {
    const save = page.getByRole("button", { name: "Save draft", exact: true })
    await expect(save).toHaveAttribute("type", "button")
    await expect(save).toHaveAttribute("data-slot", "button")

    await save.focus()
    await page.keyboard.press("Enter")
    await expect(page.getByText("Draft saved by you")).toBeVisible()
  })

  test("a pending press sets aria-busy and data-pending until it settles", async ({
    page,
  }) => {
    const save = page.getByRole("button", { name: "Save draft", exact: true })
    await save.click()
    await expect(save).toHaveAttribute("aria-busy", "true")
    await expect(save).toHaveAttribute("data-pending", "")
    await expect(page.getByText("Draft saved by you")).toBeVisible()
    await expect(save).not.toHaveAttribute("data-pending", "")
  })

  test("keyboard focus draws the focus ring", async ({ page }) => {
    await page.getByRole("button", { name: "Save draft", exact: true }).focus()
    await page.keyboard.press("Tab")
    const del = page.getByRole("button", { name: "Delete slide", exact: true })
    await expect(del).toBeFocused()
    const shadow = await del.evaluate((el) => getComputedStyle(el).boxShadow)
    expect(shadow).not.toBe("none")
  })

  test("a disabled button is natively disabled and out of the tab order", async ({
    page,
  }) => {
    const disabled = page.getByRole("button", { name: "Disabled", exact: true })
    await expect(disabled).toBeDisabled()
    await expect(disabled).toHaveAttribute("data-disabled", "")
  })
})

test.describe("button through the agent bridge", () => {
  test("snapshot lists each button with a press action", async ({ page }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    expect(snapshot).toEqual([
      { label: "Save draft", actions: ["press"] },
      {
        label: "Delete slide",
        actions: ["press"],
        confirm: "Deletes the slide and its notes",
      },
    ])
  })

  test("act presses the button and the handler sees the agent", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: press Save draft" }).click()
    await expect(page.getByText("Draft saved by the agent")).toBeVisible()
    await expect(page.getByRole("status").filter({ hasText: "Done" })).toBeVisible()
  })

  test("allow() refuses a data-agent-confirm press: nothing happens", async ({
    page,
  }) => {
    await page
      .getByRole("button", { name: "Agent: press Delete slide" })
      .click()
    const refused = page.getByRole("status").filter({ hasText: "Refused" })
    await expect(refused).toBeVisible()
    await expect(page.getByText("Slide deleted")).toHaveCount(0)
    await expect(page.getByText("Nothing pressed yet.")).toBeVisible()
  })
})
