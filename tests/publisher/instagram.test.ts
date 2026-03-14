import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { CarouselAssets } from '../../src/types';

// Mock axios before importing the module
vi.mock('axios', () => {
  const mockPost = vi.fn();
  const mockGet = vi.fn();
  return {
    default: { post: mockPost, get: mockGet },
    AxiosError: class AxiosError extends Error {
      response: unknown;
      constructor(msg: string, resp?: unknown) {
        super(msg);
        this.response = resp;
      }
    },
  };
});

// Mock config
vi.mock('../../src/config', () => ({
  config: {
    IG_API_VERSION: 'v21.0',
    INSTAGRAM_ACCESS_TOKEN: 'test-token',
    INSTAGRAM_BUSINESS_ACCOUNT_ID: '123456',
    MEDIA_HOST_BASE_URL: 'http://localhost:3333',
    OUTPUT_DIR: './output',
  },
}));

import axios from 'axios';
import {
  createImageContainer,
  createVideoContainer,
  waitForContainer,
  createCarouselContainer,
  publishCarousel,
  publishFullCarousel,
} from '../../src/publisher/instagram';

const mockPost = axios.post as ReturnType<typeof vi.fn>;
const mockGet = axios.get as ReturnType<typeof vi.fn>;

describe('instagram publisher', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('exports all expected functions', () => {
    expect(typeof createImageContainer).toBe('function');
    expect(typeof createVideoContainer).toBe('function');
    expect(typeof waitForContainer).toBe('function');
    expect(typeof createCarouselContainer).toBe('function');
    expect(typeof publishCarousel).toBe('function');
    expect(typeof publishFullCarousel).toBe('function');
  });

  it('createImageContainer posts correct payload', async () => {
    mockPost.mockResolvedValueOnce({ data: { id: 'img-container-1' } });

    const id = await createImageContainer('http://example.com/image.jpg');

    expect(id).toBe('img-container-1');
    expect(mockPost).toHaveBeenCalledWith(
      'https://graph.instagram.com/v21.0/123456/media',
      { image_url: 'http://example.com/image.jpg', is_carousel_item: true },
      { headers: { Authorization: 'Bearer test-token' } },
    );
  });

  it('createVideoContainer posts correct payload', async () => {
    mockPost.mockResolvedValueOnce({ data: { id: 'vid-container-1' } });

    const id = await createVideoContainer('http://example.com/video.mp4');

    expect(id).toBe('vid-container-1');
    expect(mockPost).toHaveBeenCalledWith(
      'https://graph.instagram.com/v21.0/123456/media',
      {
        video_url: 'http://example.com/video.mp4',
        media_type: 'VIDEO',
        is_carousel_item: true,
      },
      { headers: { Authorization: 'Bearer test-token' } },
    );
  });

  it('waitForContainer returns true when FINISHED', async () => {
    mockGet.mockResolvedValueOnce({ data: { status_code: 'FINISHED' } });

    const result = await waitForContainer('container-1');
    expect(result).toBe(true);
  });

  it('waitForContainer returns false on ERROR', async () => {
    mockGet.mockResolvedValueOnce({ data: { status_code: 'ERROR' } });

    const result = await waitForContainer('container-1');
    expect(result).toBe(false);
  });

  it('publishFullCarousel orchestrates full flow', async () => {
    // createImageContainer
    mockPost.mockResolvedValueOnce({ data: { id: 'img-1' } });
    // createVideoContainer
    mockPost.mockResolvedValueOnce({ data: { id: 'vid-1' } });
    // waitForContainer (image)
    mockGet.mockResolvedValueOnce({ data: { status_code: 'FINISHED' } });
    // waitForContainer (video)
    mockGet.mockResolvedValueOnce({ data: { status_code: 'FINISHED' } });
    // createCarouselContainer
    mockPost.mockResolvedValueOnce({ data: { id: 'carousel-1' } });
    // publishCarousel
    mockPost.mockResolvedValueOnce({ data: { id: 'published-1' } });

    const assets: CarouselAssets = {
      titleCardPath: '/output/title.png',
      videoPath: '/output/video.mp4',
      caption: 'Test caption',
      source: {
        tweetUrl: 'https://twitter.com/user/status/123',
        tweetId: '123',
        author: 'Test User',
        authorHandle: 'testuser',
        headline: 'Test',
        description: 'Test desc',
        postedAt: '2025-01-01',
      },
    };

    const result = await publishFullCarousel(assets);

    expect(result.success).toBe(true);
    expect(result.carouselId).toBe('published-1');
    expect(result.publishedAt).toBeDefined();
    expect(mockPost).toHaveBeenCalledTimes(4);
    expect(mockGet).toHaveBeenCalledTimes(2);
  });

  it('publishFullCarousel returns error on container creation failure', async () => {
    mockPost.mockRejectedValueOnce(new Error('Network error'));

    const assets: CarouselAssets = {
      titleCardPath: '/output/title.png',
      videoPath: '/output/video.mp4',
      caption: 'Test caption',
      source: {
        tweetUrl: 'https://twitter.com/user/status/123',
        tweetId: '123',
        author: 'Test User',
        authorHandle: 'testuser',
        headline: 'Test',
        description: 'Test desc',
        postedAt: '2025-01-01',
      },
    };

    const result = await publishFullCarousel(assets);

    expect(result.success).toBe(false);
    expect(result.error).toBe('Network error');
  });

  it('publishFullCarousel handles video container timeout', async () => {
    // createImageContainer
    mockPost.mockResolvedValueOnce({ data: { id: 'img-1' } });
    // createVideoContainer
    mockPost.mockResolvedValueOnce({ data: { id: 'vid-1' } });
    // waitForContainer (image) - FINISHED
    mockGet.mockResolvedValueOnce({ data: { status_code: 'FINISHED' } });
    // waitForContainer (video) - ERROR
    mockGet.mockResolvedValueOnce({ data: { status_code: 'ERROR' } });

    const assets: CarouselAssets = {
      titleCardPath: '/output/title.png',
      videoPath: '/output/video.mp4',
      caption: 'Test caption',
      source: {
        tweetUrl: 'https://twitter.com/user/status/123',
        tweetId: '123',
        author: 'Test User',
        authorHandle: 'testuser',
        headline: 'Test',
        description: 'Test desc',
        postedAt: '2025-01-01',
      },
    };

    const result = await publishFullCarousel(assets);

    expect(result.success).toBe(false);
    expect(result.error).toContain('Video container processing failed');
  });
});
