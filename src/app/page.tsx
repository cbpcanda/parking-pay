import Link from "next/link";

export default function Home() {
  return (
    <div className="landing-bleed">
      <div className="landing-inner">
        <div className="landing">
      <section className="landing-hero">
        <p className="eyebrow">ParqPay</p>
        <h1 className="landing-title">
          Parking payments built for real properties
        </h1>
        <p className="landing-lead">
          Give every mall, condo, office tower, or private lot its own branded
          pay link. Drivers scan, enter their plate and code, and pay in seconds
          — you set the fees per location.
        </p>
        <div className="landing-actions landing-actions-hero">
          <Link href="/auth/signup" className="btn btn-primary">
            Get started
          </Link>
          <Link href="/auth/login" className="btn btn-ghost">
            Sign in
          </Link>
          <a href="#how-it-works" className="btn btn-ghost">
            How it works
          </a>
        </div>
      </section>

      <section className="landing-section" aria-labelledby="who-heading">
        <h2 id="who-heading" className="landing-section-title">
          Who it&apos;s for
        </h2>
        <ul className="landing-grid">
          <li className="landing-card">
            <h3 className="landing-card-title">Retail & malls</h3>
            <p className="landing-card-text">
              Multiple zones or annexes? Each wing or deck gets a clear pay URL
              and pricing that matches your signage.
            </p>
          </li>
          <li className="landing-card">
            <h3 className="landing-card-title">Condos & residences</h3>
            <p className="landing-card-text">
              Visitor and tenant parking stays organized with plate-based
              checkouts tied to your building.
            </p>
          </li>
          <li className="landing-card">
            <h3 className="landing-card-title">Private & commercial lots</h3>
            <p className="landing-card-text">
              From a single gated lot to a portfolio of sites — one dashboard
              for events, payments, and fee rules.
            </p>
          </li>
        </ul>
      </section>

      <section
        className="landing-section"
        id="how-it-works"
        aria-labelledby="how-heading"
      >
        <h2 id="how-heading" className="landing-section-title">
          How it works
        </h2>
        <ol className="landing-steps">
          <li>
            <strong>Create a location</strong> in your admin console and choose
            a short link (for example{" "}
            <span className="landing-kicker">/p/riverside-tower</span>).
          </li>
          <li>
            <strong>Set your default fee</strong> and optional rules for
            special codes or prefixes (VIP areas, hourly zones, and more).
          </li>
          <li>
            <strong>Share the link</strong> on signs, stickers, or QR codes.
            Motorists complete checkout on their phone; you monitor every
            session in one place.
          </li>
        </ol>
      </section>

      <section className="landing-section landing-cta" aria-labelledby="cta-heading">
        <h2 id="cta-heading" className="landing-section-title">
          Ready for your first location?
        </h2>
        <p className="landing-lead landing-cta-lead">
          Create a free account to add your first parking site and copy its
          public pay link.
        </p>
        <Link href="/auth/signup" className="btn btn-primary">
          Create account
        </Link>
      </section>
        </div>
      </div>
    </div>
  );
}
