export type StoredPayment = {
  id: string;
  plateNumber?: string;
  code: string;
  amountPhpCentavos: number;
  paidAt: string;
  paymongoCheckoutSessionId?: string;
  /** Parking location slug when paid via /p/{slug}. */
  venueSlug?: string;
  venueName?: string;
};
