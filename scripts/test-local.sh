#!/bin/bash
# Manual test script — runs the local pipeline with a real tweet
# Usage: ./scripts/test-local.sh <tweet_url>

set -e
echo "🧪 Running local pipeline test..."
echo "Tweet URL: $1"

if [ -z "$1" ]; then
  echo "Usage: ./scripts/test-local.sh <tweet_url>"
  echo "Example: ./scripts/test-local.sh https://x.com/OpenAI/status/1895517037876523361"
  exit 1
fi

npx tsx src/index.ts --local "$1"

echo ""
echo "✅ Check output/ directory for generated assets:"
ls -la output/
echo ""
echo "🖼️  Title card and video should be in the output directory above."
