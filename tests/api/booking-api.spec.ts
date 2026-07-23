import { bookingDataTest, expect } from '../../fixtures/bookingDataFixture.js';

bookingDataTest.describe('Booking API', () => {
  bookingDataTest('creates a booking with correct details and dates', async ({ createdBooking, bookingPayload }) => {
    expect(createdBooking.bookingid).toBeGreaterThan(0);
    expect(createdBooking.booking.firstname).toBe(bookingPayload.firstname);
    expect(createdBooking.booking.roomid).toBe(bookingPayload.roomid);

    expect(createdBooking.booking.bookingdates.checkin).toBe(bookingPayload.bookingdates.checkin);
    expect(createdBooking.booking.bookingdates.checkout).toBe(bookingPayload.bookingdates.checkout);
  });
});
