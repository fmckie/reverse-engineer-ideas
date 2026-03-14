import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import ffmpeg from 'fluent-ffmpeg';
import type { VideoMetadata } from '../types.js';

ffmpeg.setFfmpegPath(ffmpegInstaller.path);

const INSTAGRAM_WIDTH = 1080;
const INSTAGRAM_HEIGHT = 1350;
const MAX_DURATION_SECONDS = 60;
const VIDEO_FPS = 30;
const VIDEO_CRF = '23';
const AUDIO_BITRATE = '128k';

export function normalizeVideo(inputPath: string, outputPath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const filterChain = [
      `scale=${INSTAGRAM_WIDTH}:${INSTAGRAM_HEIGHT}:force_original_aspect_ratio=decrease`,
      `pad=${INSTAGRAM_WIDTH}:${INSTAGRAM_HEIGHT}:(ow-iw)/2:(oh-ih)/2:color=black`,
    ].join(',');

    ffmpeg(inputPath)
      .videoFilters(filterChain)
      .videoCodec('libx264')
      .addOption('-crf', VIDEO_CRF)
      .addOption('-preset', 'medium')
      .audioCodec('aac')
      .audioBitrate(AUDIO_BITRATE)
      .fps(VIDEO_FPS)
      .addOption('-movflags', '+faststart')
      .duration(MAX_DURATION_SECONDS)
      .on('progress', (progress) => {
        if (progress.percent != null) {
          console.log(`Processing: ${progress.percent.toFixed(1)}%`);
        }
      })
      .on('end', () => {
        resolve(outputPath);
      })
      .on('error', (err: Error, _stdout: string | null, stderr: string | null) => {
        reject(new Error(`FFmpeg error: ${err.message}\nStderr: ${stderr ?? ''}`));
      })
      .save(outputPath);
  });
}

export function getVideoMetadata(filePath: string): Promise<VideoMetadata> {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filePath, (err, metadata) => {
      if (err) {
        reject(new Error(`ffprobe error: ${err.message}`));
        return;
      }

      const videoStream = metadata.streams.find((s) => s.codec_type === 'video');

      if (!videoStream) {
        reject(new Error('No video stream found in file'));
        return;
      }

      let fps = 30;
      if (videoStream.r_frame_rate) {
        const [num, den] = videoStream.r_frame_rate.split('/').map(Number);
        if (den && den > 0) {
          fps = num / den;
        } else {
          fps = num;
        }
      }

      resolve({
        width: videoStream.width ?? 0,
        height: videoStream.height ?? 0,
        duration: parseFloat(String(metadata.format.duration ?? '0')),
        codec: videoStream.codec_name ?? 'unknown',
        fps,
      });
    });
  });
}

export function checkFfmpegInstalled(): Promise<boolean> {
  return new Promise((resolve) => {
    ffmpeg.getAvailableFormats((err) => {
      resolve(!err);
    });
  });
}
