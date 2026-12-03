import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@diametral/design-system/react"

const TARGETS = {
  preview: "Preview",
  staging: "Staging",
  production: "Production",
}

// One bridge per page. Shipping to production is the person's call, so the
// agent is refused any step that would pick it (by label or by value).
const agent = createAgent({
  allow: (step) =>
    !(
      step.label === "Deploy target" &&
      step.action === "setValue" &&
      String(step.args?.[0]).toLowerCase() === "production"
    ),
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function SelectAgent() {
  const [target, setTarget] = React.useState<string | null>("preview")
  const [changedBy, setChangedBy] = React.useState<string | null>(null)
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")

  const readPage = () => {
    const entries = agent
      .snapshot()
      .filter((entry) => entry.label === "Deploy target")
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
      steps: [{ ref: "Deploy target", action: "setValue", args: [label] }],
    })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: `The agent picked ${label}.` }
        : {
            tone: "danger",
            title: "Refused",
            text: `allow() blocked the agent: the target stays as it was. (${result.error?.message})`,
          }
    )
    readPage()
  }

  return (
    <div className="flex max-w-md flex-col gap-4">
      <Select
        items={TARGETS}
        value={target}
        onValueChange={(next, details) => {
          setTarget(next)
          setChangedBy(
            `Target set to ${next ? TARGETS[next as keyof typeof TARGETS] : "nothing"} by ${
              details.source === "agent" ? "the agent" : "you"
            }`
          )
        }}
      >
        <SelectTrigger aria-label="Deploy target" className="w-56">
          <SelectValue placeholder="Pick a target" />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(TARGETS).map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <p className="text-sm" aria-live="polite">
        {changedBy ?? "No change yet."}
      </p>

      <div data-agent-hidden className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={readPage}>
          Read the page
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("Staging")}>
          Agent: pick Staging
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("Production")}>
          Agent: pick Production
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
