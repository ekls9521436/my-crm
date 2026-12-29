// C.C.LIN.房仲作業系統 v1.1.2-beta — 工作情況報表、唯讀簡報模式與系統啟動入口

// =========================================================================
// 11.6 Date-Range Work Report Engine (工作情況報表)
// =========================================================================
function getMonthRange(offsetMonths = 0) {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + offsetMonths;
  const start = new Date(y, m, 1);
  const end = new Date(y, m + 1, 0);
  return { start: formatDate(start), end: formatDate(end) };
}

function computeWorkReport(rawStart, rawEnd, opts) {
  let startDate = rawStart || todayStr();
  let endDate = rawEnd || todayStr();
  if (startDate > endDate) { const tmp = startDate; startDate = endDate; endDate = tmp; }
  const includeSystem = Boolean(opts?.includeSystem);

  const toDay = (v) => String(v || '').trim().slice(0, 10);
  const inRange = (v) => {
    const d = toDay(v);
    return /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= startDate && d <= endDate;
  };

  const allLogsInRange = (db.activityLogs || []).filter((l) => inRange(l.date || l.createdAt));
  const systemLogsInRangeCount = allLogsInRange.filter((l) => l.isSystem === true).length;
  const logsInRange = includeSystem
    ? allLogsInRange
    : allLogsInRange.filter((l) => l.isSystem !== true);

  const byTypeMap = {};
  LOG_TYPES.forEach((t) => { byTypeMap[t] = 0; });
  logsInRange.forEach((l) => {
    const t = l.type || '其他';
    byTypeMap[t] = (byTypeMap[t] || 0) + 1;
  });
  const byType = Object.entries(byTypeMap)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([type, count]) => ({ type, count }));

  const letters = (db.letterHistory || []).filter((x) => inRange(x.sentDate || x.createdAt));
  const lettersReplied = letters.filter((x) => x.replied).length;
  const letterReplyRate = letters.length ? Math.round((lettersReplied / letters.length) * 100) : 0;

  const newHouses = (db.houses || []).filter((x) => inRange(x.createdAt)).length;
  const newDevCases = (db.devCases || []).filter((x) => inRange(x.createdAt)).length;
  const newListingsArr = (db.listings || []).filter((x) => inRange(x.createdAt));
  const newDemands = (db.buyerDemands || []).filter((x) => inRange(x.createdAt)).length;
  const newContacts = (db.contacts || []).filter((x) => inRange(x.createdAt)).length;
  const newCommunities = (db.communities || []).filter((x) => inRange(x.createdAt)).length;

  const priceChanges = (db.priceHistory || []).filter((x) => inRange(x.changedAt || x.date || x.createdAt));
  const offers = (db.offerHistory || []).filter((x) => inRange(x.date || x.createdAt));
  const closedListings = (db.listings || []).filter((x) => x.status === '已成交' && inRange(x.closedDate || x.updatedAt));
  const closedVolume = closedListings.reduce((sum, l) => sum + (Number(l.closedPrice) || Number(l.priceAsk) || 0), 0);
  const promotedDevs = (db.devCases || []).filter((x) => x.status === '已簽回' && inRange(x.updatedAt)).length;

  const remindersCompleted = (db.reminders || []).filter((r) => r.status === 'done' && inRange(r.completedAt || r.updatedAt));
  const remindersOpenInRange = (db.reminders || []).filter((r) => r.status === 'open' && inRange(r.dueDate));
  const remindersTotalInPeriod = remindersCompleted.length + remindersOpenInRange.length;
  const reminderCompletionRate = remindersTotalInPeriod ? Math.round((remindersCompleted.length / remindersTotalInPeriod) * 100) : 0;

  const timeline = [];
  logsInRange.forEach((l) => {
    const h = l.houseId ? getHouse(l.houseId) : null;
    const cNames = (l.contactIds || []).map((cid) => getContact(cid)?.name).filter(Boolean).join('、');
    const targetLabel = [h?.title, cNames].filter(Boolean).join(' · ') || '一般紀錄';
    timeline.push({ date: toDay(l.date || l.createdAt), badge: l.type || '互動', kind: 'log', isSystem: Boolean(l.isSystem), title: targetLabel, detail: l.note || '' });
  });
  letters.forEach((lt) => {
    const dv = getDevCase(lt.devCaseId);
    const h = dv ? getHouse(dv.houseId) : null;
    timeline.push({ date: toDay(lt.sentDate || lt.createdAt), badge: '開發信', kind: 'letter', title: `${h?.title || lt.devCaseId}（第 ${lt.round} 輪）`, detail: `${lt.replied ? '✓ 已回電' : '待回應'}${lt.responseNote ? `｜${lt.responseNote}` : ''}` });
  });
  offers.forEach((of) => {
    const m = byId(db.matches, of.matchId);
    const l = m ? getListing(m.listingId) : null;
    const h = l ? getHouse(l.houseId) : null;
    timeline.push({ date: toDay(of.date || of.createdAt), badge: '出價斡旋', kind: 'offer', title: `${h?.title || '配對案件'}｜${of.offerPrice} 萬`, detail: `${of.offerType}・${of.result}${of.note ? `｜${of.note}` : ''}` });
  });
  priceChanges.forEach((pc) => {
    const l = getListing(pc.listingId);
    const h = l ? getHouse(l.houseId) : null;
    timeline.push({ date: toDay(pc.changedAt || pc.date || pc.createdAt), badge: '調價', kind: 'price', title: `${h?.title || pc.listingId}`, detail: `${pc.oldPrice} 萬 → ${pc.newPrice} 萬${pc.reason ? `（${pc.reason}）` : ''}` });
  });
  remindersCompleted.forEach((r) => {
    timeline.push({ date: toDay(r.completedAt || r.updatedAt), badge: '完成待辦', kind: 'rem', title: r.title, detail: `原到期日 ${r.dueDate}` });
  });
  timeline.sort((a, b) => b.date.localeCompare(a.date));

  return {
    startDate,
    endDate,
    includeSystem,
    systemLogsInRangeCount,
    totalLogs: logsInRange.length,
    byType,
    callsAndLine: byTypeMap['電話／LINE'] || 0,
    visits: byTypeMap['面談／拜訪'] || 0,
    viewings: byTypeMap['買方帶看'] || 0,
    ownerReports: byTypeMap['屋主回報'] || 0,
    lettersSent: letters.length,
    lettersReplied,
    letterReplyRate,
    newHouses,
    newDevCases,
    newListings: newListingsArr.length,
    newListingsPersonal: newListingsArr.filter((l) => l.source === '個人').length,
    newDemands,
    newContacts,
    newCommunities,
    priceChangesCount: priceChanges.length,
    offersCount: offers.length,
    closedCount: closedListings.length,
    closedVolume,
    promotedDevs,
    remindersCompletedCount: remindersCompleted.length,
    remindersOpenInRangeCount: remindersOpenInRange.length,
    reminderCompletionRate,
    timeline,
  };
}

function formatWorkReportText(r) {
  const lines = [
    `【C.C.LIN.房仲作業系統・工作情況報表】`,
    `統計期間：${r.startDate} ～ ${r.endDate}${r.includeSystem ? '（含系統自動同步紀錄）' : '（僅個人實際工作紀錄）'}`,
    `────────────────────`,
    `一、核心工作量`,
    `・總互動紀錄：${r.totalLogs} 筆（電話/LINE ${r.callsAndLine}、面談/拜訪 ${r.visits}、屋主回報 ${r.ownerReports}）`,
    `・買方帶看：${r.viewings} 組｜出價斡旋：${r.offersCount} 筆｜案件調價：${r.priceChangesCount} 次`,
    `・寄出開發信：${r.lettersSent} 封（回電 ${r.lettersReplied} 封，回電率 ${r.letterReplyRate}%）`,
    `・完成待辦提醒：${r.remindersCompletedCount} 筆（期間尚待執行 ${r.remindersOpenInRangeCount} 筆）`,
    ``,
    `二、新增建檔與成交推進`,
    `・新增開發單：${r.newDevCases} 筆｜開發簽回：${r.promotedDevs} 件`,
    `・新增庫存房源：個人 ${r.newListingsPersonal} 筆（總計含公司／配案 ${r.newListings} 筆）`,
    `・新增買方需求：${r.newDemands} 筆｜新增人脈：${r.newContacts} 位｜新房屋主檔：${r.newHouses} 筆`,
    `・期間成交件數：${r.closedCount} 件（總成交金額 ${r.closedVolume} 萬）`,
  ];
  if (r.timeline.length) {
    lines.push('', `三、期間重要工作明細（共 ${r.timeline.length} 筆）`);
    r.timeline.slice(0, 30).forEach((t) => {
      lines.push(`[${t.date}] 【${t.badge}】 ${t.title}${t.detail ? ` — ${t.detail}` : ''}`);
    });
    if (r.timeline.length > 30) lines.push(`...其餘 ${r.timeline.length - 30} 筆請匯出 CSV 檢視`);
  }
  return lines.join('\n');
}

function formatWorkReportCsv(r) {
  const escCsv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['日期', '類別', '對象/案件', '內容明細']];
  r.timeline.forEach((t) => rows.push([t.date, t.badge, t.title, t.detail]));
  return '\uFEFF' + rows.map((row) => row.map(escCsv).join(',')).join('\r\n');
}

function openWorkReportModal() {
  let startDate = addDays(todayStr(), -6);
  let endDate = todayStr();
  let activePreset = '7d';
  let includeSystem = false;

  function renderBody() {
    const r = computeWorkReport(startDate, endDate, { includeSystem });
    const maxBar = Math.max(1, ...r.byType.map((x) => x.count));
    const presetBtn = (key, label) => `<button type="button" data-rp-preset="${key}" class="px-2.5 py-1 rounded-full text-xs font-semibold ${activePreset === key ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--primary)]'}">${label}</button>`;

    openModal(`
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="font-bold text-base">📊 工作情況報表（依日期區間統計）</h3>
          <button id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)]">✕</button>
        </div>

        <!-- Date Picker Controls -->
        <div class="p-3 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-2.5">
          <div class="flex flex-wrap gap-1.5">
            ${presetBtn('today', '今天')}
            ${presetBtn('7d', '近 7 天')}
            ${presetBtn('month', '本月')}
            ${presetBtn('prevMonth', '上月')}
          </div>
          <div class="grid grid-cols-2 gap-2">
            <label class="text-xs space-y-1 block">
              <span class="text-[var(--muted-foreground)]">開始日期</span>
              <input id="rp-start" type="date" value="${esc(r.startDate)}" />
            </label>
            <label class="text-xs space-y-1 block">
              <span class="text-[var(--muted-foreground)]">結束日期</span>
              <input id="rp-end" type="date" value="${esc(r.endDate)}" />
            </label>
          </div>
          <label class="inline-flex items-center gap-2 text-xs text-[var(--muted-foreground)] cursor-pointer select-none pt-0.5">
            <input id="rp-inc-sys" type="checkbox" class="accent-[var(--primary)]" ${includeSystem ? 'checked' : ''} />
            <span>包含系統自動同步／狀態異動紀錄${!includeSystem && r.systemLogsInRangeCount > 0 ? `（目前已排除 ${r.systemLogsInRangeCount} 筆系統雜訊）` : ''}</span>
          </label>
        </div>

        <!-- 4 KPI Cards -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div class="p-3 rounded-xl border border-primary-soft bg-[var(--primary-light)]/50">
            <div class="text-xs text-[var(--muted-foreground)]">總互動紀錄</div>
            <div class="text-xl font-extrabold text-[var(--primary)] mt-0.5">${r.totalLogs} <span class="text-xs font-normal">筆</span></div>
            <div class="text-[11px] text-[var(--muted-foreground)] mt-0.5">電話/LINE ${r.callsAndLine} · 拜訪 ${r.visits}</div>
          </div>
          <div class="p-3 rounded-xl border border-[var(--border)] bg-[var(--card)]">
            <div class="text-xs text-[var(--muted-foreground)]">帶看 ／ 斡旋</div>
            <div class="text-xl font-extrabold text-[var(--foreground)] mt-0.5">${r.viewings} <span class="text-xs font-normal text-[var(--muted-foreground)]">/</span> ${r.offersCount}</div>
            <div class="text-[11px] text-[var(--muted-foreground)] mt-0.5">調價 ${r.priceChangesCount} 次 · 成交 ${r.closedCount} 件</div>
          </div>
          <div class="p-3 rounded-xl border border-[var(--border)] bg-[var(--card)]">
            <div class="text-xs text-[var(--muted-foreground)]">開發信 ／ 回電率</div>
            <div class="text-xl font-extrabold text-[#3f6d1e] mt-0.5">${r.lettersSent} <span class="text-xs font-normal">封</span></div>
            <div class="text-[11px] text-[var(--muted-foreground)] mt-0.5">回電 ${r.lettersReplied} 封（${r.letterReplyRate}%）</div>
          </div>
          <div class="p-3 rounded-xl border border-[var(--border)] bg-[var(--card)]">
            <div class="text-xs text-[var(--muted-foreground)]">完成待辦提醒</div>
            <div class="text-xl font-extrabold text-[var(--primary)] mt-0.5">${r.remindersCompletedCount} <span class="text-xs font-normal">筆</span></div>
            <div class="text-[11px] text-[var(--muted-foreground)] mt-0.5">期間待辦尚有 ${r.remindersOpenInRangeCount} 筆</div>
          </div>
        </div>

        <!-- New Entities Summary -->
        <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span class="px-2 py-0.5 rounded-full tint-success font-bold">個人新庫存 ${r.newListingsPersonal} 筆</span>
          <span class="text-[var(--muted-foreground)]">全部新庫存 <b>${r.newListings}</b></span>
          <span>新開發 <b>${r.newDevCases}</b>（簽回 <b>${r.promotedDevs}</b>）</span>
          <span>新買方 <b>${r.newDemands}</b></span>
          <span>新人脈 <b>${r.newContacts}</b></span>
          <span>新房屋 <b>${r.newHouses}</b></span>
          ${r.closedCount > 0 ? `<span class="text-[var(--primary)] font-bold">成交總額 ${r.closedVolume} 萬</span>` : ''}
        </div>

        <!-- Activity Type Breakdown Bars -->
        <div class="space-y-1.5">
          <div class="text-xs font-bold text-[var(--foreground)]">互動類型分布${includeSystem ? '（含系統）' : '（僅實際作業）'}</div>
          ${r.byType.length === 0 ? `<div class="text-xs text-[var(--muted-foreground)] py-2">此日期區間尚無個人互動紀錄。</div>` : r.byType.map((b) => `
            <div class="flex items-center gap-2 text-xs">
              <div class="w-28 shrink-0 truncate text-[var(--muted-foreground)]">${esc(b.type)}</div>
              <div class="flex-1 h-2.5 rounded-full bg-[var(--background)] overflow-hidden border border-[var(--card-border)]">
                <div class="h-full rounded-full" style="width:${Math.max(8, Math.round((b.count / maxBar) * 100))}%; background:linear-gradient(90deg, var(--primary), var(--accent));"></div>
              </div>
              <div class="w-8 text-right font-bold text-[var(--foreground)]">${b.count}</div>
            </div>
          `).join('')}
        </div>

        <!-- Period Detail Timeline -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between text-xs">
            <span class="font-bold text-[var(--foreground)]">期間工作明細（${r.timeline.length} 筆）</span>
            <span class="text-[var(--muted-foreground)]">${esc(r.startDate)} ～ ${esc(r.endDate)}</span>
          </div>
          <div class="max-h-52 overflow-y-auto space-y-1.5 pr-0.5">
            ${r.timeline.length === 0 ? `<div class="text-xs text-center text-[var(--muted-foreground)] py-4 border border-dashed border-[var(--border)] rounded-xl">所選日期區間內沒有實際工作紀錄，試試切換成「本月」或「近 7 天」。</div>` : r.timeline.map((t) => `
              <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--card-border)] text-xs space-y-0.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-bold text-[var(--foreground)] truncate">${esc(t.title)}</span>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <span class="px-1.5 py-0.5 rounded-md text-[11px] font-semibold ${t.isSystem ? 'tint-muted' : 'tint-primary'}">${esc(t.badge)}</span>
                    <span class="text-[var(--muted-foreground)]">${esc(t.date)}</span>
                  </div>
                </div>
                ${t.detail ? `<div class="text-[var(--muted-foreground)] leading-relaxed">${esc(t.detail)}</div>` : ''}
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Export & Presentation Share Actions -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
          <button type="button" id="rp-share-pres" class="py-2.5 rounded-xl text-xs font-bold btn-primary">📽 產生簡報分享連結</button>
          <button type="button" id="rp-copy-txt" class="py-2.5 rounded-xl text-xs font-bold tint-primary border border-primary-soft">📋 複製文字報表</button>
          <button type="button" id="rp-export-csv" class="py-2.5 rounded-xl text-xs font-bold tint-success border border-primary-soft">📥 匯出 CSV 明細</button>
        </div>
      </div>
    `);

    document.getElementById('m-close').onclick = closeModal;
    document.querySelectorAll('[data-rp-preset]').forEach((b) => {
      b.onclick = () => {
        const p = b.dataset.rpPreset;
        activePreset = p;
        if (p === 'today') { startDate = todayStr(); endDate = todayStr(); }
        else if (p === '7d') { startDate = addDays(todayStr(), -6); endDate = todayStr(); }
        else if (p === 'month') { const mr = getMonthRange(0); startDate = mr.start; endDate = mr.end; }
        else if (p === 'prevMonth') { const mr = getMonthRange(-1); startDate = mr.start; endDate = mr.end; }
        renderBody();
      };
    });
    document.getElementById('rp-start').onchange = (e) => { startDate = e.target.value || startDate; activePreset = 'custom'; renderBody(); };
    document.getElementById('rp-end').onchange = (e) => { endDate = e.target.value || endDate; activePreset = 'custom'; renderBody(); };
    document.getElementById('rp-inc-sys').onchange = (e) => { includeSystem = e.target.checked; renderBody(); };
    document.getElementById('rp-share-pres').onclick = () => openReportShareModal(r, renderBody);
    document.getElementById('rp-copy-txt').onclick = () => {
      const txt = formatWorkReportText(r);
      navigator.clipboard?.writeText(txt).catch(() => {});
      showToast('已複製工作情況文字報表（可直接貼上 LINE）');
    };
    document.getElementById('rp-export-csv').onclick = () => {
      const csv = formatWorkReportCsv(r);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `C.C.LIN_工作情況報表_${r.startDate}_至_${r.endDate}.csv`;
      a.click();
      showToast('已匯出 CSV 工作明細報表');
    };
  }

  renderBody();
}


function parseShareLinkParams() {
  const qs = new URLSearchParams(window.location.search || '');
  let shareId = qs.get('share') || '';
  let gasUrl = qs.get('gas') || '';
  let mode = qs.get('mode') || (gasUrl ? 'cloud' : '');
  if (!shareId && window.location.hash && window.location.hash.includes('share=')) {
    const hs = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    shareId = hs.get('share') || '';
    gasUrl = hs.get('gas') || gasUrl;
    mode = hs.get('mode') || (gasUrl ? 'cloud' : 'local');
  }
  if (!shareId) return null;
  return { shareId, mode: mode || (gasUrl ? 'cloud' : 'local'), gasUrl, allowExit: false };
}

async function fetchSharePayload(opts, consume) {
  if (opts.mode === 'cloud' && opts.gasUrl) {
    const sep = opts.gasUrl.includes('?') ? '&' : '?';
    const url = `${opts.gasUrl}${sep}action=viewShare&shareId=${encodeURIComponent(opts.shareId)}&consume=${consume ? '1' : '0'}`;
    const res = await fetch(url, { method: 'GET' });
    return await res.json();
  }
  return evaluateLocalShare(opts.shareId, consume);
}

function setPresentationChromeVisible(isPresentation) {
  const header = document.querySelector('header');
  const main = document.getElementById('app-main');
  const mobNav = document.querySelector('nav.md\\:hidden');
  const presRoot = document.getElementById('presentation-root');
  if (header) header.classList.toggle('hidden', isPresentation);
  if (main) main.classList.toggle('hidden', isPresentation);
  if (mobNav) mobNav.classList.toggle('hidden', isPresentation);
  if (presRoot) presRoot.classList.toggle('hidden', !isPresentation);
}

function renderPresentationBlocked(root, message, allowExit) {
  root.innerHTML = `
    <div class="min-h-screen flex items-center justify-center p-6">
      <div class="max-w-md w-full card p-6 text-center space-y-4">
        <div class="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center text-2xl tint-warning">🔒</div>
        <h1 class="text-lg font-extrabold">無法檢視此簡報</h1>
        <p class="text-sm text-[var(--muted-foreground)] leading-relaxed">${esc(message || '此分享連結目前無法使用。')}</p>
        ${allowExit ? `<button type="button" id="pres-exit-btn" class="px-4 py-2 rounded-xl text-xs font-bold btn-primary">返回系統</button>` : ''}
      </div>
    </div>
  `;
  const ex = document.getElementById('pres-exit-btn');
  if (ex) ex.onclick = () => { setPresentationChromeVisible(false); render(); };
}

function renderPresentationConfirmGate(root, meta, onConfirm, allowExit) {
  const expText = meta.expiresAt ? new Date(meta.expiresAt).toLocaleString('zh-TW', { hour12: false }) : '不限期';
  root.innerHTML = `
    <div class="min-h-screen flex items-center justify-center p-6">
      <div class="max-w-md w-full card p-6 text-center space-y-4">
        <div class="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center text-2xl tint-primary">📽</div>
        <div class="space-y-1">
          <span class="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold tint-warning">單次閱覽簡報</span>
          <h1 class="text-lg font-extrabold mt-2">${esc(meta.title || '工作情況簡報')}</h1>
          <p class="text-xs text-[var(--muted-foreground)]">有效期限：${esc(expText)}</p>
        </div>
        <p class="text-xs text-[var(--muted-foreground)] leading-relaxed bg-[var(--background)] p-3 rounded-xl border border-[var(--border)]">
          按下「確認開啟簡報」後，將立即使用唯一的閱覽次數並進入唯讀投影畫面。
        </p>
        <div class="flex flex-col gap-2">
          <button type="button" id="pres-confirm-open" class="w-full py-2.5 rounded-xl text-sm font-bold btn-primary">確認開啟簡報（使用 1 次閱覽）</button>
          ${allowExit ? `<button type="button" id="pres-exit-btn" class="w-full py-2 rounded-xl text-xs font-semibold border border-[var(--border)]">取消返回</button>` : ''}
        </div>
      </div>
    </div>
  `;
  document.getElementById('pres-confirm-open').onclick = onConfirm;
  const ex = document.getElementById('pres-exit-btn');
  if (ex) ex.onclick = () => { setPresentationChromeVisible(false); render(); };
}

function renderPresentationSlide(root, shareObj, allowExit) {
  const rep = shareObj.report || {};
  const byType = Array.isArray(rep.byType) ? rep.byType : [];
  const timeline = Array.isArray(rep.timeline) ? rep.timeline : [];
  const maxBar = Math.max(1, ...byType.map((x) => Number(x.count) || 0));
  const expText = shareObj.expiresAt ? new Date(shareObj.expiresAt).toLocaleString('zh-TW', { hour12: false }) : '不限期';

  root.innerHTML = `
    <div class="min-h-screen bg-[var(--background)] pb-12">
      <div style="background:linear-gradient(135deg, #006837 0%, #00522b 100%);" class="text-white px-4 sm:px-8 py-6 shadow-md">
        <div class="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/15 border border-white/25">唯讀簡報模式</span>
              ${shareObj.singleUse ? `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#73ae43] text-white">單次閱覽</span>` : ''}
            </div>
            <h1 class="text-xl sm:text-3xl font-extrabold tracking-tight">${esc(shareObj.title || rep.title || '工作情況簡報')}</h1>
            <div class="text-xs sm:text-sm text-white/85">
              統計期間：<b>${esc(rep.startDate || '')} ～ ${esc(rep.endDate || '')}</b>
              ${rep.ownerLabel ? ` · 報告人：${esc(rep.ownerLabel)}` : ''}
              ${rep.storeLabel ? `（${esc(rep.storeLabel)}）` : ''}
            </div>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" id="pres-print-btn" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-white/15 hover:bg-white/25 border border-white/25 text-white">🖨 列印／PDF</button>
            ${allowExit ? `<button type="button" id="pres-exit-btn" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-white text-[#006837]">返回系統</button>` : ''}
          </div>
        </div>
      </div>

      <div class="max-w-5xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div class="card p-4 sm:p-5 border-t-4 border-t-[var(--primary)]">
            <div class="text-xs font-semibold text-[var(--muted-foreground)]">總互動紀錄</div>
            <div class="text-3xl sm:text-4xl font-extrabold text-[var(--primary)] mt-1">${Number(rep.totalLogs) || 0}<span class="text-sm font-normal ml-1">筆</span></div>
            <div class="text-xs text-[var(--muted-foreground)] mt-1.5">電話/LINE ${Number(rep.callsAndLine) || 0} · 拜訪 ${Number(rep.visits) || 0}</div>
          </div>
          <div class="card p-4 sm:p-5 border-t-4 border-t-[#73ae43]">
            <div class="text-xs font-semibold text-[var(--muted-foreground)]">帶看 ／ 斡旋</div>
            <div class="text-3xl sm:text-4xl font-extrabold text-[var(--foreground)] mt-1">${Number(rep.viewings) || 0} <span class="text-lg font-normal text-[var(--muted-foreground)]">/</span> ${Number(rep.offersCount) || 0}</div>
            <div class="text-xs text-[var(--muted-foreground)] mt-1.5">調價 ${Number(rep.priceChangesCount) || 0} 次 · 成交 ${Number(rep.closedCount) || 0} 件</div>
          </div>
          <div class="card p-4 sm:p-5 border-t-4 border-t-[#006837]">
            <div class="text-xs font-semibold text-[var(--muted-foreground)]">開發信 ／ 回電率</div>
            <div class="text-3xl sm:text-4xl font-extrabold text-[#3f6d1e] mt-1">${Number(rep.lettersSent) || 0}<span class="text-sm font-normal ml-1">封</span></div>
            <div class="text-xs text-[var(--muted-foreground)] mt-1.5">回電 ${Number(rep.lettersReplied) || 0} 封（${Number(rep.letterReplyRate) || 0}%）</div>
          </div>
          <div class="card p-4 sm:p-5 border-t-4 border-t-[#73ae43]">
            <div class="text-xs font-semibold text-[var(--muted-foreground)]">待辦完成數</div>
            <div class="text-3xl sm:text-4xl font-extrabold text-[var(--primary)] mt-1">${Number(rep.remindersCompletedCount) || 0}<span class="text-sm font-normal ml-1">筆</span></div>
            <div class="text-xs text-[var(--muted-foreground)] mt-1.5">完成率 ${Number(rep.reminderCompletionRate) || 0}%</div>
          </div>
        </div>

        <div class="card p-4 sm:p-5">
          <div class="text-sm font-bold mb-3">期間案源與開發成果</div>
          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-center">
            <div class="p-3 rounded-xl bg-[var(--primary-light)]/60">
              <div class="text-xs text-[var(--muted-foreground)]">個人新庫存</div>
              <div class="text-xl font-extrabold text-[var(--primary)] mt-0.5">${Number(rep.newListingsPersonal) || 0}</div>
            </div>
            <div class="p-3 rounded-xl bg-[var(--background)]">
              <div class="text-xs text-[var(--muted-foreground)]">新開發案</div>
              <div class="text-xl font-extrabold mt-0.5">${Number(rep.newDevCases) || 0}</div>
            </div>
            <div class="p-3 rounded-xl bg-[var(--background)]">
              <div class="text-xs text-[var(--muted-foreground)]">開發簽回</div>
              <div class="text-xl font-extrabold text-[#3f6d1e] mt-0.5">${Number(rep.promotedDevs) || 0}</div>
            </div>
            <div class="p-3 rounded-xl bg-[var(--background)]">
              <div class="text-xs text-[var(--muted-foreground)]">新買方需求</div>
              <div class="text-xl font-extrabold mt-0.5">${Number(rep.newDemands) || 0}</div>
            </div>
            <div class="p-3 rounded-xl bg-[var(--background)]">
              <div class="text-xs text-[var(--muted-foreground)]">新增人脈</div>
              <div class="text-xl font-extrabold mt-0.5">${Number(rep.newContacts) || 0}</div>
            </div>
            <div class="p-3 rounded-xl bg-[var(--background)]">
              <div class="text-xs text-[var(--muted-foreground)]">期間成交額</div>
              <div class="text-xl font-extrabold text-[var(--primary)] mt-0.5">${Number(rep.closedVolume) || 0}<span class="text-xs font-normal ml-0.5">萬</span></div>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="lg:col-span-5 card p-5 space-y-3">
            <div class="text-sm font-bold">互動類型分布</div>
            ${byType.length === 0 ? `<div class="text-xs text-[var(--muted-foreground)] py-4">此期間無互動紀錄。</div>` : byType.map((b) => `
              <div class="space-y-1">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-medium text-[var(--foreground)]">${esc(b.type)}</span>
                  <span class="font-bold text-[var(--primary)]">${Number(b.count) || 0} 筆</span>
                </div>
                <div class="h-3 rounded-full bg-[var(--background)] overflow-hidden border border-[var(--card-border)]">
                  <div class="h-full rounded-full" style="width:${Math.max(8, Math.round(((Number(b.count) || 0) / maxBar) * 100))}%; background:linear-gradient(90deg, #006837, #73ae43);"></div>
                </div>
              </div>
            `).join('')}
          </div>

          <div class="lg:col-span-7 card p-5 space-y-3">
            <div class="flex items-center justify-between">
              <div class="text-sm font-bold">期間重點工作明細（${timeline.length} 筆）</div>
              <span class="text-xs text-[var(--muted-foreground)]">已自動隱藏敏感個資與底價</span>
            </div>
            <div class="max-h-[420px] overflow-y-auto space-y-2 pr-1">
              ${timeline.length === 0 ? `<div class="text-xs text-[var(--muted-foreground)] py-6 text-center">此期間尚無重點工作明細。</div>` : timeline.map((t) => `
                <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--card-border)] space-y-1">
                  <div class="flex items-center justify-between gap-2 text-xs">
                    <span class="font-bold text-[var(--foreground)]">${esc(t.title)}</span>
                    <div class="flex items-center gap-1.5 shrink-0">
                      <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold tint-primary">${esc(t.badge)}</span>
                      <span class="text-[var(--muted-foreground)]">${esc(t.date)}</span>
                    </div>
                  </div>
                  ${t.detail ? `<div class="text-xs text-[var(--muted-foreground)] leading-relaxed">${esc(t.detail)}</div>` : ''}
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="text-center text-xs text-[var(--muted-foreground)] pt-2">
          C.C.LIN.房仲作業系統・開會投影唯讀簡報 ｜ 連結有效期：${esc(expText)}
        </div>
      </div>
    </div>
  `;

  const pBtn = document.getElementById('pres-print-btn');
  if (pBtn) pBtn.onclick = () => window.print();
  const ex = document.getElementById('pres-exit-btn');
  if (ex) ex.onclick = () => { setPresentationChromeVisible(false); render(); };
}

async function openPresentationMode(opts) {
  const root = document.getElementById('presentation-root');
  if (!root) return false;
  setPresentationChromeVisible(true);
  root.innerHTML = `<div class="min-h-screen flex items-center justify-center text-sm text-[var(--muted-foreground)]">載入簡報資料中...</div>`;
  try {
    const res = await fetchSharePayload(opts, false);
    if (!res || !res.ok) {
      renderPresentationBlocked(root, res?.error || '無法載入簡報。', opts.allowExit);
      return true;
    }
    if (res.requiresConfirm) {
      renderPresentationConfirmGate(root, res.meta || {}, async () => {
        try {
          const consumed = await fetchSharePayload(opts, true);
          if (!consumed || !consumed.ok) {
            renderPresentationBlocked(root, consumed?.error || '單次閱覽次數已用完。', opts.allowExit);
            return;
          }
          renderPresentationSlide(root, consumed.share || {}, opts.allowExit);
        } catch (err2) {
          renderPresentationBlocked(root, `開啟失敗：${err2?.message || err2}`, opts.allowExit);
        }
      }, opts.allowExit);
      return true;
    }
    renderPresentationSlide(root, res.share || {}, opts.allowExit);
    return true;
  } catch (err) {
    renderPresentationBlocked(root, `讀取簡報失敗：${err?.message || err}`, opts.allowExit);
    return true;
  }
}

async function checkAndRenderPresentationMode() {
  const opts = parseShareLinkParams();
  if (!opts) return false;
  return openPresentationMode(opts);
}


// Top-level bindings
document.querySelectorAll('[data-tab]').forEach((btn) => {
  btn.onclick = () => { ui.tab = btn.dataset.tab; ui.mobileDetailOpen = false; render(); };
});
document.getElementById('btn-report-top').onclick = openWorkReportModal;
document.getElementById('btn-data-modal').onclick = openDataModal;
document.getElementById('modal-backdrop').onclick = closeModal;
window.addEventListener('online', () => {
  if (isCloudConfigured() && cloudCfg.pendingSync) cloudPush({ silent: true });
});
document.getElementById('file-import').onchange = (e) => {
  const f = e.target.files?.[0];
  if (!f) return;
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const parsed = JSON.parse(String(rd.result));
      if (parsed?.meta?.exportType === 'sanitized_share_safe') {
        showValidationErrorsModal('無法匯入對外去敏版', ['此檔案為「對外去敏版」，不含私密欄位與完整 12 張資料表，不可覆蓋個人主資料庫。']);
        return;
      }
      const isV1Format = parsed && typeof parsed === 'object' && !Array.isArray(parsed) && (parsed.meta?.schemaVersion === '1.0' || REQUIRED_TABLES.some((k) => k in parsed));
      if (isV1Format) {
        const v = validateImportedV1(parsed);
        if (!v.ok) {
          showValidationErrorsModal('v1.0 JSON 結構驗證失敗', v.errors);
          return;
        }
        db = normalizeListingBottomMeta(parsed);
      } else {
        const v = validateLegacyPython(parsed);
        if (!v.ok) {
          showValidationErrorsModal('舊版 JSON 結構驗證失敗', v.errors);
          return;
        }
        db = migrateLegacyPythonJson(parsed);
      }
      ui.selectedListingId = db.listings[0]?.id || null;
      ui.selectedDemandId = db.buyerDemands[0]?.id || null;
      ui.selectedDevId = db.devCases[0]?.id || null;
      ui.selectedHouseId = db.houses[0]?.id || null;
      ui.selectedCommId = db.communities[0]?.id || null;
      ui.selectedContactId = db.contacts[0]?.id || null;
      closeModal(); persist(`已驗證並匯入「${f.name}」`); render();
    } catch (err) {
      showValidationErrorsModal('JSON 解析失敗', [err?.message || '檔案內容不是有效的 JSON 格式。']);
    } finally {
      e.target.value = '';
    }
  };
  rd.readAsText(f, 'utf-8');
};

window.addEventListener('hashchange', () => {
  if (parseShareLinkParams()) checkAndRenderPresentationMode();
});

if (parseShareLinkParams()) {
  checkAndRenderPresentationMode();
} else {
  render();
  updateSaveStatusUI();
  cloudStartupCheck();
}
