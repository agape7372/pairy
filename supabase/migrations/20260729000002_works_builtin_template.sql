-- Pairy · 내장 틀 작품의 서버 저장 (DESIGN §7, 2026-11-29)
--
-- 왜: 내장 틀(public/templates/<id>.json, src/lib/templates/catalog.ts)은 templates 행이 없어
--     works.template_id(uuid FK)로 가리킬 수 없었다. 그래서 내장 틀로 만든 작품은 브라우저에만 남았다.
-- 조치: works.builtin_template(text) 칸을 더하고, template_id 는 비워도 되게 한다.
--
-- 「둘 중 하나는 있어야 한다」는 CHECK 가 아니라 INSERT 트리거로 건다.
--   works_template_id_fkey 는 ON DELETE SET NULL 이라, CHECK 로 걸면 틀 삭제
--   (계정 삭제 시 lib/auth/profile.ts 의 templates delete 포함)가 그 틀을 쓴 작품 때문에 실패한다.
--
-- 권한: works 에는 컬럼 단위 GRANT 회수(20260712000001 의 profiles 방식)가 없어 테이블 GRANT 가
--   새 칸도 덮는다. 나중에 테이블 GRANT 를 회수하더라도 새 칸이 빠지지 않게 컬럼 GRANT 를 명시한다.
--   RLS(본인 행만 insert/update)는 기존 정책 그대로 적용된다.

begin;

alter table public.works
  add column if not exists builtin_template text;

alter table public.works
  alter column template_id drop not null;

-- 내장 틀 id 는 파일 이름 규칙(소문자 · 숫자 · 하이픈)만 받는다.
alter table public.works
  drop constraint if exists works_builtin_template_format;
alter table public.works
  add constraint works_builtin_template_format
  check (builtin_template is null or builtin_template ~ '^[a-z0-9][a-z0-9-]{0,63}$');

create or replace function public.require_work_template_source()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  if new.template_id is null and new.builtin_template is null then
    raise exception 'WORK_TEMPLATE_REQUIRED'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists require_work_template_source on public.works;
create trigger require_work_template_source
  before insert on public.works
  for each row
  execute function public.require_work_template_source();

grant insert (builtin_template), update (builtin_template)
  on public.works to authenticated;

commit;

-- 검증 (미실행 — 운영 DB 정지):
--   insert works {user_id: 본인, builtin_template: 'couple-magazine', title, editor_data} → 201
--   insert works {user_id: 본인, title, editor_data}                                  → 23514 WORK_TEMPLATE_REQUIRED
--   insert works {builtin_template: 'Bad Id!'}                                        → 23514 (format)
