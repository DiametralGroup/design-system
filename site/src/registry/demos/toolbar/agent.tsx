import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarSeparator,
} from "@diametral/design-system/react"
import {
  ArrowUUpLeftIcon,
  ArrowUUpRightIcon,
  TrashIcon,
} from "@phosphor-icons/react"

// One bridge per page. Deleting is the person's call, so the agent is
// refused any step that would press Delete.
const agent = createAgent({
  allow: (step) => step.label !== "Delete draft",
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

const BUTTONS = ["Undo edit", "Redo edit", "Delete draft"]

export default function ToolbarAgent() {
  const [log, setLog] = React.useState<string | null>(null)
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")

  const pressed =
    (label: string) => (_event: unknown, details?: { source?: string }) =>
      setLog(
        `${label} pressed by ${details?.source === "agent" ? "the agent" : "you"}`
      )

  const readPage = () => {
    const entries = agent
      .snapshot()
      .filter(
        (entry) =>
          entry.label === "Editing" || BUTTONS.includes(entry.label ?? "")
      )
      .map(({ label, component, actions }) => ({ label, component, actions }))
    setSnapshot(JSON.stringify(entries, null, 2))
  }

  const run = async (label: string) => {
    const result = await agent.act({
      steps: [{ ref: label, action: "press" }],
    })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: `The agent pressed ${label}.` }
        : {
            tone: "danger",
            title: "Refused",
            text: `allow() blocked the agent: nothing was pressed. (${result.error?.message})`,
          }
    )
    readPage()
  }

  return (
    <div className="flex max-w-md flex-col gap-4">
      <Toolbar aria-label="Editing">
        <ToolbarGroup>
          <ToolbarButton aria-label="Undo edit" onClick={pressed("Undo edit")}>
            <ArrowUUpLeftIcon />
          </ToolbarButton>
          <ToolbarButton aria-label="Redo edit" onClick={pressed("Redo edit")}>
            <ArrowUUpRightIcon />
          </ToolbarButton>
        </ToolbarGroup>
        <ToolbarSeparator />
        <ToolbarButton
          aria-label="Delete draft"
          variant="danger"
          onClick={pressed("Delete draft")}
        >
          <TrashIcon />
        </ToolbarButton>
      </Toolbar>

      <p className="text-sm" aria-live="polite">
        {log ?? "Nothing pressed yet."}
      </p>

      <div data-agent-hidden className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={readPage}>
          Read the page
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("Undo edit")}>
          Agent: press Undo
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("Delete draft")}>
          Agent: press Delete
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
