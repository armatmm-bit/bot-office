#!/bin/bash
# Start, stop, or restart the status feed loop.
# Usage:
#   src/status_start.sh          # start if not running
#   src/status_start.sh stop
#   src/status_start.sh restart
# Needs GITHUB_PAGES_TOKEN in the environment to push status.json.
set -e
ROOT=/workspace/bot-office
LOGS="$ROOT/logs"
PIDF="$LOGS/status.pid"
mkdir -p "$LOGS"

is_running() {
  if [[ -f "$PIDF" ]]; then
    pid=$(cat "$PIDF" 2>/dev/null || true)
    if [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null; then
      return 0
    fi
  fi
  return 1
}

stop_loop() {
  if is_running; then
    pid=$(cat "$PIDF")
    kill "$pid" 2>/dev/null || true
    for i in 1 2 3 4 5; do
      kill -0 "$pid" 2>/dev/null || break
      sleep 0.4
    done
    kill -9 "$pid" 2>/dev/null || true
    rm -f "$PIDF"
    echo "stopped $pid"
  else
    rm -f "$PIDF"
    echo "not running"
  fi
}

start_loop() {
  if is_running; then
    echo "already running pid=$(cat "$PIDF")"
    exit 0
  fi
  nohup python3 "$ROOT/src/status_loop.py" >> "$LOGS/status.log" 2>&1 &
  sleep 0.4
  if is_running; then
    echo "started pid=$(cat "$PIDF")"
  else
    echo "failed to start, see $LOGS/status.log" >&2
    exit 1
  fi
}

cmd="${1:-start}"
case "$cmd" in
  start) start_loop ;;
  stop) stop_loop ;;
  restart) stop_loop; start_loop ;;
  status)
    if is_running; then echo "running pid=$(cat "$PIDF")"; else echo "stopped"; fi
    ;;
  *) echo "usage: $0 start|stop|restart|status" >&2; exit 2 ;;
esac
