import { APIRequestContext } from '@playwright/test';
import { env } from '../config/env.js';
import { Room, RoomsResponse } from '../types/api.js';
import { BaseApiClient } from './baseApiClient.js';

export class RoomApiClient extends BaseApiClient {
  constructor(context?: APIRequestContext) {
    super(env.roomApiUrl, context);
  }

  getRooms(): Promise<RoomsResponse> {
    return this.get('');
  }

  getRoom(id: number): Promise<Room> {
    return this.get(`${id}`);
  }

  createRoom(payload: Partial<Room>): Promise<Room> {
    return this.post('', payload);
  }

  updateRoom(id: number, payload: Partial<Room>): Promise<Room> {
    return this.put(`${id}`, payload);
  }

  deleteRoom(id: number): Promise<void> {
    return this.del(`${id}`);
  }
}
