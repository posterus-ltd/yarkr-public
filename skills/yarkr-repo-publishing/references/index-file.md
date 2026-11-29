# `yarkr.index.yaml`

One file at the repo root (or at the root folder set when the repo was connected) that lists skills, agents and MCP
configs where they already are. Paths are relative to the index file.

```yaml
# Assets Yarkr publishes from this repo, in addition to the usual layouts.
skills:
  - path: ai/skills/code-review.md          # one markdown file is the whole skill
    description: Review a diff for bugs, security issues and missing tests. Use when asked to review a PR or a change.
  - path: ai/skills/pdf                     # a folder: everything in it ships
    entry: README.md                        # its instructions file (default SKILL.md, else README.md)
    name: pdf-forms
    description: Fill and read PDF forms with the bundled scripts. Use for any PDF form task.
  - ai/skills/release/howto.md              # a bare path works when the file has description frontmatter

agents:
  - path: ai/triage-agent.md
    description: Triages new GitHub issues into labels and owners. Hand it any untriaged issue.
    skills: [code-review]                   # a name in this repo, or <org>/<name> from elsewhere
    tools: [Read, Grep]                     # optional
    model: sonnet                           # optional

mcp:
  - path: .cursor/mcp.json                  # `mcpServers` or VS Code's `servers`
    name: github
    description: GitHub's MCP server for issues and PRs. Needs GITHUB_TOKEN.

# detect: false                             # publish only what's listed here
```

## Keys

| Key | On | Meaning |
| --- | --- | --- |
| `path` | all | file or folder, relative to the index (required) |
| `name` | all | slug; defaults to frontmatter `name`, else the file or folder name |
| `description` | all | wins over frontmatter; "what it does. Use when …" |
| `tags`, `targets`, `evals` | all | tags, harness ids, eval suite paths |
| `entry` | skills | instructions file inside a folder |
| `skills`, `tools`, `model` | agents | dependencies, allowed tools, model |
| `detect: false` | top level | turn off layout detection; only listed assets publish |

Values in the index win over the file's own frontmatter. Listed files aren't detected a second time.

## When to use what

| You find | Entry |
| --- | --- |
| Folder with scripts/references and a `README.md` instead of `SKILL.md` | `path` to the folder + `entry` + `description` |
| Single markdown file with a skill's instructions | `path` to the file + `description` |
| `SKILL.md` without `description` frontmatter | `path` + `description` (don't edit the file) |
| Skills under an ignored folder, or nested inside another skill | one entry each |
| Agent outside `agents/` / `.claude/agents/`, or without `description` | `path`, `description`, `skills` |
| MCP config other than root `.mcp.json` or `mcp/<name>/.mcp.json` | `path` + `name` |

The old name `toolsets:` (and `toolsets/<name>/.mcp.json`, `kind: toolset`) still works as an alias for `mcp:`.
