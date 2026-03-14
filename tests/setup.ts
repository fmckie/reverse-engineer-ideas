import { beforeAll, afterAll } from 'vitest';
import fs from 'fs/promises';
import path from 'path';

const TEST_TEMP_DIR = path.join(process.cwd(), 'temp', 'test');
const TEST_OUTPUT_DIR = path.join(process.cwd(), 'output', 'test');

export { TEST_TEMP_DIR, TEST_OUTPUT_DIR };

beforeAll(async () => {
  await fs.mkdir(TEST_TEMP_DIR, { recursive: true });
  await fs.mkdir(TEST_OUTPUT_DIR, { recursive: true });
});

afterAll(async () => {
  await fs.rm(TEST_TEMP_DIR, { recursive: true, force: true });
  await fs.rm(TEST_OUTPUT_DIR, { recursive: true, force: true });
});
