import { request } from '@playwright/test';
import { test, expect } from '../../fixtures/authenticatedUserFixture.js';
import { BookingApiClient } from '../../api-clients/bookingApiClient.js';
import { MessageApiClient } from '../../api-clients/messageApiClient.js';
import { env } from '../../config/env.js';

test.describe('API — Negative & edge-case scenarios', () => {
  test('rejects a booking with invalid/empty payload fields (400)', async () => {
    const client = new BookingApiClient();

    try {
      const response = await client.rawCreateBooking({
        roomid: 1,
        firstname: '',
        lastname: '',
        email: 'not-an-email',
        phone: '',
        depositpaid: false,
        bookingdates: { checkin: '', checkout: '' },
      });

      expect(response.status()).toBe(400);
      
      const body = await response.text();
      expect(body).toContain('Lastname should not be blank');
    } finally {
      await client.dispose();
    }
  });

  test('creates and verifies a contact message via the Message API', async ({ authToken }) => {
    const client = new MessageApiClient();

    const response = await client.createMessage({
      name: 'Test User',
      email: 'test@example.com',
      phone: '01234567890',
      subject: 'Automated test inquiry',
      description: 'This is an automated test message created by the QA suite.',
    });

    expect(response.status()).toBe(201);

    const { messageid: id } = await response.json() as { messageid: number };
    const authCtx = await request.newContext({
      baseURL: env.messageApiUrl,
      extraHTTPHeaders: { Cookie: `token=${authToken}` },
    });
    try {
      const authClient = new MessageApiClient(authCtx);
      await authClient.deleteMessage(id);
    } finally {
      await authCtx.dispose();
      await client.dispose();
    }
  });
});
