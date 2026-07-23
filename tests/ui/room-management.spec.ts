import { request } from '@playwright/test';
import { test, expect } from '../../fixtures/apiSetupFixture.js';
import { AdminPage } from '../../pages/adminPage.js';
import { RoomApiClient } from '../../api-clients/roomApiClient.js';
import { env } from '../../config/env.js';

function getDomain(url: string): string {
  return new URL(url).hostname;
}

test.describe('UI — Room management', () => {
  test('room created via API appears in the admin management panel', async ({ page, createdRoom, authToken }) => {
    await page.context().addCookies([{
      name: 'token',
      value: authToken,
      domain: getDomain(env.baseUrl),
      path: '/',
    }]);

    await page.goto('/admin');

    await expect(page.getByText(createdRoom.roomName)).toBeVisible();
  });

  test('admin can create a new room via the management panel', async ({ page, authToken }) => {
    await page.context().addCookies([{
      name: 'token',
      value: authToken,
      domain: getDomain(env.baseUrl),
      path: '/',
    }]);

    const adminPage = new AdminPage(page);
    await page.goto('/admin');
    await adminPage.logoutButton.waitFor({ state: 'visible' });

    const roomName = `UI-Room-${Date.now()}`;
    await adminPage.createRoom(roomName, 'Single', '100');
    await expect(adminPage.roomEntry(roomName)).toBeVisible();

    // API cleanup of created room
    const authCtx = await request.newContext({
      baseURL: env.roomApiUrl,
      extraHTTPHeaders: { Cookie: `token=${authToken}` },
    });
    try {
      const roomClient = new RoomApiClient(authCtx);
      const { rooms } = await roomClient.getRooms();
      const created = rooms.find(r => r.roomName === roomName);
      if (created) await roomClient.deleteRoom(created.roomid);
    } finally {
      await authCtx.dispose();
    }
  });
});
