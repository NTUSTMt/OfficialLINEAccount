# 臺科大登山社官網重設與後台整合設計規格書

**日期**：2026-12-06  
**狀態**：已核准（設計定案）  
**涵蓋專案**：
- 官網前台：`official_website`（Worktree：`/Users/brianhung/Documents/official_website-redesign`，分支：`feat/website-redesign`）
- 社員系統與管理後台：`OfficialLINEAccount`（Worktree：`/Users/brianhung/Documents/OfficialLINEAccount-website-cms`，分支：`feat/website-cms-merge`）

---

## 1. 目標與範圍

1. **全站 UI 重新設計（Stitch 流程）**
   - 重新設計 `official_website` 全站所有頁面（首頁、關於山社、歷屆幹部與沿革、社團足跡地圖、活動與推薦、裝備展示、規章制度、聯絡我們、個人足跡儀表板、許願牆）。
   - 保留既有核心視覺辨識度：**全螢幕／大尺度山岳攝影 Hero**、**細緻等高線互動背景**、**毛玻璃導覽列**、以及**絲滑的視差與過場動效**；維持獨立的米色大地暖色調視覺風格，不與 `OfficialLINEAccount` 的外觀對齊。
2. **單一資料來源與後台整併**
   - 資料庫統一對接 `OfficialLINEAccount` 的 Supabase 專案，停用 `official_website` 原先獨立的 Supabase 與 `/admin` 後台。
   - 將官網內容與頁面管理功能整併至 `OfficialLINEAccount` 的電腦版幹部工作站（`web-admin`），新增「官網管理」分頁。
3. **無程式碼所見即所得編輯器（Puck）**
   - 在 `web-admin` 內嵌開源 **Puck**（`@measured/puck`）所見即所得編輯器，讓不具程式背景的幹部能直接點選文字、新增文字方塊、圖片、左圖右文、多欄卡片、引言、照片牆或內嵌模組（足跡地圖、活動推薦、許願牆），並透過拖曳調整版面與順序，同時藉由設計系統與元件邊界保護手機版與桌機版 RWD 不跑版。
4. **CSS 技術棧統一（Tailwind CSS v4 漸進引入）**
   - CSS 框架統一對齊 `official_website` 的 **Tailwind CSS v4**。
   - 在 `OfficialLINEAccount` 透過 `@tailwindcss/vite` 漸進引入 Tailwind CSS v4，並**關閉預設 Preflight 全域重置**，確保既有的 `webAdmin.css` 與所有 LIFF 頁面完全不受影響；僅新增的「官網管理」模組與整合元件使用 Tailwind v4，讓 Puck 畫布與官網前台共用一致的元件樣式。
5. **跨裝置與非 LINE 環境開放**
   - 解除 `OfficialLINEAccount`（`src/App.tsx`）對外部瀏覽器的封鎖限制，允許使用者在電腦、平板或未安裝 LINE App 的裝置上，透過網頁版 LINE Login 登入並交換同一套 Custom JWT，直接使用既有的活動報名（`Register`）、裝備借用（`Borrow`）與繳費（`Payment`）系統。
   - 偵測到 `!liff.isInClient()` 時，自動降級為「網頁版完成收據畫面」，跳過 `liff.sendMessages()` 與 `liff.closeWindow()`，且**不發送 LINE Push**，確保零 LINE 推播額度消耗。
6. **有溫度的個人化與社群體驗**
   - **社團與個人足跡地圖（圖釘版）**：支援台灣／世界地圖切換，先以圖釘（Pin）呈現，暫不實作後台路跡製作器。官網社團地圖支援依全部或學期篩選社團出隊足跡；個人足跡地圖自動同步與社團同行的紀錄，並支援社員手動新增個人攀登圖釘與心得。
   - **全系統共用許願牆**：所有社員可提出想去的目的地或路線，也可搜尋既有許願並直接投票覆議；幹部於後台可檢視熱門許願排行並將其轉為正式活動規劃。
   - **個人化活動推薦與網頁推播（Web Push）**：根據個人許願與歷史登山經驗推薦本學期適合參加的活動；當活動開放報名時，透過 PWA Web Push 主動發送網頁通知（不消耗 LINE 額度）。

---

## 2. 明確非目標（Non-Goals）

- 不在 `official_website` 重複開發活動報名表單、裝備借用購物車或財務核銷邏輯；相關交易與審核維持由 `OfficialLINEAccount` 統一處理，官網透過跨裝置連結導向。
- 本階段不製作後台簡易路跡製作器、GPX 解析器或手繪路徑編輯器，地圖統一採「圖釘（Pin）」呈現。
- 不重構或改寫 `OfficialLINEAccount` 既有的 `webAdmin.css` 與舊版 LIFF 頁面樣式。
- 不使用 LINE 官方帳號的免費／付費 Push 額度發送外開瀏覽器報名確認或活動開放推薦通知。

---

## 3. 方案比較與技術決策

| 決策項目 | 考慮方案 | 最終選定 | 選定理由與取捨 |
| :--- | :--- | :--- | :--- |
| **CSS 技術棧統一** | 1. 官網改寫為純 CSS 對齊 `OfficialLINEAccount`<br>2. `OfficialLINEAccount` 漸進引入 Tailwind v4 對齊官網 | **方案 2：對齊 Tailwind CSS v4** | Stitch 產出原生為 Tailwind class，直接落地官網免去轉換成本；且在 `OfficialLINEAccount` 關閉 Preflight 後不干擾舊頁面，又能讓 Puck 編輯器直接共享官網元件樣式。 |
| **官網無程式碼編輯器** | 1. 自建區塊積木表單＋iframe 預覽<br>2. 內嵌開源 Puck（`@measured/puck`）<br>3. 導入第三方外部 SaaS CMS | **方案 2：內嵌開源 Puck** | 操作最接近 Squarespace，幹部能直接在畫面上點選文字、新增文字方塊與調整版面；統一 Tailwind v4 後可消除兩端視覺落差。 |
| **跨裝置報名與借用** | 1. 在 `official_website` 重寫一套報名/借用表單<br>2. 開放 `OfficialLINEAccount` 外部瀏覽器存取＋網頁收據降級 | **方案 2：開放既有社員系統** | `Register`、`Borrow`、`Payment` 已內建 `liff.isInClient()` 防護與完整 RPC/RLS 驗證；只需解除入口封鎖與補上網頁收據降級，即可零重複開發且零 LINE 額度消耗。 |
| **足跡地圖呈現** | 1. 地圖＋後台路跡繪製器<br>2. 地圖＋圖釘（Pin）呈現 | **方案 2：先以圖釘呈現** | 降低幹部維護門檻與開發風險，資料結構預留擴充彈性，未來需要時再補上 GPX/路跡欄位。 |

---

## 4. 系統架構與 Worktree 策略

- **雙 Worktree 隔離開發**：兩邊 `main` 分支維持乾淨與線上服務穩定，所有變更皆於獨立分支與資料夾進行：
  - `official_website` -> `/Users/brianhung/Documents/official_website-redesign`（分支：`feat/website-redesign`）
  - `OfficialLINEAccount` -> `/Users/brianhung/Documents/OfficialLINEAccount-website-cms`（分支：`feat/website-cms-merge`）
- **跨專案共用套件與身分機制**：
  - 兩專案透過環境變數連至同一個 Supabase 專案。
  - `official_website` 保留 NextAuth v5 LINE Login，並以 `line_user_id` 對應 `OfficialLINEAccount` 的 `members` 資料表與 `officers` 權限。
  - Puck 區塊設定與共用渲染元件（`PuckConfig`）採結構同步或共享模組定義，確保後台編輯與前台渲染行為一致。

---

## 5. 共用 Supabase 新增資料表規劃

於 `OfficialLINEAccount` 現有的 `members`、`officers`、`events`、`event_signups`、`equipments`、`loans`、`payments` 基礎上，透過 SQL Migration 擴充以下資料表（所有 Trigger 依規範加設 `IF pg_trigger_depth() > 1 THEN RETURN NEW; END IF;`）：

1. **官網 CMS 與品牌設定**
   - `website_pages`：`slug`（主鍵或唯一鍵）、`title`、`draft_data`（JSONB，Puck 編輯草稿）、`published_data`（JSONB，公開版本）、`is_published`、`updated_by`、`updated_at`。
   - `website_settings`：全域設定（置頂公告陣列、頁腳資訊、聯絡管道、各路徑預設 Hero 大圖與定位）。
   - `website_gallery`：歷史花絮照片牆（圖片 URL、標題、說明、拍攝年份/學期、可選關聯 `event_id`、排序）。
   - `website_history` 與 `website_committee_archive`：社團沿革里程碑與歷屆幹部紀錄（當屆幹部直接讀取 `officers`）。
2. **足跡地圖（圖釘版）**
   - `club_footprints`：社團足跡圖釘（`id`、`title`、`region` ['taiwan' | 'world']、`latitude`、`longitude`、`semester`、`event_id`、`summary`、`cover_image_url`、`visited_at`）。
   - `member_footprints`：社員個人自建足跡圖釘（`id`、`line_user_id`、`title`、`region` ['taiwan' | 'world']、`latitude`、`longitude`、`visited_at`、`notes`、`photo_urls`）。個人完整足跡由「`event_signups` 已完成/錄取紀錄對應的 `club_footprints`」與「`member_footprints`」聯集呈現。
3. **全系統許願牆**
   - `route_wishes`：`id`、`title`、`region`、`difficulty_hint`、`description`、`created_by`（`line_user_id`）、`status`（`open` | `planned` | `completed`）、`linked_event_id`、`votes_count`、`created_at`。
   - `route_wish_votes`：`wish_id`、`line_user_id`、`created_at`（複合唯一鍵 `(wish_id, line_user_id)`，確保每人每願一票並支援取消覆議）。
4. **個人化推薦與 PWA Web Push**
   - `web_push_subscriptions`：`id`、`line_user_id`、`endpoint`（唯一）、`p256dh`、`auth`、`notify_new_events`、`created_at`、`updated_at`。

---

## 6. Stitch 設計工作流與四階段交付順序

### 6.1 Stitch 設計流程
1. `stitch::extract-design-md`：從現有 `official_website` 抽取色彩、字體、大圖與動態規範至 `.stitch/DESIGN.md`。
2. `stitch::manage-design-system`：將 `DESIGN.md` 建立為 Stitch Design System。
3. `enhance-prompt` ＋ `stitch::generate-design`：逐頁生成全站重設畫面與變體，經使用者審閱定案。
4. `stitch::react-components`：將定案畫面轉為模組化 React / Tailwind v4 元件落地。

### 6.2 四階段開發交付順序
- **階段一：基礎整合＋UI 重設＋合併 Puck 後台**
  - 完成雙 worktree、Supabase Migration、`OfficialLINEAccount` 漸進引入 Tailwind CSS v4（關閉 Preflight）、開放跨裝置非 LINE 瀏覽器與網頁收據降級、於 `web-admin` 內嵌 Puck 官網編輯器，以及 `official_website` 全站新 UI 與 Puck 渲染落地（並移除舊 `/admin`）。
- **階段二：社團與個人足跡地圖（圖釘版）**
  - 官網台灣／世界切換地圖（依全部與各學期篩選社團圖釘）＋ 個人專屬足跡地圖（自動同步社團出隊＋手動新增與編輯私人攀登圖釘）。
- **階段三：全系統許願牆與投票覆議**
  - 跨系統共用的許願提案、搜尋既有關聯許願避免重複、單鍵投票覆議，以及 `web-admin` 幹部熱門許願統計與轉為活動功能。
- **階段四：個人化活動推薦與 PWA 網頁推播**
  - 結合許願紀錄與個人足跡難度經驗推薦本學期活動，整合 `@serwist/next` PWA Service Worker 實作 Web Push 訂閱與活動開放通知發送。
