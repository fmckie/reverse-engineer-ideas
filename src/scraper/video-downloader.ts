import { spawn } from 'child_process';
import fs from 'fs/promises';
import path from 'path';
import * as logger from '../utils/logger.js';
import { getTempPath } from '../utils/file-manager.js';

export function extractTweetId(url: string): string {
  const match = url.match(/\/status\/(\d+)/);
  if (!match) {
    throw new Error(`Could not extract tweet ID from URL: ${url}`);
  }
  return match[1];
}

export async function checkYtDlpInstalled(): Promise<boolean> {
  return new Promise((resolve) => {
    const proc = spawn('yt-dlp', ['--version']);

    proc.on('error', () => {
      resolve(false);
    });

    proc.on('close', (code) => {
      resolve(code === 0);
    });
  });
}

export async function downloadVideo(tweetUrl: string): Promise<string> {
  const tweetId = extractTweetId(tweetUrl);
  const outputTemplate = getTempPath(`${tweetId}.%(ext)s`);

  logger.info('Starting video download', { tweetUrl, tweetId });

  const args = [
    '-o',
    outputTemplate,
    '-f',
    'best[ext=mp4]/best',
    '--no-playlist',
    '--max-filesize',
    '100M',
    '--socket-timeout',
    '30',
    tweetUrl,
  ];

  const result = await new Promise<{ code: number; stdout: string; stderr: string }>(
    (resolve, reject) => {
      const proc = spawn('yt-dlp', args);
      let stdout = '';
      let stderr = '';

      proc.stdout.on('data', (data: Buffer) => {
        const chunk = data.toString();
        stdout += chunk;
        logger.debug('yt-dlp stdout', { chunk: chunk.trim() });
      });

      proc.stderr.on('data', (data: Buffer) => {
        const chunk = data.toString();
        stderr += chunk;
        logger.warn('yt-dlp stderr', { chunk: chunk.trim() });
      });

      proc.on('error', (err) => {
        reject(new Error(`Failed to spawn yt-dlp: ${err.message}`));
      });

      proc.on('close', (code) => {
        resolve({ code: code ?? 1, stdout, stderr });
      });
    },
  );

  if (result.code !== 0) {
    logger.error('yt-dlp download failed', {
      code: result.code,
      stderr: result.stderr,
    });
    throw new Error(
      `yt-dlp failed with exit code ${result.code}: ${result.stderr.trim() || result.stdout.trim()}`,
    );
  }

  // Find the downloaded file by globbing for {tweetId}.*
  const tempDir = path.dirname(getTempPath(tweetId));
  const entries = await fs.readdir(tempDir);
  const downloadedFile = entries.find((entry) => {
    const name = path.parse(entry).name;
    return name === tweetId;
  });

  if (!downloadedFile) {
    throw new Error(`Downloaded file not found for tweet ${tweetId} in ${tempDir}`);
  }

  const filePath = path.join(tempDir, downloadedFile);
  logger.info('Video downloaded successfully', { filePath });

  return filePath;
}
