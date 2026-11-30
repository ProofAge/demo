#!/usr/bin/env bash
# Adds (or replaces) one workspace in PROOFAGE_DEMO_WORKSPACES on Vercel production, then redeploys.
# The keys are typed by a person at hidden prompts: they are never echoed, logged or written to the
# repo, and the current value only passes through a temporary folder that is deleted on exit.
#
#   bash scripts/add-demo-workspace.sh eudi-wallet-lumo
set -euo pipefail

SLUG="${1:?usage: add-demo-workspace.sh <slug>, for example eudi-wallet-lumo}"
VAR=PROOFAGE_DEMO_WORKSPACES
cd "$(dirname "$0")/.."

read -r -s -p "Public key for \"$SLUG\" (pk_live_…, hidden): " PK; echo
read -r -s -p "Secret key for \"$SLUG\" (sk_live_…, hidden): " SK; echo

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

echo "Reading the current $VAR from Vercel production…"
vercel env pull "$tmp/env" --environment=production --yes >/dev/null 2>&1

PK="$PK" SK="$SK" SLUG="$SLUG" VAR="$VAR" node -e '
const fs = require("fs");
// vercel env pull writes NAME="value" with the value escaped as a JSON string (\" and \n), which
// util.parseEnv does not undo: read the line and let JSON.parse undo it. Errors never quote the value.
const fail = (why) => { console.error(`${why}: nothing changed`); process.exit(1); };
const lines = fs.readFileSync(process.argv[1], "utf8").split("\n");
const start = lines.findIndex((l) => l.startsWith(`${process.env.VAR}=`));
if (start < 0) fail(`${process.env.VAR} is not in the pulled production env`);
// The pulled value may be "…" escaped as a JSON string, "…" with the JSON inside as is, '\''…'\'' or
// bare, on one line or several: take one line, then two, … until one of the readings is an object.
function read(raw) {
  const quoted = raw.length > 1 && /^["'\'']/.test(raw) && raw.endsWith(raw[0]);
  const attempts = [];
  if (raw.startsWith("\"")) attempts.push(() => JSON.parse(JSON.parse(raw)));
  if (quoted) attempts.push(() => JSON.parse(raw.slice(1, -1)));
  attempts.push(() => JSON.parse(raw));
  for (const attempt of attempts) {
    try {
      const value = attempt();
      if (value && typeof value === "object" && !Array.isArray(value)) return value;
    } catch {}
  }
  return null;
}
let map = null;
for (let end = start + 1; !map && end <= lines.length; end++) {
  map = read(lines.slice(start, end).join("\n").slice(process.env.VAR.length + 1).trim());
}
if (!map) fail(`${process.env.VAR} could not be read as JSON in any quoting the pull may use`);
if (!map || typeof map !== "object" || Array.isArray(map) || !Object.keys(map).length) fail(`${process.env.VAR} is not a slug → keys object`);
const { PK: apiKey, SK: secretKey, SLUG: slug } = process.env;
if (!/^pk_/.test(apiKey)) fail("The public key must start with pk_");
if (!/^sk_/.test(secretKey)) fail("The secret key must start with sk_");
const replaced = Object.hasOwn(map, slug);
map[slug] = { apiKey, secretKey };
fs.writeFileSync(process.argv[2], JSON.stringify(map), { mode: 0o600 });
console.log(`${replaced ? "Replaced" : "Added"} "${slug}". Slugs now: ${Object.keys(map).join(", ")}`);
' "$tmp/env" "$tmp/value"

echo "Saving $VAR on Vercel production…"
# One update, read from stdin (a --value would show in the process list): never a moment without the variable.
vercel env update "$VAR" production --yes < "$tmp/value" >/dev/null

url="$(vercel ls proofage-demo --prod 2>/dev/null | grep -o 'https://[a-z0-9.-]*\.vercel\.app' | head -1)"
echo "Redeploying $url to production…"
vercel redeploy "$url" --target production
echo "Done. Environment variables reach a deployment only when it is built, so this redeploy picks them up."
