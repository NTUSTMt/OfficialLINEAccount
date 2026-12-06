import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

describe('113. 手機版 M5 (History) 與 M6 (Achievements) 行動端重設計驗證', () => {
  const rootDir = process.cwd();
  const historyPath = path.join(rootDir, 'src/pages/History.tsx');
  const achievementsPath = path.join(rootDir, 'src/pages/Achievements.tsx');
  const wallModalPath = path.join(rootDir, 'src/components/achievements/ReflectionWallModal.tsx');
  const cssPath = path.join(rootDir, 'src/styles/mobileRedesign.css');

  const historyCode = fs.readFileSync(historyPath, 'utf8');
  const achievementsCode = fs.readFileSync(achievementsPath, 'utf8');
  const wallModalCode = fs.readFileSync(wallModalPath, 'utf8');
  const cssCode = fs.readFileSync(cssPath, 'utf8');

  it('1. History.tsx 應支援三分段主分頁（繳費明細在最左並預設開啟）、總覽金額與審核筆數對調、Supabase 直通與 M5-2 匯款憑證燈箱', () => {
    assert.ok(historyCode.includes('fetchDashboardFromSupabase'), 'History.tsx 應同步載入個人活動與裝備紀錄');
    assert.ok(historyCode.includes("useState<SectionTab>('payments')"), 'History.tsx 預設分頁應為 payments');
    const paymentsBtnIdx = historyCode.indexOf("setSectionTab('payments')");
    const eventsBtnIdx = historyCode.indexOf("setSectionTab('events')");
    const equipmentBtnIdx = historyCode.indexOf("setSectionTab('equipment')");
    assert.ok(paymentsBtnIdx > -1 && paymentsBtnIdx < eventsBtnIdx && eventsBtnIdx < equipmentBtnIdx, '分頁順序應為 繳費明細 -> 活動報名 -> 裝備租借');
    assert.ok(historyCode.includes('lightboxImageUrl') && historyCode.includes('mr-receipt-modal'), 'History.tsx 應實作 M5-2 匯款憑證預覽彈窗');
    assert.ok(historyCode.includes('isReceiptZoomed'), 'History.tsx 預覽彈窗應支援放大/還原縮放');
    assert.ok(!historyCode.includes('GAS_API_URL'), 'History.tsx 不得使用 GAS_API_URL');
    assert.ok(!historyCode.includes('action=get_payment_history'), 'History.tsx 不得使用 GAS get_payment_history');
  });

  it('2. Achievements.tsx 與 ReflectionWallModal.tsx 應符合精簡卡片、山圖示難度評分、同行加號上傳與精簡心得牆設計', () => {
    assert.ok(achievementsCode.includes('mr-sheet-panel'), 'Achievements.tsx 應具備 M6-1 Bottom Sheet 表單');
    assert.ok(!achievementsCode.includes('mr-action-toolbar'), 'Achievements.tsx 不應包含全域雙按鈕工具列');
    assert.ok(!achievementsCode.includes('achievements.actions.expandFull'), 'Achievements.tsx 已完成卡片不應顯示展開全文按鈕');
    assert.ok(achievementsCode.includes('WebkitLineClamp: 3'), 'Achievements.tsx 已完成卡片應顯示三行心得內容');
    assert.ok(achievementsCode.includes("flexDirection: 'column'") && achievementsCode.includes('<Mountain size={22}'), 'Achievements.tsx 評分應為上下排列且難度採用 Mountain 圖示');
    assert.ok(!achievementsCode.includes("achievements.modal.existingPhotos"), 'Achievements.tsx 上傳區不應顯示「既有照片：」字樣');
    assert.ok(wallModalCode.includes('fetchEventReflectionStats') && !wallModalCode.includes('wallFilter'), 'ReflectionWallModal.tsx 應顯示公開/未公開篇數統計且移除篩選膠囊');
    assert.ok(wallModalCode.includes("t('achievements.wall.writeFirst', '撰寫第一篇心得')"), 'ReflectionWallModal.tsx 空狀態按鈕應為「撰寫第一篇心得」');
  });

  it('3. 新增與修改之行動端介面檔案必須嚴格遵守零 Emoji 規範', () => {
    const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
    assert.strictEqual(emojiRegex.test(historyCode), false, 'History.tsx 不得包含 Emoji');
    assert.strictEqual(emojiRegex.test(achievementsCode), false, 'Achievements.tsx 不得包含 Emoji');
    assert.strictEqual(emojiRegex.test(wallModalCode), false, 'ReflectionWallModal.tsx 不得包含 Emoji');
    assert.strictEqual(emojiRegex.test(cssCode), false, 'mobileRedesign.css 不得包含 Emoji');
  });
});
