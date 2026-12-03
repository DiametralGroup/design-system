import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Checkbox,
  CheckboxGroup,
  Label,
} from "@diametral/design-system/react"

const FORMATS = [
  { value: "pdf", label: "PDF" },
  { value: "pptx", label: "PowerPoint" },
  { value: "link", label: "Public link" },
]

// One bridge per page. Publishing a public link is the person's call, so the
// agent is refused any value that includes it.
const agent = createAgent({
  allow: (step) => !JSON.stringify(step.args).includes("link"),
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function CheckboxGroupAgent() {
  const [value, setValue] = React.useState<string[]>(["pdf"])
  const [changedBy, setChangedBy] = React.useState<string | null>(null)
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")

  const readPage = () => {
    const entries = agent
      .snapshot()
      .filter((entry) => entry.label === "Export formats")
      .map(({ label, value, actions }) => ({ label, value, actions }))
    setSnapshot(JSON.stringify(entries, null, 2))
  }

  const run = async (next: string[]) => {
    const result = await agent.act({
      steps: [{ ref: "Export formats", action: "setValue", args: [next] }],
    })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: `The agent chose ${next.join(", ")}.` }
        : {
            tone: "danger",
            title: "Refused",
            text: `allow() blocked the agent: the formats stay as they were. (${result.error?.message})`,
          }
    )
    readPage()
  }

  return (
    <div className="flex max-w-md flex-col gap-4">
      <Label id="checkbox-group-agent-label">Export formats</Label>
      <CheckboxGroup
        aria-labelledby="checkbox-group-agent-label"
        value={value}
        onValueChange={(next, details) => {
          setValue(next)
          setChangedBy(
            `Formats set to ${next.join(", ") || "none"} by ${
              details.source === "agent" ? "the agent" : "you"
            }`
          )
        }}
      >
        {FORMATS.map((format) => (
          <div key={format.value} className="flex items-center gap-3">
            <Checkbox
              id={`checkbox-group-agent-${format.value}`}
              value={format.value}
            />
            <Label htmlFor={`checkbox-group-agent-${format.value}`}>
              {format.label}
            </Label>
          </div>
        ))}
      </CheckboxGroup>

      <p className="text-sm" aria-live="polite">
        {changedBy ?? "No change yet."}
      </p>

      <div data-agent-hidden className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={readPage}>
          Read the page
        </Button>
        <Button variant="outline" size="sm" onClick={() => run(["pdf", "pptx"])}>
          Agent: add PowerPoint
        </Button>
        <Button variant="outline" size="sm" onClick={() => run(["pdf", "link"])}>
          Agent: add a public link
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
