import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Label,
  Slider,
} from "@diametral/design-system/react"

const SLIDERS = [
  { id: "opacity", label: "Image opacity" },
  { id: "budget", label: "Budget cap" },
]
const LABELS = SLIDERS.map((slider) => slider.label)

// One bridge per page. Money is the person's call, so the agent is refused
// any step on the budget cap.
const agent = createAgent({
  allow: (step) => step.label !== "Budget cap",
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function SliderAgent() {
  const [values, setValues] = React.useState<Record<string, number>>({
    opacity: 60,
    budget: 40,
  })
  const [changedBy, setChangedBy] = React.useState<string | null>(null)
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")

  const readPage = () => {
    const entries = agent
      .snapshot()
      .filter((entry) => entry.label && LABELS.includes(entry.label))
      .map(({ label, value, min, max, actions }) => ({
        label,
        value,
        min,
        max,
        actions,
      }))
    setSnapshot(JSON.stringify(entries, null, 2))
  }

  const run = async (label: string, next: number) => {
    const result = await agent.act({
      steps: [{ ref: label, action: "setValue", args: [next] }],
    })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: `The agent set ${label} to ${next}.` }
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
      {SLIDERS.map((slider) => (
        <div key={slider.id} className="flex flex-col gap-2">
          <Label id={`slider-agent-${slider.id}`}>{slider.label}</Label>
          <Slider
            aria-labelledby={`slider-agent-${slider.id}`}
            value={values[slider.id]}
            onValueChange={(next, details) => {
              setValues((current) => ({
                ...current,
                [slider.id]: next as number,
              }))
              setChangedBy(
                `${slider.label} set to ${next} by ${
                  details.source === "agent" ? "the agent" : "you"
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
        <Button
          variant="outline"
          size="sm"
          onClick={() => run("Image opacity", 80)}
        >
          Agent: set opacity to 80
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("Budget cap", 90)}>
          Agent: raise the budget cap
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
