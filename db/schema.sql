-- Vértice: esquema base. Todo monto en USD.

create table if not exists businesses (
  id          serial primary key,
  name        text not null,
  timezone    text not null default 'America/Argentina/Buenos_Aires',
  created_at  timestamptz not null default now()
);

create table if not exists api_keys (
  id           serial primary key,
  business_id  int not null references businesses(id),
  key_hash     text not null unique,
  label        text not null,
  active       boolean not null default true
);

-- Toda la plata que entra o sale. external_id deduplica por source.
create table if not exists events (
  id           bigserial primary key,
  business_id  int not null references businesses(id),
  source       text not null,
  external_id  text not null,
  type         text not null check (type in (
                 'subscription_payment','one_time_sale','affiliate_commission',
                 'fintech_referral','other_income','refund','chargeback','variable_cost')),
  channel      text,
  plan         text,
  amount_usd   numeric(12,2) not null check (amount_usd >= 0),
  fee_usd      numeric(12,2) not null default 0,
  occurred_at  timestamptz not null,
  settles_at   timestamptz,
  refers_to    text,
  meta         jsonb not null default '{}',
  created_at   timestamptz not null default now(),
  unique (business_id, source, external_id)
);
create index if not exists events_biz_time on events (business_id, occurred_at);

create table if not exists fixed_costs (
  id           serial primary key,
  business_id  int not null references businesses(id),
  name         text not null,
  category     text not null,
  monthly_usd  numeric(12,2) not null,
  valid_from   date not null,
  valid_to     date
);

-- Costos variables automáticos: porcentaje de los ingresos que coinciden.
create table if not exists variable_cost_rules (
  id             serial primary key,
  business_id    int not null references businesses(id),
  name           text not null,
  match_type     text,
  match_channel  text,
  percent        numeric(5,2) not null
);

create table if not exists plans (
  id           serial primary key,
  business_id  int not null references businesses(id),
  code         text not null,
  name         text not null,
  price_usd    numeric(10,2) not null,
  unique (business_id, code)
);

create table if not exists subscriptions (
  id                serial primary key,
  business_id       int not null references businesses(id),
  external_id       text not null,
  plan              text not null,
  status            text not null check (status in ('trial','active','canceled')),
  trial_started_at  timestamptz,
  started_at        timestamptz,
  canceled_at       timestamptz,
  unique (business_id, external_id)
);

create table if not exists ad_spend (
  id           serial primary key,
  business_id  int not null references businesses(id),
  day          date not null,
  platform     text not null,
  campaign     text not null,
  spend_usd    numeric(10,2) not null,
  conversions  int not null default 0,
  revenue_usd  numeric(10,2) not null default 0,
  unique (business_id, day, platform, campaign)
);

create table if not exists goals (
  id                   serial primary key,
  business_id          int not null references businesses(id),
  name                 text not null,
  one_time_cost_usd    numeric(12,2) not null,
  monthly_living_usd   numeric(12,2) not null,
  cushion_months       int not null,
  income_multiplier    numeric(4,2) not null default 1.3,
  consecutive_months   int not null default 3,
  saved_usd            numeric(12,2) not null default 0
);

-- Umbrales del semáforo, editables sin tocar código.
create table if not exists rules (
  business_id  int not null references businesses(id),
  key          text not null,
  value        numeric not null,
  description  text not null,
  primary key (business_id, key)
);

create table if not exists revenue_targets (
  business_id  int not null references businesses(id),
  label        text not null,
  monthly_usd  numeric(12,2) not null,
  primary key (business_id, label)
);

create table if not exists fx_rates (
  day    date not null,
  kind   text not null,
  value  numeric(12,2) not null,
  primary key (day, kind)
);

-- Liquidaciones de la pasarela (payouts) y su vínculo con cada cobro.
create table if not exists payouts (
  id           serial primary key,
  business_id  int not null references businesses(id),
  source       text not null,
  external_id  text not null,
  paid_at      timestamptz not null,
  amount_usd   numeric(12,2) not null,
  unique (business_id, source, external_id)
);
alter table events add column if not exists payout_id int references payouts(id);
