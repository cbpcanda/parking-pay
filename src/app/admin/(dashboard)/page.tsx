import type { Metadata } from "next";
import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";
import { listVenuesForUser } from "@/lib/venues";

export const metadata: Metadata = {
  title: "Overview",
};

export default async function AdminHomePage() {
  let venues: Awaited<ReturnType<typeof listVenuesForUser>> = [];
  let configError: string | null = null;

  try {
    const supabase = await createServerSupabase();
    venues = await listVenuesForUser(supabase);
  } catch {
    configError =
      "Supabase URL or anon key is missing. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.";
  }

  return (
    <div>
      <h1 className="page-title">Overview</h1>
      <p className="page-intro">
        Each parking location has its own pay link. Share{" "}
        <strong className="landing-kicker">/p/your-slug</strong> on signs or
        QR codes.
      </p>

      {configError ? (
        <p className="feedback feedback-error" role="alert">
          {configError}
        </p>
      ) : null}

      <section className="card admin-card-spaced">
        <h2 className="section-title">Parking locations</h2>
        {venues.length === 0 ? (
          <p className="empty">
            No locations yet.{" "}
            <Link href="/admin/venues/new">Create the first one</Link>.
          </p>
        ) : (
          <ul className="admin-venue-list">
            {venues.map((v) => (
              <li key={v.id}>
                <Link href={`/admin/venues/${v.id}`} className="admin-venue-link">
                  <span className="admin-venue-name">{v.name}</span>
                  <span className="admin-venue-slug">/p/{v.slug}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link href="/admin/venues/new" className="btn btn-primary">
          Add location
        </Link>
      </section>

      <section className="card">
        <h2 className="section-title">Payments</h2>
        <p className="page-intro" style={{ marginBottom: "1rem" }}>
          View all checkout activity and filter by location, plate, status, or
          date.
        </p>
        <Link href="/admin/transactions" className="btn btn-ghost">
          Open payments
        </Link>
      </section>
    </div>
  );
}
