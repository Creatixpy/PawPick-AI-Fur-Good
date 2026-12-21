-- Read-only audit for the dedicated PawPick database, after migration 11.
-- Run in the project's SQL editor. Returns counts and booleans only.
-- Check effective privileges, including inherited permissions and column grants.
with relations as (
  select c.oid, c.relrowsecurity
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname in ('public', 'paw') and c.relkind in ('r', 'p')
), routines as (
  select p.oid, p.prosecdef
  from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and starts_with(p.proname, 'paw_')
)
select
  (select count(*) from supabase_migrations.schema_migrations) as migrations,
  (select count(*) from relations) as tables,
  (select count(*) from relations where relrowsecurity) as with_rls,
  (select count(*) from relations where
    has_table_privilege('anon', oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
    or has_any_column_privilege('anon', oid, 'SELECT,INSERT,UPDATE,REFERENCES')
  ) as anonymous_access,
  (select count(*) from relations where
    has_table_privilege('authenticated', oid, 'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
    or has_any_column_privilege('authenticated', oid, 'INSERT,UPDATE,REFERENCES')
  ) as authenticated_mutations,
  (select count(*) from routines where
    has_function_privilege('anon', oid, 'execute')
    or has_function_privilege('authenticated', oid, 'execute')
  ) as client_rpc,
  (select count(*) from routines where has_function_privilege('service_role', oid, 'execute')) as server_rpc,
  (select count(*) from routines where prosecdef) as definer_rpc,
  (select not public from storage.buckets where id = 'rescue-photos') as private_bucket,
  public.paw_can_view_media(
    '00000000-0000-0000-0000-000000000000', gen_random_uuid(),
    repeat('x', 24) || '_' || repeat('a', 64) || '.webp'
  ) as invented_object_allowed;
