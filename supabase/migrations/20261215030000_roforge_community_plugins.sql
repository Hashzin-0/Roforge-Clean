-- Extend audited community contributions with plugin kind without modifying existing rows.
ALTER TABLE public.community_submissions DROP CONSTRAINT IF EXISTS community_submissions_kind_check;
ALTER TABLE public.community_submissions ADD CONSTRAINT community_submissions_kind_check
 CHECK (kind IN ('skill','agent','mcp','api','diretriz','vault','asset','plugin','template','script'));
