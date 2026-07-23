import { APIRequestContext } from '@playwright/test';
import { env } from '../config/env.js';
import { Booking, BookingPayload, BookingsResponse, CreateBookingResponse } from '../types/api.js';
import { BaseApiClient } from './baseApiClient.js';

export class BookingApiClient extends BaseApiClient {
  constructor(context?: APIRequestContext) {
    super(env.bookingApiUrl, context);
  }

  getBookings(roomId?: number): Promise<BookingsResponse> {
    return this.get('', roomId !== undefined ? { params: { roomid: String(roomId) } } : undefined);
  }

  getBooking(id: number): Promise<Booking> {
    return this.get(`${id}`);
  }

  createBooking(payload: BookingPayload): Promise<CreateBookingResponse> {
    return this.post('', payload);
  }

  rawCreateBooking(payload: BookingPayload) {
    return this.rawPost('', payload);
  }

  deleteBooking(id: number): Promise<void> {
    return this.del(`${id}`);
  }
}
