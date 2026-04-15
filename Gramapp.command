#!/bin/bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_DIR="$ROOT_DIR/GramApp"
PORT="${PORT:-5173}"

echo "GramApp launcher (macOS/Linux)"
echo

if ! command -v node >/dev/null 2>&1; then
  echo "Chybi Node.js."
  echo "Nainstaluj Node.js (LTS) z: https://nodejs.org/"
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "Chybi npm."
  echo "Nainstaluj Node.js (LTS) z: https://nodejs.org/"
  exit 1
fi

echo "Node: $(node -v)"
echo "npm:  $(npm -v)"
echo

if [ ! -d "$APP_DIR" ]; then
  echo "Nenalezen adresar aplikace: $APP_DIR"
  exit 1
fi

cd "$APP_DIR"

echo "Kontroluji port :$PORT ..."
PIDS="$(lsof -ti tcp:"$PORT" 2>/dev/null || true)"
if [ -n "${PIDS:-}" ]; then
  echo "Port :$PORT je obsazen. Ukoncuji proces(y): $PIDS"
  # first try graceful
  kill $PIDS 2>/dev/null || true
  sleep 0.8
  # then force if still alive
  STILL="$(lsof -ti tcp:"$PORT" 2>/dev/null || true)"
  if [ -n "${STILL:-}" ]; then
    echo "Proces stale drzi port :$PORT. Ukoncuji natvrdo: $STILL"
    kill -9 $STILL 2>/dev/null || true
    sleep 0.3
  fi
  FINAL="$(lsof -ti tcp:"$PORT" 2>/dev/null || true)"
  if [ -n "${FINAL:-}" ]; then
    echo "Nepodarilo se uvolnit port :$PORT (PID: $FINAL)."
    echo "Zavri prosim aplikaci, ktera port pouziva, a spust znovu."
    exit 1
  fi
  echo "Port :$PORT uvolnen."
else
  echo "Port :$PORT je volny."
fi

echo "Kontroluji zavislosti..."
if [ ! -d "node_modules" ]; then
  echo "Instaluji (npm install)..."
  npm install
else
  echo "node_modules existuje, preskakuji instalaci."
fi

echo
echo "Spoustim aplikaci na http://127.0.0.1:$PORT ..."
echo "Pro ukonceni stiskni Ctrl+C"
echo

npm run dev -- --port "$PORT" --strictPort

