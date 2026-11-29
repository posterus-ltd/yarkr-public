#!/usr/bin/env bash
# Step 6: look the listing up in the registry.
source "$(dirname "$0")/common.sh"

response="$(curl -fsS "$REGISTRY_URL/v0.1/servers?search=$NAME")"
echo "$response"
echo
echo "$response" | grep -qF "\"name\":\"$NAME\"" || die "$NAME isn't listed"
echo "OK: $NAME is listed."
