// C.C.LIN.房仲作業系統 v2.0.0 — 今日工作台（computeTodayFeed / renderToday / 提醒卡片、現場拍攝快捷與提醒編輯彈窗）

// =========================================================================
// 6. Today Dashboard Pipeline (Spec Section 5.4 — STRICT ORDER!)
// =========================================================================
function ensureAutoReminders() {
  const today = todayStr();
  const now = nowIso();
  const created = [];
  if (!Array.isArray(db.reminders)) db.reminders = [];

  // 1) 委託到期（contract_expiring）：個人在售案（銷售中／收斡議價中）且到期日 <= 14 天 → 建立實體提醒以利同步 Google 行事曆
  (db.listings || []).forEach((l) => {
    if (l.source !== '個人' || !['銷售中', '收斡議價中'].includes(l.status) || !l.contractEnd) return;
    const d = diffDaysFromToday(l.contractEnd);
    if (d === null || d > 14) return;
    const dk = `listing:${l.id}:contract_expiring:${l.contractEnd}`;
    const legacyDk = `listing:${l.id}:contract_expiring`;
    const hasOpen = db.reminders.some((r) =>
      r.status === 'open' && (
        r.dedupKey === dk ||
        r.dedupKey === legacyDk ||
        (r.sourceType === 'listing' && r.sourceId === l.id && r.kind === 'contract_expiring')
      )
    );
    const hasDoneSameEnd = db.reminders.some((r) => r.status === 'done' && r.dedupKey === dk);
    if (hasOpen || hasDoneSameEnd) return;
    const h = getHouse(l.houseId);
    const titleLabel = h?.title || getHouseDisplayTitle(h) || l.id;
    const rem = {
      id: genId('R'),
      sourceType: 'listing',
      sourceId: l.id,
      kind: 'contract_expiring',
      dedupKey: dk,
      title: `${titleLabel}：委託到期提醒（${l.contractEnd}）`,
      dueDate: l.contractEnd,
      dueTime: '',
      gcalEventId: '',
      contactIds: (h?.owners || []).map((o) => o.contactId),
      isContractObligation: true,
      status: 'open',
      snoozeCount: 0,
      originLogId: '',
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    db.reminders.push(rem);
    created.push(rem);
  });

  // 2) 久未聯絡（vip_care）：掃描 daysSince >= careCycleDays 且無未完成 vip_care 提醒者 → 自動建立 P3 提醒
  (db.contacts || []).forEach((c) => {
    if (!c || c.archivedAt) return;
    const perm = typeof normalizeContactPermission === 'function' ? normalizeContactPermission(c.contactPermission) : c.contactPermission;
    const tier = typeof normalizeCareTier === 'function' ? normalizeCareTier(c.careTier) : c.careTier;
    if (['勿擾', '暫緩', '封存', '明確拒聯', '暫停聯繫'].includes(perm)) return;
    if (['無定聯繫', '無定期關懷'].includes(tier)) return;
    const cycle = Number(c.careCycleDays) || 0;
    if (cycle <= 0) return;
    const st = getContactStats(c.id);
    if (st.daysSince === null || st.daysSince < cycle) return;
    const dk = `contact:${c.id}:vip_care`;
    const hasOpen = db.reminders.some((r) =>
      r.status === 'open' && r.kind === 'vip_care' && (r.dedupKey === dk || r.sourceId === c.id || (r.contactIds || []).includes(c.id))
    );
    const completedToday = db.reminders.some((r) =>
      r.status === 'done' && r.kind === 'vip_care' && (r.sourceId === c.id || (r.contactIds || []).includes(c.id)) && String(r.completedAt || '').slice(0, 10) === today
    );
    if (hasOpen || completedToday) return;
    const rem = {
      id: genId('R'),
      sourceType: 'contact',
      sourceId: c.id,
      kind: 'vip_care',
      dedupKey: dk,
      title: `久未聯絡關懷：${c.name}（已 ${st.daysSince} 天未互動・週期 ${cycle} 天）`,
      dueDate: today,
      dueTime: '',
      gcalEventId: '',
      contactIds: [c.id],
      isContractObligation: false,
      status: 'open',
      snoozeCount: 0,
      originLogId: '',
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    db.reminders.push(rem);
    created.push(rem);
  });

  // 3) 生日／日期備註（specialDates[]）：比對每年 MM-DD（支援無出生年），未來 0–3 天內且無同年度 dedupKey 者自動建立 P3 birthday 提醒
  (db.contacts || []).forEach((c) => {
    if (!c || c.archivedAt) return;
    const perm = typeof normalizeContactPermission === 'function' ? normalizeContactPermission(c.contactPermission) : c.contactPermission;
    if (['勿擾', '暫緩', '封存', '明確拒聯', '暫停聯繫'].includes(perm)) return;
    (c.specialDates || []).forEach((sd) => {
      const parts = parseSpecialDateParts(sd);
      if (!parts.month || !parts.day) return;
      const next = getNextAnnualDateDiff(parts.month, parts.day, today);
      if (!next || next.diff < 0 || next.diff > 3) return;
      const mmdd = `${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
      const dk = `contact:${c.id}:birthday:${next.targetYear}:${mmdd}`;
      const existsSameYear = db.reminders.some((r) =>
        r.dedupKey === dk ||
        (r.status === 'open' && r.kind === 'birthday' && (r.sourceId === c.id || (r.contactIds || []).includes(c.id)) && r.dueDate === next.targetDate)
      );
      if (existsSameYear) return;
      const noteLabel = cleanPlaceholder(sd.note) || '生日／紀念日';
      const rem = {
        id: genId('R'),
        sourceType: 'contact',
        sourceId: c.id,
        kind: 'birthday',
        dedupKey: dk,
        title: `🎂 ${c.name}：${noteLabel}（${parts.month}/${parts.day}）`,
        dueDate: next.targetDate,
        dueTime: '',
        gcalEventId: '',
        contactIds: [c.id],
        isContractObligation: false,
        status: 'open',
        snoozeCount: 0,
        originLogId: '',
        completedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      db.reminders.push(rem);
      created.push(rem);
    });
  });

  if (created.length > 0) {
    try {
      if (!db.meta) db.meta = {};
      db.meta.updatedAt = today;
      db.meta.updatedAtMs = Date.now();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
      if (isCloudConfigured()) scheduleAutoCloudPush();
      created.forEach((rem) => {
        if (rem.dueDate) syncReminderToCalendar('upsert', rem);
      });
    } catch (_) {}
  }
  return created;
}

function computeTodayFeed() {
  const today = todayStr();
  ensureAutoReminders();
  const dynamicMatches = evaluateDynamicMatches();
  const uncontactedMatches = dynamicMatches.filter((m) => m.stage === '未通知' && m.score >= 70);

  // Step 1: Collect all open Reminders (including materialized contract_expiring / vip_care / birthday)
  // v1.1.5：排除非個人案（公司／配案）的降價通知與委託到期提醒（含舊版遺留紀錄），不干擾今日待辦
  const candidates = db.reminders
    .filter((r) => {
      if (r.status !== 'open') return false;
      if (r.sourceType === 'listing' && r.sourceId && ['price_drop_notify', 'contract_expiring'].includes(r.kind)) {
        const lst = getListing(r.sourceId);
        if (lst && lst.source !== '個人') return false;
      }
      return true;
    })
    .map((r) => ({ ...r }));

  // Step 2: Permission Filter FIRST (BEFORE priority ranking!)
  const suppressedDndCount = [];
  const permitted = [];
  candidates.forEach((r) => {
    const contacts = (r.contactIds || []).map(getContact).filter(Boolean);
    const isDnd = contacts.some((c) => ['勿擾', '明確拒聯'].includes(c.contactPermission));
    const isPaused = contacts.some((c) => ['暫緩', '封存', '暫停聯繫'].includes(c.contactPermission));
    if (isDnd) {
      if (r.isContractObligation) {
        r._dndContractWarn = true;
        permitted.push(r);
      } else {
        suppressedDndCount.push(r);
      }
      return;
    }
    if (isPaused && ['vip_care', 'birthday', 'price_drop_notify'].includes(r.kind)) {
      return;
    }
    permitted.push(r);
  });

  // Step 3: Dedup by dedupKey & higher-priority suppression
  const seenKeys = new Set();
  const deduped = [];
  permitted.forEach((r) => {
    if (seenKeys.has(r.dedupKey)) return;
    seenKeys.add(r.dedupKey);
    deduped.push(r);
  });

  // Identify buyers who already have a P0 Match reminder due <= today
  const p0BuyerIds = new Set();
  deduped.forEach((r) => {
    const diff = diffDaysFromToday(r.dueDate);
    if (diff !== null && diff <= 1 && r.sourceType === 'match' && ['offer_followup', 'viewing_today', 'viewing_feedback'].includes(r.kind)) {
      (r.contactIds || []).forEach((cid) => p0BuyerIds.add(cid));
    }
  });

  const finalItems = [];
  let convergedCount = 0;
  deduped.forEach((r) => {
    // Assign Priority P0-P3
    const diff = diffDaysFromToday(r.dueDate) ?? 0;
    let priority = 'P2';
    if (['offer_followup', 'viewing_feedback', 'contract_expiring'].includes(r.kind) || (r.kind === 'viewing_today' && diff <= 1)) {
      priority = 'P0';
    } else if (['price_drop_notify', 'owner_report', 'demand_check', 'manual'].includes(r.kind)) {
      priority = 'P1';
    } else if (r.kind === 'dev_followup') {
      const dv = getDevCase(r.sourceId);
      priority = (dv && dv.status === 'A・重點開發') ? 'P1' : 'P2';
    } else if (r.kind === 'field_photo') {
      priority = (r.priority === 'P1') ? 'P1' : 'P2';
    } else if (['letter_next_round', 'community_visit'].includes(r.kind)) {
      priority = 'P2';
    } else if (['vip_care', 'birthday'].includes(r.kind)) {
      priority = 'P3';
    }

    // Suppress routine P1 demand_check if same buyer has P0 match task today
    if (r.kind === 'demand_check' && diff <= 0 && (r.contactIds || []).some((cid) => p0BuyerIds.has(cid))) {
      convergedCount++;
      return;
    }

    // Only show due <= 3 days in Today view (future items stay out of today noise)
    finalItems.push({ ...r, priority, diff });
  });

  // Unique active Today items (overdue or due <= 0 for today count; keep upcoming 1-3d in priority view)
  const pOrder = { P0: 0, P1: 1, P2: 2, P3: 3 };
  finalItems.sort((a, b) => (pOrder[a.priority] - pOrder[b.priority]) || (a.diff - b.diff));

  // P0 display window MUST be evaluated by event kind (never a single diff <= 1 cap!)
  const isP0Visible = (x) => {
    if (x.priority !== 'P0') return false;
    if (x.kind === 'contract_expiring') return x.diff <= 14;
    if (x.kind === 'viewing_today') return x.diff <= 1;
    if (x.kind === 'offer_followup') return x.diff <= 1;
    if (x.kind === 'viewing_feedback') return x.diff <= 0;
    return x.diff <= 1;
  };

  const buckets = {
    P0: finalItems.filter(isP0Visible),
    P1: finalItems.filter((x) => x.priority === 'P1' && x.diff <= 3),
    P2: finalItems.filter((x) => x.priority === 'P2' && x.diff <= 3),
    P3: finalItems.filter((x) => x.priority === 'P3' && x.diff <= 3),
  };
  const overdueLens = finalItems.filter((x) => x.diff < 0).sort((a, b) => (pOrder[a.priority] - pOrder[b.priority]) || (a.diff - b.diff));
  // Unique count across buckets (each Reminder counted ONCE)
  const uniqueIds = new Set([...buckets.P0, ...buckets.P1, ...buckets.P2, ...buckets.P3].map((x) => x.id));
  // Items scheduled beyond the 3-day Today window (e.g. snoozed via「下週」+7d)
  const upcomingItems = finalItems
    .filter((x) => !uniqueIds.has(x.id) && x.diff > 0)
    .sort((a, b) => (a.diff - b.diff) || (pOrder[a.priority] - pOrder[b.priority]));

  return {
    buckets,
    overdueLens,
    upcomingItems,
    uniqueTotalCount: uniqueIds.size,
    uncontactedMatches,
    suppressedDndCount: suppressedDndCount.length,
    convergedCount,
  };
}

// =========================================================================
// 7. Render: 1. 今日 (Dashboard)
// =========================================================================
function renderReminderCard(r) {
  const due = dueBadge(r.dueDate);
  const stale = (r.snoozeCount || 0) >= 3;
  const pCls = r.priority === 'P0' ? 'tint-error' : r.priority === 'P1' ? 'tint-warning' : r.priority === 'P2' ? 'tint-primary' : 'tint-muted';
  const srcLabel = {
    match: '配對', listing: '庫存', demand: '買方需求', devCase: '開發單', community: '社區', contact: '關係', standalone: '雜項',
  }[r.sourceType] || '任務';

  return `
    <div class="bg-[var(--card)] border ${r.priority === 'P0' ? 'border-error-soft' : 'border-[var(--border)]'} rounded-xl p-3 space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-1.5">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="px-2 py-0.5 rounded-full text-xs font-bold ${pCls}">${r.priority}</span>
          <span class="px-2 py-0.5 rounded-full text-xs font-semibold tint-muted">${srcLabel}</span>
          <span class="px-2 py-0.5 rounded-full text-xs font-semibold ${due.cls}">${esc(due.text)}</span>
          ${r.diff > 3 && r.dueDate ? `<span class="px-2 py-0.5 rounded-full text-xs font-semibold tint-primary">📅 ${esc(r.dueDate)}</span>` : ''}
          ${r.dueTime ? `<span class="px-2 py-0.5 rounded-full text-xs font-semibold tint-primary">⏰ ${esc(r.dueTime)}</span>` : (r.dueDate ? `<span class="px-2 py-0.5 rounded-full text-xs font-medium tint-muted" title="未指定時間，同步至 Google 行事曆預設 21:00–21:30">🌙 21:00</span>` : '')}
          ${r.gcalEventId ? `<span class="px-1.5 py-0.5 rounded-full text-[11px] font-semibold tint-success" title="已同步至「CRM 待辦」副行事曆">📆</span>` : ''}
          ${r.kind === 'field_photo' ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold tint-accent">📸 現場拍攝</span>` : ''}
          ${r._dndContractWarn ? `<span class="px-2 py-0.5 rounded-full text-xs font-bold tint-error">⚠ 契約義務／對方拒聯</span>` : ''}
        </div>
        ${r.snoozeCount > 0 ? `<span class="text-xs text-[var(--muted-foreground)]">已延 ${r.snoozeCount} 次</span>` : ''}
      </div>
      <div class="text-sm font-bold leading-snug">${esc(r.title)}</div>
      ${stale ? `
        <div class="px-2.5 py-1.5 rounded-lg tint-warning text-xs">
          💡 已連續延後 ${r.snoozeCount} 次：建議評估是否改為「暫緩」、調整條件或結案，避免假待辦累積。
        </div>
      ` : ''}
      <div class="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[var(--card-border)]">
        <button data-act="complete-rem" data-id="${r.id}" class="px-2.5 py-1 rounded-lg text-xs font-bold bg-[var(--primary)] text-[var(--primary-foreground)]">完成回寫</button>
        ${!r.isVirtual ? `
          <button data-act="snooze-rem" data-id="${r.id}" data-days="1" class="px-2 py-1 rounded-lg text-xs border border-[var(--border)] hover:border-[var(--primary)]">明天</button>
          <button data-act="snooze-rem" data-id="${r.id}" data-days="3" class="px-2 py-1 rounded-lg text-xs border border-[var(--border)] hover:border-[var(--primary)]">3天</button>
          <button data-act="snooze-rem" data-id="${r.id}" data-days="7" class="px-2 py-1 rounded-lg text-xs border border-[var(--border)] hover:border-[var(--primary)]">下週</button>
          <button data-act="open-edit-rem" data-id="${r.id}" class="px-2 py-1 rounded-lg text-xs font-semibold border border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--primary)] hover:text-[var(--primary)]">編輯</button>
          <button data-act="del-rem" data-id="${r.id}" class="px-2 py-1 rounded-lg text-xs font-semibold btn-danger-outline">刪除</button>
        ` : ''}
        ${r.kind === 'field_photo' && typeof cloudCfg !== 'undefined' && /^https?:\/\//i.test(String(cloudCfg.scoutAppUrl || '').trim()) ? `
          <a href="${esc(String(cloudCfg.scoutAppUrl).trim())}" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1 rounded-lg text-xs font-bold tint-primary border border-primary-soft hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] whitespace-nowrap">開啟隨手拍 ↗</a>
        ` : ''}
        ${r.sourceType !== 'standalone' ? `
          <button data-act="jump-entity" data-type="${r.sourceType}" data-id="${r.sourceId}" class="px-2 py-1 rounded-lg text-xs font-semibold text-[var(--primary)] hover:underline ml-auto">前往對象 →</button>
        ` : ''}
      </div>
    </div>
  `;
}

function renderBucket(key, title, items, cap) {
  if (!items.length) return '';
  const expanded = cap === null || ui.todayExpanded[key];
  const shown = expanded ? items : items.slice(0, cap);
  const hiddenCount = items.length - shown.length;
  return `
    <section class="space-y-2">
      <div class="flex items-center justify-between gap-2">
        <h3 class="font-bold text-sm">${title}</h3>
        <span class="text-xs text-[var(--muted-foreground)]">${items.length} 筆</span>
      </div>
      <div class="space-y-2">${shown.map(renderReminderCard).join('')}</div>
      ${hiddenCount > 0 ? `<button data-act="toggle-bucket" data-key="${key}" class="w-full py-2 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]">展開其餘 ${hiddenCount} 筆</button>` : (cap !== null && items.length > cap ? `<button data-act="toggle-bucket" data-key="${key}" class="w-full py-1.5 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)]">收合清單</button>` : '')}
    </section>
  `;
}

function renderToday() {
  const f = computeTodayFeed();
  const fullMatches = f.uncontactedMatches.filter((m) => m.role === '全泡').length;
  const doneReminders = (db.reminders || [])
    .filter((r) => r.status === 'done')
    .sort((a, b) => String(b.completedAt || b.updatedAt || '').localeCompare(String(a.completedAt || a.updatedAt || '')));
  const fmtDoneTime = (iso) => {
    if (!iso) return '—';
    try { return new Date(iso).toLocaleString('zh-TW', { hour12: false }); } catch (_) { return String(iso).slice(0, 16).replace('T', ' '); }
  };

  return `
    <div class="space-y-3">
      <!-- Sticky Top Controls: Filter Tabs + Compact Quick Add Form -->
      <div class="page-sticky-head -mx-3 px-3 sm:-mx-5 sm:px-5 -mt-1.5 pt-1.5 pb-2.5 border-b border-[var(--card-border)] space-y-2">
        <!-- Filter & Status Bar -->
        <div class="flex flex-wrap items-center justify-between gap-1.5 text-xs">
          <div class="inline-flex bg-[var(--card)] border border-[var(--border)] rounded-lg p-0.5 overflow-x-auto no-scrollbar max-w-full">
            <button data-act="toggle-today-view" data-view="priority" class="px-2.5 sm:px-3 py-1 rounded-md font-semibold whitespace-nowrap ${ui.todayView === 'priority' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}">全部待辦</button>
            <button data-act="toggle-today-view" data-view="overdue" class="px-2.5 sm:px-3 py-1 rounded-md font-semibold whitespace-nowrap ${ui.todayView === 'overdue' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}">已逾期 (${f.overdueLens.length})</button>
            <button data-act="toggle-today-view" data-view="upcoming" class="px-2.5 sm:px-3 py-1 rounded-md font-semibold whitespace-nowrap ${ui.todayView === 'upcoming' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}">下週排程 (${f.upcomingItems.length})</button>
            <button data-act="toggle-today-view" data-view="done" class="px-2.5 sm:px-3 py-1 rounded-md font-semibold whitespace-nowrap ${ui.todayView === 'done' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}">已完成 (${doneReminders.length})</button>
          </div>
          ${(f.suppressedDndCount || f.convergedCount) ? `
            <div class="flex flex-wrap gap-1.5 text-[11px] text-[var(--muted-foreground)]">
              ${f.suppressedDndCount ? `<span class="px-2 py-0.5 rounded-full tint-error">略過 ${f.suppressedDndCount} 筆拒聯</span>` : ''}
              ${f.convergedCount ? `<span class="px-2 py-0.5 rounded-full tint-primary">合併 ${f.convergedCount} 筆重複</span>` : ''}
            </div>
          ` : ''}
        </div>

        <!-- Quick standalone chore (compact single-row + collapsible date/time) -->
        <form id="form-standalone-rem" class="space-y-1.5">
          <div class="flex items-center gap-1.5">
            <input id="inp-standalone-rem" type="text" placeholder="新增待辦事項..." class="flex-1 min-w-0 bg-[var(--card)]" />
            <button type="button" id="btn-toggle-rem-dt" class="px-2.5 py-2 rounded-lg text-xs font-semibold border ${ui.todayFormDateOpen ? 'border-[var(--primary)] tint-primary' : 'border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:border-[var(--primary)]'} shrink-0 whitespace-nowrap" title="設定到期日與時間（未填時間預設 21:00）">📅 今天</button>
            <button type="submit" class="px-3 py-2 rounded-lg text-xs font-bold btn-primary shrink-0 whitespace-nowrap">＋ 加入</button>
          </div>
          <div id="standalone-dt-row" class="${ui.todayFormDateOpen ? 'grid' : 'hidden'} grid-cols-2 sm:flex sm:items-center gap-1.5 p-2 rounded-xl bg-[var(--card)] border border-[var(--border)]">
            <input id="inp-standalone-date" type="date" value="${todayStr()}" title="到期日" class="min-w-0 sm:w-40 bg-[var(--background)]" />
            <input id="inp-standalone-time" type="time" title="指定時間（選填・未填預設 21:00）" class="min-w-0 sm:w-32 bg-[var(--background)]" />
            <span class="col-span-2 sm:col-span-1 text-[11px] text-[var(--muted-foreground)] sm:ml-1">未填時間預設排當天 21:00</span>
          </div>
        </form>
      </div>

      <!-- Compact Single-Row 4-Col KPI Bar -->
      <div class="grid grid-cols-4 gap-1.5 sm:gap-2.5">
        <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl px-2 py-1.5 sm:px-3 sm:py-2 text-center sm:text-left">
          <div class="text-[11px] sm:text-xs text-[var(--muted-foreground)] whitespace-nowrap truncate">急件</div>
          <div class="text-lg sm:text-xl font-bold leading-tight tabular-nums ${f.buckets.P0.length ? 'text-[var(--error)]' : ''}">${f.buckets.P0.length}</div>
        </div>
        <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl px-2 py-1.5 sm:px-3 sm:py-2 text-center sm:text-left">
          <div class="text-[11px] sm:text-xs text-[var(--muted-foreground)] whitespace-nowrap truncate">待辦</div>
          <div class="text-lg sm:text-xl font-bold leading-tight tabular-nums">${f.uniqueTotalCount}</div>
        </div>
        <button data-act="toggle-today-view" data-view="${ui.todayView === 'overdue' ? 'priority' : 'overdue'}" class="text-center sm:text-left bg-[var(--card)] border ${ui.todayView === 'overdue' ? 'border-[var(--error)]' : 'border-[var(--border)]'} rounded-xl px-2 py-1.5 sm:px-3 sm:py-2 card-hover">
          <div class="text-[11px] sm:text-xs text-[var(--muted-foreground)] whitespace-nowrap truncate">逾期</div>
          <div class="text-lg sm:text-xl font-bold leading-tight tabular-nums ${f.overdueLens.length ? 'text-[var(--warning)]' : ''}">${f.overdueLens.length}</div>
        </button>
        <button data-act="go-sales-match" class="text-center sm:text-left bg-[var(--card)] border border-[var(--border)] rounded-xl px-2 py-1.5 sm:px-3 sm:py-2 card-hover">
          <div class="text-[11px] sm:text-xs text-[var(--muted-foreground)] whitespace-nowrap truncate">配對</div>
          <div class="text-lg sm:text-xl font-bold leading-tight tabular-nums text-[var(--primary)]">${f.uncontactedMatches.length}</div>
        </button>
      </div>

      ${ui.todayView === 'overdue' ? `
        <section class="space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="font-bold text-sm">已逾期項目</h3>
            ${f.overdueLens.length ? `<button data-act="batch-snooze-overdue" class="px-2.5 py-1 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]">全部延至明天</button>` : ''}
          </div>
          ${f.overdueLens.length === 0
            ? `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-6 text-center text-xs text-[var(--muted-foreground)]">目前沒有逾期的事。</div>`
            : renderBucket('OV', '最急逾期項目', f.overdueLens, 3)}
        </section>
      ` : ui.todayView === 'upcoming' ? `
        <section class="space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="font-bold text-sm">📅 下週排程（共 ${f.upcomingItems.length} 筆）</h3>
          </div>
          ${f.upcomingItems.length === 0
            ? `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-6 text-center text-xs text-[var(--muted-foreground)]">目前沒有下週排程待辦。按「下週」延後後會保留在這裡。</div>`
            : `<div class="space-y-2">${f.upcomingItems.map(renderReminderCard).join('')}</div>`}
        </section>
      ` : ui.todayView === 'done' ? `
        <section class="space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="font-bold text-sm">✓ 已完成待辦（共 ${doneReminders.length} 筆）</h3>
          </div>
          ${doneReminders.length === 0
            ? `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-6 text-center text-xs text-[var(--muted-foreground)]">目前尚無已完成的待辦事項。</div>`
            : `
              <div class="space-y-2">
                ${doneReminders.map((r) => {
                  const cNames = (r.contactIds || []).map((cid) => getContact(cid)?.name).filter(Boolean).join('、');
                  const canJump = r.sourceType && r.sourceType !== 'standalone' && r.sourceId;
                  return `
                    <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div class="space-y-1 min-w-0">
                        <div class="flex flex-wrap items-center gap-1.5">
                          <span class="px-2 py-0.5 rounded-full text-[11px] font-bold tint-success shrink-0">✓ 已完成</span>
                          <span class="font-bold text-sm text-[var(--foreground)] break-words">${esc(r.title)}</span>
                        </div>
                        <div class="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[var(--muted-foreground)]">
                          <span>原到期日：${esc(r.dueDate || '—')}</span>
                          <span>完成時間：${esc(fmtDoneTime(r.completedAt || r.updatedAt))}</span>
                          ${cNames ? `<span>對象：${esc(cNames)}</span>` : ''}
                        </div>
                      </div>
                      <div class="flex flex-wrap items-center gap-1.5 shrink-0">
                        ${canJump ? `<button type="button" data-act="jump-entity" data-type="${esc(r.sourceType)}" data-id="${esc(r.sourceId)}" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold tint-primary hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] whitespace-nowrap">前往對象 →</button>` : ''}
                        <button type="button" data-act="reopen-rem" data-id="${esc(r.id)}" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)] whitespace-nowrap">↩ 復原為待辦</button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
        </section>
      ` : `
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
          <div class="lg:col-span-2 space-y-5">
            ${renderBucket('P0', '急件｜馬上處理', f.buckets.P0, null)}

            ${f.uncontactedMatches.length ? `
              <div class="bg-[var(--card)] border border-primary-soft rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2">
                <div class="space-y-0.5">
                  <div class="font-bold text-sm text-[var(--primary)]">⇄ 目前有 ${f.uncontactedMatches.length} 筆未通知配對</div>
                  <div class="text-xs text-[var(--muted-foreground)]">含 ${fullMatches} 筆全泡（雙邊）機會</div>
                </div>
                <button data-act="go-sales-match" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--primary)] text-[var(--primary-foreground)] shrink-0">前往配對 →</button>
              </div>
            ` : ''}

            ${renderBucket('P1', '重要｜今日推進', f.buckets.P1, 6)}
            ${renderBucket('P2', '開發與社區', f.buckets.P2, 3)}
            ${renderBucket('P3', '客戶關懷', f.buckets.P3, 3)}
            ${renderBucket('UP', '📅 下週排程', f.upcomingItems, 3)}
          </div>

          <!-- Side summary: Coexistence Conflicts & Active Stats -->
          <aside class="space-y-3">
            <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5 space-y-2">
              <div class="font-bold text-sm">目前總覽</div>
              <div class="grid grid-cols-2 gap-2 text-xs">
                <div class="p-2 rounded-lg bg-[var(--background)]">在售庫存 <b>${db.listings.filter((l) => ['銷售中', '收斡議價中'].includes(l.status)).length}</b></div>
                <div class="p-2 rounded-lg bg-[var(--background)]">進行中買方 <b>${db.buyerDemands.filter((d) => ['急尋積極', '正常看屋'].includes(d.status)).length}</b></div>
                <div class="p-2 rounded-lg bg-[var(--background)]">開發追蹤 <b>${db.devCases.filter((d) => !['已簽回', '結案／無意願'].includes(d.status)).length}</b></div>
                <div class="p-2 rounded-lg bg-[var(--background)]">人脈總數 <b>${db.contacts.length}</b></div>
              </div>
            </div>
            ${db.houses.map((h) => renderConflictBanner(h.id)).filter(Boolean).join('')}
          </aside>
        </div>
      `}
    </div>
  `;
}


function openCompleteReminderModal(remId) {
  const r = byId(db.reminders, remId);
  if (!r) return;
  if (r.kind === 'letter_next_round' && r.sourceType === 'devCase') { openLetterModal(r.sourceId); return; }
  const targetContact = (r.sourceType === 'contact' ? getContact(r.sourceId) : null) || (r.contactIds || []).map(getContact).find(Boolean) || null;
  const vipCycleDays = (targetContact && Number(targetContact.careCycleDays) > 0) ? Number(targetContact.careCycleDays) : 60;
  const defaultNextDays = r.kind === 'vip_care' ? vipCycleDays : r.kind === 'owner_report' ? 7 : 0;
  openModal(`
    <form id="f-comp" class="space-y-3">
      <div class="flex items-center justify-between"><h3 class="font-bold text-base">完成任務並回寫原始資料</h3><button type="button" id="m-close">✕</button></div>
      <div class="text-xs font-bold">${esc(r.title)}</div>
      <label class="text-xs space-y-1 block"><span>完成備註（寫入統一 ActivityLog）</span><textarea id="cm-note" rows="3" placeholder="例：已通話確認，下次一週後再聯繫..." required></textarea></label>
      <label class="text-xs space-y-1 block"><span>自動排下次提醒（天數後，留空或 0 不排）${r.kind === 'vip_care' && targetContact ? `（預設依 ${esc(targetContact.name)} 關懷週期 ${vipCycleDays} 天）` : ''}</span><input id="cm-next" type="number" value="${defaultNextDays}" /></label>
      <button type="submit" class="w-full py-2.5 rounded-xl text-sm font-bold bg-[var(--primary)] text-[var(--primary-foreground)]">標記完成並寫入 ActivityLog</button>
    </form>
  `);
  document.getElementById('m-close').onclick = closeModal;
  document.getElementById('f-comp').onsubmit = (e) => {
    e.preventDefault();
    const note = document.getElementById('cm-note').value.trim();
    const logId = genId('AL');
    const houseId = r.sourceType === 'listing' ? getListing(r.sourceId)?.houseId : r.sourceType === 'devCase' ? getDevCase(r.sourceId)?.houseId : '';
    const commId = r.sourceType === 'community' ? r.sourceId : (houseId ? (getHouse(houseId)?.communityId || '') : '');
    db.activityLogs.push({ id: logId, date: todayStr(), type: r.kind === 'vip_care' ? '節日問候／行情' : '電話／LINE', direction: '主動聯繫', note: `【完成提醒】${note}`, contactIds: r.contactIds || [], houseId: houseId || '', communityId: commId, refType: r.sourceType, refId: r.sourceId, isSystem: false, createdAt: nowIso() });
    const completedSnap = { ...r };
    r.status = 'done'; r.completedAt = nowIso(); r.updatedAt = nowIso(); r.gcalEventId = '';
    syncReminderToCalendar('delete', completedSnap);
    const nextDays = Number(document.getElementById('cm-next').value) || 0;
    if (nextDays > 0 && r.sourceType !== 'standalone') {
      const nextRem = { id: genId('R'), sourceType: r.sourceType, sourceId: r.sourceId, kind: r.kind, ...(r.priority ? { priority: r.priority } : {}), dedupKey: r.dedupKey, title: r.title, dueDate: addDays(todayStr(), nextDays), dueTime: r.dueTime || '', gcalEventId: '', contactIds: r.contactIds || [], isContractObligation: r.isContractObligation, status: 'open', snoozeCount: 0, originLogId: logId, completedAt: null, createdAt: nowIso(), updatedAt: nowIso() };
      db.reminders.push(nextRem);
      syncReminderToCalendar('upsert', nextRem);
    }
    closeModal();
    persist('已完成任務並回寫 ActivityLog');
    render();
  };
}

function openEditReminderModal(remId) {
  const r = byId(db.reminders, remId);
  if (!r) return;
  openModal(`
    <form id="f-edit-rem" class="space-y-3">
      <div class="flex items-center justify-between">
        <h3 class="font-bold text-base">✏ 編輯進行中待辦</h3>
        <button type="button" id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)]">✕</button>
      </div>
      <label class="text-xs space-y-1 block">
        <span class="font-semibold">待辦標題／內容</span>
        <input id="er-title" type="text" value="${esc(r.title || '')}" required />
      </label>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <label class="text-xs space-y-1 block">
          <span class="font-semibold">到期日期</span>
          <input id="er-due" type="date" value="${esc(r.dueDate || todayStr())}" required />
        </label>
        <label class="text-xs space-y-1 block">
          <span class="font-semibold">指定時間（選填・未填預設 21:00）</span>
          <input id="er-time" type="time" value="${esc(r.dueTime || '')}" />
        </label>
      </div>
      <div class="text-[11px] text-[var(--muted-foreground)] bg-[var(--background)] border border-[var(--card-border)] rounded-lg px-2.5 py-1.5">
        📆 已連線雲端時會自動同步至獨立「CRM 待辦」副行事曆（有填時間排該時段 30 分鐘；未填排當天 21:00–21:30）。
      </div>
      <div class="flex justify-end gap-2 pt-1">
        <button type="button" id="er-cancel" class="px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--border)]">取消</button>
        <button type="submit" class="px-4 py-2 rounded-xl text-xs font-bold btn-primary">儲存修改</button>
      </div>
    </form>
  `);
  document.getElementById('m-close').onclick = closeModal;
  document.getElementById('er-cancel').onclick = closeModal;
  document.getElementById('f-edit-rem').onsubmit = (e) => {
    e.preventDefault();
    const title = document.getElementById('er-title').value.trim();
    const dueDate = document.getElementById('er-due').value.trim();
    const dueTime = normalizeDueTime(document.getElementById('er-time').value);
    if (!title || !dueDate) return;
    r.title = title;
    r.dueDate = dueDate;
    r.dueTime = dueTime;
    r.updatedAt = nowIso();
    syncReminderToCalendar('upsert', r);
    closeModal();
    persist('已更新待辦事項');
    render();
  };
}
