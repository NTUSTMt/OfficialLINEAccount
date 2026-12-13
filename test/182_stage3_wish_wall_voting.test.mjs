import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WEBSITE_ROOT = path.resolve(__dirname, '..', '..', 'official_website-redesign');

const readWebsite = (relPath) => fs.readFileSync(path.join(WEBSITE_ROOT, relPath), 'utf8');

describe('Stage 3: 路線許願牆 /wishes 之 LINE 登入寫入、防重複檢查與即時投票覆議', () => {
  it('1. /api/wishes 應驗證 NextAuth LINE 登入、檢查重複許願 (409) 並自動替提案者投下初始票', () => {
    const route = readWebsite('src/app/api/wishes/route.ts');
    assert.match(route, /auth\(\)/);
    assert.match(route, /lineUserId/);
    assert.match(route, /export async function GET/);
    assert.match(route, /export async function POST/);
    assert.match(route, /route_wishes/);
    assert.match(route, /route_wish_votes/);
    assert.match(route, /status:\s*409/);
  });

  it('2. /api/wishes/[id]/vote 應驗證 LINE 身分、切換 route_wish_votes 並回傳即時 Trigger 計票', () => {
    const voteRoute = readWebsite('src/app/api/wishes/[id]/vote/route.ts');
    assert.match(voteRoute, /auth\(\)/);
    assert.match(voteRoute, /await context\.params/);
    assert.match(voteRoute, /route_wish_votes/);
    assert.match(voteRoute, /votes_count/);
  });

  it('3. /wishes 頁面應串接 /api/wishes、顯示 LINE 登入提示與相似許願防重複引導，且無失效的 supabase.auth.getUser()', () => {
    const page = readWebsite('src/app/wishes/page.tsx');
    assert.match(page, /fetch\("\/api\/wishes"/);
    assert.match(page, /\/api\/wishes\/\$\{encodeURIComponent\(wish\.id\)\}\/vote/);
    assert.match(page, /similarWishes/);
    assert.match(page, /href="\/login"/);
    assert.doesNotMatch(page, /supabase\.auth\.getUser/);
  });

  it('4. Stage 3 所有新增與修改檔案嚴格不含 Emoji', () => {
    const filesToCheck = [
      'src/app/api/wishes/route.ts',
      'src/app/api/wishes/[id]/vote/route.ts',
      'src/app/wishes/page.tsx',
    ];
    const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
    for (const rel of filesToCheck) {
      const content = readWebsite(rel);
      assert.equal(emojiRegex.test(content), false, `發現 Emoji 於 ${rel}`);
    }
  });
});
