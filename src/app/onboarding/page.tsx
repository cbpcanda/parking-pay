import type { Metadata } from "next";
import { OnboardingWizard } from "@/components/OnboardingWizard";
import { getProfileForUser } from "@/lib/profile";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Welcome",
  robots: { index: false, follow: false },
};

export default async function OnboardingPage() {
  let initialName = "";
  let initialOrg = "";

  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const profile = await getProfileForUser(supabase, user.id);
      initialName = profile?.full_name?.trim() ?? "";
      initialOrg = profile?.organization_name?.trim() ?? "";
    }
  } catch {
    /* env missing; wizard still renders */
  }

  return (
    <div className="onboarding-bleed">
      <div className="onboarding-inner">
        <h1 className="page-title">Welcome to ParqPay</h1>
        <p className="page-intro">
          A quick setup so we can create your pay links and dashboard.
        </p>
        <OnboardingWizard initialName={initialName} initialOrg={initialOrg} />
      </div>
    </div>
  );
}
