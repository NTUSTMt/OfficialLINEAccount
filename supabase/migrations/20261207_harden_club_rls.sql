-- 強化營運端 Supabase (`bvyyuobmizfrosbgcqbu`) 資料表 RLS，收緊匿名讀取與公開寫入權限

-- 1. 移除報名、公裝租借與繳費紀錄的公開匿名讀取策略（保留本人 JWT 與幹部 JWT 存取）
DROP POLICY IF EXISTS "Public read signups" ON public.event_signups;
DROP POLICY IF EXISTS "Public read loans" ON public.loans;
DROP POLICY IF EXISTS "Public read payments" ON public.payments;

-- 2. 移除公裝資料表的匿名公開更新權限，改限幹部 JWT 或 service_role 管理（保留公開查詢庫存）
DROP POLICY IF EXISTS "Allow update equipments" ON public.equipments;
DROP POLICY IF EXISTS "Officers can manage equipments" ON public.equipments;
CREATE POLICY "Officers can manage equipments"
  ON public.equipments FOR ALL TO authenticated
  USING (((auth.jwt() ->> 'is_officer')::boolean = true))
  WITH CHECK (((auth.jwt() ->> 'is_officer')::boolean = true));

DROP POLICY IF EXISTS "Service role full access equipments" ON public.equipments;
CREATE POLICY "Service role full access equipments"
  ON public.equipments FOR ALL TO public
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- 3. 收緊心得資料表讀取權限：匿名僅能讀取公開心得，私人心得僅限本人或幹部讀取
DROP POLICY IF EXISTS "Public read reflections" ON public.reflections;
DROP POLICY IF EXISTS "Public read public reflections" ON public.reflections;
CREATE POLICY "Public read public reflections"
  ON public.reflections FOR SELECT TO public
  USING (is_public = true);

DROP POLICY IF EXISTS "Members read own reflections" ON public.reflections;
CREATE POLICY "Members read own reflections"
  ON public.reflections FOR SELECT TO authenticated
  USING (line_user_id = (auth.jwt() ->> 'sub'::text));

DROP POLICY IF EXISTS "Officers manage reflections" ON public.reflections;
CREATE POLICY "Officers manage reflections"
  ON public.reflections FOR ALL TO authenticated
  USING (((auth.jwt() ->> 'is_officer')::boolean = true))
  WITH CHECK (((auth.jwt() ->> 'is_officer')::boolean = true));
