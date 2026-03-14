import dotenv from 'dotenv';

dotenv.config();

export interface AppConfig {
  INSTAGRAM_ACCESS_TOKEN: string;
  INSTAGRAM_BUSINESS_ACCOUNT_ID: string;
  OPENAI_API_KEY: string;
  MEDIA_HOST_BASE_URL: string;
  CRON_SCHEDULE: string;
  OUTPUT_DIR: string;
  TEMP_DIR: string;
  IG_API_VERSION: string;
}

const loadConfig = (): AppConfig => ({
  INSTAGRAM_ACCESS_TOKEN: process.env.INSTAGRAM_ACCESS_TOKEN ?? '',
  INSTAGRAM_BUSINESS_ACCOUNT_ID: process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID ?? '',
  OPENAI_API_KEY: process.env.OPENAI_API_KEY ?? '',
  MEDIA_HOST_BASE_URL: process.env.MEDIA_HOST_BASE_URL ?? '',
  CRON_SCHEDULE: process.env.CRON_SCHEDULE ?? '0 9,13,17 * * *',
  OUTPUT_DIR: process.env.OUTPUT_DIR ?? './output',
  TEMP_DIR: process.env.TEMP_DIR ?? './temp',
  IG_API_VERSION: process.env.IG_API_VERSION ?? 'v21.0',
});

const REQUIRED_VARS: (keyof AppConfig)[] = [
  'INSTAGRAM_ACCESS_TOKEN',
  'INSTAGRAM_BUSINESS_ACCOUNT_ID',
  'OPENAI_API_KEY',
  'MEDIA_HOST_BASE_URL',
];

export function validateConfig(cfg: AppConfig = config): void {
  const missing = REQUIRED_VARS.filter((key) => !cfg[key]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables:\n${missing.map((v) => `  - ${v}`).join('\n')}\nSet them in your .env file or environment.`,
    );
  }
}

export const config: Readonly<AppConfig> = Object.freeze(loadConfig());
