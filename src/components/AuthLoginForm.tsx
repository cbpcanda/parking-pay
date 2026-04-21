"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/browser";

export function AuthLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next");
  const nextPath =
    rawNext &&
    rawNext.startsWith("/") &&
    !rawNext.startsWith("//") &&
    rawNext.length < 256
      ? rawNext
      : "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      const supabase = createBrowserSupabase();
      const { error: signErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signErr) {
        setError(signErr.message);
        setPending(false);
        return;
      }
      router.replace(nextPath);
      router.refresh();
    } catch {
      setError("Something went wrong. Try again.");
      setPending(false);
    }
  }

  return (
    <form className="card auth-card" onSubmit={onSubmit}>
      <h1 className="auth-title">Sign in</h1>
      <p className="auth-lead">
        New here?{" "}
        <Link href="/auth/signup" className="auth-inline-link">
          Create an account
        </Link>
      </p>
      <label className="field-label" htmlFor="login-email">
        Email
      </label>
      <input
        id="login-email"
        className="field-input"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <label className="field-label field-label-spaced" htmlFor="login-password">
        Password
      </label>
      <input
        id="login-password"
        className="field-input"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />
      {error ? (
        <p className="feedback feedback-error field-hint-tight" role="alert">
          {error}
        </p>
      ) : null}
      <button className="btn btn-primary btn-block" type="submit" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
