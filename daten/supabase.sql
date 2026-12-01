-- =============================================================
--  SpielO – Tabellen in Supabase (einmalig im SQL Editor ausführen)
--  Supabase-Dashboard → SQL Editor → „New query“ → alles einfügen → „Run“.
--  Zugriff nur über den SpielO-Server mit dem geheimen Schlüssel; der Zeilenschutz (RLS)
--  ist an und es gibt absichtlich keine Regeln für „anon“ → der öffentliche Schlüssel darf nichts.
-- =============================================================

-- Wie oft wurde jedes Spiel gestartet (Reihenfolge „Beliebt“ auf der Startseite)
create table if not exists public.beliebtheit (
  spiel text primary key,
  anzahl integer not null default 0,
  aktualisiert timestamptz not null default now()
);

-- Von Spielern gemeldete Quizfragen (Admin-Bereich)
create table if not exists public.meldungen (
  zeit text primary key,              -- Zeitpunkt der Meldung (ISO-Text), dient auch als Kennung
  daten jsonb not null,
  erstellt timestamptz not null default now()
);

-- Casino: reichste Spieler (Spielgeld „Ayris“, kein Echtgeld)
create table if not exists public.casino_bestenliste (
  geraet text primary key,            -- zufällige Spieler-ID des Geräts, kein Name, keine E-Mail
  name text not null,
  konto bigint not null default 0,
  aktualisiert timestamptz not null default now()
);
create index if not exists casino_bestenliste_konto on public.casino_bestenliste (konto desc);

alter table public.beliebtheit enable row level security;
alter table public.meldungen enable row level security;
alter table public.casino_bestenliste enable row level security;

-- Zähler sicher um 1 erhöhen (auch wenn zwei Server gleichzeitig zählen)
create or replace function public.beliebtheit_plus(p_spiel text)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.beliebtheit (spiel, anzahl) values (p_spiel, 1)
  on conflict (spiel) do update set anzahl = public.beliebtheit.anzahl + 1, aktualisiert = now();
$$;
revoke execute on function public.beliebtheit_plus(text) from public, anon, authenticated;
grant execute on function public.beliebtheit_plus(text) to service_role;

-- Zugriffsrechte: Neuere Supabase-Projekte geben neuen Tabellen keine Rechte mehr automatisch.
-- Nur der Server (Rolle service_role, geheimer Schlüssel) bekommt Zugriff; anon/authenticated bekommen absichtlich nichts.
grant select, insert, update, delete on table public.beliebtheit to service_role;
grant select, insert, update, delete on table public.meldungen to service_role;
grant select, insert, update, delete on table public.casino_bestenliste to service_role;

-- Spielstand (Profil mit Level, Erfolgen, Statistiken) – Schlüssel ist ein Hash des Spielstand-Codes
create table if not exists public.spielstand (
  schluessel text primary key,        -- SHA-256 des Codes, der Code selbst wird nie gespeichert
  daten jsonb not null,
  aktualisiert timestamptz not null default now()
);
alter table public.spielstand enable row level security;
grant select, insert, update, delete on table public.spielstand to service_role;
