-- 소리블룸 보호 조치 (2026-12) — Supabase SQL Editor에서 한 번 실행
-- 표에 대한 공개 접근을 모두 막고, 앱은 아래 서버 함수로만 읽고 쓴다.
--   부모 화면: 자기 코드의 설정 읽기 · 결과 보내기 · 자기 결과 읽기
--   선생님 화면: '선생님 열쇠'가 맞을 때만 전체 목록 · 저장 · 삭제
create extension if not exists pgcrypto with schema extensions;

create table if not exists soribloom_secret (id int primary key default 1, key_hash text not null);
alter table soribloom_secret enable row level security;
insert into soribloom_secret (id, key_hash) values (1, '__KEY_HASH__')
  on conflict (id) do update set key_hash = excluded.key_hash;

drop policy if exists "sbc read"   on soribloom_child;
drop policy if exists "sbc insert" on soribloom_child;
drop policy if exists "sbc update" on soribloom_child;
drop policy if exists "sbc delete" on soribloom_child;
drop policy if exists "sbr read"   on soribloom_result;
drop policy if exists "sbr insert" on soribloom_result;
revoke all on soribloom_child, soribloom_result, soribloom_secret from anon, authenticated;

create or replace function sb_is_teacher(p_key text) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select exists (select 1 from soribloom_secret
                 where id = 1 and key_hash = encode(extensions.digest(coalesce(p_key, ''), 'sha256'), 'hex'));
$$;
revoke execute on function sb_is_teacher(text) from public, anon, authenticated;

create or replace function sb_get_child(p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select data from soribloom_child where code = p_code;
$$;

create or replace function sb_add_result(p_code text, p_at timestamptz, p_data jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from soribloom_child where code = p_code) then return false; end if;
  if length(p_data::text) > 200000 then return false; end if;
  if exists (select 1 from soribloom_result where code = p_code and at = p_at) then return true; end if;
  insert into soribloom_result (code, at, data) values (p_code, p_at, p_data);
  return true;
end $$;

create or replace function sb_child_results(p_code text) returns table (at timestamptz, data jsonb)
language sql stable security definer set search_path = public as $$
  select r.at, r.data from soribloom_result r where r.code = p_code order by r.at desc limit 200;
$$;

create or replace function sb_t_list(p_key text) returns setof jsonb
language plpgsql stable security definer set search_path = public, extensions as $$
begin
  if not sb_is_teacher(p_key) then raise exception 'not allowed' using errcode = '42501'; end if;
  return query select c.data from soribloom_child c order by c.updated_at desc;
end $$;

create or replace function sb_t_save(p_key text, p_code text, p_data jsonb) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not sb_is_teacher(p_key) then raise exception 'not allowed' using errcode = '42501'; end if;
  if p_code !~ '^[A-Z0-9]{6}$' or length(p_data::text) > 50000 then raise exception 'bad input'; end if;
  insert into soribloom_child (code, data, updated_at) values (p_code, p_data, now())
    on conflict (code) do update set data = excluded.data, updated_at = now();
  return true;
end $$;

create or replace function sb_t_delete(p_key text, p_code text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not sb_is_teacher(p_key) then raise exception 'not allowed' using errcode = '42501'; end if;
  delete from soribloom_child where code = p_code;
  return true;
end $$;

grant execute on function sb_get_child(text), sb_add_result(text, timestamptz, jsonb), sb_child_results(text),
  sb_t_list(text), sb_t_save(text, text, jsonb), sb_t_delete(text, text) to anon, authenticated;
