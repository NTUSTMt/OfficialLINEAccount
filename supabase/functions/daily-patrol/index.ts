import { getSupabaseAdminClient } from "../_shared/supabaseClient.ts";
import { formatTaipeiDate } from "../_shared/dateUtils.ts";
import { sendAdminEmail } from "../_shared/pushAdminMessage.ts";
import { enqueueAdminDigest } from "../_shared/digestQueue.ts";

export async function runDailyPatrol(): Promise<{
  status: string;
  date: string;
  closedEventsCount: number;
  expiredMembersCount: number;
  overdueLoansCount: number;
  message?: string;
}> {
  const client = getSupabaseAdminClient();
  const now = new Date();
  const todayStr = formatTaipeiDate(now, "YYYY-MM-DD");
  const nowIso = now.toISOString();

  const closedEvents: string[] = [];
  const expiredMembers: string[] = [];
  const overdueLoans: string[] = [];

  // 1. 活動結束巡檢：活動結束超過一週 (7 天) 且狀態為「開放」者，自動切換為「關閉」
  // 若活動尚未結束一週（以 end_date || start_date 判定），則保留不設為關閉。
  try {
    const { data: openEvents, error: evErr } = await client
      .from("events")
      .select("id,title,deadline,status,start_date,end_date")
      .eq("status", "開放");

    if (!evErr && openEvents && openEvents.length > 0) {
      for (const evt of openEvents) {
        const targetEndDateStr = evt.end_date || evt.start_date;
        if (!targetEndDateStr) continue;

        const endD = new Date(targetEndDateStr);
        if (isNaN(endD.getTime())) continue;

        // 若結束超過 7 天 (7 * 86400000 毫秒)
        if (now.getTime() - endD.getTime() > 7 * 86400000) {
          const { error: patchErr } = await client
            .from("events")
            .update({ status: "關閉", updated_at: new Date().toISOString() })
            .eq("id", evt.id);

          if (!patchErr) {
            closedEvents.push(`• ${evt.title || evt.id} (結束日: ${targetEndDateStr})`);
          }
        }
      }
    }
  } catch (errEv) {
    console.warn("巡檢活動結束狀態異常:", errEv);
  }

  // 2. 社員社籍期滿巡檢：到期日小於今日者，轉為未繳費
  try {
    const { data: expMems, error: memErr } = await client
      .from("members")
      .select("line_user_id,name,membership_expires_at")
      .eq("payment_status", "已繳費 Paid")
      .lt("membership_expires_at", todayStr);

    if (!memErr && expMems && expMems.length > 0) {
      for (const mem of expMems) {
        const { error: patchMemErr } = await client
          .from("members")
          .update({
            payment_status: "未繳費 Unpaid",
            is_official_member: false,
            updated_at: new Date().toISOString(),
          })
          .eq("line_user_id", mem.line_user_id);

        if (!patchMemErr) {
          expiredMembers.push(`• ${mem.name || "社員"} (到期日: ${mem.membership_expires_at})`);
        }
      }
    }
  } catch (errMem) {
    console.warn("巡檢社員社籍異常:", errMem);
  }

  // 3. 裝備逾期巡檢：狀態為「使用中 Using」「租借中 Borrowed」或「待領取 To Be Collected」且歸還日小於今日
  try {
    const { data: ovLoans, error: loanErr } = await client
      .from("loans")
      .select("id,name,line_user_id,end_date,status")
      .in("status", ["使用中 Using", "租借中 Borrowed", "待領取 To Be Collected", "待領取"])
      .lt("end_date", todayStr);

    if (!loanErr && ovLoans && ovLoans.length > 0) {
      for (const ln of ovLoans) {
        let phone = "無";
        if (ln.line_user_id) {
          const { data: m } = await client
            .from("members")
            .select("phone")
            .eq("line_user_id", ln.line_user_id)
            .maybeSingle();
          if (m && m.phone) {
            phone = m.phone;
          }
        }
        overdueLoans.push(
          `• 單號 ${ln.id}：${ln.name || "借用人"} (應還日期: ${ln.end_date}，電話: ${phone})`
        );
      }
    }
  } catch (errLn) {
    console.warn("巡檢逾期裝備異常:", errLn);
  }

  // 4. 彙整報告並推播給幹部 (僅在有項目異動或逾期時才發信，杜絕洗版)
  const noticeSections: string[] = [];
  if (closedEvents.length > 0) {
    noticeSections.push(
      "【活動結束超過一週自動關閉】\n" +
        `系統已自動將下列 ${closedEvents.length} 場結束超過一週之活動狀態切換為「關閉」：\n\n` +
        closedEvents.join("\n") +
        "\n\n社員將無法再進行報名，幹部可於管理中心進行後續名冊審核。"
    );
  }
  if (expiredMembers.length > 0) {
    noticeSections.push(
      "【社籍到期自動轉未繳費】\n" +
        `系統巡檢偵測到下列 ${expiredMembers.length} 位社員之社籍已逾期，已將繳費狀態自動重置為「未繳費 Unpaid」：\n\n` +
        expiredMembers.join("\n") +
        "\n\n社員若欲續約登入繳費系統即可繳納新學期社費。"
    );
  }
  if (overdueLoans.length > 0) {
    noticeSections.push(
      "【裝備逾期未歸還催收提醒】\n" +
        `系統偵測到下列 ${overdueLoans.length} 筆裝備租借單已逾預計歸還日：\n\n` +
        overdueLoans.join("\n") +
        "\n\n請幹部主動與借用人聯繫確認歸還或續借狀況。"
    );
  }

  if (noticeSections.length > 0) {
    const reportSubject = `【台科登山社】系統每週自動巡檢報告 - ${todayStr}`;
    const reportBody =
      "【系統每週自動巡檢報告】\n" +
      "─────────────\n\n" +
      noticeSections.join("\n\n────────────────────\n\n") +
      `\n\n巡檢時間：${formatTaipeiDate(now, "YYYY-MM-DD HH:mm:ss")}`;

    // 1. 即時寄送 Email 備查
    await sendAdminEmail(reportSubject, reportBody);

    // 2. 封裝巡檢卡片並加入每兩天彙整佇列 (0 即時額度消耗)
    const patrolBubble = {
      type: "bubble",
      size: "kilo",
      header: {
        type: "box",
        layout: "vertical",
        backgroundColor: "#475569",
        paddingTop: "14px",
        paddingBottom: "14px",
        paddingStart: "16px",
        paddingEnd: "16px",
        contents: [
          {
            type: "text",
            text: "【系統自動巡檢報告】",
            color: "#FFFFFF",
            weight: "bold",
            size: "sm",
          },
        ],
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        paddingAll: "16px",
        contents: [
          {
            type: "box",
            layout: "horizontal",
            contents: [
              { type: "text", text: "巡檢日期", size: "xs", color: "#64748B", flex: 3 },
              { type: "text", text: todayStr, size: "xs", color: "#0F172A", weight: "bold", flex: 7 },
            ],
          },
          {
            type: "box",
            layout: "horizontal",
            contents: [
              { type: "text", text: "關閉活動", size: "xs", color: "#64748B", flex: 3 },
              { type: "text", text: `${closedEvents.length} 場`, size: "xs", color: "#0F172A", flex: 7 },
            ],
          },
          {
            type: "box",
            layout: "horizontal",
            contents: [
              { type: "text", text: "到期社員", size: "xs", color: "#64748B", flex: 3 },
              { type: "text", text: `${expiredMembers.length} 人`, size: "xs", color: "#0F172A", flex: 7 },
            ],
          },
          {
            type: "box",
            layout: "horizontal",
            contents: [
              { type: "text", text: "逾期借用", size: "xs", color: "#64748B", flex: 3 },
              { type: "text", text: `${overdueLoans.length} 筆`, size: "xs", color: "#DC2626", weight: "bold", flex: 7 },
            ],
          },
          { type: "separator", margin: "md" },
          {
            type: "text",
            text: "系統已自動處理逾期社籍重置與活動關閉，詳細清單已同步發送 Email 備查。",
            size: "xxs",
            color: "#64748B",
            wrap: true,
          },
        ],
      },
    };

    await enqueueAdminDigest({
      category: "patrol_report",
      title: reportSubject,
      summary: `自動巡檢：關閉活動 ${closedEvents.length}，到期社員 ${expiredMembers.length}，逾期裝備 ${overdueLoans.length}`,
      bubble: patrolBubble,
    });
  }

  return {
    status: "success",
    date: todayStr,
    closedEventsCount: closedEvents.length,
    expiredMembersCount: expiredMembers.length,
    overdueLoansCount: overdueLoans.length,
  };
}

function isAuthorizedPatrolRequest(req: Request): boolean {
  const serviceRoleKey = (Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "").trim();
  if (!serviceRoleKey) return false;
  const authHeader = req.headers.get("authorization") || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return false;
  const token = match[1].trim();
  if (token.length !== serviceRoleKey.length) return false;
  let diff = 0;
  for (let i = 0; i < token.length; i++) {
    diff |= token.charCodeAt(i) ^ serviceRoleKey.charCodeAt(i);
  }
  return diff === 0;
}

Deno.serve(async (req: Request) => {
  // 支援 GET (pg_cron / HTTP Ping) 與 POST
  if (req.method !== "GET" && req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  if (!isAuthorizedPatrolRequest(req)) {
    return new Response(
      JSON.stringify({ status: "error", message: "Unauthorized" }),
      { status: 401, headers: { "Content-Type": "application/json" } }
    );
  }

  try {
    const result = await runDailyPatrol();
    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err: unknown) {
    const errString = err instanceof Error ? err.message : String(err);
    return new Response(
      JSON.stringify({ status: "error", message: errString }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});
