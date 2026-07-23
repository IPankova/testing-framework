import { APIRequestContext } from '@playwright/test';
import { env } from '../config/env.js';
import { BaseApiClient } from './baseApiClient.js';

export class AuthApiClient extends BaseApiClient {
  constructor(context?: APIRequestContext) {
    super(env.authApiUrl, context);
  }

  login(username: string, password: string) {
    return this.rawPost('login', { username, password });
  }

  validate(token: string) {
    return this.rawPost('validate', { token });
  }

  logout(token: string) {
    return this.rawPost('logout', {}, { headers: { cookie: `token=${token}` } });
  }
}
