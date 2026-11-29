-- Pairy · C-4 구매/정산 서버 검증 강화 (2026-07-28)
--
-- 1) 무료 구매 직접 INSERT 는 실제 공개 무료 틀만 허용한다.
--    기존 정책은 amount=0/status=completed 만 확인해 유료 틀 ID로 무료 구매행을
--    위조할 수 있었다.
-- 2) 정산 신청 직접 INSERT 를 회수하고 SECURITY DEFINER RPC 하나로 제한한다.
--    RPC 는 사용자별 프로필 행을 잠가 동시 신청을 직렬화한 뒤, 완료 매출 건별
--    floor(80%) 합계에서 non-rejected 신청액을 빼 서버 잔액을 강제한다.
-- 3) 사용자별 request_id 를 멱등 앵커로 삼아 응답 유실·재시도가 신청행을
--    중복 생성하지 못하게 한다.
--
-- ⚠ 라이브 적용은 백업 후 사용자가 수행한다(침묵 적용 금지).

begin;

-- ============================================================
-- C-4a · 무료 구매 위조 차단
-- ============================================================
drop policy if exists "Users can record free purchases" on public.purchases;

create policy "Users can record verified free purchases"
  on public.purchases
  for insert
  to authenticated
  with check (
    buyer_id = (select auth.uid())
    and amount = 0
    and status = 'completed'
    and exists (
      select 1
      from public.templates as template
      where template.id = purchases.template_id
        and template.is_public is true
        and template.pricing_type = 'free'
        and template.price = 0
    )
  );

-- 정산 잔액 집계의 완료 구매 → 틀 조인을 지원한다.
create index if not exists idx_purchases_completed_template
  on public.purchases(template_id)
  include (amount)
  where status = 'completed';

-- ============================================================
-- C-4b · 정산 신청 서버 검증
-- ============================================================
drop policy if exists "Users insert own payout requests" on public.payout_requests;

-- 기존 신청은 고유 request_id 로 백필하고, 이후 클라이언트 요청은 RPC 가 전달한
-- request_id 를 기록한다. 기본값은 운영/service_role 의 수동 기록 호환용이다.
alter table public.payout_requests
  add column if not exists request_id uuid;

update public.payout_requests
   set request_id = gen_random_uuid()
 where request_id is null;

alter table public.payout_requests
  alter column request_id set default gen_random_uuid(),
  alter column request_id set not null;

create unique index if not exists uq_payout_requests_user_request_id
  on public.payout_requests(user_id, request_id);

-- Supabase 기본 테이블 GRANT 를 포함해 직접 INSERT 경로를 닫는다.
revoke insert on table public.payout_requests from anon, authenticated;
revoke insert (
  id,
  request_id,
  user_id,
  amount,
  bank_name,
  account_number,
  account_holder,
  status,
  processed_at,
  created_at
) on public.payout_requests from anon, authenticated;

-- 이 파일의 이전 초안이 수동 적용된 환경에서도 비멱등 4-인자 overload 를 남기지 않는다.
drop function if exists public.request_payout(integer, text, text, text);

create or replace function public.request_payout(
  p_request_id uuid,
  p_amount integer,
  p_bank_name text,
  p_account_number text,
  p_account_holder text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_minimum_amount constant integer := 10000;
  v_bank_name text := btrim(p_bank_name);
  v_account_number text := btrim(p_account_number);
  v_account_holder text := btrim(p_account_holder);
  v_net_earnings numeric := 0;
  v_reserved numeric := 0;
  v_available numeric := 0;
  v_request public.payout_requests;
begin
  if v_uid is null then
    raise exception using
      errcode = '28000',
      message = 'PAYOUT_AUTH_REQUIRED';
  end if;

  if p_request_id is null then
    raise exception using
      errcode = '22023',
      message = 'PAYOUT_REQUEST_ID_REQUIRED';
  end if;

  -- 사용자별 직렬화 앵커. 대기 후 아래 집계가 선행 신청을 포함해 다시 계산된다.
  perform 1
  from public.profiles
  where id = v_uid
  for update;

  if not found then
    raise exception using
      errcode = 'P0002',
      message = 'PAYOUT_PROFILE_NOT_FOUND';
  end if;

  -- 응답 유실 후 같은 요청을 재전송하면 기존 영수증만 반환한다.
  -- 같은 키에 다른 payload 를 붙이는 것은 새 신청으로 해석하지 않고 명시적으로 거부한다.
  select *
    into v_request
  from public.payout_requests
  where user_id = v_uid
    and request_id = p_request_id
  for update;

  if found then
    if (
      v_request.amount = p_amount
      and (v_request.bank_name is not distinct from v_bank_name)
      and (v_request.account_number is not distinct from v_account_number)
      and (v_request.account_holder is not distinct from v_account_holder)
    ) then
      return jsonb_build_object(
        'id', v_request.id,
        'request_id', v_request.request_id,
        'amount', v_request.amount,
        'status', v_request.status,
        'processed_at', v_request.processed_at,
        'created_at', v_request.created_at
      );
    end if;

    raise exception using
      errcode = '22023',
      message = 'PAYOUT_IDEMPOTENCY_CONFLICT';
  end if;

  if p_amount is null or p_amount < v_minimum_amount then
    raise exception using
      errcode = '22023',
      message = 'PAYOUT_MINIMUM_NOT_MET';
  end if;

  if (
    v_bank_name is null
    or v_bank_name not in (
      '국민은행',
      '신한은행',
      '우리은행',
      '하나은행',
      'IBK기업은행',
      '농협은행',
      '카카오뱅크',
      '토스뱅크',
      'SC제일은행',
      '케이뱅크'
    )
  ) then
    raise exception using
      errcode = '22023',
      message = 'PAYOUT_INVALID_BANK';
  end if;

  if (
    v_account_number is null
    or char_length(v_account_number) < 10
    or char_length(v_account_number) > 30
    or v_account_number !~ '^[0-9]+$'
  ) then
    raise exception using
      errcode = '22023',
      message = 'PAYOUT_INVALID_ACCOUNT_NUMBER';
  end if;

  if (
    v_account_holder is null
    or char_length(v_account_holder) < 2
    or char_length(v_account_holder) > 50
    or v_account_holder ~ '[[:cntrl:]]'
  ) then
    raise exception using
      errcode = '22023',
      message = 'PAYOUT_INVALID_ACCOUNT_HOLDER';
  end if;

  -- KRW 정본: 판매 건별 creator net 을 floor(gross * 80%) 한 뒤 합산한다.
  -- 합계 후 floor 와 결과가 다를 수 있으므로 클라이언트도 같은 건별 규칙을 사용한다.
  select coalesce(sum(floor(purchase.amount * 0.80)), 0)
    into v_net_earnings
  from public.purchases as purchase
  join public.templates as template
    on template.id = purchase.template_id
  where template.creator_id = v_uid
    and purchase.status = 'completed'
    and purchase.amount > 0;

  select coalesce(sum(request.amount), 0)
    into v_reserved
  from public.payout_requests as request
  where request.user_id = v_uid
    and request.status <> 'rejected';

  v_available := greatest(v_net_earnings - v_reserved, 0);

  if p_amount > v_available then
    raise exception using
      errcode = '22023',
      message = 'PAYOUT_INSUFFICIENT_BALANCE';
  end if;

  insert into public.payout_requests (
    request_id,
    user_id,
    amount,
    bank_name,
    account_number,
    account_holder,
    status
  )
  values (
    p_request_id,
    v_uid,
    p_amount,
    v_bank_name,
    v_account_number,
    v_account_holder,
    'pending'
  )
  returning * into v_request;

  -- 계좌 PII 는 운영 원장에만 보관하고 브라우저에는 정산 영수증 최소 필드만 반환한다.
  return jsonb_build_object(
    'id', v_request.id,
    'request_id', v_request.request_id,
    'amount', v_request.amount,
    'status', v_request.status,
    'processed_at', v_request.processed_at,
    'created_at', v_request.created_at
  );
end;
$$;

revoke all on function public.request_payout(uuid, integer, text, text, text)
  from public, anon, authenticated;
grant execute on function public.request_payout(uuid, integer, text, text, text)
  to authenticated;

comment on function public.request_payout(uuid, integer, text, text, text) is
  'C-4 정산 신청 정본. 사용자별 request_id 멱등·직렬화 후 완료 매출 건별 floor(80%)에서 non-rejected 예약액을 차감하고 최소 10,000원·은행정보를 검증한다.';

commit;

-- 검증 (각각 실제 authenticated 토큰으로 REST/RPC 호출):
--   1) paid/private 틀에 amount=0 completed 구매 INSERT → 42501
--      public + free + price=0 틀만 성공
--   2) payout_requests 직접 INSERT → 42501
--   3) request_payout(9999, ...) → PAYOUT_MINIMUM_NOT_MET
--   4) 잔액 초과 → PAYOUT_INSUFFICIENT_BALANCE
--   5) 동일 사용자가 합계 잔액을 넘는 2건을 동시에 호출 → 최대 1건만 성공
--   6) 같은 request_id+payload 재호출 → 같은 id 반환 / payload 변경 → PAYOUT_IDEMPOTENCY_CONFLICT
--      anon request_payout(...) → permission denied 도 함께 확인
