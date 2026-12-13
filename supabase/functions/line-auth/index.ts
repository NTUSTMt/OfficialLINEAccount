import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SignJWT } from 'https://deno.land/x/jose@v4.14.4/index.ts';

const DEFAULT_ALLOWED_ORIGINS = [
  'https://equipments-seven.vercel.app',
  'https://official-line-account.vercel.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

function isOriginAllowed(origin: string, allowedOrigins: string[]): boolean {
  if (!origin) return false;
  if (allowedOrigins.includes(origin)) return true;
  if (/^https:\/\/[a-zA-Z0-9_-]+\.vercel\.app$/.test(origin)) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  return false;
}

function buildCorsHeaders(origin: string): Record<string, string> {
  const envOrigins = (Deno.env.get('ALLOWED_ORIGINS') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const allowedOrigins = envOrigins.length > 0 ? envOrigins : DEFAULT_ALLOWED_ORIGINS;
  const matchedOrigin = isOriginAllowed(origin, allowedOrigins) ? origin : (allowedOrigins[0] || 'null');
  return {
    'Access-Control-Allow-Origin': matchedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };
}

// 簡易記憶體速率限制 (Rate Limiting: 60 秒內最多 30 次請求)
const ipRateLimitMap = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = ipRateLimitMap.get(ip);
  if (!record || now > record.resetAt) {
    ipRateLimitMap.set(ip, { count: 1, resetAt: now + 60000 });
    return true;
  }
  if (record.count >= 30) {
    return false;
  }
  record.count += 1;
  return true;
}

Deno.serve(async (req: Request) => {
  const reqOrigin = req.headers.get('origin') || '';
  const getCorsHeaders = () => buildCorsHeaders(reqOrigin);

  // 處理 CORS preflight OPTIONS 請求
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders() });
  }

  const clientIp =
    req.headers.get('cf-connecting-ip')?.trim() ||
    req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    'unknown';

  if (!checkRateLimit(clientIp)) {
    return new Response(JSON.stringify({ error: 'Too many requests. Please try again later.' }), {
      status: 429,
      headers: { ...getCorsHeaders(), 'Content-Type': 'application/json' },
    });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...getCorsHeaders(), 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await req.json();
    const code = body.code;
    const redirectUri = body.redirectUri;
    const idToken = body.idToken || body.id_token;
    const accessToken = body.accessToken || body.access_token;

    if (!idToken && !accessToken && (!code || !redirectUri)) {
      return new Response(JSON.stringify({ error: 'Missing code/redirectUri, idToken, or accessToken parameter' }), {
        status: 400,
        headers: { ...getCorsHeaders(), 'Content-Type': 'application/json' },
      });
    }

    const allowedChannelIds = [
      Deno.env.get('LINE_CHANNEL_ID'),
      Deno.env.get('LIFF_CHANNEL_ID'),
    ].map((v) => String(v || '').trim()).filter(Boolean);
    const requestedClientId = body.clientId ? String(body.clientId).trim() : '';
    const channelId = requestedClientId && allowedChannelIds.includes(requestedClientId)
      ? requestedClientId
      : allowedChannelIds[0] || '';
    if (requestedClientId && allowedChannelIds.length > 0 && !allowedChannelIds.includes(requestedClientId)) {
      return new Response(
        JSON.stringify({ error: 'Invalid LINE clientId' }),
        {
          status: 403,
          headers: { ...getCorsHeaders(), 'Content-Type': 'application/json' },
        }
      );
    }
    if (!channelId) {
      return new Response(
        JSON.stringify({ error: 'Server configuration error: missing LINE_CHANNEL_ID or LIFF_CHANNEL_ID env var' }),
        {
          status: 500,
          headers: { ...getCorsHeaders(), 'Content-Type': 'application/json' },
        }
      );
    }
    const channelSecret = Deno.env.get('LINE_CHANNEL_SECRET');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const supabaseJwtSecret =
      Deno.env.get('JWT_SECRET') ||
      Deno.env.get('CUSTOM_JWT_SECRET') ||
      Deno.env.get('SUPABASE_JWT_SECRET');

    if (!supabaseUrl || !supabaseServiceKey || !supabaseJwtSecret) {
      return new Response(
        JSON.stringify({
          error: 'Server configuration error: missing required environment variables (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, JWT_SECRET)',
        }),
        {
          status: 500,
          headers: { ...getCorsHeaders(), 'Content-Type': 'application/json' },
        }
      );
    }

    let userId = '';
    let displayName = '';
    let pictureUrl = '';

    // 1-A. 若提供 idToken，優先驗證 LINE ID Token
    if (idToken) {
      try {
        const verifyRes = await fetch('https://api.line.me/oauth2/v2.1/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            id_token: idToken,
            client_id: channelId,
          }),
        });

        if (verifyRes.ok) {
          const idTokenData = await verifyRes.json();
          userId = idTokenData.sub;
          displayName = idTokenData.name || '';
          pictureUrl = idTokenData.picture || '';
        } else {
          const errText = await verifyRes.text();
          console.warn(`[line-auth] ID Token 驗證未通過 (${verifyRes.status}):`, errText);
        }
      } catch (tokenErr: any) {
        console.warn('[line-auth] ID Token 驗證連線例外:', tokenErr?.message || tokenErr);
      }
    }

    // 1-B. 若 ID Token 未通過或未提供，但有 accessToken，以 LINE 官方 Profile API 驗證身分
    if (!userId && accessToken) {
      try {
        const profileRes = await fetch('https://api.line.me/v2/profile', {
          headers: { Authorization: `Bearer ${accessToken}` },
        });

        if (profileRes.ok) {
          const profileData = await profileRes.json();
          userId = profileData.userId;
          displayName = profileData.displayName || '';
          pictureUrl = profileData.pictureUrl || '';
        } else {
          const errText = await profileRes.text();
          console.warn(`[line-auth] Access Token 驗證未通過 (${profileRes.status}):`, errText);
        }
      } catch (profileErr: any) {
        console.warn('[line-auth] Access Token Profile 驗證連線例外:', profileErr?.message || profileErr);
      }
    }

    // 1-C. Web Admin 端：向 LINE OAuth2 Token API 交換 access_token
    if (!userId && code && redirectUri) {
      if (!channelSecret) {
        return new Response(
          JSON.stringify({ error: 'Server configuration error: missing LINE_CHANNEL_SECRET for code flow' }),
          {
            status: 500,
            headers: { ...getCorsHeaders(), 'Content-Type': 'application/json' },
          }
        );
      }

      const tokenRes = await fetch('https://api.line.me/oauth2/v2.1/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: redirectUri,
          client_id: channelId,
          client_secret: channelSecret,
        }),
      });

      if (!tokenRes.ok) {
        const errText = await tokenRes.text();
        return new Response(
          JSON.stringify({ error: `LINE token exchange failed (${tokenRes.status}): ${errText}` }),
          {
            status: 400,
            headers: { ...getCorsHeaders(), 'Content-Type': 'application/json' },
          }
        );
      }

      const tokenData = await tokenRes.json();
      const codeAccessToken = tokenData.access_token;

      // 向 LINE Profile API 取得使用者資料 (userId, displayName, pictureUrl)
      const profileRes = await fetch('https://api.line.me/v2/profile', {
        headers: { Authorization: `Bearer ${codeAccessToken}` },
      });

      if (!profileRes.ok) {
        const errText = await profileRes.text();
        return new Response(
          JSON.stringify({ error: `LINE profile query failed (${profileRes.status}): ${errText}` }),
          {
            status: 400,
            headers: { ...getCorsHeaders(), 'Content-Type': 'application/json' },
          }
        );
      }

      const profileData = await profileRes.json();
      userId = profileData.userId;
      displayName = profileData.displayName || '';
      pictureUrl = profileData.pictureUrl || '';
    }

    if (!userId) {
      return new Response(
        JSON.stringify({ error: 'LINE 身分驗證失敗：無法解析有效的 LINE 使用者身分憑證，請確認已登入或重新整理' }),
        {
          status: 401,
          headers: { ...getCorsHeaders(), 'Content-Type': 'application/json' },
        }
      );
    }

    // 3. 連線 Supabase 雙軌查驗幹部身分 (members 表與 officers 表)
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { data: memberData, error: memberErr } = await supabase
      .from('members')
      .select('is_officer, officer_role, name')
      .eq('line_user_id', userId)
      .maybeSingle();

    if (memberErr) {
      console.error('[line-auth] query members error:', memberErr.message);
    }

    const { data: officerData, error: officerErr } = await supabase
      .from('officers')
      .select('role, title, name')
      .eq('line_user_id', userId)
      .maybeSingle();

    if (officerErr) {
      console.error('[line-auth] query officers error:', officerErr.message);
    }

    const isOfficer = Boolean(
      (memberData && memberData.is_officer) ||
      officerData
    );

    const officerRole = (officerData as any)?.title || officerData?.role || memberData?.officer_role || null;

    // 4. 簽發 Supabase Custom JWT (效期 8 小時)
    const jwtSecretEncoded = new TextEncoder().encode(supabaseJwtSecret);
    const jwt = await new SignJWT({
      sub: userId,
      role: 'authenticated',
      is_officer: isOfficer,
      officer_role: officerRole,
      display_name: displayName,
      aud: 'authenticated',
    })
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
      .setIssuedAt()
      .setExpirationTime('8h')
      .sign(jwtSecretEncoded);

    // 5. 記錄登入稽核日誌 (audit_logs)
    const clientIp =
      req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
      req.headers.get('cf-connecting-ip') ||
      'unknown';

    try {
      await supabase.from('audit_logs').insert({
        actor_user_id: userId,
        action: 'LOGIN',
        resource_type: 'session',
        ip_address: clientIp,
        metadata: {
          displayName,
          isOfficer,
          officerRole,
          platform: 'web',
          userAgent: req.headers.get('user-agent') || 'unknown',
        },
      });

      // 6. 異常登入偵測：同一帳號 30 分鐘內出現不同 IP 登入紀錄
      const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString();
      const { data: recentLogins } = await supabase
        .from('audit_logs')
        .select('ip_address')
        .eq('actor_user_id', userId)
        .eq('action', 'LOGIN')
        .gte('created_at', thirtyMinutesAgo)
        .neq('ip_address', clientIp);

      const distinctOtherIps = new Set((recentLogins || []).map((l: any) => l.ip_address));

      if (distinctOtherIps.size >= 2) {
        // 累積滿 3 個相異 IP (本次 + 過去 30 分鐘 2 個以上不同 IP) 觸發安全警報
        await supabase.from('audit_logs').insert({
          actor_user_id: userId,
          action: 'SECURITY_ALERT',
          resource_type: 'session',
          ip_address: clientIp,
          metadata: {
            reason: 'multiple_ip_login',
            targetEmail: 'ntustmountain@gmail.com',
            distinctIpCount: distinctOtherIps.size + 1,
            otherIps: Array.from(distinctOtherIps),
          },
        });
      }
    } catch (auditErr: any) {
      console.warn('[line-auth] audit log insertion warning:', auditErr.message);
    }

    return new Response(
      JSON.stringify({
        jwt,
        userId,
        displayName,
        pictureUrl,
        isOfficer,
        officerRole,
      }),
      {
        status: 200,
        headers: { ...getCorsHeaders(), 'Content-Type': 'application/json' },
      }
    );
  } catch (err: any) {
    console.error('[line-auth] exception:', err);
    return new Response(
      JSON.stringify({ error: `Server exception: ${err.message || String(err)}` }),
      {
        status: 500,
        headers: { ...getCorsHeaders(), 'Content-Type': 'application/json' },
      }
    );
  }
});
