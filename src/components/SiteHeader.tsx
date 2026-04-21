import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link href="/" className="brand">
        ParqPay
      </Link>
      <nav className="site-nav" aria-label="Main">
        <Link href="/">Home</Link>
        <Link href="/#how-it-works">How it works</Link>
        <Link href="/auth/login" className="site-nav-admin">
          Sign in
        </Link>
        <Link href="/auth/signup" className="btn btn-primary site-nav-cta">
          Get started
        </Link>
      </nav>
    </header>
  );
}
