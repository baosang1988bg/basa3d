-- Trend Clips Viewer (Hybrid Local + Cloud): private bucket for vertical 9:16 marketing videos
-- and preview thumbnails synced from `projects/video/` on the workshop PC.
-- Idempotent and safe on both hosted Supabase and plain-PostgreSQL test DB (`scripts/test-db-setup.ts`).
-- Private (`public = false`): served to authenticated admin/staff only via short-lived signed URLs.

insert into storage.buckets (id, name, public)
values ('marketing-videos', 'marketing-videos', false)
on conflict (id) do nothing;

update storage.buckets
  set file_size_limit = 52428800,
      allowed_mime_types = array['video/mp4', 'image/jpeg', 'image/png', 'image/webp']
  where id = 'marketing-videos';
