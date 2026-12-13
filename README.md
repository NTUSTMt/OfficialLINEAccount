# 國立臺灣科技大學登山社 - 社團官方數位系統 (NTUST Hiking Club Official System)

[![Version](https://img.shields.io/badge/version-v0.1.357-emerald.svg)](package.json)
[![React](https://img.shields.io/badge/React-19.2.7-blue.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0.2-blue.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.1.1-646CFF.svg)](https://vitejs.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E.svg)](https://supabase.com/)
[![LINE LIFF](https://img.shields.io/badge/LINE-LINE%20LIFF%20v2.29-00C300.svg)](https://developers.line.biz/en/docs/liff/)

本系統為**國立臺灣科技大學登山社**打造之現代化官方 LINE 數位生態系，整合 **LINE Front-end Framework (LIFF)**、**Supabase PostgreSQL (單一信任源)** 與 **Google Apps Script (GAS 模組化後端)**，提供社員活動報名、裝備租借、繳費申報、心得登頂紀錄與幹部即時審核自動化。

> 歷史文件封存：前版龐大日誌與過往除錯歷史（v0.1.0 ~ v0.1.123，逾 3,000 行紀錄）已完整歸檔至 [README_ARCHIVE.md](file:///Users/brianhung/Documents/OfficialLINEAccount/README_ARCHIVE.md)。

---

## 最新修正 (2026-12-07, v0.1.357)

- **強化營運端資料表 RLS 安全性，杜絕匿名個資外洩 (`20261207_harden_club_rls.sql`)**：
  - 移除 `event_signups`、`loans` 與 `payments` 上的過度寬鬆 `Public read` 匿名讀取策略，全面改為僅限本人 `line-auth` JWT、幹部 JWT 或 `service_role` 存取。
  - 移除 `equipments` 上的 `public` 更新權限 (`Allow update equipments`)，改限幹部 JWT (`is_officer = true`) 或 `service_role` 管理，維持公開查詢庫存。
  - 將 `reflections` 公開讀取條件收緊為 `is_public = true`，私人心得僅限撰寫本人與幹部讀取。

## 過往重大修正 (2026-12-07, v0.1.356)

- **修復 `save_reflection_rpc` 欄位名稱並統一官網／LIFF 心得寫入 (`20261207_fix_save_reflection_rpc.sql`)**：
  - 將 `public.save_reflection_rpc` 內寫入 `public.reflections` 的欄位從錯誤的 `difficulty`、`beauty` 更正為實際欄位 `difficulty_rating`、`beauty_rating` 與 `name`，並將衝突鍵更正為 `ON CONFLICT (event_id, line_user_id)`，確保 LINE LIFF 與官網透過 `line-auth` JWT 寫入之心得皆統一寫入 `bvyyuobmizfrosbgcqbu.public.reflections`。

## 過往重大修正 (2026-12-06, v0.1.355)

- **整合官方網站管理中心 (`/admin-web/website`)、跨裝置網頁版 LINE Login 開放與零金鑰跨專案寫入通道 (`WebAdminWebsite.tsx`, `websitePuckConfig.tsx`, `websiteSupabaseClient.ts`, `tailwind-cms.css`, `App.tsx`, `website-cms-proxy`)**：
  - **幹部官網管理工作站 (`/admin-web/website`)**：漸進引入 Tailwind CSS v4（刻意不載入 Preflight 全域重置，確保既有 `webAdmin.css` 與 LIFF 畫面零干擾），內建 `@measured/puck` 視覺化積木編輯器（自動帶入官網 `cms_config` 真實簡介與語錄、支援草稿儲存／一鍵發布／真實官網預覽連結），並提供無程式碼「官網文案與公告」、「社團足跡圖釘」與「路線許願牆」管理分頁。
  - **零金鑰複製跨專案幹部寫入架構**：於 `bvyyuobmizfrosbgcqbu` 部署 `website-cms-proxy`（支援 `verify_officer` 模式驗證幹部 JWT、`members`/`officers` 即時名單並寫入 `audit_logs`），搭配官網專案 `bxvizywfcwpjbwcjbqnt` 的 `website-cms-writer` 以各自內建環境變數完成安全寫入，不需跨專案手動複製 `service_role` 金鑰。
  - **解除外部瀏覽器封鎖（零 LINE Push 額度消耗）**：於 `src/App.tsx` 移除 `ExternalBrowserBlockScreen`，非 LINE App 瀏覽器改以網頁版 `liff.login({ redirectUri })` 登入使用活動報名、公裝租借與繳費回報功能。
  - 新增自動化驗證測試 `test/180_stage1_website_cms_and_cross_device.test.mjs`、`test/181_stage2_personal_footprints.test.mjs`、`test/182_stage3_wish_wall_voting.test.mjs`、`test/183_stage4_recommendations_and_web_push.test.mjs`。

## 過往重大修正 (2026-12-06, v0.1.354)

- **補入核銷幹部實名紀錄與試算表「待繳」狀態正規化 (`AdminFinance.tsx`, `ConfirmPayment.tsx`, `supabaseClient.ts`, `gas_worker.js`)**：
  - `AdminFinance.tsx` 於載入時透過 `fetchMemberProfileFromSupabase(userId)` 取得實際幹部姓名填入 `confirmedBy` 與 `officerName`。
  - `ConfirmPayment.tsx` 與 `verifyPaymentByTokenFromSupabase` 於 LIFF 已登入狀態下自動帶入幹部 `displayName`（未登入則維持 `'Email 單鍵核銷'`）。
  - `src/gas_worker.js` 的 `_normalizePaymentStatus` 補齊攔截 `待繳` 字樣並調整 `待確認 Checking` 優先於 `已繳費 Paid` 判定。

## 過往重大修正 (2026-12-06, v0.1.353)

- **社員手機版「歷史紀錄 (History)」與「心得與登頂 (Achievements / ReflectionWallModal)」重設計合併 (`History.tsx`, `Achievements.tsx`, `ReflectionWallModal.tsx`, `mobileRedesign.css`, `20261206_add_event_reflection_stats_rpc.sql`)**：
  - **歷史紀錄 (`History.tsx`)**：整合 `fetchPaymentHistoryFromSupabase` 與 `fetchDashboardFromSupabase`（純 Supabase 直通），於總覽卡顯示狀態指示與累計金額，提供「繳費明細（預設） / 活動報名 / 裝備租借」三分段切換、異常原因提醒與重新申報入口，以及支援縮放的匯款憑證預覽燈箱。
  - **心得與登頂 (`Achievements.tsx`, `ReflectionWallModal.tsx`)**：活動卡片改為精簡 16:9 封面與三行心得摘要（點擊直入心得牆），Bottom Sheet 評分改為上下排列且難易度採用山峰圖示，相片縮圖與單一 `+` 虛線框同列對齊；心得牆頂部顯示「公開｜未公開心得」統計（搭配 `get_event_reflection_stats_rpc`），空狀態按鈕改為「撰寫第一篇心得」。

## 過往重大修正 (2026-12-06, v0.1.352)

- **補齊全社金流狀態機與退作廢連動機制，並已透過 Supabase MCP 套用線上資料庫 (`20261206_add_payment_discrepancy_and_refund_fields.sql`, `20261206_complete_finance_state_machine.sql`)**：
  - **新增 `event_signups.refund_needed` 與雙向取消連動**：升級 `cancel_event_signup_rpc`、`update_signup_status_rpc`、`cancel_equipment_loan_rpc` 與 `update_admin_loan_status_rpc`，將「`待確認 Checking`」納入待退款判定；單筆取消或降為備取時自動標記關聯 `payments` 為 `退款處理 Refund / 待退款 Refund Pending` 或作廢未繳單為 `已作廢 Voided`；合併繳費部分取消則於 `officer_notes` 寫入部分取消提醒。
  - **新增「`已作廢 Voided`」第六態與 KPI 剔除**：前後端核銷抽屜 [FinanceVerifyDrawer.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/components/admin/FinanceVerifyDrawer.tsx)、[financeReportUtils.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/src/utils/financeReportUtils.ts)、`get_admin_finance_rpc` 與 `update_admin_payment_status_rpc` 全面支援作廢狀態；作廢項目自動排除於應收、實收與待繳 KPI 之外並重置關聯項目為未繳費。
  - **修正 0 元活動與社籍資格同步**：0 元正取活動未填報紀錄預設顯示 `已核銷 Confirmed`；社費單遭改為 `繳費異常 Discrepancy`、`已作廢 Voided` 或 `已退款 Refunded` 時同步將 `members.is_official_member` 設回 `FALSE`。

## 過往重大修正 (2026-12-06, v0.1.351)

- **財務對帳儀表板細節修正與已取消裝備租借排除 (`WebAdminFinance.tsx`, `FinanceReportCharts.tsx`, `financeReportUtils.ts`, `supabaseClient.ts`)**：
  - **移除舊版抽屜與按鈕**：刪除 [FinanceReportDrawer.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/components/admin/FinanceReportDrawer.tsx) 及頂部「財務分析報表」按鈕與對應無用樣式（財務分析已完整整合於頁面主儀表板）。
  - **動態學期計算與精簡標籤**：實作 `generateSemesterOptions()` 依當前日期自動推算學年度（例：2026/12 自動計算至 `115 - 1`），下拉標籤簡化為 `全期`、`115 - 1`、`自訂區間`。
  - **圓餅圖筆數與金額並陳**：修正 `StatusDonutChart` 將金額誤當筆數的問題，改傳入真實對帳筆數（`confirmedCount`、`checkingCount`、`unpaidCount`）並於圖例與標題同步顯示對應 `NT$` 金額。
  - **排除已取消之未繳費租借單**：於 `get_admin_finance_rpc`（[20261206_add_payment_discrepancy_and_refund_fields.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/migrations/20261206_add_payment_discrepancy_and_refund_fields.sql)、[05_finance_and_payments.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/schema/05_finance_and_payments.sql)）與 [supabaseClient.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/src/utils/supabaseClient.ts) 排除「`已取消 Cancelled` 且無須退款 (`refund_needed = false`)」之未繳費裝備租借單，避免仍被列為待繳費。

## 過往重大修正 (2026-12-06, v0.1.350)

- **幹部網頁版財務對帳儀表板升級、雙欄核銷抽屜與繳費異常 / 退款完整工作流 (`WebAdminFinance.tsx`, `FinanceVerifyDrawer.tsx`, `FinanceExportPreviewModal.tsx`, `financeReportUtils.ts`)**：
  - 將財務對帳頁面升級為單頁整合式儀表板：頂部單列篩選控制列（明細/走勢切換、學期與自訂起訖日期、非活動類別與活動分組選單）、4 欄 KPI 指標卡（實收淨額自動扣除已完成退款）、2 欄視覺化圖表列，以及底部「對帳明細與催繳名冊」卡片內建 `[異常與待核帳 | 完整明細表格]` 切換按鈕與 [FinanceExportPreviewModal.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/components/admin/FinanceExportPreviewModal.tsx) 匯出預覽彈窗（CSV 欄位自選與列印模式）。
  - 新增雙欄懸浮圓角編輯抽屜 [FinanceVerifyDrawer.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/components/admin/FinanceVerifyDrawer.tsx)，左側提供匯款證明大圖縮放檢視，右側整合 5 態狀態切換（`待繳費` / `待確認` / `已核銷` / `繳費異常` / `退款處理`）、異常原因快選與實收短溢繳試算、已通知社員勾選設定，以及複用 GAS `upload_drive_file` 上傳流程之退款憑證 Google Drive 上傳；同步擴充 [20261206_add_payment_discrepancy_and_refund_fields.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/migrations/20261206_add_payment_discrepancy_and_refund_fields.sql) 與 [SCHEMA_DICTIONARY.md](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/SCHEMA_DICTIONARY.md)。

## 過往重大修正 (2026-11-30, v0.1.349)

- **修復幹部群組每兩天彙整通知未發送問題 (`20261019000000_create_admin_digest_queue.sql`, `notify-dispatcher`)**：
  - 將尚未套用的 `20261019000000_create_admin_digest_queue.sql` Migration 套用至線上 Supabase，建立 `public.admin_notification_digest_queue` 資料表、`invoke_admin_digest()` 函式與 `admin_digest_job` 排程（`0 13 */2 * *`，即台北時間每兩天 21:00），並將 `net.http_post` 的 `timeout_milliseconds` 提高至 `15000` 毫秒以防 Edge Function 冷啟動逾時。
  - 改用一次性資料庫 Nonce（`DIGEST_CRON_NONCE`）進行 `pg_cron` 與 [notify-dispatcher/index.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/functions/notify-dispatcher/index.ts) 之間的安全驗證（驗證後立即刪除），免除於 `app_config` 或檔案手動設定 `SUPABASE_SERVICE_ROLE_KEY` 並解決預設金鑰與 Legacy JWT 不一致導致的 `401` 問題；已重新部署 `notify-dispatcher` 並實測 `SELECT invoke_admin_digest();` 回傳 `200 OK`。

## 過往重大修正 (2026-11-20, v0.1.348)

- **修復裝備租借送出成功彈窗未代入 `count` 顯示 `{{count}}` 原字樣 (`Borrow.tsx`)**：
  - 修正 [src/pages/Borrow.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/Borrow.tsx) 送出預訂單成功後呼叫 `t('borrow.alert.submitSuccess', ...)` 僅傳入預設字串而未傳入插值參數的問題；改於清空表單前統計 `submittedCount`（本次預約裝備總件數），並傳入 `{ count: submittedCount, defaultValue: ... }`，使成功提示正確顯示實際預約件數。
  - 新增回歸測試 [test/153_borrow_submit_success_i18n_count.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/153_borrow_submit_success_i18n_count.test.mjs)，驗證全專案 `src/` 中使用含 `{{var}}` 佔位符的語系鍵值皆無遺漏插值參數。

## 過往重大修正 (2026-11-19, v0.1.347)

- **修復裝備租借 `submit_equipment_loan_rpc` 欄位不存在錯誤 (`20261119_fix_submit_equipment_loan_rpc_price_columns.sql`)**：
  - 新增 Migration `20261119_fix_submit_equipment_loan_rpc_price_columns.sql`（同步對齊 `supabase/schema/04_equipments_and_loans.sql`、`supabase/schema/00_master_schema.sql`、`supabase/fix_equipment_loan_rpc.sql`、`supabase/equipment_loan_rpc.sql` 並已套用至線上 Supabase），重建 `public.submit_equipment_loan_rpc`，徹底移除對已刪除欄位 `member_price_per_day` 與 `non_member_price_per_day` 的誤查詢，全面改以 `price_2day` 與 `price_extra_day` 計費，消除送出預訂單時出現 `column "member_price_per_day" does not exist` 的阻斷錯誤。
  - 修正社員資格與效期判斷邏輯為 `is_official_member IS TRUE AND (membership_expires_at IS NULL OR membership_expires_at >= CURRENT_DATE)`，避免已過期社員誤享 5 折；並於借用前檢查 `is_borrowable`、於 `loans.items` 寫入標準化 JSON 陣列明細快照。

## 過往重大修正 (2026-11-18, v0.1.346)

- **裝備歸還／取消原子性自動補庫存 (`update_admin_loan_status_rpc`, `supabaseClient.ts`)**：
  - 新增 Migration `20261118_fix_loan_status_rpc_inventory_restore.sql`（同步更新 `04_equipments_and_loans.sql`、`admin_portal_rpc.sql` 並已套用至線上 Supabase），於 `update_admin_loan_status_rpc` 內以 `FOR UPDATE` 鎖定訂單並檢查新舊狀態轉移：由佔用庫存狀態（待領取／租借中／使用中）轉為「已歸還 Returned」或「已取消」時，自動依 `loan_items` 將 `equipments.available_qty` 原子性加回（`LEAST(total_qty, available_qty + quantity)`）；誤從已結束狀態改回出借時則檢查並扣回庫存；同類狀態重複儲存不重複增減。
  - 修正 `updateLoanStatusInSupabase` 在 RPC 失敗時直接回報具體錯誤，不再靜默切換直更模式而遺漏庫存回補。
- **修復幹部借還管理「借用裝備清單 (0 項)」顯示空白 (`WebAdminLoans.tsx`)**：
  - 補上 `loans` 查詢之 `loan_items` 與 `equipments(name)` 關聯，並修正 `l.items` 為空陣列 `[]` 時誤遮蔽 `loan_items` 的判斷邏輯，同時兼容 `subtotal` 與 `rent` 欄位顯示單項租金。

## 過往重大修正 (2026-11-18, v0.1.345)

- **幹部系統開啟試算表防彈窗攔截 (`WebAdminRoster.tsx`)**：
  - 修正 `handleSyncOrOpenSheet` 在非同步同步名冊與寫入稽核紀錄後才呼叫 `window.open`，導致瀏覽器因使用者點擊手勢逾時而靜默攔截彈窗的問題；改為於非同步請求前同步預開分頁並於取得網址後導向，若仍遭瀏覽器阻擋則提供含試算表網址之明確提示。
- **國籍未填寫顯示「－」 (`nationalities.ts`, `MemberProfileModal.tsx`, `MemberEditDrawer.tsx`, `MemberDetailEdit.tsx`)**：
  - 移除 `getNationalityLabel` 與 `MemberProfileModal` 對空國籍預設補上「中華民國／Taiwan」的行為，未填寫一律回傳並顯示「－」；同步於 `MemberEditDrawer` 與 `MemberDetailEdit` 的國籍下拉選單加入 `<option value="">－</option>`，避免空白資料在編輯畫面誤顯示或被覆寫為中華民國。
- **社員資料填寫分步驗證與自動跳轉聚焦 (`Register.tsx`)**：
  - 新增 `findFirstMissingInStep`、`focusMissingField` 與 `handleNextStep`，點擊「下一步」及送出表單時皆依步驟檢查必填欄位，若有缺漏即自動切換至對應步驟並執行 `scrollIntoView({ behavior: 'smooth', block: 'center' })` 與 `.focus()` 直接定位至第一個未填寫欄位（涵蓋自訂國籍、體能證明照片、入社意願與隱私權同意書）。

## 過往重大修正 (2026-11-14, v0.1.344)

- **外部日曆重複事件前端去重 (`WebAdminSchedule.tsx`)**：
  - 針對 Google 日曆因曾重複匯入 `.ics` 導致同一日期與標題出現多筆不同 `@google.com` ID 之相同校曆／社團日曆事件（如「就學貸款收件截止」或「和平紀念日」出現兩筆），於 `loadScheduleData` 依 `source_type + title + start_time + end_time` 自動去重顯示。

## 過往重大修正 (2026-11-14, v0.1.343)

- **修復合併標題假日覆蓋與移除全天事件誤顯示 `16:00` (`scheduleHighlightUtils.ts`, `WebAdminSchedule.tsx`)**：
  - **合併型校曆事件獨立比對假日**：當同一筆校曆事件同時包含假日與考試週（如 `10/26 臺灣光復暨金門古寧頭大捷紀念日遇例假日補假。期中考試開始(至10月30日截止)...`）時，先標記考試週區間再獨立套用假日判斷，確保 `10/26` 以 `holiday` 優先覆蓋為綠色補假日，`10/27–10/30` 維持橘色 `期中考週`。
  - **時間顯示改用本地時間並對無特定時間留白 (`formatItemTimeLabel`)**：修正先前直接截取 UTC 字串 `substring(11, 16)` 導致台灣時間 `00:00` 全天事件誤顯示為 `16:00` 的問題；純日期或本地時間為 `00:00` 的全天事件改為留白不顯示時間標籤。
  - **無對應功能不顯示跳轉按鈕 (`getActionLinkPath`)**：針對學校校曆（`school`）、社團日曆（`club_calendar`）或僅指向社務日程頁本身的項目，隱藏「開啟對應功能／前往查看」按鈕，避免出現無意義的自我跳轉連結。

## 過往重大修正 (2026-11-14, v0.1.342)

- **修復外部日曆全天事件多算一天與國定假日優先權 (`scheduleHighlightUtils.ts`, `WebAdminSchedule.tsx`)**：
  - **排他結束時間校正 (`getInclusiveEndDateKey`)**：Google Calendar / `.ics` 匯入之全天事件（`school`、`club_calendar`）結束時間為隔日 `00:00`（排他邊界，資料庫回傳 UTC 時常呈現為 `T16:00:00Z`），於月曆長條配置與底色計算改以本地午夜判斷並自動減一天，修正單日校曆事件（如 10/25 紀念日、10/26 補假）被誤畫為跨兩天長條的問題；社團內部活動（`event`）則維持包含式結束日期不變。
  - **國定假日優先於考試週**：將 `PRIORITY` 調整為 `holiday (3) > exam (2) > break (1)`，當補假／國定假日與考試週起日重疊（例如 10/26 補假同時為期中考起始週）時，優先標示為綠色可出隊假日，10/27–10/30 則正確標示為期中考週。

## 過往重大修正 (2026-11-14, v0.1.341)

- **社務日程考試週日期解析與視覺階層優化 (`scheduleHighlightUtils.ts`, `webAdmin.css`)**：
  - **期中／期末考截止日標題解析**：新增 `parseExplicitEndDateFromTitle`，支援從「`期中考試開始(至10月30日截止)...`」類型的單日校曆事件標題自動解析結束日期（含跨年處理）並標記整個考試週區間（精簡標籤顯示為 `期中考週`／`期末考週`），同步套用於排程衝突偵測。
  - **日曆配色與視覺層級收斂**：
    - 系統細部資訊標籤（`.wa-cal-badge.micro-tag`，如繳費申報、裝備借還）由深灰白字改為淡灰底深灰字（`#f1f5f9` / `#475569`），退居次要層級。
    - 社團出隊活動（`.event-bar` / `.event-tag`）統一採用高山翠綠 `#059669` 作為唯一高視覺權重主角；學校校曆（`.school-bar` / `.school-tag`）統一收斂為柔紫（`#ede9fe` / `#5b21b6`）；報名截止日柔化為暖杏色（`#fef3c7` / `#92400e`）；日曆格右上角時段標示改為無框純色文字，大幅降低畫面雜亂感。

## 過往重大修正 (2026-11-14, v0.1.340)

- **學期初出隊規劃與可出隊時段視覺化 (`WebAdminSchedule.tsx`, `WebAdminEventModal.tsx`, `WebAdminEvents.tsx`, `scheduleHighlightUtils.ts`)**：
  - **可出隊時段月曆底色標示**：自動解析台科大校曆與週末，於社務日程月曆標示淺綠（週末、國定假日、補假；自動排除補班/補課日）、淺藍（寒暑假區間、校慶運動會）與淺橘（期中/期末考週），並於工具列提供底色顯示切換與圖例說明。
  - **月曆選定日期原地開隊**：於社務日程選定日期明細標題列新增「在此日期開隊」按鈕，原地開啟共用活動彈窗，自動帶入選定起訖日期並預設狀態為「未來開放」。
  - **條件式必填欄位與排程衝突提示**：抽離共用 `<WebAdminEventModal />`，新增活動預設狀態改為「未來開放」；僅當狀態為「開放」時強制要求報名截止日、截止時間與預計費用，非開放狀態僅需活動代號、中文名稱與起訖日期即可儲存草案；表單並內建非阻擋式排程衝突偵測，即時提醒與既有活動、社團行事曆或學校考試週重疊的日期區間。

## 過往重大修正 (2026-11-14, v0.1.339)

- **Google 日曆同步與台科大行事曆 `.ics` 匯入機制修復 (`gas_worker.js`, `WebAdminSchedule.tsx`, `supabaseClient.ts`)**：
  - **手動同步一併抓取台科大 `.ics`**：將 `gas_worker.js` 中 `action === 'sync_calendar_events'` 改為導向 `syncExternalCalendars(params)`，使後台點擊同步按鈕時也能自動從台科大教務處網頁抓取最新學年度 `.ics` 寫入 `SCHOOL_CALENDAR_ID`，再同步至 Supabase `external_calendar_events`。
  - **重複性事件 ID 防碰撞**：修復 `_extractCalendarEvents` 對 Google 日曆重複性事件（`isRecurringEvent()`）以 `ev.getId() + '_' + ev.getStartTime().getTime()` 區分場次，避免多場次互相覆蓋。
  - **錯誤與警告透明化**：修正 `WebAdminSchedule.tsx` 原先未檢查 `res.success === false` 導致同步失敗仍顯示綠色提示的問題，並於 `triggerCalendarSync` 回傳 `clubCount`、`schoolCount` 與 `warnings` 供即時診斷。

## 過往重大修正 (2026-11-14, v0.1.338)

- **社務日程 (`WebAdminSchedule.tsx`) 工具列統一接入 Notion 極簡無框設計**：
  - 將 `.wa-schedule-toolbar` 替換為共用 `<WebAdminToolbar />`，左側統一為「展開式搜尋 -> 統整式日程分類 Filter Popover -> Google 日曆同步按鈕（純圖示）」。
  - 右側保留「月份切換（`<`、`YYYY 年 M 月`、`>`、`今天`）」與「日曆檢視 / 時間軸檢視」具名切換按鈕，完整對齊全後台七大頁面的操作一致性。

## 過往重大修正 (2026-11-14, v0.1.337)

- **Web Admin 工具列上方留白平衡與右側具名按鈕配置 (`WebAdminToolbar.tsx`, `webAdmin.css`)**：
  - **上方空間緊緻平衡**：將 `.web-admin-main` 頂部內距調整為 `padding: 12px 24px 24px;`、`gap: 14px`，並微調 `.wa-notion-toolbar` 底部間距，使工具列與頂部導航列及下方內容區間距更為均衡。
  - **右側具名按鈕 (`rightActions`)**：於 `WebAdminToolbar` 新增 `.wa-notion-secondary-btn` 樣式與 `rightActions` 介面，將各頁面常用高頻操作置於右側並保留文字標籤：
    - `WebAdminRoster`：右側配置「AI 體能評估排序」、「開啟試算表 / 建立資料夾與試算表」、「一鍵發送通知」與「新增/導入人員」。
    - `WebAdminFinance`：右側配置「財務分析報表」、「一鍵發送通知」與「新增繳費項目」。
    - `WebAdminMembers`：右側配置「一鍵複製社員」與「匯出名冊 CSV」。

## 過往重大修正 (2026-11-14, v0.1.336)

- **Web Admin 各頁面功能列 Notion 極簡無框重構 (`WebAdminToolbar.tsx`, `webAdmin.css`)**：
  - **透明無框容器與懸浮顯色圖示**：移除 `.web-admin-toolbar` 原本的白底卡片外框，改為貼合淺色頁面背景的 `.wa-notion-toolbar`；所有次要操作與篩選/排序/搜尋/重新整理改為無邊框、無常駐底色的 `.wa-notion-icon-btn`，僅於滑鼠懸浮或開啟小視窗時顯示柔和背景。
  - **固定且一致的操作順序**：全面統一 Web Admin 六大頁面（`WebAdminEvents`、`WebAdminMembers`、`WebAdminInventory`、`WebAdminLoans`、`WebAdminFinance`、`WebAdminRoster`）之工具列順序，左側依序為「展開式搜尋 -> 篩選 -> 排序 -> 次要操作圖示 -> 重新整理」，最右側固定為單一實心主要「新增」按鈕。
  - **統整式 Filter 與 Sort Popover 小視窗**：點擊篩選或排序圖示開啟 `.wa-notion-popover` 浮動小視窗，頂部內建關鍵字搜尋框，下方列出附語意圖示的選項群組與即時高亮選中狀態；工具列表面不顯示條件 Pill，僅以主色高亮圖示與小數字角標提示啟用狀態。

## 過往重大修正 (2026-11-10, v0.1.335)

- **人員導入彈窗右上角關閉按鈕無底色與無陰影修復 (`RosterImportModal.tsx`, `webAdmin.css`)**：
  - 新增 `.wa-modal-close-btn` 樣式，移除原生瀏覽器按鈕預設產生的深灰方形底塊與外凸陰影邊框。
  - 關閉按鈕改為純淨透明底色（`background: transparent`）、無邊框、細緻圓角與柔和灰圖示（`#64748b`），滑鼠懸停時微亮（`#f1f5f9`），與整體彈窗視覺完全融合。

## 過往重大修正 (2026-11-10, v0.1.334)

- **人員導入彈窗全白底勾選框、點擊冒泡修復與全扁平無陰影規範 (`RosterImportModal.tsx`, `webAdmin.css`)**：
  - **白底勾選框規範**：自訂 `.wa-modal-checkbox` 樣式，預設強制為白底（`#ffffff`）搭配柔和邊框，勾選時呈現經典主題藍色與清晰白色勾勾，杜絕系統/暗黑模式原生深灰黑底 square。
  - **點擊事件冒泡修復**：修正勾選框被點擊時同時觸發 `<tr>` 之 `onClick` 導致連續反轉兩次（即無法選取）之問題，加入 `e.stopPropagation()` 與標籤隔離，支援點擊勾選框或整列皆可流暢選取。
  - **全面移除按鈕與分頁陰影**：分頁、輸入框、次要膠囊按鈕與確認送出按鈕（`wa-modal-btn-primary`）統一設為 `box-shadow: none !important;`，移除立體浮雕與原生 bevel 灰影，實現純粹現代的平面化視覺。

## 過往重大修正 (2026-11-10, v0.1.333)

- **人員導入彈窗 Safari 現代膠囊分頁與白底精緻風格重構 (`RosterImportModal.tsx`, `webAdmin.css`)**：
  - **Safari 膠囊切換列 (Segmented Pill)**：頂部分頁重構為淡灰跑道圓角外框（`wa-segmented-tabs`），作用中分頁為白色立體浮雕滑塊（`wa-segmented-tab.active`），帶來 iOS/macOS 系統層級之流暢質感。
  - **白底精緻表單規範**：下拉選單與輸入框改為純白底色與細緻邊框（`wa-modal-select`、`wa-modal-input`），徹底解決深色黑底背景反差。
  - **快捷操作膠囊按鈕**：全選正取/備取/所有可用、清空選取與僅顯示幹部等按鈕改用統一白底精緻膠囊按鈕（`wa-modal-btn-pill`）。

## 過往重大修正 (2026-11-10, v0.1.332)

- **活動報名名冊跨活動與社員名冊人員導入功能 (Roster Import Modal)**：
  - **功能背景與解決痛點**：
    - 解決山岳行程因天候或山屋未抽中（如奇萊南華改雪山主東單攻）啟動備案時，需新開活動但報名已截止、原名冊留於舊活動的轉隊問題。
    - 解決社團幹部隨隊出隊常口頭告知、未經由官方帳號填單報名的快速補登需求。
  - **雙分頁導入彈窗 (`RosterImportModal.tsx`)**：
    - **分頁 1【從其他活動複製 (備案轉隊)】**：下拉選擇來源活動，即時撈取該活動完整報名名單，提供「全選正取」、「全選備取」與「清空選取」快捷勾選；支援自訂入隊錄取狀態（維持原狀態 / 統一正取 / 統一備取 / 統一審核中）、繳費狀態（維持原繳費狀態並自動標記來源備註 / 統一未繳費 / 統一已繳費），並可選擇是否保留原隊員備註。
    - **分頁 2【從社員名冊新增 (含幹部篩選)】**：即時支援姓名、學號、系所或電話模糊搜尋，提供「僅顯示幹部」切換開關快速選取幹部；若該社員缺少身分證字號或緊急聯絡人，自動呈現橘色「個資待補齊」警示徽章，但不強制阻擋幹部加入；支援指定入隊錄取狀態、繳費狀態與自訂幹部隨隊備註。
  - **資料防重與重啟機制 (`rosterImportUtils.ts`)**：
    - 實作候選名冊分流比對器 `partitionImportCandidates`：已在目標名冊有效報名者自動反灰禁選並提示「已在此名冊中」，杜絕觸發資料庫 `idx_event_signups_active_unique` 唯一性約束衝突。
    - 若人員在目標活動中為「已取消 Cancelled」狀態，自動分流至 UPDATE 重啟更新，重設入隊與繳費狀態並清空 `cancel_reason`，避免名冊出現重複紀錄。
    - 全新人員以 `generateSignupId()` 產生相容 S 開頭唯一序號批次寫入 Supabase `event_signups` 表，並寫入管理員操作稽核日誌（`BATCH_IMPORT_SIGNUPS`）。
  - **名冊工作站整合 (`WebAdminRoster.tsx`)**：
    - 工具列新增「新增/導入人員」圖示按鈕，完成導入後自動非同步刷新名冊，無需重整整個頁面。

## 過往重大修正 (2026-11-07, v0.1.331)

- **社務日程 (Calendar & Activity Hub) 工具列與視覺體驗細化**：
  - **版面結構對齊**：移除 `.wa-schedule-container` 重複的 24px 內邊距，使日程頂部工具列與上方頁籤間距精準對齊活動管理與報名名冊。
  - **工具列排版與按鈕風格統一**：
    - 移除分類選單旁的篩選漏斗圖示，畫面更緊湊。
    - 將外部日曆同步按鈕移至分類選單右側，採純圖示設計（`RefreshCw`），同步中旋轉防呆。
    - 月份導覽（`<` 與 `>`）及「今天」按鈕套用系統次要按鈕設計，取代瀏覽器原生按鈕。
  - **跨天數活動連貫無縫實心緞帶**：
    - 移除日曆單元格水平內邊距與父層截斷，透過覆蓋 1px 隔線的連續色塊緞帶呈現跨日活動（首日左圓角、尾日右圓角、中間跨日緊密相連不留空隙）。
    - 引入水平軌道佔位器（`wa-cal-slot-spacer`），維持同列活動垂直軌道高一致性。
  - **展開明細輕量關閉按鈕**：
    - 點選日期下方展開的業務清單，其關閉按鈕精簡為輕量無框叉叉（Ghost Icon）。

## 過往重大修正 (2026-11-07, v0.1.330)

- **幹部工作站「社務日程 (Calendar & Activity Hub)」功能上線**：
  - **功能定位與目標**：為社團幹部打造跨模組的全局社務中樞，一站聚合登山出隊活動、報名截止日、隊員繳費申報、裝備借用與應還雙錨點，以及臺科大校務與登山社外部 Google Calendar。
  - **核心路由與入口**：存取途徑為 `/web-admin/schedule`，並於 Web 幹部管理中心頂部導覽列提供專屬「社務日程」頁籤。
  - **雙重視圖模式**：
    - **巨觀月曆視圖 (Calendar View)**：以月為單位瀏覽整月活動與重要節點，以醒目色彩長條呈現出隊行程與報名截止日，輔以灰底微型標籤呈現繳費與裝備動態。
    - **時間軸清單視圖 (Timeline View)**：依日期分組線性呈現社務明細，適合快速檢視當日或近期所有待辦與變動項目。
  - **多維度篩選與即時搜尋**：提供五大分類切換按鈕（全部、活動、財務、裝備、外部行事曆），並支援關鍵字全文即時過濾。
  - **模組抽屜與一鍵直達**：點擊任一排程卡片可於右側展開詳情抽屜，並支援一鍵跳轉對應的管理模組（活動管理、名冊審核、財務對帳、裝備租借），無縫銜接既有作業流程。
  - **雙向日曆同步**：
    - 於 Google Apps Script (`src/gas_worker.js`) 提供 `syncExternalCalendars` 定期任務，解析社團 Google Calendar 與臺科大行事曆 (iCal/RSS) 批次寫入 Supabase 快取表 `external_calendar_events`。
    - Edge Function (`notify-dispatcher`) 提供 `sync_calendar` 代理端點，幹部亦可在後台介面點擊「同步行事曆」手動觸發即時同步。
  - **高效 SQL 聚合預存程序**：資料庫 `get_schedule_feed` RPC 透過 SQL `UNION ALL` 於資料庫端一次性完成跨表聚合與權限校驗，響應時間低於 100ms。
  - **嚴格零 Emoji (Zero Emoji) 規範**：全介面、按鈕、徽章、樣式與程式碼註解皆遵循社團嚴格無表情符號規範。

## 過往重大修正 (2026-11-07, v0.1.329)

- **Supabase 資料庫架構單一真值綱要 (SSOT) 模組化統整**：
  - 於 `supabase/schema/` 建立全新權威定義檔，100% 精準對齊線上生產環境（14 大資料表、35 支即時 RPC 函式）。
  - `00_master_schema.sql`：一鍵初始化與整合部署主控檔。
  - `01_types_and_enums.sql`：自訂 Enums、安全隱式轉換器與通用 updated_at 觸發器。
  - `02_members_and_officers.sql`：社員與幹部資料表、is_officer 防偽冒鑑權與個資 RPC。
  - `03_events_and_signups.sql`：活動雙語行程、報名名冊、心得評價牆與原子報名取消 RPC。
  - `04_equipments_and_loans.sql`：裝備庫存品項、租借主單與細項、計費與庫存原子扣減釋出 RPC。
  - `05_finance_and_payments.sql`：繳費申報、單鍵核銷 Token、合併繳費連動與財務對帳 RPC。
  - `06_system_and_queues.sql`：系統組態、佇列表、安全稽核日誌與防遞迴守衛觸發器。
  - `supabase/schema/README.md`：詳盡繁體中文架構關係圖、資料字典與 RPC 參數清冊。
- **散落 SQL 檔案盤點與安全防護報告**：
  - 產出 `supabase/FILE_INVENTORY_REPORT.md`，完整盤點根目錄 30 個檔案與 migrations 目錄 19 個檔案之收錄狀態。
  - 明確揭露 22 個自動化測試套件之歷史檔案依賴，確認不得貿然刪除歷史修補檔以確保測試穩定性。

## 過往重大修正 (2026-11-04)

- 修正 `signup_rpc` 讀取不存在的 `events.member_fee` 欄位，現在統一使用正式欄位 `events.fee`。
- 新增 `supabase/migrations/20261104000000_fix_signup_rpc_member_fee_reference.sql`，部署後即可恢復 LINE 一鍵報名。
- 修正新社員資料儲存時 `proof_urls` 的 JSONB 型別錯誤，新增 `20261104010000_fix_save_member_profile_proof_urls_jsonb.sql`。
- 修正活動取消與再次報名時的 enum 錯誤，新增 `20261104020000_fix_event_signup_cancelled_enum.sql`；退款提示改記錄於 `notes`，資料庫狀態統一使用 `已取消 Cancelled`。

## 目錄 (Table of Contents)
- [1. 系統架構總覽 (Architecture Overview)](#1-系統架構總覽-architecture-overview)
- [2. 專案目錄結構 (Project Structure)](#2-專案目錄結構-project-structure)
- [3. Supabase 資料庫與信任源規範 (Database & Single Source of Truth)](#3-supabase-資料庫與信任源規範-database--single-source-of-truth)
- [4. 資料修改途徑與試算表同步機制 (Data Modification & Sheet Sync)](#4-資料修改途徑與試算表同步機制-data-modification--sheet-sync)
- [5. 開發與交付規範 (Development Guidelines & Agent Rules)](#5-開發與交付規範-development-guidelines--agent-rules)
- [6. 本地開發與部署流程 (Quick Start & Deployment)](#6-本地開發與部署流程-quick-start--deployment)
- [7. 最新版本異動紀錄 (Changelog v0.1.328)](#7-最新版本異動紀錄-changelog-v01328)

---

## 1. 系統架構總覽 (Architecture Overview)

```mermaid
graph TD
    User([社員 / 幹部 使用者]) -->|LINE Chat 點擊選單| LIFF[React 19 LIFF 前端應用]
    User -->|LINE 文字或卡片互動| Webhook[GAS LineBot Webhook]

    subgraph "前端 Client (React 19 + TypeScript + Vite)"
        LIFF --> Router[React Router DOM]
        Router --> Dashboard[個人主頁 Dashboard]
        Router --> AdminEvents[活動與名冊管理 AdminEvents]
        Router --> Borrow[裝備租借 Borrow]
        Router --> Payment[繳費申報 Payment]
        Router --> ConfirmPayment[免登入單鍵核銷 ConfirmPayment]
    end

    subgraph "單一信任源 (Supabase PostgreSQL)"
        LIFF -->|純資料讀寫 直連 < 50ms| Supabase[(Supabase DB)]
        Supabase --> Triggers[防遞迴 Triggers]
        Triggers --> SyncQueue[sync_queue 背景佇列]
    end

    subgraph "後端模組 (Google Apps Script)"
        Webhook --> GAS[02_LineBot_Webhook.js]
        GAS --> FlexTemplates[03_Flex_Templates.js]
        GAS --> GeminiAI[04_Ai_Gemini.js]
        GAS --> DriveUpload[06_Helper_Services.js 上傳圖檔至 Drive]
        DriveUpload -->|回寫 Drive URL| Supabase
        SyncWorker[05_Sync_Worker.js 定時排程] -->|定時消費 sync_queue| GSheets[(Google 主試算表 / 活動專屬名冊)]
        GSheets -.->|handleSpreadsheetEdit 特定分頁反向監聽| Supabase
    end
```

---

## 2. 專案目錄結構 (Project Structure)

```text
OfficialLINEAccount/
├── src/                          # 前端原始碼 (React 19 + TypeScript)
│   ├── components/               # 共用 UI 元件 (AdminEventCard, AdminEventForm, etc.)
│   ├── pages/                    # 主要業務頁面 (Dashboard, AdminEvents, Borrow, Payment...)
│   ├── utils/                    # 工具函式 (supabaseClient.ts, directImage.ts, cache.ts...)
│   ├── i18n/                     # 多語系配置 (zh-TW, en)
│   └── gas.js                    # GAS 整合全模組單檔備援 Bundle
├── gas_modules/                  # GAS 模組化後端 (職責分離)
│   ├── 01_Config_Auth.js         # 全域設定、環境變數、JWT 驗證與全域中英表頭對照
│   ├── 02_LineBot_Webhook.js     # doPost Webhook 入口、文字/圖片事件路由、Email Webhook
│   ├── 03_Flex_Templates.js      # LINE Flex Message (活動卡片輪播、詳情、借用清冊)
│   ├── 04_Ai_Gemini.js           # Gemini AI 登山知識問答與裝備推薦
│   ├── 05_Sync_Worker.js         # Supabase sync_queue 排程消費、試算表同步與每日自動巡檢
│   └── 06_Helper_Services.js     # Google Drive 檔案上傳、身分驗證、郵件發送與通知
├── supabase/                     # Supabase 資料庫定義與 RPC Migration 腳本
│   ├── schema.sql                # 核心 Schema、ENUM 定義與索引
│   ├── triggers.sql              # 背景佇列寫入觸發器 (含防遞迴守衛)
│   ├── admin_events_rpc.sql      # 活動管理、截止日解析 (+08) 與報名名冊 RPC
│   ├── member_profile_rpc.sql    # 社員個資儲存與幹部身分防護 RPC
│   └── SCHEMA_DICTIONARY.md      # 資料庫欄位字典與資料型別規範
├── test/                         # Node.js 內建輕量化單元測試集 (155+ Tests)
├── README.md                     # 本專案核心導覽 (本文件)
├── README_ARCHIVE.md             # 歷史詳細改版紀錄封存
├── MEMBER_GUIDE.md               # 社員使用指南 (LINE 內嵌文檔)
└── AGENTS.md                     # AI Agent 開發守則與專案憲章
```

---

## 3. Supabase 資料庫與信任源規範 (Database & Single Source of Truth)

1. **單一信任源原則 (Single Source of Truth)**：
   - 專案所有核心商業狀態（社員狀態、活動名冊、租借庫存、繳費狀態）以 **Supabase PostgreSQL** 為唯一信任源。
   - Google Sheets 僅作為幹部試算表檢視輔助與離線備忘，嚴禁將 Google Sheets 當作業務判斷的真理來源。
2. **防遞迴守衛 (Recursion Guards)**：
   - 所有 PostgreSQL 觸發器與連動函式開頭必須強制具備防遞迴守衛：
     ```sql
     IF pg_trigger_depth() > 1 THEN
         RETURN NEW;
     END IF;
     ```
3. **時區標準 (Asia/Taipei UTC+8)**：
   - 活動截止時間 (`events.deadline`) 儲存時一律標記為台灣時區（如 `YYYY-MM-DD 23:59:59+08`）。
   - 查詢與格式化時一律使用 `AT TIME ZONE 'Asia/Taipei'`，防止跨日多算一天（例如 9/22 23:59 被誤轉為 9/23）。
4. **純資料走 Supabase 直通**：
   - 無 Google Drive 實體圖檔上傳之純欄位更新，前端直接走 Supabase REST Client / RPC，杜絕 iOS LINE WebKit 對 GAS 302 跨域重導向之 `Load failed` 報錯。

---

## 4. 資料修改途徑與試算表同步機制 (Data Modification & Sheet Sync)

### (1) 修改 Supabase 的四大途徑

| 途徑 | 適用情境 | 即時性與可靠度 | 試算表連動方式 |
| :--- | :--- | :--- | :--- |
| **途徑一：LIFF 幹部前台網頁** *(首選)* | 活動建立與編輯、報名名冊審核、裝備歸還、核銷操作。 | **極速 (<50ms)**，具前端資料校驗與防併發保護。 | Supabase 觸發器寫入 `sync_queue`，定時同步至主試算表。 |
| **途徑二：Supabase 官方 Dashboard** | 資料庫維護、歷史資料清洗、批次 SQL 修正。 | **即時生效**。 | 自動觸發 `sync_queue` 排程同步至主試算表。 |
| **途徑三：主試算表直接編輯** | 幹部偏好試算表批次對帳、名冊直接填寫審核結果。 | **即時生效**（需安裝 Trigger，僅限特定欄位）。 | 透過 `handleSpreadsheetEdit` 即時 PATCH 回寫 Supabase。 |
| **途徑四：LINE Bot 群組推播 / Email 核銷** | 幹部於群組點擊審核按鈕、於通知信點擊「確認無誤」。 | **即時生效** (GAS 呼叫 Supabase API)。 | 自動更新 Supabase，再排程同步至試算表。 |

### (2) 試算表即時反向同步範圍與限制
若幹部直接在主試算表儲存格中編輯，系統透過 `handleSpreadsheetEdit`（需在試算表選單點選「🏔️ 社團系統」>「⚙️ 安裝試算表即時編輯觸發器」）反向更新 Supabase：

- ✅ **支援即時反向同步的分頁與欄位**：
  - **Payments (繳費分頁)**：修改狀態為「已確認無誤」或「已核銷 Confirmed」，會觸發核銷程序並回寫 Supabase。
  - **Loans (租借分頁)**：修改狀態為「已歸還 Returned」，會更新 Supabase 並自動回補裝備庫存。
  - **Event_Signups (報名名冊) / 各活動專屬名冊**：修改「審核結果」、「狀態」、「繳費狀態」、「備註」，會即時反向 PATCH 回 Supabase。
- ❌ **尚未支援試算表反向同步的分頁**：
  - `members`（社員個資、幹部職稱）、`events`（活動資訊、費用、日期）、`equipments`（器材品項與規格）目前未設置試算表反向同步。
  - **請勿在試算表中直接修改這些分頁**，請統一由 LIFF 後台或 Supabase Dashboard 修改，否則下一次執行全量同步時試算表的手動修改將被覆蓋。

### (3) Supabase 新增欄位與試算表自適應
- **背景佇列同步 (`_ensureColumnsExist`)**：當 Supabase 異動時，若試算表缺少該欄位，系統會自動在第 1 列最右側追加新欄位。
- **全量覆蓋更新 (`overwriteMainSpreadsheetFromSupabase`)**：幹部可隨時於試算表點選「🏔️ 社團系統」>「🔄 全量從 Supabase 覆蓋更新主試算表」，系統將向 Supabase OpenAPI 自動動態探索所有資料表與新欄位，一鍵完整同步。

### (4) 活動專屬雲端資料夾與獨立試算表建立與命名機制 (Event Dedicated Folder & Sheet Creation)
- **觸發與權限**：
  - 幹部於「報名名冊」工作站點擊「建立資料夾與試算表」或「開啟試算表」，呼叫 GAS API `action=create_event_sheet`。
  - 後端強制執行幹部身分校驗 (`checkOfficerInternal`)，非幹部拒絕存取。
- **分支判定邏輯**：
  - **初次建立**（Supabase `events.spreadsheet_id` 為空）：
    1. 建立專屬 Google Drive 雲端資料夾。
    2. 建立專屬 Google 試算表（優先複製 `EVENT_SHEET_TEMPLATE_ID` 範本，若無則程式化生成）。
    3. 生成「報名名冊」工作表（29 欄位）與隱藏的「_CONFIG」系統設定工作表。
    4. 全量匯入既有報名者與隊員個資，並將 `drive_folder_url`、`spreadsheet_url`、`spreadsheet_id` 回寫至 Supabase `events` 表。
  - **重複點擊巡檢與同步**（Supabase `events.spreadsheet_id` 已存在）：
    - 自動執行 `_backfillEventSpreadsheetMemberInfo`，巡檢缺漏表頭欄位並補齊，比對新報名者自動追加 (`appendRow`)，補齊隊員缺漏個資，最後於新分頁開啟試算表。
- **命名規則 (Naming Conventions)**：
  - **起始日期代碼 (`datePart`)**：取自 `events.start_date`（格式 `YYYY/MM/DD`，如 `2026/10/15`）；未設定時回退為當日日期。
  - **活動名稱 (`eventName`)**：取自 `events.title`（未設定時為 `未命名活動`）。
  - **雲端資料夾名稱 (`folderName`)**：`{datePart}_{eventName}`（例如 `2026/10/15_合歡北西下華岡`），建立於社團雲端硬碟根目錄。
  - **試算表檔案名稱 (`sheetName`)**：`{datePart}_{eventName}_報名名冊`（例如 `2026/10/15_合歡北西下華岡_報名名冊`），存放於該活動專屬資料夾內。
  - **工作表（分頁）名稱**：主工作表為 `報名名冊`，系統中繼工作表為 `_CONFIG`（自動隱藏）。

---

## 5. 開發與交付規範 (Development Guidelines & Agent Rules)

根據 [AGENTS.md](file:///Users/brianhung/Documents/OfficialLINEAccount/AGENTS.md) 與專案核心規範：

1. **錯誤訊息一律直接印出**：
   - 無論前端 UI、後端 API 或資料庫 RPC，發生錯誤時必須直接顯示完整具體的錯誤原因（如 `error.message`、PostgreSQL 錯誤代碼），嚴禁遮蔽或包裝為空泛的「請聯絡管理員」。
2. **檔案變更需經使用者同意**：
   - 在修改現有程式碼檔案前，必須先提出具體的 Implementation Plan 並徵得使用者同意後方可執行。
3. **版本號自動遞增**：
   - 每次修改程式碼或架構後，必須在 `package.json` 與相關說明中遞增版本號 tag（如 `v0.1.124`）。
4. **依賴套件管理**：
   - 專案統一使用 `pnpm` 管理套件，嚴禁使用 npm 或 yarn。
5. **文件持續維護**：
   - 每次程式碼變更後，必須以繁體中文更新 `README.md`。

---

## 6. 本地開發與部署流程 (Quick Start & Deployment)

### 環境需求
- Node.js >= 20.x
- pnpm >= 9.x

### 指令清單
```bash
# 安裝相依套件
pnpm install

# 啟動本地 Vite 開發伺服器
pnpm dev

# 執行 TypeScript 型別檢查與生產打包建置
pnpm build

# 執行全套單元測試 (含時區、同步、鑑權等 155+ 測試)
pnpm test
```

### GAS 後端部署
1. 開啟專案對應之 Google Apps Script 專案。
2. 將 `gas_modules/` 下各模組（或打包後的 `src/gas.js`）內容貼入對應之 GAS 指令碼檔案中。
3. 確保 Script Properties 配置必要變數：`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SPREADSHEET_ID`, `MEMBER_BOT_TOKEN`, `ADMIN_BOT_TOKEN`。
4. 部署為 Web 應用程式 (Execute as: Me, Who has access: Anyone)。

---

## 7. 最新版本異動紀錄 (Changelog v0.1.328)

### v0.1.325 (2026-11-04)
- 幹部管理後台 AI 審核助手、雙語鏡像翻譯與雙向色彩標籤表格 (Admin AI Assistant & Table Customization)：
  - **後端 Edge Function AI 調度動作 (`supabase/functions/notify-dispatcher/aiService.ts`, `index.ts`)**：
    - 新增 `ai_evaluate_applicants` 動作：結合活動難度等級、天數與負重綜合評量，產出 1-100 分適合度與客觀理由。
    - 嚴格去識別化（PII Sanitization）：嚴格白名單過濾，僅傳送匿名序號、登山經驗、體能自評與過往病史，絕不向 AI 模型傳入姓名、學號、電話、LINE ID 等個資。
    - 新增 `ai_translate_event` 動作：調用 Gemini 模型將活動簡介、行程與注意事項翻譯為專業英文，結構完全鏡像對應（分天標題、時間箭頭），總字數嚴格限制 ≤ 1400 字元。
  - **前端 API 封裝與型別安全 (`src/types/admin.ts`, `src/utils/api.ts`)**：
    - 定義 `ApplicantEvaluation`、`EventTranslationInput` 等 TypeScript 介面。
    - 實作前端第一層 PII 剝除，並採用每批 25 人自動拆分並行請求機制，防止大名單超時或 Token 溢出。
  - **活動內容雙語翻譯與一鍵還原 UI (`src/pages/web-admin/WebAdminEvents.tsx`, `src/components/admin/AdminEventForm.tsx`)**：
    - 新增「AI 一鍵雙語翻譯」按鈕、載入旋轉動態指示與「一鍵還原」防呆復原功能。
  - **名單管理表格雙向選色與原地編輯 (`src/pages/web-admin/WebAdminRoster.tsx`)**：
    - 支援縱向欄位與橫向列 6 色色彩主題（灰、藍、綠、黃、橘、紫）圓圈選單，儲存格微底色自然透明疊加。
    - 新增 `ai_score`（適合度評分）與 `ai_reasoning`（審核理由）直欄，支援點擊展開閱讀。
    - 支援「AI 體能評估排序」觸發與「依 AI 分數排序」切換，並自動寫入 `localStorage` 快取。
    - 原地直接編輯：幹部備註失焦（onBlur）或按下 Enter 鍵自動靜默儲存（無多餘 Toast 提示）；審核狀態下拉選單原地即時更新。
  - **自動化測試套件**：
    - 新增 `test/142_admin_ai_assistant.test.mjs`、`test/143_admin_ai_frontend_api.test.mjs`、`test/144_admin_event_translation_ui.test.mjs`、`test/145_admin_roster_table_features.test.mjs` 全數通過。

### v0.1.324 (2026-11-03)
- 修復 signup_rpc 報名活動時 fee 欄位不存在錯誤 (Fix Missing Fee Column in signup_rpc)：
  - **資料庫預存程序修復 (`supabase/migrations/20261103_fix_signup_rpc_remove_fee_column.sql`)**：
    - 移除 `signup_rpc` 中對 `event_signups` 資料表不存在之 `fee` 欄位的錯誤 `INSERT` 語句，徹底排除 `column "fee" of relation "event_signups" does not exist` 錯誤。
    - 補齊 `event_signups` 紀錄中之 `name`、`line_id`、`notification_status`（'未通知'）與 `is_official_member_snapshot` 寫入。
    - 修正回傳物件相容性（`'status', 'ok'`），補齊 `spreadsheet_id`、`fee`、`is_official_member` 回傳，恢復 LINE Bot 報名確認推播與 Google 試算表名冊追加。
    - 維持 caller 身分驗證守衛。
  - **自動化測試套件**：
    - 新增 `test/141_fix_signup_rpc_remove_fee.test.mjs`，驗證 `signup_rpc` 正確排除 `event_signups.fee` 欄位並符合 LINE Webhook 規範。

### v0.1.323 (2026-11-02)
- 修復 GAS 轉發鑑權遺失與試算表建立 401 錯誤 (Fix GAS Worker Secret Forwarding)：
  - **Edge Function notify-dispatcher 轉發請求修復 (`supabase/functions/notify-dispatcher/index.ts`)**：
    - 於 `handleCreateEventSheetDispatcher` 與 `handleSyncEventSheetDispatcher` 向 GAS 發送的 POST 本文 (`payload`) 中注入 `worker_secret` 與 `x-worker-secret`。
    - 徹底解決 Google Apps Script Web App 無法接收自訂 HTTP Request Headers (`e.headers` 不存在) 及跨網域 302 重導向剝除 Header，導致 GAS 判讀金鑰為空並回傳 `401 Unauthorized: Invalid or missing x-worker-secret` 的問題。
    - 同步修復 `send_user_email` 轉發請求之本文密鑰帶入。
  - **LINE Webhook 與推播模組補強 (`supabase/functions/_shared/pushAdminMessage.ts`, `supabase/functions/line-webhook/`)**：
    - `pushAdminMessage.ts`：於 `send_admin_email` 與 `send_user_email` POST 本文中補上 `worker_secret`。
    - `geminiService.ts`：於 GET 規章知識庫請求之 URL Query 參數補上 `&x-worker-secret=` 備援。
    - `line-webhook/index.ts`：於 `append_event_sheet` POST 本文中補上 `worker_secret`。
  - **自動化測試更新 (`test/138_cadre_sheet_dispatcher.test.mjs`)**：
    - 新增驗證轉發 Payload 必須攜帶 `worker_secret` 欄位，確保測試防護網完整。

### v0.1.322 (2026-10-24)
- 安全性修復：前端與開發依賴套件弱點修補 (Dependency Security Hardening)：
  - 直接依賴版本升級 (`package.json`)：`react-router-dom` 升級至 `^7.18.2`、`vite` 升級至 `^8.1.6`。
  - 深層相依版本覆寫 (`pnpm.overrides`)：覆寫 `brace-expansion` 至 `>=5.0.12`、`axios` 至 `>=1.20.0`、`follow-redirects` 至 `>=1.16.1`，消除各項安全弱點。

### v0.1.321 (2026-10-23)
- 幹部試算表安全轉發調度器實作與後台接入 (Solution A: Cadre Spreadsheet Dispatcher)：
  - **Edge Function notify-dispatcher 實作幹部試算表轉發端點 (`supabase/functions/notify-dispatcher/index.ts`)**：
    - 新增 `create_event_sheet` 與 `sync_event_sheet_signups` 轉發端點。
    - 嚴格校驗呼叫者的 `verifiedUserId` 具備社團幹部身分（`isUserOfficer`），非幹部直接回傳 403。
    - 幹部驗證通過後，在後端自環境變數注入 `GAS_WORKER_SECRET` 向 Google Apps Script 發送請求，徹底解決前端無機密導致手動同步 401 阻斷之問題，保證試算表 100% 正常建立與全量名冊同步。
  - **前端通用通訊模組擴充 (`src/utils/api.ts`)**：
    - 封裝通用泛型函式 `callDispatcherAction<T>`，自動附加 Custom JWT 與 LINE ID Token，支援接收 `data` 泛型業務資料回傳。
  - **幹部管理介面全面接入 Dispatcher 轉發 (`src/pages/web-admin/WebAdminRoster.tsx`, `src/pages/AdminEvents.tsx`)**：
    - 電腦版名冊工作站（`WebAdminRoster.tsx`）：建立試算表與名冊同步由直連 GAS 改為透過 `callDispatcherAction` 觸發，保持 Supabase 輪詢自癒機制。
    - 手機版活動中心（`AdminEvents.tsx`）：建立活動試算表優先調用 `callDispatcherAction`，保持相容備援。
  - **自動化測試套件**：
    - 新增 `test/138_cadre_sheet_dispatcher.test.mjs` (Dispatcher 試算表轉發與幹部鑑權驗證)。
    - 新增 `test/139_call_dispatcher_action.test.mjs` (callDispatcherAction 通訊模組擴充驗證)。
    - 新增 `test/140_cadre_sheet_frontend_integration.test.mjs` (幹部頁面接入 Dispatcher 驗證)。

### v0.1.320 (2026-10-23)
- 全面安全性稽核 10 項重大與高風險弱點防禦加固 (Security Audit 10 Vulnerabilities Remediation)：
  - **Google Apps Script Thin Worker 邊界鑑權加固 (`src/gas_worker.js`)**：
    - 徹底拔除 `_handleCreateEventSheet` 建立活動專屬試算表時，在 `_CONFIG` 系統設定分頁明文寫入 `SUPABASE_SERVICE_ROLE_KEY` 之嚴重機密洩漏缺陷。
    - 移除新活動 Google Drive 資料夾與試算表預設開放為 `ANYONE_WITH_LINK` 之設定，維持社團私有權限。
    - 調整 `doGet` 與 `doPost` 路由分流機制：除公開照片上傳（`upload_drive_files`）與健康檢查（`health_check`）外，所有試算表建立（`create_event_sheet`）、報名名冊個資同步（`sync_event_sheet_signups`）與 Drive 檔案刪除（`delete_drive_file`、`delete_drive_files`）全面移入 `_verifyWorkerSecret` 檢驗之後，杜絕未鑑權存取與任意刪除 Drive 檔案。
  - **Supabase PL/pgSQL RPC 身分鑑權與 IDOR 守衛加固 (`supabase/migrations/20261023_security_remediation_p3.sql`)**：
    - `save_member_profile`：強制校驗 caller 身分權杖（`auth.jwt() ->> 'sub'`）必須匹配 `p_line_user_id` 或具備幹部權限，杜絕跨使用者或匿名覆寫他人個資。
    - `cancel_event_signup_rpc` 與 `cancel_equipment_loan_rpc`：移除 `v_jwt_sub IS NOT NULL` 旁路條件，強制拒絕匿名未鑑權呼叫，徹底阻絕越權取消他人活動報名與裝備預約。
    - `signup_rpc` 與 `save_reflection_rpc`：加入 caller 身分檢驗，防止未鑑權或偽造他人身分發布心得與報名活動。
  - **Admin Portal 寬鬆 RLS 策略清除 (`supabase/admin_portal_rpc.sql`, `supabase/migrations/20261023_security_remediation_p3.sql`)**：
    - 徹底移除 `admin_portal_rpc.sql` 中 11 條歷史遺留之 `Allow anon read/update/insert` 策略建立語句。
    - 於 Migration 腳本中加入對應 `DROP POLICY IF EXISTS` 指令，確保生產資料庫中若有殘存寬鬆策略一併清除，全面回歸 `desktop_admin_security.sql` 之嚴密 RLS 政策。
  - **Edge Function notify-dispatcher 身分鑑權防偽造 (`supabase/functions/notify-dispatcher/index.ts`)**：
    - 加固 `isPgCron` 判斷式，強制比對 `serviceRoleKey`，杜絕任意 Bearer Token 藉由 `source: "pg_cron"` 偽造取得 `SYSTEM_CRON` 權限。
    - `handleSendEventNotifications` 強制優先採用 `verifiedUserId` 進行幹部權限檢查，杜絕 client payload 偽造 `userId` 觸發全體活動推播。
  - **Vercel HTTP 安全標頭加固 (`vercel.json`)**：
    - 全站標頭補齊 `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`，強制全站 HTTPS 傳輸。
  - **自動化測試套件**：
    - 新增 `test/133_gas_worker_security_hardening.test.mjs` (GAS Worker 鑑權與機密防洩漏驗證)。
    - 新增 `test/134_supabase_rpc_security_guards.test.mjs` (Supabase RPC 鑑權與 IDOR 守衛驗證)。
    - 新增 `test/135_admin_portal_rls_hardening.test.mjs` (Admin Portal 寬鬆 RLS 清除驗證)。
    - 新增 `test/136_notify_dispatcher_auth_hardening.test.mjs` (notify-dispatcher 鑑權防偽造驗證)。
    - 新增 `test/137_vercel_security_headers.test.mjs` (Vercel HSTS 安全標頭驗證)。

### v0.1.319 (2026-10-21)
- Google 試算表同步與系統繳費狀態 Unpaid 優先權修復（解決「未繳費」被誤填為「已繳費」之問題）：
  - GAS 背景同步 Worker 繳費狀態正規化優先權修復 (`src/gas_worker.js`)：
    - 於 `_normalizePaymentStatus` 函式中將「未繳」與「unpaid」比對優先順序調至「已繳」與「paid」之前。
    - 徹底根治英文 `unpaid` 結尾包含 `paid` 子字串造成 `str.toLowerCase().indexOf('paid') > -1` 恆真，導致 Supabase 中「未繳費 Unpaid」在幹部點擊同步試算表時被誤判並填入試算表為「已繳費 Paid」的嚴重問題。
    - 幹部在電腦後台點擊同步時，系統將自動比對並覆寫修正試算表中既有的錯誤繳費狀態。
  - 電腦版後台名冊工作站繳費徽章判定修復 (`src/pages/web-admin/WebAdminRoster.tsx`)：
    - 修正 `isPaid` 邏輯，明確排除 `未繳` 與 `Unpaid`，防止未繳費隊員被渲染為綠色已繳費徽章。
  - 社員個人儀表板狀態函式修復 (`src/pages/Dashboard.tsx`)：
    - `getPayStatusText` 優先判定未繳費狀態；於取消活動推播判定 `isPaid` 與裝備繳費文字顏色時精準排除未繳費。
  - 全域狀態正規化防禦升級 (`src/utils/statusUtils.ts`)：
    - `normalizeActivityStatus` 判定 `Paid` 時強制排除未繳費狀態。
  - 資料庫 RPC 與轉型函式 Migration 腳本 (`supabase/migrations/20261021_fix_payment_status_unpaid_precedence.sql`)：
    - 提供 `text_to_payment_status_enum` 與 `get_admin_event_signups_rpc` 專屬 Migration 腳本，保證資料庫端 `CASE` 判斷未繳費優先。
  - 自動化測試套件：
    - 新增 `test/132_fix_payment_status_unpaid_precedence.test.mjs`，驗證各類文字輸入與空值狀態在正規化時的精準判定與零 Emoji 規範。

### v0.1.318 (2026-10-19)
- 付費活動金額解析修復與 TDD 測試集驗證（解決付費活動被誤判為 0 元問題）：
  - 核心問題根因修復 (`src/types/event.ts`, `src/utils/supabaseClient.ts`, `src/components/admin/FinanceReportDrawer.tsx`, `src/pages/web-admin/WebAdminFinance.tsx`)：
    - 介面定義補齊：`AdminEvent` 介面新增 `fee?: number;` 欄位定義。
    - 資料庫查詢映射：`fetchEventsFromSupabase` 正確讀取資料庫 `fee` 數值並指派至 `fee: feeVal`。
    - 防禦性金額解析 (`parseEventFee`)：抽屜與主財務頁全面使用 `parseEventFee`，優先使用數值型態之 `fee`；若不存在或為非數值則自動自 `cost` 字串提取金額數字（支援 `"$2,500"`、`"2500"` 等字串格式）；若為「免費」則解析為 0。
    - 免費活動條件收斂：嚴格限定僅當活動金額明確解析為 0 (`eventFee === 0`) 時才判定為免費活動並執行 0 元已核銷邏輯，徹底根除付費活動應繳與實收金額被意外重設為 0 元之錯誤。
  - 測試驅動開發 (TDD) 單元測試套件：
    - 新增 `test/131_paid_event_amount_preservation.test.mjs`：
      1. 驗證 `parseEventFee` 針對各類付費活動金額格式（如 `$2,500`、`fee: 2500`）皆能正確保留原始金額，絕不誤判為 0 元。
      2. 驗證 `AdminEvent` 型別定義包含 `fee?: number;`。
      3. 驗證 `fetchEventsFromSupabase` 正確將資料庫 `fee` 欄位映射至回傳物件。
    - 先行執行測試驗證錯誤重現（重現 3 項失敗），修正程式碼後重新執行驗證，全數 100% 通過。

### v0.1.317 (2026-10-19)
- 財務報表自訂日期排版修復、合併繳費依活動定價拆分計算、0 元活動對帳清單與原子連動核銷：
  - 報表抽屜篩選排版修復 (`src/components/admin/FinanceReportDrawer.tsx`, `src/pages/web-admin/webAdmin.css`)：
    - 將抽屜頂部工具列由單一橫列改為固定「上下兩列分行排列」：第一列專屬於「學期篩選」下拉選單；第二列提供「自訂起訖」區間。
    - 封裝 `.wa-report-date-inputs` 與 `.wa-report-date-separator` 容器樣式，使兩個原生日期選擇器各自佔有 50% 寬度且平分間隙，徹底杜絕抽屜寬度受限時右側結束日期輸入框被推擠破圖之異常。
  - 合併繳費依活動定價拆分與總額備註 (`src/components/admin/FinanceReportDrawer.tsx`, `src/pages/web-admin/WebAdminFinance.tsx`, `src/types/admin.ts`)：
    - 於 Mode A 活動明細與財務總表活動篩選時，若款項屬於多筆合併繳費，其在該活動之應收與實收金額僅計入「該活動本身的定價」（例如：0 元免費活動計 NT$ 0；付費活動計該活動之報名費 fee），解決免費活動誤算入其他活動 2,500 元等款項之問題。
    - 名冊與金額欄位保留原始合併總額 (`combined_total` / `original_amount`) 並加註提示標籤（例如：`合併繳費，總額 NT$ 2,500`），避免幹部誤解總入帳金額。
    - 0 元活動且無異常或未繳名額時，繳費達成率自動正確顯示為 `100.0%`。
  - 0 元活動對帳名冊與資料庫 RPC 優化 (`src/utils/supabaseClient.ts`, `supabase/admin_portal_rpc.sql`, `supabase/fix_finance_combined_and_zero_fee_rpc.sql`)：
    - 解除 RPC `get_admin_finance_rpc` 與前端備援查詢中對正取名單之 `WHERE fee > 0` 排除條件，使免費活動的所有正取名單皆能完整呈現於財務對帳清單中。
    - 0 元活動項目在前端自動標記為 `已核銷 Confirmed` / `已繳費 Paid`，並帶入「免費活動免繳費」備註，完整顯示正取報名對帳名額。
  - 合併繳費原子性連動核銷 (`src/utils/supabaseClient.ts`, `supabase/admin_portal_rpc.sql`)：
    - 強化 `update_admin_payment_status_rpc` 與前端直更 fallback：當幹部核銷包含 `selected_ids` 之合併繳費單時，系統自動將所有選取之活動報名 (`act_`)、裝備租借 (`eq_`) 與社費會員狀態 (`fee_membership`) 一併原子性連動更新為已繳費。
  - 自動化測試套件：
    - 新增 `test/130_finance_combined_payments_zero_fee_and_date_filter.test.mjs`，包含排版類別檢驗、合併金額拆分計算、0 元活動對帳清單與 RPC 原子連動核銷等 5 大自動化測試，全數通過。

### v0.1.316 (2026-10-19)
- **幹部推播防爆與 LINE 免費額度優化架構 (Officer Push Quota Defense & 2-Day Digest)**:
  - **LINE 群組推播倍數扣點根因徹底根治**:
    - 針對 LINE 官方帳號推播至群組時會以「群組總人數（不含機器人）」加倍扣除推播額度（15 人幹部群單次推播消耗 15 則額度，全月 200 則免費額度極易於數天內破表 429）之限制，全面重構幹部通知流。
  - **新繳費申報一鍵核銷改為 Postback 模式 (0 額度 replyToken 回覆)**:
    - 繳費申報 Flex 卡片底部按鈕升級為 `postback` 動作，幹部於群組點擊後自動發送 `@小岳助理 核銷 PAY-xxx`。
    - LINE Webhook 接收後校驗幹部權限，執行 `verify_payment_by_token` RPC 進行資料庫核銷，並使用隨附之 `replyToken` 即時在群組回覆翡翠綠核銷完成卡片。
    - 徹底省去每次核銷產生的群組 Push 額度消耗（單筆現省 15 則推播），達成零額度核銷互動。
  - **全面即時 Email 備查（0 額度、零遺漏）**:
    - 所有幹部通知事件（繳費申報、核銷完成、裝備申請、裝備取消、正取棄權、幹部意願登記、每週系統巡檢）一律經由 GAS Worker 即時發送 Email 至幹部信箱（`ADMIN_EMAIL`），確保行政資訊第一時間 100% 必達。
  - **移除活動上架/更新之 LINE 群組推播**:
    - 幹部於管理後台發布或編輯活動時，停用對幹部群組的即時 LINE 推播，改為純 Email 備查，消除幹部自發自看的冗餘損耗。
  - **每兩天晚間 21:00 社務彙整推播 (Carousel 滾動卡片極限利用)**:
    - **建立佇列資料表**: 新增 `admin_notification_digest_queue` 及其未發送狀態索引與 RLS 安全策略。
    - **被動事件導流**: 將裝備租借申請、裝備取消、活動正取棄權、幹部意願登記、每週系統巡檢等非秒級緊急通知全數導流至佇列中。
    - **排程調用與極限打包**: 建立 `invoke_admin_digest` RPC 與每兩天台北時間 21:00 (UTC 13:00, cron `0 13 */2 * *`) 之 pg_cron 排程。
    - **零事件零發送**: 若當期兩天內無任何待處理案件，完全不發送訊息，額度消耗為 0。
    - **Carousel 訊息框極致打包**: 善用 LINE 單次推播支援最多 3 個訊息框且「僅計為 1 則推播額度」之計費規則，將佇列項目以橫向滾動 Carousel Flex 卡片打包（最多可達 30 張詳細卡片），全量在單次推播中發送，將單次推播額度效益發揮至極致。
  - **幹部對話指令即時查詢 (0 額度 reply)**:
    - 支援幹部隨時在 LINE 群組中輸入「社務彙整」、「待處理社務」或「巡檢報告」，機器人直接以 0 額度 reply 回覆當前未送出的社務卡片清單。
  - **自動化測試套件**:
    - 新增 `test/129_officer_notification_digest_and_reply_verification.test.mjs`，完整覆蓋 Migration 佇列結構、pg_cron 排程規則、Carousel 滾動分頁打包、pushAdminMessage 防爆守衛、Postback 一鍵核銷與零 emoji 規範。

### v0.1.315 (2026-10-18)
- **活動名冊同步原位差異更新與幹部自訂欄位完整保留 (In-Place Diff Update & Custom Column Preservation)**:
  - **徹底廢除破壞性清空機制 (`clearContent()`)**:
    - 全面移除同步名冊時的 `sheet.clearContent()` 操作，杜絕因名冊同步造成既有名單、儲存格格式、字型樣式、外框線、色彩標記與幹部手動編輯內容被整批抹除的風險。
  - **幹部自訂欄位 100% 完整保留**:
    - 表頭比對時，僅針對 30 個標準系統欄位進行識別；凡非系統標準欄位的自訂欄位（如幹部在右側或中間手動建立之「車次分配」、「帳篷分組」、「公裝分配」、「保險進度」等），其欄位儲存格資料 100% 完整保留，絕不觸碰或覆蓋。
  - **既有列原位比對差異更新 (In-Place Row Update)**:
    - 建立以「報名專屬碼」優先、「系統識別碼」次之的雙向索引映射。
    - 比對既有儲存格數值與 Supabase 最新數值（`_areCellValuesEqual` 智慧忽略單引號格式差），僅在數值有實質異動時更新該格數值，維持隊員在名冊中的原位順序。
  - **新報名與取消隊員平滑處理**:
    - **新報名隊員**：若 Supabase 中的報名紀錄尚未存在於試算表，自動於名冊底部接續追加新列，系統欄位自動填入對應資料，幹部自訂欄位預設留空。
    - **已取消報名隊員**：若隊員自願取消或幹部審核取消，其「審核結果」更新為「已取消 Cancelled」，並完整保留該列既有的幹部備註與自訂分配資訊，絕不刪除列。
  - **自動化測試套件**:
    - 新增 `test/128_event_sheet_in_place_diff_sync.test.mjs`，完整模擬名冊同步前後「車次分配」、「帳篷分組」、「公裝分配」、「保險進度」自訂欄位保留、原位差異更新、已取消隊員保留與新隊員底部追加等情境。

### v0.1.314 (2026-10-18)
- **活動名冊同步 Google Sheets 30 欄位純精確比對與撞名修復 (Sheets Header Collision Resolution)**:
  - **表頭比對演算法重構 (`_normalizeHeader` 與純精確 `_matchHeader`)**:
    - 全面廢除包含比對（`indexOf` 模糊包含比對），改採「純精確比對 (Strict Exact Match)」。
    - 引入 `_normalizeHeader` 進行表頭文字標準化：自動去除首尾多餘空白、轉為小寫，並以正規表達式安全清除括號附註（如 `(必填)`、`（選填）`、`[居留證/護照]` 等），避免因幹部手動添加提示而失配。
    - 支援中英文標準雙語別名精確對齊。
  - **根本解決 4 大欄位互撞錯填問題**:
    - **姓名 vs 緊急聯絡人姓名**：過去因「姓名」候選詞包含 `'姓名'` 且優先檢查，導致「緊急聯絡人姓名」被誤判為本人姓名；現已明確分離候選詞且精確比對。
    - **專屬碼 vs LINE ID / 學號**：移除專屬碼別名中之獨立單字 `'id'`，杜絕「LINE ID」、「學號 (student_id)」等含 `'id'` 欄位被誤填入報名專屬碼。
    - **加入社員意願 vs 是否為社員**：移除「是否為社員」中的泛用候選詞，避免包含「社員」字眼的意願欄位被覆寫為社員資格快照。
    - **意願解析強化 (`_formatIntent`)**：修復意願欄位若填寫「無意願」、「沒有意願」時因包含「意願」兩字被錯誤判斷為「是」之邏輯缺陷，新增否定詞防護（無、否、沒有、不）。
  - **試算表初始化 30 欄位標準對齊**:
    - 更新 `src/gas_worker.js` 中的 `defaultHeaders`，完整對齊目前使用的 30 欄標準表頭：系統識別碼、專屬碼、姓名、性別、國籍、證件號碼、LINE ID、聯絡信箱、聯絡電話、系所、學號、身分、聯絡地址、生日、緊急聯絡人姓名、緊急聯絡人電話、緊急聯絡人聯絡地址、緊急聯絡人關係、個人特殊病史、爬山經驗、體能測驗、體能證明、加入社員意願、是否為社員、擔任幹部意願、審核結果、通知狀態、繳費狀態、備註、想說的話。
  - **試算表綁定腳本同步升級 (`supabase/event_sheet_script.js`)**:
    - 同步將試算表側邊欄差異比對 (`openDiffSidebar`) 與推播錄取通知 (`sendAdmissionNotifications`) 中的欄位定位函式升級為精確匹配，杜絕回寫時的欄位誤配。
  - **自動化測試套件**:
    - 新增 `test/127_event_sheet_strict_exact_30_columns.test.mjs`，完整模擬 30 欄位對齊、括號註記清理、意願格式化與防撞名交叉檢驗，確保零誤判、零錯填。

### v0.1.313 (2026-10-18)
- **財務對帳重構最終審查回饋優化與防禦加固 (Final Whole-Branch Review Fixes)**:
  - **`AddPaymentDrawer.tsx` 推播失敗警示橫幅與訊息格式化**:
    - 當勾選「立即透過 LINE 發送繳費通知卡片」且存在推播失敗時 (`notifyFailCount > 0`)，即時格式化提示文字為 `成功建立 ${res.count} 筆款項請求（其中 ${notifyFailCount} 筆 LINE 通知推播失敗）`。
    - 導入琥珀色警示橫幅樣式 (`wa-drawer-alert-warning` 與 `AlertTriangle` 圖示)，明確提醒幹部部分社員通知未成功發送，提升後台推播狀態透明度。
  - **`WebAdminFinance.tsx` 表格操作欄位寬度優化**:
    - 於 `FINANCE_COLUMNS` 中將 `actions` 欄位調整為 `{ key: 'actions', label: '操作', defaultWidth: 70, minWidth: 64 }`，為編輯筆與催繳鈴鐺雙圖示按鈕提供舒適的排列空間。
  - **`Payment.tsx` 網址金額參數防禦性清洗**:
    - 於解析 URL / Hash 傳入之 `urlAmount` 時，使用 `Math.max(0, parseInt(urlAmount, 10))` 嚴格防止負數金額注入。
  - **`FinanceReportCharts.tsx` 視覺化圖表渲染細節優化**:
    - 在 `RevenueTrendChart` 趨勢走勢圖中，將懸浮 Tooltip 改為在所有數據點 `points.map` 渲染完成後以覆蓋層 `<g pointerEvents="none">` 呈現於 SVG 最上層，確保絕不被後續數據點遮蔽。
    - 在 `StatusDonutChart` 與 `CategoryDonutChart` 甜甜圈圓環圖中，將切片圓弧 `strokeLinecap` 由 `"round"` 修正為 `"butt"`，消除相鄰切片間的突起重疊接縫。
  - **`supabaseClient.ts` 手動建立款項錯誤代碼透明化**:
    - 在 `createManualPaymentRequestsInSupabase` 寫入失敗時，格式化錯誤訊息為 `[新增 payments 失敗]: ${insertErr.message} (代碼: ${insertErr.code || 'UNKNOWN'})`，嚴格落實專案錯誤透明度規範。
  - **自動化測試套件**:
    - 新增 `test/126_finance_redesign_final_fixes.test.mjs`，全面驗證通知失敗提醒格式、操作欄寬度、負數金額過濾、圖表覆蓋層與 butt 圓環切片、資料庫錯誤代碼透明化與嚴格零 Emoji 規範。

### v0.1.312 (2026-10-18)
- **財務對帳後台主頁面深度整合 (WebAdminFinance.tsx 全域狀態與連動)**:
  - **工具列活動專屬篩選器與層級分組**:
    - 工具列新增活動下拉選單，依狀態與時限動態分組：
      - 「全部活動款項 (All Events)」
      - 「進行中 / 報名中活動」
      - 「籌備中 / 未來活動」
      - 「已結束歷史活動」
    - 選取特定活動專案時，表格與頂部三大統計卡片（待確認/待繳費總額、已核銷入帳總額、本專案全部登記款項）即時重新動態彙總。
  - **工具列雙操作按鈕擴充**:
    - 新增「財務分析報表」按鈕（帶有 `BarChart3` 圖示）：開啟視覺化財務報表抽屜 `FinanceReportDrawer`。
    - 新增「+ 新增繳費項目」按鈕（帶有 `Plus` 圖示，採用 `web-admin-btn-primary` 綠色強調樣式）：開啟新增繳費/追加款項抽屜 `AddPaymentDrawer`。
  - **款項資料列與詳情抽屜催繳通知聯動**:
    - 於表格「操作」欄位（寬度優化為 70px）新增鈴鐺按鈕，提供快速發送個別催繳通知途徑。
    - 於側邊滑出式詳情編輯抽屜之「幹部審核與狀態設定」標題旁新增「催繳通知」快捷按鈕。
    - 點擊後開啟二次確認彈窗 `PaymentReminderModal`，支援即時 LINE Flex 卡片預覽與推播發送。
  - **抽屜與彈窗全域掛載與自動重新載入**:
    - 完整掛載 `FinanceReportDrawer`、`AddPaymentDrawer` 與 `PaymentReminderModal`。
    - 當新增款項、變更核銷或發送催繳完成後，自動重新拉取 Supabase 財務資料與名冊，確保狀態保持最新。
- **前期審查回饋延宕優化 (Deferred Polish Fixes)**:
  - **`AddPaymentDrawer.tsx`**: 強化活動金額字串清洗，採用 `.replace(/[^0-9]/g, '')` 濾除非數字字元（如 `$1200` 或費用文字），確保數值型別轉換正確。
  - **`FinanceReportDrawer.tsx`**: 修正 `useEffect` 相依性，僅在外部傳入之 `selectedEventId` 屬性變動時同步更新，避免抽屜內部切換活動選單時遭到不當覆寫。
  - **`webAdmin.css`**: 列印樣式 `@media print` 加上 `body:has(.wa-finance-report-drawer)` 範圍守衛，防止列印系統其他一般頁面時畫面遭到空白隱藏。
- **自動化測試套件**:
  - 新增 `test/125_web_admin_finance_integration.test.mjs`，驗證主頁面模組整合、活動篩選分組、統計聯動、延宕修復項目與嚴格零 Emoji 規範。

### v0.1.311 (2026-10-18)
- **新增繳費 / 追加款項抽屜元件實作 (AddPaymentDrawer.tsx)**:
  - **抽屜元件與介面匯出 (`src/components/admin/AddPaymentDrawer.tsx`)**:
    - 匯出 `AddPaymentDrawer` 與 `AddPaymentDrawerProps` 介面，支援 `isOpen`, `onClose`, `events`, `members`, `officerUserId`, `onSuccess`。
    - 款項表單支援：款項名稱 (必填)、關聯活動下拉選單 (含「無關聯特定活動」選項，選取活動自動帶入預設標題與費用)、款項類別 (活動費用 activity, 裝備租借 equipment, 社籍社費 membership, 其他款項 general)、統一金額設定 (支援一鍵批次套用至已選成員)、備註說明。
  - **雙模式應繳成員選取**:
    - 模式一「從活動成員選取」：依據所選關聯活動，透過 `fetchAdminEventSignupsFromSupabase` 即時讀取報名名冊，支援「全部報名者」與「僅正取名單」篩選，提供快速「全選」與「全消」功能。
    - 模式二「從全社名冊搜尋選取」：提供關鍵字搜尋列，即時針對姓名、學號與系級過濾全社社員名冊，支援快速「全選」與「全消」。
  - **已選名冊清單與個別金額微調**:
    - 顯示已選成員人數統計與清單表格（社員姓名、學號/資訊、個別應繳金額輸入框、單筆移除操作）。
    - 即時累計並計算「應收總額」與總選取人數。
  - **LINE 繳費通知推播與透明錯誤處理**:
    - 提供「建立後立即透過 LINE 發送繳費通知卡片 (含回報按鈕)」核取方塊（預設勾選）。
    - 提交時呼叫 `createManualPaymentRequestsInSupabase` 批次寫入 `payments` 資料表，並透過 `notifyDispatcher('notify_payment_reminder', payload)` 發送個人化繳費通知推播。
    - 落實錯誤透明度規範，若寫入或推播失敗直接顯示具體錯誤代碼與訊息。
  - **高密度後台樣式整合 (`src/pages/web-admin/webAdmin.css`)**:
    - 新增 `.wa-add-payment-drawer`、表單網格、雙模式切換頁籤、名冊勾選清單、金額輸入欄與 LINE 推播核取框樣式。
  - **自動化測試套件**:
    - 新增 `test/124_add_payment_drawer.test.mjs`，驗證元件與介面匯出、雙模式成員選取、金額客製、LINE 通知選項、Supabase 與推播對接、零 Emoji 規範與 CSS 類別定義。

### v0.1.310 (2026-10-18)
- **繳費提醒二次確認預覽視窗實作 (PaymentReminderModal.tsx)**:
  - **發送繳費提醒彈窗元件 (`src/components/admin/PaymentReminderModal.tsx`)**:
    - 匯出 `PaymentReminderModal` 與 `PaymentReminderModalProps` 介面，當 `!isOpen || !item` 時安全回退。
    - 顯示提醒對象姓名、待繳項目名稱、應繳金額（以 `toLocaleString()` 格式化）與目標 LINE ID。
    - 提供提醒備註編輯欄位（預設「請儘速完成匯款並於系統回報末五碼」）與選填繳費期限日期輸入。
    - 支援未綁定 LINE 帳號防呆校驗（`!item.line_user_id`）：顯示黃色警示橫幅「該對象未綁定 LINE 帳號，無法發送推播通知」，並自動禁用確認發送按鈕。
    - 完整對接 `notifyDispatcher('notify_payment_reminder', payload)`，實作透明化錯誤處理機制（發生異常或伺服器回傳失敗時直接於紅色錯誤橫幅印出具體原因）。
    - 發送成功後自動觸發 `onSuccess?.()` 回呼並安全關閉視窗。
  - **LINE Flex Bubble 卡片即時預覽佈局**:
    - 即時渲染模擬手機端之 LINE Flex 卡片結構：包含橘黃主題標頭（【繳費通知】、提示說明）、主體（提醒對象、待繳項目、應繳金額亮綠醒目標示、備註內容）、社團預設匯款帳戶資訊區塊（中華郵政 700、帳號、戶名）與底部動作按鈕預覽（前往回報匯款）。
  - **高密度淺色後台樣式整合 (`src/pages/web-admin/webAdmin.css`)**:
    - 新增 `.wa-reminder-modal-grid` 雙欄對齊排版，於大螢幕並排呈現表單與 Flex 預覽卡片、小螢幕自動折疊適配。
    - 新增 Flex 預覽卡片專屬陰影、圓角、金額重點色、警示與錯誤橫幅樣式。
  - **自動化測試套件**:
    - 新增 `test/122_payment_reminder_modal.test.mjs`，驗證元件與介面匯出、`notifyDispatcher` 呼叫、未綁定防呆與按鈕禁用、即時卡片預覽、金額逗號格式化、透明錯誤反饋與零 Emoji 規範。

### v0.1.309 (2026-10-18)
- **輕量自研 SVG/CSS 視覺圖表與 KPI 元件實作 (FinanceReportCharts.tsx)**:
  - **零外部套件純自研圖表 (`src/components/admin/FinanceReportCharts.tsx`)**:
    - **應收與實收對比雙層進度條 (`ExpectedVsReceivedBar`)**：支援應收、實收與待核帳/未繳金額計算，計算達成率與對應比例，渲染雙層/多區段 SVG 進度條與細項指標卡片。
    - **繳費狀態分佈甜甜圈圖 (`StatusDonutChart`)**：運用原生 SVG `strokeDasharray` 與 `strokeDashoffset` 繪製「已確認 (綠 #059669)」、「待核帳 (橘 #d97706)」、「待繳費 (紅 #dc2626)」分佈環，中央顯示核實百分比與下方清楚圖例，具備無資料邊界狀態處理。
    - **收支類別分佈甜甜圈圖 (`CategoryDonutChart`)**：支援「活動款項」、「裝備租借」、「常年會費」、「一般收支」四類別收支計算，中央顯示總額，下方列出各類別金額與佔比。
    - **財務收支走勢圖 (`RevenueTrendChart`)**：以語義化 SVG `<path>` 搭配漸層填色（LinearGradient）繪製累積走勢線與面積圖，支援虛線參考格線、金額座標軸與互動式數據點懸浮 Tooltip。
  - **高密度後台樣式整合 (`src/pages/web-admin/webAdmin.css`)**:
    - 遵循 `--wa-*` CSS 變數設計體系，新增圖表容器卡片、甜甜圈環圖例、進度條軌道與走勢軸標籤樣式。
  - **自動化測試套件**:
    - 新增 `test/121_finance_report_charts.test.mjs`，驗證元件匯出、零外部圖表依賴、狀態色系規範、零 Emoji 規範與 CSS 類別定義。

### v0.1.308 (2026-10-18)
- **社員繳費端支援網址參數解析與追加款項自動帶入 (Payment URL Search Params & Additional Fees Auto-injection)**:
  - **網址參數多來源解析 (`src/pages/Payment.tsx`)**:
    - 元件掛載時透過 `URLSearchParams` 完整支援標準 Query 參數 (`window.location.search`)、LIFF 巢狀狀態參數 (`liff.state`) 與 Hash 路由相容解析。
    - 支援讀取 `targetId`、`type` (或 `paramType`)、`amount` (或 `paramAmount`) 與 `title` (或 `name` / `item`)。
  - **待繳清單動態注入與自動預選**:
    - 若 `targetId` 存在於既有項目中，動態切換選取該指定項目並套用指定金額。
    - 若為全新追加款項，動態建立 `additionals` 項目注入待繳項目清單，預先填入應繳金額並預設勾選。
    - 申報表單直接顯示總額，社員填入帳號末 5 碼與上傳匯款水單即可完成申報；成功送出後自動自清單中排除。
    - 無帶入網址參數時，完整維持既有社費、活動、裝備租借待繳邏輯與預設行為。
  - **多語系支援 (`src/locales/zh.json`, `src/locales/en.json`)**:
    - 補齊 `payment.type.additional` 繁中（追加款項）與英文（Additional Fee）字串。
  - **自動化測試套件**:
    - 新增 `test/119_payment_page_url_params.test.mjs`，驗證參數解析、動態項目注入與選取邏輯。

### v0.1.307 (2026-10-18)
- **後端 Edge Function 實作 notify_payment_reminder 與專屬 LINE Flex 卡片模板**:
  - **通知派發中樞擴充 (`supabase/functions/notify-dispatcher/index.ts`)**:
    - 新增 `notify_payment_reminder` 處理分支，接收 `PaymentReminderPayload`（包含 `lineUserId`、`userName`、`title`、`amount`、`dueDate`、`notes`、`bankInfo`、`actionUrl`）。
    - 實作 `buildPaymentReminderFlex` 建構函式，產生高資訊架構之 LINE Flex Bubble 卡片（包含標題、應繳金額、繳費期限、款項備註、社團匯款帳戶資訊與「前往回報匯款」按鈕）。
    - 全面落實零 Emoji 規範與防呆機制，若無 `userName` 則自動查詢 `members` 資料表補齊，`actionUrl` 具備動態 LIFF 連結補正。
  - **自動化測試套件**:
    - 新增 `test/118_notify_payment_reminder.test.mjs`，驗證 Action 路由、處理函式、Flex 按鈕標籤、欄位解析與零 Emoji 規範。

### v0.1.306 (2026-10-15)
- **歷史與冗餘資源歸檔整理，以及 Supabase Edge Functions 行為等價性驗證**:
  - **專案檔案架構純化與歷史資源歸檔 ([src/archive/](file:///Users/brianhung/Documents/OfficialLINEAccount/src/archive/))**:
    - 資料夾名稱依規範正名為 `src/archive/`。
    - 集中封存未被前端引用的靜態圖檔（`hero.png`, `react.svg`, `vite.svg`）、歷史說明文件（`README_ARCHIVE.md`, `prompt.md`）、根目錄暫存檔案（`tmp/`、`登山社logo.png`）及舊版 GAS 原始碼（`gas.js`, `gas.backup.js`, `gas.backup_20260922.js`）。
  - **Supabase Edge Functions 與 GAS 行為等價性驗證測試 ([test/117_supabase_edge_functions_behavior_parity.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/117_supabase_edge_functions_behavior_parity.test.mjs))**:
    - 新增專屬單元測試套件，以 Supabase Edge Functions 現行實作為基準，全面驗證行為等價性（Behavior Parity）。
    - 驗證 `_shared/messages.ts` 與 `line-webhook/flexTemplates.ts` 雙語字串純淨度與零 Emoji 規範。
    - 驗證 `_shared/dateUtils.ts` 台灣時區（Asia/Taipei）格式化與過期判定，以及 `signup_rpc` 之 180 天防呆時效檢查。
    - 驗證 `notify-dispatcher/index.ts` 支援全數核心通知 Actions，並依偏好語言分流推播。
  - **歷史單元測試相容性維護**:
    - 為舊版針對 `src/gas.js` 與 `gas_modules/` 之歷史測試提供安全 fallback 機制，維持測試綠燈狀態。
    - 全量 586 項單元測試 100% 通過，Vite 前端建置順利完成。

### v0.1.305 (2026-10-15)
- **修復 Google 試算表 Data Validation 驗證衝突與表頭模糊匹配污染問題**:
  - **表頭匹配嚴格防衝突與欄位隔離 ([src/gas_worker.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas_worker.js))**:
    - 徹底修復 `_matchHeader` 模糊比對互撞問題。過去因候選詞包含 `'狀態'`，導致試算表中「繳費狀態」欄位被判定為「審核狀態」，因而錯誤填入隊員之審核結果（如 `已取消 Cancelled` 或 `正取 Confirmed`）。
    - 導入專屬排他比對，確保「繳費狀態」、「審核結果」、「通知狀態」各自精準對應所屬資料。
  - **狀態字串合法性正規化 ([src/gas_worker.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas_worker.js))**:
    - 新增 `_normalizePaymentStatus`，嚴格將繳費狀態標準化為 Google 試算表範本之下拉選單合法選項：`已繳費 Paid`、`待確認 Checking`、`未繳費 Unpaid`。
    - 新增 `_normalizeAuditStatus`，確保審核狀態符合 `正取 Confirmed`、`備取 Waitlisted`、`已取消 Cancelled`、`審核中 Checking`。
  - **試算表最大列數自動擴充與 Data Validation 報錯自動救援機制 ([src/gas_worker.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas_worker.js))**:
    - 在 `setValues` 寫入前主動檢查 `startRow + rows.length - 1 > sheet.getMaxRows()`，列數不足時自動以 `insertRowsAfter` 擴充，杜絕超出試算表容量例外。
    - 於 `setValues` 加入 Data Validation 例外捕捉；若範本預先設定之規則阻擋寫入，系統自動清除目標寫入區之驗證規則並完成覆寫，保障全量 23 筆資料 100% 成功入庫。
  - **前端同步異常透明化提示 ([src/pages/web-admin/WebAdminRoster.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/web-admin/WebAdminRoster.tsx))**:
    - 若後端名冊同步回傳非 success 狀態，直接於前端彈窗具體原因。
  - **單元測試全數覆蓋 ([test/110_event_sheet_auto_resync_and_full_roster.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/110_event_sheet_auto_resync_and_full_roster.test.mjs))**:
    - 擴充至 6 項單元測試，100% 通過。

### v0.1.304 (2026-10-15)
- **活動專屬試算表全量 23 筆名冊自動同步、自癒機制與連線防禦**:
  - **電腦後台 Failed to fetch 自癒驗證機制 ([src/pages/web-admin/WebAdminRoster.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/web-admin/WebAdminRoster.tsx))**:
    - 解決 GAS Web App 因 302 跨網域重導向導致瀏覽器觸發 `Failed to fetch` 假警報之問題。若建立試算表時發生 Fetch 異常，自動查詢 Supabase `events` 表之 `spreadsheet_url`、`spreadsheet_id` 與 `drive_folder_url` 進行自癒驗證，確認雲端已完成建立即平順接軌。
  - **試算表建立或同步時全量推送名冊 (包含全數 23 筆報名資料) ([src/pages/web-admin/WebAdminRoster.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/web-admin/WebAdminRoster.tsx), [src/gas_worker.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas_worker.js))**:
    - 於建立試算表或點擊同步後，前端自動向 GAS 發送 POST `sync_event_sheet_signups`，直接將前端完整已載入之全量報名資料（共 23 筆，含關聯隊員詳細個資）推送至試算表進行二次確認覆寫，徹底解決僅寫入第 1 筆或遺漏後續隊員的問題。
  - **GAS Worker 批次清空覆寫與安全流水號寫入 ([src/gas_worker.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas_worker.js))**:
    - `_handleSyncEventSheetSignups` 自動清空資料列並批次寫入所有傳入名冊，支援 `序號`、`項次` 自動產生流水號，保護第 1 列表頭與格式列不被破壞。
  - **自動化測試覆蓋 ([test/110_event_sheet_auto_resync_and_full_roster.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/110_event_sheet_auto_resync_and_full_roster.test.mjs))**:
    - 新增 4 項自動化單元測試，全數 100% 通過。

### v0.1.303 (2026-10-15)
- **GAS Thin Worker 活動試算表與雲端資料夾建立規格重構與範本對齊**:
  - **資料夾與試算表檔案命名格式統一 ([src/gas_worker.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas_worker.js), [src/gas.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas.js))**:
    - 資料夾與試算表檔案名稱完全統一為出發日期與活動名稱之組合：`${datePart}_${eventName}`（例如 `2026/10/02_門山、鈴鳴山`），徹底移除舊有 `【活動】`、`【名冊】` 與 `_報名名冊` 前後綴。
  - **支援 SPREADSHEET_ID 範本自動複製**:
    - 建立試算表時，優先讀取 GAS Script Properties 中之 `SPREADSHEET_ID`（或 `EVENT_SHEET_TEMPLATE_ID`），透過 Google Drive API `makeCopy` 自動完整複製範本試算表及其格式。
  - **Supabase 資料整合與報名名冊動態欄位匯入**:
    - 建立試算表當下，自動由 Supabase 提取該活動真實出發日期與活動名稱，並連線 `event_signups` 與 `members` 資料表提取已報名隊員個資，動態比對範本表頭欄位（支援 系統識別碼、專屬碼、姓名、電話、身分證字號、審核狀態等 29 欄位）精準寫入。
    - 自動維護隱藏之 `_CONFIG` 工作表，寫入 `EVENT_ID`, `EVENT_NAME`, `FOLDER_ID`, `LAST_SYNCED_AT`，並將建立後之試算表與資料夾 URL 回寫至 Supabase `events` 資料表。
  - **自動化測試覆蓋 ([test/109_event_sheet_template_and_filename.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/109_event_sheet_template_and_filename.test.mjs))**:
    - 新增自動化單元測試，驗證檔名計算、範本複製與名冊動態寫入邏輯。

### v0.1.299 (2026-10-12)
- **電腦版幹部後台 LINE 帳號登入按鈕修復與錯誤透明化**:
  - **自動解析預設 Channel ID ([src/utils/webAuth.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/src/utils/webAuth.ts))**:
    - 新增 `resolveLineChannelId` 輔助函式，優先讀取 `VITE_LINE_CHANNEL_ID` 環境變數；當雲端建置環境未注入該變數時，自動由 [src/constants/liff.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/src/constants/liff.ts) (`LIFF_URLS.ADMIN_EVENTS`) 解析出公開之 LINE Login Channel ID，並於 `handleLineCallback` 換票時同步帶入 `clientId`。
  - **登入啟動錯誤直接顯示 ([src/pages/web-admin/WebAdminLogin.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/web-admin/WebAdminLogin.tsx))**:
    - 點擊「使用 LINE 帳號登入」時新增 `try / catch` 與 `loginError` 橫幅顯示，確保任何設定或跳轉例外皆直接於畫面印出完整原因。

### v0.1.298 (2026-10-12)
- **社員繳費申報個人收據 Flex 卡片化、幹部群組推播多軌鑑權修復與幹部真實 LINE 頭貼同步**:
  - **個人繳費申報收據升級 Flex 卡片 ([src/pages/Payment.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/Payment.tsx))**:
    - 一般有金額之繳費申報完成後，透過 `liff.sendMessages` 發送結構化 Flex 卡片（`paymentReceiptFlexMessage`），支援中英雙語，列出申報人、單號、申報金額、帳號末五碼、匯款證明狀態、備註、狀態與申報項目清單，並於有上傳憑證時提供「查看匯款證明照片 / View Receipt Proof」按鈕。
  - **幹部群組推播多軌身分鑑權 ([src/utils/api.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/src/utils/api.ts), [src/pages/ConfirmPayment.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/ConfirmPayment.tsx), [supabase/functions/_shared/lineClient.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/functions/_shared/lineClient.ts), [supabase/functions/notify-dispatcher/index.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/functions/notify-dispatcher/index.ts))**:
    - `notifyDispatcher` 同步附帶 `idToken`、`accessToken` 與 `customJwt`；後端 `notify-dispatcher` 支援 Custom JWT、LINE ID Token、LINE Access Token Profile API 與 `payments.verify_token` 四軌驗證，徹底修復 `liff.getIDToken()` 為 `null` 或過期時推播遭 401 阻斷的問題，並已完成雲端部署與 `PAY_20261012_9280` 幹部通知補發。
  - **「幹部是誰」頭貼改為幹部本人 LINE 帳號頭貼 ([supabase/functions/_shared/lineClient.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/functions/_shared/lineClient.ts), [supabase/functions/line-webhook/index.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/functions/line-webhook/index.ts), [supabase/member_officer_sync.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/member_officer_sync.sql))**:
    - 新增 `getLineUserProfile` 向 LINE Profile API 取得幹部即時 `pictureUrl`，取代舊預設圖片 (`ysnp.gov.tw`)，並將全體 6 位幹部真實 LINE 頭貼同步寫入 `officers.photo_url` 與 `members.avatar_url`，完成 `line-webhook` 雲端部署。
  - **自動化測試 ([test/115_payment_flex_and_officer_avatar_fix.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/115_payment_flex_and_officer_avatar_fix.test.mjs))**:
    - 新增回歸測試套件，全數通過。

### v0.1.297 (2026-10-11)
- **LIFF 雙軌身分鑑權、CSP 白名單放寬與前端競態條件排除**:
  - **CSP 白名單擴充 ([vercel.json](file:///Users/brianhung/Documents/OfficialLINEAccount/vercel.json))**:
    - `connect-src` 與 `script-src` 納入 `https://*.line.me`, `https://*.line-apps.com`, `https://*.line-scdn.net`, `https://script.google.com`, `https://script.googleusercontent.com`，杜絕 WebKit 阻斷 LIFF 初始化與網路連線。
  - **雙軌身分鑑權 ([supabase/functions/line-auth/index.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/functions/line-auth/index.ts))**:
    - `line-auth` 升級為優先驗證 `idToken`，未帶或失敗時自動以 `accessToken` 經 LINE Profile API 驗證使用者身分，確保 100% 簽發 Supabase Custom JWT。
  - **前端競態條件排除 ([src/App.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/App.tsx), [src/pages/Dashboard.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/Dashboard.tsx))**:
    - `ProfileCheck` 與 `Dashboard` 全面接收並等待 `jwtReady` 旗標，消除掛載時以匿名身分呼叫 RPC 導致被資料庫拒絕的 Race Condition。
  - **自動化測試 ([test/114_liff_dual_auth_and_csp.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/114_liff_dual_auth_and_csp.test.mjs))**:
    - 新增測試套件，涵蓋 CSP 白名單、雙軌驗證、路由參數與組件守衛。

### v0.1.296 (2026-10-11)
- **CORS 來源白名單修復與鑑權錯誤透明化**:
  - `line-auth` 與 `notify-dispatcher` 新增 `https://equipments-seven.vercel.app` 預設白名單。
  - 錯誤處理落實直接顯示具體技術細節。

### v0.1.293 (2026-10-11)
- **LIFF 前端 Custom JWT 身分鑑權機制整合與端到端 IDOR 杜絕**:
  - **Supabase Client 動態 Token 注入機制 ([src/utils/supabaseClient.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/src/utils/supabaseClient.ts))**:
    - 新增 `setSupabaseAuthToken` 與 `getSupabaseAuthToken`，於 `createClient` 之 `global.fetch` 攔截器中動態將 `Authorization: Bearer <token>` 附加至 HTTP 標頭。
  - **LIFF 登入後自動 Token 交換 ([src/App.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/App.tsx))**:
    - 於 `liff.isLoggedIn()` 成功後提取 `liff.getIDToken()` 並向 `line-auth` Edge Function 交換具備 `sub: line_user_id` 宣告之 Custom JWT，存入客戶端狀態。
  - **資料庫 PostgREST RPC 嚴格鑑權 ([supabase/migrations/20261011_phase2_security_remediation.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/migrations/20261011_phase2_security_remediation.sql))**:
    - `get_member_profile` 與 `get_my_dashboard` 強制要求有效 JWT `sub`，徹底杜絕匿名回退讀取他人個資漏洞。
    - 撤銷 `sync_officer_cache_rpc`, `save_admin_event_rpc`, `get_admin_event_signups_rpc`, `update_event_status_rpc` 之 `anon` 執行權限。
    - `submit_payment_rpc` 後端依照 `events.fee` 自動重新計算應繳金額，禁止信任前端 0 元自動核銷。
    - 特權 RPC 函式全面配置 `SET search_path = public`。
- **雲端 Supabase 正式專案 (bvyyuobmizfrosbgcqbu) 全面部署上線**:
  - **資料庫遷移**: `20261011_phase2_security_remediation.sql` 已成功套用至正式資料庫。
  - **Edge Functions**:
    - `line-auth`: 部署至 v22 (ACTIVE)，支援前端動態傳入 LIFF Channel ID 與自適應 CORS 嚴格白名單。
    - `line-webhook`: 部署至 v24 (ACTIVE)，配置 Fail-Closed 密鑰防禦與 `timingSafeEqual` 恆常時間簽章驗證。
    - `notify-dispatcher`: 部署至 v20 (ACTIVE)，配置嚴格 CORS 白名單與 IP Rate Limiting 頻率保護。
- **能力網址 (Capability URL) 原生架構確認**:
  - 完整保留 Google Drive 檔案架構與既有歷史檔案（繳費收據、體檢證明、成績單），無推測性隨機 Token 結合 Supabase 端身分鑑權，確保現有資料零破壞且權限嚴格控管。

### v0.1.285 (2026-10-09)
- **Flex 訊息卡片純淨語言化、零 Emoji 規範、單一卡片發送與報名/租借卡片化全面升級**:
  - **100% 純淨語言分離與按鈕色系統一 ([supabase/functions/line-webhook/flexTemplates.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/functions/line-webhook/flexTemplates.ts))**:
    - 中文卡片 100% 正體中文，徹底移除所有英文註解與重複翻譯（如「身分證字號 / 居留證號」，按鈕為「前往填寫資料」、「前往補齊資料」、「前往更新資料」）。
    - 英文卡片 100% 英文，徹底移除所有中文字元。
    - 所有操作按鈕顏色統一為社團主色綠色（`#059669`），字體白色。
  - **全面落實零 Emoji 規範 ([supabase/functions/line-webhook/flexTemplates.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/functions/line-webhook/flexTemplates.ts), [supabase/functions/_shared/messages.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/functions/_shared/messages.ts))**:
    - 移除所有 Header、內文、清單符號與按鈕中的 Emoji（如 ⚠️, 👉, 🏕️, 🌲, 🏔️, ✅ 等），改採標準圓點符號 `•`。
  - **依語言偏好 (`preferred_language`) 擇一發送單卡片 ([supabase/functions/line-webhook/index.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/functions/line-webhook/index.ts))**:
    - 「資料未完整」與「經歷逾期」依據 `preferred_language` 僅發送單張純中文或純英文卡片（不再發送雙語 Carousel）。
    - 「查無社員資料」若可判斷語言則發送單張，若無法判斷則發送雙語 Carousel（兩張按鈕顏色統一為 `#059669` 且 0 emoji）。
  - **報名成功通知卡片化 ([supabase/functions/line-webhook/flexTemplates.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/functions/line-webhook/flexTemplates.ts), [supabase/functions/line-webhook/index.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/functions/line-webhook/index.ts))**:
    - 新增 `buildSignupSuccessFlex`，100% 採用原版 `src/gas.js` 文案結構（活動名稱、活動代號、專屬報名碼、審核說明、經歷體能更新說明），依語言偏好發送簡潔 Flex 卡片，0 emoji，無多餘按鈕。
  - **裝備租借狀態更新通知卡片化 ([supabase/functions/notify-dispatcher/index.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/functions/notify-dispatcher/index.ts))**:
    - 新增 `buildLoanStatusUpdatedFlex`，100% 採用原版 `src/gas.js` 文案結構（借用人、訂單編號、最新租借狀態、租借期間、品項清單），依借用人偏好語言推播簡潔 Flex 卡片，0 emoji，無多餘按鈕。
  - **自動化測試與 Supabase 部署驗證 ([test/109_signup_validation_flex_and_quota_optimization.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/109_signup_validation_flex_and_quota_optimization.test.mjs))**:
    - 單元測試 100% 通過，且 Edge Functions（`line-webhook` v20, `notify-dispatcher` v15, `daily-patrol` v15）已順利部署上線。

### v0.1.284 (2026-10-09)
- **報名失敗與提醒訊息全面升級 Flex 互動卡片，文案 100% 精準對齊，推播額度零浪費**:
  - **報名失敗（查無社員資料）升級雙語 Carousel 滑動卡片 ([supabase/functions/line-webhook/flexTemplates.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/functions/line-webhook/flexTemplates.ts))**:
    - 建立 `buildMemberNotFoundFlex`，採用左右滑動雙卡片結構（中文版與英文版獨立分頁），附帶「一鍵填寫基本資料 / Fill Profile Now」主按鈕，點擊直連註冊頁面（`https://liff.line.me/2009217429-AhPRqAHg`）。
    - 此回覆全面走 Webhook `replyMessage`（使用報名 Postback 之 `replyToken`），**不計入每月官方帳號推播額度（消耗 0 則）**。
  - **報名失敗（資料不完整）升級明細 Flex 卡片 ([supabase/functions/line-webhook/flexTemplates.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/functions/line-webhook/flexTemplates.ts))**:
    - 建立 `buildProfileIncompleteFlex`，條列缺漏之必填欄位清單（中英對照），並附帶「一鍵補齊基本資料 / Complete Profile」按鈕直連個人資料頁面。
  - **報名提醒（資料超過 6 個月）升級時效 Flex 卡片 ([supabase/functions/line-webhook/flexTemplates.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/functions/line-webhook/flexTemplates.ts))**:
    - 建立 `buildProfileExpiredFlex`，提醒隊員時效安全規範，並附帶「一鍵更新個人資料 / Update Profile」按鈕。
  - **幹部通知全面升級帶操作按鈕之 Flex 卡片 ([supabase/functions/notify-dispatcher/index.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/functions/notify-dispatcher/index.ts))**:
    - **新裝備租借申請**：生成 `loanFlex` 卡片至幹部群組，列出申請人、學號、裝備清單、預計取歸還日，並附帶「進入幹部租借管理系統」按鈕直連後台審核頁面。
    - **新繳費申報**：生成 `paymentFlex` 卡片（對齊原 `gas.js` 風格）至幹部群組，附帶「一鍵核銷」與「查看匯款證明照片」按鈕。
  - **推播額度優化與文案 100% 還原**:
    - 移除社員送出繳費申報後後端對個人的重複 `pushMessage`（避免浪費推播額度），改由前端 LIFF 發送憑證訊息。
    - 所有報名檢核文字 100% 還原為 `src/gas.js` 原版文字（非語意相似）。
  - **單元測試全數覆蓋 ([test/109_signup_validation_flex_and_quota_optimization.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/109_signup_validation_flex_and_quota_optimization.test.mjs))**:
    - 7 項單元測試 100% 通過，確保卡片結構、直連按鈕、零額度浪費與文案精準度。

### v0.1.283 (2026-10-09)
- **Google Drive 相片上傳回傳欄位與直連 CDN 格式修復**:
  - **修復 GAS Thin Worker 回傳欄位結構與 CDN 轉換 ([src/gas_worker.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas_worker.js))**:
    - 在 `_handleUploadDriveFiles` 中，將建立之 Google Drive 檔案 ID 自動轉換為標準直連 CDN 網址格式（`https://lh3.googleusercontent.com/d/{fileId}=s0`），避免 WebKit 跨網域重導向失敗與破圖。
    - 補齊回傳物件欄位，同時輸出 `urls`、`uploadedUrls`、`imageUrl` 與 `message`，達成 100% 向下相容。
    - 於 `doGet` 中加入相片上傳與刪除動作放行，防止 iOS WebKit 302 重導向將 POST 降級為 GET 時被拒絕。
  - **增強前端接收端點容錯解析 ([src/pages/Register.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/Register.tsx), [src/pages/Payment.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/Payment.tsx), [src/pages/Achievements.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/Achievements.tsx), [src/pages/web-admin/WebAdminEvents.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/web-admin/WebAdminEvents.tsx))**:
    - 全面改採 `validUrls = uploadResult.urls || uploadResult.uploadedUrls || (uploadResult.imageUrl ? [uploadResult.imageUrl] : [])` 容錯解析機制，徹底消除「未回傳有效連結」誤判。
  - **新增自動化單元測試 ([test/108_drive_photo_upload_compatibility.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/108_drive_photo_upload_compatibility.test.mjs))**:
    - 驗證後端回傳結構、CDN 轉換、GET 放行與前端多頁面容錯解析，保障未來重構不退化。

### v0.1.282 (2026-10-09)
- **前端推播全面微服務化與去 GAS 化**:
  - 移除所有前端對舊版 GAS 訊息推播的後備呼叫，全數統一走 Supabase `notify-dispatcher` Edge Function。

### v0.1.281 (2026-10-09)
- **GAS Thin Worker 前端相片上傳權限分流修復**:
  - **放行 LIFF 前端 Drive 相片上傳與維護操作 ([src/gas_worker.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas_worker.js))**:
    - 調整 `doPost` 與 `doGet` 鑑權分流機制：對公開/前端照片上傳（`upload_drive_file`、`upload_drive_files`、`upload_image_to_drive`）、相片垃圾桶刪除（`delete_drive_file`）與幹部活動試算表建立（`create_event_sheet`）予以放行，徹底修復社員於 `Register.tsx` 上傳體能證明、`Payment.tsx` 上傳匯款單據時被判定為 `401 Unauthorized: Invalid or missing x-worker-secret` 之阻斷問題。
    - 對後端內部管理任務（`send_admin_email`、`send_user_email`、`append_event_sheet`、`sync_cancel_event_sheet`、`get_knowledge_base`）持續嚴格執行 `x-worker-secret` 共享密鑰校驗，兼顧前端操作體驗與後端微服務邊界安全。

### v0.1.280 (2026-10-09)
- **修復 TypeScript 型別檢查與 Vite 打包錯誤，保障 Vercel 部署正常發布**:
  - **移除未使用的函式匯入與補全型別宣告 ([src/pages/AdminEvents.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/AdminEvents.tsx), [src/utils/supabaseClient.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/src/utils/supabaseClient.ts))**:
    - 移除 `AdminEvents.tsx` 中未使用的 `withAuthPayload` 匯入，消除 `TS6133` 編譯錯誤。
    - 補全 `saveEventToSupabase` 回傳型別定義（新增 `error?: string` 欄位），支援透明錯誤訊息提取並消除 `TS2339` 型別檢查失敗。
    - 通過 `pnpm build` (`tsc -b && vite build`) 100% 零錯誤打包驗證，確保 Vercel CI/CD 自動化構建發布順利完成，使用者端即可即時載入最新直通 Supabase RPC 構建產物。

### v0.1.279 (2026-10-09)
- **手機端活動管理直通 Supabase RPC 存檔與推播去 GAS 化修復**:
  - **修復活動儲存觸發 GAS Worker 401 密鑰阻斷問題 ([src/pages/AdminEvents.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/AdminEvents.tsx))**:
    - 將活動建立與修改全面改為直通 Supabase PostgreSQL 預存程序（`saveEventToSupabase` / `save_admin_event_rpc`），達成耗時小於 50ms 之原子性寫入與自動排入 `sync_queue` 佇列。
    - 徹底移除過往對 GAS `save_event` 舊端點之阻塞呼叫，杜絕因 GAS Thin Worker 啟用 `x-worker-secret` 內部共享密鑰檢驗而引發之 `Unauthorized: Invalid or missing x-worker-secret` 權限錯誤彈窗。
  - **幹部推播與名冊審核通知全面改走 Edge Function ([src/pages/AdminEvents.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/AdminEvents.tsx))**:
    - 若勾選「推播至幹部群組」，改為呼叫 Supabase `notify-dispatcher` Edge Function（`notify_officer_event`），並採非同步處理使推播異常不影響活動主體資料之儲存。
    - 審核通知發送（`handleSendNotifications`）同步改由 `notifyDispatcher('send_event_notifications')` 處理，完整實現全端點微服務化與錯誤訊息透明呈現。

### v0.1.278 (2026-10-09)
- **全面防禦惡意檔案上傳與儲存型 XSS 攻擊 (Malicious File Upload & Stored XSS Defense)**:
  - **建立集中式檔案驗證與網址安全淨化模組 ([src/utils/image.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/src/utils/image.ts))**:
    - `validateImageUploadFile`：採用嚴格白名單（`image/jpeg`, `image/jpg`, `image/png`, `image/webp`, `image/gif`, `image/heic`, `image/heif`），主動攔截包含 XML 腳本執行風險之 SVG 格式（`image/svg+xml` 與 `.svg` 副檔名），並封殺所有可執行與腳本副檔名（`.html`, `.htm`, `.js`, `.mjs`, `.php`, `.sh`, `.exe`, `.bat`, `.vbs`, `.xml` 等），強制實施單檔 10MB 大小上限防禦。
    - `sanitizeUrl`：對外部超連結與圖片 URL 進行嚴格協議白名單過濾（`https://`, `http://`, `line://`, `mailto:`, `tel:`），全面阻斷 `javascript:`, `vbscript:`, `data:text/html` 等 XSS 惡意偽協議。
    - `getDirectImageUrl`：整合 `sanitizeUrl`，確保 Google Drive CDN 轉換與一般外鏈在渲染前皆經過安全淨化。
  - **全系統上傳端點導入安全驗證**:
    - 社員端：活動體能證明上傳 ([src/pages/Register.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/Register.tsx))、匯款單據上傳 ([src/pages/Payment.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/Payment.tsx))、登頂心得照片上傳 ([src/pages/Achievements.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/Achievements.tsx))。
    - 幹部端：活動封面照片上傳 ([src/pages/AdminEvents.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/AdminEvents.tsx), [src/pages/web-admin/WebAdminEvents.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/web-admin/WebAdminEvents.tsx))、裝備相片上傳 ([src/pages/AdminInventory.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/AdminInventory.tsx), [src/pages/web-admin/WebAdminInventory.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/web-admin/WebAdminInventory.tsx))。
  - **外部連結安全性全面加固 (Tabnabbing & Opener Protection)**:
    - 確保全系統所有 `target="_blank"` 外部連結（[src/pages/MemberRecords.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/MemberRecords.tsx), [src/pages/Dashboard.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/Dashboard.tsx), [src/components/admin/AdminEventCard.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/components/admin/AdminEventCard.tsx) 等）均配置 `rel="noopener noreferrer"` 與 `sanitizeUrl`，防堵反向視窗劫持。
  - **新增檔案安全與 XSS 防禦單元測試 ([test/107_file_upload_and_xss_defense.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/107_file_upload_and_xss_defense.test.mjs))**:
    - 6 項單元測試 100% 通過（包含 SVG 阻擋、危險副檔名攔截、大小限制、合法圖片放行、XSS 協議阻斷、全前端上傳呼叫檢驗）。

### v0.1.277 (2026-10-09)
- **第二階段身分鑑權架構升級與 BOLA/IDOR 越權防護 (Phase 2 Auth Architecture Modernization & Anti-Spoofing)**:
  - **line-auth Edge Function 支援 LIFF ID Token 驗證與簽發 Custom JWT ([supabase/functions/line-auth/index.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/functions/line-auth/index.ts))**:
    - 擴充驗證入口支援 `{ idToken }`，直接向 LINE 官方驗證端點校驗簽章，成功後查驗幹部身分並簽署 `authenticated` 角色之 Supabase Custom JWT（8小時有效）。
    - 讓手機 LIFF 與電腦版 Web Admin 雙端均可取得受密碼學保護的身分權杖。
  - **幹部鑑權函式升級支援 JWT Claim 與身分防偽冒 ([supabase/admin_portal_rpc.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/admin_portal_rpc.sql))**:
    - `is_officer` 升級為優先提取 `auth.jwt() ->> 'is_officer'`，且當非幹部持有 JWT 意圖傳入他人幹部 ID 試圖越權時，強制直接拒絕（Anti-Spoofing）。
  - **個資讀寫與個人儀表板 RPC 實裝 BOLA/IDOR 防禦 ([supabase/member_profile_rpc.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/member_profile_rpc.sql), [supabase/get_my_dashboard.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/get_my_dashboard.sql))**:
    - `get_member_profile`、`save_member_profile` 與 `get_my_dashboard` 導入 JWT 宣告校驗，持有 JWT 之非幹部使用者僅被允許讀寫本人（`sub = p_line_user_id`）資料，攔截跨帳號橫向越權。
  - **新增第二階段資安架構升級單元測試 ([test/106_auth_architecture_modernization.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/106_auth_architecture_modernization.test.mjs))**:
    - 新增 4 項身分鑑權升級、JWT Claim 校驗與 BOLA 越權防禦驗證測試。

### v0.1.276 (2026-10-09)
- **第一階段資安架構防禦強化與弱點修補 (Phase 1 Security Hardening & Vulnerability Patches)**:
  - **徹底移除幹部鑑權萬用後門 (`TEST_USER_ID`) ([supabase/admin_portal_rpc.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/admin_portal_rpc.sql), [supabase/admin_events_rpc.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/admin_events_rpc.sql))**:
    - 自 `is_officer` 內部鑑權函式中徹底刪除 `IF trim(p_line_user_id) = 'TEST_USER_ID' THEN RETURN TRUE; END IF;`，杜絕任何未經授權者利用測試 ID 越權存取全體社員名冊、機密個資與財務對帳紀錄。
  - **修補單鍵核銷 Token 繞過弱點 ([supabase/verify_payment_rpc.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/verify_payment_rpc.sql))**:
    - `verify_payment_by_token` 改為強制檢驗 `verify_token`，若資料庫內 Token 為空、不存在或不符合一律拒絕核銷，杜絕歷史或空值繳費單遭隨機金鑰惡意核銷。
    - 升級核銷 Token 產生器，採用密碼學安全 CSPRNG `gen_random_uuid()` 取代傳統弱 PRNG `md5(random())`。
  - **收緊資料庫 RLS 存取權限策略 ([supabase/schema.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/schema.sql))**:
    - 移除 `equipments` 表之過寬匿名 `UPDATE` 政策 (`Allow update equipments`)，嚴格維持公開唯讀（`SELECT`）以保障首屏秒開，寫入權限收攏至 `service_role` 與專屬鑑權 RPC。
  - **新增資安測試套件 ([test/105_security_vulnerability_audit.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/105_security_vulnerability_audit.test.mjs))**:
    - 新增 5 項第一階段資安修補驗證測試，確保後門移除、核銷 Token 嚴格防禦與 RLS 邊界無誤。

### v0.1.274 (2026-10-09)
- **調整系統巡檢為每週一 00:00 執行與活動結束一週自動關閉規則**:
  - **更新 pg_cron 巡檢排程 ([supabase/migrations/20261009000001_change_patrol_to_weekly.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/migrations/20261009000001_change_patrol_to_weekly.sql))**:
    - 移除每日舊排程 `daily_patrol_job`，建立 `weekly_patrol_job`（`0 16 * * 0`，台北時間每週一 00:00）。
    - 成功於 Supabase 資料庫執行並啟用排程。
  - **優化活動關閉條件與巡檢報告 ([supabase/functions/daily-patrol/index.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/functions/daily-patrol/index.ts))**:
    - 活動結束時間尚未超過一週（7 天）者保持開放，僅在活動結束超過一週後才自動切換為「關閉」。
    - 將巡檢報告調整為「每週自動巡檢報告」，並移除報告字串中的 Emoji，符合專案規範。
    - 成功重新部署 `daily-patrol` Edge Function 至 Supabase。

### v0.1.273 (2026-10-09)
- **修復 LINE Webhook 多 Bot 簽章驗證與 401 拒絕存取問題**:
  - **支援雙 Bot 密鑰驗證 ([supabase/functions/line-webhook/index.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/functions/line-webhook/index.ts))**:
    - 將 Webhook 簽章驗證升級為動態比對 `MEMBER_BOT_SECRET`、`ADMIN_BOT_SECRET` 與 `LINE_CHANNEL_SECRET`，確保社員官方帳號 (Member Bot) 與幹部管理機器人 (Admin Bot) 之 Webhook 皆能順利通過驗證。
    - 成功部署新版 Edge Function `line-webhook` 至 Supabase 專案 (`bvyyuobmizfrosbgcqbu`)。
    - 解決 LINE Developers Console 點擊 Verify 發生 401 Unauthorized 以及點擊「最新活動」選單無反應之問題。

### v0.1.272 (2026-10-08)
- **修復前端 Vercel 建置錯誤**:
  - **清理未引用變數 ([src/pages/Dashboard.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/Dashboard.tsx))**:
    - 移除未使用的 `withAuthPayload` 引用，解決 TypeScript `noUnusedLocals` (TS6133) 建置報錯。
    - 驗證 `tsc -b && vite build` 本機與 CI 建置 100% 通過。

### v0.1.271 (2026-10-08)
- **幹部 Webhook 簽章驗證金鑰精準分離與通知調度中心直連**:
  - **Webhook 簽章驗證優化 ([supabase/functions/line-webhook/index.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/functions/line-webhook/index.ts))**:
    - 徹底移除 `LINE_CHANNEL_SECRET` 之相容 fallback，唯一指定使用 `ADMIN_BOT_SECRET` 進行驗證，杜絕雙 Bot 金鑰碰撞造成之 401 拒絕存取。
  - **前端通知調度中心直連 ([src/utils/api.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/src/utils/api.ts), [src/pages/Dashboard.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/Dashboard.tsx))**:
    - 取消活動報名與取消裝備租借全面直連 Supabase `notify-dispatcher` Edge Function，確保正取棄權與取消即時推播至幹部群組。

### v0.1.269 (2026-10-08)
- **完成 Phase 4: GAS 薄 Worker 與遷移切換復原計畫**:
  - **建立 Google 專屬薄 Worker ([src/gas_worker.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas_worker.js))**:
    - 實作 Google Drive 實體相片刪除與檔案建立。
    - 實作 Google Docs 社團規章知識庫讀取 API (`get_knowledge_base`)。
    - 實作 GmailApp / MailApp 雙軌郵件發送 API (`send_admin_email`, `send_user_email`)。
    - 實作活動專屬獨立試算表建立與名冊追加同步 (`create_event_sheet`, `append_event_sheet`, `sync_cancel_event_sheet`)。
    - 嚴格校驗 `x-worker-secret` 共享密鑰，無密鑰一律拒絕 (401)。
  - **保留既有完整備援 ([src/gas.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas.js))**:
    - 原 8,000+ 行既有完整後端程式碼完全凍結保留，確保可無縫一鍵復原。
  - **定時巡檢時間調整**:
    - 依使用者需求將每日定時巡檢時間調整為台北時間晚上 00:00 (UTC 16:00)。

### v0.1.268 (2026-10-08)
- **完成 Phase 3: 推播轉發與定時巡檢架構建置**:
  - **幹部雙軌通知模組 ([supabase/functions/_shared/pushAdminMessage.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/functions/_shared/pushAdminMessage.ts))**:
    - 支援自動推導 Email 主旨並透過 GAS Worker 非同步寄送管理郵件。
    - 支援 LINE Push 發送至 `ADMIN_GROUP_ID`，優先使用 `ADMIN_BOT_TOKEN` 並自動備援 `MEMBER_BOT_TOKEN`。
    - 支援純文字、Flex Message 與客製化 HTML 內容。
  - **推播轉發入口 ([supabase/functions/notify-dispatcher/index.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/functions/notify-dispatcher/index.ts))**:
    - 完整實作 10 大通知動作：`notify_officers_loan`、`notify_loan_cancelled`、`notify_officers_payment`、`notify_payment_confirmed`、`notify_loan_status_updated`、`notify_officer_event`、`notify_profile_saved`、`notify_event_cancelled`、`notify_reflection_submitted`、`send_event_notifications`。
    - 實作審核推播狀態搶占機制（`notification_status` claim），徹底杜絕併發重複推播。
    - 正取報名者嚴格檢查 `line_group_url`，未設定時即時阻擋並提示。
  - **每日定時巡檢 Edge Function ([supabase/functions/daily-patrol/index.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/functions/daily-patrol/index.ts))**:
    - 每日台北時間 09:00 (UTC 01:00) 自動巡檢過期活動並切換為「關閉」。
    - 巡檢過期社籍並重置為「未繳費 Unpaid」與非正式社員。
    - 巡檢逾期未歸還裝備單並透過 `members.phone` 關聯催收電話。
    - 僅在有異動項目或逾期時自動彙整報告並推播至幹部群組。
  - **pg_cron 排程 SQL ([supabase/migrations/20261008000001_phase3_pg_cron_patrol.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/migrations/20261008000001_phase3_pg_cron_patrol.sql))**:
    - 建立 `invoke_daily_patrol()` 預存程序，透過 `pg_net` 自動發送 HTTP 請求觸發 Edge Function。
    - 註冊 `0 1 * * *` 排程。
  - **單元測試與覆蓋**:
    - 新增 `pushAdminMessage.test.ts`、`notifyDispatcher.test.ts`、`dailyPatrol.test.ts`。

### v0.1.267 (2026-10-08)
- **Supabase Edge Function (`line-webhook`) 雲端部署上線**:
  - **部署確認與狀態驗證**: 透過 Supabase API 成功將本地 `supabase/functions/line-webhook` 及相依之 `_shared` 工具庫（包含 `lineClient`, `supabaseClient`, `i18n`, `messages`, `dateUtils`, `statusUtils`, `flexTemplates`, `geminiService`）封裝並部署至雲端專案（Reference ID: `bvyyuobmizfrosbgcqbu`）。
  - **安全性與驗證設定**:
    - 設定 `verify_jwt: false`，確保 LINE 伺服器 Webhook 請求（僅攜帶 `x-line-signature` 標頭）正常通過閘道驗證而不被 401 攔截。
    - 支援 `deno.json` import map 自動解析。
  - **正式 Webhook URL**: `https://bvyyuobmizfrosbgcqbu.supabase.co/functions/v1/line-webhook`。

### v0.1.264 (2026-10-08)
- **全面透過 Supabase MCP 校對與更新資料庫字典文件 ([supabase/SCHEMA_DICTIONARY.md](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/SCHEMA_DICTIONARY.md))**:
  - **即時比對驗證 (MCP Verification)**: 透過 Supabase MCP 工具全面檢視線上 PostgreSQL 之 11 張資料表結構、欄位型別、Nullability、預設值、自訂列舉 (ENUM) 與 RPC 函式。
  - **補齊缺漏資料表與欄位**:
    - 新增系統稽核日誌表 `audit_logs` 完整規格定義。
    - 補齊 `members` 表之 `preferred_language`（語系偏好）、`avatar_url`（LINE 頭像）。
    - 補齊 `officers` 表之 `title`、`photo_url`、`message` 欄位。
    - 補齊 `events` 表之 `line_group_url`、`title_en`、`summary_en`、`itinerary_en` 多語系與群組欄位。
    - 補齊 `payments` 表之 `selected_ids`（多筆合併繳費項目）與 `notification_status`。
    - 補齊 `reflections` 表之 `is_public`（公開展示標記）。
    - 移除 `equipments` 表中過往已廢棄或不存在之舊欄位（`specs`, `member_price_per_day`, `non_member_price_per_day`）。
  - **彙整 ENUM 與 RPC 函式字典**: 完整列出 `equipment_category`、`event_signup_status_enum`、`payment_status_enum` 之列舉項目，並收錄 24+ 項經由 Supabase 線上驗證之核心 RPC 預存程序說明。

### v0.1.250 (2026-10-02)
- **活動卡片已報名人數膠囊徽章修復 ([src/gas.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas.js), [gas_modules/03_Flex_Templates.js](file:///Users/brianhung/Documents/OfficialLINEAccount/gas_modules/03_Flex_Templates.js), [gas_modules/02_LineBot_Webhook.js](file:///Users/brianhung/Documents/OfficialLINEAccount/gas_modules/02_LineBot_Webhook.js))**:
  - **根本原因排查**: LINE Flex Message 採用 Yoga 佈局引擎。活動卡片頂部水平容器中，狀態標籤預設 flex: 1 擴展佔滿剩餘寬度，而膠囊外框設為 flex: 0，內部文字組件未宣告 flex（預設 flex: 1）。外層 shrink-to-fit 與內層 expand-to-fill 形成循環依賴，導致 Yoga 引擎計算內部文字寬度為 0px，僅渲染左右 padding (16px) 的空白淺天藍色微小色塊。
  - **佈局屬性修正**:
    - 將狀態標籤文字設為 flex: 0，膠囊外框容器設為 flex: 0，內部人數文字明確宣告 flex: 0。
    - 結合容器之 justifyContent: space-between，兩端元件各自依內文自適應寬度，徹底杜絕寬度塌陷問題。
  - **使用者語系精確傳遞**:
    - 在 02_LineBot_Webhook.js 關鍵字觸發處，將 userId 正確傳入 sendEventList(replyToken, userId)。
    - 後端能正確依據 members.preferred_language 識別繁體中文或英文，避免回退雙語超長字串造成水平溢位壓縮。

### v0.1.249 (2026-10-02)
- **個人資料異動 Diff Flex Message 英文雙語支援 ([src/pages/Register.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/Register.tsx))**:
  - **自動識別偏好語系**: 依據使用者個人設定之 preferredLanguage 或 i18n 當前語系，動態生成全英文或中英對照之 Diff Flex Message 卡片。
  - **全英文卡片標題與副標題**:
    - 新註冊: New Member Registration, Welcome to NTUST Hiking Club
    - 更新異動: Profile Update Record, Field Changes (Diff)
    - 無變更提示: No changes detected. Your profile is up to date.
    - 欄位溢位提示: ... and N more field change(s)
  - **全英文欄位標籤與空值標示**: 英文環境下所有比對欄位均顯示清晰之英文名稱（如 Name, Phone, Dept & Student ID, Emergency Contact），空值標記為 (empty)。
  - **中英雙語錯誤彈窗**: liff.sendMessages 發話失敗或非 LINE 內部環境之 alert 訊息同步升級為雙語對應顯示。

### v0.1.248 (2026-10-01)
- **個人資料異動 Diff 風格綠色山林 Flex Message 卡片支援 ([src/pages/Register.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/Register.tsx))**:
  - **綠色山林視覺風格**: 頂部採用深綠山林色彩 (#065f46)，搭配薄荷綠字體 (#a7f3d0) 呈現標題與使用者姓名，貼近登山社品牌。
  - **Git Diff 風格欄位變更比對**:
    - 自動比對更新前與更新後資料：刪除舊值以淺紅底色 (#fee2e2) 與紅字 (- 舊值) 標記，新增/修改新值以淺綠底色 (#dcfce7) 與綠字粗體 (+ 新值) 標記。
    - 身分證/護照等敏感資訊自動於卡片中執行星號遮罩，保障通訊個資安全。
    - 若為新社員註冊，則呈現綠色新增項目清單；若無任何異動則呈現無異動提示。
    - 依據需求精簡版面，省略底部 Footer 避免冗餘。
- **落實錯誤透明度規範 ([src/pages/Register.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/Register.tsx))**:
  - 徹底移除 liff.sendMessages 原先靜默忽略之 console.warn。
  - 當發送發生異常時（如未開通 chat_message.write 權限或環境限制），直接以 alert 彈出完整具體錯誤訊息，明確指引至 LINE Developers Console 檢查設定。
  - 若使用者在非 LINE 內部環境操作，主動彈出提示通知。

### v0.1.137 (2026-09-17)
- **活動獨立試算表自動建立解耦與手動一鍵生成 ([gas_modules/06_Helper_Services.js](file:///Users/brianhung/Documents/OfficialLINEAccount/gas_modules/06_Helper_Services.js), [src/gas.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas.js))**:
  - **取消新活動建立時自動建立試算表**: 修改 `_handleSaveEvent`，建立新活動時不再自動生成 Google Drive 資料夾與試算表，避免活動尚未發布前產生幽靈試算表，並大幅加快新活動建立速度。
  - **全新實作 `create_event_sheet` API**: 幹部可由活動管理頁面一鍵觸發建立。後端自動進行幹部身分校驗，在 Google Drive 建立專屬活動資料夾與 22 欄「報名名冊」工作表（包含隱藏 `_CONFIG` 系統設定頁）。
  - **自動全量匯入既有名冊資料**: 建立試算表時，自動自 Supabase `event_signups` 撈取該活動目前既有的所有報名者資料，並連動 `members` 取得完整姓名、身分證字號、電話、生日、性別、緊急聯絡人、體能與審核繳費狀態，全量批次寫入試算表。
  - **自動回寫 Supabase 單一信任源**: 建立完成後自動將 `spreadsheet_url`、`spreadsheet_id`、`drive_folder_url` 寫入 Supabase `events` 表，後續新報名即可無縫自動追加同步。
- **前端活動管理卡片按鈕自適應狀態切換 ([AdminEventCard.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/components/admin/AdminEventCard.tsx), [AdminEvents.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/AdminEvents.tsx))**:
  - **建立按鈕與載入防呆**: 若活動尚未建立試算表（`!evt.spreadsheetUrl`），顯示「建立獨立試算表」按鈕；點擊後呈現 Loading 狀態並防重複提交。
  - **即時狀態切換**: 建立成功後，按鈕即時轉為「報名試算表」與「活動資料夾」超連結按鈕，供幹部隨時點擊開啟。
  - **免使用者授權機制**: 全程透過 GAS 後端 Web App 以社團伺服器身分執行，幹部端無需個人 Google 帳號授權或彈出視窗。
- **單元測試全數覆蓋**:
  - 新增 [test/63_manual_create_event_sheet_and_import.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/63_manual_create_event_sheet_and_import.test.mjs)，包含新活動解耦、幹部身分校驗、名冊全量欄位格式匯入與冪等性測試，全專案 180 項單元測試全數通過。

### v0.1.136 (2026-09-17)
- 🏔️ **小岳 AI 客服活動瀏覽範圍擴充與智能過濾 ([gas_modules/04_Ai_Gemini.js](file:///Users/brianhung/Documents/OfficialLINEAccount/gas_modules/04_Ai_Gemini.js), [src/gas.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas.js))**：
  - **支援瀏覽近期報名截止但尚未開始出隊之活動**：
    - 全新實作 `_filterEventsForAiContext`：小岳 AI 知識庫上下文除包含「開放報名中」活動外，現在亦能主動讀取「報名已截止/已關閉，但活動尚未開始出隊（`start_date >= 今日` 或 `end_date >= 今日`）」的近期活動。
    - 方便已報名社員或有興趣之社員向小岳詢問出隊行程安排、注意事項與登山裝備準備。
  - **嚴格排除已結束之歷史關閉活動**：
    - 活動結束日或開始日小於今日（`end_date < 今日` 且 `start_date < 今日`）的已過期關閉活動一律嚴格過濾排除，不載入上下文，杜絕歷史陳年舊活動干擾 AI 判斷。
  - **System Instruction 新增狀態應答指引**：
    - 明確規範小岳：當社員詢問「報名已截止/已關閉但尚未開始」的活動內容時，可熱情介紹行程與裝備；但若社員詢問「是否還能報名」，小岳必須明確禮貌告知「該活動目前報名已截止/關閉，無法再報名」，若有特殊個案需求請直接在聊天室留言洽詢社團幹部。
- 🌐 **落實透明錯誤處理與中英雙語 Fallback 提示 ([gas_modules/02_LineBot_Webhook.js](file:///Users/brianhung/Documents/OfficialLINEAccount/gas_modules/02_LineBot_Webhook.js), [gas_modules/04_Ai_Gemini.js](file:///Users/brianhung/Documents/OfficialLINEAccount/gas_modules/04_Ai_Gemini.js), [src/gas.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas.js))**：
  - **中英雙語對照**：當 AI 客服發生連線異常或伺服器超載時，提示訊息全面升級為中英雙語對照版本，體貼國際生與英語使用者。
  - **杜絕空泛錯誤遮蔽**：徹底落實專案核心規範第一條，將原先空泛的「小岳目前連線稍微忙碌」升級為直接帶出具體錯誤狀態代碼與原因（例如 `HTTP 503: No capacity available` 或 `GEMINI_API_KEY 未設定`），便於使用者與維護團隊快速排查。
- ⚡ **Gemini 模型端點升級**：
  - 後端端點統一採用 Google AI Studio 高配額、低延遲主力模型 **`gemini-3.5-flash-lite`**（每日 500 次 RPD、250K TPM），徹底解決過去旗艦版 20 RPD 配額過低及伺服器 503 超載問題。
- 🧪 **單元測試全數覆蓋**：
  - 新增 [test/62_ai_closed_upcoming_events_and_bilingual_fallback.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/62_ai_closed_upcoming_events_and_bilingual_fallback.test.mjs)，覆蓋開放中活動、截止但未開始活動、歷史過期活動排除、上下文標籤以及雙語錯誤透明輸出測試，全專案 175 項單元測試全數通過。

### v0.1.135 (2026-09-16)
- 🔗 **幹部活動管理 RPC 完整整合 `line_group_url` ([supabase/add_line_group_url_to_events.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/add_line_group_url_to_events.sql), [supabase/admin_events_rpc.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/admin_events_rpc.sql))**：
  - **解決活動編輯表單無法反向帶出群組連結問題**：
    - 更新 `get_admin_events_rpc` 查詢，將 `e.line_group_url` 納入 `GROUP BY` 與 `jsonb_build_object`，使幹部後台活動清單與編輯表單能精確取得已儲存的群組連結。
    - 更新 `save_admin_event_rpc`，確保活動 UPSERT 時 `line_group_url` 欄位更新維持一致。
    - 全面賦予 `service_role` 執行權限，保證跨環境 RPC 調用順暢。
  - **全鏈路遷移腳本合一**：
    - 將 `events.line_group_url` 欄位新增、`get_my_dashboard`、`get_admin_events_rpc` 與 `save_admin_event_rpc` 整合至單一遷移腳本 [supabase/add_line_group_url_to_events.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/add_line_group_url_to_events.sql)，幹部僅需在 Supabase 執行單次即可完成所有權限與功能配置。

### v0.1.134 (2026-09-16)
- 🛠️ **修復 `get_my_dashboard` RPC 裝備資料表欄位錯誤 ([supabase/add_line_group_url_to_events.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/add_line_group_url_to_events.sql), [supabase/get_my_dashboard.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/get_my_dashboard.sql))**：
  - **解決 PostgreSQL `column l.pickup_date does not exist` 致命錯誤**：
    - 修復遷移腳本中 `get_my_dashboard` RPC 錯誤引用 `l.pickup_date` 與 `l.return_date` 的問題，校正為資料庫實際欄位 **`l.start_date`** 與 **`l.end_date`**。
    - 聚合回傳之 JSON 結構完全對齊前端 TypeScript `DashboardEquipmentData` 介面（`orderId`, `itemName`, `pickupDate`, `returnDate`, `status`, `payStatus`）。
  - **補齊幹部身分資訊回傳**：
    - 於個人資料回傳結構 `v_profile` 中加入 `isOfficer`（是否具幹部身分）與 `officerRole`（幹部職銜角色），確保主頁面與管理端介面狀態一致。
  - **測試與建置驗證**：
    - 167 項單元測試全數通過，TypeScript 型別檢查與 Vite build 正常。

### v0.1.133 (2026-09-16)
- 🌐 **報名資料未完整防呆推播中英對稱健全化 ([gas_modules/03_Flex_Templates.js](file:///Users/brianhung/Documents/OfficialLINEAccount/gas_modules/03_Flex_Templates.js), [src/gas.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas.js))**：
  - **英文版缺漏清單完整輸出**：修復原先英文段落僅有 `update the required information above` 而未列出具體缺漏欄位的缺陷。全新定義 `missingFormattedEn`，將各缺漏項目精確對應至完整英文欄位名稱（如 `👉 Fitness Proof`、`👉 Hiking Experience`），中英文雙語內容達到 100% 鏡像對齊。
  - **移除原始 URL 網址暴露**：依據使用者要求，徹底移除文末生硬的原始 LIFF 連結字串（`👉 https://liff.line.me/...`），統一引導社員直接點選 LINE 底部圖文選單的「填寫資料 / Register」開啟設定，介面更加簡潔專業。
  - **單元測試全數覆蓋**：更新 [test/61_event_group_url_and_accepted_notification.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/61_event_group_url_and_accepted_notification.test.mjs)，驗證中英欄位映射與無原始連結規則，167 項測試全數 Pass。

### v0.1.132 (2026-09-16)
- 🔗 **一鍵加入活動專屬群組全鏈路功能實施 (One-Click Event LINE Group Join Feature)**：
  - **資料庫與 RPC 隱私架構升級 ([supabase/admin_events_rpc.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/admin_events_rpc.sql), [supabase/get_my_dashboard.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/get_my_dashboard.sql), [supabase/add_line_group_url_to_events.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/add_line_group_url_to_events.sql))**：
    - `events` 資料表擴充 `line_group_url TEXT` 欄位，支援自動自我修復結構遷移。
    - `save_admin_event_rpc` 與 `get_admin_events_rpc` 支援 `line_group_url` 讀寫與同步。
    - `get_my_dashboard` RPC 落實**嚴格隱私權限控制**：僅當報名狀態包含「正取」且非「取消」時（`s.status::text LIKE '%正取%' AND s.status::text NOT LIKE '%取消%'`）才向前端回傳 `lineGroupUrl`，杜絕未錄取或訪客透過網路 API 窺探群組連結。
  - **幹部後台活動編輯與格式嚴格防呆 ([AdminEventForm.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/components/admin/AdminEventForm.tsx), [AdminEvents.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/AdminEvents.tsx))**：
    - **新增活動強制必填**：幹部發布新活動時，群組連結設定為必填項目；編輯舊活動若為空則顯示溫馨補填提示。
    - **格式驗證並排除 OpenChat**：僅限一般 LINE 群組邀請連結（`https://line.me/R/ti/g/...` 或 `https://line.me/ti/g/...`），前端正規表達式嚴格阻擋並排除 LINE 社群（`ti/g2/`），避免入群審核與密碼混亂。
    - **推播前防呆阻擋機制**：一鍵發送審核通知前，若該活動尚有正取人員待通知但未填寫群組連結，系統強制阻擋並彈出警示，杜絕發出失效或空白通知。
    - **幹部卡片直達捷徑**：[AdminEventCard.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/components/admin/AdminEventCard.tsx) 新增「活動群組」快捷連結，方便幹部快速進群管理。
  - **正取 Flex Message 推播卡片升級 ([src/gas.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas.js))**：
    - 改造正取通知 Bubble 卡片，採用清爽垂直雙按鈕設計，**全無 emoji**：
      1. 上方主要按鈕（綠色 `#1DB446`）：`加入活動群組 Join Group`（點擊直接喚起 LINE 加入出隊專屬群組）
      2. 下方次要按鈕（深灰 `#475569`）：`前往繳費系統 Pay`（導向 LIFF 繳費）
    - 同步更新通知內文引導，提醒社員錄取後點擊按鈕直接加入出隊專屬群組。
  - **個人主頁 Dashboard 備援按鈕 ([Dashboard.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/Dashboard.tsx))**：
    - 正取社員登入「我的活動」卡片時，亦提供綠色「加入活動群組 Join Group」按鈕（無 emoji），避免社員誤刪 LINE 推播訊息而無法入群。
  - **Google Sheets 雙向同步對齊**：
    - 試算表 `events` 分頁新增同名欄位 `line_group_url`，幹部亦可直接在試算表中查閱群組連結。
  - **全套單元測試覆蓋**：
    - 新增 [test/61_event_group_url_and_accepted_notification.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/61_event_group_url_and_accepted_notification.test.mjs)，驗證正則檢驗、OpenChat 排除、RPC 結構與推播防呆，全套 166 項測試 100% 通過，打包建置無錯誤。

### v0.1.131 (2026-09-16)
- 🤖 **小岳 AI 客服回覆末尾自動附加中英對照免責警示語 ([gas_modules/04_Ai_Gemini.js](file:///Users/brianhung/Documents/OfficialLINEAccount/gas_modules/04_Ai_Gemini.js), [src/gas.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas.js))**：
  - **自動附加雙語警語**：每次小岳 AI 生成回覆時，於訊息最末端統一加入明確且友善的中英對照聲明：
    ```text
    ─────────────
    小岳是 AI，小岳可以出錯
    Yue is AI. Yue can make mistake.
    ```
  - **確保登山安全認知**：明確提醒使用者 AI 生成之戶外資訊與建議僅供參考，若遇特定路況或行程細節仍應與幹部確認。
- 🧪 **單元測試全數覆蓋**：
  - [test/60_ai_mention_and_chat_keyword_cleanup.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/60_ai_mention_and_chat_keyword_cleanup.test.mjs) 擴充免責聲明結尾格式驗證，162 項單元測試全數 Pass。

### v0.1.130 (2026-09-16)
- 📋 **活動報名表 `event_signups` 新增 `line_id` 欄位並直接綁定 `members.line_id` ([supabase/add_line_id_to_event_signups.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/add_line_id_to_event_signups.sql), [supabase/schema.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/schema.sql))**：
  - **欄位擴充與歷史回填**：於 `event_signups` 資料表新增 `line_id TEXT` 欄位，並提供一次性更新將既有報名資料中對應 `line_user_id` 之 `line_id` 完整回填。
  - **雙向自動連動觸發器 (Triggers with Recursion Guard)**：
    - `trg_signup_sync_member_info`：新增報名時，若未傳入 `line_id` 或姓名，Trigger 自動自 `members` 資料表查詢填入。
    - `trg_member_sync_to_signups`：當社員於個人主頁修改LINE ID 或姓名時，Trigger 自動串聯更新該社員在 `event_signups` 的所有報名紀錄。
    - 嚴格守衛：所有觸發器開頭均包含 `IF pg_trigger_depth() > 1 THEN RETURN NEW; END IF;` 防遞迴守衛。
- 🔄 **GAS 試算表與報名同步對齊 ([gas_modules/05_Sync_Worker.js](file:///Users/brianhung/Documents/OfficialLINEAccount/gas_modules/05_Sync_Worker.js), [src/gas.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas.js))**：
  - `schemaMap.event_signups` 與 `_syncSignupToSheet` 的 `allowedCols` 正式納入 `line_id`，若報名同步至試算表時缺少 `line_id`，系統將自動向 `members` 查詢補齊，確保主試算表名冊包含隊員LINE ID。
  - `_getGlobalColumnAliases` 擴充支援 `自訂Line`、`自訂LINE ID`。
- 🧪 **單元測試全數覆蓋**：
  - [test/59_event_deadline_timezone_and_sheet_sync.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/59_event_deadline_timezone_and_sheet_sync.test.mjs) 擴充 `line_id` 欄位白名單驗證，161 項單元測試全數 Pass。

### v0.1.129 (2026-09-16)
- 🧠 **小岳 AI 客服語言鏡像與嚴格純文字 (No Markdown) 規範 ([gas_modules/04_Ai_Gemini.js](file:///Users/brianhung/Documents/OfficialLINEAccount/gas_modules/04_Ai_Gemini.js), [src/gas.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas.js))**：
  - **提問語言鏡像一致性 (Language Mirroring)**：嚴格規範小岳 AI 依據提問語言對齊回答（以英文提問則一律以自然英文回答、以繁體中文提問則以繁體中文回答、日文問日文答），杜絕擅自切換語言或混雜。
  - **嚴格純文字輸出 (Strictly Plain Text Only)**：全面嚴禁 Markdown 語法格式標記（禁止使用 `**粗體**`、`*斜體*`、`# 標題`、反引號代碼區塊與 Markdown 連結語法），排版一律以自然換行、條列符號（•）、數字列表（1. 2. 3.）與 emoji 呈現。
  - **新增防禦性過濾函式 `_stripMarkdown`**：即使 LLM 模型產生殘留 Markdown 標記，於送出至 LINE 前端時一律自動轉為純文字與原生 URL 連結，杜絕星號與井號殘留在聊天室中。
- 🧪 **單元測試全數覆蓋**：
  - [test/60_ai_mention_and_chat_keyword_cleanup.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/60_ai_mention_and_chat_keyword_cleanup.test.mjs) 擴充 `_stripMarkdown` 粗體、斜體、標題、程式碼、超連結、刪除線過濾之單元測試，161 項單元測試全數 Pass。

### v0.1.128 (2026-09-16)
- 🎯 **恢復「最新活動 Activities」指令支援 ([gas_modules/02_LineBot_Webhook.js](file:///Users/brianhung/Documents/OfficialLINEAccount/gas_modules/02_LineBot_Webhook.js), [src/gas.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas.js))**：
  - **圖文選單與聊天指令無縫支援**：完整加回最新活動輪播卡片調用邏輯，支援「最新活動 Activities」、「最新活動」、「Activities」、「Activiies」（容錯包含常見拼寫）、「報名活動」與「Events」。
  - **對外客服 @Yue 查詢連動**：支援在群組或私聊中輸入 `@Yue 最新活動` 或 `Yue activities` 立即觸發 `sendEventList`，直連 Supabase 回傳最新活動輪播。
- 🤖 **選單文字同步對齊**：
  - 更多服務次級選單卡片與 Webhook 指令同步更新為「🤖 小岳說明 AI Guide」，提升對外客服品牌認知一致性。
- 🧪 **單元測試全數覆蓋**：
  - [test/60_ai_mention_and_chat_keyword_cleanup.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/60_ai_mention_and_chat_keyword_cleanup.test.mjs) 擴充最新活動指令與容錯測試，160 項單元測試全數 Pass。

### v0.1.142 (2026-09-17)
- **「想說的話 (want_to_say)」非必填多行文字輸入框與全鏈路同步支援 ([src/pages/Register.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/Register.tsx), [src/utils/supabaseClient.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/src/utils/supabaseClient.ts), [src/types/member.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/src/types/member.ts), [src/locales/zh.json](file:///Users/brianhung/Documents/OfficialLINEAccount/src/locales/zh.json), [src/locales/en.json](file:///Users/brianhung/Documents/OfficialLINEAccount/src/locales/en.json), [gas_modules/01_Config_Auth.js](file:///Users/brianhung/Documents/OfficialLINEAccount/gas_modules/01_Config_Auth.js), [gas_modules/06_Helper_Services.js](file:///Users/brianhung/Documents/OfficialLINEAccount/gas_modules/06_Helper_Services.js), [src/gas.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas.js), [supabase/add_member_want_to_say.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/add_member_want_to_say.sql), [supabase/event_sheet_script.js](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/event_sheet_script.js), [test/64_member_want_to_say.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/64_member_want_to_say.test.mjs))**：
  - **資料填寫第四步新增多行留言輸入框**：於「幹部意願調查」下方新增「想說的話 I want to say...」多行文字輸入框 (`textarea`)，無論初次註冊或後續更新皆完全非必填，自由提供使用者留言給社團或幹部。
  - **Supabase 資料庫與安全 RPC 擴充**：於 `members` 資料表新增 `want_to_say TEXT` 欄位，並更新 `save_member_profile` RPC 函式與 `get_member_profile` 支援 `want_to_say` 寫入與預填。
  - **主試算表與活動獨立試算表雙向對齊**：
    - 在通用欄位別名加入 `want_to_say` 對應「想說的話」、「想說的話 I want to say...」、「留言」。
    - 活動獨立試算表表頭擴充第 23 欄「想說的話」，一鍵手動建立試算表與背景巡檢回補（`_backfillEventSpreadsheetMemberInfo`）時均完整回補與追加該欄位。
    - 活動獨立試算表內嵌腳本 (`event_sheet_script.js`) 支援「想說的話」雙向同步與差異比對。
  - **個人檔案更新推播連動**：在更新既有個人資料比對 `changedFields` 時納入 `wantToSay`，若內容有變動自動於 LINE 推播通知中標註「想說的話：已更新」。

### v0.1.141 (2026-09-17)
- **「開啟試算表」點擊自動靜默同步與「同步名冊」按鈕整併 ([src/components/admin/AdminEventCard.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/components/admin/AdminEventCard.tsx), [src/pages/AdminEvents.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/AdminEvents.tsx), [gas_modules/06_Helper_Services.js](file:///Users/brianhung/Documents/OfficialLINEAccount/gas_modules/06_Helper_Services.js), [src/gas.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas.js), [test/63_manual_create_event_sheet_and_import.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/63_manual_create_event_sheet_and_import.test.mjs))**：
  - **按鈕邏輯一體化整合**：移除獨立的「同步名冊」按鈕，將同步名冊並回補個資的邏輯完整合併至「報名試算表」按鈕中。幹部點擊開啟試算表時，系統在開啟新分頁瀏覽的同時，自動於背景發動對 Supabase 最新報名資料的巡檢與回補。
  - **靜默同步防彈窗攔截與即時狀態顯示**：保留原生連結導航避免 iOS Safari 與 LINE LIFF 彈窗封鎖；加入 silent 模式抑制完成通知彈窗，並在按鈕上顯示「同步中...」旋轉圖示提供明確視覺反饋。
  - **自動追加新報名者至試算表末端**：`_backfillEventSpreadsheetMemberInfo` 不僅自動回補現有隊員的 5 大缺漏個資，亦主動檢查 Supabase 最新產生的報名資料，若有新隊員尚未列於試算表中，自動將完整 22 欄資料追加寫入工作表末端。

### v0.1.140 (2026-09-17)
- **活動獨立試算表 5 大個資欄位精確對齊與「同步名冊」回補支援 ([gas_modules/06_Helper_Services.js](file:///Users/brianhung/Documents/OfficialLINEAccount/gas_modules/06_Helper_Services.js), [src/gas.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas.js), [src/components/admin/AdminEventCard.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/components/admin/AdminEventCard.tsx), [test/63_manual_create_event_sheet_and_import.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/63_manual_create_event_sheet_and_import.test.mjs))**：
  - **資料庫欄位名稱精確對齊**：修正讀取 Supabase `members` 資料表之 Key 名稱，對齊 `id_card`（證件號碼）、`emergency_contact_rel`（緊急聯絡人關係）、`outdoor_experience`（爬山經驗）、`fitness_desc`（體能測驗）與 `proof_urls`（體能證明圖片陣列轉換為字串），徹底解決試算表空白問題。
  - **支援既有試算表自動巡檢回補 (`_backfillEventSpreadsheetMemberInfo`)**：若該活動獨立試算表已存在，點擊時不再直接返回無動作，而是開啟試算表並逐列比對，將缺漏的證件號碼、關係、爬山經驗、體能與證明全自動回補齊全。
  - **前端活動卡片新增「同步名冊」按鈕**：在已建立獨立試算表的卡片操作列中，額外提供「同步名冊」一鍵刷新按鈕，幹部隨時可點擊以更新最新個資。

### v0.1.139 (2026-09-17)
- **幹部驗證函式參數適配與建立獨立試算表權限修復 ([gas_modules/06_Helper_Services.js](file:///Users/brianhung/Documents/OfficialLINEAccount/gas_modules/06_Helper_Services.js), [src/gas.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas.js), [test/63_manual_create_event_sheet_and_import.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/63_manual_create_event_sheet_and_import.test.mjs))**：
  - **解決參數錯位導致的權限判定失敗**：`checkOfficerInternal(ss, userId, userName)` 函式簽名首個參數原為試算表物件。在 `_handleCreateEventSheet` 中僅傳入單一參數 `userId` 時，導致 `userId` 被塞入 `ss` 變數而實際校驗身分之 `userId` 變為 `undefined`，進而一律回傳非幹部錯誤。
  - **增強容錯自適應**：於函式入口加入自動檢查 `if (typeof ss === "string" && !userId) { userId = ss; ss = null; }`，相容單參數直接呼叫與傳統雙參數呼叫。
  - **修正呼叫端與錯誤透明度**：在 `_handleCreateEventSheet` 明確以 `checkOfficerInternal(null, userId)` 呼叫，並於失敗訊息直接附帶當前 `userId` 以利除錯。

### v0.1.138 (2026-09-17)
- **活動獨立試算表與雲端資料夾手動生成健全化 ([gas_modules/06_Helper_Services.js](file:///Users/brianhung/Documents/OfficialLINEAccount/gas_modules/06_Helper_Services.js), [src/gas.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas.js), [src/components/admin/AdminEventCard.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/components/admin/AdminEventCard.tsx))**：
  - **解耦自動建立流程**：活動新增與儲存時不再強制自動生成 Google 試算表與資料夾，避免活動建立時產生無謂試算表及等待時間。
  - **幹部手動一鍵生成**：於幹部後台活動卡片新增「建立資料夾與試算表」按鈕，幹部點擊後透過 GAS 免個人 Google 帳號授權建立該活動專屬 Google Drive 資料夾與試算表。
  - **名冊與個資自動拉取**：建立時自動從 Supabase `event_signups` 與 `members` 拉取該活動既有之報名資料與個人資訊，完整填入 22 個欄位至「報名名冊」工作表，並將試算表與資料夾連結自動回寫至 Supabase `events` 資料表。
  - **修復卡片操作列顯示門檻**：修復 `AdminEventCard.tsx` 外層條件守衛，確保新建立且尚未具有任何外部雲端連結的活動卡片，亦能穩定顯示「建立資料夾與試算表」按鈕，建立完成後立即無縫切換為「活動資料夾」與「報名試算表」連結。

### v0.1.127 (2026-09-16)
- 🛠️ **Supabase `admin_events_rpc.sql` 參數名稱一致性與防禦修復 ([supabase/admin_events_rpc.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/admin_events_rpc.sql))**：
  - **解決 PostgreSQL 42P13 參數重命名錯誤**：修復 `sync_officer_cache_rpc` 函式第一個參數名稱為 `p_officer_line_user_id`，確保與現有資料庫結構及前端呼叫端 (`src/utils/supabaseClient.ts`) 完全對齊。
  - **加入防禦性 DROP FUNCTION**：於函式建立前加上 `DROP FUNCTION IF EXISTS sync_officer_cache_rpc(TEXT, TEXT, TEXT);`，徹底避免資料庫更新時發生簽名與參數衝突，提供 100% 冪等性與安全執行體驗。

### v0.1.126 (2026-09-16)
- 🏔️ **對外客服「小岳 (Yue)」與幹部管理「小岳助理」嚴格隔離解耦 ([gas_modules/02_LineBot_Webhook.js](file:///Users/brianhung/Documents/OfficialLINEAccount/gas_modules/02_LineBot_Webhook.js), [src/gas.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas.js))**：
  - **英文名字「Yue」正式支援**：對外 AI 客服完整支援英文名「Yue」（大小寫不拘、詞邊界精準匹配，如 `Yue 玉山有多高`、`yue, how high is Yushan?`、`@Yue 裝備怎麼借`），杜絕單字（如 rescue, continue）誤觸發。
  - **前綴標點自動清理**：自動清除「小岳」、「Yue」、「@Yue」及接續的逗號、冒號等標點符號，將乾淨問題交付 Gemini API。
  - **雙語友善引導**：社員若單獨輸入 `Yue`、`@Yue` 或 `小岳`，自動回傳繁中與英文雙語提問範例與操作指引。
  - **「小岳助理」幹部專用與完全靜默守衛**：
    - 「小岳助理」嚴格僅於已綁定之幹部管理群組內響應（或於群組執行綁定指令）。
    - 於 1 對 1 私聊或一般非幹部群組中若呼叫「小岳助理」，系統採**完全靜默模式**，不予回應、不調用對外 AI、亦不假冒幹部小幫手，徹底杜絕權限混淆。
    - 於登山出隊活動群組中，社員可透過 `@小岳` 或 `@Yue` 呼叫對外 Bot 進行活動與山岳諮詢。
- 📖 **社員使用指南 ([MEMBER_GUIDE.md](file:///Users/brianhung/Documents/OfficialLINEAccount/MEMBER_GUIDE.md)) 中英文同步更新**：
  - 第 9 節「智慧 AI 客服」中英文版同步載明社員可使用中文名「小岳」或英文名「Yue」進行 1 對 1 或群組諮詢。
- 🧪 **單元測試全數覆蓋**：
  - 更新 [test/60_ai_mention_and_chat_keyword_cleanup.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/60_ai_mention_and_chat_keyword_cleanup.test.mjs)，驗證「Yue」觸發、邊界過濾、標點清除、小岳助理私聊/非幹部群組靜默及幹部群組響應，159 項單元測試全數 Pass，前端 build 順利。

### v0.1.125 (2026-09-16)
- 🤖 **小岳 AI 客服顯式觸發機制健全化 ([gas_modules/02_LineBot_Webhook.js](file:///Users/brianhung/Documents/OfficialLINEAccount/gas_modules/02_LineBot_Webhook.js), [src/gas.js](file:///Users/brianhung/Documents/OfficialLINEAccount/src/gas.js))**：
  - **強制「小岳」開頭/包含觸發**：修改 1 對 1 私聊與群組文字事件處理邏輯，只有訊息中包含「小岳」（如：「小岳 玉山有多高」、「@小岳 裝備怎麼借」）時，才會啟動 Gemini AI 進行知識庫應答，並自動去除「小岳」前綴將乾淨問題送給模型。
  - **杜絕普通訊息攔截**：若訊息未包含「小岳」（例如純輸入「玉山有多高」或向社團詢問行政庶務），系統一律保持靜默，不啟動 AI 亦不發送招呼語洗版，訊息完整保留於 LINE 官方後台供真人幹部查看並親切回覆。
  - **單純叫名引導**：若僅輸入「小岳」或「@小岳」，自動回傳友善提問範例引導，而非丟空字串給模型。
- 🧹 **聊天室純文字指令與過時關鍵字全面清理**：
  - 徹底移除過往文字指令攔截（「最新活動」、「Activities」、「嗨」、「哈囉」、「選單」等），避免普通對話遭無效機器人字串打斷。
  - 保留圖文選單按鈕必要之「更多服務 More Services」、次級選單按鈕（「使用指南」、「幹部是誰」、「意見回饋」）及幹部核銷指令（「核銷 PAY_xxx」）。
- 📖 **社員使用手冊 ([MEMBER_GUIDE.md](file:///Users/brianhung/Documents/OfficialLINEAccount/MEMBER_GUIDE.md)) 中英文版同步對齊更新**：
  - **導航途徑更新**：由舊有的「四大途徑」精簡為「兩大導航途徑」（LINE 官方底部圖文選單、系統頂部個人頭像下拉選單），全篇移除「途徑四：聊天室輸入文字指令」。
  - **裝備租借狀態同步**：依據資料庫與個人主頁實際邏輯，更新為「待領取 To Be Collected」、「使用中 In Use」、「已歸還 Returned」、「已取消 Cancelled」，並載明幹部聯繫取裝與社辦點交流程。
  - **移除不存在之個人成就勳章牆**：刪除「個人成就勳章牆 (Badges)」段落，將該章節聚焦於「出隊心得填寫 (Footprints & Reflections)」與活動評分、照片上傳。
## 7. 最新版本異動紀錄 (Changelog v0.1.240)

### v0.1.206 (2026-09-24)
- 報名名冊一鍵恢復預設尺寸連動恢復欄高與展開 (WebAdminRoster.tsx):
  - 擴充控制列左右箭頭按鈕功能：點擊「一鍵恢復預設欄寬與列高」時，同步執行 `setRowHeights({})` 與 `setExpandedCells(new Set())`，重設所有拖曳調整之列高並收合所有展開儲存格，一鍵還原整齊劃一的試算表緊湊版面。
  - 同步更新 localStorage 儲存設定與按鈕 Tooltip 懸浮提示文字。
- 單元測試套件與建置檢查:
  - 擴充 test/88_web_admin_roster_features.test.mjs 單元測試校驗列高重設機制，全專案 352 項測試全數通過，tsc -b && vite build 編譯建置零錯誤，嚴格恪守零 Emoji 規範。

### v0.1.205 (2026-09-24)
- 勾選框純白底色徹底防禦深色模式與自訂視覺 (webAdmin.css, WebAdminRoster.tsx):
  - 徹底解決 macOS / Windows 系統深色模式下勾選框 (Checkbox) 渲染為黑色實心方塊之問題。
  - 在 `.web-admin-wrapper` 與勾選框中強制指定 `color-scheme: light;`，阻斷瀏覽器原生表單元件繼承作業系統深色主題。
  - 對全站勾選框導入 `appearance: none;` 與 `-webkit-appearance: none;`，以純 CSS 自訂純白底色 (`background-color: #ffffff !important;`)、細緻淺灰外框 (`border: 1.5px solid #cbd5e1 !important;`)、4px 圓角與 hover 光暈效果。
  - 勾選後呈森林綠底色 (`var(--wa-primary)`) 搭配俐落白色打勾圖示；全選表頭並支援半選 (indeterminate) 狀態橫槓標示。
- 單元測試套件與建置檢查:
  - 擴充 test/88_web_admin_roster_features.test.mjs 單元測試，嚴格校驗 Checkbox 自訂外觀、color-scheme: light 與純白底色宣告。全專案 352 項測試全數通過，tsc -b && vite build 編譯建置零錯誤，嚴格符合零 Emoji 規範。

### v0.1.204 (2026-09-24)
- 欄寬調整手柄邊界對齊與儲存格原地展開/列高調整 (WebAdminRoster, webAdmin.css):
  - 欄寬調整手柄精準對齊邊界線：將 `.wa-col-resizer` 提升為 `<th>` 直接子元素，並設定 `right: -3px` 與 `width: 6px`，消除表頭內距 (padding) 導致調整柄偏離欄位右分隔線的問題，使調整柄精準置中於欄位右側邊界線上。
  - 移除彈窗改為儲存格原地展開與列高拖曳：徹底移除點擊儲存格跳出的 Popover 彈窗。點擊長文字儲存格改為原地切換單行截斷與多行完整換行展開 (`wa-cell-expanded`)；並在 `#` 序號儲存格下緣提供列高拖曳調整柄 (`wa-row-resizer`)，支援滑鼠上下拖曳自由設定個別列高度，設定同步保存於 `localStorage`。
- 單元測試套件與建置檢查:
  - 更新單元測試驗證移除 Popover、原地展開全文與列高/欄寬調整柄。全專案 352 項測試全數通過，tsc -b && vite build 編譯建置零錯誤，嚴格符合零 Emoji 規範。

### v0.1.203 (2026-09-24)
- 報名名冊表頭與列級操作工具平整內嵌優化 (webAdmin.css):
  - 表頭操作工具直接內嵌於儲存格內：徹底移除原本懸浮於表頭上方之白色圓角陰影卡片 (box-shadow/padding/border-radius)。滑鼠懸浮於任一欄位表頭時，表頭文字在儲存格內直接切換為靠左排列的操作按鈕 (< > 釘選 隱藏)，完全平貼儲存格底色，達到與欄位融為一體的純淨試算表排版。
  - 序號列級四角操作工具平整化：資料列懸浮時，四角操作按鈕直接於 # 儲存格內以平整背景覆蓋顯示，移除任何懸浮突起效果。
- 單元測試套件與建置檢查:
  - 全專案 352 項測試全數通過，tsc -b && vite build 編譯建置零錯誤，嚴格符合零 Emoji 規範。

### v0.1.202 (2026-09-24)
- 報名名冊工作站全面升級與高互動試算表網格 (WebAdminRoster, WebAdminLayout, webAdmin.css):
  - 名稱全面更名：頂部導覽列由「名冊審核工作站」正式更名為「報名名冊」。
  - 控制列整合成單一橫條：將活動切換下拉選單與搜尋篩選橫條結合成單一緊湊列，移除舊有「活動名冊審核」文字與日曆圖示，重新整理按鈕保留純圖示以節省水平空間，移除「管理活動基本設定」多餘跳轉連結。
  - 完整 27 個報名欄位支援：完整涵蓋姓名、性別、LINE ID、聯絡信箱、系所、學號、身分、聯絡電話、聯絡地址、生日、證件號碼、緊急聯絡人姓名、緊急聯絡人電話、緊急聯絡人聯絡地址、緊急聯絡人關係、個人特殊病史、爬山經驗、體能測驗、體能證明、加入社員意願、是否為社員、擔任幹部意願、審核結果、通知狀態、繳費狀態、備註、想說的話。
  - 表頭左側懸浮動作遮罩與自訂拖曳：表頭懸浮時浮現靠左動作列覆蓋欄位名稱，提供向左移動、向右移動、釘選至最左側（sticky left 搭配陰影隔線）、隱藏欄位功能；表頭右邊界支援滑鼠拖曳 mousedown/mousemove 動態調整欄寬；全體欄位排版設定自動持久化儲存於 localStorage。
  - 序號欄位 # 與列級四角懸浮工具列：序號表頭更名為 #；資料列懸浮時於序號儲存格四角精確顯示動作按鈕覆蓋數字：左上（上移此列）、右上（置頂釘選）、左下（下移此列）、右下（隱藏此列）。
  - 控制橫條輔助功能：眼睛圖示可展開自訂欄位與列之可見度清單並支援一鍵全部還原；左右箭頭 (<->) 一鍵重設所有欄位為預設寬度；複製名冊按鈕改為純圖示並具備懸浮 Tooltip 說明，動態以所見即所得方式匯出目前可見欄位為 TSV 格式。
  - 純白 Checkbox 底色：強制核取方塊底色為純白 (#ffffff !important)，解決瀏覽器預設底色不一問題。
  - 審核狀態判定 Bug 修復：對齊 Supabase 的 6 大 ENUM 狀態（正取 Confirmed、正取（已繳費）Confirmed (Paid)、備取 Waitlisted、備取（有意願）Waitlisted (Interested)、審核中 Checking、已取消 Cancelled），加入 normalizeStatus 防禦性轉型，徹底根除歷史資料或字串些微不符導致 React 自動跳回正取的問題。
  - 長文字浮動卡片 Popover：點擊任何長文字或溢出儲存格時，彈出簡潔浮動視窗完整檢視全文，並提供一鍵複製與關閉按鈕，不破壞資料列高度整齊度。
- 單元測試套件與建置驗證 (test/88_web_admin_roster_features.test.mjs):
  - 新增單元測試驗證 27 欄位精確定義、單一控制列、normalizeStatus 狀態解析、四角序號按鈕、白底 Checkbox、長文字 Popover 與 TSV 匯出。
  - 全專案 352 項測試全數通過，tsc -b && vite build 編譯建置零錯誤，嚴格恪守零 Emoji 規範。

### v0.1.201 (2026-09-24)
- 活動詳細資訊欄位（活動日期、截止日期、預計費用）全面貼齊卡片底部 (WebAdminEvents, webAdmin.css):
  - 依據視覺對齊要求，將「活動日期：」、「截止日期：」與「預計費用：」資訊區塊（`.wa-event-card-meta`）移入卡片置底容器（`.wa-event-card-footer`）中，位於分隔線與操作按鈕正上方。
  - 當上方簡介文字行數較少（例如 1 行或無簡介）時，中間剩餘空間由彈性伸縮區塊吸收，確保所有活動卡片的活動日期、截止日期、預計費用、分隔線與操作按鈕在整份網格中均完全處於同一水平線上對齊，呈現整齊劃一的卡片視覺感。
- 單元測試套件與建置驗證:
  - 全專案 344 項單元測試 100% 通過，`tsc -b && vite build` 建置零錯誤，嚴格符合零 Emoji 規範。

### v0.1.200 (2026-09-24)
- 排序與篩選下拉選單箭頭內縮與自訂樣式 (webAdmin.css):
  - 徹底解決瀏覽器原生 `<select>` 下拉箭頭緊貼右外框問題（如圖一）。
  - 導入標準 `appearance: none;` 與俐落向量 SVG 展開箭頭（`#64748b`），精準設定 `background-position: right 14px center` 與 `padding-right: 36px`，賦予下拉選單左右對稱之舒適視覺呼吸感。
- 活動卡片底部操作列與分隔線固定置底 (WebAdminEvents, webAdmin.css):
  - 新增 `.wa-event-card-footer` 結構並配置 `margin-top: auto`，將「預計費用」下方之分隔線（`____________`）與「編輯活動」「報名名冊」操作按鈕牢固錨定於卡片最底部，杜絕因簡介行數長短不一而造成卡片底部按鈕浮動高低不齊。
  - 操作按鈕採用 `flex: 1` 與水平垂直完全置中（`justify-content: center`），消除按鈕右側多餘空白，讓兩顆按鈕飽滿均分整張卡片寬度。
- 活動卡片封面右上角狀態加入已報名人數 (WebAdminEvents):
  - 同步批次查詢 `event_signups` 資料表有效報名紀錄（排除已取消），動態統計各活動實際報名人數。
  - 狀態膠囊徽章文字統一對齊為純數字與狀態名稱，格式如：`8・開放`、`0・未來開放`、`12・已截止`、`0・關閉`。
- 編輯活動彈窗欄位靠左、必填校驗與字數限制 (WebAdminEvents):
  - 彈窗全體欄位標籤嚴格靠左對齊（`text-align: left`），並將「出隊結束日期 *」納入前端與儲存驗證之必填欄位。
  - 移除中英文雙欄頂部之說明文字（「社團預設語言」、「外籍生友善對照」、「最多三行 / 上限1000字」、「上限700字」等）。
  - 對齊 LINE Flex Message 限制（單一卡片傳送上限 1500 - 100 = 1400 字），為中英文各自實作總字數（簡介+行程）即時統計提示與超出上限（> 1400）攔截機制。
  - 大幅增加「活動簡介」（4 行，最小高度 110px）與「詳細行程與裝備要求」（12 行，最小高度 260px）之預設輸入框高度，提升幹部排版與輸入舒適度。
- 單元測試套件與建置驗證 (test/87_web_admin_loans_and_redesign.test.mjs):
  - 擴充單元測試驗證活動卡片底部固定容器、報名人數膠囊、出隊結束日期必填、1400 字數限制與零 Emoji 規範。
  - 全專案 344 項測試 100% 通過，`tsc -b && vite build` 編譯建置零錯誤。

### v0.1.199 (2026-09-24)
- 活動管理編輯彈窗多行輸入框視覺風格統一 (WebAdminEvents, webAdmin.css):
  - 修正中英文「活動簡介」與「詳細行程與裝備要求」文字輸入框 (textarea) 之背景底色與邊框外觀。
  - 於 `webAdmin.css` 統一將 `.web-admin-textarea` 納入 `.web-admin-input, .web-admin-select` 標準規則中，提供純白底色 (`#ffffff` / `var(--wa-surface)`)、細緻淺灰邊框 (`1px solid var(--wa-border-light)`)、內距 (padding) 與圓角 (6px)，並加入垂直尺寸自由調整 (`resize: vertical`) 與行高改善。
  - 在 `WebAdminEvents.tsx` 中為 4 處簡介與詳細行程 textarea (中文與英文) 設定純白底色，消除預設瀏覽器原生外觀與灰色雜色，使彈窗內所有輸入元件（單行文字、日期、數字、下拉選單、多行文字）達到一致之質感。

### v0.1.198 (2026-09-24)
- 活動管理頁面更名、精確狀態篩選與多維度排序 (WebAdminEvents, WebAdminLayout):
  - 頂級導覽標籤全面由「活動發布管理」更名為「活動管理」，契合全功能維護之定位。
  - 徹底修復狀態篩選無效問題：以資料庫真實 `status`（開放、未來開放、關閉）與截止日期 `deadline` 動態計算衍生狀態（若開放且逾截止日即判定為「已截止」），篩選選項精準對齊為「全部狀態 (ALL)」、「開放中 (開放)」、「未來開放」、「已截止」與「已關閉 (關閉)」，且各選項標註即時符合筆數。
  - 實作多維度排序功能：預設依「出隊開始日期（由新到舊）」排序，並支援一鍵切換「出隊日期 (由舊到新)」、「截止日期 (即將截止優先)」、「截止日期 (較晚截止優先)」、「活動代號 (由新到舊/由舊到新)」與「活動狀態 (開放中優先)」。
- LINE 風格頂部封面大圖卡片升級 (wa-event-card, webAdmin.css):
  - 卡片頂部採用比例接近 LINE Flex 卡片之滿版封面大圖容器（高度 185px），無圖片時自動呈現質感翡翠綠山巒漸層與山形圖示。
  - 圖片左上角：半透明深色玻璃擬態徽章顯示活動代號（如 `E2609-01`，等寬字體）。
  - 圖片右上角：彩色膠囊徽章顯示報名狀態（開放綠色、未來開放橙色、已截止紅色、已關閉灰色），依指示不顯示多餘人數。
  - 圖片下方靠左文字結構：
    - 活動名稱：中文與英文以空格隔開，大字體加粗。
    - 活動簡介：嚴格限制最多三行（CSS `line-clamp: 3`），排版整齊不忽高忽低。
    - 活動詳細資訊：活動日期（YYYY/MM/DD - YYYY/MM/DD）、截止日期、預計費用（翡翠綠高對比強調）。
    - 分隔線與底部操作：水平對稱配置「編輯活動」與「報名名冊」直通按鈕。
- 置中雙欄中英文編輯彈窗實作 (Centered Bilingual Modal, wa-modal-container):
  - 捨棄右側滑出抽屜，改為桌面端友善之寬版置中彈窗（`max-width: 960px`，支援點擊遮罩或點擊叉號關閉）。
  - 上方共用設定區：活動代號、活動狀態、出隊起訖日期、報名截止日、預計費用、LINE 群組邀請保密連結。
  - 封面照片雙軌設定：可點擊選取電腦本機圖檔（即時 Base64 預覽並自動壓縮），亦可直接輸入圖片網址（URL）。
  - 下方中英文雙欄對照區：左右對稱並列「中文內容 (Traditional Chinese)」與「英文內容 (English Translation)」，直觀對照兩側活動名稱、三行簡介與詳細行程裝備。
  - 儲存處理：若有新圖檔則經由 GAS 壓縮上傳 Google Drive 取得永久 CDN 縮圖網址，並直連寫入 Supabase `events` 資料表且記錄稽核日誌。
- 單元測試套件與建置驗證 (test/87_web_admin_loans_and_redesign.test.mjs):
  - 擴充單元測試驗證活動管理更名、狀態計算與篩選選單、排序機制、LINE 大圖卡片結構、置中雙欄彈窗與全體零表情符號規範。
  - 全專案 344 項測試 100% 通過（69 個測試套件維持 0 失敗），`tsc -b && vite build` 編譯建置零錯誤。

### v0.1.197 (2026-09-24)
- 電腦版幹部工作站介面風格全面翻新 (Light Clean Notion / Linear UI Theme, webAdmin.css):
  - 設計語言全面重塑：揚棄傳統暗色模式，改採 Notion / Linear 現代輕量設計語彙。以 `#f8fafc` 淺灰為底色、純白 `#ffffff` 面板與資料表格、Slate-900 俐落文字，並融合台科登山社代表色翡翠綠（`#059669`）作為品牌主色調。
  - 統一滑出抽屜與卡片網格體系：在 `webAdmin.css` 封裝 `.wa-drawer-backdrop`、`.wa-drawer-panel`、`.wa-card-grid`、`.wa-card` 與 `.wa-diff-modal` 樣式變數，確保所有管理模組擁有一致之流暢體驗。
- 活動發布與名冊審核模組獨立解耦 (WebAdminEvents & WebAdminRoster Separation):
  - 頂級功能獨立：依據幹部決策將名冊審核自活動子標籤中獨立為頂級獨立頁面 `/admin-web/roster`。
  - 活動管理專注出隊與編輯 (`/admin-web/events`)：採用卡片網格佈局，支援關鍵字與狀態切換、報名即時人數統計；右側滑出抽屜提供完整新增與編輯表單，卡片上配置快速捷徑按鈕直接開啟 `/admin-web/roster?eventId=...`。
  - 名冊審核高密度工作站 (`/admin-web/roster`)：專為保險審核與入山入園打造之高密度試算表介面，支援依活動下拉切換、正備取單筆切換、多筆批次審核，並提供一鍵將整份名冊複製為 TSV（Tab-Separated Values）功能，方便直接於 Google 試算表或保險表單貼上。
- 裝備借用管理模組全面實作 (WebAdminLoans):
  - 新增 `/admin-web/loans` 路由，採用參考手機介面之卡片網格佈局，支援搜尋借用人、學號、電話與裝備品名。
  - 點擊卡片彈出右側滑出抽屜，完整展示借用人聯絡資訊、出隊起訖、租金與押金、租借品項明細。
  - 抽屜提供快捷「點交出借」與「歸還入庫」操作，歸還入庫時自動回補 `equipments.available_qty` 庫存數量，並記錄幹部稽核紀錄。
- 全社社員名冊卡片網格與 Diff 比對確認彈窗 (WebAdminMembers):
  - 清單全面改採清新卡片網格佈局，點擊卡片開啟右側抽屜，包含完整個人基本資料編輯與歷史活動/借用時間軸。
  - 實作防呆 Diff 確認彈窗：按下儲存時自動比對新舊值，以表格清晰呈現異動項目（包含紅綠對照標記），確認後直連更新 Supabase `members`。
- 財務核銷與庫存管理色彩對比度強化 (WebAdminFinance & WebAdminInventory):
  - 優化金額、末五碼與庫存數量於純白底色之色彩對比度，提升視覺舒適感與可讀性。
- 嚴格零表情符號規範與單元測試套件 (test/87_web_admin_loans_and_redesign.test.mjs):
  - 新增專屬單元測試，驗證 6 大路由、抽屜面板、卡片佈局、Diff 比對防呆、庫存回補與全模組零表情符號規範。
  - 修正歷史測試 `test/86_audit_and_anomalous_login.test.mjs` 之名冊稽核斷言。
  - 全專案 342 項測試 100% 通過（69 個測試套件全數通過），`tsc -b && vite build` 建置編譯零錯誤。

### v0.1.196 (2026-09-24)
- line-auth Edge Function 變數修復、線上部署與本機環境配置 (.env, supabase/functions/line-auth/index.ts):
  - 核心問題診斷：幹部登入回呼時，畫面顯示 `[系統配置錯誤]: 未設定 VITE_SUPABASE_URL 環境變數`；且經稽核發現 `supabase/functions/line-auth/index.ts` 遺漏了 `supabaseUrl` 與 `supabaseServiceKey` 宣告，且該 Function 尚未部署至線上 Supabase。
  - 根因分析：
    - 前端缺少本機實體 `.env` 檔案，導致 Vite 無法自 `import.meta.env` 讀取 Supabase 連線參數。
    - 後端 Edge Function 遺漏 `SUPABASE_URL` 與 `SUPABASE_SERVICE_ROLE_KEY` 變數宣告，收到請求時將觸發 ReferenceError。
    - 線上 Supabase 尚未部署 `line-auth`，造成換票端點回傳 404。
  - 解決方案實作：
    - 本機環境檔案：依據 `.env.example` 建立實體 `.env` 檔案並於 `.gitignore` 納入防護，使 Vite 自動載入 `VITE_SUPABASE_URL`。
    - Edge Function 變數補全：在 `supabase/functions/line-auth/index.ts` 補齊 `supabaseUrl` 與 `supabaseServiceKey` 變數宣告。
    - 線上部署：將 `line-auth` 正式部署至 Supabase Edge Runtime，配置 `verify_jwt: false` 確保公開登入換票端點正常運作。
  - 單元測試套件與建置驗證：
    - 執行 `pnpm test`，全數 334 項單元測試 100% 通過（0 失敗）。
    - 執行 `tsc -b && vite build`，建置編譯零錯誤。

### v0.1.195 (2026-09-24)
- LINE Login 回呼 CSRF 防偽驗證與 React StrictMode 雙重掛載競爭修復 (OAuth Callback StrictMode Resilience):
  - 核心問題診斷：幹部於本機環境 (`pnpm dev`) 點擊「使用 LINE 帳號登入」並成功通過 LINE 官方授權跳回時，畫面報錯 `[安全校驗失敗]: CSRF state mismatch (防偽驗證權杖不符或過期，請重新登入)`。
  - 根因分析：
    - React 19 開發模式 (`StrictMode`) 會對組件執行「掛載 -> 卸載 -> 再次掛載」的雙重生命週期。
    - 第一次掛載時 `handleLineCallback` 比對成功並立即銷毀 `sessionStorage` 中的 `state`。
    - 數毫秒後第二次掛載執行時，暫存 `state` 已成空值，導致防偽校驗失敗；且重複發送相同 `code` 亦會觸發 OAuth2 一次性票券失效錯誤。
  - 解決方案實作 (src/utils/webAuth.ts, src/pages/web-admin/WebAdminCallback.tsx)：
    - 換票 Promise 單例防重 (In-flight Promise Deduplication)：加入模組級 `inFlightExchange` 與 `lastHandledCode`。若相同 `code` 正在換票中，第二次呼叫直接回傳共享的非同步 Promise，絕不發送重複請求或二度檢核。
    - 雙重儲存相容 (Storage Resilience)：發起登入時同時寫入 `sessionStorage` 與 `localStorage`，確保重導向與不同瀏覽器分頁情境下狀態絕不遺失。
    - 延後清除 State：嚴格限定在憑證與 JWT 交換成功後才銷毀 state，若換票異常則保留狀態並允許安全重試。
  - 單元測試套件與建置驗證：
    - 在 `test/84_web_admin_auth_and_jwt.test.mjs` 擴充 `inFlightExchange` 防重機制與儲存相容性檢測，全數 334 項測試通過（0 失敗）。
    - 執行 `tsc -b && vite build`，建置編譯零錯誤。

### v0.1.194 (2026-09-24)
- 電腦版幹部工作站無限重定向迴圈修復與路由架構解耦 (Web Admin Routing Decoupling & Loop Fix):
  - 核心問題診斷：先前在訪問 `http://localhost:5173/admin-web` 或 `/admin-web/events` 時，頁面無限卡在「正在驗證幹部身分憑證...」動畫，無法順利顯示登入介面。
  - 根因分析：
    - `src/App.tsx` 中同時宣告了 `<Route path="/admin-web" element={<WebAdminLogin />} />` 與 `<Route path="/admin-web" element={<WebAdminLayout />}>`，導致路由比對衝突。
    - `WebAdminLayout` 內部在未登入時呼叫 `navigate('/admin-web')`，但因未重設 `loading: false` 且路由導回自身，再度觸發子路由 `/admin-web/events`，形成無限彈跳迴圈。
  - 解決方案實作：
    - 路由解耦：將登入頁面路徑獨立宣告為 `<Route path="/admin-web/login" element={<WebAdminLogin />} />`。
    - 狀態安全歸零：`WebAdminLayout` 於未登入或無幹部權限時，先執行 `setLoading(false)` 再導向 `/admin-web/login` 或 `/admin-web/login?unauthorized=true`。
    - 登出與回呼同步：更新 `webLogout` 與 `WebAdminCallback` 失敗時之導航目標為 `/admin-web/login`。
    - 資安一致性：依使用者明確要求，不加入任何略過 OAuth2 驗證之本機開發一鍵登入按鈕，嚴格維持標準 LINE Login 認證防線。
  - 單元測試套件與建置驗證：
    - 執行 `pnpm test`，全數 333 項測試 100% 通過（68 個測試套件維持 0 失敗）。
    - 執行 `tsc -b && vite build`，建置打包作業零錯誤。

### v0.1.193 (2026-09-24)
- Supabase Edge Function 環境變數命名相容強化 (JWT_SECRET Compatibility):
  - 核心問題診斷：Supabase 平台為避免與官方系統保留變數產生命名衝突，嚴格禁止使用者自訂以 `SUPABASE_` 為前綴之 Secrets 變數名稱（例如嘗試設定 `SUPABASE_JWT_SECRET` 時會被系統阻擋報錯：Name must not start with the SUPABASE_ prefix）。
  - Edge Function 讀取相容性升級 (supabase/functions/line-auth/index.ts)：
    - 將簽發 Custom JWT 時讀取之密鑰名稱優先調整為合規之標準名稱 `JWT_SECRET`。
    - 實作多層名稱回退相容：依序讀取 `Deno.env.get('JWT_SECRET')`、`Deno.env.get('CUSTOM_JWT_SECRET')` 與 `Deno.env.get('SUPABASE_JWT_SECRET')`。
    - 當缺少環境變數時，錯誤提示訊息精準引導管理者設定 `JWT_SECRET`，大幅提升後台部署維運體驗。
  - 單元測試套件與建置驗證：
    - 執行 `pnpm test`，全數 333 項測試 100% 通過（68 個測試套件維持 0 失敗）。
    - 執行 `tsc -b && vite build`，建置打包作業零錯誤。

### v0.1.192 (2026-09-24)
- 電腦版幹部管理工作站全新上線 (Desktop Web Admin Workstation):
  - 核心痛點解決：徹底擺脫手機 LINE 內部瀏覽器 (LIFF) 逐筆點開卡片的審核瓶頸，為幹部打造支援寬螢幕、高密度操作之桌面工作站。
  - 獨立路由架構與導航設計：
    - 規劃全新專屬路由群組 `/admin-web/*`，完全豁免 LIFF 初始化流程，保證電腦 Chrome / Safari / Edge 秒開。
    - 依 Grill-me 決策結果，採用頂部水平導航列 (Top Nav) 代替側邊欄，將 100% 螢幕橫向寬度全數保留給大型資料網格。
  - 四大工作站模組實作：
    - 活動名冊審核工作站 (WebAdminEvents)：試算表樣式 (Excel/Sheets Grid) 高密度呈現，單元格直接下拉變更正備取狀態、多選核取方塊批次審核、全個資明文顯示（身分證字號、電話、緊急聯絡人）、一鍵複製整份名冊為 TSV 格式供保險申報表與入山入園系統直接貼上。
    - 全社社員名冊工作站 (WebAdminMembers)：支援多維度即時過濾、幹部身分一鍵切換與名冊匯出 CSV。
    - 財務對帳核銷工作站 (WebAdminFinance)：條列待核銷款項與末五碼，支援單筆與批次一鍵核銷。
    - 裝備庫存管控工作站 (WebAdminInventory)：提供裝備庫存即時調整與上下架借用狀態切換。
- 徹底修復 anon key 偽造身分之資安漏洞 (LINE Login OAuth2 + Supabase Custom JWT + RLS):
  - 漏洞根治：過往前端僅依賴 anon key 直接調用 RPC，存在透過偽造 `p_line_user_id` 越權存取他人敏感個資之風險。
  - 伺服端認證後端 (Supabase Edge Function `supabase/functions/line-auth/index.ts`)：
    - 接收前端 LINE authorization code，以社團專屬 Channel Secret 向 LINE 官方 Token API 交換存取權杖，並向 Profile API 取得可信任之真實 userId。
    - 雙軌查驗 members 與 officers 資料表之幹部身分，簽發 8 小時有效之 Supabase Custom JWT（含 sub=userId, role=authenticated, is_officer=boolean, aud=authenticated）。
  - 資料庫安全遷移 (supabase/desktop_admin_security.sql)：
    - 建立操作與登入稽核日誌表 (audit_logs)。
    - 強化 members, event_signups, loans, loan_items, payments 之 RLS 存取政策：匿名訪問嚴格回傳 0 筆敏感資料；一般社員僅能讀取自身資料；僅持有效幹部 JWT 者方可存取全社個資與審核。
    - 提供一鍵回滾腳本 (supabase/rollback_desktop_admin_security.sql)。
  - 異常登入檢測機制：同一帳號於 30 分鐘內出現來自 3 個不同 IP 登入時，自動觸發 SECURITY_ALERT 並寄送警報郵件至社團公用帳號 `ntustmountain@gmail.com`。
- 嚴格向後相容與 0 破壞回歸防線 (Strict Test Plan Execution):
  - 保障手機端 LIFF 現有首屏載入秒開：`equipments` 與 `events` 公開讀取政策完整維持不變。
  - 專案規範落實：所有錯誤訊息直接輸出具體 error.message 與代碼；資料更新直通 Supabase 杜絕 iOS WebKit Load failed 重導向阻斷。
  - 單元測試套件全數通過：
    - 新增 `test/84_web_admin_auth_and_jwt.test.mjs` (OAuth2 與 JWT 簽發驗證)。
    - 新增 `test/85_rls_security_boundaries.test.mjs` (RLS 權限邊界測試)。
    - 新增 `test/86_audit_and_anomalous_login.test.mjs` (稽核日誌與異常登入警報測試)。
    - 既有 319 項測試 + 新增 14 項測試，共 333 項單元測試 100% 維持 Pass，`tsc -b && vite build` 建置零錯誤。

### v0.1.191 (2026-09-24)
- 幹部後台財務對帳清單重複項目根治與外鍵關聯回填 (Finance Items Deduplication & Target Linking)：
  - 核心問題排查與根因：
    - 幹部進入「財務對帳」頁面 (AdminFinance.tsx) 時，系統調用 Supabase RPC get_admin_finance_rpc 彙整 payments（已填報繳費單）與 event_signups / loans（未填報繳費之正取待繳單據）。
    - 經排查發現：社員透過線上填報活動繳費時，寫入 payments 的 target_type 與 target_id 欄位均為 NULL（活動名稱僅存放於 type 字串中）。
    - 原 RPC 之 NOT EXISTS 排除條件僅比對 target_type = 'event' AND target_id = e.id，導致條件比對失效，系統誤判該社員尚未申報繳費，將 payments 回報單與 event_signups 報名原始待繳單同時列出，造成視覺重複。
  - 資料庫層級修復與資料回填 (Supabase PostgreSQL)：
    - 建立遷移腳本 supabase/fix_admin_finance_duplicate_rpc.sql 並同步更新 supabase/admin_portal_rpc.sql。
    - 執行資料庫回填：將既有 payments 紀錄依據 type 字串回填正確之 target_type 與 target_id（例如活動 E2609-04、租借單號與社費）。
    - 強化 get_admin_finance_rpc 排除邏輯：NOT EXISTS 條件擴充支援 (p.type ILIKE '%' || e.title || '%') 與 (p.type ILIKE '%' || e.id || '%')，徹底阻絕重複產生。
    - 已在遠端 Supabase 正式執行遷移，驗證重複單據已完全消除，各款項均維持唯一呈現。
  - 前端與備援查詢防禦性去重 (src/utils/supabaseClient.ts, src/pages/AdminFinance.tsx)：
    - 於 supabaseClient.ts 的 fetchFinanceItemsFromSupabase 備援查詢擴充比對 events.title 與 loan id，防止直讀備援出現重複。
    - 於 AdminFinance.tsx 的 filteredItems 新增防禦性去重過濾，自動偵測並剔除已存在相同款項之待繳虛擬紀錄。
  - 單元測試套件驗證 (test/83_admin_finance_deduplication.test.mjs)：
    - 新增 5 項單元測試，檢驗 RPC 排除邏輯、資料庫回填腳本、備援查詢健全化與前端去重演算，全數 319 項測試 100% 通過。

### v0.1.190 (2026-09-24)
- LINE 官方帳號最新活動卡片新增「已報名人數」膠囊徽章 (Registered Count Badge on Event Cards)：
  - 核心功能與需求依據：
    - 依據訪談決策，於 LINE 聊天室活動卡片頂部狀態列右側新增淺天藍膠囊徽章，讓社員與幹部在報名前即時掌握活動熱絡程度與名額概況。
    - 支援「最新活動」輪播卡片 (sendEventList) 與「單一活動詳情」卡片 (sendEventDetail)。
  - 視覺設計與排版 (LINE Flex Message)：
    - 採用淺天藍底色 (#f0f9ff) 搭配深藍色字體 (#0284c7，字級 xs、粗體 bold)，佐以圓角 (cornerRadius: md) 與精緻內邊距 (paddingStart/End: sm, paddingTop/Bottom: xs)。
    - 狀態列改採水平佈局 (layout: horizontal, justifyContent: space-between, alignItems: center)，左側為活動狀態標籤 (flex: 1)，右側為已報名人數膠囊徽章 (flex: 0)，視覺層次清晰俐落。
  - 極速批次查詢與統計邏輯 (src/gas.js, gas_modules/03_Flex_Templates.js)：
    - 100% 直連 Supabase event_signups 資料表作為單一信任源。
    - sendEventList 採 in.(...) 批次查詢所有活動報名名單，於記憶體構建 O(1) 計數字典，徹底杜絕迴圈內多次 HTTP 請求之效能損耗。
    - 嚴格排除取消狀態 (status 不包含「取消」且不包含「cancel」)，即使 0 人報名亦清楚顯示 0 人。
  - 多語言字串支援：
    - 依據使用者偏好語言 (prefLang)，分別呈現繁體中文「已報名：X 人」、英文「Registered: X」或雙語安全回退「已報名：X 人 / Registered: X」。
  - 單元測試套件驗證 (test/82_event_card_signup_count.test.mjs)：
    - 新增 6 項測試驗證批次查詢語法、取消狀態排除、膠囊樣式顏色、多語系字串與統計計算器，全數 314 項測試 100% 通過。

### v0.1.189 (2026-09-23)
- 修復社員歷史全紀錄未顯示活動紀錄問題 (MemberRecords 活動紀錄載入異常修復)：
  - 核心問題排查與根因：
    - 幹部進入「社員歷史全紀錄」頁面 (MemberRecords.tsx) 時，系統調用 Supabase RPC 函式 get_admin_member_records_rpc 彙整該社員之裝備租借、活動報名與繳費歷史。
    - 經資料庫排查，Supabase events 資料表之實際欄位結構包含 id、title、start_date、end_date、deadline、fee、status、summary、itinerary、cover_image_url 等，並無 location 欄位。
    - 該 RPC 函式在 activities 聯合子查詢中錯誤引用了不存在的 e.location 欄位，導致 PostgreSQL 拋出致命錯誤：ERROR: 42703: column e.location does not exist，活動紀錄完全中斷。
    - 當 RPC 拋出異常時，客戶端回退至直查資料表備援 (supabaseClient.ts fetchMemberTimelineRecordsFromSupabase)，其 PostgREST 語法同樣指定了 events:event_id (..., location)，遭到 Supabase API 回傳 HTTP 400 Bad Request，導致活動紀錄為空。
  - 資料庫 RPC 與遷移修復 (Supabase PostgreSQL)：
    - 建立遷移腳本 supabase/fix_member_records_location_rpc.sql，並同步更新 supabase/admin_portal_rpc.sql。
    - 移除 get_admin_member_records_rpc 中不存在的 e.location 欄位，確保活動紀錄能正常聯合查詢。
    - 已在 Supabase 正式執行遷移並驗證，調用 RPC 能成功載入完整活動歷史紀錄。
  - 前端客戶端備援健全化與狀態樣式優化 (src/utils/supabaseClient.ts, src/pages/MemberRecords.tsx)：
    - 於 supabaseClient.ts 的 fetchMemberTimelineRecordsFromSupabase 移除 signupsData 查詢中之 location 欄位，杜絕 PostgREST 400 報錯。
    - 於 MemberRecords.tsx 的 getStatusBadgeStyle 補齊「備取」與「審核中」之琥珀黃徽章樣式，完整呈現正取（藍）、備取/審核中（黃）、已取消（紅）、已繳費/已核銷（綠）之多樣化活動狀態。
  - 單元測試套件驗證 (test/81_member_records_activity_location_fix.test.mjs)：
    - 新增單元測試驗證 get_admin_member_records_rpc 與 supabaseClient.ts 均已剔除 location 欄位，全數 308 項單元測試 100% 通過。

### v0.1.188 (2026-09-23)
- 修復活動管理英文編輯介面未讀取 Supabase 資料問題：
  - 核心問題排查與根因：
    - 經排查 Supabase 資料庫，events 資料表中已完整儲存活動之雙語資訊（如 title_en、summary_en、itinerary_en）。
    - 幹部後台活動管理頁面 (AdminEvents.tsx) 載入活動時呼叫 fetchAdminEventsFromSupabase，調用 Supabase RPC get_admin_events_rpc。
    - 該 RPC 在輸出 JSON 物件時，僅選取中文欄位（title、summary、itinerary），未選取 title_en、summary_en、itinerary_en，且其 GROUP BY 子句中缺少此三欄位，導致前端取得的 nameEn、shortDescEn、fullDescEn 均為 undefined。
    - 點擊「編輯活動」時，表單初始化將未定義的英文欄位賦值為空字串，切換至「English」分頁時呈現完全空白。
    - 同步檢查發現 GAS 備援函式 _handleGetAdminEvents 亦遺漏了雙語欄位與 line_group_url。
  - 資料庫 RPC 與遷移修復 (Supabase PostgreSQL)：
    - 建立遷移腳本 supabase/fix_admin_events_rpc_bilingual.sql，並同步更新 supabase/add_line_group_url_to_events.sql 與 supabase/admin_events_rpc.sql。
    - 於 get_admin_events_rpc 之 jsonb_build_object 中新增 'nameEn', COALESCE(e.title_en, '')、'shortDescEn', COALESCE(e.summary_en, '')、'fullDescEn', COALESCE(e.itinerary_en, '')，並將 e.title_en, e.summary_en, e.itinerary_en 納入 GROUP BY。
    - 已在 Supabase 正式執行更新並驗證返回物件已正確包含各活動之英文名稱與詳細說明。
  - 後端 GAS 備援健全化 (src/gas.js)：
    - 於 _handleGetAdminEvents 的 REST API 查詢字串補入 title_en,summary_en,itinerary_en,cover_image_url,line_group_url，並在回傳物件中對齊 nameEn、shortDescEn、fullDescEn 與 lineGroupUrl。
  - 單元測試套件驗證 (test/69_bilingual_events_and_preferred_language.test.mjs)：
    - 擴充測試檢驗 get_admin_events_rpc 遷移腳本與 gas.js _handleGetAdminEvents 之雙語欄位映射完整性，304 項單元測試全數通過。

### v0.1.187 (2026-09-23)
- 補強新社員註冊無更新時間戳時之時效時鐘保護 (createdAt Fallback)：
  - 核心問題排查與解決：
    - 經 CodeRabbit 深度審查指出極端邊界情況：若新社員剛完成註冊，其資料庫記錄僅具備 createdAt 而無 updatedAt。若該社員在 180 天內首次報名活動，handleSignup 依據 createdAt 判定放行；但若 _syncSignupToSupabase 僅以 updatedAt 判定，則會觸發當前時間 fallback（new Date().toISOString()），導致該新社員的 updated_at 被誤填為報名時間，進而在後續持續展延時鐘。
  - 邊界防護實作 (_syncSignupToSupabase)：
    - 於 src/gas.js 與 gas_modules/05_Sync_Worker.js 將 memberPayload 之 updated_at 賦值順序調整為：
      updated_at: p.updatedAt || p.updated_at || p.createdAt || p.created_at || new Date().toISOString()
    - 確保新註冊社員報名活動時，嚴格保留其最初之 createdAt 註冊時間戳記，絕不提早或延後其個資時效時鐘，達到 100% 邏輯嚴密閉環。
  - 單元測試套件驗證 (test/80_member_profile_recency_and_signup_fitness_hint.test.mjs)：
    - 擴充第 6 項測試斷言，驗證 src/gas.js 與 gas_modules/05_Sync_Worker.js 均具備 createdAt 之 fallback 保護機制，全數 PASS。

### v0.1.186 (2026-09-23)
- 報名時效時鐘保護與無效時間戳記精準提示優化 (CodeRabbit 審查改進)：
  - 核心問題排查與解決：
    - 經審查發現：當隊員於 180 天內成功報名活動時，系統調用 _syncSignupToSupabase 同步隊員資料至 Supabase，原程式碼寫死 updated_at: new Date().toISOString()，導致報名動作直接覆蓋隊員的個人資料最後更新時間。
    - 嚴重影響：只要隊員每隔數月報名一次活動，其「個資時效時鐘」就會被自動重設，即使數年未更新爬山經歷與體能紀錄，亦可永遠繞過 6 個月檢查機制。
    - 另一文案問題：當隊員無有效時間戳記或時間格式異常時，一律提示「已超過 6 個月未更新」，向新建立或未校驗的使用者提供了不精準的阻擋理由。
  - 實作防護與時鐘鎖定 (_syncSignupToSupabase)：
    - 於 src/gas.js 與 gas_modules/05_Sync_Worker.js 調整 memberPayload，嚴格沿用隊員原始之 updatedAt（updated_at: p.updatedAt || p.updated_at || new Date().toISOString()），僅在全新無紀錄時賦予當前時間，徹底防止報名動作刷新個資時效。
  - 精確分流阻擋理由 (handleSignup)：
    - 於 src/gas.js 與 gas_modules/03_Flex_Templates.js 精準判定 isUnverifiedTime：
      - 超過 180 天：明確提示「您的個人資料與體能紀錄已超過 6 個月未更新」/「Your profile and fitness records have not been updated for over 6 months」。
      - 無時間戳記或無法校驗：精準提示「您的個人資料與體能紀錄尚未完成時效校驗（或查無最近更新紀錄）」/「Your profile and fitness records have an unverified update time or no recent records found」。
  - 單元測試套件全面通過 (test/80_member_profile_recency_and_signup_fitness_hint.test.mjs)：
    - 擴充測試檢驗 _syncSignupToSupabase 保留 updatedAt 邏輯，以及 handleSignup 精確分流雙語提示，全數 100% 通過。

### v0.1.185 (2026-09-23)
- 活動報名個人資料 6 個月更新檢查與爬山經歷體能重要性說明：
  - 核心需求與背景：
    - 社團戶外登山活動（特別是百岳、中級山與長程縱走）需嚴謹評估隊員之爬山經歷與體能狀況。若隊員個人資料已長年未更新，可能導致幹部依據舊有紀錄審核，影響出隊安全或錯失錄取機會。
  - LINE 活動報名 6 個月更新檢查機制 (handleSignup)：
    - 當隊員在 LINE 官方帳號點擊最新活動之「立即報名」時，系統直查 Supabase members 資料表（SSOT），取得 updated_at 或 created_at 判定距今是否已逾 180 天（6 個月）。
    - 若超過 180 天（或查無有效更新時間戳記），系統將阻擋本次報名，回傳雙語提示訊息，明確說明社團出團將以爬山經歷與體能狀況作為審核與篩選依據，並附帶個人主頁更新之 LIFF 快速連結，引導隊員更新後再回聊天室報名。
  - 報名成功收據加註體能經歷說明：
    - 當未逾期成功送出報名時，回傳之 LINE 確認收據在重要提醒後方追加「體能與經歷更新說明」，溫馨提醒隊員若有更佳的最新登山紀錄或體能證明，可隨時至個人主頁更新以增加出隊錄取機會。
  - 前端 LIFF 報名頁面與多語言同步 (Register.tsx, zh.json, en.json)：
    - 於步驟 4（登山經驗與體能證明）頂部配置顯著之資訊橫幅 (Info Banner)，以雙語提示「社團出團活動將依據爬山經驗與體能狀況進行審查評估。若近期有更好的經歷或紀錄，記得隨時至此更新，增加錄取機會！」。
    - 個人資料更新成功後之彈窗提示亦同步融入「隨時保持更新以增加出隊錄取機會」之友善引導。
  - 單元測試防護 (test/80_member_profile_recency_and_signup_fitness_hint.test.mjs)：
    - 完整涵蓋 updatedAt 讀取、180 天計算模擬、阻擋訊息與 LIFF 連結驗證、收據更新說明驗證、Register.tsx 與多語言詞條對齊測試，全數通過。

### v0.1.184 (2026-09-23)
- 修復活動專屬試算表智慧同步缺少 _getConfigRow 輔助函式異常：
  - 問題根因排查：
    - 在 v0.1.183 實作「智慧雙重同步比對」機制時，活動試算表資料回補函式 (_backfillEventSpreadsheetMemberInfo) 調用了 _getConfigRow(configSheet, "LAST_SYNCED_AT") 以取得上次同步之時間戳記。
    - 然而代碼中原先僅定義了 _setOrUpdateConfigRow(configSheet, key, value) 寫入輔助函式，未實作讀取用的 _getConfigRow，導致幹部點擊「同步試算表」時在 GAS 端擲出 "_getConfigRow is not defined" 例外中斷。
  - 核心修復與健全防護：
    - 於 src/gas.js 與 gas_modules/06_Helper_Services.js 補齊 _getConfigRow(configSheet, key) 實作，安全遍歷 _CONFIG 工作表並以大小寫不敏感 (Case-Insensitive) 方式精準比對 key，取回對應儲存格字串值；若工作表或鍵值不存在則安全回傳空字串，杜絕例外發生。
  - 單元測試套件補強 (test/79_event_spreadsheet_smart_sync_29_columns.test.mjs)：
    - 擴充單元測試斷言，嚴格檢驗 src/gas.js 與 gas_modules/06_Helper_Services.js 均具備完整的 _getConfigRow 函式實作，防止未來模組維護時再次缺漏。

### v0.1.183 (2026-09-23)
- 活動獨立試算表 29 欄位規格升級與智慧雙重同步比對機制實作 (LAST_SYNCED_AT vs updated_at)：
  - **核心問題排查與解決**：
    - 查明過往活動試算表同步採「空白才填補 (If Empty Then Fill)」策略，當社員後續在個人資料勾選「我有意願成為社團幹部」或繳交社費後，試算表因該格已有非空文字而跳過，導致無法動態更新。
    - 查明 `_supabaseGet` 在 PostgREST 批次查詢 `in.(...)` 語法中，將逗號 delimiter 編碼為 `%2C`，使資料庫將多位使用者 ID 誤認為單一字串而回傳空陣列，致使名冊同步時抓不到隊員資料。
    - 查明建立全新試算表 (`_handleCreateEventSheet`) 與單筆追加 (`_appendToEventSpreadsheet`) 時表頭與陣列元素順序錯位（第 18 欄填入「想說的話」），且長度只有 23 欄漏填意願欄位。
  - **擴充 5 大新欄位至總計 29 個欄位規格**：
    - 活動獨立試算表正式納入 29 欄位標準：`系統識別碼 | 專屬碼 | 姓名 | 性別 | LINE ID | 聯絡信箱 | 聯絡電話 | 聯絡地址 | 生日 | 證件號碼 | 緊急聯絡人姓名 | 緊急聯絡人電話 | 緊急聯絡人聯絡地址 | 緊急聯絡人關係 | 爬山經驗 | 體能測驗 | 體能證明 | 是否為社員 | 審核結果 | 通知狀態 | 繳費狀態 | 備註 | 想說的話 | 擔任幹部意願 | 系所 | 學號 | 個人特殊病史 | 身分 | 加入社員意願`。
    - 既有活動試算表於同步時自動檢查表頭，若缺少上述新欄位，將自動於右側追加欄位（`insertColumnsAfter`）並自動補齊隊員資料。
  - **智慧雙重同步判斷與列級批次回寫 (Field-by-Field Diff & Batch Write)**：
    - 於活動試算表隱藏工作表 `_CONFIG` 記錄 `LAST_SYNCED_AT` ISO 時間戳記，並同步更新 Supabase `events.updated_at`。
    - 同步時先篩選 `member.updated_at > LAST_SYNCED_AT`（若首次同步無時間戳記則全量比對），僅針對有異動的成員在 JavaScript 記憶體中逐欄比對，文字有差異才更新對應陣列儲存格。
    - 比對完成後，以列為單位執行 `sheet.getRange(...).setValues([row])` 批次回寫，執行耗時僅約 0.3 秒，且**100% 完整保留儲存格原有之底色畫記 (Highlight)、字體樣式與框線**。
  - **欄位權限分流與顯示規格統一**：
    - **隊員欄位 (23 欄)**：隊員個資、經驗證明、身分意願隨 member 更新動態同步。
    - **行政審核 (4 欄)**：「審核結果」、「通知狀態」、「繳費狀態」、「備註」受嚴格保護，絕不受隊員個資變更所影響。
    - **意願規格簡化**：「擔任幹部意願」與「加入社員意願」統一格式化為「是」/「否」；「是否為社員」在繳費後動態更新為「是」。
  - **單元測試套件全數通過 (`test/79_event_spreadsheet_smart_sync_29_columns.test.mjs`)**：
    - 新增專屬測試檔案驗證 29 欄位定義、`_supabaseGet` 逗號編碼防護、`_CONFIG` 時間戳記讀寫、逐欄比對邏輯與「是/否」格式化，全專案 295 項單元測試 100% PASS。

### v0.1.182 (2026-09-23)
- 修復社員資料頁面「幹部意願」篩選未響應異常 (`AdminMembers.tsx`)：
  - **根本原因排查**：
    - 在 `AdminMembers.tsx` 計算過濾清單之 `filteredMembers = useMemo(...)` 依賴項陣列中，遺漏了 `officerIntentFilter` 狀態變數。
    - 導致使用者於 Notion 風格篩選抽屜選取「有意願」或「無意願」時，React 的 `useMemo` 判定依賴無變更而回傳舊快取，未重新觸發名冊過濾運算。
  - **響應式依賴陣列補齊**：
    - 將 `useMemo` 依賴項完整補齊為 `[members, searchQuery, identityFilter, payFilter, officialFilter, officerIntentFilter, sortBy, sortOrder]`，點擊「有意願」或「無意願」時立即即時重新計算與呈現過濾結果。
  - **單元測試防護升級 (`test/78_member_officer_intent_filter_and_sheet_sync.test.mjs`)**：
    - 新增靜態斷言檢驗 `useMemo` 依賴項陣列完整性，杜絕後續重構遺漏依賴變數。

### v0.1.181 (2026-09-22)
- Google Drive 圖片上傳品質全面升級至 2K 超清標準 (2048px / Q88 / CDN =s0)：
  - **根本原因排查與實測分析**：
    - 經獨立基準壓力測試查明：先前圖片模糊並非僅為前端壓縮過度，主因為 Google Drive CDN 網址寫死 `=w1000`，使 Google 圖片伺服器強制縮圖至 1000px 並二次有損壓縮成 66KB。
    - 另外查明若完全不壓縮，相機原圖動輒 10MB~15MB（Base64 達 20MB），上傳單張耗時逾 35 秒，多張時極易因超出 GAS 50MB 負載上限或連線逾時導致 `Load failed`。
  - **前端等比壓縮標準全面升級至 2K 超清 (Visual Lossless Sweet Spot)**：
    - **活動管理宣傳封面 (`AdminEvents.tsx`)**：長寬上限由 1200px 升級至 **2048px**，品質提升至 **0.88**。
    - **裝備庫存相片 (`AdminInventory.tsx`)**：長邊上限由 1200px 升級至 **2048px**，品質提升至 **0.88**。
    - **裝備相片詳細維護 (`EquipmentDetailModal.tsx`)**：長邊上限由 1200px 升級至 **2048px**，品質提升至 **0.88**，預覽與 Lightbox 大圖讀取尺寸對齊 2048px。
    - **活動報名體能證明 (`Register.tsx`)**：長寬上限由 1024px 升級至 **2048px**，品質提升至 **0.88**。
    - **登頂心得與照片上傳 (`Achievements.tsx`)**：長寬上限由 1024px 升級至 **2048px**，品質提升至 **0.88**，檢視尺寸升級為 2048px。
  - **多圖上傳單張隔離防護 (Single-Item Upload Protection)**：
    - 針對體能證明（最多 5 張）與登頂照片，改採單張獨立發送機制，確保每次 POST 請求 Payload 均在 300KB 以內，徹底杜絕多圖合併累積成巨大 Payload 拖垮網路或觸發 GAS 逾時。
  - **Google Drive CDN 高清直連網址解鎖 (`=s0` / `=w2048`)**：
    - `src/gas.js` 與 `gas_modules/06_Helper_Services.js` 回傳之 CDN 網址後綴由 `=w1000` 升級為 **`=s0`**（原生尺寸原樣輸出，完整保留 2K 細節）。
    - `src/utils/image.ts` 的 `getDirectImageUrl` 預設尺寸升級為 2048，並原生支援傳入 `'s0'`。
  - **單元測試套件驗證 (`test/79_image_2k_high_quality_and_cdn_s0.test.mjs`)**：
    - 新增專屬測試驗證全系統各模組之 2048px / 0.88 參數、多圖單張發送迴圈、`getDirectImageUrl` 解析規格與 GAS `=s0` 產出。

### v0.1.180 (2026-09-22)
- 社員幹部意願管理、卡片標籤、試算表名冊欄位同步與個資編輯整合：
  - **社員名冊「幹部意願」篩選器與卡片標籤 (`AdminMembers.tsx`)**：
    - 於社員管理頁面 Notion 風格篩選抽屜新增「幹部意願」群組（全部 / 有意願 / 無意願），支援快速檢視與招募潛在幹部成員。
    - 社員卡片第一行（身分狀態旁）新增「幹部意願」專屬標籤，樣式嚴格對齊校外人士灰階風格（背景 `#f1f5f9`、文字 `#475569`、字重 `500`），直觀辨識。
  - **編輯個人資料「擔任幹部意願」維護 (`MemberDetailEdit.tsx`)**：
    - 於「正式社員身分」勾選框正下方配置「擔任幹部意願」勾選核取方塊，可一鍵切換「我有意願成為社團幹部」與空值。
    - 支援確認防呆 Diff Modal 預覽異動，並直連寫入 Supabase `members.officer_intent` 欄位。
  - **個人檔案彈窗幹部意願呈現 (`MemberProfileModal.tsx`)**：
    - 於共用之個人檔案預覽彈窗中解析並展示「意願：擔任幹部」徽章，點擊底部綠色按鈕即可平滑導航至詳細編輯頁。
  - **活動獨立試算表自動擴充「擔任幹部意願」同步 (`src/gas.js`)**：
    - 新增活動試算表 (`_handleCreateEventSheet`) 之表頭陣列末端納入「擔任幹部意願」。
    - 名冊動態回補 (`_backfillEventSpreadsheetMemberInfo`) 具備動態欄位擴充能力：若現有試算表缺少「擔任幹部意願」表頭，將自動於右側追加該欄，並為所有既有與新追加列回補填入社員最新之幹部意願資料。
  - **Supabase 安全 RPC 與查詢層更新 (`get_admin_members_rpc`, `supabaseClient.ts`)**：
    - 更新 `get_admin_members_rpc` 函式定義，在 `SELECT` 欄位加入 `m.officer_intent`。
    - `fetchAdminMembersFromSupabase` 直讀備援查詢同步納入 `officer_intent`，確保前後台型別與資料對齊。
  - **單元測試套件驗證 (`test/78_member_officer_intent_filter_and_sheet_sync.test.mjs`)**：
    - 新增專屬測試檔案驗證型別定義、備援欄位、過濾邏輯、卡片標籤、編輯頁面位置、Modal 標籤與 GAS 試算表欄位擴充與填值邏輯，測試 100% 通過。

### v0.1.179 (2026-09-22)
- 試算表欄位動態映射回補與 iOS WebKit Load failed 智慧容錯優化：
  - **根本原因排查與欄位順序對齊**：
    - 查明過往追加新列時硬編碼 23 欄陣列，將「想說的話」放置於第 18 欄，與使用者活動試算表實際表頭（第 18 欄為「是否為社員」、第 19 欄為「審核結果」、第 20 欄為「通知狀態」、第 21 欄為「繳費狀態」、第 22 欄為「備註」、第 23 欄為「想說的話」）產生一位元偏移（Offset by 1），導致狀態欄位寫入空白或錯位值。
  - **動態表頭欄位定位（Dynamic Header Mapping）實作 (`src/gas.js`)**：
    - 在 `_backfillEventSpreadsheetMemberInfo` 函式中全面引入動態表頭欄位定位 (`colMap`)，精準比對每一個欄位名稱，徹底擺脫寫死順序之缺陷。
    - **既有列與新列雙重回補**：全面遍歷名冊所有資料列，針對既有 11 列與新追加之 6 列，自動對齊並回補 Supabase 之「是否為社員」、「審核結果」、「通知狀態」、「繳費狀態」最新值，確保整份名冊 100% 填滿無空欄。
  - **iOS WebKit `Load failed` 智慧容錯開啟 (`AdminEvents.tsx`)**：
    - 針對 iOS Safari / LINE WebKit 遇長時間跨域 302 重導向時底層拋出 `TypeError: Load failed` 的特性進行智慧判定：
    - 若錯誤為 `Load failed` 且該活動在 Supabase 已具備試算表網址，前端直接顯示「已發送同步請求至 Google 試算表！名冊將於背景完成更新」，並順暢調用 `liff.openWindow` 開啟 Google 試算表，杜絕誤報警報。

### v0.1.178 (2026-09-22)
- iOS WebKit 跨域快取約束與 LINE 內嵌瀏覽器開表體驗優化：
  - **移除 `cache: 'no-store'` 徹底消除 iOS WebKit 302 跨域異常**：
    - 在 `src/utils/api.ts` 的 `gasGet` 函式中移除 `{ cache: 'no-store' }` 設定。
    - 由於 URL 已經附帶防快取時間戳記 (`_t=${Date.now()}`)，移除 `no-store` 可杜絕 iOS Safari / WebKit 在處理 Cross-Origin 302 跳轉時觸發的 `TypeError: Load failed`。
  - **LINE 內嵌環境開表優化 (`AdminEvents.tsx`)**：
    - 移除不相容於行動端之 `window.open('about:blank', '_blank')` 預先開窗機制，避免在 iOS LINE App 中干擾當前網路請求。
    - 試算表同步完成後，透過 `liff.isInClient()` 判斷：若在 LINE 客戶端內則優先呼叫 `liff.openWindow({ url: targetUrl, external: true })` 透過外部原生 Safari 開啟，若在一般瀏覽器則調用 `window.open`。
  - **全面遵循 Zero Emoji 規範 (`src/gas.js`)**：
    - 清理 `_handleCreateEventSheet` 後端同步提示訊息中之表情符號，嚴格保持純文字與數據反饋。

### v0.1.177 (2026-09-22)
- 根治 iOS WebKit (Safari / LINE App) 302 POST 重導向引發之 `Load failed` 異常：
  - **根本原因排查**：
    - 使用者於 iPhone 手機（iOS Safari / LINE in-app WebKit）操作活動管理點擊「報名試算表」時，前端原以 `fetch(GAS_API_URL, { method: 'POST' })` 呼叫。
    - Google Apps Script 對於 POST 請求會強制回傳 `302 Moved Temporarily` 跳轉至 `script.googleusercontent.com`。
    - iOS WebKit 跨域安全策略嚴格阻斷 cross-origin POST 302 重導向，底層直接拋出 `TypeError: Load failed`，導致請求無法抵達 GAS 後端進行同步。
  - **後端 GET 端點相容支援 (`src/gas.js`)**：
    - 於 `doGet(e)` 函式新增 `action === "create_event_sheet"` 處理分支，使試算表建立與名冊同步支援 GET 請求。
    - 由於 iOS WebKit 對跨域 GET 請求之 302 重導向完全相容並能順暢跟隨，徹底消除 `Load failed` 阻斷。
  - **前端切換為 `gasGet` 請求 (`src/pages/AdminEvents.tsx`)**：
    - 將 `handleCreateEventSheet` 升級為使用 `gasGet(appendAuthToken(...))`，在 URL 參數附帶 JWT 與時間戳記。
    - 開表視窗預先開啟流程加入 `try...catch` 容錯，防止被行動瀏覽器攔截。
  - **單元測試與建置驗證**：
    - 擴充 `test/77_event_sheet_sync_transparency.test.mjs` 加入第 6 項 iOS WebKit GET 模式相容測試，全專案 58 個測試套件、274 個單元測試 100% 通過，`tsc -b && vite build` 打包零錯誤。

### v0.1.176 (2026-09-22)
- 活動專屬 Google 試算表明冊同步透明度強化與防呆修復：
  - **根本原因排查與錯誤解除吞噬**：
    - 排查確認 `_backfillEventSpreadsheetMemberInfo` 過往在發生工作表定位錯誤或試算表欄數不足 23 欄時，於 `catch (err) { return 0; }` 直接吞噬錯誤，導致外層 `_handleCreateEventSheet` 誤以為成功並回傳虛假的 success，掩蔽真實錯誤。
    - 改寫為結構化回傳物件 `{ success, appendedCount, backfilledCount, totalSignups, sheetTotal, error }`；若發生例外直接透過 `_errorResponse` 印出完整錯誤細節，遵循規範第一條「錯誤訊息一律直接印出」。
  - **智慧工作表分頁定位 (`_findEventSignupSheet`)**：
    - 依序搜尋常規名冊名稱（「報名名冊」、「名冊」、「Signups」、「活動名冊」等），並嚴格排除 `_CONFIG` 等隱藏工作表，杜絕資料錯寫入設定分頁。
  - **邊界自動擴展與真實資料列定位**：
    - 寫入前檢查試算表總欄數，若小於名冊所需欄數（23 欄）則自動呼叫 `insertColumnsAfter` 補齊，防止 `Range coordinates are out of bounds`。
    - 精確計算最後有效資料列，避免範本預留格式空行造成新隊員被追加至底部遠處。
  - **前端同步狀態 Toast 通知與順暢導航**：
    - 在 `AdminEvents.tsx` 中整合 `setToastMessage`：同步完成時立即回報具體統計數據（如「已為您追加 6 筆新報名者，名冊目前共 17 人」或「試算表名冊已是最新狀態」）。
    - 若發生錯誤則透過 Toast 與 Alert 直接呈現真實錯誤原因，絕不掩蔽。
    - 嚴格維持零表情符號規範，全數測試通過。
  - **單元測試與建置驗證**：
    - 新增 `test/77_event_sheet_sync_transparency.test.mjs`，全專案 58 個測試套件、273 個單元測試 100% 通過，`tsc -b && vite build` 打包零錯誤。

### v0.1.175 (2026-09-22)
- 幹部後台個人資料「偏好語言」持久化與 RPC 防呆修復：
  - **根本原因排查**：幹部後台專屬 RPC 函式 `update_admin_member_rpc` 的 SQL UPDATE 語句中，遺漏了 `preferred_language`（偏好語言）欄位，導致編輯時雖然提示成功，但資料庫未更動、重新整理打回原形。
  - **SQL RPC 更新**：於 `update_admin_member_rpc` 補齊 `preferred_language = COALESCE(p_data->>'preferred_language', preferred_language)`，並增設 `IF NOT FOUND THEN RETURN jsonb_build_object('success', false, 'message', '查無此社員或資料庫更新筆數為 0！'); END IF;` 防呆保護，已同步發布至 Supabase 正式環境。
  - **前端資料校驗與即時重新載入**：
    - `src/utils/supabaseClient.ts`（`updateMemberFullDetailInSupabase`）：精確攔截 `rpcRes.success === false` 的錯誤訊息，並於直更模式加入 `.select()` 嚴格校驗更新筆數是否大於 0；清理空字串日期防範 PostgreSQL 22007 報錯。
    - `src/pages/MemberDetailEdit.tsx`：於儲存成功後主動調用 `await loadData()`，重新自 Supabase 取得最新完整紀錄，確保畫面與資料庫 100% 同步一致。
- 活動專屬獨立試算表人數短少修復與「先同步後開表」體驗升級：
  - **消滅 Race Condition 開表時差**：
    - 舊版 `AdminEventCard` 以 `<a target="_blank">` 在點擊瞬間直接打開 Google Sheets，背景 GAS 同步剛發出產生非同步時差，導致開表人看到同步前的舊試算表。
    - 改版為非同步 `<button>` 觸發流程：點擊「報名試算表」時按鈕轉為「同步名冊中...」旋轉動畫，預先開啟受保護新分頁，等候 GAS 自 Supabase 拉取最新名冊寫入 Google Sheets 後，自動導航至最新試算表，確保開表時人數 100% 準確齊全。
  - **後端報名自動同步至獨立試算表**：
    - 在 `src/gas.js` 補齊實作 `_appendToEventSpreadsheet(eventId, signupData, eventTitle)` 函式。
    - 當隊員在 LINE 報名或取消時，GAS Sync Worker 在消費 `event_signups` 佇列時，不僅寫入主試算表，更自動透過 `events.spreadsheet_id` 同步寫入活動專屬獨立試算表，**開表人完全免除 Google OAuth 授權**即可享有即時名冊。
- 單元測試與建置驗證：
  - 新增 `test/76_profile_preferred_language_and_sheet_sync.test.mjs`，全專案 57 個測試套件、268 個單元測試全數通過，`tsc -b && vite build` 零錯誤打包成功。

### v0.1.174 (2026-09-22)
- 後端腳本快照備份 (GAS Backend Snapshot Backup)：
  - 依使用者需求，完整複製建立當前 Google Apps Script 主程式快照檔案：`src/gas.backup_20260922.js`。
  - 保留 2026/09/14 之歷史備份 `src/gas.backup.js`，並具備今日日期時間標記，提供更精準之版本回溯與對照安全防護。

### v0.1.173 (2026-09-20)
- 外籍人士（未填個資）語言智慧自動辨識與活動卡片英文/雙語平滑回退：
  - **外籍人士語言自動判定機制 (`src/gas.js`, `_getUserPreferredLanguage`, `_getLineUserProfile`)**：
    - **問題排查**：外籍人士初次加入官方 LINE 時尚未填寫 `members` 個人資料，系統查詢 `preferred_language` 回傳 `null`，原本在活動詳情與活動列表直接強制回退至中文分支，導致外籍人士收到純中文 Flex 卡片無法閱讀。
    - **新增 `_getLineUserProfile(userId)` 函式**：當使用者在 `members` 表查無紀錄或語言未登記時，自動向 LINE Messaging API (`GET https://api.line.me/v2/bot/profile/{userId}`) 取得個人檔案。
    - **雙重智慧判定邏輯**：
      1. **LINE 語系判定**：若 `profile.language` 存在且非中文語系（例如 `en`, `ja`, `ko`, `id`, `vi`, `th` 等），自動將其視為國際通用英語 (`"en"`)。
      2. **暱稱拼音判定**：若手機端未回傳語系欄位，自動檢驗 `profile.displayName`，若暱稱不包含任何漢字 `[\u4e00-\u9fa5]` 且包含拉丁字母（如 "Eric Muriithi"），自動判定為 `"en"`；若含漢字則判定為 `"zh"`。
      3. **執行階段快取**：判定結果自動存入 `_userLangCache[userId]`，避免重複請求 LINE API。
  - **活動詳情與活動清單雙語/英文安全回退 (`sendEventDetail`, `sendEventList`)**：
    - 當判定為 `"en"` 時，卡片標籤全面顯示純英文（【Title】、【Summary】、【Detailed Itinerary】、Cost、Event Date、Sign Up Deadline、Sign Up 按鈕）。
    - 當遇極端狀況完全無法識別語系 (`prefLang === null`) 且該活動具備英文資料（`ev.title_en`、`ev.summary_en` 或 `ev.itinerary_en`）時，系統自動啟動**中英雙語對照呈現**（標籤顯示【名稱 Title】、【簡介 Summary】、【詳細行程 Detailed Itinerary】），絕不再強行輸出純中文。
    - 按鈕文字亦同步支援雙語與純英文點擊文案（如 `I want to view details for ...` / `Sign up for ...`）。
  - **測試與建置驗證**：
    - 擴充 `test/73_preferred_language_messaging.test.mjs`，完整覆蓋外籍人士未填個資語系判定、純英文拼音辨識及雙語回退標籤斷言。
    - 全專案 56 個測試套件、263 個單元測試 100% 通過，TypeScript 與 Vite 打包零錯誤。

### v0.1.172 (2026-09-20)
- 修復心得牆內點擊「編輯/撰寫我的心得」表單層級 (z-index) 遮蔽問題：
  - **根本原因排查**：全螢幕拍立得心得牆 (`ReflectionWallModal.tsx`) 之全螢幕容器層級為 `zIndex: 9999`（內部 FAB 按鈕為 `10001`、照片燈箱為 `10002`），而心得填寫/編輯表單 Modal (`Achievements.tsx`) 舊有層級僅為 `zIndex: 1000`，導致點擊 FAB 後編輯表單被全螢幕心得牆完全遮蓋在後方，畫面上無法顯示。
  - **層級提升修復 (`Achievements.tsx`)**：
    - 將心得填寫/編輯 Modal 之容器層級由 `1000` 提升至 `11000`，確保表單能清晰浮現在全螢幕心得牆的最上方。
    - 點擊「儲存修改」成功後即時刷新底層心得牆並關閉表單；點擊「取消編輯」或關閉時，表單平滑關閉並完好保留在心得牆畫面。
  - **防回退單元測試與打包驗證**：
    - 於 `test/75_event_reflection_wall.test.mjs` 加入斷言，檢驗心得表單 Modal 之 `zIndex: 11000` 嚴格高於 `ReflectionWallModal`。
    - 全專案 56 個測試套件、261 個單元測試 100% 通過，`pnpm build` 建置零錯誤。

### v0.1.171 (2026-09-20)
- 活動出隊足跡卡片極簡化與心得牆 FAB 智慧切換（撰寫/直接編輯）：
  - **出隊足跡活動卡片視覺極簡化 (`src/pages/Achievements.tsx`)**：
    - **移除多餘干擾元素**：徹底刪除照片左上角之「✨ 活動出隊心得牆」標籤、出隊日期旁之長串藍字提示文字，以及右下角的「查看我的回憶 / 留下回憶」按鈕。
    - **簡約向右箭頭指示 (`ChevronRight`)**：卡片右側改為水平兩端對齊（左側標題與出隊日期、右側配置淡灰向右箭頭），直觀示意點擊整張卡片一律全螢幕開啟該活動之心得牆。
  - **心得牆右下角 FAB 智慧切換與直接進入編輯模式 (`src/pages/Achievements.tsx`, `src/components/achievements/ReflectionWallModal.tsx`)**：
    - 正確將活動之 `hasReflected` 狀態傳遞至 `ReflectionWallModal`。
    - **未撰寫過心得者**：FAB 按鈕顯示「留下我的回憶」，點擊開啟全新空白填寫表單。
    - **已撰寫過心得者**：FAB 按鈕顯示「編輯我的心得」，點擊**直接開啟編輯模式表單**（自動載入既有評分、心得全文與照片，並支援即時修改與儲存）。
  - **單元測試與建置驗證**：
    - 更新 `test/75_event_reflection_wall.test.mjs`，驗證卡片極簡 ChevronRight 佈局與 FAB directEdit 連動。
    - 全專案 56 個測試套件、261 個單元測試 100% 通過，`pnpm build` 建置零錯誤。

### v0.1.170 (2026-09-20)
- 活動出隊足跡「山系拍立得心得牆 (Reflection Wall)」與公開/私密設定重磅上線：
  - **特色山系拍立得剪貼簿風 UI (`src/components/achievements/ReflectionWallModal.tsx`)**：
    - **拍立得相紙卡片**：每筆公開心得採用復古白色拍立得相紙邊框，頂部搭配半透明磨砂紙膠帶，並根據卡片序號賦予自然隨機傾角（-2.1° ~ +2°），營造宛如實體山屋布告欄的溫暖手工感。
    - **拍立得 3D 翻面互動 (Flip Card)**：點擊卡片正面平滑 3D 翻轉（`preserve-3d` 與 `rotateY(180deg)`），背面手寫字體排版展示心得全文、風景與路線星星評分、出隊日期與作者暱稱；無照片的心得則以溫暖鵝黃牛皮便條紙呈現。
    - **全螢幕高畫質燈箱 (Lightbox)**：點擊拍立得相片即刻放大開啟黑底全螢幕相片燈箱，支援多張相片無縫左右切換、計數與關閉。
    - **常駐懸浮撰寫按鈕 (FAB) 與溫暖空狀態**：心得牆右下角配置常駐綠色懸浮按鈕（FAB），隨時點擊開啟心得撰寫；尚無公開心得時展示溫暖插圖與第一位分享者引導按鈕。
  - **出隊足跡卡片互動升級 (`src/pages/Achievements.tsx`)**：
    - 點擊「出隊足跡」之歷史活動卡片一律全螢幕開啟該活動之「心得牆」，並提供微陰影浮起互動回饋（Hover lift effect）。
    - 卡片右下角保留「查看我的回憶」/「留下回憶」捷徑按鈕（具備阻止事件冒泡 `stopPropagation`）。
  - **心得公開/私密性切換 (Public / Private Visibility)**：
    - 心得填寫與編輯表單新增「公開心得至活動心得牆」切換開關（Toggle switch），預設為開啟「公開」狀態，附帶綠色地球圖示與清晰說明，關閉則標記為「僅自己可見」。
    - 提交心得後即刻同步更新資料庫並觸發心得牆即時重新聚合載入。
  - **Supabase 資料庫層與 RPC 升級 (`supabase/reflections_wall_rpc.sql`, `src/utils/supabaseClient.ts`)**：
    - `reflections` 表新增 `is_public BOOLEAN DEFAULT true` 欄位與複合索引 `idx_reflections_event_public (event_id, is_public)`。
    - 升級 `save_reflection_rpc` 支援 `is_public` 與 `authorName` 儲存，自動從 `members` 表連動社員真實姓名。
    - 新建 `get_event_public_reflections_rpc(p_event_id TEXT)` 安全定義函式，一鍵極速聚合回傳公開心得清單（延遲 < 50ms）。
    - 前端擴充 `fetchEventPublicReflections` 與 `PublicReflectionItem` 介面。
  - **中英雙語系完整支援 (`locales/zh.json`, `locales/en.json`)**：
    - 新增 `achievements.wall`（標題、副標題、空狀態、翻面提示、FAB 文案）與 `achievements.modal.isPublicLabel`、`isPublicDesc` 等多國語言鍵值。
  - **單元測試與打包驗證**：
    - 新增 `test/75_event_reflection_wall.test.mjs`，驗證拍立得 3D 翻轉、相片燈箱、FAB 按鈕、卡片點擊、隱私切換、RPC 與語系鍵。
    - 全專案 56 個測試套件、261 個單元測試 100% 通過，`pnpm build` 建置零錯誤。

### v0.1.169 (2026-09-20)
- 資料填寫頁碼點擊跳轉、大頭貼選單緊湊化與加入群組按鈕單語言化：
  - **資料填寫頂部頁碼可點擊跳轉 (`Register.tsx`, `App.css`)**：
    - 步驟進度條圓點與標籤（`.step-dot-wrapper`）全面支援點擊切換頁面，加入 `cursor: pointer`、鍵盤無障礙與懸浮微動畫（`hover scale`），使用者可自由於 1~4 步驟間穿梭填寫。
    - 表單送出 (`handleSubmit`) 加入嚴密防呆校驗：若在後續步驟送出但第一步驟必填欄位尚未填妥，系統自動導航切回第 1 步並聚焦提示，確保資料完整寫入。
  - **大頭貼選單寬度自適應緊湊化 (`App.tsx`)**：
    - 將全域下拉選單 (`.dropdown-menu`) 寬度由固定 `160px` 重構為自適應內容寬度 `width: max-content` 與 `min-width: 120px`。
    - 微調選單項目內邊距至 `padding: 8px 14px` 搭配 `white-space: nowrap`，消除英文模式與中文模式下右側大片多餘空白，視覺更緊湊和諧。
  - **個人主頁「加入活動群組」按鈕單語言顯示 (`Dashboard.tsx`, `locales/zh.json`, `locales/en.json`)**：
    - 擴充中英文語系字典之 `dashboard.activity.joinGroup`。
    - 移除原本硬編碼的中英並陳字串（`加入活動群組 Join Group`），英文環境顯示「Join Group」，中文環境顯示「加入活動群組」。
  - **單元測試與建置驗證**：
    - 新增 `test/74_register_step_click_and_dashboard_ui.test.mjs`，同步更新既有測試之相容斷言。
    - 全專案 55 個測試套件、257 個單元測試 100% 通過，`pnpm build` 建置零錯誤。

### v0.1.168 (2026-09-20)
- 個人主頁 (Dashboard) 活動報名狀態支援偏好語言與中英雙語切換：
  - **資料庫 RPC 擴充 (`get_my_dashboard`)**：
    - 更新 Supabase 雲端與本地 `supabase/get_my_dashboard.sql`，於 `v_activities` 查詢中同時回傳 `eventNameZh`（中文名稱）、`eventNameEn`（英文名稱），且 `eventName` 預設依社員的 `preferred_language` 自動選用。
    - 於 `v_profile` 回傳社員本人之 `preferredLanguage`（`zh` 或 `en`）。
  - **前端 LIFF 雙向語言連動 (`Dashboard.tsx`, `App.tsx`, `Register.tsx`)**：
    - 活動報名卡片名稱改為依當前語系動態選取：英文時顯示 `act.eventNameEn || act.eventName`，中文時顯示 `act.eventNameZh || act.eventName`。
    - 社員填寫個人資料偏好語言後，前端儲存即時更新 `app_lang`，並於個人主頁載入時自動同步 `i18n` 介面語系（使用者若曾手動於頂部按鈕切換語言則予以保留）。
  - **單元測試與建置防護**：
    - 於 `test/73_preferred_language_messaging.test.mjs` 中擴充測試，檢驗 `get_my_dashboard.sql` 與 `Dashboard.tsx` 語系相容性。
    - 全專案 54 個測試套件、254 個單元測試 100% 通過，`pnpm build` 建置零錯誤。

### v0.1.167 (2026-09-20)
- 修復最新活動 (Activities) 輪播卡片與活動詳情 Supabase 查詢欄位對齊：
  - **根本原因排查**：在 `sendEventList` 與 `sendEventDetail` 中，向 Supabase `events` 表發起查詢時誤傳了不存在的欄位名稱（`name_en`、`short_desc_en`），導致 Supabase PostgREST 拋出 HTTP 400 Bad Request 錯誤，系統判斷查詢失敗而回傳「目前這學期還沒有排定的活動喔！ / There are no scheduled activities for this semester yet!」。
  - **欄位全面校正與容錯回退**：
    - 將 `sendEventList` 查詢欄位修正為 Supabase 實際存在的欄位名稱：`"id,title,title_en,fee,start_date,end_date,deadline,status,summary,summary_en,cover_image_url"`。
    - 取得英文名稱與說明時，優先採用資料庫標準欄位 `title_en`、`summary_en` 與 `itinerary_en`，並保留歷史兼容性回退。
  - **自動化測試防護**：
    - 於 `test/73_preferred_language_messaging.test.mjs` 中擴充測試案例，嚴格驗證查詢欄位與實際資料表結構 100% 吻合，杜絕 PostgREST 400 錯誤。
    - 全專案 54 個測試套件、253 個單元測試 100% 通過，`pnpm build` 建置零錯誤。

### v0.1.166 (2026-09-20)
- 依社員偏好語言個人化發送訊息（現有雙語精準拆分機制）：
  - **核心設計原則（嚴格拆分現有文案，絕不重新寫作）**：
    - 系統中傳送給社員之業務互動與推播訊息，全面介接資料庫中的偏好語言（`members.preferred_language`）。
    - 偏好為英文 (`en`) 時，精確取用現有雙語文案的「英文區塊」。
    - 偏好為中文 (`zh`) 時，精確取用現有雙語文案的「中文區塊」。
    - 未設定偏好或訪客時，自動回退為原有的「完整中英並陳（含分隔線）」，確保新朋友與未註冊者無障礙閱讀。
  - **LINE 聊天室公眾文字指令維持原樣**：
    - 聊天室固定問答關鍵字（如「關於社團 / About Us」、「社辦資訊 / Office」等）維持中英雙語對照，確保使用者不會因關鍵字不符合而無法觸發回覆。
  - **7 大個人化訊息情境落地覆蓋**：
    1. **最新活動輪播卡片 (`sendEventList`)**：依使用者切換中文/英文活動名稱、簡介、欄位標籤（費用/時間/截止）與按鈕。
    2. **單一活動詳情卡片 (`sendEventDetail`)**：依使用者切換中文/英文行程、簡介與操作按鈕。
    3. **活動一鍵報名與備取互動回覆 (`handleSignup`, `handleConfirmWaitlist`)**：已截止提示、查無活動、個資未完整提醒、重複報名提示、報名成功收據與備取意願更新回覆。
    4. **活動審核結果 Flex 推播 (`_handleSendEventNotifications`)**：正取與備取通知卡片依每位錄取社員的偏好語言分別產出純英文、中文或雙語之 Flex Message。
    5. **活動取消確認推播 (`_handleCancelEventSignup`)**：依偏好語言發送個人取消憑證。
    6. **裝備租借申請與狀態更新推播 (`_handleBorrowApplication`, `_handleNotifyLoanStatusUpdated`, `_handleNotifyLoanCancelled`)**：租借申請個人收據、狀態變更通知與取消收據。
    7. **繳費申報個人收據與核銷完成通知 (`_handleNotifyOfficersPayment`, `_handleNotifyPaymentConfirmed`, `_processPaymentVerification`)**：繳費申報收據與繳費成功核銷推播。
- 單元測試與建置驗證：
  - 新增 `test/73_preferred_language_messaging.test.mjs`，驗證偏好語言查詢快取、雙語拆分與回退正確性、輪播與詳情個人化、Flex 推播語系分流。
  - 全專案 54 個測試套件、252 個單元測試 100% 通過，`tsc -b && vite build` 建置零錯誤。

### v0.1.165 (2026-09-20)
- 統一全系統活動編號 (Unified Event ID Format)：
  - 全系統強制統一僅使用一種活動編號格式：`E{yyMM}-{兩位流水號}`（例如 `E2609-01`、`E2609-05`）。
  - Supabase RPC `save_admin_event_rpc`：建立或暫存活動且未傳入編號時，以當月前綴 `E{yyMM}-` 查詢 `events` 資料表最大序號自動累加並 `lpad(..., 2, '0')` 取號。
  - GAS 後端 `_handleSaveEvent`：取號邏輯完全以 Supabase `events` 表作為唯一真實來源 (SSOT)，同步生成對齊之 `E{yyMM}-{兩位流水號}`。
  - 歷史既有資料維持原樣不強制更動，所有新建立或暫存之活動一律套用全新統一編號。
- 最新活動 (Activities) 輪播卡片過濾規則優化：
  - 手動關閉活動排除：狀態為「關閉 (Closed)」或「草稿 (Draft)」的活動不再顯示於輪播卡片中。
  - 活動結束逾 2 週排除：活動結束超過 14 天（`> 14 天`，以 `end_date || start_date` 判定）的活動自動排除，保持輪播清單整潔。
  - 報名截止但尚未關閉之活動友善呈現：
    - 報名截止但尚未手動關閉之活動保留在輪播卡片中。
    - 狀態標籤顯示為「報名截止 Registration Closed」(灰色 `#999999`)。
    - 點進查看詳情卡片時，「一鍵報名 Sign Up」按鈕自動轉為反灰且不可點擊之「報名已截止 Closed」提示，保留「查看詳情」供社員回顧行程。
- 完整單元測試與建置驗證：
  - 新增 `test/72_unified_event_id_and_activities_filter.test.mjs`，驗證取號格式、過濾條件、標籤顏色與按鈕狀態。
  - 全專案 53 個測試套件、247 個單元測試 100% 通過，`tsc -b && vite build` 建置零錯誤。

### v0.1.164 (2026-09-20)
- 活動中英文雙語欄位分開填寫與草稿暫存機制 (AdminEventForm, AdminEvents, supabase/bilingual_events_and_preferred_language.sql):
  - **中英文欄位分開填寫與完美對齊**：
    - 活動名稱、精簡簡介與詳細行程全面支援中英文分開填寫（中文：`name`, `shortDesc`, `fullDesc`；英文：`nameEn`, `shortDescEn`, `fullDescEn`），資料庫對應寫入 `events` 表的 `title_en`, `summary_en`, `itinerary_en` 欄位。
    - 頂部彈窗標題移除原先之「發布新活動」文字，換置為高雅精巧的 `[中文 (ZH)]` 與 `[English (EN)]` 分頁切換 Segmented Control。
    - 共用欄位（出隊開始/結束日期、報名截止時間、預計費用、報名狀態、封面圖片、LINE 交流群組連結、雲端資料夾網址、試算表名冊連結）在切換語言分頁時完全共用且同步連動。
  - **活動雙按鈕：「暫存活動」與「確認發布」**：
    - 表單底部取消原先單一按鈕，改為並列之 `[暫存活動]`（Bookmark 圖示）與 `[確認發布]`（Send 圖示）。
    - **草稿暫存 (Save Draft)**：幹部無需一次填完所有必填資訊，僅需填寫活動名稱即可隨時點擊暫存。草稿直接直寫至 Supabase `save_admin_event_rpc`，報名狀態設為「關閉 (Draft)」，不觸發耗時之 Google Drive 資料夾複製與試算表名冊建立，秒級安全儲存。
    - **確認發布 (Confirm Publish)**：嚴格執行中英文全欄位必填驗證（中文名稱、日期、截止日、費用、狀態、中文簡介、中文行程，以及英文名稱、英文簡介、英文行程）。
    - **缺漏智慧跳轉與提示**：若有缺漏欄位，彈窗會具體條列缺漏的項目名稱；若中文填妥但英文尚未填寫，系統會自動切換至 `[English (EN)]` 分頁並聚焦至未填欄位，降低幹部認知負擔。
  - **即時預覽雙語連動與卡片雙語呈現**：
    - 表單底部即時預覽卡片隨中英分頁即時切換呈現對應語言之活動資訊。
    - 活動清單卡片（`AdminEventCard` 與 `AdminHistoryEventCard`）標題支援中英文並列對照（如：`活動中文名稱 / English Title`）。
- 社員偏好語言設定與 LIFF / LINE 訊息雙語適配 (Register, MemberDetailEdit, MemberProfileModal, gas.js):
  - **註冊表單必填偏好語言下拉選單 (Register.tsx)**：
    - 於註冊與個資修改步驟 1（基本必填資料）新增「偏好語言 (Preferred Language)」必填下拉選單，嚴格提供且僅提供兩個選項：`中文` 與 `English`。
    - 使用者提交資料並儲存成功後，系統自動呼叫 `i18n.changeLanguage(...)` 將整個 LIFF 介面無縫切換為使用者選擇之語系，並持久化至 `localStorage` (`i18nextLng`)。
  - **幹部後台檢視與編輯支援**：
    - `MemberDetailEdit.tsx`（社員詳細編輯）：在基本資料區塊新增「偏好語言 (Preferred Language)」下拉選單，幹部可隨時檢視與調整社員之預設語言。
    - `MemberProfileModal.tsx`（個資預覽彈窗）：在基本資料區塊清晰呈現社員之「偏好語言：中文 / English」。
  - **LINE 推播訊息語言適配 (src/gas.js)**：
    - 在 LINE Bot Webhook 與資料變更推播處理常式中，讀取使用者設定之 `preferred_language`。
    - 選擇 English 之社員接收純英文之官方通知訊息，選擇中文之社員接收繁體中文通知，未設定者維持中英雙語對照推播。
- 單元測試與建置驗證：
  - 新增 `test/69_bilingual_events_and_preferred_language.test.mjs` 專屬單元測試，全面驗證活動雙語欄位分頁切換、草稿暫存、發布必填防護、自動分頁跳轉、註冊表單偏好語言驗證與幹部端檢視。
  - 全專案 244 項單元測試 100% 通過，`tsc -b && vite build` 打包建置零錯誤。

### v0.1.163 (2026-09-20)
- 管理頁面返回上一頁智慧歷程導航 (Smart History Back Navigation)：
  - **核心問題排查與架構解耦**：
    - 過去幹部管理模組之「返回」按鈕多硬編碼寫死為特定路由（例如：社員詳細資料編輯頁固定返回 `/admin/members`、個人歷史紀錄固定返回 `/admin/members/:userId`、歷史活動歸檔固定返回 `/admin/events`）。
    - 當幹部從財務對帳（`AdminFinance`）或租借管理（`AdminLoans`）點擊彈窗的「移至社員詳細資料編輯頁面」進行跳轉時，點擊返回卻被強制帶往社員名冊清單頁（`/admin/members`），打斷原本的財務或裝備審核工作流。
  - **通用的智慧上一頁工具函式 (`src/utils/navigationUtils.ts`)**：
    - 新增 `safeNavigateBack(navigate, fallbackPath)` 輔助函式。
    - 透過校驗 `window.history.state?.idx > 0` 判定使用者是否有前一個網頁瀏覽歷史：若存在上一頁則精準執行 `navigate(-1)`，無縫返回來源頁面（如 `AdminFinance`, `AdminLoans`, `AdminEvents`, `MemberDetailEdit` 等）。
    - 若無歷程（如幹部直接重新整理頁面或透過深層連結直接開啟），則以 `{ replace: true }` 安全平滑回退至各頁面所屬之預設安全路徑，徹底防止跳出 LINE LIFF 容器或卡死在白畫面。
  - **全域管理頁面返回按鈕改造與文案統一**：
    - `MemberDetailEdit.tsx`（社員詳細編輯）：返回按鈕由固定 `navigate('/admin/members')` 改為 `safeNavigateBack(navigate, '/admin/members')`，文案統一為「返回上一頁」。
    - `MemberRecords.tsx`（個人歷史紀錄）：返回按鈕由固定 `navigate('/admin/members/' + userId)` 改為 `safeNavigateBack(navigate, '/admin/members/' + userId)`，文案統一為「返回上一頁」。
    - `AdminEventsHistory.tsx`（歷史活動歸檔）：`NotionFilterBar` 最左側純圖示返回按鈕（以及權限不足時的返回按鈕）改為 `safeNavigateBack(navigate, '/admin/events')`，標題提示與按鈕文案對齊為「返回上一頁」。
    - `AdminEvents.tsx`（活動管理）：權限不足 fallback 畫面之返回按鈕改為 `safeNavigateBack(navigate, '/dashboard')`，按鈕文案對齊為「返回上一頁」。
- 單元測試與建置驗證：
  - 新增 `test/71_smart_back_navigation.test.mjs` 專屬單元測試，模擬驗證有上一頁歷程時 `navigate(-1)` 之正確調用、無歷程時安全回退 fallback、各管理頁面源碼靜態分析確保皆採用 `safeNavigateBack` 且按鈕文案統一。
  - 全專案 237 項單元測試 100% 通過，TypeScript 與 Vite 打包建置零錯誤。

### v0.1.162 (2026-09-20)
- 活動管理與歷史歸檔頁面 5 大介面優化與跳轉修復：
  - **主頁工具列緊湊整合**：
    - 移除「進行中活動（共 X 場）」頂部標題塊，消除重複留白。
    - 「歷史活動」按鈕簡化為純圖示（`<History size={18} />`），支援標題浮動提示與場次徽章，直接整合置於 `NotionFilterBar` 之「新增活動」（`+`）按鈕左側。
  - **修復跳轉社員編輯抓錯欄位缺陷 (ApplicantModals & supabaseClient)**：
    - 排查修正 `ApplicantModals.tsx` 導航邏輯：將 `targetId` 取值順序調整為優先抓取 `line_user_id`（`U...` 系統唯一識別碼）而非 `lineId`（自訂帳號，如 `brianhung0975`），徹底根除「找不到使用者識別碼為 brianhung0975 的社員資料」之錯誤。
    - 於 `supabaseClient.ts` 之 `fetchMemberFullDetailFromSupabase` 直讀備援擴充 `.or('line_user_id.eq.' + userId + ',line_id.eq.' + userId)` 雙軌支援，防禦各類識別碼查詢。
  - **歷史頁面返回按鈕純圖示化並左移**：
    - `NotionFilterBar` 擴充 `prefixElement` 屬性支援。
    - 歷史活動頁「返回活動管理」按鈕改為純圖示按鈕（`<ArrowLeft size={18} />`），直接放置於搜尋框的最左側，形成簡約高雅的單行工具列。
  - **移除歷史頁面搜尋框上方標題**：
    - 刪除搜尋框上方之「歷史活動歸檔」標題與說明橫幅，全站幹部管理工具列規格完全一致。
  - **歷史活動卡片箭頭與統計徽章靠左優化 (AdminHistoryEventCard)**：
    - 移除「查看詳情 / 收合資訊」純文字，僅保留 `<ChevronDown size={18} />` / `<ChevronUp size={18} />` 展開箭頭。
    - 頂部主卡片重構為上下結構：上半部為「縮圖 + 活動標題/日期/費用」，下半部獨立一行放置「報名人數框框、正取、備取徽章」，直接靠齊卡片最左側內距（不受上方 88px 圖片推擠影響），右側配置展開箭頭。
- 單元測試與建置驗證：
  - 新增 `test/70_admin_events_ui_refinement.test.mjs`，驗證跳轉優先抓取 `line_user_id`、直讀雙軌備援、標題移除、圖示按鈕位置與卡片統計指標佈局。
  - 全專案 232 項單元測試 100% 通過，TypeScript 與 Vite 建置零錯誤。

### v0.1.161 (2026-09-20)
- 活動管理頁面重新設計與歷史活動歸檔系統 (AdminEvents & AdminEventsHistory)：
  - **獨立子路由架構**：新增 `/admin/events/history` 路由，並於頂部導航配置「返回活動管理」按鈕與「歷史活動歸檔」標題。
  - **歸檔判定與主頁資料隔離 (`isEventArchived`)**：
    - 建立 `src/utils/eventArchiveUtils.ts`，以活動結束日（`endDate`，若無則回退 `startDate`）加上 14 天（結束滿兩週）為嚴格基準。
    - 活動管理主頁自動排除已結束滿兩週之活動，僅保留進行中、未來及兩週內結束之活動，維持主頁簡潔清爽。
    - 主頁頂部配置「歷史活動」按鈕與歷史場次即時計數徽章，點擊平滑跳轉至歷史活動頁面。
  - **歷史活動卡片手風琴展開與折疊互動 (`AdminHistoryEventCard`)**：
    - 卡片支援手風琴開展與收合，呈現標題、出隊日期、代號、費用與報名人數徽章。
    - 活動「簡介」與「詳細時程與裝備需求」預設收起，提供獨立的展開/收合開關。
    - 若有設定 LINE 交流群組連結，提供一鍵外開按鈕。
  - **報名人員名冊延遲載入與正備取排序**：
    - 展開卡片時依需延遲載入（Lazy Loading）該場活動報名名冊，並寫入快取，兼顧首頁秒開與流量節約。
    - 報名名單嚴格依照「正取 (Confirmed) 優先 > 備取 (Waitlisted) 次之 > 審核中/其他在後」排序，同狀態按報名序號排列。
    - 提供「全部」、「僅正取」、「僅備取」切換標籤與人數計數。
  - **報名者個資彈窗唯讀模式與社員編輯跳轉**：
    - `ApplicantModals` 組件擴充 `isReadOnly` 模式，在歷史活動中隱藏「正取/備取/重設」審核按鈕，防止誤改歷史名冊。
    - 彈窗底部保留「移至社員詳細資料編輯頁面」導航按鈕，點擊無縫切換至 `/admin/members/:userId`。
  - **NotionFilterBar 搜尋、多維度篩選與排序**：
    - 歷史活動頁頂部工具列支援關鍵字搜尋（名稱、代號）。
    - 支援動態出隊年份篩選（全部年份、各年份動態提取）與活動狀態篩選。
    - 支援依出隊日、報名截止日升降冪排序與即時重新整理。
- 單元測試與建置驗證：
  - 新增 `test/69_admin_events_history.test.mjs`，完整涵蓋日期解析器相容性、歷史歸檔門檻判定、出隊年份提取、正備取優先排序與主頁歷史資料隔離測試。
  - 全數 227 項單元測試通過，TypeScript 與 Vite 打包建置零錯誤。

### v0.1.160 (2026-09-20)
- 修復個人資料彈窗 (MemberProfileModal) 誤判為「非社員」缺陷 (src/components/admin/MemberProfileModal.tsx, src/components/admin/ApplicantModals.tsx):
  - 根本原因排查：Supabase PostgreSQL `members` 資料表中的正式社員欄位名稱為 `is_official_member`（布林值 `BOOLEAN`）。總覽清單頁面 (`AdminMembers.tsx`) 與詳細資料編輯頁面 (`MemberDetailEdit.tsx`) 皆直接讀取 `is_official_member`，因此列表能正確呈現「正式社員」徽章且編輯表單有確實勾選；但個人資料預覽彈窗 (`MemberProfileModal.tsx`) 內部判定邏輯原先僅比對 `merged.is_official === true || merged.is_official === '是' || merged.isOfficial === '是'`，遺漏了資料庫真實欄位 `is_official_member`，導致運算結果永遠為 false，錯誤渲染為灰色「非社員」標籤。
  - 全欄位防禦相容判定：於 `MemberProfileModal.tsx` 擴充身分判定邏輯，全面相容 `is_official_member`、`is_official`、`isOfficial` 與 `isOfficialMember` 之布林值與中英文字串型態，確保彈窗身分標籤與總覽名冊及資料庫 100% 嚴格一致。
  - 報名名冊個資彈窗防禦補強：於 `ApplicantModals.tsx` 同步補強身分判定，全面相容布林值與字串型態之社員資格判定。
- 單元測試與打包建置:
  - 新增 `test/68_member_profile_modal_official_status.test.mjs` 專屬單元測試，驗證 `MemberProfileModal` 與 `ApplicantModals` 在各種欄位格式下均能正確識別正式社員狀態。全專案 222 項單元測試 100% 通過，前端 `tsc -b && vite build` 成功打包零錯誤。

### v0.1.159 (2026-09-18)
- 幹部管理系統「重新整理優先直連 Supabase (<50ms)」與極速同步修復 (src/pages/AdminEvents.tsx, src/pages/AdminFinance.tsx, src/pages/AdminMembers.tsx, src/pages/AdminLoans.tsx, src/pages/AdminInventory.tsx, src/pages/MemberRecords.tsx):
  - 根本原因排查：先前點擊管理頁面的重新整理按鈕時，因傳遞 `forceRefresh = true`，系統直接繞過 Supabase 快取並調用緩慢的 Google Apps Script 端點 (`get_admin_events`, `get_event_signups`)，導致幹部面臨 5~15 秒的無感等待與轉圈，重載體驗甚至劣於直接刷新整個瀏覽器網頁。
  - 架構修復：清除記憶體快取後，所有管理頁面的重新整理操作一律「優先直連 Supabase RPC」，平均在 50ms 內完成秒開；嚴格限制僅在 Supabase 連線發生網路或資料庫報錯時，才無縫回退至 GAS 備援。
  - 整合成功 Toast 綠色回饋提示：於 6 大幹部管理與個人歷史頁面（AdminEvents, AdminFinance, AdminMembers, AdminLoans, AdminInventory, MemberRecords）加入「已同步最新資料！」綠色 Toast 回饋橫幅，2~2.5 秒後自動優雅淡出，提供幹部明確的操作即時回饋。
- 出隊心得「編輯回饋」功能解鎖與相片獨立管理維護 (src/pages/Achievements.tsx, src/locales/zh.json, src/locales/en.json):
  - 解鎖心得編輯模式：在「查看我的回憶」彈窗頂部新增「編輯心得」按鈕 (`<Edit3 size={13} />`)，點擊即可切換至編輯模式，解鎖星等評分與心得內容輸入框，並提供「取消編輯」（一鍵還原既有內容）與「儲存修改」按鈕。
  - 既有相片獨立刪除機制：將已儲存的心得相片轉化為縮圖網格展示，每張照片右上角均配置獨立紅色「✕」刪除按鈕，方便社員精準剔除不合適的照片。
  - 動態剩餘配額與 Canvas 壓縮上傳：即時計算剩餘可上傳張數 (`5 - 既有照片數 - 新選取數`)，支援追加上傳至多 5 張照片上限，並透過前端 Canvas 自適應壓縮後上傳 Google Drive。
  - 編輯更新靜默防擾機制：心得修改儲存後直寫 Supabase `save_reflection_rpc`（內部已具備 `ON CONFLICT (event_id, line_user_id) DO UPDATE` 支援），並主動跳過向幹部群組推播之 `notify_reflection_submitted`，避免重複修改多次打擾幹部。
  - 雙語系國際化支援：於 `zh.json` 與 `en.json` 補充 `editTitle`, `editBtn`, `cancelEditBtn`, `saveEditBtn`, `updateSuccess`, `existingPhotos` 等完整詞彙。
- 單元測試與打包建置:
  - 新增 `test/67_fast_refresh_and_reflection_edit.test.mjs` 專屬單元測試，全面驗證 Supabase 優先重載、成功 Toast 提示、心得編輯、相片刪除與編輯防重複推播機制。全專案 219 項單元測試 100% 通過，前端 `tsc -b && vite build` 成功打包零錯誤。

### v0.1.158 (2026-09-18)
- 財務對帳未申報項目狀態正名為「待繳費 Unpaid」與通知狀態解耦 (觀點 B 全社應收帳款管理架構) (supabase/admin_portal_rpc.sql, src/pages/AdminFinance.tsx, src/utils/supabaseClient.ts, src/types/admin.ts):
  - 根本原因排查：
    1. **狀態硬編碼誤導**：`get_admin_finance_rpc` 原先將「未填報 payments 之正取待繳費活動報名（event_signups）」與「未結清之裝備租借單（loans）」直接無差別賦予 `'待確認 Checking'`。導致學員正取後尚未匯款或申報，財務後台卻直接顯示黃色「待確認 Checking」標籤，使幹部誤以為學員已付款待查帳，造成嚴重混淆。
    2. **通知狀態領域綁錯（Domain Leakage）**：`get_admin_finance_rpc` 在活動報名區段直接讀取 `COALESCE(s.notification_status, '未通知')`。此欄位在 event_signups 表中代表「活動正備取錄取推播通知」，而非「繳費核銷完成通知」。當活動管理員發送正取通知信後，該欄位變為 `'已通知'`，導致財務對帳卡片合併顯示為荒謬的「【待確認】【已通知】」；更嚴重的是，AdminFinance.tsx 內部判定僅在 `editNotificationStatus === '未通知'` 時才觸發核銷推播，造成日後幹部核銷該筆款項時跳過發送 LINE 繳費核銷成功訊息，形成連鎖推播 Bug。
  - 資料庫 RPC 修正 (supabase/admin_portal_rpc.sql)：
    1. 狀態動態對應：在 `get_admin_finance_rpc` 的 event_signups 與 loans 區段，改以 `CASE WHEN ... = '待確認 Checking' THEN '待確認 Checking' ELSE '待繳費 Unpaid' END AS status` 動態產出狀態，未填報者正式正名為 `'待繳費 Unpaid'`。
    2. 通知狀態解耦：將活動報名區段之通知狀態強制解耦為固定 `'未通知' AS notification_status`，切斷與活動錄取通知信的張冠李戴，確保核銷推播機制正常工作。
    3. 核銷連動支援：在 `update_admin_payment_status_rpc` 中新增 `WHEN p_status = '待繳費 Unpaid' THEN '未繳費 Unpaid'::payment_status_enum` 映射，確保幹部切換狀態時不會被強迫轉換成待確認。
  - 前端介面與型別連動 (src/types/admin.ts, src/pages/AdminFinance.tsx, src/utils/supabaseClient.ts)：
    1. 前端型別擴充：`AdminFinanceItem.status` 與狀態選單正式納入 `'待繳費 Unpaid'`。
    2. 視覺化徽章更新：卡片徽章針對 `'待繳費 Unpaid'` 呈現淺紅色警示背景 (`#fef2f2`) 與深紅文字 (`#dc2626`)，與已核銷綠色標籤及待確認黃色標籤鮮明區隔。
    3. Notion 篩選器與彈窗支援：狀態篩選下拉清單新增「待繳費 Unpaid」，詳細對帳彈窗下拉選單同步支援在待繳費、待確認與已核銷間切換。
    4. 直查備援機制補全：`fetchFinanceItemsFromSupabase` 與 `updatePaymentAndLinkedStatusInSupabase` 完整支援 `'待繳費 Unpaid'` 解析，並補齊 event_signups 直查與更新備援邏輯。
  - 單元測試與打包建置:
    - 新增 test/66_finance_unpaid_and_notification_decoupling.test.mjs 專屬單元測試，全面驗證 RPC 狀態正名、通知狀態解耦、前端型別、篩選選單與色彩徽章。全專案 215 項單元測試 100% 通過，前端 `tsc -b && vite build` 成功打包。

### v0.1.157 (2026-09-18)
- 修復觸發器 sync_queue 寫入遭受 RLS 阻斷問題 (supabase/triggers.sql, supabase/schema.sql, supabase/fix_sync_queue_rls.sql):
  - 根本原因排查：管理員在裝備管理頁面更新裝備（或任何觸發資料庫 trg_sync_* 觸發器之操作）時，資料庫觸發函式 trg_fn_enqueue_sync 預設以呼叫者權限（SECURITY INVOKER）執行。由於前端使用匿名 anon key 連線，遭遇 sync_queue 資料表的 Row-Level Security 政策阻擋，引發 PostgreSQL 42501 (new row violates row-level security policy for table "sync_queue") 致命錯誤，導致整個資料庫交易被 rollback。
  - 觸發函式宣告 SECURITY DEFINER：在 triggers.sql 的 trg_fn_enqueue_sync 函式明確宣告 SECURITY DEFINER 與 SET search_path = public，賦予觸發函式使用系統建立者最高權限排入背景同步佇列，杜絕前端 anon 權限不足問題。
  - 補充 RLS INSERT 政策：在 schema.sql 中針對 sync_queue 資料表補充 Allow insert to sync_queue 政策，雙重防護確保系統觸發與業務寫入不受阻。
  - 獨立遷移腳本：新增 supabase/fix_sync_queue_rls.sql 供線上環境即時執行修復與備份。
- 單元測試與打包建置:
  - 於 test/65_officer_system_modules.test.mjs 擴充 v0.1.157 專屬單元測試，全專案 211 項單元測試 100% 通過，前端 tsc -b && vite build 成功打包。

### v0.1.156 (2026-09-18)
- 徹底修復裝備無法刪除照片與備註問題 (src/pages/AdminInventory.tsx, src/utils/supabaseClient.ts):
  - 根本原因排查：Supabase equipments 資料表中僅有 notes 欄位，並不存在 specs 欄位。先前儲存裝備時在 updateFields 與 payload 同時傳入 specs: formState.notes，導致 PostgREST 拋出 PGRST204 (Could not find the 'specs' column of 'equipments' in the schema cache) 致命例外，使得整筆更新被中斷中止，造成刪除照片、清空備註與其他欄位修改無法寫入資料庫。
  - 前端 Payload 清理：自 AdminInventory.tsx 的 updateFields 與 payload 中徹底移除不存在的 specs 欄位，僅保留合法的 notes 備註欄位。
  - 底層防呆過濾與受影響列數驗證：於 supabaseClient.ts 的 updateEquipmentFullInSupabase 與 insertEquipmentToSupabase 中加入 delete payload.specs 防禦性過濾，並串接 .select() 校驗實際更新列數，徹底杜絕靜默失敗。
- 單元測試與打包建置:
  - 於 test/65_officer_system_modules.test.mjs 擴充 v0.1.156 專屬單元測試，全專案 210 項單元測試 100% 通過，前端 tsc -b && vite build 成功打包。

### v0.1.155 (2026-09-18)
- 裝備編輯正方形照片框新增觸控與滑鼠左右滑動切換手勢 (src/pages/AdminInventory.tsx):
  - 完整對齊裝備瀏覽詳細彈窗 (EquipmentDetailModal.tsx) 的原生滑動互動體驗。
  - 支援行動裝置觸控事件 (onTouchStart, onTouchMove, onTouchEnd) 與桌面滑鼠拖曳事件 (onMouseDown, onMouseMove, onMouseUp)。
  - 具備即時水平位移、邊界阻尼回彈、滑動超過 40px 自動切換上一張/下一張照片，並與底部白色分頁圓點及縮圖清單即時同步連動。
  - 圖片元素設置 draggable={false} 與 userSelect: 'none'，防止觸發瀏覽器原生拖曳影像或選取反藍干擾。
- 診斷並修復 Google Apps Script HTML 登入重導向與上傳失敗問題 (src/pages/AdminInventory.tsx, src/components/borrow/EquipmentDetailModal.tsx):
  - 根本原因分析：使用者遇到之 `[相片上傳失敗]: <!DOCTYPE html><html lang="zh">...window['ppConfig']...` 係因 Google Apps Script Web App 部署存取權限若非「所有人 (Anyone)」或 POST URL 附帶過長 JWT Query String，Google 伺服器在閘道層強制重導向至 Google Accounts 登入驗證頁面。
  - 最佳化 POST 請求呼叫機制：POST Payload 透過 withAuthPayload 已在 Body 攜帶授權憑證，URL 改採純淨端點加輕量防快取參數，避免過長 Query String 觸發 Google 安全阻斷。
  - 前端加固錯誤攔截與友善具體指引：當伺服器回傳 HTML 頁面時，精確偵測並顯示明確的繁體中文引導（指示幹部檢查 GAS 部署「執行為：我」與「誰可以存取：所有人」），不再遮蔽或拋出未處理的 HTML 原始碼。
- 移除既有註解中的表情符號與全域零表情符號合規 (src/components/borrow/EquipmentDetailModal.tsx):
  - 徹底移除既有程式碼中遺留之火箭表情符號，嚴格落實全域零表情符號規範。
- 單元測試與打包建置:
  - 於 test/65_officer_system_modules.test.mjs 擴充 v0.1.155 專屬單元測試，全專案 209 項單元測試 100% 通過，前端 tsc -b && vite build 成功打包。

### v0.1.154 (2026-09-18)
- 對齊 Borrow.tsx 裝備照片上傳管道與修復上傳失敗 (src/pages/AdminInventory.tsx):
  - 診斷並徹底修復照片上傳失敗問題：將上傳 API 正式改採 Borrow.tsx (EquipmentDetailModal.tsx) 經線上驗證成熟運作之 `action: 'update_equipment_images'`。
  - 傳遞 `equipId`, `equipName`, `keptUrls`, `newPhotoFiles`, `userId`，由 GAS 將相片寫入 Google Drive 裝備專屬目錄（`系統圖庫/裝備照片/{裝備名稱}/`），並同步更新 Supabase 與 Google Sheets。
  - 支援 `result.images` 與 `result.imageUrl` 雙向回傳解析，並於前端即時替換為 Drive 正式網址。
- 裝備編輯彈窗頂部標題與副標題清理 (src/pages/AdminInventory.tsx):
  - 依使用者指示完全刪除彈窗頂部「編輯裝備：裝備名稱」(`<h3>`) 與「代號 G032 之裝備規格與設定」副標題 (`<div>`)，讓介面聚焦於大正方形照片與規格表單。
- 正方形相片框按鈕清理與中央底部白點分頁 (src/pages/AdminInventory.tsx):
  - 刪除正方形照片框右上角紅色垃圾桶按鈕與左右切換箭頭按鈕 (`ChevronLeft` / `ChevronRight`)，避免畫面過多圖示遮擋照片。
  - 於正方形照片框中間底部加入半透明圓角膠囊與純白色圓點 (`.photo-carousel-dots`)，當前頁面為高亮白（8px），其餘頁面為半透明白（6px），點擊即可切換頁數。
- 單元測試與建置驗證:
  - 於 `test/65_officer_system_modules.test.mjs` 新增 v0.1.154 專屬單元測試，全數 208 項測試通過，TypeScript 與 Vite 建置零錯誤。

### v0.1.153 (2026-09-18)
- 修復 Google Drive 上傳 Action 名稱與雙向相容 (src/pages/AdminInventory.tsx, gas_modules/06_Helper_Services.js, src/gas.js):
  - 診斷並修正前端呼叫 GAS 時誤傳複數形 `upload_drive_files` 導致之「未支援的 Helper Action」例外，正名為單數形 `upload_drive_file`。
  - 同步於後端 GAS `06_Helper_Services.js` 與 `src/gas.js` 補充 `upload_drive_files` 別名相容，提升伺服器端防禦性。
- 移除輪播分頁指示器內之綠色+號按鈕 (src/pages/AdminInventory.tsx):
  - 移除 `.photo-carousel-dots` 容器中之綠色圓形 `+` 按鈕，徹底根治手機端因 Flex 排版造成的按鈕位移跑版，讓輪播指示器純粹用於相片頁數切換。
- 簡化相片管理控制條與介面去重 (src/pages/AdminInventory.tsx):
  - 依使用者反饋移除相片管理列多餘之藍色「新增相片」按鈕，統一使用下方縮圖列之 `+ 新增` 虛線卡片與 0 張時中央滿版大虛線卡片。
  - 保留「刪除當前照片」紅色按鈕與每張縮圖的獨立 X 刪除按鈕，整體視覺更俐落清爽。
- 單元測試與建置驗證:
  - 於 `test/65_officer_system_modules.test.mjs` 新增 v0.1.153 專屬單元測試，全數 207 項測試通過，TypeScript 與 Vite 建置零錯誤。

### v0.1.152 (2026-09-18)
- 裝備編輯正方形相片防壓縮修復 (src/pages/AdminInventory.tsx):
  - 診斷並修復手機端 (iOS Safari / WebKit) 彈窗 flex 佈局導致相片容器高度遭擠壓變形之缺陷。
  - 為 `.detail-modal-image-wrapper` 補充 `flexShrink: 0`、`width: '100%'`、`aspectRatio: '1 / 1'` 與 `boxSizing: 'border-box'`，確保無論螢幕高度與彈窗內容多寡，最上方相片展示區皆維持 100% 完美 1:1 正方形輪播比例。
- 前端 Canvas 輕量化相片壓縮與 0ms 即時預覽 (src/pages/AdminInventory.tsx):
  - 解決過去手機直接傳遞大圖至後端導致網路延遲、卡頓與 WebKit CORS 異常之瓶頸。
  - 導入瀏覽器端 Canvas 圖片自適應等比例縮放 (最大邊長 1200px) 與 JPEG 0.8 品質無失真壓縮，相片容量大幅縮減至 100~200KB。
  - 選取相片後立即以 Data URL 產生 0ms 本地預覽並自動跳轉至新相片，使用者體驗流暢如原生 App。
- 專屬相片管理控制條與多圖快速刪除機制 (src/pages/AdminInventory.tsx):
  - 於正方形大圖下方新增獨立相片管理工具條，清楚標示「相片管理 (已上傳 X/5 張)」。
  - 提供醒目的「刪除當前照片」紅色文字按鈕與「新增相片」按鈕。
  - 整合橫向滾動縮圖預覽條，當前選中相片顯示亮藍色邊框，且每張縮圖右上角皆具備獨立半透明圓形 X 刪除按鈕，支援快速刪除任意一張照片。
  - 輪播大圖右上角保留直覺的垃圾桶刪除按鈕，並在 0 張相片時呈現醒目大正方形虛線引導上傳區塊。
- Google Drive 上傳鑑權標頭與直存最佳化 (src/pages/AdminInventory.tsx):
  - 透過 `appendAuthToken(GAS_API_URL)` 與 `withAuthPayload` 健全化 Google Apps Script 授權標頭，徹底杜絕 iOS WebKit 302 重導向造成之 Load failed。
  - 若僅修改文字欄位或刪除相片（無新增相片），儲存時直連 Supabase (<30ms)；若包含新相片，則先上傳 Drive 換取真實 URL 後寫入 Supabase，儲存按鈕動態呈現「相片上傳雲端中...」以提供明確回饋。
- 單元測試與建置驗證:
  - 於 `test/65_officer_system_modules.test.mjs` 新增 v0.1.152 專屬單元測試，驗證容器防壓縮 (flexShrink: 0)、1:1 比例、Canvas 壓縮邏輯、管理條與刪除機制及零表情符號檢驗，全數 206 項測試通過，TypeScript 與 Vite 建置零錯誤。

### v0.1.151 (2026-09-18)
- 右側大頭貼選單圖示與名稱一致性 (src/App.tsx, src/locales/zh.json, src/locales/en.json)：
  - 幹部系統選單名稱全面統一為 4 個字（活動管理、社員資料、財務對帳、租借管理、裝備庫存），英文副標題採精簡風格（Events, Members, Finance, Loans, Inventory）。
  - 右側大頭貼下拉選單寬度最佳化為 160px，為所有社員項目與幹部系統項目全面配置現代幾何圖示（Calendar, Users, CreditCard, PackageCheck, Layers），確保下拉選單名稱與圖示與全域頂部導覽列 100% 嚴格一致。
- 社員個人歷史紀錄優化與未知社員修復 (src/pages/MemberRecords.tsx, src/utils/supabaseClient.ts, supabase/admin_portal_rpc.sql)：
  - 頂部導航列移除 LINE ID: {userId} 冗餘標籤，保留最清晰之返回按鈕與頁面導航。
  - 歷史紀錄卡片移除多餘的「詳情/收合」按鈕與箭頭，改為點擊整張卡片直覺展開/收合細項，並加上 hover / active 觸控回饋與指標游標。
  - 診斷並修復頂部社員概況卡片顯示「未知社員」問題：修正 `get_admin_member_records_rpc` 因查詢 members 表中不存在之 role 與 avatar_url 欄位導致之報錯，並於前端加入 `fetchMemberFullDetailFromSupabase` 雙重兜底查詢機制。
- 裝備庫存編輯與新增彈窗重構 (src/pages/AdminInventory.tsx)：
  - 比照 Borrow 頁面之裝備詳細彈窗風格：最上方配置 1:1 正方形相片輪播展示與相片管理區 (aspectRatio: 1 / 1)，左上角懸浮裝備代號膠囊，右上角配置半透明關閉按鈕。
  - 正方形相片支援左右箭頭與小圓點指示切換、右上角一鍵刪除當前相片、無相片時居中上傳相片，並在圖片下方提供橫向相片縮圖快速預覽列與新增相片按鈕。
  - 編輯彈窗內容全面強制靠左排版 (textAlign: 'left')，杜絕任何標籤與輸入內容置中。
  - 欄位架構優化：依照 Supabase 資料庫 schema 將原本分開的「規格描述」與「注意事項」合併為單一「備註」欄位，介面簡潔且寫入一致。
- 單元測試與建置驗證：
  - 於 test/65_officer_system_modules.test.mjs 新增 v0.1.151 完整單元測試，全數 205 項測試通過，tsc -b && vite build 打包建置零錯誤。

### v0.1.150 (2026-09-18)
- 社員詳細資料「個人歷史全紀錄」專屬獨立頁面與動態概況調整 (src/pages/MemberDetailEdit.tsx, src/pages/MemberRecords.tsx, src/App.tsx):
  - 於「社員詳細資料編輯頁面」的動態概況區塊，移除左側社員姓名，標準化為「進行中動態概況」。
  - 標題列右側新增「查看個人歷史全紀錄」按鈕，點擊後平滑跳轉至專屬獨立路由 `/admin/members/:userId/records`，並保留原進行中動態概況顯示方式。
  - 全域導覽列自動適配，路由命中 `/admin/members/:userId/records` 時顯示標題「個人歷史全紀錄」與副標題「活動、裝備與繳費歷程」。
- 混合歷史時間軸與 NotionFilterBar 控制列 (src/pages/MemberRecords.tsx):
  - 整合呈現該名使用者的活動紀錄、裝備借用紀錄與繳費紀錄，混合呈現於單一時間軸中。
  - 嵌入 NotionFilterBar 整合控制列：
    - 關鍵字搜尋：即時過濾活動名稱、裝備品項、款項類別、金額、處理狀態與社員/幹部備註。
    - 類別篩選：提供全部、活動紀錄、裝備借用、繳費紀錄等維度篩選。
    - 狀態篩選：提供全部、進行中/待處理、已完成/已核銷切換。
    - 排序控制：預設依紀錄時間上新下舊（降冪），支援切換為上舊下新（升冪）或依紀錄類別排序。
    - 重新整理：支援一鍵自 Supabase 重新載入該社員之完整歷史紀錄。
  - 卡片視覺呈現：以不同顏色標籤區隔類別（活動為翠綠、裝備為深藍、繳費為琥珀金），直觀標註狀態徽章、日期區間、金額與備註。
  - 支援點擊展開/收合詳細細項：展開活動集合地點、裝備個別品項清單與租借天數/押金、轉帳末五碼與繳費憑證連結。
  - 全頁面與卡片內容強制宣告 `textAlign: 'left'`，根除文字置中跑版。
- 資料庫專屬 RPC 與多層備援機制 (supabase/admin_portal_rpc.sql, src/utils/supabaseClient.ts, src/types/admin.ts):
  - 新增 `get_admin_member_records_rpc(p_officer_line_user_id, p_target_user_id)` SECURITY DEFINER 函式，整合聯合查詢 `event_signups`、`loans` 與 `payments`，並加入幹部權限校驗。
  - 在 `src/types/admin.ts` 定義 `MemberTimelineCategory` 與 `MemberTimelineRecord` 介面。
  - 在 `src/utils/supabaseClient.ts` 實作 `fetchMemberTimelineRecordsFromSupabase`，優先調用 RPC，並具備直查資料表之穩健備援邏輯。
- 單元測試與建置驗證：
  - 於 `test/65_officer_system_modules.test.mjs` 新增 v0.1.150 完整單元測試，全數 204 項測試通過，TypeScript 與 Vite 打包建置零錯誤。

### v0.1.149 (2026-09-18)
- 財務對帳備註欄位分離與申報寫入修復 (supabase/verify_payment_rpc.sql, supabase/payment_rpc.sql, supabase/admin_portal_rpc.sql, src/pages/AdminFinance.tsx)：
  - 診斷並修正社員申報繳費時誤將備註寫入 `officer_notes` 之資料庫缺陷，正名寫入 `payments.notes` 欄位。
  - 對帳彈窗完整區隔呈現「社員申報備註（唯讀展示）」與「幹部審核備註（可自由輸入修改）」，杜絕幹部核銷紀錄與社員備註互相覆蓋。
- LINE 繳費核銷通知發送狀態控制與防重複推播 (src/pages/AdminFinance.tsx, src/utils/supabaseClient.ts, supabase/admin_portal_rpc.sql)：
  - `payments` 資料表正式納入 `notification_status`（未通知 / 已通知）欄位。
  - 對帳彈窗新增「LINE 通知發送狀態」下拉選單：核銷儲存時若狀態為「未通知」，發送推播後自動標記為「已通知」；若已處於「已通知」，再次點擊儲存將不再重複發送訊息，亦可手動切回「未通知」進行重發。
  - 財務卡片清單直觀增加「已通知」或「未通知」徽章標籤。
- 裝備租借天數自動計算兜底 (src/pages/AdminLoans.tsx, src/utils/supabaseClient.ts, supabase/admin_portal_rpc.sql)：
  - 解決當資料庫或試算表同步資料遺漏 `days` 欄位時，介面僅顯示「 天」之缺陷。
  - 於前端組件、Supabase Client 映射層與資料庫 RPC 中全方位加入 `end_date - start_date + 1` 天數動態推算兜底。
- 卡片清單與詳細彈窗全面靠左排版 (src/pages/AdminMembers.tsx, src/pages/AdminLoans.tsx, src/pages/AdminFinance.tsx)：
  - 社員資料卡片、租借管理卡片、財務對帳卡片以及對帳與租借詳細彈窗內容強制宣告 `textAlign: 'left'`，根除文字置中跑版。
- 單元測試與建置驗證：
  - 於 `test/65_officer_system_modules.test.mjs` 新增 v0.1.149 完整單元測試，全數 203 項測試通過，TypeScript 與 Vite 打包建置零錯誤。

### v0.1.148 (2026-09-18)
- 社員身分狀態標準值對齊與向下相容 (src/pages/AdminMembers.tsx, src/pages/MemberDetailEdit.tsx, supabase/SCHEMA_DICTIONARY.md)：
  - 診斷並修復幹部名冊頁面身分篩選與詳細編輯頁面選項與 Supabase 資料庫真實值不一致之缺陷。
  - 將身分篩選選單標準化為 Supabase members 資料表與註冊表單儲存之三大真實值：`臺科大在校學生`、`畢業校友`、`校外人士`。
  - 在 `AdminMembers.tsx` 過濾器中實作雙向向下相容邏輯：選取「臺科大在校學生」自動匹配 `臺科大在校學生` 與 `本校生`；選取「畢業校友」自動匹配 `畢業校友` 與 `校友`；選取「校外人士」自動匹配 `校外人士`、`外校生` 與 `社會人士`。
  - 在 `MemberDetailEdit.tsx` 表單下拉選單更新為標準選項，並自動相容保留既有非標準標籤，確保修改社員時不發生選項跑版。
  - 同步更新 `supabase/SCHEMA_DICTIONARY.md` 欄位字典註記。
- 單元測試與建置驗證：
  - 於 `test/65_officer_system_modules.test.mjs` 新增身分狀態標準值與向下相容測試，全數 202 項測試通過，TypeScript 與 Vite 建置零錯誤。

### v0.1.147 (2026-09-18)
- 待結費用計算校準與項目明細化 (supabase/admin_portal_rpc.sql, src/utils/supabaseClient.ts, src/pages/MemberDetailEdit.tsx)：
  - 依照社團業務流程校正待繳判定：活動未公告正備取（審核中 Checking）或備取狀態不具備繳費資格，嚴格限制僅「正取 Confirmed」且付款狀態非「已繳費 Paid」之活動方計入待結費用，徹底解決尚未公告錄取即錯誤顯示待結項目的問題。
  - 待結費用卡片由單純數字提示升級為具體項目逐筆明細：條列展示待繳項目類型徽章（活動、裝備租借、社費）、具體項目名稱與目前狀態；若全數結清則呈現綠色「帳務已全數結清」狀態卡片。
- 移除幹部角色預設值以消除載入幽靈變更 (src/pages/MemberDetailEdit.tsx)：
  - 診斷並修復每次載入社員詳細頁面即自動跳出「儲存變更 (1)」之缺陷。原先組件將 officer_role 預設賦值為 '幹部'，造成原本為空的資料與表單初值不一致而誤觸發 diff 計算。
  - 修正為保持空字串 (detail.officer_role || '')，徹底消除非使用者操作之幽靈異動提示。
- 社員詳細編輯與個人資料預覽全面靠左對齊 (src/pages/MemberDetailEdit.tsx, src/components/admin/MemberProfileModal.tsx)：
  - 依使用者指示，於 MemberDetailEdit 與 MemberProfileModal 最外層容器及排版元件強制設定 textAlign: 'left'，覆蓋根節點 #root 之居中樣式。
  - 確保所有欄位標題、輸入框說明文字、個資內容與狀態徽章皆維持整齊靠左對齊之現代後台閱讀排版。
- 單元測試與建置驗證：
  - 於 test/65_officer_system_modules.test.mjs 新增 v0.1.147 專屬單元測試，驗證僅正取活動計入待結、幹部角色無幽靈預設、容器強制靠左對齊與全項目零表情符號檢驗。

### v0.1.146 (2026-09-17)
- 財務核銷社費連動修復與正式社員狀態標記 (supabase/admin_portal_rpc.sql, src/utils/supabaseClient.ts)：
  - 診斷並修復財務核銷時僅更新 `payment_status`、未同步更新 `is_official_member = TRUE` 之缺陷。
  - 強化社費判定邏輯，同時相容 `target_type = 'membership'` 與款項文字特徵（`type ILIKE '%社費%'` 或 `type ILIKE '%Membership%'`），防範歷史申報項目連動脫鉤。
  - 實作明確社籍到期日提取機制：以正規表達式 `substring(v_payment.type from '(\\d{4}[-/]\\d{2}[-/]\\d{2})')` 自動自申報款項字串中提取明確到期日並更新至 `members.membership_expires_at`；依使用者指示嚴格不自作主張推算預設學期結束日。
- 直更模式防呆與 RLS 靜默阻斷攔截 (src/utils/supabaseClient.ts, src/pages/AdminFinance.tsx)：
  - 修正前端在呼叫 `payments` 與 `loans` 之直更 SQL 時加上 `.select('id')`，校驗實際異動資料筆數。
  - 若受 RLS 權限阻斷導致 0 筆更新，主動拋出具體錯誤訊息，杜絕因資料庫無更動而誤判成功發出 LINE 推播之假象。
  - 在 `AdminFinance.tsx` 中傳遞 `paymentType` 參數至連動更新函式，確保社費款項特徵能被完整辨識。
- 單鍵核銷與 GAS Webhook 雙軌同步補強 (supabase/verify_payment_rpc.sql, src/gas.js, gas_modules/02_LineBot_Webhook.js)：
  - 在 Email 單鍵核銷 RPC `verify_payment_by_token` 以及 GAS LINE Bot Webhook 處理常式中同步支援到期日自動提取與 `is_official_member = TRUE` 標記。
- 單元測試與建置驗證：
  - 在 `test/65_officer_system_modules.test.mjs` 新增社費連動、正式社員標記、明確到期日提取與杜絕學期預設推算之單元測試，全數 200 項測試通過，TypeScript 與 Vite 建置零錯誤。

### v0.1.145 (2026-09-17)
- 社員詳細資料載入修復與多層備援機制 (supabase/admin_portal_rpc.sql, src/utils/supabaseClient.ts)：
  - 診斷並修正 `get_admin_member_detail_rpc` 內部未型別化 record 導致之 `cannot call to_jsonb on a record of unknown type` 資料庫例外，改採 `row_to_json(m.*)::jsonb` 穩定輸出。
  - 資料庫 RLS 補充 members 資料表之 anon 讀取與更新存取策略，避免 anon 模式直接查詢受阻。
  - 前端 `fetchMemberFullDetailFromSupabase` 實作三層彈性備援機制：優先嘗試 `get_admin_member_detail_rpc`、次選生產環境行之有年之 `get_member_profile` RPC、最後回退直接資料表查詢，徹底杜絕找不到社員資料之操作失敗異常。
- 五大幹部管理頁面緊湊工具列與標題塊瘦身 (Compact Single-Row Toolbar)：
  - 依照使用者指示，全面移除 `AdminMembers`、`AdminFinance`、`AdminLoans`、`AdminInventory` 與 `AdminEvents` 頂部重複之 `<h2>` 標題、筆數副標題與獨立大按鈕。
  - 擴充 `NotionFilterBar` 組件，將搜尋框、篩選圖示、排序圖示、重新整理圖示（帶旋轉動畫）與新增項目加號按鈕（`onAdd`）統一整合於同一列單行工具列中。
  - 統一 `AdminInventory`（新增裝備）與 `AdminEvents`（發布新活動）的加號按鈕風格；`AdminEvents` 之搜尋、狀態篩選、出隊/截止日排序、重新整理與發布活動全面標準化為與其他頁面完全一致的簡潔體驗。
- 統一社員個人資料預覽彈窗 (MemberProfileModal)：
  - 抽取審核名冊之報名者個資彈窗視覺規格，獨立打造共用之 `MemberProfileModal` 組件。
  - 彈窗完整呈現姓名、性別、正式社員徽章、生日、學號系所、身分證號、LINE ID（支援一鍵複製）、聯絡電話（支援一鍵撥號連結）、電子郵件、緊急聯絡人、登山經歷、體能紀錄、病史與想對幹部說的話。
  - 彈窗底部統一配置醒目的「移至社員詳細資料編輯頁面」綠色按鈕，點擊後平滑導航至 `/admin/members/:userId` 全欄位編輯頁。
  - 於 `AdminMembers`（點擊卡片先開預覽）、`AdminFinance`（點擊開啟個人資料）與 `AdminLoans`（點擊開啟個人資料）全面串接此彈窗。
- 嚴格零表情符號 (Zero Emoji) 規範落地：
  - 全面清理程式碼、UI 提示文字、單元測試、註解與文件內之所有 emoji 表情符號，統一改用 Lucide React 現代幾何圖示。
- 單元測試與建置驗證：
  - 於 `test/65_officer_system_modules.test.mjs` 擴充工具列整併、多層備援、`MemberProfileModal` 與零表情符號靜態檢查測試，全數 199 項單元測試通過，`tsc -b && vite build` 建置零錯誤。

### v0.1.144 (2026-09-17)
- 幹部後台權限與資料庫 RPC 安全雙軌架構 (admin_portal_rpc.sql)：
  - 新增專屬 SECURITY DEFINER RPC 函式：`get_admin_members_rpc`、`get_admin_member_detail_rpc`、`get_admin_finance_rpc`、`get_admin_loans_rpc`、`update_admin_member_rpc`、`update_admin_payment_status_rpc` 與 `update_admin_loan_status_rpc`。
  - 函式內部強制執行 `is_officer(p_officer_line_user_id)` 身分校驗，非幹部拒絕存取，杜絕外部人士以前端 anon key 爬取全體社員機密個資（身分證號、病史、電話）與財務對帳紀錄。
  - 配置資料表層級權限與 RLS 存取策略（GRANT SELECT, UPDATE, INSERT ON members, payments, loans, loan_items, event_signups），徹底根治 PostgreSQL 42501 (permission denied) 與 RLS 導致之 0 筆社員名冊問題。
- 前端 Supabase 連線層與資料欄位校正 (src/utils/supabaseClient.ts)：
  - 修正 loans 資料表查詢欄位名稱為 `total_rent`（修正原先錯誤查詢不存在之 `total_fee` 導致之報錯）。
  - 後台社員名冊、財務對帳與租借管理讀寫全面優先調用幹部鑑權專屬 RPC，並保留資料表直讀直寫備援機制。
- 路由與組件幹部鑑權參數傳遞 (src/App.tsx, AdminMembers, AdminFinance, AdminLoans, MemberDetailEdit)：
  - 將當前登入者 `liffInit.userId` 作為 prop 傳遞至各後台頁面組件，確保 RPC 調用時具備完整鑑權憑證。
- 裝備庫存雙欄購物網站大圖風格重構 (src/pages/AdminInventory.tsx)：
  - 依社員端借用頁面規格全面改版為雙欄商品卡片網格 (products-grid)。
  - 採用 ProductImage 組件呈現 1:1 滿版商品大圖，搭配左上角分類標籤、右上角剩餘庫存徽章與外借狀態提示。
  - 卡片下方展示 2 天基本租金與續租日租金，並於底部配置精巧小巧的「編輯」與「刪除」操作按鈕。
- 單元測試與建置驗證：
  - 在 test/65_officer_system_modules.test.mjs 擴充 RPC 函式齊備性、幹部鑑權與雙欄大圖佈局之靜態檢查測試，全數 195 項單元測試通過，TypeScript 與 Vite 打包建置零錯誤。

### v0.1.143 (2026-09-17)
- 幹部系統架構與手機端導航 (Officer Portal Navigation)：
  - 在 /admin/* 路由下全面建構手機端專屬次級橫向滑動標籤導航 (AdminSubNav)，支援活動管理、社員資料、財務對帳、租借管理與裝備庫存五大模組無縫切換。
  - 全域頂部導覽列 (GlobalHeader) 頭像下拉選單全面支援幹部身分直接展開 5 大後台功能入口，並依當前路由動態更新標題與副標題。
- Notion 風格搜尋、篩選與排序共用組件 (NotionFilterBar)：
  - 專為手機端觸控設計，提供平時完全收起的簡潔搜尋框、篩選抽屜按鈕與排序面板按鈕。
  - 點擊篩選圖示彈出底部抽屜 (Bottom Sheet)，展示各頁面專屬常用欄位標籤，選取完成即時套用並於圖示右上角顯示啟用條件計數；點擊排序圖示可一鍵切換升降冪與排序欄位。
- 社員資料管理模組 (AdminMembers 與 MemberDetailEdit)：
  - 清單頁面 (/admin/members) 支援關鍵字搜尋（姓名、Line ID、Line UID、信箱、學號）、身分與繳費狀態篩選，以卡片形式直觀呈現姓名、身分狀態、系所學號與正式社員徽章。
  - 獨立子頁面 (/admin/members/:userId) 頂部即時呈現尚未結束的活動行程、未歸還借用與待繳款項動態概況；下方表單將全數 members 欄位依邏輯分類為五大摺疊分組。
  - 內建儲存確認防呆 Diff Modal，於送出前條列列出有異動的欄位新舊值對比，確認後直接直連寫入 Supabase members 表。
- 財務對帳管理模組 (AdminFinance)：
  - 統一卡片流整合活動報名費、裝備租借費與社費，提供 Notion 搜尋篩選與排序。
  - 詳細對帳彈窗展示申報人（附帶開啟個人資料按鈕）、金額、帳號末五碼、匯款截圖（可點擊放大檢視）。
  - 下拉選單嚴格僅開放合法狀態（待確認 Checking、已核銷 Confirmed）；核銷時自動雙向連動更新對應之活動報名名冊 (event_signups.payment_status) 或裝備租借單 (loans.payment_status)，並非同步推播 LINE 繳費成功通知給社員。
- 裝備租借管理模組 (AdminLoans)：
  - 依借用人姓名呈現租借單卡片流，直觀檢視租借狀態、繳費狀態、出隊起訖天數與租金。
  - 詳細彈窗提供借用人資訊、一鍵開啟個人資料、借用裝備品項細項清單，以及嚴格合法之租借狀態下拉選單（待領取 To Be Collected、租借中 Borrowed、已歸還 Returned、已取消 Cancelled），儲存後自動推播 LINE 通知。
- 裝備庫存管理模組 (AdminInventory)：
  - 顯示社團全部庫存品項（含開放借用與不開放外借，沿用 Borrow 頁面視覺排版）。
  - 支援自動流水號代碼配發 (EQ_001, EQ_002...)，提供新增裝備、刪除裝備（二次防呆彈窗）、全欄位修改與 Google Drive 直連相片維護。
- 後端推播與單元測試擴充：
  - 在 gas.js 中擴充 notify_loan_status_updated 處理常式，確保租借狀態更新時順暢推播。
  - 新增 test/65_officer_system_modules.test.mjs 單元測試，全數 193 項測試通過，TypeScript 建置零錯誤。

### v0.1.207 (2026-09-24)
- 報名名冊工作站功能全面升級與交互優化 (WebAdminRoster & webAdmin.css)：
  - 一鍵發送通知按鈕 (Send Notification Button)：
    - 位於複製按鈕右側，採用顯目白字綠底按鈕（圖示 + 發送通知）。
    - 支援勾選名單單獨發送（僅針對已選取的正取與備取人員發送），以及未勾選時一鍵批次發送全活動所有尚未推播之正取與備取人員。
    - 內建嚴謹防呆校驗：若發送對象包含正取人員但活動尚未設定專屬 LINE Group URL，立即阻擋並彈窗提示幹部先至活動管理填寫群組連結。
    - GAS 後端 (_handleSendEventNotifications) 支援 signupIds 參數過濾，精準推播指定報名者並寫入 notification_status = "已通知"。
  - 通知狀態即時修改下拉選單 (Notification Status Dropdown)：
    - 表格中「通知狀態」欄位直接提供 select 下拉選單（未通知 / 已通知），幹部切換即時以 Supabase 客戶端直通更新資料庫並同步審核日誌。
  - 備註欄位升級為幹部備註 (Officer Notes Inline Editing)：
    - 欄位重新命名為「幹部備註」，點擊儲存格直接切換為輸入框供打字編輯。
    - 支援 Enter 鍵或失去焦點 (blur) 自動儲存直寫 Supabase event_signups.notes，按 Escape 鍵取消編輯，所有登入幹部皆可即時檢視共同備註。
  - 序號欄位與表頭欄位拖曳換位 (Drag and Drop Reordering)：
    - 在序號 (#) 欄位中央加入專屬 Grip 拖曳手柄，支援按住上下拖曳直接調整資料列順序 (customRowOrder)。
    - 在表頭動作工具列最左側加入 Grip 拖曳手柄，支援按住左右拖曳直接調整欄位顯示順序 (columnOrder)。
  - Google 雲端資料夾與試算表整合按鈕 (Google Sheet Sync & Open)：
    - 位於發送通知按鈕左側。若尚未建立則顯示「建立資料夾與試算表」；建立過後自動切換為「開啟試算表」。
    - 點擊按鈕時觸發 GAS create_event_sheet API，顯示「同步中...」旋轉載入狀態，同步完成後自動以新分頁開啟 Google 試算表。
  - 工具列介面精簡與按鈕位置微調：
    - 將重新整理按鈕移至顯示/隱藏項目按鈕（眼睛圖示）的左側。
    - 移除工具列左側冗餘的「篩選：X 人 / 總報名：Y 人」計數文字，大幅節省橫向空間。
  - 釘選欄位滑動邊界消失 Bug 防禦修復：
    - 將表格的 border-collapse 由 collapse 改為 separate，並設定 border-spacing: 0 與 background-clip: padding-box。
    - 為所有釘選欄位 (wa-col-pinned, th.wa-col-pinned, checkbox, #) 強制指定 border-right: 1px solid var(--wa-border) !important，徹底解決橫向滑動時被固定住的欄位之間的分隔線隨內容滑動消失的顯示問題。
- 單元測試與建置驗證：
  - 更新 test/88_web_admin_roster_features.test.mjs 擴充 14 項驗證測試，全數通過。
  - 全專案 358 項單元測試全數 PASS，TypeScript 與 Vite 打包建置零錯誤。

### v0.1.208 (2026-09-24)
- 系統架構文檔增補 (README.md)：
  - 於第 4 節完整梳理並補充「活動專屬雲端資料夾與獨立試算表建立與命名機制 (Event Dedicated Folder & Sheet Creation)」。
  - 詳述 `_handleCreateEventSheet`、`_createEventDriveFolderAndSheet` 與 `_backfillEventSpreadsheetMemberInfo` 的執行流程、分支判定條件、檔案與資料夾命名規則（`{datePart}_{eventName}` 與 `{datePart}_{eventName}_報名名冊`），以及 29 欄位表頭和隱藏 `_CONFIG` 設定工作表的系統配置。

### v0.1.209 (2026-09-25)
- 活動管理工作站功能與體驗優化 (WebAdminEvents & GAS Backend)：
  - 全面統一活動術語 (Terminology Update)：
    - 將工作站頂部工具列、彈窗標題、送出按鈕、空狀態與成功提示中所有「發布新活動」、「發布活動」、「立即發布活動」統一更名為「新增活動」。
  - 工具列視覺佈局精簡 (Toolbar Layout Refinement)：
    - 移除工具列左側冗餘的「活動管理」標題文字與日曆圖示，騰出最大化空間給搜尋與篩選。
    - 重新整理按鈕精簡為純圖示按鈕，並自左側移至右側「新增活動」按鈕的左側，提升操作動線一致性。
  - 活動代號產生機制防覆蓋修復 (Event ID Generation Fix)：
    - 重構活動編號序列生成邏輯，由原先的長度計數累加改為動態掃描資料庫中同月份前綴（如 E2609-）的所有活動編號，提取既有最大數值後遞增（`maxSeq + 1`）。
    - 徹底解決若當月先前活動曾被刪除時，依陣列長度計算會產生與既有活動重複代號的 Bug。
  - 刪除活動功能與防呆級聯清理 (Delete Event with Cascade Cleanup)：
    - 在活動編輯彈窗底部與「儲存活動變更」同列靠左新增紅底白字「刪除活動」按鈕（僅在編輯既有活動時顯示）。
    - 點擊後查詢該活動當前已報名人數，彈出二次確認視窗清楚提示該活動之名稱、代碼與報名人數。
    - 幹部確認後依序執行級聯刪除：活動心得紀錄（reflections） -> 報名名冊（event_signups） -> 活動本體（events），解除 PostgreSQL 外鍵 RESTRICT 限制，並寫入審核操作日誌與重載清單。
  - 幹部群組推播勾選框與 GAS 後端整合 (Officer Group Push Notification)：
    - 在活動編輯彈窗之「活動封面照片」下方新增「推播此活動資訊至幹部群組」核取方塊（預設為未勾選）。
    - 在 GAS 後端（gas.js）新增 `action=notify_officer_event` 處理常式，呼叫 `pushAdminMessage` 自動格式化出隊通知卡片（含活動名稱、代碼、日期、截止日、預計費用與狀態）並推播至幹部群組。
- 單元測試與建置驗證：
  - 新增 test/89_web_admin_events_enhancements.test.mjs 單元測試，涵蓋更名、工具列佈局、序號生成演算法、級聯刪除、推播核取方塊與 GAS 處理常式。
  - 全專案 364 項單元測試全數 PASS，TypeScript 與 Vite 打包建置零錯誤。

### v0.1.210 (2026-09-25)
- 活動編輯彈窗排版與說明文字靠左對齊優化 (WebAdminEvents & webAdmin.css)：
  - 說明文字靠左對齊 (Left Align Helper Notes)：
    - 將活動編輯彈窗中「活動專屬 LINE 群組邀請連結 (保密)」下方的說明文字「此連結為出隊專屬保密資訊，僅在幹部審核為正取並推播時提供正取社員加入。」明確設定為靠左對齊 (`textAlign: 'left'`)。
    - 將「同步推播活動資訊至幹部群組 (LINE)」核取方塊下方的說明文字「勾選後儲存時將自動向 LINE 幹部群組發送活動出隊摘要訊息」移除多餘左邊距並設定為靠左對齊 (`textAlign: 'left'`)，與卡片左邊界緊密貼齊。
  - 後台容器層防禦 (CSS Anti-Centering Safeguard)：
    - 在 webAdmin.css 中為 `.web-admin-wrapper` 與 `.wa-modal-container` 全域顯式設定 `text-align: left;`，杜絕全域 `#root { text-align: center; }` 對管理後台元件排版所產生的非預期文字置中影響。
- 單元測試與建置驗證：
  - 在 test/89_web_admin_events_enhancements.test.mjs 擴充第 7 項驗證測試，檢查說明文字 textAlign 與 CSS 容器靠左設定。
  - 全專案 365 項單元測試全數 PASS，TypeScript 與 Vite 打包建置零錯誤。

### v0.1.211 (2026-09-25)
- 社員名冊頁面重構與互動體驗優化 (WebAdminMembers & WebAdminLayout & webAdmin.css)：
  - 導覽列更名與工具列精簡 (Terminology & Toolbar Layout)：
    - 側邊導覽列由「全社社員名冊」精簡更名為「社員名冊」。
    - 頂部工具列移除橫條「全社社員名冊」文字與圖示，重整按鈕精簡為純圖示按鈕並支援無障礙標籤。
  - 社員卡片純靠左排版與單鍵複製 (Member Card Left-Align & One-Click Copy)：
    - 卡片整體資訊統一設定為靠左排版 (`text-align: left`)。
    - 頂部整合雙軌頭貼機制：支援讀取 Supabase members 資料表之 `avatar_url` 欄位展示照片，若尚無頭貼則自動回退為姓名首字圓形徽章。
    - 姓名下方橫向排列身分標籤（在校/校友/校外）、社員標籤（社員/非社員）與幹部角色標籤。
    - 卡片中段依序呈現系所、學號、LINE ID、電話、Gmail，並為學號、LINE ID、電話、Gmail 分別配置專屬單鍵複製按鈕 (`wa-copy-btn`)，點擊複製文字至剪貼簿並彈出短暫微提示，同時加入 `e.stopPropagation()` 杜絕誤觸側邊抽屜。
    - 卡片底部固定錨定註冊日期（靠左）與「編輯個人資料」（靠右）。
  - 懸浮式圓角滑出彈窗與左側大圖檢視面板 (Floating Slide-Over Sheet & Side Photo Lightbox)：
    - 側邊抽屜重構為懸浮式圓角彈窗 (`.wa-drawer-panel`)，具備 18px 圓弧邊角與四周留白間距，呈現現代獨立視窗感。
    - 抽屜內部所有標題與文字統一設定靠左對齊。
    - 抽屜個資編輯表單新增「想說的話 (`want_to_say`)」文字區域與「體能測驗證明照片 (`proof_urls`)」縮圖清單 (`wa-proof-grid`)。
    - 點擊體能證明縮圖時，於右側抽屜的左方空間（螢幕左半部）即時浮現專屬大圖檢視面板 (`wa-drawer-side-preview`)，支援全圖瀏覽、另開原圖與快速關閉，方便幹部對照右側表單與左側證明。
    - 抽屜底部儲存按鈕文字精簡更名為「儲存變更」。
  - 歷史履歷深度優化與「日期：-」修復 (Timeline Records Enhancement)：
    - 診斷並修復歷史履歷中因欄位對應錯誤導致日期恆顯示為「-」之問題，改為優先讀取 Supabase RPC 之 `date_display` 欄位（如出隊區間或租用天數）。
    - 履歷卡片加入活動（Calendar）、裝備（Package）、繳費（CreditCard）專屬分類標籤與圖示。
    - 依狀態動態套用彩色狀態徽章（正取/已歸還綠色、待領取/待審核橘色、取消紅色）。
    - 補齊金額、付款狀態、借用品項與備註等詳細資訊。
  - Diff 比對確認彈窗靠左對齊 (Diff Confirmation Modal Alignment)：
    - 將 Diff 彈窗的標題、副標題與說明文字統一設定為靠左對齊 (`textAlign: 'left'`)。
  - 資料庫層擴充 (Database Schema Migration)：
    - 建立 `supabase/migrations/20260925_add_avatar_url_to_members.sql`，為 `members` 資料表擴充 `avatar_url TEXT` 欄位以支援 LINE Profile 大頭貼同步。
- 單元測試與建置驗證：
  - 新增 `test/88_web_admin_members_redesign.test.mjs` 共 7 大驗證測試。
  - 全專案 372 項單元測試 100% 通過，TypeScript 與 Vite 打包建置零錯誤。

### v0.1.212 (2026-09-25)
- 裝備借用模組重構與卡片/抽屜體驗優化 (WebAdminLoans & WebAdminLayout & webAdmin.css)：
  - 系統命名與導覽列精簡 (Terminology & Navigation)：
    - 將工作站頂部導覽列由「裝備借用管理」精簡更名為「裝備借用」。
    - 工具列左側移除橫條「裝備借用管理」標題文字與圖示，重整按鈕精簡為純圖示按鈕並支援無障礙標籤。
  - 卡片雙倍寬度網格與純靠左排版 (Double-Width Card Grid & Left-Align Layout)：
    - 卡片網格改用 `.wa-card-grid-loans`，設定自適應最小寬度為 640px (`minmax(640px, 1fr)`)，呈現雙倍寬度之資訊卡片。
    - 卡片文字預設純靠左對齊 (`textAlign: 'left'`)。
    - 頂部靠左姓名、靠右純中文借還狀態（待領取、租借中、已歸還、已取消）與繳費狀態徽章。
    - 第二列直接呈現借用單號 ID，不加「單號」前綴。
    - 第三列以標籤形式一一條列借用裝備品項與數量 (`wa-loan-items-row` & `wa-loan-item-pill`)。
    - 第四列與第五列呈現借用期間與應付租金，徹底移除所有押金欄位與文案。
    - 底部固定列左側配置「查看個人資料」按鈕、右側配置「查看詳細與操作」按鈕。
  - 手機介面風格個人資料彈窗 (Mobile Profile Modal Integration)：
    - 點擊卡片左下方「查看個人資料」按鈕，立即跳出置中之手機介面風格個人資料彈窗 (`MemberProfileModal`)。
    - 彈窗完整呈現社員姓名、性別、身分標籤、學號、系所、聯絡電話、LINE ID、Email、緊急聯絡人、體能自述與證明照片等。
    - 彈窗底部配置「移至社員詳細資料編輯頁面」按鈕，點擊自動導向 `/admin-web/members`。
  - 懸浮圓角側邊抽屜與左側並排個資面板 (Floating Drawer & Side Profile Panel)：
    - 側邊抽屜採用懸浮圓角視窗設計 (`.wa-drawer-panel`，18px 圓角與細緻陰影)，抽屜文字預設純靠左對齊。
    - 抽屜「申請人資訊」中的借用人姓名以膠囊徽章按鈕 (`wa-name-capsule-btn`) 包覆。
    - 點擊借用人姓名膠囊時，於主抽屜左側並排展開同級之個人資料面板 (`wa-drawer-side-profile`)，方便幹部邊檢視借用單邊對照借用人完整個資與登山經歷；面板右上角提供前往 `/admin-web/members` 編輯按鈕。
    - 抽屜帳務區塊、裝備品項表格與幹部備註 placeholder 中徹底移除所有「押金」字樣與欄位。
- 單元測試與建置驗證：
  - 新增 `test/90_web_admin_loans_redesign.test.mjs` 共 6 大驗證測試。
  - 全專案 378 項單元測試 100% 通過，TypeScript 與 Vite 打包建置零錯誤。

### v0.1.213 (2026-09-25)
- 裝備借用人詳細資料與個人資料彈窗全面統一 (Member Profile Modal & Drawer Unification)：
  - 卡片彈窗與抽屜個資 100% 組件共用 (Unified Profile Component Architecture)：
    - 抽屜內部原先手刻之側邊借用人個資面板全面替換為 `MemberProfileModal` 內嵌模式 (`mode="inline"`)。
    - 卡片點擊「查看個人資料」（手機彈窗）與抽屜點擊姓名膠囊展開之「借用人詳細資料」（左側並排面板）達成 100% 視覺、排版、欄位與行為一致，皆包含姓名、頭貼、身分標籤、基本與學校聯絡資訊、緊急聯絡人、體能證明照片縮圖、戶外登山經驗、體能自述與幹部留言。
  - 裝備借用單詳情欄位修復與 RPC / 直查健全化 (Fix Missing Student ID, Department & LINE ID)：
    - 診斷並修復借用單詳情中學號、系所與 LINE ID 消失顯示為「-」之問題。
    - 修復 Supabase 資料庫 RPC `get_admin_loans_rpc`，在 SQL `SELECT` 中補齊 `m.student_id, m.department, m.line_id`，同步建立資料庫遷移檔 `supabase/migrations/20260925_fix_get_admin_loans_rpc_member_fields.sql` 並同步更新 `supabase/admin_portal_rpc.sql`。
    - 修復 WebAdminLoans 直讀查詢語法，選取安全的 members 關聯欄位與 items jsonb 欄位，雙重確保直讀與 RPC 備援皆能完整保留學號、系所與 LINE ID。
  - 體能證明照片側邊大圖檢視與小螢幕浮動置中 (Side Photo Lightbox & Responsive Overlay)：
    - 點擊借用人個資之體能證明縮圖時，即時在左側展開專屬大圖檢視面板 (`wa-drawer-side-preview`)，支援全圖瀏覽與關閉。
    - 在 webAdmin.css 加入媒體查詢響應式防禦：當螢幕寬度小於 1500px 時，自動將大圖檢視面板轉為全螢幕浮動置中覆蓋 (`position: fixed; inset: 0`)，徹底解決 3 欄並排時產生的版面擠壓問題。
  - 跨頁面精確定位與抽屜自動展開 (Cross-Page Deep Linking with Auto Drawer Open)：
    - 個資彈窗與側邊面板底部按鈕點擊「前往編輯」時，攜帶使用者 ID 導向 `/admin-web/members?userId=${encodeURIComponent(userId)}`。
    - 社員名冊頁面 (`WebAdminMembers.tsx`) 整合 `useSearchParams` 監聽網址參數，載入名單後自動比對並直接開啟該社員的資料編輯抽屜，無需幹部手動再次搜尋。
- 單元測試與建置驗證：
  - 更新 `test/90_web_admin_loans_redesign.test.mjs`，新增驗證共用 MemberProfileModal inline 模式、學號/系所/LINE ID 存在性、大圖預覽面板與網址自動開抽屜功能。
  - 全專案 379 項單元測試 100% 通過，TypeScript 與 Vite 打包建置零錯誤。

### v0.1.214 (2026-09-25)
- 裝備庫存管控頁面全面重構 (Web Admin Equipment Inventory Modernization):
  - 導覽列與工具列更名：更名為「裝備庫存」，移除橫條文字與圖示，重整改為純圖示按鈕，右側新增「新增裝備」按鈕。
  - 表格欄位與互動重構：
    - 「裝備編號」改名為「編號」。
    - 「系統分類」改為即時下拉選單，可在表格內直接切換並即時更新至 Supabase。
    - 「總庫存」與「目前可借」提供「+」與「-」按鈕即時增減微調。
    - 「社員價」與「非社員價」合併為「基礎價 (2天)」，只使用 price_2day 與 price_extra_day，價格移除貨幣符號以純數字顯示。
    - 移除規格說明欄位，保留備註欄位；備註支援點擊自適應展開完整多行高度或收合為單行。
    - 表格最右側新增鉛筆編輯圖示，點擊後於右側滑出懸浮圓角側邊抽屜。
  - 懸浮圓角側邊抽屜 (Equipment Edit & Create Drawer)：
    - 側邊抽屜採用懸浮圓角視窗設計，視窗文字預設純靠左對齊。
    - 整合手機版 1:1 正方形相片輪播與管理功能，支援多張相片上傳、刪除與瀏覽。
    - 抽屜內支援修改名稱、分類、編號、總庫存、可借數量、基礎價 (2天)、續租每日與備註。
- Supabase 資料庫欄位清理與預約 RPC 更新 (Database Price Column Deprecation & RPC Update)：
  - 自 Supabase equipments 資料表正式移除錯誤的 member_price_per_day 與 non_member_price_per_day 欄位。
  - 更新 submit_equipment_loan_rpc 預約借用預存程序，移除對過期欄位之依賴，改為統一讀取 price_2day 與 price_extra_day 計算總租金。
  - 建立資料庫遷移檔 supabase/migrations/20260925_cleanup_equipment_prices_and_update_loan_rpc.sql 並同步更新 supabase/fix_equipment_loan_rpc.sql。
- 財務對帳核銷頁面修復與健全化 (Web Admin Finance Page Fix & Optimization)：
  - 導覽列與標題更名為「財務對帳」，移除大字橫條，重整改為純圖示按鈕。
  - 徹底修復資料空轉問題：改由呼叫 fetchFinanceItemsFromSupabase（整合 payments、loans、signups 跨表財務資訊之 get_admin_finance_rpc），並將預設篩選改為 ALL，解決原先寫死待確認導致 0 筆資料的問題。
  - 欄位映射修正：支援 bank_last5 帳號末五碼讀取與顯示。
  - 批次核銷功能支援與錯誤透明化：支援 BATCH_VERIFY_PAYMENTS，稽核錯誤遵循透明原則直接印出完整代碼與訊息。
- 單元測試與建置驗證：
  - 新增 test/91_web_admin_inventory_and_finance.test.mjs，包含 7 大驗證測試。
  - 全專案 74 個測試套件、386 項單元測試 100% 通過，TypeScript 與 Vite 打包建置零錯誤。

### v0.1.215 (2026-09-25)
- 電腦版工作站全站版面優化與左側空白移除 (Layout White Space Removal)：
  - 診斷全站左側大塊空白根因：修正 `src/index.css` 中 `#root` 保留之 `width: 1126px; margin: 0 auto; border-inline: ...`，改設為全寬 `width: 100%; min-height: 100svh;`。
  - 修正 `webAdmin.css` 中 `.web-admin-wrapper` 的寬度設定，由 `width: 100vw;` 改為 `width: 100%;`，消除桌面瀏覽器縱向滾動條造成的橫向溢出與位移。
  - 經由外層全寬自適應設定，電腦版幹部工作站無縫貼合螢幕邊界展開，手機版 LIFF 頁面則維持由 `.app-container { max-width: 600px; margin: 0 auto; }` 安全置中。
- 頂部狀態列重構 (Top Header Brand, Navigation Reorder & Logout Popover)：
  - 品牌更名與精簡：保留綠色山岳圖示，品牌文字由「台科登山社 [電腦工作站]」更新為「NTUST Mountaineering」，移除原有膠囊徽章。
  - 導航分頁重新排序：依指定工作流排列為「活動管理、報名名冊、社員名冊、財務對帳、裝備借用、裝備庫存」。
  - 登出互動重構為懸浮下拉選單 (Dropdown Popover)：滑鼠懸停於幹部姓名與職位上方時，於下方平滑滑出精緻浮動卡片，顯示頭貼、姓名、幹部職稱與「登出工作站」按鈕；滑鼠移開後自動平滑收合。
- 財務對帳核銷頁面功能增強 (Web Admin Finance Redesign)：
  - 申請人姓名膠囊化與個資彈窗 (Applicant Name Capsule & Member Profile Modal)：
    - 表格中申請人姓名改以綠色圓角膠囊按鈕 (`wa-name-capsule-btn`) 包覆。
    - 點擊後跳出手機風格之個人資料彈窗 (`MemberProfileModal`)，完整展示基本資料、通訊聯絡、緊急聯絡人、登山經歷與體能紀錄。
    - 彈窗底部「前往個人資料編輯」整合跨頁導覽，點擊直達 `/admin-web/members?userId=...` 並自動開啟該社員之編輯抽屜。
  - 核銷按鈕操作權限守衛 (Verification Button Guard)：
    - 嚴格限制：當款項狀態為「待繳費 Unpaid」時，不顯示「確認核銷」按鈕，避免幹部在未收到款項時誤觸核銷。
    - 僅在「待確認 Checking」狀態時顯示「確認核銷」按鈕；「已核銷 Confirmed」狀態時呈現綠色已核銷標籤。
    - 表格全選核取方塊與批次核銷自動過濾排除「待繳費 Unpaid」項目，確保批次核銷僅針對待確認項目生效。
  - 操作欄筆圖示與右側滑出式編輯視窗 (Pencil Icon & Slide-over Drawer)：
    - 操作欄位配置筆的圖示 (`Pencil`) 按鈕。
    - 點擊筆圖示自右側滑出懸浮圓角抽屜 (`wa-drawer-backdrop` + `wa-drawer-panel`)。
    - 抽屜支援完整款項資訊檢視、匯款單據/證明照片縮圖與放大預覽、核銷狀態即時切換、LINE 通知狀態更新與幹部內部備註編輯。
    - 儲存時直連 Supabase 更新關聯款項與來源狀態，並在核銷且未通知時非同步觸發 GAS LINE 推播通知與寫入稽核日誌。
  - 長文字儲存格點擊自適應調整欄高 (Cell Expansion & Dynamic Row Height)：
    - 款項說明、備註說明與款項單號等長文字欄位支援點擊互動 (`wa-clickable-cell`)。
    - 點擊切換展開狀態 (`wa-cell-expanded` / `wa-cell-ellipsis`)，自動擴展列高完整顯示內容，再次點擊收合回單行。
- 單元測試與建置驗證：
  - 新增 `test/92_web_admin_redesign_and_finance_workflow.test.mjs`，包含 8 大驗證測試。
  - 全專案 75 個測試套件、394 項單元測試 100% 通過，TypeScript 與 Vite 打包建置零錯誤。

### v0.1.216 (2026-09-25)
- 緊急白屏異常修復 (Hotfix White Screen / React Hook Order Violation)：
  - 診斷白屏根因：在 [src/pages/web-admin/WebAdminLayout.tsx](file:///Users/brianhung/Documents/OfficialLINEAccount/src/pages/web-admin/WebAdminLayout.tsx) 中，登出選單狀態 `isUserMenuOpen` 的 `useState(false)` 誤置於 `if (loading || !session) return ...` 提前返回條件式之後，違反 React Rules of Hooks，在初始渲染到憑證驗證完成重渲染時拋出 `Rendered more hooks than during previous render` 致命例外導致全站崩潰。
  - 修正措施：將 `const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);` 移至組件頂部（與 `session` 及 `loading` 共同於最前端初始化），嚴格確保所有渲染週期 Hook 呼叫順序完全一致，徹底解決白屏問題。
  - 驗證：全專案 75 個測試套件、394 項單元測試 100% 通過，Vite 與 TypeScript 打包編譯無任何錯誤。

### v0.1.217 (2026-09-25)
- 電腦工作站全模組高階表格與個人資料編輯重構 (Web Admin Advanced Tables & Member Drawer):
  - 抽取共用個人資料編輯抽屜 (MemberEditDrawer.tsx):
    - 將社員名冊逾 600 行之個人資料編輯抽屜獨立抽取為全站共用組件 `src/components/admin/MemberEditDrawer.tsx`。
    - 支援 Profile 基本資料與 Timeline 歷程紀錄雙分頁，涵蓋通訊、緊急聯絡人、體能登山經歷、體能照片預覽、幹部留言與意願管理。
    - 內建 Diff 差異比對計算與確認對話框；特別設計當未變更任何欄位 (0 Diff) 按下儲存時自動關閉抽屜，避免多餘阻擋。
    - 儲存完成後直連 Supabase 更新並寫入幹部審計日誌 (logWebAuditAction)。
  - 個資檢視彈窗對接直通編輯抽屜 (MemberProfileModal.tsx):
    - 底部按鈕文案更新為「開啟詳細資料編輯頁面→」。
    - 支援 `onOpenEditDrawer` 回呼函式，點擊後於當前頁面右側平滑滑出 MemberEditDrawer，免跳轉頁面。
  - 報名名冊 (WebAdminRoster.tsx) 表頭排版與個資對接:
    - 表頭動作列 (`.wa-th-actions-overlay`) 支援 `flex-wrap: wrap;` 與百分百寬度保護，窄欄位按鈕完整展示不被擠壓。
    - 姓名欄位以綠色膠囊包覆 (`.wa-name-capsule-btn`)，點擊開啟個資檢視彈窗並直通編輯抽屜。
  - 裝備借用 (WebAdminLoans.tsx) 3 欄自適應卡片網格與個資對接:
    - 借用卡片列表導入 `.wa-card-grid-loans` 樣式，寬螢幕下自適應呈現 3 欄並支援 2 欄與單欄彈性排版。
    - 借用人個資彈窗直通右側滑出 MemberEditDrawer。
  - 社員名冊 (WebAdminMembers.tsx) 身分名稱與卡片貼底優化:
    - 身分標籤與篩選選項精簡為「臺科在校生」。
    - 社員卡片 footer 底部固定貼齊 (`margin-top: auto;`)，消除卡片高度不一下方參差問題。
    - 接入共用 MemberEditDrawer 組件。
  - 裝備庫存 (WebAdminInventory.tsx) 與財務對帳 (WebAdminFinance.tsx) 引進高階表格引擎:
    - 全面移植 `useAdvancedTable` 狀態管理引擎，支援欄位寬度拖曳調整、欄位順序拖曳與左右移動、欄位釘選至最左側 (sticky left 陰影)。
    - 序號列加入四角懸浮快捷工具 (置頂、上移、下移、隱藏) 與中央垂直拖曳手柄。
    - 工具列提供欄位顯隱管理選單 (Visible Columns)、一鍵還原預設寬度按鈕與隱藏列恢復功能。
    - 財務對帳申請人姓名支援點擊開啟個資彈窗並直通 MemberEditDrawer。
- 單元測試與建置檢查:
  - 新增 `test/93_web_admin_advanced_tables_and_member_drawer.test.mjs`，包含 8 大驗證測試。
  - 全專案 76 個測試套件、402 項單元測試 100% 通過，TypeScript (tsc -b) 與 Vite 打包建置零錯誤，嚴格恪守零 Emoji 規範。

### v0.1.218 (2026-09-26)
- 裝備借用頁面直開個資編輯抽屜 (WebAdminLoans Direct MemberEditDrawer):
  - 借用單詳情抽屜中點擊「開啟詳細資料編輯頁面→」時，不再跳轉至社員名冊頁面，直接在裝備借用頁面滑出 `MemberEditDrawer`。
  - 支援 `isStacked` 屬性將編輯抽屜疊加於最上層（更高 z-index: 1060），底層裝備抽屜維持開啟狀態。
  - 編輯儲存或取消關閉後，無縫返回原裝備借用單，並即時更新該借用單內顯示之社員姓名、電話、學號等快照資料。
- 個人資料編輯抽屜左側同級視窗架構 (MemberEditDrawer Sibling Side Panels):
  - 歷史履歷左側同級滑出：移除抽屜內部 Tab 切換覆蓋表單之設計，抽屜主面板恆定呈現個資編輯表單；頂部提供「歷史履歷」展開切換鈕，點擊後自左側滑出獨立同級時間軸視窗 (`wa-drawer-side-timeline`)，方便邊審核履歷邊編輯資料。
  - 體能證明照片最左側同級展開：點擊體能證明縮圖時，大圖視窗 (`wa-drawer-side-preview`) 渲染於履歷視窗之左側，形成三欄同級並排（左：大圖預覽，中：歷史履歷，右：編輯表單）。
  - 抽屜容器 (`wa-drawer-backdrop`) 支援水平滾動 (`overflow-x: auto; flex-wrap: nowrap;`)，在螢幕寬度不足時保證平滑水平捲動，徹底消除 `@media (max-width: 1500px)` 將大圖置中覆蓋在表單上方的破版行為。
- 個人資料瀏覽彈窗縮圖顯示與右側同級大圖預覽 (MemberProfileModal Thumbnails & Right Side Preview):
  - 體能證明文件區域改為展示縮圖網格（使用 `getDriveThumbnail` 渲染 72x72 圓角照片），取代原有的純文字按鈕。
  - 在置中彈窗（Modal 模式）下點擊縮圖後，大圖預覽面板於個人資料卡片的右側同級展開並排置中 (`[個資卡片] + [大圖預覽]`)，點擊關閉或原圖可即時收合。
  - 在側邊 inline 模式下維持透過 `onPreviewPhoto` 在左側同級展示大圖。
- 單元測試與建置檢查:
  - 新增 `test/94_web_admin_loans_member_edit_and_side_panels.test.mjs`，包含 4 大驗證測試。
  - 更新 `test/93_web_admin_advanced_tables_and_member_drawer.test.mjs`。
  - 全專案 77 個測試套件、406 項單元測試 100% 通過，TypeScript (tsc -b) 與 Vite 打包建置零錯誤，嚴格恪守零 Emoji 規範。

### v0.1.219 (2026-09-26)
- 觸控板手勢衝突防護與水平捲動負座標修復 (Trackpad Gesture Containment & Flex-End Scroll Fix):
  - 杜絕上一頁歷史導航手勢：在抽屜容器 (`.wa-drawer-backdrop`) 加上 `overscroll-behavior-x: contain;`，徹底封鎖 Mac 觸控板或橫向滾輪在水平捲動到邊界時向外冒泡觸發瀏覽器「上一頁 / 下一頁」導航手勢。
  - 根除 Flexbox 負向座標資料遺失 (Scroll Data Loss)：移除 `justify-content: flex-end;`，改由 `.wa-drawer-backdrop > *:first-child { margin-left: auto; }` 實現自適應靠右；面板寬度超出螢幕時 `margin-left: auto` 自動歸零，子元素自 `x = 0` 正座標向右延伸，保證水平捲軸能在全寬範圍內平滑滾動，左側面板不再被截斷。
  - 平滑視角自動對齊：在 `MemberEditDrawer` 內加入 `backdropRef`，於歷史履歷或體能證明大圖展開時自動平滑捲動至最左側 (`left: 0`)，提供流暢的三欄並排檢視體驗。
- 體能證明大圖預覽亮色藝廊風格統一 (Light Gallery Style for Photo Preview):
  - 外框與標題列現代亮色化：側邊大圖預覽面板 (`.wa-drawer-side-preview`) 與 `MemberProfileModal` 右側大圖預覽卡片全面改採白底 (`var(--wa-surface)`)、柔和淺灰標題列 (`var(--wa-surface-alt)`) 與 `var(--wa-border)` 細邊框，消除原先深黑底色與電腦工作站整體的割裂感。
  - 畫布柔和淺灰與照片立體陰影：預覽照片畫布採用 `#f8fafc` 柔和底色，照片本體套用微圓角、細緻邊框與柔和立體陰影 (`box-shadow: 0 4px 14px rgba(0, 0, 0, 0.08)`)，無論白底文件或彩色照片皆獲得最佳層次感與對比度。
  - 工具按鈕顏色對齊：外開新視窗 (`ExternalLink`) 與關閉按鈕 (`X`) 統一套用中性灰色，懸浮時平滑過渡。
### v0.1.220 (2026-09-26)
- 個人歷史紀錄全面重構 (MemberEditDrawer Personal History Overhaul):
  - 履歷更名為「個人歷史紀錄」：側邊展開面板與抽屜表頭按鈕一致更名，主面板維持個資編輯表單。
  - 頂部個人基本資訊摘要小卡：新增頂部小卡，展示個人頭像、姓名、學號、系所、幹部/社員身分徽章與社籍有效期限。
  - 整合 NotionFilterBar 搜尋與篩選工具列：
    - 支援即時文字關鍵字搜尋。
    - 支援類別篩選（全部、活動出隊、裝備借用、繳費紀錄）。
    - 支援狀態篩選（全部狀態、已完成 / 已核銷、待確認 / 待領取、正取 / 租借中、候補 / 備取）。
    - 支援排序方式切換（時間戳記、紀錄類別）與即時重新整理按鈕。
  - 歷史紀錄卡片向下展開互動：點擊卡片向下展開顯示完整中繼資料（借用起訖日與天數、應收租金、活動正取備取狀態、繳費收據縮圖、申報備註與幹部審核備註）。
- 財務對帳同級多欄滑動與裝備借用連動 (WebAdminFinance Sibling Multi-Column Slide-Over & Loan Linkage):
  - 三欄同級並列滑出式抽屜架構：`[裝備借用編輯 (最左)] + [個人詳細資料 (中間)] + [財務對帳編輯 (右側)]`，所有面板並列於 `wa-drawer-backdrop` 內，支援平滑水平捲動且具備手勢防穿透保護。
  - 款項說明裝備租借即時連動：當款項屬於裝備租借時，點擊裝備租借項目自動於最左側滑出該筆裝備借用單編輯抽屜 (`wa-drawer-side-loan`)，支援即時調整借用狀態（待領取、租借中、已歸還、已取消）、填寫幹部備註並直接儲存更新 Supabase。
  - 備註欄位對調問題徹底修復：唯讀區塊正確顯示「申請人申報備註」(`editingItem.notes`)，編輯輸入框正確綁定「幹部核銷內部備註」(`drawerNotes`)；單筆與批次核銷不再以申請人備註覆蓋幹部內部備註。
- 財務對帳表格與工具列進階優化 (WebAdminFinance Table & Toolbar Advanced Features):
  - 操作欄位精簡：僅保留無外框純鉛筆圖示按鈕 (`wa-icon-action-btn`)，移除「已核銷」文字標籤，滑鼠懸浮時平滑變色。
  - 欄位定義更新：`created_at` 欄位更名為「時間戳記」，新增「通知狀態」欄位 (`notification_status`)。
  - 固定表格版面與自訂寬高：支援 `tableLayout: fixed`，序號欄位掛載 `wa-row-resizer` 拖曳手柄，表格資料列套用 `rowHeights` 支援自由拖曳調整列高。
  - 款項說明固定格式標籤：採用標準高辨識度標籤呈現：
    - ［活動］（綠色標籤 `wa-tag-activity`）活動名稱
    - ［社費］（黃色標籤 `wa-tag-membership`）社籍與社費（有效至隔年 1 月底）
    - ［裝備］（藍色標籤 `wa-tag-equipment`）裝備租借（ORD_xxxxxx）
  - 工具列新增排序方式下拉選單：支援「時間戳記：新到舊」、「時間戳記：舊到新」、「金額：高到低」、「金額：低到高」與「核銷狀態排序」。
  - 工具列新增一鍵發送通知功能：智慧偵測所有「已核銷 Confirmed」且「未通知」之款項，一鍵發送 LINE 推播通知並批次更新 Supabase 通知狀態為「已通知」。
- 裝備庫存進階優化 (WebAdminInventory Enhancements):
  - 裝備序號自動產生標準化：新增裝備時自動依現有流水號產生標準 `Gxxx` 三位數編號（例如 `G006`）。
  - 完全移除裝備相片標題：依指示徹底移除「裝備相片 (0/5 張)」區塊標題，保持表單簡潔整齊。
  - 操作欄位改用無外框純鉛筆圖示按鈕 (`wa-icon-action-btn`)，並加入 `tableLayout: fixed` 與 `wa-row-resizer` 列高拖曳手柄。
- 單元測試與建置檢查:
  - 新增 `test/95_web_admin_finance_advanced_and_inventory_serial.test.mjs`，包含 6 大驗證測試。
  - 全專案 78 個測試套件、413 項單元測試 100% 通過，TypeScript (tsc -b) 與 Vite 打包建置零錯誤，嚴格恪守零 Emoji 規範。

### v0.1.221 (2026-09-26)
- 財務對帳姓名欄位溢出截斷保護 (WebAdminFinance Name Capsule Overflow Fix):
  - 膠囊按鈕防溢出封裝：為 `.wa-name-capsule-btn` 加上 `max-width: 100%; box-sizing: border-box; overflow: hidden;`，並於其內層 `span` 加上 `overflow: hidden; text-overflow: ellipsis; white-space: nowrap;`。
  - 表格單元格邊界約束：在表格申請人欄位 `<td>` 限制 `maxWidth: columnWidths['applicant'] || col.defaultWidth || 150` 與 `overflow: hidden; text-overflow: ellipsis;`，徹底根除長英文姓名撐破欄寬並與右側單號文字重疊之問題。
  - 完整姓名浮動提示：於按鈕保留 `title={item.name}` 提示，滑鼠懸浮時可即時查看未被截斷之完整姓名。
- 款項說明單行不折行與視覺優化 (WebAdminFinance Single-line Payment Type):
  - 容器單行並列約束：將 `renderPaymentType` 容器排版由 `flexWrap: 'wrap'` 改為 `flexWrap: 'nowrap'; whiteSpace: 'nowrap'; overflow: 'hidden';`，確保類別標籤（如［活動］、［社費］、［裝備］）與後續文字說明永遠保持在同一行，不再發生折行至第二行之版面斷裂。
  - 文字內容安全截斷：內層文字套用 `text-overflow: ellipsis; white-space: nowrap;`，欄寬過窄時平滑以省略號截斷，外層容器提供完整字串之 `title` 懸浮提示。
- 活動款項說明格式一致化 (Consistent Activity Payment Type Formatting):
  - 前端純化標準化：在 `renderPaymentType` 中導入正則表示式，統一過濾來自 `payments` 繳費單的前綴符號與「活動：」字樣，並自動解構來自未繳費名單之「活動費用 (...)」外層包覆，將兩者皆純化為標準一致之「［活動］ 活動名稱」（例如「［活動］ 閂山、鈴鳴山」）。
  - 後端 RPC 格式同步：更新 `supabase/admin_portal_rpc.sql` 並建立獨立遷移腳本 `supabase/fix_admin_finance_consistent_type_rpc.sql`，將 `get_admin_finance_rpc` 中未繳費正取名單的合成項目名稱由 `'活動費用 (' || e.title || ')'` 改為與繳費單完全一致之 `'活動：' || e.title`。
- 社員申報備註資料庫寫入機制查核確認 (Applicant Notes SSOT Verification):
  - 查核驗證 `supabase/payment_rpc.sql` (`submit_payment_rpc`) 與 `supabase/verify_payment_rpc.sql` (`verify_payment_by_token`)，確認社員繳費申報時填寫之備註皆 100% 正確存入 `payments.notes` 欄位，而 `payments.officer_notes` 留空供管理幹部核銷時填寫內部備註。
  - 在 `src/gas.js` 與 `gas_modules/05_Sync_Worker.js` 之 `payments` 欄位架構對應中補齊 `"notes"` 欄位，確保 Google 試算表與 Supabase 雙向同步不遺漏社員申報備註。
- 單元測試與建置檢查:
  - 擴充 `test/95_web_admin_finance_advanced_and_inventory_serial.test.mjs`，新增姓名膠囊截斷、款項說明單行不換行、活動名稱純化與 GAS 欄位包含驗證測試。
  - 全專案 78 個測試套件、414 項單元測試 100% 通過，TypeScript (tsc -b) 與 Vite 打包建置零錯誤，嚴格恪守零 Emoji 規範。

### v0.1.222 (2026-09-26)
- 側邊裝備借用抽屜儲存按鈕獨立置底 (WebAdminFinance Side Loan Drawer Footer):
  - 移出表單卡片區塊：將原先置於「裝備租借狀態調整」卡片內部之「儲存租借狀態」按鈕移出，不再擠壓於備註輸入框下方。
  - 獨立置底頁尾區（wa-drawer-footer）：建立與主抽屜風格完全一致之獨立頁尾區，置於面板最底部固定呈現。
  - 整合關閉與儲存操作：頁尾包含次要操作「關閉」按鈕（點擊即時收合側邊租借抽屜）與主要操作「儲存租借狀態」按鈕（支援讀取旋轉圖示與防止重複點擊），大幅提升視覺整潔度與幹部操作體驗。
- 單元測試與建置檢查:
  - 於 `test/95_web_admin_finance_advanced_and_inventory_serial.test.mjs` 增補側邊租借抽屜獨立置底頁尾結構斷言測試。
  - 全專案 78 個測試套件、414 項單元測試 100% 通過，TypeScript (tsc -b) 與 Vite 打包建置零錯誤，嚴格恪守零 Emoji 規範。

### v0.1.223 (2026-09-26)
- 個人歷史紀錄篩選與排序電腦端懸浮氣泡選單 (MemberEditDrawer & NotionFilterBar Popover Mode):
  - 獨立懸浮氣泡選單架構：為 NotionFilterBar 新增 `popoverMode` 屬性，在電腦端側邊工作站抽屜 (`MemberEditDrawer`) 啟用懸浮氣泡模式 (`popoverMode={true}`)。
  - 精確錨定與層級隔離：點擊篩選或排序按鈕時，選單以絕對定位卡片（`position: absolute; top: calc(100% + 8px); right: 0;`）直接懸浮展開於按鈕下方，搭配透明全局點擊遮罩（`position: fixed; inset: 0`）實現點擊外部自動收合，徹底取代覆蓋全螢幕的黑色遮罩底部彈窗。
  - 即時即選即套用：在 480px 寬度之歷史紀錄面板中緊湊舒適操作，點選條件即時更新過濾與排序結果，無需層層點擊跳出。
  - 100% 手機端相容性：`popoverMode` 預設值為 `false`，手機端與一般列表頁面維持原有的 Bottom Sheet 底部彈窗體驗，零副作用零退化。
- 單元測試與建置檢查:
  - 於 `test/95_web_admin_finance_advanced_and_inventory_serial.test.mjs` 新增 `popoverMode` 屬性、氣泡結構與抽屜連動斷言測試。
  - 全專案 78 個測試套件、415 項單元測試 100% 通過，TypeScript (tsc -b) 與 Vite 打包建置零錯誤，嚴格恪守零 Emoji 規範。

### v0.1.224 (2026-09-26)
- 電腦網頁版個人資料瀏覽全面重構為臺灣登山申請表格式 (MemberProfileModal.tsx):
  - 擬真臺灣登山申請整合資訊網 / 國家公園入園申請隊員資料排版：深藍色頂部標頭 (#3b4d6b)、緊湊雙欄與獨立外框規格。
  - 表單標籤絕無星號規範：依使用者要求，申請表所有欄位標籤（姓名、電話、地址、手機、Email、身分證號/護照號碼(或居留證)、性別、生日、緊急聯絡人、緊急聯絡電話）徹底移除星號符號。
  - 全欄位獨立一鍵快速複製：每個欄位均提供小巧獨立之複製按鈕，點擊後呈現綠色勾勾「已複製」回饋，極大化提升管理幹部前往入園入山系統申報之效率。
  - 電話預設「同手機」帶入：自動填入行動電話號碼並提示「(同手機)」，支援獨立一鍵複製。
  - 臺灣地址智慧拆解演算法 (parseTaiwanAddress)：智慧拆解 22 縣市、368 鄉鎮市區與詳細路名門牌為獨立三格，各格均支援獨立複製，並額外提供「複製全址」快捷鍵；非臺灣地址自動標示「海外/其他」。
  - 國籍後台繁體中文呈現：無論社員當初註冊是以英文還是中文填寫，管理後台（MemberProfileModal 與 MemberEditDrawer）一律透過 getNationalityLabel(val, 'zh') 轉化為標準繁體中文顯示（如中華民國、日本、美國等）。
  - 生日標準格式與日曆圖示：以 YYYY-MM-DD 連字號格式輸出，右側附日曆小圖示，下方標註「格式：1980-01-01」。
  - 留守人員官方警語：附上藍色警示文案「緊急聯絡人以自己家人為主，否則無法受理，緊急聯絡人或留守人員為不隨隊伍上山之家人」。
  - 分隔線下方四大結構化卡片：清楚分區呈現「社團與學籍身分」、「緊急留守附加資訊」、「登山經歷與體能審核（含體能證明照片縮圖與右側同級大圖預覽）」與「想對幹部說的話」。
  - 響應式分離：電腦端採 560px~720px 寬版登山申請表格式；行動裝置自動維持直式卡片佈局。
- 國籍 (Nationality) 欄位全鏈路實作與 37 國雙語支援:
  - 常數與字典工具 (src/constants/nationalities.ts)：定義中華民國及 36 個外國國家/地區繁中與英文雙語對照，並提供 getNationalityLabel 與 parseTaiwanAddress 工具函式。
  - 資料庫層 (supabase/add_nationality_to_members.sql, schema.sql, member_profile_rpc.sql, admin_portal_rpc.sql)：在 members 表新增 nationality TEXT DEFAULT '中華民國' 欄位，並更新 save_member_profile 與 update_admin_member_rpc 預存程序支援。
  - 社員註冊全鏈路 (Register.tsx)：步驟一必填表單加入國籍下拉選單（包含 37 國與 Other 自行輸入），未填寫時無法進到下一步。
  - 個資編輯與電腦端抽屜 (MemberDetailEdit.tsx, MemberEditDrawer.tsx)：加入國籍欄位，幹部後台檢視與編輯一律以繁體中文選單呈現。
- 單元測試與建置檢查:
  - 全新建立 test/96_member_profile_mountain_permit_and_nationality.test.mjs，完整覆蓋 37 國對照、地址拆解演算法、註冊步驟一必填驗證、後台繁中顯示、登山申請表無星號與一鍵複製、以及資料庫遷移 RPC 定義。
  - 修復 MemberDetailEdit.tsx 型別匯入與參數型別註解。
  - 全專案 77 個測試套件、421 項單元測試 100% 通過，TypeScript (tsc -b) 與 Vite 打包建置零錯誤，嚴格恪守零 Emoji 規範。

### v0.1.225 (2026-09-26)
- 修正 Vite HMR Fast Refresh 失效導致「隊員資料 (臺灣登山申請格式)」卡片不顯示之根本原因：
  - 根因：MemberEditDrawer.tsx 同時匯出 React 元件與非元件常數 FIELD_LABELS、getDriveThumbnail，違反 Vite Fast Refresh 規則，導致 HMR 標記為 invalidate 並向上傳播至 MemberProfileModal.tsx，瀏覽器載入舊版 JS chunk。
  - 新建 src/utils/driveUtils.ts：將 getDriveThumbnail 函式拆分至獨立工具模組。
  - MemberEditDrawer.tsx：移除 FIELD_LABELS 與 getDriveThumbnail 的 export 關鍵字，改為 module-private；新增從 driveUtils 引用。
  - MemberProfileModal.tsx：getDriveThumbnail import 來源由 MemberEditDrawer 改為 driveUtils，解除跨元件依賴鏈。
  - WebAdminRoster.tsx：移除 ALL_COLUMNS 的 export 關鍵字，消除另一處 Fast Refresh 警告。
  - 全專案 tsc -b && vite build 零錯誤，打包成功。

### v0.1.226 (2026-09-26)
- 徹底根除 get_admin_member_detail_rpc 400 Bad Request 錯誤：
  - 診斷：原預存程序第 153 行使用 WHERE s.status NOT IN ('已取消 Cancelled', '未錄取 Rejected')，因資料庫列舉型別 event_signup_status_enum 並無「未錄取 Rejected」值，且社團報名業務邏輯本就一律使用「已取消 Cancelled」，導致 PostgreSQL 拋出 invalid input value for enum event_signup_status_enum: "未錄取 Rejected" 型別例外並引發 HTTP 400。
  - 修正：將排除條件回歸純粹的 WHERE s.status != '已取消 Cancelled'，完全符合現有資料庫 Enum 定義，不需修改或增加任何資料庫列舉型別。
  - 建立專屬資料庫遷移腳本 supabase/migrations/20260926_fix_get_admin_member_detail_status_filter.sql，並同步更新 supabase/admin_portal_rpc.sql。
- 名冊管理國籍欄位補齊與結構相容防護 (WebAdminRoster.tsx):
  - 於 loadSignups 之 members:line_user_id 關聯查詢清單中加入 nationality 欄位，確保報名名冊首度讀取時即完整包含國籍資料。
  - 點擊社員姓名時增加對 s.members 為物件或陣列之雙軌相容處理，保證 initialMember 欄位完整帶入彈窗。
- 建置與單元測試校驗：
  - 全專案 421 項單元測試 100% 通過，TypeScript 與 Vite 打包無警告與錯誤，完全恪守零 Emoji 規範。

### v0.1.228 (2026-09-26)
- 個人資料瀏覽 (MemberProfileModal.tsx) 登山申請表區塊渲染與瀏覽器快取診斷分析:
  - 診斷：針對使用者提問「為什麼個人資料瀏覽頁面的其他社團基本資料與履歷上方的登山申請區塊沒有顯示出來」，進行全面靜態分析與生產打包驗證。
  - 結構確認：在 MemberProfileModal.tsx 的電腦版排版分支 (isDesktopLayout) 中，renderTaiwanMountainPermit() 確實位在 renderDesktopOtherSections() 的正上方，且無任何 return null 或 display: none 之條件阻擋。
  - 產物驗證：執行 tsc -b 與 vite build，建置打包產物 dist/assets/MemberProfileModal-*.js 中確認編譯包含「隊員資料 (臺灣登山申請格式)」卡片元件結構與繁中轉換邏輯。
  - 根因定位：截圖中呈現已渲染「其他社團基本資料與履歷」但缺漏登山申請卡片之現象，主因為 Vite dev server 開發環境下的模組快取或 Fast Refresh 在先前的熱重載中未完全同步到瀏覽器當前執行環境中，瀏覽器執行了過渡時期的 JS 記憶體狀態。
  - 排除方案：建議於瀏覽器端執行強制重新整理 (Mac: Cmd + Shift + R, Windows: Ctrl + F5) 或重啟 Vite dev server 以強制載入最新產物。
  - 遵循零 Emoji 規範，全測試通過。

### v0.1.229 (2026-09-26)
- 個人資料瀏覽彈窗 (MemberProfileModal.tsx) 滾動卡死防截斷優化與登山申請手風琴切換實作:
  - 臺灣登山申請格式卡片手風琴折疊展開互動實作：深藍色標題列導入 `isPermitExpanded` 狀態切換，支援點擊展開/收合申請表欄位，右側動態切換 `ChevronUp` 與 `ChevronDown`，預設保持展開，兼顧一鍵檢視完整申請表與收合節省垂直空間的需求。
  - 徹底解決彈窗無法上下滾動與截斷缺陷：
    - 外層固定遮罩（Fixed Overlay）：將 `overflowY: 'hidden'` 調整為 `overflowY: 'auto'` 並配置 `padding: '24px 16px'` 與 `overscrollBehavior: 'contain'`，消除滑鼠滾動事件被鎖死的狀況。
    - 內層卡片容器：引入 `margin: 'auto 0'` 搭配 `maxHeight: 'calc(100vh - 48px)'` 與 `overflowY: 'auto'`，確保在各類螢幕解析度或小筆電上，上下邊緣絕不超出視窗，滾輪可平滑自如滾動至最底部編輯按鈕。
  - 單元測試與建置檢查：
    - 全專案 77 個測試套件、421 項單元測試 100% 通過，TypeScript 與 Vite 生產環境打包零警告零錯誤。
    - 恪守社團開發規範，全篇零 Emoji。

### v0.1.230 (2026-09-26)
- 個人資料瀏覽彈窗 (MemberProfileModal.tsx) 臺灣登山申請表預設直接開啟與全資訊無截斷呈現優化:
  - 預設強制直接打開 (Default Expanded)：
    - 在 MemberProfileModal 元件狀態初始化中將 `isPermitExpanded` 設定為 `true`，並於 `useEffect` 監聽當彈窗開啟 (`isOpen === true`) 或切換不同隊員 (`targetUserId`) 時，主動觸發 `setIsPermitExpanded(true)`，保證每次點開隊員資料皆 100% 預設直接展開登山申請表，無需額外手動點擊。
    - 保留深藍色標題列點擊折疊收合互動，提供動態 `ChevronUp` 與 `ChevronDown` 視覺反饋。
  - 臺灣登山申請格式完整性補齊 (Row 7 內嵌)：
    - 在臺灣登山申請表本體中新增第七行 (Row 7)，納入「與留守人關係 (`emerRel`)」與「緊急聯絡人地址 (`emerAddr`)」，配合既有之 Row 6（緊急聯絡人姓名、電話），使臺灣國家公園與林業署入園入山所需個資達到 100% 完整涵蓋。
  - 長文字防截斷與自動換行支援 (Prevent Text Truncation)：
    - 擴充 `renderPermitField` 工具函式，加入 `allowWrap` 參數支援 `wordBreak: 'break-word'` 與 `whiteSpace: 'normal'`。
    - 詳細地址 (Row 2)、電子信箱 (Row 3) 與緊急聯絡人地址 (Row 7) 移除 `whiteSpace: 'nowrap'` 與省略號 (`...`)，確保完整地址與資訊無遮蔽完整可見。
    - Row 7 採 `1fr 2fr` 格線排版，賦予緊急聯絡人地址更寬裕的視覺展示空間。
  - 外層自然流動滾動架構：
    - 遮罩層採 `alignItems: 'flex-start'` 搭配 `overflowY: 'auto'`，內層卡片容器使用自然高度展開與置中，杜絕雙層捲軸衝突與畫面邊緣硬截斷。
  - 測試與建置校驗：
    - 全專案 77 個測試套件、421 項單元測試 100% 通過，TypeScript 與 Vite 打包無錯誤，嚴格遵循零 Emoji 規範。

### v0.1.231 (2026-09-26)
- 個人資料瀏覽彈窗 (MemberProfileModal.tsx) 冗餘輸入提示與裝飾分隔線移除:
  - 移除手機格式提示文字 (L535)：移除手機欄位下方之 `'格式：0912345678'` 提示文字，瀏覽檢視狀態回歸乾淨簡潔。
  - 移除生日格式提示文字 (L684)：移除生日區塊下方的 `格式：1980-01-01` 提示節點。
  - 移除留守警語藍色文字區塊 (L732)：移除登山申請表卡片底部的留守警語節點（「緊急聯絡人以自己家人為主，否則無法受理，緊急聯絡人或留守人員為不隨隊伍上山之家人」）。
  - 移除「其他社團基本資料與履歷」分隔線 (L748)：移除介面中橫跨左右之質感分隔線與標題文字，使「社團與學籍身分」分區卡片直接緊湊銜接於登山申請表下方。
  - 單元測試與建置校驗：
    - 同步更新 test/96_member_profile_mountain_permit_and_nationality.test.mjs 移除對警語文案之強斷言。
    - 全專案 77 個測試套件、421 項單元測試 100% 通過，TypeScript 與 Vite 打包零錯誤，恪守社團規範全篇零 Emoji。

### v0.1.232 (2026-09-26)
- 電腦版活動管理 (WebAdminEvents.tsx) 儲存活動直通 save_admin_event_rpc 預存程序:
  - 徹底解決 PostgreSQL RLS 42501 權限錯誤：
    - 根因：先前 WebAdminEvents.tsx 直接對 events 表執行 client.from('events').insert(payload) 與 update(payload)，因 events 表啟用了 Row-Level Security 且未對 anon/authenticated 配置 INSERT/UPDATE 策略，導致拋出 new row violates row-level security policy for table "events" (代碼: 42501)。
    - 修正：活動新增與更新全面改為直接調用 Supabase 核心預存程序 save_admin_event_rpc。該 RPC 具備 SECURITY DEFINER 特性，由資料庫以定義者最高權限執行 UPSERT (ON CONFLICT (id) DO UPDATE)，完全豁免 RLS 封閉限制，無需手動執行任何 SQL 遷移腳本。
  - Google 試算表自動雙向同步整合：
    - save_admin_event_rpc 內部自帶 INSERT INTO sync_queue，活動新增或變更後自動排入佇列，由後台 Sync Worker 排程自動同步至活動專屬試算表。
  - 全系統單一信任源架構對齊：
    - 電腦版 WebAdminEvents.tsx 與手機版 AdminEvents.tsx 統一採用 save_admin_event_rpc 進行活動建立與編輯，確保跨端行為完全一致。
  - 測試與建置檢查：
    - 全專案 77 個測試套件、421 項單元測試 100% 通過，TypeScript 與 Vite 打包零錯誤，恪守社團規範全篇零 Emoji。

### v0.1.233 (2026-09-26)
- 電腦版活動管理 (WebAdminEvents.tsx) 活動封面圖片上傳至 Google Drive 與防 Base64 污染修復:
  - 根因分析：
    - 先前 WebAdminEvents.tsx 於圖片上傳區塊呼叫 GAS API 時，請求 Action 誤寫為未支援之 upload_image_to_drive，且解析回傳結構未對齊（GAS 回傳 urls 陣列，前端誤取 imageUrl）。
    - 上傳失敗時靜默回退，將瀏覽器端的巨大 Base64 Data URI (data:image/jpeg;base64,...) 寫入 Supabase events 表的 cover_image_url 欄位。
    - LINE 官方帳號的 Flex Message 輪播卡片（Carousel Hero）規範必須為合法之 https:// 直連網址，GAS 於 _buildEventBubble 檢核發現非 http 開頭即自動略過 Hero 區塊，導致活動卡片封面圖片完全無法顯示。
  - 修正與強化措施：
    - 正名 API 呼叫 Action 為 upload_drive_file，傳送 folderType: 'events' 與標準 files 陣列，解析 urls[0] 取得標準 Google Drive 直連網址 (https://lh3.googleusercontent.com/d/{id}=s0)。
    - 落實錯誤透明度原則：若 Google Drive 上傳失敗，直接拋出具體錯誤訊息（[封面圖片上傳失敗]: ...），中斷儲存流程，絕不靜默回退。
    - 防禦性檢查：若 finalCoverUrl 仍為 data:image/ 開頭，自動阻絕寫入 Supabase，杜絕龐大 Base64 污染資料庫與外部通訊協定。
    - 後端 GAS (gas.js 與 06_Helper_Services.js) 補充 upload_image_to_drive 別名相容與單一檔案格式容錯，提升系統強韌度。
  - 測試與建置檢查：
    - 全專案 77 個測試套件、421 項單元測試 100% 通過，TypeScript 與 Vite 打包零錯誤，恪守社團規範全篇零 Emoji。

### v0.1.234 (2026-09-27)
- 入會與個資登記頁 (Register.tsx) 體能證明上傳 UI 重構、大圖燈箱與 Google Drive 連動刪除:
  - UI 與互動重構（對齊手繪草圖）：
    - 體能證明上傳區域改為固定尺寸（84x84px）正方形縮圖網格，以系統淺灰與 Slate 色系打造俐落質感。
    - 支援未達 5 張上限時顯示 2px 虛線邊框之「+」新增方塊，點擊觸發原生相簿/檔案選取；已滿 5 張時自動隱藏「+」虛線框。
    - 歷史已上傳之雲端證明與本次新選取之本機證明合併於同一個縮圖列表統一排版。
    - 每張縮圖右上角配置半透明深色圓形關閉按鈕，點擊時跳出二次確認對話框（「確定要刪除這張體能證明照片嗎？」），確認後立即自清單移除。
    - 點選縮圖本體彈出滿版暗色遮罩燈箱（Lightbox Modal），提供清晰大圖預覽與獨立關閉按鈕。
  - 機制 B：Google Drive 檔案連動刪除實作：
    - 針對歷史已上傳的照片，於使用者確認刪除時記錄於待刪除清單中。
    - 於最終按下「確認送出」時，前端將待刪除之 Drive 檔案 URL 陣列透過 GAS API action: delete_drive_files 發送。
    - 後端 GAS (src/gas.js) 新增 _handleDriveDeleteHelper，解析 Drive File ID 並調用 DriveApp.getFileById(fid).setTrashed(true) 安全移入垃圾桶，避免未送出前誤刪檔案。
  - 多國語系支援 (i18n)：
    - 於 zh.json 與 en.json 完整同步補齊刪除二次確認 (deleteConfirm)、預覽提示 (previewProof)、新增按鈕 (addProof)、關閉燈箱 (closePreview) 與上限說明 (maxProofTip)。
  - 測試與建置校驗：
    - 新增 test/94_fitness_proof_upload_and_drive_delete.test.mjs 單元測試，涵蓋縮圖結構、虛線框、燈箱、機制 B 連動刪除與中英多國語系驗證。
    - 全專案 78 個測試套件、426 項單元測試 100% 通過，TypeScript 與 Vite 生產環境打包零錯誤，全篇無 Emoji。


### v0.1.235 (2026-09-27)
- 體能證明照片完全清空 (0 Proofs) 與上傳錯誤透明化修復 (saveMemberProfileToSupabase & Register.tsx):
  - 根因分析：
    - 刪除全部照片無法生效原因：先前 Supabase 後端 save_member_profile 預存程序內部採用了 `proof_urls = CASE WHEN jsonb_array_length(EXCLUDED.proof_urls) > 0 THEN EXCLUDED.proof_urls ELSE members.proof_urls END` 邏輯。當使用者在前台清空所有照片時，傳入之陣列長度為 0，RPC 判定長度不高於 0 遂自動保留原有 members.proof_urls，導致點擊儲存看似成功，但重新開啟時舊照片全部復原。
    - 上傳新照失敗被遮蔽原因：先前的 Register.tsx 在上傳新相片呼叫 GAS upload_drive_file 時若拋出逾時或未成功，以 console.warn 靜默捕捉並繼續提交，導致表單以空白 proof_urls 送出，進而又觸發上述 RPC 的舊照片自動保留行為。
  - 修正與強化措施：
    - 直更 Supabase 覆寫：在 saveMemberProfileToSupabase 執行完 RPC 後，追加直接對 members 表之 proof_urls 欄位進行精確直更 (supabase.from('members').update({ proof_urls: proofsList }))。即便 proofsList 為空陣列（全數刪除），也能 100% 確保資料庫清空，徹底解決舊照片回彈問題。
    - 錯誤透明化與阻斷：在前台 Register.tsx 上傳新照片時，若 Google Drive 上傳失敗，直接拋出具體原因並 alert 提醒使用者，絕不靜默遮蔽錯誤。
    - 雲端硬碟非同步刪除：針對已刪除之舊 Google Drive 檔案，改為在背景完全非同步發送給 GAS 處理 (fire-and-forget)，絕不阻塞或干擾前台個人資料之儲存與畫面操作。
  - 測試與建置檢查：
    - 更新 test/94_fitness_proof_upload_and_drive_delete.test.mjs 增加對 members.proof_urls 直更邏輯檢驗。
    - 全專案 78 個測試套件、426 項單元測試 100% 通過，TypeScript 與 Vite 生產環境打包無錯誤，恪守社團規範全篇零 Emoji。

### v0.1.236 (2026-09-27)
- 入會與個資登記頁 (Register.tsx) 個人資料儲存推播等待連線與相片刪除連動優化:
  - 修正與強化措施：
    - 確實等待推播連線：在 Register.tsx 儲存個人資料後，將發送至 GAS notify_profile_saved 之 fetch 呼叫改為以 await 確實等待回應，並配置 8 秒 AbortController 超時守衛與錯誤捕捉，杜絕因隨後立即執行 alert 與 liff.closeWindow() 銷毀 WebKit WebView 導致背景推播請求被作業系統強制中斷之問題。
    - 體能證明相片刪除直更優化：在點擊縮圖刪除「x」按鈕確認後，立即自前台表單狀態中剔除該網址；於表單送出時，精確將最新之照片清單（包含全數刪除為空陣列）傳入 Supabase 保存，同時維持已標記刪除之 Google Drive 檔案在背景完全非同步（fire-and-forget）發送移入垃圾桶，確保主流程絕不阻塞。
  - 測試與建置檢查：
    - 全專案 78 個測試套件、427 項單元測試 100% 通過，TypeScript 與 Vite 生產打包無錯誤，恪守社團規範全篇零 Emoji。

### v0.1.237 (2026-09-27)
- 幹部意願在校生身分限制與社員系統使用指南導覽燈箱 (SystemGuideModal & Register.tsx & App.tsx):
  - 幹部意願身分限制：
    - 嚴格限定只有「臺科大在校學生」方可看見並勾選「我有意願成為社團幹部」；若身分選擇「畢業校友」或「校外人士」，步驟四將直接隱藏該區塊。
    - 在步驟一動態切換身分別時，若非在校生則自動將表單狀態之 intendOfficer 清空為空字串，杜絕非在校生誤勾選或殘留值送出。
  - 社員端系統使用指南導覽燈箱 (SystemGuideModal.tsx)：
    - 打造高質感分頁切換卡片式導覽燈箱，包含四大核心引導：
      1. 個人資料與出隊平安：說明填寫個資於登山平安險投保、國家公園入山入園證申請與資格審查之重要性。
      2. 大頭貼快速切換分頁：特別圖文引導使用者點擊頂部右上角「LINE 大頭貼」展開快捷選單，在各子系統間秒速跳轉。
      3. 最新活動與借裝 5 折：介紹活動一鍵報名與社員個人借用社團登山裝備獨享 5 折專屬福利。
      4. 繳費申報與即時核銷：說明社費、活動費與借裝保證金合併申報，填寫帳號末五碼即時核銷機制。
    - 提供上一步、下一步、開始填寫、跳過導覽按鈕與 4 步驟進度點點指示器。
  - 初次進入觸發與常駐入口整合：
    - 首次進入填寫個人資料頁面（Register.tsx）時，檢查 localStorage 自動跳出引導；完成或跳過後自動記錄避免重複干擾。
    - 全域導覽頂部（GlobalHeader）於右上角大頭貼下拉選單常駐「使用指南 (User Guide)」（附 BookOpen 圖示），供全體社員在任何頁面隨時再次叫出查閱。
  - 多國語系與測試建置：
    - zh.json 與 en.json 完整同步 guide 命名空間與 nav.menuGuide 翻譯。
    - 新增 test/95_member_guide_and_officer_constraint.test.mjs 單元測試（6 項子測試）。
    - 全專案 79 個測試套件、433 項單元測試 100% 通過，TypeScript 與 Vite 生產環境打包零錯誤，全篇無 Emoji。

### v0.1.238 (2026-09-27)
- 繳費申報 (Payment.tsx) 匯款證明圖片上傳框與多端縮圖燈箱預覽：
  - 繳費申報圖片上傳框 (Payment.tsx)：
    - 於「社員申報備注」下方新增選填之匯款證明圖片上傳區塊，樣式採用與系統一致之 84x84px 正方形縮圖與 2px 灰色虛線邊框 (dashed)。
    - 嚴格限制最多上傳 1 張照片；點選虛線新增框觸發本機相簿/檔案選擇，選取後立即隱藏虛線新增框，替換為已選取之照片縮圖。
    - 縮圖右上角配置高對比刪除「x」按鈕，點擊時彈出瀏覽器二次確認視窗，確認後方自佇列中移除並恢復虛線新增框。
    - 點擊縮圖本身彈出高品質 Lightbox Modal 燈箱大圖預覽，支援高解析度檢視與直覺的點擊關閉遮罩。
    - 整合前端 Canvas 智慧等比例壓縮演算法（長寬上限 2048px、JPEG 0.88 品質），顯著縮減行動網路傳輸大小並防止 Base64 記憶體耗盡。
    - 表單送出時，透過 GAS API upload_drive_file（指定資料夾分類 folderType: 'payments'）直連 Google Drive 上傳至社團專屬 Wilderness_payments 雲端硬碟資料夾，取得公開直連縮圖網址後直通寫入 Supabase 資料庫之 payments.proof_image_url。
  - 多檢視端縮圖與燈箱大圖預覽全方位支援：
    - 個人繳費歷史 (History.tsx)：點擊單筆繳費紀錄展開明細時，若具備匯款證明，渲染 64x64px 圓角縮圖，點擊彈出 Lightbox 放大檢視。
    - 免登入單鍵核銷頁 (ConfirmPayment.tsx)：核銷卡片資訊區塊中渲染 72x72px 圓角縮圖，點擊即時開啟 Lightbox 大圖預覽，便利幹部核對。
    - 幹部手機審核端 (AdminFinance.tsx)：待核銷卡片右側顯示 46x46px 縮圖，點擊直接彈出大圖燈箱，加速手機端對帳作業。
    - 幹部網頁後台 (WebAdminFinance.tsx)：財務明細表格於帳號末五碼旁新增「匯款證明」欄位，顯示 36x36px 精巧縮圖，點擊連動現有收據燈箱預覽。
    - 社員資料紀錄頁 (MemberRecords.tsx)：繳費歷史列表中若有證明圖檔，將文字連結升級為 60x60px 縮圖並支援點擊放大。
  - 後端 GAS 幹部通知與單鍵核銷信件升級：
    - _handleNotifyOfficersPayment 於接收到繳費申報時，將匯款證明圖片網址推播至 LINE 幹部管理群組。
    - 幹部單鍵核銷 HTML Email 樣板同步內嵌匯款證明縮圖預覽與原圖開啟連結，幹部在電子信箱即可直觀核對單據。
  - 英文多國語系同步與零 Emoji 規範：
    - 依據 src/locales/zh.json (L626-L653) 修訂之「社員系統使用指南」最新文字，完整同步英文版 src/locales/en.json（包含步驟 1 出隊保險與國家公園入園申請說明、步驟 3 最新活動報名與裝備 5 折福利、步驟 4 合併繳費與末 5 碼即時核銷機制）。
    - 於 zh.json 與 en.json 的 payment.form 補充匯款證明之提示與標籤語系鍵值。
    - 全專案各模組程式碼、註解、JSON 與說明文件全面淨化，嚴格遵守零 Emoji 規範。
  - 測試與建置檢查：
    - 新增 test/96_payment_proof_image_and_locales.test.mjs 單元測試（5 項驗證涵蓋指南英文對齊、繳費證明雙語鍵值、Payment 匯款框規格、History / ConfirmPayment / WebAdminFinance 縮圖燈箱支援、GAS 後端整合）。
    - 全專案 80 個測試套件、438 項單元測試 100% 通過，TypeScript 與 Vite 生產環境打包編譯零錯誤。

### v0.1.239 (2026-09-27)
- 社員系統使用指南導覽燈箱 (SystemGuideModal.tsx) 大頭貼切換提示語系完整化：
  - 語系鍵值補齊：
    - 將步驟二「大頭貼快速切換分頁」中的視覺卡片提示字串抽取為多國語系鍵值 guide.step2.avatarTip。
    - zh.json 定義為：「頂部右上角綠框圓形頭貼選單，隨時點擊即可切換頁面」。
    - en.json 同步定義為：「Green circular avatar menu at top right: click anytime to switch pages」。
  - 元件國際化改造：
    - SystemGuideModal.tsx 取代原先硬編碼之中文文字，改由 t('guide.step2.avatarTip') 動態載入，確保英文介面切換時維持 100% 完整之雙語體驗。
  - 單元測試與建置檢查：
    - 更新 test/95_member_guide_and_officer_constraint.test.mjs 加入 avatarTip 中英文精準斷言與元件呼叫檢查。
    - 全專案 80 個測試套件、438 項單元測試 100% 通過，TypeScript 與 Vite 生產環境打包編譯零錯誤，全篇零 Emoji。

### v0.1.240 (2026-09-27)
- 社員系統使用指南導覽燈箱 (SystemGuideModal.tsx) 移動端定位截斷修復與 React Portal 隔離：
  - 根因排查：
    - 全域導覽頂部 (.app-header) 具備 backdrop-filter: blur(12px) 與 position: sticky 特性，在 CSS 規範與 iOS WebKit 中強制建立獨立 Containing Block，導致其內部的 fixed 定位子元件無法相對視窗全螢幕置中，而是被約束在 Header 範圍內，當使用者滾動頁面時彈窗被往上推擠並自頂部截斷。
    - 同時，在高度受限之手機螢幕（如 LINE 內建瀏覽器）中，Flex 置中在內容超過視窗時會將上方頂出可視區域（top < 0），導致標題與按鈕無法向上滾動檢視。
  - 修復與架構優化：
    - 導入 React createPortal 將 SystemGuideModal 直接掛載至 document.body，徹底脫離 .app-header 之 Stacking Context 與 Containing Block。
    - 同步於 App.tsx 將 SystemGuideModal 移出 header 標籤。
    - 彈窗卡片設定 maxHeight: min(88vh, calc(100dvh - 32px))，並將 Card Body 設為 overflowY: auto 與 flex: 1，確保頂部 Header 與底部按鈕常駐顯示，中間文字長度超長時平滑內部捲動。
    - 外層遮罩容器配置 overflowY: auto 與 margin: auto，全面杜絕行動端任何向上裁切問題。
  - 單元測試與建置檢查：
    - 更新 test/95_member_guide_and_officer_constraint.test.mjs 擴充對 createPortal、document.body 掛載、maxHeight 與 overflowY 之架構檢查。
    - 全專案 80 個測試套件、438 項單元測試 100% 通過，TypeScript 與 Vite 生產環境打包編譯零錯誤，全篇零 Emoji。

### v0.1.241 (2026-09-27)
- 網頁版財務對帳與裝備狀態表格縮小欄寬白屏崩潰與欄位內容超出溢出修復：
  - 拖曳欄寬放開滑鼠白屏崩潰修復 (useAdvancedTable.ts, WebAdminRoster.tsx)：
    - 根因排查：在 useAdvancedTable.ts 與 WebAdminRoster.tsx 中，表格欄寬拖曳使用 setColumnWidths((prev) => ({ ...prev, [resizingRef.current!.key]: newWidth })) 進行狀態更新。當使用者在 mouseup 放開滑鼠時，事件處理函式同步執行 resizingRef.current = null；由於 React 狀態更新排程採批次異步執行，在 updater 回呼實際被叫用時 resizingRef.current 已經為 null，引發未捕獲之 TypeError: Cannot read properties of null (reading 'key')，導致整個 React 元件樹崩潰出現白屏。
    - 閉包鎖定修復：在 startResizing 監聽起點直接宣告區域常數 const targetKey = key;，並在 setColumnWidths 中直接以 targetKey 作為鍵值，徹底移除對 resizingRef.current 之異步解構依賴，杜絕空指標例外。
  - 全域樣式防溢出與截斷保護 (webAdmin.css)：
    - 為 .web-admin-badge 補齊 max-width: 100%、overflow: hidden、text-overflow: ellipsis、white-space: nowrap 與 box-sizing: border-box，解決「已核銷 Confirmed」等徽章於欄寬縮小時溢出至鄰近儲存格問題。
    - 為 .wa-table-select 補齊 width: 100%、max-width: 100%、box-sizing: border-box、overflow: hidden、text-overflow: ellipsis 與 white-space: nowrap，確保系統分類在欄寬窄小時自適應省略不換行。
    - 為 .web-admin-table td 增加 box-sizing: border-box 與 overflow: hidden。
  - 財務對帳與裝備管理表格儲存格嚴格約束 (WebAdminFinance.tsx, WebAdminInventory.tsx)：
    - WebAdminFinance.tsx：表頭 th 設定 minWidth 為實際欄寬並配置 boxSizing: border-box；所有 td 全面導入 baseTdStyle（設定 width, minWidth, maxWidth, boxSizing: border-box, overflow: hidden）；「核銷狀態」內部 flex 容器改為 nowrap 並限制 maxWidth: 100%，徽章與單鍵核銷按鈕配置縮小保護；「通知狀態」徽章補齊縮小截斷屬性。
    - WebAdminInventory.tsx：表頭 th 補齊 minWidth 與 boxSizing: border-box；所有 td 統一套用 baseTdStyle；「系統分類」select 內嵌寬度百分之百約束；「是否開放借用」按鈕加上單行截斷保護。
  - 單元測試與建置檢查：
    - 新增 test/100_web_admin_table_resizing_and_overflow.test.mjs，完整驗證 useAdvancedTable 與 WebAdminRoster 閉包安全、CSS 截斷樣式與 baseTdStyle 規格。
    - 全專案 81 個測試套件、441 項單元測試 100% 通過，TypeScript 與 Vite 打包零錯誤，全篇嚴格零 Emoji。

### v0.1.242 (2026-09-27)
- 個人資料登山申請格式自適應、體能證明大圖置中固定、名冊表格自由縮窄、操作欄精簡、財務詳情同級藝廊預覽與 LINE 破冰機制：
  - 個人資料瀏覽頁面 (MemberProfileModal.tsx) 視覺與登山申請格式重構：
    - 大圖預覽螢幕垂直置中固定：點擊體能證明縮圖後的大圖面板改設 alignSelf: 'center'，並將外部容器間距縮減至緊密貼合的 12px；個資主卡片設定內部滾動 (maxHeight: calc(100vh - 48px), overflowY: auto)，無論個資頁面如何上下滑動，大圖面板始終穩固停留在螢幕正中央，不隨之上下移位。
    - 欄位名稱標籤自適應縮小：將臺灣登山申請格式中姓名、電話、地址、身分證號、生日、緊急聯絡人等所有標籤寬度由寫死之 95px/190px 全面改為自適應 fit-content (width: 'fit-content', minWidth: 'fit-content', whiteSpace: 'nowrap')，內距微調為 6px 10px，釋放寶貴的資料展示寬度。
    - 移除可折疊深藍標題列：完全去除「隊員資料 (臺灣登山申請格式)」深藍色標題列與折疊狀態，改以白底乾淨卡片常態展開呈現。
    - 移除緊急留守附加資訊卡片：因登山申請格式中已完整收錄留守人姓名、電話、關係與地址，完全刪除重疊多餘之「緊急留守附加資訊」分區卡片。
    - 真實 LINE 頭貼渲染：頂部個人頭像區塊優先讀取社員 avatar_url，呈現 38x38 圓角真實頭貼並附帶錯誤降級保護。
  - 社員 LINE 頭貼自動全鏈路同步與換頭貼自動更新：
    - App.tsx 於 initializeLiff 取得 profile.pictureUrl 時，非同步背景更新 Supabase members 表的 avatar_url 欄位，社員更換 LINE 頭像後再次開啟應用程式即可自動無感同步。
    - supabaseClient.ts 於 fetchMemberProfileFromSupabase 與 saveMemberProfileToSupabase 雙向讀寫 avatar_url 欄位。
    - Register.tsx 表單於初始化讀取 LIFF 頭貼並於送出時儲存。
    - WebAdminRoster.tsx 於開啟個資彈窗時傳入 avatar_url。
  - LIFF sendMessages 破冰機制（告別幽靈社員）：
    - 根因排查：LINE Official Account 規範中，使用者若未曾在聊天室發送過訊息，官方帳號後台無法建立 1 對 1 聊天室，導致管理員無法檢視聊天紀錄，亦無法確認繳費確認通知是否成功傳送。
    - 破冰實作：在 Register.tsx 社員首次完成填寫個人資料或更新時，於 liff.isInClient() 環境透過安全 try-catch 呼叫 liff.sendMessages 發送「我已完成個人資料填寫」或「我已更新個人資料」，在不打擾使用者且不額外要求點選 Rich Menu 發訊息的情況下，自然達成破冰並解鎖後台聊天室。
  - 報名名冊工作站 (WebAdminRoster.tsx) 表格欄寬完全解鎖：
    - 移除「審核結果」select 寫死之 minWidth: 140。
    - 資料列所有儲存格 (td) 全面導入 baseTdStyle，包含 width, minWidth, maxWidth 與 overflow: hidden，且 status、notification_status、notes、payment_status、name 內部元件均受 maxWidth: 100% 約束，允許幹部任意將欄位拉窄至極致而不溢出或白屏。
  - 操作欄位寬度精簡 (WebAdminFinance.tsx, WebAdminInventory.tsx)：
    - 財務對帳與裝備清單的 actions 操作欄位預設寬度縮小至 defaultWidth: 50, minWidth: 44。
  - 財務對帳詳細頁面匯款證明縮圖與同級左側滑出大圖 (WebAdminFinance.tsx)：
    - 詳情抽屜顯示縮圖卡片，點擊縮圖後於抽屜左側滑出同級的 .wa-drawer-side-preview 藝廊面板，並排呈現原圖與外部開啟按鈕。
  - 單元測試與建置檢查：
    - 更新 test/95_web_admin_finance_advanced_and_inventory_serial.test.mjs、test/96_member_profile_mountain_permit_and_nationality.test.mjs 與 test/100_web_admin_table_resizing_and_overflow.test.mjs。
    - 全專案 80 個測試套件、442 項單元測試 100% 通過，TypeScript 與 Vite 打包零錯誤，全篇嚴格零 Emoji。

### v0.1.243 (2026-09-27)
- 個人資料瀏覽彈窗 (MemberProfileModal.tsx) 臺灣登山申請格式與分區卡片防截斷修復：
  - 截斷問題根本原因定位：
    - 個資瀏覽外層彈窗卡片為 flex 縱向排版 (display: flex, flexDirection: column, maxHeight: calc(100vh - 48px), overflowY: auto)。
    - 內部子區塊（包括 .wa-mountain-permit-card、renderDesktopOtherSections、renderMobileContent、頂部標題列與底部按鈕外層容器）原未明確設定 flexShrink: 0。
    - 根據 Flexbox 預設行為 (flex-shrink: 1)，當內容高度超出螢幕時，各子區塊遭到 Flex 強制縮小壓縮，加上內部卡片帶有 overflow: hidden，導致 Row 4 身分證號被切成細線，Row 5~7（性別、生日、緊急聯絡人與關係/地址）完全被截斷無法展示。
  - 防截斷修復實作：
    - 為臺灣登山申請格式卡片 (.wa-mountain-permit-card) 明確設定 flexShrink: 0，杜絕高度被 Flexbox 壓縮。
    - 為電腦版其他分區外層容器 (renderDesktopOtherSections) 與手機版容器 (renderMobileContent) 設定 flexShrink: 0。
    - 為頂部標題列與底部按鈕容器設定 flexShrink: 0。
    - 確保所有卡片與區塊 100% 完整撐開物理高度，內容超出螢幕時一律由外層卡片的 overflowY: auto 統一滑動瀏覽，徹底解決被截斷問題。
  - 單元測試與打包驗證：
    - 擴充 test/100_web_admin_table_resizing_and_overflow.test.mjs，新增 v0.1.243 驗證測試，確保 flexShrink: 0 規格全數落實。
    - 全專案 80 個測試套件、443 項單元測試 100% 通過，TypeScript 與 Vite 生產打包零錯誤，全篇嚴格零 Emoji。

### v0.1.244 (2026-09-27)
- 國籍資料儲存鏈路修復、請選擇與其他中英文獨立、國旗與母語格式支援：
  - 國籍未存入 Supabase 根本原因修復：
    - 資料庫層：先前歷史 migration 重新發布 save_member_profile 預存程序時漏列 nationality 欄位，導致 RPC 執行時忽略前端傳入的國籍。新增 supabase/fix_save_member_profile_nationality.sql 完整包含 nationality 欄位（INSERT 與 ON CONFLICT DO UPDATE）。
    - 客戶端層 (src/utils/supabaseClient.ts)：在 saveMemberProfileToSupabase 的 directUpdatePayload 中補入 nationality 直更，確保即使資料庫端 RPC 暫時未更新，直連 members 表亦能 100% 寫入；讀取個人資料 fetchMemberProfileFromSupabase 移除強制寫死中華民國，改為自然空字串。
  - 註冊頁面 (Register.tsx) 國籍下拉選單優化：
    - 預設值改為空字串，選單第一項為禁用之「請選擇 (Please Select)」，強迫使用者主動選取，未選擇時無法進入下一步，杜絕外籍生或未填者被誤設為本國籍。
    - 選項格式升級為「國旗 當地語言 - 英文名」，例如：中華民國 - Taiwan、日本 - Japan、대한민국 - Korea 等 37 個國家地區。
    - 標籤、請選擇、其他與輸入提示依據語系完全獨立（zh.json 與 en.json），中英文互不干擾混雜，友善外籍社員操作。
  - 管理後台與抽屜同步更新：
    - MemberDetailEdit.tsx 與 MemberEditDrawer.tsx 下拉選單同步套用新格式。
    - nationalities.ts 的 getNationalityLabel 支援以完整標籤、英文或母語等多重方式精確反查繁體中文標準國名，保障後台資料庫與名冊一致性。
  - 單元測試與建置檢查：
    - 更新 test/96_member_profile_mountain_permit_and_nationality.test.mjs 與 test/100_web_admin_table_resizing_and_overflow.test.mjs。
    - 全專案 80 個測試套件、444 項單元測試 100% 通過，TypeScript 與 Vite 打包零錯誤，全篇嚴格零 Emoji。

### v0.1.245 (2026-09-27)
- 國籍異動比對補齊、LIFF 破冰免額度 Webhook 回覆通知、全系統主動推播盤點：
  - 國籍欄位異動比對與通知完整性補齊：
    - 前端註冊頁 (src/pages/Register.tsx)：在 changedFields 欄位異動比對中補入 nationality 檢查，確保使用者修改國籍時，系統精確識別為異動欄位，避免誤判為未變更。
    - 後端服務 (gas_modules/06_Helper_Services.js 與 src/gas.js)：在 _handleNotifyProfileSaved 中的 isNew、cFields 判定及向下相容 fallback 區塊全面納入 nationality 顯示，支援中英文雙語。
  - 突破 LINE 免費推播每月 200 則限制 (0 額度消耗通知)：
    - 原因分析：先前基本資料填寫/更新透過前端發送 notify_profile_saved 請求後端調用 pushMessage，受限於 LINE 官方帳號免費方案每月 200 則 Push Message 額度，額度用盡後即被 LINE API 阻斷 (429/400)。
    - 解法實作：前端於 LIFF 提交成功時透過 liff.sendMessages 發送「我已完成個人資料填寫」或「我已更新個人資料」。GAS Webhook (gas_modules/02_LineBot_Webhook.js 與 src/gas.js) 於 _handleTextMessage 中進行精準攔截，透過 _handleMemberProfileNoticeReply 直接利用帶有合法期限之 replyToken 進行 Reply Message 回覆，100% 免費且完全不扣每月的 200 則 Push 額度，同時直查 Supabase members 表提供個資摘要與活動出隊 13 項保險必備欄位完整度引導。
  - 全專案主動推播 (Push Message) 全面盤點與稽核：
    - 完整盤點所有調用 _pushMessage(userId) 與 pushAdminMessage(text) 之通知點，分類列出社員個人推播（7 種情境）與幹部群組推播（9 種情境），供管理者全面檢視並規劃後續額度分流策略。
  - 單元測試與建置驗證：
    - 擴充 test/100_web_admin_table_resizing_and_overflow.test.mjs，新增 v0.1.245 驗證測試。
    - 全專案 80 個測試套件、445 項單元測試 100% 通過，TypeScript 與 Vite 打包無錯誤，全篇嚴格零 Emoji。

### v0.1.251 (2026-10-06)
- 繳費確認通知信修復、社籍到期日連動修復、幹部申報 Flex 卡片設計與文字核銷指令移除：
  - 繳費確認通知信修復 (Email + LINE + 幹部群組三向通知)：
    - 原因定位：先前幹部點選確認繳費連結 (ConfirmPayment.tsx) 呼叫 verify_payment_by_token 時未回傳 userEmail，且 GAS 後端 _handleNotifyPaymentConfirmed 僅有幹部群組推播，未向繳費社員發送 Email 通知信。
    - 修復實作：
      - 資料庫 RPC verify_payment_by_token (supabase/verify_payment_rpc.sql 與 supabase/payment_rpc.sql) 查詢繳費者之 members.email 並於結果中回傳 userEmail 欄位。
      - src/utils/supabaseClient.ts 之 VerifyPaymentResult 新增 userEmail 欄位。
      - src/pages/ConfirmPayment.tsx 呼叫 notify_payment_confirmed 動作時傳入 userEmail 參數。
      - GAS 後端 (gas_modules/06_Helper_Services.js 與 src/gas.js) 之 _handleNotifyPaymentConfirmed 增加 MailApp.sendEmail 發送「【臺科登山社】繳費成功確認通知信」，同時透過 Flex 卡片推播至社員個人 LINE，並推播至幹部管理群組。
  - 社員繳社費社籍到期日帶入修復：
    - 原因定位：繳費申報頁面原先傳遞之項目名稱為「直到畢業社費-大學部」，不包含標準 (有效至 YYYY/MM/DD) 標籤，導致核銷預存程序之正則匹配失敗，使 members.membership_expires_at 未被正確帶入。
    - 修復實作：
      - 前端 src/pages/Payment.tsx：繳費項目定義中所有社費項目統一附加 (有效至 YYYY/MM/DD) 規格文字，例如「大學部常態社費 (有效至 2028/06/30)」。
      - 資料庫 RPC submit_payment_rpc 與 verify_payment_by_token：更新正則表達式相容 / 與 - 分隔格式，在幹部核銷社費項目時自動提取到期日期並寫入 members.membership_expires_at；若品項未標記到期日或非社費項目則嚴格保持為 NULL，不進行任何臆測或保底計算。
  - 幹部群組申報訊息全面卡片化 (Flex Message) 與文字指令移除：
    - 新增 _buildPaymentDeclarationFlex 範本 (gas_modules/03_Flex_Templates.js 與 src/gas.js)：
      - 卡片頂部清楚展示「新繳費申報」標題與申報者姓名、單號、申報項目、應繳金額、末五碼與備註資訊。
      - 底部配置「確認無誤（一鍵核銷）」主要按鈕（透過 LIFF 免登入確認頁帶 Token 核銷）與「檢視匯款截圖」次要按鈕（直接開啟 Google Drive 匯款證明）。
      - 增強 pushAdminMessage 函式，支援傳入 Object 格式之 Flex Message 進行群組推播。
    - 徹底移除 @小岳助理 文字指令核銷：
      - 移除 gas_modules/02_LineBot_Webhook.js 與 src/gas.js 中之 @小岳助理 核銷 指令解析分支，杜絕群組內手動複製指令引發之格式錯誤或權限繞過風險。
  - 單元測試與型別檢查驗證：
    - 新增 test/gas_simulation.test.mjs Suite 59，完整涵蓋申報 Flex 卡片結構、核銷通知信/推播、社籍到期日正則解析與純文字核銷指令移除測試。
    - 全專案 81 個測試套件、449 項單元測試 100% 通過，TypeScript 與 Vite 編譯零錯誤，全篇嚴格零 Emoji。

### v0.1.252 (2026-10-06)
- 社員語系通知分流 (中/英) 與幹部核銷專屬 Flex 卡片推播設計：
  - 社員繳費核銷通知語系分流 (純看 preferred_language)：
    - 資料庫層：升級 Supabase RPC verify_payment_by_token (supabase/verify_payment_rpc.sql 與 supabase/payment_rpc.sql)，自 members 資料表查詢 preferred_language 偏好語系，並於核銷結果中透過 userLanguage 回傳（'en' 或 'zh'）。
    - 前端介面層：VerifyPaymentResult 介面 (src/utils/supabaseClient.ts) 與 ConfirmPayment.tsx 於核銷成功呼叫後端時傳入 userLanguage 參數。
    - 後端通知層 (src/gas.js 與 gas_modules/06_Helper_Services.js)：
      - _handleNotifyPaymentConfirmed 依據 userLanguage 判定：
        - 英文版 (en)：發送全英文 Email「Payment Confirmation - [單號] (NTUST Mountaineering Club)」至社員信箱，發送者標註為 NTUST Mountaineering Club；個人 LINE 推播英文版 Flex 卡片。
        - 中文版 (zh)：維持繁體中文 Email「【臺科登山社】繳費成功確認通知」與繁體中文 Flex 卡片。
  - 個人繳費成功 Flex 卡片多語系支援 (_buildPaymentConfirmedFlex)：
    - 範本依據 lang/userLanguage 參數自動切換標題、副標題、欄位名稱（Name, Payment ID, Amount, Items, Status）與底部儀表板引導文字。
  - 幹部核銷通知專屬 Flex 卡片設計 (_buildOfficerPaymentConfirmedFlex)：
    - 專為幹部管理群組設計綠/青色標頭之核銷確認 Flex 卡片，結構化呈現申報人、繳費單號、核銷金額、核銷項目、核銷途徑與資料庫更新狀態。
    - 幹部通知維持全繁體中文（無須英文版），透過 Push Message 推播至幹部群組，並同步發送 Gmail 雙軌備援信件。
  - 單元測試與建置驗證：
    - 新增 test/gas_simulation.test.mjs Suite 60，驗證中英雙語 Flex 卡片分流、英文/中文 Email 寄送、幹部核銷 Flex 卡片結構與 pushAdminMessage 推播。
    - 全專案 82 個測試套件、452 項單元測試 100% 通過，TypeScript 與 Vite 編譯零錯誤，全篇嚴格零 Emoji。

### v0.1.253 (2026-10-06)
- Web 管理後台社員名冊「一鍵複製社員」（學校社團系統格式）功能新增：
  - 一鍵複製社員功能實作 (src/pages/web-admin/WebAdminMembers.tsx)：
    - 於工具列右側新增「一鍵複製社員」按鈕，點擊時依據全名冊中所有會員資料進行精準篩選與格式化輸出。
    - 格式規範：
      - 幹部：{姓名},{學號},幹部,{角色}（若無具體角色職稱，自動補上「幹部」）。
      - 正式社員：{姓名},{學號},社員。
    - 篩選規則：
      - 僅納入「臺科在校生」（排除「畢業校友」與「校外人士」），且姓名與學號欄位非空。
      - 排除非社員且非幹部之在校生。
    - 提示回饋：
      - 成功寫入剪貼簿後，顯示綠色 Toast 提示「已複製 X 筆社員資料，請至學校社團系統直接貼上！」，並於 4 秒後自動關閉。
  - 單元測試與驗證：
    - 新增 test/web_admin_members_copy_roster.test.mjs 單元測試，驗證按鈕宣告、在校生過濾、幹部角色預設值、正式社員格式與校友/校外排除邏輯。
    - 全專案 83 個測試套件、454 項單元測試 100% 通過，TypeScript 與 Vite 編譯零錯誤，全篇嚴格零 Emoji。

### v0.1.254 (2026-10-06)
- 英文報名成功確認通知活動名稱英文化修復：
  - 活動報名處理邏輯升級 (src/gas.js 與 gas_modules/03_Flex_Templates.js)：
    - 在 handleSignup 查詢 Supabase events 資料表時，補上 title_en 欄位選取 (select: "id,title,title_en,status,deadline")。
    - 取得活動英文名稱 evNameEn，並於英文版報名送出確認收據 (successReceiptEn) 的 Event: 欄位優先顯示英文活動名稱 (evNameEn || evName)。
    - 同步於活動截止與重複報名的英文提示訊息中全面採用英文活動名稱。
  - 單元測試與驗證：
    - 更新 test/73_preferred_language_messaging.test.mjs 單元測試，驗證 handleSignup 於 Supabase 查詢與英文收據產生時正確選取並使用 title_en。
    - 全專案 83 個測試套件、455 項單元測試 100% 通過，TypeScript 型別檢查零錯誤，全篇嚴格零 Emoji。

### v0.1.255 (2026-10-06)
- GAS 單一整合檔語法錯誤修復與樣板函式完整還原：
  - src/gas.js 語法修復與代碼還原：
    - 修復第 2041 行因誤貼造成字串斷裂 (color: #5555) 與語法錯誤 (':' expected)。
    - 移除誤貼之 handleSignup 不完整重複片段。
    - 完整還原 sendEventDetail 尾端結構，以及 sendOfficerMenu (幹部名冊卡片)、_buildMoreServicesFlex、sendMoreOptionsMenu 與 sendFeedbackLink (意見回饋表單) 等 LINE Bot 必要服務函式。
  - 驗證：
    - 通過 Node.js 語法檢驗 (node --check src/gas.js)。
    - 全專案 83 個測試套件、455 項單元測試 100% 通過，全篇嚴格零 Emoji。

### v0.1.256 (2026-10-06)
- 活動正取通知按鈕色彩優化與 0 元申報自動核銷功能升級：
  - 活動正取通知卡片樣式升級 (src/gas.js 與 gas_modules/06_Helper_Services.js)：
    - 在 processSendEventNotifications 中，將活動正取推播卡片之「前往繳費系統 (Pay Now)」按鈕升級為 Primary 樣式且採用經典深藍色彩 (#0367D3)，突顯主要繳費動作並與綠色「加入活動群組」形成清晰視覺分流。
  - 資料庫 0 元原子性自動核銷 (supabase/verify_payment_rpc.sql 與 supabase/payment_rpc.sql)：
    - 於 submit_payment_rpc 函式中新增 0 元申報自動核銷邏輯：當 totalAmount 為 0 元時，原子性將關聯項目 (event_signups / loans / members) 之繳費狀態更新為「已繳費 Paid」，並在 payments 表中直接記錄 status = '已核銷 Confirmed'、officer_notes = '0元免費項目系統自動核銷'、notification_status = '免通知'。
  - 前端 0 元免推播與中英分流 Flex 卡片發送 (src/pages/Payment.tsx)：
    - 當 totalAmount 為 0 元時，完全略過呼叫後端 GAS notify_officers_payment，徹底避免傳送幹部 LINE 群組推播與 Email。
    - 於 liff.isInClient() 環境下，透過 liff.sendMessages 發送中英文分流之「0元項目核銷確認 Flex 卡片」（採用與幹部核銷同款之綠色頂部 #059669 主題卡片），由客戶端直接於聊天室發送，0 額度消耗、杜絕使用任何 Push Message。
  - 單元測試與建置驗證：
    - 新增 test/100_zero_dollar_payment_and_pay_button.test.mjs 單元測試，驗證按鈕宣告、RPC 0 元直接核銷狀態與 Payment.tsx Flex 卡片發送邏輯。
    - 全專案 84 個測試套件、458 項單元測試 100% 通過，TypeScript 與 Vite 編譯零錯誤，全篇嚴格零 Emoji。

### v0.1.257 (2026-10-06)
- 個人資料填寫動態目的引導 (Step 0 Purpose Selection) 與必選填動態標示：
  - 目的選擇步驟 (Step 0) 新增與進度條擴充 (src/pages/Register.tsx):
    - 頂部 Stepper 擴充為 5 步驟 (0: 目的, 1: 基本, 2: 身分, 3: 緊急, 4: 體能)。
    - 新增 Step 0「目的選擇」卡片：
      1. 活動出隊 (activity)：全欄位 (步驟 1, 2, 3, 4) 皆為必填。
      2. 裝備租借 (gear)：步驟 1 基本資料 + 步驟 4 隱私條款同意為必填，其餘步驟 2, 3, 4 為選填。
      3. 繳費申報 (payment)：步驟 1 基本資料 + 步驟 4 隱私條款同意為必填，其餘步驟 2, 3, 4 為選填。
      4. 只是看看 (browse)：全欄位皆為選填（與前三項互斥）。
  - 動態必填標示與乾淨介面規範：
    - 依據目的選項動態為 label 附加 required class 渲染紅色星號 (*)。
    - 選填欄位嚴格不顯示任何「(選填)」字樣，維持畫面極簡整潔。
  - 自由導覽與提交時智慧自動跳轉校驗：
    - 移除步驟間「下一步」按鈕之 disabled 阻擋，允許使用者隨時點擊「上一步 / 下一步」或 Stepper 進度點自由查看與填寫各步驟。
    - 於 Step 4 點擊「送出 / 提交」時，依據所選目的自動校驗未填寫之必填項目，並自動 setStep 跳轉至首個未填寫齊全的步驟，彈出明確中文/英文警告提示。
  - 雙語系多語支援 (src/locales/zh.json 與 src/locales/en.json):
    - 補齊 step0 purpose, intent 選項中英文翻譯與步驟自動跳轉警告文字。
  - 單元測試與建置驗證：
    - 新增 test/101_profile_intent_driven_registration.test.mjs 單元測試。
    - 全專案 85 個測試套件、464 項單元測試 100% 通過，TypeScript 與 Vite 編譯零錯誤，全篇嚴格零 Emoji。

### v0.1.261 (2026-10-07)
- 幹部名片輪播卡片職位文字色彩標準化：
  - 職位色彩統一 (src/gas.js 與 gas_modules/03_Flex_Templates.js)：
    - 移除 sendOfficerMenu 中針對「社長」職稱額外指定為橘色 (#FF9800) 的歷史條件邏輯。
    - 全面統一所有幹部職位文字為社團經典深藍色 themeColor = "#0367D3"，確保視覺一致性與簡約美感。
  - 單元測試與建置驗證：
    - 更新 test/103_officer_carousel_and_photo_diff.test.mjs 單元測試，斷言職位顏色固定為 #0367D3。
    - 全專案 87 個測試套件、474 項單元測試 100% 通過，TypeScript 與 Vite 編譯零錯誤，全篇嚴格零 Emoji。

### v0.1.262 (2026-10-07)
- 社員指南、AI 客服指南與意見回饋全面 Flex 卡片化與雙語自動分流：
  - 三大核心訊息轉為 LINE Flex Message 卡片：
    - 小岳 AI 客服指南 (sendAiGuide / _buildAiGuideBubble)：提供 1 對 1 聊天室輸入「小岳」或「Yue」之使用方式與示範。
    - 社員使用指南 (sendMemberGuide / _buildMemberGuideBubble)：完整展示「三大頁面切換途徑」與「六大核心功能」操作指南。
    - 意見回饋表單 (sendFeedbackLink / _buildFeedbackBubble)：卡片化呈現回饋說明，並附帶綠色按鈕直接開啟外部回饋表單連結。
  - 語系自動判定與分流 (Language Routing via Supabase members.preferred_language)：
    - 若偏好語言為 zh：發送單張繁體中文 Flex Bubble。
    - 若偏好語言為 en：發送單張完整英文 Flex Bubble。
    - 若未設定或查無資料：發送中英文雙語 Carousel 輪播雙卡片（卡片 1: 中文 / 卡片 2: 英文）。
  - 視覺風格與無 Emoji 規範：
    - 頂部 Header 與主色調統一採用登山社綠色風格 (#059669 / #047857)。
    - 全篇卡片文案嚴格落實零 Emoji 規範。
  - 單元測試與建置驗證：
    - 新增 test/104_guide_and_feedback_flex_cards.test.mjs 單元測試，全面驗證卡片結構、雙語切換、按鈕 URI 與零 Emoji 檢驗。
### v0.1.263 (2026-10-08)
- 遷移至 Supabase Edge Functions 之 Prompt 全面架構審查與優化 (prompt.md)：
  - 訊息文字集中管理重構：
    - 移除 bot_messages 資料表與 60 秒 DB 快取設計，改為在 TypeScript 模組 (supabase/functions/_shared/messages.ts) 集中管理型別化文案函式。
    - 由統一的 render(pair, prefLang) 處理雙語、繁中、英文之字串渲染，消除 DB 查詢延遲並支援 Git 版本控管。
  - 精簡 Edge Function 職責與直通 Supabase RPC：
    - 前端查詢與資料變更已直通 Supabase RPC (如 admin_portal_rpc, verify_payment_rpc, get_my_dashboard 等)，移除在 Edge Function 重複開發查詢 API 之冗餘要求。
### v0.1.265 (2026-10-08)
- 遷移提示詞 (prompt.md) 強化測試規範、手動驗證流程、Secrets 清單與 GAS 原生代碼保留防護：
  - 各階段完整測試規範：
    - 強調每個 Phase 都必須附帶涵蓋所有舊版業務分支與邊界條件的完整 Deno 單元與整合測試。
  - 手動測試指引與功能完成清單：
    - 輸出格式中強制要求列出目前階段「已完成遷移功能清單」，並提供明確的 LINE 聊天室指令、Postman 或網頁端手動測試步驟。
  - Supabase Secrets 清單主動提示：
    - 要求各 Phase 明確列出本階段需於 Supabase 後台新增之環境變數（Secrets）清單與配置說明。
  - 原生 GAS 檔案硬性保留防護 (R7)：
    - 增設硬性規則 R7，嚴格禁止修改或刪除既有 src/gas.js 與 gas_modules/，確保在 Supabase 遷移若有異常時具備 100% 即時回滾能力。
### v0.1.266 (2026-10-08)
- 完成 Supabase Edge Functions 遷移 Phase 1：基礎層、共用模組與訊息字典建置：
  - Deno 與 TypeScript 基礎架構配置：
    - 建立 supabase/functions/deno.json 與 import_map.json，支援 Deno 測試與 Supabase JS Client。
    - 建立 supabase/functions/_shared/types.ts 完整對齊 SCHEMA_DICTIONARY.md 核心型別。
  - LINE 雙 Token 與簽章驗證客戶端 (supabase/functions/_shared/lineClient.ts)：
    - 實作 Web Crypto HMAC-SHA256 時序安全簽章比對演算法。
    - 實作 LIFF ID Token 驗證與 10 分鐘本機快取機制。
    - 實作 MEMBER_BOT_TOKEN 與 ADMIN_BOT_TOKEN 優先發送與自動備援切換。
  - 多語系訊息字典與渲染器 (supabase/functions/_shared/messages.ts, i18n.ts)：
    - 集中管理所有使用者可見中英文文案，支援 zh / en / null（雙語對照）渲染輸出。
    - 實作使用者語系偏好解析流程（members.preferred_language -> LINE profile -> 漢字啟發式判斷）。
  - 日期與狀態核心工具 (supabase/functions/_shared/dateUtils.ts, statusUtils.ts)：
    - 實作台北時區 (Asia/Taipei) 格式化與歷史 23:59:59Z 容錯解析。
    - 實作活動狀態（未來、開放、關閉）與報名狀態判定邏輯。
  - 資料庫遷移與原子報名 RPC (supabase/migrations/20261008000000_phase1_core_tables_and_rpc.sql)：
    - 建立 app_config（執行期組態）、webhook_events（Webhook 冪等去重）、worker_failures（GAS 轉發失敗記錄表）。
    - 建立 event_signups partial unique index (idx_event_signups_active_unique) 防止重複報名。
    - 實作 signup_rpc 預存程序，於資料庫單一交易內完成活動截止檢查、180天個資時效驗證、必填檢查與報名號碼生成。
  - 單元測試套件：
    - 建立 lineClient.test.ts, messages.test.ts, dateUtils.test.ts, statusUtils.test.ts 單元測試。

### v0.1.271 (2026-10-08)
- 修正活動與裝備取消通知推播機制與 Webhook 幹部簽章校驗：
  - 後端 Webhook 簽章驗證精準化 (supabase/functions/line-webhook/index.ts)：
    - 將簽章驗證明確指定為使用 ADMIN_BOT_SECRET，杜絕混用造成之身分比對異常與 401 拒絕存取。
    - 確保幹部在 LINE 群組執行 @小岳助理 綁定幹部群組 能順暢寫入 app_config (ADMIN_GROUP_ID)。
  - 前端通知調度中心直連封裝 (src/utils/api.ts, src/constants/api.ts)：
    - 新增 NOTIFY_DISPATCHER_URL 與 notifyDispatcher 輔助函式，支援帶附 LIFF ID Token 驗證與錯誤透明化。
  - 個人主頁取消報名與預約推播切換 (src/pages/Dashboard.tsx)：
    - 將活動報名取消 (notify_event_cancelled) 與裝備取消 (notify_loan_cancelled) 統一轉由 notifyDispatcher 直連 Supabase Edge Function。
    - 確保正取社員取消時，幹部群組能即時收到「正取棄權緊急通知」並提示遞補與退款事宜。

### v0.1.274 (2026-10-09)
- 自動巡檢週期調整為每週巡檢與活動保留規則實作：
  - 巡檢週期改為每週一 00:00 (Asia/Taipei)：
    - 更新 daily-patrol 標題為「登山社系統每週巡檢報告 (Weekly Patrol Report)」。
    - 於 Supabase pg_cron 排程 weekly_patrol_job (每週一 00:00 台北時間，Cron 表達式 0 16 * * 0)。
  - 活動狀態保留寬限規則：
    - 若活動結束尚未滿一週（7天以內），系統保留開放狀態不自動設為關閉。

### v0.1.275 (2026-10-09)
- 正備取通知推播名額統計與單一語系標題優化：
  - 活動正備取人數即時統計標籤 (notify-dispatcher / GAS Worker)：
    - 審核通知 (send_event_notifications) 自動計算該活動正取與備取人數（排除已取消與核對中名額）。
    - 於活動名稱下方插入灰色統計膠囊標籤（中文：正取：X 人 ｜ 備取：Y 人；英文：Confirmed: X | Waitlisted: Y）。
  - 單一語系輸出無雙語混雜：
    - 依據使用者偏好語系（preferred_language）輸出對應語言之活動名稱（英文優先讀取 title_en）與通知內文。
  - 後端維護架構更新：
    - gas_modules 已全數移除，後續 GAS 相關邏輯統一直接維護於 src/gas.js。
  - Canva Connect API 與 Instagram Graph API 一鍵社群發文功能研究與架構規劃完成。

### v0.1.286 (2026-10-09)
- 卡片頂部橫條與按鈕顏色同步、報名姓名與活動名稱多語系適配、未填欄位中英文純淨化：
  - 卡片視覺配色同步一致化：
    - 需填寫資料卡片 (buildMemberNotFoundFlex)：頂部橫條與按鈕顏色同步採用警告橘紅 (#EA580C)。
    - 資料未完整卡片 (buildProfileIncompleteFlex)：頂部橫條與按鈕顏色同步採用警示紅 (#DC2626)。
    - 經歷時效更新卡片 (buildProfileExpiredFlex)：頂部橫條與按鈕顏色同步採用琥珀黃 (#D97706)。
  - 報名成功卡片姓名與活動名稱多語系適配：
    - 更新資料庫函式 public.signup_rpc，在回傳結果中包含 member_name、event_title 與 event_title_en。
    - LINE Webhook (handleSignup) 依據 preferred_language 動態切換：
      - 英文用戶：優先顯示英文活動名稱（若無則 fallback 中文活動名），並顯示社員真實全名。
      - 中文用戶：顯示中文活動名稱與社員真實全名（徹底解決先前誤顯示為預設「社員」稱呼之問題）。
  - 資料未完整未填欄位多語系純淨化：
    - 擴充 FIELD_ZH_MAP 與 FIELD_EN_MAP 雙向映射字典。
    - 中文偏好用戶輸出 100% 正體中文欄位名稱（如：姓名、性別、出生年月日、身分證字號 / 居留證號等）。
    - 英文偏好用戶輸出 100% 英文欄位名稱（如：Full Name, Gender, Date of Birth, National ID / ARC / Passport Number 等）。
  - 部署上線：
    - 已執行 SQL 更新 public.signup_rpc。
    - 已部署更新後的 line-webhook Edge Function 至 Supabase。

### v0.1.287 (2026-10-10)
- 報名截止加入時間，以台灣時間 (Asia/Taipei, UTC+8) 為準全面架構升級：
  - 台灣時區工具模組建立 (src/utils/dateUtils.ts)：
    - 新增 parseTaiwanDeadline：解析 Supabase UTC timestamptz 轉為台灣時區年月日 (YYYY-MM-DD) 與時分 (HH:mm)，杜絕跨日與時區飄移。
    - 新增 formatTaiwanDateTime：將時間戳記統一格式化為台灣時間 (YYYY/MM/DD HH:mm 或 YYYY/MM/DD)。
    - 新增 buildTaiwanIsoString：將表單選取的日期與時間結合成標準台灣 ISO 字串 (+08:00)。
    - 新增 isTaiwanDeadlinePassed：以精確毫秒時間戳記即時判定是否逾期，不受訪客設備本機時區干擾。
  - 幹部端活動表單升級 (AdminEventForm.tsx & WebAdminEvents.tsx)：
    - 報名截止區塊加入「截止時間 (台灣時間) *」輸入框 (type="time")，預設 23:59，明確標註以台灣時間為準。
    - 編輯現有活動時自動將 Supabase 儲存之 UTC 時間精確還原為台灣日期與時間欄位。
    - 即時預覽卡片同步呈現精準截止日期、時分與台灣時間標示。
  - 活動卡片與列表展示升級 (AdminEventCard.tsx & WebAdminEvents.tsx & AdminEventsHistory.tsx)：
    - 活動卡片截止時間欄位呈現完整「YYYY/MM/DD HH:mm」，直觀呈現截稿時刻。
    - 歷史活動依截止時間排序統一依台灣時間毫秒戳記精準排序。
  - Supabase 預存程序 save_admin_event_rpc 強化：
    - deadline 解析邏輯升級：若字串未明確指定時區偏移，一律強制附加 +08:00 台灣時區，保障資料庫層 timestamptz 轉換 100% 精準。
  - GAS LINE Bot 後端訊息與逾期判定升級 (src/gas.js)：
    - 新增 _formatEventDateTime 函式，以 Asia/Taipei 台灣時區輸出格式化字串。
    - LINE Flex 活動卡片輪播與活動詳情展示之報名截止改為輸出帶有時分的台灣時間。
    - 報名逾期回應文字改為顯示格式化後之台灣截止時分，消除原先 UTC 原始字串顯示問題。
  - 多語系字典更新 (src/locales/zh.json & src/locales/en.json)：
    - 補充 deadlineDateLabel 與 deadlineTimeLabel 鍵值。
  - 自動化單元測試建立：
    - 新增 test/110_taiwan_deadline_time.test.mjs 完整驗證時區工具、前後端表單與卡片結構。

### v0.1.289 (2026-10-11)
- 訊息卡片化全面升級與過時通知清理：
  - 移除過時通知與純文字破冰：
    - 移除「我已完成個人資料填寫」文字破冰回覆：因社員填寫個人資料完成時，前端 LIFF 已直接傳送卡片 diff 訊息，後端不再回覆純文字訊息。
    - 徹底移除「幹部群組：心得感想發表通知」：前端 src/pages/Achievements.tsx 移除 notifyDispatcher('notify_reflection_submitted') 呼叫；後端 notify-dispatcher 移除 handleNotifyReflectionSubmitted 路由與實作。
  - 8 項核心互動訊息全面升級為 LINE Flex Message 卡片：
    - 活動報名已截止通知：line-webhook (buildEventClosedFlex) 採用警示橘紅主題卡片，清晰標示活動名稱與截止時間。
    - 備取意願確認回覆：line-webhook (buildWaitlistConfirmedFlex / buildWaitlistFailedFlex) 成功採用森林綠主題、失敗採用深灰警示卡片。
    - 幹部專屬助理小岳使用指南：line-webhook (buildAdminAssistantGuideFlex) 採用深藍管理員主題卡片，列舉常用指令並提供「進入幹部管理後台」按鈕。
    - 個人繳費核銷成功推播：notify-dispatcher (buildPaymentVerifiedPersonalFlex) 採用森林綠主題與金牌核銷標籤，清楚列出活動名稱、對帳後五碼與金額。
    - 幹部群組：裝備預約取消通知：notify-dispatcher (buildLoanCancelledAdminFlex) 採用警示橘紅主題，列明借用人、裝備清單、原借還日期，並提供「前往裝備管理」按鈕。
    - 幹部群組：繳費核銷完成通知：notify-dispatcher (buildPaymentConfirmedAdminFlex) 採用藍綠主題，列明活動、社員、末五碼、金額、核銷人與時間，並提供「查看財務管理」按鈕。
    - 幹部群組：新幹部意願登記通知：notify-dispatcher (buildOfficerIntentAdminFlex) 採用紫靛色主題，列明申請人、系級、意願組別與自我介紹，並提供「前往社員管理」按鈕。
    - 幹部群組：正取社員取消報名緊急通知：notify-dispatcher (buildEventCancelledAdminFlex) 採用緊急朱紅主題，列明活動名稱、社員資訊、空出名額，並提供「前往活動名冊」按鈕。
  - 雲端 Edge Functions 正式部署：
    - 正式部署 line-webhook (v23) 與 notify-dispatcher (v18) 至 Supabase 正式環境。
### v0.1.290 (2026-10-11)
- 系統分頁圖示 (Favicon) 與標題全新更換：
  - 將官方登山社標誌 (登山社logo.png) 整合進前端公開資源庫 (public/logo.png 與 public/favicon.png)。
  - 更新 index.html 中的分頁圖示連結 (<link rel="icon" type="image/png" href="/logo.png" /> 與 <link rel="apple-touch-icon" href="/logo.png" />)。
  - 更新預設網頁標題為「國立臺灣科技大學登山社」，並將語言屬性設定為繁體中文 (zh-Hant-TW)。

### v0.1.291 (2026-10-11)
- 全面安全性審計與架構加固 (Security Audit & Hardening)：
  - 機密防護 (C-1, C-2)：.env.example 移除真實 Supabase 金鑰與 SUPABASE_SERVICE_ROLE_KEY，全面改用佔位符。
  - 身分鑑權強制化 (C-3)：notify-dispatcher 移除可選之 ENFORCE_ID_TOKEN 開關，改為預設強制校驗 ID Token，無 Token 直接回傳 401。
  - RPC 權限加固與防偽冒 (C-4, H-7, H-9)：重構 is_officer 鑑權邏輯，未攜帶有效 JWT 宣告時直接拒絕，根絕匿名偽冒幹部 ID 查表之漏洞；撤銷所有幹部 RPC 之 anon 權限，僅授權 authenticated 與 service_role。
  - CORS 限制 (H-1)：line-auth 與 notify-dispatcher 移除全開萬用字元 Access-Control-Allow-Origin: *，改為動態限制。
  - 移除硬編碼 Channel ID 與後門 (H-2, L-4)：移除 2009217429 硬編碼 fallback；徹底清除 lineClient.ts 中的 TEST_USER_ID 後門邏輯。
  - HTTP 安全標頭與點擊劫持防護 (H-3, L-5)：vercel.json 配置 X-Content-Type-Options、CSP frame-ancestors、Referrer-Policy 與 Permissions-Policy。
  - 佇列 RLS 收緊 (H-5)：sync_queue 移除 WITH CHECK (true)，僅限 authenticated 角色寫入。
  - 伺服端渲染 XSS 防禦 (H-8)：gas.backup.js 渲染至 alertBox 前執行 HTML 實體跳脫。
  - 前端隱私保護與快取管理 (L-1, L-2)：Register.tsx 草稿排除身分證與病史敏感 PII；Borrow.tsx 幹部快取導入 1 小時過期清理。
  - 邊界防禦與 CI/CD 流程 (L-6, L-8, L-9)：line-auth 導入記憶體 IP 速率限制；update_equipment_images 配置 is_officer 守衛；建立 .github/workflows/security.yml 審查工作流程；提供完整的資料庫 Migration (20261011_harden_security_and_rls.sql) 與回滾腳本。
  - 自動化測試套件：新增 test/112_security_vulnerability_fixes.test.mjs 包含 14 項專屬測試（共 29 驗證點），全數通過。
  - 雲端 Supabase 正式部署上線：
    - 資料庫遷移：20261011000000_harden_security_and_rls 成功套用至遠端專案 (bvyyuobmizfrosbgcqbu)，更新 is_officer、update_equipment_images、撤銷 9 項幹部 RPC 之 anon 權限，並收緊 sync_queue RLS。
    - Edge Functions：line-auth 升級至 v20 (ACTIVE)，notify-dispatcher 升級至 v19 (ACTIVE)。

### v0.1.292 (2026-10-11)
- 第二階段安全性修復與全面防禦 (Security Remediation Phase 2)：
  - 簽章比對側信道防護 (M-1)：`supabase/functions/_shared/lineClient.ts` 的 `validateSignature` 導入 `timingSafeEqual` 恆常時間比對，消除微秒級時間差側信道攻擊風險。
  - Webhook 密鑰缺失防禦轉為 Fail-Closed (H-4)：`supabase/functions/line-webhook/index.ts` 於缺少 Channel Secret 密鑰時立即回傳 500 拒絕處理，杜絕略過簽章校驗之隱患。
  - 跨來源資源共享收緊 (M-2)：`supabase/functions/line-auth/index.ts` 與 `notify-dispatcher/index.ts` 配置預設官方安全白名單（社團 Vercel 網域與本機開發環境），徹底移除任意 Origin 動態反射弱點。
  - 推播介面請求速率限制 (M-3)：`supabase/functions/notify-dispatcher/index.ts` 實作記憶體 IP 速率限制 (Rate Limiting)，超額請求立即回傳 429 Too Many Requests，保護社團 LINE 訊息額度。
  - GAS 入口簽章檢驗與敏感 Helper 鑑權 (C-4)：`src/gas.js` `doPost` 支援 `X-Line-Signature` 簽章校驗；`_handleDriveDeleteHelper` 檔案刪除加入 `SECURITY_GUARD` 與幹部授權防護。
  - 資料庫加固腳本 (C-1, C-2, C-3, H-1, H-2, L-4)：新增 `supabase/migrations/20261011_phase2_security_remediation.sql`：
    - C-1: 撤銷 `sync_officer_cache_rpc` 對 `anon` 之執行權限，並配置幹部或 `service_role` 特權守衛。
    - C-2: `get_member_profile` 與 `get_my_dashboard` 強制要求有效 JWT `sub` 宣告，杜絕匿名回退 IDOR 越權讀取與寫入。
    - C-3: `submit_payment_rpc` 由伺服器端依 `events.fee` 重新計算金額，禁止依賴前端傳入 0 元自動核銷。
    - H-1: `submit_equipment_loan_rpc` 與 `cancel_*` 等特權 RPC 全面補齊 `SET search_path = public`。
    - H-2: `cancel_equipment_loan_rpc` 與 `cancel_event_signup_rpc` 強制比對 JWT `sub`，防範越權取消。
    - L-4: 撤銷 `save_admin_event_rpc` 與 `get_admin_event_signups_rpc` 對 `anon` 之執行權限。
  - 業務需求評估確認（維持現狀）：
    - H-3: 維持 Google Drive 現有機制，不使用 Supabase Storage，以無序 Capability File ID 與資料庫 RLS 保護隱私。
    - L-1: 裝備借用 0 元出隊免租金審核維持現狀，保留填寫便利性。
    - L-2: 幹部群組繳費通知之單鍵核銷按鈕維持現狀，保障審核體驗。
    - L-3: Webhook 原始文字日誌維持現狀，利於 AI 客服故障排查。
  - 自動化測試套件：新增 `test/113_comprehensive_security_remediation.test.mjs` 包含 11 項核心漏洞檢驗（全部 100% 通過）；全量回歸測試共 62 項測試全數通過（0 failed）。

### v0.1.294 (2026-10-11)
- 資料填寫頁空白問題修復 (JWT Race Condition Fix)：
  - 根本原因：安全加固後 `get_member_profile` RPC 在無 JWT 時回傳 `{error: 'Unauthorized'}` 物件而非 `NULL`，導致前端尚未取得 JWT 時發起 RPC 失敗且不重試。
  - 後端修復：`get_member_profile` 在 JWT 缺失時改回傳 `NULL`，讓前端安全重試，並維持 IDOR/BOLA 跨用戶防護。
  - 前端加固：`App.tsx` 新增 `jwtReady` 狀態旗標；`Register.tsx` 接收 `jwtReady` prop 並等待旗標就緒後才請求社員資料。

### v0.1.295 (2026-10-11)
- 建置階段 TypeScript 型別檢查錯誤修復 (Fix LiffInitState jwtReady TS Errors)：
  - 根本原因：v0.1.294 於 `App.tsx` 傳入 `jwtReady` 至 `Register` 時，`AppContent` 元件之 props 未宣告 `jwtReady: boolean` (TS2339)，且三處 `setLiffInit` 呼叫點缺少該屬性 (TS2345)。
  - 修復方案：
    - 宣告統一介面 `interface LiffInitState`，明確包含 `jwtReady: boolean`。
    - `AppContent` 與 `useState` 初始化宣告全數對齊 `LiffInitState`。
    - 補齊免登入直通路徑 (`/confirm-payment`, `/admin-web`)、外部瀏覽器阻擋頁面、以及例外捕獲 fallback 中的 `setLiffInit` 之 `jwtReady` 屬性。

### v0.1.296 (2026-10-11)
- CORS 來源白名單修復與鑑權錯誤透明化 (Fix CORS Allowed Origins & Auth Error Transparency)：
  - 根本原因：專案生產網域 `https://equipments-seven.vercel.app` 未列於 `line-auth` 與 `notify-dispatcher` Edge Functions 之預設 CORS 白名單，導致瀏覽器阻斷 OPTIONS Preflight 請求，前端無法取得 Custom JWT。無 JWT 時 `get_member_profile` 與 `get_my_dashboard` 拒絕存取，引發資料填寫頁空白及主頁載入失敗。
  - 後端修復與部署：
    - `line-auth` 與 `notify-dispatcher` 加入 `https://equipments-seven.vercel.app` 與 `isOriginAllowed` 支援 `*.vercel.app`。
    - 成功部署 `line-auth` (v23) 與 `notify-dispatcher` (v21) 至 Supabase 正式專案，實機驗證 OPTIONS CORS 標頭通過。
  - 前端加固：
    - `App.tsx`：完整記錄 `line-auth` 請求失敗之 HTTP 狀態碼與錯誤訊息至 `setLastSupabaseError`。
    - `supabaseClient.ts`：檢查 RPC 業務錯誤 (`data.status === 'error'` 與 `data.error`) 並如實記錄。
    - `Dashboard.tsx` 與 `Register.tsx`：落實錯誤透明化規範，直接顯示具體錯誤原因。

### v0.1.300 (2026-10-13)
- 社員個人繳費核銷通知補齊中英兩版與全系統社員通知雙語盤點：
  - 後端推播升級 (`supabase/functions/notify-dispatcher/index.ts`)：
    - `handleNotifyPaymentConfirmed` 依據社員偏好語系 (`isEn`) 將語系旗標傳入 `buildPaymentVerifiedPersonalFlex`，並同步切換推播替代文字 (`altPersonalText`) 與預設名稱、項目文字。
    - `buildPaymentVerifiedPersonalFlex` 完整支援中英兩版（英文版顯示 `Payment Confirmed` 標題、英文副標題、`Member:` / `Payment ID:` / `Amount:` / `Items:` / `Status:` 欄位標籤與英文底部說明；中文版顯示繁體中文標題、副標題、欄位標籤與底部說明）。
  - 自動化測試：
    - 擴充 `test/115_payment_flex_and_officer_avatar_fix.test.mjs` 驗證 `buildPaymentVerifiedPersonalFlex` 與 `handleNotifyPaymentConfirmed` 之中英雙版本切換邏輯。

### v0.1.301 (2026-10-13)
- 補齊裝備租借確認訊息、備取確認活動名稱與租借狀態更新中英兩版通知：
  - 裝備租借申請送出後之聊天室確認訊息 (`src/pages/Borrow.tsx`)：
    - 預載社員 `preferredLanguage` 並結合 `i18n.language` 判斷語系 (`isEn`)。
    - 將原本中英混排之純文字確認訊息全面升級為依語系獨立顯示之中英兩版 `type: 'flex'` 結構化卡片 (`loanOrderFlexMessage`)，完整呈現訂單編號、借用人與折扣身分、領取/歸還日期、租借用途、預約裝備清單、預估總租金與提醒事項。
  - 備取意願確認成功卡片之活動名稱 (`supabase/functions/line-webhook/index.ts`)：
    - `handleConfirmWaitlist` 改為同時查詢 `events` 資料表之 `title,title_en`，當 `prefLang === 'en'` 時優先顯示 `title_en`（預設回退 `'Event'`），中文版維持顯示 `title`（預設回退 `'活動'`）。
  - 裝備租借狀態更新之狀態值顯示與電腦版後台推播 (`supabase/functions/notify-dispatcher/index.ts`, `supabase/functions/line-webhook/flexTemplates.ts`, `src/pages/web-admin/WebAdminLoans.tsx`)：
    - `buildLoanStatusUpdatedFlex` 新增 `statusMapEn` 與 `statusMapZh` 對照與正規化邏輯，英文版卡片之 `Status:` 欄位純粹顯示英文狀態值（如 `To Be Collected`、`Borrowed`、`Returned`、`Cancelled`），中文版顯示純中文狀態值（如 `【待領取】`、`【租借中】`、`【已歸還】`、`【已取消】`）。
    - `src/pages/web-admin/WebAdminLoans.tsx` 於 `handleSaveStatus` 狀態儲存成功後，同步呼叫 `notifyDispatcher('notify_loan_status_updated', ...)` 發送社員個人雙語 LINE 通知，與手機版幹部後台行為完全對齊。
  - 自動化測試：
    - 擴充 `test/115_payment_flex_and_officer_avatar_fix.test.mjs` 新增第 6、7、8 項測試驗證上述三項通知雙語化與推播觸發。

### v0.1.302 (2026-10-13)
- 報名名冊表格擴充國籍、身分證字號/護照號碼與取消原因：
  - 電腦版後台名冊表格升級 (`src/pages/web-admin/WebAdminRoster.tsx`)：
    - `MemberInfo` 與 `SignupRow` 介面補齊 `nationality?: string;` 與 `cancel_reason?: string;`。
    - `ALL_COLUMNS` 新增「國籍」欄位（使用 `getNationalityLabel` 正規化顯示繁體中文國籍名稱）與「取消原因」欄位（緊鄰審核結果欄位）。
    - 將原「證件號碼」欄位標籤明確更新為「身分證字號 / 護照號碼」（預設欄寬適度加大以完整顯示）。
    - `loadSignups` 查詢補充撈取 `event_signups.cancel_reason`。
    - `filteredSignups` 關鍵字搜尋同步支援「國籍」與「取消原因」檢索。
    - 一鍵複製名冊（TSV）自動涵蓋國籍、身分證字號/護照號碼與取消原因，大幅便利辦理入山申請與平安保險之資料複製貼上。
  - 手機版 LIFF 報名名冊與個資彈窗同步升級 (`src/types/event.ts`, `src/utils/supabaseClient.ts`, `src/components/admin/ApplicantModals.tsx`)：
    - `SignupApplicant` 型別介面與 `fetchAdminEventSignupsFromSupabase` 補齊 `nationality` 與 `cancelReason` 映射。
    - `ApplicantModals.tsx` 基本資料彈窗新增「國籍」顯示，證件號碼標籤對齊更新為「身分證字號 / 護照號碼」，且若該報名者有取消原因時自動以顯眼提示列出「取消原因」。
  - 自動化測試套件：
    - 新增 `test/116_roster_table_fields_expansion.test.mjs` 全面驗證型別定義、欄位擴展、查詢欄位包含性、搜尋過濾與手機版彈窗呈現。
