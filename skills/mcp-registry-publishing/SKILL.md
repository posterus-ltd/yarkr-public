---
name: mcp-registry-publishing
description: List a hosted MCP server in the official MCP Registry with DNS auth and index it on Yarkr, using bundled scripts (Ed25519 key, apex TXT record, mcp-publisher login, server.json, publish, verify, Yarkr). Use when asked to register, publish or list a remote MCP server in the MCP Registry or on Yarkr, bump a listing's version, rotate the registry key, or debug mcp-publisher errors (signature, namespace, version, schema).
---

# Publish a remote MCP server to the MCP Registry and Yarkr

Lists a hosted MCP endpoint under a domain the user controls, e.g. `com.example/acme`, and makes the same
`server.json` installable from Yarkr. The bundled scripts in `scripts/` do every step; your job is to fill the config,
run them in order, and handle the one manual step (the DNS record).

The registry is in preview. If a step fails in a way this file doesn't cover, check the
[publisher docs](https://github.com/modelcontextprotocol/registry/tree/main/docs/modelcontextprotocol-io).

```
1 keygen ─▶ (user adds TXT) ─▶ 2 check-dns ─▶ 3 login ─▶ 4 validate ─▶ 5 publish ─▶ 6 verify ─▶ 7 yarkr
└──── once per domain ────┘                                └── every release ──────────────────────┘
```

## 0. Check before you start

- **Only public servers.** List a server only if it's meant for everyone who finds it. Never list internal, admin or
  staging endpoints. Ask if unsure.
- **Requirements:** `brew install mcp-publisher openssl@3` (macOS LibreSSL can't make Ed25519 keys), plus `dig`,
  `curl`, and `npx` for step 7.
- **An apex domain whose DNS the user controls.** The endpoint itself may live on a subdomain or another host.
- **The endpoint is live** and answers MCP over Streamable HTTP. OAuth servers are fine: clients discover sign-in
  from the 401 `WWW-Authenticate` challenge, so declare no headers.

## 1. Install the scripts into the project

Copy this skill's `scripts/` folder into the server's repo (e.g. `mcp-registry/`), then:

```sh
cp mcp-registry/config.example.env mcp-registry/config.env
```

Fill `config.env` from the codebase, not by guessing. Read the example file's comments for each field:

| Field | Where to get it |
| --- | --- |
| `DOMAIN` | the product's apex domain (`example.com`, never `api.example.com`) |
| `SERVER` | short slug; listing becomes `<DOMAIN reversed>/<SERVER>`, Yarkr package becomes `<SERVER>` |
| `TITLE`, `DESCRIPTION` | product name; one line ≤ 100 chars saying what the server gives an agent |
| `MCP_URL` | the deployed MCP endpoint (check routes, deploy config) |
| `VERSION` or `VERSION_CMD` | prefer `VERSION_CMD` reading the server's own version, so listings track releases |
| `REPOSITORY_URL`, `WEBSITE_URL` | optional |
| `YARKR_SERVER_JSON` | optional; where step 7 commits `server.json` (default: next to `config.env`) |

`config.env` holds no secrets: commit it. The signing key lives outside the repo at
`~/.config/mcp-registry/<DOMAIN>-key.pem` (override with `KEY_FILE` or `MCP_REGISTRY_KEY`). If the config sits
elsewhere, set `MCP_REGISTRY_CONFIG=path/to/config.env`.

## 2. One-off per domain: key and DNS

1. Run `1-keygen.sh`. It refuses to overwrite an existing key. Tell the user to **back the key up in a password
   manager**; losing it means rotating (section 5).
2. Hand the user the printed `v=MCPv1; k=ed25519; p=…` value to add as a **TXT record on the apex domain**. This is
   theirs to do in the DNS provider. Tell them:
   - Apex only: not a subdomain, not `_mcp`. A misplaced record fails later with a generic signature error.
   - Keep existing TXT records (SPF, Google verification…). A name can hold several TXT values.
   - **Route 53** allows one TXT record set per name: edit the existing set and add the line as another value, each
     value in its own double quotes. Creating a second set fails with "already exists".
3. Run `2-check-dns.sh` until it says OK. Propagation can take minutes to hours; don't proceed on a failure.

## 3. Every release: login, validate, publish, verify

```sh
mcp-registry/3-login.sh      # DNS auth; tokens expire, rerun when publish says you're not logged in
mcp-registry/4-validate.sh   # writes server.json to $TMPDIR and validates it against the registry schema
mcp-registry/5-publish.sh    # irreversible for this version
mcp-registry/6-verify.sh     # fails unless the listing is found
```

- **Show the user the `server.json` from step 4 and get a go-ahead before step 5.** A published version can't be
  changed or reused.
- Versions are exact and unique (`1.2.0`, never `^1.2` or a range). Match the server's release.
- To fix only listing metadata without a server release, publish a prerelease suffix such as `1.2.0-1`.
- Static API keys, per-user URL variables or custom `_meta`: edit `write_server_json` in `common.sh`, following the
  publisher docs for the fields.

## 4. Index the server on Yarkr

Yarkr publishes any MCP Registry `server.json` found in a connected GitHub repo as an MCP config package named after
the last segment of the registry name (`com.example/acme` → `acme`), described by `description`, so teams can add it
with `npx yarkr-cli add` or put it in an ark.

1. Run `7-yarkr.sh`. It copies the validated `server.json` to `YARKR_SERVER_JSON` and runs `npx yarkr-cli lint` from
   the repo root so you can see the MCP config Yarkr will publish. Check it's listed once, with the right name.
2. Commit `server.json` (plus `config.env`) and push to the default branch. Each push that changes it publishes a new
   release.
3. The repo must be connected in Yarkr (**the org's GitHub page → Connect**, by an org admin). If it isn't, tell the
   user; you can't do this step for them. The `yarkr-repo-publishing` skill covers connecting a repo and publishing its other assets.
4. Confirm with `npx yarkr-cli info mcp:<org>/<repo>/<SERVER>` once indexed.

Rules for what Yarkr packages from `server.json`:

- A remote is used only if its URL has **no `{placeholders}`**; the script refuses such a `MCP_URL`.
- Required or secret headers become `${env:NAME}`: Yarkr never copies values from the file. Never put a real key in
  `server.json`.
- Only `server.json` ships; a `.mcp.json` in the **same folder** is treated as the author's dev setup and skipped.
  Don't put `server.json` inside a folder Yarkr already packages (a skill folder, `mcp/<name>/`).
- If the repo has a `yarkr.index.yaml` with `detect: false`, add the file under `mcp:` there or it won't be found.

## 5. Maintenance

**Retire a version:** `mcp-publisher status` sets a version `active`, `deprecated` or `deleted`. For Yarkr, delete or
update the committed `server.json`.

**Rotate the key:**

1. Move the old key file aside, run `1-keygen.sh`.
2. User adds the new TXT value **next to** the old one.
3. `2-check-dns.sh`, then `3-login.sh`.
4. User removes the old TXT value.

## Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| `openssl` fails on Ed25519 | LibreSSL is first on the path. `brew install openssl@3` |
| Generic signature error on login | TXT record on a subdomain, not yet propagated, or doesn't match the key |
| Publish says not logged in | Token expired. Rerun `3-login.sh` |
| Publish rejects the name | Namespace doesn't match the domain you logged in with |
| Publish rejects the version | Already published, or it's a range |
| Schema validation error | `SCHEMA_URL` in `common.sh` is out of date. Check the publisher docs |
| Yarkr lint doesn't list the server | `detect: false` in `yarkr.index.yaml`, a placeholder in the URL, or `server.json` inside another package's folder |
| Not on Yarkr after push | Repo not connected, or pushed to a non-default branch |
