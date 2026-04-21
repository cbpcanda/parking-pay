const PAYMONGO_API = "https://api.paymongo.com/v1/checkout_sessions";
const PAYMONGO_CAPABILITIES =
  "https://api.paymongo.com/v1/merchants/capabilities/payment_methods";

/** Slugs accepted by Create Checkout Session (see PayMongo API reference). */
const CHECKOUT_PAYMENT_METHOD_SLUGS = new Set([
  "billease",
  "brankas_bdo",
  "brankas_landbank",
  "brankas_metrobank",
  "card",
  "dob",
  "dob_ubp",
  "gcash",
  "grab_pay",
  "paymaya",
  "qrph",
  "shopee_pay",
]);

type CreateCheckoutInput = {
  amountPhpCentavos: number;
  parkingCode: string;
  plateNumber: string;
  venueName: string;
  successUrl: string;
  cancelUrl: string;
};

function basicAuthHeader(secretKey: string): string {
  const token = Buffer.from(`${secretKey}:`, "utf8").toString("base64");
  return `Basic ${token}`;
}

function uniqueOrdered(slugs: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const s of slugs) {
    if (!CHECKOUT_PAYMENT_METHOD_SLUGS.has(s)) continue;
    if (seen.has(s)) continue;
    seen.add(s);
    out.push(s);
  }
  return out;
}

/**
 * Parse GET /v1/merchants/capabilities/payment_methods (JSON:API-style).
 * Shape varies; we collect any string that matches checkout slugs.
 */
function parseCapabilitiesPayload(json: unknown): string[] {
  const found: string[] = [];
  if (!json || typeof json !== "object") return found;

  const root = json as Record<string, unknown>;
  let items: unknown[] = [];
  if (Array.isArray(root.data)) {
    items = root.data;
  } else if (root.data && typeof root.data === "object") {
    items = [root.data];
  } else if (Array.isArray(root.payment_methods)) {
    items = root.payment_methods;
  }

  const considerString = (s: string) => {
    if (CHECKOUT_PAYMENT_METHOD_SLUGS.has(s)) found.push(s);
  };

  const walkAttributes = (attrs: Record<string, unknown>) => {
    const typeVal = attrs.type;
    if (typeof typeVal === "string") considerString(typeVal);
    const pm = attrs.payment_method;
    if (typeof pm === "string") considerString(pm);
    const slug = attrs.slug;
    if (typeof slug === "string") considerString(slug);
    const list = attrs.payment_methods ?? attrs.enabled ?? attrs.methods;
    if (Array.isArray(list)) {
      for (const x of list) {
        if (typeof x === "string") considerString(x);
        else if (x && typeof x === "object" && "type" in x && typeof (x as { type: unknown }).type === "string") {
          considerString((x as { type: string }).type);
        }
      }
    }
  };

  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    const o = item as Record<string, unknown>;
    if (typeof o.id === "string") considerString(o.id);
    const attrs = o.attributes;
    if (attrs && typeof attrs === "object") {
      walkAttributes(attrs as Record<string, unknown>);
    }
  }

  return uniqueOrdered(found);
}

let capabilitiesCache: {
  keyPrefix: string;
  at: number;
  types: string[];
} | null = null;

const CAPABILITIES_TTL_MS = 5 * 60 * 1000;

async function fetchMerchantCheckoutPaymentMethods(
  secret: string,
): Promise<string[]> {
  const prefix = secret.slice(0, 16);
  const now = Date.now();
  if (
    capabilitiesCache &&
    capabilitiesCache.keyPrefix === prefix &&
    now - capabilitiesCache.at < CAPABILITIES_TTL_MS
  ) {
    return capabilitiesCache.types;
  }

  const res = await fetch(PAYMONGO_CAPABILITIES, {
    headers: {
      Accept: "application/json",
      Authorization: basicAuthHeader(secret),
    },
  });

  const json = (await res.json()) as unknown;
  if (!res.ok) {
    console.error(
      "[paymongo] capabilities/payment_methods",
      res.status,
      JSON.stringify(json).slice(0, 500),
    );
    return [];
  }

  const types = parseCapabilitiesPayload(json);
  if (types.length === 0) {
    console.warn(
      "[paymongo] capabilities/payment_methods returned no recognized slugs; using defaults. Set PAYMONGO_PAYMENT_METHOD_TYPES if needed. Sample:",
      JSON.stringify(json).slice(0, 600),
    );
  } else {
    capabilitiesCache = { keyPrefix: prefix, at: now, types };
  }
  return types;
}

/**
 * Resolves payment_method_types for checkout_sessions.
 * 1. PAYMONGO_PAYMENT_METHOD_TYPES (comma-separated) if set — manual override.
 * 2. Else GET merchant capabilities — matches what you enabled in the PayMongo dashboard.
 * 3. Else conservative default for PH.
 */
export async function resolveCheckoutPaymentMethodTypes(
  secret: string,
): Promise<string[]> {
  const raw = process.env.PAYMONGO_PAYMENT_METHOD_TYPES?.trim();
  if (raw) {
    const manual = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const cleaned = uniqueOrdered(manual);
    if (cleaned.length > 0) return cleaned;
  }

  const fromApi = await fetchMerchantCheckoutPaymentMethods(secret);
  if (fromApi.length > 0) return fromApi;

  return ["card", "gcash", "grab_pay", "paymaya"];
}

export type CheckoutSessionResult = {
  sessionId: string;
  checkoutUrl: string;
  /** Channels sent to PayMongo for this session (for Supabase / support). */
  paymentMethodTypes: string[];
};

export async function createCheckoutSession(
  input: CreateCheckoutInput,
): Promise<CheckoutSessionResult> {
  const secret = process.env.PAYMONGO_SECRET_KEY?.trim();
  if (!secret) {
    throw new Error("Missing PAYMONGO_SECRET_KEY");
  }

  const paymentMethodTypes = await resolveCheckoutPaymentMethodTypes(secret);

  const body = {
    data: {
      attributes: {
        send_email_receipt: false,
        show_description: true,
        show_line_items: true,
        description: `${input.venueName} — ${input.plateNumber} / ${input.parkingCode}`,
        line_items: [
          {
            currency: "PHP",
            amount: input.amountPhpCentavos,
            name: `Parking — ${input.parkingCode}`,
            quantity: 1,
            description: `${input.venueName} · plate ${input.plateNumber} · ${input.parkingCode}`,
          },
        ],
        payment_method_types: paymentMethodTypes,
        success_url: input.successUrl,
        cancel_url: input.cancelUrl,
        metadata: {
          parking_code: input.parkingCode,
          plate_number: input.plateNumber,
          venue_name: input.venueName,
        },
      },
    },
  };

  const res = await fetch(PAYMONGO_API, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: basicAuthHeader(secret),
    },
    body: JSON.stringify(body),
  });

  const json = (await res.json()) as unknown;

  if (!res.ok) {
    const detail =
      typeof json === "object" &&
      json !== null &&
      "errors" in json &&
      Array.isArray((json as { errors: unknown }).errors)
        ? JSON.stringify((json as { errors: unknown[] }).errors)
        : JSON.stringify(json);
    throw new Error(`PayMongo checkout_sessions failed (${res.status}): ${detail}`);
  }

  const data = json as {
    data?: {
      id?: string;
      attributes?: { checkout_url?: string };
    };
  };
  const sessionId = data.data?.id;
  const checkoutUrl = data.data?.attributes?.checkout_url;
  if (!sessionId || !checkoutUrl) {
    throw new Error("PayMongo response missing checkout_url or id");
  }

  return { sessionId, checkoutUrl, paymentMethodTypes };
}
