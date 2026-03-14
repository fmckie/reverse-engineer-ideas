import express from 'express';
import path from 'path';
import fs from 'fs/promises';
import { config } from '../config';

const DEFAULT_PORT = 3333;

export async function startMediaServer(
  port: number = DEFAULT_PORT,
): Promise<{ url: string; stop: () => void }> {
  const outputDir = path.resolve(config.OUTPUT_DIR);

  await fs.mkdir(outputDir, { recursive: true });

  const app = express();
  app.use(express.static(outputDir));

  return new Promise((resolve, reject) => {
    const server = app.listen(port, () => {
      const url = `http://localhost:${port}`;
      console.log(`[media-host] Serving files from ${outputDir} at ${url}`);
      resolve({
        url,
        stop: () => {
          server.close();
          console.log('[media-host] Server stopped');
        },
      });
    });

    server.on('error', (err) => {
      reject(new Error(`[media-host] Failed to start server: ${err.message}`));
    });
  });
}

export function getPublicUrl(filename: string): string {
  const base = config.MEDIA_HOST_BASE_URL || `http://localhost:${DEFAULT_PORT}`;
  return `${base}/${filename}`;
}

export async function copyToHostDir(sourcePath: string, filename: string): Promise<string> {
  const outputDir = path.resolve(config.OUTPUT_DIR);
  await fs.mkdir(outputDir, { recursive: true });

  const destPath = path.join(outputDir, filename);
  await fs.copyFile(sourcePath, destPath);
  console.log(`[media-host] Copied ${sourcePath} → ${destPath}`);
  return destPath;
}
