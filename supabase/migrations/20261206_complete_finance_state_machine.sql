-- ==============================================================================
-- Migration: 補齊全社金流狀態機與退作廢連動缺口
-- Date: 2026-12-06
-- 涵蓋項目：
--   1. event_signups 新增 refund_needed 結構化欄位
--   2. 裝備租借取消 RPC (cancel_equipment_loan_rpc / update_admin_loan_status_rpc)
--      納入「待確認 Checking」退款判定，並自動作廢未繳單、標記待退款或提醒合併部分取消
--   3. 活動報名取消 / 審核狀態變更 RPC (cancel_event_signup_rpc / update_signup_status_rpc)
--      同步標記 refund_needed 並連動關聯 payments（作廢未繳 / 轉待退款 / 合併部分取消提醒）
--   4. get_admin_finance_rpc 修正 0 元活動狀態為「已核銷 Confirmed」、納入活動待退款、
--      修正 event_signups.NOT EXISTS 用戶比對並忽略「已作廢 Voided」帳單
--   5. update_admin_payment_status_rpc 支援「已作廢 Voided」、event_signups.refund_needed 消除、
--      以及社費異常/作廢/已退款時同步撤銷 members.is_official_member
-- ==============================================================================

-- 1. event_signups 新增結構化待退款欄位
ALTER TABLE public.event_signups
    ADD COLUMN IF NOT EXISTS refund_needed BOOLEAN NOT NULL DEFAULT FALSE;

COMMENT ON COLUMN public.event_signups.refund_needed IS '取消或異動後是否待退款 (TRUE = 需退款)';

-- 2. 升級裝備租借社員端取消 RPC：納入「待確認 Checking」並同步關聯 payments
CREATE OR REPLACE FUNCTION public.cancel_equipment_loan_rpc(
    p_line_user_id TEXT,
    p_loan_id TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_loan loans%ROWTYPE;
    v_item RECORD;
    v_pay RECORD;
    v_jwt_sub TEXT;
    v_is_officer BOOLEAN := FALSE;
    v_refund_needed BOOLEAN := FALSE;
    v_is_combined BOOLEAN := FALSE;
    v_notice TEXT;
BEGIN
    IF p_line_user_id IS NULL OR p_loan_id IS NULL THEN
        RETURN jsonb_build_object('status', 'error', 'message', '缺少必要參數');
    END IF;

    v_jwt_sub := auth.jwt() ->> 'sub';
    v_is_officer := COALESCE((auth.jwt() ->> 'is_officer')::boolean, FALSE);

    IF auth.role() != 'service_role' THEN
        IF v_jwt_sub IS NOT NULL AND trim(v_jwt_sub) != '' THEN
            IF NOT v_is_officer AND v_jwt_sub != trim(p_line_user_id) THEN
                RETURN jsonb_build_object('status', 'error', 'message', 'Forbidden: 禁止越權取消他人租借單');
            END IF;
        END IF;
    END IF;

    SELECT * INTO v_loan FROM loans WHERE id = trim(p_loan_id) FOR UPDATE;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('status', 'error', 'message', '找不到此租借訂單 (Loan Not Found)');
    END IF;

    IF auth.role() != 'service_role' AND NOT v_is_officer AND v_loan.line_user_id != trim(p_line_user_id) THEN
        RETURN jsonb_build_object('status', 'error', 'message', 'Forbidden: 禁止越權取消他人租借單');
    END IF;

    IF v_loan.status = '已取消 Cancelled' OR v_loan.status = '已取消 (待退款)' THEN
        RETURN jsonb_build_object('status', 'error', 'message', '此訂單先前已取消，請勿重複操作');
    END IF;

    -- 釋放已扣減之裝備庫存
    FOR v_item IN SELECT equipment_id, quantity FROM loan_items WHERE loan_id = v_loan.id LOOP
        UPDATE equipments
        SET available_qty = LEAST(total_qty, available_qty + v_item.quantity),
            updated_at = NOW()
        WHERE id = v_item.equipment_id;
    END LOOP;

    -- 判斷是否需退款（含已繳費 Paid 與待確認 Checking）
    IF v_loan.payment_status::text IN ('已繳費 Paid', '待確認 Checking') THEN
        v_refund_needed := TRUE;
    END IF;

    UPDATE loans
    SET status = CASE WHEN v_refund_needed THEN '已取消 (待退款)' ELSE '已取消 Cancelled' END,
        refund_needed = v_refund_needed,
        cancelled_at = NOW(),
        updated_at = NOW()
    WHERE id = v_loan.id;

    -- 同步關聯 payments（排除已作廢）
    v_notice := '[部分取消提醒] 裝備租借 (' || v_loan.id || ') 已取消，請確認是否需部分退款';
    FOR v_pay IN
        SELECT * FROM payments
        WHERE status != '已作廢 Voided'
          AND (
              (target_type = 'loan' AND target_id = v_loan.id)
              OR (selected_ids IS NOT NULL AND selected_ids ? ('eq_' || v_loan.id))
          )
        FOR UPDATE
    LOOP
        v_is_combined := (
            v_pay.selected_ids IS NOT NULL
            AND jsonb_typeof(v_pay.selected_ids) = 'array'
            AND jsonb_array_length(v_pay.selected_ids) > 1
        );

        IF v_is_combined THEN
            IF position(v_notice IN COALESCE(v_pay.officer_notes, '')) = 0 THEN
                UPDATE payments
                SET officer_notes = concat_ws(E'\n', NULLIF(trim(COALESCE(officer_notes, '')), ''), v_notice),
                    updated_at = NOW()
                WHERE id = v_pay.id;
            END IF;
        ELSE
            IF v_refund_needed OR v_pay.status IN ('已核銷 Confirmed', '待確認 Checking') THEN
                UPDATE payments
                SET status = '退款處理 Refund',
                    refund_status = COALESCE(NULLIF(refund_status, ''), '待退款 Refund Pending'),
                    refund_amount = COALESCE(refund_amount, amount),
                    refund_reason = COALESCE(NULLIF(refund_reason, ''), '裝備預約取消待退款'),
                    updated_at = NOW()
                WHERE id = v_pay.id;
            ELSIF v_pay.status = '待繳費 Unpaid' THEN
                UPDATE payments
                SET status = '已作廢 Voided',
                    officer_notes = concat_ws(E'\n', NULLIF(trim(COALESCE(officer_notes, '')), ''), '[系統自動作廢] 裝備租借已取消'),
                    updated_at = NOW()
                WHERE id = v_pay.id;
            END IF;
        END IF;
    END LOOP;

    RETURN jsonb_build_object(
        'status', 'success',
        'loanId', v_loan.id,
        'refundNeeded', v_refund_needed,
        'message', '租借訂單已成功取消，裝備庫存已歸還釋出'
    );
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('status', 'error', 'message', '取消作業失敗: ' || SQLERRM);
END;
$$;

-- 3. 升級幹部端更新裝備租借狀態 RPC：取消時連動計算 refund_needed 並同步 payments
CREATE OR REPLACE FUNCTION public.update_admin_loan_status_rpc(
    p_officer_line_user_id TEXT,
    p_loan_id TEXT,
    p_status TEXT,
    p_notes TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_loan RECORD;
    v_old_status TEXT;
    v_new_status TEXT;
    v_final_status TEXT;
    v_old_released BOOLEAN;
    v_new_released BOOLEAN;
    v_is_cancel BOOLEAN;
    v_refund_needed BOOLEAN := FALSE;
    v_is_combined BOOLEAN := FALSE;
    v_notice TEXT;
    v_item RECORD;
    v_equip RECORD;
    v_pay RECORD;
BEGIN
    IF NOT is_officer(p_officer_line_user_id) THEN
        RETURN jsonb_build_object('success', false, 'message', '權限不足，僅限登山社幹部更新租借狀態！');
    END IF;

    SELECT id, status, payment_status, line_user_id, refund_needed INTO v_loan
    FROM loans
    WHERE id = trim(p_loan_id)
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', '找不到指定的裝備租借訂單：' || COALESCE(p_loan_id, ''));
    END IF;

    v_old_status := trim(COALESCE(v_loan.status, ''));
    v_new_status := trim(COALESCE(p_status, ''));
    v_is_cancel := (v_new_status IN ('已取消 Cancelled', '已取消 (待退款)') OR v_new_status LIKE '%取消%' OR v_new_status LIKE '%Cancelled%');

    IF v_is_cancel THEN
        v_refund_needed := (v_loan.payment_status::text IN ('已繳費 Paid', '待確認 Checking')) OR COALESCE(v_loan.refund_needed, FALSE);
        v_final_status := CASE WHEN v_refund_needed THEN '已取消 (待退款)' ELSE '已取消 Cancelled' END;
    ELSE
        v_final_status := v_new_status;
    END IF;

    v_old_released := v_old_status IN ('已歸還 Returned', '已取消 Cancelled', '已取消 (待退款)');
    v_new_released := v_final_status IN ('已歸還 Returned', '已取消 Cancelled', '已取消 (待退款)');

    IF NOT v_old_released AND v_new_released THEN
        FOR v_item IN
            SELECT equipment_id, quantity
            FROM loan_items
            WHERE loan_id = v_loan.id
        LOOP
            UPDATE equipments
            SET available_qty = LEAST(total_qty, available_qty + v_item.quantity),
                updated_at = NOW()
            WHERE id = v_item.equipment_id;
        END LOOP;
    ELSIF v_old_released AND NOT v_new_released THEN
        FOR v_item IN
            SELECT equipment_id, quantity
            FROM loan_items
            WHERE loan_id = v_loan.id
        LOOP
            SELECT id, name, available_qty INTO v_equip
            FROM equipments
            WHERE id = v_item.equipment_id
            FOR UPDATE;

            IF FOUND THEN
                IF v_equip.available_qty < v_item.quantity THEN
                    RETURN jsonb_build_object(
                        'success', false,
                        'message', '裝備「' || v_equip.name || '」剩餘庫存不足（現有 ' || v_equip.available_qty || '，需扣回 ' || v_item.quantity || '），無法從已結束狀態改回出借！'
                    );
                END IF;

                UPDATE equipments
                SET available_qty = available_qty - v_item.quantity,
                    updated_at = NOW()
                WHERE id = v_item.equipment_id;
            END IF;
        END LOOP;
    END IF;

    IF v_is_cancel THEN
        UPDATE loans
        SET status = v_final_status,
            refund_needed = v_refund_needed,
            notes = COALESCE(NULLIF(trim(p_notes), ''), notes),
            cancelled_at = COALESCE(cancelled_at, NOW()),
            updated_at = NOW()
        WHERE id = v_loan.id;

        v_notice := '[部分取消提醒] 裝備租借 (' || v_loan.id || ') 已由幹部取消，請確認是否需部分退款';
        FOR v_pay IN
            SELECT * FROM payments
            WHERE status != '已作廢 Voided'
              AND (
                  (target_type = 'loan' AND target_id = v_loan.id)
                  OR (selected_ids IS NOT NULL AND selected_ids ? ('eq_' || v_loan.id))
              )
            FOR UPDATE
        LOOP
            v_is_combined := (
                v_pay.selected_ids IS NOT NULL
                AND jsonb_typeof(v_pay.selected_ids) = 'array'
                AND jsonb_array_length(v_pay.selected_ids) > 1
            );

            IF v_is_combined THEN
                IF position(v_notice IN COALESCE(v_pay.officer_notes, '')) = 0 THEN
                    UPDATE payments
                    SET officer_notes = concat_ws(E'\n', NULLIF(trim(COALESCE(v_pay.officer_notes, '')), ''), v_notice),
                        updated_at = NOW()
                    WHERE id = v_pay.id;
                END IF;
            ELSE
                IF v_refund_needed OR v_pay.status IN ('已核銷 Confirmed', '待確認 Checking') THEN
                    UPDATE payments
                    SET status = '退款處理 Refund',
                        refund_status = COALESCE(NULLIF(refund_status, ''), '待退款 Refund Pending'),
                        refund_amount = COALESCE(refund_amount, amount),
                        refund_reason = COALESCE(NULLIF(refund_reason, ''), '幹部取消裝備預約待退款'),
                        updated_at = NOW()
                    WHERE id = v_pay.id;
                ELSIF v_pay.status = '待繳費 Unpaid' THEN
                    UPDATE payments
                    SET status = '已作廢 Voided',
                        officer_notes = concat_ws(E'\n', NULLIF(trim(COALESCE(v_pay.officer_notes, '')), ''), '[系統自動作廢] 幹部已取消裝備租借'),
                        updated_at = NOW()
                    WHERE id = v_pay.id;
                END IF;
            END IF;
        END LOOP;
    ELSE
        UPDATE loans
        SET status = v_final_status,
            notes = COALESCE(NULLIF(trim(p_notes), ''), notes),
            updated_at = NOW()
        WHERE id = v_loan.id;
    END IF;

    RETURN jsonb_build_object('success', true);
END;
$$;

-- 4. 升級活動報名取消 RPC：設定 refund_needed 並同步關聯 payments
CREATE OR REPLACE FUNCTION public.cancel_event_signup_rpc(
    p_line_user_id TEXT,
    p_signup_id TEXT,
    p_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_signup RECORD;
    v_pay RECORD;
    v_jwt_sub TEXT;
    v_is_officer BOOLEAN := FALSE;
    v_is_service_role BOOLEAN := FALSE;
    v_refund_pending BOOLEAN := FALSE;
    v_is_combined BOOLEAN := FALSE;
    v_note TEXT;
    v_notice TEXT;
BEGIN
    IF p_line_user_id IS NULL OR p_signup_id IS NULL THEN
        RETURN jsonb_build_object('status', 'error', 'message', '缺少必要參數');
    END IF;

    v_jwt_sub := auth.jwt() ->> 'sub';
    v_is_officer := COALESCE((auth.jwt() ->> 'is_officer')::boolean, FALSE);
    v_is_service_role := (COALESCE(auth.role(), '') = 'service_role')
        OR (COALESCE(auth.jwt() ->> 'role', '') = 'service_role');

    IF NOT v_is_service_role THEN
        IF v_jwt_sub IS NULL OR trim(v_jwt_sub) = '' THEN
            RETURN jsonb_build_object('status', 'error', 'message', 'Unauthorized: 缺少有效身分憑證');
        END IF;
        IF NOT v_is_officer AND trim(v_jwt_sub) != trim(p_line_user_id) THEN
            RETURN jsonb_build_object('status', 'error', 'message', 'Forbidden: 禁止越權取消他人活動報名');
        END IF;
    END IF;

    SELECT * INTO v_signup
    FROM event_signups
    WHERE (id = p_signup_id OR event_id = p_signup_id)
      AND line_user_id = trim(p_line_user_id)
    ORDER BY created_at DESC
    LIMIT 1
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('status', 'error', 'message', '找不到此報名紀錄或非本人申請');
    END IF;

    IF v_signup.status = '已取消 Cancelled'::event_signup_status_enum THEN
        RETURN jsonb_build_object('status', 'error', 'message', '此報名紀錄已取消');
    END IF;

    v_refund_pending := v_signup.payment_status::text IN ('已繳費 Paid', '待確認 Checking');
    v_note := NULLIF(trim(COALESCE(v_signup.notes, '')), '');

    IF v_refund_pending AND position('【已繳費待退款】' IN COALESCE(v_note, '')) = 0 THEN
        v_note := concat_ws(E'\n', v_note, '【已繳費待退款】');
    END IF;
    IF p_reason IS NOT NULL AND trim(p_reason) <> '' THEN
        v_note := concat_ws(E'\n', v_note, '[取消原因] ' || trim(p_reason));
    END IF;

    UPDATE event_signups
    SET status = '已取消 Cancelled'::event_signup_status_enum,
        refund_needed = v_refund_pending,
        cancel_reason = COALESCE(NULLIF(trim(p_reason), ''), v_signup.cancel_reason, '社員自個人主頁取消'),
        notes = v_note,
        updated_at = NOW()
    WHERE id = v_signup.id;

    -- 同步關聯 payments（排除已作廢）
    v_notice := '[部分取消提醒] 活動報名 (' || v_signup.event_id || ') 已取消，請確認是否需部分退款';
    FOR v_pay IN
        SELECT * FROM payments
        WHERE status != '已作廢 Voided'
          AND line_user_id = v_signup.line_user_id
          AND (
              (target_type = 'event' AND (target_id = v_signup.event_id OR target_id = v_signup.id))
              OR (selected_ids IS NOT NULL AND selected_ids ? ('act_' || v_signup.event_id))
          )
        FOR UPDATE
    LOOP
        v_is_combined := (
            v_pay.selected_ids IS NOT NULL
            AND jsonb_typeof(v_pay.selected_ids) = 'array'
            AND jsonb_array_length(v_pay.selected_ids) > 1
        );

        IF v_is_combined THEN
            IF position(v_notice IN COALESCE(v_pay.officer_notes, '')) = 0 THEN
                UPDATE payments
                SET officer_notes = concat_ws(E'\n', NULLIF(trim(COALESCE(v_pay.officer_notes, '')), ''), v_notice),
                    updated_at = NOW()
                WHERE id = v_pay.id;
            END IF;
        ELSE
            IF v_refund_pending OR v_pay.status IN ('已核銷 Confirmed', '待確認 Checking') THEN
                UPDATE payments
                SET status = '退款處理 Refund',
                    refund_status = COALESCE(NULLIF(refund_status, ''), '待退款 Refund Pending'),
                    refund_amount = COALESCE(refund_amount, amount),
                    refund_reason = COALESCE(NULLIF(refund_reason, ''), '活動報名取消待退款'),
                    updated_at = NOW()
                WHERE id = v_pay.id;
            ELSIF v_pay.status = '待繳費 Unpaid' THEN
                UPDATE payments
                SET status = '已作廢 Voided',
                    officer_notes = concat_ws(E'\n', NULLIF(trim(COALESCE(v_pay.officer_notes, '')), ''), '[系統自動作廢] 活動報名已取消'),
                    updated_at = NOW()
                WHERE id = v_pay.id;
            END IF;
        END IF;
    END LOOP;

    RETURN jsonb_build_object(
        'status', 'success',
        'refund_pending', v_refund_pending,
        'message', '活動報名已成功取消！'
    );
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('status', 'error', 'message', SQLERRM);
END;
$$;

-- 5. 升級幹部審核活動報名狀態 RPC：取消或降備取時連動標記待退款與作廢未繳單
CREATE OR REPLACE FUNCTION public.update_signup_status_rpc(
    p_officer_line_user_id TEXT,
    p_event_id TEXT,
    p_signup_id TEXT,
    p_review_result TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_status_val event_signup_status_enum;
    v_status_text TEXT;
    v_signup RECORD;
    v_pay RECORD;
    v_refund_pending BOOLEAN := FALSE;
    v_is_combined BOOLEAN := FALSE;
    v_notice TEXT;
BEGIN
    IF NOT is_officer(p_officer_line_user_id) THEN
        RETURN jsonb_build_object('status', 'error', 'message', '權限不足，非幹部無法審核');
    END IF;

    IF p_signup_id IS NULL OR trim(p_signup_id) = '' THEN
        RETURN jsonb_build_object('status', 'error', 'message', '缺少報名專屬碼');
    END IF;

    v_status_text := trim(p_review_result);
    IF v_status_text LIKE '%正取（已繳費）%' OR v_status_text LIKE '%Confirmed (Paid)%' THEN
        v_status_val := '正取（已繳費）Confirmed (Paid)'::event_signup_status_enum;
    ELSIF v_status_text LIKE '%備取（有意願）%' OR v_status_text LIKE '%Waitlisted (Interested)%' THEN
        v_status_val := '備取（有意願）Waitlisted (Interested)'::event_signup_status_enum;
    ELSIF v_status_text LIKE '%正取%' OR v_status_text LIKE '%Confirmed%' THEN
        v_status_val := '正取 Confirmed'::event_signup_status_enum;
    ELSIF v_status_text LIKE '%備取%' OR v_status_text LIKE '%Waitlisted%' THEN
        v_status_val := '備取 Waitlisted'::event_signup_status_enum;
    ELSIF v_status_text LIKE '%取消%' OR v_status_text LIKE '%Cancelled%' THEN
        v_status_val := '已取消 Cancelled'::event_signup_status_enum;
    ELSE
        v_status_val := '審核中 Checking'::event_signup_status_enum;
    END IF;

    SELECT id, event_id, line_user_id, payment_status, notes, refund_needed INTO v_signup
    FROM event_signups
    WHERE id = trim(p_signup_id)
      AND (event_id = trim(p_event_id) OR trim(p_event_id) = '')
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('status', 'error', 'message', '找不到指定的報名紀錄');
    END IF;

    IF v_status_val IN (
        '已取消 Cancelled'::event_signup_status_enum,
        '備取 Waitlisted'::event_signup_status_enum,
        '備取（有意願）Waitlisted (Interested)'::event_signup_status_enum
    ) THEN
        v_refund_pending := (v_signup.payment_status::text IN ('已繳費 Paid', '待確認 Checking')) OR COALESCE(v_signup.refund_needed, FALSE);

        UPDATE event_signups
        SET status = v_status_val,
            refund_needed = CASE WHEN v_refund_pending THEN TRUE ELSE refund_needed END,
            notes = CASE
                WHEN v_refund_pending AND position('【已繳費待退款】' IN COALESCE(notes, '')) = 0
                THEN concat_ws(E'\n', NULLIF(trim(COALESCE(notes, '')), ''), '【已繳費待退款】')
                ELSE notes
            END,
            updated_at = NOW()
        WHERE id = v_signup.id;

        v_notice := '[部分取消提醒] 活動報名 (' || v_signup.event_id || ') 狀態異動為 ' || v_status_val::TEXT || '，請確認是否需部分退款';
        FOR v_pay IN
            SELECT * FROM payments
            WHERE status != '已作廢 Voided'
              AND line_user_id = v_signup.line_user_id
              AND (
                  (target_type = 'event' AND (target_id = v_signup.event_id OR target_id = v_signup.id))
                  OR (selected_ids IS NOT NULL AND selected_ids ? ('act_' || v_signup.event_id))
              )
            FOR UPDATE
        LOOP
            v_is_combined := (
                v_pay.selected_ids IS NOT NULL
                AND jsonb_typeof(v_pay.selected_ids) = 'array'
                AND jsonb_array_length(v_pay.selected_ids) > 1
            );

            IF v_is_combined THEN
                IF position(v_notice IN COALESCE(v_pay.officer_notes, '')) = 0 THEN
                    UPDATE payments
                    SET officer_notes = concat_ws(E'\n', NULLIF(trim(COALESCE(v_pay.officer_notes, '')), ''), v_notice),
                        updated_at = NOW()
                    WHERE id = v_pay.id;
                END IF;
            ELSE
                IF v_refund_pending OR v_pay.status IN ('已核銷 Confirmed', '待確認 Checking') THEN
                    UPDATE payments
                    SET status = '退款處理 Refund',
                        refund_status = COALESCE(NULLIF(refund_status, ''), '待退款 Refund Pending'),
                        refund_amount = COALESCE(refund_amount, amount),
                        refund_reason = COALESCE(NULLIF(refund_reason, ''), '幹部異動報名狀態待退款'),
                        updated_at = NOW()
                    WHERE id = v_pay.id;
                ELSIF v_status_val = '已取消 Cancelled'::event_signup_status_enum AND v_pay.status = '待繳費 Unpaid' THEN
                    UPDATE payments
                    SET status = '已作廢 Voided',
                        officer_notes = concat_ws(E'\n', NULLIF(trim(COALESCE(v_pay.officer_notes, '')), ''), '[系統自動作廢] 幹部已取消活動報名'),
                        updated_at = NOW()
                    WHERE id = v_pay.id;
                END IF;
            END IF;
        END LOOP;
    ELSE
        UPDATE event_signups
        SET status = v_status_val,
            updated_at = NOW()
        WHERE id = v_signup.id;
    END IF;

    RETURN jsonb_build_object(
        'status', 'success',
        'signupId', p_signup_id,
        'newStatus', v_status_val::TEXT
    );
END;
$$;

-- 6. 升級 get_admin_finance_rpc：支援 0 元已核銷、活動待退款、用戶精準匹配及忽略已作廢單據
CREATE OR REPLACE FUNCTION public.get_admin_finance_rpc(p_officer_line_user_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_items JSONB;
BEGIN
    IF NOT is_officer(p_officer_line_user_id) THEN
        RETURN jsonb_build_object(
            'status', 'error',
            'isOfficer', FALSE,
            'message', '權限不足，僅限登山社幹部存取財務資料！',
            'items', '[]'::jsonb
        );
    END IF;

    SELECT COALESCE(jsonb_agg(f_row ORDER BY f_row.created_at DESC), '[]'::jsonb)
    INTO v_items
    FROM (
        SELECT
            p.id,
            p.line_user_id,
            COALESCE(p.name, m.name, '未知申報人') AS name,
            p.type,
            p.amount,
            p.bank_last5,
            p.proof_image_url,
            p.target_type,
            p.target_id,
            p.status,
            CASE
                WHEN p.status = '已核銷 Confirmed' THEN '已繳費 Paid'
                WHEN p.status IN ('待繳費 Unpaid', '繳費異常 Discrepancy', '退件 Rejected', '已作廢 Voided') THEN '未繳費 Unpaid'
                WHEN p.status = '退款處理 Refund' THEN
                    CASE WHEN p.refund_status = '已退款 Refunded' THEN '未繳費 Unpaid' ELSE '已繳費 Paid' END
                ELSE '待確認 Checking'
            END AS payment_status,
            p.notes,
            p.officer_notes,
            COALESCE(p.notification_status, '未通知') AS notification_status,
            to_char(p.created_at, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at,
            'payment' AS source_type,
            CASE
                WHEN p.target_type = 'event' OR p.type ILIKE '%活動%' THEN 'activity'
                WHEN p.target_type = 'loan' OR p.type ILIKE '%裝備%' THEN 'equipment'
                WHEN p.target_type = 'membership' OR p.type ILIKE '%社費%' THEN 'membership'
                ELSE 'general'
            END AS item_category,
            p.selected_ids,
            p.actual_amount,
            p.discrepancy_reasons,
            p.discrepancy_note,
            p.refund_status,
            p.refund_amount,
            p.refund_method,
            p.refund_reason,
            to_char(p.refunded_at, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS refunded_at,
            p.refund_proof_url
        FROM payments p
        LEFT JOIN members m ON p.line_user_id = m.line_user_id

        UNION ALL

        SELECT
            l.id,
            l.line_user_id,
            COALESCE(l.name, m.name, '借用人') AS name,
            '裝備租借費用 (' || l.id || ')' AS type,
            l.total_rent AS amount,
            NULL AS bank_last5,
            NULL AS proof_image_url,
            'loan' AS target_type,
            l.id AS target_id,
            CASE
                WHEN COALESCE(l.refund_needed, FALSE) THEN '退款處理 Refund'
                WHEN l.payment_status = '待確認 Checking' THEN '待確認 Checking'
                ELSE '待繳費 Unpaid'
            END AS status,
            l.payment_status::TEXT AS payment_status,
            l.notes,
            NULL AS officer_notes,
            '未通知' AS notification_status,
            to_char(l.created_at, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at,
            'loan' AS source_type,
            'equipment' AS item_category,
            NULL::jsonb AS selected_ids,
            NULL::integer AS actual_amount,
            NULL::jsonb AS discrepancy_reasons,
            NULL::text AS discrepancy_note,
            CASE WHEN COALESCE(l.refund_needed, FALSE) THEN '待退款 Refund Pending' ELSE NULL END AS refund_status,
            CASE WHEN COALESCE(l.refund_needed, FALSE) THEN l.total_rent ELSE NULL END AS refund_amount,
            NULL::text AS refund_method,
            CASE WHEN COALESCE(l.refund_needed, FALSE) THEN '裝備預約取消待退款' ELSE NULL END AS refund_reason,
            NULL::text AS refunded_at,
            NULL::text AS refund_proof_url
        FROM loans l
        LEFT JOIN members m ON l.line_user_id = m.line_user_id
        WHERE l.total_rent > 0
          AND (
              (l.status NOT IN ('已取消 Cancelled', '已取消 (待退款)') AND l.payment_status != '已繳費 Paid')
              OR COALESCE(l.refund_needed, FALSE)
          )
          AND NOT EXISTS (
              SELECT 1 FROM payments p
              WHERE p.status != '已作廢 Voided'
                AND (
                    (p.target_type = 'loan' AND p.target_id = l.id)
                    OR (p.selected_ids IS NOT NULL AND p.selected_ids ? ('eq_' || l.id))
                    OR (p.line_user_id = l.line_user_id AND p.type ILIKE '%' || l.id || '%')
                )
          )

        UNION ALL

        SELECT
            s.id,
            s.line_user_id,
            COALESCE(s.name, m.name, '活動參加者') AS name,
            '[活動] ' || e.title AS type,
            COALESCE(e.fee, 0) AS amount,
            NULL AS bank_last5,
            NULL AS proof_image_url,
            'event' AS target_type,
            e.id AS target_id,
            CASE
                WHEN COALESCE(s.refund_needed, FALSE) THEN '退款處理 Refund'
                WHEN COALESCE(e.fee, 0) = 0 THEN '已核銷 Confirmed'
                WHEN s.payment_status = '待確認 Checking' THEN '待確認 Checking'
                ELSE '待繳費 Unpaid'
            END AS status,
            CASE
                WHEN COALESCE(e.fee, 0) = 0 THEN '已繳費 Paid'
                ELSE s.payment_status::TEXT
            END AS payment_status,
            s.notes,
            NULL AS officer_notes,
            '未通知' AS notification_status,
            to_char(s.created_at, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at,
            'event' AS source_type,
            'activity' AS item_category,
            NULL::jsonb AS selected_ids,
            NULL::integer AS actual_amount,
            NULL::jsonb AS discrepancy_reasons,
            NULL::text AS discrepancy_note,
            CASE WHEN COALESCE(s.refund_needed, FALSE) THEN '待退款 Refund Pending' ELSE NULL END AS refund_status,
            CASE WHEN COALESCE(s.refund_needed, FALSE) THEN COALESCE(e.fee, 0) ELSE NULL END AS refund_amount,
            NULL::text AS refund_method,
            CASE WHEN COALESCE(s.refund_needed, FALSE) THEN '活動報名取消/異動待退款' ELSE NULL END AS refund_reason,
            NULL::text AS refunded_at,
            NULL::text AS refund_proof_url
        FROM event_signups s
        JOIN events e ON s.event_id = e.id
        LEFT JOIN members m ON s.line_user_id = m.line_user_id
        WHERE (
            COALESCE(s.refund_needed, FALSE)
            OR (
                s.status IN ('正取 Confirmed'::event_signup_status_enum, '正取（已繳費）Confirmed (Paid)'::event_signup_status_enum)
                AND (COALESCE(e.fee, 0) = 0 OR s.payment_status != '已繳費 Paid')
            )
        )
          AND NOT EXISTS (
              SELECT 1 FROM payments p
              WHERE p.status != '已作廢 Voided'
                AND p.line_user_id = s.line_user_id
                AND (
                    (p.target_type = 'event' AND (p.target_id = e.id OR p.target_id = s.id))
                    OR (p.selected_ids IS NOT NULL AND p.selected_ids ? ('act_' || e.id))
                    OR (p.type ILIKE '%' || e.title || '%')
                )
          )
    ) f_row;

    RETURN jsonb_build_object(
        'status', 'success',
        'isOfficer', TRUE,
        'items', v_items
    );
END;
$$;

-- 7. 升級 update_admin_payment_status_rpc：支援「已作廢 Voided」、event_signups.refund_needed 同步與社籍撤銷
DROP FUNCTION IF EXISTS public.update_admin_payment_status_rpc(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) CASCADE;

CREATE OR REPLACE FUNCTION public.update_admin_payment_status_rpc(
    p_officer_line_user_id TEXT,
    p_payment_id TEXT,
    p_source_type TEXT,
    p_target_type TEXT,
    p_target_id TEXT,
    p_status TEXT,
    p_line_user_id TEXT,
    p_officer_name TEXT,
    p_notes TEXT,
    p_notification_status TEXT DEFAULT NULL,
    p_actual_amount INTEGER DEFAULT NULL,
    p_discrepancy_reasons JSONB DEFAULT NULL,
    p_discrepancy_note TEXT DEFAULT NULL,
    p_refund_status TEXT DEFAULT NULL,
    p_refund_amount INTEGER DEFAULT NULL,
    p_refund_method TEXT DEFAULT NULL,
    p_refund_reason TEXT DEFAULT NULL,
    p_refunded_at TIMESTAMPTZ DEFAULT NULL,
    p_refund_proof_url TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_is_confirmed BOOLEAN;
    v_is_discrepancy BOOLEAN;
    v_is_refund BOOLEAN;
    v_is_voided BOOLEAN;
    v_should_revoke_member BOOLEAN;
    v_mapped_pay_status payment_status_enum;
    v_payment RECORD;
    v_target_user_id TEXT;
    v_is_membership BOOLEAN;
    v_extracted_expiry TEXT;
    v_calculated_expiry DATE;
BEGIN
    IF NOT is_officer(p_officer_line_user_id) THEN
        RETURN jsonb_build_object('success', false, 'message', '權限不足，僅限登山社幹部執行財務核銷！');
    END IF;

    v_is_confirmed := (p_status = '已核銷 Confirmed');
    v_is_discrepancy := (p_status = '繳費異常 Discrepancy' OR p_status = '退件 Rejected');
    v_is_refund := (p_status = '退款處理 Refund');
    v_is_voided := (p_status = '已作廢 Voided');
    v_should_revoke_member := (v_is_discrepancy OR v_is_voided OR (v_is_refund AND p_refund_status = '已退款 Refunded'));

    v_mapped_pay_status := CASE
        WHEN v_is_confirmed THEN '已繳費 Paid'::payment_status_enum
        WHEN v_is_refund THEN
            CASE WHEN p_refund_status = '已退款 Refunded' THEN '未繳費 Unpaid'::payment_status_enum ELSE '已繳費 Paid'::payment_status_enum END
        WHEN p_status = '待繳費 Unpaid' OR v_is_discrepancy OR v_is_voided THEN '未繳費 Unpaid'::payment_status_enum
        ELSE '待確認 Checking'::payment_status_enum
    END;

    IF p_source_type = 'payment' THEN
        SELECT * INTO v_payment FROM payments WHERE id = p_payment_id;
        v_target_user_id := COALESCE(NULLIF(p_line_user_id, ''), v_payment.line_user_id);

        UPDATE payments
        SET status = p_status,
            confirmed_by = CASE
                WHEN v_is_confirmed THEN COALESCE(NULLIF(p_officer_name, ''), '管理幹部')
                WHEN v_is_refund THEN COALESCE(v_payment.confirmed_by, COALESCE(NULLIF(p_officer_name, ''), '管理幹部'))
                ELSE NULL
            END,
            confirmed_at = CASE
                WHEN v_is_confirmed THEN NOW()
                WHEN v_is_refund THEN COALESCE(v_payment.confirmed_at, NOW())
                ELSE NULL
            END,
            officer_notes = p_notes,
            notification_status = COALESCE(p_notification_status, notification_status),
            actual_amount = CASE WHEN v_is_discrepancy THEN p_actual_amount ELSE actual_amount END,
            discrepancy_reasons = CASE WHEN v_is_discrepancy THEN COALESCE(p_discrepancy_reasons, '[]'::jsonb) ELSE discrepancy_reasons END,
            discrepancy_note = CASE WHEN v_is_discrepancy THEN p_discrepancy_note ELSE discrepancy_note END,
            refund_status = CASE WHEN v_is_refund THEN p_refund_status ELSE refund_status END,
            refund_amount = CASE WHEN v_is_refund THEN p_refund_amount ELSE refund_amount END,
            refund_method = CASE WHEN v_is_refund THEN p_refund_method ELSE refund_method END,
            refund_reason = CASE WHEN v_is_refund THEN p_refund_reason ELSE refund_reason END,
            refunded_at = CASE WHEN v_is_refund THEN p_refunded_at ELSE refunded_at END,
            refund_proof_url = CASE WHEN v_is_refund THEN p_refund_proof_url ELSE refund_proof_url END,
            updated_at = NOW()
        WHERE id = p_payment_id;

        v_is_membership := (
            p_target_type = 'membership'
            OR v_payment.target_type = 'membership'
            OR v_payment.type ILIKE '%社費%'
            OR v_payment.type ILIKE '%Membership%'
        );

        IF v_payment.selected_ids IS NOT NULL AND jsonb_typeof(v_payment.selected_ids) = 'array' AND jsonb_array_length(v_payment.selected_ids) > 0 THEN
            IF v_target_user_id IS NOT NULL THEN
                UPDATE event_signups
                SET payment_status = v_mapped_pay_status,
                    refund_needed = CASE
                        WHEN v_is_refund AND p_refund_status = '已退款 Refunded' THEN FALSE
                        WHEN v_is_refund THEN TRUE
                        WHEN v_is_voided THEN FALSE
                        ELSE refund_needed
                    END,
                    updated_at = NOW()
                WHERE line_user_id = v_target_user_id
                  AND ('act_' || event_id) IN (SELECT jsonb_array_elements_text(v_payment.selected_ids));
            END IF;

            UPDATE loans
            SET payment_status = v_mapped_pay_status,
                refund_needed = CASE
                    WHEN v_is_refund AND p_refund_status = '已退款 Refunded' THEN FALSE
                    WHEN v_is_refund THEN TRUE
                    WHEN v_is_voided THEN FALSE
                    ELSE refund_needed
                END,
                updated_at = NOW()
            WHERE ('eq_' || id) IN (SELECT jsonb_array_elements_text(v_payment.selected_ids));

            IF v_target_user_id IS NOT NULL AND (
                v_payment.selected_ids ? 'fee_membership' OR v_payment.selected_ids ? 'membership'
            ) THEN
                IF v_is_confirmed THEN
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
                    SET payment_status = '已繳費 Paid'::payment_status_enum,
                        is_official_member = TRUE,
                        membership_expires_at = COALESCE(v_calculated_expiry, (CURRENT_DATE + INTERVAL '1 year')::DATE),
                        updated_at = NOW()
                    WHERE line_user_id = v_target_user_id;
                ELSIF v_should_revoke_member THEN
                    UPDATE members
                    SET payment_status = '未繳費 Unpaid'::payment_status_enum,
                        is_official_member = FALSE,
                        updated_at = NOW()
                    WHERE line_user_id = v_target_user_id;
                ELSE
                    UPDATE members
                    SET payment_status = v_mapped_pay_status, updated_at = NOW()
                    WHERE line_user_id = v_target_user_id;
                END IF;
            END IF;
        ELSE
            IF v_is_membership AND v_target_user_id IS NOT NULL THEN
                IF v_is_confirmed THEN
                    UPDATE members
                    SET payment_status = '已繳費 Paid'::payment_status_enum,
                        is_official_member = TRUE,
                        membership_expires_at = (CURRENT_DATE + INTERVAL '1 year')::DATE,
                        updated_at = NOW()
                    WHERE line_user_id = v_target_user_id;
                ELSIF v_should_revoke_member THEN
                    UPDATE members
                    SET payment_status = '未繳費 Unpaid'::payment_status_enum,
                        is_official_member = FALSE,
                        updated_at = NOW()
                    WHERE line_user_id = v_target_user_id;
                ELSE
                    UPDATE members
                    SET payment_status = v_mapped_pay_status, updated_at = NOW()
                    WHERE line_user_id = v_target_user_id;
                END IF;
            ELSIF p_target_type = 'event' AND p_target_id IS NOT NULL THEN
                UPDATE event_signups
                SET payment_status = v_mapped_pay_status,
                    refund_needed = CASE
                        WHEN v_is_refund AND p_refund_status = '已退款 Refunded' THEN FALSE
                        WHEN v_is_refund THEN TRUE
                        WHEN v_is_voided THEN FALSE
                        ELSE refund_needed
                    END,
                    updated_at = NOW()
                WHERE event_id = p_target_id
                  AND (v_target_user_id IS NULL OR line_user_id = v_target_user_id);
            ELSIF p_target_type = 'loan' AND p_target_id IS NOT NULL THEN
                UPDATE loans
                SET payment_status = v_mapped_pay_status,
                    refund_needed = CASE
                        WHEN v_is_refund AND p_refund_status = '已退款 Refunded' THEN FALSE
                        WHEN v_is_refund THEN TRUE
                        WHEN v_is_voided THEN FALSE
                        ELSE refund_needed
                    END,
                    updated_at = NOW()
                WHERE id = p_target_id;
            END IF;
        END IF;

    ELSIF p_source_type = 'event' THEN
        UPDATE event_signups
        SET payment_status = v_mapped_pay_status,
            refund_needed = CASE
                WHEN v_is_refund AND p_refund_status = '已退款 Refunded' THEN FALSE
                WHEN v_is_refund THEN TRUE
                WHEN v_is_voided THEN FALSE
                ELSE refund_needed
            END,
            updated_at = NOW()
        WHERE id = p_payment_id;

    ELSIF p_source_type = 'loan' THEN
        UPDATE loans
        SET payment_status = v_mapped_pay_status,
            refund_needed = CASE
                WHEN v_is_refund AND p_refund_status = '已退款 Refunded' THEN FALSE
                WHEN v_is_refund THEN TRUE
                WHEN v_is_voided THEN FALSE
                ELSE refund_needed
            END,
            updated_at = NOW()
        WHERE id = p_payment_id;
    END IF;

    RETURN jsonb_build_object('success', true);
END;
$$;
