import fs from 'fs/promises';
import cron from 'node-cron';
import { config, validateConfig } from './config.js';
import { ensureDir } from './utils/file-manager.js';
import * as logger from './utils/logger.js';
import { runPipeline, runPipelineLocal, runBatch } from './pipeline/orchestrator.js';

function printUsage(): void {
  console.log(`
╔══════════════════════════════════════════════════╗
║         AI News Instagram Pipeline               ║
╚══════════════════════════════════════════════════╝

Usage:
  npx tsx src/index.ts --run <tweet_url>       Full pipeline: download → generate → publish
  npx tsx src/index.ts --local <tweet_url>     Local mode: download → generate (no publish)
  npx tsx src/index.ts --batch <file>          Batch mode: process URLs from file (one per line)
  npx tsx src/index.ts --cron                  Start cron scheduler

Examples:
  npx tsx src/index.ts --run https://x.com/user/status/123456789
  npx tsx src/index.ts --local https://x.com/user/status/123456789
  npx tsx src/index.ts --batch urls.txt
  npx tsx src/index.ts --cron
`);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);

  // Ensure directories exist
  await ensureDir(config.OUTPUT_DIR);
  await ensureDir(config.TEMP_DIR);

  // Validate config (warn but don't crash for local mode)
  try {
    validateConfig();
    logger.info('Config validated — all required variables set');
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn(`Config validation warning: ${msg}`);
  }

  logger.info('Pipeline ready');

  if (args.length === 0) {
    printUsage();
    return;
  }

  const command = args[0];

  if (command === '--run' && args[1]) {
    const result = await runPipeline(args[1]);
    if (result.error) {
      logger.error(`Pipeline failed: ${result.error}`);
      process.exitCode = 1;
    } else {
      logger.info('Pipeline completed successfully', {
        carouselId: result.publish?.carouselId,
        duration: result.duration,
      });
    }
    return;
  }

  if (command === '--local' && args[1]) {
    const result = await runPipelineLocal(args[1]);
    if (result.error) {
      logger.error(`Local pipeline failed: ${result.error}`);
      process.exitCode = 1;
    } else {
      logger.info('Local pipeline completed successfully', {
        titleCard: result.assets?.titleCardPath,
        video: result.assets?.videoPath,
        duration: result.duration,
      });
    }
    return;
  }

  if (command === '--batch' && args[1]) {
    const filePath = args[1];
    const content = await fs.readFile(filePath, 'utf-8');
    const urls = content
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !line.startsWith('#'));

    if (urls.length === 0) {
      logger.warn('No URLs found in batch file');
      return;
    }

    logger.info(`Found ${urls.length} URLs in batch file`);
    const results = await runBatch(urls);
    const failed = results.filter((r) => r.error);
    if (failed.length > 0) {
      process.exitCode = 1;
    }
    return;
  }

  if (command === '--cron') {
    logger.info(`Starting cron scheduler with schedule: ${config.CRON_SCHEDULE}`);
    cron.schedule(config.CRON_SCHEDULE, () => {
      logger.info('Cron tick — waiting for manual input or future RSS integration');
    });
    logger.info('Cron scheduler running. Press Ctrl+C to stop.');
    // Keep process alive
    return;
  }

  logger.error(`Unknown command: ${command}`);
  printUsage();
  process.exitCode = 1;
}

main().catch((err) => {
  logger.error(`Fatal error: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
});
