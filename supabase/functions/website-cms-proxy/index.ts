import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { jwtVerify } from 'https://deno.land/x/jose@v4.14.4/index.ts';

const DEFAULT_ALLOWED_ORIGINS = [
  'https://equipments-seven.vercel.app',
  'https://official-line-account.vercel.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

const DEFAULT_WEBSITE_SUPABASE_URL = 'https://bxvizywfcwpjbwcjbqnt.supabase.co';

function isOriginAllowed(origin: string, allowedOrigins: string[]): boolean {
  if (!origin) return false;
  if (allowedOrigins.includes(origin)) return true;
  if (/^https:\/\/[a-zA-Z0-9_-]+\.vercel\.app$/.test(origin)) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  return false;
}

function getCorsHeaders(requestOrigin: string | null): Record<string, string> {
  const envOrigins = (Deno.env.get('ALLOWED_ORIGINS') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const allowedOrigins = envOrigins.length > 0 ? envOrigins : DEFAULT_ALLOWED_ORIGINS;
  const origin = requestOrigin || '';
  const matchedOrigin = isOriginAllowed(origin, allowedOrigins)
    ? origin
    : allowedOrigins[0] || 'null';
  return {
    'Access-Control-Allow-Origin': matchedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  corsHeaders: Record<string, string>
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

// 簡易記憶體速率限制 (Rate Limiting: 60 秒內最多 60 次請求)
const ipRateLimitMap = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = ipRateLimitMap.get(ip);
  if (!record || now > record.resetAt) {
    ipRateLimitMap.set(ip, { count: 1, resetAt: now + 60000 });
    return true;
  }
  if (record.count >= 60) {
    return false;
  }
  record.count += 1;
  return true;
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

interface SupabaseErrLike {
  message?: string;
  code?: string;
  details?: string;
}

function formatErrorPayload(err: unknown): { error: string; code?: string; details?: string } {
  if (err && typeof err === 'object') {
    const e = err as SupabaseErrLike;
    return {
      error: e.message || String(err),
      ...(e.code ? { code: e.code } : {}),
      ...(e.details ? { details: e.details } : {}),
    };
  }
  return { error: String(err) };
}

Deno.serve(async (req: Request) => {
  const corsHeaders = getCorsHeaders(req.headers.get('origin'));

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const clientIp =
    req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    req.headers.get('cf-connecting-ip') ||
    'unknown';

  if (!checkRateLimit(clientIp)) {
    return jsonResponse({ error: 'Too many requests. Please try again later.' }, 429, corsHeaders);
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);
  }

  try {
    const authHeader = req.headers.get('authorization') || req.headers.get('Authorization') || '';
    const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
    const token = bearerMatch?.[1]?.trim();

    if (!token) {
      return jsonResponse(
        { error: '未提供幹部授權憑證 (Authorization Bearer token missing)' },
        401,
        corsHeaders
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const supabaseJwtSecret =
      Deno.env.get('JWT_SECRET') ||
      Deno.env.get('CUSTOM_JWT_SECRET') ||
      Deno.env.get('SUPABASE_JWT_SECRET');

    if (!supabaseUrl || !supabaseServiceKey || !supabaseJwtSecret) {
      return jsonResponse(
        {
          error:
            'Server configuration error: missing required environment variables (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, JWT_SECRET)',
        },
        500,
        corsHeaders
      );
    }

    let actorUserId = '';
    let claimIsOfficer = false;
    try {
      const secretKey = new TextEncoder().encode(supabaseJwtSecret);
      const { payload } = await jwtVerify(token, secretKey, { algorithms: ['HS256'] });
      actorUserId = typeof payload.sub === 'string' ? payload.sub.trim() : '';
      claimIsOfficer = payload.is_officer === true;
    } catch (jwtErr) {
      return jsonResponse(
        { error: `幹部 JWT 驗證失敗或已過期: ${jwtErr instanceof Error ? jwtErr.message : String(jwtErr)}` },
        401,
        corsHeaders
      );
    }

    if (!actorUserId || !claimIsOfficer) {
      return jsonResponse({ error: '此操作僅限社團幹部執行' }, 403, corsHeaders);
    }

    // 雙重查驗 OfficialLINEAccount 資料庫確認幹部資格仍有效
    const clubSupabase = createClient(supabaseUrl, supabaseServiceKey);
    const [memberRes, officerRes] = await Promise.all([
      clubSupabase
        .from('members')
        .select('is_officer')
        .eq('line_user_id', actorUserId)
        .maybeSingle(),
      clubSupabase
        .from('officers')
        .select('role')
        .eq('line_user_id', actorUserId)
        .maybeSingle(),
    ]);

    if (memberRes.error) {
      return jsonResponse(formatErrorPayload(memberRes.error), 500, corsHeaders);
    }
    if (officerRes.error) {
      return jsonResponse(formatErrorPayload(officerRes.error), 500, corsHeaders);
    }

    const isLiveOfficer = Boolean(memberRes.data?.is_officer || officerRes.data);
    if (!isLiveOfficer) {
      return jsonResponse({ error: '幹部權限已失效或未在名單內' }, 403, corsHeaders);
    }

    const body = await req.json().catch(() => null);
    if (!isPlainObject(body) || typeof body.action !== 'string') {
      return jsonResponse({ error: '請求格式錯誤：缺少 action 欄位' }, 400, corsHeaders);
    }

    const action = body.action.trim();
    const payload = isPlainObject(body.payload) ? body.payload : {};

    if (action === 'verify_officer') {
      if (typeof payload.audit_action === 'string' && payload.audit_action.trim()) {
        try {
          await clubSupabase.from('audit_logs').insert({
            actor_user_id: actorUserId,
            action: payload.audit_action.trim(),
            resource_type: typeof payload.resource_type === 'string' ? payload.resource_type : 'website',
            resource_id: typeof payload.resource_id === 'string' ? payload.resource_id : null,
            ip_address: clientIp,
            metadata: isPlainObject(payload.metadata) ? payload.metadata : {},
          });
        } catch (auditErr) {
          console.warn('[website-cms-proxy] 寫入驗證稽核日誌警告:', auditErr);
        }
      }

      return jsonResponse(
        { ok: true, data: { userId: actorUserId, isOfficer: true } },
        200,
        corsHeaders
      );
    }

    const websiteUrl = (Deno.env.get('WEBSITE_SUPABASE_URL') || DEFAULT_WEBSITE_SUPABASE_URL).trim();
    const websiteServiceKey = Deno.env.get('WEBSITE_SUPABASE_SERVICE_ROLE_KEY')?.trim();

    if (!websiteServiceKey) {
      return jsonResponse(
        {
          error:
            '官網寫入通道設定缺失：請於 OfficialLINEAccount Supabase Edge Function Secrets 設定 WEBSITE_SUPABASE_SERVICE_ROLE_KEY（對應 bxvizywfcwpjbwcjbqnt.supabase.co 的 service_role 金鑰）。',
        },
        500,
        corsHeaders
      );
    }

    const websiteSupabase = createClient(websiteUrl, websiteServiceKey);

    const nowIso = new Date().toISOString();

    let resultData: unknown = null;
    let auditAction = '';
    let auditResourceType = '';
    let auditResourceId: string | null = null;
    let auditMetadata: Record<string, unknown> = {};

    switch (action) {
      case 'save_page_draft': {
        const slug = typeof payload.slug === 'string' ? payload.slug.trim() : '';
        if (!slug || !isPlainObject(payload.draft_data)) {
          return jsonResponse({ error: 'save_page_draft 參數錯誤：缺少 slug 或 draft_data' }, 400, corsHeaders);
        }

        const { data, error } = await websiteSupabase
          .from('website_pages')
          .update({
            draft_data: payload.draft_data,
            updated_by: actorUserId,
            updated_at: nowIso,
          })
          .eq('slug', slug)
          .select('slug, updated_at')
          .maybeSingle();

        if (error) return jsonResponse(formatErrorPayload(error), 400, corsHeaders);
        if (!data) {
          return jsonResponse({ error: `找不到官網頁面「${slug}」，無法儲存草稿` }, 404, corsHeaders);
        }

        resultData = data;
        auditAction = 'SAVE_WEBSITE_DRAFT';
        auditResourceType = 'website_page';
        auditResourceId = slug;
        break;
      }

      case 'publish_page': {
        const slug = typeof payload.slug === 'string' ? payload.slug.trim() : '';
        if (!slug || !isPlainObject(payload.data)) {
          return jsonResponse({ error: 'publish_page 參數錯誤：缺少 slug 或 data' }, 400, corsHeaders);
        }

        const { data, error } = await websiteSupabase
          .from('website_pages')
          .update({
            draft_data: payload.data,
            published_data: payload.data,
            is_published: true,
            updated_by: actorUserId,
            updated_at: nowIso,
          })
          .eq('slug', slug)
          .select('slug, updated_at, is_published')
          .maybeSingle();

        if (error) return jsonResponse(formatErrorPayload(error), 400, corsHeaders);
        if (!data) {
          return jsonResponse({ error: `找不到官網頁面「${slug}」，無法發布` }, 404, corsHeaders);
        }

        resultData = data;
        auditAction = 'PUBLISH_WEBSITE_PAGE';
        auditResourceType = 'website_page';
        auditResourceId = slug;
        break;
      }

      case 'save_cms_config': {
        if (!isPlainObject(payload.global_config) || !isPlainObject(payload.contact_info)) {
          return jsonResponse(
            { error: 'save_cms_config 參數錯誤：缺少 global_config 或 contact_info' },
            400,
            corsHeaders
          );
        }

        const g = payload.global_config;
        const globalUpsert = {
          id: 'global_config',
          site_name: typeof g.site_name === 'string' ? g.site_name : '',
          hero_subtext: typeof g.hero_subtext === 'string' ? g.hero_subtext : '',
          introduction: typeof g.introduction === 'string' ? g.introduction : '',
          slogan: typeof g.slogan === 'string' ? g.slogan : '',
          slogan_label: typeof g.slogan_label === 'string' ? g.slogan_label : '',
          announcements: Array.isArray(g.announcements) ? g.announcements : [],
          updated_at: nowIso,
        };

        const contactUpsert = {
          id: 'contact_info',
          content: payload.contact_info,
          updated_at: nowIso,
        };

        const [globalRes, contactRes] = await Promise.all([
          websiteSupabase.from('cms_config').upsert(globalUpsert).select('id, updated_at').single(),
          websiteSupabase.from('cms_config').upsert(contactUpsert).select('id, updated_at').single(),
        ]);

        if (globalRes.error) return jsonResponse(formatErrorPayload(globalRes.error), 400, corsHeaders);
        if (contactRes.error) return jsonResponse(formatErrorPayload(contactRes.error), 400, corsHeaders);

        resultData = { global_config: globalRes.data, contact_info: contactRes.data };
        auditAction = 'UPDATE_WEBSITE_CMS_CONFIG';
        auditResourceType = 'cms_config';
        auditResourceId = 'global_config';
        break;
      }

      case 'create_club_footprint': {
        const title = typeof payload.title === 'string' ? payload.title.trim() : '';
        const region = payload.region === 'taiwan' || payload.region === 'world' ? payload.region : null;
        const latitude = Number(payload.latitude);
        const longitude = Number(payload.longitude);

        if (!title || !region || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
          return jsonResponse(
            { error: 'create_club_footprint 參數錯誤：請提供有效標題、區域與經緯度' },
            400,
            corsHeaders
          );
        }

        const elevationVal =
          payload.elevation_m === null || payload.elevation_m === undefined || payload.elevation_m === ''
            ? null
            : Number(payload.elevation_m);

        const { data, error } = await websiteSupabase
          .from('club_footprints')
          .insert({
            title,
            region,
            latitude,
            longitude,
            elevation_m: elevationVal !== null && Number.isFinite(elevationVal) ? elevationVal : null,
            semester: typeof payload.semester === 'string' && payload.semester.trim() ? payload.semester.trim() : null,
            summary: typeof payload.summary === 'string' && payload.summary.trim() ? payload.summary.trim() : null,
            cover_image_url:
              typeof payload.cover_image_url === 'string' && payload.cover_image_url.trim()
                ? payload.cover_image_url.trim()
                : null,
          })
          .select('*')
          .single();

        if (error) return jsonResponse(formatErrorPayload(error), 400, corsHeaders);

        resultData = data;
        auditAction = 'CREATE_CLUB_FOOTPRINT';
        auditResourceType = 'club_footprint';
        auditResourceId = String(data.id);
        auditMetadata = { title, region };
        break;
      }

      case 'delete_club_footprint': {
        const id = typeof payload.id === 'string' ? payload.id.trim() : '';
        if (!id) {
          return jsonResponse({ error: 'delete_club_footprint 參數錯誤：缺少 id' }, 400, corsHeaders);
        }

        const { data, error } = await websiteSupabase
          .from('club_footprints')
          .delete()
          .eq('id', id)
          .select('id')
          .maybeSingle();

        if (error) return jsonResponse(formatErrorPayload(error), 400, corsHeaders);
        if (!data) {
          return jsonResponse({ error: `找不到足跡紀錄 (${id})，無法刪除` }, 404, corsHeaders);
        }

        resultData = data;
        auditAction = 'DELETE_CLUB_FOOTPRINT';
        auditResourceType = 'club_footprint';
        auditResourceId = id;
        break;
      }

      case 'update_route_wish': {
        const id = typeof payload.id === 'string' ? payload.id.trim() : '';
        const status =
          payload.status === 'open' || payload.status === 'planned' || payload.status === 'completed'
            ? payload.status
            : null;

        if (!id || !status) {
          return jsonResponse({ error: 'update_route_wish 參數錯誤：缺少 id 或無效狀態值' }, 400, corsHeaders);
        }

        const linkedEventId =
          typeof payload.linked_event_id === 'string' && payload.linked_event_id.trim()
            ? payload.linked_event_id.trim()
            : null;

        const { data, error } = await websiteSupabase
          .from('route_wishes')
          .update({
            status,
            linked_event_id: linkedEventId,
          })
          .eq('id', id)
          .select('id, status, linked_event_id')
          .maybeSingle();

        if (error) return jsonResponse(formatErrorPayload(error), 400, corsHeaders);
        if (!data) {
          return jsonResponse({ error: `找不到許願路線 (${id})，無法更新狀態` }, 404, corsHeaders);
        }

        resultData = data;
        auditAction = 'UPDATE_ROUTE_WISH';
        auditResourceType = 'route_wish';
        auditResourceId = id;
        auditMetadata = { status, linkedEventId };
        break;
      }

      default:
        return jsonResponse({ error: `不支援的操作類型: ${action}` }, 400, corsHeaders);
    }

    try {
      await clubSupabase.from('audit_logs').insert({
        actor_user_id: actorUserId,
        action: auditAction,
        resource_type: auditResourceType,
        resource_id: auditResourceId,
        ip_address: clientIp,
        metadata: auditMetadata,
      });
    } catch (auditErr) {
      console.warn('[website-cms-proxy] 寫入稽核日誌警告:', auditErr);
    }

    return jsonResponse({ ok: true, data: resultData }, 200, corsHeaders);
  } catch (err) {
    console.error('[website-cms-proxy] exception:', err);
    return jsonResponse(formatErrorPayload(err), 500, corsHeaders);
  }
});
