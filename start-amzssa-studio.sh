#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
if [ ! -f ".env" ]; then
  echo "[INFO] Creating .env from .env.example — please fill in your API keys."
  cp .env.example .env
fi
export CANVAS_BIND_HOST="${CANVAS_BIND_HOST:-127.0.0.1}"
echo "Starting AMZSSA Visual Studio at http://${CANVAS_BIND_HOST}:${PORT:-3000}/canvas ..."
node server.js "${PORT:-3000}"
