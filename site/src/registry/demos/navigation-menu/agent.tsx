import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@diametral/design-system/react"

const MENUS = [
  { value: "guides", label: "Guides", links: ["Installation", "Theming"] },
  { value: "components", label: "Components", links: ["Button", "Select"] },
  { value: "billing", label: "Billing", links: ["Invoices", "Payment methods"] },
]

// One bridge per page. Billing is the person's business, so the agent is
// refused any step that would open it.
const agent = createAgent({
  allow: (step) =>
    !(
      step.label === "Docs" &&
      step.action === "setValue" &&
      String(step.args?.[0]) === "billing"
    ),
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function NavigationMenuAgent() {
  const [changedBy, setChangedBy] = React.useState<string | null>(null)
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")

  const readPage = () => {
    const entries = agent
      .snapshot()
      .filter((entry) => entry.label === "Docs")
      .map(({ label, component, value, actions }) => ({
        label,
        component,
        value,
        actions,
      }))
    setSnapshot(JSON.stringify(entries, null, 2))
  }

  const run = async (value: string) => {
    const result = await agent.act({
      steps: [{ ref: "Docs", action: "setValue", args: [value] }],
    })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: `The agent opened ${value}.` }
        : {
            tone: "danger",
            title: "Refused",
            text: `allow() blocked the agent: the menu stays as it was. (${result.error?.message})`,
          }
    )
    readPage()
  }

  return (
    <div className="flex max-w-xl flex-col gap-4">
      <NavigationMenu
        aria-label="Docs"
        onValueChange={(next, details) => {
          if (details.source === "agent")
            setChangedBy(`${next ?? "Nothing"} opened by the agent`)
        }}
      >
        <NavigationMenuList>
          {MENUS.map((menu) => (
            <NavigationMenuItem key={menu.value} value={menu.value}>
              <NavigationMenuTrigger>{menu.label}</NavigationMenuTrigger>
              <NavigationMenuContent>
                <ul className="grid w-56 gap-0.5">
                  {menu.links.map((link) => (
                    <li key={link}>
                      <NavigationMenuLink
                        href="#navigation-menu"
                        className="block px-3 py-2 text-sm"
                      >
                        {link}
                      </NavigationMenuLink>
                    </li>
                  ))}
                </ul>
              </NavigationMenuContent>
            </NavigationMenuItem>
          ))}
        </NavigationMenuList>
      </NavigationMenu>

      <p className="text-sm" aria-live="polite">
        {changedBy ?? "No change by the agent yet."}
      </p>

      <div data-agent-hidden className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={readPage}>
          Read the page
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("components")}>
          Agent: open Components
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("billing")}>
          Agent: open Billing
        </Button>
      </div>

      {outcome && (
        <Alert tone={outcome.tone} role="status">
          <AlertTitle>{outcome.title}</AlertTitle>
          <AlertDescription>{outcome.text}</AlertDescription>
        </Alert>
      )}

      {snapshot && (
        <pre
          aria-label="Agent snapshot"
          className="overflow-x-auto font-mono text-xs"
        >
          {snapshot}
        </pre>
      )}
    </div>
  )
}
