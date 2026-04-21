import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export type VenueRow = {
  id: string;
  slug: string;
  name: string;
  default_amount_php_centavos: number;
  created_at: string;
  updated_at: string;
};

export function isValidVenueSlug(slug: string): boolean {
  return /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/.test(slug) && slug.length >= 2;
}

/** Public pay page + quote (service role; bypasses RLS). */
export async function getVenueBySlug(slug: string): Promise<VenueRow | null> {
  const normalized = slug.trim().toLowerCase();
  if (!isValidVenueSlug(normalized)) return null;
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("venues")
    .select("id, slug, name, default_amount_php_centavos, created_at, updated_at")
    .eq("slug", normalized)
    .maybeSingle();
  if (error || !data) return null;
  return data as VenueRow;
}

/** Logged-in operator: list venues they own (RLS). */
export async function listVenuesForUser(
  supabase: SupabaseClient,
): Promise<VenueRow[]> {
  const { data, error } = await supabase
    .from("venues")
    .select("id, slug, name, default_amount_php_centavos, created_at, updated_at")
    .order("name", { ascending: true });
  if (error || !data) return [];
  return data as VenueRow[];
}

/** Single venue for admin edit (RLS must allow this row). */
export async function getVenueByIdForUser(
  supabase: SupabaseClient,
  id: string,
): Promise<VenueRow | null> {
  const { data, error } = await supabase
    .from("venues")
    .select("id, slug, name, default_amount_php_centavos, created_at, updated_at")
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return null;
  return data as VenueRow;
}
