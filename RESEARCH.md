# RESEARCH: Automated AI News Instagram Carousel Pipeline
Generated: 2026-03-14
Stack: Node.js + TypeScript + yt-dlp + FFmpeg + Sharp + Instagram Graph API

## WHAT WE'RE REVERSE ENGINEERING

```
┌──────────────────────────────────────────────────────────────────┐
│                    @ohmo.ai PIPELINE                             │
│                                                                  │
│  ┌─────────┐   ┌──────────┐   ┌───────────┐   ┌─────────────┐  │
│  │ Monitor  │──▶│ Download │──▶│ Generate  │──▶│   Publish   │  │
│  │ X/Twitter│   │  Video   │   │ Carousel  │   │ to Instagram│  │
│  │ AI News  │   │ via      │   │ Slides    │   │ via Graph   │  │
│  │          │   │ yt-dlp   │   │           │   │ API         │  │
│  └─────────┘   └──────────┘   └───────────┘   └─────────────┘  │
│                                                                  │
│  SLIDE 1: Branded title card (image)                            │
│  SLIDE 2: X video normalized to 4:5 aspect ratio                │
│  CAPTION: Templated AI news summary + hashtags                  │
└──────────────────────────────────────────────────────────────────┘
```

## INSTALL

```bash
# 1. System dependencies (macOS)
brew install yt-dlp ffmpeg

# 2. Initialize project
mkdir ai-news-carousel && cd ai-news-carousel
npm init -y

# 3. Core dependencies
npm install sharp fluent-ffmpeg @ffmpeg-installer/ffmpeg dotenv node-cron openai axios

# 4. Dev dependencies
npm install -D typescript @types/node @types/fluent-ffmpeg @types/node-cron tsx eslint @eslint/js typescript-eslint prettier vitest
```

## DEPENDENCIES

| package | version | purpose |
|---------|---------|---------|
| sharp | ^0.33.5 | Generate branded title card images via SVG composite |
| fluent-ffmpeg | ^2.1.3 | Normalize video aspect ratio/format |
| @ffmpeg-installer/ffmpeg | ^1.1.0 | Bundled FFmpeg binary for Node.js |
| dotenv | ^16.4.7 | Environment variable management |
| node-cron | ^3.0.3 | Schedule automated pipeline runs |
| openai | ^4.85.4 | Summarize AI news for captions |
| axios | ^1.7.9 | HTTP requests to Instagram Graph API |

## DEV DEPENDENCIES

| package | version | purpose |
|---------|---------|---------|
| typescript | ^5.7.3 | Type safety for pipeline code |
| @types/node | ^22.13.10 | Node.js type definitions |
| @types/fluent-ffmpeg | ^2.1.27 | FFmpeg wrapper types |
| @types/node-cron | ^3.0.11 | Cron scheduler types |
| tsx | ^4.19.3 | Run TypeScript directly |
| eslint | ^9.22.0 | Code linting |
| typescript-eslint | ^8.26.0 | TypeScript ESLint rules |
| prettier | ^3.5.3 | Code formatting |
| vitest | ^3.0.8 | Test framework |

## CONFIG FILES TO CREATE

### tsconfig.json
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "Node16",
    "moduleResolution": "Node16",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### .env
```bash
# Instagram Graph API
INSTAGRAM_ACCESS_TOKEN=your_long_lived_token
INSTAGRAM_BUSINESS_ACCOUNT_ID=your_ig_business_id

# OpenAI (for caption generation)
OPENAI_API_KEY=your_openai_key

# Media hosting (Instagram API requires publicly accessible URLs)
MEDIA_HOST_BASE_URL=https://your-server.com/media

# Pipeline config
CRON_SCHEDULE="0 9,13,17 * * *"
OUTPUT_DIR=./output
TEMP_DIR=./temp
```

### eslint.config.mjs
```js
import eslint from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": "error",
      "@typescript-eslint/explicit-function-return-type": "warn",
    },
  }
);
```

### .prettierrc
```json
{
  "semi": true,
  "singleQuote": true,
  "tabWidth": 2,
  "trailingComma": "all",
  "printWidth": 100
}
```

## PROJECT STRUCTURE

```
ai-news-carousel/
├── src/
│   ├── index.ts                    # Entry point + cron scheduler
│   ├── config.ts                   # Environment config loader
│   ├── types.ts                    # Shared type definitions
│   ├── pipeline/
│   │   └── orchestrator.ts         # Main pipeline: scrape → generate → publish
│   ├── scraper/
│   │   ├── x-monitor.ts           # Monitor X/Twitter for AI news posts with video
│   │   └── video-downloader.ts    # Download video from X via yt-dlp
│   ├── generator/
│   │   ├── title-card.ts          # Generate branded slide 1 (Sharp + SVG)
│   │   ├── video-processor.ts     # Normalize video to IG format (FFmpeg)
│   │   └── caption-writer.ts      # AI-powered caption generation (OpenAI)
│   ├── publisher/
│   │   ├── media-host.ts          # Upload media to publicly accessible URL
│   │   └── instagram.ts           # Instagram Graph API carousel publishing
│   └── utils/
│       ├── logger.ts              # Structured logging
│       └── file-manager.ts        # Temp file cleanup
├── templates/
│   ├── title-card.svg             # SVG template for slide 1
│   └── fonts/                     # Custom brand fonts
├── output/                        # Generated carousel assets
├── temp/                          # Temporary download/processing files
├── tests/
│   ├── generator/
│   │   ├── title-card.test.ts
│   │   └── video-processor.test.ts
│   └── publisher/
│       └── instagram.test.ts
├── .env
├── .gitignore
├── eslint.config.mjs
├── .prettierrc
├── tsconfig.json
├── package.json
└── RESEARCH.md
```

## SETUP STEPS

1. Create project directory and `npm init -y`
2. Install all dependencies (see INSTALL section)
3. Create all config files (tsconfig, eslint, prettier, .env)
4. Set up Instagram Business Account + connect to Facebook Page
5. Create Facebook App → enable Instagram Graph API
6. Generate long-lived access token via Facebook Graph API Explorer
7. Set up media hosting (S3 bucket with public read, or Express static server)
8. Build pipeline modules in dependency order: types → config → scraper → generator → publisher → orchestrator
9. Test each module individually with `vitest`
10. Run full pipeline manually, verify carousel posts correctly
11. Enable cron scheduling

## KEY PATTERNS

### 1. Video Download (yt-dlp via child_process)
```
yt-dlp -o "temp/%(id)s.%(ext)s" -f "best[ext=mp4]" <tweet_url>
```
- yt-dlp supports X/Twitter natively — requires cookies for some content
- Spawn as child process, parse stdout for progress
- Note: yt-dlp Twitter extractor had issues in March 2025 — keep yt-dlp updated

### 2. Video Normalization (FFmpeg)
```
ffmpeg -i input.mp4 \
  -vf "scale=1080:1350:force_original_aspect_ratio=decrease,pad=1080:1350:(ow-iw)/2:(oh-ih)/2:color=black" \
  -c:v libx264 -crf 23 -preset medium \
  -c:a aac -b:a 128k -r 30 \
  -movflags +faststart \
  output.mp4
```
- Target: 1080×1350 (4:5 portrait) — maximum Instagram feed real estate
- `force_original_aspect_ratio=decrease` + `pad` = letterbox any aspect ratio
- H.264 codec, AAC audio, 30fps — Instagram requirements
- Videos in carousels max 60 seconds

### 3. Title Card Generation (Sharp + SVG)
```typescript
// Create branded title card using SVG overlay on Sharp canvas
const svg = `<svg width="1080" height="1350">
  <style>
    .headline { fill: #fff; font-size: 64px; font-weight: bold; }
    .source { fill: #aaa; font-size: 28px; }
  </style>
  <rect width="1080" height="1350" fill="#0a0a0a"/>
  <text x="540" y="600" text-anchor="middle" class="headline">${headline}</text>
  <text x="540" y="700" text-anchor="middle" class="source">via @${source}</text>
</svg>`;

await sharp(Buffer.from(svg)).png().toFile('slide1.png');
```
- Sharp + SVG composite = fast, no browser needed
- SVG supports custom fonts, gradients, logos
- Output 1080×1350 PNG (same aspect ratio as video)

### 4. Instagram Carousel Publishing (Graph API)
```
Step 1: Create child containers (image + video)
  POST /{ig-user-id}/media?image_url=...&is_carousel_item=true
  POST /{ig-user-id}/media?video_url=...&media_type=VIDEO&is_carousel_item=true

Step 2: Wait for containers to finish processing
  GET /{container-id}?fields=status_code  (poll until FINISHED)

Step 3: Create carousel container
  POST /{ig-user-id}/media?media_type=CAROUSEL&children={id1},{id2}&caption=...

Step 4: Publish
  POST /{ig-user-id}/media_publish?creation_id={carousel_container_id}
```
- Media must be hosted on publicly accessible URLs
- Carousels limited to 10 items, max 50 posts per 24 hours
- All carousel images cropped based on first image's aspect ratio
- Videos in carousels max 60 seconds, aspect ratio between 4:5 and 16:9

### 5. Alternative Approaches Considered
| Approach | Verdict |
|----------|---------|
| Puppeteer for image gen | Overkill — Sharp+SVG is faster, no browser needed |
| Python + PIL | Valid but Node.js unifies the stack (API + media processing) |
| n8n / Zapier | Good for no-code but limits customization and video processing |
| Blotato API | Third-party dependency risk, monthly cost |
| Canvas (node-canvas) | Requires native deps (Cairo), Sharp is simpler |

## HOW @ohmo.ai LIKELY WORKS

```
┌─────────────────────────────────────────────────────────┐
│                    AUTOMATED PIPELINE                    │
│                                                         │
│  TRIGGER: Cron job OR manual curated X post URLs        │
│                                                         │
│  1. SCRAPE                                              │
│     ├─ Monitor X accounts/hashtags for AI news videos   │
│     ├─ Extract: tweet URL, headline, video URL, author  │
│     └─ Filter: must have video, AI-related content      │
│                                                         │
│  2. DOWNLOAD                                            │
│     ├─ yt-dlp downloads video from X post               │
│     └─ Store temporarily in /temp                       │
│                                                         │
│  3. GENERATE                                            │
│     ├─ Title Card: Sharp renders branded SVG → PNG      │
│     │   (headline, logo, source attribution, date)      │
│     ├─ Video: FFmpeg normalizes to 1080×1350 4:5        │
│     │   (letterbox/pad to fit, H.264, 30fps, AAC)       │
│     └─ Caption: OpenAI summarizes + adds hashtags       │
│                                                         │
│  4. HOST                                                │
│     ├─ Upload slide1.png to public URL (S3/server)      │
│     └─ Upload slide2.mp4 to public URL (S3/server)      │
│                                                         │
│  5. PUBLISH                                             │
│     ├─ Create image container (child)                   │
│     ├─ Create video container (child)                   │
│     ├─ Poll until both FINISHED                         │
│     ├─ Create carousel container with both children     │
│     └─ Publish carousel                                 │
│                                                         │
│  6. CLEANUP                                             │
│     └─ Delete temp files                                │
└─────────────────────────────────────────────────────────┘
```

## WHY THE VIDEOS ALWAYS LOOK CONSISTENT

The secret is the **FFmpeg pad filter**:
- Any input video (16:9, 9:16, 1:1, etc.) gets normalized to exactly 1080×1350
- `force_original_aspect_ratio=decrease` scales to fit within the box
- `pad` adds black bars (or branded color) to fill the remaining space
- Result: every video is exactly the same dimensions regardless of source

## SOURCES

- https://developers.facebook.com/docs/instagram-platform/content-publishing/
- https://github.com/yt-dlp/yt-dlp
- https://sharp.pixelplumbing.com/api-composite/
- https://creatomate.com/blog/how-to-change-the-resolution-of-a-video-using-ffmpeg
- https://dev.to/alfg/ffmpeg-for-instagram-35bi
- https://elfsight.com/blog/instagram-graph-api-complete-developer-guide-for-2026/
- https://github.com/TiagoGrosso/instagram-graph-api-lib
- https://orshot.com/blog/automate-tweet-to-instagram
- https://www.digitalocean.com/community/tutorials/how-to-process-images-in-node-js-with-sharp
