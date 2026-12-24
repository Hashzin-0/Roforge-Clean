-- Gemini evidence assessments are moderation-only and must not leak through PostgREST.
-- RLS filters rows; column privileges also protect the advisory content.
revoke select on table public.community_reviews from anon, authenticated;
grant select (
 id, submission_id, user_id, rating, score, task_description, commentary,
 before_path, after_path, status, version, created_at
) on table public.community_reviews to anon, authenticated;
-- The server-side service_role retains its existing full-table privileges.
