-- Latest live prices for each market part, shared by every app server for six hours.
create table public.price_cache (
  market      text not null check (market in ('us', 'gb', 'za')),
  part        smallint not null check (part >= 0 and part < 3),
  fetched_at  timestamptz not null,
  offers      jsonb not null,
  saved_items smallint not null default 0 check (saved_items >= 0),
  primary key (market, part)
);

alter table public.price_cache enable row level security;
-- No policies and no grants to anon or authenticated: only the server's database
-- connection reads and writes prices, never a browser.
