// Autocomplete on UI SDK (ADR 0004). It must keep the keyboard, focus and
// ARIA contract the Base UI autocomplete had (a role=combobox input whose
// typed text is the value, a listbox of suggestions filtered as it's typed,
// arrow keys moving data-highlighted while focus stays in the input, Enter
// writing the suggestion back, Escape closing and keeping the text, the empty
// message when nothing matches, inline completion) and be visible to the
// agent bridge: readable through snapshot(), changeable through act(), with
// allow() able to refuse a step. The "Operated by an agent" example drives the
// real bridge.

import { expect, test } from "@playwright/test"

import { routePath, settle } from "./harness"

test.beforeEach(async ({ page }) => {
  await page.goto(routePath("/docs/autocomplete"))
  await settle(page)
})

const city = (page: import("@playwright/test").Page) =>
  page.getByRole("combobox", { name: "Office city", exact: true })

test.describe("autocomplete keyboard, focus and ARIA", () => {
  test("the input is a named list-autocomplete combobox holding its text", async ({
    page,
  }) => {
    const input = city(page)
    await expect(input).toHaveAttribute("aria-autocomplete", "list")
    await expect(input).toHaveAttribute("aria-expanded", "false")
    await expect(input).toHaveAttribute("data-slot", "input-group-control")
    await expect(input).toHaveValue("Lyon")
  })

  test("typing filters, arrows highlight with focus kept, Enter writes it back", async ({
    page,
  }) => {
    const input = city(page)
    await input.fill("")
    await input.pressSequentially("l")
    await expect(input).toHaveAttribute("aria-expanded", "true")
    await expect(page.getByRole("option", { name: "Lille" })).toBeVisible()
    await expect(page.getByRole("option", { name: "Nantes" })).toBeHidden()

    await page.keyboard.press("ArrowDown")
    const first = page.locator(
      '[data-slot="autocomplete-item"][data-highlighted]'
    )
    await expect(first).toHaveCount(1)
    await expect(input).toBeFocused()
    await expect(input).toHaveAttribute(
      "aria-activedescendant",
      (await first.getAttribute("id"))!
    )
    const text = (await first.textContent())!.trim()

    await page.keyboard.press("Enter")
    await expect(input).toHaveAttribute("aria-expanded", "false")
    await expect(input).toHaveValue(text)
  })

  test("text matching nothing stays, with the empty message", async ({
    page,
  }) => {
    const input = city(page)
    await input.fill("Atlantis")
    const content = page.locator(
      '[data-slot="autocomplete-content"][data-open]'
    )
    await expect(content).toHaveAttribute("data-empty", "")
    await expect(content.locator(".ds-autocomplete-list")).toHaveAttribute(
      "data-empty",
      ""
    )
    await expect(content.getByText("No city matches.")).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(content).toHaveCount(0)
    await expect(input).toBeFocused()
    await expect(input).toHaveValue("Atlantis")
  })

  test('inline completion (mode="both") fills in the first match', async ({
    page,
  }) => {
    const input = page.getByPlaceholder("Europe/Paris")
    await input.click()
    await input.pressSequentially("Europe/P")
    await expect(input).toHaveValue("Europe/Paris")
    await page.keyboard.press("Enter")
    await expect(input).toHaveValue("Europe/Paris")
  })

  test("grouped items render under their group labels", async ({ page }) => {
    const input = page.getByPlaceholder("Search components…")
    await input.click()
    await input.pressSequentially("to")
    const content = page.locator(
      '[data-slot="autocomplete-content"][data-open]'
    )
    await expect(content.getByRole("option", { name: "Toggle" })).toBeVisible()
    await expect(
      content.locator('[data-slot="autocomplete-label"]', { hasText: "Actions" })
    ).toBeVisible()
  })
})

test.describe("autocomplete through the agent bridge", () => {
  test("snapshot reads the field by its label and text", async ({ page }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    expect(snapshot).toHaveLength(1)
    expect(snapshot[0]).toMatchObject({
      label: "Office city",
      component: "autocomplete",
      value: "Lyon",
    })
    expect(snapshot[0].actions).toContain("setValue")
  })

  test("act writes the text and the app sees the agent as the source", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: write Nantes" }).click()
    await expect(
      page.getByRole("status").filter({ hasText: "Done" })
    ).toBeVisible()
    await expect(city(page)).toHaveValue("Nantes")
    await expect(page.getByText("City set to Nantes by the agent")).toBeVisible()
  })

  test("allow() refuses the step: the text stays put and the refusal shows", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: write Atlantis" }).click()
    const refused = page.getByRole("status").filter({ hasText: "Refused" })
    await expect(refused).toBeVisible()
    await expect(city(page)).toHaveValue("Lyon")
    await expect(page.getByText("No change by the agent yet.")).toBeVisible()
  })
})
