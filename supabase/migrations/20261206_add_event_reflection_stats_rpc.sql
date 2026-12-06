-- ==============================================================================
-- 國立臺灣科技大學登山社 - 活動心得公開／未公開篇數統計 RPC
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.get_event_reflection_stats_rpc(p_event_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
    v_public_count INTEGER := 0;
    v_private_count INTEGER := 0;
BEGIN
    IF p_event_id IS NULL OR trim(p_event_id) = '' THEN
        RETURN jsonb_build_object('publicCount', 0, 'privateCount', 0);
    END IF;

    SELECT
        COUNT(*) FILTER (WHERE COALESCE(is_public, TRUE) = TRUE),
        COUNT(*) FILTER (WHERE COALESCE(is_public, TRUE) = FALSE)
    INTO v_public_count, v_private_count
    FROM reflections
    WHERE event_id = p_event_id;

    RETURN jsonb_build_object(
        'publicCount', COALESCE(v_public_count, 0),
        'privateCount', COALESCE(v_private_count, 0)
    );
END;
$function$;

GRANT EXECUTE ON FUNCTION get_event_reflection_stats_rpc(TEXT) TO anon, authenticated, service_role;
