"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import {
  completeOnboarding,
  createFirstVenueOnboarding,
  updateOnboardingProfile,
} from "@/app/onboarding/actions";

type Step = 1 | 2 | 3;

const steps: { n: Step; label: string }[] = [
  { n: 1, label: "You" },
  { n: 2, label: "First location" },
  { n: 3, label: "Finish" },
];

export function OnboardingWizard({
  initialName,
  initialOrg,
}: {
  initialName: string;
  initialOrg: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onProfileSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const fd = new FormData(e.currentTarget);
    const r = await updateOnboardingProfile(fd);
    setPending(false);
    if (r.error) {
      setError(r.error);
      return;
    }
    setStep(2);
    router.refresh();
  }

  async function onVenueSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const fd = new FormData(e.currentTarget);
    const r = await createFirstVenueOnboarding(fd);
    setPending(false);
    if (r.error) {
      setError(r.error);
      return;
    }
    setStep(3);
    router.refresh();
  }

  async function onFinish() {
    setError(null);
    setPending(true);
    const r = await completeOnboarding();
    if (r.error) {
      setError(r.error);
      setPending(false);
    }
  }

  return (
    <div className="onboarding">
      <ol className="onboarding-steps" aria-label="Onboarding progress">
        {steps.map((s) => (
          <li
            key={s.n}
            className={
              s.n === step
                ? "onboarding-step onboarding-step--active"
                : s.n < step
                  ? "onboarding-step onboarding-step--done"
                  : "onboarding-step"
            }
          >
            <span className="onboarding-step-num">{s.n}</span>
            {s.label}
          </li>
        ))}
      </ol>

      {error ? (
        <p className="feedback feedback-error" role="alert">
          {error}
        </p>
      ) : null}

      {step === 1 ? (
        <section className="card onboarding-panel">
          <h2 className="section-title">Tell us about you</h2>
          <p className="page-intro">
            We&apos;ll use this on receipts and in your dashboard. You can change
            it later.
          </p>
          <form onSubmit={onProfileSubmit} className="admin-form-grid">
            <div>
              <label className="field-label" htmlFor="ob-name">
                Your name
              </label>
              <input
                id="ob-name"
                name="full_name"
                className="field-input"
                required
                minLength={2}
                defaultValue={initialName}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="ob-org">
                Organization or property
              </label>
              <input
                id="ob-org"
                name="organization_name"
                className="field-input"
                required
                minLength={2}
                placeholder="e.g. Riverside Mall Corp."
                defaultValue={initialOrg}
              />
            </div>
            <div className="admin-form-actions">
              <button type="submit" className="btn btn-primary" disabled={pending}>
                Continue
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {step === 2 ? (
        <section className="card onboarding-panel">
          <h2 className="section-title">Your first parking location</h2>
          <p className="page-intro">
            This creates your public pay link{" "}
            <strong className="landing-kicker">/p/your-slug</strong>. You can add
            more locations anytime in the dashboard.
          </p>
          <form onSubmit={onVenueSubmit} className="admin-form-grid">
            <div>
              <label className="field-label" htmlFor="ob-slug">
                URL slug
              </label>
              <input
                id="ob-slug"
                name="slug"
                className="field-input"
                required
                placeholder="e.g. riverside-main"
                pattern="[a-z0-9]([a-z0-9-]*[a-z0-9])?"
                minLength={2}
                maxLength={64}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="ob-vname">
                Location display name
              </label>
              <input
                id="ob-vname"
                name="name"
                className="field-input"
                required
                placeholder="e.g. Riverside Mall — Main Garage"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="ob-amt">
                Default parking fee (PHP)
              </label>
              <input
                id="ob-amt"
                name="default_amount_pesos"
                className="field-input"
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                required
                placeholder="50.00"
              />
            </div>
            <div className="admin-form-actions">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setStep(1)}
                disabled={pending}
              >
                Back
              </button>
              <button type="submit" className="btn btn-primary" disabled={pending}>
                Save location
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {step === 3 ? (
        <section className="card onboarding-panel">
          <h2 className="section-title">You&apos;re ready</h2>
          <p className="page-intro">
            Open your dashboard to copy pay links, set code-based pricing, and
            track payments.
          </p>
          <div className="admin-form-actions">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setStep(2)}
              disabled={pending}
            >
              Back
            </button>
            <button type="button" className="btn btn-primary" disabled={pending} onClick={onFinish}>
              {pending ? "Opening…" : "Go to dashboard"}
            </button>
          </div>
        </section>
      ) : null}

      <p className="fine-print onboarding-foot">
        <Link href="/">Back to website</Link>
      </p>
    </div>
  );
}
