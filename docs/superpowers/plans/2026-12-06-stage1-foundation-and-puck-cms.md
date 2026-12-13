# 臺科大登山社官網重設與後台整合 — 階段一實作計畫

> **執行指引**：依序完成各任務，每項任務皆須通過測試或建置驗證；嚴禁使用任何 Emoji；嚴禁直接操作正式環境資料庫或修改兩專案的 `main` 分支。

**目標：** 完成共用 Supabase 資料表建置、`OfficialLINEAccount` 漸進引入 Tailwind CSS v4（關閉 Preflight）、解除外部瀏覽器封鎖並補齊非 LINE 降級、於電腦版幹部工作站（`web-admin`）內嵌 Puck 所見即所得「官網管理」模組，並先盤點 `official_website` 原有頁面與 Stitch 生成稿的視覺差異再落地前台。

**架構：** 以 `OfficialLINEAccount` 的 Supabase 作為單一資料來源，透過 `@tailwindcss/vite` 僅載入 `theme.css` 與 `utilities.css`（保留既有 `webAdmin.css` 與 LIFF 頁面零變動），並將 `@measured/puck` 編輯器整合進 `/admin-web/website`；同時開放 `App.tsx` 外部瀏覽器登入並確保 `closeWindow()` / `sendMessages()` 僅在 `liff.isInClient()` 執行。

**技術棧：** React 19、Vite 8、TypeScript 6、Tailwind CSS v4（`@tailwindcss/vite`）、`@measured/puck`、Supabase PostgreSQL、LINE LIFF SDK。

**設計規格書：** [2026-12-06-official-website-redesign-design.md](file:///Users/brianhung/Documents/OfficialLINEAccount-website-cms/docs/superpowers/specs/2026-12-06-official-website-redesign-design.md)

## 全域約束

- 錯誤訊息必須直接呈現具體原因（如 `error.message`、錯誤代碼），不得遮蔽為空泛提示。
- 所有資料庫 Trigger 函式開頭必設 `IF pg_trigger_depth() > 1 THEN RETURN COALESCE(NEW, OLD); END IF;` 防遞迴守衛。
- 安裝任何依賴必須使用 `pnpm`。
- 所有程式碼、文件、測試、UI 文案嚴格禁止使用 Emoji。
- 未經使用者再次授權，不直接執行遠端資料庫 Migration 推送，亦不建立 Commit 或推送。

## 審查重點（Review Focus）

- Tailwind CSS v4 引入後不可覆蓋或破壞 `webAdmin.css` 與既有 LIFF 頁面的全域盒模型、字體或按鈕樣式（必須關閉 Preflight）。
- 外部瀏覽器未在 LINE App 內開啟報名／借用／繳費時，不得呼叫 `liff.sendMessages()` 或 `liff.closeWindow()` 而拋出錯誤，且不得觸發 LINE Push。
- `website_pages`、`route_wishes`、`member_footprints` 等 RLS 原則須嚴格匹配專案既有的 `(auth.jwt() ->> 'is_officer')::boolean = true` 與 `auth.jwt() ->> 'sub'` 慣例。
- Puck 編輯器儲存與發布失敗時，UI 必須顯示 Supabase 原始錯誤訊息與代碼。
- 落地 `official_website` 前台 UI 前，必須先就原設計與 Stitch 設計差異取得使用者確認。

---

### Task 1：建立共用 Supabase SQL Migration
- **檔案**：建立 `supabase/migrations/20261206_official_website_cms_and_community_tables.sql`
- [ ] 建立 10 張資料表（`website_pages`、`website_settings`、`website_gallery`、`website_history`、`website_committee_archive`、`club_footprints`、`member_footprints`、`route_wishes`、`route_wish_votes`、`web_push_subscriptions`）
- [ ] 設定 `sync_route_wish_votes_count()` Trigger（含 `pg_trigger_depth() > 1` 防遞迴守衛）與 `set_updated_at()`
- [ ] 啟用 RLS 並建立公開讀取／社員本人寫入／幹部全權／`service_role` 權限策略，填入預設 `website_settings` 與 `website_pages`

### Task 2：漸進引入 Tailwind CSS v4 與安裝 `@measured/puck`
- **檔案**：`package.json`、`vite.config.ts`、新增 `src/styles/tailwind-cms.css`
- [ ] 使用 `pnpm` 安裝 `@measured/puck`、`tailwindcss`、`@tailwindcss/vite`
- [ ] 在 `vite.config.ts` 掛載 `tailwindcss()` 插件
- [ ] 建立 `src/styles/tailwind-cms.css`，僅引入 `tailwindcss/theme.css` 與 `tailwindcss/utilities.css`（不引入 `preflight.css`），並定義 `.ow-cms-scope` 暖色視覺變數

### Task 3：開放社員系統跨裝置與非 LINE 瀏覽器存取
- **檔案**：`src/App.tsx`、`src/pages/Register.tsx`、`src/pages/Borrow.tsx`、`src/pages/Payment.tsx`
- [ ] 移除 `App.tsx` 對 `!liff.isInClient()` 的 `setIsBlocked(true)` 封鎖邏輯，改於未登入時觸發網頁版 `liff.login()`
- [ ] 檢查並確認所有 `liff.closeWindow()` 與 `liff.sendMessages()` 皆有 `liff.isInClient()` 防護，確保外部瀏覽器安全降級為網頁收據畫面

### Task 4：於 `web-admin` 建立「官網管理」Puck 視覺化編輯模組
- **檔案**：新增 `src/config/websitePuckConfig.tsx`、新增 `src/pages/web-admin/WebAdminWebsite.tsx`、修改 `src/pages/web-admin/WebAdminLayout.tsx`、`src/App.tsx`
- [ ] 實作 `websitePuckConfig`（`HeroBlock`、`TextSectionBlock`、`ImageTextSplitBlock`、`CardGridBlock`、`QuoteBlock`、`CtaBannerBlock`、`DynamicModuleBlock`）
- [ ] 實作 `WebAdminWebsite` 四個子分頁：頁面視覺編輯（Puck 草稿/發布）、全站設定、社團足跡圖釘、許願牆管理
- [ ] 掛載 `/admin-web/website` 路由與頂部導覽連結

### Task 5：撰寫驗證測試並執行建置檢查
- **檔案**：新增 `test/180_stage1_website_cms_and_cross_device.test.mjs`
- [ ] 執行 `node --test test/180_stage1_website_cms_and_cross_device.test.mjs` 驗證全部通過
- [ ] 執行 `pnpm run build` 確認 TypeScript 與 Vite 建置通過

### Task 6：盤點 `official_website` 原設計與 Stitch 設計差異（Stage 1B 前置確認）
- [ ] 檢視 `official_website-redesign` 既有頁面，整理「導覽列位置（大圖下方）、圓角弧度（規章/卡片）、橫向捲動等原設計 vs Stitch 設計」差異清單交由使用者確認後再行落地
