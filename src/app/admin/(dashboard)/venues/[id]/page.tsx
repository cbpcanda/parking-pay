import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  addVenueRate,
  deleteVenueRate,
  updateVenue,
} from "@/app/admin/venues/actions";
import { centavosToPesosInput, formatPhp } from "@/lib/pricing";
import { getAppUrl } from "@/lib/app-url";
import { createServerSupabase } from "@/lib/supabase/server";
import { listVenueRates } from "@/lib/venue-pricing";
import { getVenueByIdForUser } from "@/lib/venues";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  try {
    const supabase = await createServerSupabase();
    const venue = await getVenueByIdForUser(supabase, id);
    return { title: venue ? venue.name : "Location" };
  } catch {
    return { title: "Location" };
  }
}

async function submitUpdateVenue(venueId: string, formData: FormData) {
  "use server";
  const { error } = await updateVenue(venueId, formData);
  if (error) {
    redirect(`/admin/venues/${venueId}?e=${encodeURIComponent(error)}`);
  }
  redirect(`/admin/venues/${venueId}`);
}

async function submitAddRate(venueId: string, formData: FormData) {
  "use server";
  const { error } = await addVenueRate(venueId, formData);
  if (error) {
    redirect(`/admin/venues/${venueId}?e=${encodeURIComponent(error)}`);
  }
  redirect(`/admin/venues/${venueId}`);
}

async function removeRate(rateId: string, venueId: string, _formData: FormData) {
  "use server";
  void _formData;
  await deleteVenueRate(rateId, venueId);
  redirect(`/admin/venues/${venueId}`);
}

export default async function EditVenuePage({
  params,
  searchParams,
}: Props & { searchParams: Promise<{ e?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;

  let supabase;
  try {
    supabase = await createServerSupabase();
  } catch {
    return (
      <p className="feedback feedback-error">
        Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.
      </p>
    );
  }

  const venue = await getVenueByIdForUser(supabase, id);
  if (!venue) notFound();

  const rates = await listVenueRates(supabase, venue.id);
  const err = sp.e ? decodeURIComponent(sp.e) : null;
  const base = getAppUrl();
  const payUrl = `${base}/p/${venue.slug}`;

  return (
    <div>
      <p className="admin-back">
        <Link href="/admin/venues">← All locations</Link>
      </p>
      <h1 className="page-title">{venue.name}</h1>
      <p className="page-intro">
        Public pay link:{" "}
        <a href={payUrl} className="admin-pay-link">
          {payUrl}
        </a>
      </p>

      {err ? (
        <p className="feedback feedback-error" role="alert">
          {err}
        </p>
      ) : null}

      <section className="card admin-form admin-card-spaced">
        <h2 className="section-title">Details & default fee</h2>
        <form action={submitUpdateVenue.bind(null, venue.id)}>
          <div className="admin-form-grid">
            <div>
              <label className="field-label">URL slug</label>
              <input
                className="field-input"
                value={venue.slug}
                readOnly
                aria-readonly="true"
              />
              <p className="hint field-hint-tight">Slug cannot be changed.</p>
            </div>
            <div>
              <label className="field-label" htmlFor="name">
                Display name
              </label>
              <input
                id="name"
                name="name"
                className="field-input"
                required
                defaultValue={venue.name}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="default_amount_pesos">
                Default parking fee (PHP)
              </label>
              <input
                id="default_amount_pesos"
                name="default_amount_pesos"
                className="field-input"
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                required
                defaultValue={centavosToPesosInput(
                  venue.default_amount_php_centavos,
                )}
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary">
            Save changes
          </button>
        </form>
      </section>

      <section className="card admin-form">
        <h2 className="section-title">Code rules (optional)</h2>
        <p className="page-intro" style={{ marginBottom: "1rem" }}>
          Override the default fee for certain codes. <strong>Prefix</strong>{" "}
          matches the start of the driver&apos;s code (e.g. zone{" "}
          <code className="operator-code">A1</code>). Higher{" "}
          <strong>priority</strong> is checked first.
        </p>

        {rates.length > 0 ? (
          <ul className="admin-rates-list">
            {rates.map((r) => (
              <li key={r.id} className="admin-rate-row">
                <span>
                  <strong>{r.match_type}</strong> · {r.code_key} ·{" "}
                  {formatPhp(r.amount_php_centavos)}
                  <span className="admin-muted"> (priority {r.sort_order})</span>
                </span>
                <form action={removeRate.bind(null, r.id, venue.id)}>
                  <button type="submit" className="btn-text admin-danger">
                    Remove
                  </button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">No rules — everyone pays the default fee.</p>
        )}

        <h3 className="admin-subtitle">Add rule</h3>
        <form
          className="admin-form-grid"
          action={submitAddRate.bind(null, venue.id)}
        >
          <div>
            <label className="field-label" htmlFor="match_type">
              Match
            </label>
            <select
              id="match_type"
              name="match_type"
              className="field-input"
              defaultValue="prefix"
            >
              <option value="prefix">Prefix</option>
              <option value="exact">Exact code</option>
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="code_key">
              Code / prefix
            </label>
            <input
              id="code_key"
              name="code_key"
              className="field-input"
              required
              placeholder="e.g. VIP or A1"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="amount_pesos">
              Fee (PHP)
            </label>
            <input
              id="amount_pesos"
              name="amount_pesos"
              className="field-input"
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              required
            />
          </div>
          <div>
            <label className="field-label" htmlFor="sort_order">
              Priority
            </label>
            <input
              id="sort_order"
              name="sort_order"
              className="field-input"
              type="number"
              defaultValue="10"
            />
            <p className="hint field-hint-tight">Higher = checked first.</p>
          </div>
          <div className="admin-form-actions">
            <button type="submit" className="btn btn-primary">
              Add rule
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
