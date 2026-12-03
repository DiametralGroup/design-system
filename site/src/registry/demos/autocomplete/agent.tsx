import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Autocomplete,
  AutocompleteContent,
  AutocompleteEmpty,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
  Button,
} from "@diametral/design-system/react"

const CITIES = ["Bordeaux", "Lille", "Lyon", "Marseille", "Nantes", "Paris"]

// One bridge per page. The text is free, so the agent could type anything;
// allow() refuses any step that would write something that isn't a known
// city.
const agent = createAgent({
  allow: (step) =>
    !(
      step.label === "Office city" &&
      step.action === "setValue" &&
      !CITIES.includes(String(step.args?.[0]))
    ),
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function AutocompleteAgent() {
  const [city, setCity] = React.useState("Lyon")
  const [changedBy, setChangedBy] = React.useState<string | null>(null)
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")

  const readPage = () => {
    const entries = agent
      .snapshot()
      .filter((entry) => entry.label === "Office city")
      .map(({ label, component, value, actions }) => ({
        label,
        component,
        value,
        actions,
      }))
    setSnapshot(JSON.stringify(entries, null, 2))
  }

  const run = async (text: string) => {
    const result = await agent.act({
      steps: [{ ref: "Office city", action: "setValue", args: [text] }],
    })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: `The agent wrote ${text}.` }
        : {
            tone: "danger",
            title: "Refused",
            text: `allow() blocked the agent: the text stays as it was. (${result.error?.message})`,
          }
    )
    readPage()
  }

  return (
    <div className="flex max-w-md flex-col gap-4">
      <Autocomplete
        items={CITIES}
        value={city}
        onValueChange={(next, details) => {
          setCity(next)
          if (details.source === "agent")
            setChangedBy(`City set to ${next} by the agent`)
        }}
      >
        <AutocompleteInput aria-label="Office city" placeholder="Start typing…" />
        <AutocompleteContent>
          <AutocompleteEmpty>No city matches.</AutocompleteEmpty>
          <AutocompleteList>
            {(name: string) => (
              <AutocompleteItem key={name} value={name}>
                {name}
              </AutocompleteItem>
            )}
          </AutocompleteList>
        </AutocompleteContent>
      </Autocomplete>

      <p className="text-sm" aria-live="polite">
        {changedBy ?? "No change by the agent yet."}
      </p>

      <div data-agent-hidden className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={readPage}>
          Read the page
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("Nantes")}>
          Agent: write Nantes
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("Atlantis")}>
          Agent: write Atlantis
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
