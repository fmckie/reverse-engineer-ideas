#!/bin/bash
# Dependency update script
# Usage: ./scripts/update-deps.sh [--apply]
set -e

echo "🔍 Checking for dependency updates..."
echo ""

# Show available updates
npx npm-check-updates

echo ""
echo "🔒 Running security audit..."
npm audit --omit=dev 2>/dev/null || echo "⚠️  Some vulnerabilities found (see above)"

if [ "$1" = "--apply" ]; then
  echo ""
  echo "📦 Applying updates..."
  npx npm-check-updates -u
  npm install
  echo ""
  echo "🧪 Running tests to verify..."
  npm test
  echo ""
  echo "✅ Dependencies updated and tests pass!"
else
  echo ""
  echo "Run with --apply to update: ./scripts/update-deps.sh --apply"
fi
