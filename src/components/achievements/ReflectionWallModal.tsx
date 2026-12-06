import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Star, Mountain, Edit3, X, ChevronLeft, ChevronRight, Image as ImageIcon, MessageSquare } from 'lucide-react';
import { fetchEventPublicReflections, fetchEventReflectionStats, type PublicReflectionItem } from '../../utils/supabaseClient';
import { getDirectImageUrl } from '../../utils/image';
import '../../styles/mobileRedesign.css';

interface ReflectionWallModalProps {
  isOpen?: boolean;
  onClose: () => void;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  eventImg?: string;
  userId?: string;
  currentUserId?: string;
  onOpenWriteModal?: () => void;
  onOpenWriteForm?: () => void;
  hasReflected?: boolean;
  refreshTrigger?: number;
}

export const ReflectionWallModal: React.FC<ReflectionWallModalProps> = ({
  isOpen = true,
  onClose,
  eventId,
  eventTitle,
  eventDate,
  currentUserId,
  onOpenWriteModal,
  onOpenWriteForm,
  hasReflected = false,
  refreshTrigger = 0
}) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [reflections, setReflections] = useState<PublicReflectionItem[]>([]);
  const [privateCount, setPrivateCount] = useState(0);

  const handleOpenWrite = onOpenWriteModal || onOpenWriteForm || (() => {});

  // 相片燈箱狀態
  const [lightboxImages, setLightboxImages] = useState<string[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    if (!isOpen || !eventId) return;

    let ignore = false;

    const loadReflections = async () => {
      await Promise.resolve();
      if (!ignore) {
        setLoading(true);
      }
      try {
        const [list, stats] = await Promise.all([
          fetchEventPublicReflections(eventId),
          fetchEventReflectionStats(eventId)
        ]);
        if (!ignore) {
          setReflections(list);
          setPrivateCount(stats ? stats.privateCount : 0);
        }
      } catch (err) {
        console.error('載入活動公開心得失敗:', err);
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadReflections();

    return () => {
      ignore = true;
    };
  }, [isOpen, eventId, refreshTrigger]);

  if (!isOpen) return null;

  const openLightbox = (images: string[], index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setLightboxImages(images);
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: '#f8fafc',
        color: '#0f172a',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        animation: 'mrFadeIn 0.2s ease-out',
        fontVariantNumeric: 'tabular-nums'
      }}
    >
      {/* 頂部 Header：僅保留返回箭頭、路線標題與公開／未公開統計徽章 */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          padding: '10px 14px',
          borderBottom: '1px solid #e2e8f0',
          backgroundColor: '#ffffff',
          zIndex: 10,
          gap: '12px'
        }}
      >
        <button
          type="button"
          onClick={onClose}
          className="mr-icon-btn-44"
          title={t('common.close', '返回')}
        >
          <ArrowLeft size={18} />
        </button>

        <div style={{ textAlign: 'left', flex: 1, minWidth: 0 }}>
          <h2
            style={{
              fontSize: '16px',
              fontWeight: 800,
              margin: 0,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              color: '#0f172a'
            }}
          >
            {eventTitle}
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '3px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '11px', color: '#64748b' }}>{eventDate}</span>
            <span className="mr-badge mr-badge-emerald">
              {t('achievements.wall.statsSummary', {
                publicCount: reflections.length,
                privateCount,
                defaultValue: `${reflections.length} 篇公開 | ${privateCount} 篇未公開心得`
              })}
            </span>
          </div>
        </div>
      </header>

      {/* 心得牆動態流 */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px 16px 96px 16px',
          maxWidth: '600px',
          width: '100%',
          margin: '0 auto',
          boxSizing: 'border-box'
        }}
      >
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '55vh', gap: '12px' }}>
            <div className="spinner" style={{ width: '32px', height: '32px' }} />
            <span style={{ fontSize: '13px', color: '#64748b' }}>{t('achievements.wall.loading', '正在載入隊友的登山回憶...')}</span>
          </div>
        ) : reflections.length === 0 ? (
          <div className="mr-card" style={{ marginTop: '24px', padding: '36px 20px', textAlign: 'center' }}>
            <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: '#ecfdf5', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '12px' }}>
              <MessageSquare size={26} color="#059669" />
            </div>
            <h3 style={{ fontSize: '16px', fontWeight: 800, margin: '0 0 8px 0', color: '#0f172a' }}>
              {t('achievements.wall.emptyTitle', '這趟旅程還沒有公開回憶')}
            </h3>
            <p style={{ fontSize: '13px', lineHeight: 1.6, margin: '0 0 20px 0', color: '#64748b' }}>
              {t('achievements.wall.emptyDesc', '成為第一個分享登頂美景與點滴的山友，記錄下屬於我們的山林片刻吧！')}
            </p>
            <button
              type="button"
              onClick={handleOpenWrite}
              className="mr-btn-primary"
            >
              <Edit3 size={15} />
              <span>{t('achievements.wall.writeFirst', '撰寫第一篇心得')}</span>
            </button>
          </div>
        ) : (
          <div className="mr-list-stack">
            {reflections.map((item) => {
              const rawPhotos = Array.isArray(item.photoUrls) ? item.photoUrls : (item.imageUrl ? item.imageUrl.split(/[\n,]/) : []);
              const photos: string[] = rawPhotos
                .map((u) => (u || '').trim())
                .filter(Boolean)
                .map((url) => getDirectImageUrl(url, 1200) || url);
              const isMine = Boolean(currentUserId && item.lineUserId === currentUserId);
              const avatarInitial = item.authorName ? item.authorName.trim().charAt(0) : '山';

              return (
                <article
                  key={item.id}
                  className="mr-card"
                  style={{
                    padding: '16px',
                    textAlign: 'left',
                    borderColor: isMine ? '#a7f3d0' : '#e2e8f0'
                  }}
                >
                  {/* 作者列 */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <div
                        style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '50%',
                          backgroundColor: isMine ? '#059669' : '#e2e8f0',
                          color: isMine ? '#ffffff' : '#334155',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '14px',
                          fontWeight: 800,
                          flexShrink: 0
                        }}
                      >
                        {avatarInitial}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>
                            {item.authorName}
                          </span>
                          {isMine && (
                            <span className="mr-badge mr-badge-emerald">
                              {t('achievements.wall.myReflectionBadge', '我的心得')}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>
                          {item.createdAt}
                        </div>
                      </div>
                    </div>

                    {isMine && (
                      <button
                        type="button"
                        onClick={handleOpenWrite}
                        style={{
                          minHeight: '36px',
                          padding: '4px 10px',
                          borderRadius: '8px',
                          border: '1px solid #a7f3d0',
                          backgroundColor: '#ecfdf5',
                          color: '#059669',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        {t('achievements.modal.editBtn', '編輯')}
                      </button>
                    )}
                  </div>

                  {/* 評分膠囊 */}
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                    <span className="mr-badge mr-badge-category">
                      <Mountain size={12} color="#d97706" />
                      <span>難度 {item.difficulty}/5</span>
                    </span>
                    <span className="mr-badge mr-badge-emerald">
                      <Star size={12} color="#059669" fill="#059669" />
                      <span>風景 {item.beauty}/5</span>
                    </span>
                  </div>

                  {/* 心得內文 */}
                  <p style={{ fontSize: '14px', lineHeight: 1.7, color: '#1e293b', margin: 0, whiteSpace: 'pre-wrap' }}>
                    {item.content || t('achievements.wall.noContent', '這篇心得沒有留下文字筆記')}
                  </p>

                  {/* 水平照片縮圖條 */}
                  {photos.length > 0 && (
                    <div
                      style={{
                        display: 'flex',
                        gap: '8px',
                        overflowX: 'auto',
                        marginTop: '12px',
                        paddingBottom: '2px'
                      }}
                    >
                      {photos.map((photoUrl, pIdx) => (
                        <button
                          key={pIdx}
                          type="button"
                          onClick={(e) => openLightbox(photos, pIdx, e)}
                          style={{
                            position: 'relative',
                            width: '104px',
                            height: '104px',
                            borderRadius: '10px',
                            overflow: 'hidden',
                            border: '1px solid #e2e8f0',
                            padding: 0,
                            flexShrink: 0,
                            cursor: 'pointer',
                            backgroundColor: '#f1f5f9'
                          }}
                        >
                          <img
                            src={photoUrl}
                            alt={`登山活動相片 ${pIdx + 1}`}
                            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                            loading="lazy"
                          />
                          {pIdx === 0 && photos.length > 1 && (
                            <span
                              style={{
                                position: 'absolute',
                                bottom: '6px',
                                right: '6px',
                                backgroundColor: 'rgba(15, 23, 42, 0.72)',
                                color: '#ffffff',
                                padding: '2px 6px',
                                borderRadius: '9999px',
                                fontSize: '10px',
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px'
                              }}
                            >
                              <ImageIcon size={10} />
                              <span>{photos.length}</span>
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* 右下角常駐浮動撰寫按鈕 (FAB) */}
      <button
        type="button"
        onClick={handleOpenWrite}
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '20px',
          zIndex: 10001,
          backgroundColor: '#059669',
          color: 'white',
          border: 'none',
          minHeight: '44px',
          padding: '12px 18px',
          borderRadius: '9999px',
          fontWeight: 700,
          fontSize: '14px',
          cursor: 'pointer',
          boxShadow: '0 8px 20px rgba(5, 150, 105, 0.35)',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px'
        }}
      >
        <Edit3 size={16} />
        <span>{hasReflected ? t('achievements.wall.editAction', '編輯我的心得') : t('achievements.wall.writeAction', '留下我的回憶')}</span>
      </button>

      {/* 相片全螢幕燈箱 (Photo Lightbox) */}
      {lightboxOpen && lightboxImages.length > 0 && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10002,
            backgroundColor: 'rgba(15, 23, 42, 0.92)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backdropFilter: 'blur(6px)'
          }}
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            style={{
              position: 'absolute',
              top: '20px',
              right: '20px',
              background: 'rgba(255, 255, 255, 0.2)',
              border: 'none',
              color: 'white',
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            <X size={20} />
          </button>

          {lightboxImages.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex((prev) => (prev > 0 ? prev - 1 : lightboxImages.length - 1));
              }}
              style={{
                position: 'absolute',
                left: '16px',
                background: 'rgba(255, 255, 255, 0.2)',
                border: 'none',
                color: 'white',
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <ChevronLeft size={24} />
            </button>
          )}

          <div style={{ maxWidth: '90vw', maxHeight: '85vh', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
            <img
              src={lightboxImages[lightboxIndex]}
              alt="全螢幕登山照片"
              style={{
                maxWidth: '100%',
                maxHeight: '80vh',
                objectFit: 'contain',
                borderRadius: '8px',
                boxShadow: '0 20px 40px rgba(0,0,0,0.6)'
              }}
            />
            {lightboxImages.length > 1 && (
              <div style={{ marginTop: '12px', fontSize: '13px', color: '#cbd5e1' }}>
                {lightboxIndex + 1} / {lightboxImages.length}
              </div>
            )}
          </div>

          {lightboxImages.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex((prev) => (prev < lightboxImages.length - 1 ? prev + 1 : 0));
              }}
              style={{
                position: 'absolute',
                right: '16px',
                background: 'rgba(255, 255, 255, 0.2)',
                border: 'none',
                color: 'white',
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <ChevronRight size={24} />
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default ReflectionWallModal;
