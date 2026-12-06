import React, { useState, useEffect, useMemo } from 'react';
import { useOutletContext, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Check,
  User,
  Pencil,
  X,
  Loader2,
  Eye,
  EyeOff,
  Pin,
  ArrowLeftRight,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Send,
  Save,
  BarChart3,
  Plus,
  Bell,
  Calendar,
  Clock,
  DollarSign,
  Tag,
  Download,
  Printer,
  TrendingUp,
  Table as TableIcon
} from 'lucide-react';
import { WebAdminToolbar } from '../../components/admin/WebAdminToolbar';
import { createAuthenticatedSupabaseClient, type WebAuthSession, logWebAuditAction } from '../../utils/webAuth';
import {
  fetchFinanceItemsFromSupabase,
  updatePaymentAndLinkedStatusInSupabase,
  fetchAllLoansFromSupabase,
  updateLoanStatusInSupabase,
  fetchEventsFromSupabase,
  fetchAdminMembersFromSupabase
} from '../../utils/supabaseClient';
import type { AdminFinanceItem, AdminLoanItem, AdminMemberListItem, FinancePaymentStatus } from '../../types/admin';
import type { AdminEvent } from '../../types/event';
import { MemberProfileModal } from '../../components/admin/MemberProfileModal';
import { MemberEditDrawer } from '../../components/admin/MemberEditDrawer';
import { AddPaymentDrawer } from '../../components/admin/AddPaymentDrawer';
import { PaymentReminderModal } from '../../components/admin/PaymentReminderModal';
import { FinanceExportPreviewModal } from '../../components/admin/FinanceExportPreviewModal';
import { FinanceVerifyDrawer } from '../../components/admin/FinanceVerifyDrawer';
import {
  ExpectedVsReceivedBar,
  StatusDonutChart,
  CategoryDonutChart,
  RevenueTrendChart
} from '../../components/admin/FinanceReportCharts';
import {
  generateSemesterOptions,
  computeFinanceKpis,
  getStatusShortLabel,
  isDiscrepancyStatus,
  isRefundStatus,
  isVoidedStatus
} from '../../utils/financeReportUtils';
import { useAdvancedTable, type AdvancedColumnDef } from '../../components/admin/useAdvancedTable';
import { notifyDispatcher } from '../../utils/api';
import './webAdmin.css';

const FINANCE_COLUMNS: AdvancedColumnDef[] = [
  { key: 'id', label: '款項單號', defaultWidth: 160, minWidth: 120 },
  { key: 'applicant', label: '繳費 / 申請人', defaultWidth: 150, minWidth: 120 },
  { key: 'type', label: '款項說明', defaultWidth: 220, minWidth: 160 },
  { key: 'amount', label: '金額', defaultWidth: 100, minWidth: 80 },
  { key: 'bank_last5', label: '帳號末五碼', defaultWidth: 110, minWidth: 90 },
  { key: 'proof_image_url', label: '匯款證明', defaultWidth: 90, minWidth: 70 },
  { key: 'status', label: '核銷狀態', defaultWidth: 130, minWidth: 100 },
  { key: 'notification_status', label: '通知狀態', defaultWidth: 110, minWidth: 90 },
  { key: 'created_at', label: '時間戳記', defaultWidth: 160, minWidth: 120 },
  { key: 'notes', label: '備註說明', defaultWidth: 180, minWidth: 120 },
  { key: 'actions', label: '操作', defaultWidth: 70, minWidth: 64 },
];

export const WebAdminFinance: React.FC = () => {
  const { session } = useOutletContext<{ session: WebAuthSession }>();
  const navigate = useNavigate();

  const [items, setItems] = useState<AdminFinanceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // 篩選與搜尋
  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'CONFIRMED' | 'DISCREPANCY' | 'REFUND'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [selectedEventId, setSelectedEventId] = useState<string>('ALL');
  const [scopeSelection, setScopeSelection] = useState<string>('ALL');
  const [reportMode, setReportMode] = useState<'detail' | 'overall'>('detail');
  const [selectedSemester, setSelectedSemester] = useState<string>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [bottomViewMode, setBottomViewMode] = useState<'pending' | 'table'>('pending');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [rosterSelectedIds, setRosterSelectedIds] = useState<Set<string>>(new Set());
  const [isBatchReminding, setIsBatchReminding] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  // 活動與成員清單
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [members, setMembers] = useState<AdminMemberListItem[]>([]);

  // 匯出預覽彈窗、新增繳費抽屜、單筆催繳彈窗
  const [exportPreviewOpen, setExportPreviewOpen] = useState(false);
  const [exportDefaultMode, setExportDefaultMode] = useState<'csv' | 'print'>('csv');
  const [addPaymentDrawerOpen, setAddPaymentDrawerOpen] = useState(false);
  const [reminderModalItem, setReminderModalItem] = useState<AdminFinanceItem | null>(null);

  // 個人資料彈窗 (MemberProfileModal)
  const [profileModalUserId, setProfileModalUserId] = useState<string | null>(null);
  const [profileModalMember, setProfileModalMember] = useState<any>(null);

  // 個人資料編輯抽屜 (MemberEditDrawer)
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);
  const [editDrawerUserId, setEditDrawerUserId] = useState<string | null>(null);

  // 表格拖曳狀態
  const [draggedColKey, setDraggedColKey] = useState<string | null>(null);
  const [dragOverColKey, setDragOverColKey] = useState<string | null>(null);
  const [dragOverRowId, setDragOverRowId] = useState<string | null>(null);

  // 右側滑出式編輯視窗 (Slide-over Drawer)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AdminFinanceItem | null>(null);
  const [drawerStatus, setDrawerStatus] = useState<FinancePaymentStatus>('待確認 Checking');
  const [drawerNotificationStatus, setDrawerNotificationStatus] = useState<'未通知' | '已通知'>('未通知');
  const [drawerNotes, setDrawerNotes] = useState('');
  const [drawerActualAmount, setDrawerActualAmount] = useState('');
  const [drawerDiscrepancyReasons, setDrawerDiscrepancyReasons] = useState<string[]>([]);
  const [drawerDiscrepancyNote, setDrawerDiscrepancyNote] = useState('');
  const [drawerSendDiscrepancyNotice, setDrawerSendDiscrepancyNotice] = useState(false);
  const [drawerRefundStatus, setDrawerRefundStatus] = useState<'待退款 Refund Pending' | '已退款 Refunded'>('待退款 Refund Pending');
  const [drawerRefundAmount, setDrawerRefundAmount] = useState('');
  const [drawerRefundMethod, setDrawerRefundMethod] = useState<'銀行轉帳' | '現金'>('銀行轉帳');
  const [drawerRefundReason, setDrawerRefundReason] = useState('');
  const [drawerRefundedAt, setDrawerRefundedAt] = useState('');
  const [drawerRefundProofUrl, setDrawerRefundProofUrl] = useState('');
  const [isSavingDrawer, setIsSavingDrawer] = useState(false);
  const [previewReceiptUrl, setPreviewReceiptUrl] = useState<string | null>(null);

  // 側邊同級裝備借用編輯抽屜
  const [sideLoanItem, setSideLoanItem] = useState<AdminLoanItem | null>(null);
  const [sideLoanLoading, setSideLoanLoading] = useState(false);
  const [sideLoanSaving, setSideLoanSaving] = useState(false);
  const [sideLoanStatus, setSideLoanStatus] = useState<AdminLoanItem['status']>('待領取 To Be Collected');
  const [sideLoanNotes, setSideLoanNotes] = useState('');

  // 側邊同級個人詳細資料面板
  const [sideProfileUserId, setSideProfileUserId] = useState<string | null>(null);

  // 排序方式與批次通知狀態
  type SortMethod = 'TIME_DESC' | 'TIME_ASC' | 'AMOUNT_DESC' | 'AMOUNT_ASC' | 'STATUS';
  const [sortMethod, setSortMethod] = useState<SortMethod>('TIME_DESC');
  const [isBatchNotifying, setIsBatchNotifying] = useState(false);

  // 欄位點擊調整欄高 (Cell Expansion)
  const [expandedCells, setExpandedCells] = useState<Set<string>>(new Set());

  const toggleCellExpand = (cellKey: string) => {
    setExpandedCells((prev) => {
      const next = new Set(prev);
      if (next.has(cellKey)) {
        next.delete(cellKey);
      } else {
        next.add(cellKey);
      }
      return next;
    });
  };

  const client = useMemo(() => {
    return createAuthenticatedSupabaseClient(session.jwt);
  }, [session.jwt]);

  const loadPayments = async () => {
    setLoading(true);
    setErrorMsg(null);
    setSelectedIds(new Set());
    try {
      const data = await fetchFinanceItemsFromSupabase(session.userId);
      setItems(data);

      logWebAuditAction(client, session.userId, 'VIEW_FINANCE_LIST', 'payment', undefined, {
        count: data.length,
      });
    } catch (err: any) {
      console.error('[WebAdminFinance] loadPayments error:', err);
      const error = err || {};
      setErrorMsg(`[讀取財務繳費資料失敗]: ${error.message} (代碼: ${error.code || 'UNKNOWN'})`);
    } finally {
      setLoading(false);
    }
  };

  const loadEventsAndMembers = async () => {
    try {
      const [evs, mems] = await Promise.all([
        fetchEventsFromSupabase(),
        fetchAdminMembersFromSupabase(session.userId)
      ]);
      if (evs) setEvents(evs);
      if (mems) setMembers(mems);
    } catch (err) {
      console.warn('[WebAdminFinance] 載入活動或成員資料警告:', err);
    }
  };

  const loadData = async () => {
    await Promise.all([loadPayments(), loadEventsAndMembers()]);
  };

  useEffect(() => {
    loadData();
  }, [session.userId]);

  // 活動分組：進行中 / 報名中活動、籌備中 / 未來活動、已結束歷史活動
  const { activeEvents, upcomingEvents, pastEvents } = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const active: AdminEvent[] = [];
    const upcoming: AdminEvent[] = [];
    const past: AdminEvent[] = [];

    events.forEach((ev) => {
      const st = ev.status || '';
      const isFinished =
        st === '關閉' ||
        st === '已結束' ||
        (ev.endDate && ev.endDate < today && st !== '開放' && st !== '報名中' && st !== '進行中');
      const isUpcoming =
        st === '未來開放' ||
        st === '籌備中' ||
        (ev.startDate && ev.startDate > today && st !== '開放' && st !== '報名中' && st !== '進行中');

      if (isFinished) {
        past.push(ev);
      } else if (isUpcoming) {
        upcoming.push(ev);
      } else {
        active.push(ev);
      }
    });

    return { activeEvents: active, upcomingEvents: upcoming, pastEvents: past };
  }, [events]);

  const selectedEvent = useMemo(() => {
    return events.find((e) => e.id === selectedEventId);
  }, [events, selectedEventId]);

  // 安全解析活動金額 (優先讀取數值 fee，若無則從 cost: "$2,500" 提取)
  const parseEventFee = (ev?: AdminEvent | null): number => {
    if (!ev) return 0;
    if (typeof ev.fee === 'number') return ev.fee;
    if (typeof ev.cost === 'string') {
      const cleaned = ev.cost.replace(/[^0-9]/g, '');
      return cleaned ? Number(cleaned) : 0;
    }
    return 0;
  };

  const semesterOptions = useMemo(() => generateSemesterOptions(), []);

  const handleSemesterChange = (semesterKey: string) => {
    setSelectedSemester(semesterKey);
    const found = semesterOptions.find((s) => s.key === semesterKey);
    if (found && found.startDate && found.endDate) {
      setStartDate(found.startDate);
      setEndDate(found.endDate);
    } else if (semesterKey === 'all') {
      setStartDate('');
      setEndDate('');
    }
  };

  const handleScopeChange = (val: string) => {
    setScopeSelection(val);
    if (val === 'ALL' || val.startsWith('CAT_')) {
      setSelectedEventId('ALL');
    } else {
      setSelectedEventId(val);
    }
    setRosterSelectedIds(new Set());
  };

  // 依學期 / 自訂日期區間篩選
  const dateFilteredItems = useMemo(() => {
    return items.filter((it) => {
      if (!it.created_at) return true;
      const d = it.created_at.slice(0, 10);
      if (startDate && d < startDate) return false;
      if (endDate && d > endDate) return false;
      return true;
    });
  }, [items, startDate, endDate]);

  // 活動專案或非活動類別篩選之款項紀錄 (支援合併繳費拆分金額與 0 元活動)
  const activityFilteredItems = useMemo(() => {
    if (scopeSelection === 'ALL') return dateFilteredItems;

    if (scopeSelection === 'CAT_equipment') {
      return dateFilteredItems.filter(
        (p) => p.itemCategory === 'equipment' || p.sourceType === 'loan' || (p.type || '').includes('裝備')
      );
    }
    if (scopeSelection === 'CAT_membership') {
      return dateFilteredItems.filter(
        (p) => p.itemCategory === 'membership' || (p.type || '').includes('社籍') || (p.type || '').includes('社費')
      );
    }
    if (scopeSelection === 'CAT_general') {
      return dateFilteredItems.filter(
        (p) =>
          p.itemCategory === 'general' &&
          p.sourceType !== 'loan' &&
          p.sourceType !== 'event_signup' &&
          !(p.type || '').includes('活動') &&
          !(p.type || '').includes('裝備') &&
          !(p.type || '').includes('社籍') &&
          !(p.type || '').includes('社費')
      );
    }

    const eventFee = parseEventFee(selectedEvent);
    const isFreeEvent = eventFee === 0;

    return dateFilteredItems
      .filter((p) => {
        const isTargetIdMatch = p.target_id === selectedEventId;
        const isSelectedIdsMatch = Array.isArray(p.selected_ids) && p.selected_ids.includes(`act_${selectedEventId}`);
        const isNameMatch = Boolean(
          selectedEvent &&
          ((p.type && p.type.includes(selectedEvent.name)) || p.target_id === selectedEvent.name)
        );
        const isEventIdInType = Boolean(p.type && p.type.includes(selectedEventId));
        return isTargetIdMatch || isSelectedIdsMatch || isNameMatch || isEventIdInType;
      })
      .map((p) => {
        const isCombined =
          (Array.isArray(p.selected_ids) && p.selected_ids.length > 1) ||
          ((p.type?.includes('、') || p.type?.includes(',') || p.type?.includes('，')) &&
           (p.type?.includes('活動') || p.type?.includes('社費') || p.type?.includes('裝備')));

        let res = p;
        if (isCombined) {
          res = {
            ...p,
            original_amount: p.amount,
            amount: eventFee,
            is_combined: true,
            combined_total: p.amount,
          };
        }
        if (isFreeEvent) {
          res = {
            ...res,
            amount: 0,
            status: '已核銷 Confirmed',
            payment_status: '已繳費 Paid',
          };
        }
        return res;
      });
  }, [dateFilteredItems, scopeSelection, selectedEventId, selectedEvent]);

  // 過濾清單
  const filteredItems = useMemo(() => {
    return activityFilteredItems.filter((p) => {
      const matchKeyword =
        !searchKeyword ||
        (p.name && p.name.toLowerCase().includes(searchKeyword.toLowerCase())) ||
        (p.type && p.type.toLowerCase().includes(searchKeyword.toLowerCase())) ||
        (p.target_id && p.target_id.toLowerCase().includes(searchKeyword.toLowerCase())) ||
        (p.id && p.id.toLowerCase().includes(searchKeyword.toLowerCase())) ||
        (p.bank_last5 && p.bank_last5.includes(searchKeyword));

      const isPending =
        p.status === '待確認 Checking' ||
        p.status === '待繳費 Unpaid' ||
        p.status.includes('待確認') ||
        p.status.includes('待繳費');

      const isConfirmed = p.status === '已核銷 Confirmed';
      const isDisc = isDiscrepancyStatus(p.status);
      const isRef = isRefundStatus(p.status);

      const matchStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'PENDING' && isPending) ||
        (statusFilter === 'CONFIRMED' && isConfirmed) ||
        (statusFilter === 'DISCREPANCY' && isDisc) ||
        (statusFilter === 'REFUND' && isRef);

      const matchCategory =
        categoryFilter === 'ALL' ||
        (categoryFilter === 'activity' && (p.itemCategory === 'activity' || p.sourceType === 'event_signup' || (p.type || '').includes('活動'))) ||
        (categoryFilter === 'equipment' && (p.itemCategory === 'equipment' || p.sourceType === 'loan' || (p.type || '').includes('裝備'))) ||
        (categoryFilter === 'membership' && (p.itemCategory === 'membership' || (p.type || '').includes('社籍') || (p.type || '').includes('社費')));

      return matchKeyword && matchStatus && matchCategory;
    });
  }, [activityFilteredItems, searchKeyword, statusFilter, categoryFilter]);

  // 依排序方式進行排序
  const sortedFilteredItems = useMemo(() => {
    const list = [...filteredItems];
    switch (sortMethod) {
      case 'TIME_DESC':
        return list.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
      case 'TIME_ASC':
        return list.sort((a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime());
      case 'AMOUNT_DESC':
        return list.sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0));
      case 'AMOUNT_ASC':
        return list.sort((a, b) => (Number(a.amount) || 0) - (Number(b.amount) || 0));
      case 'STATUS':
        return list.sort((a, b) => {
          const orderA = a.status.includes('待確認') ? 0 : a.status.includes('待繳費') ? 1 : 2;
          const orderB = b.status.includes('待確認') ? 0 : b.status.includes('待繳費') ? 1 : 2;
          return orderA - orderB;
        });
      default:
        return list;
    }
  }, [filteredItems, sortMethod]);

  // 高階表格狀態管理
  const {
    pinnedColumns,
    hiddenColumns,
    columnWidths,
    rowHeights,
    pinnedRowIds,
    hiddenRowIds,
    showHiddenMenu,
    setShowHiddenMenu,
    hiddenMenuRef,
    moveColumn,
    reorderColumn,
    togglePinColumn,
    hideColumn,
    unhideColumn,
    unhideAllColumnsAndRows,
    resetColumnWidthsAndHeights,
    startResizing,
    startRowResizing,
    moveRow,
    togglePinRow,
    hideRow,
    handleDropRow,
    draggedRowId,
    setDraggedRowId,
    visibleColumns,
    stickyLeftPositions,
    lastPinnedKey,
    sortedItems,
  } = useAdvancedTable<AdminFinanceItem>({
    storageKey: 'wa_finance_table_prefs_v1',
    columns: FINANCE_COLUMNS,
    items: sortedFilteredItems,
    getItemId: (item) => item.id,
  });

  // 統計金額與筆數 (依據所選專案 / 類別即時重新計算，支援扣除已退款淨額)
  const kpiSummary = useMemo(() => computeFinanceKpis(activityFilteredItems), [activityFilteredItems]);
  const overallKpiSummary = useMemo(() => computeFinanceKpis(dateFilteredItems), [dateFilteredItems]);

  const categoryTotals = useMemo(() => {
    let activity = 0;
    let equipment = 0;
    let membership = 0;
    let general = 0;

    for (const it of dateFilteredItems) {
      const amt = Number(it.amount) || 0;
      const cat =
        it.itemCategory ||
        ((it.type || '').includes('活動') || it.sourceType === 'event_signup'
          ? 'activity'
          : (it.type || '').includes('裝備') || it.sourceType === 'loan'
            ? 'equipment'
            : (it.type || '').includes('社籍') || (it.type || '').includes('社費')
              ? 'membership'
              : 'general');

      if (cat === 'activity') activity += amt;
      else if (cat === 'equipment') equipment += amt;
      else if (cat === 'membership') membership += amt;
      else general += amt;
    }

    return { activity, equipment, membership, general };
  }, [dateFilteredItems]);

  const revenueTrendData = useMemo(() => {
    const map: Record<string, number> = {};
    for (const it of dateFilteredItems) {
      const month = it.created_at ? it.created_at.slice(0, 7) : '未標記';
      if (it.status === '已核銷 Confirmed') {
        map[month] = (map[month] || 0) + (Number(it.amount) || 0);
      } else if (isRefundStatus(it.status)) {
        const net = Math.max(
          0,
          (Number(it.amount) || 0) -
            (it.refund_status === '已退款 Refunded'
              ? (Number(it.refund_amount ?? it.amount) || 0)
              : 0)
        );
        map[month] = (map[month] || 0) + net;
      }
    }
    return Object.keys(map)
      .sort()
      .map((k) => ({ label: k, amount: map[k] }));
  }, [dateFilteredItems]);

  // 異常與待核帳名冊（包含待確認、待繳費、繳費異常、待退款）
  const unpaidOrPendingRoster = useMemo(() => {
    return activityFilteredItems.filter(
      (it) =>
        it.status === '待確認 Checking' ||
        it.status === '待繳費 Unpaid' ||
        isDiscrepancyStatus(it.status) ||
        (isRefundStatus(it.status) && it.refund_status !== '已退款 Refunded')
    );
  }, [activityFilteredItems]);

  const scopeDisplayTitle = useMemo(() => {
    if (scopeSelection === 'ALL') return '全部款項';
    if (scopeSelection === 'CAT_equipment') return '裝備租借（非活動類別）';
    if (scopeSelection === 'CAT_membership') return '社籍社費（非活動類別）';
    if (scopeSelection === 'CAT_general') return '一般款項（非活動類別）';
    return selectedEvent ? `${selectedEvent.name}${selectedEvent.startDate ? ` (${selectedEvent.startDate})` : ''}` : '指定活動專案';
  }, [scopeSelection, selectedEvent]);

  const periodDisplayLabel = useMemo(() => {
    const sem = semesterOptions.find((s) => s.key === selectedSemester);
    if (startDate || endDate) {
      return `${startDate || '起'} 至 ${endDate || '今'}`;
    }
    return sem ? sem.label : '全期';
  }, [semesterOptions, selectedSemester, startDate, endDate]);

  const stats = useMemo(() => {
    let pendingCount = 0;
    let pendingAmount = 0;
    let confirmedCount = 0;
    let confirmedAmount = 0;
    let discrepancyCount = 0;
    let refundCount = 0;

    activityFilteredItems.forEach((p) => {
      if (isDiscrepancyStatus(p.status)) {
        discrepancyCount++;
        pendingAmount += Number(p.amount) || 0;
      } else if (isRefundStatus(p.status)) {
        refundCount++;
      } else if (p.status === '已核銷 Confirmed') {
        confirmedCount++;
        confirmedAmount += Number(p.amount) || 0;
      } else {
        pendingCount++;
        pendingAmount += Number(p.amount) || 0;
      }
    });

    return {
      pendingCount,
      pendingAmount,
      confirmedCount,
      confirmedAmount,
      discrepancyCount,
      refundCount,
      totalCount: activityFilteredItems.length
    };
  }, [activityFilteredItems]);

  // 單筆核銷
  const handleVerifyItem = async (item: AdminFinanceItem) => {
    setProcessingId(item.id);
    setErrorMsg(null);
    try {
      const res = await updatePaymentAndLinkedStatusInSupabase({
        paymentId: item.id,
        sourceType: item.sourceType,
        targetType: item.target_type,
        targetId: item.target_id,
        newStatus: '已核銷 Confirmed',
        officerName: session.displayName || '管理幹部',
        lineUserId: item.line_user_id,
        notes: item.officer_notes || '',
        officerUserId: session.userId,
        notificationStatus: '未通知',
        client
      });

      if (!res.success) {
        throw new Error(res.error || '核銷作業失敗');
      }

      setItems((prev) =>
        prev.map((p) =>
          p.id === item.id
            ? { ...p, status: '已核銷 Confirmed', payment_status: '已繳費 Paid' }
            : p
        )
      );

      setSuccessMsg(`款項 [${item.name} - $${item.amount}] 已核銷成功！`);
      setTimeout(() => setSuccessMsg(null), 3000);

      logWebAuditAction(client, session.userId, 'VERIFY_PAYMENT', 'payment', item.id, {
        name: item.name,
        amount: item.amount,
        sourceType: item.sourceType
      });
    } catch (err: any) {
      console.error('[WebAdminFinance] handleVerifyItem error:', err);
      setErrorMsg(err.message || String(err));
    } finally {
      setProcessingId(null);
    }
  };

  // 批次核銷（僅針對待確認 Checking 款項）
  const handleBatchVerify = async () => {
    if (selectedIds.size === 0) return;
    setLoading(true);
    setErrorMsg(null);

    const itemsToVerify = items.filter((p) => selectedIds.has(p.id));
    let successCount = 0;
    const errors: string[] = [];

    for (const item of itemsToVerify) {
      try {
        const res = await updatePaymentAndLinkedStatusInSupabase({
          paymentId: item.id,
          sourceType: item.sourceType,
          targetType: item.target_type,
          targetId: item.target_id,
          newStatus: '已核銷 Confirmed',
          officerName: session.displayName || '管理幹部',
          lineUserId: item.line_user_id,
          notes: item.officer_notes || '',
          officerUserId: session.userId,
          notificationStatus: '未通知',
          client
        });

        if (res.success) {
          successCount++;
        } else {
          errors.push(res.error || `[${item.id}] 核銷失敗`);
        }
      } catch (err: any) {
        errors.push(err.message || String(err));
      }
    }

    if (errors.length > 0) {
      setErrorMsg(`批次核銷部分失敗 (${successCount}/${itemsToVerify.length})：${errors.join('; ')}`);
    } else {
      setSuccessMsg(`已成功批次核銷 ${successCount} 筆款項！`);
      setTimeout(() => setSuccessMsg(null), 3000);
    }

    logWebAuditAction(client, session.userId, 'BATCH_VERIFY_PAYMENTS', 'payment', undefined, {
      count: successCount,
      total: itemsToVerify.length
    });

    await loadPayments();
  };

  // 全選切換（自動排除待繳費 Unpaid 與已核銷 Confirmed）
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const checkingIds = new Set<string>();
      filteredItems.forEach((p) => {
        const isChecking = p.status.includes('待確認') || p.status.includes('Checking');
        if (isChecking) checkingIds.add(p.id);
      });
      setSelectedIds(checkingIds);
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleToggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  // 開啟個人詳細資料彈窗
  const handleOpenProfileModal = (item: AdminFinanceItem) => {
    setProfileModalUserId(item.line_user_id || null);
    setProfileModalMember({
      line_user_id: item.line_user_id,
      name: item.name,
      notes: item.notes,
    });
  };

  // 開啟右側滑出式編輯視窗
  const handleOpenDrawer = (item: AdminFinanceItem) => {
    setEditingItem(item);
    setDrawerStatus(item.status || '待確認 Checking');
    setDrawerNotificationStatus((item.notification_status as any) === '已通知' ? '已通知' : '未通知');
    setDrawerNotes(item.officer_notes || '');
    setDrawerActualAmount(
      item.actual_amount !== null && item.actual_amount !== undefined
        ? String(item.actual_amount)
        : ''
    );
    setDrawerDiscrepancyReasons(Array.isArray(item.discrepancy_reasons) ? item.discrepancy_reasons : []);
    setDrawerDiscrepancyNote(item.discrepancy_note || '');
    setDrawerSendDiscrepancyNotice(false);
    setDrawerRefundStatus(
      item.refund_status === '已退款 Refunded' ? '已退款 Refunded' : '待退款 Refund Pending'
    );
    setDrawerRefundAmount(
      item.refund_amount !== null && item.refund_amount !== undefined
        ? String(item.refund_amount)
        : String(item.amount || 0)
    );
    setDrawerRefundMethod(item.refund_method === '現金' ? '現金' : '銀行轉帳');
    setDrawerRefundReason(item.refund_reason || '');
    setDrawerRefundedAt(item.refunded_at ? item.refunded_at.slice(0, 16) : '');
    setDrawerRefundProofUrl(item.refund_proof_url || '');
    if (item.proof_image_url) {
      setPreviewReceiptUrl(item.proof_image_url);
    }
    setDrawerOpen(true);
  };

  // 異常與待核帳名冊批次催繳
  const handleBatchRosterReminder = async () => {
    const targets = unpaidOrPendingRoster.filter((it) => rosterSelectedIds.has(it.id));
    if (targets.length === 0) return;

    const withLineId = targets.filter((it) => Boolean(it.line_user_id));
    if (withLineId.length === 0) {
      setErrorMsg('所選社員皆尚未綁定 LINE 帳號，無法發送催繳通知。');
      return;
    }

    setIsBatchReminding(true);
    setErrorMsg(null);
    let okCount = 0;
    const failMessages: string[] = [];

    for (const item of withLineId) {
      try {
        await notifyDispatcher('notify_payment_reminder', {
          paymentId: item.id,
          userName: item.name,
          amount: item.amount,
          items: item.type,
          lineUserId: item.line_user_id,
          remindedBy: session.displayName || '財務幹部',
        });
        okCount++;
      } catch (err: any) {
        failMessages.push(`${item.name}: ${err?.message || String(err)}`);
      }
    }

    if (failMessages.length > 0) {
      setErrorMsg(`批次催繳部分失敗 (${okCount}/${withLineId.length})：${failMessages.join('；')}`);
    } else {
      setSuccessMsg(`已成功向 ${okCount} 位社員發送 LINE 繳費提醒通知！`);
      setTimeout(() => setSuccessMsg(null), 3000);
      setRosterSelectedIds(new Set());
    }
    setIsBatchReminding(false);
  };

  const handleCloseDrawer = () => {
    if (isSavingDrawer) return;
    setDrawerOpen(false);
    setEditingItem(null);
    setSideLoanItem(null);
    setSideProfileUserId(null);
    setPreviewReceiptUrl(null);
  };

  // 格式化款項說明標籤 (［活動］、［社費］、［裝備］)，保持單行不折行並純化活動名稱
  const renderPaymentType = (
    item: AdminFinanceItem,
    onOpenLoan?: (loanId: string) => void
  ) => {
    const cat = item.itemCategory || (
      (item.type || '').includes('活動') || item.sourceType === 'event_signup' ? 'activity' :
        (item.type || '').includes('裝備') || item.sourceType === 'loan' ? 'equipment' :
          (item.type || '').includes('社籍') || (item.type || '').includes('社費') ? 'membership' : 'other'
    );

    if (cat === 'activity') {
      let cleanTitle = item.type || item.target_id || '社團活動';
      // 移除前綴：［活動］、[活動]、符號前綴、活動費用 (...)
      cleanTitle = cleanTitle
        .replace(/^(\[|［)活動(\]|］)\s*/, '')
        .replace(/^[^\w\u4e00-\u9fa5（(]*活動[：:\s]*/u, '')
        .replace(/^活動費用\s*\((.*?)\)$/, '$1')
        .trim();

      const fullTitle = `［活動］ ${cleanTitle}`;

      return (
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            flexWrap: 'nowrap',
            whiteSpace: 'nowrap',
            maxWidth: '100%',
            overflow: 'hidden'
          }}
          title={fullTitle}
        >
          <span className="wa-tag wa-tag-activity" style={{ flexShrink: 0 }}>［活動］</span>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {cleanTitle}
          </span>
        </div>
      );
    }

    if (cat === 'membership') {
      let text = item.type || '社籍與社費';
      text = text
        .replace(/^(\[|［)社費(\]|］)\s*/, '')
        .replace(/^(\[|［)社籍(\]|］)\s*/, '')
        .replace(/^[^\w\u4e00-\u9fa5]*社籍與社費\s*/u, '')
        .trim();
      if (!text || text === 'Membership Fee') {
        text = '社籍與社費';
      }
      if (!text.includes('有效至')) {
        const expiryYear = new Date().getFullYear() + 1;
        text = `${text.replace(/\s*\(Membership Fee\)/i, '')}（有效至 ${expiryYear}/01/31）`;
      }
      const fullText = `［社費］ ${text}`;

      return (
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            flexWrap: 'nowrap',
            whiteSpace: 'nowrap',
            maxWidth: '100%',
            overflow: 'hidden'
          }}
          title={fullText}
        >
          <span className="wa-tag wa-tag-membership" style={{ flexShrink: 0 }}>［社費］</span>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {text}
          </span>
        </div>
      );
    }

    if (cat === 'equipment') {
      const loanId = item.target_id || (item.sourceType === 'loan' ? item.id : '') || (item.type?.match(/(ORD_\w+|LN_\w+)/)?.[0] || item.type || '');
      const cleanId = loanId.replace(/^[^\w\u4e00-\u9fa5]*裝備[:：]?\s*/u, '').replace(/^裝備租借[:：]?\s*/, '').trim() || item.id;
      const fullText = `［裝備］ 裝備租借（${cleanId}）`;

      return (
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            flexWrap: 'nowrap',
            whiteSpace: 'nowrap',
            maxWidth: '100%',
            overflow: 'hidden'
          }}
          title={fullText}
        >
          <span className="wa-tag wa-tag-equipment" style={{ flexShrink: 0 }}>［裝備］</span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (onOpenLoan) onOpenLoan(cleanId);
            }}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              color: 'var(--wa-primary)',
              cursor: 'pointer',
              fontWeight: 600,
              textDecoration: 'underline',
              fontFamily: 'monospace',
              fontSize: 'inherit',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
            title="點擊滑出裝備借用編輯抽屜"
          >
            裝備租借（{cleanId}）
          </button>
        </div>
      );
    }

    const fallbackText = item.type || item.target_id || '-';
    return (
      <span
        style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'inline-block', maxWidth: '100%' }}
        title={fallbackText}
      >
        {fallbackText}
      </span>
    );
  };

  // 開啟側邊裝備借用編輯抽屜
  const handleOpenLoanDrawer = async (loanId: string, financeItem?: AdminFinanceItem) => {
    setSideLoanLoading(true);
    try {
      if (financeItem && !drawerOpen) {
        handleOpenDrawer(financeItem);
      }
      const loans = await fetchAllLoansFromSupabase(session.userId);
      let found = loans.find(l => l.id === loanId || loanId.includes(l.id) || l.id.includes(loanId));
      if (!found) {
        const { data } = await client
          .from('loans')
          .select('*, loan_items(equipment_id, quantity, equipments(name))')
          .eq('id', loanId)
          .maybeSingle();
        if (data) {
          found = {
            ...data,
            days: data.days || (data.start_date && data.end_date ? Math.max(1, Math.round((new Date(data.end_date).getTime() - new Date(data.start_date).getTime()) / 86400000) + 1) : 1),
            total_fee: data.total_rent || data.total_fee || 0,
            items: Array.isArray(data.loan_items) ? data.loan_items.map((li: any) => ({
              name: li.equipments?.name || li.equipment_id,
              quantity: li.quantity || 1,
              rent: 0
            })) : []
          } as AdminLoanItem;
        }
      }
      if (found) {
        setSideLoanItem(found);
        setSideLoanStatus(found.status);
        setSideLoanNotes(found.notes || '');
      } else {
        setErrorMsg(`找不到編號為 [${loanId}] 的裝備借用單`);
      }
    } catch (err: any) {
      console.error('[WebAdminFinance] handleOpenLoanDrawer error:', err);
      setErrorMsg(`讀取裝備借用單失敗: ${err.message || String(err)}`);
    } finally {
      setSideLoanLoading(false);
    }
  };

  // 儲存側邊裝備借用單變更
  const handleSaveSideLoan = async () => {
    if (!sideLoanItem) return;
    setSideLoanSaving(true);
    setErrorMsg(null);
    try {
      const res = await updateLoanStatusInSupabase(
        sideLoanItem.id,
        sideLoanStatus,
        sideLoanNotes,
        session.userId
      );
      if (!res.success) {
        throw new Error(res.error || '更新裝備借用狀態失敗');
      }
      setSideLoanItem(prev => prev ? { ...prev, status: sideLoanStatus, notes: sideLoanNotes } : null);
      setSuccessMsg(`裝備借用單 [${sideLoanItem.id}] 狀態已更新為 ${sideLoanStatus}`);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      console.error('[WebAdminFinance] handleSaveSideLoan error:', err);
      setErrorMsg(err.message || String(err));
    } finally {
      setSideLoanSaving(false);
    }
  };

  // 一鍵發送通知（針對已核銷 Confirmed 且未通知者）
  const handleBatchNotify = async () => {
    const candidatePool = selectedIds.size > 0
      ? items.filter(it => selectedIds.has(it.id))
      : filteredItems;

    const targetItems = candidatePool.filter(
      it => (it.status.includes('已核銷') || it.status.includes('Confirmed') || it.payment_status?.includes('已繳費')) &&
        it.notification_status !== '已通知' &&
        Boolean(it.line_user_id)
    );

    if (targetItems.length === 0) {
      setErrorMsg('目前沒有已核銷且未通知的款項需要發送通知。');
      return;
    }

    setIsBatchNotifying(true);
    setErrorMsg(null);
    let successCount = 0;

    for (const item of targetItems) {
      try {
        await notifyDispatcher('notify_payment_confirmed', {
          paymentId: item.id,
          userName: item.name,
          amount: item.amount,
          items: item.type,
          lineUserId: item.line_user_id,
          confirmedBy: session.displayName || '電腦工作站幹部審核'
        });

        await updatePaymentAndLinkedStatusInSupabase({
          paymentId: item.id,
          sourceType: item.sourceType,
          targetType: item.target_type,
          targetId: item.target_id,
          newStatus: item.status,
          officerName: session.displayName || '電腦工作站幹部',
          lineUserId: item.line_user_id,
          notes: item.officer_notes || '',
          officerUserId: session.userId,
          notificationStatus: '已通知',
          client
        });

        successCount++;
      } catch (e) {
        console.warn(`[WebAdminFinance] 推播通知失敗 ${item.id}:`, e);
      }
    }

    setItems(prev => prev.map(p => {
      if (targetItems.some(t => t.id === p.id)) {
        return { ...p, notification_status: '已通知' };
      }
      return p;
    }));

    setSuccessMsg(`一鍵推播完成！已成功發送 ${successCount} / ${targetItems.length} 筆 LINE 核銷通知。`);
    setTimeout(() => setSuccessMsg(null), 3000);
    setIsBatchNotifying(false);
  };

  // 儲存右側編輯視窗之變更
  const handleSaveDrawer = async () => {
    if (!editingItem) return;
    setIsSavingDrawer(true);
    setErrorMsg(null);

    const isDiscrepancy = isDiscrepancyStatus(drawerStatus);
    const isRefund = isRefundStatus(drawerStatus);
    const parsedActualAmount =
      drawerActualAmount.trim() === '' ? null : Number(drawerActualAmount);
    const parsedRefundAmount =
      drawerRefundAmount.trim() === '' ? Number(editingItem.amount || 0) : Number(drawerRefundAmount);
    const formattedRefundedAt =
      drawerRefundedAt.trim() !== ''
        ? new Date(drawerRefundedAt).toISOString()
        : drawerRefundStatus === '已退款 Refunded'
          ? new Date().toISOString()
          : null;

    try {
      // 判定是否發送 LINE 推播通知
      const shouldNotifyConfirmed =
        drawerStatus === '已核銷 Confirmed' &&
        drawerNotificationStatus === '未通知' &&
        Boolean(editingItem.line_user_id);
      const shouldNotifyDiscrepancy =
        isDiscrepancy && drawerSendDiscrepancyNotice && Boolean(editingItem.line_user_id);

      let finalNotificationStatus = drawerNotificationStatus;

      if (shouldNotifyConfirmed) {
        try {
          await notifyDispatcher('notify_payment_confirmed', {
            paymentId: editingItem.id,
            userName: editingItem.name,
            amount: editingItem.amount,
            items: editingItem.type,
            lineUserId: editingItem.line_user_id,
            confirmedBy: session.displayName || '電腦工作站幹部審核'
          });
          finalNotificationStatus = '已通知';
        } catch (e) {
          console.warn('[WebAdminFinance] 推播呼叫異常:', e);
        }
      } else if (shouldNotifyDiscrepancy) {
        try {
          await notifyDispatcher('notify_payment_reminder', {
            paymentId: editingItem.id,
            userName: editingItem.name,
            amount: editingItem.amount,
            items: `${editingItem.type}${drawerDiscrepancyNote ? `（異常：${drawerDiscrepancyNote}）` : ''}`,
            lineUserId: editingItem.line_user_id,
            remindedBy: session.displayName || '財務幹部',
          });
          finalNotificationStatus = '已通知';
        } catch (e) {
          console.warn('[WebAdminFinance] 異常補件通知呼叫異常:', e);
        }
      }

      const res = await updatePaymentAndLinkedStatusInSupabase({
        paymentId: editingItem.id,
        client,
        sourceType: editingItem.sourceType,
        targetType: editingItem.target_type,
        targetId: editingItem.target_id,
        newStatus: drawerStatus,
        officerName: session.displayName || '電腦工作站幹部',
        lineUserId: editingItem.line_user_id,
        notes: drawerNotes,
        officerUserId: session.userId,
        paymentType: editingItem.type,
        notificationStatus: finalNotificationStatus,
        actualAmount: isDiscrepancy ? parsedActualAmount : null,
        discrepancyReasons: isDiscrepancy ? drawerDiscrepancyReasons : null,
        discrepancyNote: isDiscrepancy ? drawerDiscrepancyNote : null,
        refundStatus: isRefund ? drawerRefundStatus : null,
        refundAmount: isRefund ? parsedRefundAmount : null,
        refundMethod: isRefund ? drawerRefundMethod : null,
        refundReason: isRefund ? drawerRefundReason : null,
        refundedAt: isRefund ? formattedRefundedAt : null,
        refundProofUrl: isRefund ? (drawerRefundProofUrl || null) : null
      });

      if (!res.success) {
        throw new Error(res.error || '狀態更新失敗');
      }

      setItems((prev) =>
        prev.map((p) =>
          p.id === editingItem.id
            ? {
              ...p,
              status: drawerStatus,
              payment_status:
                drawerStatus === '已核銷 Confirmed'
                  ? '已繳費 Paid'
                  : isRefund
                    ? (drawerRefundStatus === '已退款 Refunded' ? '未繳費 Unpaid' : '已繳費 Paid')
                    : (drawerStatus === '待繳費 Unpaid' || isDiscrepancy || isVoidedStatus(drawerStatus))
                      ? '未繳費 Unpaid'
                      : '待確認 Checking',
              notification_status: finalNotificationStatus,
              officer_notes: drawerNotes,
              actual_amount: isDiscrepancy ? parsedActualAmount : p.actual_amount,
              discrepancy_reasons: isDiscrepancy ? drawerDiscrepancyReasons : p.discrepancy_reasons,
              discrepancy_note: isDiscrepancy ? drawerDiscrepancyNote : p.discrepancy_note,
              refund_status: isRefund ? drawerRefundStatus : p.refund_status,
              refund_amount: isRefund ? parsedRefundAmount : p.refund_amount,
              refund_method: isRefund ? drawerRefundMethod : p.refund_method,
              refund_reason: isRefund ? drawerRefundReason : p.refund_reason,
              refunded_at: isRefund ? formattedRefundedAt : p.refunded_at,
              refund_proof_url: isRefund ? (drawerRefundProofUrl || null) : p.refund_proof_url,
            }
            : p
        )
      );

      setSuccessMsg(`款項單號 [${editingItem.id}] 狀態已更新為「${getStatusShortLabel({ status: drawerStatus, refund_status: drawerRefundStatus })}」！`);
      setTimeout(() => setSuccessMsg(null), 3000);

      logWebAuditAction(client, session.userId, 'UPDATE_PAYMENT_STATUS', 'payment', editingItem.id, {
        status: drawerStatus,
        notificationStatus: finalNotificationStatus,
        officerNotes: drawerNotes,
        actualAmount: isDiscrepancy ? parsedActualAmount : undefined,
        refundStatus: isRefund ? drawerRefundStatus : undefined,
        refundAmount: isRefund ? parsedRefundAmount : undefined,
      });

      setDrawerOpen(false);
      setEditingItem(null);
      setPreviewReceiptUrl(null);
    } catch (err: any) {
      console.error('[WebAdminFinance] handleSaveDrawer error:', err);
      setErrorMsg(err.message || String(err));
    } finally {
      setIsSavingDrawer(false);
    }
  };

  const getStatusBadge = (itemOrStatus: AdminFinanceItem | string) => {
    const status = typeof itemOrStatus === 'string' ? itemOrStatus : itemOrStatus.status;
    const refundSt = typeof itemOrStatus === 'string' ? undefined : itemOrStatus.refund_status;

    if (status === '已核銷 Confirmed' || status.includes('Confirmed') || status.includes('Paid')) {
      return <span className="web-admin-badge web-admin-badge-success">已核銷</span>;
    }
    if (isDiscrepancyStatus(status)) {
      return <span className="web-admin-badge web-admin-badge-danger">繳費異常</span>;
    }
    if (isRefundStatus(status)) {
      return refundSt === '已退款 Refunded'
        ? <span className="web-admin-badge web-admin-badge-neutral">已退款</span>
        : <span className="web-admin-badge web-admin-badge-info">待退款</span>;
    }
    if (status === '待確認 Checking' || status.includes('Checking')) {
      return <span className="web-admin-badge web-admin-badge-warning">待確認</span>;
    }
    if (isVoidedStatus(status)) {
      return <span className="web-admin-badge web-admin-badge-neutral">已作廢</span>;
    }
    return <span className="web-admin-badge web-admin-badge-danger">待繳費</span>;
  };

  const activeKpi = reportMode === 'detail' ? kpiSummary : overallKpiSummary;

  return (
    <>
      {/* 訊息提示 */}
      {errorMsg && (
        <div className="web-admin-error-banner wa-no-print">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>{errorMsg}</div>
        </div>
      )}

      {successMsg && (
        <div className="wa-no-print" style={{ backgroundColor: 'rgba(5, 150, 105, 0.1)', border: '1px solid rgba(5, 150, 105, 0.3)', color: '#047857', padding: '10px 16px', borderRadius: 6, display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', fontWeight: 600 }}>
          <CheckCircle2 size={16} />
          <span>{successMsg}</span>
        </div>
      )}

      {/* 頂部單行控制列（對齊 Stitch 精簡版面） */}
      <div className="wa-finance-control-bar wa-no-print">
        <div className="wa-finance-control-left">
          <div className="wa-segmented-control">
            <button
              type="button"
              className={`wa-segmented-btn ${reportMode === 'detail' ? 'active' : ''}`}
              onClick={() => setReportMode('detail')}
            >
              <BarChart3 size={14} />
              <span>活動 / 類別明細</span>
            </button>
            <button
              type="button"
              className={`wa-segmented-btn ${reportMode === 'overall' ? 'active' : ''}`}
              onClick={() => setReportMode('overall')}
            >
              <TrendingUp size={14} />
              <span>全社綜合走勢</span>
            </button>
          </div>

          <div className="wa-control-field">
            <span className="wa-control-label">學期篩選</span>
            <select
              className="web-admin-select wa-control-select"
              value={selectedSemester}
              onChange={(e) => handleSemesterChange(e.target.value)}
            >
              {semesterOptions.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="wa-control-field">
            <span className="wa-control-label">自訂起訖</span>
            <div className="wa-control-date-pair">
              <input
                type="date"
                className="web-admin-input wa-control-date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setSelectedSemester('custom');
                }}
                title="起始日期"
              />
              <span style={{ fontSize: '0.8rem', color: 'var(--wa-text-muted)' }}>至</span>
              <input
                type="date"
                className="web-admin-input wa-control-date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setSelectedSemester('custom');
                }}
                title="結束日期"
              />
            </div>
          </div>

          {reportMode === 'detail' && (
            <div className="wa-control-field wa-control-scope">
              <span className="wa-control-label">選擇專案 / 類別</span>
              <select
                className="web-admin-select wa-control-select"
                value={scopeSelection}
                onChange={(e) => handleScopeChange(e.target.value)}
              >
                <optgroup label="全社與非活動類別">
                  <option value="ALL">全部活動款項與類別</option>
                  <option value="CAT_equipment">裝備租借（非活動類別）</option>
                  <option value="CAT_membership">社籍社費（非活動類別）</option>
                  <option value="CAT_general">一般款項（非活動類別）</option>
                </optgroup>
                {activeEvents.length > 0 && (
                  <optgroup label="進行中 / 報名中活動">
                    {activeEvents.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.name}{ev.startDate ? ` (${ev.startDate})` : ''}
                      </option>
                    ))}
                  </optgroup>
                )}
                {upcomingEvents.length > 0 && (
                  <optgroup label="籌備中 / 未來活動">
                    {upcomingEvents.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.name}{ev.startDate ? ` (${ev.startDate})` : ''}
                      </option>
                    ))}
                  </optgroup>
                )}
                {pastEvents.length > 0 && (
                  <optgroup label="已結束歷史活動">
                    {pastEvents.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.name}{ev.startDate ? ` (${ev.startDate})` : ''}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>
          )}
        </div>

        <div className="wa-finance-control-right">
          <button
            type="button"
            className="web-admin-btn web-admin-btn-secondary wa-control-icon-btn"
            onClick={() => {
              setExportDefaultMode('csv');
              setExportPreviewOpen(true);
            }}
            title="匯出報表預覽 (CSV)"
            aria-label="匯出報表預覽"
          >
            <Download size={15} />
          </button>
          <button
            type="button"
            className="web-admin-btn web-admin-btn-secondary wa-control-icon-btn"
            onClick={() => {
              setExportDefaultMode('print');
              setExportPreviewOpen(true);
            }}
            title="友善列印 / PDF 預覽"
            aria-label="友善列印 / PDF"
          >
            <Printer size={15} />
          </button>
          <button
            type="button"
            className="web-admin-btn web-admin-btn-primary"
            style={{ padding: '6px 12px', fontSize: '0.82rem' }}
            onClick={() => setAddPaymentDrawerOpen(true)}
            title="新增繳費項目或發布活動額外費用"
          >
            <Plus size={14} />
            <span>新增繳費項目</span>
          </button>
        </div>
      </div>

      {/* 4 欄式 KPI 摘要列（第 2 欄為扣除退款後之實收淨額） */}
      <div className="wa-finance-kpi-row">
        <div className="wa-finance-kpi-card">
          <div className="wa-finance-kpi-label">應收總額</div>
          <div className="wa-finance-kpi-val wa-tabular-nums">
            NT$ {activeKpi.expectedTotal.toLocaleString()}
          </div>
          <div className="wa-finance-kpi-sub">
            共 {activeKpi.totalCount} 筆對帳名額
          </div>
        </div>

        <div className="wa-finance-kpi-card is-success">
          <div className="wa-finance-kpi-label">實收淨額</div>
          <div className="wa-finance-kpi-val wa-tabular-nums">
            NT$ {activeKpi.netConfirmedTotal.toLocaleString()}
          </div>
          <div className="wa-finance-kpi-sub">
            已核銷 NT$ {activeKpi.confirmedGrossTotal.toLocaleString()}
            {activeKpi.refundedTotal > 0 ? ` · 已扣除退款 NT$ ${activeKpi.refundedTotal.toLocaleString()}` : ' · 已完成對帳入帳'}
          </div>
        </div>

        <div className="wa-finance-kpi-card is-warning">
          <div className="wa-finance-kpi-label">待核銷 / 異常待繳</div>
          <div className="wa-finance-kpi-val wa-tabular-nums">
            NT$ {activeKpi.pendingTotal.toLocaleString()}
          </div>
          <div className="wa-finance-kpi-sub">
            待確認 NT$ {activeKpi.checkingTotal.toLocaleString()} / 待繳 NT$ {activeKpi.unpaidTotal.toLocaleString()}
            {activeKpi.discrepancyTotal > 0 ? ` / 異常 NT$ ${activeKpi.discrepancyTotal.toLocaleString()}` : ''}
          </div>
        </div>

        <div className="wa-finance-kpi-card">
          <div className="wa-finance-kpi-label">繳費達成率</div>
          <div className="wa-finance-kpi-val wa-tabular-nums">
            {activeKpi.completionRate.toFixed(1)}%
          </div>
          <div className="wa-finance-kpi-sub">
            {activeKpi.pendingRefundTotal > 0
              ? `另有待退款 NT$ ${activeKpi.pendingRefundTotal.toLocaleString()}`
              : '實收淨額佔應收比例'}
          </div>
        </div>
      </div>

      {/* 雙欄視覺化分析圖表區 */}
      <div className="wa-finance-charts-row">
        {reportMode === 'detail' ? (
          <>
            <ExpectedVsReceivedBar
              expected={kpiSummary.expectedTotal}
              received={kpiSummary.netConfirmedTotal}
              pending={kpiSummary.checkingTotal}
            />
            <StatusDonutChart
              confirmed={kpiSummary.confirmedCount}
              checking={kpiSummary.checkingCount}
              unpaid={kpiSummary.unpaidCount}
              total={kpiSummary.totalCount}
              confirmedAmount={kpiSummary.netConfirmedTotal}
              checkingAmount={kpiSummary.checkingTotal}
              unpaidAmount={kpiSummary.unpaidTotal + kpiSummary.discrepancyTotal}
              totalAmount={kpiSummary.expectedTotal}
            />
          </>
        ) : (
          <>
            <CategoryDonutChart
              activity={categoryTotals.activity}
              equipment={categoryTotals.equipment}
              membership={categoryTotals.membership}
              general={categoryTotals.general}
            />
            <RevenueTrendChart data={revenueTrendData} />
          </>
        )}
      </div>

      {/* 底部卡片：對帳明細與催繳名冊（支援「異常與待核帳」↔「完整明細表格」切換） */}
      <div className="wa-finance-bottom-card">
        <div className="wa-finance-bottom-header">
          <div>
            <h3 className="wa-finance-bottom-title">對帳明細與催繳名冊</h3>
            <div className="wa-finance-bottom-sub">
              切換檢視異常待核帳清單，或展開完整試算表核對繳費時間與匯款截圖
            </div>
          </div>

          <div className="wa-finance-bottom-controls wa-no-print">
            <div className="wa-segmented-control">
              <button
                type="button"
                className={`wa-segmented-btn ${bottomViewMode === 'pending' ? 'active' : ''}`}
                onClick={() => setBottomViewMode('pending')}
              >
                <Bell size={13} />
                <span>異常與待核帳 ({unpaidOrPendingRoster.length})</span>
              </button>
              <button
                type="button"
                className={`wa-segmented-btn ${bottomViewMode === 'table' ? 'active' : ''}`}
                onClick={() => setBottomViewMode('table')}
              >
                <TableIcon size={13} />
                <span>完整明細表格 ({activityFilteredItems.length})</span>
              </button>
            </div>
            <span className="web-admin-badge web-admin-badge-warning">
              {unpaidOrPendingRoster.length} 位待處理
            </span>
          </div>
        </div>

        {bottomViewMode === 'pending' ? (
          <div>
            {unpaidOrPendingRoster.length > 0 && (
              <div className="wa-batch-roster-bar wa-no-print">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.84rem', fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      className="wa-checkbox"
                      checked={
                        unpaidOrPendingRoster.length > 0 &&
                        unpaidOrPendingRoster.every((it) => rosterSelectedIds.has(it.id))
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setRosterSelectedIds(new Set(unpaidOrPendingRoster.map((it) => it.id)));
                        } else {
                          setRosterSelectedIds(new Set());
                        }
                      }}
                    />
                    <span>全選 ({unpaidOrPendingRoster.length})</span>
                  </label>
                  {rosterSelectedIds.size > 0 && (
                    <span className="wa-tabular-nums" style={{ fontSize: '0.82rem', color: 'var(--wa-text-muted)' }}>
                      已選取 {rosterSelectedIds.size} 位社員（合計待收 NT${' '}
                      {unpaidOrPendingRoster
                        .filter((it) => rosterSelectedIds.has(it.id))
                        .reduce((acc, it) => acc + (Number(it.amount) || 0), 0)
                        .toLocaleString()}
                      ）
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {rosterSelectedIds.size > 0 && (
                    <button
                      type="button"
                      className="web-admin-btn web-admin-btn-secondary"
                      style={{ padding: '5px 10px', fontSize: '0.8rem' }}
                      onClick={() => setRosterSelectedIds(new Set())}
                    >
                      清除選取
                    </button>
                  )}
                  <button
                    type="button"
                    className="web-admin-btn web-admin-btn-primary"
                    style={{ padding: '5px 12px', fontSize: '0.8rem' }}
                    disabled={rosterSelectedIds.size === 0 || isBatchReminding}
                    onClick={handleBatchRosterReminder}
                  >
                    {isBatchReminding ? <Loader2 size={13} className="animate-spin" /> : <Bell size={13} />}
                    <span>批次發送 LINE 催繳 ({rosterSelectedIds.size})</span>
                  </button>
                </div>
              </div>
            )}

            {unpaidOrPendingRoster.length === 0 ? (
              <div className="wa-report-empty-roster" style={{ margin: 16 }}>
                <CheckCircle2 size={30} style={{ color: 'var(--wa-primary)' }} />
                <p style={{ margin: '8px 0 0', fontWeight: 600 }}>目前篩選範圍所有名單皆已完成核銷！</p>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--wa-text-muted)' }}>無滯留未繳費或異常帳款</p>
              </div>
            ) : (
              <div className="wa-inline-roster-list">
                {unpaidOrPendingRoster.map((item) => {
                  const isChecked = rosterSelectedIds.has(item.id);
                  return (
                    <div
                      key={`${item.sourceType}_${item.id}`}
                      className={`wa-inline-roster-row ${isChecked ? 'selected' : ''}`}
                    >
                      <div className="wa-inline-roster-main">
                        <input
                          type="checkbox"
                          className="wa-checkbox"
                          checked={isChecked}
                          onChange={() => {
                            const next = new Set(rosterSelectedIds);
                            if (next.has(item.id)) next.delete(item.id);
                            else next.add(item.id);
                            setRosterSelectedIds(next);
                          }}
                        />
                        <span className="wa-report-roster-name">{item.name}</span>
                        {getStatusBadge(item)}
                        <span className="wa-tabular-nums" style={{ fontSize: '0.84rem', fontWeight: 600 }}>
                          應繳 NT$ {Number(item.amount || 0).toLocaleString()}
                        </span>
                        {item.is_combined && (
                          <span className="web-admin-badge web-admin-badge-neutral">
                            合併繳費，總額 NT$ {Number(item.combined_total || item.original_amount || 0).toLocaleString()}
                          </span>
                        )}
                        {item.bank_last5 && (
                          <span style={{ fontSize: '0.8rem', color: 'var(--wa-text-muted)', fontFamily: 'monospace' }}>
                            末五碼: {item.bank_last5}
                          </span>
                        )}
                        {item.created_at && (
                          <span className="wa-tabular-nums" style={{ fontSize: '0.78rem', color: 'var(--wa-text-subtle)' }}>
                            {new Date(item.created_at).toLocaleString('zh-TW', { hour12: false })}
                          </span>
                        )}
                        {(item.discrepancy_note || item.refund_reason || item.notes || item.officer_notes) && (
                          <span style={{ fontSize: '0.8rem', color: 'var(--wa-text-muted)' }}>
                            {item.discrepancy_note || item.refund_reason || item.notes || item.officer_notes}
                          </span>
                        )}
                      </div>

                      <div className="wa-inline-roster-actions wa-no-print">
                        <button
                          type="button"
                          className="web-admin-btn web-admin-btn-secondary"
                          style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                          onClick={() => handleOpenDrawer(item)}
                        >
                          <Eye size={13} />
                          <span>檢視核銷</span>
                        </button>
                        <button
                          type="button"
                          className="web-admin-btn web-admin-btn-secondary wa-report-reminder-btn"
                          onClick={() => setReminderModalItem(item)}
                          title={`向 ${item.name} 發送 LINE 繳費提醒通知`}
                        >
                          <Bell size={13} />
                          <span>發送提醒</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="wa-inline-table-wrap">
            {/* 工具列 (Notion 極簡無框工具列) */}
            <WebAdminToolbar
              search={{
                value: searchKeyword,
                onChange: setSearchKeyword,
                placeholder: '搜尋姓名、單號、末五碼...',
              }}
              filters={[
                {
                  key: 'event',
                  label: '活動項目',
                  selected: selectedEventId,
                  onChange: handleScopeChange,
                  options: [
                    { value: 'ALL', label: '全部活動款項', icon: <Calendar size={13} /> },
                    ...activeEvents.map((ev) => ({
                      value: ev.id,
                      label: `${ev.name}${ev.startDate ? ` (${ev.startDate})` : ''}`,
                      subGroup: '進行中 / 報名中活動',
                      icon: <Calendar size={13} />,
                    })),
                    ...upcomingEvents.map((ev) => ({
                      value: ev.id,
                      label: `${ev.name}${ev.startDate ? ` (${ev.startDate})` : ''}`,
                      subGroup: '籌備中 / 未來活動',
                      icon: <Calendar size={13} />,
                    })),
                    ...pastEvents.map((ev) => ({
                      value: ev.id,
                      label: `${ev.name}${ev.startDate ? ` (${ev.startDate})` : ''}`,
                      subGroup: '已結束歷史活動',
                      icon: <Calendar size={13} />,
                    })),
                  ],
                },
                {
                  key: 'status',
                  label: '核銷狀態',
                  selected: statusFilter,
                  onChange: (val) => setStatusFilter(val as typeof statusFilter),
                  options: [
                    { value: 'ALL', label: `全部狀態 (${activityFilteredItems.length})`, icon: <CheckCircle2 size={13} /> },
                    { value: 'PENDING', label: `待確認 / 待繳費 (${stats.pendingCount})`, icon: <Clock size={13} /> },
                    { value: 'CONFIRMED', label: `已核銷 (${stats.confirmedCount})`, icon: <CheckCircle2 size={13} /> },
                    { value: 'DISCREPANCY', label: `繳費異常 (${stats.discrepancyCount})`, icon: <AlertCircle size={13} /> },
                    { value: 'REFUND', label: `待退款 / 已退款 (${stats.refundCount})`, icon: <DollarSign size={13} /> },
                  ],
                },
                {
                  key: 'category',
                  label: '款項類別',
                  selected: categoryFilter,
                  onChange: setCategoryFilter,
                  options: [
                    { value: 'ALL', label: '全體款項類別', icon: <Tag size={13} /> },
                    { value: 'activity', label: '活動費用', icon: <Tag size={13} /> },
                    { value: 'equipment', label: '裝備租借', icon: <Tag size={13} /> },
                    { value: 'membership', label: '社籍社費', icon: <Tag size={13} /> },
                  ],
                },
              ]}
              sort={{
                value: sortMethod,
                defaultValue: 'TIME_DESC',
                onChange: (val) => setSortMethod(val as typeof sortMethod),
                options: [
                  { value: 'TIME_DESC', label: '時間戳記：新到舊', icon: <Clock size={13} /> },
                  { value: 'TIME_ASC', label: '時間戳記：舊到新', icon: <Clock size={13} /> },
                  { value: 'AMOUNT_DESC', label: '金額：高到低', icon: <DollarSign size={13} /> },
                  { value: 'AMOUNT_ASC', label: '金額：低到高', icon: <DollarSign size={13} /> },
                  { value: 'STATUS', label: '核銷狀態排序', icon: <CheckCircle2 size={13} /> },
                ],
              }}
              secondaryActions={[
                {
                  key: 'visibility',
                  icon: <Eye size={15} />,
                  title: '顯示與隱藏項目',
                  active: hiddenColumns.length > 0 || hiddenRowIds.size > 0,
                  onClick: () => setShowHiddenMenu((prev) => !prev),
                  popoverOpen: showHiddenMenu,
                  onPopoverClose: () => setShowHiddenMenu(false),
                  popoverContent: (
                    <div ref={hiddenMenuRef} className="wa-dropdown-panel" style={{ left: 0, right: 'auto' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 6, borderBottom: '1px solid var(--wa-border)' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.86rem', color: '#1e293b' }}>欄位與列可見度</span>
                        <button
                          type="button"
                          onClick={unhideAllColumnsAndRows}
                          style={{ background: 'none', border: 'none', color: 'var(--wa-primary)', fontSize: '0.78rem', cursor: 'pointer', fontWeight: 600 }}
                        >
                          全部顯示
                        </button>
                      </div>

                      {hiddenRowIds.size > 0 && (
                        <div style={{ padding: '6px 8px', background: '#f8fafc', borderRadius: 6, fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span>已隱藏 {hiddenRowIds.size} 列</span>
                          <button
                            type="button"
                            onClick={() => unhideAllColumnsAndRows()}
                            style={{ background: 'none', border: 'none', color: 'var(--wa-primary)', cursor: 'pointer', fontSize: '0.78rem' }}
                          >
                            還原所有列
                          </button>
                        </div>
                      )}

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 240, overflowY: 'auto', paddingRight: 4 }}>
                        {FINANCE_COLUMNS.map((col) => {
                          const isHidden = hiddenColumns.includes(col.key);
                          return (
                            <label key={col.key} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', cursor: 'pointer' }}>
                              <input
                                type="checkbox"
                                className="wa-checkbox"
                                checked={!isHidden}
                                onChange={() => {
                                  if (isHidden) unhideColumn(col.key);
                                  else hideColumn(col.key);
                                }}
                              />
                              <span>{col.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ),
                },
                {
                  key: 'reset-widths',
                  icon: <ArrowLeftRight size={15} />,
                  title: '一鍵恢復預設欄寬與順序',
                  onClick: resetColumnWidthsAndHeights,
                },
              ]}
              refresh={{
                onClick: loadData,
                loading,
                title: '重新整理財務款項清單',
              }}
              extraRightElement={
                <>
                  {selectedIds.size > 0 && (
                    <button
                      type="button"
                      className="web-admin-btn"
                      onClick={handleBatchVerify}
                      disabled={loading}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', fontSize: '0.82rem' }}
                    >
                      <Check size={14} />
                      <span>批次核銷 ({selectedIds.size} 筆)</span>
                    </button>
                  )}
                  <span style={{ fontSize: '0.8rem', color: 'var(--wa-text-subtle)' }}>
                    {filteredItems.length} 筆
                  </span>
                </>
              }
              rightActions={[
                {
                  key: 'batch-notify',
                  label: '一鍵發送通知',
                  icon: isBatchNotifying ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />,
                  title: '發送 LINE 核銷通知給所有符合「已核銷且未通知」之申報人',
                  onClick: handleBatchNotify,
                  disabled: isBatchNotifying || loading,
                },
              ]}
            />

            {/* 財務紀錄資料表格 */}
            <div className="web-admin-grid-container" style={{ borderRadius: '0 0 8px 8px', borderLeft: 'none', borderRight: 'none', borderBottom: 'none' }}>
        <table className="web-admin-table" style={{ tableLayout: 'fixed' }}>
          <thead>
            <tr>
              <th
                style={{
                  width: 44,
                  minWidth: 44,
                  maxWidth: 44,
                  textAlign: 'center',
                  position: 'sticky',
                  left: 0,
                  zIndex: 25,
                  backgroundColor: '#f8fafc',
                  borderRight: '1px solid var(--wa-border)',
                }}
              >
                <input
                  type="checkbox"
                  className="wa-checkbox"
                  onChange={(e) => handleSelectAll(e.target.checked)}
                  checked={
                    filteredItems.length > 0 &&
                    selectedIds.size > 0 &&
                    filteredItems
                      .filter((p) => p.status.includes('待確認') || p.status.includes('Checking'))
                      .every((p) => selectedIds.has(p.id))
                  }
                />
              </th>
              <th
                style={{
                  width: 46,
                  minWidth: 46,
                  maxWidth: 46,
                  textAlign: 'center',
                  position: 'sticky',
                  left: 44,
                  zIndex: 25,
                  backgroundColor: '#f8fafc',
                  borderRight: '1px solid var(--wa-border)',
                }}
              >
                #
              </th>
              {visibleColumns.map((col) => {
                const isPinned = pinnedColumns.includes(col.key);
                const stickyLeft = isPinned ? stickyLeftPositions[col.key] : undefined;
                const width = columnWidths[col.key] || col.defaultWidth;

                return (
                  <th
                    key={col.key}
                    className={`${isPinned ? 'wa-col-pinned' : ''} ${lastPinnedKey === col.key ? 'wa-col-pinned-last' : ''} ${dragOverColKey === col.key ? 'wa-col-drag-over' : ''
                      }`}
                    style={{
                      width: `${width}px`,
                      minWidth: `${width}px`,
                      maxWidth: `${width}px`,
                      boxSizing: 'border-box',
                      position: isPinned ? 'sticky' : undefined,
                      left: stickyLeft !== undefined ? `${stickyLeft}px` : undefined,
                      zIndex: isPinned ? 20 : undefined,
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (draggedColKey && draggedColKey !== col.key) {
                        setDragOverColKey(col.key);
                      }
                    }}
                    onDragLeave={() => setDragOverColKey(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (draggedColKey && draggedColKey !== col.key) {
                        reorderColumn(draggedColKey, col.key);
                      }
                      setDraggedColKey(null);
                      setDragOverColKey(null);
                    }}
                  >
                    <div className="wa-th-inner">
                      <span className="wa-th-label">{col.label}</span>

                      <div className="wa-th-actions-overlay">
                        <div
                          className="wa-col-drag-handle"
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/plain', col.key);
                            setDraggedColKey(col.key);
                          }}
                          title="按住拖拉調整欄位順序"
                        >
                          <GripVertical size={13} />
                        </div>
                        <button
                          type="button"
                          className="wa-th-btn"
                          title="向左移動欄位"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveColumn(col.key, 'left');
                          }}
                        >
                          <ChevronLeft size={13} />
                        </button>
                        <button
                          type="button"
                          className="wa-th-btn"
                          title="向右移動欄位"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveColumn(col.key, 'right');
                          }}
                        >
                          <ChevronRight size={13} />
                        </button>
                        <button
                          type="button"
                          className={`wa-th-btn ${isPinned ? 'active' : ''}`}
                          title={isPinned ? '取消釘選' : '釘選至最左側'}
                          onClick={(e) => {
                            e.stopPropagation();
                            togglePinColumn(col.key);
                          }}
                        >
                          <Pin size={13} />
                        </button>
                        <button
                          type="button"
                          className="wa-th-btn"
                          title="隱藏此欄位"
                          onClick={(e) => {
                            e.stopPropagation();
                            hideColumn(col.key);
                          }}
                        >
                          <EyeOff size={13} />
                        </button>
                      </div>
                    </div>

                    <div
                      className="wa-col-resizer"
                      onMouseDown={(e) => startResizing(col.key, e)}
                      title="拖曳調整欄寬"
                    />
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {filteredItems.length === 0 ? (
              <tr>
                <td colSpan={visibleColumns.length + 2} style={{ textAlign: 'center', padding: '50px 0', color: 'var(--wa-text-muted)' }}>
                  {loading ? '財務款項載入中...' : '尚無符合條件之財務款項紀錄'}
                </td>
              </tr>
            ) : (
              sortedItems.map((item, idx) => {
                const isSelected = selectedIds.has(item.id);
                const isItemProcessing = processingId === item.id;
                const isRowPinned = pinnedRowIds.has(item.id);

                const isChecking =
                  item.status.includes('待確認') ||
                  item.status.includes('Checking');

                const isIdExpanded = expandedCells.has(`${item.id}:id`);
                const isTypeExpanded = expandedCells.has(`${item.id}:type`);
                const isNotesExpanded = expandedCells.has(`${item.id}:notes`);

                return (
                  <tr
                    key={item.id}
                    className={`${isSelected ? 'selected' : ''} ${isRowPinned ? 'wa-row-pinned' : ''} ${dragOverRowId === item.id ? 'wa-row-drag-over' : ''
                      }`}
                    style={{
                      backgroundColor: isSelected ? 'rgba(5, 150, 105, 0.04)' : undefined,
                      height: rowHeights[item.id] ? `${rowHeights[item.id]}px` : undefined
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (draggedRowId && draggedRowId !== item.id) {
                        setDragOverRowId(item.id);
                      }
                    }}
                    onDragLeave={() => setDragOverRowId(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleDropRow(item.id);
                    }}
                  >
                    {/* 勾選核取方塊 */}
                    <td
                      style={{
                        textAlign: 'center',
                        position: 'sticky',
                        left: 0,
                        zIndex: 10,
                        backgroundColor: '#ffffff',
                        borderRight: '1px solid var(--wa-border)',
                      }}
                    >
                      {isChecking ? (
                        <input
                          type="checkbox"
                          className="wa-checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelect(item.id)}
                        />
                      ) : null}
                    </td>

                    {/* 序號儲存格與四角懸浮操作列 + 中央拖曳手柄 */}
                    <td
                      className="wa-row-index-cell"
                      style={{
                        position: 'sticky',
                        left: 44,
                        zIndex: 10,
                        backgroundColor: isRowPinned ? '#f0fdf4' : '#ffffff',
                        borderRight: '1px solid var(--wa-border)',
                      }}
                    >
                      <span className="wa-row-index-text">{idx + 1}</span>

                      <div className="wa-row-actions-quad">
                        <button
                          type="button"
                          className="wa-row-quad-btn wa-row-quad-tl"
                          title="上移此列"
                          onClick={() => moveRow(item.id, 'up')}
                        >
                          <ArrowUp size={11} />
                        </button>
                        <button
                          type="button"
                          className={`wa-row-quad-btn wa-row-quad-tr ${isRowPinned ? 'active' : ''}`}
                          title={isRowPinned ? '取消置頂' : '固定至最上方'}
                          onClick={() => togglePinRow(item.id)}
                        >
                          <Pin size={11} />
                        </button>

                        <div
                          className="wa-row-drag-handle"
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/plain', item.id);
                            setDraggedRowId(item.id);
                          }}
                          title="按住拖拉調整列順序"
                        >
                          <GripVertical size={13} />
                        </div>

                        <button
                          type="button"
                          className="wa-row-quad-btn wa-row-quad-bl"
                          title="下移此列"
                          onClick={() => moveRow(item.id, 'down')}
                        >
                          <ArrowDown size={11} />
                        </button>
                        <button
                          type="button"
                          className="wa-row-quad-btn wa-row-quad-br"
                          title="隱藏此列"
                          onClick={() => hideRow(item.id)}
                        >
                          <EyeOff size={11} />
                        </button>
                      </div>

                      <div
                        className="wa-row-resizer"
                        onMouseDown={(e) => startRowResizing(item.id, e)}
                        title="拖曳調整列高"
                      />
                    </td>

                    {/* 動態渲染可見欄位資料 */}
                    {visibleColumns.map((col) => {
                      const isPinned = pinnedColumns.includes(col.key);
                      const stickyLeft = isPinned ? stickyLeftPositions[col.key] : undefined;
                      const width = columnWidths[col.key] || col.defaultWidth;
                      const baseTdStyle: React.CSSProperties = {
                        width: `${width}px`,
                        minWidth: `${width}px`,
                        maxWidth: `${width}px`,
                        boxSizing: 'border-box',
                        overflow: 'hidden',
                        position: isPinned ? 'sticky' : undefined,
                        left: stickyLeft !== undefined ? `${stickyLeft}px` : undefined,
                        zIndex: isPinned ? 10 : undefined,
                      };

                      switch (col.key) {
                        case 'id':
                          return (
                            <td
                              key={col.key}
                              className={`wa-clickable-cell ${isPinned ? 'wa-col-pinned' : ''} ${lastPinnedKey === 'id' ? 'wa-col-pinned-last' : ''}`}
                              style={{
                                ...baseTdStyle,
                                fontFamily: 'monospace',
                                fontSize: '0.8rem',
                                color: 'var(--wa-text-muted)',
                              }}
                              onClick={() => toggleCellExpand(`${item.id}:id`)}
                              title={isIdExpanded ? '點擊收合' : '點擊展開全文'}
                            >
                              <span className={isIdExpanded ? 'wa-cell-expanded' : 'wa-cell-ellipsis'}>
                                {item.id}
                              </span>
                            </td>
                          );

                        case 'applicant':
                          return (
                            <td
                              key={col.key}
                              className={`${isPinned ? 'wa-col-pinned' : ''} ${lastPinnedKey === 'applicant' ? 'wa-col-pinned-last' : ''}`}
                              style={{
                                ...baseTdStyle,
                                maxWidth: columnWidths['applicant'] || col.defaultWidth || 150,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              <button
                                type="button"
                                className="wa-name-capsule-btn"
                                style={{ maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                                onClick={() => handleOpenProfileModal(item)}
                                title={item.name ? `${item.name} (點擊查看完整個人資料)` : '點擊查看完整個人資料'}
                              >
                                <User size={13} style={{ flexShrink: 0 }} />
                                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name || '未知申請人'}</span>
                              </button>
                            </td>
                          );

                        case 'type':
                          return (
                            <td
                              key={col.key}
                              className={`wa-clickable-cell ${isPinned ? 'wa-col-pinned' : ''} ${lastPinnedKey === 'type' ? 'wa-col-pinned-last' : ''}`}
                              style={baseTdStyle}
                              onClick={() => toggleCellExpand(`${item.id}:type`)}
                              title={isTypeExpanded ? '點擊收合' : '點擊展開全文'}
                            >
                              <div className={isTypeExpanded ? 'wa-cell-expanded' : 'wa-cell-ellipsis'}>
                                {renderPaymentType(item, (loanId) => handleOpenLoanDrawer(loanId, item))}
                              </div>
                            </td>
                          );

                        case 'amount':
                          return (
                            <td
                              key={col.key}
                              className={`${isPinned ? 'wa-col-pinned' : ''} ${lastPinnedKey === 'amount' ? 'wa-col-pinned-last' : ''}`}
                              style={{
                                ...baseTdStyle,
                                fontFamily: 'monospace',
                                fontWeight: 700,
                                color: 'var(--wa-text)',
                              }}
                            >
                              <div>${item.amount}</div>
                              {item.is_combined && (
                                <div style={{ fontSize: '0.72rem', color: 'var(--wa-primary)', fontWeight: 500, fontFamily: 'sans-serif' }}>
                                  (合併總額 ${item.combined_total})
                                </div>
                              )}
                            </td>
                          );

                        case 'bank_last5':
                          return (
                            <td
                              key={col.key}
                              className={`${isPinned ? 'wa-col-pinned' : ''} ${lastPinnedKey === 'bank_last5' ? 'wa-col-pinned-last' : ''}`}
                              style={{
                                ...baseTdStyle,
                                fontFamily: 'monospace',
                                fontWeight: 600,
                              }}
                            >
                              {item.bank_last5 ? (
                                <span className="web-admin-badge web-admin-badge-neutral">{item.bank_last5}</span>
                              ) : (
                                <span style={{ color: 'var(--wa-text-muted)' }}>-</span>
                              )}
                            </td>
                          );

                        case 'proof_image_url':
                          return (
                            <td
                              key={col.key}
                              className={`${isPinned ? 'wa-col-pinned' : ''} ${lastPinnedKey === 'proof_image_url' ? 'wa-col-pinned-last' : ''}`}
                              style={{
                                ...baseTdStyle,
                                textAlign: 'center',
                              }}
                            >
                              {item.proof_image_url ? (
                                <div
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    width: 36,
                                    height: 36,
                                    borderRadius: 6,
                                    overflow: 'hidden',
                                    border: '1px solid #cbd5e1',
                                    cursor: 'pointer',
                                    backgroundColor: '#f8fafc',
                                    boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                                    margin: '0 auto'
                                  }}
                                  onClick={() => setPreviewReceiptUrl(item.proof_image_url || null)}
                                  title="點擊預覽匯款證明大圖"
                                >
                                  <img
                                    src={item.proof_image_url}
                                    alt="匯款證明"
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                  />
                                </div>
                              ) : (
                                <span style={{ color: 'var(--wa-text-muted)' }}>-</span>
                              )}
                            </td>
                          );

                        case 'status':
                          return (
                            <td
                              key={col.key}
                              className={`${isPinned ? 'wa-col-pinned' : ''} ${lastPinnedKey === 'status' ? 'wa-col-pinned-last' : ''}`}
                              style={baseTdStyle}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'nowrap', overflow: 'hidden', maxWidth: '100%' }}>
                                <div style={{ minWidth: 0, flexShrink: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {getStatusBadge(item.status)}
                                </div>

                                {isChecking ? (
                                  <button
                                    type="button"
                                    className="web-admin-btn"
                                    style={{ padding: '3px 8px', fontSize: '0.74rem', flexShrink: 0 }}
                                    disabled={isItemProcessing}
                                    onClick={() => handleVerifyItem(item)}
                                    title="單鍵直接核銷此款項"
                                  >
                                    {isItemProcessing ? (
                                      <Loader2 size={12} className="animate-spin" />
                                    ) : (
                                      <>
                                        <Check size={12} />
                                        <span>核銷</span>
                                      </>
                                    )}
                                  </button>
                                ) : null}
                              </div>
                            </td>
                          );

                        case 'notification_status': {
                          const isNotified = item.notification_status === '已通知';
                          return (
                            <td
                              key={col.key}
                              className={`${isPinned ? 'wa-col-pinned' : ''} ${lastPinnedKey === 'notification_status' ? 'wa-col-pinned-last' : ''}`}
                              style={baseTdStyle}
                            >
                              <span
                                className={`web-admin-badge ${isNotified ? 'web-admin-badge-success' : 'web-admin-badge-neutral'}`}
                                style={{ maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'inline-block' }}
                                title={isNotified ? '已通知' : '未通知'}
                              >
                                {isNotified ? '已通知' : '未通知'}
                              </span>
                            </td>
                          );
                        }

                        case 'created_at':
                          return (
                            <td
                              key={col.key}
                              className={`${isPinned ? 'wa-col-pinned' : ''} ${lastPinnedKey === 'created_at' ? 'wa-col-pinned-last' : ''}`}
                              style={{
                                ...baseTdStyle,
                                fontSize: '0.78rem',
                                color: 'var(--wa-text-muted)',
                              }}
                            >
                              {item.created_at ? new Date(item.created_at).toLocaleString('zh-TW', { hour12: false }) : '-'}
                            </td>
                          );

                        case 'notes':
                          return (
                            <td
                              key={col.key}
                              className={`wa-clickable-cell ${isPinned ? 'wa-col-pinned' : ''} ${lastPinnedKey === 'notes' ? 'wa-col-pinned-last' : ''}`}
                              style={{
                                ...baseTdStyle,
                                fontSize: '0.82rem',
                                color: 'var(--wa-text-muted)',
                              }}
                              onClick={() => toggleCellExpand(`${item.id}:notes`)}
                              title={isNotesExpanded ? '點擊收合' : '點擊展開全文'}
                            >
                              <span className={isNotesExpanded ? 'wa-cell-expanded' : 'wa-cell-ellipsis'}>
                                {item.officer_notes || item.notes || '-'}
                              </span>
                            </td>
                          );

                        case 'actions':
                          return (
                            <td
                              key={col.key}
                              className={`${isPinned ? 'wa-col-pinned' : ''} ${lastPinnedKey === 'actions' ? 'wa-col-pinned-last' : ''}`}
                              style={{
                                ...baseTdStyle,
                                textAlign: 'center',
                              }}
                            >
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, justifyContent: 'center' }}>
                                <button
                                  type="button"
                                  className="wa-icon-action-btn"
                                  title="編輯此筆財務款項詳情"
                                  aria-label="編輯此筆財務款項詳情"
                                  onClick={() => handleOpenDrawer(item)}
                                >
                                  <Pencil size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="wa-icon-action-btn"
                                  title="發送催繳/繳費通知"
                                  aria-label="發送催繳/繳費通知"
                                  onClick={() => setReminderModalItem(item)}
                                >
                                  <Bell size={13} />
                                </button>
                              </div>
                            </td>
                          );

                        default:
                          return <td key={col.key} style={baseTdStyle}>-</td>;
                      }
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
            </div>
          </div>
        )}
      </div>

      {/* 手機風格社員詳細個人資料彈窗 (點擊姓名膠囊觸發，底部具前往個人資料編輯功能) */}
      <MemberProfileModal
        isOpen={Boolean(profileModalUserId)}
        mode="modal"
        onClose={() => {
          setProfileModalUserId(null);
          setProfileModalMember(null);
        }}
        userId={profileModalUserId}
        officerUserId={session.userId}
        initialMember={profileModalMember}
        onOpenEditDrawer={(uid) => {
          setProfileModalUserId(null);
          setProfileModalMember(null);
          setEditDrawerUserId(uid);
          setEditDrawerOpen(true);
        }}
        onNavigateToDetail={(uid) => {
          setProfileModalUserId(null);
          setProfileModalMember(null);
          navigate(`/admin-web/members?userId=${encodeURIComponent(uid)}`);
        }}
      />

      {/* 右側滑出式個人資料編輯抽屜 */}
      <MemberEditDrawer
        isOpen={editDrawerOpen}
        onClose={() => {
          setEditDrawerOpen(false);
          setEditDrawerUserId(null);
        }}
        userId={editDrawerUserId}
        officerUserId={session.userId}
        jwt={session.jwt}
        onSaved={() => {
          loadPayments();
          setSuccessMsg('社員資料已成功更新！');
          setTimeout(() => setSuccessMsg(null), 3000);
        }}
      />

      {/* 右側雙欄懸浮圓角核銷抽屜 (FinanceVerifyDrawer) */}
      <FinanceVerifyDrawer
        isOpen={drawerOpen && Boolean(editingItem)}
        item={editingItem}
        officerUserId={session.userId}
        previewImageUrl={previewReceiptUrl}
        onSetPreviewImageUrl={setPreviewReceiptUrl}
        editStatus={drawerStatus}
        onChangeStatus={setDrawerStatus}
        editNotificationStatus={drawerNotificationStatus}
        onChangeNotificationStatus={setDrawerNotificationStatus}
        editOfficerNotes={drawerNotes}
        onChangeOfficerNotes={setDrawerNotes}
        actualAmountInput={drawerActualAmount}
        onChangeActualAmountInput={setDrawerActualAmount}
        discrepancyReasons={drawerDiscrepancyReasons}
        onChangeDiscrepancyReasons={setDrawerDiscrepancyReasons}
        discrepancyNote={drawerDiscrepancyNote}
        onChangeDiscrepancyNote={setDrawerDiscrepancyNote}
        sendDiscrepancyNotice={drawerSendDiscrepancyNotice}
        onChangeSendDiscrepancyNotice={setDrawerSendDiscrepancyNotice}
        refundStatus={drawerRefundStatus}
        onChangeRefundStatus={setDrawerRefundStatus}
        refundAmountInput={drawerRefundAmount}
        onChangeRefundAmountInput={setDrawerRefundAmount}
        refundMethod={drawerRefundMethod}
        onChangeRefundMethod={setDrawerRefundMethod}
        refundReason={drawerRefundReason}
        onChangeRefundReason={setDrawerRefundReason}
        refundedAtInput={drawerRefundedAt}
        onChangeRefundedAtInput={setDrawerRefundedAt}
        refundProofUrl={drawerRefundProofUrl}
        onChangeRefundProofUrl={setDrawerRefundProofUrl}
        isSaving={isSavingDrawer}
        onClose={handleCloseDrawer}
        onSave={handleSaveDrawer}
        onOpenLoanDetail={(it) => {
          const loanId =
            it.target_id ||
            (it.sourceType === 'loan' ? it.id : '') ||
            (it.type?.match(/(ORD_\w+|LN_\w+)/)?.[0] || it.id);
          handleOpenLoanDrawer(loanId, it);
        }}
        sideLoanNode={
          sideLoanItem ? (
            <div className="wa-drawer-side-loan" onClick={(e) => e.stopPropagation()}>
              <div className="wa-drawer-side-loan-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div>
                    <div style={{ fontSize: '0.95rem' }}>裝備借用單詳情</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--wa-text-muted)', fontFamily: 'monospace' }}>
                      {sideLoanItem.id}
                    </div>
                  </div>
                  {sideLoanLoading && <Loader2 size={14} className="animate-spin" />}
                </div>
                <button
                  type="button"
                  className="wa-drawer-close-btn"
                  onClick={() => setSideLoanItem(null)}
                  title="關閉裝備借用單"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="wa-drawer-side-loan-body">
                <div className="wa-form-section">
                  <div className="wa-form-section-title">借用人資訊</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '0.86rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ color: 'var(--wa-text-muted)' }}>姓名：</span>
                      <button
                        type="button"
                        className="wa-name-capsule-btn"
                        onClick={() => {
                          if (sideProfileUserId === sideLoanItem.line_user_id) {
                            setSideProfileUserId(null);
                          } else {
                            setSideProfileUserId(sideLoanItem.line_user_id);
                          }
                        }}
                        title="展開個人詳細資料"
                      >
                        <User size={13} />
                        <span>{sideLoanItem.name}</span>
                      </button>
                    </div>
                    <div>
                      <span style={{ color: 'var(--wa-text-muted)' }}>電話：</span>
                      <span>{sideLoanItem.phone || '-'}</span>
                    </div>
                    <div style={{ gridColumn: 'span 2' }}>
                      <span style={{ color: 'var(--wa-text-muted)' }}>系所 / 學號：</span>
                      <span>{`${sideLoanItem.department || ''} ${sideLoanItem.student_id || ''}`.trim() || '-'}</span>
                    </div>
                  </div>
                </div>

                <div className="wa-form-section">
                  <div className="wa-form-section-title">借用時程與帳務</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '0.86rem' }}>
                    <div>
                      <span style={{ color: 'var(--wa-text-muted)' }}>預計領取：</span>
                      <strong>{sideLoanItem.start_date}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--wa-text-muted)' }}>預計歸還：</span>
                      <strong>{sideLoanItem.end_date}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--wa-text-muted)' }}>借用天數：</span>
                      <span>{sideLoanItem.days} 天</span>
                    </div>
                    <div>
                      <span style={{ color: 'var(--wa-text-muted)' }}>應收租金：</span>
                      <strong style={{ color: 'var(--wa-primary)' }}>${sideLoanItem.total_fee || sideLoanItem.total_rent || 0} 元</strong>
                    </div>
                  </div>
                </div>

                <div className="wa-form-section">
                  <div className="wa-form-section-title">借用裝備清單 ({sideLoanItem.items?.length || 0} 項)</div>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--wa-border)', color: 'var(--wa-text-muted)' }}>
                        <th style={{ textAlign: 'left', padding: '4px 0' }}>品項名稱</th>
                        <th style={{ textAlign: 'center', padding: '4px 0' }}>數量</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(sideLoanItem.items || []).map((loanEquip: any, idx: number) => (
                        <tr key={idx} style={{ borderBottom: '1px solid var(--wa-border)' }}>
                          <td style={{ padding: '6px 0', fontWeight: 600 }}>{loanEquip.name || loanEquip.equipment_id}</td>
                          <td style={{ textAlign: 'center', padding: '6px 0' }}>{loanEquip.quantity || 1}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="wa-form-section">
                  <div className="wa-form-section-title">裝備租借狀態調整</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <select
                      className="web-admin-select"
                      style={{ width: '100%' }}
                      value={sideLoanStatus}
                      onChange={(e) => setSideLoanStatus(e.target.value as any)}
                    >
                      <option value="待領取 To Be Collected">待領取 To Be Collected</option>
                      <option value="租借中 Borrowed">租借中 Borrowed</option>
                      <option value="已歸還 Returned">已歸還 Returned</option>
                      <option value="已取消 Cancelled">已取消 Cancelled</option>
                    </select>

                    <textarea
                      className="web-admin-textarea"
                      rows={2}
                      placeholder="幹部審核備註..."
                      value={sideLoanNotes}
                      onChange={(e) => setSideLoanNotes(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="wa-drawer-footer">
                <button
                  type="button"
                  className="web-admin-btn web-admin-btn-secondary"
                  onClick={() => setSideLoanItem(null)}
                  disabled={sideLoanSaving}
                >
                  關閉
                </button>
                <button
                  type="button"
                  className="web-admin-btn"
                  onClick={handleSaveSideLoan}
                  disabled={sideLoanSaving}
                >
                  {sideLoanSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                  <span>{sideLoanSaving ? '儲存中...' : '儲存租借狀態'}</span>
                </button>
              </div>
            </div>
          ) : null
        }
      />

      {/* 匯出報表預覽彈窗 */}
      <FinanceExportPreviewModal
        key={`${exportPreviewOpen}-${exportDefaultMode}`}
        isOpen={exportPreviewOpen}
        onClose={() => setExportPreviewOpen(false)}
        items={reportMode === 'detail' ? activityFilteredItems : dateFilteredItems}
        scopeTitle={reportMode === 'detail' ? scopeDisplayTitle : '全社綜合走勢'}
        periodLabel={periodDisplayLabel}
        defaultMode={exportDefaultMode}
        onPrint={() => window.print()}
      />

      {/* 匯款收據證明圖片放大檢視彈窗 (僅在未開啟詳細抽屜時呈現) */}
      {!drawerOpen && previewReceiptUrl && (
        <div className="wa-modal-backdrop" onClick={() => setPreviewReceiptUrl(null)}>
          <div
            className="wa-modal-container"
            style={{ maxWidth: 700, padding: 16, background: '#ffffff', borderRadius: 12, textAlign: 'center' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>匯款收據/證明預覽</span>
              <button
                type="button"
                className="wa-drawer-close-btn"
                onClick={() => setPreviewReceiptUrl(null)}
              >
                <X size={18} />
              </button>
            </div>
            <img
              src={previewReceiptUrl}
              alt="匯款單據"
              style={{ maxWidth: '100%', maxHeight: '75vh', objectFit: 'contain', borderRadius: 8 }}
            />
          </div>
        </div>
      )}
      {/* 新增繳費項目抽屜 */}
      <AddPaymentDrawer
        isOpen={addPaymentDrawerOpen}
        onClose={() => setAddPaymentDrawerOpen(false)}
        events={events}
        members={members}
        officerUserId={session.userId}
        onSuccess={() => {
          loadPayments();
        }}
      />

      {/* 單筆催繳通知彈窗 */}
      <PaymentReminderModal
        isOpen={Boolean(reminderModalItem)}
        onClose={() => setReminderModalItem(null)}
        item={reminderModalItem}
        onSuccess={() => {
          setReminderModalItem(null);
          loadPayments();
        }}
      />
    </>
  );
};
