import type { StoredPayment } from "@/lib/payment-types";

export const STORAGE_KEY = "parqpay_payments_php_v1";
export const PENDING_SESSION_KEY = "parqpay_pending_checkout_v1";

function isStoredPayment(x: unknown): x is StoredPayment {
  if (x === null || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  return (
    typeof o.id === "string" &&
    typeof o.code === "string" &&
    typeof o.amountPhpCentavos === "number" &&
    typeof o.paidAt === "string"
  );
}

function readAll(): StoredPayment[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isStoredPayment);
  } catch {
    return [];
  }
}

export function getPayments(): StoredPayment[] {
  return readAll().sort(
    (a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime(),
  );
}

export function addPayment(payment: StoredPayment): void {
  const next = [payment, ...readAll()];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

export type PendingCheckout = {
  sessionId: string;
  plateNumber: string;
  code: string;
  amountPhpCentavos: number;
  venueSlug: string;
  venueName: string;
};
