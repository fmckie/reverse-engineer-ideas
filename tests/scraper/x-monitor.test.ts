import { describe, it, expect, vi } from 'vitest';
import {
  validateTweetUrl,
  parseTweetUrl,
  createSourceFromInput,
} from '../../src/scraper/x-monitor.js';

describe('validateTweetUrl', () => {
  it('accepts valid twitter.com URLs', () => {
    expect(validateTweetUrl('https://twitter.com/elonmusk/status/1234567890')).toBe(true);
  });

  it('accepts valid x.com URLs', () => {
    expect(validateTweetUrl('https://x.com/OpenAI/status/9876543210')).toBe(true);
  });

  it('accepts URLs with query params', () => {
    expect(validateTweetUrl('https://x.com/user/status/123456?s=20&t=abc')).toBe(true);
  });

  it('rejects youtube.com URLs', () => {
    expect(validateTweetUrl('https://youtube.com/watch?v=abc123')).toBe(false);
  });

  it('rejects random text', () => {
    expect(validateTweetUrl('not a url at all')).toBe(false);
  });

  it('rejects URLs missing status ID', () => {
    expect(validateTweetUrl('https://x.com/user/status/')).toBe(false);
  });

  it('rejects URLs missing status path', () => {
    expect(validateTweetUrl('https://x.com/user')).toBe(false);
  });
});

describe('parseTweetUrl', () => {
  it('extracts tweetId from twitter.com URL', () => {
    const source = parseTweetUrl('https://twitter.com/jack/status/20');
    expect(source.tweetId).toBe('20');
  });

  it('extracts authorHandle from URL path', () => {
    const source = parseTweetUrl('https://x.com/OpenAI/status/999');
    expect(source.authorHandle).toBe('OpenAI');
  });

  it('sets tweetUrl to the original URL', () => {
    const url = 'https://x.com/test/status/123';
    const source = parseTweetUrl(url);
    expect(source.tweetUrl).toBe(url);
  });

  it('sets headline and description to empty strings', () => {
    const source = parseTweetUrl('https://x.com/u/status/1');
    expect(source.headline).toBe('');
    expect(source.description).toBe('');
  });

  it('sets postedAt to an ISO timestamp', () => {
    const source = parseTweetUrl('https://x.com/u/status/1');
    expect(() => new Date(source.postedAt).toISOString()).not.toThrow();
  });

  it('throws for invalid URLs', () => {
    expect(() => parseTweetUrl('https://example.com')).toThrow('Invalid tweet URL');
  });
});

describe('createSourceFromInput', () => {
  it('merges provided fields with parsed data from object input', async () => {
    // Mock enrichFromYtDlp by mocking child_process.spawn to fail
    // so it falls back to parsed data
    vi.mock('child_process', () => ({
      spawn: () => {
        const EventEmitter = require('events');
        const proc = new EventEmitter();
        proc.stdout = new EventEmitter();
        proc.stderr = new EventEmitter();
        setTimeout(() => {
          proc.emit('error', new Error('mock: yt-dlp not available'));
        }, 0);
        return proc;
      },
    }));

    const source = await createSourceFromInput({
      url: 'https://x.com/testuser/status/42',
      headline: 'Custom Headline',
      description: 'Custom Description',
    });

    expect(source.tweetId).toBe('42');
    expect(source.authorHandle).toBe('testuser');
    expect(source.headline).toBe('Custom Headline');
    expect(source.description).toBe('Custom Description');

    vi.restoreAllMocks();
  });

  it('rejects invalid URLs', async () => {
    await expect(createSourceFromInput('https://youtube.com/watch?v=abc')).rejects.toThrow(
      'Invalid tweet URL',
    );
  });
});
