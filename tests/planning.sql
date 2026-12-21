-- Only run inside the disposable test from tests/ledger.py. Synthetic actions
-- check arithmetic and payload size. This is a single database transaction,
-- not a user study, throughput benchmark, hosted quota test or money raised.
begin;
set local statement_timeout = '240s';

do $$
begin
  if current_setting('data_directory') <> '/tmp/pp'
     or current_setting('listen_addresses') <> ''
     or exists (select 1 from public.ledger where kind <> 'opening')
  then raise exception 'The planning case requires a fresh disposable fixture'; end if;
end $$;

create temp table fixture_totals as
  select pg_total_relation_size('public.ledger') as before_ledger;
grant select on fixture_totals to service_role;
set local role service_role;
update public.campaigns
  set budget = 10000, rate = 10
  where animal in ('milo','luna','kopi','nori','toby');

do $$
declare
  community constant uuid := '00000000-0000-0000-0000-000000000000';
  person uuid;
  pet text;
  receipt jsonb;
  bytes int;
  peak int := 0;
  total_bytes bigint := 0;
begin
  for i in 1..1000 loop
    person := gen_random_uuid();
    foreach pet in array array['milo','luna','kopi','nori','toby'] loop
      receipt := public.paw_act(community, person, 'simulated-network-' || i, jsonb_build_object(
        'type','pick', 'id','fund-' || pet, 'animal',pet, 'revision',1, 'quote',10, 'side',i % 2));
      if receipt->>'credited' is distinct from '10' then
        raise exception 'Missing simulated pick at participant % for %', i, pet;
      end if;
      bytes := octet_length(receipt::text);
      peak := greatest(peak,bytes);
      total_bytes := total_bytes + bytes;
    end loop;
    if i <= 20 then
      receipt := public.paw_act(community, person, 'simulated-network-' || i, jsonb_build_object(
        'type','donate', 'id','milo', 'amount',2000, 'monthly',false, 'request',gen_random_uuid()));
      if receipt->>'credited' is distinct from '2000' then
        raise exception 'Missing simulated direct gift';
      end if;
      bytes := octet_length(receipt::text);
      peak := greatest(peak,bytes);
      total_bytes := total_bytes + bytes;
    end if;
  end loop;
  perform set_config('test.mean_bytes',(total_bytes / 5020)::text,true);
  perform set_config('test.peak_bytes',peak::text,true);
end $$;

select jsonb_build_object(
  'actors', count(distinct actor),
  'picks', count(*) filter(where kind='pick'),
  'sponsor_sen', sum(amount) filter(where kind='pick'),
  'direct_gifts', count(*) filter(where kind='gift'),
  'direct_sen', sum(amount) filter(where kind='gift'),
  'total_sen', sum(amount),
  'exhausted', (select count(*) from public.campaigns where spent=budget),
  'spent_sen', (select sum(spent) from public.campaigns),
  'mean_rpc_bytes', current_setting('test.mean_bytes')::int,
  'max_rpc_bytes', current_setting('test.peak_bytes')::int,
  'ledger_growth_bytes', pg_total_relation_size('public.ledger') - (select before_ledger from fixture_totals)
)
from public.ledger
where kind <> 'opening';
rollback;
