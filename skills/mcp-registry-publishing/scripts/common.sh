# Shared config and helpers for the MCP Registry step scripts. Sourced, not run.
set -euo pipefail

readonly SCHEMA_URL="https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json"
readonly REGISTRY_URL="https://registry.modelcontextprotocol.io"

die() { echo "error: $*" >&2; exit 1; }

readonly SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly CONFIG_FILE="${MCP_REGISTRY_CONFIG:-$SCRIPT_DIR/config.env}"
[[ -f "$CONFIG_FILE" ]] || die "no config at $CONFIG_FILE. Copy config.example.env to config.env and fill it in"
readonly CONFIG_DIR="$(cd "$(dirname "$CONFIG_FILE")" && pwd)"
# shellcheck source=config.example.env
source "$CONFIG_FILE"

for required in DOMAIN SERVER TITLE DESCRIPTION MCP_URL; do
  [[ -n "${!required:-}" ]] || die "$required is not set in $CONFIG_FILE"
done
[[ -n "${VERSION:-}${VERSION_CMD:-}" ]] || die "set VERSION or VERSION_CMD in $CONFIG_FILE"
(( ${#DESCRIPTION} <= 100 )) || die "DESCRIPTION is ${#DESCRIPTION} characters; the registry allows 100"

reverse_domain() {
  local IFS=. part reversed=""
  for part in $1; do reversed="$part${reversed:+.$reversed}"; done
  echo "$reversed"
}

readonly NAME="$(reverse_domain "$DOMAIN")/$SERVER"
readonly WEBSITE_URL="${WEBSITE_URL:-https://$DOMAIN}"
readonly KEY_FILE="${MCP_REGISTRY_KEY:-${KEY_FILE:-$HOME/.config/mcp-registry/$DOMAIN-key.pem}}"
readonly WORK_DIR="${TMPDIR:-/tmp}/mcp-registry-$DOMAIN-$SERVER"
readonly SERVER_JSON="$WORK_DIR/server.json"
yarkr_server_json="${YARKR_SERVER_JSON:-server.json}"
[[ "$yarkr_server_json" == /* ]] || yarkr_server_json="$CONFIG_DIR/$yarkr_server_json"
readonly YARKR_SERVER_JSON="$yarkr_server_json"

require_publisher() {
  command -v mcp-publisher >/dev/null || die "mcp-publisher not found. Run: brew install mcp-publisher"
}

require_key() {
  [[ -f "$KEY_FILE" ]] || die "no key at $KEY_FILE. Run 1-keygen.sh first"
}

find_openssl() {
  local candidate
  for candidate in /opt/homebrew/opt/openssl@3/bin/openssl /usr/local/opt/openssl@3/bin/openssl openssl; do
    if command -v "$candidate" >/dev/null && "$candidate" version | grep -q '^OpenSSL 3'; then
      echo "$candidate"; return
    fi
  done
  die "OpenSSL 3 not found (macOS LibreSSL can't make Ed25519 keys). Run: brew install openssl@3"
}

txt_record() {
  local openssl public_key
  openssl="$(find_openssl)"
  public_key="$("$openssl" pkey -in "$KEY_FILE" -pubout -outform DER | tail -c 32 | base64)"
  echo "v=MCPv1; k=ed25519; p=${public_key}"
}

private_key_hex() {
  local openssl
  openssl="$(find_openssl)"
  "$openssl" pkey -in "$KEY_FILE" -noout -text | sed -n '/priv:/,/pub:/p' | sed '1d;$d' | tr -d ' :\n'
}

server_version() {
  local version="${VERSION:-}"
  if [[ -n "${VERSION_CMD:-}" ]]; then
    version="$(cd "$CONFIG_DIR" && bash -c "$VERSION_CMD")" || die "VERSION_CMD failed: $VERSION_CMD"
  fi
  [[ -n "$version" ]] || die "the version is empty (check VERSION or VERSION_CMD)"
  echo "$version"
}

json_string() {
  local escaped="${1//\\/\\\\}"
  escaped="${escaped//\"/\\\"}"
  printf '"%s"' "$escaped"
}

write_server_json() {
  local repository=""
  if [[ -n "${REPOSITORY_URL:-}" ]]; then
    repository=$'\n'"  \"repository\": { \"url\": $(json_string "$REPOSITORY_URL"), \"source\": \"github\" },"
  fi
  mkdir -p "$WORK_DIR"
  cat > "$SERVER_JSON" <<JSON
{
  "\$schema": "$SCHEMA_URL",
  "name": $(json_string "$NAME"),
  "title": $(json_string "$TITLE"),
  "description": $(json_string "$DESCRIPTION"),
  "version": $(json_string "$(server_version)"),
  "websiteUrl": $(json_string "$WEBSITE_URL"),${repository}
  "remotes": [
    { "type": "streamable-http", "url": $(json_string "$MCP_URL") }
  ]
}
JSON
}
