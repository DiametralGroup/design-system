// Tree on UI SDK (ADR 0004), through this package's Collapsible: every
// TreeItem is a UI SDK collapsible. It must keep the contract the Base UI
// version had (a tree of treeitems whose branch triggers are buttons with
// aria-expanded, the caret swapping off it, Tab visiting every trigger,
// Enter and Space toggling) and be visible to the agent bridge: each branch
// readable through snapshot(), opened through act(), with allow() able to
// refuse a step.

import { expect, test, type Page } from "@playwright/test"

import { routePath, settle } from "./harness"

test.beforeEach(async ({ page }) => {
  await page.goto(routePath("/docs/tree"))
  await settle(page)
})

const files = (page: Page) => page.getByRole("tree", { name: "Project files" })
const branch = (page: Page, name: string) =>
  files(page).getByRole("button", { name, exact: true })

test.describe("tree keyboard, focus and ARIA", () => {
  test("branches are treeitems whose trigger carries aria-expanded", async ({
    page,
  }) => {
    const widgets = branch(page, "widgets")
    await expect(widgets).toHaveAttribute("aria-expanded", "false")
    await expect(widgets).toHaveAttribute("data-slot", "tree-item-trigger")
    const item = files(page).locator('[data-slot="tree-item"]').first()
    await expect(item).toHaveAttribute("role", "treeitem")
    await expect(item).toHaveClass(/ds-tree-item/)
    await expect(
      widgets.locator(".ds-tree-item-trigger-caret-right")
    ).toBeVisible()
    await expect(
      widgets.locator(".ds-tree-item-trigger-caret-down")
    ).toBeHidden()
  })

  test("Enter opens a branch into a group of leaves; Space closes it", async ({
    page,
  }) => {
    const widgets = branch(page, "widgets")
    await widgets.focus()
    await page.keyboard.press("Enter")
    await expect(widgets).toHaveAttribute("aria-expanded", "true")
    await expect(widgets).toHaveAttribute("data-panel-open", "")
    await expect(
      widgets.locator(".ds-tree-item-trigger-caret-down")
    ).toBeVisible()
    const group = files(page).getByRole("group").first()
    await expect(group).toHaveAttribute("data-slot", "tree-item-content")
    await expect(group.getByRole("treeitem")).toHaveCount(2)
    await expect(page.getByText("widgets opened by you")).toBeVisible()
    await page.keyboard.press("Space")
    await expect(widgets).toHaveAttribute("aria-expanded", "false")
  })

  test("Tab visits every branch trigger, with a focus ring", async ({
    page,
  }) => {
    await branch(page, "widgets").focus()
    await page.keyboard.press("Tab")
    const fixtures = branch(page, "fixtures")
    await expect(fixtures).toBeFocused()
    const shadow = await fixtures.evaluate((el) => getComputedStyle(el).boxShadow)
    expect(shadow).not.toBe("none")
  })
})

test.describe("tree through the agent bridge", () => {
  test("snapshot reads each branch by name and open state", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Read the page" }).click()
    const snapshot = JSON.parse(
      (await page.getByLabel("Agent snapshot").textContent()) ?? "[]"
    )
    expect(snapshot).toEqual(
      ["widgets", "fixtures", "secrets"].map((label) => ({
        label,
        component: "collapsible",
        open: false,
        actions: ["setOpen", "press"],
      }))
    )
  })

  test("act opens a branch and the app sees the agent as the source", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: open widgets" }).click()
    await expect(
      page.getByRole("status").filter({ hasText: "Done" })
    ).toBeVisible()
    await expect(branch(page, "widgets")).toHaveAttribute(
      "aria-expanded",
      "true"
    )
    await expect(page.getByText("widgets opened by the agent")).toBeVisible()
  })

  test("allow() refuses the step: the branch stays closed", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Agent: open secrets" }).click()
    await expect(
      page.getByRole("status").filter({ hasText: "Refused" })
    ).toBeVisible()
    await expect(branch(page, "secrets")).toHaveAttribute(
      "aria-expanded",
      "false"
    )
    await expect(page.getByText("No change yet.")).toBeVisible()
  })
})
