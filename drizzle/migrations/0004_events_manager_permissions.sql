create or replace function public.can_manage_event(_domain text)
returns boolean language sql stable security definer set search_path to 'public'
as $$
  select exists (select 1 from public.user_roles r where r.user_id = auth.uid() and (
    r.role in ('super_admin','events_manager')
    or (r.role = 'theatre_manager' and _domain = 'theatre')
    or (r.role = 'music_manager' and _domain = 'music')))
$$;

alter policy "Media: staff upload" on storage.objects
  with check ((bucket_id = 'media') and (select public.has_any_role((select auth.uid()), array['super_admin','media_editor','theatre_manager','music_manager','events_manager']::public.app_role[])));
alter policy "Media: staff read" on storage.objects
  using ((bucket_id = 'media') and (select public.has_any_role((select auth.uid()), array['super_admin','media_editor','theatre_manager','music_manager','events_manager']::public.app_role[])));
alter policy "Media: staff delete" on storage.objects
  using ((bucket_id = 'media') and (select public.has_any_role((select auth.uid()), array['super_admin','media_editor','theatre_manager','music_manager','events_manager']::public.app_role[])));