import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WEBSITE_ROOT = path.resolve(__dirname, '..', '..', 'official_website-redesign');

const readWebsite = (relPath) => fs.readFileSync(path.join(WEBSITE_ROOT, relPath), 'utf8');

describe('Stage 2: 個人足跡圖釘地圖（台灣／世界切換、自動彙整社團出隊與手動新增圖釘）', () => {
  it('1. /api/profile/footprints 應驗證 LINE 身分、彙整已正取社團出隊並支援個人圖釘 CRUD', () => {
    const route = readWebsite('src/app/api/profile/footprints/route.ts');
    assert.match(route, /auth\(\)/);
    assert.match(route, /lineUserId/);
    assert.match(route, /正取 Confirmed/);
    assert.match(route, /正取（已繳費）Confirmed \(Paid\)/);
    assert.match(route, /export async function GET/);
    assert.match(route, /export async function POST/);
    assert.match(route, /export async function DELETE/);
    assert.match(route, /member_footprints/);
    assert.match(route, /club_footprints/);
  });

  it('2. FootprintPinMap 應支援台灣／世界切換與來源篩選，且嚴格維持純圖釘模式（無 GPX/軌跡）', () => {
    const mapComp = readWebsite('src/components/FootprintPinMap.tsx');
    assert.match(mapComp, /台灣地圖/);
    assert.match(mapComp, /世界地圖/);
    assert.match(mapComp, /club_sync/);
    assert.match(mapComp, /personal/);
    assert.match(mapComp, /onDeletePersonalPin/);
    assert.doesNotMatch(mapComp, /gpx|GPX/);
  });

  it('3. /profile/peaks 應整合個人足跡地圖、常見山岳快速座標與具體錯誤展示', () => {
    const peaksPage = readWebsite('src/app/profile/peaks/page.tsx');
    assert.match(peaksPage, /FootprintPinMap/);
    assert.match(peaksPage, /\/api\/profile\/footprints/);
    assert.match(peaksPage, /MOUNTAIN_PRESETS/);
    assert.match(peaksPage, /syncWarning/);
    assert.doesNotMatch(peaksPage, /alert\("刪除失敗"\)/);
  });

  it('4. /profile 應修復導向 /profile/peaks 連結、顯示足跡統計並整合跨裝置入口', () => {
    const profilePage = readWebsite('src/app/profile/page.tsx');
    const layoutComp = readWebsite('src/components/ProfileLayout.tsx');
    assert.match(layoutComp, /bg-background/);
    assert.match(profilePage, /href="\/profile\/peaks"/);
    assert.doesNotMatch(profilePage, /href="\/profile\/footprints"/);
    assert.match(profilePage, /getMemberPortalUrl/);
    assert.match(profilePage, /footprintStats/);
  });

  it('5. Stage 2 所有新增與修改檔案嚴格不含 Emoji', () => {
    const filesToCheck = [
      'src/app/api/profile/footprints/route.ts',
      'src/components/FootprintPinMap.tsx',
      'src/components/ProfileLayout.tsx',
      'src/app/profile/peaks/page.tsx',
      'src/app/profile/page.tsx',
    ];
    const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
    for (const rel of filesToCheck) {
      const content = readWebsite(rel);
      assert.equal(emojiRegex.test(content), false, `發現 Emoji 於 ${rel}`);
    }
  });
});
