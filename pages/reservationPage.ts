import { Locator, Page } from '@playwright/test';

export interface BookingDetails {
  firstname: string;
  lastname: string;
  email: string;
  phone: string;
}

export class ReservationPage {
  readonly page: Page;
  readonly roomHeading: Locator;
  readonly reserveNowButton: Locator;
  readonly priceSummary: Locator;
  readonly firstnameInput: Locator;
  readonly lastnameInput: Locator;
  readonly emailInput: Locator;
  readonly phoneInput: Locator;
  readonly confirmation: Locator;

  constructor(page: Page) {
    this.page = page;
    this.roomHeading = page.getByRole('heading', { level: 1 }).first();
    this.reserveNowButton = page.getByRole('button', { name: 'Reserve Now' });
    this.priceSummary = page.getByText('Price Summary');
    this.firstnameInput = page.getByPlaceholder('Firstname');
    this.lastnameInput = page.getByPlaceholder('Lastname');
    this.emailInput = page.getByPlaceholder('Email');
    this.phoneInput = page.getByPlaceholder('Phone');
    this.confirmation = page.getByText('Booking Confirmed');
  }

  async goto(roomId: number, checkIn: string, checkOut: string) {
    await this.page.goto(`/reservation/${roomId}?checkin=${checkIn}&checkout=${checkOut}`);
    await this.roomHeading.waitFor();
  }

  async reserve() {
    await this.reserveNowButton.click();
  }

  async fillAndSubmitBooking(details: BookingDetails) {
    await this.firstnameInput.fill(details.firstname);
    await this.lastnameInput.fill(details.lastname);
    await this.emailInput.fill(details.email);
    await this.phoneInput.fill(details.phone);
    await this.reserveNowButton.click();
  }
}
