-- =============================================================================
-- Production Schema Snapshot (public) — bvyyuobmizfrosbgcqbu
-- Exported read-only on 2026-12-13 via Supabase MCP
-- Reference snapshot only; apply incremental changes via supabase/migrations/
-- =============================================================================

-- 1. ENUMS
CREATE TYPE public.equipment_category AS ENUM ('睡眠系統', '背負系統', '炊事系統', '照明通訊', '攀登技術', '行進安全', '其他裝備');
CREATE TYPE public.event_signup_status_enum AS ENUM ('正取 Confirmed', '正取（已繳費）Confirmed (Paid)', '備取 Waitlisted', '備取（有意願）Waitlisted (Interested)', '審核中 Checking', '已取消 Cancelled');
CREATE TYPE public.payment_status_enum AS ENUM ('已繳費 Paid', '待確認 Checking', '未繳費 Unpaid');

-- 2. TABLES & COLUMNS (structural summary)
-- Table: public.admin_notification_digest_queue
CREATE TABLE IF NOT EXISTS public.admin_notification_digest_queue (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  category text NOT NULL,
  title text NOT NULL,
  summary text,
  bubble_payload jsonb NOT NULL,
  is_sent bool DEFAULT false,
  sent_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Table: public.app_config
CREATE TABLE IF NOT EXISTS public.app_config (
  key text NOT NULL,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Table: public.audit_logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id int8 NOT NULL DEFAULT nextval('audit_logs_id_seq'::regclass),
  actor_user_id text NOT NULL,
  action text NOT NULL,
  resource_type text,
  resource_id text,
  ip_address text,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- Table: public.equipments
CREATE TABLE IF NOT EXISTS public.equipments (
  id text NOT NULL,
  name text NOT NULL,
  total_qty int4 NOT NULL DEFAULT 0,
  available_qty int4 NOT NULL DEFAULT 0,
  is_borrowable bool NOT NULL DEFAULT true,
  price_2day int4 NOT NULL DEFAULT 0,
  price_extra_day int4 NOT NULL DEFAULT 0,
  status text,
  notes text,
  images jsonb DEFAULT '[]'::jsonb,
  sort_order int4 DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  category equipment_category DEFAULT '其他裝備'::equipment_category
);

-- Table: public.event_signups
CREATE TABLE IF NOT EXISTS public.event_signups (
  id text NOT NULL,
  event_id text NOT NULL,
  line_user_id text NOT NULL,
  status event_signup_status_enum NOT NULL DEFAULT '審核中 Checking'::event_signup_status_enum,
  payment_status payment_status_enum DEFAULT '未繳費 Unpaid'::payment_status_enum,
  notification_status text DEFAULT '未發送'::text,
  is_official_member_snapshot bool NOT NULL DEFAULT false,
  notes text,
  cancel_reason text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  name text,
  line_id text,
  refund_needed bool NOT NULL DEFAULT false
);

-- Table: public.events
CREATE TABLE IF NOT EXISTS public.events (
  id text NOT NULL,
  title text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  deadline timestamptz NOT NULL,
  fee int4 NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT '報名中 Open'::text,
  summary text,
  itinerary text,
  cover_image_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  drive_folder_url text,
  spreadsheet_url text,
  spreadsheet_id text,
  line_group_url text,
  title_en text,
  summary_en text,
  itinerary_en text
);

-- Table: public.external_calendar_events
CREATE TABLE IF NOT EXISTS public.external_calendar_events (
  id text NOT NULL,
  calendar_type text NOT NULL,
  title text NOT NULL,
  description text,
  start_time timestamptz NOT NULL,
  end_time timestamptz NOT NULL,
  is_all_day bool DEFAULT false,
  location text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Table: public.loan_items
CREATE TABLE IF NOT EXISTS public.loan_items (
  id int8 NOT NULL DEFAULT nextval('loan_items_id_seq'::regclass),
  loan_id text NOT NULL,
  equipment_id text NOT NULL,
  quantity int4 NOT NULL DEFAULT 1,
  unit_price_snapshot int4 NOT NULL DEFAULT 0,
  subtotal int4 NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Table: public.loans
CREATE TABLE IF NOT EXISTS public.loans (
  id text NOT NULL,
  line_user_id text NOT NULL,
  purpose text DEFAULT '社團出隊'::text,
  start_date date NOT NULL,
  end_date date NOT NULL,
  total_fee int4 NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT '待領取 To Be Collected'::text,
  payment_status payment_status_enum NOT NULL DEFAULT '未繳費 Unpaid'::payment_status_enum,
  is_official_member_snapshot bool NOT NULL DEFAULT false,
  notes text,
  items jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  name text,
  days int4 NOT NULL DEFAULT 1,
  purpose_other text,
  total_deposit int4 DEFAULT 0,
  total_rent int4 DEFAULT 0,
  refund_needed bool DEFAULT false,
  cancelled_at timestamptz
);

-- Table: public.members
CREATE TABLE IF NOT EXISTS public.members (
  line_user_id text NOT NULL,
  name text NOT NULL,
  student_id text,
  department text,
  gender text,
  phone text,
  email text,
  birthday text,
  id_card text,
  emergency_contact_name text,
  emergency_contact_phone text,
  emergency_contact_rel text,
  emergency_contact_address text,
  outdoor_experience text,
  fitness_desc text,
  proof_urls jsonb DEFAULT '[]'::jsonb,
  is_official_member bool DEFAULT false,
  membership_expires_at date,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  line_id text,
  payment_status payment_status_enum DEFAULT '未繳費 Unpaid'::payment_status_enum,
  address text,
  medical_history text,
  identity_status text,
  join_membership_intent text,
  officer_intent text,
  is_officer bool DEFAULT false,
  officer_role text,
  want_to_say text,
  preferred_language text DEFAULT 'zh'::text,
  avatar_url text,
  nationality text
);

-- Table: public.officers
CREATE TABLE IF NOT EXISTS public.officers (
  line_user_id text NOT NULL,
  title text DEFAULT '幹部'::text,
  name text,
  photo_url text,
  responsibilities text,
  message text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  role text DEFAULT '幹部'::text
);

-- Table: public.payments
CREATE TABLE IF NOT EXISTS public.payments (
  id text NOT NULL,
  line_user_id text NOT NULL,
  type text NOT NULL,
  bank_last5 text,
  status text NOT NULL DEFAULT '待確認 Checking'::text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  amount int4 NOT NULL DEFAULT 0,
  target_type text,
  target_id text,
  proof_image_url text,
  officer_notes text,
  confirmed_by text,
  confirmed_at timestamptz,
  name text,
  verify_token text,
  notification_status text DEFAULT '未通知'::text,
  selected_ids jsonb,
  actual_amount int4,
  discrepancy_reasons jsonb DEFAULT '[]'::jsonb,
  discrepancy_note text,
  refund_status text,
  refund_amount int4,
  refund_method text,
  refund_reason text,
  refunded_at timestamptz,
  refund_proof_url text
);

-- Table: public.reflections
CREATE TABLE IF NOT EXISTS public.reflections (
  id int8 NOT NULL DEFAULT nextval('reflections_id_seq'::regclass),
  event_id text NOT NULL,
  line_user_id text NOT NULL,
  difficulty_rating int4,
  beauty_rating int4,
  content text,
  photo_urls jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  name text,
  is_public bool DEFAULT true
);

-- Table: public.sync_queue
CREATE TABLE IF NOT EXISTS public.sync_queue (
  id int8 NOT NULL DEFAULT nextval('sync_queue_id_seq'::regclass),
  table_name text NOT NULL,
  action text NOT NULL,
  record_id text NOT NULL,
  payload jsonb NOT NULL,
  status text NOT NULL DEFAULT 'pending'::text,
  retry_count int4 DEFAULT 0,
  error_message text,
  created_at timestamptz DEFAULT now(),
  processed_at timestamptz
);

-- Table: public.webhook_events
CREATE TABLE IF NOT EXISTS public.webhook_events (
  webhook_event_id text NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now()
);

-- Table: public.worker_failures
CREATE TABLE IF NOT EXISTS public.worker_failures (
  id int8 NOT NULL,
  action text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  error_message text NOT NULL,
  status text NOT NULL DEFAULT 'pending'::text,
  retry_count int4 NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. RLS POLICIES (public)
-- admin_notification_digest_queue :: service_role_all_digest_queue (ALL FOR {service_role})
CREATE POLICY "service_role_all_digest_queue" ON public.admin_notification_digest_queue AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
-- app_config :: Allow service role full access on app_config (ALL FOR {service_role})
CREATE POLICY "Allow service role full access on app_config" ON public.app_config AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
-- audit_logs :: Authenticated insert audit (INSERT FOR {authenticated})
CREATE POLICY "Authenticated insert audit" ON public.audit_logs AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (true);
-- audit_logs :: Officers read audit (SELECT FOR {authenticated})
CREATE POLICY "Officers read audit" ON public.audit_logs AS PERMISSIVE FOR SELECT TO authenticated USING ((((auth.jwt() ->> 'is_officer'::text))::boolean = true));
-- audit_logs :: Service role full access audit (ALL FOR {public})
CREATE POLICY "Service role full access audit" ON public.audit_logs AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text));
-- equipments :: Officers can manage equipments (ALL FOR {authenticated})
CREATE POLICY "Officers can manage equipments" ON public.equipments AS PERMISSIVE FOR ALL TO authenticated USING ((((auth.jwt() ->> 'is_officer'::text))::boolean = true)) WITH CHECK ((((auth.jwt() ->> 'is_officer'::text))::boolean = true));
-- equipments :: Public read equipments (SELECT FOR {public})
CREATE POLICY "Public read equipments" ON public.equipments AS PERMISSIVE FOR SELECT TO public USING (true);
-- equipments :: Service role full access equipments (ALL FOR {public})
CREATE POLICY "Service role full access equipments" ON public.equipments AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
-- event_signups :: Members can cancel own signups (UPDATE FOR {authenticated})
CREATE POLICY "Members can cancel own signups" ON public.event_signups AS PERMISSIVE FOR UPDATE TO authenticated USING ((line_user_id = (auth.jwt() ->> 'sub'::text))) WITH CHECK ((line_user_id = (auth.jwt() ->> 'sub'::text)));
-- event_signups :: Members can insert own signups (INSERT FOR {authenticated})
CREATE POLICY "Members can insert own signups" ON public.event_signups AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((line_user_id = (auth.jwt() ->> 'sub'::text)));
-- event_signups :: Members can read own signups (SELECT FOR {authenticated})
CREATE POLICY "Members can read own signups" ON public.event_signups AS PERMISSIVE FOR SELECT TO authenticated USING ((line_user_id = (auth.jwt() ->> 'sub'::text)));
-- event_signups :: Officers can manage all signups (ALL FOR {authenticated})
CREATE POLICY "Officers can manage all signups" ON public.event_signups AS PERMISSIVE FOR ALL TO authenticated USING ((((auth.jwt() ->> 'is_officer'::text))::boolean = true)) WITH CHECK ((((auth.jwt() ->> 'is_officer'::text))::boolean = true));
-- event_signups :: Service role full access signups (ALL FOR {public})
CREATE POLICY "Service role full access signups" ON public.event_signups AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text));
-- events :: Public read events (SELECT FOR {public})
CREATE POLICY "Public read events" ON public.events AS PERMISSIVE FOR SELECT TO public USING ((status <> '草稿 Draft'::text));
-- external_calendar_events :: Officers manage external_calendar_events (ALL FOR {authenticated})
CREATE POLICY "Officers manage external_calendar_events" ON public.external_calendar_events AS PERMISSIVE FOR ALL TO authenticated USING ((((auth.jwt() ->> 'is_officer'::text))::boolean = true)) WITH CHECK ((((auth.jwt() ->> 'is_officer'::text))::boolean = true));
-- external_calendar_events :: Officers read external_calendar_events (SELECT FOR {authenticated})
CREATE POLICY "Officers read external_calendar_events" ON public.external_calendar_events AS PERMISSIVE FOR SELECT TO authenticated USING ((((auth.jwt() ->> 'is_officer'::text))::boolean = true));
-- external_calendar_events :: Service role full access external_calendar_events (ALL FOR {service_role})
CREATE POLICY "Service role full access external_calendar_events" ON public.external_calendar_events AS PERMISSIVE FOR ALL TO service_role USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
-- loan_items :: Members can read own loan items (SELECT FOR {authenticated})
CREATE POLICY "Members can read own loan items" ON public.loan_items AS PERMISSIVE FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM loans
  WHERE ((loans.id = loan_items.loan_id) AND (loans.line_user_id = (auth.jwt() ->> 'sub'::text))))));
-- loan_items :: Officers can manage all loan items (ALL FOR {authenticated})
CREATE POLICY "Officers can manage all loan items" ON public.loan_items AS PERMISSIVE FOR ALL TO authenticated USING ((((auth.jwt() ->> 'is_officer'::text))::boolean = true));
-- loan_items :: Service role full access loan_items (ALL FOR {public})
CREATE POLICY "Service role full access loan_items" ON public.loan_items AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text));
-- loans :: Members can read own loans (SELECT FOR {authenticated})
CREATE POLICY "Members can read own loans" ON public.loans AS PERMISSIVE FOR SELECT TO authenticated USING ((line_user_id = (auth.jwt() ->> 'sub'::text)));
-- loans :: Officers can manage all loans (ALL FOR {authenticated})
CREATE POLICY "Officers can manage all loans" ON public.loans AS PERMISSIVE FOR ALL TO authenticated USING ((((auth.jwt() ->> 'is_officer'::text))::boolean = true)) WITH CHECK ((((auth.jwt() ->> 'is_officer'::text))::boolean = true));
-- loans :: Service role full access loans (ALL FOR {public})
CREATE POLICY "Service role full access loans" ON public.loans AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text));
-- members :: Members can read own data (SELECT FOR {authenticated})
CREATE POLICY "Members can read own data" ON public.members AS PERMISSIVE FOR SELECT TO authenticated USING ((line_user_id = (auth.jwt() ->> 'sub'::text)));
-- members :: Members can update own profile (UPDATE FOR {authenticated})
CREATE POLICY "Members can update own profile" ON public.members AS PERMISSIVE FOR UPDATE TO authenticated USING ((line_user_id = (auth.jwt() ->> 'sub'::text))) WITH CHECK ((line_user_id = (auth.jwt() ->> 'sub'::text)));
-- members :: Officers can read all members (SELECT FOR {authenticated})
CREATE POLICY "Officers can read all members" ON public.members AS PERMISSIVE FOR SELECT TO authenticated USING ((((auth.jwt() ->> 'is_officer'::text))::boolean = true));
-- members :: Officers can update all members (UPDATE FOR {authenticated})
CREATE POLICY "Officers can update all members" ON public.members AS PERMISSIVE FOR UPDATE TO authenticated USING ((((auth.jwt() ->> 'is_officer'::text))::boolean = true)) WITH CHECK ((((auth.jwt() ->> 'is_officer'::text))::boolean = true));
-- members :: Service role full access members (ALL FOR {public})
CREATE POLICY "Service role full access members" ON public.members AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text));
-- officers :: Public read officers (SELECT FOR {public})
CREATE POLICY "Public read officers" ON public.officers AS PERMISSIVE FOR SELECT TO public USING (true);
-- officers :: Service role full access officers (ALL FOR {public})
CREATE POLICY "Service role full access officers" ON public.officers AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text));
-- payments :: Members can read own payments (SELECT FOR {authenticated})
CREATE POLICY "Members can read own payments" ON public.payments AS PERMISSIVE FOR SELECT TO authenticated USING ((line_user_id = (auth.jwt() ->> 'sub'::text)));
-- payments :: Officers can manage all payments (ALL FOR {authenticated})
CREATE POLICY "Officers can manage all payments" ON public.payments AS PERMISSIVE FOR ALL TO authenticated USING ((((auth.jwt() ->> 'is_officer'::text))::boolean = true)) WITH CHECK ((((auth.jwt() ->> 'is_officer'::text))::boolean = true));
-- payments :: Service role full access payments (ALL FOR {public})
CREATE POLICY "Service role full access payments" ON public.payments AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text));
-- reflections :: Members read own reflections (SELECT FOR {authenticated})
CREATE POLICY "Members read own reflections" ON public.reflections AS PERMISSIVE FOR SELECT TO authenticated USING ((line_user_id = (auth.jwt() ->> 'sub'::text)));
-- reflections :: Officers manage reflections (ALL FOR {authenticated})
CREATE POLICY "Officers manage reflections" ON public.reflections AS PERMISSIVE FOR ALL TO authenticated USING ((((auth.jwt() ->> 'is_officer'::text))::boolean = true)) WITH CHECK ((((auth.jwt() ->> 'is_officer'::text))::boolean = true));
-- reflections :: Public read public reflections (SELECT FOR {public})
CREATE POLICY "Public read public reflections" ON public.reflections AS PERMISSIVE FOR SELECT TO public USING ((is_public = true));
-- reflections :: Service role full access reflections (ALL FOR {public})
CREATE POLICY "Service role full access reflections" ON public.reflections AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text));
-- sync_queue :: Allow insert to sync_queue (INSERT FOR {authenticated})
CREATE POLICY "Allow insert to sync_queue" ON public.sync_queue AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((auth.role() = 'authenticated'::text));
-- sync_queue :: Service role full access sync_queue (ALL FOR {public})
CREATE POLICY "Service role full access sync_queue" ON public.sync_queue AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text));
-- webhook_events :: Allow service role full access on webhook_events (ALL FOR {service_role})
CREATE POLICY "Allow service role full access on webhook_events" ON public.webhook_events AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
-- worker_failures :: Allow service role full access on worker_failures (ALL FOR {service_role})
CREATE POLICY "Allow service role full access on worker_failures" ON public.worker_failures AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);

-- 4. FUNCTIONS (public, exact pg_get_functiondef output)
-- Function: public.cancel_equipment_loan_rpc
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
$function$
;

-- Function: public.cancel_event_signup_rpc
CREATE OR REPLACE FUNCTION public.cancel_event_signup_rpc(p_line_user_id text, p_signup_id text, p_reason text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
$function$
;

-- Function: public.get_admin_event_signups_rpc
CREATE OR REPLACE FUNCTION public.get_admin_event_signups_rpc(p_officer_line_user_id text, p_event_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_signups JSONB;
BEGIN
    IF NOT is_officer(p_officer_line_user_id) THEN
        RETURN jsonb_build_object(
            'status', 'error',
            'message', '權限不足，僅限登山社幹部查閱報名名單！',
            'signups', '[]'::jsonb
        );
    END IF;

    SELECT COALESCE(jsonb_agg(item), '[]'::jsonb)
    INTO v_signups
    FROM (
        SELECT jsonb_build_object(
            'rowNumber', ROW_NUMBER() OVER (ORDER BY s.created_at ASC),
            'signupCode', s.id,
            'id', s.id,
            'userId', s.line_user_id,
            'lineUserId', s.line_user_id,
            'name', COALESCE(s.name, m.name, '未知報名者'),
            'gender', COALESCE(m.gender, ''),
            'phone', COALESCE(m.phone, ''),
            'lineId', COALESCE(m.line_id, ''),
            'realLineId', COALESCE(m.line_id, ''),
            'email', COALESCE(m.email, ''),
            'address', COALESCE(m.address, ''),
            'birthday', COALESCE(m.birthday, ''),
            'idNumber', COALESCE(m.id_card, ''),
            'idCard', COALESCE(m.id_card, ''),
            'emerName', COALESCE(m.emergency_contact_name, ''),
            'emerRel', COALESCE(m.emergency_contact_rel, ''),
            'emerPhone', COALESCE(m.emergency_contact_phone, ''),
            'emerAddr', COALESCE(m.emergency_contact_address, ''),
            'emergencyContact', CASE 
                WHEN m.emergency_contact_name IS NOT NULL AND m.emergency_contact_name != '' THEN
                    m.emergency_contact_name || ' (' || COALESCE(m.emergency_contact_rel, '未填關係') || ') ' || COALESCE(m.emergency_contact_phone, '')
                ELSE '未填寫'
            END,
            'experience', COALESCE(m.outdoor_experience, ''),
            'climbingExp', COALESCE(m.outdoor_experience, ''),
            'fitnessTest', COALESCE(m.fitness_desc, ''),
            'fitnessDesc', COALESCE(m.fitness_desc, ''),
            'strengthProof', CASE 
                WHEN jsonb_typeof(m.proof_urls) = 'array' THEN 
                    (SELECT string_agg(elem::text, E'\n') FROM jsonb_array_elements_text(m.proof_urls) AS elem)
                ELSE COALESCE(m.proof_urls#>>'{}', '')
            END,
            'fitnessProof', CASE 
                WHEN jsonb_typeof(m.proof_urls) = 'array' THEN 
                    (SELECT string_agg(elem::text, E'\n') FROM jsonb_array_elements_text(m.proof_urls) AS elem)
                ELSE COALESCE(m.proof_urls#>>'{}', '')
            END,
            'department', COALESCE(m.department, ''),
            'studentId', COALESCE(m.student_id, ''),
            'medicalHistory', COALESCE(m.medical_history, ''),
            'isOfficial', CASE WHEN COALESCE(m.is_official_member, FALSE) THEN '是' ELSE '否' END,
            'reviewResult', s.status,
            'notifyStatus', COALESCE(s.notification_status, ''),
            'payStatus', CASE 
                WHEN COALESCE(s.payment_status::text, '') LIKE '%未繳費%' OR COALESCE(s.payment_status::text, '') LIKE '%Unpaid%' THEN '未繳費'
                WHEN COALESCE(s.payment_status::text, '') LIKE '%已繳費%' OR COALESCE(s.payment_status::text, '') = 'Paid' OR COALESCE(s.payment_status::text, '') LIKE '%已繳費 Paid%' THEN '已繳費 Paid'
                WHEN COALESCE(s.payment_status::text, '') LIKE '%待確認%' OR COALESCE(s.payment_status::text, '') LIKE '%Checking%' THEN '待確認 Checking'
                WHEN s.status::text LIKE '%已繳費%' OR s.status::text LIKE '%Paid%' THEN '已繳費 Paid'
                ELSE '未繳費'
            END,
            'remark', COALESCE(s.notes, '')
        ) AS item
        FROM event_signups s
        LEFT JOIN members m ON s.line_user_id = m.line_user_id
        WHERE s.event_id = trim(p_event_id)
        ORDER BY s.created_at ASC
    ) sub;

    RETURN jsonb_build_object(
        'status', 'success',
        'signups', v_signups
    );
END;
$function$
;

-- Function: public.get_admin_events_rpc
CREATE OR REPLACE FUNCTION public.get_admin_events_rpc(p_officer_line_user_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_is_officer BOOLEAN;
    v_officer_record officers%ROWTYPE;
    v_events JSONB;
BEGIN
    v_is_officer := is_officer(p_officer_line_user_id);

    IF NOT v_is_officer THEN
        RETURN jsonb_build_object(
            'status', 'error',
            'isOfficer', FALSE,
            'message', '權限不足，僅限登山社幹部存取！',
            'events', '[]'::jsonb
        );
    END IF;

    -- 查詢幹部個人稱謂
    SELECT * INTO v_officer_record FROM officers WHERE line_user_id = trim(p_officer_line_user_id) LIMIT 1;

    -- 聚合活動與報名人數統計 (包含 line_group_url 與雙語英文欄位)
    SELECT COALESCE(jsonb_agg(evt), '[]'::jsonb)
    INTO v_events
    FROM (
        SELECT jsonb_build_object(
            'id', e.id,
            'name', e.title,
            'nameEn', COALESCE(e.title_en, ''),
            'startDate', to_char(e.start_date, 'YYYY/MM/DD'),
            'endDate', to_char(e.end_date, 'YYYY/MM/DD'),
            'deadline', to_char(e.deadline AT TIME ZONE 'Asia/Taipei', 'YYYY/MM/DD'),
            'cost', CASE WHEN e.fee > 0 THEN '$' || e.fee ELSE '免費' END,
            'status', COALESCE(e.status, '關閉'),
            'shortDesc', COALESCE(e.summary, ''),
            'shortDescEn', COALESCE(e.summary_en, ''),
            'fullDesc', COALESCE(e.itinerary, ''),
            'fullDescEn', COALESCE(e.itinerary_en, ''),
            'imageUrl', COALESCE(e.cover_image_url, ''),
            'driveFolderUrl', COALESCE(e.drive_folder_url, ''),
            'spreadsheetUrl', COALESCE(e.spreadsheet_url, ''),
            'spreadsheetId', COALESCE(e.spreadsheet_id, ''),
            'lineGroupUrl', COALESCE(e.line_group_url, ''),
            'stats', jsonb_build_object(
                'total', COUNT(s.id) FILTER (WHERE s.status::text NOT LIKE '%取消%' AND s.status::text NOT LIKE '%Cancelled%'),
                'accepted', COUNT(s.id) FILTER (WHERE s.status::text LIKE '%正取%'),
                'waitlisted', COUNT(s.id) FILTER (WHERE s.status::text LIKE '%備取%'),
                'pending', COUNT(s.id) FILTER (WHERE s.status::text NOT LIKE '%正取%' AND s.status::text NOT LIKE '%備取%' AND s.status::text NOT LIKE '%取消%' AND s.status::text NOT LIKE '%Cancelled%')
            ),
            'rowNumber', ROW_NUMBER() OVER (ORDER BY e.start_date DESC) + 1
        ) AS evt
        FROM events e
        LEFT JOIN event_signups s ON e.id = s.event_id
        GROUP BY e.id, e.title, e.title_en, e.start_date, e.end_date, e.deadline, e.fee, e.status, e.summary, e.summary_en, e.itinerary, e.itinerary_en, e.cover_image_url, e.drive_folder_url, e.spreadsheet_url, e.spreadsheet_id, e.line_group_url
        ORDER BY e.start_date DESC
    ) sub;

    RETURN jsonb_build_object(
        'status', 'success',
        'isOfficer', TRUE,
        'officerRole', COALESCE(v_officer_record.role, '幹部'),
        'officerName', COALESCE(v_officer_record.name, '幹部'),
        'events', v_events
    );
END;
$function$
;

-- Function: public.get_admin_finance_rpc
CREATE OR REPLACE FUNCTION public.get_admin_finance_rpc(p_officer_line_user_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

-- Function: public.get_admin_loans_rpc
CREATE OR REPLACE FUNCTION public.get_admin_loans_rpc(p_officer_line_user_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_is_officer BOOLEAN;
    v_loans JSONB;
BEGIN
    v_is_officer := is_officer(p_officer_line_user_id);

    IF NOT v_is_officer THEN
        RETURN jsonb_build_object(
            'status', 'error',
            'isOfficer', FALSE,
            'message', '權限不足，僅限登山社幹部存取租借訂單！',
            'loans', '[]'::jsonb
        );
    END IF;

    SELECT COALESCE(jsonb_agg(l_row ORDER BY l_row.start_date DESC), '[]'::jsonb)
    INTO v_loans
    FROM (
        SELECT 
            l.id,
            l.line_user_id,
            COALESCE(l.name, m.name, '借用人') AS name,
            to_char(l.start_date, 'YYYY-MM-DD') AS start_date,
            to_char(l.end_date, 'YYYY-MM-DD') AS end_date,
            COALESCE(l.days, CASE WHEN l.end_date IS NOT NULL AND l.start_date IS NOT NULL THEN (l.end_date - l.start_date + 1) ELSE 1 END) AS days,
            l.purpose,
            l.purpose_other,
            l.status,
            l.payment_status::TEXT AS payment_status,
            l.total_rent AS total_fee,
            l.total_rent,
            l.total_deposit,
            l.notes,
            to_char(l.created_at, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at,
            m.phone,
            m.email,
            m.student_id,
            m.department,
            m.line_id,
            COALESCE((
                SELECT jsonb_agg(jsonb_build_object(
                    'equipment_id', li.equipment_id,
                    'name', eq.name,
                    'quantity', li.quantity,
                    'unit_price', li.unit_price_snapshot,
                    'subtotal', li.subtotal
                ))
                FROM loan_items li
                LEFT JOIN equipments eq ON li.equipment_id = eq.id
                WHERE li.loan_id = l.id
            ), l.items, '[]'::jsonb) AS items
        FROM loans l
        LEFT JOIN members m ON l.line_user_id = m.line_user_id
    ) l_row;

    RETURN jsonb_build_object(
        'status', 'success',
        'isOfficer', TRUE,
        'loans', v_loans
    );
END;
$function$
;

-- Function: public.get_admin_member_detail_rpc
CREATE OR REPLACE FUNCTION public.get_admin_member_detail_rpc(p_officer_line_user_id text, p_target_user_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_is_officer BOOLEAN;
    v_member_json JSONB;
    v_active_events JSONB;
    v_active_loans JSONB;
    v_pending_items JSONB;
BEGIN
    v_is_officer := is_officer(p_officer_line_user_id);

    IF NOT v_is_officer THEN
        RETURN jsonb_build_object(
            'status', 'error',
            'isOfficer', FALSE,
            'message', '權限不足，僅限登山社幹部存取！'
        );
    END IF;

    SELECT row_to_json(m.*)::jsonb INTO v_member_json 
    FROM members m 
    WHERE m.line_user_id = trim(p_target_user_id) 
    LIMIT 1;

    IF v_member_json IS NULL THEN
        RETURN jsonb_build_object(
            'status', 'error',
            'isOfficer', TRUE,
            'message', '查無此社員資料'
        );
    END IF;

    -- 查詢未結束活動：僅排除已取消的報名
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', e.id,
        'title', e.title,
        'startDate', to_char(e.start_date::timestamp, 'YYYY-MM-DD'),
        'endDate', to_char(e.end_date::timestamp, 'YYYY-MM-DD'),
        'signupStatus', s.status::TEXT,
        'payStatus', s.payment_status::TEXT
    )), '[]'::jsonb)
    INTO v_active_events
    FROM event_signups s
    JOIN events e ON s.event_id = e.id
    WHERE s.line_user_id = trim(p_target_user_id)
      AND s.status != '已取消 Cancelled';

    -- 查詢進行中租借
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', l.id,
        'startDate', to_char(l.start_date::timestamp, 'YYYY-MM-DD'),
        'endDate', to_char(l.end_date::timestamp, 'YYYY-MM-DD'),
        'status', l.status::TEXT,
        'payStatus', l.payment_status::TEXT,
        'itemsSummary', COALESCE((
            SELECT string_agg(eq.name || ' x ' || li.quantity, ', ')
            FROM loan_items li
            JOIN equipments eq ON li.equipment_id = eq.id
            WHERE li.loan_id = l.id
        ), '裝備租借')
    )), '[]'::jsonb)
    INTO v_active_loans
    FROM loans l
    WHERE l.line_user_id = trim(p_target_user_id)
      AND l.status IN ('待領取 To Be Collected', '租借中 Borrowed');

    -- 計算待結項目
    SELECT COALESCE(jsonb_agg(p_item), '[]'::jsonb)
    INTO v_pending_items
    FROM (
        SELECT 'event' AS type, '活動：' || e.title AS title, s.payment_status::TEXT AS status
        FROM event_signups s
        JOIN events e ON s.event_id = e.id
        WHERE s.line_user_id = trim(p_target_user_id)
          AND s.status = '正取 Confirmed'
          AND s.payment_status != '已繳費 Paid'
        UNION ALL
        SELECT 'loan' AS type, '裝備租借：' || COALESCE((
            SELECT string_agg(eq.name || ' x ' || li.quantity, ', ')
            FROM loan_items li
            JOIN equipments eq ON li.equipment_id = eq.id
            WHERE li.loan_id = l.id
        ), '裝備') AS title, l.payment_status::TEXT AS status
        FROM loans l
        WHERE l.line_user_id = trim(p_target_user_id)
          AND l.status IN ('待領取 To Be Collected', '租借中 Borrowed')
          AND l.payment_status != '已繳費 Paid'
        UNION ALL
        SELECT 'membership' AS type, '社費：社籍費用' AS title, m.payment_status::TEXT AS status
        FROM members m
        WHERE m.line_user_id = trim(p_target_user_id)
          AND m.payment_status != '已繳費 Paid'
    ) p_item;

    RETURN jsonb_build_object(
        'status', 'success',
        'isOfficer', TRUE,
        'member', v_member_json,
        'activeEvents', v_active_events,
        'activeLoans', v_active_loans,
        'pendingItems', v_pending_items
    );
END;
$function$
;

-- Function: public.get_admin_member_records_rpc
CREATE OR REPLACE FUNCTION public.get_admin_member_records_rpc(p_officer_line_user_id text, p_target_user_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_is_officer BOOLEAN;
    v_member_json JSONB;
    v_records JSONB;
BEGIN
    v_is_officer := is_officer(p_officer_line_user_id);

    IF NOT v_is_officer THEN
        RETURN jsonb_build_object(
            'status', 'error',
            'isOfficer', FALSE,
            'message', '權限不足，僅限登山社幹部存取！'
        );
    END IF;

    SELECT jsonb_build_object(
        'line_user_id', m.line_user_id,
        'name', m.name,
        'student_id', m.student_id,
        'department', m.department,
        'phone', m.phone,
        'email', m.email,
        'role', CASE WHEN m.is_officer = TRUE THEN COALESCE(m.officer_role, '幹部') ELSE COALESCE(m.identity_status, '一般社員') END,
        'avatar_url', NULL
    ) INTO v_member_json
    FROM members m
    WHERE m.line_user_id = trim(p_target_user_id)
    LIMIT 1;

    IF v_member_json IS NULL THEN
        RETURN jsonb_build_object(
            'status', 'error',
            'isOfficer', TRUE,
            'message', '查無此社員資料'
        );
    END IF;

    WITH unified_records AS (
        -- 1. 活動紀錄 (所有報名紀錄：包含正取、備取、取消等全部紀錄)
        SELECT 
            'activity_' || s.id::TEXT AS record_id,
            'activity' AS category,
            '活動紀錄' AS category_label,
            e.title AS title,
            COALESCE(s.created_at, e.created_at, NOW()) AS sort_timestamp,
            to_char(e.start_date::timestamp, 'YYYY/MM/DD') || 
            CASE 
                WHEN e.end_date IS NOT NULL AND e.end_date != e.start_date 
                THEN ' ~ ' || to_char(e.end_date::timestamp, 'YYYY/MM/DD') 
                ELSE '' 
            END AS date_display,
            s.status::TEXT AS status,
            s.payment_status::TEXT AS payment_status,
            COALESCE(e.fee, 0)::NUMERIC AS amount,
            s.notes AS notes,
            NULL::TEXT AS officer_notes,
            jsonb_build_object(
                'eventId', e.id,
                'eventStatus', e.status,
                'signupStatus', s.status,
                'paymentStatus', s.payment_status,
                'signupDate', to_char(s.created_at::timestamp, 'YYYY/MM/DD HH24:MI')
            ) AS details
        FROM event_signups s
        JOIN events e ON s.event_id = e.id
        WHERE s.line_user_id = trim(p_target_user_id)

        UNION ALL

        -- 2. 裝備借用紀錄 (所有租借訂單)
        SELECT 
            'loan_' || l.id::TEXT AS record_id,
            'equipment' AS category,
            '裝備借用' AS category_label,
            COALESCE((
                SELECT string_agg(eq.name || ' x ' || li.quantity, ', ')
                FROM loan_items li
                JOIN equipments eq ON li.equipment_id = eq.id
                WHERE li.loan_id = l.id
            ), '裝備租借') AS title,
            COALESCE(l.created_at, NOW()) AS sort_timestamp,
            to_char(l.start_date::timestamp, 'YYYY/MM/DD') || ' ~ ' || to_char(l.end_date::timestamp, 'YYYY/MM/DD') || 
            ' (共 ' || COALESCE(l.days, CASE WHEN l.end_date IS NOT NULL AND l.start_date IS NOT NULL THEN (l.end_date - l.start_date + 1) ELSE 1 END) || ' 天)' AS date_display,
            l.status::TEXT AS status,
            l.payment_status::TEXT AS payment_status,
            COALESCE(l.total_fee, 0)::NUMERIC AS amount,
            l.notes AS notes,
            NULL::TEXT AS officer_notes,
            jsonb_build_object(
                'loanId', l.id,
                'purpose', l.purpose,
                'totalDeposit', l.total_deposit,
                'totalRent', l.total_rent,
                'totalFee', l.total_fee,
                'pickupDate', to_char(l.start_date::timestamp, 'YYYY/MM/DD'),
                'returnDate', to_char(l.end_date::timestamp, 'YYYY/MM/DD'),
                'days', COALESCE(l.days, CASE WHEN l.end_date IS NOT NULL AND l.start_date IS NOT NULL THEN (l.end_date - l.start_date + 1) ELSE 1 END),
                'loanStatus', l.status,
                'paymentStatus', l.payment_status,
                'items', (
                    SELECT jsonb_agg(jsonb_build_object(
                        'equipmentName', eq.name,
                        'quantity', li.quantity,
                        'subtotal', li.subtotal
                    ))
                    FROM loan_items li
                    JOIN equipments eq ON li.equipment_id = eq.id
                    WHERE li.loan_id = l.id
                )
            ) AS details
        FROM loans l
        WHERE l.line_user_id = trim(p_target_user_id)

        UNION ALL

        -- 3. 繳費紀錄 (所有申報帳單)
        SELECT 
            'payment_' || p.id::TEXT AS record_id,
            'payment' AS category,
            '繳費紀錄' AS category_label,
            p.type AS title,
            COALESCE(p.created_at, NOW()) AS sort_timestamp,
            to_char(p.created_at::timestamp, 'YYYY/MM/DD HH24:MI') AS date_display,
            p.status::TEXT AS status,
            p.status::TEXT AS payment_status,
            COALESCE(p.amount, 0)::NUMERIC AS amount,
            p.notes AS notes,
            p.officer_notes AS officer_notes,
            jsonb_build_object(
                'paymentId', p.id,
                'type', p.type,
                'amount', p.amount,
                'bankLast5', p.bank_last5,
                'proofImageUrl', p.proof_image_url,
                'targetType', p.target_type,
                'targetId', p.target_id,
                'notificationStatus', COALESCE(p.notification_status, '未通知'),
                'createdAt', to_char(p.created_at::timestamp, 'YYYY/MM/DD HH24:MI')
            ) AS details
        FROM payments p
        WHERE p.line_user_id = trim(p_target_user_id)
    )
    SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
            'id', ur.record_id,
            'category', ur.category,
            'categoryLabel', ur.category_label,
            'title', ur.title,
            'timestamp', to_char(ur.sort_timestamp::timestamp, 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
            'dateDisplay', ur.date_display,
            'status', ur.status,
            'paymentStatus', ur.payment_status,
            'amount', ur.amount,
            'notes', ur.notes,
            'officerNotes', ur.officer_notes,
            'details', ur.details
        )
        ORDER BY ur.sort_timestamp DESC
    ), '[]'::jsonb)
    INTO v_records
    FROM unified_records ur;

    RETURN jsonb_build_object(
        'status', 'success',
        'isOfficer', TRUE,
        'member', v_member_json,
        'records', v_records
    );
END;
$function$
;

-- Function: public.get_admin_members_rpc
CREATE OR REPLACE FUNCTION public.get_admin_members_rpc(p_officer_line_user_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_is_officer BOOLEAN;
    v_members JSONB;
BEGIN
    v_is_officer := is_officer(p_officer_line_user_id);

    IF NOT v_is_officer THEN
        RETURN jsonb_build_object(
            'status', 'error',
            'isOfficer', FALSE,
            'message', '權限不足，僅限登山社幹部存取社員名冊！',
            'members', '[]'::jsonb
        );
    END IF;

    SELECT COALESCE(jsonb_agg(m_row ORDER BY m_row.created_at DESC), '[]'::jsonb)
    INTO v_members
    FROM (
        SELECT 
            m.line_user_id,
            m.name,
            m.identity_status,
            m.department,
            m.student_id,
            m.line_id,
            COALESCE(m.is_official_member, FALSE) AS is_official_member,
            COALESCE(m.is_officer, FALSE) AS is_officer,
            m.officer_role,
            m.payment_status::TEXT AS payment_status,
            m.phone,
            m.email,
            m.officer_intent,
            to_char(m.created_at, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at
        FROM members m
    ) m_row;

    RETURN jsonb_build_object(
        'status', 'success',
        'isOfficer', TRUE,
        'members', v_members
    );
END;
$function$
;

-- Function: public.get_event_public_reflections_rpc
CREATE OR REPLACE FUNCTION public.get_event_public_reflections_rpc(p_event_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_results JSONB;
BEGIN
    IF p_event_id IS NULL OR trim(p_event_id) = '' THEN
        RETURN '[]'::jsonb;
    END IF;

    SELECT COALESCE(jsonb_agg(r_item), '[]'::jsonb)
    INTO v_results
    FROM (
        SELECT jsonb_build_object(
            'id', r.id,
            'eventId', r.event_id,
            'lineUserId', r.line_user_id,
            'authorName', COALESCE(NULLIF(r.name, ''), m.name, '登山山友'),
            'difficulty', r.difficulty_rating,
            'beauty', r.beauty_rating,
            'content', r.content,
            'photoUrls', r.photo_urls,
            'imageUrl', CASE 
                WHEN jsonb_array_length(r.photo_urls) > 0 THEN r.photo_urls->>0 
                ELSE NULL 
            END,
            'isPublic', r.is_public,
            'createdAt', to_char(r.created_at, 'YYYY/MM/DD')
        ) AS r_item
        FROM reflections r
        LEFT JOIN members m ON r.line_user_id = m.line_user_id
        WHERE r.event_id = p_event_id
          AND COALESCE(r.is_public, TRUE) = TRUE
        ORDER BY r.created_at DESC
    ) t;

    RETURN v_results;
END;
$function$
;

-- Function: public.get_event_reflection_stats_rpc
CREATE OR REPLACE FUNCTION public.get_event_reflection_stats_rpc(p_event_id text)
 RETURNS jsonb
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
$function$
;

-- Function: public.get_member_profile
CREATE OR REPLACE FUNCTION public.get_member_profile(p_line_user_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_member members%ROWTYPE;
    v_jwt_sub TEXT;
    v_jwt_officer BOOLEAN;
    v_target_id TEXT;
BEGIN
    BEGIN
        v_jwt_sub := auth.jwt() ->> 'sub';
        v_jwt_officer := (auth.jwt() ->> 'is_officer')::boolean;
    EXCEPTION WHEN OTHERS THEN
        v_jwt_sub := NULL;
        v_jwt_officer := NULL;
    END;

    -- 無 JWT：回傳 NULL（而非 error），前端等 JWT 就緒後重試
    -- 匿名安全守衛由 REVOKE anon EXECUTE 在呼叫層把關
    IF v_jwt_sub IS NULL OR trim(v_jwt_sub) = '' THEN
        RETURN NULL;
    END IF;

    -- IDOR/BOLA 守衛：非幹部禁止讀取他人資料
    IF v_jwt_officer IS NOT TRUE THEN
        IF p_line_user_id IS NOT NULL AND trim(p_line_user_id) != '' AND trim(p_line_user_id) != v_jwt_sub THEN
            RETURN jsonb_build_object('error', 'Forbidden: Identity mismatch (禁止越權讀取他人個資)');
        END IF;
        v_target_id := v_jwt_sub;
    ELSE
        v_target_id := COALESCE(NULLIF(trim(p_line_user_id), ''), v_jwt_sub);
    END IF;

    IF v_target_id IS NULL OR v_target_id = '' OR v_target_id = 'TEST_USER_ID' THEN
        RETURN NULL;
    END IF;

    SELECT * INTO v_member FROM members WHERE line_user_id = v_target_id;
    IF FOUND THEN
        RETURN to_jsonb(v_member);
    ELSE
        RETURN NULL;
    END IF;
END;
$function$
;

-- Function: public.get_my_achievements
CREATE OR REPLACE FUNCTION public.get_my_achievements(p_line_user_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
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

-- Function: public.get_my_dashboard
CREATE OR REPLACE FUNCTION public.get_my_dashboard(p_line_user_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_member members%ROWTYPE;
    v_profile JSONB;
    v_activities JSONB;
    v_equipments JSONB;
    v_jwt_sub TEXT;
    v_jwt_officer BOOLEAN;
    v_target_id TEXT;
BEGIN
    BEGIN
        v_jwt_sub := auth.jwt() ->> 'sub';
        v_jwt_officer := (auth.jwt() ->> 'is_officer')::boolean;
    EXCEPTION WHEN OTHERS THEN
        v_jwt_sub := NULL;
        v_jwt_officer := NULL;
    END;

    IF v_jwt_sub IS NULL OR trim(v_jwt_sub) = '' THEN
        RETURN jsonb_build_object(
            'status', 'error',
            'message', 'Unauthorized: 缺少有效身分憑證，請先登入'
        );
    END IF;

    IF v_jwt_officer IS NOT TRUE THEN
        IF p_line_user_id IS NOT NULL AND trim(p_line_user_id) != '' AND trim(p_line_user_id) != v_jwt_sub THEN
            RETURN jsonb_build_object(
                'status', 'error',
                'message', 'Forbidden: Identity mismatch (禁止越權讀取他人儀表板)'
            );
        END IF;
        v_target_id := v_jwt_sub;
    ELSE
        v_target_id := COALESCE(NULLIF(trim(p_line_user_id), ''), v_jwt_sub);
    END IF;

    IF v_target_id IS NULL OR v_target_id = '' THEN
        RETURN jsonb_build_object(
            'status', 'error',
            'message', '缺少 LINE User ID'
        );
    END IF;

    SELECT * INTO v_member FROM members WHERE line_user_id = v_target_id LIMIT 1;

    IF FOUND THEN
        v_profile := jsonb_build_object(
            'name', COALESCE(v_member.name, ''),
            'department', COALESCE(v_member.department, ''),
            'studentId', COALESCE(v_member.student_id, ''),
            'isOfficial', COALESCE(v_member.is_official_member, FALSE) AND (v_member.membership_expires_at IS NULL OR v_member.membership_expires_at >= CURRENT_DATE),
            'isOfficer', COALESCE(v_member.is_officer, FALSE),
            'officerRole', COALESCE(v_member.officer_role, ''),
            'preferredLanguage', COALESCE(v_member.preferred_language, 'zh'),
            'expireDate', CASE 
                WHEN v_member.membership_expires_at IS NOT NULL THEN to_char(v_member.membership_expires_at, 'YYYY/MM/DD')
                ELSE '尚未核發/尚未繳費 (Not issued/Unpaid)'
            END
        );
    ELSE
        v_profile := jsonb_build_object(
            'name', '',
            'department', '',
            'studentId', '',
            'isOfficial', FALSE,
            'isOfficer', FALSE,
            'officerRole', '',
            'preferredLanguage', 'zh',
            'expireDate', '尚未核發/尚未繳費 (Not issued/Unpaid)'
        );
    END IF;

    SELECT COALESCE(jsonb_agg(act), '[]'::jsonb)
    INTO v_activities
    FROM (
        SELECT jsonb_build_object(
            'eventId', e.id,
            'eventName', CASE 
                WHEN COALESCE(v_member.preferred_language, 'zh') = 'en' AND e.title_en IS NOT NULL AND trim(e.title_en) != '' THEN e.title_en
                ELSE e.title
            END,
            'eventNameZh', e.title,
            'eventNameEn', e.title_en,
            'date', to_char(e.start_date, 'YYYY/MM/DD') || CASE WHEN e.end_date != e.start_date THEN ' ~ ' || to_char(e.end_date, 'YYYY/MM/DD') ELSE '' END,
            'reviewStatus', s.status,
            'payStatus', CASE 
                WHEN COALESCE(s.payment_status::text, '') LIKE '%已繳費%' OR COALESCE(s.payment_status::text, '') LIKE '%Paid%' THEN '已繳費 Paid'
                WHEN COALESCE(s.payment_status::text, '') LIKE '%待確認%' OR COALESCE(s.payment_status::text, '') LIKE '%Checking%' THEN '待確認 Checking'
                WHEN s.status::text LIKE '%已繳費%' OR s.status::text LIKE '%Paid%' THEN '已繳費 Paid'
                ELSE '未繳費'
            END,
            'code', s.id,
            'lineGroupUrl', CASE 
                WHEN s.status::text LIKE '%正取%' AND s.status::text NOT LIKE '%取消%' AND s.status::text NOT LIKE '%Cancelled%' THEN COALESCE(e.line_group_url, '')
                ELSE ''
            END
        ) AS act
        FROM event_signups s
        JOIN events e ON s.event_id = e.id
        WHERE s.line_user_id = v_target_id
        ORDER BY s.created_at DESC
    ) sub_act;

    SELECT COALESCE(jsonb_agg(eq), '[]'::jsonb)
    INTO v_equipments
    FROM (
        SELECT jsonb_build_object(
            'orderId', l.id,
            'date', to_char(l.start_date, 'YYYY/MM/DD') || ' ~ ' || to_char(l.end_date, 'YYYY/MM/DD'),
            'status', l.status,
            'payStatus', l.payment_status,
            'items', (
                SELECT string_agg(COALESCE(eq_meta.name, '裝備') || ' x ' || li.quantity::text, '、')
                FROM loan_items li
                LEFT JOIN equipments eq_meta ON li.equipment_id = eq_meta.id
                WHERE li.loan_id = l.id
            )
        ) AS eq
        FROM loans l
        WHERE l.line_user_id = v_target_id
        ORDER BY l.created_at DESC
    ) sub_eq;

    RETURN jsonb_build_object(
        'status', 'success',
        'profile', v_profile,
        'activities', v_activities,
        'equipments', v_equipments
    );
END;
$function$
;

-- Function: public.get_my_payment_history
CREATE OR REPLACE FUNCTION public.get_my_payment_history(p_line_user_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_history JSONB := '[]'::jsonb;
    v_total_spent INTEGER := 0;
BEGIN
    IF p_line_user_id IS NULL OR trim(p_line_user_id) = '' THEN
        RETURN jsonb_build_object(
            'totalSpent', 0,
            'history', '[]'::jsonb
        );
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

-- Function: public.get_schedule_feed
CREATE OR REPLACE FUNCTION public.get_schedule_feed(p_officer_line_user_id text, p_start_time timestamp with time zone DEFAULT NULL::timestamp with time zone, p_end_time timestamp with time zone DEFAULT NULL::timestamp with time zone, p_query_text text DEFAULT NULL::text, p_category text DEFAULT 'all'::text)
 RETURNS TABLE(item_id text, source_type text, title text, sub_text text, start_time timestamp with time zone, end_time timestamp with time zone, is_macro boolean, status_badge text, link_path text, details jsonb)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    -- 1. 身分鑑權校驗 (限社團幹部)
    IF NOT is_officer(p_officer_line_user_id) THEN
        RAISE EXCEPTION '權限不足：僅限社團幹部存取社務日程 (Insufficient permissions)';
    END IF;

    -- 2. 業務資料聚合查詢
    RETURN QUERY
    WITH all_items AS (
        -- 活動主體 (綠色/彩色橫條，巨觀行程)
        SELECT
            e.id AS item_id,
            'event' AS source_type,
            e.title AS title,
            COALESCE(e.status, '活動') AS sub_text,
            (e.start_date::text || ' 00:00:00+08')::timestamptz AS start_time,
            (COALESCE(e.end_date, e.start_date)::text || ' 23:59:59+08')::timestamptz AS end_time,
            TRUE AS is_macro,
            e.status AS status_badge,
            '/admin-web/events?id=' || e.id AS link_path,
            jsonb_build_object(
                'event_id', e.id,
                'title', e.title,
                'fee', e.fee,
                'status', e.status,
                'summary', e.summary,
                'itinerary', e.itinerary,
                'drive_folder_url', e.drive_folder_url,
                'spreadsheet_url', e.spreadsheet_url,
                'start_date', e.start_date,
                'end_date', e.end_date,
                'deadline', e.deadline
            ) AS details
        FROM events e

        UNION ALL

        -- 報名截止日 (醒目標籤，巨觀節點)
        SELECT
            e.id || '_deadline' AS item_id,
            'deadline' AS source_type,
            e.title || ' 報名截止' AS title,
            '截止時間: ' || to_char(e.deadline AT TIME ZONE 'Asia/Taipei', 'YYYY/MM/DD HH24:MI') AS sub_text,
            e.deadline AS start_time,
            e.deadline AS end_time,
            TRUE AS is_macro,
            '截止日' AS status_badge,
            '/admin-web/roster?eventId=' || e.id AS link_path,
            jsonb_build_object(
                'event_id', e.id,
                'title', e.title,
                'deadline', e.deadline,
                'status', e.status,
                'fee', e.fee
            ) AS details
        FROM events e
        WHERE e.deadline IS NOT NULL

        UNION ALL

        -- 財務繳費申報 (細部業務，灰底白字微型標籤)
        SELECT
            p.id AS item_id,
            'finance' AS source_type,
            COALESCE(p.name, '隊員') || ' 繳費申報' AS title,
            '$' || p.amount::text || ' (' || COALESCE(p.type, '繳費') || ')' AS sub_text,
            p.created_at AS start_time,
            p.created_at AS end_time,
            FALSE AS is_macro,
            p.status AS status_badge,
            '/admin-web/finance' AS link_path,
            jsonb_build_object(
                'payment_id', p.id,
                'name', p.name,
                'amount', p.amount,
                'bank_last5', p.bank_last5,
                'type', p.type,
                'status', p.status,
                'proof_image_url', p.proof_image_url,
                'notes', p.notes,
                'officer_notes', p.officer_notes,
                'target_id', p.target_id,
                'target_type', p.target_type,
                'created_at', p.created_at
            ) AS details
        FROM payments p

        UNION ALL

        -- 裝備借出 (借出日錨點，標示 借: 器材)
        SELECT
            l.id || '_pickup' AS item_id,
            'loan_pickup' AS source_type,
            '借: ' || COALESCE(l.name, '隊員') AS title,
            COALESCE(l.purpose, '裝備借出') AS sub_text,
            (l.start_date::text || ' 00:00:00+08')::timestamptz AS start_time,
            (l.start_date::text || ' 23:59:59+08')::timestamptz AS end_time,
            FALSE AS is_macro,
            l.status AS status_badge,
            '/admin-web/loans' AS link_path,
            jsonb_build_object(
                'loan_id', l.id,
                'name', l.name,
                'items', l.items,
                'purpose', l.purpose,
                'status', l.status,
                'payment_status', l.payment_status,
                'total_fee', l.total_fee,
                'start_date', l.start_date,
                'end_date', l.end_date
            ) AS details
        FROM loans l
        WHERE l.status NOT LIKE '已取消%'

        UNION ALL

        -- 裝備應還 (應還日錨點，標示 應還: 器材)
        SELECT
            l.id || '_return' AS item_id,
            'loan_return' AS source_type,
            '應還: ' || COALESCE(l.name, '隊員') AS title,
            COALESCE(l.purpose, '裝備應還') AS sub_text,
            (l.end_date::text || ' 00:00:00+08')::timestamptz AS start_time,
            (l.end_date::text || ' 23:59:59+08')::timestamptz AS end_time,
            FALSE AS is_macro,
            l.status AS status_badge,
            '/admin-web/loans' AS link_path,
            jsonb_build_object(
                'loan_id', l.id,
                'name', l.name,
                'items', l.items,
                'purpose', l.purpose,
                'status', l.status,
                'payment_status', l.payment_status,
                'total_fee', l.total_fee,
                'start_date', l.start_date,
                'end_date', l.end_date
            ) AS details
        FROM loans l
        WHERE l.status NOT LIKE '已取消%'

        UNION ALL

        -- 外部日曆事件 (社團行事曆與學校校曆)
        SELECT
            ext.id AS item_id,
            CASE 
                WHEN ext.calendar_type = 'school' THEN 'school' 
                ELSE 'club_calendar' 
            END AS source_type,
            ext.title AS title,
            COALESCE(ext.location, ext.description, '') AS sub_text,
            ext.start_time AS start_time,
            ext.end_time AS end_time,
            TRUE AS is_macro,
            CASE 
                WHEN ext.calendar_type = 'school' THEN '校曆' 
                ELSE '日曆' 
            END AS status_badge,
            '/admin-web/schedule' AS link_path,
            jsonb_build_object(
                'calendar_id', ext.id,
                'calendar_type', ext.calendar_type,
                'title', ext.title,
                'description', ext.description,
                'location', ext.location,
                'is_all_day', ext.is_all_day
            ) AS details
        FROM public.external_calendar_events ext
    )
    SELECT
        a.item_id,
        a.source_type,
        a.title,
        a.sub_text,
        a.start_time,
        a.end_time,
        a.is_macro,
        a.status_badge,
        a.link_path,
        a.details
    FROM all_items a
    WHERE
        -- 分類篩選
        (
            p_category IS NULL 
            OR p_category = '' 
            OR p_category = 'all'
            OR (p_category = 'events' AND a.source_type IN ('event', 'deadline'))
            OR (p_category = 'school' AND a.source_type = 'school')
            OR (p_category = 'finance' AND a.source_type = 'finance')
            OR (p_category = 'loans' AND a.source_type IN ('loan_pickup', 'loan_return'))
            OR (p_category = 'club_calendar' AND a.source_type = 'club_calendar')
            OR (p_category = a.source_type)
        )
        -- 時間範圍篩選 (支援交集覆蓋)
        AND (p_start_time IS NULL OR a.end_time >= p_start_time)
        AND (p_end_time IS NULL OR a.start_time <= p_end_time)
        -- 關鍵字模糊比對
        AND (
            p_query_text IS NULL 
            OR trim(p_query_text) = ''
            OR a.title ILIKE '%' || trim(p_query_text) || '%'
            OR a.sub_text ILIKE '%' || trim(p_query_text) || '%'
            OR a.status_badge ILIKE '%' || trim(p_query_text) || '%'
            OR a.details::text ILIKE '%' || trim(p_query_text) || '%'
        )
    ORDER BY a.start_time ASC, a.is_macro DESC, a.item_id ASC;
END;
$function$
;

-- Function: public.get_unpaid_items_rpc
CREATE OR REPLACE FUNCTION public.get_unpaid_items_rpc(p_line_user_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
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

-- Function: public.get_unpaid_payments
CREATE OR REPLACE FUNCTION public.get_unpaid_payments(p_line_user_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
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

-- Function: public.invoke_admin_digest
CREATE OR REPLACE FUNCTION public.invoke_admin_digest()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_supabase_url text;
  v_cron_nonce text;
  v_request_id bigint;
BEGIN
  SELECT value INTO v_supabase_url FROM app_config WHERE key = 'SUPABASE_URL';

  IF v_supabase_url IS NULL OR v_supabase_url = '' THEN
    v_supabase_url := 'https://bvyyuobmizfrosbgcqbu.supabase.co';
  END IF;

  v_cron_nonce := gen_random_uuid()::text;
  INSERT INTO public.app_config (key, value, updated_at)
  VALUES ('DIGEST_CRON_NONCE', v_cron_nonce, NOW())
  ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW();

  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_net') THEN
    SELECT net.http_post(
      url := v_supabase_url || '/functions/v1/notify-dispatcher',
      headers := jsonb_build_object(
        'Content-Type', 'application/json'
      ),
      body := jsonb_build_object(
        'action', 'dispatch_admin_digest',
        'source', 'pg_cron',
        'cronNonce', v_cron_nonce
      ),
      timeout_milliseconds := 15000
    ) INTO v_request_id;

    RAISE NOTICE 'Triggered admin_digest via pg_net (Request ID: %)', v_request_id;
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING 'invoke_admin_digest encountered an error: %', SQLERRM;
END;
$function$
;

-- Function: public.invoke_daily_patrol
CREATE OR REPLACE FUNCTION public.invoke_daily_patrol()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
  v_supabase_url text;
  v_service_role_key text;
  v_request_id bigint;
BEGIN
  SELECT value INTO v_supabase_url FROM app_config WHERE key = 'SUPABASE_URL';
  SELECT value INTO v_service_role_key FROM app_config WHERE key = 'SUPABASE_SERVICE_ROLE_KEY';

  IF v_supabase_url IS NULL OR v_supabase_url = '' THEN
    v_supabase_url := 'https://bvyyuobmizfrosbgcqbu.supabase.co';
  END IF;

  SELECT net.http_post(
    url := v_supabase_url || '/functions/v1/daily-patrol',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || COALESCE(v_service_role_key, '')
    ),
    body := '{"source": "pg_cron"}'::jsonb
  ) INTO v_request_id;

  RAISE NOTICE 'Triggered daily-patrol Edge Function via pg_net (Request ID: %)', v_request_id;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING 'invoke_daily_patrol encountered an error: %', SQLERRM;
END;
$function$
;

-- Function: public.is_officer
CREATE OR REPLACE FUNCTION public.is_officer(p_line_user_id text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_jwt_sub TEXT;
    v_jwt_officer BOOLEAN;
    v_target_id TEXT;
BEGIN
    -- 1. 服務端角色 (service_role) 具備完整管理權限
    IF auth.role() = 'service_role' THEN
        IF p_line_user_id IS NOT NULL AND trim(p_line_user_id) != '' THEN
            RETURN EXISTS (
                SELECT 1 FROM officers WHERE line_user_id = trim(p_line_user_id)
                UNION
                SELECT 1 FROM members WHERE line_user_id = trim(p_line_user_id) AND (is_officer = TRUE OR officer_role IS NOT NULL)
            );
        END IF;
        RETURN TRUE;
    END IF;

    -- 2. 提取 JWT 宣告 (若呼叫者持有 Supabase Auth JWT)
    BEGIN
        v_jwt_sub := auth.jwt() ->> 'sub';
        v_jwt_officer := (auth.jwt() ->> 'is_officer')::boolean;
    EXCEPTION WHEN OTHERS THEN
        v_jwt_sub := NULL;
        v_jwt_officer := NULL;
    END;

    -- 3. 嚴格阻絕匿名呼叫與偽冒 (Anti-Spoofing & Unauthenticated Rejection)
    -- 若呼叫者缺少有效 JWT 宣告，禁止存取幹部權限，防範匿名傳入幹部 ID 進行偽冒
    IF v_jwt_sub IS NULL OR trim(v_jwt_sub) = '' THEN
        RETURN FALSE;
    END IF;

    -- 若持有合法幹部 JWT 且未指定 ID 或 ID 為本人，直接核准
    IF v_jwt_officer IS TRUE THEN
        IF p_line_user_id IS NULL OR trim(p_line_user_id) = '' OR trim(p_line_user_id) = v_jwt_sub THEN
            RETURN TRUE;
        END IF;
    END IF;

    -- 若持有非幹部 JWT 但意圖傳入他人幹部 ID 進行偽冒，直接拒絕 (Anti-Spoofing)
    IF v_jwt_officer IS NOT TRUE OR (p_line_user_id IS NOT NULL AND trim(p_line_user_id) != '' AND trim(p_line_user_id) != v_jwt_sub) THEN
        RETURN FALSE;
    END IF;

    v_target_id := trim(v_jwt_sub);
    IF v_target_id = '' OR v_target_id = 'TEST_USER_ID' THEN
        RETURN FALSE;
    END IF;

    -- 4. 雙軌資料表查核
    RETURN EXISTS (
        SELECT 1 FROM officers WHERE line_user_id = v_target_id
        UNION
        SELECT 1 FROM members WHERE line_user_id = v_target_id AND (is_officer = TRUE OR officer_role IS NOT NULL)
    );
END;
$function$
;

-- Function: public.rls_auto_enable
CREATE OR REPLACE FUNCTION public.rls_auto_enable()
 RETURNS event_trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE
  cmd record;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        EXECUTE format('alter table if exists %s enable row level security', cmd.object_identity);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$function$
;

-- Function: public.save_admin_event_rpc
CREATE OR REPLACE FUNCTION public.save_admin_event_rpc(p_officer_line_user_id text, p_event_data jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_event_id TEXT;
    v_cost_num INTEGER := 0;
    v_start_date DATE;
    v_end_date DATE;
    v_deadline TIMESTAMPTZ;
BEGIN
    IF NOT is_officer(p_officer_line_user_id) THEN
        RETURN jsonb_build_object('status', 'error', 'message', '權限不足');
    END IF;

    -- 解析活動編號：若未提供，全系統統一以 E{yyMM}-{兩位流水號} 格式自 Supabase events 表取號
    v_event_id := trim(COALESCE(p_event_data->>'eventId', ''));
    IF v_event_id = '' THEN
        DECLARE
            v_prefix TEXT := 'E' || to_char(NOW(), 'YYMM') || '-';
            v_max_seq INTEGER := 0;
            v_curr_seq INTEGER;
            r RECORD;
        BEGIN
            FOR r IN SELECT id FROM events WHERE id LIKE v_prefix || '%' LOOP
                BEGIN
                    v_curr_seq := (regexp_replace(substring(r.id from length(v_prefix) + 1), '[^0-9]', '', 'g'))::INTEGER;
                    IF v_curr_seq > v_max_seq THEN
                        v_max_seq := v_curr_seq;
                    END IF;
                EXCEPTION WHEN OTHERS THEN
                END;
            END LOOP;
            v_event_id := v_prefix || lpad((v_max_seq + 1)::TEXT, 2, '0');
        END;
    END IF;

    -- 解析費用 (純數字)
    BEGIN
        v_cost_num := (regexp_replace(COALESCE(p_event_data->>'cost', '0'), '[^0-9]', '', 'g'))::INTEGER;
    EXCEPTION WHEN OTHERS THEN
        v_cost_num := 0;
    END;

    -- 解析日期
    v_start_date := COALESCE((replace(p_event_data->>'startDate', '/', '-'))::DATE, CURRENT_DATE);
    v_end_date := COALESCE((replace(p_event_data->>'endDate', '/', '-'))::DATE, v_start_date);
    IF (p_event_data->>'deadline') ~ '(\+|-)\d{2}|Z$' THEN
        v_deadline := (p_event_data->>'deadline')::TIMESTAMPTZ;
    ELSIF p_event_data->>'deadline' IS NOT NULL AND trim(p_event_data->>'deadline') != '' THEN
        DECLARE
            v_dl_clean TEXT := replace(trim(p_event_data->>'deadline'), '/', '-');
        BEGIN
            IF v_dl_clean ~ '(T| )\d{1,2}:\d{2}$' THEN
                v_deadline := (v_dl_clean || ':00+08:00')::TIMESTAMPTZ;
            ELSIF v_dl_clean ~ '(T| )\d{1,2}:\d{2}:\d{2}$' THEN
                v_deadline := (v_dl_clean || '+08:00')::TIMESTAMPTZ;
            ELSIF v_dl_clean ~ '^\d{4}-\d{1,2}-\d{1,2}$' THEN
                v_deadline := (v_dl_clean || ' 23:59:59+08:00')::TIMESTAMPTZ;
            ELSE
                v_deadline := (v_dl_clean || '+08:00')::TIMESTAMPTZ;
            END IF;
        EXCEPTION WHEN OTHERS THEN
            v_deadline := (v_start_date || ' 23:59:59+08:00')::TIMESTAMPTZ;
        END;
    ELSE
        v_deadline := (v_start_date || ' 23:59:59+08:00')::TIMESTAMPTZ;
    END IF;

    -- UPSERT 進入 events 表
    INSERT INTO events (
        id,
        title,
        title_en,
        fee,
        start_date,
        end_date,
        deadline,
        status,
        summary,
        summary_en,
        itinerary,
        itinerary_en,
        cover_image_url,
        drive_folder_url,
        spreadsheet_url,
        spreadsheet_id,
        line_group_url,
        updated_at
    )
    VALUES (
        v_event_id,
        COALESCE(p_event_data->>'name', '未命名活動'),
        NULLIF(trim(COALESCE(p_event_data->>'nameEn', '')), ''),
        v_cost_num,
        v_start_date,
        v_end_date,
        v_deadline,
        COALESCE(p_event_data->>'status', '未來開放'),
        COALESCE(p_event_data->>'shortDesc', ''),
        NULLIF(trim(COALESCE(p_event_data->>'shortDescEn', '')), ''),
        COALESCE(p_event_data->>'fullDesc', ''),
        NULLIF(trim(COALESCE(p_event_data->>'fullDescEn', '')), ''),
        COALESCE(p_event_data->>'imageUrl', ''),
        NULLIF(trim(COALESCE(p_event_data->>'driveFolderUrl', '')), ''),
        NULLIF(trim(COALESCE(p_event_data->>'spreadsheetUrl', '')), ''),
        NULLIF(trim(COALESCE(p_event_data->>'spreadsheetId', '')), ''),
        NULLIF(trim(COALESCE(p_event_data->>'lineGroupUrl', '')), ''),
        NOW()
    )
    ON CONFLICT (id) DO UPDATE
    SET title = EXCLUDED.title,
        title_en = COALESCE(EXCLUDED.title_en, events.title_en),
        fee = EXCLUDED.fee,
        start_date = EXCLUDED.start_date,
        end_date = EXCLUDED.end_date,
        deadline = EXCLUDED.deadline,
        status = EXCLUDED.status,
        summary = EXCLUDED.summary,
        summary_en = COALESCE(EXCLUDED.summary_en, events.summary_en),
        itinerary = EXCLUDED.itinerary,
        itinerary_en = COALESCE(EXCLUDED.itinerary_en, events.itinerary_en),
        cover_image_url = CASE WHEN EXCLUDED.cover_image_url != '' THEN EXCLUDED.cover_image_url ELSE events.cover_image_url END,
        drive_folder_url = COALESCE(EXCLUDED.drive_folder_url, events.drive_folder_url),
        spreadsheet_url = COALESCE(EXCLUDED.spreadsheet_url, events.spreadsheet_url),
        spreadsheet_id = COALESCE(EXCLUDED.spreadsheet_id, events.spreadsheet_id),
        line_group_url = COALESCE(EXCLUDED.line_group_url, events.line_group_url),
        updated_at = NOW();

    -- 排入 sync_queue 佇列
    INSERT INTO sync_queue (table_name, action, record_id, payload)
    VALUES (
        'events',
        'UPSERT',
        v_event_id,
        p_event_data || jsonb_build_object('savedBy', trim(p_officer_line_user_id))
    );

    RETURN jsonb_build_object(
        'status', 'success',
        'eventId', v_event_id
    );
END;
$function$
;

-- Function: public.save_member_profile
CREATE OR REPLACE FUNCTION public.save_member_profile(p_line_user_id text, p_data jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_jwt_sub TEXT;
    v_is_officer BOOLEAN := FALSE;
    v_is_service_role BOOLEAN := FALSE;
    v_officer_role TEXT := NULL;
BEGIN
    IF p_line_user_id IS NULL OR trim(p_line_user_id) = '' OR trim(p_line_user_id) = 'TEST_USER_ID' THEN
        RETURN jsonb_build_object('success', false, 'message', '無效的使用者識別碼');
    END IF;

    v_jwt_sub := auth.jwt() ->> 'sub';
    v_is_officer := COALESCE((auth.jwt() ->> 'is_officer')::boolean, FALSE);
    v_is_service_role := (COALESCE(auth.role(), '') = 'service_role')
        OR (COALESCE(auth.jwt() ->> 'role', '') = 'service_role');

    IF NOT v_is_service_role THEN
        IF v_jwt_sub IS NULL OR trim(v_jwt_sub) = '' THEN
            RETURN jsonb_build_object('success', false, 'message', 'Unauthorized: 缺少有效身分憑證');
        END IF;
        IF NOT v_is_officer AND trim(v_jwt_sub) != trim(p_line_user_id) THEN
            RETURN jsonb_build_object('success', false, 'message', 'Forbidden: 禁止越權修改他人個人資料');
        END IF;
    END IF;

    SELECT is_officer, officer_role INTO v_is_officer, v_officer_role
    FROM public.members
    WHERE line_user_id = trim(p_line_user_id);

    INSERT INTO public.members (
        line_user_id,
        name,
        gender,
        nationality,
        line_id,
        email,
        phone,
        department,
        student_id,
        birthday,
        id_card,
        address,
        outdoor_experience,
        fitness_desc,
        proof_urls,
        emergency_contact_name,
        emergency_contact_rel,
        emergency_contact_phone,
        emergency_contact_address,
        medical_history,
        identity_status,
        join_membership_intent,
        officer_intent,
        want_to_say,
        preferred_language,
        avatar_url,
        is_officer,
        officer_role,
        updated_at
    ) VALUES (
        trim(p_line_user_id),
        NULLIF(trim(p_data->>'name'), ''),
        NULLIF(trim(p_data->>'gender'), ''),
        NULLIF(trim(p_data->>'nationality'), ''),
        NULLIF(trim(p_data->>'line_id'), ''),
        NULLIF(trim(p_data->>'email'), ''),
        NULLIF(trim(p_data->>'phone'), ''),
        NULLIF(trim(p_data->>'department'), ''),
        NULLIF(trim(p_data->>'student_id'), ''),
        NULLIF(trim(p_data->>'birthday'), ''),
        NULLIF(trim(p_data->>'id_card'), ''),
        NULLIF(trim(p_data->>'address'), ''),
        NULLIF(trim(p_data->>'outdoor_experience'), ''),
        NULLIF(trim(p_data->>'fitness_desc'), ''),
        CASE
            WHEN jsonb_typeof(p_data->'proof_urls') = 'array' THEN p_data->'proof_urls'
            ELSE '[]'::jsonb
        END,
        NULLIF(trim(p_data->>'emergency_contact_name'), ''),
        NULLIF(trim(p_data->>'emergency_contact_rel'), ''),
        NULLIF(trim(p_data->>'emergency_contact_phone'), ''),
        NULLIF(trim(p_data->>'emergency_contact_address'), ''),
        NULLIF(trim(p_data->>'medical_history'), ''),
        NULLIF(trim(p_data->>'identity_status'), ''),
        NULLIF(trim(p_data->>'join_membership_intent'), ''),
        NULLIF(trim(p_data->>'officer_intent'), ''),
        NULLIF(trim(p_data->>'want_to_say'), ''),
        COALESCE(NULLIF(trim(p_data->>'preferred_language'), ''), 'zh'),
        NULLIF(trim(p_data->>'avatar_url'), ''),
        COALESCE(v_is_officer, FALSE),
        v_officer_role,
        NOW()
    )
    ON CONFLICT (line_user_id) DO UPDATE SET
        name = COALESCE(NULLIF(trim(EXCLUDED.name), ''), members.name),
        gender = COALESCE(NULLIF(trim(EXCLUDED.gender), ''), members.gender),
        nationality = COALESCE(NULLIF(trim(EXCLUDED.nationality), ''), members.nationality),
        line_id = COALESCE(NULLIF(trim(EXCLUDED.line_id), ''), members.line_id),
        email = COALESCE(NULLIF(trim(EXCLUDED.email), ''), members.email),
        phone = COALESCE(NULLIF(trim(EXCLUDED.phone), ''), members.phone),
        department = COALESCE(NULLIF(trim(EXCLUDED.department), ''), members.department),
        student_id = COALESCE(NULLIF(trim(EXCLUDED.student_id), ''), members.student_id),
        birthday = COALESCE(NULLIF(trim(EXCLUDED.birthday), ''), members.birthday),
        id_card = COALESCE(NULLIF(trim(EXCLUDED.id_card), ''), members.id_card),
        address = COALESCE(NULLIF(trim(EXCLUDED.address), ''), members.address),
        outdoor_experience = COALESCE(NULLIF(trim(EXCLUDED.outdoor_experience), ''), members.outdoor_experience),
        fitness_desc = COALESCE(NULLIF(trim(EXCLUDED.fitness_desc), ''), members.fitness_desc),
        proof_urls = CASE
            WHEN p_data ? 'proof_urls' THEN EXCLUDED.proof_urls
            ELSE members.proof_urls
        END,
        emergency_contact_name = COALESCE(NULLIF(trim(EXCLUDED.emergency_contact_name), ''), members.emergency_contact_name),
        emergency_contact_rel = COALESCE(NULLIF(trim(EXCLUDED.emergency_contact_rel), ''), members.emergency_contact_rel),
        emergency_contact_phone = COALESCE(NULLIF(trim(EXCLUDED.emergency_contact_phone), ''), members.emergency_contact_phone),
        emergency_contact_address = COALESCE(NULLIF(trim(EXCLUDED.emergency_contact_address), ''), members.emergency_contact_address),
        medical_history = COALESCE(NULLIF(trim(EXCLUDED.medical_history), ''), members.medical_history),
        identity_status = COALESCE(NULLIF(trim(EXCLUDED.identity_status), ''), members.identity_status),
        join_membership_intent = COALESCE(NULLIF(trim(EXCLUDED.join_membership_intent), ''), members.join_membership_intent),
        officer_intent = COALESCE(NULLIF(trim(EXCLUDED.officer_intent), ''), members.officer_intent),
        want_to_say = COALESCE(NULLIF(trim(EXCLUDED.want_to_say), ''), members.want_to_say),
        preferred_language = COALESCE(NULLIF(trim(EXCLUDED.preferred_language), ''), members.preferred_language),
        avatar_url = COALESCE(NULLIF(trim(EXCLUDED.avatar_url), ''), members.avatar_url),
        updated_at = NOW();

    RETURN jsonb_build_object(
        'success', true,
        'message', '社員資料已成功儲存',
        'line_user_id', trim(p_line_user_id)
    );
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object(
        'success', false,
        'message', SQLERRM
    );
END;
$function$
;

-- Function: public.save_reflection_rpc
CREATE OR REPLACE FUNCTION public.save_reflection_rpc(p_line_user_id text, p_details jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_event_id TEXT;
    v_difficulty INTEGER;
    v_beauty INTEGER;
    v_content TEXT;
    v_image_url TEXT;
    v_photo_urls JSONB;
    v_is_public BOOLEAN;
    v_member_name TEXT;
    v_jwt_sub TEXT;
    v_is_officer BOOLEAN;
    v_is_service_role BOOLEAN;
BEGIN
    IF p_line_user_id IS NULL OR trim(p_line_user_id) = '' THEN
        RAISE EXCEPTION '缺少必要的 line_user_id 參數';
    END IF;

    v_jwt_sub := auth.jwt() ->> 'sub';
    v_is_officer := COALESCE((auth.jwt() ->> 'is_officer')::boolean, FALSE);
    v_is_service_role := (COALESCE(auth.role(), '') = 'service_role') OR (COALESCE(auth.jwt() ->> 'role', '') = 'service_role');

    IF NOT v_is_service_role THEN
        IF v_jwt_sub IS NULL OR trim(v_jwt_sub) = '' THEN
            RETURN jsonb_build_object('success', false, 'message', 'Unauthorized: 缺少有效身分憑證');
        END IF;
        IF NOT v_is_officer AND trim(v_jwt_sub) != trim(p_line_user_id) THEN
            RETURN jsonb_build_object('success', false, 'message', 'Forbidden: 禁止替他人發布或修改心得');
        END IF;
    END IF;

    v_event_id := p_details->>'eventId';
    IF v_event_id IS NULL OR trim(v_event_id) = '' THEN
        RAISE EXCEPTION '缺少必要的 eventId 參數';
    END IF;

    v_difficulty := COALESCE((p_details->>'difficulty')::INTEGER, 5);
    v_beauty := COALESCE((p_details->>'beauty')::INTEGER, 5);
    v_content := COALESCE(p_details->>'content', '');
    v_image_url := COALESCE(p_details->>'imageUrl', '');
    v_is_public := COALESCE((p_details->>'isPublic')::BOOLEAN, TRUE);

    SELECT COALESCE(name, '') INTO v_member_name FROM members WHERE line_user_id = p_line_user_id LIMIT 1;
    IF v_member_name IS NULL OR v_member_name = '' THEN
        v_member_name := COALESCE(p_details->>'authorName', '');
    END IF;

    IF v_image_url != '' THEN
        v_photo_urls := jsonb_build_array(v_image_url);
    ELSE
        v_photo_urls := '[]'::jsonb;
    END IF;

    INSERT INTO reflections (
        line_user_id,
        event_id,
        name,
        difficulty_rating,
        beauty_rating,
        content,
        photo_urls,
        is_public,
        created_at,
        updated_at
    ) VALUES (
        p_line_user_id,
        v_event_id,
        v_member_name,
        v_difficulty,
        v_beauty,
        v_content,
        v_photo_urls,
        v_is_public,
        NOW(),
        NOW()
    )
    ON CONFLICT (event_id, line_user_id)
    DO UPDATE SET
        name = COALESCE(NULLIF(EXCLUDED.name, ''), reflections.name),
        difficulty_rating = EXCLUDED.difficulty_rating,
        beauty_rating = EXCLUDED.beauty_rating,
        content = EXCLUDED.content,
        photo_urls = CASE
            WHEN jsonb_array_length(EXCLUDED.photo_urls) > 0 THEN EXCLUDED.photo_urls
            ELSE reflections.photo_urls
        END,
        is_public = EXCLUDED.is_public,
        updated_at = NOW();

    RETURN jsonb_build_object(
        'success', true,
        'message', '心得已成功儲存！',
        'event_id', v_event_id,
        'line_user_id', p_line_user_id,
        'authorName', v_member_name,
        'is_public', v_is_public
    );
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object(
        'success', false,
        'message', SQLERRM
    );
END;
$function$
;

-- Function: public.set_updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$function$
;

-- Function: public.signup_rpc
CREATE OR REPLACE FUNCTION public.signup_rpc(p_event_id text, p_line_user_id text, p_signup_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_event RECORD;
    v_member RECORD;
    v_missing_fields TEXT[] := ARRAY[]::TEXT[];
    v_days_since_update NUMERIC;
    v_existing_signup RECORD;
    v_is_official BOOLEAN := FALSE;
    v_fee INTEGER := 0;
    v_actual_signup_id TEXT := p_signup_id;
    v_retry_count INT := 0;
    v_jwt_sub TEXT;
    v_is_officer BOOLEAN;
    v_is_service_role BOOLEAN;
BEGIN
    v_jwt_sub := auth.jwt() ->> 'sub';
    v_is_officer := COALESCE((auth.jwt() ->> 'is_officer')::boolean, FALSE);
    v_is_service_role := (COALESCE(auth.role(), '') = 'service_role')
        OR (COALESCE(auth.jwt() ->> 'role', '') = 'service_role');

    IF NOT v_is_service_role THEN
        IF v_jwt_sub IS NULL OR trim(v_jwt_sub) = '' THEN
            RETURN jsonb_build_object('status', 'unauthorized', 'message', 'Unauthorized: 缺少有效身分憑證');
        END IF;
        IF NOT v_is_officer AND trim(v_jwt_sub) != trim(p_line_user_id) THEN
            RETURN jsonb_build_object('status', 'forbidden', 'message', 'Forbidden: 禁止替他人發起活動報名');
        END IF;
    END IF;

    SELECT * INTO v_event FROM public.events WHERE id = p_event_id;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('status', 'not_found', 'message', 'Event not found');
    END IF;

    IF (v_event.status ILIKE '%關閉%' OR v_event.status ILIKE '%closed%' OR v_event.status ILIKE '%已截止%' OR v_event.status ILIKE '%已結束%')
       OR (v_event.deadline IS NOT NULL AND NOW() > v_event.deadline) THEN
        RETURN jsonb_build_object(
            'status', 'closed',
            'event_title', v_event.title,
            'event_title_en', v_event.title_en,
            'deadline', v_event.deadline,
            'message', 'Event is closed or deadline has passed'
        );
    END IF;

    SELECT * INTO v_member FROM public.members WHERE line_user_id = p_line_user_id;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('status', 'not_found_member', 'message', 'Member profile not found');
    END IF;

    IF v_member.name IS NULL OR TRIM(v_member.name) = '' THEN v_missing_fields := array_append(v_missing_fields, '姓名 Name'); END IF;
    IF v_member.gender IS NULL OR TRIM(v_member.gender::text) = '' THEN v_missing_fields := array_append(v_missing_fields, '性別 Gender'); END IF;
    IF v_member.id_card IS NULL OR TRIM(v_member.id_card) = '' THEN v_missing_fields := array_append(v_missing_fields, '身分證字號/居留證號 ID Card'); END IF;
    IF v_member.birthday IS NULL OR TRIM(v_member.birthday) = '' THEN v_missing_fields := array_append(v_missing_fields, '生日 Birthday'); END IF;
    IF v_member.phone IS NULL OR TRIM(v_member.phone) = '' THEN v_missing_fields := array_append(v_missing_fields, '聯絡電話 Phone'); END IF;
    IF v_member.department IS NULL OR TRIM(v_member.department) = '' THEN v_missing_fields := array_append(v_missing_fields, '系所 Department'); END IF;
    IF v_member.student_id IS NULL OR TRIM(v_member.student_id) = '' THEN v_missing_fields := array_append(v_missing_fields, '學號 Student ID'); END IF;
    IF v_member.address IS NULL OR TRIM(v_member.address) = '' THEN v_missing_fields := array_append(v_missing_fields, '通訊地址 Address'); END IF;
    IF v_member.emergency_contact_name IS NULL OR TRIM(v_member.emergency_contact_name) = '' THEN v_missing_fields := array_append(v_missing_fields, '緊急聯絡人姓名 Emergency Contact Name'); END IF;
    IF v_member.emergency_contact_rel IS NULL OR TRIM(v_member.emergency_contact_rel) = '' THEN v_missing_fields := array_append(v_missing_fields, '緊急聯絡人關係 Emergency Contact Relationship'); END IF;
    IF v_member.emergency_contact_phone IS NULL OR TRIM(v_member.emergency_contact_phone) = '' THEN v_missing_fields := array_append(v_missing_fields, '緊急聯絡人電話 Emergency Contact Phone'); END IF;

    IF array_length(v_missing_fields, 1) > 0 THEN
        RETURN jsonb_build_object('status', 'incomplete_profile', 'missing_fields', v_missing_fields, 'message', 'Member profile incomplete');
    END IF;

    v_days_since_update := EXTRACT(EPOCH FROM (NOW() - COALESCE(v_member.updated_at, v_member.created_at, NOW()))) / 86400.0;
    IF v_days_since_update > 180.0 THEN
        RETURN jsonb_build_object('status', 'profile_expired', 'days_since_update', FLOOR(v_days_since_update), 'message', 'Profile update expired');
    END IF;

    SELECT * INTO v_existing_signup
    FROM public.event_signups
    WHERE event_id = p_event_id AND line_user_id = p_line_user_id;

    IF FOUND AND v_existing_signup.status <> '已取消 Cancelled'::event_signup_status_enum THEN
        RETURN jsonb_build_object(
            'status', 'already_signed_up',
            'signup_id', v_existing_signup.id,
            'signup_status', v_existing_signup.status,
            'event_title', v_event.title,
            'event_title_en', v_event.title_en,
            'message', 'Already signed up'
        );
    END IF;

    v_is_official := COALESCE(v_member.is_official_member, false)
        OR (v_member.identity_status IS NOT NULL AND TRIM(v_member.identity_status) ILIKE '%社員%');
    v_fee := COALESCE(v_event.fee, 0);

    IF v_actual_signup_id IS NULL OR TRIM(v_actual_signup_id) = '' THEN
        v_actual_signup_id := 'S' || to_char(NOW(), 'YYYYMMDDHH24MISS') || '_' || substr(md5(random()::text), 1, 4);
    END IF;

    LOOP
        BEGIN
            INSERT INTO public.event_signups (
                id, event_id, line_user_id, name, line_id, status, payment_status,
                notification_status, is_official_member_snapshot, notes, created_at, updated_at
            ) VALUES (
                v_actual_signup_id, p_event_id, p_line_user_id, v_member.name, v_member.line_id,
                '審核中 Checking'::event_signup_status_enum, '未繳費 Unpaid'::payment_status_enum,
                '未通知', v_is_official, NULL, NOW(), NOW()
            );
            EXIT;
        EXCEPTION WHEN unique_violation THEN
            v_retry_count := v_retry_count + 1;
            IF v_retry_count >= 5 THEN
                RAISE EXCEPTION 'Failed to generate unique signup ID after 5 attempts';
            END IF;
            v_actual_signup_id := 'S' || to_char(NOW(), 'YYYYMMDDHH24MISS') || '_' || substr(md5(random()::text), 1, 6);
        END;
    END LOOP;

    RETURN jsonb_build_object(
        'status', 'ok', 'success', true, 'signup_id', v_actual_signup_id, 'event_id', p_event_id,
        'event_title', v_event.title, 'event_title_en', v_event.title_en, 'member_name', v_member.name,
        'fee', v_fee, 'is_official_member', v_is_official, 'spreadsheet_id', v_event.spreadsheet_id,
        'signup_status', '審核中 Checking', 'payment_status', '未繳費 Unpaid',
        'message', 'Registration submitted successfully'
    );
END;
$function$
;

-- Function: public.submit_equipment_loan_rpc
CREATE OR REPLACE FUNCTION public.submit_equipment_loan_rpc(p_line_user_id text, p_details jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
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

-- Function: public.submit_payment_rpc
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
    IF v_jwt_sub IS NOT NULL AND trim(v_jwt_sub) != '' AND v_jwt_sub != trim(p_line_user_id) THEN
        RETURN jsonb_build_object('success', FALSE, 'error', 'Forbidden: 身分不符，禁止冒用他人身分申報繳費');
    END IF;

    v_selected_ids := COALESCE(p_details->'selectedIds', '[]'::jsonb);
    v_last5 := COALESCE(p_details->>'last5Digits', '00000');
    v_note := COALESCE(p_details->>'note', '');
    v_expiry := p_details->>'membershipExpiryDate';
    v_proof_url := p_details->>'proofImageUrl';

    FOR i IN 0 .. (jsonb_array_length(v_selected_ids) - 1) LOOP
        v_item_id := v_selected_ids->>i;
        IF v_item_id = 'fee_membership' THEN
            v_has_membership := TRUE;
            v_calculated_amount := v_calculated_amount + 500;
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
    v_verify_token := MD5(v_payment_id || RANDOM()::TEXT || NOW()::TEXT);

    SELECT name INTO v_member_name FROM members WHERE line_user_id = p_line_user_id;
    IF v_member_name IS NULL OR trim(v_member_name) = '' THEN
        v_member_name := COALESCE(p_details->>'name', '未知社員');
    END IF;

    FOR i IN 0 .. (jsonb_array_length(v_selected_ids) - 1) LOOP
        v_item_id := v_selected_ids->>i;

        IF v_item_id = 'fee_membership' THEN
            v_item_labels := array_append(v_item_labels, '社費 500 元');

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
        'verify_token', v_verify_token,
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

-- Function: public.sync_member_to_officer
CREATE OR REPLACE FUNCTION public.sync_member_to_officer()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
    IF pg_trigger_depth() > 1 THEN
        RETURN NEW;
    END IF;

    -- 只有當 is_officer 為 TRUE 且確實有職稱時才更新
    IF NEW.is_officer IS TRUE THEN
        INSERT INTO officers (line_user_id, name, role, title, created_at, updated_at)
        VALUES (
            NEW.line_user_id,
            COALESCE(NEW.name, '幹部'),
            COALESCE(NULLIF(NEW.officer_role, ''), '幹部'),
            COALESCE(NULLIF(NEW.officer_role, ''), '幹部'),
            NOW(),
            NOW()
        )
        ON CONFLICT (line_user_id) DO UPDATE SET
            name = EXCLUDED.name,
            updated_at = NOW();
    END IF;

    RETURN NEW;
END;
$function$
;

-- Function: public.sync_officer_cache_rpc
CREATE OR REPLACE FUNCTION public.sync_officer_cache_rpc(p_officer_line_user_id text, p_name text DEFAULT NULL::text, p_role text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    IF auth.role() != 'service_role' AND NOT is_officer(auth.jwt() ->> 'sub') THEN
        RETURN jsonb_build_object('success', false, 'message', 'Permission denied: 僅限管理員或系統排程執行');
    END IF;

    IF p_officer_line_user_id IS NULL OR trim(p_officer_line_user_id) = '' THEN
        RETURN jsonb_build_object('success', false, 'message', '缺少 LINE User ID');
    END IF;

    INSERT INTO officers (line_user_id, name, role, updated_at)
    VALUES (
        trim(p_officer_line_user_id),
        COALESCE(NULLIF(trim(p_name), ''), '幹部成員'),
        COALESCE(NULLIF(trim(p_role), ''), '幹部'),
        NOW()
    )
    ON CONFLICT (line_user_id) DO UPDATE
    SET name = CASE WHEN EXCLUDED.name != '幹部成員' THEN EXCLUDED.name ELSE officers.name END,
        role = CASE WHEN EXCLUDED.role != '幹部' THEN EXCLUDED.role ELSE officers.role END,
        updated_at = NOW();

    RETURN jsonb_build_object('success', true);
END;
$function$
;

-- Function: public.text_to_event_signup_status_enum
CREATE OR REPLACE FUNCTION public.text_to_event_signup_status_enum(val text)
 RETURNS event_signup_status_enum
 LANGUAGE plpgsql
 IMMUTABLE
AS $function$
BEGIN
    IF val IS NULL OR trim(val) = '' THEN
        RETURN '審核中 Checking'::event_signup_status_enum;
    END IF;

    IF val LIKE '%正取（已繳費）%' OR val LIKE '%Confirmed (Paid)%' THEN
        RETURN '正取（已繳費）Confirmed (Paid)'::event_signup_status_enum;
    ELSIF val LIKE '%備取（有意願）%' OR val LIKE '%Waitlisted (Interested)%' THEN
        RETURN '備取（有意願）Waitlisted (Interested)'::event_signup_status_enum;
    ELSIF val LIKE '%正取%' OR val LIKE '%Confirmed%' THEN
        RETURN '正取 Confirmed'::event_signup_status_enum;
    ELSIF val LIKE '%備取%' OR val LIKE '%Waitlisted%' THEN
        RETURN '備取 Waitlisted'::event_signup_status_enum;
    ELSIF val LIKE '%取消%' OR val LIKE '%Cancelled%' THEN
        RETURN '已取消 Cancelled'::event_signup_status_enum;
    ELSE
        RETURN '審核中 Checking'::event_signup_status_enum;
    END IF;
EXCEPTION WHEN OTHERS THEN
    RETURN '審核中 Checking'::event_signup_status_enum;
END;
$function$
;

-- Function: public.text_to_payment_status_enum
CREATE OR REPLACE FUNCTION public.text_to_payment_status_enum(val text)
 RETURNS payment_status_enum
 LANGUAGE plpgsql
 IMMUTABLE
AS $function$
BEGIN
    IF val IS NULL OR trim(val) = '' OR val LIKE '%未繳費%' OR val LIKE '%Unpaid%' THEN
        RETURN '未繳費 Unpaid'::payment_status_enum;
    ELSIF val LIKE '%已繳費%' OR val = 'Paid' OR val LIKE '%已繳費 Paid%' THEN
        RETURN '已繳費 Paid'::payment_status_enum;
    ELSIF val LIKE '%待確認%' OR val LIKE '%Checking%' THEN
        RETURN '待確認 Checking'::payment_status_enum;
    ELSE
        RETURN '未繳費 Unpaid'::payment_status_enum;
    END IF;
END;
$function$
;

-- Function: public.trg_fn_auto_fill_member_name
CREATE OR REPLACE FUNCTION public.trg_fn_auto_fill_member_name()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    IF NEW.name IS NULL OR trim(NEW.name) = '' THEN
        SELECT name INTO NEW.name FROM members WHERE line_user_id = NEW.line_user_id;
    END IF;
    RETURN NEW;
END;
$function$
;

-- Function: public.trg_fn_enqueue_sync
CREATE OR REPLACE FUNCTION public.trg_fn_enqueue_sync()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    rec_id TEXT;
    target_payload JSONB;
    act TEXT;
BEGIN
    -- 防遞迴守衛
    IF pg_trigger_depth() > 1 THEN
        RETURN NEW;
    END IF;

    IF (TG_OP = 'DELETE') THEN
        act := 'DELETE';
        target_payload := to_jsonb(OLD);
    ELSE
        act := TG_OP; -- 'INSERT' 或 'UPDATE'
        target_payload := to_jsonb(NEW);
    END IF;

    -- 根據不同資料表自動抓取代表性主鍵
    IF (TG_TABLE_NAME = 'members') THEN
        rec_id := COALESCE(target_payload->>'line_user_id', '');
    ELSIF (TG_TABLE_NAME = 'events' OR TG_TABLE_NAME = 'equipments' OR TG_TABLE_NAME = 'loans' OR TG_TABLE_NAME = 'payments' OR TG_TABLE_NAME = 'event_signups') THEN
        rec_id := COALESCE(target_payload->>'id', '');
    ELSIF (TG_TABLE_NAME = 'reflections') THEN
        rec_id := COALESCE(target_payload->>'event_id', '') || '_' || COALESCE(target_payload->>'line_user_id', '');
    ELSE
        rec_id := COALESCE(target_payload->>'id', 'unknown');
    END IF;

    -- 寫入 sync_queue 佇列 (由 GAS 定時排程或 Webhook 批次取走並寫入 Google Sheets)
    INSERT INTO sync_queue (table_name, action, record_id, payload, status)
    VALUES (TG_TABLE_NAME, act, rec_id, target_payload, 'pending');

    RETURN NEW;
END;
$function$
;

-- Function: public.trg_fn_sync_member_from_officer
CREATE OR REPLACE FUNCTION public.trg_fn_sync_member_from_officer()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
    -- 🛡️ 關鍵防遞迴守衛：避免與 trg_fn_sync_officer_from_member 形成雙向互相更新的無窮遞迴
    IF pg_trigger_depth() > 1 THEN
        RETURN NEW;
    END IF;

    IF (TG_OP = 'INSERT' OR TG_OP = 'UPDATE') THEN
        IF NEW.line_user_id IS NOT NULL AND trim(NEW.line_user_id) != '' THEN
            UPDATE members
            SET is_officer = TRUE,
                officer_role = COALESCE(NULLIF(NEW.title, ''), NULLIF(NEW.role, ''), '幹部'),
                name = COALESCE(NULLIF(NEW.name, ''), name),
                updated_at = NOW()
            WHERE trim(line_user_id) = trim(NEW.line_user_id);
        END IF;
        RETURN NEW;
    ELSIF (TG_OP = 'DELETE') THEN
        IF OLD.line_user_id IS NOT NULL AND trim(OLD.line_user_id) != '' THEN
            UPDATE members
            SET is_officer = FALSE,
                updated_at = NOW()
            WHERE trim(line_user_id) = trim(OLD.line_user_id);
        END IF;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$function$
;

-- Function: public.trg_fn_sync_member_name_to_children
CREATE OR REPLACE FUNCTION public.trg_fn_sync_member_name_to_children()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    IF NEW.name IS DISTINCT FROM OLD.name THEN
        UPDATE payments SET name = NEW.name WHERE line_user_id = NEW.line_user_id;
        UPDATE loans SET name = NEW.name WHERE line_user_id = NEW.line_user_id;
        UPDATE event_signups SET name = NEW.name WHERE line_user_id = NEW.line_user_id;
        UPDATE reflections SET name = NEW.name WHERE line_user_id = NEW.line_user_id;
    END IF;
    RETURN NEW;
END;
$function$
;

-- Function: public.trg_fn_sync_officer_from_member
CREATE OR REPLACE FUNCTION public.trg_fn_sync_officer_from_member()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
    -- 🛡️ 關鍵防遞迴守衛：避免與 trg_fn_sync_member_from_officer 形成雙向互相更新的無窮遞迴
    IF pg_trigger_depth() > 1 THEN
        RETURN NEW;
    END IF;

    -- 當 is_officer 被設為 TRUE 且有有效 line_user_id
    IF NEW.is_officer IS TRUE AND NEW.line_user_id IS NOT NULL AND trim(NEW.line_user_id) != '' THEN
        INSERT INTO officers (line_user_id, name, role, title, updated_at)
        VALUES (
            trim(NEW.line_user_id),
            COALESCE(NULLIF(NEW.name, ''), '幹部'),
            COALESCE(NULLIF(NEW.officer_role, ''), '幹部'),
            COALESCE(NULLIF(NEW.officer_role, ''), '幹部'),
            NOW()
        )
        ON CONFLICT (line_user_id) DO UPDATE
        SET name = EXCLUDED.name,
            role = EXCLUDED.role,
            title = EXCLUDED.title,
            updated_at = NOW();

    -- 當原本是幹部，被改為 FALSE 時，自 officers 表移除
    ELSIF (NEW.is_officer IS FALSE OR NEW.is_officer IS NULL) AND (OLD.is_officer IS TRUE) THEN
        DELETE FROM officers WHERE line_user_id = trim(NEW.line_user_id);
    END IF;

    RETURN NEW;
END;
$function$
;

-- Function: public.trg_fn_sync_signup_line_id
CREATE OR REPLACE FUNCTION public.trg_fn_sync_signup_line_id()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    -- 嚴格防遞迴守衛
    IF pg_trigger_depth() > 1 THEN 
        RETURN NEW; 
    END IF;

    -- 若 line_id 為空，自動由 members 查詢補齊
    IF (NEW.line_id IS NULL OR trim(NEW.line_id) = '') AND NEW.line_user_id IS NOT NULL THEN
        SELECT line_id INTO NEW.line_id 
        FROM members 
        WHERE line_user_id = trim(NEW.line_user_id) 
        LIMIT 1;
    END IF;

    -- 若姓名 name 為空，亦自動由 members 補齊
    IF (NEW.name IS NULL OR trim(NEW.name) = '') AND NEW.line_user_id IS NOT NULL THEN
        SELECT name INTO NEW.name 
        FROM members 
        WHERE line_user_id = trim(NEW.line_user_id) 
        LIMIT 1;
    END IF;

    RETURN NEW;
END;
$function$
;

-- Function: public.trg_fn_update_signups_on_member_change
CREATE OR REPLACE FUNCTION public.trg_fn_update_signups_on_member_change()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    -- 嚴格防遞迴守衛
    IF pg_trigger_depth() > 1 THEN 
        RETURN NEW; 
    END IF;

    IF (NEW.line_id IS DISTINCT FROM OLD.line_id) OR (NEW.name IS DISTINCT FROM OLD.name) THEN
        UPDATE event_signups
        SET line_id = COALESCE(NEW.line_id, event_signups.line_id),
            name = COALESCE(NEW.name, event_signups.name)
        WHERE line_user_id = NEW.line_user_id;
    END IF;

    RETURN NEW;
END;
$function$
;

-- Function: public.update_admin_loan_status_rpc
CREATE OR REPLACE FUNCTION public.update_admin_loan_status_rpc(p_officer_line_user_id text, p_loan_id text, p_status text, p_notes text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

-- Function: public.update_admin_member_rpc
CREATE OR REPLACE FUNCTION public.update_admin_member_rpc(p_officer_line_user_id text, p_target_user_id text, p_data jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_is_officer BOOLEAN;
BEGIN
    v_is_officer := is_officer(p_officer_line_user_id);

    IF NOT v_is_officer THEN
        RETURN jsonb_build_object('success', false, 'message', '權限不足，僅限登山社幹部修改社員資料！');
    END IF;

    UPDATE members
    SET name = COALESCE(p_data->>'name', name),
        gender = COALESCE(p_data->>'gender', gender),
        line_id = COALESCE(p_data->>'line_id', line_id),
        email = COALESCE(p_data->>'email', email),
        phone = COALESCE(p_data->>'phone', phone),
        department = COALESCE(p_data->>'department', department),
        student_id = COALESCE(p_data->>'student_id', student_id),
        payment_status = CASE 
            WHEN p_data->>'payment_status' IS NOT NULL THEN (p_data->>'payment_status')::payment_status_enum 
            ELSE payment_status 
        END,
        membership_expires_at = CASE 
            WHEN p_data->>'membership_expires_at' IS NOT NULL AND p_data->>'membership_expires_at' != '' 
            THEN (p_data->>'membership_expires_at')::DATE 
            ELSE membership_expires_at 
        END,
        birthday = COALESCE(p_data->>'birthday', birthday),
        id_card = COALESCE(p_data->>'id_card', id_card),
        address = COALESCE(p_data->>'address', address),
        outdoor_experience = COALESCE(p_data->>'outdoor_experience', outdoor_experience),
        fitness_desc = COALESCE(p_data->>'fitness_desc', fitness_desc),
        emergency_contact_name = COALESCE(p_data->>'emergency_contact_name', emergency_contact_name),
        emergency_contact_rel = COALESCE(p_data->>'emergency_contact_rel', emergency_contact_rel),
        emergency_contact_phone = COALESCE(p_data->>'emergency_contact_phone', emergency_contact_phone),
        emergency_contact_address = COALESCE(p_data->>'emergency_contact_address', emergency_contact_address),
        medical_history = COALESCE(p_data->>'medical_history', medical_history),
        identity_status = COALESCE(p_data->>'identity_status', identity_status),
        join_membership_intent = COALESCE(p_data->>'join_membership_intent', join_membership_intent),
        officer_intent = COALESCE(p_data->>'officer_intent', officer_intent),
        want_to_say = COALESCE(p_data->>'want_to_say', want_to_say),
        is_official_member = CASE 
            WHEN p_data->'is_official_member' IS NOT NULL THEN (p_data->>'is_official_member')::BOOLEAN 
            ELSE is_official_member 
        END,
        is_officer = CASE 
            WHEN p_data->'is_officer' IS NOT NULL THEN (p_data->>'is_officer')::BOOLEAN 
            ELSE is_officer 
        END,
        officer_role = COALESCE(p_data->>'officer_role', officer_role),
        preferred_language = COALESCE(p_data->>'preferred_language', preferred_language),
        updated_at = NOW()
    WHERE line_user_id = trim(p_target_user_id);

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', '查無此社員或資料庫更新筆數為 0！');
    END IF;

    RETURN jsonb_build_object('success', true);
END;
$function$
;

-- Function: public.update_admin_payment_status_rpc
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
$function$
;

-- Function: public.update_equipment_images
CREATE OR REPLACE FUNCTION public.update_equipment_images(p_equip_id text, p_images jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    IF NOT is_officer(auth.jwt() ->> 'sub') THEN
        RETURN jsonb_build_object('success', false, 'error', 'Permission denied: 權限不足，非幹部無法變更裝備圖片');
    END IF;

    UPDATE equipments
    SET images = p_images,
        updated_at = NOW()
    WHERE id = p_equip_id;

    RETURN jsonb_build_object('success', true, 'id', p_equip_id);
END;
$function$
;

-- Function: public.update_event_status_rpc
CREATE OR REPLACE FUNCTION public.update_event_status_rpc(p_officer_line_user_id text, p_event_id text, p_status text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    IF NOT is_officer(p_officer_line_user_id) THEN
        RETURN jsonb_build_object('status', 'error', 'message', '權限不足');
    END IF;

    UPDATE events
    SET status = trim(p_status),
        updated_at = NOW()
    WHERE id = trim(p_event_id);

    IF NOT FOUND THEN
        RETURN jsonb_build_object('status', 'error', 'message', '找不到該活動編號');
    END IF;

    -- 排入 sync_queue
    INSERT INTO sync_queue (table_name, action, record_id, payload)
    VALUES (
        'events',
        'UPDATE',
        trim(p_event_id),
        jsonb_build_object('status', trim(p_status))
    );

    RETURN jsonb_build_object('status', 'success');
END;
$function$
;

-- Function: public.update_signup_status_rpc
CREATE OR REPLACE FUNCTION public.update_signup_status_rpc(p_officer_line_user_id text, p_event_id text, p_signup_id text, p_review_result text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

-- Function: public.verify_payment_by_token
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
    SELECT * INTO v_payment FROM payments WHERE id = p_payment_id;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', FALSE, 'error', '找不到繳費單號：' || p_payment_id);
    END IF;

    -- 查詢繳費社員的 Email 與 偏好語系
    IF v_payment.line_user_id IS NOT NULL THEN
        SELECT email, COALESCE(preferred_language, 'zh') INTO v_user_email, v_user_language FROM members WHERE line_user_id = v_payment.line_user_id;
    END IF;

    -- 比對安全金鑰 (若該紀錄存在 verify_token 則必須相符)
    IF v_payment.verify_token IS NOT NULL AND v_payment.verify_token != '' THEN
        IF v_payment.verify_token != trim(p_verify_token) THEN
            RETURN jsonb_build_object('success', FALSE, 'error', '安全金鑰無效或已過期，拒絕核銷 (Invalid verifyToken)');
        END IF;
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

