-- ========== Roles ==========
create type public.app_role as enum ('admin', 'staff', 'customer');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select, insert, update, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin')
$$;
create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role in ('admin', 'staff'))
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.is_staff() from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
grant execute on function public.is_admin() to authenticated, service_role;
grant execute on function public.is_staff() to authenticated, service_role;

create policy "roles read" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "roles insert" on public.user_roles for insert to authenticated
  with check ((select public.is_admin()));
create policy "roles delete" on public.user_roles for delete to authenticated
  using ((select public.is_admin()));

insert into public.user_roles (user_id, role)
values ('209986dc-a7f5-4e1b-9996-41b3a69dc6f5', 'admin');

-- ========== Tables ==========
create table public.site_settings (
  id integer primary key default 1 check (id = 1),
  phone text,
  whatsapp text,
  email text,
  announcement text,
  delivery_fee_nairobi integer,
  delivery_fee_thika integer,
  delivery_fee_other integer,
  free_delivery_threshold integer,
  appointment_cutoff_hours integer not null default 2,
  facebook_url text,
  instagram_url text,
  tiktok_url text,
  youtube_url text,
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique,
  display_name text,
  email text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = lower(email)),
  role public.app_role not null default 'staff',
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index invitations_email_idx on public.invitations (email);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  brand text,
  category_id uuid references public.categories(id) on delete set null,
  collection_id uuid references public.collections(id) on delete set null,
  description text,
  price_kes integer check (price_kes is null or price_kes >= 0),
  compare_at_price_kes integer,
  gender text not null default 'unisex',
  frame_shape text,
  frame_material text,
  rim_type text,
  face_shapes text[] not null default '{}',
  lens_width_mm integer,
  bridge_width_mm integer,
  temple_length_mm integer,
  images text[] not null default '{}',
  is_featured boolean not null default false,
  is_sample boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index products_category_id_idx on public.products (category_id);
create index products_collection_id_idx on public.products (collection_id);
create index products_active_created_idx on public.products (is_active, created_at desc);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  color_name text not null,
  color_hex text not null default '#1E293B',
  sku text,
  stock integer not null default 0 check (stock >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index product_variants_product_id_idx on public.product_variants (product_id);

create table public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);
create index wishlists_product_id_idx on public.wishlists (product_id);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null,
  author_name text not null,
  rating integer not null check (rating between 1 and 5),
  body text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);
create index reviews_product_id_idx on public.reviews (product_id, status);
create index reviews_user_id_idx on public.reviews (user_id);

create table public.branches (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  town text not null,
  address text,
  phone text,
  whatsapp text,
  email text,
  map_url text,
  hours jsonb not null default '{"mon":["09:00","18:00"],"tue":["09:00","18:00"],"wed":["09:00","18:00"],"thu":["09:00","18:00"],"fri":["09:00","18:00"],"sat":["09:00","16:00"],"sun":null}'::jsonb,
  hours_confirmed boolean not null default false,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  duration_minutes integer not null default 30 check (duration_minutes between 10 and 240),
  price_kes integer,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.staff_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  title text,
  branch_id uuid not null references public.branches(id) on delete cascade,
  working_days text[] not null default '{mon,tue,wed,thu,fri,sat}',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index staff_members_branch_id_idx on public.staff_members (branch_id);

create table public.branch_closures (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  closed_on date not null,
  reason text,
  created_at timestamptz not null default now()
);
create index branch_closures_branch_idx on public.branch_closures (branch_id, closed_on);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  manage_token uuid not null default gen_random_uuid(),
  user_id uuid,
  branch_id uuid not null references public.branches(id) on delete restrict,
  service_id uuid not null references public.services(id) on delete restrict,
  staff_id uuid references public.staff_members(id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  customer_name text not null,
  phone text not null,
  email text,
  notes text,
  status text not null default 'booked' check (status in ('booked', 'confirmed', 'completed', 'cancelled', 'no_show')),
  created_at timestamptz not null default now()
);
create index appointments_branch_start_idx on public.appointments (branch_id, starts_at);
create index appointments_user_idx on public.appointments (user_id, starts_at desc);
create index appointments_service_idx on public.appointments (service_id);
create index appointments_staff_idx on public.appointments (staff_id);

create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(code)),
  description text,
  discount_type text not null default 'percent' check (discount_type in ('percent', 'fixed')),
  value integer not null check (value > 0),
  min_spend integer not null default 0,
  max_uses integer,
  used_count integer not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create sequence public.order_number_seq start 1001;
create sequence public.appointment_ref_seq start 1001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  access_token uuid not null default gen_random_uuid(),
  user_id uuid,
  customer_name text not null,
  phone text not null,
  email text,
  fulfilment text not null check (fulfilment in ('delivery', 'pickup', 'reservation')),
  branch_id uuid references public.branches(id) on delete set null,
  delivery_area text,
  delivery_address text,
  subtotal integer not null,
  discount integer not null default 0,
  delivery_fee integer,
  total integer not null,
  promo_code text,
  payment_method text not null check (payment_method in ('mpesa', 'pay_on_pickup', 'pay_on_delivery')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'pending', 'paid', 'failed', 'refunded')),
  status text not null default 'placed' check (status in ('placed', 'confirmed', 'processing', 'ready', 'dispatched', 'completed', 'cancelled')),
  notes text,
  created_at timestamptz not null default now()
);
create index orders_user_idx on public.orders (user_id, created_at desc);
create index orders_created_idx on public.orders (created_at desc);
create index orders_branch_idx on public.orders (branch_id);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  name text not null,
  variant_name text,
  image text,
  unit_price integer not null,
  quantity integer not null check (quantity > 0)
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);
create index order_items_variant_idx on public.order_items (variant_id);

create table public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  note text,
  created_at timestamptz not null default now()
);
create index order_events_order_idx on public.order_events (order_id, created_at);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  method text not null,
  amount integer not null,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'cancelled')),
  phone text,
  mpesa_checkout_request_id text unique,
  mpesa_receipt text,
  result_desc text,
  raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_order_idx on public.payments (order_id);

create table public.contact_submissions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  email text,
  subject text,
  message text not null,
  is_handled boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.prescription_requests (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  user_id uuid,
  name text not null,
  phone text not null,
  email text,
  lens_interest text,
  notes text,
  file_path text not null,
  status text not null default 'new' check (status in ('new', 'quoted', 'closed')),
  quote_amount integer,
  staff_reply text,
  created_at timestamptz not null default now()
);
create index prescription_requests_user_idx on public.prescription_requests (user_id);

create table public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text,
  body text not null default '',
  cover_image text,
  author text,
  published_at timestamptz not null default now(),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  table_name text not null,
  action text not null,
  record_id text,
  summary text,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);

-- ========== Grants + RLS ==========
do $$
declare t text;
begin
  -- Public catalogue: visitors read active rows, admins manage.
  foreach t in array array['categories','collections','products','product_variants','branches','services','blog_posts'] loop
    execute format('grant select on public.%I to anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "public read" on public.%I for select to anon using (is_active)', t);
    execute format('create policy "member read" on public.%I for select to authenticated using (is_active or (select public.is_staff()))', t);
    execute format('create policy "admin insert" on public.%I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format('create policy "admin delete" on public.%I for delete to authenticated using ((select public.is_admin()))', t);
    if t = 'product_variants' then
      execute format('create policy "staff update" on public.%I for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()))', t);
    else
      execute format('create policy "admin update" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    end if;
  end loop;

  -- Back-office only: staff read, admins manage.
  foreach t in array array['staff_members','branch_closures','promotions'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "staff read" on public.%I for select to authenticated using ((select public.is_staff()))', t);
    execute format('create policy "admin insert" on public.%I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format('create policy "admin update" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format('create policy "admin delete" on public.%I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end $$;

-- site_settings
grant select on public.site_settings to anon;
grant select, insert, update on public.site_settings to authenticated;
grant all on public.site_settings to service_role;
alter table public.site_settings enable row level security;
create policy "settings public read" on public.site_settings for select to anon, authenticated using (true);
create policy "settings admin update" on public.site_settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- profiles
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "profiles read" on public.profiles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_staff()));
create policy "profiles insert" on public.profiles for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "profiles update" on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- invitations (admin only)
grant select, insert, update, delete on public.invitations to authenticated;
grant all on public.invitations to service_role;
alter table public.invitations enable row level security;
create policy "invitations admin" on public.invitations for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- wishlists
grant select, insert, delete on public.wishlists to authenticated;
grant all on public.wishlists to service_role;
alter table public.wishlists enable row level security;
create policy "wishlist read" on public.wishlists for select to authenticated using (user_id = (select auth.uid()));
create policy "wishlist insert" on public.wishlists for insert to authenticated with check (user_id = (select auth.uid()));
create policy "wishlist delete" on public.wishlists for delete to authenticated using (user_id = (select auth.uid()));

-- reviews
grant select on public.reviews to anon;
grant select, insert, update, delete on public.reviews to authenticated;
grant all on public.reviews to service_role;
alter table public.reviews enable row level security;
create policy "reviews public read" on public.reviews for select to anon using (status = 'approved');
create policy "reviews member read" on public.reviews for select to authenticated
  using (status = 'approved' or user_id = (select auth.uid()) or (select public.is_staff()));
create policy "reviews insert own" on public.reviews for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending');
create policy "reviews staff update" on public.reviews for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "reviews staff delete" on public.reviews for delete to authenticated using ((select public.is_staff()));

-- orders + children
grant select, update on public.orders to authenticated;
grant all on public.orders to service_role;
alter table public.orders enable row level security;
create policy "orders read" on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_staff()));
create policy "orders staff update" on public.orders for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

grant select on public.order_items to authenticated;
grant all on public.order_items to service_role;
alter table public.order_items enable row level security;
create policy "order items read" on public.order_items for select to authenticated
  using ((select public.is_staff()) or order_id in (select id from public.orders where user_id = (select auth.uid())));

grant select, insert on public.order_events to authenticated;
grant all on public.order_events to service_role;
alter table public.order_events enable row level security;
create policy "order events read" on public.order_events for select to authenticated
  using ((select public.is_staff()) or order_id in (select id from public.orders where user_id = (select auth.uid())));
create policy "order events staff insert" on public.order_events for insert to authenticated
  with check ((select public.is_staff()));

grant select on public.payments to authenticated;
grant all on public.payments to service_role;
alter table public.payments enable row level security;
create policy "payments staff read" on public.payments for select to authenticated using ((select public.is_staff()));

-- appointments
grant select, update on public.appointments to authenticated;
grant all on public.appointments to service_role;
alter table public.appointments enable row level security;
create policy "appointments read" on public.appointments for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_staff()));
create policy "appointments staff update" on public.appointments for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

-- contact submissions
grant select, update, delete on public.contact_submissions to authenticated;
grant all on public.contact_submissions to service_role;
alter table public.contact_submissions enable row level security;
create policy "contact staff read" on public.contact_submissions for select to authenticated using ((select public.is_staff()));
create policy "contact staff update" on public.contact_submissions for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "contact staff delete" on public.contact_submissions for delete to authenticated using ((select public.is_staff()));

-- prescription requests
grant select, update on public.prescription_requests to authenticated;
grant all on public.prescription_requests to service_role;
alter table public.prescription_requests enable row level security;
create policy "prescriptions read" on public.prescription_requests for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_staff()));
create policy "prescriptions staff update" on public.prescription_requests for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

-- audit logs
grant select on public.audit_logs to authenticated;
grant all on public.audit_logs to service_role;
alter table public.audit_logs enable row level security;
create policy "audit admin read" on public.audit_logs for select to authenticated using ((select public.is_admin()));

-- ========== Audit trigger ==========
create or replace function public.audit_row()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  _row jsonb;
begin
  if auth.uid() is null then
    return coalesce(new, old);
  end if;
  if tg_op = 'DELETE' then _row := to_jsonb(old); else _row := to_jsonb(new); end if;
  insert into public.audit_logs (actor_id, table_name, action, record_id, summary)
  values (
    auth.uid(), tg_table_name, lower(tg_op), _row ->> 'id',
    coalesce(_row ->> 'name', _row ->> 'title', _row ->> 'order_number', _row ->> 'reference',
             _row ->> 'code', _row ->> 'email', _row ->> 'color_name', _row ->> 'author_name')
  );
  return coalesce(new, old);
end $$;
revoke execute on function public.audit_row() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['products','product_variants','categories','collections','branches','services','promotions',
    'blog_posts','orders','appointments','reviews','site_settings','user_roles','invitations','staff_members',
    'branch_closures','prescription_requests','contact_submissions'] loop
    execute format('create trigger audit_%I after insert or update or delete on public.%I for each row execute function public.audit_row()', t, t);
  end loop;
end $$;

-- ========== Atomic order + appointment functions (server only) ==========
create or replace function public.create_order(_order jsonb, _items jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  _item jsonb;
  _stock integer;
  _id uuid;
  _number text;
  _token uuid;
begin
  for _item in select * from jsonb_array_elements(_items) order by value ->> 'variant_id' loop
    select stock into _stock from public.product_variants
      where id = (_item ->> 'variant_id')::uuid and is_active for update;
    if _stock is null or _stock < (_item ->> 'quantity')::int then
      raise exception 'OUT_OF_STOCK:%', _item ->> 'name';
    end if;
    update public.product_variants set stock = stock - (_item ->> 'quantity')::int
      where id = (_item ->> 'variant_id')::uuid;
  end loop;

  _number := 'DEW-' || nextval('public.order_number_seq');
  insert into public.orders (order_number, user_id, customer_name, phone, email, fulfilment, branch_id, delivery_area,
    delivery_address, subtotal, discount, delivery_fee, total, promo_code, payment_method, notes)
  values (_number, nullif(_order ->> 'user_id', '')::uuid, _order ->> 'customer_name', _order ->> 'phone',
    nullif(_order ->> 'email', ''), _order ->> 'fulfilment', nullif(_order ->> 'branch_id', '')::uuid,
    nullif(_order ->> 'delivery_area', ''), nullif(_order ->> 'delivery_address', ''),
    (_order ->> 'subtotal')::int, (_order ->> 'discount')::int, nullif(_order ->> 'delivery_fee', '')::int,
    (_order ->> 'total')::int, nullif(_order ->> 'promo_code', ''), _order ->> 'payment_method',
    nullif(_order ->> 'notes', ''))
  returning id, access_token into _id, _token;

  insert into public.order_items (order_id, product_id, variant_id, name, variant_name, image, unit_price, quantity)
  select _id, (i ->> 'product_id')::uuid, (i ->> 'variant_id')::uuid, i ->> 'name', i ->> 'variant_name',
    nullif(i ->> 'image', ''), (i ->> 'unit_price')::int, (i ->> 'quantity')::int
  from jsonb_array_elements(_items) i;

  insert into public.order_events (order_id, status, note) values (_id, 'placed', 'Order received');

  if nullif(_order ->> 'promo_code', '') is not null then
    update public.promotions set used_count = used_count + 1 where code = _order ->> 'promo_code';
  end if;

  return jsonb_build_object('id', _id, 'order_number', _number, 'access_token', _token);
end $$;
revoke execute on function public.create_order(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.create_order(jsonb, jsonb) to service_role;

create or replace function public.restock_order(_order_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.product_variants v set stock = v.stock + i.quantity
  from public.order_items i where i.order_id = _order_id and i.variant_id = v.id;
end $$;
revoke execute on function public.restock_order(uuid) from public, anon, authenticated;
grant execute on function public.restock_order(uuid) to service_role;

create or replace function public.book_appointment(_data jsonb, _capacity integer, _exclude uuid default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  _branch uuid := (_data ->> 'branch_id')::uuid;
  _start timestamptz := (_data ->> 'starts_at')::timestamptz;
  _end timestamptz := (_data ->> 'ends_at')::timestamptz;
  _taken integer;
  _id uuid;
  _ref text;
  _token uuid;
begin
  perform pg_advisory_xact_lock(hashtext(_branch::text));
  select count(*) into _taken from public.appointments
    where branch_id = _branch and status in ('booked', 'confirmed')
      and starts_at < _end and ends_at > _start
      and (_exclude is null or id <> _exclude);
  if _taken >= greatest(_capacity, 1) then
    raise exception 'SLOT_TAKEN';
  end if;

  if _exclude is not null then
    update public.appointments set starts_at = _start, ends_at = _end, status = 'booked'
      where id = _exclude returning id, reference, manage_token into _id, _ref, _token;
  else
    _ref := 'APT-' || nextval('public.appointment_ref_seq');
    insert into public.appointments (reference, user_id, branch_id, service_id, starts_at, ends_at,
      customer_name, phone, email, notes)
    values (_ref, nullif(_data ->> 'user_id', '')::uuid, _branch, (_data ->> 'service_id')::uuid, _start, _end,
      _data ->> 'customer_name', _data ->> 'phone', nullif(_data ->> 'email', ''), nullif(_data ->> 'notes', ''))
    returning id, manage_token into _id, _token;
  end if;
  return jsonb_build_object('id', _id, 'reference', _ref, 'manage_token', _token);
end $$;
revoke execute on function public.book_appointment(jsonb, integer, uuid) from public, anon, authenticated;
grant execute on function public.book_appointment(jsonb, integer, uuid) to service_role;

grant usage on sequence public.order_number_seq, public.appointment_ref_seq to service_role;

-- ========== Seed: structure the owner confirmed in the brief ==========
insert into public.site_settings (id) values (1);

insert into public.branches (slug, name, town, sort_order) values
  ('nairobi', 'DEW OPTICALS Nairobi', 'Nairobi', 1),
  ('thika', 'DEW OPTICALS Thika', 'Thika', 2);

insert into public.categories (slug, name, description, sort_order) values
  ('eyeglasses', 'Eyeglasses', 'Prescription-ready frames for everyday wear.', 1),
  ('sunglasses', 'Sunglasses', 'UV-protective sunglasses, available with prescription lenses.', 2),
  ('blue-light', 'Blue-Light Glasses', 'Frames fitted with blue-light filtering lenses for screen-heavy days.', 3),
  ('contact-lenses', 'Contact Lenses', 'Daily, monthly and specialty contact lenses.', 4),
  ('eye-care', 'Eye Care Products', 'Lens cleaners, drops, cases and accessories.', 5);

insert into public.services (slug, name, description, duration_minutes, sort_order) values
  ('eye-examination', 'Professional Eye Examination', 'A full check of your vision and eye health with a qualified practitioner, including an updated prescription where needed.', 30, 1),
  ('contact-lens-fitting', 'Contact Lens Consultation & Fitting', 'Assessment, fitting and handling guidance for first-time and existing contact lens wearers.', 45, 2),
  ('frame-styling', 'Frame Styling & Fitting', 'One-to-one help choosing frames that suit your face, prescription and routine.', 30, 3),
  ('adjustment-repair', 'Adjustment & Repair', 'Frame adjustment, nose pad and screw replacement, and minor repairs.', 20, 4);