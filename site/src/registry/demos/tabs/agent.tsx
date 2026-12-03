import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@diametral/design-system/react"

const SECTIONS = [
  { value: "account", label: "Account", text: "Name, email and sign-in." },
  { value: "alerts", label: "Alerts", text: "What reaches you, and where." },
  { value: "billing", label: "Billing", text: "Plan, invoices and card." },
]

// One bridge per page. Billing is the person's business, so the agent is
// refused any step that would open it (by label or by value).
const agent = createAgent({
  allow: (step) =>
    !(
      step.action === "setValue" &&
      String(step.args?.[0]).toLowerCase() === "billing"
    ),
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function TabsAgent() {
  const [tab, setTab] = React.useState<string | null>("account")
  const [changedBy, setChangedBy] = React.useState<string | null>(null)
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")

  const readPage = () => {
    const entries = agent
      .snapshot()
      .filter((entry) => entry.label === "Settings sections")
      .map(({ label, component, value, items, actions }) => ({
        label,
        component,
        value,
        items,
        actions,
      }))
    setSnapshot(JSON.stringify(entries, null, 2))
  }

  const run = async (label: string) => {
    const result = await agent.act({
      steps: [{ ref: "Settings sections", action: "setValue", args: [label] }],
    })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: `The agent opened ${label}.` }
        : {
            tone: "danger",
            title: "Refused",
            text: `allow() blocked the agent: the tab stays as it was. (${result.error?.message})`,
          }
    )
    readPage()
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Tabs
        value={tab}
        onValueChange={(next, details) => {
          setTab(next)
          const label = SECTIONS.find((s) => s.value === next)?.label
          setChangedBy(
            `${label} opened by ${details.source === "agent" ? "the agent" : "you"}`
          )
        }}
        className="w-full"
      >
        <TabsList aria-label="Settings sections">
          {SECTIONS.map((section) => (
            <TabsTrigger key={section.value} value={section.value}>
              {section.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {SECTIONS.map((section) => (
          <TabsContent key={section.value} value={section.value}>
            {section.text}
          </TabsContent>
        ))}
      </Tabs>

      <p className="text-sm" aria-live="polite">
        {changedBy ?? "No change yet."}
      </p>

      <div data-agent-hidden className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={readPage}>
          Read the page
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("Alerts")}>
          Agent: open Alerts
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("Billing")}>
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
