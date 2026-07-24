import { test as base, expect } from '@playwright/test';
import { RoomApiClient } from '../api-clients/roomApiClient.js';

export const roomDataTest = base.extend<{ roomApiClient: RoomApiClient; roomId: number }>({
  roomApiClient: async ({}, use) => {
    const client = new RoomApiClient();
    await use(client);
    await client.dispose();
  },

  roomId: async ({ roomApiClient }, use) => {
    const { rooms } = await roomApiClient.getRooms();
    if (!rooms?.length) throw new Error('roomId fixture: no rooms found — ensure at least one room exists before running room-dependent tests.');
    await use(rooms[0].roomid);
  },
});

export { expect };
