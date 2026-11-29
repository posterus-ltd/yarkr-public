#!/usr/bin/env bash
# Step 5: publish the server.json from step 4. A published version can't be changed.
source "$(dirname "$0")/common.sh"

require_publisher
[[ -f "$SERVER_JSON" ]] || die "no $SERVER_JSON. Run 4-validate.sh first"
mcp-publisher publish "$SERVER_JSON"
echo "Next: 6-verify.sh"
