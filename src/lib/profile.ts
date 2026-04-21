import type { SupabaseClient } from "@supabase/supabase-js";

export type ProfileRow = {
  id: string;
  full_name: string | null;
  organization_name: string | null;
  onboarding_completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export async function getProfileForUser(
  supabase: SupabaseClient,
  userId: string,
): Promise<ProfileRow | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, full_name, organization_name, onboarding_completed_at, created_at, updated_at",
    )
    .eq("id", userId)
    .maybeSingle();
  if (error || !data) return null;
  return data as ProfileRow;
}

export function needsOnboarding(profile: ProfileRow | null): boolean {
  if (!profile) return true;
  return profile.onboarding_completed_at == null;
}
