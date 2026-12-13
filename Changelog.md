# 更新紀錄 (Changelog)

所有本專案的重要異動皆會記錄於本文件。

## [0.1.356] - 2026-12-07

### Fixed
- 新增並套用 `supabase/migrations/20261207_fix_save_reflection_rpc.sql`，修正 `bvyyuobmizfrosbgcqbu` 線上函式 `public.save_reflection_rpc` 欄位名稱 (`difficulty_rating`、`beauty_rating`、`name`) 與 `ON CONFLICT (event_id, line_user_id)` 條件，打通官網與 LINE LIFF 共用 `public.reflections` 的雙向同步寫入。

## [0.1.355] - 2026-12-06

### Added
- 新增幹部網頁版「官網管理」工作站 (`/admin-web/website`)，整合 `@measured/puck` 視覺化積木編輯器、無程式碼 `cms_config` 文案／公告表單、社團足跡圖釘管理與許願牆狀態管理。
- 新增 `supabase/functions/website-cms-proxy` Edge Function（含 `verify_officer` 模式與 `audit_logs` 記錄），支援官網專案 `website-cms-writer` 進行零金鑰複製之跨專案幹部身分核驗。
- 漸進引入 Tailwind CSS v4（僅載入 `theme.css` 與 `utilities.css`，不載入 `preflight.css`）與 `src/styles/tailwind-cms.css`。
- 新增 Stage 1～4 自動化回歸測試（`test/180`～`test/183`）。

### Changed
- 開放 `src/App.tsx` 外部瀏覽器透過網頁版 LINE Login 使用社員服務（移除外部瀏覽器封鎖畫面，且維持 `liff.isInClient()` 防護不消耗 LINE Push 額度）。

## [0.1.354] - 2026-12-06

### Changed
- **核銷紀錄帶入實際幹部姓名與 GAS 繳費狀態正規化補強 (`AdminFinance.tsx`, `ConfirmPayment.tsx`, `supabaseClient.ts`, `gas_worker.js`)**：
  - `AdminFinance.tsx` 改由 `fetchMemberProfileFromSupabase` 取得實際幹部姓名記錄於核銷與通知欄位。
  - `ConfirmPayment.tsx` 與 `verifyPaymentByTokenFromSupabase` 支援在 LIFF 已登入時帶入幹部顯示名稱。
  - `gas_worker.js` 的 `_normalizePaymentStatus` 補齊 `待繳` 判斷並調整 `待確認 Checking` 檢查順序。

## [0.1.353] - 2026-12-06

### Changed
- **社員手機版「歷史紀錄」與「心得與登頂」介面重設計合併 (`History.tsx`, `Achievements.tsx`, `ReflectionWallModal.tsx`, `mobileRedesign.css`, `supabaseClient.ts`)**：
  - `History.tsx` 改為三欄個人總覽、三分段切換（繳費明細優先預設 / 活動報名 / 裝備租借）、異常原因提醒與支援點擊縮放的匯款憑證預覽彈窗。
  - `Achievements.tsx` 與 `ReflectionWallModal.tsx` 改為精簡 16:9 卡片與三行心得摘要、上下排列山峰難易度評分、同行 `+` 相片上傳列，以及顯示「公開｜未公開心得」統計之精簡心得牆（搭配 `20261206_add_event_reflection_stats_rpc.sql`）。
  - 同步補齊 `zh.json` / `en.json` 多語系鍵值，更新 `test/75_event_reflection_wall.test.mjs` 並新增 `test/113_mobile_history_achievements_redesign.test.mjs`。

## [0.1.352] - 2026-12-06

### 新增與修復：補齊全社金流狀態機連動、新增已作廢狀態並套用線上 Supabase Migration

- **資料庫狀態機與 RPC 全面升級並套用至線上 (`bvyyuobmizfrosbgcqbu`)**：
  - 依序透過 Supabase MCP 套用 `20261206_add_payment_discrepancy_and_refund_fields.sql` 與 `20261206_complete_finance_state_machine.sql`。
  - 為 `event_signups` 新增 `refund_needed BOOLEAN DEFAULT FALSE`；`cancel_equipment_loan_rpc` 與 `update_admin_loan_status_rpc` 取消時同步檢查 `已繳費 Paid` 與 `待確認 Checking` 並連動關聯 `payments`。
  - `cancel_event_signup_rpc` 與 `update_signup_status_rpc` 取消或降備取時同步設定 `refund_needed`、轉待退款／作廢未繳單或寫入合併部分取消提醒。
  - `get_admin_finance_rpc` 修正 0 元正取活動為 `已核銷 Confirmed`、納入活動待退款、補充 `p.line_user_id` 精準匹配與排除 `已作廢 Voided` 單據；`update_admin_payment_status_rpc` 支援社費異常／作廢／退款撤銷 `members.is_official_member`。
- **前端六態核銷控制與作廢隔離 (`FinanceVerifyDrawer.tsx`, `financeReportUtils.ts`, `supabaseClient.ts`, `WebAdminFinance.tsx`)**：
  - `FinancePaymentStatus` 擴充 `已作廢 Voided`，核銷抽屜支援「作廢」切換與防誤刪說明，作廢紀錄自動剔除 KPI 與甜甜圈圖統計。

## [0.1.351] - 2026-12-06

### 修復與優化：移除舊版報表抽屜、動態學期計算、圓餅圖筆數金額並陳與排除已取消未繳裝備租借

- **移除舊版財務分析報表抽屜 (`FinanceReportDrawer.tsx`, `WebAdminFinance.tsx`, `webAdmin.css`)**：
  - 刪除已由頁面主儀表板取代之 `FinanceReportDrawer.tsx`、頂部「財務分析報表」按鈕與抽屜專屬樣式。
- **動態台灣學年度學期選項 (`financeReportUtils.ts`, `WebAdminFinance.tsx`)**：
  - 新增 `generateSemesterOptions()` 依系統當前日期動態產出學期（8 月至隔年 1 月為第 1 學期，2 至 7 月為第 2 學期，當前時間 2026-12 產生 `115 - 1` 至 `112 - 1`），並精簡標籤為 `全期`、`115 - 1`、`自訂區間`。
- **圓餅圖真實筆數與金額並陳 (`FinanceReportCharts.tsx`, `financeReportUtils.ts`, `WebAdminFinance.tsx`)**：
  - 於 `computeFinanceKpis` 增設 `totalCount`、`confirmedCount`、`checkingCount`、`unpaidCount`，並讓 `StatusDonutChart` 同時呈現真實筆數與對應 `NT$` 金額。
- **排除已取消未繳費之裝備租借單 (`supabaseClient.ts`, `05_finance_and_payments.sql`, `20261206_add_payment_discrepancy_and_refund_fields.sql`)**：
  - 更新 `get_admin_finance_rpc` 與前端直查 / 防禦過濾邏輯，排除 `已取消 Cancelled` 且 `refund_needed = false` 之未繳費裝備租借單，不再誤列為待繳費項目。

## [0.1.350] - 2026-12-06

### 新增與重構：財務對帳儀表板整合、雙欄懸浮核銷抽屜與繳費異常 / 退款處理流程

- **財務報表內嵌儀表板與無縫明細切換 (`WebAdminFinance.tsx`, `webAdmin.css`)**：
  - 將原本獨立抽屜式財務報表升級為頁面主視覺儀表板：單列頂部控制列（支援 `活動 / 類別明細` 與 `全社綜合走勢` 切換、學期篩選、自訂起訖日期、分組專案/類別選單含非活動類別與全部活動、匯出預覽圖示與 `+ 新增繳費項目`）、四欄 KPI 指標卡（實收淨額自動扣除已完成退款）、雙欄 SVG 分析圖表列，以及底部「對帳明細與催繳名冊」卡片內建 `[異常與待核帳 | 完整明細表格]` 膠囊切換按鈕。
- **匯出報表預覽彈窗 (`FinanceExportPreviewModal.tsx`)**：
  - 支援切換匯出格式（CSV 明細表 / 列印與 PDF 報表）、自由勾選匯出欄位，以及前 5 筆資料即時預覽表格。
- **雙欄懸浮圓角核銷抽屜 (`FinanceVerifyDrawer.tsx`)**：
  - 拆分為左側「匯款證明大圖檢視」（支援縮放倍率調整與新分頁開啟）與右側「款項詳情與核銷編輯」（申報金額/末五碼對比條、5 態對帳分段狀態列：`待繳費` / `待確認` / `已核銷` / `繳費異常` / `退款處理`、是否已通知社員純勾選設定與幹部備註）。
  - **繳費異常處理**：支援快捷異常原因標籤（`查無此筆入帳`、`金額不符`、`截圖模糊`、`末五碼錯誤`）、自訂異常文字備註、實收金額輸入與短溢繳即時試算標籤，以及「儲存並同步發送異常補件 LINE 通知」選項。
  - **退款處理流程**：支援記錄 `待退款 Refund Pending` 與 `已退款 Refunded` 狀態、全額或部分退款金額、退款方式（銀行轉帳 / 現金）、退款原因與時間，並複用社員端 GAS `upload_drive_file` + Canvas 縮圖流程上傳退款憑證至 Google Drive。
- **純函式庫、Supabase Client 與資料庫 Migration**：
  - 新增 [src/utils/financeReportUtils.ts](file:///Users/brianhung/Documents/OfficialLINEAccount/src/utils/financeReportUtils.ts) 與單元測試 [test/133_finance_discrepancy_refund_and_report_utils.test.mjs](file:///Users/brianhung/Documents/OfficialLINEAccount/test/133_finance_discrepancy_refund_and_report_utils.test.mjs)。
  - 新增 [supabase/migrations/20261206_add_payment_discrepancy_and_refund_fields.sql](file:///Users/brianhung/Documents/OfficialLINEAccount/supabase/migrations/20261206_add_payment_discrepancy_and_refund_fields.sql)，為 `payments` 新增 9 個異常與退款欄位並更新 `get_admin_finance_rpc` 與 `update_admin_payment_status_rpc`（含 `loans.refund_needed` 狀態連動）。

## [0.1.335] - 2026-11-10

### 修復：人員導入彈窗右上角關閉按鈕無底色與無陰影規範

- **右上角關閉按鈕修復 (`RosterImportModal.tsx`, `webAdmin.css`)**：
  - 新增 `.wa-modal-close-btn` 樣式，移除原生瀏覽器按鈕預設產生的深灰方形底塊與外凸陰影邊框。
  - 關閉按鈕改為純淨透明底色（`background: transparent`）、無邊框、細緻圓角與柔和灰圖示（`#64748b`），滑鼠懸停時微亮（`#f1f5f9`），與整體彈窗視覺完全融合。

## [0.1.334] - 2026-11-10

### 修復與優化：人員導入彈窗全白底勾選框、點擊事件冒泡根治與全扁平無陰影規範

- **白底勾選框與點擊事件冒泡修復 (`RosterImportModal.tsx`, `webAdmin.css`)**：
  - 新增 `.wa-modal-checkbox` 樣式，徹底擺脫系統/暗黑模式原生深灰黑底 square 勾選框，預設保持純白底色（`#ffffff`）搭配細緻邊框，勾選時顯示藍底白勾。
  - 修正點擊勾選框時因事件冒泡觸發父層 `<tr>` 的 `onClick` 導致連續反轉兩次（即點選無反應/無法勾選）之缺陷，加入 `e.stopPropagation()` 及元素標籤過濾。
- **全扁平無陰影規範 (Zero Shadow)**：
  - 移除膠囊分頁作用中項目、下拉選單、輸入框及底部操作按鈕的任何陰影（`box-shadow: none !important;`）。
  - 送出按鈕套用 `.wa-modal-btn-primary`，移除原生按鈕 bevel/outset 陰影邊框，呈現現代簡約平面設計。

## [0.1.333] - 2026-11-10

### 優化：人員導入彈窗 Safari 現代膠囊分頁與白底精緻外觀

- **Safari / macOS 現代膠囊分頁 (Segmented Pill Tabs)**：
  - 將人員導入彈窗頂部的「從其他活動複製」與「從社員名冊新增」頁籤全面重構為 Safari 膠囊分頁風格。
  - 外層採用圓角淡灰跑道底框（`wa-segmented-tabs`），作用中分頁為立體白色圓角浮雕滑塊（帶柔和陰影與藍色主題文字），未選中分頁滑鼠懸停微亮，提供流暢切換體驗。
- **表單選單與操作按鈕白底精緻質感規範**：
  - 修正彈窗內下拉選單（`select`）與文字輸入框（`input`）套用全白底色與細緻邊框（`wa-modal-select`、`wa-modal-input`），徹底杜絕深色/黑底背景問題。
  - 將全選正取、全選備取、全選所有可用、清空選取及僅顯示幹部等快捷按鈕改為統一白底精緻膠囊按鈕（`wa-modal-btn-pill`）。

## [0.1.332] - 2026-11-10

### 新增：活動報名名冊跨活動與社員名冊人員導入功能 (Roster Import)

- **報名名冊工具列擴充 (`WebAdminRoster.tsx`)**：
  - 於名冊表格頂部工具列新增「新增/導入人員」功能按鈕。
  - 整合 `RosterImportModal` 彈窗元件，於導入完成後自動無縫刷新名冊資料。
- **雙分頁導入彈窗元件 (`RosterImportModal.tsx`)**：
  - **分頁 1【從其他活動名冊複製】**：解決天候或未抽中山屋啟動備案時之轉隊問題。支援來源活動下拉選擇、即時讀取報名名冊、快捷一鍵全選正取/備取，並可自訂入隊錄取狀態與繳費狀態（已繳費自動帶入來源活動備註標籤）。
  - **分頁 2【從社員名冊新增】**：解決幹部口頭隨隊或現場補登需求。支援關鍵字即時搜尋姓名、學號、系所或電話，提供「僅顯示幹部」快速篩選，並在個資不完整時呈現橘色「個資待補齊」提醒徽章。
- **資料防重、重啟機制與純函式庫 (`rosterImportUtils.ts`)**：
  - 實作序號產生器 `generateSignupId`，確保格式相容標準 S 開頭編號。
  - 實作候選名單分流器 `partitionImportCandidates`：已在目標名冊有效報名者自動反灰禁選避免 `idx_event_signups_active_unique` 衝突；曾於目標名冊取消報名者自動分流至 UPDATE 重啟更新並清空 `cancel_reason`。
  - 整合管理員操作稽核日誌 `logWebAuditAction`（`BATCH_IMPORT_SIGNUPS`）。
- **自動化測試擴充**：
  - 新增 `test/106_roster_import.test.mjs`，涵蓋序號生成、防重分流、備註合成、個資完整度檢查與介面約束測試，全數 720 項測試通過，維持嚴格零 Emoji 規範。

## [0.1.331] - 2026-11-07

### 優化：社務日程工具列版面間距、按鈕設計與跨天無縫實心緞帶

- **頂部工具列對齊與間距修正**：
  - 移除 `webAdmin.css` 中 `.wa-schedule-container` 的重複 `padding: 24px`，使社務日程頂部列與導覽分頁間距精確對齊活動管理與報名名冊等所有工作站頁面。
- **工具列元件重構與外觀統一**：
  - 移除分類下拉選單旁的漏斗篩選圖示，簡潔界面排版。
  - 將「同步外部日曆」按鈕移至分類選單右側，改為純圖示按鈕（`RefreshCw`），同步中維持平滑旋轉動畫且暫時防重複點擊，懸停顯示完整提示。
  - 月份切換箭頭（`<` 與 `>`）改為統一之系統次要圖示按鈕樣式，移除原生瀏覽器灰框。
  - 「回到今日」按鈕文字精簡更名為「今天」，套用系統次要按鈕（`wa-btn-today`）標準視覺規格。
- **跨天數活動日曆無縫實心緞帶**：
  - 修正單元格水平內邊距與父層截斷導致跨日長條出現 12px 縫隙之問題，改以單元格 0 水平內邊距結合覆蓋 1px 隔線之無縫緞帶架構。
  - 橫跨多日之活動條在首日左端保持圓角、尾日右端保持圓角，橫跨中間區段完全緊密相連不留空隙。
  - 引入水平軌道空位佔位器（`wa-cal-slot-spacer`），確保不同日期之第二軌長條在水平位置上嚴格對齊不位移。
- **日曆下方展開明細關閉按鈕**：
  - 移除「關閉展開」文字，改為輕量無框叉叉圖示按鈕（Ghost Icon），提供滑鼠懸停反饋。

## [0.1.330] - 2026-11-07

### 新增：幹部工作站「社務日程 (Calendar & Activity Hub)」整合中心

- **資料庫架構與排程聚合 RPC**：
  - 新增外部日曆快取表 `external_calendar_events` 與幹部/服務角色專屬 RLS 安全策略。
  - 實作高效聚合預存程序 `get_schedule_feed`，透過 SQL `UNION ALL` 一站整合出隊活動、報名截止日、隊員繳費申報、裝備借用與應還雙錨點，以及外部學校/社團日曆。
  - 支援日期範圍檢索、五大分類過濾（全部、活動、財務、裝備、外部行事曆）與關鍵字全文查詢。
  - 綱要定義完整同步至 `supabase/schema/03_events_and_signups.sql` 與 `00_master_schema.sql`。
- **前端型別與 Client API**：
  - 於 `src/types/schedule.ts` 建立日程 Feed 項目、分類、視圖模式與篩選狀態之型別定義。
  - 於 `src/utils/supabaseClient.ts` 封裝 `fetchScheduleFeed` 與 `triggerCalendarSync` 呼叫方法。
- **Web 幹部後台日程管理中心 (`/web-admin/schedule`)**：
  - 新增 `WebAdminSchedule.tsx` 與樣式 `webAdmin.css`。
  - 提供「巨觀月曆視圖 (Calendar View)」與「時間軸清單視圖 (Timeline View)」無縫切換。
  - 視覺階層設計：活動為醒目彩色主色條，報名截止為重要警示條，繳費與裝備為灰底微型標籤。
  - 支援點擊日程標籤展開右側詳情抽屜，並支援一鍵直達各管理模組（活動管理、名單審核、財務對帳、裝備租借）。
  - 主導覽列整合「社務日程」頁籤，並具備手動同步行事曆按鈕與載入反饋。
- **Google Apps Script 與 Edge Function 日曆雙向同步**：
  - `src/gas_worker.js` 新增 `syncExternalCalendars` 背景排程，讀取社團 Google Calendar 與臺科大行事曆 iCal/RSS 批次寫入 Supabase。
  - Edge Function `notify-dispatcher` 新增 `sync_calendar` 轉發代理。
- **測試與規範**：
  - 新增 `test/148_officer_schedule_hub_migration.test.mjs`、`test/149_schedule_client_api.test.mjs`、`test/150_web_admin_schedule_page.test.mjs`、`test/151_calendar_sync_worker.test.mjs`。
  - 全套 714 個測試通過（0 失敗），全面遵循嚴格零 Emoji (Zero Emoji) 規範。

## [0.1.329] - 2026-11-07

### 新增：Supabase 資料庫架構單一真值綱要統整與歷史盤點

- 連線線上生產環境 Supabase 反射檢索即時 OpenAPI 結構，100% 精準對齊線上運作中之 14 大資料表與 35 支 RPC 預存程序。
- 於 `supabase/schema/` 建立權威模組化架構定義（`00_master_schema.sql` 至 `06_system_and_queues.sql`）與使用指南 `README.md`。
- 完成 `supabase/FILE_INVENTORY_REPORT.md` 盤點清冊，確認全套 710 個自動化測試通過，並標記既有 22 個單元測試對歷史 SQL 檔案的依賴關係，確保安全不中斷。
- 定案幹部工作站「社務日程 (Calendar & Activity Hub)」功能詳細設計文件。

## [0.1.328] - 2026-11-04

### Bug 修正：修復活動取消與再次報名的非法 enum 狀態

- 新增 `supabase/migrations/20261104020000_fix_event_signup_cancelled_enum.sql`。
- `cancel_event_signup_rpc` 統一寫入合法的 `已取消 Cancelled`，已付款或待確認的退款提醒改記錄於 `notes` 的 `【已繳費待退款】`。
- `signup_rpc` 重新報名只判斷合法的 `已取消 Cancelled`，不再引用不存在的 `已取消 (待退款)` enum。
- 新增 `test/147_fix_event_signup_cancelled_enum.test.mjs` 回歸測試。

## [0.1.327] - 2026-11-04

### Bug 修正：修復新社員 proof_urls JSONB 型別錯誤

- 新增 `supabase/migrations/20261104010000_fix_save_member_profile_proof_urls_jsonb.sql`。
- 修正 `save_member_profile` 將 `proof_urls` 誤轉成 PostgreSQL `text[]` 的問題，現在直接以 JSONB 陣列寫入 `members.proof_urls`。
- 保留原有 JWT 身分驗證、幹部身分保護與既有社員照片更新行為。
- 新增 `test/146_save_member_profile_proof_urls_jsonb.test.mjs` 回歸測試。

## [0.1.326] - 2026-11-04

### Bug 修正：修復 signup_rpc 引用不存在的 member_fee 欄位

- 新增 `supabase/migrations/20261104000000_fix_signup_rpc_member_fee_reference.sql`。
- `signup_rpc` 現在統一從 `events.fee` 取得活動費用，不再讀取不存在的 `events.member_fee`。
- 新增回歸測試，防止未來再次引入 `member_fee` 欄位引用。

## [0.1.325] - 2026-11-04

### 新增功能：幹部管理後台 AI 審核助手、雙語翻譯與雙向色彩標籤表格 (Admin AI Assistant & Table Customization)

- 後端 Edge Function 擴充 (`supabase/functions/notify-dispatcher/aiService.ts`, `index.ts`)：
  - 新增 `ai_evaluate_applicants` 與 `ai_translate_event` 兩大幹部調度動作。
  - 實作雙重去識別化機制 (`sanitizeApplicants`)：嚴格過濾白名單以外的所有個人身分識別資訊（PII），絕不將真實姓名、學號、電話、LINE ID 傳入 AI 模型。
  - 實作 `evaluateApplicantsAi`：結合當前活動的路線難度等級、天數與負重評估報名者適格度，產出 1-100 適合度分數與客觀審核理由。
  - 實作 `translateEventAi`：使用 Gemini 模型翻譯活動資訊，保證行程結構（分天、時間箭頭）對齊，並強制總字數不超過 1400 字元。
- 前端 API 與型別擴充 (`src/types/admin.ts`, `src/utils/api.ts`)：
  - 新增 `ApplicantEvaluation`, `ApplicantEvaluationResult`, `EventTranslationInput`, `EventTranslationResult` 完整型別定義。
  - 封裝 `evaluateApplicantsViaAi`：在瀏覽器端先執行第一道 PII 徹底剝除，並採用每 25 人自動批次並行處理，防止大型名冊遭遇逾時或 Token 限制。
  - 封裝 `translateEventViaAi`：呼叫 Edge Function 取得英文化活動內容。
- 活動管理雙語翻譯介面 (`src/pages/web-admin/WebAdminEvents.tsx`, `src/components/admin/AdminEventForm.tsx`)：
  - 表單新增「AI 一鍵雙語翻譯」按鈕與旋轉載入指示器。
  - 提供「一鍵還原」功能，保障幹部在誤觸或需取消翻譯時能安全復原原始編輯內容。
  - 介面清楚標示「翻譯總字數上限 1400 字元」。
- 名單管理表格進階功能 (`src/pages/web-admin/WebAdminRoster.tsx`)：
  - 雙向（縱向直欄與橫向列）6 色選色系統（灰/藍/綠/黃/橘/紫）：在欄位標頭與序號格點擊純色圓圈即可展開選色浮動選單，點選灰色或重設即還原預設色。
  - 儲存格色彩支援直欄微底色與橫列邊條自然疊加，層次分明。
  - 新增 `ai_score`（AI 適合度）與 `ai_reasoning`（AI 評估理由）表格直欄，支援理由點擊展開檢視。
  - 工具列新增「AI 體能評估排序」觸發按鈕與「依 AI 分數排序」切換按鈕，評估結果支援 `localStorage` 本地持久化快取。
  - 原地直接編輯：幹部備註支援失焦（onBlur）與按下 Enter 鍵自動靜默儲存；審核狀態與通知狀態下拉選單原地即時更新。
- 自動化單元測試套件：
  - 新增 `test/142_admin_ai_assistant.test.mjs`（後端 Edge Function AI 邏輯與 PII 白名單驗證）。
  - 新增 `test/143_admin_ai_frontend_api.test.mjs`（前端 API 呼叫、PII 剝除與分批邏輯驗證）。
  - 新增 `test/144_admin_event_translation_ui.test.mjs`（活動雙語翻譯與一鍵還原前端介面驗證）。
  - 新增 `test/145_admin_roster_table_features.test.mjs`（名單表格雙向選色、AI 排序與原地編輯驗證）。

## [0.1.324] - 2026-11-03

### Bug 修正：修復 signup_rpc 報名活動時 fee 欄位不存在錯誤 (Fix Missing Fee Column in signup_rpc)

- 資料庫預存程序修復 (`supabase/migrations/20261103_fix_signup_rpc_remove_fee_column.sql`)：
  - 移除 `signup_rpc` 中對 `event_signups` 資料表不存在之 `fee` 欄位的錯誤 `INSERT` 操作（活動費用本質由 `events` 表維護）。
  - 補全 `event_signups` 名冊紀錄中的重要欄位寫入：`name`（社員姓名）、`line_id`（聯絡 LINE ID）、`notification_status`（'未通知'）、`is_official_member_snapshot`（社員優惠快照）。
  - 修正回傳結構為 `'status', 'ok'`，並補齊 `spreadsheet_id`、`fee` 與 `is_official_member`，恢復 LINE Bot 報名後的即時通知與 Google 試算表非同步名冊追加。
  - 保留完整的 caller 鑑權防護，徹底排除 `column "fee" of relation "event_signups" does not exist` 錯誤。
- 自動化測試套件：
  - 新增 `test/141_fix_signup_rpc_remove_fee.test.mjs`，驗證 `signup_rpc` 排除 `event_signups.fee` 寫入，且符合 LINE Webhook 回傳規範。

## [0.1.323] - 2026-11-02

### Bug 修正：修復 GAS 轉發鑑權遺失與試算表建立 401 錯誤 (Fix GAS Worker Secret Forwarding)

- Edge Function 調度器修正 (`supabase/functions/notify-dispatcher/index.ts`)：
  - 於 `handleCreateEventSheetDispatcher` 與 `handleSyncEventSheetDispatcher` 的 POST 本文 (`payload`) 中注入 `worker_secret` 與 `x-worker-secret`。
  - 徹底解決 Google Apps Script Web App 無法接收自訂 HTTP Request Headers (`e.headers` 不存在) 及跨網域 302 重導向剝除 Header，導致 GAS 判讀金鑰為空並回傳 `401 Unauthorized: Invalid or missing x-worker-secret` 的問題。
  - 同步修復 `send_user_email` 轉發請求之本文密鑰帶入。
- LINE Webhook 與管理推播共用模組強化：
  - `supabase/functions/_shared/pushAdminMessage.ts`：於 `send_admin_email` 與 `send_user_email` 的 POST 本文中補上 `worker_secret`。
  - `supabase/functions/line-webhook/geminiService.ts`：針對 GET 請求知識庫讀取，於 URL Query 參數補上 `&x-worker-secret=` 備援。
  - `supabase/functions/line-webhook/index.ts`：於 `append_event_sheet` POST 本文中補上 `worker_secret`。
- 單元測試套件更新：
  - 更新 `test/138_cadre_sheet_dispatcher.test.mjs`，新增驗證轉發 Payload 必須攜帶 `worker_secret` 欄位。

## [0.1.322] - 2026-10-24

### 安全性修復：前端與開發依賴套件弱點修補 (Dependency Security Hardening)

- 直接依賴版本升級 (`package.json`)：
  - `react-router-dom` 升級至 `^7.18.2`：徹底修復 React Router 在 RSC 模式下的 CSRF 繞過弱點 (GHSA-qwww-vcr4-c8h2)。
  - `vite` 升級至 `^8.1.6`：修復 Windows launch-editor 路徑檢查與伺服器中間件安全性弱點 (GHSA-587h-7wmj-h5pm 等)。
- 深層相依版本覆寫 (`pnpm.overrides`)：
  - 強制覆寫 `brace-expansion` 至 `>=5.0.12`：防止 ESLint minimatch 括號展開引發之 OOM/DoS (GHSA-mh99-v99m-4gvg, GHSA-rgw5-rvv9-x895, GHSA-qhr7-859c-m2p7, GHSA-6j4f-fj2g-mc7p, GHSA-q2hr-2g5m-vwhr)。
  - 強制覆寫 `axios` 至 `>=1.20.0` 及 `follow-redirects` 至 `>=1.16.1`：修補 `@line/liff` 子依賴的 ReDoS、Prototype Pollution、Header 注入與 HTTP/2 異常。
  - 強制覆寫 `nanoid` (`>=3.3.18`)、`postcss` (`>=8.5.23`)、`source-map-js` (`>=1.2.2`)、`browserslist` (`>=4.28.7`)、`baseline-browser-mapping` (`>=2.11.0`)、`zod` (`>=4.6.6`)，消除建置與語法檢查工具鏈之各項記憶體流失與路徑處理漏洞。

## [0.1.321] - 2026-10-23

### 功能強化：幹部試算表安全轉發調度器 (Solution A: Cadre Spreadsheet Dispatcher)

- Edge Function notify-dispatcher 實作幹部試算表轉發端點 (`supabase/functions/notify-dispatcher/index.ts`)：
  - 新增 `create_event_sheet` 轉發處理函式：透過 `isUserOfficer(verifiedUserId)` 驗證幹部身分，安全注入 `GAS_WORKER_SECRET` 向 GAS Worker 請求建立獨立活動試算表與資料夾，並回傳試算表與資料夾網址。
  - 新增 `sync_event_sheet_signups` 轉發處理函式：嚴格校驗幹部權限，轉發名冊資料至 GAS Worker 進行全量原位同步。
  - 徹底解決前端瀏覽器無法持有 `GAS_WORKER_SECRET` 導致手動同步遭遇 401 阻斷的問題，達成「前端零機密、後端安全轉發、試算表 100% 正常寫入」。
- 前端共用通訊模組擴充 (`src/utils/api.ts`)：
  - 封裝通用泛型函式 `callDispatcherAction<T>`，自動附加 Custom JWT、LINE ID Token，並回傳結構化之業務資料物件 (`data`)。
- 幹部管理頁面無縫接入 Dispatcher 轉發 (`src/pages/web-admin/WebAdminRoster.tsx`, `src/pages/AdminEvents.tsx`)：
  - 電腦版名冊工作站（`WebAdminRoster.tsx`）：建立試算表與全量名冊同步全面改由 `callDispatcherAction` 觸發，保留 Supabase 輪詢自癒機制。
  - 手機版活動中心（`AdminEvents.tsx`）：一鍵建立活動試算表優先採用 `callDispatcherAction`，維持相容備援機制。
- 自動化測試套件：
  - 新增 `test/138_cadre_sheet_dispatcher.test.mjs` (驗證 notify-dispatcher 之試算表建立與同步轉發端點及幹部鑑權)。
  - 新增 `test/139_call_dispatcher_action.test.mjs` (驗證前端通訊模組 callDispatcherAction 封裝與 data 泛型欄位)。
  - 新增 `test/140_cadre_sheet_frontend_integration.test.mjs` (驗證 WebAdminRoster 與 AdminEvents 接入 Dispatcher)。

## [0.1.320] - 2026-10-23

### 安全性修復：十項安全漏洞加固 (Security Audit 10 Vulnerabilities Remediation)

- Google Apps Script Thin Worker 鑑權加固與防機密洩漏 (`src/gas_worker.js`)：
  - 徹底移除 `_handleCreateEventSheet` 建立活動專屬試算表時向 `_CONFIG` 工作表明文寫入 `SUPABASE_SERVICE_ROLE_KEY` 之重大機密外洩缺陷。
  - 移除新建立活動試算表與資料夾預設設定為 `DriveApp.Access.ANYONE_WITH_LINK` 之公開存取權限。
  - 將試算表建立（`create_event_sheet`）、報名名冊個資同步（`sync_event_sheet_signups` / `sync_event_roster`）以及 Drive 檔案刪除（`delete_drive_file` / `delete_drive_files`）在 `doGet` 與 `doPost` 中全面移入 `_verifyWorkerSecret` 檢驗之後，僅保留公開相片上傳。
- Supabase PL/pgSQL RPC 鑑權與 IDOR 身分防偽造加固 (`supabase/migrations/20261023_security_remediation_p3.sql`)：
  - `save_member_profile`：強制驗證 caller 權杖身分（`auth.jwt() ->> 'sub'`）必須匹配目標 `p_line_user_id` 或具備幹部權限，杜絕任意匿名與跨使用者個資覆寫。
  - `cancel_event_signup_rpc` 與 `cancel_equipment_loan_rpc`：移除 `v_jwt_sub IS NOT NULL` 旁路條件，強制拒絕匿名未鑑權呼叫，徹底阻斷未授權取消他人活動報名與裝備預約。
  - `signup_rpc` 與 `save_reflection_rpc`：加入 caller 身分檢驗，防止未鑑權或偽造他人身分發布心得與報名活動。
- Admin Portal 寬鬆 RLS 策略清除 (`supabase/admin_portal_rpc.sql`, `supabase/migrations/20261023_security_remediation_p3.sql`)：
  - 徹底移除 `admin_portal_rpc.sql` 中 11 條歷史遺留之 `Allow anon read/update/insert` 策略建立語句。
  - 於 Migration 腳本中加入對應 `DROP POLICY IF EXISTS` 指令，確保生產資料庫中若有殘存寬鬆策略一併清除，全面回歸 `desktop_admin_security.sql` 之嚴密 RLS 政策。
- Edge Function notify-dispatcher 身分鑑權防偽造 (`supabase/functions/notify-dispatcher/index.ts`)：
  - 加固 `isPgCron` 判斷式，強制比對 `serviceRoleKey`，杜絕任意 Bearer Token 藉由 `source: "pg_cron"` 偽造取得 `SYSTEM_CRON` 權限。
  - `handleSendEventNotifications` 強制優先採用 `verifiedUserId` 進行幹部權限檢查，杜絕 client payload 偽造 `userId` 觸發全體活動推播。
- Vercel HTTP 安全標頭加固 (`vercel.json`)：
  - 全站標頭補齊 `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`，強制全站 HTTPS 傳輸。
- 自動化測試套件：
  - 新增 `test/133_gas_worker_security_hardening.test.mjs` (GAS Worker 鑑權與機密防洩漏驗證)。
  - 新增 `test/134_supabase_rpc_security_guards.test.mjs` (Supabase RPC 鑑權與 IDOR 守衛驗證)。
  - 新增 `test/135_admin_portal_rls_hardening.test.mjs` (Admin Portal 寬鬆 RLS 清除驗證)。
  - 新增 `test/136_notify_dispatcher_auth_hardening.test.mjs` (notify-dispatcher 鑑權防偽造驗證)。
  - 新增 `test/137_vercel_security_headers.test.mjs` (Vercel HSTS 安全標頭驗證)。

## [0.1.319] - 2026-10-21

### 修復：Google 試算表與系統繳費狀態 Unpaid 優先權與子字串誤判 (Fix Payment Status Unpaid Precedence and Substring Collision)

- GAS 背景同步 Worker 繳費狀態正規化優先權修復 (`src/gas_worker.js`)：
  - 於 `_normalizePaymentStatus` 函式中將「未繳」與「unpaid」比對順序置於「已繳」與「paid」之前。
  - 徹底解決英文 `unpaid` 結尾包含 `paid` 子字串造成 `str.toLowerCase().indexOf('paid') > -1` 恆真，導致 Supabase 中「未繳費 Unpaid」被誤判並寫入試算表為「已繳費 Paid」的嚴重邏輯錯誤。
- 電腦版後台名冊工作站繳費徽章判定修復 (`src/pages/web-admin/WebAdminRoster.tsx`)：
  - 修正 `isPaid` 邏輯，明確排除 `未繳` 與 `Unpaid`，避免徽章被賦予成功綠色樣式。
- 社員個人儀表板狀態函式修復 (`src/pages/Dashboard.tsx`)：
  - `getPayStatusText` 優先判定未繳費狀態；於取消活動推播判定 `isPaid` 與裝備繳費文字顏色時精準排除未繳費。
- 全域狀態正規化防禦升級 (`src/utils/statusUtils.ts`)：
  - `normalizeActivityStatus` 判定 `Paid` 時強制排除未繳費狀態。
- 資料庫 RPC 與轉型函式 Migration 腳本 (`supabase/migrations/20261021_fix_payment_status_unpaid_precedence.sql`)：
  - 提供 `text_to_payment_status_enum` 與 `get_admin_event_signups_rpc` 修復 Migration，保證資料庫端 `CASE` 判斷未繳費優先。
- 自動化測試套件：
  - 新增 `test/132_fix_payment_status_unpaid_precedence.test.mjs`，驗證各類文字輸入與空值狀態在正規化時的精準判定與零 Emoji 規範。

## [0.1.308] - 2026-10-18

### 修復：電腦版財務管理修改活動報名紀錄 RLS 阻斷與幹部身分 JWT 同步 (Fix Web Admin Finance RLS Rejection and JWT Sync)

- 幹部身分 JWT 權杖注入與全域同步 (`src/utils/supabaseClient.ts`, `src/utils/webAuth.ts`, `src/pages/web-admin/WebAdminLayout.tsx`)：
  - 修復 `getSupabaseAuthToken()` 僅讀取 `sessionStorage.club_user_jwt` 之缺失，擴充回退讀取 `sessionStorage.web_admin_session` 之 `session.jwt`，確保全域 Supabase Client 於電腦版後台正確攜帶 `Authorization: Bearer <jwt>`。
  - 於 `webAuth.ts` 之 `exchangeLineCodeForSession` 成功取得幹部憑證後，主動呼叫 `setSupabaseAuthToken(session.jwt)`；於 `webLogout` 登出時同步清空權杖。
  - 於 `WebAdminLayout.tsx` 幹部版面載入檢驗完成時，同步確認呼叫 `setSupabaseAuthToken(currentSession.jwt)`，避免重新整理後全域 Client 遺失認證標頭。
- 財務款項核銷與活動報名更新直通鑑權 Client (`src/pages/web-admin/WebAdminFinance.tsx`, `src/utils/supabaseClient.ts`)：
  - 於 `updatePaymentAndLinkedStatusInSupabase` 函式介面擴充可選之 `client?: SupabaseClient` 參數，優先使用具備幹部憑證之 Client 執行 RPC 與資料庫操作。
  - 將 `WebAdminFinance.tsx` 中單筆核銷 (`handleVerifyItem`)、批次核銷 (`handleBatchVerify`)、批次推播通知 (`handleBatchNotify`) 以及右側編輯抽屜儲存 (`handleSaveDrawer`) 全數注入具備幹部 JWT 簽章之 `client`。
  - 擴充 `event_signups` 表直接更新邏輯支援備註欄位 (`notes: params.notes`)，並於 RPC 調用異常時精準印出具體錯誤碼與錯誤訊息。
- 徹底消除 `[更新 event_signups 失敗]: 資料庫未變更任何資料列 (可能缺少 RLS 寫入權限或該活動報名紀錄不存在)` 錯誤，確保幹部在電腦版後台順利維護活動繳費與核銷狀態。

## [0.1.307] - 2026-10-18

### 修復：幹部群組活動名冊按鈕跳轉異常與自動彈出名冊視窗 (Fix Cadre Roster Button Link and Auto-open Roster Modal)

- 幹部專屬 LIFF 路由校正 (`supabase/functions/notify-dispatcher/index.ts`, `supabase/functions/line-webhook/flexTemplates.ts`, `supabase/functions/_shared/messages.ts`)：
  - 將正取取消通知卡片上的「查看活動名冊」按鈕網址由個人主頁 LIFF ID (`-jvj3ydDT`) 改為幹部專屬獨立 LIFF ID (`-DSYjXqNK`)，並將目標路徑指向 `/admin/events?eventId=${params.eventId}`。
  - 一併修正 `notify-dispatcher` 中裝備審核 (`loanAdminUrl`, `adminLoansUrl`)、財務核銷 (`adminFinanceUrl`) 與新幹部意願登記 (`adminMembersUrl`) 之推播連結，全面切換至幹部專屬 LIFF ID (`-DSYjXqNK`)，徹底根絕 LIFF 初始化 ID 不匹配導致誤跳裝備租借頁面（`/borrow`）之問題。
  - 同步校正 `flexTemplates.ts` 與 `messages.ts` 中的幹部系統入口連結。
- 手機版幹部活動中心自動彈出名冊視窗 (`src/pages/AdminEvents.tsx`)：
  - 導入 `useSearchParams` 提取網址中傳入之 `eventId` 查詢參數。
  - 於活動清單載入完成後，自動比對該活動並調用 `handleOpenSignupsModal` 彈出「報名社員審核名冊 Modal」，預設呈現全體報名社員名單。
  - 搭配 `hasAutoOpenedRef` 機制確保進入頁面時僅自動開啟一次，且關閉名冊視窗後保留網址參數，使幹部重新整理頁面時仍可重新彈出該活動名冊。

## [0.1.302] - 2026-10-13

### 新增：報名名冊表格擴充國籍、身分證字號/護照號碼與取消原因 (Expand Roster Table with Nationality, ID/Passport, and Cancel Reason)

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

## [0.1.301] - 2026-10-13

### 新增：補齊裝備租借確認訊息、備取確認活動名稱與租借狀態更新中英兩版通知 (Complete Bilingual Member Notifications)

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

## [0.1.300] - 2026-10-13

### 新增：社員個人繳費核銷通知 LINE Flex 卡片補齊中英兩版 (Bilingual Payment Verification Personal Flex Card)

- 後端推播升級 (supabase/functions/notify-dispatcher/index.ts)：
  - `handleNotifyPaymentConfirmed` 依據社員偏好語系 (`isEn`) 將語系旗標傳入 `buildPaymentVerifiedPersonalFlex`，並同步切換推播替代文字 (`altPersonalText`：`Payment Confirmed: ...` / `繳費核銷完成: ...`) 與預設名稱、項目文字。
  - `buildPaymentVerifiedPersonalFlex` 完整支援中英兩版（英文版顯示 `Payment Confirmed` 標題、英文副標題、`Member:` / `Payment ID:` / `Amount:` / `Items:` / `Status:` 欄位標籤與英文底部說明；中文版顯示繁體中文標題、副標題、欄位標籤與底部說明）。
- 自動化測試：
  - 擴充 `test/115_payment_flex_and_officer_avatar_fix.test.mjs` 驗證 `buildPaymentVerifiedPersonalFlex` 與 `handleNotifyPaymentConfirmed` 之中英雙版本切換邏輯。

## [0.1.299] - 2026-10-12

### 修復：電腦版幹部後台 LINE 帳號登入按鈕失效與錯誤透明化 (Fix Web Admin LINE Login Button & Error Display)

- 根本原因：
  - 生產環境 (Vercel) 未注入 `VITE_LINE_CHANNEL_ID` 建置環境變數，導致 `src/utils/webAuth.ts` 的 `initiateLineLogin` 取得 `undefined` 並拋出 `[系統配置錯誤]: 缺少 VITE_LINE_CHANNEL_ID 環境變數`。
  - `src/pages/web-admin/WebAdminLogin.tsx` 點擊按鈕時未捕捉例外並顯示於畫面上，造成點擊「使用 LINE 帳號登入」無反應。
- 前端修復 (src/utils/webAuth.ts, src/pages/web-admin/WebAdminLogin.tsx)：
  - `src/utils/webAuth.ts` 新增 `resolveLineChannelId`，優先讀取 `VITE_LINE_CHANNEL_ID` 環境變數，若建置環境未注入則自動自 `LIFF_URLS.ADMIN_EVENTS` 解析公開之 LINE Login Channel ID，並於 `handleLineCallback` 換票時同步帶入 `clientId`。
  - `src/pages/web-admin/WebAdminLogin.tsx` 新增 `handleLoginClick` 與 `loginError` 錯誤橫幅狀態，當登入啟動發生例外時直接於畫面印出完整錯誤原因。
- 自動化測試：
  - 擴充 `test/115_payment_flex_and_officer_avatar_fix.test.mjs` 驗證 `resolveLineChannelId` 與 `WebAdminLogin.tsx` 錯誤橫幅機制。

## [0.1.298] - 2026-10-12

### 新增與修復：繳費申報個人訊息 Flex 卡片化、幹部群組推播多軌鑑權修復與幹部真實 LINE 頭貼同步

- 社員繳費申報個人收據升級為 Flex Message 卡片 (src/pages/Payment.tsx)：
  - 將一般有金額之繳費申報完成後的個人 LINE 聊天室憑證訊息（原為純文字 `type: 'text'`）全面升級為 `type: 'flex'` 結構化卡片（`paymentReceiptFlexMessage`，支援中英雙語切換）。
  - 卡片完整呈現申報人姓名、繳費單號、申報金額、匯款帳號末五碼、匯款證明上傳狀態、備註、狀態與申報項目清單；若有上傳匯款證明相片，卡片底部自動附帶「查看匯款證明照片 / View Receipt Proof」按鈕。
- 幹部群組繳費申報推播遺漏修復与多軌身分鑑權升級 (src/utils/api.ts, src/pages/ConfirmPayment.tsx, supabase/functions/_shared/lineClient.ts, supabase/functions/notify-dispatcher/index.ts)：
  - 根本原因：LIFF 環境中當 `liff.getIDToken()` 回傳 `null` 或過期時，舊版 `notifyDispatcher` 未傳遞 `liff.getAccessToken()` 與 `getSupabaseAuthToken()`，且後端 `notify-dispatcher` 僅支援 `verifyLineIdToken` 單一驗證，導致回傳 `401 Unauthorized` 而未能推播至幹部群組。
  - 前端 `src/utils/api.ts`：新增 `getAccessToken` 與 `getCustomJwt`，呼叫 `notifyDispatcher` 時同時附帶 `idToken`、`accessToken` 與 `customJwt`；`ConfirmPayment.tsx` 單鍵核銷時同步附帶 `verifyToken`。
  - 後端 `lineClient.ts` 與 `notify-dispatcher/index.ts`：實作四軌身分驗證機制（1. Supabase Custom JWT 驗證、2. LINE ID Token 驗證、3. LINE Access Token Profile API 驗證、4. 繳費申報/核銷之 `payments.verify_token` 資料庫比對驗證）。
  - 重新部署 `notify-dispatcher` Edge Function 至雲端，並為 `PAY_20261012_9280` (`Anatolii Tverdovskyi`) 成功補發幹部群組繳費申報卡片通知。
- 「幹部是誰」卡片頭貼改為幹部本人真實 LINE 帳號頭貼 (supabase/functions/_shared/lineClient.ts, supabase/functions/line-webhook/index.ts, supabase/member_officer_sync.sql)：
  - 根本原因：`officers` 表中部分幹部之 `photo_url` 仍保留舊試算表預設圖片 (`ysnp.gov.tw`) 或為 `null`，且 `line-webhook` 的 `sendOfficerMenu` 未即時向 LINE Messaging API 抓取幹部本人 LINE 帳號頭貼。
  - 後端 `lineClient.ts` 新增 `getLineUserProfile(userId)` 查詢 LINE Profile API；`line-webhook/index.ts` 之 `sendOfficerMenu` 優先取用幹部即時 LINE `pictureUrl` 與 `members.avatar_url`，排除舊預設圖片並自動回寫同步至資料庫。
  - 已將全體 6 位幹部之真實 LINE 頭貼網址同步更新至 `officers.photo_url` 與 `members.avatar_url`，並重新部署 `line-webhook` Edge Function。
- 自動化測試套件：
  - 新增 `test/115_payment_flex_and_officer_avatar_fix.test.mjs`，全數通過測試與 `tsc -b && vite build` 驗證。

## [0.1.297] - 2026-10-11

### 錯誤修復與雲端部署：LIFF 雙軌鑑權、CSP 白名單擴充與競態條件排除 (Fix LIFF Dual Auth, CSP Connect-Src & Race Condition)

- 根本原因分析：
  - `vercel.json` 標頭中的 `Content-Security-Policy` 限制 `connect-src` 僅允許 `api.line.me`，封鎖了 LINE LIFF 內部連線必備的 `access.line.me`、`*.line.me` 以及 Google Apps Script 網域，導致 WebKit 與瀏覽器阻斷 LIFF 初始化與鑑權網路請求。
  - LINE LIFF 在未啟用 `openid` scope 或歷史授權狀態下，`liff.getIDToken()` 會回傳 `null`。舊版 `line-auth` 與 `App.tsx` 僅接受 `idToken`，導致完全略過 Custom JWT 簽發流程。
  - `ProfileCheck` 與 `Dashboard.tsx` 於組件掛載時未等待 `jwtReady` 旗標，產生競態條件，在 JWT 尚未注入前即向 Supabase 發起 RPC 查詢，被後端資料庫拒絕並回傳缺少身分憑證或空值，導致資料顯示空白或誤判未註冊。
- 後端修復與雲端部署 (supabase/functions/line-auth)：
  - `line-auth` 升級為雙軌驗證機制：優先驗證 `idToken`；若 `idToken` 不存在或驗證失敗，自動採用 `accessToken` 向 LINE 官方 Profile API 驗證使用者身分並回傳使用者資料，確保 100% 簽發 Supabase Custom JWT。
  - 成功重新部署 `line-auth` 至 Supabase 雲端專案 (`bvyyuobmizfrosbgcqbu`)。
- 前端加固與安全性防護：
  - `vercel.json`：擴充 CSP `connect-src` 與 `script-src`，納入 `https://*.line.me`、`https://*.line-apps.com`、`https://*.line-scdn.net`、`https://script.google.com`、`https://script.googleusercontent.com`。
  - `src/App.tsx`：呼叫 `line-auth` 時同時帶入 `idToken` 與 `accessToken` (`liff.getAccessToken()`)；`ProfileCheck` 接收並監聽 `jwtReady` 旗標，於 JWT 就緒前維持載入狀態；所有受保護路由與 `Dashboard` 皆綁定 `jwtReady={liffInit.jwtReady}`。
  - `src/pages/Dashboard.tsx`：接收 `jwtReady` 屬性，等待 JWT 就緒後才執行 `fetchDashboardFromSupabase`，徹底排除匿名查詢報錯問題。
- 自動化測試套件：
  - 新增 `test/114_liff_dual_auth_and_csp.test.mjs`，全數通過 CSP 規則、雙軌鑑權支援與競態條件防禦檢驗。

## [0.1.296] - 2026-10-11

### 錯誤修復與雲端部署：CORS 來源白名單修復與鑑權錯誤透明化 (Fix CORS Allowed Origins & Auth Error Transparency)

- 根本原因：
  - 專案生產環境網域 `https://equipments-seven.vercel.app` 未列於 `line-auth` 與 `notify-dispatcher` Edge Functions 之預設 CORS 白名單，導致 LINE WebKit 瀏覽器阻斷 Preflight OPTIONS 請求，前端無法向 `line-auth` 交換 Custom JWT。
  - 缺少有效 JWT 時，後端 `get_member_profile` 回傳 `NULL`、`get_my_dashboard` 回傳 `Unauthorized`，造成資料填寫頁空白、個人主頁報錯「找不到社員個人資料，請先前往註冊」。
  - 錯誤處理未落實透明化規範，前端吞沒或退回空泛錯誤字串。
- 後端修復與雲端部署 (supabase/functions/line-auth 與 notify-dispatcher)：
  - `line-auth` 與 `notify-dispatcher` 新增 `https://equipments-seven.vercel.app` 至預設白名單，並加入 `isOriginAllowed` 支援 `*.vercel.app` 預覽網址。
  - 成功透過 `npx supabase functions deploy` 重新部署至雲端 (v23 與 v21)，實機測試 OPTIONS 跨來源標頭已正確回傳 `access-control-allow-origin: https://equipments-seven.vercel.app`。
- 前端加固 (src/App.tsx, src/utils/supabaseClient.ts, src/pages/Dashboard.tsx, src/pages/Register.tsx)：
  - `App.tsx`：`line-auth` 交換失敗時如實記錄 HTTP 狀態碼與具體錯誤訊息至 `setLastSupabaseError`。
  - `supabaseClient.ts`：`fetchDashboardFromSupabase` 檢查 RPC 業務錯誤 (`data.status === 'error'`) 並記錄 `lastSupabaseError`；`fetchMemberProfileFromSupabase` 檢查 `data.error` 並如實記錄。
  - `Dashboard.tsx`：嚴格遵循錯誤透明化規範，直接顯示具體錯誤原因 (`getLastSupabaseError()`)。
  - `Register.tsx`：讀取社員個人資料未取得紀錄時輸出完整診斷訊息。

## [0.1.295] - 2026-10-11

### 錯誤修復：TypeScript 建置型別錯誤修復 (Fix LiffInitState jwtReady TS Errors)

- 根本原因：0.1.294 於 App.tsx 引入 `jwtReady` 旗標以解決 JWT Race Condition，但 `AppContent` 元件之 props 型別宣告未同步加入 `jwtReady: boolean`，且三處 `setLiffInit` 呼叫點缺少該屬性，導致 Vercel build 階段 TypeScript 編譯報錯 (TS2339 與 TS2345)。
- 前端修復 (src/App.tsx)：
  - 宣告統一介面 `interface LiffInitState`，明確包含 `jwtReady: boolean`。
  - 將 `AppContent` 傳入型別與 `useState` 初始化宣告全面對齊 `LiffInitState`。
  - 補齊免登入直通路徑 (`/confirm-payment`, `/admin-web`)、外部瀏覽器阻擋頁面、以及例外捕獲 fallback 中的 `setLiffInit` 呼叫之 `jwtReady` 屬性。

## [0.1.294] - 2026-10-11

### 錯誤修復：資料填寫頁空白問題 (JWT Race Condition Fix)

- 根本原因：phase2 安全加固後，`get_member_profile` RPC 在無 JWT 時回傳 `{error: 'Unauthorized'}` 物件而非 `NULL`，導致前端初始化時因 `line-auth` JWT 交換尚未完成即發起 RPC 呼叫，資料填寫頁看不到任何已儲存的個人資料。
- 後端修復 (supabase/migrations/20261011_fix_get_member_profile_null_on_no_jwt.sql)：
  - `get_member_profile` 在 JWT 缺失時改回傳 `NULL`（而非 error object），讓前端得以重試而非永久放棄。
  - IDOR/BOLA 守衛保留：持有 JWT 但試圖讀取他人資料仍回傳 `Forbidden` 錯誤。
  - 匿名安全性由既有的 `REVOKE anon EXECUTE` 在 PostgREST 呼叫層把關，函式本身無需額外防禦。
- 前端修復 (src/App.tsx + src/pages/Register.tsx)：
  - `App.tsx`：`liffInit` state 新增 `jwtReady: boolean` 旗標；JWT 交換完成（成功或失敗）後統一在 `finally` 區塊設為 `true`，確保 Register 得知 JWT 已就緒。
  - `Register.tsx`：接收 `jwtReady` prop，`useEffect` 依賴陣列加入 `jwtReady`，在 JWT 尚未就緒時提前返回，等旗標為 `true` 後才發起 `fetchMemberProfileFromSupabase`。

## [0.1.293] - 2026-10-11


### 安全性修復與雲端部署 (Custom JWT Integration & Cloud Deployment)
- 前端 LIFF 整合 Custom JWT 身分鑑權機制 (C-2)：
  - src/utils/supabaseClient.ts: 新增 setSupabaseAuthToken 與 getSupabaseAuthToken 介面，於 createClient 之 global.fetch 請求攔截器自動動態附加 Authorization: Bearer <token> Header。
  - src/App.tsx: 在 liff.isLoggedIn() 登入初始化成功後，自動提取 liff.getIDToken() 並向 line-auth Edge Function 交換具備 sub: line_user_id 宣告之 Custom JWT，杜絕資料庫 PostgREST RPC 匿名回退 IDOR 越權風險。
- 雲端 Supabase 專案 (bvyyuobmizfrosbgcqbu) 正式部署：
  - 資料庫遷移套用：成功透過 apply_migration 套用 20261011_phase2_security_remediation.sql，強制 C-1 (撤銷 anon 權限)、C-2 (JWT sub 強制校驗)、C-3 (後端重新計算活動費用)、H-1 (SET search_path = public)、H-2 (取消 RPC 宣告驗證)、L-4 (撤銷 anon 管理權限)。
  - Edge Functions 正式版部署：
    - line-auth: 升級至 v22 (ACTIVE)，支援前端動態傳入 LIFF Channel ID 與自適應 CORS 嚴格白名單。
    - line-webhook: 升級至 v24 (ACTIVE)，具備 Fail-Closed 密鑰防禦與 timingSafeEqual 恆常時間簽章驗證。
    - notify-dispatcher: 升級至 v20 (ACTIVE)，具備嚴格 CORS 白名單與 IP Rate Limiting 頻率保護。
- 能力網址 (Capability URL) 架構確認：
  - 維持現有 Google Drive 架構，現有與歷史繳費證明、體檢證明不受任何破壞，具備非推測性隨機 Token，社員與幹部皆能透過身分鑑權正常預覽與存取。
- 自動化測試與建置：
  - test/113_comprehensive_security_remediation.test.mjs 包含前端 JWT 注入等 12 項安全性測試全數通過。
  - pnpm build 打包順利完成 (0 錯誤)。

## [0.1.292] - 2026-10-11

### 安全性修復與加固 (Phase 2 Remediation)
- 簽章驗證改採恆常時間演算法 (M-1)：
  - supabase/functions/_shared/lineClient.ts 實作 timingSafeEqual 函式比對 HMAC-SHA256 簽章，防止微秒級時間差側信道外洩攻擊。
- Webhook 密鑰缺失防禦轉向 Fail-Closed (H-4)：
  - supabase/functions/line-webhook/index.ts 於缺少 Channel Secret 密鑰時立即回傳 500 拒絕處理，徹底移除 Fail-Open 略過簽章校驗邏輯。
- CORS 跨來源白名單收緊 (M-2)：
  - supabase/functions/line-auth/index.ts 與 notify-dispatcher/index.ts 導入預設官方白名單（Vercel 網域與本機開發環境），徹底移除任意 Origin 動態反射弱點。
- 推播介面實作速率限制 (M-3)：
  - supabase/functions/notify-dispatcher/index.ts 實作記憶體 IP 速率限制 (Rate Limiting)，超額請求立即回傳 429 Too Many Requests，保護 LINE 訊息額度。
- GAS 入口簽章檢驗與敏感 Helper 防護 (C-4)：
  - src/gas.js doPost 支援 X-Line-Signature 簽章校驗；_handleDriveDeleteHelper 檔案刪除加入 SECURITY_GUARD 與幹部授權防護。
- 資料庫加固 Migration 腳本 (C-1, C-2, C-3, H-1, H-2, L-4)：
  - 建立 supabase/migrations/20261011_phase2_security_remediation.sql：
    - C-1: 撤銷 sync_officer_cache_rpc 對 anon 之執行權限，並配置幹部或 service_role 特權守衛。
    - C-2: get_member_profile 與 get_my_dashboard 強制驗證 JWT sub 宣告，杜絕匿名回退 IDOR 越權。
    - C-3: submit_payment_rpc 由資料庫端依照 events.fee 重新計算應繳金額，禁止信任前端 0 元自動核銷。
    - H-1: submit_equipment_loan_rpc 與 cancel_* 特權 RPC 全面補齊 SET search_path = public。
    - H-2: cancel_equipment_loan_rpc 與 cancel_event_signup_rpc 強制比對 JWT sub 宣告，防範越權取消。
    - L-4: 撤銷 save_admin_event_rpc, get_admin_event_signups_rpc 對 anon 之執行權限。
- 業務需求評估確認（維持現狀）：
  - H-3: 維持 Google Drive 現有機制，不遷移至 Supabase Storage，以無序 Capability File ID 與資料庫 RLS 保護隱私。
  - L-1: 裝備借用 0 元出隊免租金審核維持現狀，保留填寫便利性。
  - L-2: 幹部群組繳費通知之單鍵核銷按鈕維持現狀，保障審核體驗。
  - L-3: Webhook 原始文字日誌維持現狀，利於 AI 客服故障排查。
- 自動化測試套件：
  - 新增 test/113_comprehensive_security_remediation.test.mjs 包含 11 項核心漏洞檢驗（全部 100% 通過）。
  - 全量回歸測試：62 項測試全數通過（0 failed）。

## [0.1.291] - 2026-10-11

### 安全性修復與加固
- 機密脫敏防護 (C-1, C-2)：
  - 清理 .env.example，移除真實 Supabase 金鑰與 SUPABASE_SERVICE_ROLE_KEY，替換為安全佔位符。
- 身分驗證強制執行 (C-3)：
  - notify-dispatcher Edge Function 移除可選之 ENFORCE_ID_TOKEN 開關，改為預設強制校驗 ID Token，無 Token 直接回傳 401 Unauthorized。
- 資料庫 RPC 權限收緊與防偽冒 (C-4, H-7, H-9)：
  - 重構 is_officer 鑑權邏輯，未攜帶有效 JWT 宣告時直接拒絕，徹底根絕匿名傳入他人幹部 ID 查表偽冒之重大漏洞。
  - 撤銷所有幹部管理與敏感 RPC 對 anon 角色的 EXECUTE 授權，僅限 authenticated 與 service_role。
- 跨來源資源共享限制 (H-1)：
  - line-auth 與 notify-dispatcher 移除無條件萬用字元 Access-Control-Allow-Origin: *，改為依據 ALLOWED_ORIGINS 與請求來源動態驗證。
- 移除硬編碼 Channel ID 與測試後門 (H-2, L-4)：
  - 移除 Edge Functions 與前端原始碼中 2009217429 之硬編碼 fallback，全面由環境變數讀取。
  - 徹底移除 lineClient.ts 中的 TEST_USER_ID 測試後門繞過邏輯。
- HTTP 安全標頭與點擊劫持防護 (H-3, L-5)：
  - 在 vercel.json 中配置 X-Content-Type-Options: nosniff、Referrer-Policy、Permissions-Policy 以及具備 frame-ancestors 守衛之 Content-Security-Policy。
- 佇列資料庫 RLS 收緊 (H-5)：
  - 收緊 sync_queue RLS 寫入政策，移除 WITH CHECK (true)，僅允許 authenticated 角色或系統觸發器寫入。
- 伺服端渲染 XSS 防禦 (H-8)：
  - gas.backup.js 在將訊息寫入 alertBox innerHTML 前進行完整 HTML 實體跳脫。
- 前端隱私保護與快取管理 (L-1, L-2)：
  - Register.tsx 本地表單草稿自動過濾身分證字號與病史欄位。
  - Borrow.tsx 幹部身分快取導入時效性驗證與自動清理。
- 邊界防禦與 CI/CD 流程 (L-6, L-8, L-9)：
  - line-auth 導入記憶體 IP 速率限制 (Rate Limiting)。
  - update_equipment_images RPC 配置 is_officer 守衛與固定 search_path = public。
  - 新增 .github/workflows/security.yml 自動化安全性審查工作流程。
  - 新增完整資料庫變更腳本 supabase/migrations/20261011_harden_security_and_rls.sql 與回滾腳本。
- 自動化測試套件：
  - 新增 test/112_security_vulnerability_fixes.test.mjs 完整驗證 14 項安全性弱點之修復（29 項測試全數通過）。
- 雲端 Supabase 正式部署上線：
  - PostgreSQL 安全性遷移腳本 (20261011000000_harden_security_and_rls) 成功套用至遠端專案 (bvyyuobmizfrosbgcqbu)。
  - is_officer 鑑權防偽冒函式、update_equipment_images 裝備圖片 RPC 與 9 項幹部管理 RPC 權限正式收緊，撤銷 anon 權限。
  - sync_queue RLS 寫入政策正式套用 authenticated 限制。
  - line-auth Edge Function 升級部署至 version 20 (ACTIVE)。
  - notify-dispatcher Edge Function 升級部署至 version 19 (ACTIVE)。

## [0.1.290] - 2026-10-11

### 新增與變更
- 系統分頁圖示 (Favicon) 與標題全新更換：
  - 將官方登山社標誌 (登山社logo.png) 整合進前端公開資源庫 (public/logo.png 與 public/favicon.png)。
  - 更新 index.html 中的分頁圖示連結 (<link rel="icon" type="image/png" href="/logo.png" /> 與 <link rel="apple-touch-icon" href="/logo.png" />)。
  - 更新預設網頁標題為「國立臺灣科技大學登山社」，並將語言屬性設定為繁體中文 (zh-Hant-TW)。

## [0.1.289] - 2026-10-11

### 新增與變更
- 移除過時通知與純文字破冰：
  - 移除「我已完成個人資料填寫」之文字破冰回覆：因社員填寫個人資料完成時，前端 LIFF 已直接傳送卡片 diff 訊息，後端不再回覆純文字訊息。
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
- 自動化測試套件：
  - 新增 test/111_flex_card_upgrades.test.mjs 完整驗證 9 款 Flex 卡片模板結構與欄位完整性。

## [0.1.288] - 2026-10-11

### 新增與變更
- Supabase Edge Functions 後端全面支援台灣截止時間 (UTC+8) 時分呈現與正式部署：
  - 共用時區工具強化 (supabase/functions/_shared/dateUtils.ts)：
    - 強化 parseTaipeiDate 函式，支援未標示時區之日期時間字串，預設補齊 +08:00 台灣時區。
  - LINE Webhook 活動卡片與逾期訊息升級 (supabase/functions/line-webhook)：
    - flexTemplates.ts：活動清單輪播卡片與活動詳情卡片之報名截止日期格式化為帶有時分的台灣時間 (YYYY/MM/DD HH:mm)。
    - index.ts：活動截止 (status === "closed") 時的文字回覆，將截止時間以台灣時區精確格式化為 YYYY/MM/DD HH:mm。
  - 幹部群組推播通知升級 (supabase/functions/notify-dispatcher/index.ts)：
    - 新活動發布或資訊更新推播至幹部群組時，報名截止時間統一格式化為 YYYY/MM/DD HH:mm 台灣時間。
  - 雲端 Edge Functions 部署：
    - 正式部署 line-webhook (v22) 與 notify-dispatcher (v17) 至 Supabase 正式環境。

## [0.1.287] - 2026-10-10

### 新增與變更
- 報名截止加入時間，以台灣時間 (Asia/Taipei, UTC+8) 為準全面架構升級：
  - 台灣時區工具模組建立 (src/utils/dateUtils.ts)：
    - 新增 parseTaiwanDeadline、formatTaiwanDateTime、buildTaiwanIsoString 與 isTaiwanDeadlinePassed。
  - 幹部端活動表單升級 (AdminEventForm.tsx & WebAdminEvents.tsx)：
    - 報名截止區塊加入「截止時間 (台灣時間) *」輸入框 (type="time")，預設 23:59。
  - 活動卡片與列表展示升級 (AdminEventCard.tsx & WebAdminEvents.tsx & AdminEventsHistory.tsx)：
    - 活動卡片截止時間欄位呈現完整 YYYY/MM/DD HH:mm。
  - Supabase 預存程序 save_admin_event_rpc 強化：
    - deadline 未帶時區偏移時強制附加 +08:00。
  - GAS LINE Bot 後端訊息與逾期判定升級 (src/gas.js)：
    - 新增 _formatEventDateTime 並支援以台灣時區精準判定截止。
  - 多語系字典更新 (src/locales/zh.json & src/locales/en.json)：
    - 補充 deadlineDateLabel 與 deadlineTimeLabel。
