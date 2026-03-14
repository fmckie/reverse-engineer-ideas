import axios, { AxiosError } from 'axios';
import { config } from '../config';
import type { CarouselAssets, PublishResult } from '../types';
import { getPublicUrl } from './media-host';
import path from 'path';

function apiBase(): string {
  return `https://graph.instagram.com/${config.IG_API_VERSION}`;
}

function authHeaders(): { Authorization: string } {
  return { Authorization: `Bearer ${config.INSTAGRAM_ACCESS_TOKEN}` };
}

function accountId(): string {
  return config.INSTAGRAM_BUSINESS_ACCOUNT_ID;
}

function extractErrorMessage(err: unknown): string {
  if (err instanceof AxiosError && err.response?.data) {
    const data = err.response.data;
    const msg = data?.error?.message ?? data?.error?.error_user_msg ?? JSON.stringify(data);
    return `Instagram API error (${err.response.status}): ${msg}`;
  }
  return err instanceof Error ? err.message : String(err);
}

export async function createImageContainer(imageUrl: string): Promise<string> {
  const url = `${apiBase()}/${accountId()}/media`;
  console.log(`[instagram] Creating image container for ${imageUrl}`);

  const { data } = await axios.post(
    url,
    { image_url: imageUrl, is_carousel_item: true },
    { headers: authHeaders() },
  );

  console.log(`[instagram] Image container created: ${data.id}`);
  return data.id;
}

export async function createVideoContainer(videoUrl: string): Promise<string> {
  const url = `${apiBase()}/${accountId()}/media`;
  console.log(`[instagram] Creating video container for ${videoUrl}`);

  const { data } = await axios.post(
    url,
    { video_url: videoUrl, media_type: 'VIDEO', is_carousel_item: true },
    { headers: authHeaders() },
  );

  console.log(`[instagram] Video container created: ${data.id}`);
  return data.id;
}

export async function waitForContainer(
  containerId: string,
  maxWaitMs: number = 5 * 60 * 1000,
): Promise<boolean> {
  const pollIntervalMs = 5_000;
  const deadline = Date.now() + maxWaitMs;

  console.log(`[instagram] Waiting for container ${containerId} to finish...`);

  while (Date.now() < deadline) {
    const url = `${apiBase()}/${containerId}`;
    const { data } = await axios.get(url, {
      params: { fields: 'status_code' },
      headers: authHeaders(),
    });

    const status: string = data.status_code;
    console.log(`[instagram] Container ${containerId} status: ${status}`);

    if (status === 'FINISHED') return true;
    if (status === 'ERROR') return false;

    await new Promise((r) => setTimeout(r, pollIntervalMs));
  }

  console.log(`[instagram] Container ${containerId} timed out`);
  return false;
}

export async function createCarouselContainer(
  childIds: string[],
  caption: string,
): Promise<string> {
  const url = `${apiBase()}/${accountId()}/media`;
  console.log(`[instagram] Creating carousel with ${childIds.length} children`);

  const { data } = await axios.post(
    url,
    { media_type: 'CAROUSEL', children: childIds.join(','), caption },
    { headers: authHeaders() },
  );

  console.log(`[instagram] Carousel container created: ${data.id}`);
  return data.id;
}

export async function publishCarousel(containerId: string): Promise<string> {
  const url = `${apiBase()}/${accountId()}/media_publish`;
  console.log(`[instagram] Publishing carousel ${containerId}`);

  const { data } = await axios.post(url, { creation_id: containerId }, { headers: authHeaders() });

  console.log(`[instagram] Carousel published: ${data.id}`);
  return data.id;
}

export async function publishFullCarousel(assets: CarouselAssets): Promise<PublishResult> {
  try {
    // Step 1: Create child containers
    const titleFilename = path.basename(assets.titleCardPath);
    const videoFilename = path.basename(assets.videoPath);

    const titleUrl = getPublicUrl(titleFilename);
    const videoUrl = getPublicUrl(videoFilename);

    console.log('[instagram] Step 1/5: Creating image container...');
    const imageContainerId = await createImageContainer(titleUrl);

    console.log('[instagram] Step 2/5: Creating video container...');
    const videoContainerId = await createVideoContainer(videoUrl);

    // Step 2: Wait for containers to finish processing
    console.log('[instagram] Step 3/5: Waiting for containers to process...');
    const imageReady = await waitForContainer(imageContainerId);
    if (!imageReady) {
      return { success: false, error: 'Image container processing failed or timed out' };
    }

    const videoReady = await waitForContainer(videoContainerId);
    if (!videoReady) {
      return { success: false, error: 'Video container processing failed or timed out' };
    }

    // Step 3: Create carousel
    console.log('[instagram] Step 4/5: Creating carousel container...');
    const carouselContainerId = await createCarouselContainer(
      [imageContainerId, videoContainerId],
      assets.caption,
    );

    // Step 4: Publish
    console.log('[instagram] Step 5/5: Publishing carousel...');
    const carouselId = await publishCarousel(carouselContainerId);

    return {
      success: true,
      carouselId,
      publishedAt: new Date().toISOString(),
    };
  } catch (err) {
    const errorMessage = extractErrorMessage(err);
    console.error(`[instagram] Publish failed: ${errorMessage}`);
    return { success: false, error: errorMessage };
  }
}
