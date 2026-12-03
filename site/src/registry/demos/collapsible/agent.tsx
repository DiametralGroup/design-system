import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@diametral/design-system/react"

const PANELS = [
  { id: "headers", label: "Response headers", text: "content-type: application/json" },
  { id: "token", label: "Access token", text: "Bearer ••••••••" },
]

// One bridge per page. The token is the person's to reveal, so the agent is
// refused any step on it.
const agent = createAgent({
  allow: (step) => step.label !== "Access token",
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function CollapsibleAgent() {
  const [open, setOpen] = React.useState<Record<string, boolean>>({})
  const [changedBy, setChangedBy] = React.useState<string | null>(null)
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")

  const readPage = () => {
    const labels = PANELS.map((panel) => panel.label)
    const entries = agent
      .snapshot()
      // The trigger renders a Button, which the bridge also lists (as a
      // "button" with press); keep the collapsibles.
      .filter(
        (entry) =>
          entry.component === "collapsible" &&
          !!entry.label &&
          labels.includes(entry.label)
      )
      .map(({ label, component, open, actions }) => ({
        label,
        component,
        open,
        actions,
      }))
    setSnapshot(JSON.stringify(entries, null, 2))
  }

  const run = async (label: string) => {
    const result = await agent.act({
      steps: [{ ref: label, action: "setOpen", args: [true] }],
    })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: `The agent opened ${label}.` }
        : {
            tone: "danger",
            title: "Refused",
            text: `allow() blocked the agent: ${label} stays closed. (${result.error?.message})`,
          }
    )
    readPage()
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      {PANELS.map((panel) => (
        <Collapsible
          key={panel.id}
          open={!!open[panel.id]}
          onOpenChange={(next, details) => {
            setOpen((current) => ({ ...current, [panel.id]: next }))
            setChangedBy(
              `${panel.label} ${next ? "opened" : "closed"} by ${
                details.source === "agent" ? "the agent" : "you"
              }`
            )
          }}
        >
          <CollapsibleTrigger render={<Button size="sm" variant="outline" />}>
            {panel.label}
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-2 border border-border p-3 font-mono text-xs text-muted-foreground">
            {panel.text}
          </CollapsibleContent>
        </Collapsible>
      ))}

      <p className="text-sm" aria-live="polite">
        {changedBy ?? "No change yet."}
      </p>

      <div data-agent-hidden className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={readPage}>
          Read the page
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => run("Response headers")}
        >
          Agent: open Response headers
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("Access token")}>
          Agent: open Access token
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
