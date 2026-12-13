-- 2026-12-13 Security Remediation Batch 2
-- 涵蓋項目：
--   #23 cancel_equipment_loan_rpc：阻絕匿名 NULL JWT 繞過、防止已歸還/已完成訂單重複補庫存與退款、收回 anon 執行權限
--   #24 update_admin_payment_status_rpc：payments 不存在時提早失敗、loans 更新綁定 line_user_id 防跨使用者汙染
--   #27 public.events：收回 anon 對 line_group_url / drive_folder_url / spreadsheet_url / spreadsheet_id 之 SELECT 權限

-- ============================================================================
-- #23 cancel_equipment_loan_rpc
-- ============================================================================
CREATE OR REPLACE FUNCTION public.cancel_equipment_loan_rpc(p_line_user_id text, p_loan_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_loan loans%ROWTYPE;
    v_item RECORD;
    v_pay RECORD;
    v_jwt_sub TEXT;
    v_is_officer BOOLEAN := FALSE;
    v_is_service_role BOOLEAN := FALSE;
    v_refund_needed BOOLEAN := FALSE;
    v_is_combined BOOLEAN := FALSE;
    v_notice TEXT;
BEGIN
    IF p_line_user_id IS NULL OR p_loan_id IS NULL THEN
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
            RETURN jsonb_build_object('status', 'error', 'message', 'Forbidden: 禁止越權取消他人租借單');
        END IF;
    END IF;

    SELECT * INTO v_loan FROM loans WHERE id = trim(p_loan_id) FOR UPDATE;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('status', 'error', 'message', '找不到此租借訂單 (Loan Not Found)');
    END IF;

    IF NOT v_is_service_role AND NOT v_is_officer AND v_loan.line_user_id != trim(p_line_user_id) THEN
        RETURN jsonb_build_object('status', 'error', 'message', 'Forbidden: 禁止越權取消他人租借單');
    END IF;

    IF v_loan.status::text IN ('已取消 Cancelled', '已取消 (待退款)') THEN
        RETURN jsonb_build_object('status', 'error', 'message', '此訂單先前已取消，請勿重複操作');
    END IF;

    IF v_loan.status::text IN ('已歸還 Returned', '已完成 Completed') THEN
        RETURN jsonb_build_object('status', 'error', 'message', '此訂單已歸還或完成，無法直接取消，如需調整請洽裝備幹部');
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
          AND line_user_id = v_loan.line_user_id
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
                    refund_reason = COALESCE(NULLIF(refund_reason, ''), '裝備預約取消待退款'),
                    updated_at = NOW()
                WHERE id = v_pay.id;
            ELSIF v_pay.status = '待繳費 Unpaid' THEN
                UPDATE payments
                SET status = '已作廢 Voided',
                    officer_notes = concat_ws(E'\n', NULLIF(trim(COALESCE(v_pay.officer_notes, '')), ''), '[系統自動作廢] 裝備租借已取消'),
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
$function$;

REVOKE EXECUTE ON FUNCTION public.cancel_equipment_loan_rpc(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_equipment_loan_rpc(text, text) TO authenticated, service_role;

-- ============================================================================
-- #24 update_admin_payment_status_rpc
-- ============================================================================
CREATE OR REPLACE FUNCTION public.update_admin_payment_status_rpc(p_officer_line_user_id text, p_payment_id text, p_source_type text, p_target_type text, p_target_id text, p_status text, p_line_user_id text, p_officer_name text, p_notes text, p_notification_status text DEFAULT NULL::text, p_actual_amount integer DEFAULT NULL::integer, p_discrepancy_reasons jsonb DEFAULT NULL::jsonb, p_discrepancy_note text DEFAULT NULL::text, p_refund_status text DEFAULT NULL::text, p_refund_amount integer DEFAULT NULL::integer, p_refund_method text DEFAULT NULL::text, p_refund_reason text DEFAULT NULL::text, p_refunded_at timestamp with time zone DEFAULT NULL::timestamp with time zone, p_refund_proof_url text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
        SELECT * INTO v_payment FROM payments WHERE id = p_payment_id FOR UPDATE;
        IF NOT FOUND THEN
            RETURN jsonb_build_object('success', false, 'message', '找不到指定的繳費紀錄');
        END IF;

        v_target_user_id := COALESCE(NULLIF(v_payment.line_user_id, ''), NULLIF(p_line_user_id, ''));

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

                UPDATE loans
                SET payment_status = v_mapped_pay_status,
                    refund_needed = CASE
                        WHEN v_is_refund AND p_refund_status = '已退款 Refunded' THEN FALSE
                        WHEN v_is_refund THEN TRUE
                        WHEN v_is_voided THEN FALSE
                        ELSE refund_needed
                    END,
                    updated_at = NOW()
                WHERE line_user_id = v_target_user_id
                  AND ('eq_' || id) IN (SELECT jsonb_array_elements_text(v_payment.selected_ids));
            END IF;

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
                WHERE id = p_target_id
                  AND (v_target_user_id IS NULL OR line_user_id = v_target_user_id);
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
$function$;

-- ============================================================================
-- #27 public.events: 隱藏未登入訪客不應讀取的群組連結與內部管理網址
-- ============================================================================
REVOKE SELECT ON public.events FROM anon;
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
) ON public.events TO anon;
