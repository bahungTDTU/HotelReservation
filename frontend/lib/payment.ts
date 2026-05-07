export type PaymentGatewayRoom = {
  roomType: string;
  quantity: number;
  maxGuests: number;
  totalPrice: number;
};

export type PaymentGatewaySession = {
  id: string;
  createdAt: string;
  hotelName?: string;
  city?: string;
  bookingIds: number[];
  roomCount: number;
  totalGuestCapacity?: number;
  checkInDate: string;
  checkOutDate: string;
  totalPrice: number;
  status?: string;
  rooms: PaymentGatewayRoom[];
  services: string[];
};

export const PAYMENT_SESSION_STORAGE_PREFIX = "global-hotel-payment-session";

export function buildPaymentSessionKey(sessionId: string) {
  return `${PAYMENT_SESSION_STORAGE_PREFIX}:${sessionId}`;
}
