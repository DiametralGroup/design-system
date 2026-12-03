import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Label,
  Textarea,
} from "@diametral/design-system/react"

const FIELDS = [
  { id: "notes", label: "Speaker notes" },
  { id: "disclaimer", label: "Legal disclaimer" },
]
const LABELS = FIELDS.map((field) => field.label)

// One bridge per page. Legal wording is the person's call, so the agent is
// refused any step on the disclaimer.
const agent = createAgent({
  allow: (step) => step.label !== "Legal disclaimer",
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function TextareaAgent() {
  const [values, setValues] = React.useState<Record<string, string>>({
    notes: "Open with the Q3 numbers.",
    disclaimer: "Figures are unaudited.",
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
        ? { tone: "success", title: "Done", text: `The agent rewrote ${label}.` }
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
            <Label htmlFor={`textarea-agent-${field.id}`}>{field.label}</Label>
            <Textarea
              id={`textarea-agent-${field.id}`}
              rows={2}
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
          onClick={() =>
            run("Speaker notes", "Open with the Q3 numbers, then the roadmap.")
          }
        >
          Agent: rewrite the notes
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => run("Legal disclaimer", "")}
        >
          Agent: clear the disclaimer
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
