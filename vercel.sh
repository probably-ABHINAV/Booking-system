#!/usr/bin/env bash
# Puts the booking site online with Vercel. Run it from a terminal: ./vercel.sh
# Reads the Supabase values from .env.local, or asks for any that are missing.
# Values are never printed or saved to a file. Safe to run again to redeploy.
set -euo pipefail
cd "$(dirname "$0")"

command -v npx >/dev/null || { echo "Install Node.js 22.18 or later first: https://nodejs.org"; exit 1; }
vercel() { npx --yes vercel@69 "$@"; }
stop() { echo "$1 Nothing was deployed." >&2; exit 1; }

NAMES="SUPABASE_URL SUPABASE_PUBLISHABLE_KEY SUPABASE_SECRET_KEY"
for name in $NAMES; do
  value=""
  if [ -f .env.local ]; then
    value=$(sed -n "s/^$name=//p" .env.local | tail -n 1 | tr -d "\"' \r")
  fi
  if [ -z "$value" ]; then
    read -rsp "$name (typing stays hidden): " value || stop "$name is missing."
    echo
  fi
  printf -v "$name" '%s' "$value"
done

case "$SUPABASE_URL" in https://?*) ;; *) stop "SUPABASE_URL must start with https://." ;; esac
case "$SUPABASE_PUBLISHABLE_KEY" in sb_publishable_?* | eyJ?*) ;; *) stop "SUPABASE_PUBLISHABLE_KEY doesn't look right." ;; esac
case "$SUPABASE_SECRET_KEY" in sb_secret_?* | eyJ?*) ;; *) stop "SUPABASE_SECRET_KEY doesn't look right." ;; esac

vercel whoami >/dev/null 2>&1 || vercel login
vercel link

for name in $NAMES; do
  echo "Saving $name in Vercel"
  printf '%s' "${!name}" | vercel env add "$name" --environment production --sensitive --force --yes
done

vercel deploy --prod

cat <<'DONE'

Deployed. In the Vercel dashboard, open the project and copy its main domain, then check:
  1. <domain>/book opens in a private window without asking for an account.
  2. <domain>/adminttl asks for a staff email and password.
Share the main domain, not the long deployment link, which can ask visitors to log in.
DONE
