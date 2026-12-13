-- =============================================================================
-- Security Remediation Migration (2026-12-13)
-- Target: OfficialLINEAccount (bvyyuobmizfrosbgcqbu)
-- Basis: Full security audit (run-1) + live production schema inspection
-- Note: Designed to be seamless for normal LIFF / Web Admin frontend usage.
--       Do NOT apply without reviewing & testing in a staging/local DB first.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Column-level protection trigger on public.members
--    Preserves normal self-updates (e.g., src/App.tsx updating avatar_url)
--    while blocking non-officer/non-service_role writes to privileged columns.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.trg_fn_protect_member_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
    v_jwt_sub TEXT := auth.jwt() ->> 'sub';
    v_is_privileged BOOLEAN := (
        COALESCE(auth.role(), '') = 'service_role'
        OR COALESCE((auth.jwt() ->> 'is_officer')::boolean, FALSE) = TRUE
        OR (v_jwt_sub IS NOT NULL AND public.is_officer(v_jwt_sub))
    );
BEGIN
    IF NOT v_is_privileged THEN
        IF NEW.is_officer IS DISTINCT FROM OLD.is_officer
           OR NEW.officer_role IS DISTINCT FROM OLD.officer_role
           OR NEW.is_official_member IS DISTINCT FROM OLD.is_official_member
           OR NEW.payment_status IS DISTINCT FROM OLD.payment_status
           OR NEW.membership_expires_at IS DISTINCT FROM OLD.membership_expires_at
           OR NEW.line_user_id IS DISTINCT FROM OLD.line_user_id THEN
            RAISE EXCEPTION 'Forbidden: 不可直接修改權限或繳費狀態欄位' USING ERRCODE = '42501';
        END IF;
    END IF;
    RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_protect_member_privileged_columns ON public.members;
CREATE TRIGGER trg_protect_member_privileged_columns
    BEFORE UPDATE ON public.members
    FOR EACH ROW
    EXECUTE FUNCTION public.trg_fn_protect_member_privileged_columns();

-- -----------------------------------------------------------------------------
-- 2. Column-level protection trigger on public.event_signups
--    Normal member signups/cancellations use SECURITY DEFINER RPCs
--    (signup_rpc / cancel_event_signup_rpc). Direct PostgREST writes by
--    non-officers cannot forge approval, payment, or refund columns.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.trg_fn_protect_event_signup_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
    v_jwt_sub TEXT := auth.jwt() ->> 'sub';
    v_is_privileged BOOLEAN := (
        COALESCE(auth.role(), '') = 'service_role'
        OR COALESCE((auth.jwt() ->> 'is_officer')::boolean, FALSE) = TRUE
        OR (v_jwt_sub IS NOT NULL AND public.is_officer(v_jwt_sub))
    );
BEGIN
    IF NOT v_is_privileged THEN
        IF TG_OP = 'INSERT' THEN
            -- Force safe initial state on any direct insert
            IF COALESCE(NEW.payment_status::text, '未繳費 Unpaid') <> '未繳費 Unpaid'
               OR COALESCE(NEW.refund_needed, FALSE) = TRUE
               OR COALESCE(NEW.status::text, '審核中 Checking') NOT IN ('審核中 Checking', '備取 Waitlisted') THEN
                RAISE EXCEPTION 'Forbidden: 報名狀態須透過 signup_rpc 建立' USING ERRCODE = '42501';
            END IF;
        ELSIF TG_OP = 'UPDATE' THEN
            IF NEW.payment_status IS DISTINCT FROM OLD.payment_status
               OR NEW.refund_needed IS DISTINCT FROM OLD.refund_needed
               OR NEW.event_id IS DISTINCT FROM OLD.event_id
               OR NEW.line_user_id IS DISTINCT FROM OLD.line_user_id
               OR NEW.is_official_member_snapshot IS DISTINCT FROM OLD.is_official_member_snapshot
               OR (NEW.status IS DISTINCT FROM OLD.status AND NEW.status::text <> '已取消 Cancelled') THEN
                RAISE EXCEPTION 'Forbidden: 不可直接修改審核、繳費或退費狀態欄位' USING ERRCODE = '42501';
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_protect_event_signup_columns ON public.event_signups;
CREATE TRIGGER trg_protect_event_signup_columns
    BEFORE INSERT OR UPDATE ON public.event_signups
    FOR EACH ROW
    EXECUTE FUNCTION public.trg_fn_protect_event_signup_columns();

-- -----------------------------------------------------------------------------
-- 3. Hide payments.verify_token from anon/authenticated column SELECT
--    notify-dispatcher already fetches verify_token server-side via service_role
--    when omitted by the client (supabase/functions/notify-dispatcher/index.ts:419-430).
-- -----------------------------------------------------------------------------
REVOKE SELECT ON public.payments FROM anon, authenticated;
GRANT SELECT (
    id, line_user_id, type, bank_last5, status, notes, created_at, updated_at,
    amount, target_type, target_id, proof_image_url, officer_notes, confirmed_by,
    confirmed_at, name, notification_status, selected_ids, actual_amount,
    discrepancy_reasons, discrepancy_note, refund_status, refund_amount,
    refund_method, refund_reason, refunded_at, refund_proof_url
) ON public.payments TO authenticated;

-- -----------------------------------------------------------------------------
-- 4. Tighten audit_logs and sync_queue INSERT RLS policies
--    Triggers run as SECURITY DEFINER; direct member inserts must not forge actor
--    or pollute sync_queue.
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Authenticated insert audit" ON public.audit_logs;
CREATE POLICY "Authenticated insert audit"
    ON public.audit_logs
    FOR INSERT
    TO authenticated
    WITH CHECK (
        actor_user_id IS NULL
        OR actor_user_id = (auth.jwt() ->> 'sub')
        OR COALESCE((auth.jwt() ->> 'is_officer')::boolean, FALSE) = TRUE
    );

DROP POLICY IF EXISTS "Allow insert to sync_queue" ON public.sync_queue;
CREATE POLICY "Officers insert sync_queue"
    ON public.sync_queue
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.role() = 'service_role'
        OR COALESCE((auth.jwt() ->> 'is_officer')::boolean, FALSE) = TRUE
    );

-- officers Public read officers kept per user confirmation (external website reads officers.line_user_id).

-- -----------------------------------------------------------------------------
-- 5. Patch submit_payment_rpc:
--    - Require authenticated JWT matching p_line_user_id (or officer/service_role)
--    - Replace weak MD5() verify_token with extensions.gen_random_bytes(32) CSPRNG
--    - Ignore client-supplied membershipExpiryDate
--    - Do NOT return verify_token to paying member
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_payment_rpc(p_line_user_id text, p_details jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_jwt_sub TEXT;
    v_payment_id TEXT;
    v_verify_token TEXT;
    v_item_id TEXT;
    v_event_id TEXT;
    v_loan_id TEXT;
    v_event_title TEXT;
    v_selected_ids JSONB;
    v_item_labels TEXT[] := ARRAY[]::TEXT[];
    v_has_membership BOOLEAN := FALSE;
    v_calculated_amount INTEGER := 0;
    v_event_fee INTEGER;
    v_loan_rent INTEGER;
    v_last5 TEXT;
    v_note TEXT;
    v_expiry TEXT;
    v_member_name TEXT;
    v_equip_names TEXT;
    v_target_item_status payment_status_enum;
    v_target_payment_status TEXT;
    v_officer_notes TEXT;
    v_notification_status TEXT;
    v_proof_url TEXT;
    i INTEGER;
BEGIN
    IF p_line_user_id IS NULL OR trim(p_line_user_id) = '' THEN
        RETURN jsonb_build_object('success', FALSE, 'error', '缺少必要的 line_user_id 參數');
    END IF;

    v_jwt_sub := auth.jwt() ->> 'sub';
    IF COALESCE(auth.role(), '') <> 'service_role' THEN
        IF v_jwt_sub IS NULL OR trim(v_jwt_sub) = '' THEN
            RETURN jsonb_build_object('success', FALSE, 'error', 'Unauthorized: 請先登入後再操作');
        END IF;
        IF v_jwt_sub <> trim(p_line_user_id) AND NOT public.is_officer(v_jwt_sub) THEN
            RETURN jsonb_build_object('success', FALSE, 'error', 'Forbidden: 身分不符，禁止操作他人資料');
        END IF;
    END IF;

    v_selected_ids := COALESCE(p_details->'selectedIds', '[]'::jsonb);
    v_last5 := COALESCE(p_details->>'last5Digits', '00000');
    v_note := COALESCE(p_details->>'note', '');
    -- Ignore client-supplied membershipExpiryDate; calculated server-side
    v_expiry := NULL;
    v_proof_url := p_details->>'proofImageUrl';

    FOR i IN 0 .. (jsonb_array_length(v_selected_ids) - 1) LOOP
        v_item_id := v_selected_ids->>i;
        IF v_item_id = 'fee_membership' THEN
            v_has_membership := TRUE;
            v_calculated_amount := v_calculated_amount + 200;
        END IF;
    END LOOP;

    FOR i IN 0 .. (jsonb_array_length(v_selected_ids) - 1) LOOP
        v_item_id := v_selected_ids->>i;
        IF v_item_id LIKE 'act_%' THEN
            v_event_id := substring(v_item_id from 5);
            SELECT fee INTO v_event_fee FROM events WHERE id = v_event_id;
            v_calculated_amount := v_calculated_amount + COALESCE(v_event_fee, 0);
        ELSIF v_item_id LIKE 'eq_%' THEN
            v_loan_id := substring(v_item_id from 4);
            SELECT total_rent INTO v_loan_rent FROM loans WHERE id = v_loan_id AND line_user_id = p_line_user_id;
            IF v_loan_rent IS NOT NULL THEN
                v_calculated_amount := v_calculated_amount + v_loan_rent;
            END IF;
        END IF;
    END LOOP;

    IF v_calculated_amount = 0 THEN
        v_target_item_status := '已繳費 Paid';
        v_target_payment_status := '已核銷 Confirmed';
        v_officer_notes := '系統自動審核：0 元免費項目直接核銷完成';
        v_notification_status := 'not_needed';
    ELSE
        v_target_item_status := '待確認 Checking';
        v_target_payment_status := '待確認 Checking';
        v_officer_notes := '待幹部人工對帳核銷';
        v_notification_status := 'pending';
    END IF;

    v_payment_id := 'PAY_' || TO_CHAR(CURRENT_DATE, 'YYYYMMDD') || '_' || LPAD(FLOOR(RANDOM() * 9000 + 1000)::TEXT, 4, '0');
    v_verify_token := encode(extensions.gen_random_bytes(32), 'hex');

    SELECT name INTO v_member_name FROM members WHERE line_user_id = p_line_user_id;
    IF v_member_name IS NULL OR trim(v_member_name) = '' THEN
        v_member_name := COALESCE(p_details->>'name', '未知社員');
    END IF;

    FOR i IN 0 .. (jsonb_array_length(v_selected_ids) - 1) LOOP
        v_item_id := v_selected_ids->>i;

        IF v_item_id = 'fee_membership' THEN
            v_item_labels := array_append(v_item_labels, '社費 200 元');

            IF v_calculated_amount = 0 THEN
                UPDATE members
                SET is_official_member = TRUE,
                    membership_expires_at = CASE 
                        WHEN v_expiry IS NOT NULL AND v_expiry ~ '^\d{4}-\d{2}-\d{2}$' THEN v_expiry::DATE
                        ELSE (CURRENT_DATE + INTERVAL '1 year')::DATE
                    END,
                    updated_at = NOW()
                WHERE line_user_id = p_line_user_id;
            END IF;

        ELSIF v_item_id LIKE 'act_%' THEN
            v_event_id := substring(v_item_id from 5);

            UPDATE event_signups 
            SET payment_status = v_target_item_status,
                updated_at = NOW()
            WHERE line_user_id = p_line_user_id AND event_id = v_event_id;

            SELECT title INTO v_event_title FROM events WHERE id = v_event_id;
            v_item_labels := array_append(v_item_labels, '活動：' || COALESCE(v_event_title, v_event_id));

        ELSIF v_item_id LIKE 'eq_%' THEN
            v_loan_id := substring(v_item_id from 4);

            UPDATE loans 
            SET payment_status = v_target_item_status,
                updated_at = NOW()
            WHERE line_user_id = p_line_user_id AND id = v_loan_id;

            SELECT string_agg(COALESCE(e.name, '裝備') || ' x ' || li.quantity::text, '、')
            INTO v_equip_names
            FROM loan_items li
            LEFT JOIN equipments e ON e.id = li.equipment_id
            WHERE li.loan_id = v_loan_id;

            IF v_equip_names IS NOT NULL AND trim(v_equip_names) != '' THEN
                v_item_labels := array_append(v_item_labels, '裝備：' || v_equip_names || ' (' || v_loan_id || ')' || CASE WHEN v_has_membership THEN ' (社員5折)' ELSE '' END);
            ELSE
                v_item_labels := array_append(v_item_labels, '裝備租借：' || v_loan_id || CASE WHEN v_has_membership THEN ' (社員5折)' ELSE '' END);
            END IF;
        END IF;
    END LOOP;

    INSERT INTO payments (
        id,
        line_user_id,
        name,
        type,
        amount,
        bank_last5,
        proof_image_url,
        status,
        verify_token,
        selected_ids,
        notes,
        officer_notes,
        notification_status,
        created_at,
        updated_at
    ) VALUES (
        v_payment_id,
        p_line_user_id,
        v_member_name,
        array_to_string(v_item_labels, ', '),
        v_calculated_amount,
        v_last5,
        v_proof_url,
        v_target_payment_status,
        v_verify_token,
        v_selected_ids,
        v_note,
        v_officer_notes,
        v_notification_status,
        NOW(),
        NOW()
    );

    RETURN jsonb_build_object(
        'success', TRUE,
        'payment_id', v_payment_id,
        'items', array_to_string(v_item_labels, ', '),
        'is_zero_amount', (v_calculated_amount = 0),
        'status', v_target_payment_status
    );
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object(
        'success', FALSE,
        'error', '資料庫處理失敗: ' || SQLERRM || ' (SQLSTATE: ' || SQLSTATE || ')'
    );
END;
$function$
;


-- -----------------------------------------------------------------------------
-- 6. Patch verify_payment_by_token:
--    - Add FOR UPDATE row lock
--    - Reject NULL/empty stored verify_token
--    - Reject resurrection from Voided / Refunded / Discrepancy / Rejected states
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.verify_payment_by_token(p_payment_id text, p_verify_token text, p_officer_name text DEFAULT 'Email 單鍵核銷'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_payment RECORD;
    v_now TIMESTAMPTZ := NOW();
    v_signup RECORD;
    v_new_signup_status event_signup_status_enum;
    v_extracted_expiry TEXT;
    v_calculated_expiry DATE;
    v_user_email TEXT;
    v_user_language TEXT;
    v_selected_ids JSONB;
    v_event_ids TEXT[] := ARRAY[]::TEXT[];
    v_loan_ids TEXT[] := ARRAY[]::TEXT[];
    v_has_membership BOOLEAN := FALSE;
    v_item_id TEXT;
    i INTEGER;
BEGIN
    -- 參數基本防禦
    IF p_payment_id IS NULL OR trim(p_payment_id) = '' THEN
        RETURN jsonb_build_object('success', FALSE, 'error', '缺少繳費單號 (Missing paymentId)');
    END IF;

    IF p_verify_token IS NULL OR trim(p_verify_token) = '' THEN
        RETURN jsonb_build_object('success', FALSE, 'error', '缺少安全金鑰 (Missing verifyToken)');
    END IF;

    -- 查詢該筆繳費紀錄
    SELECT * INTO v_payment FROM payments WHERE id = p_payment_id FOR UPDATE;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', FALSE, 'error', '找不到繳費單號：' || p_payment_id);
    END IF;

    -- 查詢繳費社員的 Email 與 偏好語系
    IF v_payment.line_user_id IS NOT NULL THEN
        SELECT email, COALESCE(preferred_language, 'zh') INTO v_user_email, v_user_language FROM members WHERE line_user_id = v_payment.line_user_id;
    END IF;

    -- 嚴格比對安全金鑰 (空值或未設定一律拒絕，防止繞過)
    IF v_payment.verify_token IS NULL OR trim(v_payment.verify_token) = '' OR v_payment.verify_token != trim(p_verify_token) THEN
        RETURN jsonb_build_object('success', FALSE, 'error', '安全金鑰無效或已過期，拒絕核銷 (Invalid verifyToken)');
    END IF;

    -- 禁止將已作廢、已退款、繳費異常或退件的繳費單透過舊連結重新核銷
    IF v_payment.status LIKE '%已作廢%' OR v_payment.status LIKE '%Voided%'
       OR v_payment.status LIKE '%已退款%' OR v_payment.status LIKE '%Refunded%'
       OR v_payment.status LIKE '%繳費異常%' OR v_payment.status LIKE '%Discrepancy%'
       OR v_payment.status LIKE '%退件%' OR v_payment.status LIKE '%Rejected%'
       OR COALESCE(v_payment.refund_status, '') IN ('已退款 Refunded', 'Refunded') THEN
        RETURN jsonb_build_object('success', FALSE, 'error', '此繳費單狀態為終態或異常，禁止以舊核銷連結重新核銷');
    END IF;

    -- 檢查是否先前已核銷
    IF v_payment.status LIKE '%已核銷%' OR v_payment.status LIKE '%Confirmed%' THEN
        RETURN jsonb_build_object(
            'success', TRUE,
            'alreadyConfirmed', TRUE,
            'paymentId', v_payment.id,
            'userName', COALESCE(v_payment.name, '社員'),
            'userEmail', v_user_email,
            'userLanguage', COALESCE(v_user_language, 'zh'),
            'amount', v_payment.amount,
            'items', COALESCE(NULLIF(v_payment.type, ''), '社團活動/裝備費用'),
            'lineUserId', v_payment.line_user_id,
            'proofImageUrl', v_payment.proof_image_url,
            'message', '該繳費單先前已完成核銷 (Already Confirmed)'
        );
    END IF;

    -- 1. 更新 payments 主狀態為「已核銷 Confirmed」
    UPDATE payments
    SET status = '已核銷 Confirmed',
        confirmed_by = COALESCE(p_officer_name, 'Email 單鍵核銷'),
        confirmed_at = v_now,
        updated_at = v_now
    WHERE id = p_payment_id;

    -- 解析該筆繳費單所屬之精確品項清單
    v_selected_ids := COALESCE(v_payment.selected_ids, '[]'::jsonb);
    IF jsonb_typeof(v_selected_ids) = 'array' AND jsonb_array_length(v_selected_ids) > 0 THEN
        FOR i IN 0 .. (jsonb_array_length(v_selected_ids) - 1) LOOP
            v_item_id := v_selected_ids->>i;
            IF v_item_id LIKE 'act_%' THEN
                v_event_ids := array_append(v_event_ids, substring(v_item_id from 5));
            ELSIF v_item_id LIKE 'eq_%' THEN
                v_loan_ids := array_append(v_loan_ids, substring(v_item_id from 4));
            ELSIF v_item_id = 'fee_membership' THEN
                v_has_membership := TRUE;
            END IF;
        END LOOP;
    END IF;

    -- 2. 連動更新活動報名表 (event_signups)：精準限定本次繳費單所勾選的活動
    IF v_payment.line_user_id IS NOT NULL THEN
        IF array_length(v_event_ids, 1) > 0 THEN
            FOR v_signup IN 
                SELECT id, status 
                FROM event_signups 
                WHERE line_user_id = v_payment.line_user_id 
                  AND event_id = ANY(v_event_ids)
                  AND payment_status != '已繳費 Paid'
            LOOP
                v_new_signup_status := v_signup.status;
                IF v_signup.status::text LIKE '%正取%' AND v_signup.status::text NOT LIKE '%已繳費%' THEN
                    v_new_signup_status := '正取（已繳費）Confirmed (Paid)'::event_signup_status_enum;
                END IF;

                UPDATE event_signups
                SET payment_status = '已繳費 Paid',
                    status = v_new_signup_status,
                    updated_at = v_now
                WHERE id = v_signup.id;
            END LOOP;
        ELSIF v_payment.target_id IS NOT NULL AND v_payment.target_type = 'event' THEN
            FOR v_signup IN 
                SELECT id, status 
                FROM event_signups 
                WHERE line_user_id = v_payment.line_user_id 
                  AND event_id = v_payment.target_id
                  AND payment_status != '已繳費 Paid'
            LOOP
                v_new_signup_status := v_signup.status;
                IF v_signup.status::text LIKE '%正取%' AND v_signup.status::text NOT LIKE '%已繳費%' THEN
                    v_new_signup_status := '正取（已繳費）Confirmed (Paid)'::event_signup_status_enum;
                END IF;

                UPDATE event_signups
                SET payment_status = '已繳費 Paid',
                    status = v_new_signup_status,
                    updated_at = v_now
                WHERE id = v_signup.id;
            END LOOP;
        ELSIF v_payment.type LIKE '%活動%' THEN
            -- 舊版無 selected_ids 繳費單 fallback：只更新處於「待確認 Checking」的活動報名紀錄，絕不波及未繳費活動
            FOR v_signup IN 
                SELECT id, status 
                FROM event_signups 
                WHERE line_user_id = v_payment.line_user_id 
                  AND payment_status = '待確認 Checking'
            LOOP
                v_new_signup_status := v_signup.status;
                IF v_signup.status::text LIKE '%正取%' AND v_signup.status::text NOT LIKE '%已繳費%' THEN
                    v_new_signup_status := '正取（已繳費）Confirmed (Paid)'::event_signup_status_enum;
                END IF;

                UPDATE event_signups
                SET payment_status = '已繳費 Paid',
                    status = v_new_signup_status,
                    updated_at = v_now
                WHERE id = v_signup.id;
            END LOOP;
        END IF;

        -- 3. 連動更新社員社費 (members)
        IF v_has_membership OR v_payment.type LIKE '%社費%' OR v_payment.type LIKE '%Membership%' OR v_payment.target_type = 'membership' THEN
            v_extracted_expiry := substring(v_payment.type from '(\d{4}[-/]\d{2}[-/]\d{2})');
            IF v_extracted_expiry IS NOT NULL THEN
                BEGIN
                    v_calculated_expiry := replace(v_extracted_expiry, '/', '-')::DATE;
                EXCEPTION WHEN OTHERS THEN
                    v_calculated_expiry := NULL;
                END;
            ELSE
                v_calculated_expiry := NULL;
            END IF;

            UPDATE members
            SET payment_status = '已繳費 Paid',
                is_official_member = TRUE,
                membership_expires_at = COALESCE(v_calculated_expiry, membership_expires_at),
                updated_at = v_now
            WHERE line_user_id = v_payment.line_user_id;
        END IF;

        -- 4. 連動更新裝備租借 (loans)：精準限定本次繳費單所勾選的訂單 ID
        IF array_length(v_loan_ids, 1) > 0 THEN
            UPDATE loans
            SET payment_status = '已繳費 Paid',
                updated_at = v_now
            WHERE line_user_id = v_payment.line_user_id
              AND id = ANY(v_loan_ids)
              AND payment_status != '已繳費 Paid';
        ELSIF v_payment.target_id IS NOT NULL AND (v_payment.target_type = 'loan' OR v_payment.target_type = 'equipment') THEN
            UPDATE loans
            SET payment_status = '已繳費 Paid',
                updated_at = v_now
            WHERE line_user_id = v_payment.line_user_id
              AND id = v_payment.target_id
              AND payment_status != '已繳費 Paid';
        ELSIF v_payment.type LIKE '%裝備%' OR v_payment.type LIKE '%租借%' THEN
            -- 舊版 fallback：只更新處於「待確認 Checking」的租借紀錄
            UPDATE loans
            SET payment_status = '已繳費 Paid',
                updated_at = v_now
            WHERE line_user_id = v_payment.line_user_id
              AND payment_status = '待確認 Checking';
        END IF;
    END IF;

    RETURN jsonb_build_object(
        'success', TRUE,
        'alreadyConfirmed', FALSE,
        'paymentId', v_payment.id,
        'userName', COALESCE(v_payment.name, '社員'),
        'userEmail', v_user_email,
        'userLanguage', COALESCE(v_user_language, 'zh'),
        'amount', v_payment.amount,
        'items', COALESCE(NULLIF(v_payment.type, ''), '社團活動/裝備費用'),
        'lineUserId', v_payment.line_user_id,
        'proofImageUrl', v_payment.proof_image_url,
        'message', '核銷成功！系統已自動連動更新對應之報名與租借狀態'
    );
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object(
        'success', FALSE,
        'error', '核銷處理失敗: ' || SQLERRM || ' (SQLSTATE: ' || SQLSTATE || ')'
    );
END;
$function$
;


-- -----------------------------------------------------------------------------
-- 7. Require JWT ownership (or officer/service_role) on remaining member RPCs
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_equipment_loan_rpc(p_line_user_id text, p_details jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_jwt_sub TEXT;
    v_line_user_id TEXT;
    v_member RECORD;
    v_is_official BOOLEAN := FALSE;
    v_user_name TEXT := '未知社員';
    v_pickup_date DATE;
    v_return_date DATE;
    v_days INTEGER := 1;
    v_extra_days INTEGER := 0;
    v_purpose TEXT;
    v_other_purpose TEXT;
    v_cart JSONB;
    v_equip_id TEXT;
    v_qty INTEGER;
    v_equip RECORD;
    v_item_base INTEGER := 0;
    v_unit_price INTEGER := 0;
    v_subtotal INTEGER := 0;
    v_total_rent INTEGER := 0;
    v_total_deposit INTEGER := 0;
    v_loan_id TEXT;
    v_item_count INTEGER := 0;
    v_items_snapshot JSONB := '[]'::jsonb;
    v_item RECORD;
    v_loan_status loans.status%TYPE := '待領取 To Be Collected';
    v_loan_payment_status loans.payment_status%TYPE;
BEGIN
    IF p_line_user_id IS NULL OR trim(p_line_user_id) = '' THEN
        RETURN jsonb_build_object('status', 'error', 'message', '缺少使用者身分識別碼 (Missing User ID)');
    END IF;

    v_line_user_id := trim(p_line_user_id);
    v_jwt_sub := auth.jwt() ->> 'sub';
    IF COALESCE(auth.role(), '') <> 'service_role' THEN
        IF v_jwt_sub IS NULL OR trim(v_jwt_sub) = '' THEN
            RETURN jsonb_build_object('status', 'error', 'message', 'Unauthorized: 請先登入後再借用裝備');
        END IF;
        IF v_jwt_sub <> trim(p_line_user_id) AND NOT public.is_officer(v_jwt_sub) THEN
            RETURN jsonb_build_object('status', 'error', 'message', 'Forbidden: 身分不符，禁止冒用他人借用裝備');
        END IF;
    END IF;


    SELECT name, is_official_member, membership_expires_at
    INTO v_member
    FROM members
    WHERE line_user_id = v_line_user_id;

    IF FOUND THEN
        v_user_name := COALESCE(NULLIF(trim(v_member.name), ''), NULLIF(trim(p_details->>'borrowerName'), ''), '未知社員');
        IF v_member.is_official_member IS TRUE AND
           (v_member.membership_expires_at IS NULL OR v_member.membership_expires_at >= CURRENT_DATE) THEN
            v_is_official := TRUE;
        END IF;
    ELSE
        v_user_name := COALESCE(NULLIF(trim(p_details->>'borrowerName'), ''), '未註冊成員');
        INSERT INTO members (line_user_id, name, is_official_member, created_at, updated_at)
        VALUES (v_line_user_id, v_user_name, FALSE, NOW(), NOW())
        ON CONFLICT (line_user_id) DO NOTHING;
    END IF;

    BEGIN
        v_pickup_date := (p_details->>'pickupDate')::DATE;
        v_return_date := (p_details->>'returnDate')::DATE;
    EXCEPTION WHEN OTHERS THEN
        RETURN jsonb_build_object('status', 'error', 'message', '日期格式無效 (Invalid Date Range)');
    END;

    IF v_pickup_date IS NULL OR v_return_date IS NULL THEN
        RETURN jsonb_build_object('status', 'error', 'message', '領取與歸還日期不得為空');
    END IF;

    IF v_return_date < v_pickup_date THEN
        RETURN jsonb_build_object('status', 'error', 'message', '歸還日期不能早於領取日期');
    END IF;

    v_days := GREATEST(1, (v_return_date - v_pickup_date) + 1);
    v_extra_days := GREATEST(0, v_days - 2);

    v_purpose := COALESCE(NULLIF(trim(p_details->>'purpose'), ''), '社團出隊');
    v_other_purpose := NULLIF(trim(p_details->>'otherPurpose'), '');
    v_cart := p_details->'cart';

    IF v_cart IS NULL OR jsonb_typeof(v_cart) <> 'object' OR v_cart = '{}'::jsonb THEN
        RETURN jsonb_build_object('status', 'error', 'message', '購物車清單為空');
    END IF;

    v_loan_id := 'ORD_' || TO_CHAR(CURRENT_DATE, 'YYYYMMDD') || '_' || LPAD(FLOOR(RANDOM() * 9000 + 1000)::TEXT, 4, '0');

    FOR v_equip_id, v_qty IN
        SELECT key, value::INTEGER FROM jsonb_each_text(v_cart)
    LOOP
        IF v_qty > 0 THEN
            v_item_count := v_item_count + 1;

            SELECT id, name, available_qty, is_borrowable,
                   COALESCE(price_2day, 0) AS p2,
                   COALESCE(price_extra_day, 0) AS p_extra
            INTO v_equip
            FROM equipments
            WHERE id = v_equip_id
            FOR UPDATE;

            IF NOT FOUND THEN
                RAISE EXCEPTION '裝備代號 [%] 不存在', v_equip_id;
            END IF;

            IF v_equip.is_borrowable IS NOT TRUE THEN
                RAISE EXCEPTION '裝備 [%] 目前設定為不開放借用', v_equip.name;
            END IF;

            IF v_equip.available_qty < v_qty THEN
                RAISE EXCEPTION '裝備 [%] 庫存不足！剩餘可用 %，欲借用 %', v_equip.name, v_equip.available_qty, v_qty;
            END IF;

            UPDATE equipments
            SET available_qty = available_qty - v_qty,
                updated_at = NOW()
            WHERE id = v_equip_id;

            v_item_base := COALESCE(v_equip.p2, 0) + (v_extra_days * COALESCE(v_equip.p_extra, 0));
            IF v_purpose = '社團出隊' THEN
                v_unit_price := 0;
            ELSIF v_is_official THEN
                v_unit_price := ROUND(v_item_base * 0.5);
            ELSE
                v_unit_price := v_item_base;
            END IF;

            v_subtotal := v_unit_price * v_qty;
            v_total_rent := v_total_rent + v_subtotal;

            v_items_snapshot := v_items_snapshot || jsonb_build_array(
                jsonb_build_object(
                    'equipment_id', v_equip_id,
                    'name', v_equip.name,
                    'quantity', v_qty,
                    'unit_price', v_unit_price,
                    'subtotal', v_subtotal
                )
            );
        END IF;
    END LOOP;

    IF v_item_count = 0 THEN
        RETURN jsonb_build_object('status', 'error', 'message', '購物車內無有效數量之品項');
    END IF;

    IF v_total_rent = 0 THEN
        v_loan_payment_status := '已繳費 Paid'::payment_status_enum;
    ELSE
        v_loan_payment_status := '未繳費 Unpaid'::payment_status_enum;
    END IF;

    INSERT INTO loans (
        id,
        line_user_id,
        name,
        start_date,
        end_date,
        days,
        purpose,
        purpose_other,
        status,
        payment_status,
        total_fee,
        total_deposit,
        total_rent,
        is_official_member_snapshot,
        items,
        notes,
        created_at,
        updated_at
    ) VALUES (
        v_loan_id,
        v_line_user_id,
        v_user_name,
        v_pickup_date,
        v_return_date,
        v_days,
        v_purpose,
        v_other_purpose,
        v_loan_status,
        v_loan_payment_status,
        v_total_rent,
        v_total_deposit,
        v_total_rent,
        v_is_official,
        v_items_snapshot,
        COALESCE(
            NULLIF(trim(p_details->>'notes'), ''),
            CASE
                WHEN v_purpose = '社團出隊' THEN '【社團出隊免租金】'
                WHEN v_is_official THEN '【社員個人 5 折適用】'
                ELSE '【非社員原價】'
            END
        ),
        NOW(),
        NOW()
    );

    FOR v_item IN
        SELECT
            elem->>'equipment_id' AS equipment_id,
            (elem->>'quantity')::INTEGER AS quantity,
            (elem->>'unit_price')::INTEGER AS unit_price,
            (elem->>'subtotal')::INTEGER AS subtotal
        FROM jsonb_array_elements(v_items_snapshot) AS elem
    LOOP
        INSERT INTO loan_items (
            loan_id,
            equipment_id,
            quantity,
            unit_price_snapshot,
            subtotal
        ) VALUES (
            v_loan_id,
            v_item.equipment_id,
            v_item.quantity,
            v_item.unit_price,
            v_item.subtotal
        );
    END LOOP;

    RETURN jsonb_build_object(
        'status', 'success',
        'message', '租借申請已成功送出！',
        'loanId', v_loan_id,
        'totalRent', v_total_rent,
        'totalDeposit', v_total_deposit,
        'days', v_days,
        'isOfficial', v_is_official,
        'paymentStatus', v_loan_payment_status
    );
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object(
        'status', 'error',
        'message', '資料庫處理失敗: ' || SQLERRM
    );
END;
$function$
;


CREATE OR REPLACE FUNCTION public.get_my_achievements(p_line_user_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_jwt_sub TEXT;
    v_activities JSONB := '[]'::jsonb;
    v_total_attended INTEGER := 0;
    v_reflections_count INTEGER := 0;
BEGIN
    IF p_line_user_id IS NULL OR trim(p_line_user_id) = '' THEN
        RETURN jsonb_build_object(
            'totalAttended', 0,
            'reflectionsCount', 0,
            'activities', '[]'::jsonb
        );
    END IF;
    v_jwt_sub := auth.jwt() ->> 'sub';
    IF COALESCE(auth.role(), '') <> 'service_role' THEN
        IF v_jwt_sub IS NULL OR trim(v_jwt_sub) = '' OR (v_jwt_sub <> trim(p_line_user_id) AND NOT public.is_officer(v_jwt_sub)) THEN
            RETURN jsonb_build_object('totalAttended', 0, 'reflectionsCount', 0, 'activities', '[]'::jsonb);
        END IF;
    END IF;


    -- 查詢已結束且審核為正取的出隊活動 (加上 s.status::text 轉型)
    SELECT 
        COALESCE(jsonb_agg(act), '[]'::jsonb),
        COUNT(*),
        COUNT(reflection_id)
    INTO v_activities, v_total_attended, v_reflections_count
    FROM (
        SELECT 
            jsonb_build_object(
                'eventId', e.id,
                'title', e.title,
                'date', to_char(e.end_date, 'YYYY/MM/DD'),
                'img', COALESCE(e.cover_image_url, 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=400'),
                'hasReflected', (r.id IS NOT NULL),
                'reflection', CASE 
                    WHEN r.id IS NOT NULL THEN jsonb_build_object(
                        'difficulty', COALESCE(r.difficulty_rating, 5),
                        'beauty', COALESCE(r.beauty_rating, 5),
                        'content', COALESCE(r.content, ''),
                        'imageUrl', CASE 
                            WHEN jsonb_typeof(r.photo_urls) = 'array' AND jsonb_array_length(r.photo_urls) > 0 
                            THEN r.photo_urls->>0 
                            ELSE '' 
                        END
                    )
                    ELSE NULL 
                END
            ) AS act,
            r.id AS reflection_id
        FROM event_signups s
        JOIN events e ON s.event_id = e.id
        LEFT JOIN reflections r ON r.event_id = e.id AND r.line_user_id = p_line_user_id
        WHERE s.line_user_id = p_line_user_id
          AND (s.status::text LIKE '%正取%' OR s.status::text LIKE '%Confirmed%' OR s.status::text LIKE '%錄取%')
          AND s.status::text NOT LIKE '%取消%'
          AND e.end_date < CURRENT_DATE
        ORDER BY e.end_date DESC
    ) t;

    RETURN jsonb_build_object(
        'totalAttended', v_total_attended,
        'reflectionsCount', v_reflections_count,
        'activities', v_activities
    );
END;
$function$
;


CREATE OR REPLACE FUNCTION public.get_my_payment_history(p_line_user_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_jwt_sub TEXT;
    v_history JSONB := '[]'::jsonb;
    v_total_spent INTEGER := 0;
BEGIN
    IF p_line_user_id IS NULL OR trim(p_line_user_id) = '' THEN
        RETURN jsonb_build_object(
            'totalSpent', 0,
            'history', '[]'::jsonb
        );
    END IF;
    v_jwt_sub := auth.jwt() ->> 'sub';
    IF COALESCE(auth.role(), '') <> 'service_role' THEN
        IF v_jwt_sub IS NULL OR trim(v_jwt_sub) = '' OR (v_jwt_sub <> trim(p_line_user_id) AND NOT public.is_officer(v_jwt_sub)) THEN
            RETURN jsonb_build_object('totalSpent', 0, 'history', '[]'::jsonb);
        END IF;
    END IF;


    -- 查詢該用戶之所有繳費紀錄並按時間降冪排序
    SELECT 
        COALESCE(jsonb_agg(h), '[]'::jsonb),
        COALESCE(SUM(
            CASE 
                WHEN (status::text LIKE '%已核銷%' OR status::text LIKE '%Confirmed%' OR status::text LIKE '%已確認%' OR status::text LIKE '%已核對%' OR status::text LIKE '%已繳%' OR status::text = 'Paid')
                     AND status::text NOT LIKE '%待確認%' AND status::text NOT LIKE '%待核對%' AND status::text NOT LIKE '%Checking%'
                THEN display_amount 
                ELSE 0 
            END
        ), 0)
    INTO v_history, v_total_spent
    FROM (
        SELECT jsonb_build_object(
            'id', id,
            'date', to_char(created_at, 'YYYY-MM-DD HH24:MI:SS'),
            'type', CASE 
                WHEN type ILIKE '%社籍%' OR type ILIKE '%社費%' OR type ILIKE '%Membership%' THEN '社費'
                WHEN type ILIKE '%活動%' OR type ILIKE '%登山%' OR type ILIKE '%act_%' THEN '活動'
                WHEN type ILIKE '%裝備%' OR type ILIKE '%租用%' OR type ILIKE '%eq_%' THEN '裝備'
                ELSE '全部'
            END,
            'title', COALESCE(type, '未命名項目'),
            'amount', display_amount,
            'name', COALESCE(name, ''),
            'last5Digits', COALESCE(bank_last5, ''),
            'note', COALESCE(officer_notes, ''),
            'status', COALESCE(status, '待確認 Checking')
        ) AS h,
        display_amount,
        status
        FROM (
            SELECT 
                id,
                created_at,
                type,
                name,
                bank_last5,
                officer_notes,
                status,
                COALESCE(amount, 0) AS display_amount
            FROM payments
            WHERE line_user_id = p_line_user_id
        ) sub
        ORDER BY created_at DESC
    ) t;

    RETURN jsonb_build_object(
        'totalSpent', v_total_spent,
        'history', v_history
    );
END;
$function$
;


CREATE OR REPLACE FUNCTION public.get_unpaid_items_rpc(p_line_user_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_jwt_sub TEXT;
    v_member members%ROWTYPE;
    v_is_expired BOOLEAN := FALSE;
    v_is_unpaid BOOLEAN := FALSE;
    v_membership JSONB := '[]'::jsonb;
    v_activities JSONB := '[]'::jsonb;
    v_equipments JSONB := '[]'::jsonb;
    v_is_official BOOLEAN := FALSE;
BEGIN
    IF p_line_user_id IS NULL OR trim(p_line_user_id) = '' THEN
        RETURN jsonb_build_object(
            'membership', '[]'::jsonb,
            'activities', '[]'::jsonb,
            'equipments', '[]'::jsonb
        );
    END IF;
    v_jwt_sub := auth.jwt() ->> 'sub';
    IF COALESCE(auth.role(), '') <> 'service_role' THEN
        IF v_jwt_sub IS NULL OR trim(v_jwt_sub) = '' OR (v_jwt_sub <> trim(p_line_user_id) AND NOT public.is_officer(v_jwt_sub)) THEN
            RETURN jsonb_build_object('membership', '[]'::jsonb, 'activities', '[]'::jsonb, 'equipments', '[]'::jsonb);
        END IF;
    END IF;


    -- 1. 檢查社費狀態
    SELECT * INTO v_member FROM members WHERE line_user_id = p_line_user_id;

    IF FOUND THEN
        IF v_member.membership_expires_at IS NOT NULL AND v_member.membership_expires_at < CURRENT_DATE THEN
            v_is_expired := TRUE;
        END IF;

        v_is_official := COALESCE(v_member.is_official_member, FALSE) AND NOT v_is_expired;

        -- 只要不是有效正式社員（尚未入社或社籍已過期），且目前無待審核社費單，即提供繳社交費選項
        IF NOT v_is_official THEN
            IF (v_member.payment_status IS NULL OR (
                v_member.payment_status::text NOT LIKE '%待確認%' 
                AND v_member.payment_status::text NOT LIKE '%Checking%'
            )) THEN
                v_membership := jsonb_build_array(
                    jsonb_build_object(
                        'id', 'fee_membership',
                        'name', '社籍與社費 (Membership Fee)',
                        'amount', 200
                    )
                );
            END IF;
        END IF;
    ELSE
        -- members 表中尚無該使用者，肯定非社員，提供繳社交費選項
        v_membership := jsonb_build_array(
            jsonb_build_object(
                'id', 'fee_membership',
                'name', '社籍與社費 (Membership Fee)',
                'amount', 200
            )
        );
    END IF;

    -- 2. 查詢正取活動欠款 (從 event_signups 與 events 關聯)
    SELECT COALESCE(jsonb_agg(act), '[]'::jsonb)
    INTO v_activities
    FROM (
        SELECT jsonb_build_object(
            'id', 'act_' || e.id,
            'name', '活動：' || e.title,
            'amount', COALESCE(e.fee, 0)
        ) AS act
        FROM event_signups s
        JOIN events e ON s.event_id = e.id
        WHERE s.line_user_id = p_line_user_id
          AND (s.status::text LIKE '%正取%' OR s.status::text LIKE '%Confirmed%')
          AND s.status::text NOT LIKE '%取消%'
          AND (s.payment_status IS NULL OR (
              s.payment_status::text NOT LIKE '%已繳費%' 
              AND s.payment_status::text NOT LIKE '%Paid%'
              AND s.payment_status::text NOT LIKE '%待確認%'
              AND s.payment_status::text NOT LIKE '%Checking%'
          ))
        ORDER BY e.start_date ASC
    ) t;

    -- 3. 查詢裝備租借欠款 (從 loans 與 loan_items、equipments 關聯)
    SELECT COALESCE(jsonb_agg(eq), '[]'::jsonb)
    INTO v_equipments
    FROM (
        SELECT jsonb_build_object(
            'id', 'eq_' || l.id,
            'name', COALESCE(eq_sub.name, '裝備租借'),
            'amount', CASE 
                WHEN li.subtotal IS NOT NULL AND li.subtotal > 0 THEN li.subtotal
                ELSE COALESCE(l.total_rent, 0)
            END,
            'orderId', l.id,
            'qty', COALESCE(li.quantity, 1),
            'pickupDate', to_char(l.start_date, 'YYYY-MM-DD'),
            'returnDate', to_char(l.end_date, 'YYYY-MM-DD'),
            'purpose', COALESCE(l.purpose, '個人使用'),
            'isOfficial', CASE WHEN v_is_official THEN '是' ELSE '否' END
        ) AS eq
        FROM loans l
        LEFT JOIN loan_items li ON l.id = li.loan_id
        LEFT JOIN equipments eq_sub ON li.equipment_id = eq_sub.id
        WHERE l.line_user_id = p_line_user_id
          AND l.status::text NOT LIKE '%取消%'
          AND l.status::text NOT LIKE '%歸還%'
          AND (l.payment_status IS NULL OR (
              l.payment_status::text NOT LIKE '%已繳費%' 
              AND l.payment_status::text NOT LIKE '%Paid%'
              AND l.payment_status::text NOT LIKE '%待確認%'
              AND l.payment_status::text NOT LIKE '%Checking%'
          ))
        ORDER BY l.start_date ASC
    ) t;

    RETURN jsonb_build_object(
        'membership', v_membership,
        'activities', v_activities,
        'equipments', v_equipments
    );
END;
$function$
;


CREATE OR REPLACE FUNCTION public.get_unpaid_payments(p_line_user_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_jwt_sub TEXT;
    v_membership JSONB := '[]'::jsonb;
    v_activities JSONB := '[]'::jsonb;
    v_equipments JSONB := '[]'::jsonb;
    v_member members%ROWTYPE;
    v_is_official BOOLEAN := FALSE;
    v_is_expired BOOLEAN := FALSE;
BEGIN
    IF p_line_user_id IS NULL OR trim(p_line_user_id) = '' THEN
        RETURN jsonb_build_object(
            'membership', '[]'::jsonb,
            'activities', '[]'::jsonb,
            'equipments', '[]'::jsonb
        );
    END IF;
    v_jwt_sub := auth.jwt() ->> 'sub';
    IF COALESCE(auth.role(), '') <> 'service_role' THEN
        IF v_jwt_sub IS NULL OR trim(v_jwt_sub) = '' OR (v_jwt_sub <> trim(p_line_user_id) AND NOT public.is_officer(v_jwt_sub)) THEN
            RETURN jsonb_build_object('membership', '[]'::jsonb, 'activities', '[]'::jsonb, 'equipments', '[]'::jsonb);
        END IF;
    END IF;


    -- 1. 查詢社員基本資料與社籍狀態
    SELECT * INTO v_member FROM members WHERE line_user_id = p_line_user_id;
    IF FOUND THEN
        IF v_member.membership_expires_at IS NOT NULL AND v_member.membership_expires_at < CURRENT_DATE THEN
            v_is_expired := TRUE;
        END IF;

        v_is_official := COALESCE(v_member.is_official_member, FALSE) AND NOT v_is_expired;

        -- 只要不是有效正式社員 (非社員或過期)，且無審核中的社費申報，即一律提供繳社交費選項
        IF NOT v_is_official THEN
            IF (v_member.payment_status IS NULL OR (v_member.payment_status::text NOT LIKE '%待確認%' AND v_member.payment_status::text NOT LIKE '%Checking%')) THEN
                v_membership := jsonb_build_array(
                    jsonb_build_object(
                        'id', 'fee_membership',
                        'name', '社籍與社費 (Membership Fee)',
                        'amount', 200
                    )
                );
            END IF;
        END IF;
    ELSE
        -- 尚未建立 member 紀錄者，預設為非社員，提供繳社交費選項
        v_membership := jsonb_build_array(
            jsonb_build_object(
                'id', 'fee_membership',
                'name', '社籍與社費 (Membership Fee)',
                'amount', 200
            )
        );
    END IF;

    -- 2. 查詢正取活動欠款 (從 event_signups 與 events 關聯)
    SELECT COALESCE(jsonb_agg(act), '[]'::jsonb)
    INTO v_activities
    FROM (
        SELECT jsonb_build_object(
            'id', 'act_' || e.id,
            'name', '活動：' || e.title,
            'amount', COALESCE(e.fee, 0)
        ) AS act
        FROM event_signups s
        JOIN events e ON s.event_id = e.id
        WHERE s.line_user_id = p_line_user_id
          AND (s.status::text LIKE '%正取%' OR s.status::text LIKE '%Confirmed%')
          AND s.status::text NOT LIKE '%取消%'
          AND (s.payment_status IS NULL OR (
              s.payment_status::text NOT LIKE '%已繳費%' 
              AND s.payment_status::text NOT LIKE '%待確認%'
              AND s.payment_status::text NOT LIKE '%Checking%'
              AND s.payment_status::text != '已繳費 Paid'
          ))
        ORDER BY e.start_date ASC
    ) t;

    -- 3. 查詢裝備租借欠款 (修正 NOT LIKE '%Paid%' 子字串碰撞)
    SELECT COALESCE(jsonb_agg(eq), '[]'::jsonb)
    INTO v_equipments
    FROM (
        SELECT jsonb_build_object(
            'id', 'eq_' || l.id,
            'name', COALESCE(eq_sub.name, '裝備租借'),
            'amount', CASE 
                WHEN li.id IS NOT NULL THEN COALESCE(li.subtotal, 0)
                ELSE COALESCE(l.total_rent, 0)
            END,
            'orderId', l.id,
            'qty', COALESCE(li.quantity, 1),
            'pickupDate', to_char(l.start_date, 'YYYY-MM-DD'),
            'returnDate', to_char(l.end_date, 'YYYY-MM-DD'),
            'purpose', COALESCE(l.purpose, '個人使用'),
            'isOfficial', CASE WHEN v_is_official THEN '是' ELSE '否' END
        ) AS eq
        FROM loans l
        LEFT JOIN loan_items li ON l.id = li.loan_id
        LEFT JOIN equipments eq_sub ON li.equipment_id = eq_sub.id
        WHERE l.line_user_id = p_line_user_id
          AND l.status::text NOT LIKE '%取消%'
          AND l.status::text NOT LIKE '%歸還%'
          AND l.total_rent > 0
          AND (l.payment_status IS NULL OR (
              l.payment_status::text NOT LIKE '%已繳費%' 
              AND l.payment_status::text NOT LIKE '%待確認%'
              AND l.payment_status::text NOT LIKE '%Checking%'
              AND l.payment_status::text != '已繳費 Paid'
          ))
        ORDER BY l.start_date ASC
    ) t;

    RETURN jsonb_build_object(
        'membership', v_membership,
        'activities', v_activities,
        'equipments', v_equipments
    );
END;
$function$
;


-- -----------------------------------------------------------------------------
-- 8. Revoke anon EXECUTE on authenticated-only RPCs
--    (verify_payment_by_token remains callable by anon for /confirm-payment link)
-- -----------------------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION public.submit_payment_rpc(text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_payment_rpc(text, jsonb) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.submit_equipment_loan_rpc(text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_equipment_loan_rpc(text, jsonb) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.get_my_achievements(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_achievements(text) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.get_my_payment_history(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_payment_history(text) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.get_unpaid_items_rpc(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_unpaid_items_rpc(text) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.get_unpaid_payments(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_unpaid_payments(text) TO authenticated, service_role;

