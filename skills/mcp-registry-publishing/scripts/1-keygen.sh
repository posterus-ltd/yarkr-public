#!/usr/bin/env bash
# Step 1 (one-off): create the Ed25519 signing key and print the TXT record to add on the apex domain.
source "$(dirname "$0")/common.sh"

[[ -e "$KEY_FILE" ]] && die "$KEY_FILE already exists; refusing to overwrite it"
openssl="$(find_openssl)"
mkdir -p "$(dirname "$KEY_FILE")"
(umask 077 && "$openssl" genpkey -algorithm Ed25519 -out "$KEY_FILE")

echo "Key written to $KEY_FILE. Back it up in the password manager."
echo
echo "Add this TXT record on the apex $DOMAIN (not a subdomain, not _mcp):"
echo
echo "  $(txt_record)"
echo
echo "Next: 2-check-dns.sh"
