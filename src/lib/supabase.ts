import { createClient } from "@supabase/supabase-js";
import { requireSupabasePublicConfig } from "@/lib/supabase-config";

export function createSupabaseBrowserClient() {
  const { supabaseUrl, supabaseKey } = requireSupabasePublicConfig();

  return createClient(supabaseUrl, supabaseKey);
}
