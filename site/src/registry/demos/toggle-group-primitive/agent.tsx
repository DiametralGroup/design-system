import * as React from "react"
import {
  TextBIcon,
  TextItalicIcon,
  TextUnderlineIcon,
} from "@phosphor-icons/react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
} from "@diametral/design-system/react"

// One bridge per page. Track changes is the reviewer's switch, so the agent
// is refused any step on that toggle.
const agent = createAgent({
  allow: (step) => step.label !== "Track changes",
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function ToggleGroupAgent() {
  const [style, setStyle] = React.useState<string[]>(["bold"])
  const [tracking, setTracking] = React.useState(false)
  const [changedBy, setChangedBy] = React.useState<string | null>(null)
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")

  const readPage = () => {
    const entries = agent
      .snapshot()
      .filter(
        (entry) =>
          entry.label === "Text style" || entry.label === "Track changes"
      )
      .map(({ label, component, value, actions }) => ({
        label,
        component,
        value,
        actions,
      }))
    setSnapshot(JSON.stringify(entries, null, 2))
  }

  const run = async (ref: string, action: string, args: unknown[]) => {
    const result = await agent.act({ steps: [{ ref, action, args }] })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: `The agent changed ${ref}.` }
        : {
            tone: "danger",
            title: "Refused",
            text: `allow() blocked the agent: ${ref} stays as it was. (${result.error?.message})`,
          }
    )
    readPage()
  }

  return (
    <div className="flex max-w-md flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <ToggleGroup
          variant="outline"
          multiple
          aria-label="Text style"
          value={style}
          onValueChange={(next, details) => {
            setStyle(next)
            setChangedBy(
              `Text style set to ${next.join(", ") || "plain"} by ${
                details.source === "agent" ? "the agent" : "you"
              }`
            )
          }}
        >
          <ToggleGroupItem value="bold" aria-label="Bold">
            <TextBIcon />
          </ToggleGroupItem>
          <ToggleGroupItem value="italic" aria-label="Italic">
            <TextItalicIcon />
          </ToggleGroupItem>
          <ToggleGroupItem value="underline" aria-label="Underline">
            <TextUnderlineIcon />
          </ToggleGroupItem>
        </ToggleGroup>
        <Toggle
          variant="outline"
          pressed={tracking}
          onPressedChange={(next, details) => {
            setTracking(next)
            setChangedBy(
              `Track changes ${next ? "on" : "off"} by ${
                details.source === "agent" ? "the agent" : "you"
              }`
            )
          }}
        >
          Track changes
        </Toggle>
      </div>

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
          onClick={() => run("Text style", "setValue", [["bold", "italic"]])}
        >
          Agent: add italic
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => run("Track changes", "setPressed", [true])}
        >
          Agent: turn on tracking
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
