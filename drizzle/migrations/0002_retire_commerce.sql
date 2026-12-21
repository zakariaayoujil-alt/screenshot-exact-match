drop function if exists public.place_order(jsonb, jsonb);

drop policy if exists "Products: public read" on public.products;
drop policy if exists "Products: read" on public.products;
drop policy if exists "Products: store adds" on public.products;
drop policy if exists "Products: store edits" on public.products;
drop policy if exists "Products: store deletes" on public.products;
drop policy if exists "Orders: store reads" on public.orders;
drop policy if exists "Orders: store updates" on public.orders;
drop policy if exists "Orders: president deletes" on public.orders;
drop policy if exists "Order items: store reads" on public.order_items;
revoke all on public.products, public.orders, public.order_items from anon, authenticated;
comment on table public.products is 'DEPRECATED: the site has no shop. Closed to all app roles; not used by the app.';
comment on table public.orders is 'DEPRECATED: the site has no shop. Closed to all app roles; not used by the app.';
comment on table public.order_items is 'DEPRECATED: the site has no shop. Closed to all app roles; not used by the app.';
comment on column public.site_settings.delivery_fee_mad is 'DEPRECATED: the site has no shop. Not used by the app.';

delete from public.user_roles where role = 'store_manager';
alter table public.user_roles add constraint user_roles_no_store_role check (role <> 'store_manager');
comment on type public.app_role is 'The value store_manager is DEPRECATED: the site has no shop. A check on user_roles blocks it.';

drop policy if exists "Media: staff upload" on storage.objects;
drop policy if exists "Media: staff read" on storage.objects;
drop policy if exists "Media: staff delete" on storage.objects;
create policy "Media: staff upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (select public.has_any_role((select auth.uid()), array['super_admin','media_editor','theatre_manager','music_manager']::public.app_role[])));
create policy "Media: staff read" on storage.objects for select to authenticated
  using (bucket_id = 'media' and (select public.has_any_role((select auth.uid()), array['super_admin','media_editor','theatre_manager','music_manager']::public.app_role[])));
create policy "Media: staff delete" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (select public.has_any_role((select auth.uid()), array['super_admin','media_editor','theatre_manager','music_manager']::public.app_role[])));

create or replace function public.admin_system_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_any_role(auth.uid(), array['super_admin','technical_maintainer']::public.app_role[]) then
    raise exception 'forbidden';
  end if;
  return jsonb_build_object(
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