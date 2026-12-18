import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type GiftResponseRow = {
  id: string;
  sender_name: string;
  message: string;
  favorite_month: string | null;
  created_at: string;
};

export type GiftResponseInsert = {
  id?: string;
  sender_name?: string;
  message: string;
  favorite_month?: string | null;
  created_at?: string;
};

export type GiftResponseUpdate = {
  id?: string;
  sender_name?: string;
  message?: string;
  favorite_month?: string | null;
  created_at?: string;
};

export type Database = {
  public: {
    Tables: {
      gift_responses: {
        Row: GiftResponseRow;
        Insert: GiftResponseInsert;
        Update: GiftResponseUpdate;
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

const PLACEHOLDER_VALUES = new Set([
  "your_supabase_project_url",
  "your_supabase_publishable_key",
  "your_supabase_secret_key",
  "your_supabase_anon_key",
]);

function readValidEnv(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed || PLACEHOLDER_VALUES.has(trimmed)) {
    return undefined;
  }
  return trimmed;
}

let cachedPublicClient: SupabaseClient<Database> | null = null;
let cachedServerClient: SupabaseClient<Database> | null = null;

function resolveSupabaseUrl(): string {
  const url = readValidEnv(process.env.NEXT_PUBLIC_SUPABASE_URL);
  if (!url) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL is missing. Set your Supabase Project URL (e.g. https://<project-ref>.supabase.co) in .env.local and Vercel Settings."
    );
  }
  return url;
}

function resolvePublishableKey(): string | undefined {
  return (
    readValidEnv(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) ??
    readValidEnv(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY) ??
    readValidEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}

/**
 * Browser-safe Supabase client authenticated with `sb_publishable_...`.
 */
export function getSupabaseClient(): SupabaseClient<Database> {
  if (cachedPublicClient) {
    return cachedPublicClient;
  }

  const supabaseUrl = resolveSupabaseUrl();
  const publishableKey = resolvePublishableKey();

  if (!publishableKey) {
    throw new Error(
      "Supabase publishable key is missing. Set NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (sb_publishable_...) in .env.local and Vercel Settings."
    );
  }

  cachedPublicClient = createClient<Database>(supabaseUrl, publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return cachedPublicClient;
}

/**
 * Server-only Supabase client for API routes (`/api/respond` and `/api/ping`).
 * Prefers `SUPABASE_SECRET_KEY` (`sb_secret_...`) when available, falling back
 * cleanly to `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_...`).
 */
export function getSupabaseServerClient(): SupabaseClient<Database> {
  if (cachedServerClient) {
    return cachedServerClient;
  }

  const supabaseUrl = resolveSupabaseUrl();
  const serverKey =
    readValidEnv(process.env.SUPABASE_SECRET_KEY) ?? resolvePublishableKey();

  if (!serverKey) {
    throw new Error(
      "Supabase API key is missing. Set SUPABASE_SECRET_KEY (sb_secret_...) or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (sb_publishable_...) in .env.local and Vercel Settings."
    );
  }

  cachedServerClient = createClient<Database>(supabaseUrl, serverKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return cachedServerClient;
}
