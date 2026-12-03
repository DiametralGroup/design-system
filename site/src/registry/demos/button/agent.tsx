import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
} from "@diametral/design-system/react"

const LABELS = ["Save draft", "Delete slide"]

// One bridge per page. A step on a control marked `data-agent-confirm` needs
// the person; this demo has no person to ask, so it refuses those steps.
const agent = createAgent({ allow: (step) => !step.confirm })

type Outcome = { tone: "success" | "danger"; title: string; text: string }

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export default function ButtonAgent() {
  const [log, setLog] = React.useState<string | null>(null)
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")

  const readPage = () => {
    const entries = agent
      .snapshot()
      .filter((entry) => entry.label && LABELS.includes(entry.label))
      .map(({ label, actions, confirm }) => ({ label, actions, confirm }))
    setSnapshot(JSON.stringify(entries, null, 2))
  }

  const press = async (label: string) => {
    const result = await agent.act({ steps: [{ ref: label, action: "press" }] })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: `The agent pressed ${label}.` }
        : {
            tone: "danger",
            title: "Refused",
            text: `${label} needs the person: nothing happened. (${result.error?.message})`,
          }
    )
  }

  return (
    <div className="flex max-w-md flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={async (_event, details) => {
            await wait(300)
            setLog(
              `Draft saved by ${details?.source === "agent" ? "the agent" : "you"}`
            )
          }}
        >
          Save draft
        </Button>
        <Button
          variant="destructive"
          data-agent-confirm="Deletes the slide and its notes"
          onClick={() => setLog("Slide deleted")}
        >
          Delete slide
        </Button>
      </div>

      <p className="text-sm" aria-live="polite">
        {log ?? "Nothing pressed yet."}
      </p>

      <div data-agent-hidden className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={readPage}>
          Read the page
        </Button>
        <Button variant="outline" size="sm" onClick={() => press("Save draft")}>
          Agent: press Save draft
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => press("Delete slide")}
        >
          Agent: press Delete slide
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
