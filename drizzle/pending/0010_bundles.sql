-- PENDING / NOT APPLIED. Requires 0009_discount_codes.sql first. Review and test on a copy.
-- Combos ("bundles"): fixed sets of product presentations sold together with a discount.
--
--  * Admins create combos in public.bundles / public.bundle_items.
--  * Anyone can read ACTIVE combos (the storefront shows them); only admins can write.
--  * The discount is applied automatically by the database when an order contains a full set:
--    place_order_ext / place_member_order_ext call the existing order functions, then apply
--    the combo discount and (optionally) a discount code. Prices always come from the database.
--  * preview_bundles lets the checkout show the same discount before the order is placed.
--  * When several combos overlap, the one with the largest discount per set is applied first and
--    its units are consumed, so a unit is never discounted twice.
--
-- The old functions (place_order, place_member_order, *_with_code) are left untouched.

create table public.bundles (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 80),
  description text check (description is null or char_length(description) <= 300),
  discount_kind text not null check (discount_kind in ('percent', 'fixed')),
  discount_value numeric(12,2) not null check (discount_value > 0 and (discount_kind <> 'percent' or discount_value <= 100)),
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create table public.bundle_items (
  id uuid primary key default gen_random_uuid(),
  bundle_id uuid not null references public.bundles(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  quantity integer not null check (quantity between 1 and 20),
  unique (bundle_id, variant_id)
);
create index bundle_items_bundle_idx on public.bundle_items (bundle_id);

alter table public.bundles enable row level security;
alter table public.bundle_items enable row level security;
revoke all on public.bundles, public.bundle_items from public, anon, authenticated;
grant select on public.bundles, public.bundle_items to anon, authenticated;
grant insert, update, delete on public.bundles, public.bundle_items to authenticated;
grant all on public.bundles, public.bundle_items to service_role;

create policy "Public read active bundles" on public.bundles for select to anon, authenticated using (active);
create policy "Admin read bundles" on public.bundles for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin insert bundles" on public.bundles for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin update bundles" on public.bundles for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin delete bundles" on public.bundles for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Public read active bundle items" on public.bundle_items for select to anon, authenticated
  using (exists (select 1 from public.bundles b where b.id = bundle_id and b.active));
create policy "Admin read bundle items" on public.bundle_items for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin insert bundle items" on public.bundle_items for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin update bundle items" on public.bundle_items for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin delete bundle items" on public.bundle_items for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

alter table public.orders
  add column bundle_discount numeric(12,2) not null default 0 check (bundle_discount >= 0),
  add column bundle_names text;

-- Internal: best combo discount for a list of {variant_id, quantity}. Greedy by discount per set.
create or replace function public._compute_bundle_discount(_items jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_remaining jsonb := '{}'::jsonb; v_item jsonb; b record; it record;
  v_sets int; v_cnt int; v_total numeric(12,2) := 0; v_names text[] := '{}';
begin
  if _items is null or jsonb_typeof(_items) <> 'array' or jsonb_array_length(_items) > 30 then
    return jsonb_build_object('discount', 0, 'names', '[]'::jsonb);
  end if;
  for v_item in select * from jsonb_array_elements(_items) loop
    v_remaining := v_remaining || jsonb_build_object(
      v_item->>'variant_id',
      coalesce((v_remaining->>(v_item->>'variant_id'))::int, 0) + coalesce((v_item->>'quantity')::int, 0));
  end loop;
  for b in
    select * from (
      select bu.id, bu.name, s.set_price,
        case when bu.discount_kind = 'percent' then round(s.set_price * bu.discount_value / 100, 2)
             else least(bu.discount_value, s.set_price) end as set_discount
      from public.bundles bu
      join lateral (
        select sum(v.price * bi.quantity) as set_price, count(*) as n_ok
        from public.bundle_items bi
        join public.product_variants v on v.id = bi.variant_id and v.active
        join public.products p on p.id = v.product_id and p.published
        where bi.bundle_id = bu.id) s on true
      where bu.active and s.set_price > 0
        and s.n_ok = (select count(*) from public.bundle_items x where x.bundle_id = bu.id)
    ) q where q.set_discount > 0 order by q.set_discount desc, q.id
  loop
    v_sets := null;
    for it in select variant_id, quantity from public.bundle_items where bundle_id = b.id loop
      v_cnt := floor(coalesce((v_remaining->>(it.variant_id::text))::int, 0)::numeric / it.quantity)::int;
      v_sets := least(coalesce(v_sets, v_cnt), v_cnt);
    end loop;
    if coalesce(v_sets, 0) > 0 then
      for it in select variant_id, quantity from public.bundle_items where bundle_id = b.id loop
        v_remaining := v_remaining || jsonb_build_object(
          it.variant_id::text, (v_remaining->>(it.variant_id::text))::int - v_sets * it.quantity);
      end loop;
      v_total := v_total + v_sets * b.set_discount;
      v_names := v_names || (b.name || case when v_sets > 1 then ' x' || v_sets else '' end);
    end if;
  end loop;
  return jsonb_build_object('discount', v_total, 'names', to_jsonb(v_names));
end $$;
revoke execute on function public._compute_bundle_discount(jsonb) from public, anon, authenticated;

-- Customer-facing: the discount the cart would get.
create or replace function public.preview_bundles(_items jsonb) returns jsonb
language sql security definer set search_path = public as $$
  select public._compute_bundle_discount(_items)
$$;
revoke execute on function public.preview_bundles(jsonb) from public;
grant execute on function public.preview_bundles(jsonb) to anon, authenticated;

-- Applies combo + optional code to an order created in this same transaction.
create or replace function public._finish_order_discounts(_order_id uuid, _subtotal numeric, _points_discount numeric, _code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_bundle jsonb; v_bd numeric(12,2); v_names text; v_base numeric; v_code jsonb := '{}'::jsonb;
begin
  v_bundle := public._compute_bundle_discount((
    select coalesce(jsonb_agg(jsonb_build_object('variant_id', variant_id, 'quantity', quantity)), '[]'::jsonb)
    from public.order_items where order_id = _order_id));
  v_bd := least((v_bundle->>'discount')::numeric, greatest(_subtotal - _points_discount, 0));
  v_names := (select string_agg(n, ', ') from jsonb_array_elements_text(v_bundle->'names') n);
  if v_bd > 0 then
    update public.orders set bundle_discount = v_bd, bundle_names = v_names where id = _order_id;
  end if;
  if _code is not null then
    v_base := _subtotal - _points_discount - v_bd;
    if v_base <= 0 then raise exception 'CODE_UNAVAILABLE'; end if;
    v_code := public._apply_discount_code(_order_id, _code, v_base);
  end if;
  return jsonb_build_object('bundle_discount', v_bd, 'bundle_names', v_names) || v_code;
end $$;
revoke execute on function public._finish_order_discounts(uuid, numeric, numeric, text) from public, anon, authenticated;

-- Guest checkout: applies combos automatically and an optional code.
create or replace function public.place_order_ext(
  _customer_name text, _phone text, _email text, _municipality text, _address text,
  _notes text, _contact_method text, _items jsonb, _code text default null
) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_code text := nullif(trim(coalesce(_code, '')), ''); v_pre jsonb; v_res jsonb;
begin
  if v_code is not null then
    if public._discount_code_throttled() then
      return jsonb_build_object('ok', false, 'code_error', 'Demasiados intentos con códigos. Inténtalo en unos minutos.');
    end if;
    v_pre := public._resolve_discount_code(v_code, 1000000000, false);
    if not (v_pre->>'valid')::boolean then
      perform public._log_discount_code_failure();
      return jsonb_build_object('ok', false, 'code_error', v_pre->>'message');
    end if;
  end if;
  v_res := public._place_order_core(_customer_name, _phone, _email, _municipality, _address, _notes, _contact_method, _items, null);
  if (v_res->>'duplicate')::boolean then return v_res; end if;
  return v_res || public._finish_order_discounts((v_res->>'id')::uuid, (v_res->>'subtotal')::numeric, 0, v_code);
end $$;
revoke execute on function public.place_order_ext(text,text,text,text,text,text,text,jsonb,text) from public;
grant execute on function public.place_order_ext(text,text,text,text,text,text,text,jsonb,text) to anon, authenticated;

-- Signed-in checkout with points, combos and an optional code.
create or replace function public.place_member_order_ext(
  _customer_name text, _phone text, _email text, _municipality text, _address text,
  _notes text, _contact_method text, _items jsonb, _redeem_points integer, _code text default null
) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_code text := nullif(trim(coalesce(_code, '')), ''); v_pre jsonb; v_res jsonb;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  if v_code is not null then
    if public._discount_code_throttled() then
      return jsonb_build_object('ok', false, 'code_error', 'Demasiados intentos con códigos. Inténtalo en unos minutos.');
    end if;
    v_pre := public._resolve_discount_code(v_code, 1000000000, false);
    if not (v_pre->>'valid')::boolean then
      perform public._log_discount_code_failure();
      return jsonb_build_object('ok', false, 'code_error', v_pre->>'message');
    end if;
  end if;
  v_res := public.place_member_order(_customer_name, _phone, _email, _municipality, _address, _notes, _contact_method, _items, _redeem_points);
  if (v_res->>'duplicate')::boolean then return v_res; end if;
  return v_res || public._finish_order_discounts(
    (v_res->>'id')::uuid, (v_res->>'subtotal')::numeric, coalesce((v_res->>'points_discount')::numeric, 0), v_code);
end $$;
revoke execute on function public.place_member_order_ext(text,text,text,text,text,text,text,jsonb,integer,text) from public, anon;
grant execute on function public.place_member_order_ext(text,text,text,text,text,text,text,jsonb,integer,text) to authenticated;
