import { TweetSource, TitleCardOptions } from '../src/types.js';
import path from 'path';

const TEST_TEMP = path.join(process.cwd(), 'temp', 'test');
const TEST_OUTPUT = path.join(process.cwd(), 'output', 'test');

export function mockTweetSource(overrides?: Partial<TweetSource>): TweetSource {
  return {
    tweetUrl: 'https://x.com/OpenAI/status/1234567890',
    tweetId: '1234567890',
    author: 'OpenAI',
    authorHandle: 'OpenAI',
    headline: 'GPT-5 Announced With Revolutionary Capabilities',
    description:
      'OpenAI has announced GPT-5, their latest model with groundbreaking reasoning abilities.',
    videoUrl: 'https://video.twimg.com/example.mp4',
    postedAt: '2026-03-14T10:00:00Z',
    ...overrides,
  };
}

export function mockTitleCardOptions(overrides?: Partial<TitleCardOptions>): TitleCardOptions {
  return {
    headline: 'Test Headline For Card Generation',
    source: 'TestUser',
    date: 'Mar 14, 2026',
    outputPath: path.join(TEST_OUTPUT, `test-card-${Date.now()}.png`),
    ...overrides,
  };
}

export function testTempPath(filename: string): string {
  return path.join(TEST_TEMP, filename);
}

export function testOutputPath(filename: string): string {
  return path.join(TEST_OUTPUT, filename);
}
