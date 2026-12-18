-- ============================================================================
-- 2026 CHRISTMAS WRAPPED — SUPABASE MIGRATION SCHEMA
-- Safe & idempotent: paste directly into Supabase Dashboard -> SQL Editor
-- (or run via Supabase CLI from `supabase/migrations/`).
-- ============================================================================

create extension if not exists pgcrypto;

create table if not exists public.gift_responses (
  id uuid default gen_random_uuid() primary key,
  sender_name text not null default 'Kelly',
  message text not null check (char_length(btrim(message)) between 1 and 2000),
  favorite_month text,
  created_at timestamp with time zone not null default timezone('utc'::text, now())
);

create index if not exists gift_responses_created_at_idx
  on public.gift_responses (created_at desc);

alter table public.gift_responses enable row level security;

-- Explicit role privileges for both `sb_publishable_...` (anon) and `sb_secret_...` (service_role)
grant usage on schema public to anon, authenticated, service_role;
grant insert on table public.gift_responses to anon, authenticated;
grant all on table public.gift_responses to service_role;

-- Idempotent RLS policy (safe to re-run without "policy already exists" errors)
drop policy if exists "Allow anonymous inserts" on public.gift_responses;

create policy "Allow anonymous inserts"
  on public.gift_responses
  for insert
  to anon, authenticated
  with check (true);
