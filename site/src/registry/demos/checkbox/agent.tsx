import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Checkbox,
  Label,
} from "@diametral/design-system/react"

const ITEMS = [
  { id: "outline", label: "Outline approved" },
  { id: "visuals", label: "Visuals approved" },
  { id: "legal", label: "Legal sign-off" },
]
const LABELS = ITEMS.map((item) => item.label)

// One bridge per page. Legal sign-off is the person's to give, so the agent
// is refused any step on it.
const agent = createAgent({
  allow: (step) => step.label !== "Legal sign-off",
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function CheckboxAgent() {
  const [checked, setChecked] = React.useState<Record<string, boolean>>({
    outline: true,
    visuals: false,
    legal: false,
  })
  const [changedBy, setChangedBy] = React.useState<string | null>(null)
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")

  const readPage = () => {
    const entries = agent
      .snapshot()
      .filter((entry) => entry.label && LABELS.includes(entry.label))
      .map(({ label, checked, actions }) => ({ label, checked, actions }))
    setSnapshot(JSON.stringify(entries, null, 2))
  }

  const run = async (id: string) => {
    const { label } = ITEMS.find((item) => item.id === id)!
    const result = await agent.act({
      steps: [{ ref: label, action: "setChecked", args: [!checked[id]] }],
    })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: `The agent ticked ${label}.` }
        : {
            tone: "danger",
            title: "Refused",
            text: `allow() blocked the agent: ${label} stays as it was. (${result.error?.message})`,
          }
    )
    readPage()
  }

  return (
    <div className="flex max-w-md flex-col gap-4">
      <div className="flex flex-col gap-3">
        {ITEMS.map((item) => (
          <div key={item.id} className="flex items-center gap-3">
            <Checkbox
              id={`checkbox-agent-${item.id}`}
              checked={checked[item.id]}
              onCheckedChange={(next, details) => {
                setChecked((current) => ({ ...current, [item.id]: next }))
                setChangedBy(
                  `${item.label} ${next ? "ticked" : "cleared"} by ${
                    details.source === "agent" ? "the agent" : "you"
                  }`
                )
              }}
            />
            <Label htmlFor={`checkbox-agent-${item.id}`}>{item.label}</Label>
          </div>
        ))}
      </div>

      <p className="text-sm" aria-live="polite">
        {changedBy ?? "No change yet."}
      </p>

      <div data-agent-hidden className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={readPage}>
          Read the page
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("visuals")}>
          Agent: tick Visuals approved
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("legal")}>
          Agent: tick Legal sign-off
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
