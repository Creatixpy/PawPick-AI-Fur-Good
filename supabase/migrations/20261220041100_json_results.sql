-- Five existing routines return literal JSON on short-circuit paths.
-- Make their text -> jsonb conversion explicit for plpgsql_check. Use only
-- the fixed, versioned routines below, with an exact count per routine.
-- This avoids copying hundreds of lines of business logic into a type fix.
do $migration$
declare
  item record;
  definition text;
  pattern constant text := $pattern$return ('\{[^']+\}');$pattern$;
begin
  for item in select * from (values
    ('public.paw_act(uuid,uuid,text,jsonb)'::regprocedure, 40),
    ('public.paw_case(uuid,uuid,text,jsonb)'::regprocedure, 3),
    ('public.paw_cover(uuid,uuid,text,jsonb)'::regprocedure, 6),
    ('public.paw_open(uuid,uuid)'::regprocedure, 1),
    ('public.paw_snapshot(uuid,uuid)'::regprocedure, 1)
  ) as fixes(routine, expected)
  loop
    definition := pg_catalog.pg_get_functiondef(item.routine);
    if pg_catalog.regexp_count(definition, pattern, 1, 'i') <> item.expected then
      raise exception 'Review unexpected JSON return definitions in %', item.routine;
    end if;
    execute pg_catalog.regexp_replace(
      definition, pattern, $replacement$return \1::jsonb;$replacement$, 'gi'
    );
  end loop;
end;
$migration$;
