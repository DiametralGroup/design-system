import * as React from "react"
import { createAgent } from "@diametral/design-system/agent"
import { FileTsIcon, FolderIcon } from "@phosphor-icons/react"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Tree,
  TreeItem,
  TreeItemContent,
  TreeItemTrigger,
  TreeLeaf,
} from "@diametral/design-system/react"

const FOLDERS = [
  { name: "widgets", files: ["chart.tsx", "panel.tsx"] },
  { name: "fixtures", files: ["seed.json"] },
  { name: "secrets", files: ["keys.ts"] },
]

// One bridge per page. The secrets folder is the person's to open, so the
// agent is refused any step on it.
const agent = createAgent({
  allow: (step) => step.label !== "secrets",
})

type Outcome = { tone: "success" | "danger"; title: string; text: string }

export default function TreeAgent() {
  const [open, setOpen] = React.useState<Record<string, boolean>>({})
  const [changedBy, setChangedBy] = React.useState<string | null>(null)
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [snapshot, setSnapshot] = React.useState("")

  const readPage = () => {
    const names = FOLDERS.map((folder) => folder.name)
    const entries = agent
      .snapshot()
      .filter(
        (entry) =>
          entry.component === "collapsible" &&
          !!entry.label &&
          names.includes(entry.label)
      )
      .map(({ label, component, open, actions }) => ({
        label,
        component,
        open,
        actions,
      }))
    setSnapshot(JSON.stringify(entries, null, 2))
  }

  const run = async (name: string) => {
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
    readPage()
  }

  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <Tree aria-label="Project files">
        {FOLDERS.map((folder) => (
          <TreeItem
            key={folder.name}
            open={!!open[folder.name]}
            onOpenChange={(next, details) => {
              setOpen((current) => ({ ...current, [folder.name]: next }))
              setChangedBy(
                `${folder.name} ${next ? "opened" : "closed"} by ${
                  details.source === "agent" ? "the agent" : "you"
                }`
              )
            }}
          >
            <TreeItemTrigger>
              <FolderIcon aria-hidden />
              {folder.name}
            </TreeItemTrigger>
            <TreeItemContent>
              {folder.files.map((file) => (
                <TreeLeaf key={file}>
                  <FileTsIcon aria-hidden /> {file}
                </TreeLeaf>
              ))}
            </TreeItemContent>
          </TreeItem>
        ))}
      </Tree>

      <p className="text-sm" aria-live="polite">
        {changedBy ?? "No change yet."}
      </p>

      <div data-agent-hidden className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={readPage}>
          Read the page
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("widgets")}>
          Agent: open widgets
        </Button>
        <Button variant="outline" size="sm" onClick={() => run("secrets")}>
          Agent: open secrets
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
