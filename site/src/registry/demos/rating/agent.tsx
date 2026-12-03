import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Rating,
} from "@diametral/design-system/react"

const CRITERIA = ["Speaker", "Venue"]

// One bridge per page. A low score on the venue goes to the organisers, so
// the agent may not give one: any step on Venue below 3 is refused.
const agent = createAgent({
  allow: (step) =>
    !(step.label === "Venue" && Number(step.args[0]) < 3),
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function RatingAgent() {
  const [scores, setScores] = React.useState<Record<string, number>>({
    Speaker: 3,
    Venue: 4,
  })
  const [changedBy, setChangedBy] = React.useState<string | null>(null)
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")

  const readPage = () => {
    const entries = agent
      .snapshot()
      .filter((entry) => entry.label && CRITERIA.includes(entry.label))
      .map(({ label, value, actions }) => ({ label, value, actions }))
    setSnapshot(JSON.stringify(entries, null, 2))
  }

  const run = async (label: string, next: number) => {
    const result = await agent.act({
      steps: [{ ref: label, action: "setValue", args: [next] }],
    })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: `The agent gave ${label} ${next}.` }
        : {
            tone: "danger",
            title: "Refused",
            text: `allow() blocked the agent: ${label} stays as it was. (${result.error?.message})`,
          }
    )
    readPage()
  }

  return (
    <div className="flex max-w-md flex-col gap-4">
      {CRITERIA.map((label) => (
        <div key={label} className="flex items-center justify-between gap-3">
          <span className="text-sm">{label}</span>
          <Rating
            shape="star"
            aria-label={label}
            value={scores[label]}
            onValueChange={(next, details) => {
              setScores((current) => ({ ...current, [label]: next }))
              setChangedBy(
                `${label} rated ${next} by ${
                  details?.source === "agent" ? "the agent" : "you"
                }`
              )
            }}
          />
        </div>
      ))}

      <p className="text-sm" aria-live="polite">
        {changedBy ?? "No change yet."}
      </p>

      <div data-agent-hidden className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={readPage}>
          Read the page
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("Speaker", 5)}>
          Agent: rate the speaker 5
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("Venue", 1)}>
          Agent: rate the venue 1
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
