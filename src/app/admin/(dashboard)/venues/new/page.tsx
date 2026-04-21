import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createVenue } from "@/app/admin/venues/actions";

export const metadata: Metadata = {
  title: "New location",
};

async function submitNewVenue(formData: FormData) {
  "use server";
  const { error } = await createVenue(formData);
  if (error) {
    redirect(`/admin/venues/new?e=${encodeURIComponent(error)}`);
  }
  redirect("/admin/venues");
}

export default async function NewVenuePage({
  searchParams,
}: {
  searchParams: Promise<{ e?: string }>;
}) {
  const sp = await searchParams;
  const err = sp.e ? decodeURIComponent(sp.e) : null;

  return (
    <div>
      <h1 className="page-title">New parking location</h1>
      <p className="page-intro">
        The <strong>URL slug</strong> becomes the pay link:{" "}
        <code className="operator-code">/p/your-slug</code>. Use lowercase
        letters, numbers, and hyphens only.
      </p>

      {err ? (
        <p className="feedback feedback-error" role="alert">
          {err}
        </p>
      ) : null}

      <form className="card admin-form" action={submitNewVenue}>
        <div className="admin-form-grid">
          <div>
            <label className="field-label" htmlFor="slug">
              URL slug
            </label>
            <input
              id="slug"
              name="slug"
              className="field-input"
              required
              placeholder="e.g. sm-north-annex"
              pattern="[a-z0-9]([a-z0-9-]*[a-z0-9])?"
              minLength={2}
              maxLength={64}
            />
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
              placeholder="e.g. SM North Annex Parking"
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
              placeholder="50.00"
            />
            <p className="hint field-hint-tight">
              Used when no code-specific rule matches.
            </p>
          </div>
        </div>
        <div className="admin-form-actions">
          <button type="submit" className="btn btn-primary">
            Create location
          </button>
          <Link href="/admin/venues" className="btn btn-ghost">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
