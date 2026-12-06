import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  Award,
  Star,
  Mountain,
  Edit3,
  Globe,
  Lock,
  ChevronRight,
  ChevronLeft,
  ArrowLeft,
  Plus,
  MessageSquare,
  X
} from 'lucide-react';
import { withAuthPayload } from '../utils/api';
import { getDirectImageUrl, validateImageUploadFile } from '../utils/image';
import { GAS_API_URL } from '../constants/api';
import { fetchAchievementsFromSupabase, saveReflectionToSupabase, getLastSupabaseError } from '../utils/supabaseClient';
import ReflectionWallModal from '../components/achievements/ReflectionWallModal';
import '../App.css';
import '../styles/mobileRedesign.css';

interface Reflection {
  difficulty: number;
  beauty: number;
  content: string;
  imageUrl: string;
  isPublic?: boolean;
}

interface Activity {
  eventId: string;
  title: string;
  date: string;
  img: string;
  hasReflected: boolean;
  reflection: Reflection | null;
}

interface AchievementData {
  totalAttended: number;
  reflectionsCount: number;
  activities: Activity[];
}

function Achievements({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<AchievementData | null>(null);

  // Modal / Bottom Sheet / Full View States
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);
  const [difficulty, setDifficulty] = useState(5);
  const [beauty, setBeauty] = useState(5);
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [photoFiles, setPhotoFiles] = useState<{ base64: string; name: string }[]>([]);
  const [existingPhotos, setExistingPhotos] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [isViewOnly, setIsViewOnly] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isPublic, setIsPublic] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [carouselIdx, setCarouselIdx] = useState(0);

  // Reflection Wall Modal States
  const [wallOpen, setWallOpen] = useState(false);
  const [wallEvent, setWallEvent] = useState<Activity | null>(null);
  const [wallRefreshKey, setWallRefreshKey] = useState(0);

  useEffect(() => {
    let ignore = false;

    const fetchData = async () => {
      try {
        if (userId && userId !== 'TEST_USER_ID') {
          try {
            const sbData = await fetchAchievementsFromSupabase(userId);
            if (!ignore) {
              if (sbData) {
                setData(sbData);
                setLoading(false);
              } else {
                const sbErrorDetail = getLastSupabaseError() || '無法取得歷史活動與成就';
                setError(`[Supabase 載入失敗]: ${sbErrorDetail}`);
              }
            }
          } catch (sbErr: unknown) {
            console.error('[Achievements] Supabase 讀取成就失敗:', sbErr);
            if (!ignore) {
              const errMsg = sbErr instanceof Error ? sbErr.message : String(sbErr);
              setError(`[Supabase 讀取錯誤]: ${errMsg}`);
            }
          }
        } else {
          if (!ignore) {
            setData({
              totalAttended: 3,
              reflectionsCount: 1,
              activities: [
                {
                  eventId: 'evt_001',
                  title: '合歡山北峰 (高海拔稜線日出巡禮)',
                  date: '2026/11/16',
                  img: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800',
                  hasReflected: true,
                  reflection: {
                    difficulty: 4,
                    beauty: 5,
                    content: '清晨五點從登山口出發，沿途稜線視野極佳，隊友彼此照應順利完登。接近反射板路段風勢較強，建議務必準備防風保暖層與頭燈。\n\n下山途中領隊帶大家複習地圖判位與行進節奏控制，整體收穫非常豐富，也很感謝裝備組事前協助檢查帳篷與睡袋。',
                    imageUrl: 'https://images.unsplash.com/photo-1551632811-561732d1e306?w=800\nhttps://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800',
                    isPublic: true
                  }
                },
                {
                  eventId: 'evt_002',
                  title: '玉山主峰線 (台灣第一高峰巡禮)',
                  date: '2026/06/15',
                  img: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800',
                  hasReflected: false,
                  reflection: null
                },
                {
                  eventId: 'evt_003',
                  title: '加羅湖兩天一夜 (森林湖泊與重裝訓練)',
                  date: '2026/05/02',
                  img: 'https://images.unsplash.com/photo-1522163182402-834f871fd851?w=800',
                  hasReflected: false,
                  reflection: null
                }
              ]
            });
          }
        }
      } catch (err) {
        console.error('載入活動成就失敗:', err);
        if (!ignore) {
          setError(t('achievements.error.networkError'));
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
  }, [userId, t, refreshKey]);

  const pendingReflectionsCount = useMemo(() => {
    if (!data) return 0;
    return data.activities.filter((a) => !a.hasReflected).length;
  }, [data]);

  const openWall = (activity: Activity) => {
    setWallEvent(activity);
    setWallOpen(true);
  };

  const openForm = (activity: Activity, viewOnly = false, directEdit = false) => {
    setSelectedActivity(activity);
    setIsViewOnly(viewOnly && !directEdit);
    setIsEditing(directEdit);
    setCarouselIdx(0);
    if ((viewOnly || directEdit) && activity.reflection) {
      setDifficulty(activity.reflection.difficulty);
      setBeauty(activity.reflection.beauty);
      setContent(activity.reflection.content);
      setImageUrl(activity.reflection.imageUrl || '');
      setIsPublic(activity.reflection.isPublic !== false);
      const parsedPhotos = (activity.reflection.imageUrl || '')
        .split(/[\n,]/)
        .map(u => u.trim())
        .filter(Boolean);
      setExistingPhotos(parsedPhotos);
      setPhotoFiles([]);
    } else {
      setDifficulty(5);
      setBeauty(5);
      setContent('');
      setImageUrl('');
      setIsPublic(true);
      setExistingPhotos([]);
      setPhotoFiles([]);
    }
  };

  const handleSelectActivityInSheet = (eventId: string) => {
    if (!data) return;
    const next = data.activities.find((a) => a.eventId === eventId);
    if (!next) return;
    openForm(next, false, Boolean(next.hasReflected));
  };

  const handleCancelEdit = () => {
    if (selectedActivity && selectedActivity.reflection) {
      setDifficulty(selectedActivity.reflection.difficulty);
      setBeauty(selectedActivity.reflection.beauty);
      setContent(selectedActivity.reflection.content);
      setImageUrl(selectedActivity.reflection.imageUrl || '');
      setIsPublic(selectedActivity.reflection.isPublic !== false);
      const parsedPhotos = (selectedActivity.reflection.imageUrl || '')
        .split(/[\n,]/)
        .map(u => u.trim())
        .filter(Boolean);
      setExistingPhotos(parsedPhotos);
      setPhotoFiles([]);
    }
    setIsEditing(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const remainingLimit = Math.max(0, 5 - existingPhotos.length - photoFiles.length);
    if (files.length > remainingLimit) {
      alert(t('register.alert.maxFiles', { limit: remainingLimit }) || `最多只能再上傳 ${remainingLimit} 張照片！`);
      e.target.value = '';
      return;
    }

    const fileList = Array.from(files);
    const newFiles: { base64: string; name: string }[] = [];
    let processedCount = 0;

    fileList.forEach((file) => {
      const validation = validateImageUploadFile(file, 10 * 1024 * 1024);
      if (!validation.valid) {
        alert(validation.error || t('register.alert.fileTooLarge', { name: file.name }) || `檔案 ${file.name} 超過 10MB 限制！`);
        processedCount++;
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const maxWidth = 2048;
          const maxHeight = 2048;

          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            alert(t('register.alert.imageParseError') || '圖片解析失敗');
            processedCount++;
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);
          const base64 = canvas.toDataURL('image/jpeg', 0.88);

          const nameParts = file.name.split('.');
          nameParts[nameParts.length - 1] = 'jpg';
          const newName = nameParts.join('.');

          newFiles.push({ base64, name: newName });
          processedCount++;

          if (processedCount === fileList.length) {
            setPhotoFiles((prev) => [...prev, ...newFiles]);
          }
        };
        img.onerror = () => {
          alert(t('register.alert.imageLoadError', { name: file.name }) || '載入圖片失敗！');
          processedCount++;
          if (processedCount === fileList.length) {
            setPhotoFiles((prev) => [...prev, ...newFiles]);
          }
        };
        img.src = event.target?.result as string;
      };
      reader.onerror = () => {
        alert(t('register.alert.fileReadError', { name: file.name }) || '讀取檔案失敗！');
        processedCount++;
        if (processedCount === fileList.length) {
          setPhotoFiles((prev) => [...prev, ...newFiles]);
        }
      };
      reader.readAsDataURL(file);
    });

    e.target.value = '';
  };

  const closeForm = () => {
    setSelectedActivity(null);
    setIsViewOnly(false);
    setIsEditing(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedActivity) return;
    if (content.trim().length < 10) return alert(t('achievements.alert.minContentLength'));

    setSubmitting(true);
    let sbSuccess = false;
    try {
      let finalPhotoUrls = [...existingPhotos];

      if (photoFiles.length > 0) {
        try {
          for (const photoFile of photoFiles) {
            const uploadRes = await fetch(GAS_API_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'text/plain' },
              body: JSON.stringify(withAuthPayload({
                action: 'upload_drive_file',
                userId: userId || 'TEST_USER_ID',
                folderType: 'reflections',
                files: [photoFile]
              }))
            });
            const uploadResult = await uploadRes.json();
            const validUrls = uploadResult.urls || uploadResult.uploadedUrls || (uploadResult.imageUrl ? [uploadResult.imageUrl] : []);
            if (uploadResult.status === 'success' && Array.isArray(validUrls)) {
              finalPhotoUrls = [...finalPhotoUrls, ...validUrls];
            }
          }
        } catch (uploadErr) {
          console.warn('[Achievements] 上傳心得相片例外，繼續儲存心得:', uploadErr);
        }
      }

      const combinedImageUrl = finalPhotoUrls.join('\n');

      const detailsPayload = {
        eventId: selectedActivity.eventId,
        eventName: selectedActivity.title,
        eventDate: selectedActivity.date,
        difficulty,
        beauty,
        content: content.trim(),
        imageUrl: combinedImageUrl,
        isPublic
      };

      if (userId && userId !== 'TEST_USER_ID') {
        try {
          sbSuccess = await saveReflectionToSupabase(userId, detailsPayload);
        } catch (sbErr) {
          console.warn('[Achievements] Supabase 儲存例外:', sbErr);
        }

        if (sbSuccess) {
          alert(isEditing ? (t('achievements.alert.updateSuccess') || '心得與評分已成功更新！') : t('achievements.alert.submitSuccess'));
          setIsEditing(false);
          closeForm();
          setRefreshKey(k => k + 1);
          setWallRefreshKey(k => k + 1);
        } else {
          const lastErr = getLastSupabaseError() || '儲存失敗，請稍後再試';
          alert(`[Supabase 儲存失敗]: ${lastErr}`);
        }
      } else {
        alert(isEditing ? (t('achievements.alert.updateSuccessMock') || '心得與評分已成功更新！(本地模擬寫入成功)') : t('achievements.alert.submitSuccessMock'));
        setIsEditing(false);
        closeForm();
        if (data) {
          const mockNewImgUrls = photoFiles.map(f => f.base64);
          const mockImgUrl = [...existingPhotos, ...mockNewImgUrls].join('\n');
          const updated = data.activities.map(act => {
            if (act.eventId === selectedActivity.eventId) {
              return {
                ...act,
                hasReflected: true,
                reflection: { difficulty, beauty, content, imageUrl: mockImgUrl, isPublic }
              };
            }
            return act;
          });
          setData({
            totalAttended: data.totalAttended,
            reflectionsCount: isEditing ? data.reflectionsCount : data.reflectionsCount + 1,
            activities: updated
          });
        }
        setWallRefreshKey(k => k + 1);
      }
    } catch (err) {
      console.error('送出心得失敗:', err);
      alert(t('achievements.error.networkError'));
    } finally {
      setSubmitting(false);
    }
  };

  // M6-3 展開全文視圖圖片集合
  const detailPhotos = useMemo(() => {
    if (!selectedActivity) return [];
    const reflectionUrls = (imageUrl || '')
      .split(/[\n,]/)
      .map((u) => u.trim())
      .filter(Boolean)
      .map((u) => getDirectImageUrl(u, 2048) || u);
    if (reflectionUrls.length > 0) return reflectionUrls;
    return selectedActivity.img ? [selectedActivity.img] : [];
  }, [selectedActivity, imageUrl]);

  if (loading) {
    return (
      <div className="loading-state" style={{ minHeight: '80vh', justifyContent: 'center' }}>
        <div className="spinner"></div>
        <p>{t('achievements.loading')}</p>
      </div>
    );
  }

  return (
    <div className="mr-page animate-fade-in">
      {error && (
        <div className="mr-error-banner" role="alert">
          <AlertCircle size={18} color="#dc2626" style={{ flexShrink: 0, marginTop: '1px' }} />
          <span style={{ fontFamily: 'monospace', whiteSpace: 'pre-wrap' }}>{error}</span>
        </div>
      )}

      {/* 區塊一：完登紀錄總覽卡片 (M6) */}
      <section className="mr-overview-card">
        <div className="mr-overview-header">
          <div>
            <span className="mr-overview-eyebrow">{t('achievements.overview.badgeLabel')}</span>
            <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a', margin: '8px 0 2px 0' }}>
              {t('achievements.overview.title')}
            </h2>
            <p style={{ fontSize: '12px', color: '#64748b', margin: 0 }}>
              {t('achievements.overview.subtitle')}
            </p>
          </div>
          <div style={{ width: '44px', height: '44px', borderRadius: '12px', backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Award size={22} color="#059669" />
          </div>
        </div>

        <div className="mr-overview-grid">
          <div className="mr-overview-metric">
            <div className="mr-overview-value">{data?.totalAttended || 0}</div>
            <div className="mr-overview-label">{t('achievements.overview.attendedLabel')}</div>
          </div>
          <div className="mr-overview-metric">
            <div className="mr-overview-value accent">{data?.reflectionsCount || 0}</div>
            <div className="mr-overview-label">{t('achievements.overview.reflectionsLabel')}</div>
          </div>
          <div className="mr-overview-metric">
            <div className="mr-overview-value">{pendingReflectionsCount}</div>
            <div className="mr-overview-label">{t('achievements.overview.pendingLabel', '待撰寫')}</div>
          </div>
        </div>
      </section>

      {/* 區塊二：登頂心得圖文卡片流 (M6) */}
      <div style={{ textAlign: 'left', marginBottom: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h3 style={{ fontSize: '15px', color: '#0f172a', fontWeight: 700, margin: 0 }}>
          {t('achievements.list.title')}
        </h3>
      </div>

      {data?.activities.length === 0 ? (
        <div className="mr-card" style={{ padding: '48px 20px', textAlign: 'center' }}>
          <div style={{ width: '60px', height: '60px', borderRadius: '50%', backgroundColor: '#f1f5f9', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '12px' }}>
            <Award size={32} color="#94a3b8" />
          </div>
          <p style={{ fontSize: '14px', fontWeight: 700, color: '#334155', margin: '0 0 6px 0' }}>{t('achievements.list.emptyTitle')}</p>
          <p style={{ fontSize: '12px', color: '#64748b', margin: 0 }}>{t('achievements.list.emptyText')}</p>
        </div>
      ) : (
        <div className="mr-list-stack">
          {data?.activities.map((item) => {
            const coverUrl = item.reflection?.imageUrl
              ? (getDirectImageUrl(item.reflection.imageUrl.split(/[\n,]/)[0].trim(), 800) || item.img)
              : item.img;

            return (
              <div
                key={item.eventId}
                onClick={() => openWall(item)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openWall(item);
                  }
                }}
                className="mr-feed-card"
              >
                <div className="mr-feed-hero">
                  <img
                    src={coverUrl}
                    alt={item.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    loading="lazy"
                  />
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(to top, rgba(15, 23, 42, 0.45) 0%, rgba(15, 23, 42, 0) 55%)'
                    }}
                  />
                  <div style={{ position: 'absolute', top: '12px', left: '12px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.94)',
                        color: '#0f172a',
                        padding: '4px 10px',
                        borderRadius: '9999px',
                        fontSize: '11px',
                        fontWeight: 700
                      }}
                    >
                      {t('achievements.list.dateLabel', { date: item.date })}
                    </span>
                  </div>
                  <div style={{ position: 'absolute', top: '12px', right: '12px' }}>
                    <span className={item.hasReflected ? 'mr-badge mr-badge-emerald' : 'mr-badge mr-badge-amber'}>
                      {item.hasReflected ? t('achievements.list.viewBtn') : t('achievements.list.writeBtn')}
                    </span>
                  </div>
                </div>

                <div style={{ padding: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '8px' }}>
                    <h4 style={{ fontSize: '16px', fontWeight: 800, color: '#0f172a', margin: 0, lineHeight: 1.35 }}>
                      {item.title}
                    </h4>
                    <ChevronRight size={18} color="#94a3b8" style={{ flexShrink: 0 }} />
                  </div>

                  {item.hasReflected && item.reflection ? (
                    <>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                        <span className="mr-badge mr-badge-category">
                          <Mountain size={12} color="#d97706" />
                          <span>{t('achievements.detail.difficultyMetric', '路線難度')} {item.reflection.difficulty}/5</span>
                        </span>
                        <span className="mr-badge mr-badge-emerald">
                          <Star size={12} color="#059669" fill="#059669" />
                          <span>{t('achievements.detail.beautyMetric', '風景推薦')} {item.reflection.beauty}/5</span>
                        </span>
                      </div>
                      <p
                        style={{
                          fontSize: '13px',
                          lineHeight: 1.65,
                          color: '#475569',
                          margin: 0,
                          display: '-webkit-box',
                          WebkitLineClamp: 3,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden'
                        }}
                      >
                        {item.reflection.content}
                      </p>
                    </>
                  ) : (
                    <div
                      style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '8px', borderTop: '1px solid #f1f5f9' }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        className="mr-btn-primary"
                        style={{ width: '100%' }}
                        onClick={() => openForm(item, false, false)}
                      >
                        <Edit3 size={15} />
                        <span>{t('achievements.actions.writeNow', '撰寫心得')}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* M6-3：心得卡片展開全文檢視 */}
      {selectedActivity && isViewOnly && !isEditing && (
        <div className="mr-detail-overlay">
          <header
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 14px',
              backgroundColor: '#ffffff',
              borderBottom: '1px solid #e2e8f0',
              gap: '10px'
            }}
          >
            <button
              type="button"
              className="mr-icon-btn-44"
              onClick={closeForm}
              aria-label={t('achievements.modal.closeBtn')}
            >
              <ArrowLeft size={19} />
            </button>
            <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#0f172a', flex: 1, textAlign: 'center' }}>
              {t('achievements.detail.headerTitle', '心得全文檢視')}
            </h2>
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              style={{
                minHeight: '44px',
                padding: '6px 12px',
                borderRadius: '10px',
                border: '1px solid #a7f3d0',
                backgroundColor: '#ecfdf5',
                color: '#059669',
                fontSize: '13px',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                cursor: 'pointer'
              }}
            >
              <Edit3 size={14} />
              <span>{t('achievements.modal.editBtn')}</span>
            </button>
          </header>

          <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '600px', width: '100%', margin: '0 auto', boxSizing: 'border-box' }}>
            {/* 主視覺照片輪播 */}
            {detailPhotos.length > 0 && (
              <div style={{ position: 'relative', borderRadius: '16px', overflow: 'hidden', backgroundColor: '#0f172a', aspectRatio: '16 / 9' }}>
                <img
                  src={detailPhotos[carouselIdx] || detailPhotos[0]}
                  alt={selectedActivity.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
                {detailPhotos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setCarouselIdx((prev) => (prev > 0 ? prev - 1 : detailPhotos.length - 1))}
                      style={{
                        position: 'absolute',
                        left: '10px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        width: '36px',
                        height: '36px',
                        borderRadius: '50%',
                        border: 'none',
                        backgroundColor: 'rgba(15, 23, 42, 0.55)',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer'
                      }}
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCarouselIdx((prev) => (prev < detailPhotos.length - 1 ? prev + 1 : 0))}
                      style={{
                        position: 'absolute',
                        right: '10px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        width: '36px',
                        height: '36px',
                        borderRadius: '50%',
                        border: 'none',
                        backgroundColor: 'rgba(15, 23, 42, 0.55)',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer'
                      }}
                    >
                      <ChevronRight size={18} />
                    </button>
                    <div
                      style={{
                        position: 'absolute',
                        bottom: '10px',
                        right: '10px',
                        backgroundColor: 'rgba(15, 23, 42, 0.7)',
                        color: '#ffffff',
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '3px 10px',
                        borderRadius: '9999px'
                      }}
                    >
                      {carouselIdx + 1} / {detailPhotos.length}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* 標題與數據摘要卡 */}
            <div className="mr-card" style={{ padding: '16px', textAlign: 'left' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 600 }}>
                  {t('achievements.list.dateLabel', { date: selectedActivity.date })}
                </span>
                <span className={isPublic ? 'mr-badge mr-badge-emerald' : 'mr-badge mr-badge-category'}>
                  {isPublic ? t('achievements.modal.publicBadge') : t('achievements.modal.privateBadge')}
                </span>
              </div>
              <h3 style={{ margin: '0 0 12px 0', fontSize: '18px', fontWeight: 800, color: '#0f172a', lineHeight: 1.4 }}>
                {selectedActivity.title}
              </h3>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <span className="mr-badge mr-badge-category">
                  {t('achievements.detail.difficultyMetric', '路線難度')} {difficulty} / 5
                </span>
                <span className="mr-badge mr-badge-emerald">
                  {t('achievements.detail.beautyMetric', '風景推薦')} {beauty} / 5
                </span>
              </div>
            </div>

            {/* 完整心得正文卡片 */}
            <div className="mr-card" style={{ padding: '18px', textAlign: 'left' }}>
              <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.8, color: '#1e293b', whiteSpace: 'pre-wrap' }}>
                {content}
              </p>
            </div>

            {/* 3 欄相片縮圖格 */}
            {detailPhotos.length > 1 && (
              <div className="mr-card" style={{ padding: '14px', textAlign: 'left' }}>
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#475569', marginBottom: '10px' }}>
                  {t('achievements.detail.photoGalleryTitle', '活動相簿')}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                  {detailPhotos.map((photoUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCarouselIdx(idx)}
                      style={{
                        padding: 0,
                        border: idx === carouselIdx ? '2px solid #059669' : '1px solid #e2e8f0',
                        borderRadius: '10px',
                        overflow: 'hidden',
                        aspectRatio: '1 / 1',
                        cursor: 'pointer',
                        backgroundColor: '#f1f5f9'
                      }}
                    >
                      <img src={photoUrl} alt={`Photo ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <footer className="mr-sticky-footer-bar">
            <button
              type="button"
              className="mr-btn-secondary"
              style={{ flex: 1 }}
              onClick={() => {
                const act = selectedActivity;
                closeForm();
                openWall(act);
              }}
            >
              <MessageSquare size={15} />
              <span>{t('achievements.detail.viewEventWall', '查看同隊心得牆')}</span>
            </button>
            <button
              type="button"
              className="mr-btn-primary"
              style={{ flex: 1 }}
              onClick={() => setIsEditing(true)}
            >
              <Edit3 size={15} />
              <span>{t('achievements.detail.editRecord', '編輯此篇紀錄')}</span>
            </button>
          </footer>
        </div>
      )}

      {/* M6-1：新增 / 編輯登頂紀錄 Bottom Sheet */}
      {selectedActivity && (!isViewOnly || isEditing) && (
        <div className="mr-sheet-backdrop" style={{ zIndex: 11000 }} onClick={closeForm}>
          <div className="mr-sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="mr-sheet-handle" />

            <div style={{ padding: '10px 20px 14px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
              <div style={{ minWidth: 0, textAlign: 'left' }}>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#0f172a' }}>
                  {isEditing ? t('achievements.modal.editTitle') : t('achievements.modal.writeTitle')}
                </h3>
                <p style={{ margin: '3px 0 0 0', fontSize: '12px', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {selectedActivity.title}
                </p>
              </div>
              <button
                type="button"
                className="mr-icon-btn-44"
                onClick={closeForm}
                aria-label={t('achievements.modal.closeBtn')}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div style={{ flex: 1, overflowY: 'auto', padding: '18px 20px', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* 活動切換選單 (新增模式且多於 1 筆活動時提供選擇) */}
                {!isEditing && data && data.activities.length > 1 && (
                  <div>
                    <label htmlFor="selectActivitySheet" style={{ fontSize: '13px', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '6px' }}>
                      {t('achievements.modal.selectActivityLabel', '選擇活動或路線')}
                    </label>
                    <select
                      id="selectActivitySheet"
                      value={selectedActivity.eventId}
                      onChange={(e) => handleSelectActivityInSheet(e.target.value)}
                      style={{
                        width: '100%',
                        minHeight: '44px',
                        borderRadius: '10px',
                        border: '1px solid #cbd5e1',
                        padding: '8px 12px',
                        fontSize: '13px',
                        color: '#0f172a',
                        backgroundColor: '#ffffff'
                      }}
                    >
                      {data.activities.map((act) => (
                        <option key={act.eventId} value={act.eventId}>
                          {act.title} ({act.date})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* 難易度與推薦度評分 (上下樣式，難易度以山圖示呈現) */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px 14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <label style={{ fontSize: '13px', fontWeight: 700, color: '#334155' }}>
                        {t('achievements.modal.difficultyLabel')}
                      </label>
                      <span style={{ fontSize: '13px', fontWeight: 800, color: '#d97706' }}>{difficulty}/5</span>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {[1, 2, 3, 4, 5].map((level) => (
                        <button
                          key={level}
                          type="button"
                          onClick={() => setDifficulty(level)}
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            padding: '4px',
                            minWidth: '36px',
                            minHeight: '36px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <Mountain size={22} fill={level <= difficulty ? '#f59e0b' : 'none'} color={level <= difficulty ? '#d97706' : '#cbd5e1'} />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px 14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <label style={{ fontSize: '13px', fontWeight: 700, color: '#334155' }}>
                        {t('achievements.modal.beautyLabel')}
                      </label>
                      <span style={{ fontSize: '13px', fontWeight: 800, color: '#059669' }}>{beauty}/5</span>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setBeauty(star)}
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            padding: '4px',
                            minWidth: '36px',
                            minHeight: '36px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <Star size={22} fill={star <= beauty ? '#059669' : 'none'} color={star <= beauty ? '#059669' : '#cbd5e1'} />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 心得內容輸入 */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <label htmlFor="modalContent" style={{ fontSize: '13px', fontWeight: 700, color: '#334155' }}>
                      {t('achievements.modal.contentLabel')}
                    </label>
                    <span style={{ fontSize: '11px', color: '#64748b' }}>
                      {t('achievements.modal.charCount', { count: content.length })}
                    </span>
                  </div>
                  <textarea
                    id="modalContent"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder={t('achievements.modal.contentPlaceholder')}
                    style={{
                      width: '100%',
                      height: '120px',
                      borderRadius: '12px',
                      border: '1px solid #cbd5e1',
                      padding: '12px',
                      fontSize: '13px',
                      fontFamily: 'inherit',
                      resize: 'vertical',
                      outline: 'none',
                      backgroundColor: '#ffffff',
                      boxSizing: 'border-box',
                      lineHeight: 1.6
                    }}
                    required
                  />
                </div>

                {/* 照片分享 (最多 5 張：縮圖與加號方框同列呈現) */}
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '8px' }}>
                    {t('achievements.modal.imageLabel') || '登頂照 / 團體合照 (選填，最多 5 張)'}
                  </label>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                    {existingPhotos.map((url, idx) => (
                      <div key={`existing-${idx}`} style={{ position: 'relative', width: '76px', height: '76px', borderRadius: '10px', overflow: 'hidden', border: '1px solid #e2e8f0', flexShrink: 0 }}>
                        <img
                          src={getDirectImageUrl(url, 200) || url}
                          alt="Existing photo"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          onError={(e) => (e.currentTarget.style.display = 'none')}
                        />
                        <button
                          type="button"
                          title="刪除此照片"
                          onClick={() => setExistingPhotos(prev => prev.filter((_, i) => i !== idx))}
                          style={{
                            position: 'absolute',
                            top: '4px',
                            right: '4px',
                            width: '22px',
                            height: '22px',
                            borderRadius: '50%',
                            backgroundColor: 'rgba(220, 38, 38, 0.92)',
                            color: 'white',
                            border: 'none',
                            cursor: 'pointer',
                            fontSize: '12px',
                            lineHeight: '22px',
                            textAlign: 'center',
                            padding: 0,
                            fontWeight: 'bold'
                          }}
                        >
                          &times;
                        </button>
                      </div>
                    ))}

                    {photoFiles.map((file, idx) => (
                      <div key={`new-${idx}`} style={{ position: 'relative', width: '76px', height: '76px', borderRadius: '10px', overflow: 'hidden', border: '1px solid #e2e8f0', flexShrink: 0 }}>
                        <img
                          src={file.base64}
                          alt="Preview"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        <button
                          type="button"
                          title="刪除此照片"
                          onClick={() => setPhotoFiles(prev => prev.filter((_, i) => i !== idx))}
                          style={{
                            position: 'absolute',
                            top: '4px',
                            right: '4px',
                            width: '22px',
                            height: '22px',
                            borderRadius: '50%',
                            backgroundColor: 'rgba(220, 38, 38, 0.92)',
                            color: 'white',
                            border: 'none',
                            cursor: 'pointer',
                            fontSize: '12px',
                            lineHeight: '22px',
                            textAlign: 'center',
                            padding: 0,
                            fontWeight: 'bold'
                          }}
                        >
                          &times;
                        </button>
                      </div>
                    ))}

                    {existingPhotos.length + photoFiles.length < 5 && (
                      <label
                        title={t('register.step4.uploadTip') || '新增照片'}
                        style={{
                          width: '76px',
                          height: '76px',
                          borderRadius: '10px',
                          border: '1.5px dashed #cbd5e1',
                          backgroundColor: '#f8fafc',
                          color: '#64748b',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          flexShrink: 0
                        }}
                      >
                        <Plus size={22} color="#64748b" />
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleFileChange}
                          style={{ display: 'none' }}
                        />
                      </label>
                    )}
                  </div>

                  <p style={{ fontSize: '11px', color: '#64748b', marginTop: '6px', marginBottom: 0 }}>
                    {`已保留 ${existingPhotos.length + photoFiles.length} 張，還可上傳 ${Math.max(0, 5 - existingPhotos.length - photoFiles.length)} 張`}
                  </p>
                </div>

                {/* 公開 / 僅自己可見切換開關 */}
                <div
                  style={{
                    padding: '12px 14px',
                    backgroundColor: isPublic ? '#ecfdf5' : '#f8fafc',
                    borderRadius: '12px',
                    border: `1px solid ${isPublic ? '#a7f3d0' : '#e2e8f0'}`,
                    transition: 'all 0.2s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div
                        style={{
                          width: '34px',
                          height: '34px',
                          borderRadius: '50%',
                          backgroundColor: isPublic ? '#d1fae5' : '#e2e8f0',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}
                      >
                        {isPublic ? <Globe size={17} color="#059669" /> : <Lock size={17} color="#64748b" />}
                      </div>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: isPublic ? '#065f46' : '#334155' }}>
                          {t('achievements.modal.isPublicLabel')}
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px', lineHeight: 1.35 }}>
                          {t('achievements.modal.isPublicDesc')}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={isPublic}
                      onClick={() => setIsPublic(!isPublic)}
                      style={{
                        width: '48px',
                        height: '28px',
                        borderRadius: '14px',
                        backgroundColor: isPublic ? '#059669' : '#cbd5e1',
                        border: 'none',
                        cursor: 'pointer',
                        position: 'relative',
                        transition: 'background-color 0.2s ease',
                        flexShrink: 0,
                        padding: '3px'
                      }}
                    >
                      <div
                        style={{
                          width: '22px',
                          height: '22px',
                          borderRadius: '50%',
                          backgroundColor: 'white',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                          transform: isPublic ? 'translateX(20px)' : 'translateX(0px)',
                          transition: 'transform 0.2s ease'
                        }}
                      />
                    </button>
                  </div>
                </div>
              </div>

              <div className="mr-sheet-footer">
                {isEditing ? (
                  <>
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="mr-btn-secondary"
                      style={{ flex: 1 }}
                    >
                      {t('achievements.modal.cancelEditBtn')}
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="mr-btn-primary"
                      style={{ flex: 2 }}
                    >
                      {submitting ? t('achievements.modal.submittingBtn') : t('achievements.modal.saveEditBtn')}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={closeForm}
                      className="mr-btn-secondary"
                      style={{ flex: 1 }}
                    >
                      {t('achievements.modal.cancelBtn')}
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="mr-btn-primary"
                      style={{ flex: 2 }}
                    >
                      {submitting ? t('achievements.modal.submittingBtn') : t('achievements.modal.submitBtn')}
                    </button>
                  </>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* M6-2：社團心得牆 Modal */}
      {wallOpen && wallEvent && (
        <ReflectionWallModal
          eventId={wallEvent.eventId}
          eventTitle={wallEvent.title}
          eventDate={wallEvent.date}
          eventImg={wallEvent.img}
          currentUserId={userId}
          hasReflected={wallEvent.hasReflected}
          onClose={() => setWallOpen(false)}
          onOpenWriteModal={() => {
            if (wallEvent.hasReflected) {
              openForm(wallEvent, false, true);
            } else {
              openForm(wallEvent, false, false);
            }
          }}
          refreshTrigger={wallRefreshKey}
        />
      )}
    </div>
  );
}

export default Achievements;
