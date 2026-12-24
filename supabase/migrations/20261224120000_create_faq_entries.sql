-- Migration: create the faq_entries table for Sahaay (demo data only).
-- All rows below are fictional.

-- 1. The table
create table if not exists public.faq_entries (
  id           uuid primary key default gen_random_uuid(),
  question     text not null,
  answer       text not null,
  is_published boolean not null default false,
  created_at   timestamptz not null default now()
);

-- 2. Turn on Row Level Security (RLS).
--    Once RLS is on, visitors can only do what a policy explicitly allows.
alter table public.faq_entries enable row level security;

-- 3. Remove write and delete rights from public-facing roles (defence in depth).
--    Supabase grants broad rights to 'anon' and 'authenticated' by default.
revoke all on public.faq_entries from anon, authenticated;
grant select on public.faq_entries to anon, authenticated;

-- 4. The only policy: public visitors may READ rows that are published.
--    There are deliberately no insert, update or delete policies, so those
--    actions are refused for public visitors.
create policy "Public can read published FAQs"
  on public.faq_entries
  for select
  to anon, authenticated
  using (is_published = true);

-- 5. Four fictional FAQ rows.
insert into public.faq_entries (question, answer, is_published) values
  ('How do I reset my password?',
   'Click "Forgot password" on the login page and follow the link we email you. (Demo answer.)',
   true),
  ('What are your support hours?',
   'Our demo team is available Monday to Friday, 9am to 6pm. (Fictional hours.)',
   true),
  ('How can I track my order?',
   'Open "My Orders" in your account and select the order number. (Demo answer.)',
   true),
  ('How do I change my email address?',
   'Open "Profile settings", edit the email field and confirm through the link we send. (Demo answer.)',
   true);
