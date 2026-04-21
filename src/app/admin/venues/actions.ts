"use server";

import { revalidatePath } from "next/cache";
import { pesosToCentavos } from "@/lib/pricing";
import { createServerSupabase } from "@/lib/supabase/server";
import { isValidVenueSlug } from "@/lib/venues";

function parsePesos(formData: FormData, key: string): number {
  const raw = String(formData.get(key) ?? "").trim();
  const n = parseFloat(raw.replace(/,/g, ""));
  return pesosToCentavos(Number.isFinite(n) ? n : 0);
}

export async function createVenue(formData: FormData): Promise<{ error?: string }> {
  const slug = String(formData.get("slug") ?? "").trim().toLowerCase();
  const name = String(formData.get("name") ?? "").trim();
  const defaultC = parsePesos(formData, "default_amount_pesos");

  if (!isValidVenueSlug(slug)) {
    return {
      error:
        "Slug must be 2–64 chars: lowercase letters, numbers, hyphens (no leading/trailing hyphen).",
    };
  }
  if (name.length < 2) {
    return { error: "Enter a location name." };
  }
  if (defaultC <= 0) {
    return { error: "Default amount must be greater than zero." };
  }

  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "You must be signed in." };

    const { error } = await supabase.from("venues").insert({
      slug,
      name,
      default_amount_php_centavos: defaultC,
      owner_id: user.id,
    });

    if (error) {
      if (error.code === "23505")
        return { error: "That URL slug is already in use." };
      return { error: error.message };
    }

    revalidatePath("/admin");
    revalidatePath("/admin/venues");
    revalidatePath("/onboarding");
    return {};
  } catch (e) {
    console.error(e);
    return { error: "Server configuration error. Check Supabase keys." };
  }
}

export async function updateVenue(
  venueId: string,
  formData: FormData,
): Promise<{ error?: string }> {
  const name = String(formData.get("name") ?? "").trim();
  const defaultC = parsePesos(formData, "default_amount_pesos");

  if (name.length < 2) {
    return { error: "Enter a location name." };
  }
  if (defaultC <= 0) {
    return { error: "Default amount must be greater than zero." };
  }

  try {
    const supabase = await createServerSupabase();
    const { error } = await supabase
      .from("venues")
      .update({
        name,
        default_amount_php_centavos: defaultC,
        updated_at: new Date().toISOString(),
      })
      .eq("id", venueId);

    if (error) return { error: error.message };

    revalidatePath("/admin");
    revalidatePath("/admin/venues");
    revalidatePath(`/admin/venues/${venueId}`);
    return {};
  } catch (e) {
    console.error(e);
    return { error: "Server configuration error." };
  }
}

export async function addVenueRate(
  venueId: string,
  formData: FormData,
): Promise<{ error?: string }> {
  const matchType = String(formData.get("match_type") ?? "");
  const codeKey = String(formData.get("code_key") ?? "").trim().toUpperCase();
  const amountC = parsePesos(formData, "amount_pesos");
  const sortOrder = parseInt(String(formData.get("sort_order") ?? "0"), 10) || 0;

  if (matchType !== "exact" && matchType !== "prefix") {
    return { error: "Invalid match type." };
  }
  if (codeKey.length < 1) {
    return { error: "Enter a code or prefix." };
  }
  if (amountC <= 0) {
    return { error: "Amount must be greater than zero." };
  }

  try {
    const supabase = await createServerSupabase();
    const { error } = await supabase.from("venue_parking_rates").insert({
      venue_id: venueId,
      match_type: matchType,
      code_key: codeKey,
      amount_php_centavos: amountC,
      sort_order: sortOrder,
    });

    if (error) {
      if (error.code === "23505")
        return { error: "That rule already exists for this location." };
      return { error: error.message };
    }

    revalidatePath(`/admin/venues/${venueId}`);
    return {};
  } catch (e) {
    console.error(e);
    return { error: "Server configuration error." };
  }
}

export async function deleteVenueRate(rateId: string, venueId: string): Promise<void> {
  try {
    const supabase = await createServerSupabase();
    await supabase.from("venue_parking_rates").delete().eq("id", rateId);
    revalidatePath(`/admin/venues/${venueId}`);
  } catch (e) {
    console.error(e);
  }
}
