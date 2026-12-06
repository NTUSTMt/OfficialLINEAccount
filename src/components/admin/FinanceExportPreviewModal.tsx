import React, { useMemo, useState, useEffect } from 'react';
import { X, Download, Printer, FileSpreadsheet, Info, Check } from 'lucide-react';
import type { AdminFinanceItem } from '../../types/admin';
import {
  EXPORT_COLUMN_DEFS,
  buildFinanceCsvContent,
  getCategoryLabel,
  getStatusShortLabel,
  isDiscrepancyStatus,
  isRefundStatus,
} from '../../utils/financeReportUtils';

export interface FinanceExportPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: AdminFinanceItem[];
  scopeTitle: string;
  periodLabel: string;
  defaultMode?: 'csv' | 'print';
  onPrint: () => void;
}

export const FinanceExportPreviewModal: React.FC<FinanceExportPreviewModalProps> = ({
  isOpen,
  onClose,
  items,
  scopeTitle,
  periodLabel,
  defaultMode = 'csv',
  onPrint,
}) => {
  const [exportMode, setExportMode] = useState<'csv' | 'print'>(defaultMode);
  const [selectedColumns, setSelectedColumns] = useState<string[]>(() =>
    EXPORT_COLUMN_DEFS.map((c) => c.key)
  );

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const previewRows = useMemo(() => items.slice(0, 5), [items]);
  const todayStamp = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const fileName = `財務報表_${todayStamp}.csv`;

  const toggleColumn = (key: string) => {
    setSelectedColumns((prev) => {
      if (prev.includes(key)) {
        if (prev.length <= 1) return prev;
        return prev.filter((k) => k !== key);
      }
      return [...prev, key];
    });
  };

  const handleConfirmExport = () => {
    if (exportMode === 'print') {
      onClose();
      setTimeout(() => {
        onPrint();
      }, 60);
      return;
    }

    const csvContent = buildFinanceCsvContent(items, selectedColumns);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onClose();
  };

  if (!isOpen) return null;

  const getBadgeClass = (item: AdminFinanceItem): string => {
    if (item.status === '已核銷 Confirmed') return 'web-admin-badge-success';
    if (item.status === '待確認 Checking') return 'web-admin-badge-warning';
    if (isDiscrepancyStatus(item.status)) return 'web-admin-badge-danger';
    if (isRefundStatus(item.status)) {
      return item.refund_status === '已退款 Refunded'
        ? 'web-admin-badge-neutral'
        : 'web-admin-badge-info';
    }
    return 'web-admin-badge-danger';
  };

  const activePreviewCols = EXPORT_COLUMN_DEFS.filter((c) =>
    selectedColumns.includes(c.key)
  );

  return (
    <div className="wa-export-modal-backdrop wa-no-print" onClick={onClose}>
      <div className="wa-export-modal" onClick={(e) => e.stopPropagation()}>
        <div className="wa-export-modal-header">
          <div>
            <h3 className="wa-export-modal-title">匯出報表預覽</h3>
            <div className="wa-export-modal-sub">
              {scopeTitle} · {periodLabel}
            </div>
          </div>
          <button
            type="button"
            className="wa-drawer-close-btn"
            onClick={onClose}
            aria-label="關閉預覽"
          >
            <X size={18} />
          </button>
        </div>

        <div className="wa-export-modal-bar">
          <div className="wa-segmented-control">
            <button
              type="button"
              className={`wa-segmented-btn ${exportMode === 'csv' ? 'active' : ''}`}
              onClick={() => setExportMode('csv')}
            >
              <FileSpreadsheet size={14} />
              <span>CSV 試算表 (UTF-8 BOM)</span>
            </button>
            <button
              type="button"
              className={`wa-segmented-btn ${exportMode === 'print' ? 'active' : ''}`}
              onClick={() => setExportMode('print')}
            >
              <Printer size={14} />
              <span>友善列印 / PDF 報表</span>
            </button>
          </div>

          <div className="wa-export-meta-pills">
            <span className="web-admin-badge web-admin-badge-neutral">
              共 {items.length} 筆紀錄
            </span>
            {exportMode === 'csv' && (
              <span className="web-admin-badge web-admin-badge-success" style={{ fontFamily: 'monospace' }}>
                {fileName}
              </span>
            )}
          </div>
        </div>

        {exportMode === 'csv' ? (
          <>
            <div className="wa-export-cols-section">
              <div className="wa-export-section-label">匯出欄位設定</div>
              <div className="wa-export-cols-grid">
                {EXPORT_COLUMN_DEFS.map((col) => {
                  const checked = selectedColumns.includes(col.key);
                  return (
                    <button
                      key={col.key}
                      type="button"
                      className={`wa-export-col-chip ${checked ? 'checked' : ''}`}
                      onClick={() => toggleColumn(col.key)}
                    >
                      <span className="wa-export-chip-box">
                        {checked && <Check size={11} strokeWidth={3} />}
                      </span>
                      <span>{col.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="wa-export-preview-section">
              <div className="wa-export-preview-header">
                <span className="wa-export-section-label" style={{ marginBottom: 0 }}>
                  資料預覽（前 {previewRows.length} 筆）
                </span>
                <span className="wa-export-preview-hint">
                  顯示前 {previewRows.length} 筆預覽，完整檔案將包含 {items.length} 筆紀錄
                </span>
              </div>

              <div className="wa-export-table-wrap">
                <table className="wa-export-preview-table">
                  <thead>
                    <tr>
                      {activePreviewCols.map((col) => (
                        <th key={col.key}>{col.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.length === 0 ? (
                      <tr>
                        <td colSpan={activePreviewCols.length} style={{ textAlign: 'center', color: 'var(--wa-text-muted)', padding: '24px' }}>
                          目前篩選條件下無可匯出之資料列
                        </td>
                      </tr>
                    ) : (
                      previewRows.map((it) => (
                        <tr key={`${it.sourceType}_${it.id}`}>
                          {activePreviewCols.map((col) => {
                            switch (col.key) {
                              case 'id':
                                return (
                                  <td key={col.key} style={{ fontFamily: 'monospace' }}>
                                    {it.id}
                                  </td>
                                );
                              case 'name':
                                return <td key={col.key} style={{ fontWeight: 600 }}>{it.name}</td>;
                              case 'category':
                                return <td key={col.key}>{getCategoryLabel(it.itemCategory)}</td>;
                              case 'type':
                                return <td key={col.key}>{it.type}</td>;
                              case 'amount':
                                return (
                                  <td key={col.key} className="wa-tabular-nums" style={{ fontWeight: 600 }}>
                                    NT$ {Number(it.amount || 0).toLocaleString()}
                                  </td>
                                );
                              case 'status':
                                return (
                                  <td key={col.key}>
                                    <span className={`web-admin-badge ${getBadgeClass(it)}`}>
                                      {getStatusShortLabel(it)}
                                    </span>
                                  </td>
                                );
                              case 'bank_last5':
                                return (
                                  <td key={col.key} style={{ fontFamily: 'monospace' }}>
                                    {it.bank_last5 || '—'}
                                  </td>
                                );
                              case 'created_at':
                                return (
                                  <td key={col.key} className="wa-tabular-nums">
                                    {it.created_at
                                      ? new Date(it.created_at).toLocaleString('zh-TW', { hour12: false })
                                      : '—'}
                                  </td>
                                );
                              case 'notes':
                                return (
                                  <td key={col.key} style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {it.discrepancy_note || it.refund_reason || it.officer_notes || it.notes || '—'}
                                  </td>
                                );
                            }
                          })}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          <div className="wa-export-print-info">
            <Printer size={28} style={{ color: 'var(--wa-primary)' }} />
            <div style={{ fontWeight: 600, color: 'var(--wa-text)' }}>
              準備開啟友善列印 / PDF 報表視圖
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--wa-text-muted)', maxWidth: 460 }}>
              將自動隱藏導覽列與篩選按鈕，以高對比 A4 排版列印目前「{scopeTitle}」的 KPI 指標、圖表分析與對帳清單（共 {items.length} 筆）。
            </div>
          </div>
        )}

        <div className="wa-export-modal-footer">
          <div className="wa-export-bom-note">
            <Info size={14} />
            <span>
              {exportMode === 'csv'
                ? '已啟用 UTF-8 BOM 編碼，防止 Excel 開啟中文亂碼'
                : '於瀏覽器列印視窗選擇「另存為 PDF」即可保存報表檔案'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className="web-admin-btn web-admin-btn-secondary"
              onClick={onClose}
            >
              取消
            </button>
            <button
              type="button"
              className="web-admin-btn web-admin-btn-primary"
              onClick={handleConfirmExport}
              disabled={exportMode === 'csv' && items.length === 0}
            >
              {exportMode === 'csv' ? <Download size={14} /> : <Printer size={14} />}
              <span>{exportMode === 'csv' ? '確認匯出 CSV' : '開啟列印視窗'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
