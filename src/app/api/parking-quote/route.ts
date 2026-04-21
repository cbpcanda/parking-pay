import { NextResponse } from "next/server";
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

  const slugRaw =
    typeof body.venueSlug === "string" ? body.venueSlug.trim().toLowerCase() : "";
  const codeRaw = typeof body.code === "string" ? body.code : "";

  if (!isValidVenueSlug(slugRaw)) {
    return NextResponse.json({ error: "Invalid parking location." }, { status: 400 });
  }

  const code = codeRaw.trim().toUpperCase();
  if (code.length < 4) {
    return NextResponse.json({ amountPhpCentavos: 0 });
  }

  const venue = await getVenueBySlug(slugRaw);
  if (!venue) {
    return NextResponse.json({ error: "Parking location not found." }, { status: 404 });
  }

  const amountPhpCentavos = await resolveAmountForVenue(
    venue.id,
    code,
    venue.default_amount_php_centavos,
  );

  return NextResponse.json({
    amountPhpCentavos,
    venueName: venue.name,
  });
}
