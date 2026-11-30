import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://ggegziobrteathvnpxml.supabase.co";

const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "sb_publishable_Aa-BbQgch5233M3aYrAnvA_uOHCVjPS";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
