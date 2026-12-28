-- Only the random invitation, a WebRTC endpoint and its revocation token are retained.
create schema if not exists port_private;
revoke all on schema port_private from public, anon, authenticated;
grant usage on schema port_private to anon;

create table port_private.rooms (
  code text primary key default ('P' || upper(left(replace(gen_random_uuid()::text, '-', ''),12))),
  endpoint uuid not null default gen_random_uuid(),
  revoke_token uuid unique not null default gen_random_uuid(),
  expires_at timestamptz not null default (now()+interval '8 hours')
);
create index rooms_expiry on port_private.rooms(expires_at);
alter table port_private.rooms enable row level security;
revoke all on port_private.rooms from public, anon, authenticated;

-- The caller cannot choose or overwrite another host's code, expiry or endpoint.
create function port_private.open_room() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare room port_private.rooms;
begin
  perform pg_advisory_xact_lock(252509);
  delete from port_private.rooms where expires_at <= now();
  if (select count(*) from port_private.rooms) >= 512 then
    return null;
  end if;
  insert into port_private.rooms default values returning * into room;
  return jsonb_build_object('code',room.code,'endpoint',room.endpoint,'token',room.revoke_token);
end
$$;

create function port_private.find_room(invitation text) returns uuid
language sql stable security definer set search_path = '' as $$
  select endpoint from port_private.rooms where code=invitation and expires_at > now()
$$;

create function port_private.close_room(token uuid) returns void
language sql security definer set search_path = '' as $$
  delete from port_private.rooms where revoke_token=token
$$;

create function public.open_room() returns jsonb
language sql security invoker set search_path = '' as $$ select port_private.open_room() $$;
create function public.find_room(invitation text) returns uuid
language sql stable security invoker set search_path = '' as $$ select port_private.find_room(invitation) $$;
create function public.close_room(token uuid) returns void
language sql security invoker set search_path = '' as $$ select port_private.close_room(token) $$;

revoke all on function port_private.open_room(), port_private.find_room(text), port_private.close_room(uuid),
  public.open_room(), public.find_room(text), public.close_room(uuid) from public, anon, authenticated;
grant execute on function port_private.open_room(), port_private.find_room(text), port_private.close_room(uuid),
  public.open_room(), public.find_room(text), public.close_room(uuid) to anon;
