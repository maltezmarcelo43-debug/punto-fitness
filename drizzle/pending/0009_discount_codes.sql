-- PENDING / NOT APPLIED. Review and test on a copy of the database before running.
-- Discount codes for Punto Fitness. Additive only: it does NOT replace place_order,
-- place_member_order, admin_close_sale or admin_cancel_order.
--
-- How it works
--  * Admins manage codes in public.discount_codes (RLS: admin only).
--  * Customers check a code with preview_discount_code (read-only, throttled).
--  * Checkout with a code uses place_order_with_code / place_member_order_with_code,
--    which call the existing functions and then apply the code in the same transaction.
--    Checkout WITHOUT a code keeps using the existing functions unchanged.
--  * The code discount is applied on (subtotal - points discount) and stored in
--    orders.discount_code / orders.code_discount.
--  * Cancelling an order gives its use back (trigger below).
--
-- Known limitation (decision needed): admin_close_sale credits loyalty points on
-- subtotal - points_discount and does not know about code_discount, so a customer
-- also earns points on the part of the price the code removed. Fixing it means
-- replacing admin_close_sale; that is deliberately left out of this migration.

create table public.discount_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9-]{3,24}$'),
  kind text not null check (kind in ('percent', 'fixed')),
  value numeric(12,2) not null check (value > 0 and (kind <> 'percent' or value <= 100)),
  min_subtotal numeric(12,2) not null default 0 check (min_subtotal >= 0),
  max_uses integer check (max_uses is null or max_uses > 0),
  uses integer not null default 0 check (uses >= 0),
  expires_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.discount_codes enable row level security;
revoke all on public.discount_codes from public, anon, authenticated;
grant select, insert, update on public.discount_codes to authenticated;
grant all on public.discount_codes to service_role;
create policy "Admin read discount codes" on public.discount_codes for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin insert discount codes" on public.discount_codes for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin update discount codes" on public.discount_codes for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

-- Failed code attempts, used only to slow down guessing. Not readable by any client role.
create table public.discount_code_attempts (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now()
);
alter table public.discount_code_attempts enable row level security;
revoke all on public.discount_code_attempts from public, anon, authenticated;
grant all on public.discount_code_attempts to service_role;
create index discount_code_attempts_created_idx on public.discount_code_attempts (created_at);

alter table public.orders
  add column discount_code text,
  add column code_discount numeric(12,2) not null default 0 check (code_discount >= 0);

-- Internal: validates a code against a base amount. Optionally locks the row.
create or replace function public._resolve_discount_code(_code text, _base numeric, _lock boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_code text := upper(regexp_replace(coalesce(_code, ''), '\s', '', 'g'));
  v_row public.discount_codes%rowtype;
  v_discount numeric(12,2);
begin
  if v_code !~ '^[A-Z0-9-]{3,24}$' or _base is null or _base <= 0 then
    return jsonb_build_object('valid', false, 'message', 'El código no es válido.');
  end if;
  if _lock then
    select * into v_row from public.discount_codes where code = v_code for update;
  else
    select * into v_row from public.discount_codes where code = v_code;
  end if;
  if not found or not v_row.active then
    return jsonb_build_object('valid', false, 'message', 'El código no es válido.');
  end if;
  if v_row.expires_at is not null and v_row.expires_at <= now() then
    return jsonb_build_object('valid', false, 'message', 'El código ya venció.');
  end if;
  if v_row.max_uses is not null and v_row.uses >= v_row.max_uses then
    return jsonb_build_object('valid', false, 'message', 'El código ya alcanzó su límite de usos.');
  end if;
  if _base < v_row.min_subtotal then
    return jsonb_build_object('valid', false, 'message', 'Este código aplica en compras desde C$ ' || rtrim(to_char(v_row.min_subtotal, 'FM999999990.##'), '.') || '.');
  end if;
  v_discount := least(case when v_row.kind = 'percent' then round(_base * v_row.value / 100, 2) else v_row.value end, _base);
  if v_discount <= 0 then
    return jsonb_build_object('valid', false, 'message', 'El código no es válido.');
  end if;
  return jsonb_build_object('valid', true, 'discount', v_discount, 'code', v_row.code,
    'label', case when v_row.kind = 'percent' then rtrim(to_char(v_row.value, 'FM990.##'), '.') || '% de descuento'
                  else 'C$ ' || rtrim(to_char(v_row.value, 'FM999999990.##'), '.') || ' de descuento' end);
end $$;
revoke execute on function public._resolve_discount_code(text, numeric, boolean) from public, anon, authenticated;

create or replace function public._discount_code_throttled() returns boolean
language sql security definer set search_path = public as $$
  select count(*) >= 60 from public.discount_code_attempts where created_at > now() - interval '10 minutes'
$$;
revoke execute on function public._discount_code_throttled() from public, anon, authenticated;

create or replace function public._log_discount_code_failure() returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into public.discount_code_attempts default values;
  delete from public.discount_code_attempts where created_at < now() - interval '1 day';
end $$;
revoke execute on function public._log_discount_code_failure() from public, anon, authenticated;

-- Customer-facing check: "does this code work for this subtotal?" Read-only apart from the attempt log.
create or replace function public.preview_discount_code(_code text, _subtotal numeric) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_res jsonb;
begin
  if public._discount_code_throttled() then
    return jsonb_build_object('valid', false, 'message', 'Demasiados intentos. Inténtalo en unos minutos.');
  end if;
  v_res := public._resolve_discount_code(_code, _subtotal, false);
  if not (v_res->>'valid')::boolean then perform public._log_discount_code_failure(); end if;
  return v_res - 'code';
end $$;
revoke execute on function public.preview_discount_code(text, numeric) from public;
grant execute on function public.preview_discount_code(text, numeric) to anon, authenticated;

-- Applies a code to an order that was just created in this same transaction.
create or replace function public._apply_discount_code(_order_id uuid, _code text, _base numeric) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_res jsonb;
begin
  v_res := public._resolve_discount_code(_code, _base, true);
  if not (v_res->>'valid')::boolean then raise exception 'CODE_UNAVAILABLE'; end if;
  update public.orders set discount_code = v_res->>'code', code_discount = (v_res->>'discount')::numeric where id = _order_id;
  update public.discount_codes set uses = uses + 1 where code = v_res->>'code';
  return jsonb_build_object('discount_code', v_res->>'code', 'code_discount', (v_res->>'discount')::numeric);
end $$;
revoke execute on function public._apply_discount_code(uuid, text, numeric) from public, anon, authenticated;

-- Guest checkout with a code. An unknown/expired code returns {ok:false, code_error} BEFORE any order exists.
create or replace function public.place_order_with_code(
  _customer_name text, _phone text, _email text, _municipality text, _address text,
  _notes text, _contact_method text, _items jsonb, _code text
) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_pre jsonb; v_res jsonb;
begin
  if public._discount_code_throttled() then
    return jsonb_build_object('ok', false, 'code_error', 'Demasiados intentos con códigos. Inténtalo en unos minutos.');
  end if;
  v_pre := public._resolve_discount_code(_code, 1000000000, false);
  if not (v_pre->>'valid')::boolean then
    perform public._log_discount_code_failure();
    return jsonb_build_object('ok', false, 'code_error', v_pre->>'message');
  end if;
  v_res := public._place_order_core(_customer_name, _phone, _email, _municipality, _address, _notes, _contact_method, _items, null);
  if (v_res->>'duplicate')::boolean then return v_res; end if;
  return v_res || public._apply_discount_code((v_res->>'id')::uuid, _code, (v_res->>'subtotal')::numeric);
end $$;
revoke execute on function public.place_order_with_code(text,text,text,text,text,text,text,jsonb,text) from public;
grant execute on function public.place_order_with_code(text,text,text,text,text,text,text,jsonb,text) to anon, authenticated;

-- Signed-in checkout with points and a code. The code applies after the points discount.
create or replace function public.place_member_order_with_code(
  _customer_name text, _phone text, _email text, _municipality text, _address text,
  _notes text, _contact_method text, _items jsonb, _redeem_points integer, _code text
) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_pre jsonb; v_res jsonb;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  if public._discount_code_throttled() then
    return jsonb_build_object('ok', false, 'code_error', 'Demasiados intentos con códigos. Inténtalo en unos minutos.');
  end if;
  v_pre := public._resolve_discount_code(_code, 1000000000, false);
  if not (v_pre->>'valid')::boolean then
    perform public._log_discount_code_failure();
    return jsonb_build_object('ok', false, 'code_error', v_pre->>'message');
  end if;
  v_res := public.place_member_order(_customer_name, _phone, _email, _municipality, _address, _notes, _contact_method, _items, _redeem_points);
  if (v_res->>'duplicate')::boolean then return v_res; end if;
  return v_res || public._apply_discount_code(
    (v_res->>'id')::uuid, _code,
    (v_res->>'subtotal')::numeric - coalesce((v_res->>'points_discount')::numeric, 0));
end $$;
revoke execute on function public.place_member_order_with_code(text,text,text,text,text,text,text,jsonb,integer,text) from public, anon;
grant execute on function public.place_member_order_with_code(text,text,text,text,text,text,text,jsonb,integer,text) to authenticated;

-- Cancelling an order gives its code use back.
create or replace function public.release_discount_code_use() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.cancelled_at is not null and old.cancelled_at is null and new.discount_code is not null then
    update public.discount_codes set uses = greatest(uses - 1, 0) where code = new.discount_code;
  end if;
  return new;
end $$;
revoke execute on function public.release_discount_code_use() from public, anon, authenticated;
create trigger orders_release_discount_code after update of cancelled_at on public.orders
  for each row execute function public.release_discount_code_use();
