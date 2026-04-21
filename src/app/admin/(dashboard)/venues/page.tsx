import type { Metadata } from "next";
import Link from "next/link";
import { centavosToPesosInput, formatPhp } from "@/lib/pricing";
import { createServerSupabase } from "@/lib/supabase/server";
import { listVenuesForUser } from "@/lib/venues";

export const metadata: Metadata = {
  title: "Parking locations",
};

export default async function AdminVenuesPage() {
  let venues: Awaited<ReturnType<typeof listVenuesForUser>> = [];
  let configError: string | null = null;

  try {
    const supabase = await createServerSupabase();
    venues = await listVenuesForUser(supabase);
  } catch {
    configError =
      "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.";
  }

  return (
    <div>
      <div className="admin-page-head">
        <h1 className="page-title">Parking locations</h1>
        <Link href="/admin/venues/new" className="btn btn-primary">
          Add location
        </Link>
      </div>
      <p className="page-intro">
        Set the default fee and optional code rules. Drivers pay at{" "}
        <strong>/p/…</strong> for each location.
      </p>

      {configError ? (
        <p className="feedback feedback-error" role="alert">
          {configError}
        </p>
      ) : null}

      {venues.length === 0 ? (
        <p className="empty">
          <Link href="/admin/venues/new">Create your first location</Link>.
        </p>
      ) : (
        <ul className="admin-table-list">
          {venues.map((v) => (
            <li key={v.id} className="admin-table-row">
              <div>
                <Link href={`/admin/venues/${v.id}`} className="admin-venue-link">
                  <span className="admin-venue-name">{v.name}</span>
                </Link>
                <div className="admin-venue-slug">/p/{v.slug}</div>
              </div>
              <div className="admin-venue-meta">
                Default {formatPhp(v.default_amount_php_centavos)}
                <span className="admin-muted">
                  {" "}
                  ({centavosToPesosInput(v.default_amount_php_centavos)} PHP)
                </span>
              </div>
              <Link href={`/admin/venues/${v.id}`} className="btn btn-ghost">
                Edit
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
