"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatPhp } from "@/lib/pricing";
import {
  addPayment,
  PENDING_SESSION_KEY,
  type PendingCheckout,
} from "@/lib/client-payments";
import { normalizePlate } from "@/lib/plate";

function newId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function readPending(): PendingCheckout | null {
  try {
    const raw = sessionStorage.getItem(PENDING_SESSION_KEY);
    if (!raw) return null;
    const o = JSON.parse(raw) as unknown;
    if (o === null || typeof o !== "object") return null;
    const p = o as Record<string, unknown>;
    if (
      typeof p.sessionId !== "string" ||
      typeof p.plateNumber !== "string" ||
      !p.plateNumber ||
      typeof p.code !== "string" ||
      typeof p.amountPhpCentavos !== "number" ||
      typeof p.venueSlug !== "string" ||
      typeof p.venueName !== "string"
    ) {
      return null;
    }
    return {
      sessionId: p.sessionId,
      plateNumber: p.plateNumber,
      code: p.code,
      amountPhpCentavos: p.amountPhpCentavos,
      venueSlug: p.venueSlug,
      venueName: p.venueName,
    };
  } catch {
    return null;
  }
}

export function PaySuccessClient() {
  const [state, setState] = useState<"loading" | "recorded" | "missing">(
    "loading",
  );
  const [summary, setSummary] = useState<PendingCheckout | null>(null);

  useEffect(() => {
    const pending = readPending();
    if (!pending) {
      setState("missing");
      return;
    }

    addPayment({
      id: newId(),
      plateNumber: normalizePlate(pending.plateNumber),
      code: pending.code,
      amountPhpCentavos: pending.amountPhpCentavos,
      paidAt: new Date().toISOString(),
      paymongoCheckoutSessionId: pending.sessionId,
      venueSlug: pending.venueSlug,
      venueName: pending.venueName,
    });
    sessionStorage.removeItem(PENDING_SESSION_KEY);

    void fetch("/api/transactions/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: pending.sessionId }),
    }).catch(() => {});

    setSummary(pending);
    setState("recorded");
  }, []);

  if (state === "loading") {
    return <p className="page-intro">Confirming your payment…</p>;
  }

  if (state === "missing") {
    return (
      <div className="success-block">
        <h1 className="page-title">Payment status</h1>
        <p className="page-intro">
          We could not match this page to a checkout from this browser. If you
          completed a payment, check your email or contact the parking operator.
        </p>
        <Link href="/" className="btn btn-primary">
          Back to home
        </Link>
      </div>
    );
  }

  const payHref = summary ? `/p/${summary.venueSlug}` : "/";

  return (
    <div className="success-block">
      <h1 className="page-title">Thank you</h1>
      <p className="page-intro">
        Your payment for{" "}
        <strong className="payment-code-inline">{summary?.venueName}</strong>,
        plate{" "}
        <strong className="payment-code-inline">{summary?.plateNumber}</strong>,
        code{" "}
        <strong className="payment-code-inline">{summary?.code}</strong> (
        {summary ? formatPhp(summary.amountPhpCentavos) : ""}) was saved on
        this device.
      </p>
      <div className="success-actions">
        <Link href={payHref} className="btn btn-primary">
          Back to parking pay
        </Link>
        <Link href="/" className="btn btn-ghost">
          Home
        </Link>
      </div>
    </div>
  );
}
