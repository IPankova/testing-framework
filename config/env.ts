import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const requested = process.env.TARGET_ENV ?? process.env.ENV ?? 'dev';
const supported = ['dev', 'staging', 'prod'] as const;
export type Environment = (typeof supported)[number];

if (!(supported as readonly string[]).includes(requested)) {
  throw new Error(
    `[Config] Unknown environment "${requested}". Supported: ${supported.join(', ')}. ` +
    `Set TARGET_ENV or ENV to a valid value.`
  );
}
export const environment: Environment = requested as Environment;

function loadFile(filePath: string): Record<string, string> {
  return fs.existsSync(filePath) ? dotenv.parse(fs.readFileSync(filePath)) : {};
}

function resolve(key: string, file: Record<string, string>, fallback: string): string {
  const raw = process.env[key] ?? file[key] ?? fallback;
  return raw.replace(/\$\{([A-Z0-9_]+)\}/g, (_match: string, k: string) => process.env[k] ?? '');
}

function toApiUrl(raw: string): string {
  return raw.endsWith('/') ? raw : `${raw}/`;
}

const fileValues = loadFile(path.resolve(rootDir, `.env.${environment}`));

export const env = {
  environment,
  baseUrl:      resolve('BASE_URL',       fileValues, 'http://localhost:8080'),
  authApiUrl:   toApiUrl(resolve('AUTH_API_URL',   fileValues, 'http://localhost:3004/auth')),
  bookingApiUrl:toApiUrl(resolve('BOOKING_API_URL',fileValues, 'http://localhost:3000/booking')),
  roomApiUrl:   toApiUrl(resolve('ROOM_API_URL',   fileValues, 'http://localhost:3001/room')),
  messageApiUrl:toApiUrl(resolve('MESSAGE_API_URL',fileValues, 'http://localhost:3006/message')),
  username:     process.env.TEST_USERNAME ?? fileValues['TEST_USERNAME'] ?? fileValues['USERNAME'] ?? 'admin',
  password:     resolve('TEST_PASSWORD', fileValues, environment === 'dev' ? 'password' : ''),
} as const;

// Fail fast if secrets are missing for non-dev environments
if (environment !== 'dev' && !env.password) {
  throw new Error(
    `[Config] TEST_PASSWORD is required for "${environment}" but was not provided. ` +
    `Set it via environment variable (e.g., TEST_PASSWORD=... or ${environment.toUpperCase()}_PASSWORD=...).`
  );
}
