import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig, getSupabaseSecretKey } from "./config";

export function createAdminSupabaseClient() {
  const { url, isConfigured } = getSupabasePublicConfig();
  const secretKey = getSupabaseSecretKey();
  if (!isConfigured || !secretKey) {
    return null;
  }
  return createClient(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
