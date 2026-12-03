import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@diametral/design-system/react"

const POPOVERS = [
  {
    id: "notes",
    title: "Speaker notes",
    description: "Notes stay on the presenter view and never reach the slide.",
  },
  {
    id: "billing",
    title: "Billing",
    description: "Seats, invoices and the card on file.",
  },
]
const TITLES = POPOVERS.map((popover) => popover.title)

// One bridge per page. Billing is the person's business, so the agent is
// refused any step on the "Billing" popover.
const agent = createAgent({
  allow: (step) => step.label !== "Billing",
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function PopoverAgent() {
  const [open, setOpen] = React.useState<Record<string, boolean>>({
    notes: false,
    billing: false,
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
    const { title } = POPOVERS.find((popover) => popover.id === id)!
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
        {POPOVERS.map((popover) => (
          <Popover
            key={popover.id}
            open={open[popover.id]}
            onOpenChange={(next, details) => {
              setOpen((current) => ({ ...current, [popover.id]: next }))
              setChangedBy(
                `${popover.title} ${next ? "opened" : "closed"} by ${
                  details.source === "agent" ? "the agent" : "you"
                }`
              )
            }}
          >
            <PopoverTrigger render={<Button variant="outline" />}>
              {popover.title}
            </PopoverTrigger>
            <PopoverContent align="start">
              <PopoverHeader>
                <PopoverTitle>{popover.title}</PopoverTitle>
                <PopoverDescription>{popover.description}</PopoverDescription>
              </PopoverHeader>
              <Button size="sm" variant="outline">
                Edit
              </Button>
            </PopoverContent>
          </Popover>
        ))}
      </div>

      <p className="text-sm" aria-live="polite">
        {changedBy ?? "No change yet."}
      </p>

      <div data-agent-hidden className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={readPage}>
          Read the page
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("notes")}>
          Agent: open Speaker notes
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("billing")}>
          Agent: open Billing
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
