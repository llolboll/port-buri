-- Surface the optional rules in the existing lobby and in invitation previews.
-- Use the same private RPC, permissions, seat leases and stored JSON as 3.1.
CREATE OR REPLACE FUNCTION port_private.voyage(request jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  addressed integer;
  look jsonb;
  was_waiting boolean;
  can_launch boolean := true;
  nick text;
  taken text[] := array[]::text[];
begin
  -- The invitation preview cannot allocate a seat or reveal game state, private
  -- credentials, member names, tab ids or the realtime channel.
  if op='preview' then
    select * into room from port_private.voyages
      where code=request->>'code' and expires_at>clock_timestamp();
    if not found then return '{"error":"missing"}'; end if;
    for i in 0..2 loop
      member:=room.seats->i;
      roster:=roster||jsonb_build_array(case when member ? 'bot' then 'bot'
        when not (member ? 'proof') then 'open' else 'taken' end);
    end loop;
    return jsonb_build_object('slots',roster,'waiting',room.lobby is not null,
                             'settings',room.lobby->'settings');
  end if;
  if op is null or op not in ('create','enter','pulse','read','write','checkpoint','detach','close','ready','dress','vacate','release') or proof is null or tab_id is null then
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
    if request->'waiting'='true'::jsonb then
      room.lobby:=jsonb_build_object(
        'ready',jsonb_build_array(false,false,false),
        'looks',jsonb_build_array(null,null,null),
        'settings',jsonb_build_object(
          'mode',case when packet->'s'->>'mode' in ('0','1','2') then (packet->'s'->>'mode')::integer else 0 end,
          'size',jsonb_array_length(packet->'s'->'tiles'),
          'ai',case when packet->'s'->>'aiLevel' in ('0','1','2') then (packet->'s'->>'aiLevel')::integer else 1 end,
          'tempest',coalesce(packet#>>'{s,v}'='2' and jsonb_typeof(packet#>'{s,tempest}')='object',false),
          'calm',coalesce(packet->'s'->'calm'='true'::jsonb,false),
          'arena',case when packet->'s'->>'phase'='race' and packet#>>'{s,test,cause}'='friendly'
            and packet#>>'{s,test,type}' ~ '^([0-9]|1[0-5])$' then (packet#>>'{s,test,type}')::integer else -1 end,
          'series',case when packet#>>'{s,series,total}' in ('3','5','8','16') then (packet#>>'{s,series,total}')::integer else 1 end
        )
      );
    end if;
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
    -- A pre-3.2 browser cannot resolve a storm. Refuse it before it occupies a
    -- seat, even when reconnecting mid-voyage. Classic rooms remain compatible.
    if op='enter' and request->>'tempest' is distinct from '1' and (
      room.lobby#>>'{settings,tempest}'='true' or
      (room.lobby is null and exists (
        select 1 from port_private.voyage_saves v where v.code=room.code and v.board#>>'{s,v}'='2'
      ))) then
      return '{"error":"update"}';
    end if;
    if op='enter' and room.lobby is not null and request->>'client' is distinct from '3' then
      return '{"error":"update"}';
    end if;
    if op='enter' and seat<0 then
      if room.lobby is not null and request->>'prefer' in ('1','2') then
        seat:=(request->>'prefer')::integer;
        if room.seats->seat<>'{}'::jsonb then return '{"error":"occupied"}'; end if;
      else
        for i in 1..2 loop
          if room.seats->i='{}'::jsonb then seat:=i;exit;end if;
        end loop;
      end if;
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
  was_waiting:=room.lobby is not null;
  if was_waiting then
    if op='release' then
      if seat<>0 or coalesce(request->>'place','') not in ('1','2') then return '{"error":"denied"}'; end if;
      addressed:=(request->>'place')::integer;
      member:=room.seats->addressed;
      if member ? 'proof' and coalesce((member->>'seen')::bigint,0)<=clock_s-11 then
        room.seats:=jsonb_set(room.seats,array[addressed::text],'{}');
        room.lobby:=jsonb_set(room.lobby,array['looks',addressed::text],'null');
        room.lobby:=jsonb_set(room.lobby,array['ready',addressed::text],'false');
      end if;
    elsif op='vacate' and seat=0 then
      return '{"error":"denied"}';
    elsif op in ('create','enter','dress') then
      if op='enter' and room.seats->seat ? 'proof' then
        look:=room.lobby->'looks'->seat;
      else
        look:=request->'look';
      end if;
      if coalesce(look->>'skin','') !~ '^[0-5]$' or coalesce(look->>'sail','') !~ '^[0-3]$' then
        raise exception 'Invalid outfit' using errcode='22023';
      end if;
      nick:=btrim(left(regexp_replace(coalesce(look->>'nick',''),'[^a-zA-Zа-яА-ЯёЁіІїЇєЄґҐ0-9 _.\-]','','g'),16));
      if nick='' then nick:=(array['Риф','Искра','Клык','Веспа','Брасс','Морок'])[(look->>'skin')::integer+1]; end if;
      look:=jsonb_build_object('skin',(look->>'skin')::integer,'sail',(look->>'sail')::integer,'nick',nick);
      room.lobby:=jsonb_set(room.lobby,array['looks',seat::text],look);
      room.lobby:=jsonb_set(room.lobby,array['ready',seat::text],'false');
    elsif op='ready' then
      room.lobby:=jsonb_set(room.lobby,array['ready',seat::text],
        case when request->'value'='true'::jsonb then 'true'::jsonb else 'false'::jsonb end);
    elsif op='vacate' then
      room.lobby:=jsonb_set(room.lobby,array['looks',seat::text],'null');
      room.lobby:=jsonb_set(room.lobby,array['ready',seat::text],'false');
    end if;
  end if;
  member:=room.seats->seat;
  standby:=case when coalesce((request->>'hidden')::boolean,false)
    then coalesce((member->>'hidden')::bigint,clock_s) else null end;
  member:=case when op='vacate' and was_waiting then '{}'::jsonb when op='detach' then jsonb_build_object('proof',proof)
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
  if was_waiting then
    for i in 0..2 loop
      if roster->>i='bot' then continue; end if;
      if roster->>i in ('away','open') then
        room.lobby:=jsonb_set(room.lobby,array['ready',i::text],'false');
      end if;
      if room.lobby->'ready'->>i is distinct from 'true' then can_launch:=false; end if;
    end loop;
    if op='ready' and can_launch then
      select board into packet from port_private.voyage_saves where code=room.code for update;
      for i in 0..2 loop
        look:=room.lobby->'looks'->i;
        if roster->>i='bot' then
          look:=jsonb_build_object('skin',4,'sail',2,'nick','Бот Брасс');
        end if;
        nick:=look->>'nick';
        if lower(nick)=any(taken) then nick:=nick||' №'||(i+1)::text; end if;
        taken:=array_append(taken,lower(nick));
        packet:=jsonb_set(packet,array['s','p',i::text],
          (packet->'s'->'p'->i)||jsonb_build_object('name',nick,'skin',look->'skin','sail',look->'sail'));
      end loop;
      update port_private.voyage_saves set board=packet where code=room.code;
      room.lobby:=null;
      room.revision:=room.revision+1;
    end if;
  end if;
  if op in ('write','checkpoint') then
    if was_waiting or room.leader<>seat or term<>room.epoch or expected<>room.revision or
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
  update port_private.voyages set seats=room.seats,lobby=room.lobby, leader=room.leader, epoch=room.epoch,
    revision=room.revision,serial=room.serial+1, expires_at=clock_timestamp()+interval '8 hours'
    where code=room.code returning * into room;
  reply:=jsonb_build_object('code',room.code,'endpoint',room.channel_id,'seat',seat,'leader',room.leader,
    'roster',roster,'rev',room.revision,'lobby',room.lobby,'epoch',room.epoch,'serial',room.serial,'rejected',rejected);
  full_sync:=room.lobby is null and (op in ('read','enter','ready','dress','release','vacate')
    or rejected or (op='pulse' and (term<>room.epoch or expected<>room.revision)));
  if full_sync then
    select reply||jsonb_build_object('board',board,'trial',trial) into reply from port_private.voyage_saves where code=room.code;
  end if;
  return reply;
end
$function$;
