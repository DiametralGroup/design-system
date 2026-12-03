import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Label,
  RadioGroup,
  RadioGroupItem,
} from "@diametral/design-system/react"

const AUDIENCES = [
  { value: "team", label: "My team" },
  { value: "company", label: "Whole company" },
  { value: "public", label: "Anyone with the link" },
]

// One bridge per page. Sharing outside the company is the person's call, so
// the agent is refused the "public" value.
const agent = createAgent({
  allow: (step) => !JSON.stringify(step.args).includes("public"),
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function RadioGroupAgent() {
  const [value, setValue] = React.useState<string | null>("team")
  const [changedBy, setChangedBy] = React.useState<string | null>(null)
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")

  const readPage = () => {
    const entries = agent
      .snapshot()
      .filter((entry) => entry.label === "Share with")
      .map(({ label, value, items, actions }) => ({
        label,
        value,
        items,
        actions,
      }))
    setSnapshot(JSON.stringify(entries, null, 2))
  }

  const run = async (next: string) => {
    const result = await agent.act({
      steps: [{ ref: "Share with", action: "setValue", args: [next] }],
    })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: `The agent chose ${next}.` }
        : {
            tone: "danger",
            title: "Refused",
            text: `allow() blocked the agent: the audience stays as it was. (${result.error?.message})`,
          }
    )
    readPage()
  }

  return (
    <div className="flex max-w-md flex-col gap-4">
      <Label id="radio-group-agent-label">Share with</Label>
      <RadioGroup
        aria-labelledby="radio-group-agent-label"
        value={value}
        onValueChange={(next, details) => {
          setValue(next)
          setChangedBy(
            `Audience set to ${next} by ${
              details.source === "agent" ? "the agent" : "you"
            }`
          )
        }}
      >
        {AUDIENCES.map((audience) => (
          <div key={audience.value} className="flex items-center gap-3">
            <RadioGroupItem
              id={`radio-group-agent-${audience.value}`}
              value={audience.value}
            />
            <Label htmlFor={`radio-group-agent-${audience.value}`}>
              {audience.label}
            </Label>
          </div>
        ))}
      </RadioGroup>

      <p className="text-sm" aria-live="polite">
        {changedBy ?? "No change yet."}
      </p>

      <div data-agent-hidden className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={readPage}>
          Read the page
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("Whole company")}>
          Agent: share with the company
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("public")}>
          Agent: share publicly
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
