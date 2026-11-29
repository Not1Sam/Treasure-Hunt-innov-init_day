#!/bin/sh
set -e

echo "[Entrypoint] Pushing Prisma database schema..."
npx prisma db push --skip-generate

echo "[Entrypoint] Seeding default placeholder configuration and .env Admin account..."
npx tsx prisma/seed.ts || true

echo "[Entrypoint] Starting Next.js standalone server..."
exec node server.js
