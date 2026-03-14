# AI News Instagram Carousel Pipeline

Automated pipeline that converts AI news from X/Twitter into branded Instagram carousel posts.

## How It Works

```
X/Twitter Post → Download Video → Generate Title Card → Normalize Video → Publish Carousel
```

- **Slide 1**: Branded title card generated with Sharp + SVG
- **Slide 2**: Video normalized to Instagram 4:5 format via FFmpeg
- **Caption**: AI-generated summary via OpenAI

## Quick Start

```bash
# Install system dependencies (macOS)
brew install yt-dlp ffmpeg

# Install project dependencies
npm install

# Copy and configure environment
cp .env.example .env
# Edit .env with your credentials

# Run locally (no Instagram publishing)
npm run dev -- --local "https://x.com/OpenAI/status/1234567890"

# Run full pipeline (publishes to Instagram)
npm run dev -- --run "https://x.com/OpenAI/status/1234567890"
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Run pipeline via tsx |
| `npm run build` | Compile TypeScript |
| `npm test` | Run tests |
| `npm run test:coverage` | Run tests with coverage |
| `npm run lint` | Lint source code |
| `npm run format` | Format source code |
| `npm run typecheck` | Type check without emitting |

## Requirements

- Node.js 22+
- yt-dlp
- FFmpeg
- Instagram Business Account + Graph API credentials
- OpenAI API key (optional — fallback captions available)

## License

MIT
