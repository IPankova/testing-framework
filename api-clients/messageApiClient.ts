import { APIRequestContext } from '@playwright/test';
import { env } from '../config/env.js';
import { Message, MessagePayload, MessagesResponse } from '../types/api.js';
import { BaseApiClient } from './baseApiClient.js';

export class MessageApiClient extends BaseApiClient {
  constructor(context?: APIRequestContext) {
    super(env.messageApiUrl, context);
  }

  async getMessages(): Promise<MessagesResponse> {
    return this.get('');
  }

  async createMessage(payload: MessagePayload) {
    return this.rawPost('', payload);
  }

  async markAsRead(id: number): Promise<Message> {
    return this.put(`${id}`, { seen: true });
  }

  async deleteMessage(id: number): Promise<void> {
    return this.del(`${id}`);
  }
}
