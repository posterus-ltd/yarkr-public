#!/usr/bin/env bash
# Step 2: check that the apex domain has a TXT record matching the key.
source "$(dirname "$0")/common.sh"

require_key
expected="$(txt_record)"
records="$(dig TXT "$DOMAIN" +short)"
echo "TXT records on $DOMAIN:"
echo "$records"
echo

if echo "$records" | tr -d '"' | grep -qxF "$expected"; then
  echo "OK: the MCP record matches the key. Next: 3-login.sh"
else
  die "record not found yet (DNS can take a while). Expected: $expected"
fi
