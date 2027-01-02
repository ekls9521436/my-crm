// C.C.LIN.房仲作業系統 v2.0.0 — 工作情況報表、唯讀簡報模式（含市調屋主／買方分享）與系統啟動入口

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

function isNonPersonalListingReminder(r) {
  if (!r) return false;
  if (r.sourceType === 'listing' && r.sourceId && ['price_drop_notify', 'contract_expiring'].includes(r.kind)) {
    const lst = getListing(r.sourceId);
    if (lst && lst.source !== '個人') return true;
  }
  return false;
}

function isNonPersonalMasterSyncLog(log) {
  if (!log) return false;
  const noteStr = String(log.note || '');
  const isMasterSync = /總表同步|總表自動同步|總表已移除|由總表自動建立|安居聯盟/.test(noteStr);
  const isSystemStatus = log.isSystem === true || log.type === '狀態異動';
  if (!isMasterSync && !isSystemStatus) return false;

  // 同時支援 listingId 與 refType==='listing' 的 refId 關聯
  const lid = log.listingId || (log.refType === 'listing' ? log.refId : '');
  if (lid) {
    const lst = getListing(lid);
    if (lst) {
      if (lst.source !== '個人') return isMasterSync || log.isSystem === true;
      return false;
    }
  }

  // 若無 listing 關聯，改以 houseId 判斷名下房源是否皆非個人案
  if (log.houseId) {
    const hListings = (db.listings || []).filter((x) => x.houseId === log.houseId);
    if (hListings.length > 0 && hListings.every((x) => x.source !== '個人')) {
      return isMasterSync || log.isSystem === true;
    }
  }

  // 殘留孤立紀錄：若備註明確標示非個人案總表同步亦排除
  if (isMasterSync && /(公司案|配案案|・公司|・配案)/.test(noteStr) && !/自動歸類個人/.test(noteStr)) {
    return true;
  }
  return false;
}

function isPersonalOwnedHouseForReport(h) {
  if (!h) return false;
  if ((db.devCases || []).some((d) => d.houseId === h.id)) return true;
  const hListings = (db.listings || []).filter((l) => l.houseId === h.id);
  if (hListings.some((l) => l.source === '個人')) return true;
  if (hListings.length > 0) return false; // 僅屬公司／配案之房屋主檔，不計入個人建檔
  return !/總表|安居聯盟/.test(String(h.note || ''));
}

function formatReportTargetLabel(l) {
  const parts = [];
  const seen = new Set();
  const pushPart = (key, text) => {
    if (!text || seen.has(key)) return;
    seen.add(key);
    parts.push(text);
  };

  if (l.listingId) {
    const lst = getListing(l.listingId);
    const lh = lst ? getHouse(lst.houseId) : null;
    const lTitle = typeof getListingDisplayTitle === 'function' ? getListingDisplayTitle(lst, lh) : getHouseDisplayTitle(lh);
    if (lst) pushPart(`listing:${lst.id}`, `${lst.code ? `[${lst.code}] ` : ''}${lTitle || lst.id}`);
  }
  if (l.houseId) {
    const h = getHouse(l.houseId);
    if (h) {
      const hc = typeof getHouseDisplayCode === 'function' ? getHouseDisplayCode(h) : (h.code || '');
      const hasSameHouseViaListing = l.listingId && getListing(l.listingId)?.houseId === h.id;
      if (!hasSameHouseViaListing) {
        pushPart(`house:${h.id}`, `${hc ? `[${hc}] ` : ''}${getHouseDisplayTitle(h)}`);
      }
    }
  }
  if (l.refType === 'devCase' && l.refId) {
    const dv = getDevCase(l.refId);
    if (dv && !l.houseId) {
      const dh = getHouse(dv.houseId);
      pushPart(`devCase:${dv.id}`, `${dv.code ? `[${dv.code}] ` : ''}${getHouseDisplayTitle(dh)}`);
    }
  }
  (l.contactIds || []).forEach((cid) => {
    const c = getContact(cid);
    if (c) pushPart(`contact:${c.id}`, `${c.code ? `[${c.code}] ` : ''}${c.name}`);
  });
  const commId = l.communityId || (l.refType === 'community' ? l.refId : '');
  if (commId) {
    const cm = getComm(commId);
    if (cm) pushPart(`community:${cm.id}`, `${cm.code ? `[${cm.code}] ` : ''}${cm.title}`);
  }
  const scoutMid = l.scoutMissionId || (l.refType === 'scoutMission' ? l.refId : '');
  if (scoutMid) {
    pushPart(`scoutMission:${scoutMid}`, `[${scoutMid}] 外勤掃街`);
  }
  if (Array.isArray(l.linkedRefs)) {
    l.linkedRefs.forEach((ref) => {
      if (!ref || !ref.type || !ref.id) return;
      const k = `${ref.type}:${ref.id}`;
      if (seen.has(k)) return;
      if (ref.type === 'contact') {
        const c = getContact(ref.id);
        if (c) pushPart(k, `${c.code ? `[${c.code}] ` : ''}${c.name}`);
      } else if (ref.type === 'demand') {
        const dm = getDemand(ref.id);
        const b = dm ? getContact(dm.buyerContactId) : null;
        if (dm) pushPart(k, `${dm.code ? `[${dm.code}] ` : ''}${b?.name || '買方需求'}`);
      } else if (ref.type === 'community') {
        const cm = getComm(ref.id);
        if (cm) pushPart(k, `${cm.code ? `[${cm.code}] ` : ''}${cm.title}`);
      } else if (ref.type === 'house') {
        const h = getHouse(ref.id);
        const hc = h && typeof getHouseDisplayCode === 'function' ? getHouseDisplayCode(h) : (h?.code || '');
        if (h) pushPart(k, `${hc ? `[${hc}] ` : ''}${getHouseDisplayTitle(h)}`);
      } else if (ref.type === 'devCase') {
        const dv = getDevCase(ref.id);
        const dh = dv ? getHouse(dv.houseId) : null;
        if (dv) pushPart(k, `${dv.code ? `[${dv.code}] ` : ''}${getHouseDisplayTitle(dh)}`);
      } else if (ref.type === 'listing') {
        const lst = getListing(ref.id);
        const lh = lst ? getHouse(lst.houseId) : null;
        const lTitle = typeof getListingDisplayTitle === 'function' ? getListingDisplayTitle(lst, lh) : getHouseDisplayTitle(lh);
        if (lst) pushPart(k, `${lst.code ? `[${lst.code}] ` : ''}${lTitle}`);
      } else if (ref.type === 'scoutMission') {
        pushPart(k, `[${ref.id}] 外勤掃街`);
      }
    });
  }
  return parts.join(' · ') || '一般紀錄';
}

function classifyReportLogPillar(l) {
  const t = String(l.type || '');
  const note = String(l.note || '');
  const refs = Array.isArray(l.linkedRefs) ? l.linkedRefs : [];
  if (
    t === '買方帶看'
    || t === '出價斡旋'
    || l.refType === 'match'
    || refs.some((r) => r && r.type === 'demand')
    || /(帶看|看屋|出價|斡旋|要約|約看)/.test(note)
  ) return 'buyer';
  if (
    t === '寄開發信'
    || t === '現場判斷'
    || t === '調閱謄本／實價'
    || l.refType === 'devCase'
    || l.refType === 'scoutMission'
    || Boolean(l.scoutMissionId)
    || refs.some((r) => r && (r.type === 'devCase' || r.type === 'scoutMission'))
  ) return 'dev';
  if (
    t === '屋主回報'
    || t === '調價'
    || l.refType === 'listing'
    || Boolean(l.listingId)
    || refs.some((r) => r && r.type === 'listing')
  ) return 'inventory';
  return 'relation';
}

const REPORT_PILLAR_META = [
  { key: 'dev', label: '開發與掃街', icon: '🧭' },
  { key: 'inventory', label: '個人庫存經營', icon: '🏠' },
  { key: 'buyer', label: '買方與帶看', icon: '🎯' },
  { key: 'relation', label: '關係與深耕', icon: '🤝' },
];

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
  const today = todayStr();

  // 嚴格排除公司／配案總表自動同步與 1:N 轉錄複本
  const allLogsInRange = (db.activityLogs || []).filter((l) =>
    inRange(l.date || l.createdAt) && !isNonPersonalMasterSyncLog(l) && l.isMergedScoutCopy !== true
  );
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

  const letters = (db.letterHistory || []).filter((x) => inRange(x.sentAt || x.sentDate || x.createdAt));
  const lettersReplied = letters.filter((x) => x.replied).length;
  const letterReplyRate = letters.length ? Math.round((lettersReplied / letters.length) * 100) : 0;

  // 嚴格只計算「使用者本人」的新建檔與成交（徹底排除公司／配案／它司總表）
  const newHousesArr = (db.houses || []).filter((x) => inRange(x.createdAt) && isPersonalOwnedHouseForReport(x));
  const newDevCasesArr = (db.devCases || []).filter((x) => inRange(x.createdAt));
  const newListingsPersonalArr = (db.listings || []).filter((x) => x.source === '個人' && inRange(x.createdAt));
  const newDemandsArr = (db.buyerDemands || []).filter((x) => !isExternalBuyerDemand(x) && inRange(x.createdAt));
  const newContactsArr = (db.contacts || []).filter((x) => inRange(x.createdAt));
  const newCommunitiesArr = (db.communities || []).filter((x) => inRange(x.createdAt));

  // 個人案調價（排除公司／配案）
  const priceChanges = (db.priceHistory || []).filter((x) => {
    if (!inRange(x.changedAt || x.date || x.createdAt)) return false;
    const lst = getListing(x.listingId);
    if (lst) return lst.source === '個人';
    return !/總表同步|總表自動同步|安居聯盟/.test(String(x.reason || ''));
  });
  const offers = (db.offerHistory || []).filter((x) => inRange(x.date || x.createdAt));

  // 個人成交（嚴格限 source === '個人'，不再混入公司／配案總表已成交案件）
  const closedListings = (db.listings || []).filter((x) =>
    x.source === '個人' && x.status === '已成交' && inRange(x.closedDate || x.updatedAt)
  );
  const closedWithPrice = closedListings.filter((l) => Number(l.closedPrice) > 0);
  const missingClosedPriceListings = closedListings.filter((l) => !(Number(l.closedPrice) > 0));
  const missingClosedPriceCount = missingClosedPriceListings.length;
  const closedVolume = closedWithPrice.reduce((sum, l) => sum + Number(l.closedPrice), 0);

  const promotedDevsArr = (db.devCases || []).filter((x) => x.status === '已簽回' && inRange(x.updatedAt));
  const promotedDevs = promotedDevsArr.length;

  // 外勤掃街關聯／轉入數
  const scoutLinkedInRange = [];
  (db.devCases || []).forEach((dv) => {
    (dv.scoutMissionRefs || []).forEach((sr) => {
      if (inRange(sr.linkedAt || sr.date)) {
        scoutLinkedInRange.push({ devCase: dv, ref: sr });
      }
    });
  });

  const remindersCompleted = (db.reminders || []).filter((r) =>
    r.status === 'done' && !isNonPersonalListingReminder(r) && inRange(r.completedAt || r.updatedAt)
  );
  const remindersOpenInRange = (db.reminders || []).filter((r) =>
    r.status === 'open' && !isNonPersonalListingReminder(r) && inRange(r.dueDate)
  );
  const remindersTotalInPeriod = remindersCompleted.length + remindersOpenInRange.length;
  const reminderCompletionRate = remindersTotalInPeriod ? Math.round((remindersCompleted.length / remindersTotalInPeriod) * 100) : 0;

  // 期間個人行動明細（附戰場分類 pillar + v2.0.0 編號）
  const timeline = [];
  logsInRange.forEach((l) => {
    timeline.push({
      date: toDay(l.date || l.createdAt),
      pillar: classifyReportLogPillar(l),
      badge: l.type || '互動',
      kind: 'log',
      isSystem: Boolean(l.isSystem),
      title: formatReportTargetLabel(l),
      detail: l.note || '',
    });
  });
  letters.forEach((lt) => {
    const dv = getDevCase(lt.devCaseId);
    const h = dv ? getHouse(dv.houseId) : null;
    timeline.push({
      date: toDay(lt.sentAt || lt.sentDate || lt.createdAt),
      pillar: 'dev',
      badge: '開發信',
      kind: 'letter',
      title: `${dv?.code ? `[${dv.code}] ` : ''}${getHouseDisplayTitle(h) || lt.devCaseId}（第 ${lt.round} 輪）`,
      detail: `${lt.replied ? '✓ 已回電' : '待回應'}${lt.responseNote ? `｜${lt.responseNote}` : ''}`,
    });
  });
  offers.forEach((of) => {
    const m = byId(db.matches, of.matchId);
    const l = m ? getListing(m.listingId) : (of.listingId ? getListing(of.listingId) : null);
    const dm = m ? getDemand(m.demandId) : (of.demandId ? getDemand(of.demandId) : null);
    const b = dm ? getContact(dm.buyerContactId) : null;
    const h = l ? getHouse(l.houseId) : null;
    timeline.push({
      date: toDay(of.date || of.createdAt),
      pillar: 'buyer',
      badge: '出價斡旋',
      kind: 'offer',
      title: `${l?.code ? `[${l.code}] ` : ''}${(typeof getListingDisplayTitle === 'function' ? getListingDisplayTitle(l, h) : getHouseDisplayTitle(h)) || '配對案件'}${b ? ` · ${dm?.code ? `[${dm.code}] ` : ''}${b.name}` : ''}｜${of.offerPrice} 萬`,
      detail: `${of.offerType || '出價'}・${of.result || '議價中'}${of.note ? `｜${of.note}` : ''}`,
    });
  });
  priceChanges.forEach((pc) => {
    const l = getListing(pc.listingId);
    const h = l ? getHouse(l.houseId) : null;
    const oldP = Number(pc.oldPrice) || 0;
    const newP = Number(pc.newPrice) || 0;
    const pctStr = oldP > 0 ? ` (${newP < oldP ? '' : '+'}${(((newP - oldP) / oldP) * 100).toFixed(1)}%)` : '';
    timeline.push({
      date: toDay(pc.changedAt || pc.date || pc.createdAt),
      pillar: 'inventory',
      badge: '調價',
      kind: 'price',
      title: `${l?.code ? `[${l.code}] ` : ''}${(typeof getListingDisplayTitle === 'function' ? getListingDisplayTitle(l, h) : getHouseDisplayTitle(h)) || pc.listingId}`,
      detail: `${oldP} 萬 → ${newP} 萬${pctStr}${pc.reason ? `｜${pc.reason}` : ''}`,
    });
  });
  closedListings.forEach((l) => {
    const h = getHouse(l.houseId);
    const cp = Number(l.closedPrice) || 0;
    timeline.push({
      date: toDay(l.closedDate || l.updatedAt),
      pillar: 'inventory',
      badge: '個人成交',
      kind: 'closed',
      title: `${l.code ? `[${l.code}] ` : ''}${(typeof getListingDisplayTitle === 'function' ? getListingDisplayTitle(l, h) : getHouseDisplayTitle(h)) || l.id}`,
      detail: cp > 0 ? `實計成交價 ${cp} 萬` : '⚠ 待補成交價（尚未計入成交總額）',
    });
  });
  // 新增個人建檔項目納入明細，一眼看清新建了誰／哪筆案
  newDevCasesArr.forEach((dv) => {
    const h = getHouse(dv.houseId);
    timeline.push({
      date: toDay(dv.createdAt),
      pillar: 'dev',
      badge: '新增開發',
      kind: 'create',
      title: `${dv.code ? `[${dv.code}] ` : ''}${getHouseDisplayTitle(h)}`,
      detail: `${dv.devSource || ''}・${dv.status || ''}`.replace(/^・|・$/g, ''),
    });
  });
  newListingsPersonalArr.forEach((l) => {
    const h = getHouse(l.houseId);
    timeline.push({
      date: toDay(l.createdAt),
      pillar: 'inventory',
      badge: '新增個人委託',
      kind: 'create',
      title: `${l.code ? `[${l.code}] ` : ''}${typeof getListingDisplayTitle === 'function' ? getListingDisplayTitle(l, h) : getHouseDisplayTitle(h)}`,
      detail: `${l.contractType || ''}・開價 ${l.priceAsk || 0} 萬`,
    });
  });
  newDemandsArr.forEach((dm) => {
    const b = getContact(dm.buyerContactId);
    timeline.push({
      date: toDay(dm.createdAt),
      pillar: 'buyer',
      badge: '新增自客需求',
      kind: 'create',
      title: `${dm.code ? `[${dm.code}] ` : ''}${b?.name || '買方'}`,
      detail: `預算 ${dm.budgetMax || 0} 萬・${(dm.prefDistricts || []).join('/') || '不限區'}`,
    });
  });
  newContactsArr.forEach((c) => {
    timeline.push({
      date: toDay(c.createdAt),
      pillar: 'relation',
      badge: '新增人脈',
      kind: 'create',
      title: `${c.code ? `[${c.code}] ` : ''}${c.name}${c.alias ? `（${c.alias}）` : ''}`,
      detail: [c.careTier, ...(getEffectiveContactRoles(c) || [])].filter(Boolean).join('・'),
    });
  });
  newCommunitiesArr.forEach((cm) => {
    timeline.push({
      date: toDay(cm.createdAt),
      pillar: 'relation',
      badge: '新增單位',
      kind: 'create',
      title: `${cm.code ? `[${cm.code}] ` : ''}${cm.title}`,
      detail: [cm.entityType, cm.district, cm.status].filter(Boolean).join('・'),
    });
  });
  remindersCompleted.forEach((r) => {
    const remPillar = r.sourceType === 'devCase' ? 'dev' : (r.sourceType === 'listing' ? 'inventory' : (r.sourceType === 'match' || r.sourceType === 'demand' ? 'buyer' : 'relation'));
    timeline.push({
      date: toDay(r.completedAt || r.updatedAt),
      pillar: remPillar,
      badge: '完成待辦',
      kind: 'rem',
      title: r.title,
      detail: r.dueDate ? `原到期日 ${r.dueDate}` : '',
    });
  });

  timeline.sort((a, b) => b.date.localeCompare(a.date));

  // 四大戰場重心統計
  const pillarCounts = { dev: 0, inventory: 0, buyer: 0, relation: 0 };
  const byPillar = { dev: [], inventory: [], buyer: [], relation: [] };
  timeline.forEach((item) => {
    const pk = pillarCounts[item.pillar] !== undefined ? item.pillar : 'relation';
    pillarCounts[pk] += 1;
    byPillar[pk].push(item);
  });
  const totalActions = timeline.length;

  // 三、下週工作修正線索（嚴格僅掃描使用者個人案件）
  const clues = [];
  // 1) 本期個人案降價後尚未記錄推進
  const droppedListingIds = [...new Set(priceChanges.filter((p) => Number(p.newPrice) < Number(p.oldPrice)).map((p) => p.listingId))];
  const dropNoFollow = droppedListingIds.filter((lid) => {
    const lst = getListing(lid);
    if (!lst || lst.source !== '個人' || lst.status === '已成交' || lst.status === '撤案下架') return false;
    const latestDropDate = priceChanges
      .filter((p) => p.listingId === lid)
      .map((p) => toDay(p.changedAt || p.date || p.createdAt))
      .sort()
      .pop() || startDate;
    const hasPostDropPush = (db.activityLogs || []).some((l) => {
      if (l.isSystem === true || isNonPersonalMasterSyncLog(l)) return false;
      const d = toDay(l.date || l.createdAt);
      if (d < latestDropDate) return false;
      const matchListing = l.listingId === lid
        || (l.refType === 'listing' && l.refId === lid)
        || (lst.houseId && l.houseId === lst.houseId);
      return matchListing && (l.type === '買方帶看' || l.type === '出價斡旋' || l.type === '屋主回報' || l.type === '電話／LINE');
    });
    return !hasPostDropPush;
  });
  if (dropNoFollow.length > 0) {
    const names = dropNoFollow.slice(0, 4).map((lid) => {
      const l = getListing(lid);
      const h = l ? getHouse(l.houseId) : null;
      return `${l?.code ? `[${l.code}] ` : ''}${getHouseDisplayTitle(h)}`;
    }).join('、');
    clues.push({
      level: 'warn',
      tag: '降價後尚未推進',
      text: `本期 ${dropNoFollow.length} 筆個人案調降開價後尚無推廣／帶看紀錄：${names}${dropNoFollow.length > 4 ? ` 等 ${dropNoFollow.length} 筆` : ''}`,
    });
  }

  // 2) 個人案待補成交價
  if (missingClosedPriceListings.length > 0) {
    const names = missingClosedPriceListings.map((l) => `${l.code ? `[${l.code}] ` : ''}${getHouseDisplayTitle(getHouse(l.houseId))}`).join('、');
    clues.push({
      level: 'warn',
      tag: '個人成交待補價',
      text: `${missingClosedPriceListings.length} 筆個人成交尚未填寫成交價：${names}`,
    });
  }

  const reportDayDiff = (fromStr, toStr) => {
    const a = toDay(fromStr);
    const b = toDay(toStr);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(a) || !/^\d{4}-\d{2}-\d{2}$/.test(b)) return null;
    const [y1, m1, d1] = a.split('-').map(Number);
    const [y2, m2, d2] = b.split('-').map(Number);
    return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
  };

  // 3) 個人委託 14 天內到期（或已到期未處理）
  const activePersonalListings = (db.listings || []).filter((l) =>
    l.source === '個人' && !['已成交', '撤案下架', '已下架', '暫緩'].includes(l.status)
  );
  const expiringPersonal = activePersonalListings.filter((l) => {
    if (!l.contractEnd) return false;
    const dLeft = reportDayDiff(today, l.contractEnd);
    return dLeft !== null && dLeft <= 14;
  });
  if (expiringPersonal.length > 0) {
    const names = expiringPersonal.slice(0, 4).map((l) => {
      const dLeft = reportDayDiff(today, l.contractEnd);
      const tag = dLeft < 0 ? `已逾期 ${Math.abs(dLeft)} 天` : `剩 ${dLeft} 天`;
      return `${l.code ? `[${l.code}] ` : ''}${getHouseDisplayTitle(getHouse(l.houseId))}（${tag}）`;
    }).join('、');
    clues.push({
      level: 'warn',
      tag: '個人委託將到期',
      text: `${expiringPersonal.length} 筆個人在售委託 14 天內到期：${names}`,
    });
  }

  // 4) 個人在售委託超過 14 天未互動回報
  const stalledPersonal = activePersonalListings.filter((l) => {
    const lastLogDate = (db.activityLogs || [])
      .filter((a) => a.isSystem !== true && !isNonPersonalMasterSyncLog(a) && (a.listingId === l.id || (l.houseId && a.houseId === l.houseId)))
      .map((a) => toDay(a.date || a.createdAt))
      .sort()
      .pop() || toDay(l.createdAt);
    const gap = reportDayDiff(lastLogDate, today);
    return gap !== null && gap >= 14;
  });
  if (stalledPersonal.length > 0) {
    const names = stalledPersonal.slice(0, 4).map((l) => `${l.code ? `[${l.code}] ` : ''}${getHouseDisplayTitle(getHouse(l.houseId))}`).join('、');
    clues.push({
      level: 'info',
      tag: '個人庫存停滯',
      text: `${stalledPersonal.length} 筆個人在售案逾 14 天無互動／回報：${names}${stalledPersonal.length > 4 ? ` 等` : ''}`,
    });
  }

  // 5) 重點開發單（A / B 級）停滯超過 7 / 14 天
  const stalledDevs = (db.devCases || []).filter((dv) => {
    if (!['A・重點開發', 'B・持續追蹤'].includes(dv.status)) return false;
    const threshold = dv.status === 'A・重點開發' ? 7 : 14;
    const lastLog = (db.activityLogs || [])
      .filter((a) => a.isSystem !== true && ((a.refType === 'devCase' && a.refId === dv.id) || (dv.houseId && a.houseId === dv.houseId)))
      .map((a) => toDay(a.date || a.createdAt))
      .sort()
      .pop();
    const lastLetter = (db.letterHistory || [])
      .filter((lt) => lt.devCaseId === dv.id)
      .map((lt) => toDay(lt.sentAt || lt.sentDate || lt.createdAt))
      .sort()
      .pop();
    const latestAct = [lastLog, lastLetter, toDay(dv.createdAt)].filter(Boolean).sort().pop();
    const gap = reportDayDiff(latestAct, today);
    return gap !== null && gap >= threshold;
  });
  if (stalledDevs.length > 0) {
    const names = stalledDevs.slice(0, 4).map((dv) => `${dv.code ? `[${dv.code}] ` : ''}${getHouseDisplayTitle(getHouse(dv.houseId))}`).join('、');
    clues.push({
      level: 'info',
      tag: '重點開發停滯',
      text: `${stalledDevs.length} 筆 A／B 級開發單逾週期未跟進：${names}${stalledDevs.length > 4 ? ` 等` : ''}`,
    });
  }

  // 6) 本期手動互動過、但目前無任何未完成提醒（潛在斷鏈）
  const interactedContactIds = [...new Set(logsInRange.flatMap((l) => l.contactIds || []))];
  const openRems = (db.reminders || []).filter((r) => r.status === 'open');
  const unscheduledContacts = interactedContactIds
    .map((cid) => getContact(cid))
    .filter((c) => {
      if (!c) return false;
      if (['勿擾', '明確拒聯', '封存'].includes(c.contactPermission)) return false;
      return !openRems.some((r) => (r.contactIds || []).includes(c.id) || (r.sourceType === 'contact' && r.sourceId === c.id));
    });
  if (unscheduledContacts.length > 0) {
    const names = unscheduledContacts.slice(0, 4).map((c) => `${c.code ? `[${c.code}] ` : ''}${c.name}`).join('、');
    clues.push({
      level: 'info',
      tag: '互動後未排下一步',
      text: `本期互動過但尚未設定後續提醒的人脈（${unscheduledContacts.length} 位）：${names}${unscheduledContacts.length > 4 ? ' 等' : ''}`,
    });
  }

  // 7) 零推進戰場提醒
  const zeroPillars = REPORT_PILLAR_META.filter((p) => pillarCounts[p.key] === 0).map((p) => p.label);
  if (zeroPillars.length > 0 && zeroPillars.length < 4) {
    clues.push({
      level: 'gap',
      tag: '本期重心缺口',
      text: `本期在「${zeroPillars.join('、')}」尚無紀錄，下週可優先補排時段平衡推進。`,
    });
  }

  return {
    startDate,
    endDate,
    includeSystem,
    systemLogsInRangeCount,
    totalLogs: logsInRange.length,
    totalActions,
    pillarCounts,
    byPillar,
    clues,
    byType,
    callsAndLine: byTypeMap['電話／LINE'] || 0,
    visits: byTypeMap['面談／拜訪'] || 0,
    viewings: byTypeMap['買方帶看'] || 0,
    ownerReports: byTypeMap['屋主回報'] || 0,
    scoutNotesCount: byTypeMap['現場判斷'] || 0,
    scoutLinkedCount: scoutLinkedInRange.length,
    lettersSent: letters.length,
    lettersReplied,
    letterReplyRate,
    newHouses: newHousesArr.length,
    newDevCases: newDevCasesArr.length,
    newListings: newListingsPersonalArr.length,
    newListingsPersonal: newListingsPersonalArr.length,
    newDemands: newDemandsArr.length,
    newContacts: newContactsArr.length,
    newCommunities: newCommunitiesArr.length,
    priceChangesCount: priceChanges.length,
    offersCount: offers.length,
    closedCount: closedListings.length,
    closedWithPriceCount: closedWithPrice.length,
    missingClosedPriceCount,
    closedVolume,
    promotedDevs,
    remindersCompletedCount: remindersCompleted.length,
    remindersOpenInRangeCount: remindersOpenInRange.length,
    reminderCompletionRate,
    timeline,
  };
}

function formatWorkReportText(r) {
  const pc = r.pillarCounts || { dev: 0, inventory: 0, buyer: 0, relation: 0 };
  const totalAct = Number(r.totalActions ?? r.timeline?.length ?? 0);
  const lines = [
    `【C.C.LIN.房仲作業系統・個人工作複盤報表】`,
    `統計期間：${r.startDate} ～ ${r.endDate}（嚴格限個人實際工作，已排除公司／配案總表）`,
    `────────────────────`,
    `一、期間重心分佈（共 ${totalAct} 項有效推進）`,
  ];

  // 各戰場精簡摘要（只列非零明細，零項直接標記提醒）
  const devBits = [];
  if (r.newDevCases > 0) devBits.push(`新開發 ${r.newDevCases}`);
  if (r.lettersSent > 0) devBits.push(`開發信 ${r.lettersSent}（回電 ${r.lettersReplied}）`);
  if (r.scoutLinkedCount > 0) devBits.push(`掃街轉入 ${r.scoutLinkedCount}`);
  if (r.scoutNotesCount > 0) devBits.push(`現場脈絡 ${r.scoutNotesCount}`);
  if (r.promotedDevs > 0) devBits.push(`簽回 ${r.promotedDevs}`);
  lines.push(`・開發與掃街：${pc.dev} 項${pc.dev === 0 ? '（⚠ 本期無新案源推進）' : (devBits.length ? `（${devBits.join('、')}）` : '')}`);

  const invBits = [];
  if (r.newListingsPersonal > 0) invBits.push(`新個人委託 ${r.newListingsPersonal}`);
  if (r.priceChangesCount > 0) invBits.push(`個人調價 ${r.priceChangesCount}`);
  if (r.ownerReports > 0) invBits.push(`屋主回報 ${r.ownerReports}`);
  if (r.closedCount > 0) invBits.push(`個人成交 ${r.closedCount} 件 / ${r.closedVolume}萬${r.missingClosedPriceCount > 0 ? `（另有 ${r.missingClosedPriceCount} 件待補價）` : ''}`);
  lines.push(`・個人庫存經營：${pc.inventory} 項${pc.inventory === 0 ? '（⚠ 本期無庫存經營紀錄）' : (invBits.length ? `（${invBits.join('、')}）` : '')}`);

  const buyBits = [];
  if (r.newDemands > 0) buyBits.push(`新自客需求 ${r.newDemands}`);
  if (r.viewings > 0) buyBits.push(`帶看 ${r.viewings} 組`);
  if (r.offersCount > 0) buyBits.push(`出價斡旋 ${r.offersCount} 筆`);
  lines.push(`・買方與帶看：${pc.buyer} 項${pc.buyer === 0 ? '（⚠ 本期無帶看／買方推進）' : (buyBits.length ? `（${buyBits.join('、')}）` : '')}`);

  const relBits = [];
  if (r.callsAndLine > 0) relBits.push(`電話/LINE ${r.callsAndLine}`);
  if (r.visits > 0) relBits.push(`拜訪 ${r.visits}`);
  if (r.newContacts > 0) relBits.push(`新人脈 ${r.newContacts}`);
  if (r.newCommunities > 0) relBits.push(`新單位 ${r.newCommunities}`);
  if (r.remindersCompletedCount > 0) relBits.push(`完成待辦 ${r.remindersCompletedCount}`);
  lines.push(`・關係與深耕：${pc.relation} 項${pc.relation === 0 ? '（⚠ 本期無關係維繫紀錄）' : (relBits.length ? `（${relBits.join('、')}）` : '')}`);

  // 二、個人行動明細（依戰場分組，隱藏空戰場）
  if (totalAct > 0) {
    lines.push('', `二、個人行動明細（共 ${totalAct} 筆，依戰場分組）`);
    let shownCount = 0;
    REPORT_PILLAR_META.forEach((meta) => {
      const items = (r.byPillar && r.byPillar[meta.key]) || [];
      if (!items.length) return;
      lines.push(`【${meta.label}（${items.length}）】`);
      items.slice(0, 15).forEach((t) => {
        if (shownCount >= 40) return;
        lines.push(`・[${t.date}] 【${t.badge}】 ${t.title}${t.detail ? ` — ${t.detail}` : ''}`);
        shownCount++;
      });
    });
    if (totalAct > shownCount) lines.push(`...其餘 ${totalAct - shownCount} 筆請匯出 CSV 檢視`);
  } else {
    lines.push('', `二、個人行動明細`, `・此期間尚無個人行動紀錄。`);
  }

  // 三、下週工作修正線索（僅掃描個人案件）
  lines.push('', `三、下週工作修正線索（僅掃描個人案件）`);
  if (Array.isArray(r.clues) && r.clues.length > 0) {
    r.clues.forEach((c) => {
      lines.push(`・【${c.tag}】${c.text}`);
    });
  } else {
    lines.push(`・✓ 個人重點案件、委託到期與提醒皆正常推進，無明顯斷鏈。`);
  }

  return lines.join('\n');
}

function formatWorkReportCsv(r) {
  const escCsv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const pillarName = (k) => REPORT_PILLAR_META.find((m) => m.key === k)?.label || '其他';
  const rows = [['日期', '戰場分類', '類別', '對象/案件', '內容明細']];
  (r.timeline || []).forEach((t) => rows.push([t.date, pillarName(t.pillar), t.badge, t.title, t.detail]));
  return '\uFEFF' + rows.map((row) => row.map(escCsv).join(',')).join('\r\n');
}

function openWorkReportModal() {
  let startDate = addDays(todayStr(), -6);
  let endDate = todayStr();
  let activePreset = '7d';
  let includeSystem = false;
  let activePillar = 'all';

  function renderBody() {
    const r = computeWorkReport(startDate, endDate, { includeSystem });
    const presetBtn = (key, label) => `<button type="button" data-rp-preset="${key}" class="px-2.5 py-1 rounded-full text-xs font-semibold ${activePreset === key ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--primary)]'}">${label}</button>`;
    const shownTimeline = activePillar === 'all' ? r.timeline : (r.byPillar[activePillar] || []);
    const pillarBadgeLabel = (k) => REPORT_PILLAR_META.find((m) => m.key === k)?.label || '';

    const personalChips = [
      r.newListingsPersonal > 0 ? `<span class="px-2 py-0.5 rounded-full tint-success font-bold">個人新委託 ${r.newListingsPersonal}</span>` : '',
      r.newDevCases > 0 ? `<span class="px-2 py-0.5 rounded-full tint-primary font-semibold">新開發 ${r.newDevCases}${r.promotedDevs > 0 ? `（簽回 ${r.promotedDevs}）` : ''}</span>` : '',
      r.lettersSent > 0 ? `<span class="px-2 py-0.5 rounded-full tint-muted font-semibold">開發信 ${r.lettersSent}（回電 ${r.lettersReplied}）</span>` : '',
      r.scoutLinkedCount > 0 ? `<span class="px-2 py-0.5 rounded-full tint-primary font-semibold">掃街轉入 ${r.scoutLinkedCount}</span>` : '',
      r.priceChangesCount > 0 ? `<span class="px-2 py-0.5 rounded-full tint-warning font-semibold">個人調價 ${r.priceChangesCount}</span>` : '',
      r.newDemands > 0 ? `<span class="px-2 py-0.5 rounded-full tint-primary font-semibold">新自客需求 ${r.newDemands}</span>` : '',
      r.newContacts > 0 ? `<span class="px-2 py-0.5 rounded-full tint-muted font-semibold">新人脈 ${r.newContacts}</span>` : '',
      r.newCommunities > 0 ? `<span class="px-2 py-0.5 rounded-full tint-muted font-semibold">新單位 ${r.newCommunities}</span>` : '',
      r.closedCount > 0 ? `<span class="px-2 py-0.5 rounded-full tint-success font-bold">個人成交 ${r.closedCount} 件（${r.closedVolume}萬）</span>` : '',
      r.missingClosedPriceCount > 0 ? `<span class="px-2 py-0.5 rounded-full tint-warning font-bold">待補成交價 ${r.missingClosedPriceCount} 件</span>` : '',
    ].filter(Boolean);

    openModal(`
      <div class="space-y-4">
        <div class="flex items-center justify-between gap-2">
          <div>
            <h3 class="font-bold text-base">📊 個人工作複盤報表</h3>
            <div class="text-[11px] text-[var(--muted-foreground)]">專注本人實際工作，已排除公司案／配案總表變動</div>
          </div>
          <button id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)] shrink-0">✕</button>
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
            <span>包含個人系統狀態異動紀錄${!includeSystem && r.systemLogsInRangeCount > 0 ? `（目前已排除 ${r.systemLogsInRangeCount} 筆系統紀錄）` : ''}</span>
          </label>
        </div>

        <!-- 一、四大戰場重心分佈（點擊可切換下方明細篩選） -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between text-xs">
            <span class="font-bold text-[var(--foreground)]">一、期間重心分佈（共 ${r.totalActions} 項推進）</span>
            ${activePillar !== 'all' ? `<button type="button" data-rp-pillar="all" class="text-[var(--primary)] font-semibold hover:underline">顯示全部</button>` : ''}
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
            ${REPORT_PILLAR_META.map((m) => {
              const cnt = r.pillarCounts[m.key] || 0;
              const isAct = activePillar === m.key;
              return `
                <button type="button" data-rp-pillar="${m.key}" class="text-left p-2.5 rounded-xl border transition ${isAct ? 'border-[var(--primary)] ring-1 ring-[var(--primary)] bg-[var(--primary-light)]/60' : (cnt === 0 ? 'border-dashed border-[var(--border)] bg-[var(--background)] opacity-80' : 'border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]')}">
                  <div class="text-[11px] font-semibold text-[var(--muted-foreground)]">${m.icon} ${m.label}</div>
                  <div class="text-xl font-extrabold mt-0.5 ${cnt > 0 ? 'text-[var(--primary)]' : 'text-[var(--muted-foreground)]'}">${cnt} <span class="text-xs font-normal">項</span></div>
                  <div class="text-[10px] mt-0.5 ${cnt === 0 ? 'text-[var(--warning)] font-semibold' : 'text-[var(--muted-foreground)]'}">${cnt === 0 ? '本期無推進' : `${r.totalActions ? Math.round((cnt / r.totalActions) * 100) : 0}% 重心`}</div>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        ${personalChips.length ? `
          <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs flex flex-wrap items-center gap-1.5">
            ${personalChips.join('')}
          </div>
        ` : ''}

        <!-- 二、個人行動明細 -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between text-xs">
            <span class="font-bold text-[var(--foreground)]">二、個人行動明細${activePillar !== 'all' ? `・${pillarBadgeLabel(activePillar)}` : ''}（${shownTimeline.length} 筆）</span>
            <span class="text-[var(--muted-foreground)] tabular-nums">${esc(r.startDate)} ～ ${esc(r.endDate)}</span>
          </div>
          <div class="max-h-52 overflow-y-auto space-y-1.5 pr-0.5">
            ${shownTimeline.length === 0 ? `<div class="text-xs text-center text-[var(--muted-foreground)] py-4 border border-dashed border-[var(--border)] rounded-xl">此篩選區間內沒有個人實際工作紀錄。</div>` : shownTimeline.map((t) => `
              <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--card-border)] text-xs space-y-0.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-bold text-[var(--foreground)] truncate">${esc(t.title)}</span>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <span class="px-1.5 py-0.5 rounded-md text-[10px] font-semibold tint-muted">${esc(pillarBadgeLabel(t.pillar))}</span>
                    <span class="px-1.5 py-0.5 rounded-md text-[11px] font-semibold ${t.isSystem ? 'tint-muted' : 'tint-primary'}">${esc(t.badge)}</span>
                    <span class="text-[var(--muted-foreground)] tabular-nums">${esc(t.date)}</span>
                  </div>
                </div>
                ${t.detail ? `<div class="text-[var(--muted-foreground)] leading-relaxed">${esc(t.detail)}</div>` : ''}
              </div>
            `).join('')}
          </div>
        </div>

        <!-- 三、下週工作修正線索（僅掃描個人案件） -->
        <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2 text-xs">
          <div class="font-bold text-[var(--foreground)]">三、下週工作修正線索（僅掃描個人案件）</div>
          ${r.clues.length === 0 ? `
            <div class="text-[var(--success)] font-semibold">✓ 目前個人重點案件、委託到期與提醒皆正常推進，無明顯斷鏈。</div>
          ` : `
            <div class="space-y-1.5">
              ${r.clues.map((c) => `
                <div class="p-2 rounded-lg ${c.level === 'warn' ? 'tint-warning border border-warning-soft' : 'bg-[var(--card)] border border-[var(--card-border)]'} leading-relaxed">
                  <span class="font-bold mr-1">【${esc(c.tag)}】</span>${esc(c.text)}
                </div>
              `).join('')}
            </div>
          `}
        </div>

        <!-- Export & Presentation Share Actions -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
          <button type="button" id="rp-copy-txt" class="py-2.5 rounded-xl text-xs font-bold btn-primary">📋 複製複盤報表（LINE／AI）</button>
          <button type="button" id="rp-share-pres" class="py-2.5 rounded-xl text-xs font-bold tint-primary border border-primary-soft">📽 產生簡報分享連結</button>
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
    document.querySelectorAll('[data-rp-pillar]').forEach((b) => {
      b.onclick = () => {
        const k = b.dataset.rpPillar;
        activePillar = (activePillar === k && k !== 'all') ? 'all' : k;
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
      showToast('已複製個人工作複盤報表（可直接貼上 LINE 或 AI）');
    };
    document.getElementById('rp-export-csv').onclick = () => {
      const csv = formatWorkReportCsv(r);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `C.C.LIN_個人工作複盤報表_${r.startDate}_至_${r.endDate}.csv`;
      a.click();
      showToast('已匯出 CSV 個人工作明細');
    };
  }

  renderBody();
}


function parseShareLinkParams() {
  const qs = new URLSearchParams(window.location.search || '');
  let shareId = qs.get('share') || '';
  let gasUrl = qs.get('gas') || '';
  let mode = qs.get('mode') || (gasUrl ? 'cloud' : '');
  let encodedData = qs.get('d') || '';
  if (!shareId && window.location.hash && window.location.hash.includes('share=')) {
    const hs = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    shareId = hs.get('share') || '';
    gasUrl = hs.get('gas') || gasUrl;
    encodedData = hs.get('d') || encodedData;
    mode = hs.get('mode') || (gasUrl ? 'cloud' : 'local');
  }
  if (!shareId) return null;
  if (shareId === 'market' && encodedData) {
    return { shareId: 'market', mode: 'market_inline', encodedData, allowExit: false };
  }
  return { shareId, mode: mode || (gasUrl ? 'cloud' : 'local'), gasUrl, allowExit: false };
}

async function fetchSharePayload(opts, consume) {
  if (opts.mode === 'market_inline') {
    const payload = typeof decodeMarketSharePayload === 'function'
      ? decodeMarketSharePayload(opts.encodedData)
      : null;
    if (!payload || payload.type !== 'market') {
      return { ok: false, error: '市調分享連結格式無效或已損毀。' };
    }
    try {
      const resp = await fetch(`${MARKET_SUMMARY_URL}?t=${Date.now()}`, { cache: 'no-store' });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const marketData = await resp.json();
      let compsData = null;
      let topologyData = null;
      if (payload.caseMode !== 'none' && payload.caseData) {
        const targetDist = String(payload.caseData.district || payload.area || '').trim();
        const tasks = [];
        if (typeof fetchDistrictCompsFromEngine === 'function' && targetDist) {
          tasks.push(fetchDistrictCompsFromEngine(targetDist, marketData).then((d) => { compsData = d; }).catch(() => { compsData = null; }));
        }
        if (targetDist === '中山區' && typeof fetchZhongshanTopologyFromEngine === 'function') {
          tasks.push(fetchZhongshanTopologyFromEngine().then((t) => { topologyData = t; }).catch(() => { topologyData = null; }));
        }
        if (tasks.length) await Promise.all(tasks);
      }
      return { ok: true, share: { type: 'market', payload, marketData, compsData, topologyData } };
    } catch (err) {
      return { ok: false, error: `無法載入市場行情數據（${err?.message || '網路異常'}）。` };
    }
  }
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

function renderMarketSharePresentation(root, shareObj, allowExit) {
  const payload = shareObj?.payload || shareObj?.report || {};
  const marketData = shareObj?.marketData || marketSandbox.data || null;
  const compsData = shareObj?.compsData || null;
  const topologyData = shareObj?.topologyData || null;
  const hasCase = Boolean(payload.caseMode && payload.caseMode !== 'none' && payload.caseData);
  const audience = (hasCase && payload.audience === 'buyer') ? 'buyer' : 'owner';
  const view = resolveMarketAreaSummaryByScope(payload.scope || 'taipei', payload.area || '中山區', marketData);
  const distData = view.summary;
  const avgUnitPrice = (distData && distData.avgUnitPrice) || {};
  const medianUnitPrice = (distData && distData.medianUnitPrice && typeof distData.medianUnitPrice === 'object') ? distData.medianUnitPrice : {};
  const priceRangeP25P75 = (distData && distData.priceRangeP25P75 && typeof distData.priceRangeP25P75 === 'object') ? distData.priceRangeP25P75 : {};
  const availTypes = getAvailableBuildingTypesForSummary(distData);
  const refLabel = formatMarketRefWindowLabel(marketData, distData);

  const typeGridCls = availTypes.length <= 1
    ? 'grid-cols-1'
    : availTypes.length === 2
      ? 'grid-cols-2'
      : availTypes.length === 3
        ? 'grid-cols-2 sm:grid-cols-3'
        : availTypes.length === 4
          ? 'grid-cols-2 sm:grid-cols-4'
          : 'grid-cols-2 sm:grid-cols-5';

  const barCards = [
    renderMarketBarCard('🏢 建物類型占比', distData?.popularTypes, 'name'),
    renderMarketBarCard('📐 坪數帶占比', distData?.popularSizeRanges, 'range'),
    renderMarketBarCard('💵 總價帶占比', distData?.popularPriceRanges, 'range'),
    renderMarketBarCard('🛏 房數帶占比', distData?.popularRoomCounts || distData?.popularRooms, 'range'),
  ].filter(Boolean);

  let caseSectionHtml = '';
  if (hasCase) {
    const c = payload.caseData;
    const safeRoad = typeof extractRoadOnlyForShare === 'function'
      ? extractRoadOnlyForShare(c.road || '')
      : String(c.road || '').trim();
    const floorNorm = typeof normalizeFloorPair === 'function'
      ? normalizeFloorPair(c.floor, c.floorTotal, `${c.title || ''} ${safeRoad || ''}`)
      : { floor: toNullableNumber(c.floor), floorTotal: toNullableNumber(c.floorTotal), needsCheck: false };
    const target = {
      title: c.title || '',
      communityName: c.communityName || '',
      city: c.city || '',
      district: c.district || payload.area || '',
      road: safeRoad,
      price: toNullableNumber(c.price),
      rooms: toNullableNumber(c.rooms),
      size: toNullableNumber(c.size),
      floor: floorNorm.floor,
      floorTotal: floorNorm.floorTotal,
      age: toNullableNumber(c.age),
      buildingType: c.buildingType || '',
      parkingType: c.parkingType || '',
      isRental: Boolean(c.isRental),
    };
    const publishedDate = String(payload.generatedAt || '').trim();
    const publishBadgeHtml = publishedDate
      ? `<span id="mshare-published-at" class="text-[11px] font-semibold text-[var(--muted-foreground)] tabular-nums shrink-0">發布時間：${esc(publishedDate)}</span>`
      : '';

    const shareVal = typeof computeMarketComparisonValuation === 'function'
      ? computeMarketComparisonValuation(target, marketData, { compsData, topologyData, autoFetchComps: false })
      : null;
    const topoGeo = shareVal?.targetGeo;
    const topoInlineHtml = (topoGeo && topoGeo.status === 'ready' && topoGeo.label)
      ? `<span>微型分區：<b class="text-[var(--primary)]">${esc(topoGeo.label)}${topoGeo.ambiguous ? '（跨里待確認）' : ''}</b></span>`
      : '';

    const specsHtml = `
      <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs flex flex-wrap gap-x-3 gap-y-1 text-[var(--muted-foreground)]">
        <span class="font-bold text-[var(--primary)] w-full sm:w-auto">📌 ${esc(c.title || '分析案件')}</span>
        ${target.district ? `<span>區域：<b class="text-[var(--foreground)]">${esc(`${c.city || ''}${target.district}`)}</b></span>` : ''}
        ${topoInlineHtml}
        ${target.communityName ? `<span>社區：<b class="text-[var(--foreground)]">${esc(target.communityName)}</b></span>` : ''}
        ${target.road ? `<span>路段：<b class="text-[var(--foreground)]">${esc(target.road)}</b></span>` : ''}
        ${target.buildingType ? `<span>類型：<b class="text-[var(--foreground)]">${esc(target.buildingType)}</b></span>` : ''}
        ${target.price !== null ? `<span>${audience === 'buyer' ? '開價' : '總價'}：<b class="text-[var(--foreground)]">${target.price} 萬</b></span>` : ''}
        ${target.size !== null ? `<span>坪數：<b class="text-[var(--foreground)]">${target.size} 坪</b></span>` : ''}
        ${target.rooms !== null ? `<span>格局：<b class="text-[var(--foreground)]">${target.rooms} 房</b></span>` : ''}
        ${floorNorm.floor !== null ? `<span>樓層：<b class="text-[var(--foreground)]">${floorNorm.floor}F${floorNorm.floorTotal !== null ? `/${floorNorm.floorTotal}F` : ''}${floorNorm.needsCheck ? '（待核對）' : ''}</b></span>` : ''}
        ${target.age !== null ? `<span>屋齡：<b class="text-[var(--foreground)]">約 ${target.age} 年</b></span>` : ''}
      </div>
    `;

    const showPriceAdvice = payload.includePriceAdvice === true;
    const shareValuationHtml = (showPriceAdvice && shareVal && shareVal.state === 'ready' && typeof renderMarketValuationPanel === 'function')
      ? renderMarketValuationPanel(shareVal, { isInternal: false, showParkingControl: false, audience })
      : '';
    const threeIndHtml = (shareVal && shareVal.state === 'ready' && typeof computeThreeMarketIndicators === 'function' && typeof renderThreeMarketIndicatorsRow === 'function')
      ? renderThreeMarketIndicatorsRow(computeThreeMarketIndicators(target, marketData, shareVal))
      : '';

    if (payload.caseMode === 'analysis') {
      caseSectionHtml = `
        <section class="card p-4 sm:p-5 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="text-sm font-bold text-[var(--foreground)]">${audience === 'buyer' ? '🏠 買方購屋行情分析' : '🏠 市場分析對照'}</div>
            ${publishBadgeHtml}
          </div>
          ${specsHtml}
          ${threeIndHtml}
          ${shareValuationHtml}
          ${renderMarketAnalysisReport(target, marketData)}
        </section>
      `;
    } else {
      const fitRes = calcMarketFitWithGuard(target, 'prop', { marketData });
      const isExcluded = fitRes?.state === 'excluded';
      const priceInsight = isExcluded
        ? null
        : calcUnitPriceDiffInsight(target.price, target.size, target.district, target.buildingType, marketData);
      const compositeHtml = isExcluded ? '' : renderMarketPropCompositeSummary(target, marketData);
      const adviceHtml = isExcluded ? '' : shareValuationHtml;
      const specialFlagsHtml = (!isExcluded && typeof detectPropertySpecialFlags === 'function' && typeof renderSpecialPropertyFlagsTip === 'function')
        ? renderSpecialPropertyFlagsTip(detectPropertySpecialFlags(target))
        : '';
      const highAgeHtml = isExcluded ? '' : renderHighAgePracticalTip(target.age);
      caseSectionHtml = `
        <section class="card p-4 sm:p-5 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="text-sm font-bold text-[var(--foreground)]">${audience === 'buyer' ? '🏠 物件實價定位與購屋參考' : '🏠 物件行情對照'}</div>
            ${publishBadgeHtml}
          </div>
          ${specsHtml}
          <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5 items-stretch">
            ${renderMarketScoreTile('實戰行情評分', `${fitRes.matchedDistrict || target.district || ''}・規格 60%＋單價 40%＋屋齡修正`, fitRes)}
            <div class="flex flex-col justify-center">
              ${isExcluded
                ? `<div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--muted-foreground)]">${fitRes.excludeReason === '非住宅' ? '非住宅產品不進行住宅均價對照。' : '開價／單價異常，略過住宅均價對照。'}</div>`
                : renderUnitPriceDiffBanner(priceInsight)}
            </div>
          </div>
          ${isExcluded ? '' : threeIndHtml}
          ${adviceHtml}
          ${compositeHtml}
          ${specialFlagsHtml}
          ${highAgeHtml}
        </section>
      `;
    }
  }

  const sig = [payload.ownerLabel, payload.storeLabel].filter(Boolean).join(' · ');
  const heroBadgeText = hasCase
    ? (audience === 'buyer' ? '買方購屋行情參考' : '屋主專用行情報告')
    : '市場行情簡報';

  root.innerHTML = `
    <div class="min-h-screen bg-[var(--background)] pb-12">
      <div style="background:linear-gradient(135deg, #006837 0%, #00522b 100%);" class="text-white px-4 sm:px-8 py-6 shadow-md">
        <div class="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/15 border border-white/25">${heroBadgeText}</span>
              ${refLabel ? `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/15 tabular-nums">資料引用：${esc(refLabel)}</span>` : ''}
            </div>
            <h1 class="text-xl sm:text-3xl font-extrabold tracking-tight">${esc(view.title || payload.area || '市場行情')}</h1>
            <div class="text-xs sm:text-sm text-white/85 flex flex-wrap gap-x-3 gap-y-0.5 tabular-nums">
              ${distData ? `<span>樣本 <b>${Number(distData.sampleCount || 0).toLocaleString()}</b> 筆</span>` : ''}
              ${marketData?.updatedAt ? `<span>更新時間：${esc(marketData.updatedAt)}</span>` : ''}
              ${sig ? `<span>${esc(sig)}</span>` : ''}
            </div>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" id="pres-print-btn" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-white/15 hover:bg-white/25 border border-white/25 text-white">🖨 列印／PDF</button>
            ${allowExit ? `<button type="button" id="pres-exit-btn" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-white text-[#006837]">返回系統</button>` : ''}
          </div>
        </div>
      </div>

      <div class="max-w-4xl mx-auto px-4 sm:px-8 pt-6 space-y-5">
        ${distData ? `
          <section class="card p-4 sm:p-5 space-y-4">
            ${availTypes.length ? `
              <div class="space-y-2">
                <div class="text-sm font-bold text-[var(--foreground)]">💰 參考單價（萬／坪）</div>
                <div class="grid ${typeGridCls} gap-2">
                  ${availTypes.map((t, idx) => {
                    const avgVal = toNullableNumber(avgUnitPrice[t]);
                    const medVal = toNullableNumber(medianUnitPrice[t]);
                    const pObj = priceRangeP25P75[t];
                    const p25 = pObj ? toNullableNumber(pObj.p25) : null;
                    const p75 = pObj ? toNullableNumber(pObj.p75) : null;
                    const spanLast = availTypes.length > 2 && availTypes.length % 2 === 1 && idx === availTypes.length - 1;
                    const hasSub = (medVal !== null && medVal > 0) || (p25 !== null && p75 !== null && p25 > 0);
                    return `
                      <div class="${spanLast ? 'col-span-2 sm:col-span-1 py-2.5 px-3' : 'p-3'} rounded-xl border ${idx === 0 ? 'border-primary-soft tint-success' : 'border-[var(--border)] bg-[var(--background)]'} space-y-1">
                        <div class="${spanLast ? 'flex items-center justify-between sm:block' : ''}">
                          <div class="text-xs font-semibold text-[var(--muted-foreground)]">${esc(t)}</div>
                          <div class="text-base sm:text-lg font-extrabold tabular-nums ${idx === 0 ? 'text-[var(--primary)]' : 'text-[var(--foreground)]'}">${avgVal !== null && avgVal > 0 ? `${avgVal.toFixed(1)}` : '—'} <span class="text-[11px] font-medium text-[var(--muted-foreground)]">萬/坪</span></div>
                        </div>
                        ${hasSub ? `
                          <div class="pt-1 border-t border-black/5 text-[11px] text-[var(--muted-foreground)] leading-snug tabular-nums ${spanLast ? 'flex flex-wrap gap-x-3 sm:block' : 'space-y-0.5'}">
                            ${medVal !== null && medVal > 0 ? `<div>中位數 <b class="text-[var(--foreground)]">${medVal.toFixed(1)}</b></div>` : ''}
                            ${p25 !== null && p75 !== null && p25 > 0 ? `<div>P25–75：<b class="text-[var(--foreground)]">${p25.toFixed(1)}–${p75.toFixed(1)}</b></div>` : ''}
                          </div>
                        ` : ''}
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            ` : ''}

            ${renderMarketExtMetrics(distData)}

            ${barCards.length ? `<div class="grid grid-cols-1 md:grid-cols-2 gap-3">${barCards.join('')}</div>` : ''}
          </section>
        ` : `
          <div class="card p-6 text-center text-sm text-[var(--muted-foreground)]">
            尚無「${esc(view.title || payload.area || '')}」實價統計資料。
          </div>
        `}

        ${caseSectionHtml}

        <div class="text-center text-xs text-[var(--muted-foreground)] pt-2">
          C.C.LIN.房仲作業系統・市場行情唯讀簡報${sig ? ` ｜ ${esc(sig)}` : ''}
        </div>
      </div>
    </div>
  `;

  const pBtn = document.getElementById('pres-print-btn');
  if (pBtn) pBtn.onclick = () => window.print();
  const ex = document.getElementById('pres-exit-btn');
  if (ex) ex.onclick = () => { setPresentationChromeVisible(false); render(); };
}

function renderPresentationSlide(root, shareObj, allowExit) {
  if (shareObj?.type === 'market' || shareObj?.report?.type === 'market') {
    renderMarketSharePresentation(root, shareObj, allowExit);
    return;
  }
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

        ${rep.pillarCounts ? `
          <div class="card p-4 sm:p-5">
            <div class="text-sm font-bold mb-3">期間個人重心分佈（共 ${Number(rep.totalActions) || 0} 項有效推進）</div>
            <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 text-center">
              ${REPORT_PILLAR_META.map((m) => {
                const cnt = Number(rep.pillarCounts[m.key]) || 0;
                const total = Number(rep.totalActions) || 0;
                return `
                  <div class="p-3 rounded-xl ${cnt > 0 ? 'bg-[var(--primary-light)]/50 border border-primary-soft' : 'bg-[var(--background)] border border-dashed border-[var(--border)]'}">
                    <div class="text-xs font-semibold text-[var(--muted-foreground)]">${m.icon} ${m.label}</div>
                    <div class="text-2xl font-extrabold ${cnt > 0 ? 'text-[var(--primary)]' : 'text-[var(--muted-foreground)]'} mt-0.5">${cnt}<span class="text-xs font-normal ml-0.5">項</span></div>
                    <div class="text-[11px] ${cnt === 0 ? 'text-[var(--warning)] font-semibold' : 'text-[var(--muted-foreground)]'} mt-0.5">${cnt === 0 ? '本期無推進' : `${total ? Math.round((cnt / total) * 100) : 0}% 重心`}</div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}

        <div class="card p-4 sm:p-5">
          <div class="text-sm font-bold mb-3">期間個人案源與開發成果</div>
          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-center">
            <div class="p-3 rounded-xl bg-[var(--primary-light)]/60">
              <div class="text-xs text-[var(--muted-foreground)]">個人新委託</div>
              <div class="text-xl font-extrabold text-[var(--primary)] mt-0.5">${Number(rep.newListingsPersonal) || 0}</div>
            </div>
            <div class="p-3 rounded-xl bg-[var(--background)]">
              <div class="text-xs text-[var(--muted-foreground)]">新開發單</div>
              <div class="text-xl font-extrabold mt-0.5">${Number(rep.newDevCases) || 0}</div>
            </div>
            <div class="p-3 rounded-xl bg-[var(--background)]">
              <div class="text-xs text-[var(--muted-foreground)]">開發簽回</div>
              <div class="text-xl font-extrabold text-[#3f6d1e] mt-0.5">${Number(rep.promotedDevs) || 0}</div>
            </div>
            <div class="p-3 rounded-xl bg-[var(--background)]">
              <div class="text-xs text-[var(--muted-foreground)]">新自客需求</div>
              <div class="text-xl font-extrabold mt-0.5">${Number(rep.newDemands) || 0}</div>
            </div>
            <div class="p-3 rounded-xl bg-[var(--background)]">
              <div class="text-xs text-[var(--muted-foreground)]">新增人脈</div>
              <div class="text-xl font-extrabold mt-0.5">${Number(rep.newContacts) || 0}</div>
            </div>
            <div class="p-3 rounded-xl bg-[var(--background)]">
              <div class="text-xs text-[var(--muted-foreground)]">個人成交額</div>
              <div class="text-xl font-extrabold text-[var(--primary)] mt-0.5">${Number(rep.closedVolume) || 0}<span class="text-xs font-normal ml-0.5">萬</span></div>
              ${Number(rep.missingClosedPriceCount) > 0 ? `<div class="text-[11px] font-semibold text-amber-700 mt-0.5">待補成交價 ${Number(rep.missingClosedPriceCount)} 件（未計入）</div>` : ''}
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
            <div class="flex items-center justify-between gap-2">
              <div class="text-sm font-bold">期間重點工作明細（${timeline.length} 筆）</div>
              <span class="text-xs text-[var(--muted-foreground)]">${rep.privacy && rep.privacy.includeDetails ? '已遮蔽電話／Email／LINE／底價' : '最小揭露（已隱藏自由備註與個資）'}</span>
            </div>
            <div class="max-h-[420px] overflow-y-auto space-y-2 pr-1">
              ${rep.privacy && rep.privacy.includeTimeline === false
                ? `<div class="text-xs text-[var(--muted-foreground)] py-6 text-center">此簡報已依最小揭露設定隱藏工作明細，僅呈現彙總統計指標。</div>`
                : (timeline.length === 0 ? `<div class="text-xs text-[var(--muted-foreground)] py-6 text-center">此期間尚無重點工作明細。</div>` : timeline.map((t) => `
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
              `).join(''))}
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
        if (typeof saveLocalPreOverwriteBackup === 'function') {
          saveLocalPreOverwriteBackup(`匯入本機備份「${f.name}」前備份`);
        }
        db = normalizeListingBottomMeta(parsed);
      } else {
        const v = validateLegacyPython(parsed);
        if (!v.ok) {
          showValidationErrorsModal('舊版 JSON 結構驗證失敗', v.errors);
          return;
        }
        if (typeof saveLocalPreOverwriteBackup === 'function') {
          saveLocalPreOverwriteBackup(`匯入舊版備份「${f.name}」前備份`);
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

// =========================================================================
// 12. 極簡兩層式入口密碼鎖（SHA-256 驗證｜簡報分享連結優先放行）
// =========================================================================
// 【如何產生 64 碼 SHA-256 雜湊值並到 Git 內碼替換重設密碼】
// 1. 產生新密碼的 64 碼小寫 SHA-256 雜湊值（任選一種方式）：
//    (A) 在瀏覽器開發者工具 Console 貼上執行（將「你的新密碼」替換為實際密碼）：
//        crypto.subtle.digest('SHA-256', new TextEncoder().encode('你的新密碼'))
//          .then(b => console.log([...new Uint8Array(b)].map(x => x.toString(16).padStart(2,'0')).join('')));
//    (B) 或在終端機執行：
//        printf '%s' '你的新密碼' | sha256sum
// 2. 打開 Git 儲存庫的 js/report.js，將下方 CRM_GATE_SHA256 替換為新的 64 碼雜湊值並 Commit 推送即可。
// 3. 目前已設定為專屬密碼雜湊值（若設為空字串 '' 則停用密碼鎖）。
const CRM_GATE_SHA256 = '562d6776a964b63b30b5a1f9d2e937354ff3599b46668d7973ec16095c6491f7';
const CRM_GATE_TRUST_KEY = 'cclin_crm_device_trusted';
const CRM_GATE_SESSION_KEY = 'cclin_crm_session_unlocked';

// 純 JS 標準 SHA-256 備援（僅在非 HTTPS 或 file:// 環境無 crypto.subtle 時自動啟用）
function sha256FallbackHex(asciiStr) {
  const bytes = typeof TextEncoder !== 'undefined'
    ? Array.from(new TextEncoder().encode(asciiStr))
    : Array.from(unescape(encodeURIComponent(asciiStr))).map((ch) => ch.charCodeAt(0));
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while ((bytes.length % 64) !== 56) bytes.push(0);
  const hiLen = Math.floor(bitLen / 0x100000000);
  const loLen = bitLen >>> 0;
  bytes.push((hiLen >>> 24) & 0xff, (hiLen >>> 16) & 0xff, (hiLen >>> 8) & 0xff, hiLen & 0xff);
  bytes.push((loLen >>> 24) & 0xff, (loLen >>> 16) & 0xff, (loLen >>> 8) & 0xff, loLen & 0xff);

  const rotr = (n, x) => (x >>> n) | (x << (32 - n));
  const w = new Array(64);
  for (let i = 0; i < bytes.length; i += 64) {
    for (let j = 0; j < 16; j++) {
      w[j] = ((bytes[i + j * 4] << 24) | (bytes[i + j * 4 + 1] << 16) | (bytes[i + j * 4 + 2] << 8) | bytes[i + j * 4 + 3]) >>> 0;
    }
    for (let j = 16; j < 64; j++) {
      const s0 = rotr(7, w[j - 15]) ^ rotr(18, w[j - 15]) ^ (w[j - 15] >>> 3);
      const s1 = rotr(17, w[j - 2]) ^ rotr(19, w[j - 2]) ^ (w[j - 2] >>> 10);
      w[j] = (w[j - 16] + s0 + w[j - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let j = 0; j < 64; j++) {
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ ((~e) & g);
      const temp1 = (h + S1 + ch + K[j] + w[j]) >>> 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }
  return H.map((x) => x.toString(16).padStart(8, '0')).join('');
}

async function sha256Hex(text) {
  const str = String(text ?? '');
  try {
    if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle && typeof TextEncoder !== 'undefined') {
      const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch (_) {}
  return sha256FallbackHex(str);
}

function isGateUnlocked() {
  if (!String(CRM_GATE_SHA256 || '').trim()) return true;
  try {
    if (typeof localStorage !== 'undefined' && localStorage.getItem(CRM_GATE_TRUST_KEY) === '1') return true;
  } catch (_) {}
  try {
    if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem(CRM_GATE_SESSION_KEY) === '1') return true;
  } catch (_) {}
  return false;
}

function setGateChromeVisible(showGate) {
  const htmlEl = document.documentElement;
  const header = document.querySelector('header');
  const main = document.getElementById('app-main');
  const mobNav = document.querySelector('nav.md\\:hidden');
  const gateRoot = document.getElementById('crm-gate-root');
  if (htmlEl) htmlEl.classList.toggle('crm-locked', showGate);
  if (header) header.classList.toggle('hidden', showGate);
  if (main) main.classList.toggle('hidden', showGate);
  if (mobNav) mobNav.classList.toggle('hidden', showGate);
  if (gateRoot) gateRoot.classList.toggle('hidden', !showGate);
}

function showEntryPasswordGate(onUnlocked) {
  const gateRoot = document.getElementById('crm-gate-root');
  if (!gateRoot) {
    if (typeof onUnlocked === 'function') onUnlocked();
    return;
  }
  setGateChromeVisible(true);

  const renderStep1 = (errMsg = '') => {
    gateRoot.innerHTML = `
      <div class="min-h-screen flex items-center justify-center p-4">
        <div class="w-full max-w-sm bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-[0_8px_24px_rgba(0,0,0,0.06)] space-y-5">
          <div class="flex flex-col items-center text-center gap-2">
            <div class="w-12 h-12 rounded-[14px] bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center font-extrabold text-sm tracking-tight shadow-sm">CRM</div>
            <div class="space-y-0.5">
              <h1 class="text-base font-extrabold text-[var(--foreground)]">C.C.LIN.房仲作業系統</h1>
              <div class="text-xs text-[var(--muted-foreground)]">請輸入存取密碼</div>
            </div>
          </div>
          <form id="crm-gate-form" class="space-y-3">
            <input id="crm-gate-input" type="password" autocomplete="current-password" placeholder="請輸入密碼" class="bg-[var(--background)] text-sm" required />
            <div id="crm-gate-err" class="${errMsg ? '' : 'hidden'} text-xs font-semibold text-[var(--error)]">${esc(errMsg)}</div>
            <button type="submit" id="crm-gate-submit" class="w-full py-2.5 rounded-xl text-sm font-bold btn-primary">送出</button>
          </form>
        </div>
      </div>
    `;
    const formEl = document.getElementById('crm-gate-form');
    const inpEl = document.getElementById('crm-gate-input');
    const errEl = document.getElementById('crm-gate-err');
    if (inpEl && typeof inpEl.focus === 'function') {
      try { inpEl.focus(); } catch (_) {}
    }
    if (formEl) {
      formEl.onsubmit = async (e) => {
        e.preventDefault();
        const raw = inpEl ? inpEl.value : '';
        const digest = await sha256Hex(raw);
        if (digest === String(CRM_GATE_SHA256 || '').trim().toLowerCase()) {
          renderStep2();
        } else {
          if (errEl) {
            errEl.textContent = '密碼錯誤，請重新輸入';
            errEl.classList.remove('hidden');
          }
          if (inpEl) {
            inpEl.value = '';
            try { inpEl.focus(); } catch (_) {}
          }
        }
      };
    }
  };

  const renderStep2 = () => {
    gateRoot.innerHTML = `
      <div class="min-h-screen flex items-center justify-center p-4">
        <div class="w-full max-w-sm bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-[0_8px_24px_rgba(0,0,0,0.06)] space-y-5">
          <div class="flex flex-col items-center text-center gap-2">
            <div class="w-12 h-12 rounded-[14px] tint-success border border-primary-soft text-[var(--primary)] flex items-center justify-center font-extrabold text-xl">✓</div>
            <div class="space-y-0.5">
              <h1 class="text-base font-extrabold text-[var(--foreground)]">密碼驗證通過</h1>
              <div class="text-xs text-[var(--muted-foreground)]">確認是否將此裝置設為信任設備</div>
            </div>
          </div>
          <label class="flex items-start gap-2.5 p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] cursor-pointer select-none">
            <input id="crm-gate-trust" type="checkbox" class="mt-0.5 accent-[var(--primary)]" />
            <div class="space-y-0.5 text-xs">
              <div class="font-bold text-[var(--foreground)]">保存此設備（下次免輸入密碼）</div>
              <div class="text-[11px] text-[var(--muted-foreground)]">未開啟時僅本次分頁有效，關閉分頁後需重新輸入密碼。</div>
            </div>
          </label>
          <button type="button" id="crm-gate-confirm" class="w-full py-2.5 rounded-xl text-sm font-bold btn-primary">確定</button>
        </div>
      </div>
    `;
    const trustEl = document.getElementById('crm-gate-trust');
    const confirmBtn = document.getElementById('crm-gate-confirm');
    if (confirmBtn) {
      confirmBtn.onclick = () => {
        const shouldTrust = Boolean(trustEl && trustEl.checked);
        if (shouldTrust) {
          try { localStorage.setItem(CRM_GATE_TRUST_KEY, '1'); } catch (_) {}
          try { sessionStorage.setItem(CRM_GATE_SESSION_KEY, '1'); } catch (_) {}
        } else {
          try { localStorage.removeItem(CRM_GATE_TRUST_KEY); } catch (_) {}
          try { sessionStorage.setItem(CRM_GATE_SESSION_KEY, '1'); } catch (_) {}
        }
        gateRoot.innerHTML = '';
        setGateChromeVisible(false);
        if (typeof onUnlocked === 'function') onUnlocked();
      };
    }
  };

  renderStep1();
}

let crmAppBooted = false;
function bootMainApp() {
  if (crmAppBooted) return;
  crmAppBooted = true;
  setGateChromeVisible(false);
  render();
  updateSaveStatusUI();
  cloudStartupCheck();
}

window.addEventListener('hashchange', () => {
  if (parseShareLinkParams()) {
    setGateChromeVisible(false);
    checkAndRenderPresentationMode();
  }
});

// 啟動路由：簡報分享連結（?share= 或 #share=）優先放行，完全跳過密碼鎖
if (parseShareLinkParams()) {
  setGateChromeVisible(false);
  checkAndRenderPresentationMode();
} else if (isGateUnlocked()) {
  bootMainApp();
} else {
  showEntryPasswordGate(bootMainApp);
}
