import { createClient } from "@supabase/supabase-js";

const rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim().replace(/^["']|["']$/g, "");
const rawKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim().replace(/^["']|["']$/g, "");

const supabaseUrl = rawUrl.startsWith("http")
  ? rawUrl
  : "https://ggegziobrteathvnpxml.supabase.co";

const supabaseAnonKey =
  rawKey.length > 20
    ? rawKey
    : "sb_publishable_Aa-BbQgch5233M3aYrAnvA_uOHCVjPS";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
