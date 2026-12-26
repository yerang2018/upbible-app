-- 함께 통독. 2026-12-27 운영 서버(upbible)에 적용했습니다. 확인은 supabase/tests/reading_groups.sql을 씁니다.
-- 서로에게 보이는 것은 별명과 통독 진도뿐이며, 표는 아래 함수로만 읽고 씁니다.
create table if not exists public.reading_groups (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null check (char_length(name) between 1 and 20)
    constraint clean_group_name check (regexp_replace(name, '[^가-힣a-zA-Z]', '', 'g') !~* '씨발|시발|씨팔|씹|병신|븅신|새끼|지랄|좆|존나|썅|느금|니애미|엠창|창녀|걸레|보지|자지|섹스|야동|강간|한남충|김치녀|fuck|shit|bitch|dick|pussy|porn|sex|nigger'),
  owner_id uuid references auth.users(id) on delete set null,
  blocked uuid[] not null default '{}', -- 내보낸 사람. 같은 초대 코드로 다시 들어올 수 없습니다.
  created_at timestamptz not null default now()
);
create table if not exists public.reading_group_members (
  group_id uuid not null references public.reading_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 12)
    constraint clean_nickname check (regexp_replace(nickname, '[^가-힣a-zA-Z]', '', 'g') !~* '씨발|시발|씨팔|씹|병신|븅신|새끼|지랄|좆|존나|썅|느금|니애미|엠창|창녀|걸레|보지|자지|섹스|야동|강간|한남충|김치녀|fuck|shit|bitch|dick|pussy|porn|sex|nigger'),
  percent numeric(4,1) not null default 0 check (percent between 0 and 100),
  day_number int not null default 0 check (day_number between 0 and 365),
  today_read int not null default 0 check (today_read between 0 and 31103),
  progress_date date,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index if not exists reading_group_members_user on public.reading_group_members (user_id);

alter table public.reading_groups enable row level security;
alter table public.reading_group_members enable row level security;
revoke all on public.reading_groups, public.reading_group_members from anon, authenticated;

create or replace function public.create_reading_group(group_name text, member_nickname text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare caller uuid := auth.uid(); new_id uuid;
begin
  if caller is null then raise exception 'authentication required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(caller::text, 0));
  if (select count(*) from public.reading_group_members where user_id = caller) >= 5 then raise exception 'too many groups'; end if;
  insert into public.reading_groups (code, name, owner_id)
    values (upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)), btrim(group_name), caller) returning id into new_id;
  insert into public.reading_group_members (group_id, user_id, nickname) values (new_id, caller, btrim(member_nickname));
  return new_id;
end; $$;

create or replace function public.join_reading_group(invite_code text, member_nickname text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare caller uuid := auth.uid(); found_id uuid;
begin
  if caller is null then raise exception 'authentication required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(caller::text, 0));
  select id into found_id from public.reading_groups where code = upper(btrim(invite_code)) for update;
  if found_id is null then raise exception 'group not found'; end if;
  if exists (select 1 from public.reading_group_members where group_id = found_id and user_id = caller) then return found_id; end if;
  if exists (select 1 from public.reading_groups where id = found_id and caller = any (blocked)) then raise exception 'blocked from group'; end if;
  if (select count(*) from public.reading_group_members where user_id = caller) >= 5 then raise exception 'too many groups'; end if;
  if (select count(*) from public.reading_group_members where group_id = found_id) >= 30 then raise exception 'group is full'; end if;
  insert into public.reading_group_members (group_id, user_id, nickname) values (found_id, caller, btrim(member_nickname));
  return found_id;
end; $$;

-- 본인이 나가거나, 방을 만든 사람이 다른 사람을 내보냅니다. 내보낸 사람은 다시 들어올 수 없습니다. 아무도 남지 않으면 방을 지웁니다.
create or replace function public.leave_reading_group(target_group uuid, target_member uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare caller uuid := auth.uid(); target uuid := coalesce(target_member, auth.uid());
begin
  if caller is null then raise exception 'authentication required'; end if;
  perform 1 from public.reading_groups where id = target_group for update;
  if target <> caller and not exists (select 1 from public.reading_groups where id = target_group and owner_id = caller) then
    raise exception 'not allowed';
  end if;
  delete from public.reading_group_members where group_id = target_group and user_id = target;
  if not found then raise exception 'member not found'; end if;
  if target <> caller then
    update public.reading_groups set blocked = array_append(blocked, target) where id = target_group;
  end if;
  if target = caller then
    update public.reading_groups set owner_id = (select user_id from public.reading_group_members
      where group_id = target_group order by joined_at, user_id limit 1) where id = target_group and owner_id = caller;
  end if;
  delete from public.reading_groups g where g.id = target_group
    and not exists (select 1 from public.reading_group_members m where m.group_id = g.id);
end; $$;

create or replace function public.share_reading_progress(new_percent numeric, new_day int, new_today int, on_date date)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  update public.reading_group_members set percent = new_percent, day_number = new_day, today_read = new_today, progress_date = on_date
    where user_id = auth.uid();
end; $$;

create or replace function public.my_reading_groups()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'code', g.code, 'name', g.name, 'isOwner', g.owner_id is not distinct from auth.uid(),
    'members', (select jsonb_agg(jsonb_build_object('id', m.user_id, 'nickname', m.nickname, 'percent', m.percent, 'day', m.day_number,
      'today', m.today_read, 'date', m.progress_date, 'me', m.user_id = auth.uid()) order by m.percent desc, m.joined_at)
      from public.reading_group_members m where m.group_id = g.id)) order by g.created_at), '[]'::jsonb)
  from public.reading_groups g
  where auth.uid() is not null
    and exists (select 1 from public.reading_group_members mine where mine.group_id = g.id and mine.user_id = auth.uid());
$$;

revoke all on function public.create_reading_group(text, text), public.join_reading_group(text, text), public.leave_reading_group(uuid, uuid),
  public.share_reading_progress(numeric, int, int, date), public.my_reading_groups() from public, anon;
grant execute on function public.create_reading_group(text, text), public.join_reading_group(text, text), public.leave_reading_group(uuid, uuid),
  public.share_reading_progress(numeric, int, int, date), public.my_reading_groups() to authenticated;
