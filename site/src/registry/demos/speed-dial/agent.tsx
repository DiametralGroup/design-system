import * as React from "react"
import {
  ArchiveIcon,
  LinkIcon,
  PlusIcon,
  TrashIcon,
} from "@phosphor-icons/react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  SpeedDial,
  SpeedDialAction,
} from "@diametral/design-system/react"

const DIAL = "Report actions"

// One bridge per page. Deleting is the person's call, so the agent is refused
// any step that presses "Delete report".
const agent = createAgent({
  allow: (step) =>
    !(step.action === "press" && step.args?.[0] === "Delete report"),
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function SpeedDialAgent() {
  const [changedBy, setChangedBy] = React.useState<string | null>(null)
  const [log, setLog] = React.useState<string[]>([])
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")

  const did = (what: string) => setLog((current) => [...current, what])

  const readPage = () => {
    const entries = agent
      .snapshot()
      .filter((entry) => entry.label === DIAL)
      .map(({ component, label, open, actions }) => ({
        component,
        label,
        open,
        actions,
      }))
    setSnapshot(JSON.stringify(entries, null, 2))
  }

  const run = async (action: string) => {
    const result = await agent.act({
      steps: [
        { ref: DIAL, action: "setOpen", args: [true] },
        { ref: DIAL, action: "press", args: [action] },
      ],
    })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: `The agent chose ${action}.` }
        : {
            tone: "danger",
            title: "Refused",
            text: `allow() blocked the agent: ${action} did not run. (${result.error?.message})`,
          }
    )
  }

  return (
    <div className="flex max-w-md flex-col gap-4">
      <div className="relative h-64 w-full border border-border bg-muted/30">
        <SpeedDial
          label={DIAL}
          icon={<PlusIcon />}
          side="bottom"
          className="absolute end-4 top-4 bottom-auto"
          onOpenChange={(next, details) =>
            setChangedBy(
              `${DIAL} ${next ? "opened" : "closed"} by ${
                details.source === "agent" ? "the agent" : "you"
              }`
            )
          }
        >
          <SpeedDialAction icon={<LinkIcon />} onClick={() => did("Link copied")}>
            Copy link
          </SpeedDialAction>
          <SpeedDialAction icon={<ArchiveIcon />} onClick={() => did("Archived")}>
            Archive
          </SpeedDialAction>
          <SpeedDialAction icon={<TrashIcon />} onClick={() => did("Deleted")}>
            Delete report
          </SpeedDialAction>
        </SpeedDial>
      </div>

      <p className="text-sm" aria-live="polite">
        {changedBy ?? "No change yet."}
      </p>
      <p className="text-sm" aria-label="Report history">
        {log.length ? log.join(", ") : "Nothing done to the report yet."}
      </p>

      <div data-agent-hidden className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={readPage}>
          Read the page
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("Archive")}>
          Agent: archive the report
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("Delete report")}>
          Agent: delete the report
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
