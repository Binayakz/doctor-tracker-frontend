#!/bin/sh
set -eu

PROJECT_ROOT=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd "$PROJECT_ROOT"

printf '%s\n' 'Removing the Next.js build cache...'
rm -rf .next

printf '%s\n' 'Installing dependencies from package-lock.json...'
npm ci --no-audit --no-fund

printf '%s\n' 'Building the production app...'
npm run build

printf '%s\n' 'Starting the production server...'
exec npm run start
