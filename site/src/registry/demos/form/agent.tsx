import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Field,
  FieldLabel,
  Form,
  Input,
} from "@diametral/design-system/react"

const LABELS = ["Client", "Amount", "Save draft", "Send invoice"]

// One bridge per page. The agent fills the form's controls and presses its
// buttons; the form itself is plain markup. Sending the invoice is the
// person's call: its submit button carries `data-agent-confirm`, and with no
// person to ask, this demo refuses every step that needs one.
const agent = createAgent({ allow: (step) => !step.confirm })

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function FormAgent() {
  const [log, setLog] = React.useState<string | null>(null)
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")
  const formRef = React.useRef<HTMLFormElement>(null)

  const readPage = () => {
    const entries = agent
      .snapshot()
      .filter((entry) => entry.label && LABELS.includes(entry.label))
      .map(({ label, value, actions, confirm }) => ({
        label,
        value,
        actions,
        confirm,
      }))
    setSnapshot(JSON.stringify(entries, null, 2))
  }

  const run = async (
    steps: { ref: string; action: string; args?: unknown[] }[],
    done: string,
    refused: string
  ) => {
    const result = await agent.act({ steps })
    setOutcome(
      result.ok
        ? { tone: "success", title: "Done", text: done }
        : {
            tone: "danger",
            title: "Refused",
            text: `${refused} (${result.error?.message})`,
          }
    )
    readPage()
  }

  return (
    <div className="flex max-w-sm flex-col gap-4">
      <Form
        ref={formRef}
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          setLog(
            `Invoice sent to ${data.get("client") || "no client"} for ${
              data.get("amount") || "0"
            } €`
          )
        }}
      >
        <Field>
          <FieldLabel htmlFor="form-agent-client">Client</FieldLabel>
          <Input id="form-agent-client" name="client" />
        </Field>
        <Field>
          <FieldLabel htmlFor="form-agent-amount">Amount</FieldLabel>
          <Input id="form-agent-amount" name="amount" inputMode="decimal" />
        </Field>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={(_event, details) => {
              const data = new FormData(formRef.current!)
              setLog(
                `Draft saved by ${
                  details?.source === "agent" ? "the agent" : "you"
                }: ${data.get("client") || "no client"}, ${
                  data.get("amount") || "no amount"
                }`
              )
            }}
          >
            Save draft
          </Button>
          <Button
            type="submit"
            data-agent-confirm="Emails the invoice to the client"
          >
            Send invoice
          </Button>
        </div>
      </Form>

      <p className="text-sm" aria-live="polite">
        {log ?? "Nothing saved yet."}
      </p>

      <div data-agent-hidden className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={readPage}>
          Read the page
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            run(
              [
                { ref: "Client", action: "setValue", args: ["Atelier Nord"] },
                { ref: "Amount", action: "setValue", args: ["1200"] },
                { ref: "Save draft", action: "press" },
              ],
              "The agent filled the form and saved a draft.",
              "The draft was not saved."
            )
          }
        >
          Agent: fill and save a draft
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            run(
              [{ ref: "Send invoice", action: "press" }],
              "The agent sent the invoice.",
              "Send invoice needs the person: nothing was sent."
            )
          }
        >
          Agent: send the invoice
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
