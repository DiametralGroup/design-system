import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Meter,
  MeterLabel,
  MeterValue,
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@diametral/design-system/react"

const LABELS = ["Export", "Storage used"]

// One bridge per page. A progress bar and a meter are readings: the agent can
// read them but has no action to call on them.
const agent = createAgent()

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function ProgressAgent() {
  const [exported, setExported] = React.useState(40)
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")

  const readPage = () => {
    const entries = agent
      .snapshot()
      .filter((entry) => entry.label && LABELS.includes(entry.label))
      .map(({ label, component, value, actions }) => ({
        label,
        component,
        value,
        actions,
      }))
    setSnapshot(JSON.stringify(entries, null, 2))
  }

  const tryToFinish = async () => {
    const result = await agent.act({
      steps: [{ ref: "Export", action: "setValue", args: [100] }],
    })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: "The agent finished the export." }
        : {
            tone: "danger",
            title: "Refused",
            text: `A progress bar takes no action: the export stays at ${exported}%. (${result.error?.message})`,
          }
    )
  }

  return (
    <div className="flex max-w-md flex-col gap-4">
      <Progress value={exported}>
        <ProgressLabel>Export</ProgressLabel>
        <ProgressValue />
      </Progress>
      <Meter value={72} tone="warning">
        <MeterLabel>Storage used</MeterLabel>
        <MeterValue />
      </Meter>

      <div data-agent-hidden className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setExported((value) => Math.min(100, value + 20))}
        >
          Advance the export
        </Button>
        <Button variant="outline" size="sm" onClick={readPage}>
          Read the page
        </Button>
        <Button variant="outline" size="sm" onClick={tryToFinish}>
          Agent: finish the export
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
