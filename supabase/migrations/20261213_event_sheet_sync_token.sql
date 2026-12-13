-- =============================================================================
-- Event Sheet Per-Event Sync Token Migration (2026-12-13)
-- Purpose: Store SHA-256 hash of each event's scoped SHEET_SYNC_TOKEN so event
--          spreadsheets no longer hold SUPABASE_SERVICE_ROLE_KEY or LINE bot tokens.
-- =============================================================================

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS sheet_sync_token_hash text;

-- Hide sheet_sync_token_hash from anon/authenticated SELECT
REVOKE SELECT ON public.events FROM anon, authenticated;
GRANT SELECT (
  id, title, start_date, end_date, deadline, fee, status,
  summary, itinerary, cover_image_url, created_at, updated_at,
  drive_folder_url, spreadsheet_url, spreadsheet_id, line_group_url,
  title_en, summary_en, itinerary_en
) ON public.events TO anon, authenticated;
