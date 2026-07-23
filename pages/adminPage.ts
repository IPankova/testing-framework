import { Locator, Page } from '@playwright/test';
import { env } from '../config/env.js';

export class AdminPage {
  readonly page: Page;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly logoutButton: Locator;
  readonly roomNameInput: Locator;
  readonly roomTypeSelect: Locator;
  readonly roomPriceInput: Locator;
  readonly createRoomButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.usernameInput = page.getByPlaceholder('Enter username');
    this.passwordInput = page.locator('#password');
    this.loginButton = page.getByRole('button', { name: 'Login' });
    this.logoutButton = page.getByRole('button', { name: 'Logout' });
    this.roomNameInput = page.locator('#roomName');
    this.roomTypeSelect = page.locator('#type');
    this.roomPriceInput = page.locator('#roomPrice');
    this.createRoomButton = page.locator('#createRoom');
  }

  async goto() {
    await this.page.goto('/admin');
    await this.usernameInput.waitFor({ state: 'visible' });
  }

  async login(username: string, password: string) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
    await this.page.waitForURL(/\/admin\/rooms/);
    await this.logoutButton.waitFor({ state: 'visible' });
  }

  async createRoom(name: string, type: string, price: string) {
    await this.roomNameInput.fill(name);
    await this.roomTypeSelect.selectOption(type);
    await this.roomPriceInput.fill(price);
    await this.createRoomButton.click();
  }

  roomEntry(name: string): Locator {
    return this.page.locator('[data-testid="roomlisting"]').filter({ hasText: name });
  }
}
