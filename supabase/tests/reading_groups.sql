-- 함께 통독 서버 규칙 확인. 실제 사용자 계정은 쓰지 않으며 임시 행은 전부 rollback 합니다.
-- 아직 적용 전이면 begin 바로 뒤에 migrations/202612260001_reading_groups.sql 내용을 붙여 함께 실행할 수 있습니다.
begin;
select set_config('upbible_test.a', gen_random_uuid()::text, true), set_config('upbible_test.b', gen_random_uuid()::text, true);
insert into auth.users (id) values (current_setting('upbible_test.a')::uuid), (current_setting('upbible_test.b')::uuid);
set local role authenticated;
do $$
declare a text := current_setting('upbible_test.a'); b text := current_setting('upbible_test.b');
  g uuid; j jsonb; invite text; failed text := '';
begin
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a, true);
  begin perform public.create_reading_group('시 발', '가'); failed := failed || 'bad room name allowed; ';
  exception when check_violation then null; end;
  g := public.create_reading_group('우리 소그룹', '예시');
  j := public.my_reading_groups();
  invite := j->0->>'code';
  if jsonb_array_length(j) <> 1 or not (j->0->>'isOwner')::boolean then failed := failed || 'owner view; '; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b, true);
  if public.my_reading_groups() <> '[]'::jsonb then failed := failed || 'outsider sees group; '; end if;
  begin perform public.join_reading_group(invite, '병신'); failed := failed || 'bad nickname allowed; ';
  exception when check_violation then null; end;
  perform public.join_reading_group(lower(invite), '친구');
  perform public.share_reading_progress(1.5, 2, 30, current_date);
  j := public.my_reading_groups();
  if jsonb_array_length(j->0->'members') <> 2 or (j->0->'members'->0->>'percent')::numeric <> 1.5 then failed := failed || 'progress; '; end if;
  begin perform public.leave_reading_group(g, a::uuid); failed := failed || 'non-owner removed member; ';
  exception when raise_exception then null; end;
  begin perform 1 from public.reading_groups; failed := failed || 'direct table read; ';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a, true);
  perform public.leave_reading_group(g, b::uuid);
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b, true);
  begin perform public.join_reading_group(invite, '친구'); failed := failed || 'removed member rejoined; ';
  exception when raise_exception then null; end;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a, true);
  perform public.leave_reading_group(g);
  if public.my_reading_groups() <> '[]'::jsonb then failed := failed || 'empty group remains; '; end if;
  if failed <> '' then raise exception 'FAILED: %', failed; end if;
end $$;
reset role;
select '함께 통독 확인 통과' as result;
rollback;
