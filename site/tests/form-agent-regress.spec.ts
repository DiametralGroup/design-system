// Form moved off Base UI (ADR 0004): UI SDK has no form part, so it is a
// native <form> rendered through UI SDK's renderElement. It must keep its
// `.ds-form` class, `data-slot="form"` and `noValidate` default, submit on
// Enter like any native form, and let the agent bridge fill its controls and
// press its buttons — while a submit marked `data-agent-confirm` is refused.

import { expect, test } from "@playwright/test"

import { routePath, settle } from "./harness"

const agentDemo = (page: import("@playwright/test").Page) =>
  page.locator("form", { has: page.getByLabel("Client") })

test.describe("form markup and keyboard", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(routePath("/docs/form"))
    await settle(page)
  })

  test("keeps its class, slot and noValidate default", async ({ page }) => {
    const form = agentDemo(page)
    await expect(form).toHaveAttribute("data-slot", "form")
    await expect(form).toHaveClass(/ds-form/)
    await expect(form).toHaveAttribute("novalidate", "")
  })

  test("Tab moves through the fields, Enter submits natively", async ({
    page,
  }) => {
    const client = page.getByLabel("Client")
    await client.click()
    await client.pressSequentially("Atelier Nord")
    await page.keyboard.press("Tab")
    await expect(page.getByLabel("Amount")).toBeFocused()
    await page.keyboard.type("80")
    await page.keyboard.press("Enter")
    await expect(
      page.getByText("Invoice sent to Atelier Nord for 80 €")
    ).toBeVisible()
  })
})

test.describe("form through the agent bridge", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(routePath("/docs/form"))
    await settle(page)
  })

  test("snapshot lists the fields and buttons, with the confirm", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    expect(snapshot.map((entry: { label: string }) => entry.label)).toEqual([
      "Client",
      "Amount",
      "Save draft",
      "Send invoice",
    ])
    expect(snapshot[0].actions).toContain("setValue")
    expect(snapshot[2].actions).toContain("press")
    expect(snapshot[3].confirm).toBe("Emails the invoice to the client")
    expect(
      snapshot.some((entry: { label: string }) => entry.label === "Read the page")
    ).toBe(false)
  })

  test("act fills the fields and presses Save draft", async ({ page }) => {
    await page
      .getByRole("button", { name: "Agent: fill and save a draft" })
      .click()
    await expect(
      page.getByRole("status").filter({ hasText: "Done" })
    ).toContainText("filled the form")
    await expect(page.getByLabel("Client")).toHaveValue("Atelier Nord")
    await expect(page.getByLabel("Amount")).toHaveValue("1200")
    await expect(
      page.getByText("Draft saved by the agent: Atelier Nord, 1200")
    ).toBeVisible()
  })

  test("the confirm-marked submit is refused and nothing is sent", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: send the invoice" }).click()
    await expect(
      page.getByRole("status").filter({ hasText: "Refused" })
    ).toContainText("nothing was sent")
    await expect(page.getByText(/Invoice sent/)).toHaveCount(0)
  })
})
