-- Restore Supabase's server-role grants for project tables created via migrations.
-- This does not grant anon/authenticated any additional access.
-- RLS and the separate limited client grants remain unchanged.
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
-- Apply to subsequent objects created by this migration's database owner as well.
alter default privileges in schema public grant select,insert,update,delete on tables to service_role;
alter default privileges in schema public grant usage,select on sequences to service_role;
