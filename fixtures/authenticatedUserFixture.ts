import { test as base } from '@playwright/test';
import { AuthApiClient } from '../api-clients/authApiClient.js';
import { env } from '../config/env.js';

export const test = base.extend<{ authToken: string }>({
  authToken: async ({}, use) => {
    const client = new AuthApiClient();
    const response = await client.login(env.username, env.password);

    if (!response.ok()) {
      throw new Error(`Auth setup failed: POST /login → ${response.status()}`);
    }

    const cookie = response.headers()['set-cookie'] ?? '';
    const token = cookie.split(';')[0]?.replace('token=', '') ?? '';

    if (!token) {
      throw new Error('Login succeeded but no token cookie was returned.');
    }

    await use(token);
    await client.dispose();
  },
});

export { expect } from '@playwright/test';
