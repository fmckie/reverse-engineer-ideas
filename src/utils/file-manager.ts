import fs from 'fs/promises';
import path from 'path';
import { config } from '../config.js';

export async function ensureDir(dirPath: string): Promise<void> {
  await fs.mkdir(dirPath, { recursive: true });
}

export async function cleanTemp(): Promise<void> {
  const tempDir = config.TEMP_DIR;

  try {
    const entries = await fs.readdir(tempDir);
    await Promise.all(
      entries.map((entry) => fs.rm(path.join(tempDir, entry), { recursive: true, force: true })),
    );
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw err;
    }
  }
}

export async function cleanFile(filePath: string): Promise<void> {
  try {
    await fs.unlink(filePath);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw err;
    }
  }
}

export function getTempPath(filename: string): string {
  return path.join(config.TEMP_DIR, filename);
}

export function getOutputPath(filename: string): string {
  return path.join(config.OUTPUT_DIR, filename);
}
