import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { AuthLoginForm } from "@/components/AuthLoginForm";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <>
      <p className="auth-brand">
        <Link href="/">ParqPay</Link>
      </p>
      <Suspense
        fallback={<div className="card auth-card" aria-busy="true">Loading…</div>}
      >
        <AuthLoginForm />
      </Suspense>
    </>
  );
}
