import { expect, request } from '@playwright/test';
import { BookingApiClient } from '../api-clients/bookingApiClient.js';
import { BookingPayload, CreateBookingResponse } from '../types/api.js';
import { futureDate, randomString } from '../utils/helpers.js';
import { env } from '../config/env.js';
import { AuthApiClient } from '../api-clients/authApiClient.js';
import { roomDataTest } from './roomDataFixture.js';

export const bookingDataTest = roomDataTest.extend<{
  bookingApiClient: BookingApiClient;
  bookingPayload: BookingPayload;
  createdBooking: CreateBookingResponse;
}>({
  bookingApiClient: async ({}, use) => {
    const client = new BookingApiClient();
    await use(client);
    await client.dispose();
  },

  bookingPayload: async ({ roomId }, use) => {
    const dayOffset = 30 + Math.floor(Math.random() * 300);
    await use({
      roomid: roomId,
      firstname: randomString('Auto'),
      lastname: 'Tester',
      email: `auto-${randomString()}@example.com`,
      phone: '01234567890123',
      depositpaid: false,
      bookingdates: {
        checkin: futureDate(dayOffset),
        checkout: futureDate(dayOffset + 2),
      },
    });
  },

  createdBooking: async ({ bookingApiClient, bookingPayload }, use) => {
    const result = await bookingApiClient.createBooking(bookingPayload);
    await use(result);
    const authClient = new AuthApiClient();
    const loginResponse = await authClient.login(env.username, env.password);
    const cookie = loginResponse.headers()['set-cookie'] ?? '';
    const token = cookie.split(';')[0]?.replace('token=', '') ?? '';
    const authCtx = await request.newContext({
      baseURL: env.bookingApiUrl,
      extraHTTPHeaders: { Cookie: `token=${token}` },
    });
    const authBookingClient = new BookingApiClient(authCtx);
    await authBookingClient.deleteBooking(result.bookingid);
    await authCtx.dispose();
    await authClient.dispose();
  },
});

export { expect };
