import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export type VenueRateRow = {
  id: string;
  venue_id: string;
  match_type: "exact" | "prefix";
  code_key: string;
  amount_php_centavos: number;
  sort_order: number;
};

/**
 * Resolve parking fee in centavos for a venue and parking code (server-side).
 * Uses service role so drivers never need an account.
 */
export async function resolveAmountForVenue(
  venueId: string,
  code: string,
  defaultAmountCentavos: number,
): Promise<number> {
  const normalized = code.trim().toUpperCase();
  if (normalized.length < 4) return 0;

  const supabase = getSupabaseAdmin();
  if (!supabase) return 0;

  const { data: rates, error } = await supabase
    .from("venue_parking_rates")
    .select("match_type, code_key, amount_php_centavos, sort_order")
    .eq("venue_id", venueId)
    .order("sort_order", { ascending: false });

  if (error || !rates?.length) {
    return defaultAmountCentavos > 0 ? defaultAmountCentavos : 0;
  }

  const rows = rates as Pick<
    VenueRateRow,
    "match_type" | "code_key" | "amount_php_centavos" | "sort_order"
  >[];

  for (const r of rows) {
    const key = r.code_key.trim().toUpperCase();
    if (!key) continue;
    if (r.match_type === "exact" && normalized === key) {
      return r.amount_php_centavos;
    }
    if (r.match_type === "prefix" && normalized.startsWith(key)) {
      return r.amount_php_centavos;
    }
  }

  return defaultAmountCentavos > 0 ? defaultAmountCentavos : 0;
}

/** Operator dashboard: RLS restricts to the signed-in owner. */
export async function listVenueRates(
  supabase: SupabaseClient,
  venueId: string,
): Promise<VenueRateRow[]> {
  const { data, error } = await supabase
    .from("venue_parking_rates")
    .select("*")
    .eq("venue_id", venueId)
    .order("sort_order", { ascending: false })
    .order("code_key", { ascending: true });
  if (error || !data) return [];
  return data as VenueRateRow[];
}
