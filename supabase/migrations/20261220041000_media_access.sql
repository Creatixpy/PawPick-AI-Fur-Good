-- Non-owner reads of uploaded photographs must not run the account-opening
-- RPC, settle plans, aggregate the ledger or materialize other profiles.
-- An unpublished upload is accessible to its owner through the server's
-- scoped mediaOwner prefix even before the profile exists.
create function public.paw_can_view_media(w uuid, u uuid, object_key text)
returns boolean language sql stable security invoker set search_path = '' as $$
  select w is not null
    and u is not null
    and object_key is not null
    and (w = '00000000-0000-0000-0000-000000000000' or w = u)
    and object_key ~ '^[a-zA-Z0-9_-]{24}_[a-f0-9]{64}\.webp$'
    and exists (
      select 1
      from public.animals a
      join public.organizations o on o.space = a.space and o.id = a.shelter
      where a.space = w
        and ('/api/media/' || object_key) = any(a.photos)
        and (
          (a.status = 'live' and o.verified)
          or o.owner_id = u
          or exists (
            select 1 from public.members m
            where m.space = w and m.actor = u
              and m.role = 'admin' and not m.blocked
          )
        )
    );
$$;

revoke all on function public.paw_can_view_media(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.paw_can_view_media(uuid, uuid, text) to service_role;
