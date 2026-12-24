-- Supporting indexes and restricted private report visibility.
create index if not exists community_comments_user_idx on public.community_comments(user_id);
create index if not exists community_reactions_user_idx on public.community_reactions(user_id);
create index if not exists community_reports_user_idx on public.community_reports(user_id);
create index if not exists community_reviews_user_idx on public.community_reviews(user_id);
create policy community_reports_own on public.community_reports
for select to authenticated using ((select auth.uid()) = user_id);
