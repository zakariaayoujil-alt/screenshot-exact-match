
create type public.app_role as enum ('super_admin','theatre_manager','music_manager','store_manager','media_editor','application_manager','technical_maintainer');

-- profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  created_at timestamptz not null default now()
);
grant select on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

-- roles
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select, insert, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
create or replace function public.has_any_role(_user_id uuid, _roles public.app_role[])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = any(_roles))
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
revoke execute on function public.has_any_role(uuid, public.app_role[]) from public, anon;
grant execute on function public.has_any_role(uuid, public.app_role[]) to authenticated, service_role;

create policy "Profiles: own or president" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'super_admin')));
create policy "Roles: own or president" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'super_admin')));
create policy "Roles: president grants" on public.user_roles for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'super_admin')));
create policy "Roles: president revokes" on public.user_roles for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'super_admin'))
         and not (user_id = (select auth.uid()) and role = 'super_admin'));

-- the president's email, set by the site owner; never readable from the app
create table public.admin_bootstrap (email text primary key);
grant all on public.admin_bootstrap to service_role;
alter table public.admin_bootstrap enable row level security;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'))
  on conflict (id) do nothing;
  if exists (select 1 from public.admin_bootstrap b where lower(b.email) = lower(new.email)) then
    insert into public.user_roles (user_id, role) values (new.id, 'super_admin') on conflict do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- settings (single row)
create table public.site_settings (
  id boolean primary key default true check (id),
  delivery_fee_mad integer check (delivery_fee_mad is null or delivery_fee_mad >= 0),
  contact_email text,
  instagram_url text,
  updated_at timestamptz not null default now()
);
grant select on public.site_settings to anon, authenticated;
grant update on public.site_settings to authenticated;
grant all on public.site_settings to service_role;
alter table public.site_settings enable row level security;
create policy "Settings: public read" on public.site_settings for select to anon, authenticated using (true);
create policy "Settings: president edits" on public.site_settings for update to authenticated
  using ((select public.has_role((select auth.uid()), 'super_admin')))
  with check ((select public.has_role((select auth.uid()), 'super_admin')));
insert into public.site_settings (id) values (true);

-- products
create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  name_fr text,
  description text not null default '',
  description_fr text,
  category text not null check (category in ('hoodies','tshirts','caps','accessories')),
  price_mad integer not null check (price_mad >= 0),
  color text,
  color_fr text,
  color_hex text,
  group_key text,
  sizes text[] not null default '{}',
  images text[] not null default '{}',
  stock integer check (stock is null or stock >= 0),
  is_published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products (category, sort_order);
create index products_group_idx on public.products (group_key);
grant select on public.products to anon;
grant select, insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "Products: public read" on public.products for select to anon using (is_published);
create policy "Products: read" on public.products for select to authenticated
  using (is_published or (select public.has_any_role((select auth.uid()), array['super_admin','store_manager']::public.app_role[])));
create policy "Products: store adds" on public.products for insert to authenticated
  with check ((select public.has_any_role((select auth.uid()), array['super_admin','store_manager']::public.app_role[])));
create policy "Products: store edits" on public.products for update to authenticated
  using ((select public.has_any_role((select auth.uid()), array['super_admin','store_manager']::public.app_role[])))
  with check ((select public.has_any_role((select auth.uid()), array['super_admin','store_manager']::public.app_role[])));
create policy "Products: store deletes" on public.products for delete to authenticated
  using ((select public.has_any_role((select auth.uid()), array['super_admin','store_manager']::public.app_role[])));

-- orders
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_name text not null,
  phone text not null,
  email text,
  address text not null,
  city text not null,
  notes text,
  subtotal_mad integer not null,
  delivery_fee_mad integer,
  total_mad integer not null,
  payment_method text not null default 'cash_on_delivery' check (payment_method in ('cash_on_delivery')),
  status text not null default 'pending' check (status in ('pending','confirmed','shipped','delivered','cancelled')),
  locale text not null default 'en',
  created_at timestamptz not null default now()
);
create index orders_created_idx on public.orders (created_at desc);
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  color text,
  size text,
  unit_price_mad integer not null,
  quantity integer not null check (quantity > 0)
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);
grant select, update, delete on public.orders to authenticated;
grant select on public.order_items to authenticated;
grant all on public.orders, public.order_items to service_role;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
create policy "Orders: store reads" on public.orders for select to authenticated
  using ((select public.has_any_role((select auth.uid()), array['super_admin','store_manager']::public.app_role[])));
create policy "Orders: store updates" on public.orders for update to authenticated
  using ((select public.has_any_role((select auth.uid()), array['super_admin','store_manager']::public.app_role[])))
  with check ((select public.has_any_role((select auth.uid()), array['super_admin','store_manager']::public.app_role[])));
create policy "Orders: president deletes" on public.orders for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'super_admin')));
create policy "Order items: store reads" on public.order_items for select to authenticated
  using ((select public.has_any_role((select auth.uid()), array['super_admin','store_manager']::public.app_role[])));

-- Orders are only created here: prices and stock come from the catalogue, never from the browser.
create or replace function public.place_order(_customer jsonb, _items jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_name text := btrim(coalesce(_customer->>'name',''));
  v_phone text := btrim(coalesce(_customer->>'phone',''));
  v_email text := nullif(btrim(coalesce(_customer->>'email','')),'');
  v_address text := btrim(coalesce(_customer->>'address',''));
  v_city text := btrim(coalesce(_customer->>'city',''));
  v_notes text := nullif(btrim(coalesce(_customer->>'notes','')),'');
  v_locale text := case when _customer->>'locale' = 'fr' then 'fr' else 'en' end;
  v_item jsonb; v_prod public.products%rowtype; v_qty integer; v_size text;
  v_subtotal integer := 0; v_fee integer; v_order_id uuid; v_number text; v_lines jsonb := '[]'::jsonb;
begin
  if char_length(v_name) < 2 or char_length(v_name) > 120 then raise exception 'invalid_name'; end if;
  if v_phone !~ '^\+?[0-9 ().-]{8,20}$' then raise exception 'invalid_phone'; end if;
  if v_email is not null and (v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 255) then raise exception 'invalid_email'; end if;
  if char_length(v_address) < 5 or char_length(v_address) > 300 then raise exception 'invalid_address'; end if;
  if char_length(v_city) < 2 or char_length(v_city) > 80 then raise exception 'invalid_city'; end if;
  if v_notes is not null and char_length(v_notes) > 500 then raise exception 'invalid_notes'; end if;
  if jsonb_typeof(_items) <> 'array' or jsonb_array_length(_items) = 0 or jsonb_array_length(_items) > 30 then raise exception 'empty_cart'; end if;

  select delivery_fee_mad into v_fee from public.site_settings limit 1;
  v_number := 'TDA-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 5));
  insert into public.orders (order_number, customer_name, phone, email, address, city, notes, subtotal_mad, delivery_fee_mad, total_mad, locale)
  values (v_number, v_name, v_phone, v_email, v_address, v_city, v_notes, 0, v_fee, 0, v_locale)
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(_items) loop
    v_qty := (v_item->>'quantity')::integer;
    v_size := nullif(v_item->>'size','');
    if v_qty is null or v_qty < 1 or v_qty > 20 then raise exception 'invalid_quantity'; end if;
    select * into v_prod from public.products where id = (v_item->>'product_id')::uuid and is_published for update;
    if not found then raise exception 'product_unavailable'; end if;
    if cardinality(v_prod.sizes) > 0 and (v_size is null or not (v_size = any(v_prod.sizes))) then raise exception 'invalid_size'; end if;
    if cardinality(v_prod.sizes) = 0 then v_size := null; end if;
    if v_prod.stock is not null then
      if v_prod.stock < v_qty then raise exception 'out_of_stock:%', v_prod.name; end if;
      update public.products set stock = stock - v_qty, updated_at = now() where id = v_prod.id;
    end if;
    insert into public.order_items (order_id, product_id, product_name, color, size, unit_price_mad, quantity)
    values (v_order_id, v_prod.id, v_prod.name, v_prod.color, v_size, v_prod.price_mad, v_qty);
    v_subtotal := v_subtotal + v_prod.price_mad * v_qty;
    v_lines := v_lines || jsonb_build_object('name', v_prod.name, 'name_fr', v_prod.name_fr, 'color', v_prod.color, 'size', v_size, 'unit_price_mad', v_prod.price_mad, 'quantity', v_qty);
  end loop;

  update public.orders set subtotal_mad = v_subtotal, total_mad = v_subtotal + coalesce(v_fee, 0) where id = v_order_id;
  return jsonb_build_object('order_number', v_number, 'subtotal_mad', v_subtotal, 'delivery_fee_mad', v_fee,
    'total_mad', v_subtotal + coalesce(v_fee, 0), 'items', v_lines);
end $$;
revoke execute on function public.place_order(jsonb, jsonb) from public;
grant execute on function public.place_order(jsonb, jsonb) to anon, authenticated, service_role;

-- publications
create table public.publications (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  title_fr text,
  excerpt text not null default '',
  excerpt_fr text,
  body text not null default '',
  body_fr text,
  category text not null check (category in ('theatre','music','photography','poetry','interviews','stories','community')),
  cover_url text,
  gallery text[] not null default '{}',
  video_url text,
  published_at date,
  status text not null default 'draft' check (status in ('draft','published')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index publications_list_idx on public.publications (status, sort_order, created_at desc);
create index publications_category_idx on public.publications (category);
grant select on public.publications to anon;
grant select, insert, update, delete on public.publications to authenticated;
grant all on public.publications to service_role;
alter table public.publications enable row level security;
create or replace function public.can_manage_publication(_category text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles r where r.user_id = auth.uid() and (
    r.role in ('super_admin','media_editor')
    or (r.role = 'theatre_manager' and _category = 'theatre')
    or (r.role = 'music_manager' and _category = 'music')))
$$;
revoke execute on function public.can_manage_publication(text) from public, anon;
grant execute on function public.can_manage_publication(text) to authenticated, service_role;
create policy "Publications: public read" on public.publications for select to anon using (status = 'published');
create policy "Publications: read" on public.publications for select to authenticated
  using (status = 'published' or public.can_manage_publication(category));
create policy "Publications: editors add" on public.publications for insert to authenticated
  with check (public.can_manage_publication(category));
create policy "Publications: editors edit" on public.publications for update to authenticated
  using (public.can_manage_publication(category)) with check (public.can_manage_publication(category));
create policy "Publications: editors delete" on public.publications for delete to authenticated
  using (public.can_manage_publication(category));

-- events
create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  title_fr text,
  description text not null default '',
  description_fr text,
  poster_url text,
  starts_at timestamptz,
  location text,
  registration_info text,
  registration_info_fr text,
  registration_open boolean not null default false,
  domain text not null default 'general' check (domain in ('theatre','music','general')),
  status text not null default 'draft' check (status in ('draft','upcoming','past','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index events_list_idx on public.events (status, starts_at);
grant select on public.events to anon;
grant select, insert, update, delete on public.events to authenticated;
grant all on public.events to service_role;
alter table public.events enable row level security;
create or replace function public.can_manage_event(_domain text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles r where r.user_id = auth.uid() and (
    r.role = 'super_admin'
    or (r.role = 'theatre_manager' and _domain = 'theatre')
    or (r.role = 'music_manager' and _domain = 'music')))
$$;
revoke execute on function public.can_manage_event(text) from public, anon;
grant execute on function public.can_manage_event(text) to authenticated, service_role;
create policy "Events: public read" on public.events for select to anon using (status <> 'draft');
create policy "Events: read" on public.events for select to authenticated
  using (status <> 'draft' or public.can_manage_event(domain));
create policy "Events: managers add" on public.events for insert to authenticated with check (public.can_manage_event(domain));
create policy "Events: managers edit" on public.events for update to authenticated
  using (public.can_manage_event(domain)) with check (public.can_manage_event(domain));
create policy "Events: managers delete" on public.events for delete to authenticated using (public.can_manage_event(domain));

create table public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text not null check (char_length(email) <= 255 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text check (phone is null or char_length(phone) <= 30),
  message text check (message is null or char_length(message) <= 1000),
  created_at timestamptz not null default now()
);
create index event_registrations_event_idx on public.event_registrations (event_id, created_at desc);
grant insert on public.event_registrations to anon;
grant select, insert, delete on public.event_registrations to authenticated;
grant all on public.event_registrations to service_role;
alter table public.event_registrations enable row level security;
create or replace function public.event_accepts_registration(_event_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.events e where e.id = _event_id and e.status = 'upcoming' and e.registration_open)
$$;
grant execute on function public.event_accepts_registration(uuid) to anon, authenticated, service_role;
create or replace function public.can_manage_event_id(_event_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.events e where e.id = _event_id and public.can_manage_event(e.domain))
$$;
revoke execute on function public.can_manage_event_id(uuid) from public, anon;
grant execute on function public.can_manage_event_id(uuid) to authenticated, service_role;
create policy "Registrations: visitors register" on public.event_registrations for insert to anon
  with check (public.event_accepts_registration(event_id));
create policy "Registrations: signed-in register" on public.event_registrations for insert to authenticated
  with check (public.event_accepts_registration(event_id));
create policy "Registrations: managers read" on public.event_registrations for select to authenticated
  using (public.can_manage_event_id(event_id));
create policy "Registrations: managers delete" on public.event_registrations for delete to authenticated
  using (public.can_manage_event_id(event_id));

-- membership applications
create table public.membership_applications (
  id uuid primary key default gen_random_uuid(),
  membership_type text not null check (membership_type in ('ensa','student','global')),
  first_name text not null check (char_length(first_name) between 1 and 80),
  last_name text not null check (char_length(last_name) between 1 and 80),
  email text not null check (char_length(email) <= 255 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  country text not null check (char_length(country) between 2 and 80),
  city text not null check (char_length(city) between 1 and 80),
  institution text check (institution is null or char_length(institution) <= 160),
  age integer not null check (age between 13 and 110),
  skills text not null check (char_length(skills) between 2 and 600),
  experience text check (experience is null or char_length(experience) <= 1500),
  preferred_domain text not null check (preferred_domain in ('theatre','music','writing','photography','design','media','other')),
  motivation text not null check (char_length(motivation) between 20 and 2000),
  links text check (links is null or char_length(links) <= 500),
  locale text not null default 'en',
  status text not null default 'pending' check (status in ('pending','accepted','rejected')),
  admin_note text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index membership_applications_list_idx on public.membership_applications (status, created_at desc);
grant insert on public.membership_applications to anon;
grant select, insert, update, delete on public.membership_applications to authenticated;
grant all on public.membership_applications to service_role;
alter table public.membership_applications enable row level security;
create policy "Applications: visitors apply" on public.membership_applications for insert to anon
  with check (status = 'pending' and admin_note is null and reviewed_by is null and reviewed_at is null);
create policy "Applications: signed-in apply" on public.membership_applications for insert to authenticated
  with check (status = 'pending' and admin_note is null and reviewed_by is null and reviewed_at is null);
create policy "Applications: managers read" on public.membership_applications for select to authenticated
  using ((select public.has_any_role((select auth.uid()), array['super_admin','application_manager']::public.app_role[])));
create policy "Applications: managers review" on public.membership_applications for update to authenticated
  using ((select public.has_any_role((select auth.uid()), array['super_admin','application_manager']::public.app_role[])))
  with check ((select public.has_any_role((select auth.uid()), array['super_admin','application_manager']::public.app_role[])));
create policy "Applications: president deletes" on public.membership_applications for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'super_admin')));

-- community submissions
create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) <= 255 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  category text not null check (category in ('poetry','photography','music','theatre','article','video')),
  title text not null check (char_length(title) between 2 and 160),
  description text not null check (char_length(description) between 10 and 5000),
  file_path text check (file_path is null or file_path ~ '^incoming/[A-Za-z0-9._-]{1,200}$'),
  file_name text check (file_name is null or char_length(file_name) <= 255),
  file_type text check (file_type is null or char_length(file_type) <= 120),
  locale text not null default 'en',
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text,
  publication_id uuid references public.publications(id) on delete set null,
  created_at timestamptz not null default now()
);
create index submissions_list_idx on public.submissions (status, created_at desc);
create index submissions_publication_idx on public.submissions (publication_id);
grant insert on public.submissions to anon;
grant select, insert, update, delete on public.submissions to authenticated;
grant all on public.submissions to service_role;
alter table public.submissions enable row level security;
create policy "Submissions: visitors submit" on public.submissions for insert to anon
  with check (status = 'pending' and admin_note is null and publication_id is null);
create policy "Submissions: signed-in submit" on public.submissions for insert to authenticated
  with check (status = 'pending' and admin_note is null and publication_id is null);
create policy "Submissions: editors read" on public.submissions for select to authenticated
  using ((select public.has_any_role((select auth.uid()), array['super_admin','media_editor']::public.app_role[])));
create policy "Submissions: editors review" on public.submissions for update to authenticated
  using ((select public.has_any_role((select auth.uid()), array['super_admin','media_editor']::public.app_role[])))
  with check ((select public.has_any_role((select auth.uid()), array['super_admin','media_editor']::public.app_role[])));
create policy "Submissions: editors delete" on public.submissions for delete to authenticated
  using ((select public.has_any_role((select auth.uid()), array['super_admin','media_editor']::public.app_role[])));

-- files
create policy "Submission files: anyone can send" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'submissions' and name ~ '^incoming/[A-Za-z0-9._-]{1,200}$');
create policy "Submission files: editors read" on storage.objects for select to authenticated
  using (bucket_id = 'submissions' and (select public.has_any_role((select auth.uid()), array['super_admin','media_editor']::public.app_role[])));
create policy "Submission files: editors delete" on storage.objects for delete to authenticated
  using (bucket_id = 'submissions' and (select public.has_any_role((select auth.uid()), array['super_admin','media_editor']::public.app_role[])));
create policy "Media: staff upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (select public.has_any_role((select auth.uid()), array['super_admin','media_editor','store_manager','theatre_manager','music_manager']::public.app_role[])));
create policy "Media: staff read" on storage.objects for select to authenticated
  using (bucket_id = 'media' and (select public.has_any_role((select auth.uid()), array['super_admin','media_editor','store_manager','theatre_manager','music_manager']::public.app_role[])));
create policy "Media: staff delete" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (select public.has_any_role((select auth.uid()), array['super_admin','media_editor','store_manager','theatre_manager','music_manager']::public.app_role[])));

-- technical overview: counts only, no content
create or replace function public.admin_system_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_any_role(auth.uid(), array['super_admin','technical_maintainer']::public.app_role[]) then
    raise exception 'forbidden';
  end if;
  return jsonb_build_object(
    'products', (select count(*) from public.products),
    'orders', (select count(*) from public.orders),
    'publications', (select count(*) from public.publications),
    'events', (select count(*) from public.events),
    'event_registrations', (select count(*) from public.event_registrations),
    'membership_applications', (select count(*) from public.membership_applications),
    'submissions', (select count(*) from public.submissions),
    'accounts', (select count(*) from public.profiles),
    'staff', (select count(distinct user_id) from public.user_roles),
    'database_bytes', pg_database_size(current_database()),
    'checked_at', now());
end $$;
revoke execute on function public.admin_system_stats() from public, anon;
grant execute on function public.admin_system_stats() to authenticated, service_role;

insert into public.products (slug,name,name_fr,description,description_fr,category,price_mad,color,color_fr,color_hex,group_key,sizes,images,is_published,sort_order) values ('signature-hoodie-ivory','Theatro Signature Hoodie','Hoodie Signature Theatro','Off-white zip hoodie with a grey hood and lining. Gothic lettering across the chest, the twin masks and "One Soul. Many Expressions." printed large on the back.','Hoodie zippé blanc cassé, capuche et doublure grises. Lettrage gothique sur la poitrine, les deux masques et « One Soul. Many Expressions. » imprimés en grand au dos.','hoodies',299,'Ivory','Ivoire','#EDE6D8','signature-hoodie',ARRAY['S','M','L','XL']::text[],ARRAY['/__l5e/assets-v1/2f75c3ba-92e0-45a3-b982-4514e43d3ff0/hoodie_ivory.jpg']::text[],true,1);
insert into public.products (slug,name,name_fr,description,description_fr,category,price_mad,color,color_fr,color_hex,group_key,sizes,images,is_published,sort_order) values ('signature-hoodie-black','Theatro Signature Hoodie','Hoodie Signature Theatro','Black zip hoodie with a grey hood and lining. Gothic lettering across the chest, the twin masks and "One Soul. Many Expressions." printed large on the back.','Hoodie zippé noir, capuche et doublure grises. Lettrage gothique sur la poitrine, les deux masques et « One Soul. Many Expressions. » imprimés en grand au dos.','hoodies',299,'Black','Noir','#161616','signature-hoodie',ARRAY['S','M','L','XL']::text[],ARRAY['/__l5e/assets-v1/54fb302b-08db-4ece-83f6-bf1d6ba3030b/hoodie_black.jpg']::text[],true,2);
insert into public.products (slug,name,name_fr,description,description_fr,category,price_mad,color,color_fr,color_hex,group_key,sizes,images,is_published,sort_order) values ('masks-tee-black','Two Masks T-Shirt','T-shirt Deux Masques','Black T-shirt with a small emblem on the chest. On the back: the twin masks under "One Soul. Many Expressions."','T-shirt noir avec un petit emblème sur la poitrine. Au dos : les deux masques sous « One Soul. Many Expressions. »','tshirts',149,'Black','Noir','#161616','masks-tee',ARRAY['S','M','L','XL']::text[],ARRAY['/__l5e/assets-v1/0c6b1f7c-d9ee-41f1-8d8c-6dc65fc7e1f0/tee_black.jpg']::text[],true,3);
insert into public.products (slug,name,name_fr,description,description_fr,category,price_mad,color,color_fr,color_hex,group_key,sizes,images,is_published,sort_order) values ('masks-tee-ivory','Two Masks T-Shirt','T-shirt Deux Masques','Off-white T-shirt with a small emblem on the chest. On the back: the twin masks under "One Soul. Many Expressions."','T-shirt blanc cassé avec un petit emblème sur la poitrine. Au dos : les deux masques sous « One Soul. Many Expressions. »','tshirts',149,'Ivory','Ivoire','#EDE6D8','masks-tee',ARRAY['S','M','L','XL']::text[],ARRAY['/__l5e/assets-v1/a39b8435-b0e3-49a9-99fe-43f19637ddd7/tee_ivory.jpg']::text[],true,4);
insert into public.products (slug,name,name_fr,description,description_fr,category,price_mad,color,color_fr,color_hex,group_key,sizes,images,is_published,sort_order) values ('stage-cap','Stage Cap','Casquette Stage','Off-white cap with a washed grey brim. The twin masks on the front, "One Soul. Many Expressions." on the back, adjustable strap.','Casquette blanc cassé à visière grise délavée. Les deux masques à l''avant, « One Soul. Many Expressions. » à l''arrière, sangle réglable.','caps',99,'Ivory','Ivoire','#EDE6D8','stage-cap',ARRAY[]::text[],ARRAY['/__l5e/assets-v1/a06e32f4-9e48-46cf-a0bc-fb5b886af158/cap_ivory.jpg']::text[],true,5);
insert into public.publications (slug,title,title_fr,excerpt,excerpt_fr,body,body_fr,category,cover_url,gallery,video_url,status,sort_order) values ('nights-that-stay-with-us','Nights That Stay With Us','Des nuits qui restent','Some nights are more than just moments; they’re memories that stay with us forever. ✨','Certaines nuits sont plus que des instants ; ce sont des souvenirs qui restent pour toujours. ✨','Some nights are more than just moments; they’re memories that stay with us forever. ✨','Certaines nuits sont plus que des instants ; ce sont des souvenirs qui restent pour toujours. ✨','music','/__l5e/assets-v1/f687678a-f4cf-4cf7-a302-91ab15c9109c/moment_18.jpg',ARRAY['/__l5e/assets-v1/b301cec2-decd-4322-a00d-2336f5dedb63/moment_05.jpg','/__l5e/assets-v1/7dfca68d-d434-4725-83fb-34fa560e8a6b/moment_06.jpg','/__l5e/assets-v1/9055c935-5595-4806-b67e-43efee08632f/moment_07.jpg','/__l5e/assets-v1/ffdf0304-06a5-4c55-8578-da3f58f78c46/moment_16.jpg','/__l5e/assets-v1/f5610f81-1b89-46ff-ac6a-5199cad22b58/moment_17.jpg','/__l5e/assets-v1/4bfb6741-8da2-492e-9b46-e685882579c3/moment_19.jpg','/__l5e/assets-v1/9a0a8858-c0c0-4187-8fb8-9bcce71e06d7/moment_48.jpg','/__l5e/assets-v1/192b8a92-988a-4658-b74d-046ee6437845/moment_49.jpg','/__l5e/assets-v1/86090d33-7143-4435-84cd-8f7f03e52a0e/moment_50.jpg','/__l5e/assets-v1/9f536db0-d8d3-4960-b365-5bd3bf287264/moment_66.jpg']::text[],NULL,'published',1);
insert into public.publications (slug,title,title_fr,excerpt,excerpt_fr,body,body_fr,category,cover_url,gallery,video_url,status,sort_order) values ('behind-the-candle-light','Behind the Candle Light','Dans les coulisses du Candle Light','A huge thank you to the entire Teatro Del Alma team! ❤️ Behind this beautiful Candle Light event…','Un immense merci à toute l’équipe Teatro Del Alma ! ❤️ Derrière ce bel événement Candle Light…','A huge thank you to the entire Teatro Del Alma team! ❤️ Behind this beautiful Candle Light event…','Un immense merci à toute l’équipe Teatro Del Alma ! ❤️ Derrière ce bel événement Candle Light…','stories','/__l5e/assets-v1/06de9c8c-a7fa-46d2-8cef-8c9c085726c0/moment_02.jpg',ARRAY['/__l5e/assets-v1/dc81eb23-c83b-4979-bef5-cced4a8d8598/moment_03.jpg','/__l5e/assets-v1/4182aa3d-609f-4162-8b9f-93d6570b18af/moment_13.jpg','/__l5e/assets-v1/1d976ff0-0b98-40ef-8477-8227a6b28b60/moment_23.jpg','/__l5e/assets-v1/2f6a7f2f-54cc-4944-bd05-d523a2986ab9/moment_24.jpg','/__l5e/assets-v1/5fbfc6c2-b3cf-4c61-9241-9f84b8ea50cb/moment_25.jpg','/__l5e/assets-v1/f50bbc6f-d30f-40ff-9031-a9cf42b0f255/moment_26.jpg','/__l5e/assets-v1/d9a5d373-aa4f-417f-b5e1-5c38388ec5d8/moment_27.jpg','/__l5e/assets-v1/f7f8ae8b-edf2-4d50-a712-401e0a154f80/moment_28.jpg','/__l5e/assets-v1/c41392ca-c911-4152-8ed8-79a2c7610e05/moment_29.jpg','/__l5e/assets-v1/f2948ec3-bbeb-45f0-9cb0-69bf6e1d55c9/moment_30.jpg','/__l5e/assets-v1/6e1c39f4-2949-4530-92cd-24be542bbac0/moment_53.jpg','/__l5e/assets-v1/6018f8c5-becc-462f-888d-150501c89caf/moment_54.jpg','/__l5e/assets-v1/2b7fc72a-5947-4ab4-a3ec-eff3ba0060c5/moment_55.jpg']::text[],NULL,'published',2);
insert into public.publications (slug,title,title_fr,excerpt,excerpt_fr,body,body_fr,category,cover_url,gallery,video_url,status,sort_order) values ('gala-traditionnel-thank-you','Gala Traditionnel: Thank You','Gala Traditionnel : merci','A heartfelt thank you to everyone who joined us for our traditional gala! ❤️','Un merci du fond du cœur à toutes celles et ceux qui nous ont rejoints pour notre gala traditionnel ! ❤️','A heartfelt thank you to everyone who joined us for our traditional gala! ❤️','Un merci du fond du cœur à toutes celles et ceux qui nous ont rejoints pour notre gala traditionnel ! ❤️','photography','/__l5e/assets-v1/e97a5c16-18a2-4def-a030-5ea4eaede135/moment_11.jpg',ARRAY['/__l5e/assets-v1/0645b9c8-505e-4eb9-a20a-ad6900dc04cb/moment_00.jpg','/__l5e/assets-v1/7dd7934b-5317-4fa5-916a-c6fdb8097bed/moment_01.jpg','/__l5e/assets-v1/04b878f6-12c6-4af8-893c-1567f0615b6f/moment_08.jpg','/__l5e/assets-v1/c737b70a-d0e9-415f-bcbd-47387b8f974f/moment_09.jpg','/__l5e/assets-v1/1a64ebff-0edd-4c59-957f-a05df5cc8139/moment_10.jpg','/__l5e/assets-v1/cac03957-aa6d-44f9-b7b1-2edb5a63ba83/moment_12.jpg','/__l5e/assets-v1/34444cbf-1e70-4768-9ba1-d8909195fa29/moment_20.jpg','/__l5e/assets-v1/ffa0cb21-96b6-4459-a887-ae573b118fea/moment_21.jpg','/__l5e/assets-v1/9ddcc05c-2ac2-40d3-b5e8-096a34727b5a/moment_22.jpg','/__l5e/assets-v1/a2ff62dd-3020-4dad-9149-bdc8efd8392f/moment_52.jpg']::text[],NULL,'published',3);
insert into public.publications (slug,title,title_fr,excerpt,excerpt_fr,body,body_fr,category,cover_url,gallery,video_url,status,sort_order) values ('the-team-behind-the-gala','The Team Behind the Gala','L’équipe derrière le gala','Behind every successful event, there is a team giving the best of itself. 🫶','Derrière chaque événement réussi, il y a une équipe qui donne le meilleur d’elle-même. 🫶','Behind every successful event, there is a team giving the best of itself. 🫶','Derrière chaque événement réussi, il y a une équipe qui donne le meilleur d’elle-même. 🫶','community','/__l5e/assets-v1/81512180-23d5-494d-9ea2-45898eaf950b/moment_33.jpg',ARRAY['/__l5e/assets-v1/10990d1f-c2ba-4b4a-b1e8-218d47dd9e50/moment_04.jpg','/__l5e/assets-v1/c286d024-ab34-4b28-8390-423f12f24083/moment_14.jpg','/__l5e/assets-v1/28cf3b85-778e-4c96-91ac-0c59e0fc90cc/moment_15.jpg','/__l5e/assets-v1/ee15d719-7248-4a9f-bdd2-c0b92fc7023e/moment_32.jpg','/__l5e/assets-v1/94c26a5d-5749-49b8-9c05-a8b31751b0e5/moment_34.jpg','/__l5e/assets-v1/f113f253-d617-47e6-a07d-baafc17ad863/moment_35.jpg','/__l5e/assets-v1/9be9af1a-962b-467d-b154-0e73c21d0071/moment_36.jpg','/__l5e/assets-v1/75d67e8e-d18c-4b2d-8ee3-ed6d9bc7ff5a/moment_37.jpg','/__l5e/assets-v1/876e0642-e6a8-4a64-bbaf-a3e913c56027/moment_38.jpg','/__l5e/assets-v1/85e840f9-53af-4be5-8856-f069ad727456/moment_39.jpg','/__l5e/assets-v1/eb153308-ebd9-4512-bc0b-287cc4247783/moment_40.jpg','/__l5e/assets-v1/6bcc733e-a05a-43e4-80c9-680f4be0783d/moment_56.jpg','/__l5e/assets-v1/9dbe4f71-8ba8-40a3-beb1-5f77890c8f82/moment_57.jpg','/__l5e/assets-v1/a692dff4-3f00-4d29-b170-23b09111a71b/moment_58.jpg','/__l5e/assets-v1/5ac71c1a-a1de-41e0-b3f0-048852426cbf/moment_59.jpg']::text[],NULL,'published',4);
insert into public.publications (slug,title,title_fr,excerpt,excerpt_fr,body,body_fr,category,cover_url,gallery,video_url,status,sort_order) values ('meet-the-new-bureau','Meet the New Bureau','Découvrez le nouveau bureau','Meet the members of the new bureau and the roles they will hold this year.','Découvrez les membres du nouveau bureau et les rôles qu’ils occuperont cette année.','Meet the members of the new bureau and the roles they will hold this year.','Découvrez les membres du nouveau bureau et les rôles qu’ils occuperont cette année.','community','/__l5e/assets-v1/b737da18-41cf-4316-b759-b843b9faf887/moment_61.jpg',ARRAY['/__l5e/assets-v1/6008fc09-56b0-49a6-85af-332c29a38f4b/moment_62.jpg','/__l5e/assets-v1/006e0440-2c82-4eac-8f4e-16bdbb6bc2f1/moment_44.jpg','/__l5e/assets-v1/b1aec082-112d-4b0d-b93a-16f21ed2821b/moment_42.jpg','/__l5e/assets-v1/8d07e389-1c22-4b80-8e20-d7da8c5c4837/moment_45.jpg','/__l5e/assets-v1/36aeb64b-4c15-4f67-8a86-b729d0102d53/moment_41.jpg','/__l5e/assets-v1/e2f18a83-f16c-491f-bb44-3ed79b73e74a/moment_46.jpg','/__l5e/assets-v1/56094600-8e15-4ea5-90a2-c5f219105dd6/moment_43.jpg','/__l5e/assets-v1/48883c65-1df1-4c1b-ad14-929b7f185182/moment_47.jpg','/__l5e/assets-v1/d7ded364-0c3d-434d-a494-d6458588703f/moment_60.jpg','/__l5e/assets-v1/670809c7-fd2f-4099-bfe0-9f8cbe86e198/moment_64.jpg']::text[],NULL,'published',5);
insert into public.publications (slug,title,title_fr,excerpt,excerpt_fr,body,body_fr,category,cover_url,gallery,video_url,status,sort_order) values ('integration-week-on-camera','Integration Week, On Camera','L’intégration, face caméra','A short sketch filmed during integration week. #teatrodelalma #ensaf #intégration','Un court sketch tourné pendant l’intégration. #teatrodelalma #ensaf #intégration','A short sketch filmed during integration week. #teatrodelalma #ensaf #intégration','Un court sketch tourné pendant l’intégration. #teatrodelalma #ensaf #intégration','theatre','/__l5e/assets-v1/42bf9186-116f-4c38-971c-78a05c5b0ed0/integration_reel_poster.jpg',ARRAY[]::text[],'/__l5e/assets-v1/35989b73-d2b7-43a8-b6e4-e67da5175b24/integration_reel.mp4','published',6);
insert into public.events (slug,title,title_fr,description,description_fr,poster_url,starts_at,location,domain,status) values
 ('candle-light-2026','Candle Light Event','Candle Light Event','An evening unlike any other: live music by candlelight.','Une soirée pas comme les autres : musique live à la lueur des bougies.','/__l5e/assets-v1/8395f1f4-49cb-45e5-9cea-cd84ed198434/candle_light_poster.jpg','2026-10-28 19:00:00+01','Hall de l''ENSA','music','past'),
 ('gala-traditionnel','Gala Traditionnel','Gala Traditionnel','Our traditional gala.','Notre gala traditionnel.','/__l5e/assets-v1/e97a5c16-18a2-4def-a030-5ea4eaede135/moment_11.jpg',NULL,NULL,'general','past');