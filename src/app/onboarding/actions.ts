"use server";

import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { createVenue } from "@/app/admin/venues/actions";
import { createServerSupabase } from "@/lib/supabase/server";
import { listVenuesForUser } from "@/lib/venues";

export async function updateOnboardingProfile(formData: FormData): Promise<{
  error?: string;
}> {
  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "Not signed in." };

    const fullName = String(formData.get("full_name") ?? "").trim();
    const organizationName = String(formData.get("organization_name") ?? "").trim();

    if (fullName.length < 2) {
      return { error: "Enter your name." };
    }
    if (organizationName.length < 2) {
      return { error: "Enter your organization or property name." };
    }

    const { error } = await supabase.from("profiles").upsert(
      {
        id: user.id,
        full_name: fullName,
        organization_name: organizationName,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    );

    if (error) return { error: error.message };

    revalidatePath("/onboarding");
    return {};
  } catch (e) {
    console.error(e);
    return { error: "Configuration error. Check Supabase environment variables." };
  }
}

export async function createFirstVenueOnboarding(
  formData: FormData,
): Promise<{ error?: string }> {
  const result = await createVenue(formData);
  if (result.error) return result;
  revalidatePath("/onboarding");
  return {};
}

export async function completeOnboarding(): Promise<{ error?: string }> {
  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "Not signed in." };

    const venues = await listVenuesForUser(supabase);
    if (venues.length < 1) {
      return { error: "Add at least one parking location first." };
    }

    const { error } = await supabase
      .from("profiles")
      .update({
        onboarding_completed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    if (error) return { error: error.message };

    revalidatePath("/admin");
    redirect("/admin");
  } catch (e) {
    unstable_rethrow(e);
    console.error(e);
    return { error: "Could not finish onboarding." };
  }
}
