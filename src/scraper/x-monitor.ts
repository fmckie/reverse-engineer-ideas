import { spawn } from 'child_process';
import type { TweetSource } from '../types.js';

const TWEET_URL_REGEX = /^https?:\/\/(twitter\.com|x\.com)\/([^/]+)\/status\/(\d+)/;

export function validateTweetUrl(url: string): boolean {
  return TWEET_URL_REGEX.test(url);
}

export function parseTweetUrl(url: string): TweetSource {
  const match = url.match(TWEET_URL_REGEX);
  if (!match) {
    throw new Error(`Invalid tweet URL: ${url}`);
  }

  const authorHandle = match[2];
  const tweetId = match[3];

  return {
    tweetUrl: url,
    tweetId,
    author: authorHandle,
    authorHandle,
    headline: '',
    description: '',
    postedAt: new Date().toISOString(),
  };
}

export async function enrichFromYtDlp(source: TweetSource): Promise<TweetSource> {
  try {
    const json = await new Promise<string>((resolve, reject) => {
      const proc = spawn('yt-dlp', ['--dump-json', '--no-download', source.tweetUrl]);
      let stdout = '';
      let stderr = '';

      proc.stdout.on('data', (data: Buffer) => {
        stdout += data.toString();
      });

      proc.stderr.on('data', (data: Buffer) => {
        stderr += data.toString();
      });

      proc.on('error', (err) => {
        reject(new Error(`Failed to spawn yt-dlp: ${err.message}`));
      });

      proc.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`yt-dlp exited with code ${code}: ${stderr.trim()}`));
        } else {
          resolve(stdout);
        }
      });
    });

    const meta = JSON.parse(json);

    const uploadDate = meta.upload_date
      ? `${meta.upload_date.slice(0, 4)}-${meta.upload_date.slice(4, 6)}-${meta.upload_date.slice(6, 8)}T00:00:00.000Z`
      : source.postedAt;

    return {
      ...source,
      headline: meta.title || source.headline,
      description: meta.description || source.description,
      author: meta.uploader || source.author,
      authorHandle: meta.uploader_id || source.authorHandle,
      postedAt: uploadDate,
      videoUrl: meta.url || meta.webpage_url || source.videoUrl,
    };
  } catch {
    // Don't fail the pipeline — return original source unchanged
    return source;
  }
}

export async function createSourceFromInput(
  input: string | { url: string; headline?: string; description?: string },
): Promise<TweetSource> {
  const url = typeof input === 'string' ? input : input.url;

  if (!validateTweetUrl(url)) {
    throw new Error(`Invalid tweet URL: ${url}`);
  }

  const parsed = parseTweetUrl(url);
  const enriched = await enrichFromYtDlp(parsed);

  if (typeof input === 'object') {
    return {
      ...enriched,
      headline: input.headline ?? enriched.headline,
      description: input.description ?? enriched.description,
    };
  }

  return enriched;
}
