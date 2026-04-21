import type { SupabaseClient } from "@supabase/supabase-js";

export type AdminTransactionRow = {
  id: string;
  venue_id: string | null;
  plate_number: string;
  parking_code: string;
  amount_php_centavos: number;
  amount_php: number | null;
  currency: string | null;
  paymongo_checkout_session_id: string;
  status: string;
  status_note: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  failed_at: string | null;
  cancelled_at: string | null;
  venues: { name: string; slug: string } | null;
};

const STATUSES = ["pending", "succeeded", "failed", "cancelled"] as const;

export async function fetchAdminTransactions(
  supabase: SupabaseClient,
  filters: {
    venueId?: string;
    plate?: string;
    status?: string;
    from?: string;
    to?: string;
  },
): Promise<{ rows: AdminTransactionRow[]; error: string | null }> {
  let q = supabase
    .from("transactions")
    .select(
      `
      *,
      venues ( name, slug )
    `,
    )
    .order("created_at", { ascending: false })
    .limit(300);

  if (filters.venueId?.trim()) {
    q = q.eq("venue_id", filters.venueId.trim());
  }

  const plate = filters.plate?.trim();
  if (plate) {
    const safe = plate.replace(/[%_\\]/g, "");
    if (safe) q = q.ilike("plate_number", `%${safe}%`);
  }

  const status = filters.status?.trim().toLowerCase();
  if (status && (STATUSES as readonly string[]).includes(status)) {
    q = q.eq("status", status);
  }

  const from = filters.from?.trim();
  if (from) q = q.gte("created_at", `${from}T00:00:00.000Z`);

  const to = filters.to?.trim();
  if (to) q = q.lte("created_at", `${to}T23:59:59.999Z`);

  const { data, error } = await q;
  if (error) {
    return { rows: [], error: error.message };
  }
  return { rows: (data ?? []) as AdminTransactionRow[], error: null };
}
