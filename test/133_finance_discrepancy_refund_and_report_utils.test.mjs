import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  computeAmountDiscrepancy,
  computeFinanceKpis,
  buildFinanceCsvContent,
  generateSemesterOptions,
  getStatusShortLabel,
  normalizeFinanceStatus,
  isDiscrepancyStatus,
  isRefundStatus,
  isVoidedStatus,
} from '../src/utils/financeReportUtils.ts';

test('computeAmountDiscrepancy calculates short, over, match, and empty amounts', () => {
  const short = computeAmountDiscrepancy(850, 800);
  assert.equal(short.diff, -50);
  assert.equal(short.kind, 'short');
  assert.match(short.label, /少繳 NT\$ 50/);

  const over = computeAmountDiscrepancy(850, 900);
  assert.equal(over.diff, 50);
  assert.equal(over.kind, 'over');
  assert.match(over.label, /溢繳 NT\$ 50/);

  const match = computeAmountDiscrepancy(850, 850);
  assert.equal(match.diff, 0);
  assert.equal(match.kind, 'match');

  const none = computeAmountDiscrepancy(850, null);
  assert.equal(none.kind, 'none');
});

test('computeFinanceKpis deducts completed refunds into netConfirmedTotal and tracks discrepancy/pending', () => {
  const items = [
    { id: '1', name: 'A', type: '裝備', amount: 1000, status: '已核銷 Confirmed', created_at: '2025-04-01', sourceType: 'payment', itemCategory: 'equipment' },
    { id: '2', name: 'B', type: '裝備', amount: 850, status: '退款處理 Refund', refund_status: '已退款 Refunded', refund_amount: 850, created_at: '2025-04-02', sourceType: 'payment', itemCategory: 'equipment' },
    { id: '3', name: 'C', type: '裝備', amount: 500, status: '退款處理 Refund', refund_status: '已退款 Refunded', refund_amount: 300, created_at: '2025-04-03', sourceType: 'payment', itemCategory: 'equipment' },
    { id: '4', name: 'D', type: '裝備', amount: 400, status: '繳費異常 Discrepancy', created_at: '2025-04-04', sourceType: 'payment', itemCategory: 'equipment' },
    { id: '5', name: 'E', type: '裝備', amount: 600, status: '待確認 Checking', created_at: '2025-04-05', sourceType: 'payment', itemCategory: 'equipment' },
    { id: '6', name: 'F', type: '裝備', amount: 200, status: '待繳費 Unpaid', created_at: '2025-04-06', sourceType: 'payment', itemCategory: 'equipment' },
  ];

  const kpi = computeFinanceKpis(items);
  assert.equal(kpi.expectedTotal, 3550);
  assert.equal(kpi.confirmedGrossTotal, 2350);
  assert.equal(kpi.refundedTotal, 1150);
  assert.equal(kpi.netConfirmedTotal, 1200);
  assert.equal(kpi.discrepancyTotal, 400);
  assert.equal(kpi.checkingTotal, 600);
  assert.equal(kpi.unpaidTotal, 200);
  assert.equal(kpi.pendingTotal, 1200);
  assert.equal(kpi.totalCount, 6);
  assert.equal(kpi.confirmedCount, 3);
  assert.equal(kpi.checkingCount, 1);
  assert.equal(kpi.unpaidCount, 2);
  assert.equal(kpi.confirmedCount + kpi.checkingCount + kpi.unpaidCount, kpi.totalCount);
  assert.equal(isDiscrepancyStatus('繳費異常 Discrepancy'), true);
  assert.equal(isDiscrepancyStatus('退件 Rejected'), true);
  assert.equal(isRefundStatus('退款處理 Refund'), true);
});

test('generateSemesterOptions computes compact current Taiwan academic semester from Date', () => {
  const dec2026 = generateSemesterOptions(new Date('2026-12-06T00:00:00Z'));
  assert.equal(dec2026[0].label, '全期');
  assert.equal(dec2026[1].key, '115-1');
  assert.equal(dec2026[1].label, '115 - 1');
  assert.equal(dec2026[1].startDate, '2026-08-01');
  assert.equal(dec2026[1].endDate, '2027-01-31');
  assert.equal(dec2026[dec2026.length - 1].label, '自訂區間');

  const may2026 = generateSemesterOptions(new Date('2026-05-15T00:00:00Z'));
  assert.equal(may2026[1].key, '114-2');
  assert.equal(may2026[1].label, '114 - 2');

  const jan2026 = generateSemesterOptions(new Date('2026-01-15T00:00:00Z'));
  assert.equal(jan2026[1].key, '114-1');
  assert.equal(jan2026[1].label, '114 - 1');
});

test('buildFinanceCsvContent includes UTF-8 BOM, selected columns, and escapes quotes', () => {
  const csv = buildFinanceCsvContent(
    [
      {
        id: 'PAY_01',
        name: '劉"宇軒',
        type: '裝備租借',
        amount: 850,
        status: '繳費異常 Discrepancy',
        bank_last5: '44910',
        created_at: '2025-04-11T19:42:18Z',
        discrepancy_note: '金額不符',
        sourceType: 'payment',
        itemCategory: 'equipment',
      },
    ],
    ['id', 'name', 'amount', 'status', 'notes']
  );

  assert.ok(csv.startsWith('\uFEFF'), 'CSV must start with UTF-8 BOM');
  assert.match(csv, /^"流水號"|流水號,姓名,金額,對帳核銷狀態,備註說明/);
  assert.match(csv, /"劉""宇軒"/);
  assert.match(csv, /"金額不符"/);
});

test('FinanceVerifyDrawer implements 5-state control, custom discrepancy input, Google Drive upload, notification checkbox, and omits reminder footer button', () => {
  const code = fs.readFileSync('src/components/admin/FinanceVerifyDrawer.tsx', 'utf8');
  assert.match(code, /待繳費/);
  assert.match(code, /待確認/);
  assert.match(code, /已核銷/);
  assert.match(code, /繳費異常/);
  assert.match(code, /退款處理/);
  assert.match(code, /輸入其他異常原因或補充說明/);
  assert.match(code, /upload_drive_file/);
  assert.match(code, /已通知社員/);
  assert.doesNotMatch(code, /發送催繳提醒/);
});

test('FinanceExportPreviewModal and WebAdminFinance integrate preview modal, bottom view toggle, and non-activity scope selector', () => {
  const modalCode = fs.readFileSync('src/components/admin/FinanceExportPreviewModal.tsx', 'utf8');
  assert.match(modalCode, /匯出報表預覽/);
  assert.match(modalCode, /CSV 試算表 \(UTF-8 BOM\)/);
  assert.match(modalCode, /匯出欄位設定/);

  const pageCode = fs.readFileSync('src/pages/web-admin/WebAdminFinance.tsx', 'utf8');
  assert.match(pageCode, /異常與待核帳/);
  assert.match(pageCode, /完整明細表格/);
  assert.match(pageCode, /裝備租借（非活動類別）/);
  assert.match(pageCode, /實收淨額/);
  assert.match(pageCode, /FinanceVerifyDrawer/);
  assert.match(pageCode, /FinanceExportPreviewModal/);
  assert.equal(fs.existsSync('src/components/admin/FinanceReportDrawer.tsx'), false);
  assert.doesNotMatch(pageCode, /FinanceReportDrawer/);
  assert.doesNotMatch(pageCode, /財務分析報表/);
  assert.match(pageCode, /confirmed=\{kpiSummary\.confirmedCount\}/);
  assert.match(pageCode, /confirmedAmount=\{kpiSummary\.netConfirmedTotal\}/);
});

test('StatusDonutChart displays record counts alongside NT$ amounts and excludes cancelled unpaid loans', () => {
  const chartCode = fs.readFileSync('src/components/admin/FinanceReportCharts.tsx', 'utf8');
  assert.match(chartCode, /confirmedAmount\?: number/);
  assert.match(chartCode, /wa-donut-legend-amount/);
  assert.match(chartCode, /共 \{computedTotal\} 筆記錄/);

  const migrationSql = fs.readFileSync(
    'supabase/migrations/20261206_add_payment_discrepancy_and_refund_fields.sql',
    'utf8'
  );
  const schemaSql = fs.readFileSync('supabase/schema/05_finance_and_payments.sql', 'utf8');
  const clientCode = fs.readFileSync('src/utils/supabaseClient.ts', 'utf8');
  assert.match(migrationSql, /l\.status NOT IN \('已取消 Cancelled', '已取消 \(待退款\)'\)/);
  assert.match(schemaSql, /l\.status NOT IN \('已取消 Cancelled', '已取消 \(待退款\)'\)/);
  assert.match(clientCode, /cancelledNoRefundIds/);
});

test('已作廢 Voided is excluded from KPIs and complete finance state machine SQL covers all lifecycle gaps', () => {
  const items = [
    { id: '1', name: 'A', type: '活動', amount: 1000, status: '已核銷 Confirmed', created_at: '2026-12-01', sourceType: 'payment', itemCategory: 'activity' },
    { id: '2', name: 'B', type: '裝備', amount: 850, status: '已作廢 Voided', created_at: '2026-12-02', sourceType: 'payment', itemCategory: 'equipment' },
  ];
  const kpi = computeFinanceKpis(items);
  assert.equal(kpi.expectedTotal, 1000);
  assert.equal(kpi.netConfirmedTotal, 1000);
  assert.equal(kpi.totalCount, 1);
  assert.equal(kpi.voidedCount, 1);
  assert.equal(isVoidedStatus('已作廢 Voided'), true);
  assert.equal(normalizeFinanceStatus('已作廢 Voided'), '已作廢 Voided');
  assert.equal(getStatusShortLabel({ status: '已作廢 Voided', refund_status: null }), '已作廢');

  const drawerCode = fs.readFileSync('src/components/admin/FinanceVerifyDrawer.tsx', 'utf8');
  assert.match(drawerCode, /已作廢 Voided/);
  assert.match(drawerCode, /儲存作廢設定/);

  const stateSql = fs.readFileSync(
    'supabase/migrations/20261206_complete_finance_state_machine.sql',
    'utf8'
  );
  assert.match(stateSql, /ALTER TABLE public\.event_signups[\s\S]*refund_needed BOOLEAN/);
  assert.match(stateSql, /'已繳費 Paid', '待確認 Checking'/);
  assert.match(stateSql, /status = '已作廢 Voided'/);
  assert.match(stateSql, /WHEN COALESCE\(e\.fee, 0\) = 0 THEN '已核銷 Confirmed'/);
  assert.match(stateSql, /is_official_member = FALSE/);

  const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u;
  assert.ok(!emojiRegex.test(stateSql), 'SQL migration must contain no emojis');
});

test('New finance files and SQL migration contain no emojis', () => {
  const files = [
    'src/utils/financeReportUtils.ts',
    'src/components/admin/FinanceExportPreviewModal.tsx',
    'src/components/admin/FinanceVerifyDrawer.tsx',
    'src/pages/web-admin/WebAdminFinance.tsx',
    'src/pages/web-admin/webAdmin.css',
    'supabase/migrations/20261206_add_payment_discrepancy_and_refund_fields.sql',
    'test/133_finance_discrepancy_refund_and_report_utils.test.mjs',
  ];
  const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u;
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    assert.ok(!emojiRegex.test(content), `檔案 ${file} 不得包含任何 Emoji`);
  }
});
