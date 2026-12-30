import { createClient } from "@supabase/supabase-js";

export interface AuthServer {
  getUser(token: string): Promise<any>;
}

export function getAuth(): AuthServer {
  const url = String(process.env["SUPABASE_URL"] ?? "https://example.supabase.co").trim();
  const key = String(process.env["SUPABASE_PUBLISHABLE_KEY"] ?? process.env["secret_key"] ?? "public-key").trim();
  const supabase = createClient(url, key, { auth: { persistSession: false } });

  return {
    async getUser(token: string) {
      const { data: { user }, error } = await supabase.auth.getUser(token);
      if (error || !user) return null;
      return user;
    },
  };
}
