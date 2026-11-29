#!/usr/bin/env bash
# Step 7 (optional): commit server.json to the repo so Yarkr indexes the server as an MCP config package.
source "$(dirname "$0")/common.sh"

[[ -f "$SERVER_JSON" ]] || die "no $SERVER_JSON. Run 4-validate.sh first"
[[ "$MCP_URL" != *"{"* ]] || die "MCP_URL has a {placeholder}; Yarkr only packages hosted endpoints without placeholders"

mkdir -p "$(dirname "$YARKR_SERVER_JSON")"
cp "$SERVER_JSON" "$YARKR_SERVER_JSON"
echo "Wrote $YARKR_SERVER_JSON. Yarkr will publish it as the MCP config '$SERVER'."

if repo_root="$(git -C "$(dirname "$YARKR_SERVER_JSON")" rev-parse --show-toplevel 2>/dev/null)"; then
  if command -v npx >/dev/null; then
    echo
    echo "Checking what Yarkr will publish from $repo_root:"
    (cd "$repo_root" && npx --yes yarkr-cli lint) || die "yarkr lint reported errors; fix them before committing"
  fi
else
  echo "warning: $YARKR_SERVER_JSON is not inside a git repo; Yarkr only indexes files in a connected GitHub repo" >&2
fi

echo
echo "Next: commit $YARKR_SERVER_JSON, push to the default branch, and make sure the repo is connected in Yarkr"
echo "(org's GitHub page -> Connect). Each push that changes server.json publishes a new release."
