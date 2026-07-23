import { request } from '@playwright/test';
import { test, expect } from '../../fixtures/authenticatedUserFixture.js';
import { AdminPage } from '../../pages/adminPage.js';
import { HomePage } from '../../pages/homePage.js';
import { ReservationPage } from '../../pages/reservationPage.js';
import { BookingApiClient } from '../../api-clients/bookingApiClient.js';
import { env } from '../../config/env.js';

test.describe('UI — Booking flow', () => {
  test('home page loads with the welcome heading', async ({ page }) => {
    const homePage = new HomePage(page);
    await homePage.goto();

    await expect(homePage.heading).toBeVisible();
  });

  test('reservation page displays room details and price summary', async ({ page }) => {
    const reservationPage = new ReservationPage(page);
    await reservationPage.goto(1, '2026-08-01', '2026-08-03');

    await expect(reservationPage.roomHeading).toBeVisible();
    await expect(reservationPage.priceSummary).toBeVisible();
  });

  test('visitor can submit a room booking end-to-end', async ({ page, authToken }) => {
    // snapshot existing booking IDs for room 1 before the UI action
    const authContext = await request.newContext({
      baseURL: env.bookingApiUrl,
      extraHTTPHeaders: { Cookie: `token=${authToken}` },
    });
    const bookingClient = new BookingApiClient(authContext);
    const { bookings: before } = await bookingClient.getBookings(1);
    const existingIds = new Set(before.map(b => b.bookingid));

    const reservationPage = new ReservationPage(page);
    await reservationPage.goto(1, '2027-06-01', '2027-06-03');
    await reservationPage.reserve();
    await reservationPage.fillAndSubmitBooking({
      firstname: 'Jane',
      lastname: 'Doe',
      email: 'jane.doe@example.com',
      phone: '01234567890',
    });
    await expect(reservationPage.confirmation).toBeVisible();

    try {
      const { bookings: after } = await bookingClient.getBookings(1);
      const created = after.find(b => !existingIds.has(b.bookingid));
      if (created) await bookingClient.deleteBooking(created.bookingid);
    } finally {
      await authContext.dispose();
    }
  });

  test('admin can log in and reach the management panel', async ({ page }) => {
    const adminPage = new AdminPage(page);
    await adminPage.goto();
    await adminPage.login(env.username, env.password);

    await expect(adminPage.logoutButton).toBeVisible();
    await expect(page).toHaveURL(/admin/);

    await expect(adminPage.roomNameInput).toBeVisible();
    await expect(adminPage.roomTypeSelect).toBeVisible();
    await expect(adminPage.roomPriceInput).toBeVisible();
    await expect(adminPage.createRoomButton).toBeVisible();

    await expect(adminPage.createRoomButton).toBeEnabled();
    expect(true).toBe(false); 
  });
});
