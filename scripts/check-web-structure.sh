#!/usr/bin/env bash

set -euo pipefail

required_paths=(
  "apps/web/package.json"
  "apps/web/vite.config.ts"
  "apps/web/src/app/main.tsx"
  "apps/web/src/app/App.tsx"
  "apps/web/src/components/ui"
  "apps/web/src/features/auth"
  "apps/web/src/features/todos"
  "apps/web/src/helpers"
  "apps/web/src/hooks"
  "apps/web/src/interfaces"
  "apps/web/src/layout"
  "apps/web/src/reusable"
  "apps/web/src/services"
  "apps/web/src/stores"
  "apps/web/src/styles"
)

for path in "${required_paths[@]}"; do
  if [[ ! -e "$path" ]]; then
    printf 'Missing web workspace path: %s\n' "$path" >&2
    exit 1
  fi
done

printf 'Web workspace structure is present.\n'
