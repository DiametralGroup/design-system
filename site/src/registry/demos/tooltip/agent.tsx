import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@diametral/design-system/react"
import { ArrowCounterClockwiseIcon, TrashIcon } from "@phosphor-icons/react"

const TIPS = [
  { id: "undo", label: "Undo", icon: ArrowCounterClockwiseIcon },
  { id: "delete", label: "Delete slide", icon: TrashIcon },
]
const LABELS = TIPS.map((tip) => tip.label)

// One bridge per page. An agent pointing at "Delete slide" looks like it is
// about to delete, so it is refused any step on that tooltip.
const agent = createAgent({
  allow: (step) => step.label !== "Delete slide",
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function TooltipAgent() {
  const [open, setOpen] = React.useState<Record<string, boolean>>({
    undo: false,
    delete: false,
  })
  const [changedBy, setChangedBy] = React.useState<string | null>(null)
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")

  const readPage = () => {
    const entries = agent
      .snapshot()
      .filter(
        (entry) =>
          entry.component === "tooltip" &&
          entry.label &&
          LABELS.includes(entry.label)
      )
      .map(({ component, label, open, actions }) => ({
        component,
        label,
        open,
        actions,
      }))
    setSnapshot(JSON.stringify(entries, null, 2))
  }

  const run = async (id: string) => {
    const { label } = TIPS.find((tip) => tip.id === id)!
    const result = await agent.act({
      steps: [{ ref: label, action: "setOpen", args: [true] }],
    })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: `The agent showed ${label}.` }
        : {
            tone: "danger",
            title: "Refused",
            text: `allow() blocked the agent: ${label} stays hidden. (${result.error?.message})`,
          }
    )
  }

  return (
    <div className="flex max-w-md flex-col gap-4">
      <div className="flex items-center gap-3">
        {TIPS.map((tip) => (
          <Tooltip
            key={tip.id}
            open={open[tip.id]}
            onOpenChange={(next, details) => {
              setOpen((current) => ({ ...current, [tip.id]: next }))
              setChangedBy(
                `${tip.label} ${next ? "shown" : "hidden"} by ${
                  details.source === "agent" ? "the agent" : "you"
                }`
              )
            }}
          >
            <TooltipTrigger
              render={
                <Button variant="outline" size="icon-sm" aria-label={tip.label} />
              }
            >
              <tip.icon />
            </TooltipTrigger>
            <TooltipContent>{tip.label}</TooltipContent>
          </Tooltip>
        ))}
      </div>

      <p className="text-sm" aria-live="polite">
        {changedBy ?? "No change yet."}
      </p>

      <div data-agent-hidden className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={readPage}>
          Read the page
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("undo")}>
          Agent: show Undo
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("delete")}>
          Agent: show Delete slide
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
