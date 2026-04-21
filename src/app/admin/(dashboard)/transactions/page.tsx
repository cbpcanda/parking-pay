import type { Metadata } from "next";
import Link from "next/link";
import { fetchAdminTransactions } from "@/lib/admin-queries";
import { formatPhp } from "@/lib/pricing";
import { createServerSupabase } from "@/lib/supabase/server";
import { listVenuesForUser } from "@/lib/venues";

export const metadata: Metadata = {
  title: "Payments",
};

function formatWhen(iso: string): string {
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

function statusClass(status: string): string {
  switch (status) {
    case "succeeded":
      return "operator-pill operator-pill--ok";
    case "pending":
      return "operator-pill operator-pill--pending";
    case "failed":
      return "operator-pill operator-pill--bad";
    case "cancelled":
      return "operator-pill operator-pill--muted";
    default:
      return "operator-pill";
  }
}

function summarizeMetadata(meta: Record<string, unknown> | null): string {
  if (!meta || typeof meta !== "object") return "—";
  try {
    const s = JSON.stringify(meta);
    return s.length > 96 ? `${s.slice(0, 93)}…` : s;
  } catch {
    return "—";
  }
}

export default async function AdminTransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{
    plate?: string;
    status?: string;
    from?: string;
    to?: string;
    venue?: string;
  }>;
}) {
  const sp = await searchParams;
  let venues: Awaited<ReturnType<typeof listVenuesForUser>> = [];
  let rows: Awaited<ReturnType<typeof fetchAdminTransactions>>["rows"] = [];
  let error: string | null = null;
  let configError: string | null = null;

  try {
    const supabase = await createServerSupabase();
    venues = await listVenuesForUser(supabase);
    const result = await fetchAdminTransactions(supabase, {
      venueId: sp.venue,
      plate: sp.plate,
      status: sp.status,
      from: sp.from,
      to: sp.to,
    });
    rows = result.rows;
    error = result.error;
  } catch {
    configError =
      "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.";
  }

  const qs = new URLSearchParams();
  if (sp.plate?.trim()) qs.set("plate", sp.plate.trim());
  if (sp.status?.trim()) qs.set("status", sp.status.trim());
  if (sp.from?.trim()) qs.set("from", sp.from.trim());
  if (sp.to?.trim()) qs.set("to", sp.to.trim());
  if (sp.venue?.trim()) qs.set("venue", sp.venue.trim());
  const filterQuery = qs.toString();

  return (
    <div>
      <h1 className="page-title">Payments & activity</h1>
      <p className="page-intro">
        Checkout sessions and statuses across all parking locations.
      </p>

      {configError ? (
        <p className="feedback feedback-error" role="alert">
          {configError}
        </p>
      ) : null}

      <section className="card operator-filters">
        <h2 className="section-title">Filters</h2>
        <form className="operator-filter-grid" method="get" action="/admin/transactions">
          <div>
            <label className="field-label" htmlFor="f-venue">
              Location
            </label>
            <select
              id="f-venue"
              name="venue"
              className="field-input"
              defaultValue={sp.venue ?? ""}
            >
              <option value="">All</option>
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="f-plate">
              Plate contains
            </label>
            <input
              id="f-plate"
              name="plate"
              className="field-input"
              type="text"
              defaultValue={sp.plate ?? ""}
              placeholder="e.g. ABC 1234"
              autoComplete="off"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="f-status">
              Status
            </label>
            <select
              id="f-status"
              name="status"
              className="field-input"
              defaultValue={sp.status ?? ""}
            >
              <option value="">All</option>
              <option value="pending">Pending</option>
              <option value="succeeded">Succeeded</option>
              <option value="failed">Failed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="f-from">
              From (date)
            </label>
            <input
              id="f-from"
              name="from"
              className="field-input"
              type="date"
              defaultValue={sp.from ?? ""}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="f-to">
              To (date)
            </label>
            <input
              id="f-to"
              name="to"
              className="field-input"
              type="date"
              defaultValue={sp.to ?? ""}
            />
          </div>
          <div className="operator-filter-actions">
            <button type="submit" className="btn btn-primary">
              Apply
            </button>
            <Link href="/admin/transactions" className="btn btn-ghost">
              Clear
            </Link>
          </div>
        </form>
      </section>

      {error ? (
        <p className="feedback feedback-error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="operator-table-wrap">
        <table className="operator-table">
          <thead>
            <tr>
              <th scope="col">Created</th>
              <th scope="col">Location</th>
              <th scope="col">Plate</th>
              <th scope="col">Code</th>
              <th scope="col">Amount</th>
              <th scope="col">Status</th>
              <th scope="col">Session</th>
              <th scope="col">Note</th>
              <th scope="col">Metadata</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="operator-table-empty">
                  No payments match these filters.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <time dateTime={r.created_at}>{formatWhen(r.created_at)}</time>
                  </td>
                  <td>
                    {r.venues ? (
                      <Link href={`/p/${r.venues.slug}`} className="admin-pay-link">
                        {r.venues.name}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="operator-mono">{r.plate_number}</td>
                  <td className="operator-mono">{r.parking_code}</td>
                  <td>
                    {typeof r.amount_php === "number"
                      ? `${r.amount_php.toFixed(2)} ${r.currency ?? "PHP"}`
                      : formatPhp(r.amount_php_centavos)}
                  </td>
                  <td>
                    <span className={statusClass(r.status)}>{r.status}</span>
                  </td>
                  <td className="operator-session">{r.paymongo_checkout_session_id}</td>
                  <td>{r.status_note?.trim() ? r.status_note : "—"}</td>
                  <td
                    className="operator-meta"
                    title={summarizeMetadata(r.metadata ?? null)}
                  >
                    {summarizeMetadata(r.metadata ?? null)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <p className="fine-print">
        {filterQuery ? (
          <Link href={`/admin/transactions?${filterQuery}`}>
            Bookmark this filtered view
          </Link>
        ) : null}
      </p>
    </div>
  );
}
