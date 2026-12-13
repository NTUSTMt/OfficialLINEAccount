-- 2026-12-13 Security Remediation: Revoke authenticated SELECT on internal events URLs
-- 目的：確保已登入一般社員 / 正取社員無法透過 PostgREST 讀取雲端資料夾、試算表網址/ID、群組連結
-- 正取社員之 LINE 群組連結仍由 SECURITY DEFINER RPC (僅限正取且未取消) 回傳
-- 幹部後台 (WebAdminEvents / WebAdminRoster) 改由 SECURITY DEFINER RPC (get_admin_events_rpc) 取得

REVOKE SELECT ON public.events FROM authenticated;
GRANT SELECT (
    id,
    title,
    title_en,
    start_date,
    end_date,
    deadline,
    fee,
    status,
    summary,
    summary_en,
    itinerary,
    itinerary_en,
    cover_image_url,
    created_at,
    updated_at
) ON public.events TO authenticated;
