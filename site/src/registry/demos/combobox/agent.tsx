import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@diametral/design-system/react"

const REVIEWERS = [
  { value: "camille", label: "Camille Ferrand" },
  { value: "bastien", label: "Bastien Lefort" },
  { value: "ines", label: "Inès Ruiz" },
  { value: "salome", label: "Salomé Vidal" },
]

const labelOf = (value: string | null) =>
  REVIEWERS.find((r) => r.value === value)?.label ?? "nobody"

// One bridge per page. Salomé is on leave, so the agent is refused any step
// that would assign her (by label or by value).
const agent = createAgent({
  allow: (step) =>
    !(
      step.label === "Reviewer" &&
      step.action === "setValue" &&
      /salom/i.test(String(step.args?.[0]))
    ),
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function ComboboxAgent() {
  const [reviewer, setReviewer] = React.useState<string | null>("camille")
  const [changedBy, setChangedBy] = React.useState<string | null>(null)
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")

  const readPage = () => {
    const entries = agent
      .snapshot()
      .filter((entry) => entry.label === "Reviewer")
      .map(({ label, component, value, actions }) => ({
        label,
        component,
        value,
        actions,
      }))
    setSnapshot(JSON.stringify(entries, null, 2))
  }

  const run = async (label: string) => {
    const result = await agent.act({
      steps: [{ ref: "Reviewer", action: "setValue", args: [label] }],
    })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: `The agent assigned ${label}.` }
        : {
            tone: "danger",
            title: "Refused",
            text: `allow() blocked the agent: the reviewer stays as it was. (${result.error?.message})`,
          }
    )
    readPage()
  }

  return (
    <div className="flex max-w-md flex-col gap-4">
      <Combobox
        items={REVIEWERS}
        value={reviewer}
        onValueChange={(next, details) => {
          setReviewer(next)
          setChangedBy(
            `Reviewer set to ${labelOf(next)} by ${
              details.source === "agent" ? "the agent" : "you"
            }`
          )
        }}
      >
        <ComboboxInput aria-label="Reviewer" placeholder="Search people…" />
        <ComboboxContent>
          <ComboboxEmpty>Nobody matches.</ComboboxEmpty>
          <ComboboxList>
            {(person: (typeof REVIEWERS)[number]) => (
              <ComboboxItem key={person.value} value={person.value}>
                {person.label}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>

      <p className="text-sm" aria-live="polite">
        {changedBy ?? "No change yet."}
      </p>

      <div data-agent-hidden className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={readPage}>
          Read the page
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("Inès Ruiz")}>
          Agent: assign Inès
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => run("Salomé Vidal")}
        >
          Agent: assign Salomé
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
