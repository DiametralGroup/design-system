import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Label,
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@diametral/design-system/react"

const FIELDS = [
  { id: "seats", label: "Seats", max: 50 },
  { id: "rate", label: "Day rate", max: 2000 },
]
const LABELS = FIELDS.map((field) => field.label)

// One bridge per page. Pricing is the person's call, so the agent is refused
// any step on the day rate.
const agent = createAgent({
  allow: (step) => step.label !== "Day rate",
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function NumberFieldAgent() {
  const [values, setValues] = React.useState<Record<string, number | null>>({
    seats: 4,
    rate: 850,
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

  const run = async (label: string, action: string, args: unknown[] = []) => {
    const result = await agent.act({ steps: [{ ref: label, action, args }] })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: `The agent changed ${label}.` }
        : {
            tone: "danger",
            title: "Refused",
            text: `allow() blocked the agent: ${label} stays as it was. (${result.error?.message})`,
          }
    )
    readPage()
  }

  return (
    <div className="flex max-w-xs flex-col gap-4">
      {FIELDS.map((field) => (
        <div key={field.id} className="flex flex-col gap-1.5">
          <Label id={`number-field-agent-${field.id}`}>{field.label}</Label>
          <NumberField
            min={0}
            max={field.max}
            value={values[field.id]}
            onValueChange={(next, details) => {
              setValues((current) => ({ ...current, [field.id]: next }))
              setChangedBy(
                `${field.label} set to ${next} by ${
                  details.source === "agent" ? "the agent" : "you"
                }`
              )
            }}
          >
            <NumberFieldGroup>
              <NumberFieldDecrement aria-label={`Decrease ${field.label}`} />
              <NumberFieldInput
                aria-labelledby={`number-field-agent-${field.id}`}
              />
              <NumberFieldIncrement aria-label={`Increase ${field.label}`} />
            </NumberFieldGroup>
          </NumberField>
        </div>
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
          onClick={() => run("Seats", "setValue", [12])}
        >
          Agent: book 12 seats
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("Seats", "increment")}>
          Agent: one more seat
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => run("Day rate", "setValue", [1200])}
        >
          Agent: raise the day rate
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
