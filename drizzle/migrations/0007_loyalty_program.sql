alter table public.orders
  add column user_id uuid,
  add column points_redeemed integer not null default 0 check (points_redeemed >= 0),
  add column points_discount numeric(12,2) not null default 0 check (points_discount >= 0),
  add column points_earned integer,
  add column closed_at timestamptz,
  add column closed_by uuid,
  add column cancelled_at timestamptz,
  add column linked_by uuid,
  add column linked_at timestamptz;
create index orders_user_id_created_idx on public.orders (user_id, created_at desc);

create table public.loyalty_accounts (
  user_id uuid primary key,
  balance integer not null default 0 check (balance >= 0),
  reserved integer not null default 0 check (reserved >= 0),
  carry numeric(12,2) not null default 0 check (carry >= 0 and carry < 200),
  lifetime_earned integer not null default 0,
  updated_at timestamptz not null default now()
);
grant select on public.loyalty_accounts to authenticated;
grant all on public.loyalty_accounts to service_role;
alter table public.loyalty_accounts enable row level security;
create policy "Owners or admins read loyalty accounts" on public.loyalty_accounts for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create table public.loyalty_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  order_id uuid not null references public.orders(id),
  kind text not null check (kind in ('reserve','release','redeem','earn')),
  points integer not null check (points >= 0),
  amount numeric(12,2) not null default 0,
  carry_after numeric(12,2),
  actor uuid,
  created_at timestamptz not null default now(),
  unique (order_id, kind)
);
create index loyalty_ledger_user_created_idx on public.loyalty_ledger (user_id, created_at desc);
grant select on public.loyalty_ledger to authenticated;
grant all on public.loyalty_ledger to service_role;
alter table public.loyalty_ledger enable row level security;
create policy "Owners or admins read loyalty ledger" on public.loyalty_ledger for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

-- Loyalty columns and terminal statuses change only inside the loyalty RPCs.
create or replace function public.guard_order_loyalty() returns trigger language plpgsql set search_path = public as $$
begin
  if coalesce(current_setting('pf.loyalty', true), '') = 'on' then
    return coalesce(new, old);
  end if;
  if tg_op = 'DELETE' then
    if old.user_id is not null or old.points_redeemed > 0 or old.closed_at is not null then
      raise exception 'ORDER_LOCKED';
    end if;
    return old;
  end if;
  if new.user_id is distinct from old.user_id or new.points_redeemed <> old.points_redeemed
     or new.points_discount <> old.points_discount or new.points_earned is distinct from old.points_earned
     or new.closed_at is distinct from old.closed_at or new.closed_by is distinct from old.closed_by
     or new.cancelled_at is distinct from old.cancelled_at or new.linked_by is distinct from old.linked_by
     or new.linked_at is distinct from old.linked_at or new.subtotal <> old.subtotal then
    raise exception 'LOYALTY_FIELDS_LOCKED';
  end if;
  if new.status is distinct from old.status and (new.status in ('cerrado','cancelado') or old.status in ('cerrado','cancelado')) then
    raise exception 'USE_ORDER_ACTIONS';
  end if;
  return new;
end $$;
revoke execute on function public.guard_order_loyalty() from public, anon, authenticated;
create trigger orders_guard_loyalty before update or delete on public.orders
  for each row execute function public.guard_order_loyalty();

-- Shared order core; original place_order validation plus optional owner.
create or replace function public._place_order_core(
  _customer_name text, _phone text, _email text, _municipality text, _address text,
  _notes text, _contact_method text, _items jsonb, _user_id uuid
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_order_id uuid; v_code text; v_subtotal numeric(12,2) := 0; v_item jsonb; v_qty int; v_total_qty int := 0;
  v_row record; v_phone text; v_hash text; v_existing record;
begin
  if jsonb_typeof(_items) <> 'array' or jsonb_array_length(_items) = 0 or jsonb_array_length(_items) > 30
     or pg_column_size(_items) > 8000 then
    raise exception 'INVALID_ITEMS';
  end if;
  if length(coalesce(trim(_customer_name),'')) < 2 or length(_customer_name) > 100
     or _phone !~ '^\+?[0-9 ]{8,16}$'
     or length(coalesce(trim(_municipality),'')) < 2 or length(_municipality) > 80
     or length(coalesce(trim(_address),'')) < 5 or length(_address) > 300
     or length(coalesce(_notes,'')) > 500
     or (_email is not null and (length(_email) > 255 or _email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'))
     or _contact_method not in ('whatsapp','llamada','correo')
     or (_contact_method = 'correo' and _email is null) then
    raise exception 'INVALID_CUSTOMER';
  end if;
  if (select count(*) from jsonb_array_elements(_items)) <> (select count(distinct e->>'variant_id') from jsonb_array_elements(_items) e) then
    raise exception 'DUPLICATE_ITEMS';
  end if;
  v_phone := regexp_replace(_phone, '[^0-9]', '', 'g');
  perform pg_advisory_xact_lock(hashtext('pf_order_' || v_phone));
  select md5(v_phone || '|' || coalesce(_user_id::text, 'guest') || '|' || string_agg((e->>'variant_id') || ':' || (e->>'quantity'), ',' order by e->>'variant_id'))
    into v_hash from jsonb_array_elements(_items) e;
  select id, code, subtotal, points_discount, points_redeemed into v_existing from public.orders
    where dedupe_hash = v_hash and created_at > now() - interval '15 minutes' and cancelled_at is null
    order by created_at desc limit 1;
  if found then
    return jsonb_build_object('id', v_existing.id, 'code', v_existing.code, 'subtotal', v_existing.subtotal,
      'points_discount', v_existing.points_discount, 'points_redeemed', v_existing.points_redeemed, 'duplicate', true);
  end if;
  if (select count(*) from public.orders where regexp_replace(phone, '[^0-9]', '', 'g') = v_phone and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'RATE_LIMIT_PHONE';
  end if;
  if (select count(*) from public.orders where created_at > now() - interval '10 minutes') >= 40 then
    raise exception 'RATE_LIMIT_GLOBAL';
  end if;
  v_code := 'PF-' || to_char(now() at time zone 'America/Managua', 'YYMMDD') || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 6));
  insert into public.orders (code, customer_name, phone, email, municipality, address, notes, contact_method, subtotal, dedupe_hash, user_id)
  values (v_code, trim(_customer_name), trim(_phone), nullif(trim(_email),''), trim(_municipality), trim(_address), nullif(trim(_notes),''), _contact_method, 0, v_hash, _user_id)
  returning id into v_order_id;
  for v_item in select * from jsonb_array_elements(_items) loop
    if jsonb_typeof(v_item->'quantity') <> 'number' then raise exception 'INVALID_QUANTITY'; end if;
    v_qty := (v_item->>'quantity')::int;
    if v_qty is null or v_qty < 1 or v_qty > 20 then raise exception 'INVALID_QUANTITY'; end if;
    v_total_qty := v_total_qty + v_qty;
    if v_total_qty > 60 then raise exception 'INVALID_QUANTITY'; end if;
    select v.id, v.label, v.price, v.stock, p.name into v_row
      from public.product_variants v join public.products p on p.id = v.product_id
      where v.id = (v_item->>'variant_id')::uuid and v.active and p.published;
    if not found then raise exception 'ITEM_UNAVAILABLE'; end if;
    if v_row.stock is not null and v_row.stock < v_qty then raise exception 'OUT_OF_STOCK'; end if;
    insert into public.order_items (order_id, variant_id, product_name, variant_label, unit_price, quantity, line_total)
      values (v_order_id, v_row.id, v_row.name, v_row.label, v_row.price, v_qty, v_row.price * v_qty);
    v_subtotal := v_subtotal + v_row.price * v_qty;
  end loop;
  perform set_config('pf.loyalty', 'on', true);
  update public.orders set subtotal = v_subtotal where id = v_order_id;
  perform set_config('pf.loyalty', 'off', true);
  return jsonb_build_object('id', v_order_id, 'code', v_code, 'subtotal', v_subtotal, 'points_discount', 0, 'points_redeemed', 0, 'duplicate', false);
end $$;
revoke execute on function public._place_order_core(text,text,text,text,text,text,text,jsonb,uuid) from public, anon, authenticated;

-- Guest checkout: unchanged signature, never linked to an account.
create or replace function public.place_order(
  _customer_name text, _phone text, _email text, _municipality text, _address text,
  _notes text, _contact_method text, _items jsonb
) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  return public._place_order_core(_customer_name, _phone, _email, _municipality, _address, _notes, _contact_method, _items, null);
end $$;
revoke execute on function public.place_order(text,text,text,text,text,text,text,jsonb) from public;
grant execute on function public.place_order(text,text,text,text,text,text,text,jsonb) to anon, authenticated;

-- Signed-in, verified checkout with optional points reservation.
create or replace function public.place_member_order(
  _customer_name text, _phone text, _email text, _municipality text, _address text,
  _notes text, _contact_method text, _items jsonb, _redeem_points integer
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid(); v_res jsonb; v_order uuid; v_subtotal numeric(12,2); v_discount numeric(12,2); v_acc record;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED'; end if;
  if not exists (select 1 from auth.users where id = v_uid and email_confirmed_at is not null) then
    raise exception 'EMAIL_NOT_VERIFIED';
  end if;
  if _redeem_points is null or _redeem_points < 0 or _redeem_points > 1000000 then raise exception 'INVALID_POINTS'; end if;
  v_res := public._place_order_core(_customer_name, _phone, _email, _municipality, _address, _notes, _contact_method, _items, v_uid);
  if (v_res->>'duplicate')::boolean or _redeem_points = 0 then return v_res; end if;
  v_order := (v_res->>'id')::uuid;
  v_subtotal := (v_res->>'subtotal')::numeric;
  if _redeem_points > ceil(v_subtotal / 5) then raise exception 'POINTS_EXCEED_SUBTOTAL'; end if;
  insert into public.loyalty_accounts (user_id) values (v_uid) on conflict do nothing;
  select * into v_acc from public.loyalty_accounts where user_id = v_uid for update;
  if v_acc.balance < _redeem_points then raise exception 'INSUFFICIENT_POINTS'; end if;
  v_discount := least(_redeem_points * 5, v_subtotal);
  update public.loyalty_accounts set balance = balance - _redeem_points, reserved = reserved + _redeem_points, updated_at = now() where user_id = v_uid;
  perform set_config('pf.loyalty', 'on', true);
  update public.orders set points_redeemed = _redeem_points, points_discount = v_discount where id = v_order;
  perform set_config('pf.loyalty', 'off', true);
  insert into public.loyalty_ledger (user_id, order_id, kind, points, amount, actor) values (v_uid, v_order, 'reserve', _redeem_points, v_discount, v_uid);
  return v_res || jsonb_build_object('points_redeemed', _redeem_points, 'points_discount', v_discount);
end $$;
revoke execute on function public.place_member_order(text,text,text,text,text,text,text,jsonb,integer) from public, anon;
grant execute on function public.place_member_order(text,text,text,text,text,text,text,jsonb,integer) to authenticated;

create or replace function public.admin_close_sale(_order_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_o record; v_acc record; v_paid numeric(12,2); v_total numeric(12,2); v_earn int; v_carry numeric(12,2);
begin
  if not public.has_role(v_uid, 'admin') then raise exception 'FORBIDDEN'; end if;
  select * into v_o from public.orders where id = _order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if v_o.closed_at is not null then
    return jsonb_build_object('already_closed', true, 'points_earned', v_o.points_earned, 'linked', v_o.user_id is not null);
  end if;
  if v_o.cancelled_at is not null or v_o.status = 'cancelado' then raise exception 'ORDER_CANCELLED'; end if;
  v_paid := greatest(v_o.subtotal - v_o.points_discount, 0);
  perform set_config('pf.loyalty', 'on', true);
  if v_o.user_id is not null then
    insert into public.loyalty_accounts (user_id) values (v_o.user_id) on conflict do nothing;
    select * into v_acc from public.loyalty_accounts where user_id = v_o.user_id for update;
    if v_o.points_redeemed > 0 then
      update public.loyalty_accounts set reserved = reserved - v_o.points_redeemed where user_id = v_o.user_id;
      insert into public.loyalty_ledger (user_id, order_id, kind, points, amount, actor)
        values (v_o.user_id, v_o.id, 'redeem', v_o.points_redeemed, v_o.points_discount, v_uid);
    end if;
    v_total := v_acc.carry + v_paid;
    v_earn := floor(v_total / 200)::int;
    v_carry := v_total - v_earn * 200;
    update public.loyalty_accounts set balance = balance + v_earn, lifetime_earned = lifetime_earned + v_earn, carry = v_carry, updated_at = now()
      where user_id = v_o.user_id;
    insert into public.loyalty_ledger (user_id, order_id, kind, points, amount, carry_after, actor)
      values (v_o.user_id, v_o.id, 'earn', v_earn, v_paid, v_carry, v_uid);
  end if;
  update public.orders set status = 'cerrado', closed_at = now(), closed_by = v_uid,
    points_earned = case when v_o.user_id is null then null else v_earn end where id = v_o.id;
  perform set_config('pf.loyalty', 'off', true);
  return jsonb_build_object('already_closed', false, 'points_earned', v_earn, 'paid', v_paid, 'linked', v_o.user_id is not null);
end $$;

create or replace function public.admin_cancel_order(_order_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_o record;
begin
  if not public.has_role(v_uid, 'admin') then raise exception 'FORBIDDEN'; end if;
  select * into v_o from public.orders where id = _order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if v_o.closed_at is not null then raise exception 'ORDER_CLOSED'; end if;
  if v_o.cancelled_at is not null then return jsonb_build_object('already_cancelled', true); end if;
  perform set_config('pf.loyalty', 'on', true);
  if v_o.user_id is not null and v_o.points_redeemed > 0 then
    perform 1 from public.loyalty_accounts where user_id = v_o.user_id for update;
    update public.loyalty_accounts set reserved = reserved - v_o.points_redeemed, balance = balance + v_o.points_redeemed, updated_at = now()
      where user_id = v_o.user_id;
    insert into public.loyalty_ledger (user_id, order_id, kind, points, amount, actor)
      values (v_o.user_id, v_o.id, 'release', v_o.points_redeemed, v_o.points_discount, v_uid);
  end if;
  update public.orders set status = 'cancelado', cancelled_at = now() where id = v_o.id;
  perform set_config('pf.loyalty', 'off', true);
  return jsonb_build_object('already_cancelled', false, 'points_released', v_o.points_redeemed);
end $$;

create or replace function public.admin_link_order_account(_order_id uuid, _email text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_o record; v_target uuid;
begin
  if not public.has_role(v_uid, 'admin') then raise exception 'FORBIDDEN'; end if;
  select * into v_o from public.orders where id = _order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if v_o.closed_at is not null or v_o.cancelled_at is not null then raise exception 'ORDER_FINAL'; end if;
  if v_o.user_id is not null then raise exception 'ALREADY_LINKED'; end if;
  select id into v_target from auth.users where lower(email) = lower(trim(_email)) and email_confirmed_at is not null;
  if v_target is null then raise exception 'ACCOUNT_NOT_FOUND'; end if;
  perform set_config('pf.loyalty', 'on', true);
  update public.orders set user_id = v_target, linked_by = v_uid, linked_at = now() where id = v_o.id;
  perform set_config('pf.loyalty', 'off', true);
  return jsonb_build_object('linked', true);
end $$;

create or replace function public.my_loyalty() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED'; end if;
  return jsonb_build_object(
    'balance', coalesce((select balance from public.loyalty_accounts where user_id = v_uid), 0),
    'reserved', coalesce((select reserved from public.loyalty_accounts where user_id = v_uid), 0),
    'carry', coalesce((select carry from public.loyalty_accounts where user_id = v_uid), 0),
    'lifetime_earned', coalesce((select lifetime_earned from public.loyalty_accounts where user_id = v_uid), 0),
    'pending', coalesce((select jsonb_agg(jsonb_build_object('code', code, 'created_at', created_at, 'status', status,
        'subtotal', subtotal, 'points_discount', points_discount, 'points_redeemed', points_redeemed) order by created_at)
      from public.orders where user_id = v_uid and closed_at is null and cancelled_at is null), '[]'::jsonb),
    'history', coalesce((select jsonb_agg(h order by h.created_at desc) from (
        select l.kind, l.points, l.amount, l.created_at, o.code from public.loyalty_ledger l join public.orders o on o.id = l.order_id
        where l.user_id = v_uid order by l.created_at desc limit 50) h), '[]'::jsonb)
  );
end $$;

revoke execute on function public.admin_close_sale(uuid) from public, anon;
revoke execute on function public.admin_cancel_order(uuid) from public, anon;
revoke execute on function public.admin_link_order_account(uuid, text) from public, anon;
revoke execute on function public.my_loyalty() from public, anon;
grant execute on function public.admin_close_sale(uuid) to authenticated;
grant execute on function public.admin_cancel_order(uuid) to authenticated;
grant execute on function public.admin_link_order_account(uuid, text) to authenticated;
grant execute on function public.my_loyalty() to authenticated;