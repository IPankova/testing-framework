import { test, expect } from '@playwright/test';
import { AuthApiClient } from '../../api-clients/authApiClient.js';
import { env } from '../../config/env.js';

test.describe('Auth API', () => {
  test('returns a token cookie for valid credentials', async () => {
    const client = new AuthApiClient();
    const response = await client.login(env.username, env.password);

    expect(response.status()).toBe(200);
    expect(response.headers()['set-cookie']).toContain('token=');
    await client.dispose();
  });

  test('validates an active token successfully', async () => {
    const client = new AuthApiClient();
    const loginResponse = await client.login(env.username, env.password);
    const cookie = loginResponse.headers()['set-cookie'] ?? '';
    const token = cookie.split(';')[0]?.replace('token=', '') ?? '';

    const validateResponse = await client.validate(token);
    expect(validateResponse.status()).toBe(200);
    await client.dispose();
  });

  test('rejects invalid credentials with 403', async () => {
    const client = new AuthApiClient();

    try {
      const response = await client.login('invalid-user', 'wrong-password');

      expect(response.status()).toBe(403);

      const bodyText = await response.text();
      expect(bodyText).toBe('');

    } finally {
      await client.dispose();
    }
  });

  test('rejects token validation with an invalid token', async () => {
    const client = new AuthApiClient();

    try {
      const response = await client.validate('invalid-token-value');

      expect(response.status()).toBe(403);

      const bodyText = await response.text();
      expect(bodyText).toBe('');
    } finally {
      await client.dispose();
    }
  });
});
