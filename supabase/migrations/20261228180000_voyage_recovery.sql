-- Single writer per voyage. A private browser key identifies a seat; an ephemeral
-- connection id addresses messages. Only key digests are retained on the server.
create table port_private.voyages (
  code text primary key default ('P'||upper(left(replace(gen_random_uuid()::text,'-',''),12))),
  channel_id uuid not null default gen_random_uuid(),
  seats jsonb not null,
  leader smallint not null default 0,
  epoch integer not null default 1,
  revision integer not null default 0,
  serial bigint not null default 0,
  expires_at timestamptz not null default (now()+interval '8 hours')
);
create index voyages_expiry on port_private.voyages(expires_at);
create table port_private.voyage_saves (
  code text primary key references port_private.voyages(code) on delete cascade,
  board jsonb not null, trial jsonb
);
alter table port_private.voyages enable row level security;
alter table port_private.voyage_saves enable row level security;
revoke all on port_private.voyages,port_private.voyage_saves from public, anon, authenticated;

create function port_private.voyage(request jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  room port_private.voyages;
  op text := request->>'op';
  tab_id uuid := (request->>'tab')::uuid;
  proof text := encode(sha256(uuid_send((request->>'key')::uuid)),'hex');
  expected integer := coalesce((request->>'rev')::integer,-1);
  term integer := coalesce((request->>'epoch')::integer,-1);
  seat integer := -1;
  previous uuid;
  i integer;
  member jsonb;
  roster jsonb := '[]'::jsonb;
  elected integer := -1;
  priority integer := -1;
  weight integer;
  clock_s bigint;
  standby bigint;
  packet jsonb := request->'board';
  progress jsonb := request->'trial';
  reply jsonb;
  rejected boolean := false;
  full_sync boolean := false;
begin
  if op is null or op not in ('create','enter','pulse','read','write','checkpoint','detach','close') or proof is null or tab_id is null then
    return '{"error":"invalid"}';
  end if;
  if op in ('write','create') and (
    coalesce(jsonb_typeof(packet->'s'),'')<>'object' or
    coalesce(jsonb_array_length(packet->'s'->'p'),-1)<>3 or
    octet_length(packet::text)>524288) then return '{"error":"invalid_board"}'; end if;
  if op='checkpoint' and (coalesce(jsonb_typeof(progress->'events'),'')<>'array' or
    coalesce((progress->>'clock')::integer,-1) not between 0 and 90000 or
    octet_length(progress::text)>393216) then return '{"error":"invalid_trial"}'; end if;

  if op='create' then
    perform pg_advisory_xact_lock(270712);
    delete from port_private.voyages where expires_at<=clock_timestamp();
    if (select count(*) from port_private.voyages)>=256 then return '{"error":"capacity"}'; end if;
    room.seats:='[]';
    for i in 0..2 loop
      member:=case when (packet->'s'->'p'->i->>'bot')::boolean then '{"bot":true}'::jsonb else '{}'::jsonb end;
      room.seats:=room.seats||jsonb_build_array(member);
    end loop;
    if room.seats->0 ? 'bot' or (room.seats->1 ? 'bot' and room.seats->2 ? 'bot') then return '{"error":"invalid_board"}'; end if;
    insert into port_private.voyages(seats) values (room.seats) returning * into room;
    insert into port_private.voyage_saves(code,board) values(room.code,packet);
    seat:=0;
  else
    select * into room from port_private.voyages where code=request->>'code' for update;
    if not found then return '{"error":"missing"}'; end if;
    if room.expires_at<=clock_timestamp() then
      delete from port_private.voyages where code=room.code;
      return '{"error":"missing"}';
    end if;
    for i in 0..2 loop
      if room.seats->i->>'proof'=proof then seat:=i;exit;end if;
    end loop;
    if op='enter' and seat<0 then
      for i in 1..2 loop
        if room.seats->i='{}'::jsonb then seat:=i;exit;end if;
      end loop;
      if seat<0 then return '{"error":"full"}'; end if;
    elsif seat<0 then return '{"error":"denied"}';
    end if;
    if op<>'enter' and room.seats->seat->>'id' is distinct from tab_id::text then return '{"error":"replaced"}'; end if;
    if op='close' then
      if seat<>0 then return '{"error":"denied"}'; end if;
      delete from port_private.voyages where code=room.code;
      return '{"closed":true}';
    end if;
  end if;

  clock_s:=floor(extract(epoch from clock_timestamp()))::bigint;
  previous:=(room.seats->room.leader->>'id')::uuid;
  member:=room.seats->seat;
  standby:=case when coalesce((request->>'hidden')::boolean,false)
    then coalesce((member->>'hidden')::bigint,clock_s) else null end;
  member:=case when op='detach' then jsonb_build_object('proof',proof)
    else jsonb_build_object('proof',proof,'id',tab_id,'seen',clock_s,'hidden',standby) end;
  room.seats:=jsonb_set(room.seats,array[seat::text],member);

  -- Prefer the current responsive leader. A foreground player can take over
  -- from a suspended tab, without evicting the previous captain from the game.
  for i in 0..2 loop
    member:=room.seats->i;
    if member ? 'bot' then roster:=roster||jsonb_build_array('bot'::text);
    elsif not (member ? 'proof') then roster:=roster||jsonb_build_array('open'::text);
    elsif coalesce((member->>'seen')::bigint,0)<=clock_s-11 then
      roster:=roster||jsonb_build_array('away'::text);
    else
      roster:=roster||jsonb_build_array(member->>'id');
      weight:=case when coalesce((member->>'hidden')::bigint,clock_s)<=clock_s-12 then 0 else 2 end
             +case when room.leader=i then 1 else 0 end;
      if weight>priority then priority:=weight; elected:=i; end if;
    end if;
  end loop;
  if room.leader<>elected or previous is distinct from (room.seats->elected->>'id')::uuid then
    room.epoch:=room.epoch+1;
    room.leader:=elected;
  end if;
  if op in ('write','checkpoint') then
    if room.leader<>seat or term<>room.epoch or expected<>room.revision or
       (op='write' and request ? 'actor' and (request->>'member') is distinct from (roster->>((request->>'actor')::integer))) then
      rejected:=true;
    elsif op='write' then
      update port_private.voyage_saves set board=packet,trial=null where code=room.code;
      room.revision:=room.revision+1;
    else
      update port_private.voyage_saves set trial=progress where code=room.code
       and coalesce((trial->>'clock')::integer,0)<= (progress->>'clock')::integer
       and coalesce(jsonb_array_length(trial->'events'),0)<=jsonb_array_length(progress->'events');
    end if;
  end if;
  update port_private.voyages set seats=room.seats, leader=room.leader, epoch=room.epoch,
    revision=room.revision,serial=room.serial+1, expires_at=clock_timestamp()+interval '8 hours'
    where code=room.code returning * into room;
  reply:=jsonb_build_object('code',room.code,'endpoint',room.channel_id,'seat',seat,'leader',room.leader,
    'roster',roster,'rev',room.revision,'epoch',room.epoch,'serial',room.serial,'rejected',rejected);
  full_sync:=op in ('read','enter') or rejected or (op='pulse' and (term<>room.epoch or expected<>room.revision));
  if full_sync then
    select reply||jsonb_build_object('board',board,'trial',trial) into reply from port_private.voyage_saves where code=room.code;
  end if;
  return reply;
end
$$;
create function public.voyage(request jsonb) returns jsonb language sql security invoker
set search_path = '' as $$ select port_private.voyage(request) $$;
revoke all on function public.voyage(jsonb), port_private.voyage(jsonb) from public, anon, authenticated;
grant execute on function public.voyage(jsonb), port_private.voyage(jsonb) to anon;
