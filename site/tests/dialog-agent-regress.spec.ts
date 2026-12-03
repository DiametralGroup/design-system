// Dialog moved to UI SDK (ADR 0004). It must keep the keyboard, focus and ARIA
// contract the Base UI dialog had, and it must now be visible to the agent
// bridge: readable through snapshot(), openable through act(), with the
// bridge's allow() able to refuse a step. The "Operated by an agent" example
// drives the real createAgent() bridge from its buttons. Sheet is built on the
// same dialog and AlertDialog on its alert sibling; their focus contract is
// pinned below too (drawer-regress.spec.ts pins Sheet's portal and trap).

import { expect, test } from "@playwright/test"

import { routePath, settle } from "./harness"

test.describe("dialog keyboard, focus and ARIA", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(routePath("/docs/dialog-primitive"))
    await settle(page)
  })

  test("the trigger advertises a dialog and keeps its slot", async ({
    page,
  }) => {
    const trigger = page.getByRole("button", { name: "Rename slide", exact: true })
    await expect(trigger).toHaveAttribute("aria-haspopup", "dialog")
    await expect(trigger).toHaveAttribute("data-slot", "dialog-trigger")
  })

  test("Enter opens a named modal dialog with focus inside", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Rename slide", exact: true }).focus()
    await page.keyboard.press("Enter")

    const dialog = page.getByRole("dialog", { name: "Rename slide" })
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAttribute("data-slot", "dialog-content")
    await expect(dialog).toHaveAttribute("data-open", "")
    await expect(dialog).toHaveAccessibleDescription(
      "The new name shows in the outline and the presenter view."
    )
    await expect(page.locator('[data-slot="dialog-overlay"]')).toHaveCount(1)
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused()
  })

  test("Tab stays inside, Escape closes and focus returns", async ({
    page,
  }) => {
    const trigger = page.getByRole("button", { name: "Rename slide", exact: true })
    await trigger.click()
    const dialog = page.getByRole("dialog", { name: "Rename slide" })
    await expect(dialog).toBeVisible()

    for (let i = 0; i < 5; i += 1) {
      await page.keyboard.press("Tab")
      await page.waitForTimeout(80)
      expect(
        await dialog.evaluate((el) => el.contains(document.activeElement))
      ).toBe(true)
    }

    await page.keyboard.press("Escape")
    await expect(dialog).toHaveCount(0)
    await expect(trigger).toBeFocused()
  })

  test("the corner close button and the footer Close both close it", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Rename slide", exact: true }).click()
    const dialog = page.getByRole("dialog", { name: "Rename slide" })
    await dialog.getByRole("button", { name: "Close" }).click()
    await expect(dialog).toHaveCount(0)

    await page.getByRole("button", { name: "Rename slide", exact: true }).click()
    await dialog.getByRole("button", { name: "Cancel" }).click()
    await expect(dialog).toHaveCount(0)
  })
})

test.describe("dialog through the agent bridge", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(routePath("/docs/dialog-primitive"))
    await settle(page)
  })

  test("snapshot reads each dialog by its title, closed, with setOpen and press", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )

    expect(snapshot).toEqual([
      {
        component: "dialog",
        label: "Rename slide",
        open: false,
        actions: ["setOpen", "press"],
      },
      {
        component: "dialog",
        label: "Delete deck",
        open: false,
        actions: ["setOpen", "press"],
      },
    ])
  })

  test("act opens the dialog and the app sees the agent as the source", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: open Rename slide" }).click()

    await expect(
      page.getByRole("dialog", { name: "Rename slide" })
    ).toBeVisible()
    await expect(page.getByText("Rename slide opened by the agent")).toBeVisible()
    await expect(
      page.getByRole("status").filter({ hasText: "Done" })
    ).toBeAttached()
  })

  test("a person's open is reported as theirs", async ({ page }) => {
    await page.getByRole("button", { name: "Rename slide", exact: true }).click()
    await expect(page.getByText("Rename slide opened by you")).toBeVisible()
  })

  test("allow() refuses the step: the dialog stays closed", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: open Delete deck" }).click()

    const refused = page.getByRole("status").filter({ hasText: "Refused" })
    await expect(refused).toBeVisible()
    await expect(refused).toContainText("Delete deck stays closed")
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(page.getByText("No change yet.")).toBeVisible()
  })
})

test.describe("alert dialog on UI SDK", () => {
  test("opens on its trigger, focuses Cancel, keeps its slots, Escape returns focus", async ({
    page,
  }) => {
    await page.goto(routePath("/docs/alert-dialog-primitive"))
    await settle(page)

    const trigger = page.locator('[data-slot="alert-dialog-trigger"]').first()
    await trigger.click()
    const dialog = page.getByRole("alertdialog")
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAttribute("data-slot", "alert-dialog-content")
    await expect(dialog).toHaveAttribute("data-size", "default")
    await expect(
      dialog.locator('[data-slot="alert-dialog-cancel"]')
    ).toBeFocused()
    await expect(
      page.locator('[data-slot="alert-dialog-overlay"]')
    ).toHaveCount(1)

    await page.keyboard.press("Escape")
    await expect(dialog).toHaveCount(0)
    await expect(trigger).toBeFocused()
  })
})
