import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const WEBSITE_ROOT = path.resolve(ROOT, '..', 'official_website-redesign');

const read = (relPath) => fs.readFileSync(path.join(ROOT, relPath), 'utf8');

describe('Stage 1: 雙 Supabase 架構、漸進引入 Tailwind CSS v4、Puck 編輯器與跨裝置開放', () => {
  it('1. 官網 Supabase Migration 應設於 official_website-redesign 並包含擴充資料表與防遞迴守衛', () => {
    const sqlPath = path.join(WEBSITE_ROOT, 'supabase/migrations/20261206_website_puck_and_community_tables.sql');
    assert.equal(fs.existsSync(sqlPath), true, 'official_website-redesign 應存在 Migration 檔案');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    const tables = [
      'website_pages',
      'club_footprints',
      'member_footprints',
      'route_wishes',
      'route_wish_votes',
      'web_push_subscriptions',
    ];
    for (const tbl of tables) {
      assert.match(sql, new RegExp(`CREATE TABLE IF NOT EXISTS public\\.${tbl}\\b`));
      assert.match(sql, new RegExp(`ALTER TABLE public\\.${tbl} ENABLE ROW LEVEL SECURITY;`));
    }
    assert.match(sql, /IF pg_trigger_depth\(\) > 1 THEN/);
    assert.match(sql, /sync_route_wish_votes_count/);
  });

  it('2. Tailwind CSS v4 應漸進引入且不得引入 preflight 全域重置', () => {
    const css = read('src/styles/tailwind-cms.css');
    const viteCfg = read('vite.config.ts');
    assert.match(css, /@import\s+"tailwindcss\/theme\.css"/);
    assert.match(css, /@import\s+"tailwindcss\/utilities\.css"/);
    assert.doesNotMatch(css, /@import\s+"tailwindcss";/);
    assert.doesNotMatch(css, /@import\s+["']tailwindcss\/preflight\.css["']/);
    assert.match(viteCfg, /@tailwindcss\/vite/);
    assert.match(viteCfg, /tailwindcss\(\)/);
  });

  it('3. App.tsx 應解除外部瀏覽器封鎖並支援網頁版 LINE Login，且無未防護 closeWindow', () => {
    const app = read('src/App.tsx');
    const payment = read('src/pages/Payment.tsx');
    const register = read('src/pages/Register.tsx');
    const borrow = read('src/pages/Borrow.tsx');

    assert.doesNotMatch(app, /ExternalBrowserBlockScreen/);
    assert.doesNotMatch(app, /setIsBlocked\s*\(\s*true\s*\)/);
    assert.match(app, /liff\.login\s*\(\s*\{\s*redirectUri:\s*window\.location\.href\s*\}\s*\)/);
    assert.match(payment, /if\s*\(liff\.isInClient\(\)\)/);
    assert.match(register, /if\s*\(liff\.isInClient\(\)\)/);
    assert.match(borrow, /if\s*\(liff\.isInClient\(\)\)/);
  });

  it('4. WebAdminWebsite 應透過 iframe 與 postMessage 對接官網真實 /studio 編輯器（移除重複假預覽）', () => {
    const layout = read('src/pages/web-admin/WebAdminLayout.tsx');
    const app = read('src/App.tsx');
    const websiteAdmin = read('src/pages/web-admin/WebAdminWebsite.tsx');
    const websiteClient = read('src/utils/websiteSupabaseClient.ts');
    const studioPagePath = path.join(WEBSITE_ROOT, 'src/app/studio/page.tsx');
    const websiteConfigPath = path.join(WEBSITE_ROOT, 'src/config/websitePuckConfig.tsx');
    const nextCfgPath = path.join(WEBSITE_ROOT, 'next.config.ts');

    assert.equal(fs.existsSync(path.join(ROOT, 'src/config/websitePuckConfig.tsx')), false, 'CMS 不應再維護重複的 websitePuckConfig');
    assert.equal(fs.existsSync(studioPagePath), true, 'official_website 應存在 /studio 編輯器頁面');
    assert.equal(fs.existsSync(websiteConfigPath), true, 'official_website 應存在單一來源 websitePuckConfig.tsx');

    const studioPage = fs.readFileSync(studioPagePath, 'utf8');
    const websiteConfig = fs.readFileSync(websiteConfigPath, 'utf8');
    const nextCfg = fs.readFileSync(nextCfgPath, 'utf8');

    assert.match(layout, /to="\/admin-web\/website"/);
    assert.match(layout, /官網管理/);
    assert.match(app, /path="website"\s+element=\{<WebAdminWebsite\s*\/>\}/);
    assert.match(websiteClient, /bxvizywfcwpjbwcjbqnt\.supabase\.co/);
    assert.match(websiteAdmin, /createWebsiteSupabaseClient/);
    assert.doesNotMatch(websiteAdmin, /from '@measured\/puck'/);
    assert.match(websiteAdmin, /<iframe[\s\S]*\/studio\?embed=1/);
    assert.match(websiteAdmin, /event\.origin !== expectedStudioOrigin/);
    assert.match(websiteAdmin, /STUDIO_READY/);
    assert.match(websiteAdmin, /STUDIO_LOAD_DATA/);
    assert.match(websiteAdmin, /STUDIO_DATA_CHANGE/);
    assert.match(websiteAdmin, /formatSupabaseError/);

    assert.match(studioPage, /from "@measured\/puck"/);
    assert.match(studioPage, /allowedOrigins\.includes\(event\.origin\)/);
    assert.match(studioPage, /STUDIO_READY/);
    assert.match(studioPage, /STUDIO_LOAD_DATA/);
    assert.match(studioPage, /STUDIO_DATA_CHANGE/);
    assert.match(nextCfg, /frame-ancestors/);

    for (const block of [
      'IntroSectionBlock',
      'FeatureCardsBlock',
      'QuoteSectionBlock',
      'FreeTextBlock',
      'NoticeCalloutBlock',
      'TwoColumnTextBlock',
    ]) {
      assert.match(websiteConfig, new RegExp(`\\b${block}\\b`));
    }
  });

  it('5. 所有新增與修改檔案嚴格不含 Emoji', () => {
    const filesToCheck = [
      'src/styles/tailwind-cms.css',
      'src/utils/websiteSupabaseClient.ts',
      'src/pages/web-admin/WebAdminWebsite.tsx',
      'src/pages/web-admin/WebAdminLayout.tsx',
      'src/App.tsx',
      'supabase/functions/website-cms-proxy/index.ts',
      'docs/superpowers/plans/2026-12-06-stage1-foundation-and-puck-cms.md',
    ];
    const websiteFilesToCheck = [
      'src/config/websitePuckConfig.tsx',
      'src/components/WebsitePuckRenderer.tsx',
      'src/app/studio/page.tsx',
      'next.config.ts',
    ];
    const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
    for (const rel of filesToCheck) {
      const content = read(rel);
      assert.equal(emojiRegex.test(content), false, `發現 Emoji 於 ${rel}`);
    }
    for (const rel of websiteFilesToCheck) {
      const content = fs.readFileSync(path.join(WEBSITE_ROOT, rel), 'utf8');
      assert.equal(emojiRegex.test(content), false, `發現 Emoji 於 official_website/${rel}`);
    }
  });

  it('6. Puck 應帶入真實 cms_config 文案並透由跨專案安全代理寫入，且首頁於發布後全面接管導覽列下方版面', () => {
    const websiteAdmin = read('src/pages/web-admin/WebAdminWebsite.tsx');
    const envExample = read('.env.example');
    const homePage = fs.readFileSync(path.join(WEBSITE_ROOT, 'src/app/page.tsx'), 'utf8');

    assert.match(websiteAdmin, /interface GlobalCmsSnapshot/);
    assert.match(websiteAdmin, /globalCfg\?\.introduction/);
    assert.match(websiteAdmin, /globalCfg\?\.slogan/);
    assert.match(websiteAdmin, /globalCfg\?\.sloganLabel/);
    assert.match(websiteAdmin, /invokeWebsiteCmsProxy/);
    assert.match(websiteAdmin, /VITE_WEBSITE_PREVIEW_URL/);
    assert.match(envExample, /VITE_WEBSITE_PREVIEW_URL=/);
    assert.match(envExample, /website-cms-writer/);

    assert.match(homePage, /export const dynamic\s*=\s*"force-dynamic"/);
    assert.match(homePage, /hasPublishedBlocks\s*\?\s*\(\s*<WebsitePuckRenderer data=\{homePuckData\} \/>/s);
  });

  it('7. 跨專案零金鑰複製寫入架構：website-cms-writer 應經 website-cms-proxy (verify_officer) 驗證幹部並寫入官網', () => {
    const proxyFn = read('supabase/functions/website-cms-proxy/index.ts');
    const writerFnPath = path.join(WEBSITE_ROOT, 'supabase/functions/website-cms-writer/index.ts');
    assert.equal(fs.existsSync(writerFnPath), true, 'official_website-redesign 應存在 website-cms-writer');
    const writerFn = fs.readFileSync(writerFnPath, 'utf8');
    const websiteClient = read('src/utils/websiteSupabaseClient.ts');

    const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
    assert.equal(emojiRegex.test(writerFn), false, 'website-cms-writer 不得包含 Emoji');

    assert.match(proxyFn, /jwtVerify/);
    assert.match(proxyFn, /is_officer\s*===\s*true/);
    assert.match(proxyFn, /\.from\('members'\)/);
    assert.match(proxyFn, /\.from\('officers'\)/);
    assert.match(proxyFn, /action === 'verify_officer'/);
    assert.match(proxyFn, /audit_logs/);

    assert.match(writerFn, /bvyyuobmizfrosbgcqbu\.supabase\.co\/functions\/v1\/website-cms-proxy/);
    assert.match(writerFn, /action:\s*'verify_officer'/);
    assert.match(writerFn, /SUPABASE_SERVICE_ROLE_KEY/);

    const actions = [
      'save_page_draft',
      'publish_page',
      'save_cms_config',
      'create_club_footprint',
      'delete_club_footprint',
      'update_route_wish',
    ];
    for (const action of actions) {
      assert.match(writerFn, new RegExp(`case '${action}'`));
    }

    assert.match(websiteClient, /\/functions\/v1\/website-cms-writer/);
    assert.match(websiteClient, /Authorization:\s*`Bearer \$\{jwt\}`/);
  });
});
