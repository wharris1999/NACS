create table public.nacs_comments (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 display_name text not null check (char_length(display_name) between 3 and 24 and display_name ~ '^[A-Za-z0-9_.-]+$'),
 body text not null check (char_length(btrim(body)) between 1 and 1000),
 topic text not null default 'general' check (topic in ('general','rankings','matches','teams','players')),
 created_at timestamptz not null default now(),
 hidden boolean not null default false
);
alter table public.nacs_comments enable row level security;
revoke all on public.nacs_comments from anon, authenticated;
grant select(id,user_id,display_name,body,topic,created_at) on public.nacs_comments to anon, authenticated;
grant insert(display_name,body,topic) on public.nacs_comments to authenticated;
grant delete on public.nacs_comments to authenticated;
create policy "Public visible comments" on public.nacs_comments for select to anon, authenticated using (not hidden);
create policy "Members post as themselves" on public.nacs_comments for insert to authenticated with check ((select auth.uid()) = user_id and not hidden and coalesce(((select auth.jwt())->>'is_anonymous')::boolean,false) = false);
create policy "Members delete own comments" on public.nacs_comments for delete to authenticated using ((select auth.uid()) = user_id);
create index nacs_comments_topic_created_idx on public.nacs_comments(topic,created_at desc) where not hidden;
create index nacs_comments_user_id_idx on public.nacs_comments(user_id);
