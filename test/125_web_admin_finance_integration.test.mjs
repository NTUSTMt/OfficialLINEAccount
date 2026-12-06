import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('WebAdminFinance.tsx integrates activity filter, verify drawer, export modal, add payment drawer, and reminder modal', () => {
  const code = fs.readFileSync('src/pages/web-admin/WebAdminFinance.tsx', 'utf8');
  assert.match(code, /FinanceVerifyDrawer/);
  assert.match(code, /FinanceExportPreviewModal/);
  assert.match(code, /AddPaymentDrawer/);
  assert.match(code, /PaymentReminderModal/);
  assert.match(code, /selectedEventId/);
  assert.match(code, /新增繳費項目/);
  assert.match(code, /fetchEventsFromSupabase/);
  assert.match(code, /fetchAdminMembersFromSupabase|fetchMembersFromSupabase/);
  assert.match(code, /全部活動款項/);
  assert.match(code, /進行中 \/ 報名中活動/);
  assert.match(code, /籌備中 \/ 未來活動/);
  assert.match(code, /已結束歷史活動/);
});

test('Deferred fixes: AddPaymentDrawer cleans ev.cost with regex replace', () => {
  const code = fs.readFileSync('src/components/admin/AddPaymentDrawer.tsx', 'utf8');
  assert.match(code, /\.replace\(\/\[\^0-9\]\/g,\s*['"]['"]\)/);
});

test('Deferred fixes: webAdmin.css print styles are scoped to wa-finance-control-bar', () => {
  const css = fs.readFileSync('src/pages/web-admin/webAdmin.css', 'utf8');
  assert.match(css, /body:has\(\.wa-finance-control-bar\)/);
});

test('WebAdminFinance.tsx contains no emojis in code or comments', () => {
  const code = fs.readFileSync('src/pages/web-admin/WebAdminFinance.tsx', 'utf8');
  const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u;
  assert.ok(!emojiRegex.test(code), 'No emojis allowed in WebAdminFinance.tsx');
});
