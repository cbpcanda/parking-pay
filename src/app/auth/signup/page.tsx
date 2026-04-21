import type { Metadata } from "next";
import Link from "next/link";
import { AuthSignupForm } from "@/components/AuthSignupForm";

export const metadata: Metadata = {
  title: "Create account",
  robots: { index: false, follow: false },
};

export default function SignupPage() {
  return (
    <>
      <p className="auth-brand">
        <Link href="/">ParqPay</Link>
      </p>
      <AuthSignupForm />
    </>
  );
}
