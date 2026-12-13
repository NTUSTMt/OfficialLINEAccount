import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const DEFAULT_WEBSITE_SUPABASE_URL = 'https://bxvizywfcwpjbwcjbqnt.supabase.co';

export type WebsiteCmsProxyAction =
  | 'save_page_draft'
  | 'publish_page'
  | 'save_cms_config'
  | 'create_club_footprint'
  | 'delete_club_footprint'
  | 'update_route_wish';

export const getWebsiteSupabaseUrl = (): string => {
  return import.meta.env.VITE_WEBSITE_SUPABASE_URL || DEFAULT_WEBSITE_SUPABASE_URL;
};

export const createWebsiteSupabaseClient = (): SupabaseClient => {
  const url = getWebsiteSupabaseUrl();
  const anonKey = import.meta.env.VITE_WEBSITE_SUPABASE_ANON_KEY;

  if (!anonKey) {
    throw new Error(
      '缺少官網 Supabase 環境變數 VITE_WEBSITE_SUPABASE_ANON_KEY，請於 .env 設定 bxvizywfcwpjbwcjbqnt.supabase.co 之公開金鑰。'
    );
  }

  return createClient(url, anonKey);
};

export const invokeWebsiteCmsProxy = async <T = unknown>(
  jwt: string,
  action: WebsiteCmsProxyAction,
  payload: Record<string, unknown>
): Promise<T> => {
  const websiteUrl = getWebsiteSupabaseUrl().replace(/\/$/, '');
  const websiteAnonKey = import.meta.env.VITE_WEBSITE_SUPABASE_ANON_KEY || '';

  if (!websiteUrl) {
    throw new Error('[系統配置錯誤]: 缺少 VITE_WEBSITE_SUPABASE_URL，無法呼叫 website-cms-writer Edge Function');
  }
  if (!jwt) {
    throw new Error('[權限錯誤]: 缺少幹部 Session JWT，請重新登入幹部後台');
  }

  const res = await fetch(`${websiteUrl}/functions/v1/website-cms-writer`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${jwt}`,
      apikey: websiteAnonKey,
    },
    body: JSON.stringify({ action, payload }),
  });

  const rawText = await res.text();
  let parsed: { ok?: boolean; data?: T; error?: string; code?: string; details?: string } | null = null;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    // 保留原始文字輸出以供診斷
  }

  if (!res.ok) {
    const msg = parsed?.error || rawText || `HTTP ${res.status}`;
    const codeSuffix = parsed?.code ? ` (代碼: ${parsed.code})` : '';
    const detailSuffix = parsed?.details ? ` - ${parsed.details}` : '';
    throw new Error(`HTTP ${res.status} - ${msg}${codeSuffix}${detailSuffix}`);
  }

  return (parsed?.data ?? null) as T;
};
