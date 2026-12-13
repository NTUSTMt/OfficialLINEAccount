// ==============================================================================
// 🏔️ 台科登山社社團系統：活動專屬報名試算表 綁定腳本 (Event Sheet Bound Script)
// 說明：貼入活動專屬試算表的 Apps Script 中，即可自動獲得頂部自訂選單、側邊欄差異比對與一鍵推播錄取通知功能
// 支援 22 個標準欄位完整對齊，Supabase 參數由 Script Properties 安全讀取
// ==============================================================================

/**
 * 集中式後端模式：活動試算表不再保存 SUPABASE_SERVICE_ROLE_KEY 或 LINE Bot Token
 * 建表時由 gas_worker.js 自動於 _CONFIG 寫入 EVENT_ID、SUPABASE_URL 與單場專屬 SHEET_SYNC_TOKEN
 */
function getEventInfo() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var cfgSheet = ss ? ss.getSheetByName("_CONFIG") : null;
  var props = PropertiesService.getScriptProperties();
  var eventId = "";
  var eventName = "";
  var supabaseUrl = props.getProperty("SUPABASE_URL") || "";
  var sheetToken = props.getProperty("SHEET_SYNC_TOKEN") || "";

  if (cfgSheet) {
    var data = cfgSheet.getDataRange().getValues();
    for (var i = 0; i < data.length; i++) {
      var k = String(data[i][0]).trim();
      var v = String(data[i][1]).trim();
      if (k === "EVENT_ID") eventId = v;
      if (k === "EVENT_NAME") eventName = v;
      if ((k === "SUPABASE_URL" || k === "SUPABASE_UR") && !supabaseUrl) supabaseUrl = v;
      if (k === "SHEET_SYNC_TOKEN" && !sheetToken) sheetToken = v;
    }
  }

  return {
    eventId: eventId,
    eventName: eventName || eventId,
    supabaseUrl: supabaseUrl.replace(/\/+$/, ""),
    sheetToken: sheetToken
  };
}

function _callSheetBackend(action, extraPayload) {
  var info = getEventInfo();
  if (!info.eventId) {
    return { ok: false, status: 400, data: { error: "找不到活動編號 (_CONFIG 缺少 EVENT_ID)" } };
  }
  if (!info.supabaseUrl) {
    return { ok: false, status: 400, data: { error: "找不到 SUPABASE_URL (_CONFIG 缺少 SUPABASE_URL)" } };
  }
  if (!info.sheetToken) {
    return { ok: false, status: 401, data: { error: "找不到單場同步憑證 (_CONFIG 缺少 SHEET_SYNC_TOKEN)，請透過後台重新建立活動試算表。" } };
  }

  var url = info.supabaseUrl + "/functions/v1/notify-dispatcher";
  var body = Object.assign({
    action: action,
    eventId: info.eventId,
    sheetToken: info.sheetToken
  }, extraPayload || {});

  var res = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify(body),
    muteHttpExceptions: true
  });

  var code = res.getResponseCode();
  var text = res.getContentText();
  var parsed = {};
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    parsed = { error: text };
  }
  return { ok: (code >= 200 && code < 300), status: code, data: parsed };
}

/**
 * 試算表開啟時自動建立頂部自訂選單
 */
function onOpen() {
  try {
    var ui = SpreadsheetApp.getUi();
    ui.createMenu("🏔️ 社團系統")
      .addItem("🔄 比對差異並同步至 Supabase", "openDiffSidebar")
      .addSeparator()
      .addItem("📢 一鍵推播正備取錄取通知", "sendAdmissionNotifications")
      .addSeparator()
      .addItem("⚙️ 檢視同步連線狀態", "setupSupabaseConfigUI")
      .addToUi();
  } catch (e) {
    console.warn("無法取得 UI (可能在無 UI 環境中執行):", e);
  }
}

/**
 * 檢視目前試算表單場連線狀態 (不再要求填入 service_role 金鑰)
 */
function setupSupabaseConfigUI() {
  var ui = SpreadsheetApp.getUi();
  var info = getEventInfo();
  var tokenStatus = info.sheetToken ? "已自動配發 (" + info.sheetToken.slice(0, 6) + "...)" : "未設定";
  ui.alert(
    "活動試算表連線狀態",
    "活動編號 (EVENT_ID): " + (info.eventId || "未設定") +
    "\n後端網址 (SUPABASE_URL): " + (info.supabaseUrl || "未設定") +
    "\n單場同步憑證 (SHEET_SYNC_TOKEN): " + tokenStatus +
    "\n\n安全說明：本試算表不儲存 SUPABASE_SERVICE_ROLE_KEY 或 LINE Bot Token，所有讀寫與推播皆透過後端集中代理驗證執行。",
    ui.ButtonSet.OK
  );
}

/**
 * 打開側邊欄進行差異比對
 */
function openDiffSidebar() {
  var html = HtmlService.createHtmlOutputFromFile("SidebarDiff")
    .setTitle("活動報名差異比對與同步")
    .setWidth(360);
  SpreadsheetApp.getUi().showSidebar(html);
}

/**
 * 取得比對差異清單 (由側邊欄前端呼叫)
 * 支援 22 個標準欄位智慧檢索，僅比對具備有效專屬碼之隊員列，自動忽略雜項備註列
 */
function getSignupsDiff() {
  var info = getEventInfo();
  var eventId = info.eventId;
  if (!eventId) {
    return { status: "error", message: "找不到活動編號 (_CONFIG 缺少 EVENT_ID)" };
  }
  if (!info.supabaseUrl || !info.sheetToken) {
    return { status: "error", message: "找不到 SUPABASE_URL 或 SHEET_SYNC_TOKEN！請確認此活動試算表係由系統自動建立。" };
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("報名名冊") || ss.getSheets()[0];
  var data = sheet.getDataRange().getValues();
  if (data.length <= 1) {
    return { status: "success", diffs: [], message: "試算表尚無報名資料" };
  }

  var headers = data[0];
  function findCol(keywords) {
    for (var i = 0; i < headers.length; i++) {
      if (_matchHeader(headers[i], keywords)) return i;
    }
    return -1;
  }

  var colIdx = {
    userId: findCol(["系統識別碼", "line_user_id", "userid"]),
    code: findCol(["專屬碼", "報名專屬碼", "報名碼", "報名代碼", "報名編號", "signup_id", "code"]),
    name: findCol(["姓名", "隊員姓名", "報名者姓名", "姓名 name", "name"]),
    gender: findCol(["性別", "gender", "性別 gender"]),
    nationality: findCol(["國籍", "nationality", "國籍 nationality"]),
    idNumber: findCol(["證件號碼", "身分證字號", "身分證", "身分證號", "護照號碼", "居留證號", "id_card", "id_number", "證件字號"]),
    lineId: findCol(["LINE ID", "line_id", "lineid", "line 帳號", "line帳號"]),
    email: findCol(["聯絡信箱", "信箱", "電子郵件", "email", "mail"]),
    phone: findCol(["聯絡電話", "手機電話", "手機", "行動電話", "phone", "tel"]),
    dept: findCol(["系所", "科系", "系級", "學系", "department"]),
    studentId: findCol(["學號", "student_id", "student id"]),
    identityStatus: findCol(["身分", "身分狀態", "校內身分", "identity_status"]),
    address: findCol(["聯絡地址", "地址", "現居地址", "戶籍地址", "通訊地址", "address"]),
    birthday: findCol(["生日", "出生年月日", "出生日期", "birthday"]),
    emerName: findCol(["緊急聯絡人姓名", "緊急聯絡人", "emer_name", "emergency_contact_name"]),
    emerPhone: findCol(["緊急聯絡人電話", "緊急聯絡電話", "緊急電話", "緊急聯絡人手機", "emer_phone", "emergency_contact_phone"]),
    emerAddr: findCol(["緊急聯絡人聯絡地址", "緊急聯絡人地址", "緊急地址", "emer_address", "emergency_contact_address"]),
    emerRel: findCol(["緊急聯絡人關係", "關係", "與緊急聯絡人關係", "emer_rel", "emergency_contact_rel", "emergency_contact_relationship"]),
    medicalHistory: findCol(["個人特殊病史", "特殊病史", "病史", "個人特殊病史或過敏", "medical_history"]),
    exp: findCol(["爬山經驗", "登山經驗", "登山經歷", "經驗", "outdoor_experience", "hiking_experience"]),
    fitness: findCol(["體能測驗", "體能自評", "體能狀況", "體能", "fitness_desc", "fitness_test"]),
    proof: findCol(["體能證明", "證明文件", "fitness_proof", "proof_urls"]),
    joinIntent: findCol(["加入社員意願", "入社意願", "是否入社", "join_membership_intent"]),
    isOfficial: findCol(["是否為社員", "社員身分", "社員", "is_official_member", "is_member"]),
    officerIntent: findCol(["擔任幹部意願", "幹部意願", "有意願擔任幹部", "officer_intent"]),
    status: findCol(["審核結果", "審核狀態", "錄取審核", "status", "audit_status"]),
    notifyStatus: findCol(["通知狀態", "錄取通知", "審核通知", "notify_status", "notification_status"]),
    payStatus: findCol(["繳費狀態", "繳費情形", "付款狀態", "對帳狀態", "payment_status", "繳費"]),
    notes: findCol(["備註", "幹部備註", "notes", "memo"]),
    wantToSay: findCol(["想說的話", "給幹部的話", "隊員留言", "want_to_say"])
  };

  // 1. 抓取試算表中「有專屬碼」的隊員資料 (過濾非隊員雜項列)
  var sheetApplicants = {};
  for (var r = 1; r < data.length; r++) {
    var row = data[r];
    var code = colIdx.code > -1 ? String(row[colIdx.code] || "").trim() : "";
    // 嚴格識別：必須有有效專屬碼 (如 S 開頭且非空)
    if (!code || !code.startsWith("S")) continue;

    sheetApplicants[code] = {
      rowIndex: r + 1,
      signupCode: code,
      userId: colIdx.userId > -1 ? String(row[colIdx.userId] || "").trim() : "",
      name: colIdx.name > -1 ? String(row[colIdx.name] || "").trim() : "",
      gender: colIdx.gender > -1 ? String(row[colIdx.gender] || "").trim() : "",
      lineId: colIdx.lineId > -1 ? String(row[colIdx.lineId] || "").trim() : "",
      email: colIdx.email > -1 ? String(row[colIdx.email] || "").trim() : "",
      phone: colIdx.phone > -1 ? String(row[colIdx.phone] || "").trim() : "",
      address: colIdx.address > -1 ? String(row[colIdx.address] || "").trim() : "",
      birthday: colIdx.birthday > -1 ? String(row[colIdx.birthday] || "").trim() : "",
      idNumber: colIdx.idNumber > -1 ? String(row[colIdx.idNumber] || "").trim() : "",
      emerName: colIdx.emerName > -1 ? String(row[colIdx.emerName] || "").trim() : "",
      emerPhone: colIdx.emerPhone > -1 ? String(row[colIdx.emerPhone] || "").trim() : "",
      emerAddr: colIdx.emerAddr > -1 ? String(row[colIdx.emerAddr] || "").trim() : "",
      emerRel: colIdx.emerRel > -1 ? String(row[colIdx.emerRel] || "").trim() : "",
      exp: colIdx.exp > -1 ? String(row[colIdx.exp] || "").trim() : "",
      fitness: colIdx.fitness > -1 ? String(row[colIdx.fitness] || "").trim() : "",
      proof: colIdx.proof > -1 ? String(row[colIdx.proof] || "").trim() : "",
      isOfficial: colIdx.isOfficial > -1 ? String(row[colIdx.isOfficial] || "").trim() : "",
      status: colIdx.status > -1 ? String(row[colIdx.status] || "").trim() : "",
      notifyStatus: colIdx.notifyStatus > -1 ? String(row[colIdx.notifyStatus] || "").trim() : "",
      payStatus: colIdx.payStatus > -1 ? String(row[colIdx.payStatus] || "").trim() : "",
      notes: colIdx.notes > -1 ? String(row[colIdx.notes] || "").trim() : "",
      wantToSay: colIdx.wantToSay > -1 ? String(row[colIdx.wantToSay] || "").trim() : ""
    };
  }

  // 2. 透過集中後端 API 查詢本活動最新報名資料 (使用單場專屬 SHEET_SYNC_TOKEN)
  var backendRes = _callSheetBackend("event_sheet_fetch_signups", {});
  if (!backendRes.ok) {
    return {
      status: "error",
      message: "後端讀取失敗 (" + backendRes.status + ")：" + (backendRes.data.error || backendRes.data.message || "未知錯誤")
    };
  }

  var sbSignups = backendRes.data.signups || [];
  var sbMap = {};
  for (var s = 0; s < sbSignups.length; s++) {
    var sbItem = sbSignups[s];
    var m = sbItem.members || {};
    sbMap[sbItem.id] = {
      status: sbItem.status || "",
      notes: sbItem.notes || "",
      userId: sbItem.line_user_id || "",
      name: m.name || "",
      gender: m.gender || "",
      lineId: m.line_id || "",
      email: m.email || "",
      phone: m.phone || "",
      address: m.address || "",
      birthday: m.birthday || "",
      idNumber: m.id_card || "",
      emerName: m.emergency_contact_name || "",
      emerPhone: m.emergency_contact_phone || "",
      emerAddr: m.emergency_contact_address || "",
      emerRel: m.emergency_contact_rel || "",
      exp: m.outdoor_experience || "",
      fitness: m.fitness_desc || "",
      wantToSay: m.want_to_say || "",
      isOfficial: m.is_official_member ? "是" : "否"
    };
  }

  // 3. 逐筆比對差異
  var diffs = [];
  for (var codeKey in sheetApplicants) {
    var local = sheetApplicants[codeKey];
    var remote = sbMap[codeKey];

    if (!remote) {
      diffs.push({
        type: "NEW_LOCAL",
        code: codeKey,
        name: local.name,
        changes: [{ field: "全新報名", oldVal: "無", newVal: local.status }]
      });
      continue;
    }

    var changes = [];
    if (local.status && local.status !== remote.status) {
      changes.push({ field: "審核結果", oldVal: remote.status, newVal: local.status });
    }
    if (local.notes !== remote.notes) {
      changes.push({ field: "備註", oldVal: remote.notes, newVal: local.notes });
    }
    if (local.phone && remote.phone && local.phone !== remote.phone) {
      changes.push({ field: "聯絡電話", oldVal: remote.phone, newVal: local.phone });
    }
    if (local.idNumber && remote.idNumber && local.idNumber !== remote.idNumber) {
      changes.push({ field: "證件號碼", oldVal: remote.idNumber, newVal: local.idNumber });
    }
    if (local.email && remote.email && local.email !== remote.email) {
      changes.push({ field: "聯絡信箱", oldVal: remote.email, newVal: local.email });
    }
    if (local.address && remote.address && local.address !== remote.address) {
      changes.push({ field: "聯絡地址", oldVal: remote.address, newVal: local.address });
    }
    if (local.wantToSay !== remote.wantToSay) {
      changes.push({ field: "想說的話", oldVal: remote.wantToSay, newVal: local.wantToSay });
    }

    if (changes.length > 0) {
      diffs.push({
        type: "MODIFIED",
        code: codeKey,
        userId: local.userId,
        name: local.name || remote.name,
        changes: changes,
        fullData: local
      });
    }
  }

  return {
    status: "success",
    eventId: eventId,
    totalChecked: Object.keys(sheetApplicants).length,
    diffs: diffs
  };
}

/**
 * 執行差異同步至 Supabase (由幹部在側邊欄確認後送出)
 * 規範：絕對不發送任何 LINE 訊息給社員或幹部，僅在試算表側邊欄即時回傳成功提示
 */
function commitDiffsToSupabase(diffsToCommit) {
  if (!diffsToCommit || diffsToCommit.length === 0) {
    return { success: true, count: 0, message: "無待更新項目" };
  }

  var backendRes = _callSheetBackend("event_sheet_commit_diffs", { diffs: diffsToCommit });
  if (!backendRes.ok) {
    return {
      success: false,
      count: 0,
      message: "後端同步失敗 (" + backendRes.status + ")：" + (backendRes.data.error || backendRes.data.message || "未知錯誤")
    };
  }

  var updatedCount = backendRes.data.count || 0;
  // 純試算表內部提示，絕不發送 LINE 訊息
  SpreadsheetApp.getActiveSpreadsheet().toast("已成功同步 " + updatedCount + " 筆紀錄至 Supabase！", "✅ 同步成功", 5);

  return {
    success: true,
    count: updatedCount,
    message: backendRes.data.message || ("已成功同步 " + updatedCount + " 筆資料至 Supabase 資料庫！")
  };
}

// ==============================================================================
// 📢 一鍵推播正取與備取錄取通知引擎
// ==============================================================================

/**
 * 一鍵推播正取與備取錄取通知 (供幹部在試算表頂部選單一鍵送出)
 */
function sendAdmissionNotifications() {
  var ui = SpreadsheetApp.getUi();
  var info = getEventInfo();
  var eventId = info.eventId;
  var eventName = info.eventName;

  if (!eventId) {
    ui.alert("錯誤", "找不到活動編號，請確認 _CONFIG 工作表是否存在 EVENT_ID！", ui.ButtonSet.OK);
    return;
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("報名名冊") || ss.getSheets()[0];
  var data = sheet.getDataRange().getValues();
  if (data.length <= 1) {
    ui.alert("提示", "目前名冊尚無任何報名資料。", ui.ButtonSet.OK);
    return;
  }

  var headers = data[0];
  function findCol(keywords) {
    for (var i = 0; i < headers.length; i++) {
      if (_matchHeader(headers[i], keywords)) return i;
    }
    return -1;
  }

  var codeCol = findCol(["專屬碼", "報名專屬碼", "報名碼", "報名代碼", "signup_id", "code"]);
  var statusCol = findCol(["審核結果", "審核狀態", "status", "audit_status"]);
  var notifyCol = findCol(["通知狀態", "notify_status", "notification_status"]);
  var nameCol = findCol(["姓名", "隊員姓名", "報名者姓名", "姓名 name", "name"]);
  var uidCol = findCol(["系統識別碼", "line_user_id", "userid"]);

  if (statusCol === -1 || uidCol === -1) {
    ui.alert("欄位缺失", "找不到「審核結果」或「系統識別碼」欄位，請檢查表頭！", ui.ButtonSet.OK);
    return;
  }

  // 1. 篩選待通知之正取與備取隊員
  var candidates = [];
  var acceptedCount = 0;
  var waitlistCount = 0;

  for (var r = 1; r < data.length; r++) {
    var row = data[r];
    var code = codeCol > -1 ? String(row[codeCol] || "").trim() : "";
    var status = String(row[statusCol] || "").trim();
    var notify = notifyCol > -1 ? String(row[notifyCol] || "").trim() : "";
    var uid = String(row[uidCol] || "").trim();
    var name = nameCol > -1 ? String(row[nameCol] || "隊員").trim() : "隊員";

    var isAccepted = status.indexOf("正取") > -1;
    var isWaitlisted = status.indexOf("備取") > -1;
    var isCancelled = status.indexOf("取消") > -1;

    if ((isAccepted || isWaitlisted) && !isCancelled && notify !== "已通知" && uid.startsWith("U")) {
      candidates.push({
        rowIdx: r + 1,
        code: code,
        name: name,
        uid: uid,
        status: status,
        isAccepted: isAccepted
      });
      if (isAccepted) acceptedCount++;
      else waitlistCount++;
    }
  }

  if (candidates.length === 0) {
    ui.alert("無待通知對象", "所有正取與備取隊員皆已發送過通知，或目前尚無審核完成之錄取隊員。", ui.ButtonSet.OK);
    return;
  }

  // 2. 彈出確認視窗防呆
  var confirmMsg = "活動名稱：" + eventName + " (" + eventId + ")\n\n" +
    "即將發送錄取通知：共 " + candidates.length + " 人\n" +
    "  • 正取通知：" + acceptedCount + " 人\n" +
    "  • 備取通知：" + waitlistCount + " 人\n\n" +
    "提示：系統將透過 LINE 官方帳號個別推播 Flex Message 卡片，發送完成後本表將標記為「已通知」。\n\n是否確定發送？";

  var answer = ui.alert("📢 確認發送正備取推播通知", confirmMsg, ui.ButtonSet.YES_NO);
  if (answer !== ui.Button.YES) {
    return;
  }

  // 3. 透過集中後端 API 發送錄取通知 (不再於試算表存放 LINE Bot Token)
  var notifyRes = _callSheetBackend("event_sheet_send_admissions", {
    eventName: eventName,
    candidates: candidates.map(function (c) {
      return { code: c.code, name: c.name, status: c.status };
    })
  });

  if (!notifyRes.ok) {
    ui.alert("推播失敗", "後端通知失敗 (" + notifyRes.status + ")：" + (notifyRes.data.error || notifyRes.data.message || "未知錯誤"), ui.ButtonSet.OK);
    return;
  }

  var sentIdMap = {};
  var sentIds = notifyRes.data.sentIds || [];
  for (var s = 0; s < sentIds.length; s++) {
    sentIdMap[sentIds[s]] = true;
  }

  var sentCount = 0;
  for (var i = 0; i < candidates.length; i++) {
    var c = candidates[i];
    if (sentIdMap[c.code]) {
      if (notifyCol > -1) {
        sheet.getRange(c.rowIdx, notifyCol + 1).setValue("已通知");
      }
      sentCount++;
    }
  }

  // 5. 提示完成
  SpreadsheetApp.getActiveSpreadsheet().toast("已成功推播 " + sentCount + " 則錄取通知！", "📢 推播完成", 6);
  ui.alert("推播成功", "已成功向 " + sentCount + " 位社員發送錄取通知！\n試算表已同步將通知狀態標記為「已通知」。", ui.ButtonSet.OK);
}

/**
 * 透過 LINE Messaging API 發送專業錄取 Flex Message
 */
function _pushAdmissionFlex(botToken, targetUid, memberName, eventName, statusText, isAccepted, eventId) {
  try {
    var flexBubble;
    var altText;

    if (isAccepted) {
      altText = "【活動正取通知 Confirmed】" + eventName;
      flexBubble = {
        "type": "bubble",
        "body": {
          "type": "box",
          "layout": "vertical",
          "contents": [
            { "type": "text", "text": "審核結果出爐 Result", "weight": "bold", "color": "#1DB446", "size": "sm" },
            { "type": "text", "text": "活動正取通知", "weight": "bold", "size": "xl", "margin": "md" },
            { "type": "text", "text": "哈囉 " + memberName + "！您報名的活動：\nHello " + memberName + "! For the event:", "margin": "md", "size": "sm", "wrap": true },
            { "type": "text", "text": eventName, "weight": "bold", "color": "#111111", "size": "md", "wrap": true, "margin": "sm" },
            { "type": "text", "text": "審核結果為 Result：", "margin": "md", "size": "sm" },
            { "type": "text", "text": "【 " + statusText + " 】", "weight": "bold", "color": "#1DB446", "size": "lg", "align": "center", "margin": "md" },
            { "type": "separator", "margin": "md" },
            { "type": "text", "text": "恭喜您錄取！請留意我們後續會透過您留下的真實 LINE ID 將您加入出隊群組，並請於期限內完成繳費！\nCongratulations! We will invite you to the LINE group soon. Please complete the payment before the deadline!", "wrap": true, "margin": "md", "size": "xs", "color": "#666666" }
          ]
        },
        "footer": {
          "type": "box",
          "layout": "vertical",
          "contents": [{
            "type": "button",
            "style": "primary",
            "color": "#1DB446",
            "action": {
              "type": "uri",
              "label": "前往繳費系統 Pay",
              "uri": "https://liff.line.me/2009217429-u7OCkmQO"
            }
          }]
        }
      };
    } else {
      altText = "【活動備取通知 Waitlist】" + eventName;
      flexBubble = {
        "type": "bubble",
        "body": {
          "type": "box",
          "layout": "vertical",
          "contents": [
            { "type": "text", "text": "審核結果出爐 Result", "weight": "bold", "color": "#FF9800", "size": "sm" },
            { "type": "text", "text": "活動備取通知", "weight": "bold", "size": "xl", "margin": "md" },
            { "type": "text", "text": "哈囉 " + memberName + "！您報名的活動：\nHello " + memberName + "! For the event:", "margin": "md", "size": "sm", "wrap": true },
            { "type": "text", "text": eventName, "weight": "bold", "color": "#111111", "size": "md", "wrap": true, "margin": "sm" },
            { "type": "text", "text": "審核結果為 Result：", "margin": "md", "size": "sm" },
            { "type": "text", "text": "【 " + statusText + " 】", "weight": "bold", "color": "#FF9800", "size": "lg", "align": "center", "margin": "md" },
            { "type": "separator", "margin": "md" },
            { "type": "text", "text": "目前為備取狀態，若有正取人員釋出名額，幹部將主動聯絡您遞補！\nYou are currently on the waitlist. We will contact you if a spot opens up!", "wrap": true, "margin": "md", "size": "xs", "color": "#666666" }
          ]
        },
        "footer": {
          "type": "box",
          "layout": "vertical",
          "contents": [{
            "type": "button",
            "style": "primary",
            "color": "#FF9800",
            "action": {
              "type": "postback",
              "label": "確認備取意願 Confirm Waitlist",
              "data": "action=confirm_waitlist&eventId=" + eventId + "&userId=" + targetUid
            }
          }]
        }
      };
    }

    var payload = {
      "to": targetUid,
      "messages": [{
        "type": "flex",
        "altText": altText,
        "contents": flexBubble
      }]
    };

    var res = UrlFetchApp.fetch("https://api.line.me/v2/bot/message/push", {
      method: "post",
      contentType: "application/json",
      headers: {
        "Authorization": "Bearer " + botToken
      },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });

    return (res.getResponseCode() === 200);
  } catch (e) {
    console.error("發送 LINE 錄取通知失敗:", e);
    return false;
  }
}

function _normalizeHeader(header) {
  if (header === null || header === undefined) return { raw: '', stripped: '' };
  var raw = String(header).trim().toLowerCase().replace(/\s+/g, ' ');
  // 去除全形與半形括號說明內容，如 (必填)、（居留證/護照）、[必填] 等
  var stripped = raw.replace(/\s*[\(\[（【〔][^\)\]）】〕]*[\)\]）】〕]\s*/g, '').trim().replace(/\s+/g, ' ');
  return { raw: raw, stripped: stripped };
}

function _matchHeader(header, candidates) {
  if (!candidates || !candidates.length) return false;
  var norm = _normalizeHeader(header);
  if (!norm.raw && !norm.stripped) return false;
  for (var i = 0; i < candidates.length; i++) {
    var c = String(candidates[i]).trim().toLowerCase().replace(/\s+/g, ' ');
    if (norm.raw === c || norm.stripped === c) return true;
  }
  return false;
}

