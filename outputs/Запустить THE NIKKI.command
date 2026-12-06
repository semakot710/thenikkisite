#!/bin/zsh
cd '/Users/makbookair/Documents/Codex/2026-09-21/new-chat' || exit 1
export PATH='/Users/makbookair/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin':$PATH
if curl --max-time 2 -fsS 'http://localhost:5173/api/content' > /dev/null 2>&1; then
  open 'http://localhost:5173/' 'http://localhost:5173/admin'
  exit 0
fi
node scripts/run-framework.mjs dev &
NIKKI_SERVER_PID=$!
trap 'kill "$NIKKI_SERVER_PID" 2>/dev/null' EXIT INT TERM
for attempt in {1..45}; do
  if curl --max-time 2 -fsS 'http://localhost:5173/' > /dev/null 2>&1; then
    open 'http://localhost:5173/' 'http://localhost:5173/admin'
    break
  fi
  sleep 1
done
wait "$NIKKI_SERVER_PID"
