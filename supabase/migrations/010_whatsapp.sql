-- 010 — WhatsApp capture (B3): verified phone links, inbound message log, draft entries.
-- Additive only. Apply to STAGING first. Applied to staging.

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- One verified WhatsApp number per user, one user per number.
create table if not exists public.whatsapp_links (
  user_id          uuid primary key references auth.users(id) on delete cascade,
  phone_e164       text not null unique check (phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
  verified_at      timestamptz not null default now(),
  last_message_at  timestamptz,
  captures_count   integer not null default 0,
  created_at       timestamptz not null default now()
);
alter table public.whatsapp_links enable row level security;
drop policy if exists "read own whatsapp link" on public.whatsapp_links;
create policy "read own whatsapp link" on public.whatsapp_links
  for select using (auth.uid() = user_id);
-- writes: service-role only (webhook + API routes)

-- OTP in progress, one per WhatsApp sender. The code itself is issued and checked by Supabase Auth.
-- No policies: service-role only.
create table if not exists public.whatsapp_otp_sessions (
  phone_e164     text primary key,   -- the WhatsApp number chatting with the bot
  account_phone  text not null,      -- the number the OTP was sent to
  attempts       smallint not null default 0,
  sent_at        timestamptz not null default now()
);
alter table public.whatsapp_otp_sessions enable row level security;

-- OTP send log, for rate limiting SMS.
create table if not exists public.whatsapp_otp_sends (
  id             bigint generated always as identity primary key,
  phone_e164     text not null,
  account_phone  text not null,
  sent_at        timestamptz not null default now()
);
create index if not exists whatsapp_otp_sends_sender_idx on public.whatsapp_otp_sends(phone_e164, sent_at desc);
create index if not exists whatsapp_otp_sends_account_idx on public.whatsapp_otp_sends(account_phone, sent_at desc);
alter table public.whatsapp_otp_sends enable row level security;

-- Every inbound message: idempotency + rate limiting. Holds NO message text.
create table if not exists public.whatsapp_messages (
  message_id    text primary key,
  phone_e164    text not null,
  user_id       uuid references auth.users(id) on delete cascade,
  received_at   timestamptz not null default now(),
  kind          text not null check (kind in ('audio','text','keyword','unsupported')),
  outcome       text not null default 'received',
  draft_count   smallint not null default 0
);
create index if not exists whatsapp_messages_phone_time_idx
  on public.whatsapp_messages(phone_e164, received_at desc);
alter table public.whatsapp_messages enable row level security;

-- Draft entries awaiting confirmation (the future Inbox).
create table if not exists public.inbox_entries (
  id                       uuid primary key default gen_random_uuid(),
  user_id                  uuid not null references auth.users(id) on delete cascade,
  message_id               text not null,
  position                 smallint not null,
  source                   text not null default 'whatsapp' check (source in ('whatsapp')),
  media_kind               text check (media_kind in ('audio','text')),
  media_seconds            smallint,
  transcript               text,   -- cleared when status leaves 'draft'
  parsed                   jsonb not null default '{}',
  amount                   numeric(12,2),
  entry_type               text check (entry_type in ('expense','income','transfer')),
  description              text,
  wallet_id                uuid references public.wallets(id) on delete set null,
  to_wallet_id             uuid references public.wallets(id) on delete set null,
  category_id              uuid references public.categories(id) on delete set null,
  date                     date,
  confidence               jsonb not null default '{}',
  status                   text not null default 'draft'
                             check (status in ('draft','published','discarded','expired')),
  published_transaction_id uuid references public.transactions(id) on delete set null,
  reminded_at              timestamptz,
  created_at               timestamptz not null default now(),
  expires_at               timestamptz not null default now() + interval '7 days',
  updated_at               timestamptz not null default now(),
  unique (user_id, message_id, position)
);
create index if not exists inbox_entries_user_status_idx
  on public.inbox_entries(user_id, status, created_at desc);
create index if not exists inbox_entries_expiry_idx
  on public.inbox_entries(expires_at) where status = 'draft';
alter table public.inbox_entries enable row level security;
drop policy if exists "own inbox" on public.inbox_entries;
create policy "own inbox" on public.inbox_entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop trigger if exists inbox_entries_set_updated_at on public.inbox_entries;
create trigger inbox_entries_set_updated_at before update on public.inbox_entries
  for each row execute function public.set_updated_at();

-- Where a transaction came from.
alter table public.transactions
  add column if not exists source text not null default 'manual'
  check (source in ('manual','voice','whatsapp','recurring'));
alter table public.transactions
  add column if not exists inbox_entry_id uuid references public.inbox_entries(id) on delete set null;

-- The last text or voice note sent before verifying, replayed once the sender verifies.
-- Kept for up to an hour, deleted on replay. No policies: service-role only.
create table if not exists public.whatsapp_held_messages (
  phone_e164  text primary key,
  kind        text not null check (kind in ('audio','text')),
  body        text,
  media_id    text,
  held_at     timestamptz not null default now()
);
alter table public.whatsapp_held_messages enable row level security;
