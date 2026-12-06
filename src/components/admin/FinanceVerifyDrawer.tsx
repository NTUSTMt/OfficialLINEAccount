import React, { useState, useRef } from 'react';
import {
  X,
  Copy,
  Check,
  ExternalLink,
  ZoomIn,
  ZoomOut,
  Upload,
  Eye,
  Trash2,
  AlertCircle,
  Loader2,
  FileImage,
  Package,
} from 'lucide-react';
import type { AdminFinanceItem, FinancePaymentStatus } from '../../types/admin';
import {
  DISCREPANCY_REASON_CHIPS,
  computeAmountDiscrepancy,
  getCategoryLabel,
  isDiscrepancyStatus,
  isRefundStatus,
  isVoidedStatus,
} from '../../utils/financeReportUtils';
import { GAS_API_URL, withAuthPayload } from '../../utils/api';
import { validateImageUploadFile, getDirectImageUrl } from '../../utils/image';

export interface FinanceVerifyDrawerProps {
  isOpen: boolean;
  item: AdminFinanceItem | null;
  officerUserId?: string;
  previewImageUrl: string | null;
  onSetPreviewImageUrl: (url: string | null) => void;
  // Form state managed by parent for clean persistence
  editStatus: FinancePaymentStatus;
  onChangeStatus: (status: FinancePaymentStatus) => void;
  editNotificationStatus: '未通知' | '已通知';
  onChangeNotificationStatus: (status: '未通知' | '已通知') => void;
  editOfficerNotes: string;
  onChangeOfficerNotes: (notes: string) => void;
  // Discrepancy state
  actualAmountInput: string;
  onChangeActualAmountInput: (val: string) => void;
  discrepancyReasons: string[];
  onChangeDiscrepancyReasons: (reasons: string[]) => void;
  discrepancyNote: string;
  onChangeDiscrepancyNote: (val: string) => void;
  sendDiscrepancyNotice: boolean;
  onChangeSendDiscrepancyNotice: (checked: boolean) => void;
  // Refund state
  refundStatus: '待退款 Refund Pending' | '已退款 Refunded';
  onChangeRefundStatus: (status: '待退款 Refund Pending' | '已退款 Refunded') => void;
  refundAmountInput: string;
  onChangeRefundAmountInput: (val: string) => void;
  refundMethod: '銀行轉帳' | '現金';
  onChangeRefundMethod: (method: '銀行轉帳' | '現金') => void;
  refundReason: string;
  onChangeRefundReason: (val: string) => void;
  refundedAtInput: string;
  onChangeRefundedAtInput: (val: string) => void;
  refundProofUrl: string;
  onChangeRefundProofUrl: (url: string) => void;
  // Actions
  isSaving: boolean;
  onClose: () => void;
  onSave: () => void;
  onOpenLoanDetail?: (item: AdminFinanceItem) => void;
  sideLoanNode?: React.ReactNode;
}

const STATUS_OPTIONS: Array<{ value: FinancePaymentStatus; label: string }> = [
  { value: '待繳費 Unpaid', label: '待繳費' },
  { value: '待確認 Checking', label: '待確認' },
  { value: '已核銷 Confirmed', label: '已核銷' },
  { value: '繳費異常 Discrepancy', label: '繳費異常' },
  { value: '退款處理 Refund', label: '退款處理' },
  { value: '已作廢 Voided', label: '已作廢' },
];

export const FinanceVerifyDrawer: React.FC<FinanceVerifyDrawerProps> = ({
  isOpen,
  item,
  officerUserId,
  previewImageUrl,
  onSetPreviewImageUrl,
  editStatus,
  onChangeStatus,
  editNotificationStatus,
  onChangeNotificationStatus,
  editOfficerNotes,
  onChangeOfficerNotes,
  actualAmountInput,
  onChangeActualAmountInput,
  discrepancyReasons,
  onChangeDiscrepancyReasons,
  discrepancyNote,
  onChangeDiscrepancyNote,
  sendDiscrepancyNotice,
  onChangeSendDiscrepancyNotice,
  refundStatus,
  onChangeRefundStatus,
  refundAmountInput,
  onChangeRefundAmountInput,
  refundMethod,
  onChangeRefundMethod,
  refundReason,
  onChangeRefundReason,
  refundedAtInput,
  onChangeRefundedAtInput,
  refundProofUrl,
  onChangeRefundProofUrl,
  isSaving,
  onClose,
  onSave,
  onOpenLoanDetail,
  sideLoanNode,
}) => {
  const [zoomPercent, setZoomPercent] = useState(100);
  const [copiedLast5, setCopiedLast5] = useState(false);
  const [uploadingRefundProof, setUploadingRefundProof] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const refundFileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen || !item) return null;

  const isDiscrepancy = isDiscrepancyStatus(editStatus);
  const isRefund = isRefundStatus(editStatus);
  const isVoided = isVoidedStatus(editStatus);
  const declaredAmount = Number(item.amount) || 0;
  const parsedActualAmount =
    actualAmountInput.trim() === '' ? null : Number(actualAmountInput);
  const discrepancyCalc = computeAmountDiscrepancy(declaredAmount, parsedActualAmount);

  const parsedRefundAmount =
    refundAmountInput.trim() === '' ? declaredAmount : Number(refundAmountInput) || 0;
  const isFullRefund = parsedRefundAmount === declaredAmount;

  const handleCopyLast5 = async () => {
    if (!item.bank_last5) return;
    try {
      await navigator.clipboard.writeText(item.bank_last5);
      setCopiedLast5(true);
      setTimeout(() => setCopiedLast5(false), 1800);
    } catch {
      // Clipboard unavailable in restricted browser context
    }
  };

  const toggleDiscrepancyChip = (chip: string) => {
    const exists = discrepancyReasons.includes(chip);
    const next = exists
      ? discrepancyReasons.filter((r) => r !== chip)
      : [...discrepancyReasons, chip];
    onChangeDiscrepancyReasons(next);
    if (!exists && !discrepancyNote.includes(chip)) {
      onChangeDiscrepancyNote(
        discrepancyNote.trim() ? `${discrepancyNote.trim()}；${chip}` : chip
      );
    }
  };

  // 複用社員繳費 (Payment.tsx) 之 Google Drive 上傳流程上傳退款憑證截圖
  const handleRefundProofFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const validation = validateImageUploadFile(file, 10 * 1024 * 1024);
    if (!validation.valid) {
      setUploadError(validation.error || '檔案格式不符或檔案過大（超過 10MB），請選擇合法的圖片');
      e.target.value = '';
      return;
    }

    setUploadError(null);
    setUploadingRefundProof(true);

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = async () => {
        try {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const maxSize = 2048;

          if (width > height) {
            if (width > maxSize) {
              height = Math.round((height * maxSize) / width);
              width = maxSize;
            }
          } else if (height > maxSize) {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            throw new Error('圖片解析失敗，請重試或更換照片格式');
          }
          ctx.drawImage(img, 0, 0, width, height);
          const base64 = canvas.toDataURL('image/jpeg', 0.88);
          const nameParts = file.name.split('.');
          nameParts[nameParts.length - 1] = 'jpg';
          const newName = `refund_${item.id}_${nameParts.join('.')}`;

          const uploadRes = await fetch(GAS_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify(
              withAuthPayload({
                action: 'upload_drive_file',
                userId: officerUserId || 'OFFICER_WEB_ADMIN',
                folderType: 'payments',
                files: [{ base64, name: newName }],
              })
            ),
          });
          const uploadResult = await uploadRes.json();
          const validUrls =
            uploadResult.urls ||
            uploadResult.uploadedUrls ||
            (uploadResult.imageUrl ? [uploadResult.imageUrl] : []);
          if (uploadResult.status === 'success' && Array.isArray(validUrls) && validUrls.length > 0) {
            onChangeRefundProofUrl(validUrls[0]);
          } else {
            throw new Error(
              uploadResult.message || uploadResult.error || 'Google Drive 照片上傳未回傳有效連結'
            );
          }
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          setUploadError(`上傳退款憑證失敗: ${msg}`);
        } finally {
          setUploadingRefundProof(false);
          if (refundFileInputRef.current) {
            refundFileInputRef.current.value = '';
          }
        }
      };
      img.onerror = () => {
        setUploadError('無法讀取該圖片內容，請確認檔案格式是否正確');
        setUploadingRefundProof(false);
      };
      img.src = event.target?.result as string;
    };
    reader.onerror = () => {
      setUploadError('讀取圖片檔案失敗，請稍後重試');
      setUploadingRefundProof(false);
    };
    reader.readAsDataURL(file);
  };

  const categoryTagClass =
    item.itemCategory === 'activity'
      ? 'wa-tag wa-tag-activity'
      : item.itemCategory === 'equipment'
        ? 'wa-tag wa-tag-equipment'
        : item.itemCategory === 'membership'
          ? 'wa-tag wa-tag-membership'
          : 'wa-tag wa-tag-general';

  const activeSaveLabel = isRefund
    ? '儲存退款紀錄'
    : isDiscrepancy
      ? '儲存異常紀錄'
      : isVoided
        ? '儲存作廢設定'
        : '儲存變更';

  const displayPreviewUrl = previewImageUrl ? getDirectImageUrl(previewImageUrl) : null;

  return (
    <div className="wa-drawer-backdrop" onClick={onClose}>
      {/* 左側並排懸浮大圖檢視面板 */}
      {displayPreviewUrl && (
        <div
          className="wa-drawer-side-preview"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="wa-drawer-side-preview-header">
            <span style={{ fontSize: '0.95rem', fontWeight: 700 }}>
              匯款證明大圖檢視
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div className="wa-zoom-controls">
                <button
                  type="button"
                  className="wa-zoom-btn"
                  onClick={() => setZoomPercent((z) => Math.max(50, z - 25))}
                  title="縮小"
                >
                  <ZoomOut size={13} />
                </button>
                <span className="wa-zoom-label">{zoomPercent}%</span>
                <button
                  type="button"
                  className="wa-zoom-btn"
                  onClick={() => setZoomPercent((z) => Math.min(200, z + 25))}
                  title="放大"
                >
                  <ZoomIn size={13} />
                </button>
              </div>
              <a
                href={displayPreviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="web-admin-btn web-admin-btn-secondary"
                style={{ padding: '4px 10px', fontSize: '0.78rem', textDecoration: 'none' }}
              >
                <ExternalLink size={12} />
                <span>新分頁開啟原圖</span>
              </a>
              <button
                type="button"
                className="wa-drawer-close-btn"
                onClick={() => onSetPreviewImageUrl(null)}
                aria-label="關閉大圖檢視"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="wa-drawer-side-preview-body">
            <img
              src={displayPreviewUrl}
              alt="匯款證明大圖預覽"
              className="wa-drawer-side-preview-img"
              style={{
                transform: `scale(${zoomPercent / 100})`,
                transformOrigin: 'center center',
                transition: 'transform 0.15s ease',
              }}
            />
          </div>
        </div>
      )}

      {/* 裝備借用明細並排面板（若有展開） */}
      {sideLoanNode}

      {/* 右側主懸浮核銷抽屜 */}
      <div
        className="wa-drawer-panel"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="wa-drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h2 className="wa-drawer-title">款項詳情與核銷編輯</h2>
            <span className="wa-order-id-chip">{item.id}</span>
          </div>
          <button
            type="button"
            className="wa-drawer-close-btn"
            onClick={onClose}
            aria-label="關閉抽屜"
          >
            <X size={18} />
          </button>
        </div>

        <div className="wa-drawer-body wa-verify-drawer-body">
          {/* 頂部交叉核對摘要列 */}
          <div className="wa-crosscheck-strip">
            <div className="wa-crosscheck-col">
              <div className="wa-crosscheck-label">申報金額</div>
              <div className="wa-crosscheck-value wa-tabular-nums">
                NT$ {declaredAmount.toLocaleString()}
              </div>
            </div>
            <div className="wa-crosscheck-divider" />
            <div className="wa-crosscheck-col">
              <div className="wa-crosscheck-label">帳號末五碼</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="wa-crosscheck-value" style={{ fontFamily: 'monospace' }}>
                  {item.bank_last5 || '未提供'}
                </span>
                {item.bank_last5 && (
                  <button
                    type="button"
                    className="wa-icon-action-btn"
                    onClick={handleCopyLast5}
                    title="複製帳號末五碼"
                    style={{ padding: 4 }}
                  >
                    {copiedLast5 ? <Check size={14} style={{ color: 'var(--wa-primary)' }} /> : <Copy size={14} />}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 結構化 Key-Value 細線列表（無重複類別標籤） */}
          <div className="wa-kv-list">
            <div className="wa-kv-row">
              <span className="wa-kv-key">繳費人</span>
              <span className="wa-kv-val" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <span className="wa-avatar-initial">{(item.name || '?').slice(0, 1)}</span>
                <span style={{ fontWeight: 600 }}>{item.name}</span>
              </span>
            </div>
            <div className="wa-kv-row">
              <span className="wa-kv-key">款項類別</span>
              <span className="wa-kv-val">
                <span className={categoryTagClass} style={{ marginRight: 0 }}>
                  {getCategoryLabel(item.itemCategory)}
                </span>
              </span>
            </div>
            <div className="wa-kv-row">
              <span className="wa-kv-key">關聯單據</span>
              <span className="wa-kv-val" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <span>{item.type}</span>
                {item.itemCategory === 'equipment' && onOpenLoanDetail && (
                  <button
                    type="button"
                    className="wa-inline-link-btn"
                    onClick={() => onOpenLoanDetail(item)}
                    title="展開裝備租借明細"
                  >
                    <Package size={13} />
                    <span>借用明細</span>
                  </button>
                )}
              </span>
            </div>
            <div className="wa-kv-row">
              <span className="wa-kv-key">申報時間</span>
              <span className="wa-kv-val wa-tabular-nums">
                {item.created_at
                  ? new Date(item.created_at).toLocaleString('zh-TW', { hour12: false })
                  : '—'}
              </span>
            </div>
            {item.proof_image_url && (
              <div className="wa-kv-row">
                <span className="wa-kv-key">匯款憑證</span>
                <span className="wa-kv-val">
                  <button
                    type="button"
                    className="wa-inline-link-btn"
                    onClick={() =>
                      onSetPreviewImageUrl(
                        previewImageUrl === item.proof_image_url
                          ? null
                          : item.proof_image_url || null
                      )
                    }
                  >
                    <Eye size={13} />
                    <span>{previewImageUrl === item.proof_image_url ? '收合左側大圖' : '檢視匯款截圖'}</span>
                  </button>
                </span>
              </div>
            )}
          </div>

          {/* 六態分段對帳核銷狀態切換器 */}
          <div className="wa-verify-section">
            <label className="wa-form-label" style={{ marginBottom: 8 }}>
              對帳核銷狀態
            </label>
            <div className="wa-five-state-bar" role="radiogroup" aria-label="對帳核銷狀態">
              {STATUS_OPTIONS.map((opt) => {
                const isSelected =
                  opt.value === editStatus ||
                  (opt.value === '繳費異常 Discrepancy' && isDiscrepancyStatus(editStatus));
                const variantClass =
                  opt.value === '繳費異常 Discrepancy'
                    ? 'is-danger'
                    : opt.value === '退款處理 Refund'
                      ? 'is-info'
                      : opt.value === '已核銷 Confirmed'
                        ? 'is-success'
                        : opt.value === '待確認 Checking'
                          ? 'is-warning'
                          : 'is-neutral';

                return (
                  <button
                    key={opt.value}
                    type="button"
                    className={`wa-five-state-btn ${isSelected ? `active ${variantClass}` : ''}`}
                    onClick={() => onChangeStatus(opt.value)}
                  >
                    {isSelected && <Check size={12} strokeWidth={2.5} />}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {isVoided && (
            <div className="wa-contextual-panel wa-contextual-neutral">
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--wa-text)' }}>
                此筆款項將標記為「已作廢」
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--wa-text-muted)', lineHeight: 1.5 }}>
                儲存後將不計入應收總額、實收淨額與達成率統計，並將關聯之活動報名、裝備租借或社籍繳費狀態重設為未繳費。
              </div>
            </div>
          )}

          {/* 情境面板 A：繳費異常處理 */}
          {isDiscrepancy && (
            <div className="wa-contextual-panel wa-contextual-danger">
              <div className="wa-form-group">
                <label className="wa-form-label" style={{ color: '#991b1b' }}>
                  異常原因
                </label>
                <div className="wa-reason-chips-row">
                  {DISCREPANCY_REASON_CHIPS.map((chip) => {
                    const active = discrepancyReasons.includes(chip);
                    return (
                      <button
                        key={chip}
                        type="button"
                        className={`wa-reason-chip ${active ? 'active' : ''}`}
                        onClick={() => toggleDiscrepancyChip(chip)}
                      >
                        {chip}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  className="wa-form-input"
                  value={discrepancyNote}
                  onChange={(e) => onChangeDiscrepancyNote(e.target.value)}
                  placeholder="輸入其他異常原因或補充說明（例如：轉帳截圖未顯示時間）..."
                />
              </div>

              <div className="wa-form-group">
                <label className="wa-form-label" style={{ color: '#991b1b' }}>
                  實際入帳金額（選填）
                </label>
                <div className="wa-actual-amount-row">
                  <input
                    type="number"
                    min={0}
                    className="wa-form-input wa-tabular-nums"
                    style={{ width: 140 }}
                    value={actualAmountInput}
                    onChange={(e) => onChangeActualAmountInput(e.target.value)}
                    placeholder={`應繳 ${declaredAmount}`}
                  />
                  {discrepancyCalc.kind !== 'none' && (
                    <span
                      className={`wa-diff-pill ${
                        discrepancyCalc.kind === 'short'
                          ? 'short'
                          : discrepancyCalc.kind === 'over'
                            ? 'over'
                            : 'match'
                      }`}
                    >
                      {discrepancyCalc.label}
                    </span>
                  )}
                </div>
              </div>

              <label className="wa-inline-checkbox-row" style={{ marginTop: 2 }}>
                <input
                  type="checkbox"
                  className="wa-checkbox"
                  checked={sendDiscrepancyNotice}
                  onChange={(e) => onChangeSendDiscrepancyNotice(e.target.checked)}
                />
                <span>儲存後發送異常補件通知（附原因與差額）</span>
              </label>
            </div>
          )}

          {/* 情境面板 B：退款處理 */}
          {isRefund && (
            <div className="wa-contextual-panel wa-contextual-info">
              <div className="wa-form-group">
                <label className="wa-form-label" style={{ color: '#1e3a8a' }}>
                  退款進度
                </label>
                <div className="wa-segmented-control" style={{ alignSelf: 'flex-start' }}>
                  <button
                    type="button"
                    className={`wa-segmented-btn ${refundStatus === '待退款 Refund Pending' ? 'active' : ''}`}
                    onClick={() => onChangeRefundStatus('待退款 Refund Pending')}
                  >
                    待退款
                  </button>
                  <button
                    type="button"
                    className={`wa-segmented-btn ${refundStatus === '已退款 Refunded' ? 'active' : ''}`}
                    onClick={() => {
                      onChangeRefundStatus('已退款 Refunded');
                      if (!refundedAtInput) {
                        const now = new Date();
                        const localIso = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
                          .toISOString()
                          .slice(0, 16);
                        onChangeRefundedAtInput(localIso);
                      }
                    }}
                  >
                    已退款
                  </button>
                </div>
              </div>

              <div className="wa-refund-grid-2">
                <div className="wa-form-group">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <label className="wa-form-label" style={{ color: '#1e3a8a' }}>
                      實退金額
                    </label>
                    <button
                      type="button"
                      className="wa-inline-link-btn"
                      onClick={() => onChangeRefundAmountInput(String(declaredAmount))}
                    >
                      {isFullRefund ? '全額退款' : '重設為全額'}
                    </button>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={declaredAmount}
                    className="wa-form-input wa-tabular-nums"
                    value={refundAmountInput}
                    onChange={(e) => onChangeRefundAmountInput(e.target.value)}
                    placeholder={String(declaredAmount)}
                  />
                  <span className="wa-field-hint">
                    {isFullRefund ? '可修改為部分退款' : `部分退款（保留 NT$ ${Math.max(0, declaredAmount - parsedRefundAmount).toLocaleString()}）`}
                  </span>
                </div>

                <div className="wa-form-group">
                  <label className="wa-form-label" style={{ color: '#1e3a8a' }}>
                    退款方式
                  </label>
                  <div className="wa-segmented-control" style={{ width: '100%' }}>
                    <button
                      type="button"
                      className={`wa-segmented-btn ${refundMethod === '銀行轉帳' ? 'active' : ''}`}
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() => onChangeRefundMethod('銀行轉帳')}
                    >
                      銀行轉帳
                    </button>
                    <button
                      type="button"
                      className={`wa-segmented-btn ${refundMethod === '現金' ? 'active' : ''}`}
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() => onChangeRefundMethod('現金')}
                    >
                      現金
                    </button>
                  </div>
                </div>
              </div>

              <div className="wa-refund-grid-2">
                <div className="wa-form-group">
                  <label className="wa-form-label" style={{ color: '#1e3a8a' }}>
                    退款原因
                  </label>
                  <input
                    type="text"
                    className="wa-form-input"
                    value={refundReason}
                    onChange={(e) => onChangeRefundReason(e.target.value)}
                    placeholder="例如：裝備取消預約退費"
                  />
                </div>

                <div className="wa-form-group">
                  <label className="wa-form-label" style={{ color: '#1e3a8a' }}>
                    退款時間
                  </label>
                  <input
                    type="datetime-local"
                    className="wa-form-input wa-tabular-nums"
                    value={refundedAtInput}
                    onChange={(e) => onChangeRefundedAtInput(e.target.value)}
                  />
                </div>
              </div>

              <div className="wa-form-group">
                <label className="wa-form-label" style={{ color: '#1e3a8a' }}>
                  退款憑證截圖（選填，上傳至 Google Drive）
                </label>
                <input
                  ref={refundFileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleRefundProofFileChange}
                />
                {refundProofUrl ? (
                  <div className="wa-refund-proof-bar">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                      <FileImage size={16} style={{ color: 'var(--wa-info)', flexShrink: 0 }} />
                      <span className="wa-refund-proof-url">{refundProofUrl}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                      <button
                        type="button"
                        className="wa-icon-action-btn"
                        onClick={() => onSetPreviewImageUrl(refundProofUrl)}
                        title="預覽退款憑證"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        type="button"
                        className="wa-icon-action-btn"
                        onClick={() => refundFileInputRef.current?.click()}
                        title="更換截圖"
                      >
                        <Upload size={14} />
                      </button>
                      <button
                        type="button"
                        className="wa-icon-action-btn"
                        onClick={() => onChangeRefundProofUrl('')}
                        title="移除憑證"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="wa-refund-upload-btn"
                    onClick={() => refundFileInputRef.current?.click()}
                    disabled={uploadingRefundProof}
                  >
                    {uploadingRefundProof ? (
                      <>
                        <Loader2 size={14} className="wa-spin" />
                        <span>正在上傳至 Google Drive...</span>
                      </>
                    ) : (
                      <>
                        <Upload size={14} />
                        <span>選擇退款轉帳截圖上傳（JPG / PNG / WebP）</span>
                      </>
                    )}
                  </button>
                )}
                {uploadError && (
                  <div className="wa-inline-error">
                    <AlertCircle size={13} />
                    <span>{uploadError}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 單純的「已通知社員」核取方塊 */}
          <label className="wa-notify-checkbox-card">
            <input
              type="checkbox"
              className="wa-checkbox"
              checked={editNotificationStatus === '已通知'}
              onChange={(e) =>
                onChangeNotificationStatus(e.target.checked ? '已通知' : '未通知')
              }
            />
            <div>
              <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--wa-text)' }}>
                已通知社員
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--wa-text-muted)' }}>
                勾選以標記已完成對帳或通知紀錄（目前：{editNotificationStatus}）
              </div>
            </div>
          </label>

          {/* 幹部備註 */}
          <div className="wa-form-group">
            <label className="wa-form-label">幹部備註</label>
            <textarea
              className="wa-form-textarea"
              rows={3}
              value={editOfficerNotes}
              onChange={(e) => onChangeOfficerNotes(e.target.value)}
              placeholder="輸入對帳備註或審核紀錄..."
            />
          </div>
        </div>

        {/* 精簡底部操作列 */}
        <div className="wa-drawer-footer">
          <button
            type="button"
            className="web-admin-btn web-admin-btn-secondary"
            onClick={onClose}
            disabled={isSaving}
          >
            取消
          </button>
          <button
            type="button"
            className="web-admin-btn web-admin-btn-primary"
            onClick={onSave}
            disabled={isSaving || uploadingRefundProof}
          >
            {isSaving ? '儲存中...' : activeSaveLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
