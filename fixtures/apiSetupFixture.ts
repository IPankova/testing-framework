import { request } from '@playwright/test';
import { test as withAuth } from './authenticatedUserFixture.js';
import { RoomApiClient } from '../api-clients/roomApiClient.js';
import { Room } from '../types/api.js';
import { env } from '../config/env.js';
import { randomString } from '../utils/helpers.js';

export const test = withAuth.extend<{ createdRoom: Room }>({
  createdRoom: async ({ authToken }, use) => {
    const ctx = await request.newContext({
      baseURL: env.roomApiUrl,
      extraHTTPHeaders: { Cookie: `token=${authToken}` },
    });

    const client = new RoomApiClient(ctx);

    const room = await client.createRoom({
      roomName: randomString('UI-Room'),
      type: 'Single',
      accessible: false,
      image: 'https://www.mwtestconsultancy.co.uk/img/room2.jpg',
      description: 'Automated test room',
      features: ['WiFi', 'TV'],
      roomPrice: 150,
    });

    await use(room);

    await client.deleteRoom(room.roomid);
    await ctx.dispose();
  },
});

export { expect } from '@playwright/test';
