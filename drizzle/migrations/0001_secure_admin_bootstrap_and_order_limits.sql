-- At most one admin row can ever exist via bootstrap (hard guarantee against races)
create unique index if not exists user_roles_single_admin on public.user_roles (role) where role = 'admin';

create or replace function public.can_claim_admin()
returns boolean language sql stable security definer set search_path = public, auth as $$
  select (select auth.uid()) is not null
    and not exists (select 1 from public.user_roles where role = 'admin')
    and exists (
      select 1 from auth.users u
      where u.id = (select auth.uid())
        and lower(u.email) = 'ldun1@alumno.uned.es'
        and u.email_confirmed_at is not null
    )
$$;
revoke execute on function public.can_claim_admin() from public, anon;
grant execute on function public.can_claim_admin() to authenticated;

create or replace function public.claim_first_admin()
returns boolean language plpgsql security definer set search_path = public, auth as $$
declare v_uid uuid := (select auth.uid());
begin
  if v_uid is null then raise exception 'NOT_AUTHENTICATED'; end if;
  perform pg_advisory_xact_lock(hashtext('pf_claim_first_admin'));
  if not exists (
    select 1 from auth.users u
    where u.id = v_uid and lower(u.email) = 'ldun1@alumno.uned.es' and u.email_confirmed_at is not null
  ) then raise exception 'NOT_OWNER'; end if;
  if exists (select 1 from public.user_roles where role = 'admin') then raise exception 'ADMIN_EXISTS'; end if;
  insert into public.user_roles (user_id, role) values (v_uid, 'admin');
  return true;
end $$;
revoke execute on function public.claim_first_admin() from public, anon;
grant execute on function public.claim_first_admin() to authenticated;

revoke execute on function public.admin_exists() from public, anon;
grant execute on function public.admin_exists() to authenticated;
revoke insert, update, delete on public.user_roles from anon, authenticated;

-- Order abuse limits
alter table public.orders add column if not exists dedupe_hash text;
create index if not exists orders_phone_created_idx on public.orders (phone, created_at desc);
create index if not exists orders_dedupe_idx on public.orders (dedupe_hash, created_at desc);
create index if not exists orders_created_idx on public.orders (created_at desc);

create or replace function public.place_order(
  _customer_name text, _phone text, _email text, _municipality text, _address text,
  _notes text, _contact_method text, _items jsonb
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_order_id uuid;
  v_code text;
  v_subtotal numeric(12,2) := 0;
  v_item jsonb;
  v_qty int;
  v_total_qty int := 0;
  v_row record;
  v_phone text;
  v_hash text;
  v_existing record;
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
  -- Serialize orders per phone so the checks below cannot race
  perform pg_advisory_xact_lock(hashtext('pf_order_' || v_phone));

  select md5(v_phone || '|' || string_agg((e->>'variant_id') || ':' || (e->>'quantity'), ',' order by e->>'variant_id'))
    into v_hash from jsonb_array_elements(_items) e;

  select id, code, subtotal into v_existing from public.orders
    where dedupe_hash = v_hash and created_at > now() - interval '15 minutes'
    order by created_at desc limit 1;
  if found then
    return jsonb_build_object('id', v_existing.id, 'code', v_existing.code, 'subtotal', v_existing.subtotal, 'duplicate', true);
  end if;

  if (select count(*) from public.orders where regexp_replace(phone, '[^0-9]', '', 'g') = v_phone and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'RATE_LIMIT_PHONE';
  end if;
  if (select count(*) from public.orders where created_at > now() - interval '10 minutes') >= 40 then
    raise exception 'RATE_LIMIT_GLOBAL';
  end if;

  v_code := 'PF-' || to_char(now() at time zone 'America/Managua', 'YYMMDD') || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 6));
  insert into public.orders (code, customer_name, phone, email, municipality, address, notes, contact_method, subtotal, dedupe_hash)
  values (v_code, trim(_customer_name), trim(_phone), nullif(trim(_email),''), trim(_municipality), trim(_address), nullif(trim(_notes),''), _contact_method, 0, v_hash)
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
    -- Stock is only checked, never reserved or decremented
    if v_row.stock is not null and v_row.stock < v_qty then raise exception 'OUT_OF_STOCK'; end if;
    insert into public.order_items (order_id, variant_id, product_name, variant_label, unit_price, quantity, line_total)
      values (v_order_id, v_row.id, v_row.name, v_row.label, v_row.price, v_qty, v_row.price * v_qty);
    v_subtotal := v_subtotal + v_row.price * v_qty;
  end loop;

  update public.orders set subtotal = v_subtotal where id = v_order_id;
  return jsonb_build_object('id', v_order_id, 'code', v_code, 'subtotal', v_subtotal, 'duplicate', false);
end $$;
revoke execute on function public.place_order(text,text,text,text,text,text,text,jsonb) from public;
grant execute on function public.place_order(text,text,text,text,text,text,text,jsonb) to anon, authenticated;