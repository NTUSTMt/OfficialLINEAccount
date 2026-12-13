import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WEBSITE_ROOT = path.resolve(__dirname, '..', '..', 'official_website-redesign');

const readWebsite = (relPath) => fs.readFileSync(path.join(WEBSITE_ROOT, relPath), 'utf8');

describe('Stage 4: 本學期個人化推薦活動與 PWA Web Push 開團通知（零 LINE Push 額度消耗）', () => {
  it('1. /api/profile/recommendations 應結合個人足跡、許願投票與社團活動清單進行個人化推薦', () => {
    const recRoute = readWebsite('src/app/api/profile/recommendations/route.ts');
    assert.match(recRoute, /auth\(\)/);
    assert.match(recRoute, /member_footprints/);
    assert.match(recRoute, /route_wish_votes/);
    assert.match(recRoute, /route_wishes/);
    assert.match(recRoute, /from\("events"\)/);
    assert.match(recRoute, /from\("event_signups"\)/);
    assert.match(recRoute, /experienceLabel/);
  });

  it('2. /api/push/subscribe 與 /api/push/notify 應讀寫 web_push_subscriptions 並採用原生 Web Push VAPID（絕不消耗 LINE Push）', () => {
    const subRoute = readWebsite('src/app/api/push/subscribe/route.ts');
    const notifyRoute = readWebsite('src/app/api/push/notify/route.ts');

    assert.match(subRoute, /auth\(\)/);
    assert.match(subRoute, /web_push_subscriptions/);
    assert.match(subRoute, /export async function GET/);
    assert.match(subRoute, /export async function POST/);
    assert.match(subRoute, /export async function DELETE/);

    assert.match(notifyRoute, /verify_officer/);
    assert.match(notifyRoute, /createVapidJwt/);
    assert.match(notifyRoute, /web_push_subscriptions/);
    assert.doesNotMatch(notifyRoute, /api\.line\.me\/v2\/bot\/message\/push/);
  });

  it('3. public/push-sw.js 與 src/app/sw.ts 應監聽 push 與 notificationclick 事件', () => {
    const pushSw = readWebsite('public/push-sw.js');
    const swTs = readWebsite('src/app/sw.ts');

    assert.match(pushSw, /addEventListener\("push"/);
    assert.match(pushSw, /addEventListener\("notificationclick"/);
    assert.match(swTs, /addEventListener\("push"/);
    assert.match(swTs, /addEventListener\("notificationclick"/);
  });

  it('4. WebPushOptInCard 與 /profile 應整合推薦活動區塊與開團通知開關，且 .env.example 含 VAPID 說明', () => {
    const optInCard = readWebsite('src/components/WebPushOptInCard.tsx');
    const profilePage = readWebsite('src/app/profile/page.tsx');
    const envExample = readWebsite('.env.example');

    assert.match(optInCard, /\/api\/push\/subscribe/);
    assert.match(optInCard, /register\("\/push-sw\.js"\)/);
    assert.match(optInCard, /NEXT_PUBLIC_VAPID_PUBLIC_KEY/);
    assert.match(profilePage, /\/api\/profile\/recommendations/);
    assert.match(profilePage, /WebPushOptInCard/);
    assert.match(envExample, /NEXT_PUBLIC_VAPID_PUBLIC_KEY=/);
    assert.match(envExample, /VAPID_PRIVATE_KEY=/);
  });

  it('5. Stage 4 所有新增與修改檔案嚴格不含 Emoji', () => {
    const filesToCheck = [
      'src/app/api/profile/recommendations/route.ts',
      'src/app/api/push/subscribe/route.ts',
      'src/app/api/push/notify/route.ts',
      'public/push-sw.js',
      'src/app/sw.ts',
      'src/components/WebPushOptInCard.tsx',
      'src/app/profile/page.tsx',
      '.env.example',
    ];
    const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
    for (const rel of filesToCheck) {
      const content = readWebsite(rel);
      assert.equal(emojiRegex.test(content), false, `發現 Emoji 於 ${rel}`);
    }
  });
});
