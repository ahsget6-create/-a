-- ============================================================
-- إعداد قاعدة البيانات لمعرض الأعمال القابل للبيع (نسخة مُصلّحة أمنيًا)
-- انسخ كامل الملف إلى Supabase > SQL Editor واضغط Run
--
-- مهم قبل التشغيل: استبدل البريد REPLACE_WITH_ADMIN_EMAIL@example.com
-- أدناه ببريد المشتري الذي سيدخل لوحة التحكم. هذا هو الحساب الوحيد
-- المسموح له بالكتابة ورفع الصور وحذف المشاريع.
-- ============================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- 1) قائمة البريد المسموح له بالكتابة (حماية إضافية داخل قاعدة البيانات)
-- ------------------------------------------------------------
create table if not exists public.admin_emails (
  email text primary key
);

insert into public.admin_emails (email)
values ('REPLACE_WITH_ADMIN_EMAIL@example.com')
on conflict (email) do nothing;

alter table public.admin_emails enable row level security;

-- لا يقرأ أحد بريد المسؤول سوى صاحب البريد نفسه
revoke all on public.admin_emails from anon;

drop policy if exists "auth_read_own_admin_email" on public.admin_emails;
create policy "auth_read_own_admin_email" on public.admin_emails
  for select to authenticated
  using (email = auth.jwt() ->> 'email');

-- ------------------------------------------------------------
-- 2) جدول محتوى الموقع (صف واحد)
-- ------------------------------------------------------------
create table if not exists public.site_content (
  id                  int primary key default 1 check (id = 1),

  brand_name          text default '',
  hero_eyebrow        text default '',
  hero_title_1        text default '',
  hero_title_2        text default '',
  hero_lead           text default '',

  stat_1_number       text default '',
  stat_1_label        text default '',
  stat_2_number       text default '',
  stat_2_label        text default '',
  stat_3_number       text default '',
  stat_3_label        text default '',

  work_title          text default '',
  work_desc           text default '',

  about_title_1       text default '',
  about_title_2       text default '',
  about_body_1        text default '',
  about_body_2        text default '',
  about_note          text default '',

  skills_title        text default '',
  skills_desc         text default '',
  skills              jsonb default '[]'::jsonb,
  stack               jsonb default '[]'::jsonb,

  cta_title           text default '',
  cta_accent          text default '',

  contact_email       text default '',
  accent_color        text default '#c9ff3d',
  seo_title           text default '',
  seo_description     text default '',

  updated_at          timestamptz default now()
);

insert into public.site_content (id) values (1) on conflict (id) do nothing;

-- ------------------------------------------------------------
-- 3) جدول المشاريع
-- ------------------------------------------------------------
create table if not exists public.projects (
  id          uuid primary key default gen_random_uuid(),
  title       text not null default '',
  description text default '',
  category    text not null default 'web' check (category in ('web', 'brand', 'app')),
  tag         text default '',
  image_url   text default '',
  sort_order  int default 0,
  created_at  timestamptz default now()
);

-- ------------------------------------------------------------
-- 4) سياسات RLS: قراءة عامة، وكتابة FOR THE LISTED ADMIN ONLY
-- ------------------------------------------------------------
alter table public.site_content enable row level security;
alter table public.projects    enable row level security;

drop policy if exists "public_read_content"    on public.site_content;
drop policy if exists "auth_write_content"     on public.site_content;
drop policy if exists "auth_update_content"    on public.site_content;
drop policy if exists "public_read_projects"   on public.projects;
drop policy if exists "auth_write_projects"    on public.projects;
drop policy if exists "auth_insert_projects"   on public.projects;
drop policy if exists "auth_update_projects"   on public.projects;
drop policy if exists "auth_delete_projects"   on public.projects;

create policy "public_read_content" on public.site_content
  for select to anon, authenticated using (true);

-- تحديث فقط: لا إنشاء ولا حذف لصف المحتوى من الواجهة
create policy "auth_update_content" on public.site_content
  for update to authenticated
  using (auth.jwt() ->> 'email' in (select email from public.admin_emails))
  with check (auth.jwt() ->> 'email' in (select email from public.admin_emails));

create policy "public_read_projects" on public.projects
  for select to anon, authenticated using (true);

create policy "auth_insert_projects" on public.projects
  for insert to authenticated
  with check (auth.jwt() ->> 'email' in (select email from public.admin_emails));

create policy "auth_update_projects" on public.projects
  for update to authenticated
  using (auth.jwt() ->> 'email' in (select email from public.admin_emails))
  with check (auth.jwt() ->> 'email' in (select email from public.admin_emails));

create policy "auth_delete_projects" on public.projects
  for delete to authenticated
  using (auth.jwt() ->> 'email' in (select email from public.admin_emails));

-- ------------------------------------------------------------
-- 5) Storage: قراءة عامة للصور، ورفع/حذف للمسؤول فقط وبمسار وصيغة صورة
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio',
  'portfolio',
  true,
  8388608,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif']::text[]
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public_read_portfolio" on storage.objects;
drop policy if exists "auth_manage_portfolio" on storage.objects;
drop policy if exists "auth_upload_portfolio" on storage.objects;
drop policy if exists "auth_update_portfolio" on storage.objects;
drop policy if exists "auth_delete_portfolio" on storage.objects;

create policy "public_read_portfolio" on storage.objects
  for select to anon, authenticated using (bucket_id = 'portfolio');

create policy "auth_upload_portfolio" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'portfolio'
    and name ~ '^[0-9]{10,15}-[a-z0-9]{4,10}\.(png|jpg|webp|gif|avif)$'
    and auth.jwt() ->> 'email' in (select email from public.admin_emails)
  );

create policy "auth_update_portfolio" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'portfolio'
    and name ~ '^[0-9]{10,15}-[a-z0-9]{4,10}\.(png|jpg|webp|gif|avif)$'
    and auth.jwt() ->> 'email' in (select email from public.admin_emails)
  )
  with check (
    bucket_id = 'portfolio'
    and name ~ '^[0-9]{10,15}-[a-z0-9]{4,10}\.(png|jpg|webp|gif|avif)$'
    and auth.jwt() ->> 'email' in (select email from public.admin_emails)
  );

create policy "auth_delete_portfolio" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'portfolio'
    and name ~ '^[0-9]{10,15}-[a-z0-9]{4,10}\.(png|jpg|webp|gif|avif)$'
    and auth.jwt() ->> 'email' in (select email from public.admin_emails)
  );
