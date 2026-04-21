import { NextResponse } from "next/server";
import { getAppUrl } from "@/lib/app-url";
import { isValidPlate, normalizePlate } from "@/lib/plate";
import { createCheckoutSession } from "@/lib/paymongo";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getVenueBySlug, isValidVenueSlug } from "@/lib/venues";
import { resolveAmountForVenue } from "@/lib/venue-pricing";

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const body =
    typeof payload === "object" && payload !== null
      ? (payload as Record<string, unknown>)
      : {};

  const venueSlugRaw =
    typeof body.venueSlug === "string" ? body.venueSlug.trim().toLowerCase() : "";
  const codeRaw = typeof body.code === "string" ? body.code : "";
  const plateRaw = typeof body.plateNumber === "string" ? body.plateNumber : "";

  if (!isValidVenueSlug(venueSlugRaw)) {
    return NextResponse.json(
      { error: "Invalid parking link. Open the pay page from your QR or sign." },
      { status: 400 },
    );
  }

  const venue = await getVenueBySlug(venueSlugRaw);
  if (!venue) {
    return NextResponse.json(
      { error: "This parking location is not available." },
      { status: 404 },
    );
  }

  const plateNumber = normalizePlate(plateRaw);
  const code = codeRaw.trim().toUpperCase();
  const amountPhpCentavos = await resolveAmountForVenue(
    venue.id,
    code,
    venue.default_amount_php_centavos,
  );

  if (!isValidPlate(plateNumber)) {
    return NextResponse.json(
      {
        error:
          "Enter a valid plate: 3 letters and 4 numbers (e.g. ABC 1234 or ABC1234).",
      },
      { status: 400 },
    );
  }

  if (code.length < 4 || amountPhpCentavos <= 0) {
    return NextResponse.json(
      { error: "Enter a valid parking code (at least 4 characters)." },
      { status: 400 },
    );
  }

  if (!process.env.PAYMONGO_SECRET_KEY?.trim()) {
    return NextResponse.json(
      {
        error:
          "Payments are temporarily unavailable. Please try again later or contact the parking operator.",
      },
      { status: 503 },
    );
  }

  const base = getAppUrl();
  const payBase = `${base}/p/${venue.slug}`;

  try {
    const { sessionId, checkoutUrl, paymentMethodTypes } =
      await createCheckoutSession({
        amountPhpCentavos,
        parkingCode: code,
        plateNumber,
        venueName: venue.name,
        successUrl: `${payBase}/success`,
        cancelUrl: payBase,
      });

    const supabase = getSupabaseAdmin();
    if (supabase) {
      const { error: dbError } = await supabase.from("transactions").insert({
        venue_id: venue.id,
        plate_number: plateNumber,
        parking_code: code,
        amount_php_centavos: amountPhpCentavos,
        currency: "PHP",
        paymongo_checkout_session_id: sessionId,
        status: "pending",
        metadata: {
          venue_slug: venue.slug,
          venue_name: venue.name,
          parking_code: code,
          plate_number: plateNumber,
          flow: "checkout",
          paymongo_payment_method_types: paymentMethodTypes,
        },
      });
      if (dbError) {
        console.error("[checkout] supabase insert", dbError);
        return NextResponse.json(
          {
            error:
              "Could not start payment. Please try again or contact support.",
          },
          { status: 502 },
        );
      }
    }

    return NextResponse.json({
      checkoutUrl,
      sessionId,
      amountPhpCentavos,
      code,
      plateNumber,
      venueSlug: venue.slug,
    });
  } catch (e) {
    console.error("[checkout]", e);
    return NextResponse.json(
      { error: "Payment could not be started. Try again or contact the operator." },
      { status: 502 },
    );
  }
}
