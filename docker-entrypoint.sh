#!/bin/sh
set -eu

echo "Applying database migrations..."
pnpm db:deploy

if [ "${RUN_DATABASE_SEED:-false}" = "true" ]; then
  echo "Applying idempotent database seed..."
  pnpm db:seed
fi

echo "Starting Pocket World API..."
exec pnpm start
