export interface Room {
  roomid: number;
  roomName: string;
  type: 'Single' | 'Double' | 'Twin' | 'Family' | 'Suite';
  accessible: boolean;
  image: string;
  description: string;
  features: string[];
  roomPrice: number;
}

export interface RoomsResponse {
  rooms: Room[];
}

export interface BookingDates {
  checkin: string;
  checkout: string;
}

export interface Booking {
  bookingid: number;
  roomid: number;
  firstname: string;
  lastname: string;
  depositpaid: boolean;
  bookingdates: BookingDates;
  email?: string;
  phone?: string;
}

export interface BookingsResponse {
  bookings: Booking[];
}

export interface BookingPayload {
  roomid: number;
  firstname: string;
  lastname: string;
  email: string;
  phone: string;
  depositpaid: boolean;
  bookingdates: BookingDates;
}

export interface CreateBookingResponse {
  bookingid: number;
  booking: Booking;
}

export interface Message {
  id: number;
  name: string;
  email: string;
  phone: string;
  subject: string;
  description: string;
  seen: boolean;
}

export interface MessagesResponse {
  messages: Message[];
}

export interface MessagePayload {
  name: string;
  email: string;
  phone: string;
  subject: string;
  description: string;
}
