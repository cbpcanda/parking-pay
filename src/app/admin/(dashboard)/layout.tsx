import Link from "next/link";
import { signOut } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

export default function AdminDashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="admin-dash-bleed">
      <div className="admin-dash">
        <aside className="admin-dash-nav" aria-label="Admin">
          <p className="admin-dash-brand">ParqPay</p>
          <nav className="admin-dash-links">
            <Link href="/admin">Overview</Link>
            <Link href="/admin/venues">Parking locations</Link>
            <Link href="/admin/transactions">Payments</Link>
          </nav>
          <form action={signOut} className="admin-dash-logout">
            <button type="submit" className="btn btn-ghost btn-block">
              Sign out
            </button>
          </form>
        </aside>
        <div className="admin-dash-main">{children}</div>
      </div>
    </div>
  );
}
