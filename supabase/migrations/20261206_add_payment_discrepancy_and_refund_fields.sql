-- ==============================================================================
-- Migration: 擴充 payments 繳費異常與退款處理欄位，並升級財務 RPC
-- Date: 2026-12-06
-- ==============================================================================

-- 1. 於 payments 新增繳費異常與退款處理欄位 (皆可為 NULL，向下相容既有資料)
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS actual_amount INTEGER;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS discrepancy_reasons JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS discrepancy_note TEXT;

ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS refund_status TEXT;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS refund_amount INTEGER;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS refund_method TEXT;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS refund_reason TEXT;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS refunded_at TIMESTAMPTZ;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS refund_proof_url TEXT;

COMMENT ON COLUMN public.payments.actual_amount IS '實際入帳金額（繳費異常對帳使用）';
COMMENT ON COLUMN public.payments.discrepancy_reasons IS '異常原因標籤陣列 (JSONB)';
COMMENT ON COLUMN public.payments.discrepancy_note IS '自訂異常原因或補充說明';
COMMENT ON COLUMN public.payments.refund_status IS '退款進度：待退款 Refund Pending / 已退款 Refunded';
COMMENT ON COLUMN public.payments.refund_amount IS '實退金額（支援全額或部分退款）';
COMMENT ON COLUMN public.payments.refund_method IS '退款方式：銀行轉帳 / 現金';
COMMENT ON COLUMN public.payments.refund_reason IS '退款原因說明';
COMMENT ON COLUMN public.payments.refunded_at IS '完成退款時間';
COMMENT ON COLUMN public.payments.refund_proof_url IS '退款憑證截圖網址 (Google Drive)';

-- 2. 升級 get_admin_finance_rpc 以回傳異常與退款欄位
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
                WHEN p.status = '待繳費 Unpaid' OR p.status = '繳費異常 Discrepancy' OR p.status = '退件 Rejected' THEN '未繳費 Unpaid'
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
              WHERE (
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
            CASE WHEN s.payment_status = '待確認 Checking' THEN '待確認 Checking' ELSE '待繳費 Unpaid' END AS status,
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
            NULL::text AS refund_status,
            NULL::integer AS refund_amount,
            NULL::text AS refund_method,
            NULL::text AS refund_reason,
            NULL::text AS refunded_at,
            NULL::text AS refund_proof_url
        FROM event_signups s
        JOIN events e ON s.event_id = e.id
        LEFT JOIN members m ON s.line_user_id = m.line_user_id
        WHERE (s.status = '正取 Confirmed' OR s.status = '正取（已繳費）Confirmed (Paid)')
          AND (
              COALESCE(e.fee, 0) = 0
              OR (
                  s.payment_status != '已繳費 Paid'
                  AND NOT EXISTS (
                      SELECT 1 FROM payments p
                      WHERE (
                          (p.target_type = 'event' AND p.target_id = e.id)
                          OR (p.selected_ids IS NOT NULL AND p.selected_ids ? ('act_' || e.id))
                          OR (p.line_user_id = s.line_user_id AND p.type ILIKE '%' || e.title || '%')
                      )
                  )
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

-- 3. 移除舊版 10 參數簽章並重建 update_admin_payment_status_rpc (避免 PostgREST overload 衝突)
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

    v_mapped_pay_status := CASE
        WHEN v_is_confirmed THEN '已繳費 Paid'::payment_status_enum
        WHEN v_is_refund THEN
            CASE WHEN p_refund_status = '已退款 Refunded' THEN '未繳費 Unpaid'::payment_status_enum ELSE '已繳費 Paid'::payment_status_enum END
        WHEN p_status = '待繳費 Unpaid' OR v_is_discrepancy THEN '未繳費 Unpaid'::payment_status_enum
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
                SET payment_status = v_mapped_pay_status, updated_at = NOW()
                WHERE line_user_id = v_target_user_id
                  AND ('act_' || event_id) IN (SELECT jsonb_array_elements_text(v_payment.selected_ids));
            END IF;

            UPDATE loans
            SET payment_status = v_mapped_pay_status,
                refund_needed = CASE
                    WHEN v_is_refund AND p_refund_status = '已退款 Refunded' THEN FALSE
                    WHEN v_is_refund THEN TRUE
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
                ELSE
                    UPDATE members
                    SET payment_status = v_mapped_pay_status, updated_at = NOW()
                    WHERE line_user_id = v_target_user_id;
                END IF;
            ELSIF p_target_type = 'event' AND p_target_id IS NOT NULL THEN
                UPDATE event_signups
                SET payment_status = v_mapped_pay_status, updated_at = NOW()
                WHERE event_id = p_target_id
                  AND (v_target_user_id IS NULL OR line_user_id = v_target_user_id);
            ELSIF p_target_type = 'loan' AND p_target_id IS NOT NULL THEN
                UPDATE loans
                SET payment_status = v_mapped_pay_status,
                    refund_needed = CASE
                        WHEN v_is_refund AND p_refund_status = '已退款 Refunded' THEN FALSE
                        WHEN v_is_refund THEN TRUE
                        ELSE refund_needed
                    END,
                    updated_at = NOW()
                WHERE id = p_target_id;
            END IF;
        END IF;

    ELSIF p_source_type = 'event' THEN
        UPDATE event_signups
        SET payment_status = v_mapped_pay_status, updated_at = NOW()
        WHERE id = p_payment_id;

    ELSIF p_source_type = 'loan' THEN
        UPDATE loans
        SET payment_status = v_mapped_pay_status,
            refund_needed = CASE
                WHEN v_is_refund AND p_refund_status = '已退款 Refunded' THEN FALSE
                WHEN v_is_refund THEN TRUE
                ELSE refund_needed
            END,
            updated_at = NOW()
        WHERE id = p_payment_id;
    END IF;

    RETURN jsonb_build_object('success', true);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.update_admin_payment_status_rpc(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER, JSONB, TEXT, TEXT, INTEGER, TEXT, TEXT, TIMESTAMPTZ, TEXT) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.update_admin_payment_status_rpc(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER, JSONB, TEXT, TEXT, INTEGER, TEXT, TEXT, TIMESTAMPTZ, TEXT) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_admin_finance_rpc(TEXT) TO authenticated, service_role;
