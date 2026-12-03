import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@diametral/design-system/react"

const PEOPLE = [
  {
    id: "owner",
    name: "Deck owner",
    bio: "Mira Okafor · Strategy lead, Paris office",
  },
  {
    id: "client",
    name: "Client contact",
    bio: "Shared under NDA. Ask before showing.",
  },
]
const NAMES = PEOPLE.map((person) => person.name)

// One bridge per page. The client's card is under NDA, so the agent is refused
// any step on it.
const agent = createAgent({
  allow: (step) => step.label !== "Client contact",
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function HoverCardAgent() {
  const [open, setOpen] = React.useState<Record<string, boolean>>({
    owner: false,
    client: false,
  })
  const [changedBy, setChangedBy] = React.useState<string | null>(null)
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")

  const readPage = () => {
    const entries = agent
      .snapshot()
      .filter((entry) => entry.label && NAMES.includes(entry.label))
      .map(({ component, label, open, actions }) => ({
        component,
        label,
        open,
        actions,
      }))
    setSnapshot(JSON.stringify(entries, null, 2))
  }

  const run = async (id: string) => {
    const { name } = PEOPLE.find((person) => person.id === id)!
    const result = await agent.act({
      steps: [{ ref: name, action: "setOpen", args: [true] }],
    })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: `The agent opened ${name}.` }
        : {
            tone: "danger",
            title: "Refused",
            text: `allow() blocked the agent: ${name} stays closed. (${result.error?.message})`,
          }
    )
  }

  return (
    <div className="flex max-w-md flex-col gap-4">
      <div className="flex items-center gap-6 text-sm">
        {PEOPLE.map((person) => (
          <HoverCard
            key={person.id}
            open={open[person.id]}
            onOpenChange={(next, details) => {
              setOpen((current) => ({ ...current, [person.id]: next }))
              setChangedBy(
                `${person.name} ${next ? "opened" : "closed"} by ${
                  details.source === "agent" ? "the agent" : "you"
                }`
              )
            }}
          >
            <HoverCardTrigger
              href="#"
              onClick={(event) => event.preventDefault()}
              className="underline decoration-dotted underline-offset-4"
            >
              {person.name}
            </HoverCardTrigger>
            <HoverCardContent align="start">
              <p className="text-sm">{person.bio}</p>
            </HoverCardContent>
          </HoverCard>
        ))}
      </div>

      <p className="text-sm" aria-live="polite">
        {changedBy ?? "No change yet."}
      </p>

      <div data-agent-hidden className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={readPage}>
          Read the page
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("owner")}>
          Agent: open Deck owner
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("client")}>
          Agent: open Client contact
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
