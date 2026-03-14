import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import { execSync } from 'child_process';
import sharp from 'sharp';
import { checkYtDlpInstalled } from '../../src/scraper/video-downloader.js';
import {
  checkFfmpegInstalled,
  normalizeVideo,
  getVideoMetadata,
} from '../../src/generator/video-processor.js';
import { generateTitleCard } from '../../src/generator/title-card.js';
import { generateFallbackCaption, generateCaption } from '../../src/generator/caption-writer.js';
import { runPipelineLocal } from '../../src/pipeline/orchestrator.js';
import type { TweetSource } from '../../src/types.js';

const TEST_OUTPUT_DIR = path.resolve('test-output-e2e');
const TEST_TEMP_DIR = path.resolve('test-temp-e2e');

// Files to clean up after all tests
const filesToCleanup: string[] = [];
const dirsToCleanup: string[] = [TEST_OUTPUT_DIR, TEST_TEMP_DIR];

afterAll(async () => {
  for (const f of filesToCleanup) {
    try {
      await fsp.unlink(f);
    } catch {
      /* ignore */
    }
  }
  for (const d of dirsToCleanup) {
    try {
      await fsp.rm(d, { recursive: true, force: true });
    } catch {
      /* ignore */
    }
  }
});

beforeAll(async () => {
  await fsp.mkdir(TEST_OUTPUT_DIR, { recursive: true });
  await fsp.mkdir(TEST_TEMP_DIR, { recursive: true });
});

describe('E2E Pipeline', () => {
  // ── Test 1: System dependencies ──
  it('system dependencies are available', async () => {
    const ytDlp = await checkYtDlpInstalled();
    expect(ytDlp).toBe(true);

    const ffmpegOk = await checkFfmpegInstalled();
    expect(ffmpegOk).toBe(true);
  });

  // ── Test 2: Full local pipeline ──
  // This test requires yt-dlp to be able to download from Twitter, which needs
  // authentication cookies. It will be skipped if yt-dlp cannot download.
  // To run: export YT_DLP_COOKIES or set --cookies-from-browser in yt-dlp config.
  it(
    'full local pipeline generates carousel assets from a real tweet',
    { timeout: 120_000 },
    async () => {
      const ytDlp = await checkYtDlpInstalled();
      const ffmpegOk = await checkFfmpegInstalled();
      if (!ytDlp || !ffmpegOk) {
        console.warn('Skipping: yt-dlp or ffmpeg not installed');
        return;
      }

      // Test with a known public video tweet.
      // NOTE: Twitter guest-token access to video may be restricted.
      // If yt-dlp returns an error, the pipeline returns a result.error (doesn't throw).
      const url = 'https://x.com/OpenAI/status/1895517037876523361';
      const result = await runPipelineLocal(url);

      // If yt-dlp couldn't download (Twitter auth issue), skip gracefully
      if (result.error && result.error.includes('No video could be found')) {
        console.warn(
          'Skipping full pipeline test: yt-dlp cannot access Twitter videos ' +
            '(guest token may be restricted). Set up yt-dlp cookies for full testing.',
        );
        return;
      }

      expect(result.error).toBeUndefined();
      expect(result.assets).toBeDefined();
      expect(result.assets!.titleCardPath).toBeDefined();
      expect(result.assets!.videoPath).toBeDefined();
      expect(result.assets!.caption).toBeTruthy();
      expect(result.assets!.caption.length).toBeGreaterThan(0);
      expect(result.duration).toBeGreaterThan(0);

      // Title card exists on disk
      expect(fs.existsSync(result.assets!.titleCardPath)).toBe(true);
      // Video exists on disk
      expect(fs.existsSync(result.assets!.videoPath)).toBe(true);

      // Validate title card dimensions with sharp
      const titleMeta = await sharp(result.assets!.titleCardPath).metadata();
      expect(titleMeta.width).toBe(1080);
      expect(titleMeta.height).toBe(1350);

      // Validate video dimensions with ffprobe
      const videoMeta = await getVideoMetadata(result.assets!.videoPath);
      expect(videoMeta.width).toBe(1080);
      expect(videoMeta.height).toBe(1350);

      // Track for cleanup
      filesToCleanup.push(result.assets!.titleCardPath, result.assets!.videoPath);
    },
  );

  // ── Test 3: Title card standalone ──
  it('title card generation works standalone', async () => {
    const outputPath = path.join(TEST_OUTPUT_DIR, 'test-title-card.png');

    await generateTitleCard({
      headline: 'OpenAI Announces GPT-5 With Revolutionary Reasoning Capabilities',
      source: 'OpenAI',
      date: 'Mar 14, 2026',
      outputPath,
    });

    expect(fs.existsSync(outputPath)).toBe(true);

    const meta = await sharp(outputPath).metadata();
    expect(meta.width).toBe(1080);
    expect(meta.height).toBe(1350);
    expect(meta.format).toBe('png');

    filesToCleanup.push(outputPath);
  });

  // ── Test 4: Video processor normalizes different aspect ratios ──
  describe('video processor normalizes different aspect ratios', () => {
    const testVideos = {
      landscape: { w: 1920, h: 1080, file: 'test-landscape.mp4' },
      vertical: { w: 1080, h: 1920, file: 'test-vertical.mp4' },
      square: { w: 1080, h: 1080, file: 'test-square.mp4' },
    };

    const inputPaths: Record<string, string> = {};
    const outputPaths: Record<string, string> = {};

    beforeAll(async () => {
      // Create test videos using ffmpeg
      for (const [key, spec] of Object.entries(testVideos)) {
        const inputPath = path.join(TEST_TEMP_DIR, spec.file);
        inputPaths[key] = inputPath;
        outputPaths[key] = path.join(TEST_TEMP_DIR, `normalized-${spec.file}`);

        execSync(
          `ffmpeg -y -f lavfi -i color=c=blue:s=${spec.w}x${spec.h}:d=2 ` +
            `-f lavfi -i anullsrc=r=44100:cl=stereo ` +
            `-shortest -c:v libx264 -pix_fmt yuv420p -c:a aac "${inputPath}"`,
          { stdio: 'pipe' },
        );
      }
    }, 60_000);

    afterAll(async () => {
      for (const p of [...Object.values(inputPaths), ...Object.values(outputPaths)]) {
        try {
          await fsp.unlink(p);
        } catch {
          /* ignore */
        }
      }
    });

    for (const [key, spec] of Object.entries(testVideos)) {
      it(`normalizes ${key} (${spec.w}x${spec.h}) to 1080x1350`, { timeout: 60_000 }, async () => {
        await normalizeVideo(inputPaths[key], outputPaths[key]);

        expect(fs.existsSync(outputPaths[key])).toBe(true);

        const meta = await getVideoMetadata(outputPaths[key]);
        expect(meta.width).toBe(1080);
        expect(meta.height).toBe(1350);
      });
    }
  });

  // ── Test 5: Caption writer ──
  describe('caption writer produces valid captions', () => {
    const mockSource: TweetSource = {
      tweetUrl: 'https://x.com/OpenAI/status/123456789',
      tweetId: '123456789',
      author: 'OpenAI',
      authorHandle: 'OpenAI',
      headline: 'GPT-5 Launched with Breakthrough Reasoning',
      description:
        'OpenAI has released GPT-5, featuring major improvements in reasoning and planning capabilities.',
      postedAt: new Date().toISOString(),
    };

    it('generateFallbackCaption contains headline and hashtags', () => {
      const caption = generateFallbackCaption(mockSource);

      expect(caption).toBeTruthy();
      expect(caption.length).toBeGreaterThan(0);
      expect(caption).toContain(mockSource.headline);
      expect(caption).toContain('#AI');
      expect(caption).toContain('@OpenAI');
    });

    it('generateCaption with OpenAI API (skipped if no key)', { timeout: 30_000 }, async () => {
      if (!process.env.OPENAI_API_KEY) {
        console.warn('Skipping: OPENAI_API_KEY not set');
        return;
      }

      const caption = await generateCaption(mockSource);

      expect(caption).toBeTruthy();
      expect(caption.length).toBeGreaterThan(0);
    });
  });

  // ── Test 6: Invalid tweet URL ──
  it('pipeline handles invalid tweet URL gracefully', { timeout: 60_000 }, async () => {
    const result = await runPipelineLocal('https://x.com/nonexistent/status/0000000000');

    expect(result.error).toBeDefined();
    expect(typeof result.error).toBe('string');
    expect(result.error!.length).toBeGreaterThan(0);
    // Pipeline returned a result, didn't throw
    expect(result).toBeDefined();
    expect(result.duration).toBeGreaterThanOrEqual(0);
  });

  // ── Test 7: Missing video ──
  it('pipeline handles missing video gracefully', { timeout: 60_000 }, async () => {
    // A text-only tweet (Elon's very first tweet, no video)
    const result = await runPipelineLocal('https://x.com/elonmusk/status/1');

    expect(result.error).toBeDefined();
    expect(typeof result.error).toBe('string');
    expect(result.error!.length).toBeGreaterThan(0);
  });
});
