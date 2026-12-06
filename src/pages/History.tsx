import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  User,
  Calendar,
  Tent,
  CreditCard,
  FileText,
  AlertCircle,
  X,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  ZoomIn,
  ZoomOut,
  ArrowRight,
  Image as ImageIcon
} from 'lucide-react';
import {
  fetchPaymentHistoryFromSupabase,
  fetchDashboardFromSupabase,
  type DashboardActivityData,
  type DashboardEquipmentData
} from '../utils/supabaseClient';
import { getDirectImageUrl } from '../utils/image';
import '../App.css';
import '../styles/mobileRedesign.css';

interface HistoryItem {
  id: string;
  date: string;
  type: string; // '社費' | '活動' | '裝備' | '全部'
  title: string;
  amount: number;
  last5Digits: string;
  note?: string;
  proofImageUrl?: string;
  status: string;
}

interface PaymentHistoryData {
  totalSpent: number;
  history: HistoryItem[];
}

type SectionTab = 'events' | 'equipment' | 'payments';
type PaymentCategoryTab = '全部' | '社費' | '活動' | '裝備';

function History({ userId }: { userId: string }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<PaymentHistoryData | null>(null);
  const [activities, setActivities] = useState<DashboardActivityData[]>([]);
  const [equipments, setEquipments] = useState<DashboardEquipmentData[]>([]);
  const [sectionTab, setSectionTab] = useState<SectionTab>('payments');
  const [activeTab, setActiveTab] = useState<PaymentCategoryTab>('全部');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);
  const [lightboxItem, setLightboxItem] = useState<HistoryItem | null>(null);
  const [isReceiptZoomed, setIsReceiptZoomed] = useState(false);

  const getTabLabel = (tab: PaymentCategoryTab) => {
    switch (tab) {
      case '全部': return t('history.tab.all');
      case '社費': return t('history.tab.membership');
      case '活動': return t('history.tab.activity');
      case '裝備': return t('history.tab.equipment');
    }
  };

  useEffect(() => {
    let ignore = false;

    const fetchData = async () => {
      try {
        if (userId && userId !== 'TEST_USER_ID') {
          const [historyRes, dashboardRes] = await Promise.allSettled([
            fetchPaymentHistoryFromSupabase(userId),
            fetchDashboardFromSupabase(userId)
          ]);

          if (ignore) return;

          const errors: string[] = [];

          if (historyRes.status === 'fulfilled') {
            if (historyRes.value) {
              setData(historyRes.value);
            }
          } else {
            errors.push(`[Supabase 繳費歷史失敗]: ${historyRes.reason?.message || String(historyRes.reason)}`);
          }

          if (dashboardRes.status === 'fulfilled') {
            if (dashboardRes.value) {
              setActivities(dashboardRes.value.activities || []);
              setEquipments(dashboardRes.value.equipments || []);
            }
          } else {
            errors.push(`[Supabase 活動與裝備紀錄失敗]: ${dashboardRes.reason?.message || String(dashboardRes.reason)}`);
          }

          if (errors.length > 0) {
            setError(errors.join(' | '));
          }
        } else {
          if (!ignore) {
            setData({
              totalSpent: 1700,
              history: [
                {
                  id: 'row_15',
                  date: '2026/11/15 21:30',
                  type: '活動',
                  title: '奇萊南華兩天一夜 (活動費與保險)',
                  amount: 1800,
                  last5Digits: '48291',
                  note: '活動與入園保險費',
                  proofImageUrl: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=600',
                  status: '已核銷 Confirmed'
                },
                {
                  id: 'row_14',
                  date: '2026/11/02 18:45',
                  type: '活動',
                  title: '合歡山主東峰迎新隊',
                  amount: 1200,
                  last5Digits: '33019',
                  note: '金額與應繳不符，請補繳 NT$ 200 並重新上傳憑證',
                  status: '對帳失敗 / 異常'
                },
                {
                  id: 'row_12',
                  date: '2026/09/20 14:15',
                  type: '社費',
                  title: '115-1 學期社費 (Membership Fee)',
                  amount: 200,
                  last5Digits: '98765',
                  status: '已核銷 Confirmed'
                },
                {
                  id: 'row_10',
                  date: '2026/09/10 11:20',
                  type: '裝備',
                  title: '黑冰 Z400 羽絨睡袋 (租期: 2天)',
                  amount: 150,
                  last5Digits: '55667',
                  note: '睡袋租借押金與租金',
                  status: '待確認 Checking'
                }
              ]
            });
            setActivities([
              {
                eventId: 'evt_001',
                eventName: '奇萊南華兩天一夜',
                eventNameZh: '奇萊南華兩天一夜',
                eventNameEn: 'Qilai South & Nanhua 2D1N',
                date: '2026/11/14 - 11/15',
                reviewStatus: '正取',
                payStatus: '已確認',
                code: 'QL-2026-11'
              },
              {
                eventId: 'evt_002',
                eventName: '合歡山主東峰迎新隊',
                eventNameZh: '合歡山主東峰迎新隊',
                eventNameEn: 'Hehuan Main & East Peak Welcome Trip',
                date: '2026/12/19 - 12/20',
                reviewStatus: '正取',
                payStatus: '未繳費',
                code: 'HH-2026-12'
              },
              {
                eventId: 'evt_003',
                eventName: '加羅湖兩天一夜',
                eventNameZh: '加羅湖兩天一夜',
                eventNameEn: 'Jialuo Lake 2D1N',
                date: '2026/10/18 - 10/19',
                reviewStatus: '候補',
                payStatus: '免繳費',
                code: 'JL-2026-10'
              }
            ]);
            setEquipments([
              {
                orderId: 'LOAN-20261110-01',
                itemName: '四人輕量雙層帳 x1、羽絨睡袋 x1',
                pickupDate: '2026/11/13',
                returnDate: '2026/11/16',
                status: '已歸還 Returned',
                payStatus: '已確認'
              },
              {
                orderId: 'LOAN-20261215-04',
                itemName: '黑冰 Z400 羽絨睡袋 x1',
                pickupDate: '2026/12/18',
                returnDate: '2026/12/21',
                status: '已預約・待領取',
                payStatus: '待查帳'
              }
            ]);
          }
        }
      } catch (err: unknown) {
        console.error('取得歷史紀錄失敗:', err);
        if (!ignore) {
          const msg = err instanceof Error ? err.message : String(err);
          setError(`${t('history.error.networkError')} (${msg})`);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      ignore = true;
    };
  }, [userId, t]);

  const filteredHistory = useMemo(() => {
    if (!data) return [];
    if (activeTab === '全部') return data.history;
    return data.history.filter(item => item.type === activeTab);
  }, [data, activeTab]);

  const pendingCount = useMemo(() => {
    if (!data) return 0;
    return data.history.filter(item =>
      item.status.indexOf('待確認') > -1 ||
      item.status.indexOf('待核對') > -1 ||
      item.status.indexOf('Checking') > -1
    ).length;
  }, [data]);

  const confirmedPaymentCount = useMemo(() => {
    if (!data) return 0;
    return data.history.filter(item => {
      const s = String(item.status || '');
      return s.includes('已核銷') || s.includes('Confirmed') || s.includes('已確認') || s.includes('Paid');
    }).length;
  }, [data]);

  const toggleExpand = (id: string) => {
    setExpandedId(prev => (prev === id ? null : id));
  };

  const getStatusStyle = (status: string) => {
    const s = String(status || '').trim();
    if (s.includes('失敗') || s.includes('退回') || s.includes('錯誤') || s.includes('異常') || s.includes('退件')) {
      return { bg: '#fee2e2', color: '#b91c1c', dot: '#ef4444', label: t('history.status.failed'), isException: true };
    }
    if (s.includes('待確認') || s.includes('待核對') || s.includes('Checking') || s.includes('審核中') || s.includes('未核對') || s.includes('待查帳')) {
      return { bg: '#fef3c7', color: '#b45309', dot: '#f59e0b', label: t('history.status.checking'), isException: false };
    }
    if (s.includes('已核銷') || s.includes('Confirmed') || s.includes('已確認') || s.includes('已核對') || s.includes('已繳') || s.includes('Paid')) {
      return { bg: '#dcfce7', color: '#15803d', dot: '#16a34a', label: t('history.status.confirmed'), isException: false };
    }
    return { bg: '#fef3c7', color: '#b45309', dot: '#f59e0b', label: t('history.status.checking'), isException: false };
  };

  const getReviewBadgeClass = (status: string) => {
    const s = String(status || '');
    if (s.includes('正取') || s.includes('錄取') || s.includes('完成') || s.includes('出席')) return 'mr-badge mr-badge-emerald';
    if (s.includes('取消') || s.includes('拒絕') || s.includes('未錄取')) return 'mr-badge mr-badge-red';
    return 'mr-badge mr-badge-amber';
  };

  const getPayBadgeClass = (status: string) => {
    const s = String(status || '');
    if (s.includes('已確認') || s.includes('已核銷') || s.includes('Confirmed') || s.includes('免繳')) return 'mr-badge mr-badge-emerald';
    if (s.includes('未繳') || s.includes('異常') || s.includes('失敗')) return 'mr-badge mr-badge-red';
    return 'mr-badge mr-badge-amber';
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case '社費': return <User size={18} color="#059669" />;
      case '活動': return <Calendar size={18} color="#2563eb" />;
      case '裝備': return <Tent size={18} color="#d97706" />;
      default: return <CreditCard size={18} color="#64748b" />;
    }
  };

  const openReceiptModal = (item: HistoryItem) => {
    if (!item.proofImageUrl) return;
    const directUrl = getDirectImageUrl(item.proofImageUrl, 1600) || item.proofImageUrl;
    setLightboxItem(item);
    setLightboxImageUrl(directUrl);
    setIsReceiptZoomed(false);
  };

  const closeReceiptModal = () => {
    setLightboxImageUrl(null);
    setLightboxItem(null);
    setIsReceiptZoomed(false);
  };

  if (loading) {
    return (
      <div className="loading-state" style={{ minHeight: '80vh', justifyContent: 'center' }}>
        <div className="spinner"></div>
        <p>{t('history.loading')}</p>
      </div>
    );
  }

  return (
    <div className="mr-page animate-fade-in">
      {error && (
        <div className="mr-error-banner" role="alert">
          <AlertCircle size={18} color="#dc2626" style={{ flexShrink: 0, marginTop: '1px' }} />
          <span>{error}</span>
        </div>
      )}

      {/* 區塊一：個人總覽 3 欄摘要卡 (M5) */}
      <section className="mr-overview-card">
        <div className="mr-overview-header">
          <span className="mr-overview-eyebrow">{t('history.overview.totalExpense')}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: '#334155' }}>
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: pendingCount > 0 ? '#f59e0b' : '#059669',
                display: 'inline-block'
              }}
            />
            <span>{pendingCount > 0 ? t('history.overview.pendingCount', { count: pendingCount }) : t('history.overview.cleared')}</span>
          </span>
        </div>

        <div className="mr-overview-grid">
          <div className="mr-overview-metric">
            <div className="mr-overview-value">{activities.length}</div>
            <div className="mr-overview-label">{t('history.overview.eventsCountLabel', '參與活動')}</div>
          </div>
          <div className="mr-overview-metric">
            <div className="mr-overview-value">{equipments.length}</div>
            <div className="mr-overview-label">{t('history.overview.equipmentsCountLabel', '裝備借用')}</div>
          </div>
          <div className="mr-overview-metric">
            <div className="mr-overview-value accent">{confirmedPaymentCount}</div>
            <div className="mr-overview-label">{t('history.overview.confirmedPaymentsLabel', '已核銷繳費')}</div>
          </div>
        </div>

        <div className="mr-overview-footer">
          <span>{t('history.overview.accumulatedLabel')}</span>
          <span style={{ fontSize: '18px', fontWeight: 800, color: '#0f172a' }}>
            NT$ {(data?.totalSpent || 0).toLocaleString()}
          </span>
        </div>
      </section>

      {/* 區塊二：三分段主分頁切換 (M5 / M5-1) */}
      <div className="mr-segmented" role="tablist" aria-label="歷史紀錄類別">
        <button
          type="button"
          role="tab"
          aria-selected={sectionTab === 'payments'}
          className={`mr-segmented-btn ${sectionTab === 'payments' ? 'active' : ''}`}
          onClick={() => {
            setSectionTab('payments');
            setExpandedId(null);
          }}
        >
          <CreditCard size={15} />
          <span>{t('history.sectionTab.payments', '繳費明細')}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={sectionTab === 'events'}
          className={`mr-segmented-btn ${sectionTab === 'events' ? 'active' : ''}`}
          onClick={() => {
            setSectionTab('events');
            setExpandedId(null);
          }}
        >
          <Calendar size={15} />
          <span>{t('history.sectionTab.events', '活動報名')}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={sectionTab === 'equipment'}
          className={`mr-segmented-btn ${sectionTab === 'equipment' ? 'active' : ''}`}
          onClick={() => {
            setSectionTab('equipment');
            setExpandedId(null);
          }}
        >
          <Tent size={15} />
          <span>{t('history.sectionTab.equipment', '裝備租借')}</span>
        </button>
      </div>

      {/* 繳費明細子分類膠囊 */}
      {sectionTab === 'payments' && (
        <div className="mr-pills-row">
          {(['全部', '社費', '活動', '裝備'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              className={`mr-pill-btn ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {getTabLabel(tab)}
            </button>
          ))}
        </div>
      )}

      {/* 區塊三：各分頁內容清單 */}
      {sectionTab === 'payments' && (
        <div className="mr-list-stack">
          {filteredHistory.length === 0 ? (
            <div className="mr-card" style={{ padding: '44px 16px', textAlign: 'center' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: '#f1f5f9', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px' }}>
                <FileText size={26} color="#94a3b8" />
              </div>
              <p style={{ fontSize: '13px', color: '#64748b', margin: 0 }}>{t('history.list.empty')}</p>
            </div>
          ) : (
            filteredHistory.map((item) => {
              const statusConfig = getStatusStyle(item.status);
              const isExpanded = expandedId === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => toggleExpand(item.id)}
                  className={`mr-record-card ${statusConfig.isException ? 'is-exception' : ''}`}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                    <div
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '10px',
                        backgroundColor: '#f1f5f9',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}
                    >
                      {getTypeIcon(item.type)}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <span className="mr-badge mr-badge-category">{item.type}</span>
                          <span
                            style={{
                              fontSize: '11px',
                              padding: '3px 8px',
                              borderRadius: '6px',
                              backgroundColor: statusConfig.bg,
                              color: statusConfig.color,
                              fontWeight: 700,
                              whiteSpace: 'nowrap',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}
                          >
                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: statusConfig.dot }} />
                            <span>{statusConfig.label}</span>
                          </span>
                        </div>
                        <strong style={{ color: '#0f172a', fontSize: '16px', fontWeight: 800 }}>
                          NT$ {item.amount.toLocaleString()}
                        </strong>
                      </div>

                      <p
                        style={{
                          fontSize: '14px',
                          fontWeight: 700,
                          color: '#0f172a',
                          margin: '8px 0 4px 0',
                          whiteSpace: isExpanded ? 'normal' : 'nowrap',
                          overflow: isExpanded ? 'visible' : 'hidden',
                          textOverflow: isExpanded ? 'clip' : 'ellipsis',
                          lineHeight: 1.45
                        }}
                      >
                        {item.title}
                      </p>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                          {t('history.item.dateLabel')}{item.date}
                        </span>
                        <span style={{ color: '#94a3b8', display: 'inline-flex', alignItems: 'center' }}>
                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 異常狀態醒目提醒條 (M5) */}
                  {statusConfig.isException && (
                    <div className="mr-exception-box" onClick={(e) => e.stopPropagation()}>
                      <div style={{ fontWeight: 700, marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <AlertCircle size={14} color="#dc2626" />
                        <span>{t('history.receiptModal.exceptionTitle', '異常說明')}</span>
                      </div>
                      <div style={{ marginBottom: '10px' }}>
                        {item.note || item.status}
                      </div>
                      <button
                        type="button"
                        className="mr-btn-secondary"
                        style={{ width: '100%', borderColor: '#fca5a5', color: '#b91c1c' }}
                        onClick={() => navigate('/payment')}
                      >
                        <span>{t('history.receiptModal.reReportBtn', '重新申報')}</span>
                        <ArrowRight size={15} />
                      </button>
                    </div>
                  )}

                  {isExpanded && (
                    <div
                      style={{
                        marginTop: '12px',
                        paddingTop: '12px',
                        borderTop: '1px solid #f1f5f9',
                        fontSize: '12px',
                        color: '#475569',
                        lineHeight: 1.75
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div style={{ marginBottom: '8px' }}>
                        <strong style={{ display: 'block', marginBottom: '4px', color: '#0f172a' }}>
                          申報繳費項目明細：
                        </strong>
                        <div style={{ backgroundColor: '#f8fafc', padding: '8px 12px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                          {item.title.split(/[,，\n]+/).map((subItem, idx) => {
                            const trimmed = subItem.trim();
                            if (!trimmed) return null;
                            return (
                              <div key={idx} style={{ padding: '2px 0', color: '#334155', fontWeight: 500 }}>
                                {trimmed.startsWith('•') || trimmed.startsWith('-') ? trimmed : `• ${trimmed}`}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <strong>{t('history.item.digitsRemarkLabel')}</strong>
                        <span>{item.last5Digits || t('history.item.none')}</span>
                      </div>

                      {item.note && !statusConfig.isException && (
                        <div style={{ marginTop: '4px', color: '#065f46' }}>
                          <strong>備註說明：</strong>{item.note}
                        </div>
                      )}

                      {item.proofImageUrl && (
                        <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div
                            style={{
                              width: '56px',
                              height: '56px',
                              borderRadius: '10px',
                              overflow: 'hidden',
                              border: '1px solid #cbd5e1',
                              cursor: 'pointer',
                              backgroundColor: '#f8fafc',
                              flexShrink: 0
                            }}
                            onClick={() => openReceiptModal(item)}
                            title="點擊預覽大圖"
                          >
                            <img
                              src={getDirectImageUrl(item.proofImageUrl, 400) || item.proofImageUrl}
                              alt="匯款證明"
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          </div>
                          <button
                            type="button"
                            className="mr-btn-secondary"
                            style={{ flex: 1 }}
                            onClick={() => openReceiptModal(item)}
                          >
                            <ImageIcon size={15} />
                            <span>{t('history.receiptModal.viewProofBtn', '檢視匯款憑證')}</span>
                          </button>
                        </div>
                      )}

                      <div style={{ marginTop: '8px', color: '#64748b' }}>
                        <strong>{t('history.item.descLabel')}</strong>{t('history.item.descText')}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* M5-1：活動報名分頁檢視 */}
      {sectionTab === 'events' && (
        <div className="mr-list-stack">
          {activities.length === 0 ? (
            <div className="mr-card" style={{ padding: '44px 16px', textAlign: 'center' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: '#f1f5f9', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px' }}>
                <Calendar size={26} color="#94a3b8" />
              </div>
              <p style={{ fontSize: '13px', color: '#64748b', margin: 0 }}>{t('history.events.empty', '目前沒有活動報名紀錄')}</p>
            </div>
          ) : (
            activities.map((act) => {
              const cardKey = `evt_${act.eventId}`;
              const isExpanded = expandedId === cardKey;
              const eventTitle = i18n.language === 'en'
                ? (act.eventNameEn || act.eventName)
                : (act.eventNameZh || act.eventName);
              const needsPay = String(act.payStatus || '').includes('未繳');
              const canReflect = String(act.reviewStatus || '').includes('正取') || String(act.reviewStatus || '').includes('完成');

              return (
                <div
                  key={cardKey}
                  onClick={() => toggleExpand(cardKey)}
                  className="mr-record-card"
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <span className={getReviewBadgeClass(act.reviewStatus)}>{act.reviewStatus}</span>
                      <span className={getPayBadgeClass(act.payStatus)}>{act.payStatus}</span>
                    </div>
                    <span style={{ color: '#94a3b8', display: 'inline-flex', alignItems: 'center' }}>
                      {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </span>
                  </div>

                  <h4 style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a', margin: '0 0 4px 0', lineHeight: 1.4 }}>
                    {eventTitle}
                  </h4>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>
                    {act.date}
                  </div>

                  {isExpanded && (
                    <div
                      style={{
                        marginTop: '12px',
                        paddingTop: '12px',
                        borderTop: '1px solid #f1f5f9',
                        fontSize: '12px',
                        color: '#475569',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px'
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', backgroundColor: '#f8fafc', padding: '10px 12px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                        <div>
                          <div style={{ color: '#64748b', fontSize: '11px' }}>{t('history.events.roleLabel', '審查狀態')}</div>
                          <div style={{ color: '#0f172a', fontWeight: 700 }}>{act.reviewStatus}</div>
                        </div>
                        <div>
                          <div style={{ color: '#64748b', fontSize: '11px' }}>{t('history.events.payStatusLabel', '繳費狀態')}</div>
                          <div style={{ color: '#0f172a', fontWeight: 700 }}>{act.payStatus}</div>
                        </div>
                        {act.code && (
                          <div style={{ gridColumn: '1 / -1' }}>
                            <span style={{ color: '#64748b' }}>{t('history.events.codeLabel', '報名序號')}：</span>
                            <strong style={{ color: '#0f172a' }}>{act.code}</strong>
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {needsPay && (
                          <button
                            type="button"
                            className="mr-btn-primary"
                            style={{ flex: 1 }}
                            onClick={() => navigate('/payment')}
                          >
                            <span>{t('history.events.goPay', '前往繳費')}</span>
                            <ArrowRight size={15} />
                          </button>
                        )}
                        {canReflect && !needsPay && (
                          <button
                            type="button"
                            className="mr-btn-secondary"
                            style={{ flex: 1, color: '#059669', borderColor: '#a7f3d0', backgroundColor: '#ecfdf5' }}
                            onClick={() => navigate('/achievements')}
                          >
                            <span>{t('history.events.goReflect', '前往填寫登頂心得')}</span>
                            <ArrowRight size={15} />
                          </button>
                        )}
                        {act.lineGroupUrl && (
                          <a
                            href={act.lineGroupUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mr-btn-secondary"
                            style={{ flex: 1, textDecoration: 'none' }}
                          >
                            <ExternalLink size={15} />
                            <span>{t('history.events.openLineGroup', '開啟活動 LINE 群組')}</span>
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 裝備租借紀錄分頁 */}
      {sectionTab === 'equipment' && (
        <div className="mr-list-stack">
          {equipments.length === 0 ? (
            <div className="mr-card" style={{ padding: '44px 16px', textAlign: 'center' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: '#f1f5f9', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px' }}>
                <Tent size={26} color="#94a3b8" />
              </div>
              <p style={{ fontSize: '13px', color: '#64748b', margin: 0 }}>{t('history.equipment.empty', '目前沒有裝備租借紀錄')}</p>
            </div>
          ) : (
            equipments.map((eq) => {
              const cardKey = `eq_${eq.orderId}`;
              const isExpanded = expandedId === cardKey;
              return (
                <div
                  key={cardKey}
                  onClick={() => toggleExpand(cardKey)}
                  className="mr-record-card"
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <span className="mr-badge mr-badge-blue">{eq.status}</span>
                      {eq.payStatus && <span className={getPayBadgeClass(eq.payStatus)}>{eq.payStatus}</span>}
                    </div>
                    <span style={{ color: '#94a3b8', display: 'inline-flex', alignItems: 'center' }}>
                      {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </span>
                  </div>

                  <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a', margin: '0 0 6px 0', lineHeight: 1.45 }}>
                    {eq.itemName}
                  </h4>

                  <div style={{ display: 'flex', gap: '16px', fontSize: '12px', color: '#64748b', flexWrap: 'wrap' }}>
                    <span>{t('history.equipment.pickupLabel', '取件日期')}：{eq.pickupDate}</span>
                    <span>{t('history.equipment.returnLabel', '歸還日期')}：{eq.returnDate}</span>
                  </div>

                  {isExpanded && (
                    <div
                      style={{
                        marginTop: '12px',
                        paddingTop: '10px',
                        borderTop: '1px solid #f1f5f9',
                        fontSize: '12px',
                        color: '#475569'
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span>{t('history.equipment.orderIdLabel', '訂單編號')}：</span>
                      <strong style={{ color: '#0f172a' }}>{eq.orderId}</strong>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* M5-2：匯款憑證放大預覽彈窗 (Lightbox Modal) */}
      {lightboxImageUrl && (
        <div className="mr-modal-backdrop" onClick={closeReceiptModal}>
          <div className="mr-receipt-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '14px 16px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
              <div style={{ minWidth: 0 }}>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#0f172a' }}>
                  {t('history.receiptModal.title', '匯款憑證預覽')}
                </h3>
                {lightboxItem && (
                  <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {lightboxItem.title}
                  </p>
                )}
              </div>
              <button
                type="button"
                className="mr-icon-btn-44"
                onClick={closeReceiptModal}
                aria-label={t('history.receiptModal.close', '關閉預覽')}
              >
                <X size={20} />
              </button>
            </div>

            <div
              style={{
                backgroundColor: '#f8fafc',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                overflow: 'auto',
                maxHeight: '52vh'
              }}
            >
              <img
                src={lightboxImageUrl}
                alt="預覽大圖"
                onClick={() => setIsReceiptZoomed((prev) => !prev)}
                style={{
                  maxWidth: isReceiptZoomed ? 'none' : '100%',
                  width: isReceiptZoomed ? '165%' : 'auto',
                  maxHeight: isReceiptZoomed ? 'none' : '44vh',
                  objectFit: 'contain',
                  borderRadius: '10px',
                  border: '1px solid #e2e8f0',
                  cursor: isReceiptZoomed ? 'zoom-out' : 'zoom-in',
                  transition: 'width 0.2s ease'
                }}
              />
              <button
                type="button"
                onClick={() => setIsReceiptZoomed((prev) => !prev)}
                style={{
                  marginTop: '10px',
                  minHeight: '36px',
                  padding: '4px 12px',
                  borderRadius: '9999px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  color: '#475569',
                  fontSize: '12px',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer'
                }}
              >
                {isReceiptZoomed ? <ZoomOut size={14} /> : <ZoomIn size={14} />}
                <span>{isReceiptZoomed ? t('history.receiptModal.zoomReset', '點擊還原縮放') : t('history.receiptModal.zoomIn', '點擊圖片放大檢視')}</span>
              </button>
            </div>

            {lightboxItem && (
              <div style={{ padding: '12px 16px', borderTop: '1px solid #e2e8f0', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '12px', backgroundColor: '#ffffff' }}>
                <div>
                  <div style={{ color: '#64748b', fontSize: '11px' }}>{t('history.receiptModal.amountLabel', '申報金額')}</div>
                  <div style={{ color: '#0f172a', fontWeight: 700 }}>NT$ {lightboxItem.amount.toLocaleString()}</div>
                </div>
                <div>
                  <div style={{ color: '#64748b', fontSize: '11px' }}>{t('history.receiptModal.last5Label', '帳號後五碼')}</div>
                  <div style={{ color: '#0f172a', fontWeight: 700 }}>{lightboxItem.last5Digits || t('history.item.none')}</div>
                </div>
                <div>
                  <div style={{ color: '#64748b', fontSize: '11px' }}>{t('history.receiptModal.statusLabel', '核銷狀態')}</div>
                  <div style={{ color: '#059669', fontWeight: 700 }}>{getStatusStyle(lightboxItem.status).label}</div>
                </div>
                <div>
                  <div style={{ color: '#64748b', fontSize: '11px' }}>{t('history.receiptModal.timeLabel', '上傳時間')}</div>
                  <div style={{ color: '#0f172a', fontWeight: 600 }}>{lightboxItem.date}</div>
                </div>
              </div>
            )}

            <div style={{ padding: '12px 16px', borderTop: '1px solid #e2e8f0', display: 'flex', gap: '10px', backgroundColor: '#ffffff' }}>
              <a
                href={lightboxImageUrl}
                target="_blank"
                rel="noreferrer"
                className="mr-btn-secondary"
                style={{ flex: 1, textDecoration: 'none' }}
              >
                <ExternalLink size={15} />
                <span>{t('history.receiptModal.downloadOriginal', '開啟原圖')}</span>
              </a>
              <button
                type="button"
                className="mr-btn-primary"
                style={{ flex: 1 }}
                onClick={closeReceiptModal}
              >
                {t('history.receiptModal.close', '關閉預覽')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default History;
