-- Pairy · 자료 종류 「웹게임」 「웹앱」 (2026-11-29)
--
-- 왜: 주소만 올리는 링크 종류 둘을 더한다. 파일 없이 주소로 여는 자료라
--     값을 매기지 않고(유료 금지 · 가격 0), 주소가 꼭 있어야 한다.
--     첫 category 검사는 이름 없이 줄 안에 걸려 자동 이름 resources_category_check 다.

begin;

alter table public.resources
  drop constraint if exists resources_category_check;
alter table public.resources
  add constraint resources_category_check
  check (category in ('imeres', 'tretle', 'pairtl', 'sessionlog', 'cocofolia', 'webgame', 'webapp', 'program'));

alter table public.resources
  drop constraint if exists resources_link_kind_free;
alter table public.resources
  add constraint resources_link_kind_free
  check (category not in ('webgame', 'webapp') or (license <> 'paid' and price = 0));

alter table public.resources
  drop constraint if exists resources_link_kind_url;
alter table public.resources
  add constraint resources_link_kind_url
  check (category not in ('webgame', 'webapp') or external_url is not null);

commit;

-- 검증: (로그인) insert category='webgame', external_url=null → 23514
--       insert category='webapp', license='paid', price=1000 → 23514
