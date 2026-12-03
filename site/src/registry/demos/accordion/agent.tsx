import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
} from "@diametral/design-system/react"

const SECTIONS = [
  { value: "scope", label: "Scope", text: "Two workshops and a written brief." },
  { value: "budget", label: "Budget", text: "Fixed fee, invoiced monthly." },
  { value: "contract", label: "Contract", text: "Signed copy, legal contacts." },
]

// One bridge per page. The contract is the person's to open, so the agent is
// refused any step that names it.
const agent = createAgent({
  allow: (step) => !JSON.stringify(step).toLowerCase().includes("contract"),
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function AccordionAgent() {
  const [open, setOpen] = React.useState<string[]>(["scope"])
  const [changedBy, setChangedBy] = React.useState<string | null>(null)
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")

  const readPage = () => {
    const entries = agent
      .snapshot()
      .filter((entry) => entry.component === "accordion")
      .filter((entry) =>
        (entry.items as { label: string }[] | undefined)?.some(
          (item) => item.label === "Budget"
        )
      )
      .map(({ component, value, items, actions }) => ({
        component,
        value,
        items,
        actions,
      }))
    setSnapshot(JSON.stringify(entries, null, 2))
  }

  const run = async (label: string) => {
    const result = await agent.act({
      steps: [{ ref: label, action: "open" }],
    })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: `The agent opened ${label}.` }
        : {
            tone: "danger",
            title: "Refused",
            text: `allow() blocked the agent: ${label} stays closed. (${result.error?.message})`,
          }
    )
    readPage()
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Accordion
        multiple
        value={open}
        onValueChange={(next, details) => {
          setOpen(next)
          const opened = next.filter((value) => !open.includes(value))
          const label = SECTIONS.find((s) => s.value === opened[0])?.label
          setChangedBy(
            label
              ? `${label} opened by ${details.source === "agent" ? "the agent" : "you"}`
              : `A section closed by ${details.source === "agent" ? "the agent" : "you"}`
          )
        }}
      >
        {SECTIONS.map((section) => (
          <AccordionItem key={section.value} value={section.value}>
            <AccordionTrigger>{section.label}</AccordionTrigger>
            <AccordionContent>{section.text}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>

      <p className="text-sm" aria-live="polite">
        {changedBy ?? "No change yet."}
      </p>

      <div data-agent-hidden className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={readPage}>
          Read the page
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("Budget")}>
          Agent: open Budget
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("Contract")}>
          Agent: open Contract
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
