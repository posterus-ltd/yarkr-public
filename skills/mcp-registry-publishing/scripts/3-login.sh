#!/usr/bin/env bash
# Step 3: log mcp-publisher in to the registry with DNS auth.
source "$(dirname "$0")/common.sh"

require_publisher
require_key
key_hex_file="$WORK_DIR/key.hex"
mkdir -p "$WORK_DIR"
trap 'rm -f "$key_hex_file"' EXIT
(umask 077 && private_key_hex > "$key_hex_file")

mcp-publisher login dns --domain "$DOMAIN" --private-key-file "$key_hex_file"
echo "Next: 4-validate.sh"
