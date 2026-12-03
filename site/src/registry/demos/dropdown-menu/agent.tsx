import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@diametral/design-system/react"

const MENU = "Deck actions"

// One bridge per page. Deleting a deck is the person's call, so the agent is
// refused any step that presses "Delete".
const agent = createAgent({
  allow: (step) => !(step.action === "press" && step.args?.[0] === "Delete"),
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function DropdownMenuAgent() {
  const [open, setOpen] = React.useState(false)
  const [changedBy, setChangedBy] = React.useState<string | null>(null)
  const [log, setLog] = React.useState<string[]>([])
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")

  const did = (what: string) => setLog((current) => [...current, what])

  const readPage = () => {
    const entries = agent
      .snapshot()
      .filter((entry) => entry.label === MENU)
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
        { ref: MENU, action: "setOpen", args: [true] },
        { ref: MENU, action: "press", args: [item] },
      ],
    })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: `The agent chose ${item}.` }
        : {
            tone: "danger",
            title: "Refused",
            text: `allow() blocked the agent: the deck was not ${item.toLowerCase()}d. (${result.error?.message})`,
          }
    )
  }

  return (
    <div className="flex max-w-md flex-col gap-4">
      <div>
        <DropdownMenu
          open={open}
          onOpenChange={(next, details) => {
            setOpen(next)
            setChangedBy(
              `${MENU} ${next ? "opened" : "closed"} by ${
                details.source === "agent" ? "the agent" : "you"
              }`
            )
          }}
        >
          <DropdownMenuTrigger render={<Button variant="outline" />}>
            {MENU}
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onClick={() => did("Duplicated")}>
              Duplicate
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => did("Renamed")}>
              Rename
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => did("Deleted")}
            >
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <p className="text-sm" aria-live="polite">
        {changedBy ?? "No change yet."}
      </p>
      <p className="text-sm" aria-label="Deck history">
        {log.length ? log.join(", ") : "Nothing done to the deck yet."}
      </p>

      <div data-agent-hidden className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={readPage}>
          Read the page
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("Duplicate")}>
          Agent: duplicate the deck
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("Delete")}>
          Agent: delete the deck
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
