create table if not exists scanner_state (
  id integer primary key default 1,
  scanner_name text not null default 'Trend Continuation Scanner',
  scanner_code text not null default 'trend-continuation',
  pair text not null default 'EUR/USD',
  state text not null default 'NO_TRADE',
  summary text not null default 'Awaiting first scan',
  next_scan_text text,
  market_open boolean not null default false,
  active_window boolean not null default false,
  monitor_window boolean not null default false,
  can_open_new_trades boolean not null default false,
  bias text default 'NEUTRAL',
  trend_context text default '-',
  pullback_context text default '-',
  confirmation_context text default '-',
  rr_model text default '1:2 fixed',
  last_scan_at timestamptz,
  updated_at timestamptz not null default now()
);

insert into scanner_state (id)
values (1)
on conflict (id) do nothing;

create table if not exists trade_ideas (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  scanner_code text not null default 'trend-continuation',
  pair text not null default 'EUR/USD',
  direction text,
  state text not null,
  entry numeric,
  stop numeric,
  target numeric,
  rr text,
  bias text,
  setup_note text,
  status text not null default 'ACTIVE',
  result_note text,
  closed_at timestamptz
);

create index if not exists idx_trade_ideas_created_at on trade_ideas (created_at desc);
create index if not exists idx_trade_ideas_status on trade_ideas (status);
