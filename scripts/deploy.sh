#!/usr/bin/env bash
set -euo pipefail

TARGET="${1:-staging}"

echo "Deploying to: $TARGET"

case "$TARGET" in
  staging)
    echo "Building for staging..."
    npm run build
    echo "Staging deploy complete."
    ;;
  production)
    echo "Building for production..."
    npm run build
    echo "Production deploy complete."
    ;;
  *)
    echo "Unknown target: $TARGET" >&2
    exit 1
    ;;
esac
