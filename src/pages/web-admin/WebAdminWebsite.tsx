import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Globe,
  Save,
  Send,
  RefreshCw,
  MapPin,
  HeartHandshake,
  Settings,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Megaphone,
  PhoneCall,
  ExternalLink,
} from 'lucide-react';
import { type WebAuthSession } from '../../utils/webAuth';
import { createWebsiteSupabaseClient, invokeWebsiteCmsProxy } from '../../utils/websiteSupabaseClient';
import '../../styles/tailwind-cms.css';
import './webAdmin.css';

type WebsiteSubTab = 'pages' | 'settings' | 'footprints' | 'wishes';

export interface WebsitePuckBlock {
  type: string;
  props: Record<string, unknown>;
}

export interface WebsitePuckData {
  root?: { props?: Record<string, unknown> };
  content: WebsitePuckBlock[];
  zones?: Record<string, WebsitePuckBlock[]>;
}

interface WebsitePageRow {
  slug: string;
  title: string;
  draft_data: WebsitePuckData;
  published_data: WebsitePuckData;
  is_published: boolean;
  updated_at: string;
}

interface AnnouncementItem {
  id: string;
  enabled: boolean;
  text: string;
  link: string;
}

interface ContactFormState {
  lineLink: string;
  lineDesc: string;
  lineQrcode: string;
  instagramLink: string;
  instagramDesc: string;
  instagramQrcode: string;
  facebookLink: string;
  facebookDesc: string;
  facebookQrcode: string;
  email: string;
  emailDesc: string;
  basecampLocation: string;
  basecampDetail: string;
  basecampMapsLink: string;
  footerSlogan: string;
  footerCopyright: string;
  footerCredits: string;
}

interface ClubFootprintRow {
  id: string;
  title: string;
  region: 'taiwan' | 'world';
  latitude: number;
  longitude: number;
  elevation_m: number | null;
  semester: string | null;
  event_id: string | null;
  summary: string | null;
  cover_image_url: string | null;
  visited_at: string | null;
}

interface RouteWishRow {
  id: string;
  title: string;
  region: 'taiwan' | 'world';
  difficulty_hint: string | null;
  description: string | null;
  proposer_name: string | null;
  status: 'open' | 'planned' | 'completed';
  linked_event_id: string | null;
  votes_count: number;
  created_at: string;
}

interface GlobalCmsSnapshot {
  siteName?: string;
  heroSubtext?: string;
  introduction?: string;
  slogan?: string;
  sloganLabel?: string;
}

const DEFAULT_CONTACT_STATE: ContactFormState = {
  lineLink: '',
  lineDesc: '報名活動、器材借用通知與即時客服諮詢的最快管道。',
  lineQrcode: '',
  instagramLink: '',
  instagramDesc: '追蹤最新出隊攝影紀錄、山林限時動態與社員日常。',
  instagramQrcode: '',
  facebookLink: '',
  facebookDesc: '社團重大公告、公開講座活動與校友交流平台。',
  facebookQrcode: '',
  email: 'mountaineering@mail.ntust.edu.tw',
  emailDesc: '正式公文、跨校交流或合作邀約請來信聯繫。',
  basecampLocation: '國立臺灣科技大學 學生活動中心',
  basecampDetail: '學生活動中心 B1 社辦',
  basecampMapsLink: '',
  footerSlogan: '走進山林，認識自己與土地的連結。',
  footerCopyright: 'NTUST Mountaineering Club',
  footerCredits: '台科大登山社資訊組',
};

const getStarterTemplateForSlug = (
  slug: string,
  pageTitle?: string,
  globalCfg?: GlobalCmsSnapshot
): WebsitePuckData => {
  if (slug === 'home') {
    const resolvedTitle = globalCfg?.siteName?.trim() || '臺灣科技大學登山社';
    return {
      root: { props: { title: resolvedTitle } },
      content: [
        {
          type: 'IntroSectionBlock',
          props: {
            id: 'home-intro-starter',
            body:
              globalCfg?.introduction?.trim() ||
              '台科大登山社於1979年創立至今，每學期開設大量精彩的登山戶外活動。',
          },
        },
        {
          type: 'FeatureCardsBlock',
          props: {
            id: 'home-cards-starter',
            heading: '',
            columns: '3',
            cards: [
              {
                tag: 'FOOTPRINTS MAP',
                title: '社團足跡地圖',
                description: '切換台灣地圖與世界地圖，依學期回顧山社走過的百岳與中級山座標紀錄。',
                href: '/footprints',
                ctaLabel: '探索足跡地圖',
              },
              {
                tag: 'EXPEDITIONS',
                title: '本學期出隊行程',
                description: '瀏覽本學期最新公開活動與歷屆行程檔案，支援跨裝置 LINE 帳號直接報名。',
                href: '/events/list',
                ctaLabel: '查看活動列表',
              },
              {
                tag: 'WISH WALL',
                title: '下一座山，你決定',
                description: '寫下心裡最想去的目的地，或為夥伴提出的夢想路線投票覆議。',
                href: '/wishes',
                ctaLabel: '前往許願牆投票',
              },
            ],
          },
        },
        {
          type: 'QuoteSectionBlock',
          props: {
            id: 'home-quote-starter',
            quote:
              globalCfg?.slogan?.trim() ||
              '登山不是為了征服山，實是為了在山的懷抱中，學會謙卑與誠實',
            attribution: globalCfg?.sloganLabel?.trim() || 'Wilderness_Philosophy',
          },
        },
      ],
    };
  }

  const titleMap: Record<string, { title: string; subtitle: string; desc: string; ctaLabel: string; ctaHref: string }> = {
    about: {
      title: '關於山社',
      subtitle: 'ABOUT US',
      desc: '探索台科大登山社的歷史傳承、社團特色與核心價值。',
      ctaLabel: '查看活動行程',
      ctaHref: '/events/list',
    },
    events: {
      title: '活動中心',
      subtitle: 'EXPEDITIONS',
      desc: '瀏覽本學期出隊行程與歷屆活動紀錄。',
      ctaLabel: '前往許願牆',
      ctaHref: '/wishes',
    },
    equipment: {
      title: '裝備租借',
      subtitle: 'EQUIPMENT',
      desc: '社團公裝維護精良，陪伴你安全走進山林。',
      ctaLabel: '查看公裝清單',
      ctaHref: '/equipment/browse',
    },
    rules: {
      title: '規章制度',
      subtitle: 'GOVERNANCE',
      desc: '公開透明的入社、裝備與社辦使用規範。',
      ctaLabel: '聯絡社團幹部',
      ctaHref: '/contact',
    },
    footprints: {
      title: '社團足跡',
      subtitle: 'FOOTPRINTS MAP',
      desc: '走過台灣的百岳與中級山，記錄每一屆山社留下的腳印。',
      ctaLabel: '前往許願牆',
      ctaHref: '/wishes',
    },
    wishes: {
      title: '路線許願牆',
      subtitle: 'WISH WALL',
      desc: '說出你心裡最想去的那座山，或為夥伴的夢想路線投下一票。',
      ctaLabel: '瀏覽本學期活動',
      ctaHref: '/events/list',
    },
    contact: {
      title: '聯絡我們',
      subtitle: 'CONTACT US',
      desc: '無論是入社諮詢、活動報名或器材問題，歡迎與我們聯繫。',
      ctaLabel: '回到首頁',
      ctaHref: '/',
    },
  };

  const meta = titleMap[slug] || {
    title: pageTitle || slug,
    subtitle: 'NTUST MOUNTAINEERING',
    desc: '編輯此區塊內容或於左側拖曳新增更多元件。',
    ctaLabel: '前往許願牆',
    ctaHref: '/wishes',
  };

  return {
    root: { props: { title: meta.title } },
    content: [
      {
        type: 'FreeTextBlock',
        props: {
          id: `${slug}-intro-starter`,
          eyebrow: meta.subtitle,
          heading: meta.title,
          body: meta.desc,
          alignment: 'center',
          width: 'standard',
          useCardSurface: true,
        },
      },
      {
        type: 'CtaBannerBlock',
        props: {
          id: `${slug}-cta-starter`,
          heading: '下一座山，由你決定',
          description: '前往社團許願牆提出夢想路線，或查看本學期最新出隊行程。',
          buttonLabel: meta.ctaLabel,
          buttonHref: meta.ctaHref,
        },
      },
    ],
  };
};

const formatSupabaseError = (prefix: string, err: unknown): string => {
  const e = err as { message?: string; code?: string; details?: string } | null;
  const msg = e?.message || String(err);
  const code = e?.code ? ` (代碼: ${e.code})` : '';
  const details = e?.details ? ` - ${e.details}` : '';
  return `${prefix}: ${msg}${code}${details}`;
};

export const WebAdminWebsite: React.FC = () => {
  const { session } = useOutletContext<{ session: WebAuthSession }>();

  const { websiteClient, websiteInitError } = useMemo(() => {
    try {
      return { websiteClient: createWebsiteSupabaseClient(), websiteInitError: null as string | null };
    } catch (err) {
      return {
        websiteClient: null,
        websiteInitError: formatSupabaseError('[官網 Supabase 連線設定異常]', err),
      };
    }
  }, []);

  const [activeTab, setActiveTab] = useState<WebsiteSubTab>('pages');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(websiteInitError);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const websitePreviewBaseUrl = useMemo(
    () => (import.meta.env.VITE_WEBSITE_PREVIEW_URL || (import.meta.env.DEV ? 'http://localhost:3000' : '')).replace(/\/$/, ''),
    []
  );

  const { expectedStudioOrigin, studioOriginError } = useMemo(() => {
    try {
      return {
        expectedStudioOrigin: new URL(websitePreviewBaseUrl).origin,
        studioOriginError: null as string | null,
      };
    } catch (err) {
      return {
        expectedStudioOrigin: '',
        studioOriginError: formatSupabaseError(
          `[官網預覽網址 VITE_WEBSITE_PREVIEW_URL="${websitePreviewBaseUrl}" 格式無效]`,
          err
        ),
      };
    }
  }, [websitePreviewBaseUrl]);

  // 頁面視覺編輯 (嵌入官網 /studio iframe)
  const [pages, setPages] = useState<WebsitePageRow[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>('home');
  const [puckData, setPuckData] = useState<WebsitePuckData>(getStarterTemplateForSlug('home'));
  const [studioReady, setStudioReady] = useState(false);
  const [studioConnectError, setStudioConnectError] = useState<string | null>(studioOriginError);
  const studioIframeRef = useRef<HTMLIFrameElement | null>(null);

  // 無程式碼 cms_config 表單狀態
  const [siteName, setSiteName] = useState('臺灣科技大學登山社');
  const [heroSubtext, setHeroSubtext] = useState('');
  const [introduction, setIntroduction] = useState('');
  const [slogan, setSlogan] = useState('');
  const [sloganLabel, setSloganLabel] = useState('');
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [contactForm, setContactForm] = useState<ContactFormState>(DEFAULT_CONTACT_STATE);

  // 社團足跡圖釘
  const [footprints, setFootprints] = useState<ClubFootprintRow[]>([]);
  const [newPin, setNewPin] = useState({
    title: '',
    region: 'taiwan' as 'taiwan' | 'world',
    latitude: '23.4700',
    longitude: '120.9573',
    elevation_m: '',
    semester: '114-1',
    summary: '',
    cover_image_url: '',
  });

  // 許願牆管理
  const [wishes, setWishes] = useState<RouteWishRow[]>([]);

  const selectedSlugRef = useRef(selectedSlug);
  selectedSlugRef.current = selectedSlug;
  const puckDataRef = useRef(puckData);
  puckDataRef.current = puckData;
  const globalConfigRef = useRef({
    siteName,
    heroSubtext,
    announcements,
  });
  globalConfigRef.current = { siteName, heroSubtext, announcements };

  const postToStudio = useCallback(
    (
      slug: string,
      data: WebsitePuckData,
      globalSnapshot?: {
        siteName?: string;
        heroSubtext?: string;
        announcements?: AnnouncementItem[];
      }
    ) => {
      if (!expectedStudioOrigin || !studioIframeRef.current?.contentWindow) {
        return;
      }
      studioIframeRef.current.contentWindow.postMessage(
        {
          type: 'STUDIO_LOAD_DATA',
          slug,
          data,
          globalConfig: globalSnapshot || globalConfigRef.current,
        },
        expectedStudioOrigin
      );
    },
    [expectedStudioOrigin]
  );

  const resolvePageData = (row: WebsitePageRow | undefined, globalCfg?: GlobalCmsSnapshot): WebsitePuckData => {
    if (row?.draft_data && Array.isArray(row.draft_data.content) && row.draft_data.content.length > 0) {
      return row.draft_data;
    }
    return getStarterTemplateForSlug(row?.slug || 'home', row?.title, globalCfg);
  };

  const loadAllWebsiteData = async () => {
    if (!websiteClient) {
      setLoading(false);
      setErrorMsg(websiteInitError);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const [pagesRes, globalCfgRes, contactCfgRes, footprintsRes, wishesRes] = await Promise.all([
        websiteClient.from('website_pages').select('*').order('slug'),
        websiteClient.from('cms_config').select('*').eq('id', 'global_config').maybeSingle(),
        websiteClient.from('cms_config').select('*').eq('id', 'contact_info').maybeSingle(),
        websiteClient.from('club_footprints').select('*').order('visited_at', { ascending: false }),
        websiteClient.from('route_wishes').select('*').order('votes_count', { ascending: false }),
      ]);

      if (pagesRes.error) throw pagesRes.error;
      if (globalCfgRes.error) throw globalCfgRes.error;
      if (contactCfgRes.error) throw contactCfgRes.error;
      if (footprintsRes.error) throw footprintsRes.error;
      if (wishesRes.error) throw wishesRes.error;

      const loadedGlobalCfg: GlobalCmsSnapshot = globalCfgRes.data
        ? {
            siteName: globalCfgRes.data.site_name || undefined,
            heroSubtext: globalCfgRes.data.hero_subtext || undefined,
            introduction: globalCfgRes.data.introduction || undefined,
            slogan: globalCfgRes.data.slogan || undefined,
            sloganLabel: globalCfgRes.data.slogan_label || undefined,
          }
        : {};

      const pageRows = (pagesRes.data || []) as WebsitePageRow[];
      setPages(pageRows);

      const loadedAnnouncements: AnnouncementItem[] = Array.isArray(globalCfgRes.data?.announcements)
        ? globalCfgRes.data.announcements.map((a: any, i: number) => ({
            id: String(a.id || `ann-${i}`),
            enabled: Boolean(a.enabled),
            text: String(a.text || ''),
            link: String(a.link || ''),
          }))
        : [];

      const currentPage = pageRows.find((p) => p.slug === selectedSlug) || pageRows[0];
      if (currentPage) {
        const nextPageData = resolvePageData(currentPage, loadedGlobalCfg);
        setSelectedSlug(currentPage.slug);
        setPuckData(nextPageData);
        if (studioReady) {
          postToStudio(currentPage.slug, nextPageData, {
            siteName: loadedGlobalCfg.siteName || '臺灣科技大學登山社',
            heroSubtext: loadedGlobalCfg.heroSubtext || '',
            announcements: loadedAnnouncements,
          });
        }
      }

      if (globalCfgRes.data) {
        setSiteName(globalCfgRes.data.site_name || '臺灣科技大學登山社');
        setHeroSubtext(globalCfgRes.data.hero_subtext || '');
        setIntroduction(globalCfgRes.data.introduction || '');
        setSlogan(globalCfgRes.data.slogan || '');
        setSloganLabel(globalCfgRes.data.slogan_label || '');
        setAnnouncements(loadedAnnouncements);
      }

      if (contactCfgRes.data?.content) {
        const c = contactCfgRes.data.content;
        setContactForm({
          lineLink: c.line?.link || '',
          lineDesc: c.line?.description || DEFAULT_CONTACT_STATE.lineDesc,
          lineQrcode: c.line?.qrcode || '',
          instagramLink: c.instagram?.link || '',
          instagramDesc: c.instagram?.description || DEFAULT_CONTACT_STATE.instagramDesc,
          instagramQrcode: c.instagram?.qrcode || '',
          facebookLink: c.facebook?.link || '',
          facebookDesc: c.facebook?.description || DEFAULT_CONTACT_STATE.facebookDesc,
          facebookQrcode: c.facebook?.qrcode || '',
          email: c.email?.link || DEFAULT_CONTACT_STATE.email,
          emailDesc: c.email?.description || DEFAULT_CONTACT_STATE.emailDesc,
          basecampLocation: c.basecamp?.location || DEFAULT_CONTACT_STATE.basecampLocation,
          basecampDetail: c.basecamp?.detail || DEFAULT_CONTACT_STATE.basecampDetail,
          basecampMapsLink: c.basecamp?.mapsLink || '',
          footerSlogan: c.footer?.slogan || DEFAULT_CONTACT_STATE.footerSlogan,
          footerCopyright: c.footer?.copyright || DEFAULT_CONTACT_STATE.footerCopyright,
          footerCredits: c.footer?.credits || DEFAULT_CONTACT_STATE.footerCredits,
        });
      }

      setFootprints((footprintsRes.data || []) as ClubFootprintRow[]);
      setWishes((wishesRes.data || []) as RouteWishRow[]);
    } catch (err) {
      setErrorMsg(formatSupabaseError('[讀取官網管理資料失敗]', err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllWebsiteData();
  }, [websiteClient]);

  useEffect(() => {
    if (!expectedStudioOrigin) return;

    const handleStudioMessage = (event: MessageEvent) => {
      if (event.origin !== expectedStudioOrigin) {
        return;
      }

      const payload = event.data as {
        type?: string;
        slug?: string;
        data?: WebsitePuckData;
      } | null;
      if (!payload || !payload.type) return;

      if (payload.type === 'STUDIO_READY') {
        setStudioReady(true);
        setStudioConnectError(null);
        postToStudio(selectedSlugRef.current, puckDataRef.current, globalConfigRef.current);
      } else if (payload.type === 'STUDIO_DATA_CHANGE' && payload.data) {
        if (!payload.slug || payload.slug === selectedSlugRef.current) {
          setPuckData(payload.data);
        }
      }
    };

    window.addEventListener('message', handleStudioMessage);
    return () => {
      window.removeEventListener('message', handleStudioMessage);
    };
  }, [expectedStudioOrigin, postToStudio]);

  useEffect(() => {
    if (activeTab !== 'pages') {
      setStudioReady(false);
      return;
    }
    if (loading || studioReady || !expectedStudioOrigin) return;

    const timer = window.setTimeout(() => {
      setStudioConnectError(
        `無法在 6 秒內連線至真實官網編輯畫布 (${websitePreviewBaseUrl}/studio)。請確認官網伺服器已啟動，且 official_website 的 NEXT_PUBLIC_ADMIN_ALLOWED_ORIGINS 包含 ${window.location.origin}。`
      );
    }, 6000);

    return () => window.clearTimeout(timer);
  }, [activeTab, loading, studioReady, expectedStudioOrigin, websitePreviewBaseUrl]);

  const handleSelectPage = (slug: string) => {
    setSelectedSlug(slug);
    setErrorMsg(null);
    setSuccessMsg(null);
    const found = pages.find((p) => p.slug === slug);
    const nextData = resolvePageData(found, {
      siteName,
      heroSubtext,
      introduction,
      slogan,
      sloganLabel,
    });
    setPuckData(nextData);
    postToStudio(slug, nextData);
  };

  const handleApplyStarterTemplate = () => {
    const found = pages.find((p) => p.slug === selectedSlug);
    const nextData = getStarterTemplateForSlug(selectedSlug, found?.title, {
      siteName,
      heroSubtext,
      introduction,
      slogan,
      sloganLabel,
    });
    setPuckData(nextData);
    postToStudio(selectedSlug, nextData);
    setSuccessMsg(`已套用「${found?.title || selectedSlug}」真實資料範本區塊，可直接點選編輯後發布。`);
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await invokeWebsiteCmsProxy(session.jwt, 'save_page_draft', {
        slug: selectedSlug,
        draft_data: puckData,
      });

      setPages((prev) =>
        prev.map((p) => (p.slug === selectedSlug ? { ...p, draft_data: puckData } : p))
      );
      setSuccessMsg(`已儲存「${selectedSlug}」草稿。`);
    } catch (err) {
      setErrorMsg(formatSupabaseError('[儲存頁面草稿失敗]', err));
    } finally {
      setSaving(false);
    }
  };

  const handlePublishPage = async (dataToPublish: WebsitePuckData) => {
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await invokeWebsiteCmsProxy(session.jwt, 'publish_page', {
        slug: selectedSlug,
        data: dataToPublish,
      });

      setPuckData(dataToPublish);
      setPages((prev) =>
        prev.map((p) =>
          p.slug === selectedSlug
            ? { ...p, draft_data: dataToPublish, published_data: dataToPublish, is_published: true }
            : p
        )
      );
      setSuccessMsg(`已發布「${selectedSlug}」至官方網站。`);
    } catch (err) {
      setErrorMsg(formatSupabaseError('[發布頁面失敗]', err));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const contactContent = {
        line: { link: contactForm.lineLink, qrcode: contactForm.lineQrcode, description: contactForm.lineDesc },
        instagram: { link: contactForm.instagramLink, qrcode: contactForm.instagramQrcode, description: contactForm.instagramDesc },
        facebook: { link: contactForm.facebookLink, qrcode: contactForm.facebookQrcode, description: contactForm.facebookDesc },
        email: { link: contactForm.email, qrcode: '', description: contactForm.emailDesc },
        basecamp: {
          location: contactForm.basecampLocation,
          detail: contactForm.basecampDetail,
          mapsLink: contactForm.basecampMapsLink,
        },
        footer: {
          slogan: contactForm.footerSlogan,
          copyright: contactForm.footerCopyright,
          credits: contactForm.footerCredits,
        },
      };

      await invokeWebsiteCmsProxy(session.jwt, 'save_cms_config', {
        global_config: {
          site_name: siteName,
          hero_subtext: heroSubtext,
          introduction,
          slogan,
          slogan_label: sloganLabel,
          announcements,
        },
        contact_info: contactContent,
      });

      setSuccessMsg('已儲存官網文案、置頂公告與聯絡設定。');
    } catch (err) {
      setErrorMsg(formatSupabaseError('[儲存官網文案設定失敗]', err));
    } finally {
      setSaving(false);
    }
  };

  const handleCreateFootprint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPin.title.trim()) {
      setErrorMsg('請輸入山岳或地點名稱。');
      return;
    }
    const lat = Number(newPin.latitude);
    const lng = Number(newPin.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      setErrorMsg('經緯度格式不正確，請輸入有效數字。');
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const created = await invokeWebsiteCmsProxy<ClubFootprintRow>(
        session.jwt,
        'create_club_footprint',
        {
          title: newPin.title.trim(),
          region: newPin.region,
          latitude: lat,
          longitude: lng,
          elevation_m: newPin.elevation_m ? Number(newPin.elevation_m) : null,
          semester: newPin.semester.trim() || null,
          summary: newPin.summary.trim() || null,
          cover_image_url: newPin.cover_image_url.trim() || null,
        }
      );

      setFootprints((prev) => [created, ...prev]);
      setNewPin({
        title: '',
        region: 'taiwan',
        latitude: '23.4700',
        longitude: '120.9573',
        elevation_m: '',
        semester: '114-1',
        summary: '',
        cover_image_url: '',
      });
      setSuccessMsg(`已新增社團足跡圖釘「${created.title}」。`);
    } catch (err) {
      setErrorMsg(formatSupabaseError('[新增社團足跡失敗]', err));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFootprint = async (id: string, title: string) => {
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await invokeWebsiteCmsProxy(session.jwt, 'delete_club_footprint', { id });
      setFootprints((prev) => prev.filter((item) => item.id !== id));
      setSuccessMsg(`已移除足跡圖釘「${title}」。`);
    } catch (err) {
      setErrorMsg(formatSupabaseError('[刪除足跡圖釘失敗]', err));
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateWishStatus = async (wishId: string, status: RouteWishRow['status'], linkedEventId: string) => {
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await invokeWebsiteCmsProxy(session.jwt, 'update_route_wish', {
        id: wishId,
        status,
        linked_event_id: linkedEventId.trim() || null,
      });

      setWishes((prev) =>
        prev.map((w) =>
          w.id === wishId ? { ...w, status, linked_event_id: linkedEventId.trim() || null } : w
        )
      );
      setSuccessMsg('已更新許願路線狀態。');
    } catch (err) {
      setErrorMsg(formatSupabaseError('[更新許願狀態失敗]', err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="web-admin-website-shell">
      {/* 單一統一工具列：對齊其他 WebAdmin 分頁設計語言 */}
      <div className="web-admin-toolbar">
        <div className="web-admin-toolbar-left">
          <div className="wa-site-tabs" role="tablist" aria-label="官網管理分頁">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'pages'}
              className={`wa-site-tab ${activeTab === 'pages' ? 'active' : ''}`}
              onClick={() => setActiveTab('pages')}
            >
              <Globe size={15} />
              <span>頁面編輯</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'settings'}
              className={`wa-site-tab ${activeTab === 'settings' ? 'active' : ''}`}
              onClick={() => setActiveTab('settings')}
            >
              <Settings size={15} />
              <span>官網文案與公告</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'footprints'}
              className={`wa-site-tab ${activeTab === 'footprints' ? 'active' : ''}`}
              onClick={() => setActiveTab('footprints')}
            >
              <MapPin size={15} />
              <span>足跡圖釘 ({footprints.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'wishes'}
              className={`wa-site-tab ${activeTab === 'wishes' ? 'active' : ''}`}
              onClick={() => setActiveTab('wishes')}
            >
              <HeartHandshake size={15} />
              <span>許願牆 ({wishes.length})</span>
            </button>
          </div>
        </div>

        <div className="web-admin-toolbar-right">
          {activeTab === 'pages' && (
            <>
              <select
                aria-label="選擇官網頁面"
                value={selectedSlug}
                onChange={(e) => handleSelectPage(e.target.value)}
                className="web-admin-select"
                style={{ minWidth: 190 }}
              >
                {pages.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.title} (/{p.slug === 'home' ? '' : p.slug})
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="web-admin-btn web-admin-btn-secondary"
                onClick={handleApplyStarterTemplate}
                disabled={loading || saving}
                title="套用預設範例區塊"
              >
                <Sparkles size={15} />
                <span>載入範本</span>
              </button>

              <button
                type="button"
                className="web-admin-btn web-admin-btn-secondary"
                onClick={handleSaveDraft}
                disabled={loading || saving}
              >
                <Save size={15} />
                <span>儲存草稿</span>
              </button>

              <a
                href={`${(import.meta.env.VITE_WEBSITE_PREVIEW_URL || (import.meta.env.DEV ? 'http://localhost:3000' : '')).replace(/\/$/, '')}/${selectedSlug === 'home' ? '' : selectedSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="web-admin-btn web-admin-btn-secondary"
                style={{ textDecoration: 'none' }}
              >
                <ExternalLink size={15} />
                <span>預覽真實官網</span>
              </a>

              <button
                type="button"
                className="web-admin-btn web-admin-btn-primary"
                onClick={() => handlePublishPage(puckData)}
                disabled={loading || saving}
              >
                <Send size={15} />
                <span>發布至官網</span>
              </button>
            </>
          )}

          {activeTab === 'settings' && (
            <button
              type="button"
              className="web-admin-btn web-admin-btn-primary"
              onClick={handleSaveSettings}
              disabled={loading || saving}
            >
              <Save size={15} />
              <span>儲存官網文案</span>
            </button>
          )}

          <button
            type="button"
            className="web-admin-btn web-admin-btn-secondary"
            onClick={loadAllWebsiteData}
            disabled={loading || saving}
            title="重新載入資料"
            style={{ padding: '7px 10px' }}
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 16px',
            borderRadius: 10,
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            fontSize: 13,
            fontWeight: 500,
          }}
        >
          <AlertCircle size={17} style={{ flexShrink: 0 }} />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 16px',
            borderRadius: 10,
            backgroundColor: '#ecfdf5',
            border: '1px solid #a7f3d0',
            color: '#047857',
            fontSize: 13,
            fontWeight: 500,
          }}
        >
          <CheckCircle2 size={17} style={{ flexShrink: 0 }} />
          <span>{successMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="wa-site-card" style={{ padding: 56, textAlign: 'center', color: '#64748b' }}>
          正在讀取官網專屬資料庫...
        </div>
      ) : (
        <>
          {activeTab === 'pages' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div
                style={{
                  padding: '8px 14px',
                  borderRadius: 10,
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  color: '#475569',
                  fontSize: 12.5,
                  lineHeight: 1.5,
                }}
              >
                下方畫布直接嵌入真實官網即時編輯器（{websitePreviewBaseUrl}/studio）：頂部主視覺與導覽列固定保護，下方可拖曳新增與移動「官網區段積木」與「自由文字積木」。
              </div>

              {studioConnectError && (
                <div
                  role="alert"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 16px',
                    borderRadius: 10,
                    backgroundColor: '#fff7ed',
                    border: '1px solid #fed7aa',
                    color: '#9a3412',
                    fontSize: 13,
                    fontWeight: 500,
                  }}
                >
                  <AlertCircle size={17} style={{ flexShrink: 0 }} />
                  <span>{studioConnectError}</span>
                </div>
              )}

              <div className="web-admin-puck-host">
                {expectedStudioOrigin ? (
                  <iframe
                    ref={studioIframeRef}
                    title="官網即時視覺編輯器"
                    src={`${websitePreviewBaseUrl}/studio?embed=1&slug=${encodeURIComponent(selectedSlug)}`}
                    onLoad={() => {
                      if (studioReady) {
                        postToStudio(selectedSlug, puckData);
                      }
                    }}
                    style={{
                      width: '100%',
                      height: '100%',
                      minHeight: 720,
                      border: 'none',
                      display: 'block',
                      backgroundColor: '#f8f5ee',
                    }}
                  />
                ) : (
                  <div style={{ padding: 32, textAlign: 'center', color: '#b91c1c' }}>
                    {studioOriginError || 'VITE_WEBSITE_PREVIEW_URL 設定錯誤，無法載入官網編輯器。'}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div style={{ display: 'grid', gap: 16 }}>
              {/* 基本文案設定 */}
              <div className="wa-site-card">
                <div className="wa-site-card-header">
                  <h2 className="wa-site-card-title">首頁標題、簡介與山林語錄</h2>
                  <span style={{ fontSize: 12, color: '#64748b' }}>對應官網 cms_config (global_config)</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
                  <div>
                    <label className="wa-site-field-label">網站標題</label>
                    <input className="web-admin-input" style={{ width: '100%' }} value={siteName} onChange={(e) => setSiteName(e.target.value)} />
                  </div>
                  <div>
                    <label className="wa-site-field-label">首頁副標題</label>
                    <input className="web-admin-input" style={{ width: '100%' }} value={heroSubtext} onChange={(e) => setHeroSubtext(e.target.value)} />
                  </div>
                  <div>
                    <label className="wa-site-field-label">首頁山林語錄</label>
                    <input className="web-admin-input" style={{ width: '100%' }} value={slogan} onChange={(e) => setSlogan(e.target.value)} />
                  </div>
                  <div>
                    <label className="wa-site-field-label">語錄署名標籤</label>
                    <input className="web-admin-input" style={{ width: '100%' }} value={sloganLabel} onChange={(e) => setSloganLabel(e.target.value)} />
                  </div>
                </div>

                <div style={{ marginTop: 14 }}>
                  <label className="wa-site-field-label">首頁社團簡介內文</label>
                  <textarea
                    rows={5}
                    className="web-admin-textarea"
                    style={{ width: '100%' }}
                    value={introduction}
                    onChange={(e) => setIntroduction(e.target.value)}
                  />
                </div>
              </div>

              {/* 置頂公告清單（無程式碼表單） */}
              <div className="wa-site-card">
                <div className="wa-site-card-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Megaphone size={16} color="#059669" />
                    <h2 className="wa-site-card-title">官網置頂公告橫幅</h2>
                  </div>
                  <button
                    type="button"
                    className="web-admin-btn web-admin-btn-secondary"
                    onClick={() =>
                      setAnnouncements((prev) => [
                        ...prev,
                        { id: `ann-${Date.now()}`, enabled: true, text: '', link: '/events/list' },
                      ])
                    }
                  >
                    <Plus size={14} />
                    <span>新增公告</span>
                  </button>
                </div>

                {announcements.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>目前尚無置頂公告，點選右上角「新增公告」即可建立。</p>
                ) : (
                  <div style={{ display: 'grid', gap: 10 }}>
                    {announcements.map((item, idx) => (
                      <div
                        key={item.id}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'auto 1fr 220px auto',
                          gap: 10,
                          alignItems: 'center',
                          padding: 10,
                          borderRadius: 8,
                          backgroundColor: '#f8fafc',
                          border: '1px solid #e2e8f0',
                        }}
                      >
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={item.enabled}
                            onChange={(e) =>
                              setAnnouncements((prev) =>
                                prev.map((a, i) => (i === idx ? { ...a, enabled: e.target.checked } : a))
                              )
                            }
                          />
                          <span>顯示</span>
                        </label>
                        <input
                          className="web-admin-input"
                          placeholder="公告顯示文字（例如：114-1 迎新說明會開放報名中）"
                          value={item.text}
                          onChange={(e) =>
                            setAnnouncements((prev) =>
                              prev.map((a, i) => (i === idx ? { ...a, text: e.target.value } : a))
                            )
                          }
                        />
                        <input
                          className="web-admin-input"
                          placeholder="點擊跳轉路徑（如 /events/list）"
                          value={item.link}
                          onChange={(e) =>
                            setAnnouncements((prev) =>
                              prev.map((a, i) => (i === idx ? { ...a, link: e.target.value } : a))
                            )
                          }
                        />
                        <button
                          type="button"
                          className="web-admin-btn web-admin-btn-danger"
                          onClick={() => setAnnouncements((prev) => prev.filter((_, i) => i !== idx))}
                          title="刪除公告"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 聯絡管道、社辦與頁腳資訊 */}
              <div className="wa-site-card">
                <div className="wa-site-card-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <PhoneCall size={16} color="#059669" />
                    <h2 className="wa-site-card-title">聯絡管道、社辦位置與頁腳資訊</h2>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
                  <div>
                    <label className="wa-site-field-label">LINE 官方帳號連結</label>
                    <input className="web-admin-input" style={{ width: '100%' }} value={contactForm.lineLink} onChange={(e) => setContactForm((c) => ({ ...c, lineLink: e.target.value }))} />
                  </div>
                  <div>
                    <label className="wa-site-field-label">Instagram 連結</label>
                    <input className="web-admin-input" style={{ width: '100%' }} value={contactForm.instagramLink} onChange={(e) => setContactForm((c) => ({ ...c, instagramLink: e.target.value }))} />
                  </div>
                  <div>
                    <label className="wa-site-field-label">Facebook 粉絲專頁連結</label>
                    <input className="web-admin-input" style={{ width: '100%' }} value={contactForm.facebookLink} onChange={(e) => setContactForm((c) => ({ ...c, facebookLink: e.target.value }))} />
                  </div>
                  <div>
                    <label className="wa-site-field-label">社團聯絡信箱 (Email)</label>
                    <input className="web-admin-input" style={{ width: '100%' }} value={contactForm.email} onChange={(e) => setContactForm((c) => ({ ...c, email: e.target.value }))} />
                  </div>
                  <div>
                    <label className="wa-site-field-label">社辦地址</label>
                    <input className="web-admin-input" style={{ width: '100%' }} value={contactForm.basecampLocation} onChange={(e) => setContactForm((c) => ({ ...c, basecampLocation: e.target.value }))} />
                  </div>
                  <div>
                    <label className="wa-site-field-label">社辦樓層與室別</label>
                    <input className="web-admin-input" style={{ width: '100%' }} value={contactForm.basecampDetail} onChange={(e) => setContactForm((c) => ({ ...c, basecampDetail: e.target.value }))} />
                  </div>
                  <div>
                    <label className="wa-site-field-label">Google 地圖導航連結</label>
                    <input className="web-admin-input" style={{ width: '100%' }} value={contactForm.basecampMapsLink} onChange={(e) => setContactForm((c) => ({ ...c, basecampMapsLink: e.target.value }))} />
                  </div>
                  <div>
                    <label className="wa-site-field-label">頁腳標語</label>
                    <input className="web-admin-input" style={{ width: '100%' }} value={contactForm.footerSlogan} onChange={(e) => setContactForm((c) => ({ ...c, footerSlogan: e.target.value }))} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'footprints' && (
            <div style={{ display: 'grid', gap: 16 }}>
              <form className="wa-site-card" onSubmit={handleCreateFootprint}>
                <div className="wa-site-card-header">
                  <h2 className="wa-site-card-title">新增社團足跡圖釘</h2>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
                  <input
                    className="web-admin-input"
                    placeholder="山岳名稱（如：玉山主峰）"
                    value={newPin.title}
                    onChange={(e) => setNewPin((p) => ({ ...p, title: e.target.value }))}
                  />
                  <select
                    className="web-admin-select"
                    value={newPin.region}
                    onChange={(e) => setNewPin((p) => ({ ...p, region: e.target.value as 'taiwan' | 'world' }))}
                  >
                    <option value="taiwan">台灣地圖</option>
                    <option value="world">世界地圖</option>
                  </select>
                  <input
                    className="web-admin-input"
                    placeholder="緯度 (如：23.4700)"
                    value={newPin.latitude}
                    onChange={(e) => setNewPin((p) => ({ ...p, latitude: e.target.value }))}
                  />
                  <input
                    className="web-admin-input"
                    placeholder="經度 (如：120.9573)"
                    value={newPin.longitude}
                    onChange={(e) => setNewPin((p) => ({ ...p, longitude: e.target.value }))}
                  />
                  <input
                    className="web-admin-input"
                    placeholder="海拔 m（選填）"
                    value={newPin.elevation_m}
                    onChange={(e) => setNewPin((p) => ({ ...p, elevation_m: e.target.value }))}
                  />
                  <input
                    className="web-admin-input"
                    placeholder="學期（如：114-1）"
                    value={newPin.semester}
                    onChange={(e) => setNewPin((p) => ({ ...p, semester: e.target.value }))}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, marginTop: 12 }}>
                  <input
                    className="web-admin-input"
                    placeholder="隊伍紀錄簡介（選填）"
                    value={newPin.summary}
                    onChange={(e) => setNewPin((p) => ({ ...p, summary: e.target.value }))}
                  />
                  <button type="submit" className="web-admin-btn web-admin-btn-primary" disabled={saving}>
                    <Plus size={15} />
                    <span>新增圖釘</span>
                  </button>
                </div>
              </form>

              <div className="wa-site-card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9' }}>
                  <h2 className="wa-site-card-title">已建立社團足跡圖釘</h2>
                </div>
                {footprints.length === 0 ? (
                  <p style={{ color: '#64748b', margin: 0, padding: 24, fontSize: 14 }}>目前尚無社團足跡圖釘資料。</p>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table className="web-admin-table">
                      <thead>
                        <tr>
                          <th>地點名稱</th>
                          <th>區域</th>
                          <th>學期</th>
                          <th>座標</th>
                          <th style={{ width: 100 }}>操作</th>
                        </tr>
                      </thead>
                      <tbody>
                        {footprints.map((pin) => (
                          <tr key={pin.id}>
                            <td style={{ fontWeight: 600 }}>{pin.title}</td>
                            <td>{pin.region === 'world' ? '世界地圖' : '台灣地圖'}</td>
                            <td>{pin.semester || '-'}</td>
                            <td style={{ fontFamily: 'monospace' }}>
                              {pin.latitude.toFixed(4)}, {pin.longitude.toFixed(4)}
                            </td>
                            <td>
                              <button
                                type="button"
                                className="web-admin-btn web-admin-btn-danger"
                                onClick={() => handleDeleteFootprint(pin.id, pin.title)}
                                disabled={saving}
                              >
                                <Trash2 size={14} />
                                <span>刪除</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'wishes' && (
            <div className="wa-site-card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9' }}>
                <h2 className="wa-site-card-title">全系統路線許願排行</h2>
              </div>
              {wishes.length === 0 ? (
                <p style={{ color: '#64748b', margin: 0, padding: 24, fontSize: 14 }}>目前尚無社員許願紀錄。</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table className="web-admin-table">
                    <thead>
                      <tr>
                        <th style={{ width: 100 }}>覆議票數</th>
                        <th>許願路線</th>
                        <th>提案人</th>
                        <th style={{ width: 160 }}>狀態</th>
                        <th>關聯活動 ID</th>
                      </tr>
                    </thead>
                    <tbody>
                      {wishes.map((w) => (
                        <tr key={w.id}>
                          <td style={{ fontWeight: 700, color: '#059669' }}>{w.votes_count} 票</td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{w.title}</div>
                            {w.description && (
                              <div style={{ fontSize: 12, color: '#64748b' }}>{w.description}</div>
                            )}
                          </td>
                          <td>{w.proposer_name || '-'}</td>
                          <td>
                            <select
                              className="web-admin-select"
                              value={w.status}
                              onChange={(e) =>
                                handleUpdateWishStatus(
                                  w.id,
                                  e.target.value as RouteWishRow['status'],
                                  w.linked_event_id || ''
                                )
                              }
                              disabled={saving}
                            >
                              <option value="open">開放許願</option>
                              <option value="planned">規劃中</option>
                              <option value="completed">已成團</option>
                            </select>
                          </td>
                          <td style={{ fontFamily: 'monospace' }}>{w.linked_event_id || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
