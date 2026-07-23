import { Locator, Page } from '@playwright/test';

export class HomePage {
  readonly page: Page;
  readonly heading: Locator;
  readonly bookNowLink: Locator;
  readonly checkAvailabilityButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: /Welcome to/ });
    this.bookNowLink = page.getByRole('link', { name: 'Book Now' }).first();
    this.checkAvailabilityButton = page.getByRole('button', { name: 'Check Availability' });
  }

  async goto() {
    await this.page.goto('/');
    await this.heading.waitFor();
  }

  async openBookingSection() {
    await this.bookNowLink.click();
  }

  async checkAvailability() {
    await this.checkAvailabilityButton.click();
  }
}
