#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

if [ ! -f .env ]; then
  echo "[!] Missing .env - copy .env.example to .env and fill in your token."
  exit 1
fi

echo "[1/2] Starting Lavalink..."
node scripts/run-lavalink.js &
LAVALINK_PID=$!
trap 'kill "$LAVALINK_PID" 2>/dev/null || true' EXIT

echo "[2/2] Waiting for Lavalink to boot..."
sleep 10

echo "[bot] Starting Discord bot..."
node src/index.js
