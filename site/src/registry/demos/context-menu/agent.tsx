import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@diametral/design-system/react"

const FILE = "Q3 review.pptx"

// One bridge per page. Deleting a file is the person's call, so the agent is
// refused any step that presses "Delete".
const agent = createAgent({
  allow: (step) => !(step.action === "press" && step.args?.[0] === "Delete"),
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function ContextMenuAgent() {
  const [changedBy, setChangedBy] = React.useState<string | null>(null)
  const [log, setLog] = React.useState<string[]>([])
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")

  const did = (what: string) => setLog((current) => [...current, what])

  const readPage = () => {
    const entries = agent
      .snapshot()
      .filter((entry) => entry.component === "menu" && entry.label === FILE)
      .map(({ component, label, open, actions }) => ({
        component,
        label,
        open,
        actions,
      }))
    setSnapshot(JSON.stringify(entries, null, 2))
  }

  const run = async (item: string) => {
    const result = await agent.act({
      steps: [
        { ref: FILE, action: "setOpen", args: [true] },
        { ref: FILE, action: "press", args: [item] },
      ],
    })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: `The agent chose ${item}.` }
        : {
            tone: "danger",
            title: "Refused",
            text: `allow() blocked the agent: ${FILE} was not ${item.toLowerCase()}d. (${result.error?.message})`,
          }
    )
  }

  return (
    <div className="flex max-w-md flex-col gap-4">
      <ContextMenu
        onOpenChange={(next, details) =>
          setChangedBy(
            `Menu ${next ? "opened" : "closed"} by ${
              details.source === "agent" ? "the agent" : "you"
            }`
          )
        }
      >
        <ContextMenuTrigger
          aria-label={FILE}
          className="flex h-20 items-center justify-center border border-dashed border-border text-sm"
        >
          {FILE} — right-click for actions
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem onClick={() => did("Opened")}>Open</ContextMenuItem>
          <ContextMenuItem onClick={() => did("Duplicated")}>
            Duplicate
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem variant="destructive" onClick={() => did("Deleted")}>
            Delete
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>

      <p className="text-sm" aria-live="polite">
        {changedBy ?? "No change yet."}
      </p>
      <p className="text-sm" aria-label="File history">
        {log.length ? log.join(", ") : "Nothing done to the file yet."}
      </p>

      <div data-agent-hidden className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={readPage}>
          Read the page
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("Duplicate")}>
          Agent: duplicate the file
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("Delete")}>
          Agent: delete the file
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
