---
name: yarkr-repo-publishing
description: Publish a GitHub repo's skills, agents and MCP configs to Yarkr - make every asset detectable (SKILL.md, agents/*.md, .mcp.json, server.json or a yarkr.index.yaml), remove literal secrets, lint with yarkr-cli, connect or add the repo, and release with tags. Use when asked to publish or index a repo on Yarkr, make it Yarkr-compatible, fix assets lint or the hub doesn't find, version or yank a release, or add a Yarkr badge.
---

# Publish a repo to Yarkr

Yarkr publishes skills, agents and MCP configs straight from GitHub. There's no upload: the repo is the source, a
merge to the default branch is a release, and a tag is a stable version. Your job is to make the repo's assets
detectable with the **smallest possible diff**, check it with `yarkr lint`, and get the repo indexed.

```
1 survey ─▶ 2 decide ─▶ 3 make detectable ─▶ 4 secrets ─▶ 5 lint --strict ─▶ 6 PR + CI ─▶ 7 connect/add ─▶ 8 verify
```

Run the CLI with `npx yarkr-cli <cmd>` (or `yarkr <cmd>` if installed). It needs Node 22+.

## 1. See what Yarkr already finds

From the repo root (or the folder the repo will be indexed from):

```bash
npx yarkr-cli lint            # --json for machine-readable output
```

It lists every asset the hub would publish (name, kind, path, description) using the indexer's own detector, then
**errors** (what the hub refuses) and **warnings**. These layouts need nothing extra:

| Layout | Publishes as |
| --- | --- |
| `<dir>/SKILL.md` with `name` + `description` frontmatter | a skill; the whole folder ships (scripts, references) |
| `agents/<name>.md` or `.claude/agents/<name>.md` with `description` | an agent; `skills:` frontmatter become dependencies |
| `.mcp.json` at the root | an MCP config named after the repo |
| `mcp/<name>/.mcp.json` | MCP config `<name>`; its README's first paragraph is the description |
| `server.json` (MCP Registry format), any folder | an MCP config named after the server (see the `mcp-registry-publishing` skill) |
| `<dir>/yarkr.yaml` with `kind: agent` or `kind: mcp` | an agent or MCP config as a package folder |
| `<asset>/evals/*.yaml` | that asset's eval suites |

## 2. Find what it missed and decide what to publish

Search the repo by content, not just filename: instructions with imperative steps and a "when to use" line are
skills; a role with its own system prompt and tools is an agent; server config is an MCP config. Typical misses: a
skill as a single `.md`, a folder with `README.md` instead of `SKILL.md`, a `SKILL.md` without `description`, agents
outside `agents/`, MCP configs in `.cursor/mcp.json` or `.vscode/mcp.json`.

Publish something only if **someone outside this repo would load it** for a recognisable task. Leave out
`CLAUDE.md`, `AGENTS.md` and other files describing this codebase, plus fixtures, examples, drafts, vendored code and
`node_modules`. If unsure, show the user a shortlist and ask.

For each asset you keep, settle:

- **Name:** short slug, unique in the repo; published as `<org>/<name>`. Override vague defaults (`README`, `howto`).
- **Description:** one or two sentences, what it does then "Use when …". Harnesses load assets from this line alone,
  so name the trigger situations. Read the file; never write a description it doesn't support.
- **File or folder:** if the instructions rely on scripts or references next to them, publish the folder.

## 3. Make it detectable

**Repo you own and are setting up fresh:** use the native layouts above, plus an optional `yarkr.yaml` next to each
asset for what frontmatter can't say: `tags`, `targets` (harness ids: `claude-code`, `codex`, `opencode`, `cursor`,
`generic`), `depends`, `evals`, `entry`.

**Existing repo with its own layout:** don't move, rename or add frontmatter to files. Add one `yarkr.index.yaml` at
the root that points at them; see [references/index-file.md](references/index-file.md). List only what step 1 didn't
find; listed files aren't detected twice. Use `detect: false` when the repo has `SKILL.md` or `agents/*.md` files you
must keep out.

## 4. Keep secrets out of MCP configs

A literal value in an MCP config's `env` or `headers` is **refused**. Replace each with `${VAR}`, `${VAR:-default}`
(both become `${env:VAR}` for consumers) or `${vault:path#key}`. List the variables users must set in the config's
README. If the file held a real secret, tell the user it's already leaked and needs rotating.

## 5. Lint until clean

```bash
npx yarkr-cli lint --strict   # exits 1 on errors and warnings
```

Check every asset you chose appears exactly once with the name and description you meant, and nothing you left out
appears. Fix warnings unless there's a reason (e.g. an agent's skill published from another repo; reference it as
`<org>/<name>`).

## 6. Open the PR and guard it in CI

Commit the changes on a branch and open a PR listing what will be published and what was left out and why. Suggest a
CI step so the repo can't drift:

```yaml
- uses: actions/setup-node@v4
  with: { node-version: 22 }
- run: npx --yes yarkr-cli lint --strict
```

Branches and PRs aren't indexed; only the default branch and tags are. Merging is publishing.

## 7. Get the repo indexed

Pick the path with the user:

| | Connected repo (GitHub App) | Added public repo |
| --- | --- | --- |
| For | your org's repos, public or private | any public, non-fork repo whose owner hasn't installed the App |
| How | **Settings → GitHub** installs the Yarkr App (org owner); then an org admin opens the org's GitHub page and clicks **Connect** on the repo | paste the repo (optionally a folder) on yarkr.com/repos, no account needed; or `npx yarkr-cli badge` adds and indexes it |
| Updates | every push and tag, by webhook | checked once a day |
| Readers | chosen per repo: Arks only (private default), Whole org, or Public (forced for public repos) | always public, plus an auto-synced public ark named after the repo |

Both take an optional **root folder** for monorepos. Namespace = GitHub owner, lowercased. You can't install the App
or click Connect for the user; tell them exactly where to go.

## 8. Verify, release and maintain

- `npx yarkr-cli info <kind>:<org>/<repo>/<name>` (e.g. `skill:acme/skills/pdf`) shows the source and releases.
  Problems (missing descriptions, duplicate names, literal secrets, name clashes) appear on the repo's row in Yarkr;
  the rest of the repo is still indexed.
- **Versions:** each default-branch commit that changes an asset's files makes a prerelease that `stable` follows.
  Tag `v1.4.0` releases `1.4.0` for every asset; tag `<name>@v1.4.0` for one asset only. Consumers pin tags with ranges
  (`@^1`).
- **Badge:** `npx yarkr-cli badge` adds the Yarkr badge and an install section to the README (`--pr` opens a PR via
  `gh`; `--dry-run` previews).
- **Hand it to people:** put assets into arks so the right team gets them (see the `create-ark` guide:
  `npx yarkr-cli guide create-ark`).
- **Changes:** edit the file in place and merge. Moving a file indexed through `yarkr.index.yaml` means updating its
  `path`. Removing an asset archives it; old releases stay for lockfiles.
- **Broken or leaking release:** `npx yarkr-cli yank <pkg>@<version> --reason "…"` (org admins); `--undo` reverses.
  Ship the fix as a new commit or tag, and rotate any leaked secret.

## Rules

- Never invent an asset, a description, or an MCP server URL or package name.
- Never move, rename or reformat existing files just to fit Yarkr; the index exists so you don't have to. The only
  edit to existing files you may need is replacing literal secrets.
- One asset per entry, unique names; don't list a file inside a folder you've already listed.
- Never put internal-only content in a repo whose readers are Public.
