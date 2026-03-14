import { describe, it, expect } from 'vitest';
import { extractTweetId, checkYtDlpInstalled } from '../../src/scraper/video-downloader.js';

describe('extractTweetId', () => {
  it('extracts ID from twitter.com URL', () => {
    expect(extractTweetId('https://twitter.com/elonmusk/status/1234567890123456789')).toBe(
      '1234567890123456789',
    );
  });

  it('extracts ID from x.com URL', () => {
    expect(extractTweetId('https://x.com/elonmusk/status/1234567890123456789')).toBe(
      '1234567890123456789',
    );
  });

  it('extracts ID from URL with query params', () => {
    expect(
      extractTweetId('https://twitter.com/user/status/1234567890123456789?s=20&t=abc123'),
    ).toBe('1234567890123456789');
  });

  it('extracts ID from mobile URL', () => {
    expect(extractTweetId('https://mobile.twitter.com/user/status/1234567890123456789')).toBe(
      '1234567890123456789',
    );
  });

  it('extracts ID from URL with trailing slash', () => {
    expect(extractTweetId('https://x.com/user/status/1234567890123456789/')).toBe(
      '1234567890123456789',
    );
  });

  it('throws on invalid URL without status ID', () => {
    expect(() => extractTweetId('https://twitter.com/user')).toThrow('Could not extract tweet ID');
  });

  it('throws on empty string', () => {
    expect(() => extractTweetId('')).toThrow('Could not extract tweet ID');
  });
});

describe('checkYtDlpInstalled', () => {
  it('returns a boolean', async () => {
    const result = await checkYtDlpInstalled();
    expect(typeof result).toBe('boolean');
  });
});

// Skipping actual download tests — they require network access, valid X/Twitter
// cookies/auth, and a real yt-dlp installation. These should be run manually
// or in an integration test suite.
describe.skip('downloadVideo', () => {
  it('downloads a video from a tweet URL', () => {
    // Integration test: requires network + yt-dlp installed
  });
});
