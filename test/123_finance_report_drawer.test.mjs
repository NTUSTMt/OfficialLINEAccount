import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('Unified WebAdminFinance dashboard and FinanceExportPreviewModal implement dual modes, CSV export and print view', () => {
  const pageCode = fs.readFileSync('src/pages/web-admin/WebAdminFinance.tsx', 'utf8');
  const utilsCode = fs.readFileSync('src/utils/financeReportUtils.ts', 'utf8');
  const exportCode = fs.readFileSync('src/components/admin/FinanceExportPreviewModal.tsx', 'utf8');

  // Integrated dual modes
  assert.match(pageCode, /活動 \/ 類別明細/, 'Must support Mode A 活動 / 類別明細');
  assert.match(pageCode, /全社綜合走勢/, 'Must support Mode B 全社綜合走勢');

  // Dynamic semester & Date filters
  assert.match(utilsCode, /generateSemesterOptions/, 'Must dynamically generate semester options');
  assert.match(utilsCode, /全期/, 'Semester filter should support 全期');
  assert.match(pageCode, /type="date"/, 'Must support custom start/end date inputs');

  // Charts integration
  assert.match(pageCode, /ExpectedVsReceivedBar/, 'Must include ExpectedVsReceivedBar');
  assert.match(pageCode, /StatusDonutChart/, 'Must include StatusDonutChart');
  assert.match(pageCode, /CategoryDonutChart/, 'Must include CategoryDonutChart');
  assert.match(pageCode, /RevenueTrendChart/, 'Must include RevenueTrendChart');

  // KPI cards
  assert.match(pageCode, /應收總額/, 'Must display 應收總額');
  assert.match(pageCode, /實收淨額/, 'Must display 實收淨額');
  assert.match(pageCode, /待核銷/, 'Must display 待核銷 / 異常待繳');
  assert.match(pageCode, /繳費達成率|達成率/, 'Must display 達成率');

  // Unpaid roster & reminder
  assert.match(pageCode, /發送提醒/, 'Must have 發送提醒 button');

  // CSV export with UTF-8 BOM & friendly print
  assert.match(utilsCode, /\\uFEFF/, 'CSV export must include UTF-8 BOM \\uFEFF');
  assert.match(exportCode, /財務報表_/, 'CSV filename must start with 財務報表_');
  assert.match(pageCode, /window\.print/, 'Must support window.print()');
});

test('Finance dashboard and export modal contain no emojis in code or comments', () => {
  const files = [
    'src/pages/web-admin/WebAdminFinance.tsx',
    'src/components/admin/FinanceExportPreviewModal.tsx',
    'src/components/admin/FinanceVerifyDrawer.tsx',
  ];
  const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u;
  for (const file of files) {
    const code = fs.readFileSync(file, 'utf8');
    assert.ok(!emojiRegex.test(code), `No emojis allowed in ${file}`);
  }
});

test('webAdmin.css contains supporting styles for finance dashboard and print layout', () => {
  const css = fs.readFileSync('src/pages/web-admin/webAdmin.css', 'utf8');
  assert.match(css, /\.wa-finance-control-bar/, 'CSS should define .wa-finance-control-bar');
  assert.match(css, /@media print/, 'CSS should define @media print styles');
});
