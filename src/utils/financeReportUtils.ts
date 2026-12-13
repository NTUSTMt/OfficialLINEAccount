import type { AdminFinanceItem, FinancePaymentStatus } from '../types/admin';

export interface SemesterOption {
  key: string;
  label: string;
  startDate?: string;
  endDate?: string;
}

export function generateSemesterOptions(
  now: Date = new Date(),
  minAcademicYear: number = 112
): SemesterOption[] {
  const year = now.getFullYear();
  const month = now.getMonth() + 1;

  let currentRocYear: number;
  let currentTerm: 1 | 2;
  if (month >= 8) {
    currentRocYear = year - 1911;
    currentTerm = 1;
  } else if (month === 1) {
    currentRocYear = year - 1912;
    currentTerm = 1;
  } else {
    currentRocYear = year - 1912;
    currentTerm = 2;
  }

  const options: SemesterOption[] = [{ key: 'all', label: '全期' }];

  for (let y = currentRocYear; y >= minAcademicYear; y--) {
    const maxTerm: 1 | 2 = y === currentRocYear ? currentTerm : 2;
    for (let t = maxTerm; t >= 1; t--) {
      const startDate = t === 1 ? `${y + 1911}-08-01` : `${y + 1912}-02-01`;
      const endDate = t === 1 ? `${y + 1912}-01-31` : `${y + 1912}-07-31`;
      options.push({
        key: `${y}-${t}`,
        label: `${y} - ${t}`,
        startDate,
        endDate,
      });
    }
  }

  options.push({ key: 'custom', label: '自訂區間' });
  return options;
}

export const SEMESTER_OPTIONS: SemesterOption[] = generateSemesterOptions();

export const DISCREPANCY_REASON_CHIPS = [
  '查無此筆入帳',
  '金額不符',
  '截圖模糊',
  '末五碼錯誤',
] as const;

export interface ExportColumnDef {
  key: 'id' | 'name' | 'category' | 'type' | 'amount' | 'status' | 'bank_last5' | 'created_at' | 'notes';
  label: string;
}

export const EXPORT_COLUMN_DEFS: ExportColumnDef[] = [
  { key: 'id', label: '流水號' },
  { key: 'name', label: '姓名' },
  { key: 'category', label: '類別' },
  { key: 'type', label: '項目明細' },
  { key: 'amount', label: '金額' },
  { key: 'status', label: '對帳核銷狀態' },
  { key: 'bank_last5', label: '銀行末五碼' },
  { key: 'created_at', label: '建立時間' },
  { key: 'notes', label: '備註說明' },
];

export function isDiscrepancyStatus(status?: string | null): boolean {
  return status === '繳費異常 Discrepancy' || status === '退件 Rejected';
}

export function isRefundStatus(status?: string | null): boolean {
  return status === '退款處理 Refund';
}

export function isVoidedStatus(status?: string | null): boolean {
  return status === '已作廢 Voided';
}

export function normalizeFinanceStatus(raw?: string | null): FinancePaymentStatus {
  if (raw === '已核銷 Confirmed') return '已核銷 Confirmed';
  if (raw === '繳費異常 Discrepancy') return '繳費異常 Discrepancy';
  if (raw === '退件 Rejected') return '退件 Rejected';
  if (raw === '退款處理 Refund') return '退款處理 Refund';
  if (raw === '已作廢 Voided') return '已作廢 Voided';
  if (raw === '待繳費 Unpaid' || (typeof raw === 'string' && raw.includes('待繳費'))) {
    return '待繳費 Unpaid';
  }
  return '待確認 Checking';
}

export function getStatusShortLabel(item: Pick<AdminFinanceItem, 'status' | 'refund_status'>): string {
  if (item.status === '已核銷 Confirmed') return '已核銷';
  if (item.status === '待確認 Checking') return '待確認';
  if (item.status === '待繳費 Unpaid') return '待繳費';
  if (isVoidedStatus(item.status)) return '已作廢';
  if (isDiscrepancyStatus(item.status)) return '繳費異常';
  if (isRefundStatus(item.status)) {
    return item.refund_status === '已退款 Refunded' ? '已退款' : '待退款';
  }
  return item.status;
}

export function getCategoryLabel(category?: string | null): string {
  if (category === 'activity') return '活動報名';
  if (category === 'equipment') return '裝備租借';
  if (category === 'membership') return '社籍社費';
  return '一般款項';
}

export function computeAmountDiscrepancy(
  declaredAmount: number,
  actualAmount?: number | null
): { diff: number; label: string; kind: 'short' | 'over' | 'match' | 'none' } {
  if (actualAmount === null || actualAmount === undefined || Number.isNaN(Number(actualAmount))) {
    return { diff: 0, label: '', kind: 'none' };
  }
  const declared = Number(declaredAmount) || 0;
  const actual = Number(actualAmount) || 0;
  const diff = actual - declared;
  if (diff < 0) {
    return {
      diff,
      label: `少繳 NT$ ${Math.abs(diff).toLocaleString()}（需補匯）`,
      kind: 'short',
    };
  }
  if (diff > 0) {
    return {
      diff,
      label: `溢繳 NT$ ${diff.toLocaleString()}（需退差額）`,
      kind: 'over',
    };
  }
  return {
    diff: 0,
    label: '實收金額相符',
    kind: 'match',
  };
}

export interface FinanceKpiSummary {
  expectedTotal: number;
  confirmedGrossTotal: number;
  refundedTotal: number;
  netConfirmedTotal: number;
  checkingTotal: number;
  unpaidTotal: number;
  discrepancyTotal: number;
  pendingRefundTotal: number;
  pendingTotal: number;
  completionRate: number;
  totalCount: number;
  confirmedCount: number;
  checkingCount: number;
  unpaidCount: number;
  voidedCount: number;
}

export function computeFinanceKpis(items: AdminFinanceItem[]): FinanceKpiSummary {
  let expectedTotal = 0;
  let confirmedGrossTotal = 0;
  let refundedTotal = 0;
  let checkingTotal = 0;
  let unpaidTotal = 0;
  let discrepancyTotal = 0;
  let pendingRefundTotal = 0;
  let confirmedCount = 0;
  let checkingCount = 0;
  let unpaidCount = 0;
  let voidedCount = 0;

  for (const it of items) {
    if (isVoidedStatus(it.status)) {
      voidedCount += 1;
      continue;
    }

    const amt = Number(it.amount) || 0;
    expectedTotal += amt;

    if (it.status === '已核銷 Confirmed') {
      confirmedGrossTotal += amt;
      confirmedCount += 1;
    } else if (isRefundStatus(it.status)) {
      confirmedCount += 1;
      const refAmt = it.refund_amount !== null && it.refund_amount !== undefined
        ? Number(it.refund_amount) || 0
        : amt;
      if (it.refund_status === '已退款 Refunded') {
        confirmedGrossTotal += amt;
        refundedTotal += refAmt;
      } else {
        confirmedGrossTotal += amt;
        pendingRefundTotal += refAmt;
      }
    } else if (isDiscrepancyStatus(it.status)) {
      discrepancyTotal += amt;
      unpaidCount += 1;
    } else if (it.status === '待確認 Checking') {
      checkingTotal += amt;
      checkingCount += 1;
    } else {
      unpaidTotal += amt;
      unpaidCount += 1;
    }
  }

  const netConfirmedTotal = Math.max(0, confirmedGrossTotal - refundedTotal);
  const pendingTotal = checkingTotal + unpaidTotal + discrepancyTotal;
  const effectiveExpected = Math.max(0, expectedTotal - refundedTotal);
  const completionRate =
    effectiveExpected > 0
      ? (netConfirmedTotal / effectiveExpected) * 100
      : pendingTotal === 0
        ? 100
        : 0;

  return {
    expectedTotal,
    confirmedGrossTotal,
    refundedTotal,
    netConfirmedTotal,
    checkingTotal,
    unpaidTotal,
    discrepancyTotal,
    pendingRefundTotal,
    pendingTotal,
    completionRate,
    totalCount: confirmedCount + checkingCount + unpaidCount,
    confirmedCount,
    checkingCount,
    unpaidCount,
    voidedCount,
  };
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(raw) && !/^-\d+(\.\d+)?$/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function buildFinanceCsvContent(
  items: AdminFinanceItem[],
  selectedColumnKeys: string[] = EXPORT_COLUMN_DEFS.map((c) => c.key)
): string {
  const cols = EXPORT_COLUMN_DEFS.filter((c) => selectedColumnKeys.includes(c.key));
  const activeCols = cols.length > 0 ? cols : EXPORT_COLUMN_DEFS;

  const headers = activeCols.map((c) => c.label);
  const rows = items.map((it) =>
    activeCols.map((col) => {
      switch (col.key) {
        case 'id':
          return escapeCsvCell(it.id);
        case 'name':
          return escapeCsvCell(it.name);
        case 'category':
          return escapeCsvCell(getCategoryLabel(it.itemCategory));
        case 'type':
          return escapeCsvCell(it.type);
        case 'amount':
          return Number(it.amount) || 0;
        case 'status':
          return escapeCsvCell(
            isRefundStatus(it.status) && it.refund_status
              ? `${it.status} (${it.refund_status})`
              : it.status
          );
        case 'bank_last5':
          return escapeCsvCell(it.bank_last5 || '');
        case 'created_at':
          return escapeCsvCell(it.created_at || '');
        case 'notes':
          return escapeCsvCell(
            [it.discrepancy_note, it.refund_reason, it.notes, it.officer_notes]
              .filter(Boolean)
              .join(' | ')
          );
      }
    })
  );

  return '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
}
