import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { TweetSource } from '../../src/types.js';

const mockSource: TweetSource = {
  tweetUrl: 'https://x.com/elonmusk/status/123',
  tweetId: '123',
  author: 'Elon Musk',
  authorHandle: 'elonmusk',
  headline: 'OpenAI launches GPT-5 with groundbreaking capabilities',
  description:
    'The latest model from OpenAI demonstrates significant improvements in reasoning and multimodal understanding, setting new benchmarks across the board.',
  videoUrl: 'https://example.com/video.mp4',
  postedAt: '2026-03-14T12:00:00Z',
};

describe('generateFallbackCaption', () => {
  it('contains headline, author handle, and hashtags', async () => {
    const { generateFallbackCaption } = await import('../../src/generator/caption-writer.js');
    const caption = generateFallbackCaption(mockSource);

    expect(caption).toContain(mockSource.headline);
    expect(caption).toContain(`@${mockSource.authorHandle}`);
    expect(caption).toContain('#AI');
    expect(caption).toContain('#ArtificialIntelligence');
    expect(caption).toContain('#AINews');
    expect(caption).toContain('#TechNews');
    expect(caption).toContain('#MachineLearning');
  });

  it('includes description truncated to 200 chars', async () => {
    const { generateFallbackCaption } = await import('../../src/generator/caption-writer.js');
    const longDesc = 'A'.repeat(300);
    const source: TweetSource = { ...mockSource, description: longDesc };
    const caption = generateFallbackCaption(source);

    expect(caption).toContain('A'.repeat(200));
    expect(caption).not.toContain('A'.repeat(201));
  });

  it("handles missing/empty fields without 'undefined' in output", async () => {
    const { generateFallbackCaption } = await import('../../src/generator/caption-writer.js');
    const sparse: TweetSource = {
      tweetUrl: '',
      tweetId: '',
      author: '',
      authorHandle: '',
      headline: '',
      description: '',
      postedAt: '',
    };
    const caption = generateFallbackCaption(sparse);

    expect(caption).not.toContain('undefined');
    expect(caption).toContain('🤖');
    expect(caption).toContain('#AI');
    expect(caption.length).toBeGreaterThan(0);
  });
});

describe('generateCaption', () => {
  const originalEnv = process.env.OPENAI_API_KEY;

  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    if (originalEnv !== undefined) {
      process.env.OPENAI_API_KEY = originalEnv;
    } else {
      delete process.env.OPENAI_API_KEY;
    }
    vi.restoreAllMocks();
  });

  it('falls back when no API key is configured and returns headline', async () => {
    process.env.OPENAI_API_KEY = '';

    const { generateCaption } = await import('../../src/generator/caption-writer.js');
    const caption = await generateCaption(mockSource);

    expect(caption).toBeTruthy();
    expect(caption.length).toBeGreaterThan(0);
    expect(caption).toContain(mockSource.headline);
  });
});
