#!/bin/zsh
cd "${0:A:h}/.." || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if command -v npm >/dev/null 2>&1; then
  nikki_npm=(npm)
else
  nikki_node="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node"
  if [[ ! -x "$nikki_node" || ! -f work/runtime/package/bin/npm-cli.js ]]; then
    print 'Для запуска установите Node.js 22.13+ с npm.'
    read -r '?Нажмите Enter для выхода.'
    exit 1
  fi
  export PATH="${nikki_node:h}:$PATH"
  nikki_npm=("$nikki_node" work/runtime/package/bin/npm-cli.js)
fi
if curl --max-time 2 -fsS 'http://127.0.0.1:5174/' >/dev/null 2>&1; then
  open 'http://127.0.0.1:5174/'
  exit 0
fi
"${nikki_npm[@]}" run dev &
NIKKI_SERVER_PID=$!
trap 'kill "$NIKKI_SERVER_PID" 2>/dev/null' EXIT INT TERM
for attempt in {1..45}; do
  if curl --max-time 2 -fsS 'http://127.0.0.1:5174/' >/dev/null 2>&1; then
    open 'http://127.0.0.1:5174/'
    break
  fi
  sleep 1
done
wait "$NIKKI_SERVER_PID"
