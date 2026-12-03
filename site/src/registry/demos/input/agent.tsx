import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Input,
  Label,
} from "@diametral/design-system/react"

const FIELDS = [
  { id: "project", label: "Project name" },
  { id: "client", label: "Client" },
  { id: "budget", label: "Budget code" },
]
const LABELS = FIELDS.map((field) => field.label)

// One bridge per page. The budget code is the person's to set, so the agent
// is refused any step on it.
const agent = createAgent({
  allow: (step) => step.label !== "Budget code",
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function InputAgent() {
  const [values, setValues] = React.useState<Record<string, string>>({
    project: "Apollo",
    client: "",
    budget: "BC-104",
  })
  const [changedBy, setChangedBy] = React.useState<string | null>(null)
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")

  const readPage = () => {
    const entries = agent
      .snapshot()
      .filter((entry) => entry.label && LABELS.includes(entry.label))
      .map(({ label, value, actions }) => ({ label, value, actions }))
    setSnapshot(JSON.stringify(entries, null, 2))
  }

  const run = async (label: string, next: string) => {
    const result = await agent.act({
      steps: [{ ref: label, action: "setValue", args: [next] }],
    })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: `The agent set ${label}.` }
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
        {FIELDS.map((field) => (
          <div key={field.id} className="flex flex-col gap-1.5">
            <Label htmlFor={`input-agent-${field.id}`}>{field.label}</Label>
            <Input
              id={`input-agent-${field.id}`}
              value={values[field.id]}
              onValueChange={(next, details) => {
                setValues((current) => ({ ...current, [field.id]: next }))
                setChangedBy(
                  `${field.label} changed by ${
                    details.source === "agent" ? "the agent" : "you"
                  }`
                )
              }}
            />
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
        <Button
          variant="outline"
          size="sm"
          onClick={() => run("Project name", "Atlas")}
        >
          Agent: rename the project
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => run("Budget code", "BC-999")}
        >
          Agent: change the budget code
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
