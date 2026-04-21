"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { formatPhp } from "@/lib/pricing";
import type { StoredPayment } from "@/lib/payment-types";
import {
  getPayments,
  PENDING_SESSION_KEY,
} from "@/lib/client-payments";
import { isValidPlate, normalizePlate } from "@/lib/plate";

export type PayFormVenue = {
  slug: string;
  name: string;
};

export function PayForm({ venue }: { venue: PayFormVenue }) {
  const [plate, setPlate] = useState("");
  const [code, setCode] = useState("");
  const [payments, setPayments] = useState<StoredPayment[]>(() =>
    getPayments(),
  );
  const [status, setStatus] = useState<"idle" | "starting" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [amountPhpCentavos, setAmountPhpCentavos] = useState(0);
  const [quoteLoading, setQuoteLoading] = useState(false);

  const normalizedPlate = useMemo(() => normalizePlate(plate), [plate]);
  const normalizedCode = code.trim().toUpperCase();
  const plateEntered = plate.trim().length > 0;
  const plateInvalid = plateEntered && !isValidPlate(normalizedPlate);
  const filteredPayments = useMemo(() => {
    if (!isValidPlate(normalizedPlate)) return [];
    return payments.filter(
      (p) => normalizePlate(p.plateNumber ?? "") === normalizedPlate,
    );
  }, [payments, normalizedPlate]);

  useEffect(() => {
    if (normalizedCode.length < 4) {
      setAmountPhpCentavos(0);
      setQuoteLoading(false);
      return;
    }

    const ac = new AbortController();
    const t = window.setTimeout(async () => {
      setQuoteLoading(true);
      try {
        const res = await fetch("/api/parking-quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            venueSlug: venue.slug,
            code: normalizedCode,
          }),
          signal: ac.signal,
        });
        const data = (await res.json()) as { amountPhpCentavos?: number };
        if (!ac.signal.aborted && res.ok && typeof data.amountPhpCentavos === "number") {
          setAmountPhpCentavos(data.amountPhpCentavos);
        }
      } catch {
        if (!ac.signal.aborted) setAmountPhpCentavos(0);
      } finally {
        if (!ac.signal.aborted) setQuoteLoading(false);
      }
    }, 320);

    return () => {
      window.clearTimeout(t);
      ac.abort();
    };
  }, [venue.slug, normalizedCode]);

  const canStart =
    isValidPlate(normalizedPlate) &&
    normalizedCode.length >= 4 &&
    amountPhpCentavos > 0 &&
    !quoteLoading &&
    status !== "starting";

  const refresh = useCallback(() => {
    setPayments(getPayments());
  }, []);

  const startCheckout = async () => {
    if (!canStart) return;
    setStatus("starting");
    setMessage(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          venueSlug: venue.slug,
          code: normalizedCode,
          plateNumber: normalizedPlate,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        checkoutUrl?: string;
        sessionId?: string;
        amountPhpCentavos?: number;
        code?: string;
        plateNumber?: string;
      };

      if (!res.ok || !data.checkoutUrl || !data.sessionId) {
        throw new Error(data.error || "Could not start checkout");
      }

      const pending = {
        sessionId: data.sessionId,
        plateNumber: data.plateNumber ?? normalizedPlate,
        code: data.code ?? normalizedCode,
        amountPhpCentavos: data.amountPhpCentavos ?? amountPhpCentavos,
        venueSlug: venue.slug,
        venueName: venue.name,
      };
      sessionStorage.setItem(PENDING_SESSION_KEY, JSON.stringify(pending));

      window.location.assign(data.checkoutUrl);
    } catch (e) {
      setStatus("idle");
      setMessage(e instanceof Error ? e.message : "Something went wrong.");
    }
  };

  return (
    <div className="pay-page">
      <p className="pay-venue-label">{venue.name}</p>
      <h1 className="page-title">Pay for parking</h1>
      <p className="page-intro">
        Enter your plate and the parking code from the sign or ticket. You will
        continue to a secure checkout page to complete payment.
      </p>

      <section className="card pay-form" aria-labelledby="pay-form-heading">
        <h2 id="pay-form-heading" className="sr-only">
          Payment form
        </h2>
        <label className="field-label" htmlFor="plate-number">
          Plate number
        </label>
        <input
          id="plate-number"
          className="field-input"
          type="text"
          inputMode="text"
          autoComplete="off"
          autoCapitalize="characters"
          placeholder="e.g. ABC 1234"
          value={plate}
          onChange={(e) => setPlate(e.target.value)}
          maxLength={12}
          aria-invalid={plateInvalid}
        />
        <p className="hint field-hint-tight">
          Philippine format: 3 letters and 4 numbers. You can type{" "}
          <span className="payment-code-inline">ABC1234</span> or{" "}
          <span className="payment-code-inline">ABC 1234</span>.
        </p>
        {plateInvalid ? (
          <p className="feedback feedback-error field-hint-tight" role="alert">
            Use 3 letters and 4 numbers only (e.g. ABC 1234).
          </p>
        ) : null}
        <label
          className="field-label field-label-spaced"
          htmlFor="parking-code"
        >
          Parking code
        </label>
        <input
          id="parking-code"
          className="field-input"
          type="text"
          inputMode="text"
          autoComplete="off"
          autoCapitalize="characters"
          placeholder="e.g. A7K2M9"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          maxLength={32}
        />
        {normalizedCode.length >= 4 ? (
          quoteLoading ? (
            <p className="amount-line" role="status">
              Calculating amount…
            </p>
          ) : amountPhpCentavos > 0 ? (
            <p className="amount-line" role="status">
              Amount due: <strong>{formatPhp(amountPhpCentavos)}</strong>
            </p>
          ) : (
            <p className="hint" role="status">
              This code is not valid for this location. Check the code and try
              again.
            </p>
          )
        ) : (
          <p className="hint">
            Enter a valid plate (3 letters + 4 numbers) and a parking code of at
            least 4 characters.
          </p>
        )}
        <button
          type="button"
          className="btn btn-primary btn-block"
          disabled={!canStart}
          onClick={startCheckout}
        >
          {status === "starting" ? "Redirecting…" : "Continue to payment"}
        </button>
        {message ? (
          <p className="feedback feedback-error" role="alert">
            {message}
          </p>
        ) : null}
      </section>

      <section className="history" aria-labelledby="history-heading">
        <div className="history-head">
          <h2 id="history-heading" className="section-title">
            Payments on this device
          </h2>
          <button type="button" className="btn-text" onClick={refresh}>
            Refresh
          </button>
        </div>
        {!isValidPlate(normalizedPlate) ? (
          <p className="empty">
            Enter your plate number above to see recent payments for that plate on
            this device.
          </p>
        ) : filteredPayments.length === 0 ? (
          <p className="empty">
            No payments for plate{" "}
            <strong className="payment-code-inline">{normalizedPlate}</strong> in
            this browser yet. After you pay, a summary will appear here.
          </p>
        ) : (
          <ul className="payment-list">
            {filteredPayments.map((p) => (
              <li key={p.id} className="payment-row">
                <div className="payment-main">
                  <div className="payment-labels">
                    {p.venueName ? (
                      <span className="payment-plate">{p.venueName}</span>
                    ) : null}
                    {p.plateNumber ? (
                      <span className="payment-plate">{p.plateNumber}</span>
                    ) : null}
                    <span className="payment-code">{p.code}</span>
                  </div>
                  <span className="payment-amount">
                    {formatPhp(p.amountPhpCentavos)}
                  </span>
                </div>
                <time className="payment-time" dateTime={p.paidAt}>
                  {new Date(p.paidAt).toLocaleString(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="fine-print">
        Questions about fees or access? Contact the parking operator for this
        location.
      </p>
    </div>
  );
}
