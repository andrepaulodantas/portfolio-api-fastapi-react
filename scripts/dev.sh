#!/usr/bin/env bash
# Sobe a API e o frontend de desenvolvimento.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [[ ! -f .env ]]; then
  cp .env.example .env
  echo "Criado .env a partir de .env.example"
fi

set -a
# shellcheck disable=SC1091
source .env
set +a

export DATABASE_URL="sqlite:///${ROOT}/backend/arca.db"
export NEXT_PUBLIC_API_URL="${NEXT_PUBLIC_API_URL:-http://localhost:8000}"
API_PORT="${API_PORT:-8000}"
WEB_PORT="${WEB_PORT:-3000}"

if [[ ! -d .venv ]]; then
  python3 -m venv .venv
fi
# shellcheck disable=SC1091
source .venv/bin/activate
python -m pip install -q -e "./backend[dev]"

if [[ ! -d frontend/node_modules ]]; then
  npm ci --prefix frontend
fi

if [[ ! -f frontend/.env.local ]]; then
  printf 'NEXT_PUBLIC_API_URL=%s\n' "$NEXT_PUBLIC_API_URL" > frontend/.env.local
fi

cleanup() {
  if [[ -n "${API_PID:-}" ]]; then
    kill "$API_PID" 2>/dev/null || true
  fi
  if [[ -n "${WEB_PID:-}" ]]; then
    kill "$WEB_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

(
  cd "$ROOT/backend"
  exec uvicorn app.main:app --reload --host 127.0.0.1 --port "$API_PORT"
) &
API_PID=$!

(
  cd "$ROOT/frontend"
  exec npm run dev -- --hostname 127.0.0.1 --port "$WEB_PORT"
) &
WEB_PID=$!

echo "API: http://127.0.0.1:${API_PORT}/docs"
echo "Web: http://127.0.0.1:${WEB_PORT}"

wait -n
exit $?
