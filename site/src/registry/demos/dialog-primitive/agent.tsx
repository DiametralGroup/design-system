import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@diametral/design-system/react"

const DIALOGS = [
  {
    id: "rename",
    title: "Rename slide",
    description: "The new name shows in the outline and the presenter view.",
  },
  {
    id: "delete",
    title: "Delete deck",
    description: "Every slide and comment in the deck goes with it.",
  },
]
const TITLES = DIALOGS.map((dialog) => dialog.title)

// One bridge per page. Deleting is the person's call, so the agent is refused
// any step on the "Delete deck" dialog.
const agent = createAgent({
  allow: (step) => step.label !== "Delete deck",
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function DialogAgent() {
  const [open, setOpen] = React.useState<Record<string, boolean>>({
    rename: false,
    delete: false,
  })
  const [changedBy, setChangedBy] = React.useState<string | null>(null)
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")

  const readPage = () => {
    const entries = agent
      .snapshot()
      .filter((entry) => entry.label && TITLES.includes(entry.label))
      .map(({ component, label, open, actions }) => ({
        component,
        label,
        open,
        actions,
      }))
    setSnapshot(JSON.stringify(entries, null, 2))
  }

  const run = async (id: string) => {
    const { title } = DIALOGS.find((dialog) => dialog.id === id)!
    const result = await agent.act({
      steps: [{ ref: title, action: "setOpen", args: [true] }],
    })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: `The agent opened ${title}.` }
        : {
            tone: "danger",
            title: "Refused",
            text: `allow() blocked the agent: ${title} stays closed. (${result.error?.message})`,
          }
    )
  }

  return (
    <div className="flex max-w-md flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {DIALOGS.map((dialog) => (
          <Dialog
            key={dialog.id}
            open={open[dialog.id]}
            onOpenChange={(next, details) => {
              setOpen((current) => ({ ...current, [dialog.id]: next }))
              setChangedBy(
                `${dialog.title} ${next ? "opened" : "closed"} by ${
                  details.source === "agent" ? "the agent" : "you"
                }`
              )
            }}
          >
            <DialogTrigger render={<Button variant="outline" />}>
              {dialog.title}
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{dialog.title}</DialogTitle>
                <DialogDescription>{dialog.description}</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose render={<Button variant="outline" />}>
                  Cancel
                </DialogClose>
                <DialogClose render={<Button />}>Confirm</DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ))}
      </div>

      <p className="text-sm" aria-live="polite">
        {changedBy ?? "No change yet."}
      </p>

      <div data-agent-hidden className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={readPage}>
          Read the page
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("rename")}>
          Agent: open Rename slide
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("delete")}>
          Agent: open Delete deck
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
