#!/usr/bin/env bash
# Usage: scripts/lighthouse.sh [base_url] route...   (needs a running `next start`; writes JSON to ../private/review/lighthouse)
set -u
BASE="${1:-http://localhost:3200}"; shift || true
OUT="../private/review/lighthouse"; mkdir -p "$OUT"
CHROME_PATH="${CHROME_PATH:-/c/Program Files/Google/Chrome/Application/chrome.exe}"
for r in "$@"; do
  n=$(echo "$r" | tr '/' '_')
  for ff in mobile desktop; do
    extra=""; [ "$ff" = desktop ] && extra="--preset=desktop"
    CHROME_PATH="$CHROME_PATH" npx -y lighthouse@13.7.0 "$BASE$r" $extra --quiet --chrome-flags="--headless=new" \
      --output=json --output-path="$OUT/${ff}${n}.json" >/dev/null 2>&1
    MSYS_NO_PATHCONV=1 node -e "const j=require(process.argv[1]);const c=j.categories,a=j.audits;console.log(process.argv[2].padEnd(8),process.argv[3].padEnd(24),Object.values(c).map(x=>x.id.slice(0,4)+':'+Math.round(x.score*100)).join(' '),'LCP',a['largest-contentful-paint'].displayValue,'CLS',a['cumulative-layout-shift'].displayValue,'TBT',a['total-blocking-time'].displayValue)" "$(cygpath -w "$OUT/${ff}${n}.json")" "$ff" "$r"
  done
done
