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
    const lTitle = typeof getListingDisplayTitle === 'function' ? getListingDisplayTitle(l, h) : (h?.title || l.id);
    return { type: 'listing', id: l.id, code: l.code || '', label: `${l.code ? `@${l.code} ` : ''}${l.source}案・${lTitle}`, icon: '📄', act: 'jump-entity' };
  }
  if (ref.type === 'scoutMission') {
    return { type: 'scoutMission', id: ref.id, code: ref.id, label: `@${ref.id}`, icon: '📸', act: 'jump-scout' };
  }
  return null;
}

function renderActivityTimeline(refType, refId, houseId) {
  // v2.0.0：同屋多件（聯盟重複接案）時，銷售單 03｜歷史不混入「另一筆銷售單」的系統／總表同步紀錄
  const isOtherListingSystemLog = (l) => Boolean(
    refType === 'listing'
    && l.listingId
    && l.listingId !== refId
    && (l.isSystem === true || (typeof isNonPersonalMasterSyncLog === 'function' && isNonPersonalMasterSyncLog(l)))
  );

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
    if (isOtherListingSystemLog(l)) return false;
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
                ${linkedListing ? `<button type="button" data-act="jump-entity" data-type="listing" data-id="${linkedListing.id}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--card)] border border-[var(--border)] text-[var(--primary)] font-semibold hover:border-[var(--primary)]">📄 ${linkedListing.code ? `@${esc(linkedListing.code)} ` : ''}${esc(linkedListing.source)}案・${esc(typeof getListingDisplayTitle === 'function' ? getListingDisplayTitle(linkedListing, linkedListingHouse) : (linkedListingHouse?.title || linkedListing.id))} (${linkedListing.priceAsk}萬)</button>` : ''}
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

// v2.0.0：4 分頁 @ 跨表選擇資料（人員 / 單位 / 物件 / 其他），物件分頁優先排序「個人案與開發單」在前
function buildTabbedAtPickerItems(excludeKeys = []) {
  const ex = new Set(excludeKeys);
  const buckets = { person: [], unit: [], property: [], other: [] };

  // 1. 人員：C 人脈 ＋ 緊跟在該買方底下的 C-A/B/C 購屋需求
  const demandsByBuyer = new Map();
  const orphanDemands = [];
  (db.buyerDemands || []).forEach((dm) => {
    if (dm.buyerContactId && getContact(dm.buyerContactId)) {
      if (!demandsByBuyer.has(dm.buyerContactId)) demandsByBuyer.set(dm.buyerContactId, []);
      demandsByBuyer.get(dm.buyerContactId).push(dm);
    } else {
      orphanDemands.push(dm);
    }
  });
  const pushDemandItem = (dm, buyer) => {
    const key = `demand:${dm.id}`;
    if (ex.has(key)) return;
    buckets.person.push({
      id: key,
      type: 'demand',
      refId: dm.id,
      title: `🎯 ${dm.code ? `@${dm.code} ` : ''}${buyer?.name || '買方'}（${dm.budgetMax || 0}萬）`,
      sub: `購屋需求 · ${(dm.prefDistricts || []).join('/') || '不限區'}`,
      searchFields: [dm.code, `@${dm.code || ''}`, buyer?.code, buyer?.name, buyer?.alias, ...(dm.prefDistricts || []), dm.mustHave, ...(dm.prefTypes || [])],
    });
  };
  (db.contacts || []).forEach((c) => {
    const key = `contact:${c.id}`;
    if (!ex.has(key)) {
      const roles = typeof getEffectiveContactRoles === 'function' ? getEffectiveContactRoles(c) : [];
      const phone = (c.phones || []).find((p) => p.raw)?.raw || '';
      buckets.person.push({
        id: key,
        type: 'contact',
        refId: c.id,
        title: `👤 ${c.code ? `@${c.code} ` : ''}${c.name}${c.alias ? `（${c.alias}）` : ''}`,
        sub: [roles.join('、') || '人脈', phone].filter(Boolean).join(' · '),
        searchFields: [c.code, `@${c.code || ''}`, c.name, c.alias, ...(c.phones || []).map((p) => p.raw), c.lineId, ...roles],
      });
    }
    (demandsByBuyer.get(c.id) || []).forEach((dm) => pushDemandItem(dm, c));
  });
  orphanDemands.forEach((dm) => pushDemandItem(dm, null));

  // 2. 單位：U 社區／鄰里／商圈
  (db.communities || []).forEach((cm) => {
    const key = `community:${cm.id}`;
    if (ex.has(key)) return;
    buckets.unit.push({
      id: key,
      type: 'community',
      refId: cm.id,
      title: `🏢 ${cm.code ? `@${cm.code} ` : ''}${cm.title}`,
      sub: [cm.entityType || '社區', cm.district, cm.status].filter(Boolean).join(' · '),
      searchFields: [cm.code, `@${cm.code || ''}`, cm.title, cm.entityType, cm.district, cm.addressRange, ...(Array.isArray(cm.addressRanges) ? cm.addressRanges : []), ...(cm.aliases || [])],
    });
  });

  // 3. 物件：優先排「個人銷售單 S → 開發單 AT → 公司／配案銷售單 S → 純房屋主檔 A」
  const personalListings = [];
  const otherListings = [];
  (db.listings || []).forEach((l) => {
    const key = `listing:${l.id}`;
    if (ex.has(key)) return;
    const h = getHouse(l.houseId);
    const lTitle = typeof getListingDisplayTitle === 'function' ? getListingDisplayTitle(l, h) : getHouseDisplayTitle(h);
    const item = {
      id: key,
      type: 'listing',
      refId: l.id,
      title: `📄 ${l.code ? `@${l.code} ` : ''}[${l.source}案] ${lTitle} (${l.priceAsk || 0}萬)`,
      sub: [l.status, h?.district, h?.addressRaw, l.externalRef].filter(Boolean).join(' · '),
      searchFields: [l.code, `@${l.code || ''}`, l.title, lTitle, l.source, l.status, l.externalRef, h?.code, h?.title, h?.district, h?.addressRaw, h?.buildingType, h?.parkingType],
    };
    if (l.source === '個人') personalListings.push(item);
    else otherListings.push(item);
  });

  const devItems = [];
  (db.devCases || []).forEach((dv) => {
    const key = `devCase:${dv.id}`;
    if (ex.has(key)) return;
    const h = getHouse(dv.houseId);
    devItems.push({
      id: key,
      type: 'devCase',
      refId: dv.id,
      title: `🧭 ${dv.code ? `@${dv.code} ` : ''}[開發] ${getHouseDisplayTitle(h)}`,
      sub: [dv.status, dv.grade ? `${dv.grade}級` : '', h?.district, h?.addressRaw].filter(Boolean).join(' · '),
      searchFields: [dv.code, `@${dv.code || ''}`, dv.status, dv.ownerName, h?.code, h?.tempCode, h?.title, h?.district, h?.addressRaw, h?.buildingType],
    });
  });

  const houseItems = [];
  (db.houses || []).forEach((h) => {
    const key = `house:${h.id}`;
    if (ex.has(key)) return;
    const hc = typeof getHouseDisplayCode === 'function' ? getHouseDisplayCode(h) : (h.code || '');
    houseItems.push({
      id: key,
      type: 'house',
      refId: h.id,
      title: `🏠 ${hc ? `@${hc} ` : ''}[物件] ${getHouseDisplayTitle(h)}`,
      sub: [h.district, h.addressRaw, h.buildingType].filter(Boolean).join(' · '),
      searchFields: [h.code, h.tempCode, `@${hc}`, h.title, h.district, h.addressRaw, h.buildingRegNo, h.buildingType, h.parkingType],
    });
  });

  buckets.property = [...personalListings, ...devItems, ...otherListings, ...houseItems];

  // 4. 其他：M 外勤隨手拍任務組（及未來擴充對象）
  if (typeof scoutState !== 'undefined' && Array.isArray(scoutState.missions)) {
    scoutState.missions.forEach((m) => {
      const mId = m.missionId || m.id;
      const key = `scoutMission:${mId}`;
      if (ex.has(key)) return;
      buckets.other.push({
        id: key,
        type: 'scoutMission',
        refId: mId,
        title: `📸 @${mId} ${m.title || ''}`,
        sub: [m.type, m.primaryLocation, m.date].filter(Boolean).join(' · '),
        searchFields: [mId, `@${mId}`, m.title, m.primaryLocation, m.brand, m.phone, m.type],
      });
    });
  }

  return buckets;
}

function buildUnifiedAtPickerItems(excludeKeys = []) {
  const b = buildTabbedAtPickerItems(excludeKeys);
  return [...b.person, ...b.unit, ...b.property, ...b.other];
}

// v2.0.0：精簡 4 分頁 @ 單一選擇器（點擊項目直接加入上方已選標籤，不佔高度）
function mountTabbedAtPicker({
  containerId,
  getRefs,
  setRefs,
  initialTab = 'person',
  onChange = null,
}) {
  const wrap = document.getElementById(containerId);
  if (!wrap) return { rerender: () => {} };

  const TAB_DEFS = [
    { key: 'person', label: '人員' },
    { key: 'unit', label: '單位' },
    { key: 'property', label: '物件' },
    { key: 'other', label: '其他' },
  ];
  let activeTab = TAB_DEFS.some((t) => t.key === initialTab) ? initialTab : 'person';
  let query = '';
  const uid = `${containerId}-${Math.random().toString(36).slice(2, 7)}`;

  const renderPicker = (focusSearch = false) => {
    const refs = dedupLinkedRefs(getRefs());
    const exKeys = refs.map((r) => `${r.type}:${r.id}`);
    const buckets = buildTabbedAtPickerItems(exKeys);
    const activeItems = buckets[activeTab] || [];
    const filtered = activeItems.filter((it) => matchMultiKeywords(it.searchFields || [it.title, it.sub], query));
    const shown = filtered.slice(0, 24);

    // 若搜尋有輸入但當前分頁無結果，提示其他分頁命中筆數並提供一鍵切換
    let otherHitsHtml = '';
    if (query.trim() && filtered.length === 0) {
      const otherHits = TAB_DEFS
        .filter((t) => t.key !== activeTab)
        .map((t) => ({
          ...t,
          cnt: (buckets[t.key] || []).filter((it) => matchMultiKeywords(it.searchFields || [it.title, it.sub], query)).length,
        }))
        .filter((x) => x.cnt > 0);
      if (otherHits.length) {
        otherHitsHtml = `
          <div class="px-2.5 py-2 text-[11px] text-[var(--muted-foreground)] flex flex-wrap items-center gap-1.5">
            <span>此分頁無符合，其他分頁有：</span>
            ${otherHits.map((h) => `<button type="button" data-at-jump-tab="${h.key}" class="px-2 py-0.5 rounded-full tint-primary font-bold">${h.label} (${h.cnt})</button>`).join('')}
          </div>
        `;
      }
    }

    wrap.innerHTML = `
      <div class="space-y-2 p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
        <div class="flex items-center justify-between gap-2">
          <div class="text-xs font-bold text-[var(--primary)]">@ 關聯對象（點選即加入）</div>
          <span class="text-[11px] text-[var(--muted-foreground)]">已選 ${refs.length}</span>
        </div>

        <div class="flex flex-wrap gap-1.5 min-h-[24px]">
          ${refs.length === 0
            ? `<span class="text-[11px] text-[var(--muted-foreground)]">尚未標記對象，請於下方分頁搜尋並點選加入。</span>`
            : refs.map((ref, idx) => {
                const disp = resolveLinkedRefDisplay(ref);
                const lbl = disp ? `${disp.icon} ${disp.label}` : `@${ref.type}:${ref.id}`;
                return `
                  <span class="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-full bg-[var(--card)] border border-primary-soft text-[11px] text-[var(--primary)] font-semibold">
                    <span class="truncate max-w-[200px]">${esc(lbl)}</span>
                    <button type="button" data-at-rm="${idx}" class="w-4 h-4 rounded-full hover:bg-[var(--error)] hover:text-white text-[var(--error)] font-bold inline-flex items-center justify-center transition">×</button>
                  </span>
                `;
              }).join('')}
        </div>

        <div class="grid grid-cols-4 gap-1 p-0.5 rounded-lg bg-[var(--card)] border border-[var(--border)]">
          ${TAB_DEFS.map((t) => {
            const cnt = (buckets[t.key] || []).length;
            const active = activeTab === t.key;
            return `<button type="button" data-at-tab="${t.key}" class="py-1 px-1.5 rounded-md text-[11px] font-bold transition whitespace-nowrap ${active ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'}">${t.label} <span class="opacity-80">(${cnt})</span></button>`;
          }).join('')}
        </div>

        <div class="relative">
          <input type="text" id="${uid}-q" value="${esc(query)}" placeholder="搜尋編號或名稱（空白且 +或 -排除）..." class="!py-1.5 !text-xs ${query ? '!pr-7' : ''}" autocomplete="off" />
          ${query ? `<button type="button" id="${uid}-clr" class="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-[var(--muted-foreground)] hover:text-[var(--foreground)] font-bold">✕</button>` : ''}
        </div>

        <div class="max-h-36 overflow-y-auto rounded-lg border border-[var(--card-border)] bg-[var(--card)] divide-y divide-[var(--card-border)]">
          ${shown.length === 0
            ? (otherHitsHtml || `<div class="p-2.5 text-[11px] text-center text-[var(--muted-foreground)]">查無符合項目</div>`)
            : shown.map((it) => `
                <button type="button" data-at-pick="${esc(it.id)}" class="w-full text-left px-2.5 py-1.5 hover:bg-[var(--primary-light)] transition flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="text-xs font-semibold truncate">${esc(it.title)}</div>
                    ${it.sub ? `<div class="text-[11px] text-[var(--muted-foreground)] truncate">${esc(it.sub)}</div>` : ''}
                  </div>
                  <span class="text-[11px] font-bold text-[var(--primary)] shrink-0">＋</span>
                </button>
              `).join('')
          }
          ${filtered.length > 24 ? `<div class="px-2.5 py-1 text-[10px] text-center text-[var(--muted-foreground)] bg-[var(--background)]">僅顯示前 24 筆（共 ${filtered.length} 筆），請輸入關鍵字縮小範圍</div>` : ''}
        </div>
      </div>
    `;

    wrap.querySelectorAll('[data-at-rm]').forEach((b) => {
      b.onclick = () => {
        const next = dedupLinkedRefs(getRefs());
        next.splice(Number(b.dataset.atRm), 1);
        setRefs(next);
        if (typeof onChange === 'function') onChange(next);
        renderPicker(false);
      };
    });

    wrap.querySelectorAll('[data-at-tab], [data-at-jump-tab]').forEach((b) => {
      b.onclick = () => {
        activeTab = b.dataset.atTab || b.dataset.atJumpTab;
        renderPicker(true);
      };
    });

    wrap.querySelectorAll('[data-at-pick]').forEach((b) => {
      b.onclick = () => {
        const parsed = parseLinkedRefKey(b.dataset.atPick);
        if (!parsed) return;
        const next = dedupLinkedRefs([...getRefs(), parsed]);
        setRefs(next);
        if (typeof onChange === 'function') onChange(next);
        renderPicker(false);
      };
    });

    const qInput = document.getElementById(`${uid}-q`);
    if (qInput) {
      qInput.oninput = (e) => {
        query = e.target.value;
        const pos = e.target.selectionStart;
        renderPicker(false);
        const again = document.getElementById(`${uid}-q`);
        if (again) {
          again.focus();
          try { again.setSelectionRange(pos, pos); } catch (_) {}
        }
      };
      if (focusSearch) qInput.focus();
    }

    const clrBtn = document.getElementById(`${uid}-clr`);
    if (clrBtn) {
      clrBtn.onclick = () => {
        query = '';
        renderPicker(true);
      };
    }
  };

  renderPicker(false);
  return { rerender: () => renderPicker(false) };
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
      const lTitle = typeof getListingDisplayTitle === 'function' ? getListingDisplayTitle(l, h) : getHouseDisplayTitle(h);
      return {
        id: l.id,
        title: `${l.code ? `[${l.code}] ` : ''}${l.source}案・${lTitle} (${l.priceAsk}萬)`,
        sub: [l.status, l.contractType, h?.district, h?.addressRaw].filter(Boolean).join(' · '),
        searchFields: [l.code, l.title, lTitle, l.source, l.status, l.contractType, l.externalRef, h?.code, h?.title, h?.city, h?.district, h?.addressRaw, h?.buildingRegNo],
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

function deriveLogForeignKeysFromLinkedRefs(refs = [], preferredRefType = '', preferredRefId = '') {
  const allLinkedRefs = dedupLinkedRefs(refs);
  const contactIdSet = new Set();
  let commId = '';
  let houseId = '';
  let listingId = '';
  let devCaseId = '';
  let scoutMissionId = '';

  allLinkedRefs.forEach((r) => {
    if (r.type === 'contact') contactIdSet.add(r.id);
    else if (r.type === 'demand') {
      const dm = getDemand(r.id);
      if (dm?.buyerContactId) contactIdSet.add(dm.buyerContactId);
    } else if (r.type === 'community' && !commId) commId = r.id;
    else if (r.type === 'house' && !houseId) houseId = r.id;
    else if (r.type === 'devCase') {
      if (!devCaseId) devCaseId = r.id;
      if (!houseId) houseId = getDevCase(r.id)?.houseId || '';
    } else if (r.type === 'listing') {
      if (!listingId) listingId = r.id;
      if (!houseId) houseId = getListing(r.id)?.houseId || '';
    } else if (r.type === 'scoutMission' && !scoutMissionId) scoutMissionId = r.id;
  });

  if (listingId && !houseId) houseId = getListing(listingId)?.houseId || '';
  if (devCaseId && !houseId) houseId = getDevCase(devCaseId)?.houseId || '';
  if (houseId && !commId) commId = getHouse(houseId)?.communityId || '';

  const contactIds = [...contactIdSet];
  let refType = preferredRefType || '';
  let refId = preferredRefId || '';
  const stillValid = Boolean(refType && refId && (
    allLinkedRefs.some((r) => r.type === refType && r.id === refId)
    || (refType === 'contact' && contactIds.includes(refId))
    || (refType === 'community' && commId === refId)
    || (refType === 'listing' && listingId === refId)
    || (refType === 'house' && houseId === refId)
    || (refType === 'scoutMission' && scoutMissionId === refId)
  ));

  if (!stillValid) {
    if (listingId) { refType = 'listing'; refId = listingId; }
    else if (devCaseId) { refType = 'devCase'; refId = devCaseId; }
    else if (contactIds.length) { refType = 'contact'; refId = contactIds[0]; }
    else if (commId) { refType = 'community'; refId = commId; }
    else if (houseId) { refType = 'house'; refId = houseId; }
    else if (scoutMissionId) { refType = 'scoutMission'; refId = scoutMissionId; }
    else { refType = ''; refId = ''; }
  }

  return {
    contactIds,
    communityId: commId,
    houseId,
    listingId,
    scoutMissionId,
    linkedRefs: allLinkedRefs,
    refType,
    refId,
  };
}

function openQuickLogModal(preType, preId) {
  let draftLinkedRefs = [];
  if (preType && preId) {
    if (['contact', 'demand', 'community', 'house', 'devCase', 'listing', 'scoutMission'].includes(preType)) {
      draftLinkedRefs.push({ type: preType, id: preId });
    }
  }
  draftLinkedRefs = dedupLinkedRefs(draftLinkedRefs);
  const initialTab = (preType === 'contact' || preType === 'demand') ? 'property' : 'person';

  openModal(`
    <form id="f-qlog" class="space-y-3">
      <div class="flex items-center justify-between"><h3 class="font-bold text-base">＋ 新增歷史事件紀錄</h3><button type="button" id="m-close">✕</button></div>
      <div class="grid grid-cols-3 gap-2">
        <label class="text-xs space-y-1 block"><span>日期</span><input id="ql-date" type="date" value="${todayStr()}" required /></label>
        <label class="text-xs space-y-1 block"><span>互動類別</span><select id="ql-type">${LOG_TYPES.map((t) => `<option ${preType === 'scoutMission' && t === '現場判斷' ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="text-xs space-y-1 block"><span>方向</span><select id="ql-dir"><option>主動聯繫</option><option>客戶主動來電／來訊</option><option ${preType === 'scoutMission' ? 'selected' : ''}>內部紀錄</option></select></label>
      </div>
      <div id="ql-at-picker-wrap"></div>
      <label class="text-xs space-y-1 block">
        <span>往來對象線索（選填・尚未建檔時先記線索）</span>
        <input id="ql-viewer" type="text" placeholder="例：王先生／住南京東路（事後可編輯補綁人員）" />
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

  mountTabbedAtPicker({
    containerId: 'ql-at-picker-wrap',
    getRefs: () => draftLinkedRefs,
    setRefs: (next) => { draftLinkedRefs = dedupLinkedRefs(next); },
    initialTab,
  });

  document.getElementById('f-qlog').onsubmit = (e) => {
    e.preventDefault();
    const derived = deriveLogForeignKeysFromLinkedRefs(draftLinkedRefs, preType || '', preId || '');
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
      contactIds: derived.contactIds,
      houseId: derived.houseId,
      communityId: derived.communityId,
      listingId: derived.listingId,
      scoutMissionId: derived.scoutMissionId,
      linkedRefs: derived.linkedRefs,
      refType: derived.refType,
      refId: derived.refId,
      isSystem: false,
      createdAt: nowIso(),
    });
    const remDate = document.getElementById('ql-rem-date').value;
    const remTime = normalizeDueTime(document.getElementById('ql-rem-time')?.value);
    if (remDate) {
      const newRem = { id: genId('R'), sourceType: derived.refType || (derived.contactIds[0] ? 'contact' : 'standalone'), sourceId: derived.refId || derived.contactIds[0] || '', kind: 'manual', dedupKey: `manual:${logId}`, title: note.slice(0, 32), dueDate: remDate, dueTime: remTime, gcalEventId: '', contactIds: derived.contactIds, isContractObligation: false, status: 'open', snoozeCount: 0, originLogId: logId, completedAt: null, createdAt: nowIso(), updatedAt: nowIso() };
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

  // Seed unified @ chips from existing linkedRefs + primary FKs (avoid redundant house/community chips when already implied by listing/house)
  const seedRefs = [...(Array.isArray(log.linkedRefs) ? log.linkedRefs : [])];
  (log.contactIds || []).forEach((cid) => { if (cid) seedRefs.push({ type: 'contact', id: cid }); });
  const initListingId = log.listingId || (log.refType === 'listing' ? log.refId : '');
  const initDevCaseId = log.refType === 'devCase' ? log.refId : '';
  const initScoutMid = log.scoutMissionId || (log.refType === 'scoutMission' ? log.refId : '');
  if (initListingId) seedRefs.push({ type: 'listing', id: initListingId });
  if (initDevCaseId) seedRefs.push({ type: 'devCase', id: initDevCaseId });
  if (initScoutMid) seedRefs.push({ type: 'scoutMission', id: initScoutMid });
  const impliedHouseId = initListingId
    ? (getListing(initListingId)?.houseId || '')
    : (initDevCaseId ? (getDevCase(initDevCaseId)?.houseId || '') : '');
  if (log.houseId && log.houseId !== impliedHouseId) {
    seedRefs.push({ type: 'house', id: log.houseId });
  }
  const effectiveHouseId = log.houseId || impliedHouseId;
  const impliedCommId = effectiveHouseId ? (getHouse(effectiveHouseId)?.communityId || '') : '';
  const initCommId = log.communityId || (log.refType === 'community' ? log.refId : '');
  if (initCommId && (log.refType === 'community' || initCommId !== impliedCommId)) {
    seedRefs.push({ type: 'community', id: initCommId });
  }

  let draftLinkedRefs = dedupLinkedRefs(seedRefs);
  let confirmDelete = false;

  const renderEditModal = () => {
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

            <div id="el-at-picker-wrap"></div>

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
    };

    document.getElementById('alc-tab-edit').onclick = () => { if (tabMode !== 'edit') { tabMode = 'edit'; renderEditModal(); } };
    document.getElementById('alc-tab-new').onclick = () => { if (tabMode !== 'newContact') { syncDraftFromInputs(); tabMode = 'newContact'; renderEditModal(); } };

    if (tabMode === 'edit') {
      document.getElementById('el-cancel').onclick = closeModal;
      mountTabbedAtPicker({
        containerId: 'el-at-picker-wrap',
        getRefs: () => draftLinkedRefs,
        setRefs: (next) => { draftLinkedRefs = dedupLinkedRefs(next); },
        initialTab: 'person',
      });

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
        const derived = deriveLogForeignKeysFromLinkedRefs(draftLinkedRefs, log.refType || '', log.refId || '');
        log.date = draftDate || todayStr();
        log.type = draftType || LOG_TYPES[0];
        log.direction = draftDir || '主動聯繫';
        log.viewerLabel = String(draftViewer || '').trim();
        log.note = String(draftNote || '').trim();
        log.contactIds = derived.contactIds;
        log.houseId = derived.houseId;
        log.communityId = derived.communityId;
        log.listingId = derived.listingId;
        log.scoutMissionId = derived.scoutMissionId;
        log.linkedRefs = derived.linkedRefs;
        log.refType = derived.refType;
        log.refId = derived.refId;
        log.updatedAt = nowIso();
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
        log.linkedRefs = dedupLinkedRefs([...(Array.isArray(log.linkedRefs) ? log.linkedRefs : []), { type: 'contact', id: cid }]);
        draftLinkedRefs = dedupLinkedRefs([...draftLinkedRefs, { type: 'contact', id: cid }]);
        closeModal();
        persist(`已建立「${name}」並加入本筆歷史紀錄`);
        render();
        if (openDemandAfter) openNewDemandModal(cid);
      };
    }
  };

  renderEditModal();
}
