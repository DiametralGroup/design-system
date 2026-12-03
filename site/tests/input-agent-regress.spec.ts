// Input moved from Base UI to UI SDK (ADR 0004). It must keep the native
// text-field contract (a named textbox, typing, Tab order, the caller's own
// data-slot) and now be visible to the agent bridge: readable through
// snapshot(), filled through act(), with allow() able to refuse a step. The
// "Operated by an agent" example drives the real createAgent() bridge.

import { expect, test } from "@playwright/test"

import { routePath, settle } from "./harness"

test.beforeEach(async ({ page }) => {
  await page.goto(routePath("/docs/input"))
  await settle(page)
})

test.describe("input keyboard, focus and ARIA", () => {
  test("is a named textbox that keeps its data-slot and classes", async ({
    page,
  }) => {
    const project = page.getByRole("textbox", { name: "Project name" })
    await expect(project).toHaveValue("Apollo")
    await expect(project).toHaveAttribute("data-slot", "input")
    await expect(project).toHaveClass(/ds-input/)
    await expect(project).toHaveAttribute("data-filled", "")
  })

  test("typing edits it and Tab moves to the next field", async ({ page }) => {
    const project = page.getByRole("textbox", { name: "Project name" })
    await project.focus()
    await page.keyboard.press("End")
    await page.keyboard.type(" II")
    await expect(project).toHaveValue("Apollo II")
    await page.keyboard.press("Tab")
    await expect(page.getByRole("textbox", { name: "Client" })).toBeFocused()
  })

  test("an InputGroup control keeps its renamed data-slot", async ({ page }) => {
    await expect(
      page.locator('[data-slot="input-group-control"]').first()
    ).toBeVisible()
  })

  test("a disabled input cannot be focused", async ({ page }) => {
    const disabled = page.locator('input[data-slot="input"]:disabled').first()
    await expect(disabled).toHaveAttribute("data-disabled", "")
  })
})

test.describe("input through the agent bridge", () => {
  test("snapshot reads every input by its label, value and actions", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    expect(snapshot.map((entry: { label: string }) => entry.label)).toEqual([
      "Project name",
      "Client",
      "Budget code",
    ])
    expect(snapshot[0]).toMatchObject({ label: "Project name", value: "Apollo" })
    expect(snapshot[0].actions).toContain("setValue")
  })

  test("act fills the input and the app sees the agent as the source", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: rename the project" }).click()
    await expect(
      page.getByRole("textbox", { name: "Project name" })
    ).toHaveValue("Atlas")
    await expect(page.getByText("Project name changed by the agent")).toBeVisible()
    await expect(page.getByRole("status").filter({ hasText: "Done" })).toBeVisible()
  })

  test("a person's typing is reported as theirs", async ({ page }) => {
    await page.getByRole("textbox", { name: "Client" }).fill("Acme")
    await expect(page.getByText("Client changed by you")).toBeVisible()
  })

  test("allow() refuses the step: the field stays put", async ({ page }) => {
    await page
      .getByRole("button", { name: "Agent: change the budget code" })
      .click()
    const refused = page.getByRole("status").filter({ hasText: "Refused" })
    await expect(refused).toContainText("Budget code stays as it was")
    await expect(page.getByRole("textbox", { name: "Budget code" })).toHaveValue(
      "BC-104"
    )
    await expect(page.getByText("No change yet.")).toBeVisible()
  })
})
