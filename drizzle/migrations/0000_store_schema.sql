
create type public.app_role as enum ('admin');
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Users read own roles" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()));

-- First signed-in user can claim admin only while no admin exists
create or replace function public.claim_first_admin()
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if (select auth.uid()) is null then return false; end if;
  if exists (select 1 from public.user_roles where role = 'admin') then return false; end if;
  insert into public.user_roles (user_id, role) values ((select auth.uid()), 'admin');
  return true;
end $$;
revoke execute on function public.claim_first_admin() from public, anon;
grant execute on function public.claim_first_admin() to authenticated;

create or replace function public.admin_exists()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where role = 'admin')
$$;
grant execute on function public.admin_exists() to anon, authenticated;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  parent_id uuid references public.categories(id) on delete cascade,
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now()
);
create index on public.categories(parent_id);

create table public.brands (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  logo_url text,
  sort_order int not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  brand_id uuid references public.brands(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  subcategory_id uuid references public.categories(id) on delete set null,
  image_url text,
  published boolean not null default false,
  featured boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.products(brand_id);
create index on public.products(category_id);
create index on public.products(subcategory_id);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  label text not null,
  price numeric(10,2) not null check (price >= 0),
  stock int check (stock is null or stock >= 0),
  sku text,
  active boolean not null default true,
  sort_order int not null default 0
);
create index on public.product_variants(product_id);

create table public.contact_channels (
  key text primary key check (key in ('whatsapp','instagram','facebook','tiktok','email')),
  value text not null default '',
  enabled boolean not null default false,
  sort_order int not null default 0
);

create table public.store_settings (
  key text primary key,
  value jsonb not null
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  customer_name text not null,
  phone text not null,
  email text,
  municipality text not null,
  address text not null,
  notes text,
  contact_method text not null check (contact_method in ('whatsapp','llamada','correo')),
  status text not null default 'nuevo' check (status in ('nuevo','contactado','confirmado','entregado','cancelado')),
  subtotal numeric(12,2) not null,
  shipping_note text not null default 'Envío por coordinar',
  created_at timestamptz not null default now()
);
create index on public.orders(created_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  variant_label text not null,
  unit_price numeric(10,2) not null,
  quantity int not null check (quantity between 1 and 20),
  line_total numeric(12,2) not null
);
create index on public.order_items(order_id);
create index on public.order_items(variant_id);

grant select on public.categories, public.brands, public.products, public.product_variants, public.contact_channels, public.store_settings to anon, authenticated;
grant insert, update, delete on public.categories, public.brands, public.products, public.product_variants, public.contact_channels, public.store_settings to authenticated;
grant select, update, delete on public.orders, public.order_items to authenticated;
grant all on public.categories, public.brands, public.products, public.product_variants, public.contact_channels, public.store_settings, public.orders, public.order_items to service_role;

alter table public.categories enable row level security;
alter table public.brands enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.contact_channels enable row level security;
alter table public.store_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Public reads (published only); admins read everything
create policy "Public read published categories" on public.categories for select to anon
  using (published);
create policy "Auth read categories" on public.categories for select to authenticated
  using (published or (select public.has_role((select auth.uid()), 'admin')));
create policy "Public read published brands" on public.brands for select to anon using (published);
create policy "Auth read brands" on public.brands for select to authenticated
  using (published or (select public.has_role((select auth.uid()), 'admin')));
create policy "Public read published products" on public.products for select to anon using (published);
create policy "Auth read products" on public.products for select to authenticated
  using (published or (select public.has_role((select auth.uid()), 'admin')));
create policy "Public read variants of published" on public.product_variants for select to anon
  using (active and product_id in (select id from public.products where published));
create policy "Auth read variants" on public.product_variants for select to authenticated
  using ((active and product_id in (select id from public.products where published)) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Public read channels" on public.contact_channels for select to anon, authenticated using (true);
create policy "Public read settings" on public.store_settings for select to anon, authenticated using (true);

-- Admin writes
create policy "Admin insert categories" on public.categories for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin update categories" on public.categories for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin delete categories" on public.categories for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin insert brands" on public.brands for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin update brands" on public.brands for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin delete brands" on public.brands for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin insert products" on public.products for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin update products" on public.products for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin delete products" on public.products for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin insert variants" on public.product_variants for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin update variants" on public.product_variants for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin delete variants" on public.product_variants for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin insert channels" on public.contact_channels for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin update channels" on public.contact_channels for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin delete channels" on public.contact_channels for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin insert settings" on public.store_settings for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin update settings" on public.store_settings for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin delete settings" on public.store_settings for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin read orders" on public.orders for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin update orders" on public.orders for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin delete orders" on public.orders for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin read order items" on public.order_items for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin update order items" on public.order_items for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin delete order items" on public.order_items for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

-- Order placement with server-side prices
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
  v_row record;
begin
  if jsonb_typeof(_items) <> 'array' or jsonb_array_length(_items) = 0 or jsonb_array_length(_items) > 30 then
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

  v_code := 'PF-' || to_char(now() at time zone 'America/Managua', 'YYMMDD') || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 5));
  insert into public.orders (code, customer_name, phone, email, municipality, address, notes, contact_method, subtotal)
  values (v_code, trim(_customer_name), trim(_phone), nullif(trim(_email),''), trim(_municipality), trim(_address), nullif(trim(_notes),''), _contact_method, 0)
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(_items) loop
    v_qty := (v_item->>'quantity')::int;
    if v_qty is null or v_qty < 1 or v_qty > 20 then raise exception 'INVALID_QUANTITY'; end if;
    select v.id, v.label, v.price, v.stock, p.name into v_row
      from public.product_variants v join public.products p on p.id = v.product_id
      where v.id = (v_item->>'variant_id')::uuid and v.active and p.published;
    if not found then raise exception 'ITEM_UNAVAILABLE'; end if;
    if v_row.stock is not null and v_row.stock < v_qty then raise exception 'OUT_OF_STOCK'; end if;
    insert into public.order_items (order_id, variant_id, product_name, variant_label, unit_price, quantity, line_total)
      values (v_order_id, v_row.id, v_row.name, v_row.label, v_row.price, v_qty, v_row.price * v_qty);
    v_subtotal := v_subtotal + v_row.price * v_qty;
  end loop;

  update public.orders set subtotal = v_subtotal where id = v_order_id;
  return jsonb_build_object('id', v_order_id, 'code', v_code, 'subtotal', v_subtotal);
end $$;
revoke execute on function public.place_order(text,text,text,text,text,text,text,jsonb) from public;
grant execute on function public.place_order(text,text,text,text,text,text,text,jsonb) to anon, authenticated;

-- Seed: categories, channels (empty), settings
insert into public.categories (slug, name, sort_order) values
 ('proteinas','Proteínas',1),('creatinas','Creatinas',2),('pre-entrenos','Pre-entrenos',3),('quemadores','Quemadores',4);
insert into public.categories (slug, name, parent_id, sort_order)
 select s.slug, s.name, c.id, s.ord from (values
   ('isolatadas','Aislada','proteinas',1),('hidrolizadas','Hidrolizada','proteinas',2),('concentradas','Concentrada','proteinas',3)
 ) as s(slug,name,parent,ord) join public.categories c on c.slug = s.parent;
insert into public.contact_channels (key, sort_order) values ('whatsapp',1),('instagram',2),('facebook',3),('tiktok',4),('email',5);
insert into public.store_settings (key, value) values
 ('brand_band', '{"enabled": true, "duration_seconds": 30}'),
 ('catalog', '{"page_size": 8}');
