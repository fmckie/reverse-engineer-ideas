import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {
  checkFfmpegInstalled,
  getVideoMetadata,
  normalizeVideo,
} from '../../src/generator/video-processor.js';

describe('video-processor', () => {
  let tmpDir: string;
  let testInputPath: string;
  let testOutputPath: string;

  beforeAll(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'video-processor-test-'));
    testInputPath = path.join(tmpDir, 'test-input.mp4');
    testOutputPath = path.join(tmpDir, 'test-output.mp4');

    execSync(
      `ffmpeg -f lavfi -i testsrc=duration=2:size=1920x1080:rate=30 -f lavfi -i sine=frequency=440:duration=2 -c:v libx264 -c:a aac -shortest "${testInputPath}"`,
      { stdio: 'pipe' },
    );
  });

  afterAll(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('checkFfmpegInstalled returns true', async () => {
    const installed = await checkFfmpegInstalled();
    expect(installed).toBe(true);
  });

  it('getVideoMetadata returns correct metadata for test video', async () => {
    const meta = await getVideoMetadata(testInputPath);

    expect(meta.width).toBe(1920);
    expect(meta.height).toBe(1080);
    expect(meta.duration).toBeGreaterThanOrEqual(1.5);
    expect(meta.duration).toBeLessThanOrEqual(3);
    expect(meta.codec).toBe('h264');
    expect(meta.fps).toBe(30);
  });

  it('normalizeVideo produces 1080x1350 output', async () => {
    const result = await normalizeVideo(testInputPath, testOutputPath);

    expect(result).toBe(testOutputPath);
    expect(fs.existsSync(testOutputPath)).toBe(true);

    const meta = await getVideoMetadata(testOutputPath);
    expect(meta.width).toBe(1080);
    expect(meta.height).toBe(1350);
    expect(meta.codec).toBe('h264');
    expect(meta.fps).toBe(30);
  });
});
