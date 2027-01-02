// C.C.LIN.房仲作業系統 v1.1.9 — 互動時間軸、可搜尋選擇器與 @ 四方雙向連動

function classifyListingLogCategory(l) {
  if (!l) return 'intel';
  if (['買方帶看', '出價斡旋', '屋主回報', '面談／拜訪'].includes(l.type) || l.refType === 'match') return 'field';
  if (l.direction === '內部紀錄' || ['調閱謄本／實價', '狀態異動'].includes(l.type) || l.isSystem) return 'intel';
  const txt = String(l.note || '');
  if (/(帶看|看屋|出價|斡旋|要約|簽約|議價|買方)/.test(txt)) return 'field';
  return 'intel';
}

function renderActivityTimeline(refType, refId, houseId) {
  const matchedLogs = (db.activityLogs || []).filter((l) => {
    if (refType === 'contact') {
      return (l.contactIds || []).includes(refId) || (l.refType === 'contact' && l.refId === refId);
    }
    if (refType === 'community') {
      return l.communityId === refId || (l.refType === 'community' && l.refId === refId);
    }
    if (refType === 'house') {
      return l.houseId === refId || (l.refType === 'house' && l.refId === refId);
    }
    if (refType === 'listing') {
      return l.listingId === refId
        || (l.refType === 'listing' && l.refId === refId)
        || (houseId && l.houseId === houseId);
    }
    if (refType === 'devCase') {
      return (l.refType === 'devCase' && l.refId === refId)
        || (houseId && l.houseId === houseId);
    }
    return (l.refType === refType && l.refId === refId) || (houseId && l.houseId === houseId);
  });

  // Build unified timeline entries
  let entries = matchedLogs.map((l) => ({
    kind: 'log',
    id: l.id,
    date: l.date || '',
    type: l.type || '互動',
    direction: l.direction || '',
    note: l.note || '',
    viewerLabel: String(l.viewerLabel || '').trim(),
    contactIds: Array.isArray(l.contactIds) ? l.contactIds : [],
    houseId: l.houseId || '',
    communityId: l.communityId || (l.refType === 'community' ? l.refId : ''),
    listingId: l.listingId || (l.refType === 'listing' ? l.refId : ''),
    raw: l,
  }));

  // Integrate legacy letterHistory into House / DevCase timeline without duplicating synced activityLogs
  if (refType === 'devCase' || refType === 'house') {
    const letterRows = (db.letterHistory || []).filter((lh) => (
      (refType === 'devCase' && lh.devCaseId === refId)
      || (houseId && lh.houseId === houseId)
      || (refType === 'house' && lh.houseId === refId)
    ));
    letterRows.forEach((lh) => {
      const alreadyInLog = matchedLogs.some((l) => (
        l.type === '寄開發信'
        && l.date === lh.sentAt
        && String(l.note || '').includes(`第 ${lh.round} 輪`)
      ));
      if (!alreadyInLog) {
        const h = getHouse(lh.houseId);
        entries.push({
          kind: 'letter',
          id: lh.id,
          date: lh.sentAt || '',
          type: '寄開發信',
          direction: `第 ${lh.round} 輪`,
          note: `寄出第 ${lh.round} 輪開發信${lh.templateVersion ? `（${lh.templateVersion}）` : ''}至 ${lh.sentAddress || '未註明地址'}${lh.replied ? '｜✓ 已回電' : '｜未回電'}${lh.responseNote ? `：${lh.responseNote}` : ''}`,
          viewerLabel: '',
          contactIds: (h?.owners || []).map((o) => o.contactId),
          houseId: lh.houseId || '',
          communityId: h?.communityId || '',
          listingId: '',
          raw: lh,
        });
      }
    });
  }

  const totalCount = entries.length;
  const letterCount = entries.filter((e) => e.kind === 'letter' || e.type === '寄開發信').length;
  const intelCount = entries.filter((e) => e.kind === 'log' && classifyListingLogCategory(e.raw) === 'intel').length;
  const fieldCount = entries.filter((e) => e.kind === 'log' && classifyListingLogCategory(e.raw) === 'field').length;

  // Apply page-specific timeline filter
  if (refType === 'devCase' && ui.devTimelineFilter === 'letter') {
    entries = entries.filter((e) => e.kind === 'letter' || e.type === '寄開發信');
  } else if (refType === 'listing' && ui.listingTimelineFilter === 'intel') {
    entries = entries.filter((e) => e.kind === 'log' && classifyListingLogCategory(e.raw) === 'intel');
  } else if (refType === 'listing' && ui.listingTimelineFilter === 'field') {
    entries = entries.filter((e) => e.kind === 'log' && classifyListingLogCategory(e.raw) === 'field');
  }

  entries.sort((a, b) => {
    const byDate = String(b.date || '').localeCompare(String(a.date || ''));
    if (byDate !== 0) return byDate;
    return String(b.raw?.createdAt || '').localeCompare(String(a.raw?.createdAt || ''));
  });

  const devPill = (val, lbl) => `<button type="button" data-act="set-dev-tl-filter" data-val="${val}" class="px-2.5 py-0.5 rounded-full text-[11px] font-bold transition ${ui.devTimelineFilter === val ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)]'}">${lbl}</button>`;
  const listPill = (val, lbl) => `<button type="button" data-act="set-listing-tl-filter" data-val="${val}" class="px-2.5 py-0.5 rounded-full text-[11px] font-bold transition ${ui.listingTimelineFilter === val ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)]'}">${lbl}</button>`;

  return `
    <section class="pt-4 border-t border-[var(--card-border)] space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="px-2 py-0.5 rounded-md text-[11px] font-bold tint-primary">歷史交流</span>
          <span class="font-bold text-xs">互動紀錄（${entries.length}${entries.length !== totalCount ? ` / ${totalCount}` : ''}）</span>
        </div>
        ${refType === 'devCase' ? `
          <div class="flex flex-wrap items-center gap-1.5">
            ${devPill('all', `全部 (${totalCount})`)}
            ${devPill('letter', `只看開發信 (${letterCount})`)}
          </div>
        ` : refType === 'listing' ? `
          <div class="flex flex-wrap items-center gap-1.5">
            ${listPill('all', `全部 (${totalCount})`)}
            ${listPill('intel', `情報／同事 (${intelCount})`)}
            ${listPill('field', `實戰／帶看 (${fieldCount})`)}
          </div>
        ` : ''}
      </div>

      ${entries.length === 0 ? `<div class="text-xs text-[var(--muted-foreground)] py-2">尚無符合條件的互動紀錄。</div>` : entries.map((item) => {
        const linkedContacts = (item.contactIds || []).map((cid) => getContact(cid)).filter(Boolean);
        const linkedComm = item.communityId ? getComm(item.communityId) : null;
        const linkedHouse = item.houseId ? getHouse(item.houseId) : null;
        const linkedListing = item.listingId ? getListing(item.listingId) : null;
        const linkedListingHouse = linkedListing ? getHouse(linkedListing.houseId) : null;
        const rawNoteStr = String(item.note || '');
        const legacyMidMatch = rawNoteStr.match(/【(?:隨手拍轉入開發|關聯隨手拍)】\s*([A-Za-z0-9_-]+)/)
          || rawNoteStr.match(/【掃街脈絡・([A-Za-z0-9_-]+)】/);
        const scoutMid = String(
          item.raw?.scoutMissionId
          || (item.raw?.refType === 'scoutMission' ? item.raw?.refId : '')
          || (legacyMidMatch ? legacyMidMatch[1] : '')
        ).trim();
        const folderMatch = rawNoteStr.match(/https?:\/\/drive\.google\.com\/[^\s\n]+/);
        const scoutFolderUrl = String(item.raw?.folderUrl || (folderMatch ? folderMatch[0] : '')).trim();
        const validFolderUrl = /^https?:\/\//i.test(scoutFolderUrl) ? scoutFolderUrl : '';
        const hasTags = linkedContacts.length || item.viewerLabel || linkedComm || linkedHouse || linkedListing || scoutMid || validFolderUrl;

        return `
          <div class="p-2.5 rounded-lg bg-[var(--background)] border border-[var(--card-border)] text-xs space-y-1.5">
            <div class="flex items-start justify-between gap-2">
              <div class="flex flex-wrap items-center gap-1.5 min-w-0">
                <span class="font-semibold">${esc(item.date)}</span>
                <span class="px-1.5 py-0.5 rounded tint-primary font-semibold">${esc(item.type)}</span>
                ${item.direction ? `<span class="text-[var(--muted-foreground)]">${esc(item.direction)}</span>` : ''}
              </div>
              ${item.kind === 'log' ? `<button type="button" data-act="attach-log-contact" data-id="${item.id}" class="px-2 py-0.5 rounded-lg text-[11px] font-bold tint-success border border-primary-soft hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] shrink-0 whitespace-nowrap">✎ 編輯</button>` : `<span class="px-1.5 py-0.5 rounded text-[11px] tint-muted shrink-0">舊開發信</span>`}
            </div>
            ${hasTags ? `
              <div class="flex flex-wrap items-center gap-1.5">
                ${linkedContacts.map((c) => `<button type="button" data-act="jump-entity" data-type="contact" data-id="${c.id}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--card)] border border-primary-soft text-[var(--primary)] font-semibold hover:bg-[var(--primary-light)]">👤 ${esc(c.name)}</button>`).join('')}
                ${item.viewerLabel ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full tint-warning font-semibold">📝 對象：${esc(item.viewerLabel)}</span>` : ''}
                ${linkedComm ? `<button type="button" data-act="jump-entity" data-type="community" data-id="${linkedComm.id}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] font-semibold hover:border-[var(--primary)] hover:text-[var(--primary)]">🏢 ${esc(linkedComm.title)}</button>` : ''}
                ${linkedHouse ? `<button type="button" data-act="jump-entity" data-type="house" data-id="${linkedHouse.id}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] font-semibold hover:border-[var(--primary)] hover:text-[var(--primary)]">🏠 ${esc(getHouseDisplayTitle(linkedHouse))}</button>` : ''}
                ${linkedListing ? `<button type="button" data-act="jump-entity" data-type="listing" data-id="${linkedListing.id}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--card)] border border-[var(--border)] text-[var(--primary)] font-semibold hover:border-[var(--primary)]">📄 ${esc(linkedListing.source)}案・${esc(linkedListingHouse?.title || linkedListing.id)} (${linkedListing.priceAsk}萬)</button>` : ''}
                ${scoutMid ? `<button type="button" data-act="jump-scout" data-mid="${esc(scoutMid)}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--card)] border border-primary-soft text-[var(--primary)] font-semibold hover:bg-[var(--primary-light)]">📸 隨手拍 ${esc(scoutMid)} →</button>` : ''}
                ${validFolderUrl ? `<a href="${esc(validFolderUrl)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--card)] border border-[var(--border)] text-[var(--primary)] font-semibold hover:border-[var(--primary)]">📂 開雲端資料夾 ↗</a>` : ''}
              </div>
            ` : ''}
            <div class="leading-relaxed whitespace-pre-wrap">${esc(item.note)}</div>
          </div>
        `;
      }).join('')}
    </section>
  `;
}


function buildHousePickerItems(excludeIds = []) {
  const ex = new Set(excludeIds);
  return db.houses
    .filter((h) => !ex.has(h.id))
    .map((h) => {
      const tag = getHouseAssetTag(h);
      const fullAddr = `${h.city || ''}${h.district || ''}${h.addressRaw || ''}`;
      return {
        id: h.id,
        title: h.title || tag.code,
        sub: `${tag.code}${h.parkingType && h.parkingType !== '無' ? ` · ${h.parkingType}車位` : ''}${h.buildingRegNo ? ` · 建號 ${h.buildingRegNo}` : ''}`,
        searchFields: [h.title, h.city, h.district, h.addressRaw, fullAddr, h.buildingRegNo, h.parkingType, h.parkingNote, h.buildingType],
        roles: [],
      };
    });
}

function buildContactPickerItems(excludeIds = []) {
  const ex = new Set(excludeIds);
  return db.contacts
    .filter((c) => !ex.has(c.id))
    .map((c) => {
      const allRoles = getEffectiveContactRoles(c);
      const firstPhone = (c.phones || []).find((p) => p.raw)?.raw || '';
      return {
        id: c.id,
        title: `${c.name}${c.alias ? `（${c.alias}）` : ''}`,
        sub: [firstPhone ? `📞 ${firstPhone}` : '', c.lineId ? `LINE: ${c.lineId}` : '', allRoles.join('、')].filter(Boolean).join(' · ') || '尚無聯絡資訊',
        searchFields: [c.name, c.alias, ...(c.phones || []).map((p) => p.raw), c.lineId, ...allRoles],
        roles: allRoles,
      };
    });
}

function buildCommunityPickerItems(excludeIds = []) {
  const ex = new Set(excludeIds);
  return db.communities
    .filter((c) => !ex.has(c.id))
    .map((c) => ({
      id: c.id,
      title: `${c.title}${c.entityType ? `（${c.entityType}）` : ''}`,
      sub: [c.district, ...(typeof getCommunityAddressRanges === 'function' ? getCommunityAddressRanges(c).slice(0, 2) : [c.addressRange]), c.status].filter(Boolean).join(' · ') || '社區／單位',
      searchFields: [c.title, c.entityType, c.district, c.addressRange, ...(Array.isArray(c.addressRanges) ? c.addressRanges : []), c.status, ...(c.aliases || [])],
      roles: [],
    }));
}

function buildListingPickerItems(excludeIds = []) {
  const ex = new Set(excludeIds);
  return db.listings
    .filter((l) => !ex.has(l.id))
    .map((l) => {
      const h = getHouse(l.houseId);
      return {
        id: l.id,
        title: `${l.source}案・${getHouseDisplayTitle(h)} (${l.priceAsk}萬)`,
        sub: [l.status, l.contractType, h?.district, h?.addressRaw].filter(Boolean).join(' · '),
        searchFields: [l.source, l.status, l.contractType, l.externalRef, h?.title, h?.city, h?.district, h?.addressRaw, h?.buildingRegNo],
        roles: [],
      };
    });
}

function mountSearchablePicker({
  containerId,
  hiddenInputId,
  items,
  initialId = '',
  placeholder = '輸入關鍵字搜尋（支援空白分隔多條件）...',
  emptyText = '查無符合項目',
  filterRoles = null,
  filterRoleLabel = '',
  maxVisible = 20,
  onChange = null,
}) {
  const wrap = document.getElementById(containerId);
  if (!wrap) return { getValue: () => '' };
  let selectedId = initialId || '';
  const roleSet = new Set(filterRoles || []);
  const roleMatchesCount = roleSet.size ? items.filter((it) => (it.roles || []).some((r) => roleSet.has(r))).length : items.length;
  let showAll = !filterRoles || !filterRoles.length || roleMatchesCount === 0;
  const roleBannerText = filterRoleLabel || (filterRoles && filterRoles.length ? `預設篩選：${filterRoles.join('／')}` : '');

  wrap.innerHTML = `
    <input id="${esc(hiddenInputId)}" type="hidden" value="${esc(selectedId)}" />
    <div class="sp-selected hidden"></div>
    <div class="sp-selector space-y-1.5">
      ${filterRoles && filterRoles.length ? `
        <div class="flex items-center justify-between gap-2 text-[11px]">
          <span class="text-[var(--primary)] font-semibold">${esc(roleBannerText)}</span>
          <label class="inline-flex items-center gap-1 cursor-pointer select-none text-[var(--muted-foreground)] shrink-0">
            <input type="checkbox" class="sp-show-all accent-[var(--primary)]" />
            <span>顯示全部人脈</span>
          </label>
        </div>
      ` : ''}
      <input type="search" class="sp-input" placeholder="${esc(placeholder)}" />
      <div class="sp-list max-h-44 overflow-y-auto space-y-1 rounded-xl border border-[var(--border)] bg-[var(--background)] p-1.5 text-xs"></div>
    </div>
  `;

  const hiddenEl = document.getElementById(hiddenInputId);
  const selectedBox = wrap.querySelector('.sp-selected');
  const selectorBox = wrap.querySelector('.sp-selector');
  const inputEl = wrap.querySelector('.sp-input');
  const listEl = wrap.querySelector('.sp-list');
  const showAllCb = wrap.querySelector('.sp-show-all');

  const syncSelectedUI = () => {
    hiddenEl.value = selectedId;
    const picked = selectedId ? items.find((x) => x.id === selectedId) : null;
    if (picked) {
      selectedBox.classList.remove('hidden');
      selectorBox.classList.add('hidden');
      selectedBox.innerHTML = `
        <div class="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border border-primary-soft bg-[var(--primary-light)]/60 text-xs">
          <div class="min-w-0">
            <div class="font-bold text-[var(--primary)] truncate">✓ ${esc(picked.title)}</div>
            <div class="text-[11px] text-[var(--muted-foreground)] truncate">${esc(picked.sub || '')}</div>
          </div>
          <button type="button" class="sp-clear px-2 py-1 rounded-lg text-xs font-bold btn-danger-outline shrink-0" title="清除重選">✕</button>
        </div>
      `;
      selectedBox.querySelector('.sp-clear').onclick = () => {
        selectedId = '';
        syncSelectedUI();
        renderOptions();
        inputEl.focus();
        if (onChange) onChange('');
      };
    } else {
      selectedBox.classList.add('hidden');
      selectorBox.classList.remove('hidden');
    }
  };

  const renderOptions = () => {
    const q = inputEl.value;
    const pool = showAll
      ? items
      : items.filter((it) => (it.roles || []).some((r) => roleSet.has(r)));
    const matched = pool.filter((it) => matchMultiKeywords(it.searchFields, q));
    const shown = matched.slice(0, maxVisible);
    if (!shown.length) {
      const hint = !showAll && items.length > 0
        ? `${emptyText}（可勾選右上「顯示全部人脈」查看全部 ${items.length} 筆）`
        : emptyText;
      listEl.innerHTML = `<div class="p-2.5 text-center text-[11px] text-[var(--muted-foreground)]">${esc(hint)}</div>`;
      return;
    }
    listEl.innerHTML = shown.map((it) => `
      <button type="button" data-sp-pick="${esc(it.id)}" class="w-full text-left px-2.5 py-1.5 rounded-lg bg-[var(--card)] border border-transparent hover:border-[var(--primary)] hover:bg-[var(--primary-light)]/40 transition">
        <div class="font-semibold text-[var(--foreground)] truncate">${esc(it.title)}</div>
        <div class="text-[11px] text-[var(--muted-foreground)] truncate">${esc(it.sub || '')}</div>
      </button>
    `).join('') + (matched.length > maxVisible ? `<div class="text-[11px] text-center text-[var(--muted-foreground)] pt-1">僅顯示前 ${maxVisible} 筆（共 ${matched.length} 筆），請輸入更多關鍵字縮小範圍</div>` : '');

    listEl.querySelectorAll('[data-sp-pick]').forEach((btn) => {
      btn.onclick = () => {
        selectedId = btn.dataset.spPick;
        syncSelectedUI();
        if (onChange) onChange(selectedId);
      };
    });
  };

  let isComp = false;
  inputEl.addEventListener('compositionstart', () => { isComp = true; });
  inputEl.addEventListener('compositionend', () => { isComp = false; renderOptions(); });
  inputEl.oninput = (e) => { if (!isComp && !e?.isComposing) renderOptions(); };
  if (showAllCb) {
    showAllCb.onchange = () => {
      showAll = showAllCb.checked;
      renderOptions();
    };
  }

  syncSelectedUI();
  renderOptions();
  return {
    getValue: () => selectedId,
    setShowAll: (flag) => {
      showAll = Boolean(flag);
      if (showAllCb) showAllCb.checked = showAll;
      renderOptions();
    },
  };
}

function openQuickLogModal(preType, preId) {
  const preContactId = preType === 'contact'
    ? preId
    : (preType === 'demand' ? (getDemand(preId)?.buyerContactId || '') : '');
  const preListingId = preType === 'listing' ? preId : '';
  const preHouseId = preType === 'house'
    ? preId
    : (preType === 'listing'
      ? (getListing(preId)?.houseId || '')
      : (preType === 'devCase' ? (getDevCase(preId)?.houseId || '') : ''));
  const preCommId = preType === 'community'
    ? preId
    : (preHouseId ? (getHouse(preHouseId)?.communityId || '') : '');

  openModal(`
    <form id="f-qlog" class="space-y-3">
      <div class="flex items-center justify-between"><h3 class="font-bold text-base">＋ 新增互動紀錄</h3><button type="button" id="m-close">✕</button></div>
      <div class="grid grid-cols-3 gap-2">
        <label class="text-xs space-y-1 block"><span>日期</span><input id="ql-date" type="date" value="${todayStr()}" required /></label>
        <label class="text-xs space-y-1 block"><span>互動類別</span><select id="ql-type">${LOG_TYPES.map((t) => `<option>${t}</option>`).join('')}</select></label>
        <label class="text-xs space-y-1 block"><span>方向</span><select id="ql-dir"><option>主動聯繫</option><option>客戶主動來電／來訊</option><option>內部紀錄</option></select></label>
      </div>
      <div class="space-y-2 p-3 rounded-xl bg-[var(--background)] border border-[var(--border)]">
        <div class="text-xs font-bold text-[var(--primary)]">@ 四方雙向連動（選填・同步出現在關聯頁面）</div>
        <div class="space-y-1">
          <span class="text-xs font-semibold text-[var(--foreground)] block">👤 關聯人物</span>
          <div id="ql-contact-picker"></div>
        </div>
        <div class="space-y-1">
          <span class="text-xs font-semibold text-[var(--foreground)] block">🏢 關聯社區／鄰里／單位</span>
          <div id="ql-comm-picker"></div>
        </div>
        <div class="space-y-1">
          <span class="text-xs font-semibold text-[var(--foreground)] block">🏠 關聯物件（房屋／開發）</span>
          <div id="ql-house-picker"></div>
        </div>
        <div class="space-y-1">
          <span class="text-xs font-semibold text-[var(--foreground)] block">📄 關聯銷售履歷（選取時會自動帶入對應物件）</span>
          <div id="ql-listing-picker"></div>
        </div>
      </div>
      <label class="text-xs space-y-1 block">
        <span>看房／往來對象姓名或線索（選填）</span>
        <input id="ql-viewer" type="text" placeholder="例：王先生／住南京東路（尚未建檔時先記線索，事後可編輯補綁客戶）" />
      </label>
      <label class="text-xs space-y-1 block"><span>互動內容</span><textarea id="ql-note" rows="3" required></textarea></label>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <label class="text-xs space-y-1 block"><span>順手建立提醒日期（選填）</span><input id="ql-rem-date" type="date" /></label>
        <label class="text-xs space-y-1 block"><span>指定時間（選填・未填預設 21:00）</span><input id="ql-rem-time" type="time" /></label>
      </div>
      <button type="submit" class="w-full py-2.5 rounded-xl text-sm font-bold bg-[var(--primary)] text-[var(--primary-foreground)]">寫入互動紀錄</button>
    </form>
  `);
  document.getElementById('m-close').onclick = closeModal;

  const contactPicker = mountSearchablePicker({
    containerId: 'ql-contact-picker',
    hiddenInputId: 'ql-contact',
    items: buildContactPickerItems(),
    initialId: preContactId,
    placeholder: '搜尋姓名、電話、LINE、身份...',
    emptyText: '查無符合聯絡人',
  });
  const commPicker = mountSearchablePicker({
    containerId: 'ql-comm-picker',
    hiddenInputId: 'ql-comm',
    items: buildCommunityPickerItems(),
    initialId: preCommId,
    placeholder: '搜尋社區、鄰里、商圈單位...',
    emptyText: '查無符合社區／單位',
  });
  const housePicker = mountSearchablePicker({
    containerId: 'ql-house-picker',
    hiddenInputId: 'ql-house',
    items: buildHousePickerItems(),
    initialId: preHouseId,
    placeholder: '搜尋案名、縣市／行政區、門牌、建號...',
    emptyText: '查無符合房屋',
  });
  const listingPicker = mountSearchablePicker({
    containerId: 'ql-listing-picker',
    hiddenInputId: 'ql-listing',
    items: buildListingPickerItems(),
    initialId: preListingId,
    placeholder: '搜尋在售庫存案名、案編、來源...',
    emptyText: '查無符合銷售履歷',
  });

  document.getElementById('f-qlog').onsubmit = (e) => {
    e.preventDefault();
    const cid = contactPicker.getValue() || document.getElementById('ql-contact').value;
    let commId = commPicker.getValue() || document.getElementById('ql-comm').value;
    const lid = listingPicker.getValue() || document.getElementById('ql-listing').value;
    let hid = housePicker.getValue() || document.getElementById('ql-house').value;
    if (lid && !hid) hid = getListing(lid)?.houseId || '';
    if (hid && !commId) commId = getHouse(hid)?.communityId || '';
    let finalRefType = preType || '';
    let finalRefId = preId || '';
    const refCleared = (
      (finalRefType === 'community' && !commId)
      || (finalRefType === 'listing' && !lid)
      || (finalRefType === 'contact' && !cid)
      || (finalRefType === 'house' && !hid)
    );
    if (!finalRefType || !finalRefId || refCleared) {
      if (lid) { finalRefType = 'listing'; finalRefId = lid; }
      else if (cid) { finalRefType = 'contact'; finalRefId = cid; }
      else if (commId) { finalRefType = 'community'; finalRefId = commId; }
      else if (hid) { finalRefType = 'house'; finalRefId = hid; }
      else { finalRefType = ''; finalRefId = ''; }
    }
    const viewerLabel = document.getElementById('ql-viewer').value.trim();
    const note = document.getElementById('ql-note').value.trim();
    const logDate = document.getElementById('ql-date').value || todayStr();
    const logId = genId('AL');
    db.activityLogs.push({
      id: logId,
      date: logDate,
      type: document.getElementById('ql-type').value,
      direction: document.getElementById('ql-dir').value,
      viewerLabel,
      note,
      contactIds: cid ? [cid] : [],
      houseId: hid,
      communityId: commId,
      listingId: lid,
      refType: finalRefType,
      refId: finalRefId,
      isSystem: false,
      createdAt: nowIso(),
    });
    const remDate = document.getElementById('ql-rem-date').value;
    const remTime = normalizeDueTime(document.getElementById('ql-rem-time')?.value);
    if (remDate) {
      const newRem = { id: genId('R'), sourceType: preType || (cid ? 'contact' : 'standalone'), sourceId: preId || cid || '', kind: 'manual', dedupKey: `manual:${logId}`, title: note.slice(0, 32), dueDate: remDate, dueTime: remTime, gcalEventId: '', contactIds: cid ? [cid] : [], isContractObligation: false, status: 'open', snoozeCount: 0, originLogId: logId, completedAt: null, createdAt: nowIso(), updatedAt: nowIso() };
      db.reminders.push(newRem);
      syncReminderToCalendar('upsert', newRem);
    }
    closeModal();
    persist('已新增互動紀錄');
    render();
  };
}

function openAttachContactToLogModal(logId) {
  const log = byId(db.activityLogs, logId);
  if (!log) return;
  if (!Array.isArray(log.contactIds)) log.contactIds = [];
  let tabMode = 'edit';
  let draftDate = log.date || todayStr();
  let draftType = log.type || LOG_TYPES[0];
  let draftDir = log.direction || '主動聯繫';
  let draftViewer = log.viewerLabel || '';
  let draftNote = log.note || '';
  let draftContactIds = [...log.contactIds];
  let draftHouseId = log.houseId || '';
  let draftCommId = log.communityId || (log.refType === 'community' ? log.refId : '');
  let draftListingId = log.listingId || (log.refType === 'listing' ? log.refId : '');
  let confirmDelete = false;

  const renderEditModal = () => {
    const boundContacts = draftContactIds.map((cid) => getContact(cid)).filter(Boolean);
    openModal(`
      <div class="space-y-3">
        <div class="flex items-center justify-between gap-2">
          <h3 class="font-bold text-base">✎ 編輯互動紀錄</h3>
          <button type="button" id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)] shrink-0">✕</button>
        </div>

        <div class="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs">
          <button type="button" id="alc-tab-edit" class="py-1.5 px-2 rounded-lg font-bold ${tabMode === 'edit' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}">✎ 編輯內容與四方關聯</button>
          <button type="button" id="alc-tab-new" class="py-1.5 px-2 rounded-lg font-bold ${tabMode === 'newContact' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}">＋ 快速新建人物並綁定</button>
        </div>

        ${tabMode === 'edit' ? `
          <form id="f-edit-log" class="space-y-3">
            <div class="grid grid-cols-3 gap-2">
              <label class="text-xs space-y-1 block"><span>日期</span><input id="el-date" type="date" value="${esc(draftDate)}" required /></label>
              <label class="text-xs space-y-1 block"><span>互動類別</span><select id="el-type">${LOG_TYPES.map((t) => `<option value="${esc(t)}" ${draftType === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
              <label class="text-xs space-y-1 block"><span>方向</span><select id="el-dir">${['主動聯繫', '客戶主動來電／來訊', '內部紀錄'].map((d) => `<option value="${esc(d)}" ${draftDir === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select></label>
            </div>

            <label class="text-xs space-y-1 block">
              <span>互動內容</span>
              <textarea id="el-note" rows="3" required>${esc(draftNote)}</textarea>
            </label>

            <label class="text-xs space-y-1 block">
              <span>往來對象線索（選填）</span>
              <input id="el-viewer" type="text" value="${esc(draftViewer)}" placeholder="例：王先生／未建檔線索" />
            </label>

            <!-- 四方雙向關聯區 -->
            <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2.5 text-xs">
              <div class="font-bold text-[var(--primary)]">@ 四方雙向關聯</div>

              <!-- 1. 人物 -->
              <div class="space-y-1.5">
                <div class="font-semibold text-[var(--foreground)]">👤 關聯人物（點 × 移除，下方搜尋可補加）</div>
                ${boundContacts.length === 0
                  ? `<div class="text-[11px] text-[var(--muted-foreground)]">尚未綁定人物。</div>`
                  : `<div class="flex flex-wrap gap-1.5">
                      ${boundContacts.map((c) => `
                        <span class="inline-flex items-center gap-1 pl-2.5 pr-1 py-0.5 rounded-full bg-[var(--card)] border border-primary-soft text-[var(--primary)] font-semibold">
                          <span>👤 ${esc(c.name)}</span>
                          <button type="button" data-alc-rm="${c.id}" class="w-5 h-5 rounded-full hover:bg-[var(--error)] hover:text-white text-[var(--error)] font-bold inline-flex items-center justify-center transition" title="移除「${esc(c.name)}」">×</button>
                        </span>
                      `).join('')}
                    </div>`}
                <div class="flex items-start gap-1.5">
                  <div id="alc-contact-picker" class="flex-1 min-w-0"></div>
                  <button type="button" id="alc-add-contact-btn" class="px-2.5 py-2 rounded-lg text-xs font-bold tint-primary shrink-0 whitespace-nowrap">＋ 加入</button>
                </div>
              </div>

              <!-- 2. 社區／鄰里 -->
              <div class="space-y-1">
                <div class="font-semibold text-[var(--foreground)]">🏢 關聯社區／鄰里／單位</div>
                <div id="el-comm-picker"></div>
              </div>

              <!-- 3. 物件（房屋／開發） -->
              <div class="space-y-1">
                <div class="font-semibold text-[var(--foreground)]">🏠 關聯物件（房屋／開發）</div>
                <div id="el-house-picker"></div>
              </div>

              <!-- 4. 銷售履歷 -->
              <div class="space-y-1">
                <div class="font-semibold text-[var(--foreground)]">📄 關聯銷售履歷（綁定時會自動帶入所屬物件）</div>
                <div id="el-listing-picker"></div>
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button type="button" id="el-del-btn" class="px-3 py-2 rounded-xl text-xs font-bold ${confirmDelete ? 'bg-[var(--error)] text-white' : 'btn-danger-outline'}">${confirmDelete ? '⚠ 再點一次確認刪除' : '🗑 刪除紀錄'}</button>
              <div class="flex items-center gap-2 ml-auto">
                <button type="button" id="el-cancel" class="px-3.5 py-2 rounded-xl text-xs font-semibold border border-[var(--border)] bg-[var(--card)]">取消</button>
                <button type="submit" class="px-4 py-2 rounded-xl text-xs font-bold btn-primary">✓ 儲存修改</button>
              </div>
            </div>
          </form>
        ` : `
          <form id="f-alc-new" class="space-y-3">
            <div class="grid grid-cols-2 gap-2.5">
              <label class="text-xs space-y-1 block col-span-2"><span>姓名／稱呼（必填）</span><input id="alcn-name" type="text" value="${esc(draftViewer && draftViewer.length <= 16 ? draftViewer : '')}" placeholder="例：王先生" required /></label>
              <label class="text-xs space-y-1 block"><span>電話（選填）</span><input id="alcn-phone" type="tel" placeholder="例：0912-345-678" /></label>
              <label class="text-xs space-y-1 block"><span>LINE ID（選填）</span><input id="alcn-line" type="text" placeholder="選填" /></label>
            </div>
            <div class="space-y-1.5">
              <span class="text-xs font-bold block">🏷 其他身份（選填）</span>
              <div class="flex flex-wrap gap-1.5">
                ${SELF_SELECT_ROLES.map((role) => `
                  <label class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--background)] text-xs cursor-pointer select-none">
                    <input type="checkbox" name="alcn-role" value="${esc(role)}" class="accent-[var(--primary)]" />
                    <span>${esc(role)}</span>
                  </label>
                `).join('')}
              </div>
            </div>
            <div id="alcn-dup-warn" class="hidden p-2.5 rounded-lg tint-warning text-xs space-y-1"></div>
            <label class="inline-flex items-center gap-2 text-xs font-semibold text-[var(--primary)] cursor-pointer select-none">
              <input id="alcn-open-demand" type="checkbox" class="accent-[var(--primary)]" />
              <span>📋 建立並綁定後，順手替這位新買方開一張購屋需求單</span>
            </label>
            <button type="submit" class="w-full py-2.5 rounded-xl text-sm font-bold btn-primary">建立新人物並綁定本筆互動</button>
          </form>
        `}
      </div>
    `);

    document.getElementById('m-close').onclick = closeModal;
    const syncDraftFromInputs = () => {
      const dEl = document.getElementById('el-date');
      if (dEl) draftDate = dEl.value || draftDate;
      const tEl = document.getElementById('el-type');
      if (tEl) draftType = tEl.value || draftType;
      const dirEl = document.getElementById('el-dir');
      if (dirEl) draftDir = dirEl.value || draftDir;
      const nEl = document.getElementById('el-note');
      if (nEl) draftNote = nEl.value;
      const vEl = document.getElementById('el-viewer');
      if (vEl) draftViewer = vEl.value;
      const hEl = document.getElementById('el-house');
      if (hEl) draftHouseId = hEl.value;
      const cEl = document.getElementById('el-comm');
      if (cEl) draftCommId = cEl.value;
      const lEl = document.getElementById('el-listing');
      if (lEl) draftListingId = lEl.value;
    };

    document.getElementById('alc-tab-edit').onclick = () => { if (tabMode !== 'edit') { tabMode = 'edit'; renderEditModal(); } };
    document.getElementById('alc-tab-new').onclick = () => { if (tabMode !== 'newContact') { syncDraftFromInputs(); tabMode = 'newContact'; renderEditModal(); } };

    if (tabMode === 'edit') {
      document.getElementById('el-cancel').onclick = closeModal;
      document.querySelectorAll('[data-alc-rm]').forEach((rmBtn) => {
        rmBtn.onclick = () => {
          syncDraftFromInputs();
          const rmId = rmBtn.dataset.alcRm;
          draftContactIds = draftContactIds.filter((x) => x !== rmId);
          renderEditModal();
        };
      });

      const contactPicker = mountSearchablePicker({
        containerId: 'alc-contact-picker',
        hiddenInputId: 'alc-cid',
        items: buildContactPickerItems(draftContactIds),
        placeholder: '搜尋人物加入關聯...',
        emptyText: '查無可加入人物',
      });
      const commPicker = mountSearchablePicker({
        containerId: 'el-comm-picker',
        hiddenInputId: 'el-comm',
        items: buildCommunityPickerItems(),
        initialId: draftCommId,
        placeholder: '搜尋社區、鄰里、單位...',
        emptyText: '查無符合社區／單位',
      });
      const housePicker = mountSearchablePicker({
        containerId: 'el-house-picker',
        hiddenInputId: 'el-house',
        items: buildHousePickerItems(),
        initialId: draftHouseId,
        placeholder: '搜尋案名、區域、門牌、建號...',
        emptyText: '查無符合房屋',
      });
      const listingPicker = mountSearchablePicker({
        containerId: 'el-listing-picker',
        hiddenInputId: 'el-listing',
        items: buildListingPickerItems(),
        initialId: draftListingId,
        placeholder: '搜尋銷售履歷...',
        emptyText: '查無符合銷售履歷',
      });

      document.getElementById('alc-add-contact-btn').onclick = () => {
        syncDraftFromInputs();
        const cid = contactPicker.getValue() || document.getElementById('alc-cid').value;
        if (!cid) { showToast('請先搜尋並點選要加入的人物'); return; }
        if (!draftContactIds.includes(cid)) draftContactIds.push(cid);
        renderEditModal();
      };

      document.getElementById('el-del-btn').onclick = () => {
        if (!confirmDelete) {
          syncDraftFromInputs();
          confirmDelete = true;
          renderEditModal();
          return;
        }
        db.activityLogs = db.activityLogs.filter((x) => x.id !== log.id && x.originScoutLogId !== log.id);
        closeModal();
        persist('已刪除互動紀錄');
        render();
      };

      document.getElementById('f-edit-log').onsubmit = (e) => {
        e.preventDefault();
        syncDraftFromInputs();
        let pickedComm = commPicker.getValue() || document.getElementById('el-comm').value;
        const pickedListing = listingPicker.getValue() || document.getElementById('el-listing').value;
        let pickedHouse = housePicker.getValue() || document.getElementById('el-house').value;
        const prevHouse = log.houseId || '';
        // Safeguard: binding listingId automatically binds its underlying houseId
        if (pickedListing && !pickedHouse) {
          pickedHouse = getListing(pickedListing)?.houseId || '';
        }
        // Only auto-fill communityId when switching to a different house (respect manual clearing on same house)
        if (pickedHouse && pickedHouse !== prevHouse && !pickedComm) {
          pickedComm = getHouse(pickedHouse)?.communityId || '';
        }
        log.date = draftDate || todayStr();
        log.type = draftType || LOG_TYPES[0];
        log.direction = draftDir || '主動聯繫';
        log.viewerLabel = String(draftViewer || '').trim();
        log.note = String(draftNote || '').trim();
        log.contactIds = [...new Set(draftContactIds)];
        log.houseId = pickedHouse;
        log.communityId = pickedComm;
        log.listingId = pickedListing;
        log.updatedAt = nowIso();
        // Keep refType/refId in sync so clearing an association removes ghost entries on that tab
        const invalidRef = !log.refType || !log.refId
          || (log.refType === 'community' && pickedComm !== log.refId)
          || (log.refType === 'listing' && pickedListing !== log.refId)
          || (log.refType === 'house' && pickedHouse !== log.refId)
          || (log.refType === 'contact' && !log.contactIds.includes(log.refId));
        if (invalidRef && log.refType !== 'scoutMission') {
          if (pickedListing) { log.refType = 'listing'; log.refId = pickedListing; }
          else if (log.contactIds.length) { log.refType = 'contact'; log.refId = log.contactIds[0]; }
          else if (pickedComm) { log.refType = 'community'; log.refId = pickedComm; }
          else if (pickedHouse) { log.refType = 'house'; log.refId = pickedHouse; }
          else { log.refType = ''; log.refId = ''; }
        }
        closeModal();
        persist('已儲存互動紀錄修改');
        render();
      };
    } else {
      const checkDup = () => {
        const hits = findDuplicateContacts(
          document.getElementById('alcn-name').value,
          document.getElementById('alcn-phone').value,
          document.getElementById('alcn-line').value,
          ''
        );
        const box = document.getElementById('alcn-dup-warn');
        if (hits.length) {
          box.classList.remove('hidden');
          box.innerHTML = `<div class="font-bold">⚠ 偵測到疑似既有人脈（建議切回左側分頁直接綁定）：</div>` + hits.map((x) => `<div>• ${esc(x.contact.name)} — ${esc(x.reason)}</div>`).join('');
        } else box.classList.add('hidden');
      };
      ['alcn-name', 'alcn-phone', 'alcn-line'].forEach((id) => { document.getElementById(id).oninput = checkDup; });
      checkDup();

      document.getElementById('f-alc-new').onsubmit = (e) => {
        e.preventDefault();
        const name = document.getElementById('alcn-name').value.trim();
        if (!name) return;
        const rawPhone = document.getElementById('alcn-phone').value.trim();
        const lineId = document.getElementById('alcn-line').value.trim();
        const manualRoles = [...document.querySelectorAll('input[name="alcn-role"]:checked')]
          .map((el) => el.value)
          .filter((r) => SELF_SELECT_ROLES.includes(r));
        const openDemandAfter = document.getElementById('alcn-open-demand').checked;
        const cid = genId('C');
        const now = nowIso();
        db.contacts.unshift({
          id: cid,
          name,
          alias: '',
          phones: rawPhone ? [{ label: '手機', raw: rawPhone, phoneKey: normalizePhone(rawPhone) }] : [],
          lineId,
          lineStatus: '不明',
          email: '',
          mailAddress: '',
          manualRoles,
          companyTitle: '',
          contactPermission: '正常聯絡',
          preferredChannel: 'LINE優先',
          contactWindowNote: '',
          referredByContactId: '',
          referralNote: '',
          relatedContacts: [],
          careTier: '重點經營',
          careCycleDays: 30,
          specialDates: [],
          note: draftViewer && draftViewer !== name ? `初次往來線索：${draftViewer}` : '',
          createdAt: now,
          updatedAt: now,
          archivedAt: null,
        });
        if (!log.contactIds.includes(cid)) log.contactIds.push(cid);
        if (!draftContactIds.includes(cid)) draftContactIds.push(cid);
        closeModal();
        persist(`已建立「${name}」並加入本筆互動紀錄`);
        render();
        if (openDemandAfter) openNewDemandModal(cid);
      };
    }
  };

  renderEditModal();
}
