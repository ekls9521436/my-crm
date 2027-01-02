// C.C.LIN.房仲作業系統 v2.0.0 — 03｜歷史統一時間軸、可搜尋選擇器與 @ 跨表多對象串接

function classifyListingLogCategory(l) {
  if (!l) return 'intel';
  if (['買方帶看', '出價斡旋', '屋主回報', '面談／拜訪'].includes(l.type) || l.refType === 'match') return 'field';
  if (l.direction === '內部紀錄' || ['調閱謄本／實價', '狀態異動'].includes(l.type) || l.isSystem) return 'intel';
  const txt = String(l.note || '');
  if (/(帶看|看屋|出價|斡旋|要約|簽約|議價|買方)/.test(txt)) return 'field';
  return 'intel';
}

// v2.0.0 統一歷史分類：互動 | 帶看 | 狀態／調價 | 外勤脈絡
function classifyHistoryCategory(entry) {
  if (!entry) return 'interact';
  const note = String(entry.note || '');
  const type = String(entry.type || '');
  const raw = entry.raw || {};
  if (
    raw.scoutMissionId
    || raw.refType === 'scoutMission'
    || type === '現場判斷'
    || /【(?:隨手拍轉入開發|關聯隨手拍|掃街脈絡・)/.test(note)
  ) return 'scout';
  if (
    entry.kind === 'offer'
    || ['買方帶看', '出價斡旋'].includes(type)
    || raw.refType === 'match'
    || /(帶看|看屋|出價|斡旋|要約|約看)/.test(note)
  ) return 'viewing';
  if (
    entry.kind === 'price'
    || ['狀態異動', '調價'].includes(type)
    || raw.isSystem === true
    || /(調價|降價|漲價|開價|簽回|成交|撤案|建檔)/.test(note)
  ) return 'status_price';
  return 'interact';
}

function resolveLinkedRefDisplay(ref) {
  if (!ref || !ref.type || !ref.id) return null;
  if (ref.type === 'contact') {
    const c = getContact(ref.id);
    if (!c) return null;
    return { type: 'contact', id: c.id, code: c.code || '', label: `${c.code ? `@${c.code} ` : ''}${c.name}`, icon: '👤', act: 'jump-entity' };
  }
  if (ref.type === 'demand') {
    const dm = getDemand(ref.id);
    if (!dm) return null;
    const b = getContact(dm.buyerContactId);
    return { type: 'demand', id: dm.id, code: dm.code || '', label: `${dm.code ? `@${dm.code} ` : ''}${b?.name || '購屋需求'}`, icon: '🎯', act: 'jump-entity' };
  }
  if (ref.type === 'community') {
    const cm = getComm(ref.id);
    if (!cm) return null;
    return { type: 'community', id: cm.id, code: cm.code || '', label: `${cm.code ? `@${cm.code} ` : ''}${cm.title}`, icon: '🏢', act: 'jump-entity' };
  }
  if (ref.type === 'house') {
    const h = getHouse(ref.id);
    if (!h) return null;
    const hc = typeof getHouseDisplayCode === 'function' ? getHouseDisplayCode(h) : (h.code || '');
    return { type: 'house', id: h.id, code: hc, label: `${hc ? `@${hc} ` : ''}${getHouseDisplayTitle(h)}`, icon: '🏠', act: 'jump-entity' };
  }
  if (ref.type === 'devCase') {
    const dv = getDevCase(ref.id);
    if (!dv) return null;
    const h = getHouse(dv.houseId);
    return { type: 'devCase', id: dv.id, code: dv.code || '', label: `${dv.code ? `@${dv.code} ` : ''}${getHouseDisplayTitle(h)}`, icon: '🧭', act: 'jump-entity' };
  }
  if (ref.type === 'listing') {
    const l = getListing(ref.id);
    if (!l) return null;
    const h = getHouse(l.houseId);
    return { type: 'listing', id: l.id, code: l.code || '', label: `${l.code ? `@${l.code} ` : ''}${l.source}案・${h?.title || l.id}`, icon: '📄', act: 'jump-entity' };
  }
  if (ref.type === 'scoutMission') {
    return { type: 'scoutMission', id: ref.id, code: ref.id, label: `@${ref.id}`, icon: '📸', act: 'jump-scout' };
  }
  return null;
}

function renderActivityTimeline(refType, refId, houseId) {
  const matchesLinkedRef = (l) => {
    if (!Array.isArray(l.linkedRefs) || !l.linkedRefs.length) return false;
    return l.linkedRefs.some((r) => {
      if (!r || !r.id) return false;
      if (r.type === refType && r.id === refId) return true;
      if (houseId && r.type === 'house' && r.id === houseId) return true;
      if (refType === 'contact' && r.type === 'demand') {
        const dm = getDemand(r.id);
        return Boolean(dm && dm.buyerContactId === refId);
      }
      return false;
    });
  };

  const matchedLogs = (db.activityLogs || []).filter((l) => {
    if (matchesLinkedRef(l)) return true;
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
    if (refType === 'scoutMission') {
      return l.isMergedScoutCopy !== true && ((l.refType === 'scoutMission' && l.refId === refId) || l.scoutMissionId === refId);
    }
    return (l.refType === refType && l.refId === refId) || (houseId && l.houseId === houseId);
  });

  // Build unified timeline entries
  let entries = matchedLogs.map((l) => ({
    kind: 'log',
    id: l.id,
    date: l.date || '',
    time: String(l.createdAt || '').length >= 16 ? String(l.createdAt).slice(11, 16) : '',
    type: l.type || '互動',
    direction: l.direction || '',
    note: l.note || '',
    viewerLabel: String(l.viewerLabel || '').trim(),
    contactIds: Array.isArray(l.contactIds) ? l.contactIds : [],
    houseId: l.houseId || '',
    communityId: l.communityId || (l.refType === 'community' ? l.refId : ''),
    listingId: l.listingId || (l.refType === 'listing' ? l.refId : ''),
    linkedRefs: Array.isArray(l.linkedRefs) ? l.linkedRefs : [],
    raw: l,
  }));

  // 1) Legacy letterHistory projection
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
          time: '',
          type: '寄開發信',
          direction: `第 ${lh.round} 輪`,
          note: `寄出第 ${lh.round} 輪開發信${lh.templateVersion ? `（${lh.templateVersion}）` : ''}至 ${lh.sentAddress || '未註明地址'}${lh.replied ? '｜✓ 已回電' : '｜未回電'}${lh.responseNote ? `：${lh.responseNote}` : ''}`,
          viewerLabel: '',
          contactIds: (h?.owners || []).map((o) => o.contactId),
          houseId: lh.houseId || '',
          communityId: h?.communityId || '',
          listingId: '',
          linkedRefs: [],
          raw: lh,
        });
      }
    });
  }

  // 2) priceHistory projection (unified into 03｜歷史 without duplicating synced activityLogs)
  if (refType === 'listing' || refType === 'devCase' || refType === 'house') {
    const targetHouseId = refType === 'house' ? refId : houseId;
    const phRows = (db.priceHistory || []).filter((ph) => {
      if (refType === 'listing') return ph.listingId === refId;
      const lst = getListing(ph.listingId);
      return Boolean(targetHouseId && lst && lst.houseId === targetHouseId);
    });
    phRows.forEach((ph) => {
      const pDate = String(ph.changedAt || ph.date || '').slice(0, 10);
      const alreadyInLog = matchedLogs.some((l) => (
        String(l.date || '').slice(0, 10) === pDate
        && String(l.note || '').includes(`${ph.newPrice}`)
        && /(調價|開價|降價|漲價)/.test(String(l.note || ''))
      ));
      if (!alreadyInLog) {
        const lst = getListing(ph.listingId);
        entries.push({
          kind: 'price',
          id: ph.id || `ph-${pDate}-${ph.newPrice}`,
          date: pDate,
          time: '',
          type: '調價',
          direction: ph.newPrice < ph.oldPrice ? '降價' : '調價',
          note: `開價異動：${ph.oldPrice} 萬 → ${ph.newPrice} 萬${ph.reason ? `（${ph.reason}）` : ''}`,
          viewerLabel: '',
          contactIds: [],
          houseId: lst?.houseId || targetHouseId || '',
          communityId: lst?.houseId ? (getHouse(lst.houseId)?.communityId || '') : '',
          listingId: ph.listingId || '',
          linkedRefs: [],
          raw: ph,
        });
      }
    });
  }

  // 3) offerHistory projection (unified into 03｜歷史)
  if (refType === 'listing' || refType === 'devCase' || refType === 'house' || refType === 'contact' || refType === 'demand') {
    const targetHouseId = refType === 'house' ? refId : houseId;
    const ofRows = (db.offerHistory || []).filter((of) => {
      const m = of.matchId ? byId(db.matches, of.matchId) : null;
      const lid = of.listingId || m?.listingId || '';
      const did = of.demandId || m?.demandId || '';
      if (refType === 'listing') return lid === refId;
      if (refType === 'demand') return did === refId;
      if (refType === 'contact') {
        const dm = did ? getDemand(did) : null;
        return Boolean(dm && dm.buyerContactId === refId);
      }
      const lst = lid ? getListing(lid) : null;
      return Boolean(targetHouseId && lst && lst.houseId === targetHouseId);
    });
    ofRows.forEach((of) => {
      const oDate = String(of.date || of.createdAt || '').slice(0, 10);
      const alreadyInLog = matchedLogs.some((l) => (
        String(l.date || '').slice(0, 10) === oDate
        && (l.type === '出價斡旋' || String(l.note || '').includes(`${of.offerPrice}`))
      ));
      if (!alreadyInLog) {
        const m = of.matchId ? byId(db.matches, of.matchId) : null;
        const lid = of.listingId || m?.listingId || '';
        const did = of.demandId || m?.demandId || '';
        const lst = lid ? getListing(lid) : null;
        const dm = did ? getDemand(did) : null;
        entries.push({
          kind: 'offer',
          id: of.id || `of-${oDate}-${of.offerPrice}`,
          date: oDate,
          time: '',
          type: '出價斡旋',
          direction: of.result || '議價中',
          note: `${of.offerType || '出價'} ${of.offerPrice} 萬｜${of.result || '議價中'}${of.note ? `：${of.note}` : ''}`,
          viewerLabel: '',
          contactIds: dm?.buyerContactId ? [dm.buyerContactId] : [],
          houseId: lst?.houseId || targetHouseId || '',
          communityId: lst?.houseId ? (getHouse(lst.houseId)?.communityId || '') : '',
          listingId: lid,
          linkedRefs: did ? [{ type: 'demand', id: did }] : [],
          raw: of,
        });
      }
    });
  }

  const totalCount = entries.length;
  const catCounts = { interact: 0, viewing: 0, status_price: 0, scout: 0 };
  entries.forEach((e) => {
    const cat = classifyHistoryCategory(e);
    e._cat = cat;
    catCounts[cat] = (catCounts[cat] || 0) + 1;
  });

  // Apply unified 5-pill filter
  const activeFilter = ui.historyFilter || 'all';
  if (activeFilter !== 'all') {
    entries = entries.filter((e) => e._cat === activeFilter);
  }

  entries.sort((a, b) => {
    const byDate = String(b.date || '').localeCompare(String(a.date || ''));
    if (byDate !== 0) return byDate;
    return String(b.raw?.createdAt || '').localeCompare(String(a.raw?.createdAt || ''));
  });

  const histPill = (val, lbl) => `<button type="button" data-act="set-history-filter" data-val="${val}" class="px-2.5 py-0.5 rounded-full text-[11px] font-bold transition whitespace-nowrap shrink-0 ${activeFilter === val ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)]'}">${lbl}</button>`;

  return `
    <section class="pt-4 border-t border-[var(--card-border)] space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="px-2 py-0.5 rounded-md text-[11px] font-bold tint-primary">03｜歷史</span>
          <span class="font-bold text-xs">事件紀錄（${entries.length}${entries.length !== totalCount ? ` / ${totalCount}` : ''}）</span>
        </div>
        <button type="button" data-act="quick-log" data-type="${esc(refType)}" data-id="${esc(refId)}" class="px-2.5 py-1 rounded-lg text-xs font-bold btn-primary shrink-0 whitespace-nowrap">＋ 新增紀錄</button>
      </div>
      <div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        ${histPill('all', `全部 (${totalCount})`)}
        ${histPill('interact', `互動 (${catCounts.interact})`)}
        ${histPill('viewing', `帶看 (${catCounts.viewing})`)}
        ${histPill('status_price', `狀態／調價 (${catCounts.status_price})`)}
        ${histPill('scout', `外勤脈絡 (${catCounts.scout})`)}
      </div>

      ${entries.length === 0 ? `<div class="text-xs text-[var(--muted-foreground)] py-2">尚無符合條件的歷史紀錄。</div>` : entries.map((item) => {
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

        // Extra @ linkedRefs (avoiding duplicates with primary chips)
        const shownKeys = new Set();
        linkedContacts.forEach((c) => shownKeys.add(`contact:${c.id}`));
        if (linkedComm) shownKeys.add(`community:${linkedComm.id}`);
        if (linkedHouse) shownKeys.add(`house:${linkedHouse.id}`);
        if (linkedListing) shownKeys.add(`listing:${linkedListing.id}`);
        if (scoutMid) shownKeys.add(`scoutMission:${scoutMid}`);
        const extraAtChips = (item.linkedRefs || [])
          .filter((r) => r && r.type && r.id && !shownKeys.has(`${r.type}:${r.id}`))
          .map((r) => {
            shownKeys.add(`${r.type}:${r.id}`);
            return resolveLinkedRefDisplay(r);
          })
          .filter(Boolean);

        const hasTags = linkedContacts.length || item.viewerLabel || linkedComm || linkedHouse || linkedListing || scoutMid || validFolderUrl || extraAtChips.length;
        const houseCode = linkedHouse && typeof getHouseDisplayCode === 'function' ? getHouseDisplayCode(linkedHouse) : (linkedHouse?.code || '');
        const kindBadge = item.kind === 'letter' ? '舊開發信' : item.kind === 'price' ? '調價紀錄' : item.kind === 'offer' ? '斡旋紀錄' : '';

        return `
          <div class="p-2.5 rounded-lg bg-[var(--background)] border border-[var(--card-border)] text-xs space-y-1.5">
            <div class="flex items-start justify-between gap-2">
              <div class="flex flex-wrap items-center gap-1.5 min-w-0">
                <span class="font-semibold tabular-nums">${esc(item.date)}${item.time ? ` ${esc(item.time)}` : ''}</span>
                <span class="px-1.5 py-0.5 rounded tint-primary font-semibold">${esc(item.type)}</span>
                ${item.direction ? `<span class="text-[var(--muted-foreground)]">${esc(item.direction)}</span>` : ''}
              </div>
              ${item.kind === 'log' ? `<button type="button" data-act="attach-log-contact" data-id="${item.id}" class="px-2 py-0.5 rounded-lg text-[11px] font-bold tint-success border border-primary-soft hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] shrink-0 whitespace-nowrap">✎ 編輯</button>` : `<span class="px-1.5 py-0.5 rounded text-[11px] tint-muted shrink-0">${kindBadge}</span>`}
            </div>
            ${hasTags ? `
              <div class="flex flex-wrap items-center gap-1.5">
                ${linkedContacts.map((c) => `<button type="button" data-act="jump-entity" data-type="contact" data-id="${c.id}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--card)] border border-primary-soft text-[var(--primary)] font-semibold hover:bg-[var(--primary-light)]">👤 ${c.code ? `@${esc(c.code)} ` : ''}${esc(c.name)}</button>`).join('')}
                ${item.viewerLabel ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full tint-warning font-semibold">📝 對象：${esc(item.viewerLabel)}</span>` : ''}
                ${linkedComm ? `<button type="button" data-act="jump-entity" data-type="community" data-id="${linkedComm.id}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] font-semibold hover:border-[var(--primary)] hover:text-[var(--primary)]">🏢 ${linkedComm.code ? `@${esc(linkedComm.code)} ` : ''}${esc(linkedComm.title)}</button>` : ''}
                ${linkedHouse ? `<button type="button" data-act="jump-entity" data-type="house" data-id="${linkedHouse.id}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] font-semibold hover:border-[var(--primary)] hover:text-[var(--primary)]">🏠 ${houseCode ? `@${esc(houseCode)} ` : ''}${esc(getHouseDisplayTitle(linkedHouse))}</button>` : ''}
                ${linkedListing ? `<button type="button" data-act="jump-entity" data-type="listing" data-id="${linkedListing.id}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--card)] border border-[var(--border)] text-[var(--primary)] font-semibold hover:border-[var(--primary)]">📄 ${linkedListing.code ? `@${esc(linkedListing.code)} ` : ''}${esc(linkedListing.source)}案・${esc(linkedListingHouse?.title || linkedListing.id)} (${linkedListing.priceAsk}萬)</button>` : ''}
                ${scoutMid ? `<button type="button" data-act="jump-scout" data-mid="${esc(scoutMid)}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--card)] border border-primary-soft text-[var(--primary)] font-semibold hover:bg-[var(--primary-light)]">📸 @${esc(scoutMid)} →</button>` : ''}
                ${extraAtChips.map((chip) => chip.act === 'jump-scout'
                  ? `<button type="button" data-act="jump-scout" data-mid="${esc(chip.id)}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--card)] border border-primary-soft text-[var(--primary)] font-semibold hover:bg-[var(--primary-light)]">${chip.icon} ${esc(chip.label)}</button>`
                  : `<button type="button" data-act="jump-entity" data-type="${esc(chip.type)}" data-id="${esc(chip.id)}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--card)] border border-[var(--border)] text-[var(--primary)] font-semibold hover:border-[var(--primary)]">${chip.icon} ${esc(chip.label)}</button>`
                ).join('')}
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

function buildUnifiedAtPickerItems(excludeKeys = []) {
  const ex = new Set(excludeKeys);
  const items = [];
  (db.contacts || []).forEach((c) => {
    const key = `contact:${c.id}`;
    if (ex.has(key)) return;
    items.push({
      id: key,
      title: `👤 ${c.code ? `@${c.code} ` : ''}${c.name}${c.alias ? `（${c.alias}）` : ''}`,
      sub: '人員表 (C)',
      searchFields: [c.code, `@${c.code || ''}`, c.name, c.alias, ...(c.phones || []).map((p) => p.raw)],
      roles: [],
    });
  });
  (db.buyerDemands || []).forEach((dm) => {
    const key = `demand:${dm.id}`;
    if (ex.has(key)) return;
    const b = getContact(dm.buyerContactId);
    items.push({
      id: key,
      title: `🎯 ${dm.code ? `@${dm.code} ` : ''}${b?.name || '買方'}（${dm.budgetMax || 0}萬）`,
      sub: `購屋需求 (${(dm.prefDistricts || []).join('/') || '不限'})`,
      searchFields: [dm.code, `@${dm.code || ''}`, b?.code, b?.name, ...(dm.prefDistricts || []), dm.mustHave],
      roles: [],
    });
  });
  (db.communities || []).forEach((cm) => {
    const key = `community:${cm.id}`;
    if (ex.has(key)) return;
    items.push({
      id: key,
      title: `🏢 ${cm.code ? `@${cm.code} ` : ''}${cm.title}`,
      sub: `單位表 (U) · ${cm.district || ''}`,
      searchFields: [cm.code, `@${cm.code || ''}`, cm.title, cm.district, cm.addressRange],
      roles: [],
    });
  });
  (db.houses || []).forEach((h) => {
    const key = `house:${h.id}`;
    if (ex.has(key)) return;
    const hc = typeof getHouseDisplayCode === 'function' ? getHouseDisplayCode(h) : (h.code || '');
    items.push({
      id: key,
      title: `🏠 ${hc ? `@${hc} ` : ''}${getHouseDisplayTitle(h)}`,
      sub: `物件表 (A) · ${h.district || ''}${h.addressRaw || ''}`,
      searchFields: [h.code, h.tempCode, `@${hc}`, h.title, h.district, h.addressRaw, h.buildingRegNo],
      roles: [],
    });
  });
  (db.devCases || []).forEach((dv) => {
    const key = `devCase:${dv.id}`;
    if (ex.has(key)) return;
    const h = getHouse(dv.houseId);
    items.push({
      id: key,
      title: `🧭 ${dv.code ? `@${dv.code} ` : ''}${getHouseDisplayTitle(h)}`,
      sub: `開發單 (AT) · ${dv.status || ''}`,
      searchFields: [dv.code, `@${dv.code || ''}`, h?.title, h?.addressRaw, dv.ownerName],
      roles: [],
    });
  });
  (db.listings || []).forEach((l) => {
    const key = `listing:${l.id}`;
    if (ex.has(key)) return;
    const h = getHouse(l.houseId);
    items.push({
      id: key,
      title: `📄 ${l.code ? `@${l.code} ` : ''}${l.source}案・${getHouseDisplayTitle(h)} (${l.priceAsk}萬)`,
      sub: `銷售單 (S) · ${l.status || ''}`,
      searchFields: [l.code, `@${l.code || ''}`, h?.title, h?.addressRaw, l.source, l.externalRef],
      roles: [],
    });
  });
  if (typeof scoutState !== 'undefined' && Array.isArray(scoutState.missions)) {
    scoutState.missions.forEach((m) => {
      const mId = m.missionId || m.id;
      const key = `scoutMission:${mId}`;
      if (ex.has(key)) return;
      items.push({
        id: key,
        title: `📸 @${mId} ${m.title || ''}`,
        sub: `掃街單 (M) · ${m.type || ''}`,
        searchFields: [mId, `@${mId}`, m.title, m.primaryLocation, m.brand, m.phone],
        roles: [],
      });
    });
  }
  return items;
}

function buildHousePickerItems(excludeIds = []) {
  const ex = new Set(excludeIds);
  return db.houses
    .filter((h) => !ex.has(h.id))
    .map((h) => {
      const tag = getHouseAssetTag(h);
      const hc = typeof getHouseDisplayCode === 'function' ? getHouseDisplayCode(h) : (h.code || '');
      const fullAddr = `${h.city || ''}${h.district || ''}${h.addressRaw || ''}`;
      return {
        id: h.id,
        title: `${hc ? `[${hc}] ` : ''}${h.title || tag.code}`,
        sub: `${tag.code}${h.parkingType && h.parkingType !== '無' ? ` · ${h.parkingType}車位` : ''}${h.buildingRegNo ? ` · 建號 ${h.buildingRegNo}` : ''}`,
        searchFields: [hc, h.code, h.tempCode, h.title, h.city, h.district, h.addressRaw, fullAddr, h.buildingRegNo, h.parkingType, h.parkingNote, h.buildingType],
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
        title: `${c.code ? `[${c.code}] ` : ''}${c.name}${c.alias ? `（${c.alias}）` : ''}`,
        sub: [firstPhone ? `📞 ${firstPhone}` : '', c.lineId ? `LINE: ${c.lineId}` : '', allRoles.join('、')].filter(Boolean).join(' · ') || '尚無聯絡資訊',
        searchFields: [c.code, c.name, c.alias, ...(c.phones || []).map((p) => p.raw), c.lineId, ...allRoles],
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
      title: `${c.code ? `[${c.code}] ` : ''}${c.title}${c.entityType ? `（${c.entityType}）` : ''}`,
      sub: [c.district, ...(typeof getCommunityAddressRanges === 'function' ? getCommunityAddressRanges(c).slice(0, 2) : [c.addressRange]), c.status].filter(Boolean).join(' · ') || '單位',
      searchFields: [c.code, c.title, c.entityType, c.district, c.addressRange, ...(Array.isArray(c.addressRanges) ? c.addressRanges : []), c.status, ...(c.aliases || [])],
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
        title: `${l.code ? `[${l.code}] ` : ''}${l.source}案・${getHouseDisplayTitle(h)} (${l.priceAsk}萬)`,
        sub: [l.status, l.contractType, h?.district, h?.addressRaw].filter(Boolean).join(' · '),
        searchFields: [l.code, l.source, l.status, l.contractType, l.externalRef, h?.code, h?.title, h?.city, h?.district, h?.addressRaw, h?.buildingRegNo],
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

function parseLinkedRefKey(key) {
  const s = String(key || '');
  const idx = s.indexOf(':');
  if (idx <= 0) return null;
  const type = s.slice(0, idx).trim();
  const id = s.slice(idx + 1).trim();
  return (type && id) ? { type, id } : null;
}

function dedupLinkedRefs(refs = []) {
  const seen = new Set();
  const out = [];
  (Array.isArray(refs) ? refs : []).forEach((r) => {
    if (!r || !r.type || !r.id) return;
    const k = `${r.type}:${r.id}`;
    if (seen.has(k)) return;
    seen.add(k);
    out.push({ type: String(r.type), id: String(r.id) });
  });
  return out;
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
  const preScoutMid = preType === 'scoutMission' ? preId : '';

  let draftLinkedRefs = [];
  if (preType === 'demand' && preId) draftLinkedRefs.push({ type: 'demand', id: preId });
  if (preType === 'devCase' && preId) draftLinkedRefs.push({ type: 'devCase', id: preId });
  if (preType === 'scoutMission' && preId) draftLinkedRefs.push({ type: 'scoutMission', id: preId });

  openModal(`
    <form id="f-qlog" class="space-y-3">
      <div class="flex items-center justify-between"><h3 class="font-bold text-base">＋ 新增歷史事件紀錄</h3><button type="button" id="m-close">✕</button></div>
      <div class="grid grid-cols-3 gap-2">
        <label class="text-xs space-y-1 block"><span>日期</span><input id="ql-date" type="date" value="${todayStr()}" required /></label>
        <label class="text-xs space-y-1 block"><span>互動類別</span><select id="ql-type">${LOG_TYPES.map((t) => `<option ${preType === 'scoutMission' && t === '現場判斷' ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="text-xs space-y-1 block"><span>方向</span><select id="ql-dir"><option>主動聯繫</option><option>客戶主動來電／來訊</option><option ${preType === 'scoutMission' ? 'selected' : ''}>內部紀錄</option></select></label>
      </div>
      <div class="space-y-2 p-3 rounded-xl bg-[var(--background)] border border-[var(--border)]">
        <div class="text-xs font-bold text-[var(--primary)]">@ 跨表多對象串接（單一紀錄・自動投影至所有標記頁）</div>
        <div id="ql-at-chips" class="flex flex-wrap gap-1.5"></div>
        <div class="flex items-start gap-1.5">
          <div id="ql-at-picker" class="flex-1 min-w-0"></div>
          <button type="button" id="ql-at-add" class="px-2.5 py-2 rounded-lg text-xs font-bold tint-primary shrink-0 whitespace-nowrap">＋ @串接</button>
        </div>
        <details class="pt-1 border-t border-[var(--border)]">
          <summary class="text-[11px] font-semibold text-[var(--muted-foreground)] cursor-pointer select-none">展開指定主關聯欄位（人物／單位／物件／銷售單）</summary>
          <div class="mt-2 space-y-2">
            <div class="space-y-1">
              <span class="text-xs font-semibold text-[var(--foreground)] block">👤 關聯人員 (C)</span>
              <div id="ql-contact-picker"></div>
            </div>
            <div class="space-y-1">
              <span class="text-xs font-semibold text-[var(--foreground)] block">🏢 關聯單位 (U)</span>
              <div id="ql-comm-picker"></div>
            </div>
            <div class="space-y-1">
              <span class="text-xs font-semibold text-[var(--foreground)] block">🏠 關聯物件 (A / AT)</span>
              <div id="ql-house-picker"></div>
            </div>
            <div class="space-y-1">
              <span class="text-xs font-semibold text-[var(--foreground)] block">📄 關聯銷售單 (S・選取時自動帶入對應物件)</span>
              <div id="ql-listing-picker"></div>
            </div>
          </div>
        </details>
      </div>
      <label class="text-xs space-y-1 block">
        <span>看房／往來對象姓名或線索（選填）</span>
        <input id="ql-viewer" type="text" placeholder="例：王先生／住南京東路（尚未建檔時先記線索，事後可編輯補綁客戶）" />
      </label>
      <label class="text-xs space-y-1 block"><span>事件／互動內容</span><textarea id="ql-note" rows="3" required></textarea></label>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <label class="text-xs space-y-1 block"><span>順手建立提醒日期（選填）</span><input id="ql-rem-date" type="date" /></label>
        <label class="text-xs space-y-1 block"><span>指定時間（選填・未填預設 21:00）</span><input id="ql-rem-time" type="time" /></label>
      </div>
      <button type="submit" class="w-full py-2.5 rounded-xl text-sm font-bold bg-[var(--primary)] text-[var(--primary-foreground)]">寫入歷史紀錄</button>
    </form>
  `);
  document.getElementById('m-close').onclick = closeModal;

  let atPicker = null;
  const renderAtSection = () => {
    const chipsBox = document.getElementById('ql-at-chips');
    if (chipsBox) {
      if (!draftLinkedRefs.length) {
        chipsBox.innerHTML = `<span class="text-[11px] text-[var(--muted-foreground)]">可搜尋並 @ 串接多個對象（支援 C001、C001-A、U001、A001、AT001、S001、M001）。</span>`;
      } else {
        chipsBox.innerHTML = draftLinkedRefs.map((ref, idx) => {
          const disp = resolveLinkedRefDisplay(ref);
          const lbl = disp ? `${disp.icon} ${disp.label}` : `@${ref.type}:${ref.id}`;
          return `
            <span class="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-full bg-[var(--card)] border border-primary-soft text-[11px] text-[var(--primary)] font-semibold">
              <span>${esc(lbl)}</span>
              <button type="button" data-ql-rm-at="${idx}" class="w-4 h-4 rounded-full hover:bg-[var(--error)] hover:text-white text-[var(--error)] font-bold inline-flex items-center justify-center transition">×</button>
            </span>
          `;
        }).join('');
        chipsBox.querySelectorAll('[data-ql-rm-at]').forEach((b) => {
          b.onclick = () => {
            draftLinkedRefs.splice(Number(b.dataset.qlRmAt), 1);
            renderAtSection();
          };
        });
      }
    }
    const exKeys = draftLinkedRefs.map((r) => `${r.type}:${r.id}`);
    atPicker = mountSearchablePicker({
      containerId: 'ql-at-picker',
      hiddenInputId: 'ql-at-val',
      items: buildUnifiedAtPickerItems(exKeys),
      placeholder: '輸入編號或名稱搜尋 @C001 / @C001-A / @U001 / @A001 / @AT001 / @S001 / @M001...',
      emptyText: '查無可串接對象',
    });
  };
  renderAtSection();

  document.getElementById('ql-at-add').onclick = () => {
    const val = atPicker?.getValue() || document.getElementById('ql-at-val')?.value || '';
    const parsed = parseLinkedRefKey(val);
    if (!parsed) { showToast('請先搜尋並點選要 @ 串接的對象'); return; }
    draftLinkedRefs = dedupLinkedRefs([...draftLinkedRefs, parsed]);
    renderAtSection();
  };

  const contactPicker = mountSearchablePicker({
    containerId: 'ql-contact-picker',
    hiddenInputId: 'ql-contact',
    items: buildContactPickerItems(),
    initialId: preContactId,
    placeholder: '搜尋編號、姓名、電話、LINE、身份...',
    emptyText: '查無符合聯絡人',
  });
  const commPicker = mountSearchablePicker({
    containerId: 'ql-comm-picker',
    hiddenInputId: 'ql-comm',
    items: buildCommunityPickerItems(),
    initialId: preCommId,
    placeholder: '搜尋編號、社區、鄰里、商圈單位...',
    emptyText: '查無符合社區／單位',
  });
  const housePicker = mountSearchablePicker({
    containerId: 'ql-house-picker',
    hiddenInputId: 'ql-house',
    items: buildHousePickerItems(),
    initialId: preHouseId,
    placeholder: '搜尋編號、案名、縣市／行政區、門牌、建號...',
    emptyText: '查無符合房屋',
  });
  const listingPicker = mountSearchablePicker({
    containerId: 'ql-listing-picker',
    hiddenInputId: 'ql-listing',
    items: buildListingPickerItems(),
    initialId: preListingId,
    placeholder: '搜尋編號、在售庫存案名、案編、來源...',
    emptyText: '查無符合銷售單',
  });

  document.getElementById('f-qlog').onsubmit = (e) => {
    e.preventDefault();
    const pendingAt = parseLinkedRefKey(atPicker?.getValue() || document.getElementById('ql-at-val')?.value || '');
    const allLinkedRefs = dedupLinkedRefs(pendingAt ? [...draftLinkedRefs, pendingAt] : draftLinkedRefs);

    const cid = contactPicker.getValue() || document.getElementById('ql-contact').value;
    let commId = commPicker.getValue() || document.getElementById('ql-comm').value;
    let lid = listingPicker.getValue() || document.getElementById('ql-listing').value;
    let hid = housePicker.getValue() || document.getElementById('ql-house').value;
    let scoutMid = preScoutMid;

    // Mirror @ linkedRefs into primary FK fields so every view & stat stays synchronized
    const contactIdSet = new Set(cid ? [cid] : []);
    allLinkedRefs.forEach((r) => {
      if (r.type === 'contact') contactIdSet.add(r.id);
      else if (r.type === 'demand') {
        const dm = getDemand(r.id);
        if (dm?.buyerContactId) contactIdSet.add(dm.buyerContactId);
      } else if (r.type === 'community' && !commId) commId = r.id;
      else if (r.type === 'house' && !hid) hid = r.id;
      else if (r.type === 'devCase' && !hid) {
        const dv = getDevCase(r.id);
        if (dv?.houseId) hid = dv.houseId;
      } else if (r.type === 'listing' && !lid) lid = r.id;
      else if (r.type === 'scoutMission' && !scoutMid) scoutMid = r.id;
    });

    if (lid && !hid) hid = getListing(lid)?.houseId || '';
    if (hid && !commId) commId = getHouse(hid)?.communityId || '';

    const contactIds = [...contactIdSet];
    let finalRefType = preType || '';
    let finalRefId = preId || '';
    const refCleared = (
      (finalRefType === 'community' && !commId)
      || (finalRefType === 'listing' && !lid)
      || (finalRefType === 'contact' && !contactIds.includes(finalRefId))
      || (finalRefType === 'house' && !hid)
    );
    if (!finalRefType || !finalRefId || refCleared) {
      if (lid) { finalRefType = 'listing'; finalRefId = lid; }
      else if (contactIds.length) { finalRefType = 'contact'; finalRefId = contactIds[0]; }
      else if (commId) { finalRefType = 'community'; finalRefId = commId; }
      else if (hid) { finalRefType = 'house'; finalRefId = hid; }
      else if (scoutMid) { finalRefType = 'scoutMission'; finalRefId = scoutMid; }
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
      contactIds,
      houseId: hid,
      communityId: commId,
      listingId: lid,
      scoutMissionId: scoutMid || '',
      linkedRefs: allLinkedRefs,
      refType: finalRefType,
      refId: finalRefId,
      isSystem: false,
      createdAt: nowIso(),
    });
    const remDate = document.getElementById('ql-rem-date').value;
    const remTime = normalizeDueTime(document.getElementById('ql-rem-time')?.value);
    if (remDate) {
      const newRem = { id: genId('R'), sourceType: preType || (contactIds[0] ? 'contact' : 'standalone'), sourceId: preId || contactIds[0] || '', kind: 'manual', dedupKey: `manual:${logId}`, title: note.slice(0, 32), dueDate: remDate, dueTime: remTime, gcalEventId: '', contactIds, isContractObligation: false, status: 'open', snoozeCount: 0, originLogId: logId, completedAt: null, createdAt: nowIso(), updatedAt: nowIso() };
      db.reminders.push(newRem);
      syncReminderToCalendar('upsert', newRem);
    }
    closeModal();
    persist('已新增歷史紀錄');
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
  let draftLinkedRefs = dedupLinkedRefs(log.linkedRefs || []);
  let confirmDelete = false;

  const renderEditModal = () => {
    const boundContacts = draftContactIds.map((cid) => getContact(cid)).filter(Boolean);
    openModal(`
      <div class="space-y-3">
        <div class="flex items-center justify-between gap-2">
          <h3 class="font-bold text-base">✎ 編輯歷史紀錄</h3>
          <button type="button" id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)] shrink-0">✕</button>
        </div>

        <div class="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs">
          <button type="button" id="alc-tab-edit" class="py-1.5 px-2 rounded-lg font-bold ${tabMode === 'edit' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}">✎ 編輯內容與 @ 串接</button>
          <button type="button" id="alc-tab-new" class="py-1.5 px-2 rounded-lg font-bold ${tabMode === 'newContact' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}">＋ 快速新建人員並綁定</button>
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

            <!-- @ 跨表多對象串接區 -->
            <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2.5 text-xs">
              <div class="font-bold text-[var(--primary)]">@ 跨表多對象串接（C / C-A / U / A / AT / S / M）</div>
              ${draftLinkedRefs.length === 0
                ? `<div class="text-[11px] text-[var(--muted-foreground)]">尚未加入額外 @ 串接標籤，可在下方搜尋加入。</div>`
                : `<div class="flex flex-wrap gap-1.5">
                    ${draftLinkedRefs.map((ref, idx) => {
                      const disp = resolveLinkedRefDisplay(ref);
                      const lbl = disp ? `${disp.icon} ${disp.label}` : `@${ref.type}:${ref.id}`;
                      return `
                        <span class="inline-flex items-center gap-1 pl-2.5 pr-1 py-0.5 rounded-full bg-[var(--card)] border border-primary-soft text-[var(--primary)] font-semibold">
                          <span>${esc(lbl)}</span>
                          <button type="button" data-el-rm-at="${idx}" class="w-5 h-5 rounded-full hover:bg-[var(--error)] hover:text-white text-[var(--error)] font-bold inline-flex items-center justify-center transition">×</button>
                        </span>
                      `;
                    }).join('')}
                  </div>`}
              <div class="flex items-start gap-1.5">
                <div id="el-at-picker" class="flex-1 min-w-0"></div>
                <button type="button" id="el-at-add-btn" class="px-2.5 py-2 rounded-lg text-xs font-bold tint-primary shrink-0 whitespace-nowrap">＋ @加入</button>
              </div>

              <!-- 1. 人員 -->
              <div class="space-y-1.5 pt-2 border-t border-[var(--border)]">
                <div class="font-semibold text-[var(--foreground)]">👤 關聯人員 (C・點 × 移除，下方搜尋可補加)</div>
                ${boundContacts.length === 0
                  ? `<div class="text-[11px] text-[var(--muted-foreground)]">尚未綁定人員。</div>`
                  : `<div class="flex flex-wrap gap-1.5">
                      ${boundContacts.map((c) => `
                        <span class="inline-flex items-center gap-1 pl-2.5 pr-1 py-0.5 rounded-full bg-[var(--card)] border border-primary-soft text-[var(--primary)] font-semibold">
                          <span>👤 ${c.code ? `@${esc(c.code)} ` : ''}${esc(c.name)}</span>
                          <button type="button" data-alc-rm="${c.id}" class="w-5 h-5 rounded-full hover:bg-[var(--error)] hover:text-white text-[var(--error)] font-bold inline-flex items-center justify-center transition" title="移除「${esc(c.name)}」">×</button>
                        </span>
                      `).join('')}
                    </div>`}
                <div class="flex items-start gap-1.5">
                  <div id="alc-contact-picker" class="flex-1 min-w-0"></div>
                  <button type="button" id="alc-add-contact-btn" class="px-2.5 py-2 rounded-lg text-xs font-bold tint-primary shrink-0 whitespace-nowrap">＋ 加入</button>
                </div>
              </div>

              <!-- 2. 單位 -->
              <div class="space-y-1">
                <div class="font-semibold text-[var(--foreground)]">🏢 關聯單位 (U)</div>
                <div id="el-comm-picker"></div>
              </div>

              <!-- 3. 物件 -->
              <div class="space-y-1">
                <div class="font-semibold text-[var(--foreground)]">🏠 關聯物件 (A / AT)</div>
                <div id="el-house-picker"></div>
              </div>

              <!-- 4. 銷售單 -->
              <div class="space-y-1">
                <div class="font-semibold text-[var(--foreground)]">📄 關聯銷售單 (S・綁定時會自動帶入所屬物件)</div>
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
            <button type="submit" class="w-full py-2.5 rounded-xl text-sm font-bold btn-primary">建立新人員並綁定本筆紀錄</button>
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
      document.querySelectorAll('[data-el-rm-at]').forEach((rmBtn) => {
        rmBtn.onclick = () => {
          syncDraftFromInputs();
          draftLinkedRefs.splice(Number(rmBtn.dataset.elRmAt), 1);
          renderEditModal();
        };
      });
      document.querySelectorAll('[data-alc-rm]').forEach((rmBtn) => {
        rmBtn.onclick = () => {
          syncDraftFromInputs();
          const rmId = rmBtn.dataset.alcRm;
          draftContactIds = draftContactIds.filter((x) => x !== rmId);
          renderEditModal();
        };
      });

      const elAtPicker = mountSearchablePicker({
        containerId: 'el-at-picker',
        hiddenInputId: 'el-at-val',
        items: buildUnifiedAtPickerItems(draftLinkedRefs.map((r) => `${r.type}:${r.id}`)),
        placeholder: '搜尋 @C001 / @C001-A / @U001 / @A001 / @AT001 / @S001 / @M001...',
        emptyText: '查無可串接對象',
      });
      const contactPicker = mountSearchablePicker({
        containerId: 'alc-contact-picker',
        hiddenInputId: 'alc-cid',
        items: buildContactPickerItems(draftContactIds),
        placeholder: '搜尋人員編號或姓名加入關聯...',
        emptyText: '查無可加入人員',
      });
      const commPicker = mountSearchablePicker({
        containerId: 'el-comm-picker',
        hiddenInputId: 'el-comm',
        items: buildCommunityPickerItems(),
        initialId: draftCommId,
        placeholder: '搜尋編號、社區、鄰里、單位...',
        emptyText: '查無符合社區／單位',
      });
      const housePicker = mountSearchablePicker({
        containerId: 'el-house-picker',
        hiddenInputId: 'el-house',
        items: buildHousePickerItems(),
        initialId: draftHouseId,
        placeholder: '搜尋編號、案名、區域、門牌、建號...',
        emptyText: '查無符合房屋',
      });
      const listingPicker = mountSearchablePicker({
        containerId: 'el-listing-picker',
        hiddenInputId: 'el-listing',
        items: buildListingPickerItems(),
        initialId: draftListingId,
        placeholder: '搜尋銷售單編號、案名...',
        emptyText: '查無符合銷售單',
      });

      document.getElementById('el-at-add-btn').onclick = () => {
        syncDraftFromInputs();
        const parsed = parseLinkedRefKey(elAtPicker.getValue() || document.getElementById('el-at-val')?.value || '');
        if (!parsed) { showToast('請先搜尋並點選要 @ 串接的對象'); return; }
        draftLinkedRefs = dedupLinkedRefs([...draftLinkedRefs, parsed]);
        renderEditModal();
      };

      document.getElementById('alc-add-contact-btn').onclick = () => {
        syncDraftFromInputs();
        const cid = contactPicker.getValue() || document.getElementById('alc-cid').value;
        if (!cid) { showToast('請先搜尋並點選要加入的人員'); return; }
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
        persist('已刪除歷史紀錄');
        render();
      };

      document.getElementById('f-edit-log').onsubmit = (e) => {
        e.preventDefault();
        syncDraftFromInputs();
        const pendingAt = parseLinkedRefKey(elAtPicker.getValue() || document.getElementById('el-at-val')?.value || '');
        const finalLinkedRefs = dedupLinkedRefs(pendingAt ? [...draftLinkedRefs, pendingAt] : draftLinkedRefs);
        let pickedComm = commPicker.getValue() || document.getElementById('el-comm').value;
        let pickedListing = listingPicker.getValue() || document.getElementById('el-listing').value;
        let pickedHouse = housePicker.getValue() || document.getElementById('el-house').value;
        const prevHouse = log.houseId || '';
        const cidSet = new Set(draftContactIds);
        finalLinkedRefs.forEach((r) => {
          if (r.type === 'contact') cidSet.add(r.id);
          else if (r.type === 'community' && !pickedComm) pickedComm = r.id;
          else if (r.type === 'house' && !pickedHouse) pickedHouse = r.id;
          else if (r.type === 'devCase' && !pickedHouse) {
            const dv = getDevCase(r.id);
            if (dv?.houseId) pickedHouse = dv.houseId;
          } else if (r.type === 'listing' && !pickedListing) pickedListing = r.id;
          else if (r.type === 'scoutMission' && !log.scoutMissionId) log.scoutMissionId = r.id;
        });
        if (pickedListing && !pickedHouse) {
          pickedHouse = getListing(pickedListing)?.houseId || '';
        }
        if (pickedHouse && pickedHouse !== prevHouse && !pickedComm) {
          pickedComm = getHouse(pickedHouse)?.communityId || '';
        }
        log.date = draftDate || todayStr();
        log.type = draftType || LOG_TYPES[0];
        log.direction = draftDir || '主動聯繫';
        log.viewerLabel = String(draftViewer || '').trim();
        log.note = String(draftNote || '').trim();
        log.contactIds = [...cidSet];
        log.houseId = pickedHouse;
        log.communityId = pickedComm;
        log.listingId = pickedListing;
        log.linkedRefs = finalLinkedRefs;
        log.updatedAt = nowIso();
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
        persist('已儲存歷史紀錄修改');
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
          contactPermission: '啟用',
          preferredChannel: 'LINE優先',
          contactWindowNote: '',
          referredByContactId: '',
          referralNote: '',
          relatedContacts: [],
          careTier: '重點經營',
          careCycleDays: 0,
          specialDates: [],
          note: draftViewer && draftViewer !== name ? `初次往來線索：${draftViewer}` : '',
          createdAt: now,
          updatedAt: now,
          archivedAt: null,
        });
        if (!log.contactIds.includes(cid)) log.contactIds.push(cid);
        if (!draftContactIds.includes(cid)) draftContactIds.push(cid);
        closeModal();
        persist(`已建立「${name}」並加入本筆歷史紀錄`);
        render();
        if (openDemandAfter) openNewDemandModal(cid);
      };
    }
  };

  renderEditModal();
}
