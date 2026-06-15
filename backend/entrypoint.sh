#!/usr/bin/env bash
set -e

echo "Waiting for Postgres..."
until python -c "import asyncio,asyncpg,os; asyncio.run(asyncpg.connect(os.environ['DB_DSN']))" 2>/dev/null; do
  sleep 1
done
echo "Postgres is up."

echo "Running migrations..."
alembic upgrade head

if [ "${SEED_ON_START:-true}" = "true" ]; then
  echo "Seeding demo data..."
  python -m app.seed
fi

echo "Starting API..."
exec uvicorn app.main:app --host 0.0.0.0 --port 8000
