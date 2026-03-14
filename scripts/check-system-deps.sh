#!/bin/bash
# Check all required system dependencies
set -e

echo "🔍 Checking system dependencies..."
echo ""

check() {
  if command -v "$1" &> /dev/null; then
    VERSION=$("$1" --version 2>&1 | head -1)
    echo "  ✅ $1: $VERSION"
  else
    echo "  ❌ $1: NOT FOUND — install with: $2"
    MISSING=1
  fi
}

MISSING=0

check "node" "brew install node"
check "npm" "comes with node"
check "yt-dlp" "brew install yt-dlp"
check "ffmpeg" "brew install ffmpeg"
check "gh" "brew install gh"

echo ""
if [ "$MISSING" -eq 1 ]; then
  echo "⚠️  Some dependencies are missing. Install them before proceeding."
  exit 1
else
  echo "✅ All system dependencies are installed!"
fi
