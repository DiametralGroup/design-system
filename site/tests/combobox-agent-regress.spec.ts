// Combobox on UI SDK (ADR 0004). It must keep the keyboard, focus and ARIA
// contract the Base UI combobox had (a role=combobox input that filters a
// listbox as it's typed, arrow keys moving data-highlighted while focus stays
// in the input, Enter committing, Escape dismissing, the empty message showing
// when nothing matches, chips with Backspace removal) and be visible to the
// agent bridge: readable through snapshot(), changeable through act(), with
// allow() able to refuse a step. The "Operated by an agent" example drives the
// real bridge.

import { expect, test } from "@playwright/test"

import { routePath, settle } from "./harness"

test.beforeEach(async ({ page }) => {
  await page.goto(routePath("/docs/combobox"))
  await settle(page)
})

const reviewer = (page: import("@playwright/test").Page) =>
  page.getByRole("combobox", { name: "Reviewer", exact: true })

test.describe("combobox keyboard, focus and ARIA", () => {
  test("the input is a named list-autocomplete combobox showing the label", async ({
    page,
  }) => {
    const input = reviewer(page)
    await expect(input).toHaveAttribute("aria-autocomplete", "list")
    await expect(input).toHaveAttribute("aria-expanded", "false")
    await expect(input).toHaveAttribute("data-slot", "input-group-control")
    await expect(input).toHaveValue("Camille Ferrand")
    // The trigger beside it stays out of the tab order.
    const trigger = page
      .locator('[data-slot="input-group-button"].ds-combobox-trigger')
      .first()
    await expect(trigger).toHaveAttribute("tabindex", "-1")
  })

  test("typing filters, arrows highlight with focus kept, Enter commits", async ({
    page,
  }) => {
    const input = reviewer(page)
    await input.fill("")
    await input.pressSequentially("in")
    await expect(input).toHaveAttribute("aria-expanded", "true")
    const list = page.getByRole("listbox")
    await expect(list).toBeVisible()
    await expect(page.getByRole("option", { name: "Inès Ruiz" })).toBeVisible()
    await expect(
      page.getByRole("option", { name: "Bastien Lefort" })
    ).toBeHidden()

    await page.keyboard.press("ArrowDown")
    const ines = page.getByRole("option", { name: "Inès Ruiz" })
    await expect(ines).toHaveAttribute("data-highlighted", "")
    await expect(input).toBeFocused()
    await expect(input).toHaveAttribute(
      "aria-activedescendant",
      (await ines.getAttribute("id"))!
    )

    await page.keyboard.press("Enter")
    await expect(input).toHaveAttribute("aria-expanded", "false")
    await expect(input).toHaveValue("Inès Ruiz")
    await expect(page.getByText("Reviewer set to Inès Ruiz by you")).toBeVisible()
  })

  test("nothing matching shows the empty message on a data-empty content", async ({
    page,
  }) => {
    const input = reviewer(page)
    await input.fill("zzz")
    const content = page.locator('[data-slot="combobox-content"][data-open]')
    await expect(content).toHaveAttribute("data-empty", "")
    await expect(content.locator(".ds-combobox-list")).toHaveAttribute(
      "data-empty",
      ""
    )
    await expect(content.getByText("Nobody matches.")).toBeVisible()
    await input.fill("Cam")
    await expect(content).not.toHaveAttribute("data-empty", "")
    await expect(content.getByText("Nobody matches.")).toBeHidden()
  })

  test("Escape closes without committing and restores the label", async ({
    page,
  }) => {
    const input = reviewer(page)
    await input.fill("Bas")
    await expect(page.getByRole("listbox")).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(page.getByRole("listbox")).toBeHidden()
    await page.keyboard.press("Escape")
    await expect(input).toBeFocused()
    await expect(input).toHaveValue("Camille Ferrand")
    await expect(page.getByText("No change yet.")).toBeVisible()
  })

  test("the selected option is aria-selected and shows its check", async ({
    page,
  }) => {
    await reviewer(page).click()
    await page.keyboard.press("ArrowDown")
    const camille = page.getByRole("option", { name: "Camille Ferrand" })
    await expect(camille).toHaveAttribute("aria-selected", "true")
    await expect(camille.locator(".ds-combobox-item-indicator")).toBeVisible()
    await expect(
      page
        .getByRole("option", { name: "Bastien Lefort" })
        .locator(".ds-combobox-item-indicator")
    ).toHaveCount(0)
  })

  test("chips: Backspace in the empty input removes the last chip", async ({
    page,
  }) => {
    const chips = page.locator('[data-slot="combobox-chips"]').first()
    await expect(chips.locator('[data-slot="combobox-chip"]')).toHaveCount(1)
    const input = chips.locator('[data-slot="combobox-chip-input"]')
    await input.click()
    await page.getByRole("option", { name: "publish" }).click()
    await expect(chips.locator('[data-slot="combobox-chip"]')).toHaveCount(2)
    await expect(
      chips.getByRole("button", { name: "Remove publish" })
    ).toBeVisible()
    await input.press("Backspace")
    await expect(chips.locator('[data-slot="combobox-chip"]')).toHaveCount(1)
    await chips.getByRole("button", { name: "Remove read:tokens" }).click()
    await expect(chips.locator('[data-slot="combobox-chip"]')).toHaveCount(0)
  })
})

test.describe("combobox through the agent bridge", () => {
  test("snapshot reads the combobox by its label and value", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    expect(snapshot).toHaveLength(1)
    expect(snapshot[0]).toMatchObject({
      label: "Reviewer",
      component: "combobox",
      value: "camille",
    })
    expect(snapshot[0].actions).toContain("setValue")
  })

  test("act picks an option by label and the app sees the agent as the source", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: assign Inès" }).click()
    await expect(
      page.getByRole("status").filter({ hasText: "Done" })
    ).toBeVisible()
    await expect(reviewer(page)).toHaveValue("Inès Ruiz")
    await expect(
      page.getByText("Reviewer set to Inès Ruiz by the agent")
    ).toBeVisible()
  })

  test("allow() refuses the step: the value stays put and the refusal shows", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: assign Salomé" }).click()
    const refused = page.getByRole("status").filter({ hasText: "Refused" })
    await expect(refused).toBeVisible()
    await expect(reviewer(page)).toHaveValue("Camille Ferrand")
    await expect(page.getByText("No change yet.")).toBeVisible()
  })
})
