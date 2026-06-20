#!/usr/bin/env bash
set -e

PORT="${PORT:-3000}"

# Kill existing server on the port
PID=$(lsof -ti :"$PORT" 2>/dev/null || true)
if [ -n "$PID" ]; then
  echo "Killing existing server on :$PORT (PID $PID)"
  kill "$PID" 2>/dev/null || true
  sleep 1
fi

echo "Starting server on http://0.0.0.0:$PORT"
exec npx next dev -H 0.0.0.0 -p "$PORT"
