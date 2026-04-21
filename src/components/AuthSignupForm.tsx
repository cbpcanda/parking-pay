"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/browser";

export function AuthSignupForm() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setPending(true);
    try {
      const origin = window.location.origin;
      const supabase = createBrowserSupabase();
      const { data, error: signErr } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${origin}/auth/callback?next=/onboarding`,
          data: {
            full_name: fullName.trim(),
          },
        },
      });
      if (signErr) {
        setError(signErr.message);
        setPending(false);
        return;
      }
      if (data.session) {
        router.replace("/onboarding");
        router.refresh();
        return;
      }
      setMessage(
        "Check your email for a confirmation link to finish setting up your account.",
      );
      setPending(false);
    } catch {
      setError("Something went wrong. Try again.");
      setPending(false);
    }
  }

  return (
    <form className="card auth-card" onSubmit={onSubmit}>
      <h1 className="auth-title">Create your account</h1>
      <p className="auth-lead">
        Already have an account?{" "}
        <Link href="/auth/login" className="auth-inline-link">
          Sign in
        </Link>
      </p>
      <label className="field-label" htmlFor="signup-name">
        Your name
      </label>
      <input
        id="signup-name"
        className="field-input"
        type="text"
        autoComplete="name"
        value={fullName}
        onChange={(e) => setFullName(e.target.value)}
        required
      />
      <label className="field-label field-label-spaced" htmlFor="signup-email">
        Work email
      </label>
      <input
        id="signup-email"
        className="field-input"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <label className="field-label field-label-spaced" htmlFor="signup-password">
        Password
      </label>
      <input
        id="signup-password"
        className="field-input"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        minLength={8}
      />
      <p className="hint field-hint-tight">Use at least 8 characters.</p>
      {error ? (
        <p className="feedback feedback-error field-hint-tight" role="alert">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="feedback field-hint-tight" role="status">
          {message}
        </p>
      ) : null}
      <button className="btn btn-primary btn-block" type="submit" disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
      </button>
    </form>
  );
}
