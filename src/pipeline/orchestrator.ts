import * as logger from '../utils/logger.js';
import { ensureDir, cleanTemp, getTempPath, getOutputPath } from '../utils/file-manager.js';
import { createSourceFromInput } from '../scraper/x-monitor.js';
import { downloadVideo } from '../scraper/video-downloader.js';
import { generateTitleCard } from '../generator/title-card.js';
import { normalizeVideo } from '../generator/video-processor.js';
import { generateCaption } from '../generator/caption-writer.js';
import { copyToHostDir } from '../publisher/media-host.js';
import { publishFullCarousel } from '../publisher/instagram.js';
import { config } from '../config.js';
import type { PipelineResult, CarouselAssets } from '../types.js';

type PipelineInput = string | { url: string; headline?: string };

function formatDuration(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

export async function runPipeline(input: PipelineInput): Promise<PipelineResult> {
  const startTime = Date.now();

  try {
    await ensureDir(config.TEMP_DIR);
    await ensureDir(config.OUTPUT_DIR);

    // Step 1 — SOURCE
    logger.info('🔍 [Step 1/8] Resolving source...');
    const stepStart = Date.now();
    const source = await createSourceFromInput(input);
    logger.info(`✅ [Step 1/8] Source resolved (${formatDuration(Date.now() - stepStart)})`, {
      tweetId: source.tweetId,
      author: source.authorHandle,
    });

    // Step 2 — DOWNLOAD
    logger.info('📥 [Step 2/8] Downloading video...');
    const step2Start = Date.now();
    const rawVideoPath = await downloadVideo(source.tweetUrl);
    logger.info(`✅ [Step 2/8] Video downloaded (${formatDuration(Date.now() - step2Start)})`, {
      path: rawVideoPath,
    });

    // Step 3 — GENERATE TITLE CARD
    logger.info('🎨 [Step 3/8] Generating title card...');
    const step3Start = Date.now();
    const titleCardPath = getTempPath(`${source.tweetId}-title.png`);
    const headline = source.headline || 'AI News Update';
    const dateStr = new Date(source.postedAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
    await generateTitleCard({
      headline,
      source: source.authorHandle,
      date: dateStr,
      outputPath: titleCardPath,
    });
    logger.info(`✅ [Step 3/8] Title card generated (${formatDuration(Date.now() - step3Start)})`);

    // Step 4 — NORMALIZE VIDEO
    logger.info('🎬 [Step 4/8] Normalizing video for Instagram...');
    const step4Start = Date.now();
    const normalizedVideoPath = getTempPath(`${source.tweetId}-normalized.mp4`);
    await normalizeVideo(rawVideoPath, normalizedVideoPath);
    logger.info(`✅ [Step 4/8] Video normalized (${formatDuration(Date.now() - step4Start)})`);

    // Step 5 — GENERATE CAPTION
    logger.info('✍️ [Step 5/8] Generating caption...');
    const step5Start = Date.now();
    const caption = await generateCaption(source);
    logger.info(`✅ [Step 5/8] Caption generated (${formatDuration(Date.now() - step5Start)})`);

    // Step 6 — HOST MEDIA
    logger.info('☁️ [Step 6/8] Hosting media files...');
    const step6Start = Date.now();
    const titleFilename = `${source.tweetId}-title.png`;
    const videoFilename = `${source.tweetId}-video.mp4`;
    await copyToHostDir(titleCardPath, titleFilename);
    await copyToHostDir(normalizedVideoPath, videoFilename);
    logger.info(`✅ [Step 6/8] Media hosted (${formatDuration(Date.now() - step6Start)})`);

    const assets: CarouselAssets = {
      titleCardPath: getOutputPath(titleFilename),
      videoPath: getOutputPath(videoFilename),
      caption,
      source,
    };

    // Step 7 — PUBLISH
    logger.info('📤 [Step 7/8] Publishing to Instagram...');
    const step7Start = Date.now();
    const publishResult = await publishFullCarousel(assets);
    logger.info(`✅ [Step 7/8] Published (${formatDuration(Date.now() - step7Start)})`, {
      success: publishResult.success,
      carouselId: publishResult.carouselId,
    });

    // Step 8 — CLEANUP
    logger.info('🧹 [Step 8/8] Cleaning temp files...');
    await cleanTemp();
    logger.info('✅ [Step 8/8] Cleanup complete');

    const duration = Date.now() - startTime;
    logger.info(`🎉 Pipeline complete (${formatDuration(duration)})`);

    return {
      source,
      assets,
      publish: publishResult,
      duration,
    };
  } catch (err) {
    const duration = Date.now() - startTime;
    const errorMessage = err instanceof Error ? err.message : String(err);
    logger.error(`Pipeline failed: ${errorMessage}`, { duration });

    // Best-effort cleanup
    try {
      await cleanTemp();
    } catch {
      // ignore cleanup errors
    }

    return {
      source: {
        tweetUrl: typeof input === 'string' ? input : input.url,
        tweetId: '',
        author: '',
        authorHandle: '',
        headline: '',
        description: '',
        postedAt: '',
      },
      error: errorMessage,
      duration,
    };
  }
}

export async function runPipelineLocal(input: PipelineInput): Promise<PipelineResult> {
  const startTime = Date.now();

  try {
    await ensureDir(config.TEMP_DIR);
    await ensureDir(config.OUTPUT_DIR);

    // Step 1 — SOURCE
    logger.info('🔍 [Step 1/5] Resolving source...');
    const step1Start = Date.now();
    const source = await createSourceFromInput(input);
    logger.info(`✅ [Step 1/5] Source resolved (${formatDuration(Date.now() - step1Start)})`, {
      tweetId: source.tweetId,
      author: source.authorHandle,
    });

    // Step 2 — DOWNLOAD
    logger.info('📥 [Step 2/5] Downloading video...');
    const step2Start = Date.now();
    const rawVideoPath = await downloadVideo(source.tweetUrl);
    logger.info(`✅ [Step 2/5] Video downloaded (${formatDuration(Date.now() - step2Start)})`);

    // Step 3 — GENERATE TITLE CARD
    logger.info('🎨 [Step 3/5] Generating title card...');
    const step3Start = Date.now();
    const titleCardPath = getTempPath(`${source.tweetId}-title.png`);
    const headline = source.headline || 'AI News Update';
    const dateStr = new Date(source.postedAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
    await generateTitleCard({
      headline,
      source: source.authorHandle,
      date: dateStr,
      outputPath: titleCardPath,
    });
    logger.info(`✅ [Step 3/5] Title card generated (${formatDuration(Date.now() - step3Start)})`);

    // Step 4 — NORMALIZE VIDEO
    logger.info('🎬 [Step 4/5] Normalizing video for Instagram...');
    const step4Start = Date.now();
    const normalizedVideoPath = getTempPath(`${source.tweetId}-normalized.mp4`);
    await normalizeVideo(rawVideoPath, normalizedVideoPath);
    logger.info(`✅ [Step 4/5] Video normalized (${formatDuration(Date.now() - step4Start)})`);

    // Step 5 — GENERATE CAPTION
    logger.info('✍️ [Step 5/5] Generating caption...');
    const step5Start = Date.now();
    const caption = await generateCaption(source);
    logger.info(`✅ [Step 5/5] Caption generated (${formatDuration(Date.now() - step5Start)})`);

    // Copy assets to output dir for manual inspection
    const titleFilename = `${source.tweetId}-title.png`;
    const videoFilename = `${source.tweetId}-video.mp4`;
    await copyToHostDir(titleCardPath, titleFilename);
    await copyToHostDir(normalizedVideoPath, videoFilename);
    logger.info('📁 Assets copied to output directory for manual inspection');

    const assets: CarouselAssets = {
      titleCardPath: getOutputPath(titleFilename),
      videoPath: getOutputPath(videoFilename),
      caption,
      source,
    };

    // Cleanup temp files
    await cleanTemp();

    const duration = Date.now() - startTime;
    logger.info(`🎉 Local pipeline complete (${formatDuration(duration)}) — skipped publishing`);

    return {
      source,
      assets,
      duration,
    };
  } catch (err) {
    const duration = Date.now() - startTime;
    const errorMessage = err instanceof Error ? err.message : String(err);
    logger.error(`Local pipeline failed: ${errorMessage}`, { duration });

    try {
      await cleanTemp();
    } catch {
      // ignore cleanup errors
    }

    return {
      source: {
        tweetUrl: typeof input === 'string' ? input : input.url,
        tweetId: '',
        author: '',
        authorHandle: '',
        headline: '',
        description: '',
        postedAt: '',
      },
      error: errorMessage,
      duration,
    };
  }
}

export async function runBatch(inputs: Array<PipelineInput>): Promise<PipelineResult[]> {
  logger.info(`📦 Starting batch pipeline for ${inputs.length} inputs`);
  const results: PipelineResult[] = [];

  for (let i = 0; i < inputs.length; i++) {
    logger.info(`\n━━━ [Batch ${i + 1}/${inputs.length}] ━━━`);
    const result = await runPipeline(inputs[i]);
    results.push(result);

    // Wait 30 seconds between publishes (respect rate limits), skip after last item
    if (i < inputs.length - 1) {
      logger.info('⏳ Waiting 30 seconds before next publish (rate limit)...');
      await new Promise((r) => setTimeout(r, 30_000));
    }
  }

  const succeeded = results.filter((r) => !r.error).length;
  const failed = results.filter((r) => r.error).length;
  logger.info(`\n📊 Batch complete: ${succeeded} succeeded, ${failed} failed`);

  return results;
}
