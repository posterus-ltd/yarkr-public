#!/usr/bin/env bash
# Step 4: write server.json (version from VERSION or VERSION_CMD) and validate it against the registry.
source "$(dirname "$0")/common.sh"

require_publisher
write_server_json
echo "Wrote $SERVER_JSON:"
cat "$SERVER_JSON"
mcp-publisher validate "$SERVER_JSON"
echo "Next: 5-publish.sh"
