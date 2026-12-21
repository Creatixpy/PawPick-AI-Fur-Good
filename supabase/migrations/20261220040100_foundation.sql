-- PawPick uses an API boundary. Only trusted server handlers may call RPCs.
-- A zero UUID denotes the shared simulated community. Judge sandboxes use
-- unpredictable IDs tied to their session, with composite FKs on every link.
create schema if not exists paw;
revoke all on schema paw from public, anon, authenticated;
grant usage on schema paw to service_role;

create table paw.spaces (
  id uuid primary key, created_at timestamptz not null default now()
);
create table public.members (
  space uuid not null references paw.spaces on delete cascade,
  actor uuid not null, role text not null default 'supporter'
    check (role in ('supporter','shelter','sponsor','admin')),
  blocked boolean not null default false,
  primary key(space,actor)
);
create table public.organizations (
  space uuid not null references paw.spaces on delete cascade,
  id text not null, owner_id uuid not null, kind text not null check(kind in ('shelter','sponsor')),
  name text not null check(length(name) between 2 and 70),
  city text not null check(length(city) between 2 and 60),
  verified boolean not null default false,
  primary key(space,id), unique(space,owner_id,kind)
);
create table public.animals (
  space uuid not null, id text not null, shelter text not null,
  name text not null check(length(name) between 1 and 40),
  species text not null check(species in ('dog','cat','other')),
  months int not null check(months between 1 and 420),
  story text not null check(length(story) between 5 and 800),
  need text not null check(length(need) between 3 and 100),
  goal int not null check(goal between 100 and 100000000),
  photos text[] not null check(cardinality(photos)=2 and photos[1] <> photos[2]),
  tags jsonb not null check(jsonb_array_length(tags)=2),
  revision int not null default 1,
  status text not null default 'pending' check(status in ('pending','live','paused','hidden')),
  created_at timestamptz not null default now(),
  primary key(space,id),
  foreign key (space,shelter) references public.organizations(space,id) on delete cascade
);
create index animals_shelter on public.animals(space,shelter);
create table public.campaigns (
  space uuid not null, id text not null, sponsor text not null, animal text not null,
  title text not null check(length(title) between 2 and 80),
  budget int not null check(budget between 1 and 100000000),
  rate int not null check(rate between 1 and 10000 and rate <= budget),
  spent int not null default 0 check(spent between 0 and budget),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  primary key(space,id), unique(space,animal,id),
  foreign key (space,animal) references public.animals(space,id) on delete cascade,
  foreign key (space,sponsor) references public.organizations(space,id) on delete cascade
);
create index campaigns_sponsor on public.campaigns(space,sponsor);
create table public.plans (
  space uuid not null, id uuid not null, actor uuid not null, animal text not null,
  amount int not null check(amount between 100 and 1000000),
  next_run timestamptz not null default (now() + interval '1 month'),
  active boolean not null default true, primary key(space,id),
  foreign key (space,animal) references public.animals(space,id) on delete cascade
);
create unique index plans_one_per_pet on public.plans(space,actor,animal) where active;
create index plans_pet on public.plans(space,animal);
create index plans_due on public.plans(next_run) where active;

-- One immutable entry per successful action, including the photo decision.
create table public.ledger (
  space uuid not null, id uuid not null default gen_random_uuid(),
  actor uuid, animal text not null, campaign text,
  kind text not null check(kind in ('pick','gift','monthly','opening')),
  amount int not null check(amount > 0), side int, revision int, plan uuid,
  at timestamptz not null default now(),
  primary key(space,id),
  foreign key(space,animal) references public.animals(space,id) on delete cascade,
  foreign key(space,animal,campaign) references public.campaigns(space,animal,id) on delete cascade,
  foreign key(space,plan) references public.plans(space,id) on delete cascade,
  check((kind='pick' and campaign is not null and revision is not null and side is not null and side in (0,1))
     or (kind<>'pick' and campaign is null and revision is null and side is null)),
  check((kind='opening') = (actor is null)),
  check((kind='monthly') = (plan is not null))
);
create unique index ledger_distinct_pick on public.ledger(space,actor,animal,revision) where kind='pick';
create index ledger_activity on public.ledger(space,actor,at desc);
create index ledger_pet on public.ledger(space,animal,campaign);
create index ledger_plan on public.ledger(space,plan) where plan is not null;
create table paw.limits (
  key text primary key, started timestamptz not null default now(), hits int not null
);
create table paw.reviews (
  space uuid not null references paw.spaces on delete cascade, actor uuid not null,
  reason text not null, hits int not null default 1, reviewed boolean not null default false,
  at timestamptz not null default now(), primary key (space,actor,reason)
);
create table paw.audit (
  space uuid not null references paw.spaces on delete cascade,
  id bigint generated always as identity primary key, actor uuid not null,
  action text not null, subject text not null, at timestamptz not null default now()
);
create index audit_space on paw.audit(space,at desc);
create table paw.shares (
  space uuid not null references paw.spaces on delete cascade,
  id uuid primary key default gen_random_uuid(), actor uuid not null, data jsonb not null,
  created_at timestamptz not null default now(), unique(space,actor)
);

-- No anonymous or authenticated writes. Authenticated users may read only
-- their own rows in the shared space. Guests and sandbox actors never have
-- direct access. Public views are redacted by paw_snapshot through the API.
do $$
declare t text;
begin
  foreach t in array array['members','organizations','animals','campaigns','plans','ledger'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from anon,authenticated,public',t);
    execute format('grant select on public.%I to authenticated',t);
    execute format('grant all on public.%I to service_role',t);
  end loop;
  foreach t in array array['spaces','reviews','limits','audit','shares'] loop
    execute format('alter table paw.%I enable row level security',t);
    execute format('grant all on paw.%I to service_role',t);
  end loop;
end $$;
grant usage,select on all sequences in schema paw to service_role;
create policy member_self on public.members for select to authenticated using
 (space='00000000-0000-0000-0000-000000000000' and actor=(select auth.uid()));
create policy plan_self on public.plans for select to authenticated using
 (space='00000000-0000-0000-0000-000000000000' and actor=(select auth.uid()));
create policy entry_self on public.ledger for select to authenticated using
 (space='00000000-0000-0000-0000-000000000000' and actor=(select auth.uid()));
create policy own_org on public.organizations for select to authenticated using
 (space='00000000-0000-0000-0000-000000000000' and owner_id=(select auth.uid()));
create policy own_animals on public.animals for select to authenticated using
 (space='00000000-0000-0000-0000-000000000000' and shelter in (select id from public.organizations where owner_id=(select auth.uid())));
create policy own_campaigns on public.campaigns for select to authenticated using
 (space='00000000-0000-0000-0000-000000000000' and sponsor in (select id from public.organizations where owner_id=(select auth.uid())));

-- API transcodes permitted photos to WebP. Photos are private until approved.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values('rescue-photos','rescue-photos',false,300000,array['image/webp']);
