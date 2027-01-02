// C.C.LIN.房仲作業系統 v2.0.0 — 核心分頁（銷售、開發／掃街／經營／市調與分享、關係）、統一 01~04 模塊與六大編號體系

function renderFutureModuleStub() {
  // v2.0.0：保留 04 擴充模塊接口，現階段暫不於畫面顯示空白預留區
  return '';
}

function formatEntityTimestamps(item) {
  const cAt = String(item?.createdAt || '').slice(0, 10);
  const uAt = String(item?.updatedAt || '').slice(0, 10);
  return [cAt ? `建立 ${cAt}` : '', uAt ? `更新 ${uAt}` : ''].filter(Boolean).join(' · ');
}

// =========================================================================
// 8. Render: 2. 銷售 (配對 / 庫存房源 S 銷售單 / 客需 C-A/B/C)
// =========================================================================
function renderSalesSubBar(sub) {
  return `
    <div class="flex items-center justify-between gap-1.5">
      <div class="inline-flex bg-[var(--card)] border border-[var(--border)] rounded-lg p-0.5 shrink-0 overflow-x-auto no-scrollbar">
        <button data-act="sales-sub" data-sub="match" class="px-2.5 sm:px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap ${sub === 'match' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}">配對</button>
        <button data-act="sales-sub" data-sub="listing" class="px-2.5 sm:px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap ${sub === 'listing' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}">庫存 (${db.listings.length})</button>
        <button data-act="sales-sub" data-sub="demand" class="px-2.5 sm:px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap ${sub === 'demand' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}">客需 (${db.buyerDemands.length})</button>
      </div>
      ${sub === 'listing' ? `
        <button data-act="open-new-listing" class="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[var(--primary)] text-[var(--primary-foreground)] shrink-0 whitespace-nowrap">＋ 新增庫存</button>
      ` : sub === 'demand' ? `
        <button data-act="open-new-demand" class="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[var(--primary)] text-[var(--primary-foreground)] shrink-0 whitespace-nowrap">＋ 新增需求</button>
      ` : ''}
    </div>
  `;
}

function renderSales() {
  const sub = ['match', 'listing', 'demand'].includes(ui.salesSub) ? ui.salesSub : 'match';
  if (ui.salesSub !== sub) ui.salesSub = sub;
  if (sub === 'listing') return renderListingPanel();
  if (sub === 'demand') return renderSalesDemandPanel();
  return renderMatchPanel();
}

function renderMatchPanel() {
  let list = evaluateDynamicMatches();
  if (ui.matchRoleFilter !== '全部') list = list.filter((x) => x.role === ui.matchRoleFilter);
  if (!ui.matchShowSkipped) list = list.filter((x) => x.stage !== '跳過');
  const lowScoreCount = list.filter((x) => x.score < 70).length;
  if (!ui.matchShowLowScore) list = list.filter((x) => x.score >= 70);
  const matchLatestTs = (m) => {
    const cands = [
      m.match?.updatedAt,
      m.match?.createdAt,
      m.demand?.updatedAt,
      m.demand?.createdAt,
      m.listing?.updatedAt,
      m.listing?.createdAt,
    ].map((x) => String(x || '')).filter(Boolean);
    return cands.sort().pop() || '';
  };
  list = [...list].sort((a, b) => {
    const cmp = matchLatestTs(b).localeCompare(matchLatestTs(a));
    if (cmp !== 0) return cmp;
    return (b.score || 0) - (a.score || 0);
  });

  return `
    <div class="space-y-3">
      <!-- Unified Sticky Control Header: 3-tab Sub-bar + Role Filter Row + Checkboxes -->
      <div class="page-sticky-head -mx-3 px-3 sm:-mx-5 sm:px-5 -mt-1.5 pt-1.5 pb-2.5 border-b border-[var(--card-border)] space-y-2 text-xs overflow-x-hidden">
        ${renderSalesSubBar('match')}
        <div id="match-role-filter-bar" class="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          ${['全部', '全泡', '出案', '出客'].map((r) => `
            <button data-act="match-role" data-val="${r}" ${ui.matchRoleFilter === r ? 'data-active="true"' : ''} class="px-2.5 py-1 rounded-full font-semibold shrink-0 whitespace-nowrap ${ui.matchRoleFilter === r ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]'}">${r === '全部' ? '全部角色' : r}</button>
          `).join('')}
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <label class="inline-flex items-center gap-1.5 text-[var(--muted-foreground)] cursor-pointer select-none whitespace-nowrap">
            <input id="chk-low-match" type="checkbox" ${ui.matchShowLowScore ? 'checked' : ''} class="w-auto accent-[var(--primary)]" />顯示低分 (&lt;70)${lowScoreCount > 0 ? ` (${lowScoreCount})` : ''}
          </label>
          <label class="inline-flex items-center gap-1.5 text-[var(--muted-foreground)] cursor-pointer select-none whitespace-nowrap">
            <input id="chk-skip-match" type="checkbox" ${ui.matchShowSkipped ? 'checked' : ''} class="w-auto accent-[var(--primary)]" />含已跳過
          </label>
        </div>
      </div>

      ${list.length === 0 ? `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-6 text-center text-sm text-[var(--muted-foreground)]">目前沒有符合篩選條件的配對。</div>` : list.map((m) => {
        const offers = m.match ? db.offerHistory.filter((o) => o.matchId === m.match.id) : [];
        const buyerTag = isExternalBuyerDemand(m.demand) ? '同業配合' : '自客';
        const urg = m.demand.urgency || '中';
        return `
          <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5 space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="px-2 py-0.5 rounded-full text-xs font-bold ${ROLE_CLS[m.role]}">${m.role}</span>
                <span class="px-2 py-0.5 rounded-full text-xs font-semibold ${SRC_CLS[m.listing.source]}">${m.listing.source}案</span>
                <span class="px-2 py-0.5 rounded-full text-xs font-semibold ${m.fitCls}">${m.fitTier} (${m.score})</span>
                ${urg === '高' ? `<span class="px-2 py-0.5 rounded-full text-xs font-bold tint-error">🔥 高急迫</span>` : ''}
                ${m.isPriceDropNewFit ? `<span class="px-2 py-0.5 rounded-full text-xs font-bold tint-error">降價新符合！</span>` : ''}
              </div>
              <span class="px-2 py-0.5 rounded-full text-xs font-semibold tint-muted">${esc(m.stage)}</span>
            </div>

            <div class="text-sm leading-snug">
              <button data-act="jump-entity" data-type="demand" data-id="${m.demand.id}" class="font-bold hover:text-[var(--primary)]">${m.demand.code ? `<span class="text-xs font-mono text-[var(--primary)] mr-1">${esc(m.demand.code)}</span>` : ''}${esc(m.buyer?.name || '買方')}</button>
              <span class="text-[var(--muted-foreground)] text-xs">（${buyerTag}・預算 ${m.demand.budgetMax}萬・${m.demand.parkingPref}）</span>
              <span class="mx-1.5 text-[var(--muted-foreground)]">⇄</span>
              <button data-act="jump-entity" data-type="listing" data-id="${m.listing.id}" class="font-bold hover:text-[var(--primary)]">${m.listing.code ? `<span class="text-xs font-mono text-[var(--primary)] mr-1">${esc(m.listing.code)}</span>` : ''}${esc(m.house.title)}</button>
              <span class="text-[var(--muted-foreground)] text-xs">（開價 ${m.listing.priceAsk}萬・${m.house.parkingType}）</span>
            </div>

            <div class="text-xs flex flex-wrap gap-x-2.5 gap-y-1">
              ${m.reasons.map((x) => `<span class="text-[var(--success)]">✓ ${esc(x)}</span>`).join('')}
              ${m.warns.map((x) => `<span class="text-[var(--warning)]">⚠ ${esc(x)}</span>`).join('')}
            </div>

            ${offers.length ? `
              <div class="p-2 rounded-lg bg-[var(--background)] border border-[var(--card-border)] text-xs">
                最新出價：<b>${offers[offers.length - 1].offerPrice} 萬</b>（${offers[offers.length - 1].offerType}・${offers[offers.length - 1].result}）${offers[offers.length - 1].counterPrice ? `｜屋主還價 ${offers[offers.length - 1].counterPrice} 萬` : ''}
              </div>
            ` : ''}

            <div class="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--card-border)]">
              ${['已推薦', '已預約帶看', '已帶看', '有興趣', '跳過'].map((st) => `
                <button data-act="set-match-stage" data-listing="${m.listing.id}" data-demand="${m.demand.id}" data-stage="${st}" class="px-2.5 py-1 rounded-lg text-xs font-semibold ${m.stage === st ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'border border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--primary)]'}">${st}</button>
              `).join('')}
              <button data-act="open-offer-modal" data-listing="${m.listing.id}" data-demand="${m.demand.id}" class="px-2.5 py-1 rounded-lg text-xs font-bold tint-warning border border-warning-soft ml-auto">＋ 出價／斡旋</button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderSalesDemandPanel() {
  const allDemands = db.buyerDemands || [];
  const myCount = allDemands.filter((d) => !isExternalBuyerDemand(d)).length;
  const extCount = allDemands.filter((d) => isExternalBuyerDemand(d)).length;
  const filtered = allDemands.filter((d) => {
    if (ui.demandFilter === '自客') return !isExternalBuyerDemand(d);
    if (ui.demandFilter === '同業配合') return isExternalBuyerDemand(d);
    return true;
  });
  const sorted = sortByLatest(filtered, ui.demandSort);

  return `
    <div class="space-y-3">
      <!-- Unified Sticky Control Header: 3-tab Sub-bar + Filter & Sort Row -->
      <div class="page-sticky-head -mx-3 px-3 sm:-mx-5 sm:px-5 -mt-1.5 pt-1.5 pb-2.5 border-b border-[var(--card-border)] space-y-2 text-xs overflow-x-hidden">
        ${renderSalesSubBar('demand')}
        <div class="flex justify-between items-center gap-2">
          <div id="demand-filter-bar" class="pill-scroll-track items-center gap-1.5 no-scrollbar">
            <button data-act="demand-filter" data-val="全部" ${ui.demandFilter === '全部' ? 'data-active="true"' : ''} class="px-2.5 py-1 rounded-full font-semibold shrink-0 whitespace-nowrap ${ui.demandFilter === '全部' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]'}">全部 (${allDemands.length})</button>
            <button data-act="demand-filter" data-val="自客" ${ui.demandFilter === '自客' ? 'data-active="true"' : ''} class="px-2.5 py-1 rounded-full font-semibold shrink-0 whitespace-nowrap ${ui.demandFilter === '自客' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]'}">我的客需 (${myCount})</button>
            <button data-act="demand-filter" data-val="同業配合" ${ui.demandFilter === '同業配合' ? 'data-active="true"' : ''} class="px-2.5 py-1 rounded-full font-semibold shrink-0 whitespace-nowrap ${ui.demandFilter === '同業配合' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]'}">同業配合 (${extCount})</button>
          </div>
          <button type="button" data-act="toggle-demand-sort" class="px-2.5 py-1 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)] shrink-0 whitespace-nowrap" title="切換最新／最舊排序">${ui.demandSort === 'asc' ? '↑ 最舊' : '↓ 最新'}</button>
        </div>
      </div>

      ${sorted.length === 0 ? `
        <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-6 text-center text-sm text-[var(--muted-foreground)]">目前尚無符合條件的客需資料。</div>
      ` : `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${sorted.map((d) => {
            const buyer = getContact(d.buyerContactId);
            const isExt = isExternalBuyerDemand(d);
            const urg = d.urgency || '中';
            const updatedDate = String(d.updatedAt || d.createdAt || '').slice(0, 10);
            const dists = (d.prefDistricts || []).join('、') || '不限';
            const types = (d.prefTypes || []).join('、') || '不限';
            const advBits = [];
            if (d.roadKeywords) advBits.push(`路段：${d.roadKeywords}`);
            if (toNullableNumber(d.roomsMin) !== null || toNullableNumber(d.roomsMax) !== null) advBits.push(`${d.roomsMin ?? '不限'}–${d.roomsMax ?? '不限'}房`);
            if (toNullableNumber(d.sizeMin) !== null || toNullableNumber(d.sizeMax) !== null) advBits.push(`權狀 ${d.sizeMin ?? '不限'}–${d.sizeMax ?? '不限'}坪`);
            if (toNullableNumber(d.maxAge) !== null) advBits.push(`屋齡 ≤${d.maxAge}年`);
            if (Array.isArray(d.floorAvoid) && d.floorAvoid.length) advBits.push(`排除：${d.floorAvoid.join('/')}`);
            if (toNullableNumber(d.downPayment) !== null) advBits.push(`自備 ${d.downPayment}萬`);
            const noteText = [d.mustHave, d.dealBreaker ? `抗性：${d.dealBreaker}` : ''].filter(Boolean).join('｜');
            return `
              <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5 space-y-2 card-hover">
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0 flex flex-wrap items-center gap-1.5">
                    ${d.code ? `<span class="px-1.5 py-0.5 rounded font-mono text-[11px] font-bold tint-primary shrink-0">${esc(d.code)}</span>` : ''}
                    <button type="button" data-act="jump-entity" data-type="demand" data-id="${d.id}" class="font-bold text-sm text-[var(--foreground)] hover:text-[var(--primary)] truncate">${esc(buyer?.name || '未指派買方')}</button>
                    <span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${isExt ? 'tint-warning' : 'tint-success'} shrink-0">${isExt ? '同業配合' : '自客'}</span>
                    <span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${URGENCY_CLS[urg] || 'tint-muted'} shrink-0">急迫：${esc(urg)}</span>
                    <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold tint-muted shrink-0">${esc(d.status || '正常看屋')}</span>
                  </div>
                  ${updatedDate ? `<span class="text-[11px] text-[var(--muted-foreground)] shrink-0 tabular-nums">${esc(updatedDate)}</span>` : ''}
                </div>

                <div class="text-xs text-[var(--foreground)] flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span>預算上限 <b class="text-[var(--primary)]">${d.budgetMax || 0} 萬</b></span>
                  <span>📍 ${esc(dists)}</span>
                  <span>🏠 ${esc(types)}</span>
                  ${d.parkingPref && d.parkingPref !== '不限' ? `<span>🚗 ${esc(d.parkingPref)}</span>` : ''}
                </div>

                ${advBits.length ? `<div class="text-[11px] text-[var(--primary)] flex flex-wrap gap-x-2 gap-y-0.5">${advBits.map((b) => `<span>• ${esc(b)}</span>`).join('')}</div>` : ''}
                ${noteText ? `<div class="text-xs text-[var(--muted-foreground)] leading-relaxed break-words">📝 ${esc(noteText)}</div>` : ''}

                <div class="flex items-center justify-between gap-2 pt-2 border-t border-[var(--card-border)] text-xs">
                  <button type="button" data-act="jump-entity" data-type="demand" data-id="${d.id}" class="px-2.5 py-1 rounded-lg font-semibold tint-primary hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)]">✎ 編輯需求</button>
                  ${buyer ? `<button type="button" data-act="jump-entity" data-type="contact" data-id="${buyer.id}" class="px-2.5 py-1 rounded-lg font-semibold text-[var(--primary)] hover:underline">前往聯絡人 →</button>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    </div>
  `;
}

function renderListingPanel() {
  const advFilterCount = (ui.listingTypeFilter !== '全部' ? 1 : 0) + (ui.listingParkFilter !== '全部' ? 1 : 0);
  const matchesBase = (l) => {
    if (ui.listingStFilter !== '全部' && l.status !== ui.listingStFilter) return false;
    const h = getHouse(l.houseId);
    if (ui.listingTypeFilter !== '全部' && (h?.buildingType || '') !== ui.listingTypeFilter) return false;
    if (!matchesParkingFilter(h?.parkingType, ui.listingParkFilter)) return false;
    const fullAddr = `${h?.city || ''}${h?.district || ''}${h?.addressRaw || ''}`;
    return matchMultiKeywords([
      l.code,
      l.title,
      h?.code,
      h?.tempCode,
      h?.title,
      h?.city,
      h?.district,
      h?.addressRaw,
      fullAddr,
      h?.buildingRegNo,
      h?.buildingType,
      h?.parkingType,
      h?.parkingNote,
      l.contractType,
      l.externalRef,
      l.source,
      l.viewingRule,
      l.internalNote,
    ], ui.searchSales);
  };
  const baseMatches = db.listings.filter(matchesBase);
  const srcCounts = { 全部: baseMatches.length };
  LISTING_SOURCES.forEach((s) => {
    srcCounts[s] = baseMatches.filter((l) => l.source === s).length;
  });
  const filteredRaw = ui.listingSrcFilter === '全部'
    ? baseMatches
    : baseMatches.filter((l) => l.source === ui.listingSrcFilter);
  const filtered = sortByLatest(filteredRaw, 'desc');
  const sel = getListing(ui.selectedListingId) || filtered[0] || null;
  const selHouse = sel ? getHouse(sel.houseId) : null;
  const selHouseCode = selHouse && typeof getHouseDisplayCode === 'function' ? getHouseDisplayCode(selHouse) : (selHouse?.code || '');
  const selDisplayTitle = sel
    ? (typeof getListingDisplayTitle === 'function' ? getListingDisplayTitle(sel, selHouse) : (selHouse?.title || getHouseDisplayTitle(selHouse)))
    : '';
  const siblingListings = selHouse
    ? db.listings
        .filter((l) => l.houseId === selHouse.id && !['已成交', '撤案下架', '已下架'].includes(l.status))
        .sort((a, b) => (Number(a.priceAsk || 0) || Infinity) - (Number(b.priceAsk || 0) || Infinity))
    : [];
  const siblingMinPrice = siblingListings.length
    ? Math.min(...siblingListings.map((l) => Number(l.priceAsk || 0)).filter((p) => p > 0))
    : 0;
  const selComm = selHouse?.communityId ? getComm(selHouse.communityId) : null;
  const selLinkedDev = selHouse ? db.devCases.find((d) => d.houseId === selHouse.id) : null;
  const phList = sel ? db.priceHistory.filter((p) => p.listingId === sel.id).sort((a, b) => b.changedAt.localeCompare(a.changedAt)) : [];
  const srcAgent = sel?.sourceRefId ? getContact(sel.sourceRefId) : null;
  const selSyncProt = sel ? isListingSyncProtected(sel) : { protected: false, reasons: [] };
  const listingMatches = sel
    ? db.matches.filter((m) => m.listingId === sel.id && m.stage !== '跳過')
    : [];
  const selOwners = (selHouse?.owners || []).map((o) => ({ o, c: getContact(o.contactId) })).filter((x) => x.c);
  const SOURCE_LABELS = { '個人': '個人案', '公司': '公司案', '配案': '配案' };

  return `
    <div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
      <div class="md:col-span-5 lg:col-span-4 md:sticky md:top-[68px] md:h-[calc(100vh-5.25rem)] md:flex md:flex-col ${ui.mobileDetailOpen ? 'hidden md:flex' : 'flex flex-col'}">
        <div class="list-sticky-head shrink-0 -mx-3 px-3 sm:-mx-5 sm:px-5 md:mx-0 md:px-0 -mt-1.5 md:mt-0 pt-1.5 md:pt-0 pb-2 space-y-2 border-b border-[var(--card-border)]">
          ${renderSalesSubBar('listing')}
          <div class="flex items-center gap-1.5">
            <input id="search-sales" type="search" value="${esc(ui.searchSales)}" placeholder="編號 / 關鍵字（空白且 +或 -排除）" class="flex-1 min-w-0 bg-[var(--card)]" />
            <button type="button" data-act="toggle-listing-filter" class="px-2.5 py-2 rounded-lg text-xs font-bold shrink-0 whitespace-nowrap border ${advFilterCount > 0 || ui.listingFilterOpen ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]' : 'bg-[var(--card)] border-[var(--border)] text-[var(--foreground)] hover:border-[var(--primary)]'}">篩選${advFilterCount > 0 ? ` (${advFilterCount})` : ''}</button>
          </div>
          ${ui.listingFilterOpen ? `
            <div class="p-2.5 rounded-xl bg-[var(--card)] border border-primary-soft space-y-2 text-xs">
              <div class="grid grid-cols-2 gap-2">
                <label class="space-y-1 block">
                  <span class="text-[var(--muted-foreground)] font-semibold">建築類型</span>
                  <select id="sel-list-type-filter">
                    <option value="全部" ${ui.listingTypeFilter === '全部' ? 'selected' : ''}>全部</option>
                    ${BUILDING_TYPES.map((t) => `<option value="${esc(t)}" ${ui.listingTypeFilter === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
                  </select>
                </label>
                <label class="space-y-1 block">
                  <span class="text-[var(--muted-foreground)] font-semibold">車位條件</span>
                  <select id="sel-list-park-filter">
                    ${PARKING_FILTER_OPTIONS.map((p) => `<option value="${esc(p)}" ${ui.listingParkFilter === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
                  </select>
                </label>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-[11px] text-[var(--muted-foreground)]">符合條件：${filtered.length} 筆</span>
                <button type="button" data-act="clear-listing-filter" class="text-xs font-semibold text-[var(--primary)] hover:underline">清除篩選</button>
              </div>
            </div>
          ` : ''}
          <div id="listing-src-filter-bar" class="flex gap-1.5 overflow-x-auto no-scrollbar">
            ${['全部', ...LISTING_SOURCES].map((s) => `<button data-act="list-src" data-val="${s}" ${ui.listingSrcFilter === s ? 'data-active="true"' : ''} class="px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 whitespace-nowrap ${ui.listingSrcFilter === s ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]'}">${s} (${srcCounts[s] ?? 0})</button>`).join('')}
          </div>
          <div id="listing-st-filter-bar" class="flex gap-1.5 overflow-x-auto no-scrollbar">
            ${['全部', ...LISTING_STATUSES].map((s) => `<button data-act="list-st" data-val="${s}" ${ui.listingStFilter === s ? 'data-active="true"' : ''} class="px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 whitespace-nowrap ${ui.listingStFilter === s ? 'bg-[var(--foreground)] text-[var(--background)]' : 'bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]'}">${s}</button>`).join('')}
          </div>
        </div>
        <div data-scroll-box="list" class="flex-1 min-h-0 md:overflow-y-auto md:pr-1 pt-2 space-y-2">
          ${filtered.map((l) => {
            const h = getHouse(l.houseId);
            const active = sel?.id === l.id;
            const cardTitle = typeof getListingDisplayTitle === 'function' ? getListingDisplayTitle(l, h) : (h?.title || l.houseId);
            return `
              <button data-act="sel-listing" data-id="${l.id}" class="w-full text-left bg-[var(--card)] border rounded-xl p-3 space-y-1 transition ${active ? 'border-[var(--primary)] ring-1 ring-[var(--primary)]' : 'border-[var(--border)] card-hover'}">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-1.5 min-w-0">
                    ${l.code ? `<span class="px-1.5 py-0.5 rounded font-mono text-[11px] font-bold tint-primary shrink-0">${esc(l.code)}</span>` : ''}
                    <span class="px-2 py-0.5 rounded-full text-xs font-semibold ${SRC_CLS[l.source]}">${l.source}</span>
                  </div>
                  <span class="px-2 py-0.5 rounded-full text-xs font-semibold ${LISTING_ST_CLS[l.status]} shrink-0">${l.status}</span>
                </div>
                <div class="font-bold text-sm truncate">${esc(cardTitle)}</div>
                <div class="text-xs text-[var(--muted-foreground)] flex flex-wrap gap-x-2">
                  <span class="font-bold text-[var(--foreground)]">${l.priceAsk} 萬</span>
                  <span>${calcUnitPrice(l.priceAsk, h?.pingTotal)}</span>
                  <span>${h?.parkingType || '無'}車位</span>
                  ${hasCoexistenceConflict(l.houseId) ? `<span class="text-[var(--warning)] font-bold">⚠ 並存開發</span>` : ''}
                </div>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <div data-scroll-box="detail" class="md:col-span-7 lg:col-span-8 md:sticky md:top-[68px] md:max-h-[calc(100vh-5.25rem)] md:overflow-y-auto md:pr-1 ${ui.mobileDetailOpen ? 'block' : 'hidden md:block'}">
        ${!sel ? `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-8 text-center text-sm text-[var(--muted-foreground)]">請選取一筆庫存房源</div>` : `
          <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <button data-act="mobile-back" class="md:hidden text-xs font-semibold text-[var(--primary)]">← 返回</button>
              <div class="flex flex-wrap gap-1.5 ml-auto">
                <button data-act="open-share-preview" data-id="${sel.id}" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)] hover:border-[var(--primary)]">配案分享預覽</button>
                <button data-act="open-price-change" data-id="${sel.id}" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold tint-primary">調價紀錄</button>
                <button data-act="open-del-entity" data-type="listing" data-id="${sel.id}" class="px-2.5 py-1.5 text-xs font-semibold btn-danger-outline">刪除</button>
              </div>
            </div>

            ${renderConflictBanner(sel.houseId)}

            <!-- 01｜資料 -->
            <section class="space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="px-2 py-0.5 rounded-md text-[11px] font-bold tint-primary">01｜資料</span>
                  ${sel.code ? `<span class="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold bg-[var(--foreground)] text-[var(--background)]">${esc(sel.code)}</span>` : ''}
                  <span class="px-2 py-0.5 rounded-full text-xs font-bold ${SRC_CLS[sel.source]}">${SOURCE_LABELS[sel.source] || sel.source}</span>
                  <span class="px-2 py-0.5 rounded-full text-xs font-semibold ${LISTING_ST_CLS[sel.status]}">${sel.status}</span>
                </div>
                ${formatEntityTimestamps(sel) ? `<span class="text-[11px] text-[var(--muted-foreground)] tabular-nums">${esc(formatEntityTimestamps(sel))}</span>` : ''}
              </div>

              ${siblingListings.length >= 2 ? `
                <div class="p-2.5 rounded-xl tint-warning border border-warning-soft text-xs space-y-1.5">
                  <div class="font-bold text-[var(--warning)]">⚠ 同屋重複接案（共 ${siblingListings.length} 筆在售${siblingMinPrice > 0 && isFinite(siblingMinPrice) ? `・最低開價 ${siblingMinPrice} 萬` : ''}）</div>
                  <div class="flex flex-wrap gap-1.5">
                    ${siblingListings.map((sib) => {
                      const isCur = sib.id === sel.id;
                      const sibTitle = typeof getListingDisplayTitle === 'function' ? getListingDisplayTitle(sib, selHouse) : (sib.title || sib.code || sib.id);
                      return isCur
                        ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--foreground)] text-[var(--background)] font-bold text-[11px]">${sib.code ? `@${esc(sib.code)} ` : ''}${sib.priceAsk || 0}萬（目前）</span>`
                        : `<button type="button" data-act="jump-entity" data-type="listing" data-id="${sib.id}" title="${esc(sibTitle)}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--card)] border border-warning-soft text-[var(--foreground)] font-semibold hover:border-[var(--primary)] hover:text-[var(--primary)] text-[11px]">${sib.code ? `@${esc(sib.code)} ` : ''}${esc(sibTitle)} · ${sib.priceAsk || 0}萬 →</button>`;
                    }).join('')}
                  </div>
                </div>
              ` : ''}

              <!-- 物件主檔摘要（唯讀預帶） -->
              <div class="p-3 rounded-xl bg-[var(--primary-light)]/45 border border-primary-soft flex flex-wrap items-center justify-between gap-2">
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span class="text-[11px] font-bold text-[var(--primary)]">🏠 物件主檔摘要</span>
                    ${selHouseCode ? `<span class="px-1.5 py-0.5 rounded font-mono text-[11px] font-bold bg-[var(--card)] border border-primary-soft text-[var(--primary)]">${esc(selHouseCode)}</span>` : ''}
                  </div>
                  <div class="text-base font-bold text-[var(--foreground)] mt-0.5">${esc(selDisplayTitle)}</div>
                  <div class="text-xs text-[var(--muted-foreground)] mt-0.5">
                    ${esc(selHouse?.city || '台北市')}${esc(selHouse?.district || '')} ${esc(selHouse?.addressRaw || '')} · ${esc(selHouse?.buildingType || '')} · 權狀 ${selHouse?.pingTotal || 0} 坪（主建 ${selHouse?.pingMain || 0} 坪）${toNullableNumber(selHouse?.rooms) !== null ? ` · ${selHouse.rooms}房` : ''}${toNullableNumber(selHouse?.floor) !== null ? ` · ${selHouse.floor}F${toNullableNumber(selHouse?.floorTotal) !== null ? `/${selHouse.floorTotal}F` : ''}` : ''}${selHouse?.hasElevator ? ` · ${selHouse.hasElevator === '有' ? '有電梯' : '無電梯'}` : ''}${calcHouseAge(selHouse?.builtDate) !== null ? ` · 屋齡約 ${calcHouseAge(selHouse.builtDate)} 年` : ''} · ${selHouse?.parkingType || '無'}車位
                  </div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  ${selLinkedDev ? `<button type="button" data-act="jump-entity" data-type="devCase" data-id="${selLinkedDev.id}" class="px-2.5 py-1.5 rounded-lg text-xs font-bold btn-primary whitespace-nowrap">開發單 →</button>` : ''}
                  <button type="button" data-act="jump-entity" data-type="house" data-id="${sel.houseId}" data-mode="modal" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--card)] border border-primary-soft text-[var(--primary)] hover:bg-[var(--primary-light)] whitespace-nowrap">檢視／編輯物件</button>
                </div>
              </div>

              <!-- 案件來源單選標籤 -->
              <div class="flex flex-wrap items-center gap-2 text-xs">
                <span class="text-[var(--muted-foreground)] font-semibold">案件來源：</span>
                <div class="inline-flex rounded-xl bg-[var(--background)] border border-[var(--border)] p-0.5 gap-1">
                  ${LISTING_SOURCES.map((src) => `
                    <button type="button" data-act="set-listing-source" data-id="${sel.id}" data-val="${src}" class="px-3 py-1 rounded-lg text-xs font-bold transition ${sel.source === src ? 'bg-[var(--primary)] text-[var(--primary-foreground)] shadow-sm' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'}">${SOURCE_LABELS[src]}</button>
                  `).join('')}
                </div>
              </div>

              <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                  <span>銷售狀態</span>
                  <select data-bind="listings:${sel.id}:status">${LISTING_STATUSES.map((s) => `<option value="${s}" ${sel.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
                </label>
                <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                  <span>委託類型</span>
                  <select data-bind="listings:${sel.id}:contractType">${CONTRACT_TYPES.map((s) => `<option value="${s}" ${sel.contractType === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
                </label>
                <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                  <span>委託到期日</span>
                  <input data-bind="listings:${sel.id}:contractEnd" type="date" value="${esc(sel.contractEnd || '')}" />
                </label>

                <div class="p-2.5 rounded-lg bg-[var(--background)] border border-[var(--border)] col-span-2 sm:col-span-3 space-y-1.5">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div class="text-xs text-[var(--muted-foreground)]">目前開價（原始 ${sel.priceAskOriginal}萬）</div>
                      <div class="font-bold text-base">${sel.priceAsk} 萬 <span class="text-xs font-normal text-[var(--primary)]">${calcUnitPrice(sel.priceAsk, selHouse?.pingTotal)}</span></div>
                    </div>
                    <label class="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer select-none px-2.5 py-1 rounded-lg border ${sel.priceLocked ? 'border-[var(--primary)] bg-[var(--primary-light)] text-[var(--primary)]' : 'border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)]'}">
                      <input type="checkbox" data-act="toggle-listing-lock" data-id="${sel.id}" class="accent-[var(--primary)]" ${sel.priceLocked ? 'checked' : ''} />
                      <span>🔒 鎖定開價與到期日</span>
                    </label>
                  </div>
                  ${sel.source === '個人' ? `
                    <div class="text-[11px] font-semibold text-[var(--primary)] bg-[var(--primary-light)]/70 px-2.5 py-1 rounded-lg">
                      🔒 個人案已受保護，總表同步不會覆蓋開價與到期日
                    </div>
                  ` : (selSyncProt.protected ? `
                    <div class="text-[11px] font-semibold text-[var(--primary)] bg-[var(--primary-light)]/70 px-2.5 py-1 rounded-lg">
                      🔒 已受同步保護（${esc(selSyncProt.reasons.join('、'))}）
                    </div>
                  ` : '')}
                </div>

                <div class="p-2.5 rounded-lg bg-[var(--background)] border border-error-soft col-span-2 sm:col-span-3 space-y-2">
                  <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span class="font-bold text-[var(--error)]">🔒 內部參考底價（僅自己可見）</span>
                    <button data-act="toggle-bottom-price" class="underline text-[var(--error)] font-semibold">${ui.showBottomPrice ? '隱藏' : '顯示與編輯'}</button>
                  </div>
                  ${ui.showBottomPrice ? `
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                        <span>參考底價（萬）</span>
                        <input data-bind="listings:${sel.id}:priceBottom" type="number" step="any" value="${sel.priceBottom || ''}" placeholder="0 / 未填" />
                      </label>
                      <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                        <span>資訊來源</span>
                        <select data-bind="listings:${sel.id}:priceBottomSource">${BOTTOM_PRICE_SOURCES.map((s) => `<option value="${s}" ${sel.priceBottomSource === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
                      </label>
                      <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                        <span>資訊可信度</span>
                        <select data-bind="listings:${sel.id}:priceBottomConfidence">${BOTTOM_PRICE_CONFIDENCE.map((s) => `<option value="${s}" ${sel.priceBottomConfidence === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
                      </label>
                    </div>
                    <div class="text-xs text-[var(--muted-foreground)]">此區塊絕不出現在配案分享與對外簡報中。</div>
                  ` : `
                    <div class="font-bold text-base">•••• 萬 <span class="text-xs font-normal text-[var(--muted-foreground)] ml-1">來源：${esc(sel.priceBottomSource || '尚未確認')}（${esc(sel.priceBottomConfidence || '待查證')}）</span></div>
                  `}
                </div>
              </div>

              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                <span>看屋規則／鑰匙／承辦資訊</span>
                <textarea data-bind="listings:${sel.id}:viewingRule" rows="3" placeholder="例：專任鑰匙在店、提前 2 小時預約...">${esc(sel.viewingRule || '')}</textarea>
              </label>

              <div class="space-y-1">
                <div class="flex items-center justify-between gap-2 text-xs">
                  <label for="inp-listing-internal-note" class="font-semibold text-[var(--primary)]">🔒 內部備註（僅自己看・不對外分享）</label>
                  <button type="button" data-act="jump-listing-to-market" data-lid="${sel.id}" class="px-2.5 py-1 rounded-lg text-[11px] font-bold tint-primary border border-primary-soft hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] whitespace-nowrap shrink-0">📊 查市調 →</button>
                </div>
                <textarea id="inp-listing-internal-note" data-bind="listings:${sel.id}:internalNote" rows="2" placeholder="記錄同事提醒、屋況細節、議價空間...">${esc(sel.internalNote || '')}</textarea>
              </div>

              <div class="space-y-1.5">
                <div class="font-bold text-xs">調價紀錄（${phList.length}）</div>
                ${phList.length === 0 ? `<div class="text-xs text-[var(--muted-foreground)]">尚未調價，維持原始開價 ${sel.priceAskOriginal} 萬。</div>` : phList.map((p) => `
                  <div class="text-xs flex flex-wrap justify-between gap-2 bg-[var(--background)] px-2.5 py-1.5 rounded-lg">
                    <span><b>${p.changedAt}</b>：${p.oldPrice} 萬 → <b class="${p.newPrice < p.oldPrice ? 'text-[var(--success)]' : 'text-[var(--warning)]'}">${p.newPrice} 萬</b></span>
                    <span class="text-[var(--muted-foreground)]">${esc(p.reason)}</span>
                  </div>
                `).join('')}
              </div>
            </section>

            <!-- 02｜關聯（預設縮列・固定原始序號：1. 社區單位 / 3. 產權屋主 / 4. 相關人脈） -->
            <details class="pt-4 border-t border-[var(--card-border)] group text-xs">
              <summary class="flex items-center justify-between gap-2 cursor-pointer select-none list-none py-1">
                <div class="flex flex-wrap items-center gap-2 min-w-0">
                  <span class="px-2 py-0.5 rounded-md text-[11px] font-bold tint-primary shrink-0">02｜關聯</span>
                  <span class="text-[var(--muted-foreground)] truncate">單位 ${selComm ? 1 : 0} · 屋主 ${selOwners.length} · 窗口 ${(srcAgent || sel.source === '個人') ? 1 : 0} · 買方 ${listingMatches.length}</span>
                </div>
                <span class="text-[11px] text-[var(--muted-foreground)] shrink-0 group-open:rotate-180 transition-transform">▾</span>
              </summary>
              <div class="mt-3 space-y-3">
                <!-- 1. 社區單位 -->
                <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="font-bold text-[var(--foreground)]">1. 社區單位</div>
                    ${selComm ? `
                      <div class="text-[var(--muted-foreground)] mt-0.5">${selComm.code ? `<span class="font-mono text-[var(--primary)] font-bold mr-1">${esc(selComm.code)}</span>` : ''}${esc(selComm.title)}${selComm.entityType ? `（${esc(selComm.entityType)}）` : ''}${selComm.district ? ` · ${esc(selComm.district)}` : ''}</div>
                    ` : `<div class="text-[var(--muted-foreground)] mt-0.5">尚未設定所屬單位，可於物件主檔指定。</div>`}
                  </div>
                  ${selComm ? `<button type="button" data-act="jump-entity" data-type="community" data-id="${selComm.id}" class="px-2.5 py-1 rounded-lg font-semibold tint-primary hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] shrink-0">前往單位頁 →</button>` : ''}
                </div>

                <!-- 3. 產權屋主 -->
                <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-bold text-[var(--foreground)]">3. 產權屋主（${selOwners.length}）</span>
                    ${selHouse ? `<button type="button" data-act="open-add-owner" data-house="${selHouse.id}" class="text-[var(--primary)] font-semibold hover:underline">＋ 新增屋主</button>` : ''}
                  </div>
                  ${selOwners.length === 0 ? `<div class="text-[var(--muted-foreground)]">尚未連結產權屋主。</div>` : `
                    <div class="space-y-1.5">
                      ${selOwners.map(({ o, c }) => `
                        <div class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--card-border)]">
                          <button type="button" data-act="jump-entity" data-type="contact" data-id="${c.id}" class="font-semibold text-[var(--primary)] hover:underline truncate">${c.code ? `<span class="font-mono mr-1">${esc(c.code)}</span>` : ''}${esc(c.name)}${o.relation ? `（${esc(o.relation)}）` : ''}</button>
                          <span class="text-[11px] text-[var(--muted-foreground)] shrink-0">${esc(o.share || '')}</span>
                        </div>
                      `).join('')}
                    </div>
                  `}
                </div>

                <!-- 4. 相關人脈（承辦窗口 ＋ 買方對象） -->
                <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-3">
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-bold text-[var(--foreground)]">4. 相關人脈（承辦窗口／買方對象）</span>
                    <button type="button" data-act="go-sales-match" class="text-[var(--primary)] font-semibold hover:underline">查看配對 →</button>
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div class="p-2.5 rounded-lg bg-[var(--card)] border border-[var(--card-border)] space-y-1.5">
                      <div class="font-semibold text-[var(--foreground)]">🤝 承辦窗口</div>
                      ${sel.source === '個人' ? `
                        <div class="text-[var(--muted-foreground)]">目前為個人案，預設承辦人為本人。</div>
                      ` : `
                        <select data-bind="listings:${sel.id}:sourceRefId">
                          <option value="">（尚未指定窗口）</option>
                          ${db.contacts.map((c) => `<option value="${c.id}" ${sel.sourceRefId === c.id ? 'selected' : ''}>${c.code ? `[${c.code}] ` : ''}${esc(c.name)}</option>`).join('')}
                        </select>
                        ${srcAgent ? `<button type="button" data-act="jump-entity" data-type="contact" data-id="${srcAgent.id}" class="inline-flex items-center gap-1 text-[var(--primary)] font-semibold hover:underline">👤 查看 ${srcAgent.code ? `${esc(srcAgent.code)} ` : ''}${esc(srcAgent.name)} →</button>` : ''}
                      `}
                    </div>
                    <div class="p-2.5 rounded-lg bg-[var(--card)] border border-[var(--card-border)] space-y-1.5">
                      <div class="font-semibold text-[var(--foreground)]">🎯 買方對象（${listingMatches.length}）</div>
                      ${listingMatches.length === 0 ? `<div class="text-[var(--muted-foreground)]">尚無已追蹤的買方對象（帶看進度統一記錄於 03｜歷史）。</div>` : `
                        <div class="space-y-1">
                          ${listingMatches.slice(0, 5).map((m) => {
                            const dm = getDemand(m.demandId);
                            const bc = dm ? getContact(dm.buyerContactId) : null;
                            return `<div class="flex items-center justify-between gap-2 px-2 py-1 rounded bg-[var(--background)]">
                              ${bc ? `<button type="button" data-act="jump-entity" data-type="contact" data-id="${bc.id}" class="font-semibold text-[var(--primary)] hover:underline truncate">${bc.code ? `<span class="font-mono mr-1">${esc(bc.code)}</span>` : ''}${esc(bc.name)}${dm?.code ? ` (${esc(dm.code)})` : ''}</button>` : `<span class="truncate">買方</span>`}
                              <span class="px-1.5 py-0.5 rounded tint-primary text-[11px] font-semibold shrink-0">${esc(m.stage)}</span>
                            </div>`;
                          }).join('')}
                        </div>
                      `}
                    </div>
                  </div>
                </div>
              </div>
            </details>

            <!-- 03｜歷史 -->
            ${renderActivityTimeline('listing', sel.id, sel.houseId)}

            <!-- 04｜未來擴充模塊 -->
            ${renderFutureModuleStub()}
          </div>
        `}
      </div>
    </div>
  `;
}

function renderDemandPanel() {
  const sel = getDemand(ui.selectedDemandId) || db.buyerDemands[0] || null;
  const buyer = sel ? getContact(sel.buyerContactId) : null;
  return `
    <div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
      <div class="md:col-span-5 lg:col-span-4 md:sticky md:top-20 md:max-h-[calc(100vh-6.5rem)] md:overflow-y-auto md:pr-1 space-y-2 ${ui.mobileDetailOpen ? 'hidden md:block' : 'block'}">
        ${db.buyerDemands.map((d) => {
          const c = getContact(d.buyerContactId);
          const active = sel?.id === d.id;
          return `
            <button data-act="sel-demand" data-id="${d.id}" class="w-full text-left bg-[var(--card)] border rounded-xl p-3 space-y-1 transition ${active ? 'border-[var(--primary)] ring-1 ring-[var(--primary)]' : 'border-[var(--border)] card-hover'}">
              <div class="flex items-center justify-between gap-2">
                <span class="px-2 py-0.5 rounded-full text-xs font-semibold ${SRC_CLS[d.source]}">${d.source}</span>
                <span class="px-2 py-0.5 rounded-full text-xs font-semibold tint-muted">${d.status}</span>
              </div>
              <div class="font-bold text-sm">${esc(c?.name || d.buyerContactId)}</div>
              <div class="text-xs text-[var(--muted-foreground)]">預算 ${d.budgetMax}萬（+${d.budgetFlexPct}%）· ${esc(d.prefDistricts.join('/'))} · ${d.parkingPref}</div>
            </button>
          `;
        }).join('')}
      </div>

      <div class="md:col-span-7 lg:col-span-8 md:sticky md:top-20 md:max-h-[calc(100vh-6.5rem)] md:overflow-y-auto md:pr-1 ${ui.mobileDetailOpen ? 'block' : 'hidden md:block'}">
        ${!sel ? `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-8 text-center text-sm text-[var(--muted-foreground)]">請選取或新增一筆買方需求</div>` : `
          <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-4">
            <div class="flex items-center justify-between gap-2">
              <button data-act="mobile-back" class="md:hidden text-xs font-semibold text-[var(--primary)]">← 返回</button>
              <div class="flex flex-wrap gap-1.5 ml-auto">
                <button data-act="jump-entity" data-type="contact" data-id="${sel.buyerContactId}" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)]">查看買方 Contact →</button>
                <button data-act="quick-log" data-type="demand" data-id="${sel.id}" class="px-3 py-1.5 rounded-lg text-xs font-bold btn-primary">＋ 互動</button>
                <button data-act="open-del-entity" data-type="demand" data-id="${sel.id}" class="px-2.5 py-1.5 text-xs font-semibold btn-danger-outline">刪除</button>
              </div>
            </div>
            <div>
              <div class="text-lg font-bold">${esc(buyer?.name || '')} 的購屋需求</div>
              <div class="text-xs text-[var(--muted-foreground)]">需求單與 Contact 分離：成交或失效後封存需求，人脈永久留在「4. 關係」。</div>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                <span>需求狀態</span>
                <select data-bind="buyerDemands:${sel.id}:status">${DEMAND_STATUSES.map((s) => `<option value="${s}" ${sel.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
              </label>
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                <span>客源來源</span>
                <select data-bind="buyerDemands:${sel.id}:source">${DEMAND_SOURCES.map((s) => `<option value="${s}" ${sel.source === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
              </label>
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                <span>車位需求</span>
                <select data-bind="buyerDemands:${sel.id}:parkingPref">${PARKING_PREFS.map((s) => `<option value="${s}" ${sel.parkingPref === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
              </label>
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                <span>預算上限（萬）</span>
                <input data-bind="buyerDemands:${sel.id}:budgetMax" type="number" step="any" value="${sel.budgetMax}" />
              </label>
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                <span>彈性 %</span>
                <input data-bind="buyerDemands:${sel.id}:budgetFlexPct" type="number" value="${sel.budgetFlexPct}" />
              </label>
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                <span>最低實坪（坪）</span>
                <input data-bind="buyerDemands:${sel.id}:minPingMain" type="number" step="any" value="${sel.minPingMain}" />
              </label>
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                <span>格局</span>
                <input data-bind="buyerDemands:${sel.id}:layout" type="text" value="${esc(sel.layout)}" />
              </label>
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                <span>購屋目的</span>
                <select data-bind="buyerDemands:${sel.id}:purpose">${PURPOSES.map((s) => `<option value="${s}" ${sel.purpose === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
              </label>
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                <span>必備條件</span>
                <input data-bind="buyerDemands:${sel.id}:mustHave" type="text" value="${esc(sel.mustHave)}" />
              </label>
            </div>
            <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
              <span>明確抗性</span>
              <input data-bind="buyerDemands:${sel.id}:dealBreaker" type="text" value="${esc(sel.dealBreaker)}" />
            </label>
            ${renderActivityTimeline('demand', sel.id, '')}
          </div>
        `}
      </div>
    </div>
  `;
}

// =========================================================================
// 9. Render: 3. 開發 (DevCase / House / Community)
// =========================================================================
function isPersonalOrDevHouse(h) {
  if (!h) return false;
  if (db.devCases.some((d) => d.houseId === h.id)) return true;
  const hListings = db.listings.filter((l) => l.houseId === h.id);
  if (hListings.length === 0) return true;
  return hListings.some((l) => l.source === '個人');
}

function isActiveManagedCommunity(c) {
  if (!c) return false;
  return c.status !== '一般社區' || (Array.isArray(c.contactIds) && c.contactIds.length > 0);
}

function getHouseDisplayTitle(h) {
  if (!h) return '未關聯房屋';
  const t = String(h.title || '').trim();
  if (t) return t;
  const addrLabel = [String(h.district || '').trim(), String(h.addressRaw || '').trim()].filter(Boolean).join(' ');
  return addrLabel || getHouseAssetTag(h).code;
}

function normalizeExternalUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^javascript:/i.test(s)) return '';
  if (/^https?:\/\//i.test(s)) return s;
  return `https://${s}`;
}

const DEV_ST_CLS = {
  'A案・重點開發': 'tint-error',
  'B・持續追蹤': 'tint-warning',
  'C・初接觸': 'tint-primary',
  'D・庫存': 'tint-muted',
  '已簽回': 'tint-success',
  '已放棄／暫緩': 'tint-muted',
};

const MARKET_ENGINE_BASE_URL = 'https://ekls9521436.github.io/cclin-market-engine/';
const MARKET_SUMMARY_URL = `${MARKET_ENGINE_BASE_URL}data/market-summary.json`;
const MARKET_ZHONGSHAN_TOPOLOGY_URL = `${MARKET_ENGINE_BASE_URL}data/topology/zhongshan-b01.json`;
const MARKET_BUILDING_TYPES = ['電梯大樓', '華廈', '公寓', '透天厝', '套房', '其他'];
// V1.1.0 特殊交易分級：失真交易必排除；台北常見「增建／裝潢」於純淨樣本不足時降權補位並明確標註
const MARKET_HARD_SPECIAL_TAGS = new Set(['親友關係', '法拍', '瑕疵', '急售', '毛胚', '合建', '其他特殊']);
const MARKET_SOFT_SPECIAL_TAGS = new Set(['增建', '裝潢']);

const MARKET_TAIPEI_DISTRICTS = [
  '中正區', '大同區', '中山區', '松山區', '大安區', '萬華區',
  '信義區', '士林區', '北投區', '內湖區', '南港區', '文山區',
];

const MARKET_NTPC_DISTRICTS = [
  '板橋區', '三重區', '中和區', '永和區', '新莊區', '新店區',
  '土城區', '蘆洲區', '樹林區', '汐止區', '鶯歌區', '三峽區',
  '淡水區', '瑞芳區', '五股區', '泰山區', '林口區', '深坑區',
  '石碇區', '坪林區', '三芝區', '石門區', '八里區', '平溪區',
  '雙溪區', '貢寮區', '金山區', '萬里區', '烏來區',
];

const MARKET_TAIWAN_CITIES = [
  '台北市', '新北市', '基隆市', '桃園市', '新竹市', '新竹縣',
  '苗栗縣', '台中市', '彰化縣', '南投縣', '雲林縣', '嘉義市',
  '嘉義縣', '台南市', '高雄市', '屏東縣', '宜蘭縣', '花蓮縣',
  '台東縣', '澎湖縣', '金門縣', '連江縣',
];

const MARKET_TAIPEI_SET = new Set(MARKET_TAIPEI_DISTRICTS);
const MARKET_NTPC_SET = new Set(MARKET_NTPC_DISTRICTS);

function normalizeTaiwanCity(raw) {
  return String(raw || '').trim().replace(/臺/g, '台');
}

function inferCityFromDistrict(distName) {
  const d = String(distName || '').trim();
  if (!d) return '';
  if (MARKET_TAIPEI_SET.has(d)) return '台北市';
  if (MARKET_NTPC_SET.has(d)) return '新北市';
  return '';
}

function createDefaultMarketSandboxInputs(defaultDistrict = '台北全區') {
  return {
    prop: {
      district: defaultDistrict,
      road: '',
      price: '',
      rooms: '',
      size: '',
      age: '',
      buildingType: '電梯大樓',
    },
  };
}

// 唯讀獨立沙盒狀態（僅存於記憶體，不寫入 db / localStorage，不影響任何既有模組）
const marketSandbox = {
  status: 'idle', // 'idle' | 'loading' | 'ready' | 'error'
  error: '',
  data: null,
  compsCache: {}, // V1.1.0 按行政區按需載入之精簡可比成交檔快取：{ [distKey]: { status, data } }
  topologyCache: { status: 'idle', data: null }, // V1.1.0 中山區 B01 拓撲底圖快取（Z1–Z4、42 里）
  parkingAdjust: { enabled: false, priceWan: '', ping: '' }, // 唯讀車位拆算試算（不寫回 db）
  valuationExpanded: false, // 參考價格與推薦預設縮列，點開才顯示
  chartsExpanded: false, // 詳細圖表（建物／坪數／總價帶占比）預設縮列，點開才顯示
  scope: 'taipei', // 'taipei' | 'ntpc' | 'national'（頁籤順序：台北｜新北｜全國）
  selectedTaipeiDist: '台北全區', // '台北全區' | 台北 12 區
  selectedNtpcDist: '新北全區', // '新北全區' | 新北 29 區
  selectedCity: '全台',         // '全台' | 台灣 22 縣市
  calcTab: 'prop', // 'prop' | 'analysis'
  selectedPropRef: '', // 'listing:<id>' | 'dev:<id>'
  propSearch: '台北',
  propSourceFilter: '全部', // '全部' | '庫存房源' | '開發物件'
  propOnlyHasMarket: false,
  propSort: 'default', // 'default' | 'score_desc' | 'score_asc'
  propListScrollTop: 0,
  ...createDefaultMarketSandboxInputs('台北全區'),
};

function getDashboardSelectedAreaName() {
  if (marketSandbox.scope === 'taipei') return marketSandbox.selectedTaipeiDist || '台北全區';
  if (marketSandbox.scope === 'ntpc') return marketSandbox.selectedNtpcDist || '新北全區';
  return marketSandbox.selectedCity || '全台';
}

function syncAnalysisDistrictFromDashboard() {
  if (!marketSandbox.prop) marketSandbox.prop = createDefaultMarketSandboxInputs(getDashboardSelectedAreaName()).prop;
  else marketSandbox.prop.district = getDashboardSelectedAreaName();
}

function normalizeMarketTypeKey(rawType) {
  const s = String(rawType || '').trim();
  if (!s) return '';
  if (s.includes('套房')) return '套房';
  if (s.includes('住宅大樓') || s.includes('電梯大樓') || s.includes('大樓')) return '電梯大樓';
  if (s.includes('華廈')) return '華廈';
  if (s.includes('公寓')) return '公寓';
  if (s.includes('透天')) return '透天厝';
  return '其他';
}

function getAvailableBuildingTypesForSummary(distData) {
  const avgMap = (distData && distData.avgUnitPrice && typeof distData.avgUnitPrice === 'object') ? distData.avgUnitPrice : {};
  const validKeys = Object.keys(avgMap).filter((k) => {
    const v = toNullableNumber(avgMap[k]);
    return v !== null && v > 0;
  });
  const ordered = MARKET_BUILDING_TYPES.filter((t) => validKeys.includes(t));
  const extra = validKeys.filter((k) => !ordered.includes(k));
  return [...ordered, ...extra];
}

function captureMarketListScroll() {
  const pl = document.getElementById('market-prop-list');
  if (pl) marketSandbox.propListScrollTop = pl.scrollTop;
}

function parseMarketDateParts(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  // 西元 YYYY-MM-DD / YYYY/MM/DD / YYYY-MM / YYYY/MM
  const m4 = s.match(/^(\d{4})[-/.](\d{1,2})(?:[-/.](\d{1,2}))?/);
  if (m4) {
    const year = Number(m4[1]);
    const month = Number(m4[2]);
    const day = m4[3] ? Number(m4[3]) : null;
    if (year >= 1990 && month >= 1 && month <= 12 && (!day || (day >= 1 && day <= 31))) {
      return { year, month, day };
    }
  }
  // 民國 YYY/MM/DD / YYY-MM-DD / YYY/MM
  const m3 = s.match(/^(\d{3})[-/.](\d{1,2})(?:[-/.](\d{1,2}))?/);
  if (m3) {
    const year = Number(m3[1]) + 1911;
    const month = Number(m3[2]);
    const day = m3[3] ? Number(m3[3]) : null;
    if (year >= 1990 && month >= 1 && month <= 12 && (!day || (day >= 1 && day <= 31))) {
      return { year, month, day };
    }
  }
  return null;
}

function formatDynamicMarketDateSpan(startRaw, endRaw) {
  const pad2 = (n) => String(n).padStart(2, '0');
  let sp = parseMarketDateParts(startRaw);
  let ep = parseMarketDateParts(endRaw);
  if (!sp || !ep) {
    const sTxt = String(startRaw || '').trim();
    const eTxt = String(endRaw || '').trim();
    if (sTxt && eTxt) return sTxt === eTxt ? sTxt : `${sTxt} ～ ${eTxt}`;
    return sTxt || eTxt;
  }

  let sDate = new Date(sp.year, sp.month - 1, sp.day || 1);
  let eDate = new Date(ep.year, ep.month - 1, ep.day || 1);
  if (sDate > eDate) {
    const tmpP = sp; sp = ep; ep = tmpP;
    const tmpD = sDate; sDate = eDate; eDate = tmpD;
  }

  const endLabel = ep.day
    ? `${ep.year}/${pad2(ep.month)}/${pad2(ep.day)}`
    : `${ep.year}/${pad2(ep.month)}`;

  // 半年門檻：以最新一筆日期往前推 6 個月為界
  const sixMonthsAgo = new Date(ep.year, ep.month - 1 - 6, ep.day || 1);
  let startYM = '';
  if (sDate <= sixMonthsAgo) {
    // 已達 6 個月以上：以最新時間往前推 6 個月的 YYYY/MM 滾動顯示
    startYM = `${sixMonthsAgo.getFullYear()}/${pad2(sixMonthsAgo.getMonth() + 1)}`;
  } else {
    // 未滿 6 個月：以最舊一筆的 YYYY/MM 顯示
    startYM = `${sp.year}/${pad2(sp.month)}`;
  }
  if (!ep.day && startYM === endLabel) return endLabel;
  return `${startYM} ～ ${endLabel}`;
}

function formatMarketDateClean(raw) {
  const pad2 = (n) => String(n).padStart(2, '0');
  const p = parseMarketDateParts(raw);
  if (!p) return String(raw || '').trim();
  return p.day ? `${p.year}/${pad2(p.month)}/${pad2(p.day)}` : `${p.year}/${pad2(p.month)}`;
}

function formatMarketRefWindowLabel(data, distData) {
  if (!data || typeof data !== 'object') return '';

  const pickActualPeriod = (obj) => {
    if (!obj || typeof obj !== 'object') return '';
    // 1) 明確的成交起迄日期物件
    const rangeObjs = [obj.tradeDateRange, obj.dataRange, obj.periodRange, typeof obj.dateRange === 'object' ? obj.dateRange : null];
    for (const ro of rangeObjs) {
      if (!ro || typeof ro !== 'object') continue;
      const s = String(ro.oldest || ro.earliest || ro.first || ro.start || ro.from || ro.min || '').trim();
      const e = String(ro.latest || ro.last || ro.end || ro.to || ro.max || '').trim();
      if (s && e) return formatDynamicMarketDateSpan(s, e);
      if (s || e) return formatMarketDateClean(s || e);
    }
    // 2) 明確的成交起迄日期成對欄位
    const pairKeys = [
      ['oldestTradeDate', 'latestTradeDate'],
      ['earliestTradeDate', 'latestTradeDate'],
      ['firstTradeDate', 'lastTradeDate'],
      ['tradeDateMin', 'tradeDateMax'],
      ['minTradeDate', 'maxTradeDate'],
      ['dataStartDate', 'dataEndDate'],
      ['startDate', 'endDate'],
      ['minDate', 'maxDate'],
      ['dateFrom', 'dateTo'],
    ];
    for (const [k1, k2] of pairKeys) {
      const s = String(obj[k1] || '').trim();
      const e = String(obj[k2] || '').trim();
      if (s && e) return formatDynamicMarketDateSpan(s, e);
      if (s || e) return formatMarketDateClean(s || e);
    }
    // 3) 明確的期間字串（若含兩個可解析日期則套用半年門檻規則）
    const strKeys = ['tradePeriod', 'dataPeriod', 'refPeriod', 'sourcePeriod', 'period', 'releasePeriod', 'batch', 'week'];
    for (const k of strKeys) {
      const v = String(obj[k] || '').trim();
      if (!v) continue;
      const tokens = v.match(/\d{3,4}[-/.]\d{1,2}(?:[-/.]\d{1,2})?/g);
      if (tokens && tokens.length >= 2) return formatDynamicMarketDateSpan(tokens[0], tokens[tokens.length - 1]);
      return v;
    }
    if (typeof obj.dateRange === 'string' && obj.dateRange.trim()) {
      const v = obj.dateRange.trim();
      const tokens = v.match(/\d{3,4}[-/.]\d{1,2}(?:[-/.]\d{1,2})?/g);
      if (tokens && tokens.length >= 2) return formatDynamicMarketDateSpan(tokens[0], tokens[tokens.length - 1]);
      return v;
    }
    // 4) 單一實際成交／資料日期欄位
    const singleKeys = ['latestTradeDate', 'lastTradeDate', 'dataDate', 'asOfDate', 'releaseDate', 'batchDate', 'snapshotDate'];
    for (const k of singleKeys) {
      const v = String(obj[k] || '').trim();
      if (v) return formatMarketDateClean(v);
    }
    return '';
  };

  // 優先採用該區域本身帶有的實際成交起迄日期，其次採用全檔頂層實際成交起迄日期
  const actual = pickActualPeriod(distData) || pickActualPeriod(data);
  if (actual) return actual;

  // 若 market-summary.json 尚未提供成交日期欄位，簡潔顯示現有資料日期（不顯示引擎版號與「彙整」字樣）
  const up = String(data.updatedAt || '').trim();
  return up ? formatMarketDateClean(up) : '';
}

function getNormalizedCitiesMap(marketData) {
  const res = {};
  if (!marketData || !marketData.cities || typeof marketData.cities !== 'object') return res;
  Object.entries(marketData.cities).forEach(([k, v]) => {
    if (!v || typeof v !== 'object') return;
    const norm = normalizeTaiwanCity(k);
    if (norm) res[norm] = v;
  });
  return res;
}

function getMarketDistrictEntry(distName, expectedCity, marketData) {
  if (!marketData || !marketData.districts) return null;
  const item = marketData.districts[distName];
  if (!item || typeof item !== 'object') return null;
  if (expectedCity) {
    const itemCity = normalizeTaiwanCity(item.city || inferCityFromDistrict(distName));
    if (itemCity && itemCity !== normalizeTaiwanCity(expectedCity)) return null;
  }
  return item;
}

function aggregateMarketSummaries(list, meta = {}) {
  const valid = (list || []).filter((x) => x && Number(x.sampleCount || 0) > 0);
  if (!valid.length) return null;
  if (valid.length === 1) {
    return {
      ...valid[0],
      ...meta,
      isFallbackAgg: true,
      aggAreaCount: 1,
    };
  }
  const totalSamples = valid.reduce((sum, x) => sum + Number(x.sampleCount || 0), 0);
  if (totalSamples <= 0) return null;

  const avgUnitPrice = {};
  const medianUnitPrice = {};
  MARKET_BUILDING_TYPES.forEach((t) => {
    let avgSum = 0;
    let avgW = 0;
    let medSum = 0;
    let medW = 0;
    valid.forEach((x) => {
      const w = Number(x.sampleCount || 0);
      const a = toNullableNumber(x.avgUnitPrice?.[t]);
      if (a !== null && a > 0) { avgSum += a * w; avgW += w; }
      const m = toNullableNumber(x.medianUnitPrice?.[t]);
      if (m !== null && m > 0) { medSum += m * w; medW += w; }
    });
    if (avgW > 0) avgUnitPrice[t] = Math.round((avgSum / avgW) * 10) / 10;
    if (medW > 0) medianUnitPrice[t] = Math.round((medSum / medW) * 10) / 10;
  });

  const mergeBars = (field, keyName) => {
    const acc = new Map();
    valid.forEach((x) => {
      const w = Number(x.sampleCount || 0);
      (x[field] || []).forEach((row) => {
        const k = row[keyName];
        if (!k) return;
        const prev = acc.get(k) || { ...row, weighted: 0 };
        prev.weighted += (Number(row.ratio) || 0) * w;
        acc.set(k, prev);
      });
    });
    if (!acc.size) return [];
    return [...acc.values()]
      .map((item) => {
        const out = { ...item, ratio: Math.round((item.weighted / totalSamples) * 10) / 10 };
        delete out.weighted;
        return out;
      })
      .sort((a, b) => (Number(b.ratio) || 0) - (Number(a.ratio) || 0));
  };

  return {
    ...meta,
    sampleCount: totalSamples,
    avgUnitPrice,
    medianUnitPrice: Object.keys(medianUnitPrice).length ? medianUnitPrice : undefined,
    popularTypes: mergeBars('popularTypes', 'name'),
    popularSizeRanges: mergeBars('popularSizeRanges', 'range'),
    popularPriceRanges: mergeBars('popularPriceRanges', 'range'),
    isFallbackAgg: true,
    aggAreaCount: valid.length,
  };
}

function resolveMarketDashboardSelection(marketData) {
  const scope = ['taipei', 'ntpc', 'national'].includes(marketSandbox.scope) ? marketSandbox.scope : 'taipei';
  const citiesMap = getNormalizedCitiesMap(marketData);
  const distMap = (marketData && marketData.districts) || {};

  const getCityDataWithFallback = (cityName) => {
    const norm = normalizeTaiwanCity(cityName);
    if (citiesMap[norm] && Number(citiesMap[norm].sampleCount || 0) > 0) {
      return citiesMap[norm];
    }
    if (norm === '台北市' || norm === '新北市') {
      const allowed = norm === '台北市' ? MARKET_TAIPEI_DISTRICTS : MARKET_NTPC_DISTRICTS;
      const matched = allowed
        .map((d) => getMarketDistrictEntry(d, norm, marketData))
        .filter(Boolean);
      if (matched.length) {
        return aggregateMarketSummaries(matched, { city: norm, label: norm });
      }
    }
    return null;
  };

  const getNationalDataWithFallback = () => {
    if (marketData?.national && Number(marketData.national.sampleCount || 0) > 0) {
      return marketData.national;
    }
    const cityVals = Object.values(citiesMap).filter((c) => Number(c.sampleCount || 0) > 0);
    if (cityVals.length) {
      return aggregateMarketSummaries(cityVals, { scope: 'national', label: '全台' });
    }
    const distVals = Object.values(distMap).filter((d) => Number(d.sampleCount || 0) > 0);
    if (distVals.length) {
      return aggregateMarketSummaries(distVals, { scope: 'national', label: '全台' });
    }
    return null;
  };

  if (scope === 'taipei') {
    const options = [
      {
        value: '台北全區',
        label: '台北全區',
        count: Number(getCityDataWithFallback('台北市')?.sampleCount || 0),
      },
      ...MARKET_TAIPEI_DISTRICTS.map((d) => ({
        value: d,
        label: d,
        count: Number(getMarketDistrictEntry(d, '台北市', marketData)?.sampleCount || 0),
      })),
    ];
    const selected = options.some((o) => o.value === marketSandbox.selectedTaipeiDist)
      ? marketSandbox.selectedTaipeiDist
      : '台北全區';
    marketSandbox.selectedTaipeiDist = selected;
    const summary = selected === '台北全區'
      ? getCityDataWithFallback('台北市')
      : getMarketDistrictEntry(selected, '台北市', marketData);
    return {
      scope,
      selected,
      title: selected === '台北全區' ? '台北市（全區彙總）' : `台北市${selected}`,
      options,
      summary,
    };
  }

  if (scope === 'ntpc') {
    const options = [
      {
        value: '新北全區',
        label: '新北全區',
        count: Number(getCityDataWithFallback('新北市')?.sampleCount || 0),
      },
      ...MARKET_NTPC_DISTRICTS.map((d) => ({
        value: d,
        label: d,
        count: Number(getMarketDistrictEntry(d, '新北市', marketData)?.sampleCount || 0),
      })),
    ];
    const selected = options.some((o) => o.value === marketSandbox.selectedNtpcDist)
      ? marketSandbox.selectedNtpcDist
      : '新北全區';
    marketSandbox.selectedNtpcDist = selected;
    const summary = selected === '新北全區'
      ? getCityDataWithFallback('新北市')
      : getMarketDistrictEntry(selected, '新北市', marketData);
    return {
      scope,
      selected,
      title: selected === '新北全區' ? '新北市（全區彙總）' : `新北市${selected}`,
      options,
      summary,
    };
  }

  // scope === 'national'（全台 ＋ 台灣 22 縣市／直轄市）
  const options = [
    {
      value: '全台',
      label: '全台（彙總）',
      count: Number(getNationalDataWithFallback()?.sampleCount || 0),
    },
    ...MARKET_TAIWAN_CITIES.map((c) => ({
      value: c,
      label: c,
      count: Number(getCityDataWithFallback(c)?.sampleCount || 0),
    })),
  ];
  const selected = options.some((o) => o.value === marketSandbox.selectedCity)
    ? marketSandbox.selectedCity
    : '全台';
  marketSandbox.selectedCity = selected;
  const summary = selected === '全台'
    ? getNationalDataWithFallback()
    : getCityDataWithFallback(selected);
  return {
    scope,
    selected,
    title: selected === '全台' ? '全國（全台彙總）' : `${selected}（縣市彙總）`,
    options,
    summary,
  };
}

function getAvailableMarketQuickChips(marketData) {
  const chips = [];
  if (!marketData) return chips;
  const distMap = marketData.districts || {};
  Object.entries(distMap).forEach(([k, v]) => {
    if (!v || Number(v.sampleCount || 0) <= 0) return;
    const city = normalizeTaiwanCity(v.city || inferCityFromDistrict(k));
    if (city === '台北市' && MARKET_TAIPEI_SET.has(k)) {
      chips.push({ scope: 'taipei', val: k, label: `台北市${k}`, count: Number(v.sampleCount) });
    } else if (city === '新北市' && MARKET_NTPC_SET.has(k)) {
      chips.push({ scope: 'ntpc', val: k, label: `新北市${k}`, count: Number(v.sampleCount) });
    }
  });
  const citiesMap = getNormalizedCitiesMap(marketData);
  MARKET_TAIWAN_CITIES.forEach((c) => {
    if (c === '台北市' || c === '新北市') return;
    const item = citiesMap[c];
    if (item && Number(item.sampleCount || 0) > 0) {
      chips.push({ scope: 'national', val: c, label: c, count: Number(item.sampleCount) });
    }
  });
  return chips;
}

function resolveMarketDistrictData(districtName, marketData) {
  if (!marketData || !marketData.districts) return null;
  const map = marketData.districts;
  const target = String(districtName || '').trim();
  if (!target) return null;
  if (map[target] && Number(map[target].sampleCount || 0) > 0) {
    return { key: target, data: map[target] };
  }
  const k = Object.keys(map).find((dk) => Number(map[dk]?.sampleCount || 0) > 0 && (target.includes(dk) || dk.includes(target)));
  if (k) return { key: k, data: map[k] };
  return null;
}

function getAvailableMarketDistrictNames(marketData) {
  if (!marketData || !marketData.districts) return [];
  return Object.keys(marketData.districts).filter((k) => Number(marketData.districts[k]?.sampleCount || 0) > 0);
}

function resolveMarketAreaForAnalysis(areaName, marketData) {
  if (!marketData) return null;
  const raw = String(areaName || '').trim();
  if (!raw) return null;
  // 1) 優先比對雙北行政區
  const distHit = resolveMarketDistrictData(raw, marketData);
  if (distHit) {
    return {
      key: distHit.key,
      label: `${distHit.data.city || ''}${distHit.data.district || distHit.key}`,
      data: distHit.data,
    };
  }
  // 2) 支援看板全區／縣市／全台連動
  const norm = normalizeTaiwanCity(raw);
  if (norm === '全台' || norm === '全國') {
    if (marketData.national && Number(marketData.national.sampleCount || 0) > 0) {
      return { key: '全台', label: '全台', data: marketData.national };
    }
  }
  const citiesMap = getNormalizedCitiesMap(marketData);
  const cityAlias = norm === '台北全區' ? '台北市' : norm === '新北全區' ? '新北市' : norm;
  if (citiesMap[cityAlias] && Number(citiesMap[cityAlias].sampleCount || 0) > 0) {
    return { key: cityAlias, label: cityAlias, data: citiesMap[cityAlias] };
  }
  return null;
}

function calcUnitPriceDiffInsight(priceWan, sizePing, districtName, buildingType, marketData) {
  const p = toNullableNumber(priceWan);
  const sz = toNullableNumber(sizePing);
  if (p === null || p <= 0 || sz === null || sz <= 0) return null;
  const unitPrice = p / sz;
  const areaHit = resolveMarketAreaForAnalysis(districtName, marketData);
  const typeKey = normalizeMarketTypeKey(buildingType) || '其他';
  const dObj = areaHit?.data || null;
  const refAvg = dObj?.avgUnitPrice ? toNullableNumber(dObj.avgUnitPrice[typeKey]) : null;
  const refMedian = (dObj?.medianUnitPrice && typeof dObj.medianUnitPrice === 'object')
    ? toNullableNumber(dObj.medianUnitPrice[typeKey])
    : null;
  const pRangeObj = (dObj?.priceRangeP25P75 && typeof dObj.priceRangeP25P75 === 'object')
    ? dObj.priceRangeP25P75[typeKey]
    : null;
  const p25 = pRangeObj ? toNullableNumber(pRangeObj.p25) : null;
  const p75 = pRangeObj ? toNullableNumber(pRangeObj.p75) : null;
  let bandStatus = null;
  if (p25 !== null && p75 !== null && p25 > 0 && p75 >= p25) {
    if (unitPrice < p25) bandStatus = 'below';
    else if (unitPrice <= p75) bandStatus = 'in';
    else bandStatus = 'above';
  }
  const distLabel = areaHit ? areaHit.label : (districtName || '該區');
  const diffPct = (refAvg !== null && refAvg > 0) ? ((unitPrice - refAvg) / refAvg) * 100 : null;
  return {
    unitPrice,
    refAvg: (refAvg !== null && refAvg > 0) ? refAvg : null,
    diffPct,
    refMedian: (refMedian !== null && refMedian > 0) ? refMedian : null,
    p25: (p25 !== null && p25 > 0) ? p25 : null,
    p75: (p75 !== null && p75 > 0) ? p75 : null,
    bandStatus,
    typeKey,
    distLabel,
    hasMarketData: Boolean(areaHit),
  };
}

function buildSandboxPropTarget() {
  return {
    district: String(marketSandbox.prop.district || '').trim(),
    road: String(marketSandbox.prop.road || '').trim(),
    price: toNullableNumber(marketSandbox.prop.price),
    rooms: toNullableNumber(marketSandbox.prop.rooms),
    size: toNullableNumber(marketSandbox.prop.size),
    age: toNullableNumber(marketSandbox.prop.age),
    buildingType: String(marketSandbox.prop.buildingType || '').trim(),
  };
}

function validateMarketSandboxInput(target) {
  const errors = [];
  if (!target) return errors;
  if (target.price !== null && target.price <= 0) errors.push('總價須大於 0 萬');
  if (target.size !== null && (target.size <= 0 || target.size > 5000)) errors.push('權狀坪數須介於 0.1–5000 坪');
  if (target.rooms !== null && (target.rooms < 0 || target.rooms > 50)) errors.push('房數須介於 0–50 房');
  if (target.age !== null && (target.age < 0 || target.age > 120)) errors.push('屋齡須介於 0–120 年');
  return errors;
}

function applyCurrentBoardHotPreset() {
  const data = marketSandbox.data;
  if (!data) return { ok: false, message: '尚未載入市場行情數據，請先點「↻ 更新行情」' };
  const view = resolveMarketDashboardSelection(data);
  const summary = view.summary;
  if (!summary) return { ok: false, message: `目前看板「${view.title}」尚無實價資料可帶入` };

  let targetDist = '';
  if ((view.scope === 'taipei' && MARKET_TAIPEI_SET.has(view.selected))
    || (view.scope === 'ntpc' && MARKET_NTPC_SET.has(view.selected))) {
    targetDist = view.selected;
  } else {
    const distMap = data.districts || {};
    const preferCity = view.scope === 'ntpc' ? '新北市' : view.scope === 'taipei' ? '台北市' : '';
    const candidates = Object.entries(distMap)
      .filter(([k, v]) => v && Number(v.sampleCount || 0) > 0 && (!preferCity || normalizeTaiwanCity(v.city || inferCityFromDistrict(k)) === preferCity))
      .sort((a, b) => Number(b[1].sampleCount || 0) - Number(a[1].sampleCount || 0));
    targetDist = candidates[0]?.[0] || getAvailableMarketDistrictNames(data)[0] || '中山區';
  }

  const pickTop = (arr) => (Array.isArray(arr) ? [...arr].filter((x) => Number(x.ratio) > 0).sort((a, b) => (Number(b.ratio) || 0) - (Number(a.ratio) || 0))[0] : null);
  const topType = pickTop(summary.popularTypes)?.name || getAvailableBuildingTypesForSummary(summary)[0] || '電梯大樓';
  const topSize = pickTop(summary.popularSizeRanges);
  const topPrice = pickTop(summary.popularPriceRanges);

  let sizeVal = '25';
  if (topSize) {
    const sMin = toNullableNumber(topSize.min);
    const sMax = toNullableNumber(topSize.max);
    if (sMin !== null && sMin > 0 && sMax !== null && sMax > sMin) {
      sizeVal = String(Math.round((sMin + sMax) / 2));
    } else if (sMax !== null && sMax > 0) {
      sizeVal = String(Math.max(8, Math.round(sMax * 0.75)));
    } else if (sMin !== null && sMin > 0) {
      sizeVal = String(Math.round(sMin + 8));
    }
  }

  const numSize = Number(sizeVal) || 25;
  const estRooms = numSize < 16 ? '1' : numSize < 28 ? '2' : numSize < 45 ? '3' : '4';

  const refAvgUnit = toNullableNumber(summary.avgUnitPrice?.[topType]);
  let priceVal = '2000';
  if (topPrice) {
    const pMin = toNullableNumber(topPrice.min);
    const pMax = toNullableNumber(topPrice.max);
    if (pMin !== null && pMin > 0 && pMax !== null && pMax > pMin) {
      priceVal = String(Math.round((pMin + pMax) / 2));
    } else if (pMax !== null && pMax > 0) {
      priceVal = String(Math.max(500, Math.round(pMax * 0.8)));
    } else if (pMin !== null && pMin > 0) {
      priceVal = String(Math.round(pMin + 600));
    }
  }
  if (refAvgUnit !== null && refAvgUnit > 0) {
    const estTotal = Math.max(100, Math.round((numSize * refAvgUnit) / 10) * 10);
    priceVal = String(estTotal);
  }

  marketSandbox.prop = {
    district: targetDist,
    road: '',
    price: priceVal,
    rooms: estRooms,
    size: sizeVal,
    age: '18',
    buildingType: topType,
  };

  const parts = [topType, topSize?.range, refAvgUnit ? `均價 ${refAvgUnit.toFixed(1)} 萬/坪` : topPrice?.range].filter(Boolean).join('・');
  return {
    ok: true,
    message: `已帶入「${view.title}」最熱門條件（${targetDist}｜${parts}）`,
  };
}

const MARKET_NON_RESIDENTIAL_RE = /土地|建地|農地|工業|車位|店面|辦公|純辦|商辦|廠辦|廠房|倉庫|透店/;

function isNonResidentialMarketType(rawType) {
  const s = String(rawType || '').trim();
  if (!s) return false;
  return MARKET_NON_RESIDENTIAL_RE.test(s);
}

function scoreUnitPriceAdvantage(diffPct) {
  if (diffPct === null || !Number.isFinite(diffPct)) return null;
  const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));
  if (diffPct <= 0) return 100;
  if (diffPct <= 5) return clamp(100 - (diffPct / 5) * 10);
  if (diffPct <= 15) return clamp(90 - ((diffPct - 5) / 10) * 20);
  if (diffPct <= 25) return clamp(70 - ((diffPct - 15) / 10) * 25);
  return clamp(30 - (diffPct - 25));
}

function computeMarketFitDetailLocal(target, marketData) {
  const clamp = (v) => (Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : 0);
  const empty = {
    score: null,
    specScore: null,
    typeScore: null,
    sizeScore: null,
    priceBandScore: null,
    unitPriceScore: null,
    unitPrice: null,
    refAvg: null,
    diffPct: null,
    p25: null,
    p75: null,
    age: null,
    agePenalty: 0,
    ageCapApplied: false,
    excluded: false,
    excludeReason: '',
    breakdownText: '',
  };
  if (!target || !marketData) return empty;

  const rawType = String(target.buildingType || target.type || '').trim();
  if (isNonResidentialMarketType(rawType)) {
    return { ...empty, excluded: true, excludeReason: '非住宅' };
  }
  const priceVal = toNullableNumber(target.price);
  const sizeVal = toNullableNumber(target.size);
  const unitPrice = (priceVal !== null && priceVal > 0 && sizeVal !== null && sizeVal > 0) ? (priceVal / sizeVal) : null;
  if (target.isRental === true || (unitPrice !== null && unitPrice < 15)) {
    return { ...empty, unitPrice, excluded: true, excludeReason: '價異常' };
  }

  const hit = resolveMarketDistrictData(target.district, marketData);
  if (!hit) return empty;
  const dObj = hit.data;

  const ratioFit = (ratio, list) => {
    if (!Array.isArray(list) || !list.length) return null;
    const mx = Math.max(...list.map((x) => Number(x.ratio) || 0));
    if (mx <= 0) return null;
    return clamp(Math.pow((Number(ratio) || 0) / mx, 0.7) * 100);
  };
  const findRangeRatio = (val, ranges) => {
    if (val === null || !Array.isArray(ranges) || !ranges.length) return null;
    for (const item of ranges) {
      const lo = item.min !== undefined && item.min !== null ? Number(item.min) : -Infinity;
      const hi = item.max !== undefined && item.max !== null ? Number(item.max) : Infinity;
      if (val >= lo && val < hi) return Number(item.ratio) || 0;
    }
    return null;
  };

  const specParts = [];
  const allParts = [];
  let typeScore = null;
  let sizeScore = null;
  let priceBandScore = null;
  let unitPriceScore = null;

  const normType = normalizeMarketTypeKey(rawType);
  if (rawType && Array.isArray(dObj.popularTypes)) {
    const m = dObj.popularTypes.find((t) => t.name === normType || t.name.includes(normType) || normType.includes(t.name));
    const fit = ratioFit(m ? m.ratio : 0, dObj.popularTypes);
    if (fit !== null) {
      typeScore = fit;
      specParts.push({ score: fit, weight: 20 });
      allParts.push({ score: fit, weight: 20 });
    }
  }
  if (sizeVal !== null && sizeVal > 0 && Array.isArray(dObj.popularSizeRanges)) {
    const r = findRangeRatio(sizeVal, dObj.popularSizeRanges);
    if (r !== null) {
      const fit = ratioFit(r, dObj.popularSizeRanges);
      if (fit !== null) {
        sizeScore = fit;
        specParts.push({ score: fit, weight: 20 });
        allParts.push({ score: fit, weight: 20 });
      }
    }
  }
  if (priceVal !== null && priceVal > 0 && Array.isArray(dObj.popularPriceRanges)) {
    const r = findRangeRatio(priceVal, dObj.popularPriceRanges);
    if (r !== null) {
      const fit = ratioFit(r, dObj.popularPriceRanges);
      if (fit !== null) {
        priceBandScore = fit;
        specParts.push({ score: fit, weight: 20 });
        allParts.push({ score: fit, weight: 20 });
      }
    }
  }

  const specScore = specParts.length
    ? clamp(specParts.reduce((s, p) => s + p.score * p.weight, 0) / specParts.reduce((s, p) => s + p.weight, 0))
    : null;

  const typeKey = normType || '其他';
  const refAvgRaw = dObj.avgUnitPrice ? toNullableNumber(dObj.avgUnitPrice[typeKey]) : null;
  const refAvg = (refAvgRaw !== null && refAvgRaw > 0) ? refAvgRaw : null;
  const pObj = dObj.priceRangeP25P75 ? dObj.priceRangeP25P75[typeKey] : null;
  const p25 = pObj ? toNullableNumber(pObj.p25) : null;
  const p75 = pObj ? toNullableNumber(pObj.p75) : null;
  const diffPct = (unitPrice !== null && refAvg !== null) ? ((unitPrice - refAvg) / refAvg) * 100 : null;

  if (unitPrice !== null && refAvg !== null) {
    const u = scoreUnitPriceAdvantage(diffPct);
    if (u !== null) {
      unitPriceScore = u;
      allParts.push({ score: u, weight: 40 });
    }
  }

  if (!allParts.length) return { ...empty, score: 50 };
  let score = clamp(allParts.reduce((s, p) => s + p.score * p.weight, 0) / allParts.reduce((s, p) => s + p.weight, 0));

  const ageVal = toNullableNumber(target.age);
  let agePenalty = 0;
  let ageCapApplied = false;
  if (ageVal !== null && ageVal >= 0) {
    if (ageVal >= 40) {
      agePenalty = 15;
      score = clamp(score - agePenalty);
      if (score > 85) { score = 85; ageCapApplied = true; }
    } else if (ageVal >= 35) {
      agePenalty = 8;
      score = clamp(score - agePenalty);
    } else if (ageVal >= 30) {
      agePenalty = 3;
      score = clamp(score - agePenalty);
    }
  }

  const bits = [];
  if (specScore !== null) bits.push(`規格 ${specScore}`);
  if (unitPriceScore !== null) bits.push(`單價 ${unitPriceScore}`);
  if (agePenalty > 0) bits.push(`屋齡 -${agePenalty}${ageCapApplied ? '（封頂 85）' : ''}`);

  return {
    score,
    specScore,
    typeScore,
    sizeScore,
    priceBandScore,
    unitPriceScore,
    unitPrice,
    refAvg,
    diffPct,
    p25,
    p75,
    age: ageVal,
    agePenalty,
    ageCapApplied,
    excluded: false,
    excludeReason: '',
    breakdownText: bits.join('・'),
  };
}

function calcMarketFitWithGuard(target, mode = 'prop', opts = {}) {
  if (opts.validate) {
    const errors = validateMarketSandboxInput(target);
    if (errors.length > 0) {
      return { state: 'invalid', score: null, errors, matchedDistrict: '', availableDistricts: [] };
    }
  }
  const marketData = opts.marketData || marketSandbox.data;
  if (!target) {
    return { state: 'loading', score: null, matchedDistrict: '', availableDistricts: [] };
  }

  // 先做非住宅與明顯異常單價防呆（不套用住宅行情硬算分數）
  if (isNonResidentialMarketType(target.buildingType || target.type)) {
    return { state: 'excluded', score: null, excludeReason: '非住宅', matchedDistrict: '', availableDistricts: [] };
  }
  const pVal = toNullableNumber(target.price);
  const sVal = toNullableNumber(target.size);
  const uPrice = (pVal !== null && pVal > 0 && sVal !== null && sVal > 0) ? (pVal / sVal) : null;
  if (target.isRental === true || (uPrice !== null && uPrice < 15)) {
    return { state: 'excluded', score: null, excludeReason: '價異常', unitPrice: uPrice, matchedDistrict: '', availableDistricts: [] };
  }

  if (!marketData || !marketData.districts) {
    return { state: 'loading', score: null, matchedDistrict: '', availableDistricts: [] };
  }
  const availableDistricts = getAvailableMarketDistrictNames(marketData);

  const hit = resolveMarketDistrictData(target.district, marketData);
  if (!hit) {
    return {
      state: 'no_market',
      score: null,
      matchedDistrict: '',
      missingLabel: target.district || '未填行政區',
      availableDistricts,
    };
  }
  const effectiveTarget = { ...target, district: hit.key };
  // 使用內建 v1.1.7 單價優勢曲線（低於均價不反扣分），避免受封存之舊版外部腳本覆蓋
  const detail = computeMarketFitDetailLocal(effectiveTarget, marketData);

  if (detail?.excluded) {
    return {
      state: 'excluded',
      score: null,
      excludeReason: detail.excludeReason || '非住宅／價異常',
      unitPrice: detail.unitPrice,
      matchedDistrict: `${hit.data.city || ''}${hit.data.district || hit.key}`,
      availableDistricts,
    };
  }
  return {
    state: 'ready',
    score: detail?.score ?? null,
    detail,
    breakdownText: detail?.breakdownText || '',
    matchedDistrict: `${hit.data.city || ''}${hit.data.district || hit.key}`,
    availableDistricts,
  };
}

function findMatchedBandRow(rows, val) {
  if (!Array.isArray(rows) || val === null || !Number.isFinite(val)) return null;
  const sorted = rows
    .filter((x) => (Number(x?.ratio) || 0) > 0)
    .sort((a, b) => (Number(b.ratio) || 0) - (Number(a.ratio) || 0));
  for (let i = 0; i < sorted.length; i += 1) {
    const row = sorted[i];
    const minV = toNullableNumber(row.min);
    const maxV = toNullableNumber(row.max);
    const okMin = minV === null ? true : val >= minV;
    const okMax = maxV === null ? true : val < maxV;
    if (okMin && okMax) return { row, rank: i + 1, total: sorted.length, topRow: sorted[0] || null };
  }
  // 邊界值 fallback（若正好等於最後區間上界）
  for (let i = 0; i < sorted.length; i += 1) {
    const row = sorted[i];
    const minV = toNullableNumber(row.min);
    const maxV = toNullableNumber(row.max);
    const okMin = minV === null ? true : val >= minV;
    const okMax = maxV === null ? true : val <= maxV;
    if (okMin && okMax) return { row, rank: i + 1, total: sorted.length, topRow: sorted[0] || null };
  }
  return null;
}

function buildHighAgeNoticeText(age) {
  if (age === null || !Number.isFinite(age) || age < 35) return '';
  if (age >= 40) {
    return `高屋齡（約 ${age} 年）：多數銀行鑑價與貸款成數／年限較保守，建議帶看前先提醒買方自備款、銀行初估與水電管線／基礎翻修預算。`;
  }
  return `中高屋齡（約 ${age} 年）：接近銀行貸款年限分水嶺，議價與估貸時建議提前確認貸款成數與屋況整修成本。`;
}

function detectPropertySpecialFlags(target) {
  if (!target || typeof target !== 'object') {
    return { isFirstFloor: false, isLandDriven: false, hasParkingBundle: false, hasAny: false, tips: [] };
  }
  const rawCtx = [
    target.title,
    target.road,
    target.addressRaw,
    target.note,
    target.parkingNote,
    target.parkingType && target.parkingType !== '無' ? target.parkingType : '',
  ].filter(Boolean).join(' ');
  const normCtx = rawCtx.replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0));
  const floorCtx = normCtx
    .replace(/[\/／]\s*共?\s*\d+\s*[fF樓層]?/g, ' ')
    .replace(/共\s*[一二三四五六七八九十\d]+\s*[fF樓層]/g, ' ');

  const floorNum = toNullableNumber(target.floor);
  const sizeVal = toNullableNumber(target.size);

  const isFirstFloor = floorNum === 1
    || /(?:^|[^\d一二三四五六七八九十百Bb])(?:一樓|1樓|1F|1f)(?![\d])/.test(floorCtx);
  const isLandDriven = /土地持分|都更|危老|容積/.test(normCtx);
  const hasParkingBundle = sizeVal !== null && sizeVal > 0 && sizeVal <= 18
    && (/車位|坡平|機械|坡機/.test(normCtx) || Boolean(target.parkingType && target.parkingType !== '無'));

  const tips = [];
  if (isFirstFloor) {
    tips.push('一樓產品：受庭院、店效與使用空間條件影響大，實務行情常與樓上均價不同，建議另比對周邊一樓實價。');
  }
  if (isLandDriven) {
    tips.push('土地／都更價值導向：價格高度取決於土地持分、容積與整合進度，區域建物均價僅供輔助參考。');
  }
  if (hasParkingBundle) {
    tips.push('小坪數含車位：權狀 ≤ 18 坪含車位時，車位拆算價對單價影響明顯，建議扣除車位估價後再比對同區均價。');
  }

  return {
    isFirstFloor,
    isLandDriven,
    hasParkingBundle,
    hasAny: tips.length > 0,
    tips,
  };
}

function renderSpecialPropertyFlagsTip(flags) {
  if (!flags || !flags.hasAny || !Array.isArray(flags.tips) || !flags.tips.length) return '';
  return `
    <div class="p-3 rounded-xl bg-amber-50/70 border border-amber-300/70 text-xs leading-relaxed space-y-1">
      <div class="font-bold text-amber-800">🏷 特殊條件實務提醒</div>
      ${flags.tips.map((t) => `<div class="text-[var(--foreground)]">・${esc(t)}</div>`).join('')}
    </div>
  `;
}

function renderHighAgePracticalTip(age) {
  const text = buildHighAgeNoticeText(age);
  if (!text) return '';
  return `
    <div class="p-3 rounded-xl tint-warning border border-warning-soft text-xs leading-relaxed">
      <span class="font-bold">🏚 屋齡實務提醒：</span>${esc(text)}
    </div>
  `;
}

function renderMarketAnalysisReport(target, marketData) {
  const errors = validateMarketSandboxInput(target);
  if (errors.length > 0) {
    return `
      <div class="tint-error border border-error-soft rounded-2xl p-3.5 space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-bold text-[var(--foreground)]">市場分析</span>
          <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--error)] text-white shrink-0">數值有誤</span>
        </div>
        <div class="text-xs font-bold text-[var(--error)]">請先修正輸入條件後再產生分析：</div>
        <div class="text-[11px] text-[var(--foreground)] leading-relaxed space-y-0.5">
          ${errors.map((e) => `<div>・${esc(e)}</div>`).join('')}
        </div>
      </div>
    `;
  }

  if (!marketData || !marketData.districts) {
    return `
      <div class="p-3.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--muted-foreground)]">
        行情數據載入中，載入完成後將自動顯示分析。
      </div>
    `;
  }

  const areaHit = resolveMarketAreaForAnalysis(target.district, marketData);
  if (!areaHit) {
    const avail = getAvailableMarketDistrictNames(marketData);
    return `
      <div class="p-3.5 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-1.5 text-xs">
        <div class="flex items-center justify-between gap-2">
          <span class="font-bold text-[var(--foreground)]">暫無「${esc(target.district || '未填行政區')}」實價統計</span>
          <span class="px-2 py-0.5 rounded-full text-[11px] font-bold tint-muted">無對照資料</span>
        </div>
        ${avail.length ? `<div class="text-[11px] text-[var(--muted-foreground)]">目前收錄區域：${esc(avail.slice(0, 8).join('、'))}${avail.length > 8 ? ` 等 ${avail.length} 區` : ''}</div>` : ''}
      </div>
    `;
  }

  const dObj = areaHit.data;
  const distLabel = areaHit.label;
  const typeKey = normalizeMarketTypeKey(target.buildingType) || '其他';

  // 1. 產品主力定位（建物類型 + 坪數帶）
  const sortedTypes = (Array.isArray(dObj.popularTypes) ? dObj.popularTypes : [])
    .filter((x) => (Number(x?.ratio) || 0) > 0)
    .sort((a, b) => (Number(b.ratio) || 0) - (Number(a.ratio) || 0));
  const typeIdx = sortedTypes.findIndex((x) => normalizeMarketTypeKey(x.name) === typeKey || x.name === typeKey);
  const typeHit = typeIdx >= 0 ? sortedTypes[typeIdx] : null;
  const topType = sortedTypes[0] || null;
  const posItems = [];
  if (typeHit) {
    const r = Number(typeHit.ratio) || 0;
    const tier = r >= 35 ? '區域核心主力產品，買方池最深' : r >= 15 ? '區域次主力產品，具穩定客群' : '區域小眾產品，買方較精準但池較淺';
    posItems.push(`建物類型：<b>${esc(typeHit.name)}</b> 占${esc(distLabel)}成交 <b>${r.toFixed(1)}%</b>（第 ${typeIdx + 1} 名），屬${tier}。`);
  } else {
    posItems.push(`建物類型：<b>${esc(typeKey)}</b> 在${esc(distLabel)}近月樣本占比極低${topType ? `（目前區域主力為 ${esc(topType.name)} ${Number(topType.ratio).toFixed(1)}%）` : ''}，去化節奏需預留彈性。`);
  }

  const sizeMatch = findMatchedBandRow(dObj.popularSizeRanges, target.size);
  if (target.size !== null) {
    if (sizeMatch) {
      const sr = Number(sizeMatch.row.ratio) || 0;
      const topS = sizeMatch.topRow;
      const topDiff = topS && topS.range !== sizeMatch.row.range
        ? `（區內最熱為 ${esc(topS.range)}・${Number(topS.ratio).toFixed(1)}%）`
        : '（正中區內最熱門坪數帶）';
      posItems.push(`坪數帶：<b>${target.size} 坪</b>落於「<b>${esc(sizeMatch.row.range)}</b>」，占比 <b>${sr.toFixed(1)}%</b>（第 ${sizeMatch.rank} 名）${topDiff}。`);
    } else {
      posItems.push(`坪數帶：<b>${target.size} 坪</b>未落入區域主要成交坪數統計區間。`);
    }
  } else {
    posItems.push('坪數帶：未填寫權狀坪數，暫無法比對坪數帶占比。');
  }
  if (target.rooms !== null) {
    posItems.push(`格局設定：<b>${target.rooms} 房</b>${target.size !== null && target.rooms > 0 ? `（平均每房約 ${(target.size / target.rooms).toFixed(1)} 坪）` : ''}。`);
  }

  // 2. 價格帶策略（單價落點 + 總價帶流通度）
  const priceInsight = calcUnitPriceDiffInsight(target.price, target.size, target.district, target.buildingType, marketData);
  const priceMatch = findMatchedBandRow(dObj.popularPriceRanges, target.price);
  const priceItems = [];
  if (priceInsight) {
    if (priceInsight.refAvg !== null && priceInsight.diffPct !== null) {
      const sign = priceInsight.diffPct >= 0 ? '+' : '';
      let strat = '';
      if (priceInsight.diffPct <= -5) strat = '明顯低於均價，具強烈開價吸引力，可主打性價比快銷。';
      else if (priceInsight.diffPct <= 5) strat = '貼近區域均價，位於買方心理接受帶內，容易進入議價。';
      else if (priceInsight.diffPct <= 15) strat = '略高於均價，建議以屋況、樓層、景觀或社區稀缺性支撐開價並預留議價空間。';
      else strat = '明顯高於同類均價，易拉長銷售期，建議提前準備實價佐證與屋主溝通調價彈性。';
      priceItems.push(`單價對照：換算 <b>${priceInsight.unitPrice.toFixed(1)} 萬/坪</b> vs. ${esc(typeKey)}均價 <b>${priceInsight.refAvg.toFixed(1)} 萬/坪</b>（<b>${sign}${priceInsight.diffPct.toFixed(1)}%</b>）— ${strat}`);
      const subBits = [];
      if (priceInsight.refMedian !== null) subBits.push(`中位數 ${priceInsight.refMedian.toFixed(1)} 萬/坪`);
      if (priceInsight.p25 !== null && priceInsight.p75 !== null) {
        const bText = priceInsight.bandStatus === 'below'
          ? '低於 P25（親民前段）'
          : priceInsight.bandStatus === 'in'
            ? '落於 P25–P75 常見成交帶'
            : '高於 P75（高價帶）';
        subBits.push(`P25–75：${priceInsight.p25.toFixed(1)}–${priceInsight.p75.toFixed(1)}（${bText}）`);
      }
      if (subBits.length) priceItems.push(`區間落點：${subBits.join(' ｜ ')}。`);
    } else {
      priceItems.push(`單價對照：換算 <b>${priceInsight.unitPrice.toFixed(1)} 萬/坪</b>，${esc(distLabel)}暫無「${esc(typeKey)}」參考均價。`);
    }
  } else {
    priceItems.push('單價對照：填妥「總價」與「權狀坪數」即可比對區域同類均價、中位數與 P25–P75 落點。');
  }

  if (target.price !== null) {
    if (priceMatch) {
      const pr = Number(priceMatch.row.ratio) || 0;
      const pTier = pr >= 30 ? '高流通主力總價帶' : pr >= 15 ? '中度流通總價帶' : '高門檻／較低流通總價帶';
      priceItems.push(`總價帶：<b>${target.price.toLocaleString()} 萬</b>落於「<b>${esc(priceMatch.row.range)}</b>」，占比 <b>${pr.toFixed(1)}%</b>（第 ${priceMatch.rank} 名・${pTier}）。`);
    }
  }

  // 3. 實戰變數提醒
  const riskItems = [];
  const specialFlags = detectPropertySpecialFlags(target);
  if (specialFlags.hasAny) {
    specialFlags.tips.forEach((tip) => riskItems.push(tip));
  }
  const ageWarn = buildHighAgeNoticeText(target.age);
  if (ageWarn) {
    riskItems.push(ageWarn);
  } else if (target.age === null) {
    riskItems.push('尚未填寫屋齡，銀行貸款年限與屋況折舊變數尚未納入評估。');
  }
  if (priceInsight?.bandStatus === 'above') {
    riskItems.push('單價已高於區域 P75，銀行鑑價追不上開價的機率較高，帶看時宜先確認買方自備款成數。');
  }
  if (typeHit && Number(typeHit.ratio) < 15) {
    riskItems.push(`${typeHit.name}在${distLabel}屬小眾產品，買方出價通常較保守，建議強化物件亮點與精準客配對。`);
  }
  if (sizeMatch && Number(sizeMatch.row.ratio) < 15) {
    riskItems.push(`「${sizeMatch.row.range}」非區內前段熱門坪數帶，去化週期可能略長於主力坪數。`);
  }
  if (target.road) {
    riskItems.push(`路段「${target.road}」之微區位（捷運距、巷寬、嫌惡設施、社區管理）未反映在行政區均價中，現場勘查與同社區近案實價仍須交叉核對。`);
  }
  if (!riskItems.length) {
    riskItems.push('產品定位與價格帶均落在區域主流區間，實戰重點可放在同社區近半年實價、座向採光、車位與屋況現況比較。');
  }

  return `
    <div class="space-y-2.5">
      <div class="p-3.5 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-bold text-[var(--primary)]">1. 產品主力定位</span>
          <span class="text-[11px] text-[var(--muted-foreground)]">${esc(distLabel)}（${Number(dObj.sampleCount || 0).toLocaleString()} 筆）</span>
        </div>
        <div class="text-xs text-[var(--foreground)] leading-relaxed space-y-1">
          ${posItems.map((line) => `<div>・${line}</div>`).join('')}
        </div>
      </div>

      <div class="p-3.5 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-1.5">
        <div class="text-xs font-bold text-[var(--primary)]">2. 價格帶策略</div>
        <div class="text-xs text-[var(--foreground)] leading-relaxed space-y-1">
          ${priceItems.map((line) => `<div>・${line}</div>`).join('')}
        </div>
      </div>

      <div class="p-3.5 rounded-xl ${(ageWarn || specialFlags.hasAny) ? 'tint-warning border-warning-soft' : 'bg-[var(--background)] border-[var(--border)]'} border space-y-1.5">
        <div class="text-xs font-bold ${(ageWarn || specialFlags.hasAny) ? 'text-[var(--foreground)]' : 'text-[var(--primary)]'}">3. 實戰變數提醒</div>
        <div class="text-xs text-[var(--foreground)] leading-relaxed space-y-1">
          ${riskItems.map((line) => `<div>・${esc(line)}</div>`).join('')}
        </div>
      </div>
    </div>
  `;
}

function getCrmPropertyOptionsForMarket() {
  const marketData = marketSandbox.data;
  const listings = (db.listings || [])
    .filter((l) => ['銷售中', '收斡議價中', '暫停銷售'].includes(l.status))
    .map((l) => {
      const h = getHouse(l.houseId);
      if (!h) return null;
      const city = normalizeTaiwanCity(h.city || inferCityFromDistrict(h.district));
      const hasMarket = Boolean(resolveMarketDistrictData(h.district, marketData));
      const srcBadge = l.source === '個人' ? '個人案' : l.source === '公司' ? '公司案' : '配案';
      const isRental = l.syncSheet === '租賃' || /月租|租金/.test(String(l.viewingRule || ''));
      return {
        ref: `listing:${l.id}`,
        group: 'listing',
        sourceGroup: '庫存房源',
        srcBadge,
        srcTone: l.source === '個人' ? 'tint-primary' : l.source === '公司' ? 'tint-muted' : 'tint-warning',
        title: getHouseDisplayTitle(h),
        city,
        district: h.district || '',
        addressRaw: h.addressRaw || '',
        house: h,
        isRental,
        price: toNullableNumber(l.priceAsk) > 0 ? Number(l.priceAsk) : null,
        priceText: toNullableNumber(l.priceAsk) > 0 ? `${l.priceAsk} 萬` : '未填價',
        pingText: toNullableNumber(h.pingTotal) > 0 ? `${h.pingTotal} 坪` : '未填坪',
        sourceLabel: `${l.source}庫存（${l.status}）`,
        hasMarket,
        createdAt: l.createdAt || h.createdAt || '',
        updatedAt: l.updatedAt || l.createdAt || h.updatedAt || h.createdAt || '',
        searchFields: [
          getHouseDisplayTitle(h),
          city,
          h.district,
          h.addressRaw,
          h.buildingType,
          l.source,
          srcBadge,
          l.status,
          l.externalRef,
          l.note,
        ],
      };
    })
    .filter(Boolean);

  const devCases = (db.devCases || [])
    .filter((dv) => !['已簽回', '結案／無意願'].includes(dv.status))
    .map((dv) => {
      const h = getHouse(dv.houseId);
      if (!h) return null;
      const city = normalizeTaiwanCity(h.city || inferCityFromDistrict(h.district));
      const hasMarket = Boolean(resolveMarketDistrictData(h.district, marketData));
      return {
        ref: `dev:${dv.id}`,
        group: 'dev',
        sourceGroup: '開發物件',
        srcBadge: '開發',
        srcTone: 'tint-success',
        title: getHouseDisplayTitle(h),
        city,
        district: h.district || '',
        addressRaw: h.addressRaw || '',
        house: h,
        price: toNullableNumber(dv.estPriceAsk) > 0 ? Number(dv.estPriceAsk) : null,
        priceText: toNullableNumber(dv.estPriceAsk) > 0 ? `估 ${dv.estPriceAsk} 萬` : '未填估價',
        pingText: toNullableNumber(h.pingTotal) > 0 ? `${h.pingTotal} 坪` : '未填坪',
        sourceLabel: `開發案件（${dv.status}）`,
        hasMarket,
        createdAt: dv.createdAt || h.createdAt || '',
        updatedAt: dv.updatedAt || dv.createdAt || h.updatedAt || h.createdAt || '',
        searchFields: [
          getHouseDisplayTitle(h),
          city,
          h.district,
          h.addressRaw,
          h.buildingType,
          '開發',
          dv.status,
          dv.source,
          dv.note,
        ],
      };
    })
    .filter(Boolean);

  const sortedListings = sortByLatest(listings, 'desc');
  const sortedDevCases = sortByLatest(devCases, 'desc');
  const all = sortByLatest([...listings, ...devCases], 'desc');
  return { listings: sortedListings, devCases: sortedDevCases, all };
}

async function loadMarketSummary(forceReload = false) {
  if (!forceReload && (marketSandbox.status === 'loading' || marketSandbox.status === 'ready')) {
    return;
  }
  if (forceReload) {
    marketSandbox.compsCache = {};
    marketSandbox.topologyCache = { status: 'idle', data: null };
  }
  marketSandbox.status = 'loading';
  marketSandbox.error = '';
  if (ui.tab === 'dev' && ui.devSub === 'market') render();
  try {
    // 始終加上時間戳與 no-store，確保讀到 GitHub Pages 最新行情檔（避免行動瀏覽器舊快取）
    const resp = await fetch(`${MARKET_SUMMARY_URL}?t=${Date.now()}`, { cache: 'no-store' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const json = await resp.json();
    if (!json || typeof json !== 'object' || (!json.districts && !json.cities && !json.national)) {
      throw new Error('行情資料格式不正確（缺少 districts / cities 欄位）');
    }
    marketSandbox.data = json;
    marketSandbox.status = 'ready';
    if (forceReload) showToast('已重新載入最新市場行情數據');
  } catch (err) {
    marketSandbox.status = 'error';
    marketSandbox.error = err?.message || '無法連線取得市場行情數據';
  }
  if (ui.tab === 'dev' && ui.devSub === 'market') render();
}

// =========================================================================
// 市場比較法估價引擎 v1.1.9（A 同社區 → B1 同微型區 Z1–Z4 → B2 相鄰微型區 → B3 同路段／同里 → C 同屋齡帶 → D 行政區）
// 整合市調引擎 V1.1.0：中山 B01 拓撲底圖、spt 特殊交易分級過濾、可比案例純房車位淨化、三指標職責分離
// =========================================================================
function resolveCompsDistrictKey(districtName, marketData) {
  if (!marketData || !marketData.compsIndex || !marketData.compsIndex.districts) return '';
  const hit = resolveMarketDistrictData(districtName, marketData);
  const key = hit?.key || String(districtName || '').trim();
  if (!key) return '';
  const cnt = Number(marketData.compsIndex.districts[key]) || 0;
  return cnt > 0 ? key : '';
}

function getCachedDistrictComps(districtName, marketData) {
  const distKey = resolveCompsDistrictKey(districtName, marketData);
  if (!distKey) return { status: 'unavailable', data: null, distKey: '' };
  const entry = marketSandbox.compsCache[distKey];
  if (!entry) return { status: 'idle', data: null, distKey };
  return { status: entry.status, data: entry.data || null, distKey };
}

async function fetchDistrictCompsFromEngine(districtName, marketData) {
  const distKey = resolveCompsDistrictKey(districtName, marketData);
  if (!distKey) return null;
  const baseRaw = String(marketData?.compsIndex?.baseUrl || 'data/comps/').replace(/^\/+/, '');
  const base = baseRaw.endsWith('/') ? baseRaw : `${baseRaw}/`;
  const url = `${MARKET_ENGINE_BASE_URL}${base}${encodeURIComponent(distKey)}.json?t=${Date.now()}`;
  const resp = await fetch(url, { cache: 'no-store' });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const json = await resp.json();
  if (!json || !Array.isArray(json.items)) throw new Error('可比成交格式無效');
  return json;
}

async function ensureDistrictCompsLoaded(districtName, marketData, opts = {}) {
  const distKey = resolveCompsDistrictKey(districtName, marketData);
  if (!distKey) return null;
  const cur = marketSandbox.compsCache[distKey];
  if (!opts.force && cur) {
    if (cur.status === 'ready') return cur.data;
    if (cur.status === 'loading') return null;
  }
  marketSandbox.compsCache[distKey] = { status: 'loading', data: null };
  try {
    const json = await fetchDistrictCompsFromEngine(distKey, marketData);
    marketSandbox.compsCache[distKey] = { status: 'ready', data: json };
    if (!opts.silent && ui.tab === 'dev' && ui.devSub === 'market') {
      captureMarketListScroll();
      render();
    }
    return json;
  } catch (_) {
    marketSandbox.compsCache[distKey] = { status: 'error', data: null };
    return null;
  }
}

async function fetchZhongshanTopologyFromEngine() {
  const resp = await fetch(`${MARKET_ZHONGSHAN_TOPOLOGY_URL}?t=${Date.now()}`, { cache: 'no-store' });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const json = await resp.json();
  if (!json || typeof json !== 'object' || !json.district) throw new Error('拓撲底圖格式無效');
  return json;
}

async function ensureZhongshanTopologyLoaded(opts = {}) {
  const cur = marketSandbox.topologyCache;
  if (!opts.force && cur) {
    if (cur.status === 'ready') return cur.data;
    if (cur.status === 'loading') return null;
  }
  marketSandbox.topologyCache = { status: 'loading', data: null };
  try {
    const json = await fetchZhongshanTopologyFromEngine();
    marketSandbox.topologyCache = { status: 'ready', data: json };
    if (!opts.silent && ui.tab === 'dev' && ui.devSub === 'market') {
      captureMarketListScroll();
      render();
    }
    return json;
  } catch (_) {
    marketSandbox.topologyCache = { status: 'error', data: null };
    return null;
  }
}

function formatLiDisplayName(li) {
  const s = String(li || '').trim();
  if (!s) return '';
  return s.endsWith('里') ? s : `${s}里`;
}

function resolveTargetTopology(target, opts = {}) {
  const dist = String(target?.district || '').trim();
  if (dist !== '中山區') return null;
  const topoEngine = typeof window !== 'undefined' ? window.CCLinTopology : null;
  if (!topoEngine || typeof topoEngine.locateAddress !== 'function') return null;

  let topoData = opts.topologyData || null;
  if (!topoData) {
    const cur = marketSandbox.topologyCache;
    if (cur?.status === 'ready' && cur.data) {
      topoData = cur.data;
    } else if ((!cur || cur.status === 'idle') && opts.autoFetchTopology !== false) {
      setTimeout(() => { ensureZhongshanTopologyLoaded(); }, 0);
      return { status: 'loading', district: dist };
    } else if (cur?.status === 'loading') {
      return { status: 'loading', district: dist };
    } else {
      return null;
    }
  }

  const rawInput = String(target.addressRaw || '').trim()
    || `${target.city || '台北市'}${dist}${target.road || ''}`;
  if (!rawInput || rawInput === `${target.city || '台北市'}${dist}`) {
    return { status: 'no_road', district: dist, topologyData: topoData };
  }
  try {
    const geo = topoEngine.locateAddress(rawInput, topoData);
    if (!geo || !geo.zoneId) {
      return { status: 'unmatched', district: dist, topologyData: topoData };
    }
    const liDisp = formatLiDisplayName(geo.liName);
    const zoneShort = geo.zoneName ? `${geo.zoneId}・${geo.zoneName}` : geo.zoneId;
    const label = liDisp ? `${zoneShort}（${liDisp}）` : zoneShort;
    return {
      status: 'ready',
      district: dist,
      zoneId: geo.zoneId,
      zoneName: geo.zoneName || '',
      liName: String(geo.liName || '').trim(),
      liDisplay: liDisp,
      ambiguous: Boolean(geo.ambiguous),
      needsReview: Boolean(geo.needsReview),
      matchLevel: geo.matchLevel || '',
      candidates: Array.isArray(geo.candidates) ? geo.candidates : [],
      label,
      topologyData: topoData,
    };
  } catch (_) {
    return null;
  }
}

function classifyCompSpecialStatus(comp) {
  if (!comp || comp.sp !== 1) return { level: 'clean', tags: [] };
  const tags = Array.isArray(comp.spt)
    ? comp.spt.map((x) => String(x || '').trim()).filter(Boolean)
    : [];
  if (!tags.length) return { level: 'hard', tags: ['特殊交易'] };
  const hasHard = tags.some((t) => MARKET_HARD_SPECIAL_TAGS.has(t) || !MARKET_SOFT_SPECIAL_TAGS.has(t));
  if (hasHard) return { level: 'hard', tags };
  return { level: 'soft', tags };
}

function getMarketAgeBandKey(age) {
  const a = toNullableNumber(age);
  if (a === null || a < 0 || a > 120) return null;
  if (a < 15) return '0-15年';
  if (a < 30) return '15-30年';
  return '30年以上';
}

function normalizeCommForCompMatch(name) {
  const base = typeof cleanCommunityName === 'function'
    ? cleanCommunityName(name || '')
    : String(name || '');
  return base.replace(/\s+/g, '').replace(/社區$/g, '').toLowerCase();
}

function calcWeightedQuantiles(rows) {
  const clean = (Array.isArray(rows) ? rows : [])
    .filter((r) => Number.isFinite(r?.adjUnit) && r.adjUnit > 0 && Number.isFinite(r?.weight) && r.weight > 0)
    .sort((a, b) => a.adjUnit - b.adjUnit);
  if (!clean.length) return null;
  if (clean.length === 1) {
    const m = clean[0].adjUnit;
    return { p25: Number((m * 0.95).toFixed(1)), median: Number(m.toFixed(1)), p75: Number((m * 1.05).toFixed(1)) };
  }
  const totalW = clean.reduce((s, r) => s + r.weight, 0);
  const pick = (q) => {
    const targetW = totalW * q;
    let acc = 0;
    for (let i = 0; i < clean.length; i += 1) {
      acc += clean[i].weight;
      if (acc >= targetW) {
        if (i > 0 && acc - clean[i].weight < targetW && q === 0.5 && clean.length === 2) {
          return (clean[0].adjUnit + clean[1].adjUnit) / 2;
        }
        return clean[i].adjUnit;
      }
    }
    return clean[clean.length - 1].adjUnit;
  };
  const p25 = Number(pick(0.25).toFixed(1));
  const median = Number(pick(0.50).toFixed(1));
  const p75 = Number(pick(0.75).toFixed(1));
  return {
    p25: Math.min(p25, median),
    median,
    p75: Math.max(p75, median),
  };
}

function computeAdjustedCompRow(comp, target, effSize, baseWeight, matchTag, extraMeta = {}) {
  let rawU = toNullableNumber(comp.u);
  let effectiveCompSize = toNullableNumber(comp.s);
  let parkingPurified = false;

  // V1.1.8：若實價案例內建明確車位價（pkp）與車位坪數（pks），自動換算純房屋單價避免被低車位單價拉偏
  const cP = toNullableNumber(comp.p);
  const cS = effectiveCompSize;
  const pkP = toNullableNumber(comp.pkp);
  const pkS = toNullableNumber(comp.pks);
  if (pkP !== null && pkP > 0 && pkS !== null && pkS > 0 && cP !== null && cS !== null) {
    const pureP = cP - pkP;
    const pureS = cS - pkS;
    if (pureP > 0 && pureS >= 3) {
      const candU = Number((pureP / pureS).toFixed(1));
      if (candU >= 15 && candU <= 400) {
        rawU = candU;
        effectiveCompSize = Number(pureS.toFixed(2));
        parkingPurified = true;
      }
    }
  }

  if (rawU === null || rawU < 15) return null;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  let delta = 0;

  // 溫和有界修正（總修正上限 ±12%）：避免過度猜測
  const tAge = toNullableNumber(target.age);
  const cAge = toNullableNumber(comp.a);
  if (tAge !== null && cAge !== null && tAge >= 0 && cAge >= 0) {
    // 案例較舊 → 標的物相對較新 → 略上修
    delta += clamp((cAge - tAge) * 0.005, -0.08, 0.08);
  }
  const tFl = toNullableNumber(target.floor);
  const cFl = toNullableNumber(comp.fl);
  const normT = normalizeMarketTypeKey(target.buildingType || comp.t);
  if (tFl !== null && cFl !== null && tFl > 1 && cFl > 1 && ['電梯大樓', '華廈', '套房'].includes(normT)) {
    delta += clamp((tFl - cFl) * 0.003, -0.04, 0.04);
  }
  if (effSize !== null && effSize > 0 && effectiveCompSize !== null && effectiveCompSize > 0) {
    delta += clamp(((effectiveCompSize - effSize) / Math.max(effSize, 10)) * 0.04, -0.04, 0.04);
  }
  const adjFactor = 1 + clamp(delta, -0.12, 0.12);
  const adjUnit = Number((rawU * adjFactor).toFixed(1));

  // 時間新舊權重（近 3 個月 1.25x、3–6 個月 1.0x、更舊 0.85x）
  let recencyW = 1.0;
  if (comp.d) {
    const dtStr = String(comp.d).length === 7 ? `${comp.d}-15` : String(comp.d);
    const ms = Date.parse(dtStr);
    if (Number.isFinite(ms)) {
      const daysAgo = Math.max(0, (Date.now() - ms) / 86400000);
      if (daysAgo <= 90) recencyW = 1.25;
      else if (daysAgo <= 180) recencyW = 1.0;
      else recencyW = 0.85;
    }
  }

  const softSpecialTags = Array.isArray(extraMeta.softSpecialTags) ? extraMeta.softSpecialTags : [];
  const softMultiplier = softSpecialTags.length ? 0.72 : 1.0;

  return {
    comp,
    matchTag,
    rawUnit: rawU,
    adjUnit,
    adjPct: Math.round((adjFactor - 1) * 100),
    weight: baseWeight * recencyW * softMultiplier,
    parkingPurified,
    softSpecialTags,
  };
}

function computeMarketComparisonValuation(target, marketData, opts = {}) {
  if (!target || !marketData) return { state: 'loading' };
  const rawType = String(target.buildingType || target.type || '').trim();
  if (isNonResidentialMarketType(rawType)) {
    return { state: 'excluded', reason: '非住宅' };
  }
  const rawPrice = toNullableNumber(target.price);
  const rawSize = toNullableNumber(target.size);
  const rawUnitPrice = (rawPrice !== null && rawPrice > 0 && rawSize !== null && rawSize > 0) ? (rawPrice / rawSize) : null;
  if (target.isRental === true || (rawUnitPrice !== null && rawUnitPrice < 15)) {
    return { state: 'excluded', reason: '價異常' };
  }

  const areaHit = resolveMarketAreaForAnalysis(target.district, marketData);
  if (!areaHit || !areaHit.data) {
    return { state: 'no_market', distLabel: target.district || '該區' };
  }
  const dObj = areaHit.data;
  const distLabel = areaHit.label;
  const typeKey = normalizeMarketTypeKey(rawType) || '其他';
  const ageVal = toNullableNumber(target.age);
  const ageBand = getMarketAgeBandKey(ageVal);
  const specialFlags = detectPropertySpecialFlags(target);
  const targetGeo = resolveTargetTopology(target, {
    topologyData: opts.topologyData,
    autoFetchTopology: opts.autoFetchComps !== false,
  });

  // 車位拆算（僅於啟用且數值合理時套用，不改動原物件資料）
  const pAdj = opts.parkingAdjust || null;
  const parkPrice = pAdj?.enabled ? Math.max(0, Number(pAdj.priceWan) || 0) : 0;
  const parkPing = pAdj?.enabled ? Math.max(0, Number(pAdj.ping) || 0) : 0;
  const validParkSplit = Boolean(
    pAdj?.enabled
    && (parkPrice > 0 || parkPing > 0)
    && (rawSize === null || (rawSize - parkPing) >= 3)
    && (rawPrice === null || (rawPrice - parkPrice) > 0)
  );
  const effSize = rawSize !== null && rawSize > 0 ? (validParkSplit ? Number((rawSize - parkPing).toFixed(2)) : rawSize) : null;
  const effPrice = rawPrice !== null && rawPrice > 0 ? (validParkSplit ? Number((rawPrice - parkPrice).toFixed(1)) : rawPrice) : null;
  const effUnitPrice = (effPrice !== null && effSize !== null && effSize > 0) ? Number((effPrice / effSize).toFixed(1)) : null;

  // 檢查 V1.1.0 按區可比成交檔狀態（若在 compsIndex 內且尚未載入，背景按需抓取）
  let compsData = opts.compsData || null;
  let compsStatus = compsData ? 'ready' : 'unavailable';
  if (!compsData) {
    const cached = getCachedDistrictComps(target.district, marketData);
    compsStatus = cached.status;
    compsData = cached.data;
    if (cached.status === 'idle' && opts.autoFetchComps !== false) {
      compsStatus = 'loading';
      setTimeout(() => { ensureDistrictCompsLoaded(target.district, marketData); }, 0);
    }
  }

  let tier = 'D';
  let tierLabel = 'D 層・行政區同類行情';
  let basisSummary = '';
  let sampleCount = 0;
  let centerUnit = null;
  let p25 = null;
  let p75 = null;
  let usedAgeDiscount = 1.00;
  let topComps = [];
  let tradeWindow = formatMarketRefWindowLabel(marketData, dObj);
  let excludedHardSpecialCount = 0;
  let softIncludedCount = 0;
  let parkingPurifiedCount = 0;
  let sameCommCount = 0;
  let sameZoneCount = 0;

  // --- Tier A & Topology B1/B2/B3: 逐筆可比成交（V1.1.0 data/comps/<區>.json + spt 分級 + 中山拓撲）---
  if (compsData && Array.isArray(compsData.items) && compsData.items.length) {
    if (compsData.oldestTradeDate || compsData.latestTradeDate) {
      tradeWindow = formatMarketRefWindowLabel(marketData, compsData);
    }
    const targetComm = normalizeCommForCompMatch(target.communityName || '');
    const targetRoad = typeof extractRoadOnlyForShare === 'function'
      ? extractRoadOnlyForShare(target.road || target.addressRaw || '')
      : String(target.road || '').trim();
    const targetZone = targetGeo?.status === 'ready' ? targetGeo.zoneId : '';
    const targetLi = targetGeo?.status === 'ready' ? targetGeo.liName : '';
    const topoEngine = typeof window !== 'undefined' ? window.CCLinTopology : null;
    const topoDataObj = targetGeo?.topologyData || null;
    const compatibleTypes = new Set([typeKey]);
    if (typeKey === '套房') { compatibleTypes.add('電梯大樓'); compatibleTypes.add('華廈'); }

    const tierAClean = [];
    const tierASoft = [];
    const tierB1Clean = []; // 同微型分區 Z1–Z4
    const tierB1Soft = [];
    const tierB2Clean = []; // 相鄰微型分區
    const tierB2Soft = [];
    const tierB3Clean = []; // 同路段／同里／同區相似
    const tierB3Soft = [];

    compsData.items.forEach((c) => {
      if (!c) return;
      const spInfo = classifyCompSpecialStatus(c);
      if (spInfo.level === 'hard') {
        excludedHardSpecialCount += 1;
        return;
      }
      const isSoft = spInfo.level === 'soft';
      const extraMeta = isSoft ? { softSpecialTags: spInfo.tags } : {};
      const cU = toNullableNumber(c.u);
      if (cU === null || cU < 15) return;
      const cType = normalizeMarketTypeKey(c.t) || '其他';
      const cComm = normalizeCommForCompMatch(c.cm || '');
      const cSize = toNullableNumber(c.s);
      const cAge = toNullableNumber(c.a);
      const cZone = String(c.z || '').trim();
      const cLi = String(c.li || '').trim();

      // A 層：同社區成交
      if (targetComm && cComm && cComm === targetComm) {
        const row = computeAdjustedCompRow(c, target, effSize, 3.2, '同社區', extraMeta);
        if (row) (isSoft ? tierASoft : tierAClean).push(row);
        return;
      }

      if (!compatibleTypes.has(cType)) return;
      const sameRoad = Boolean(targetRoad && c.rd && (c.rd === targetRoad || c.rd.includes(targetRoad) || targetRoad.includes(c.rd)));
      const sameZone = Boolean(targetZone && cZone && cZone === targetZone);
      const adjZone = Boolean(
        !sameZone && targetZone && cZone && topoEngine && typeof topoEngine.areZonesAdjacent === 'function'
        && topoEngine.areZonesAdjacent(targetZone, cZone, topoDataObj)
      );
      const sameLi = Boolean(targetLi && cLi && cLi === targetLi);
      const looseGeo = sameRoad || sameZone || sameLi;
      const sizeRatioOk = (effSize === null || cSize === null || cSize <= 0)
        ? true
        : (Math.abs(cSize - effSize) / effSize <= (looseGeo ? 0.45 : 0.30));
      const ageDiffOk = (ageVal === null || cAge === null)
        ? true
        : (Math.abs(cAge - ageVal) <= (looseGeo ? 15 : 10));

      if (!sizeRatioOk || !ageDiffOk) return;
      const sClose = (effSize && cSize) ? (1 - Math.min(0.45, Math.abs(cSize - effSize) / effSize)) : 0.75;
      const aClose = (ageVal !== null && cAge !== null) ? (1 - Math.min(15, Math.abs(cAge - ageVal)) / 18) : 0.75;

      // B1 層：同微型分區（Z1–Z4）
      if (sameZone) {
        const w = 2.1 + (sameRoad ? 0.55 : 0) + (sameLi ? 0.25 : 0) + (sClose + aClose) * 0.25;
        const tag = sameRoad ? `同區${targetZone}・同路` : `同微型區 ${targetZone}`;
        const row = computeAdjustedCompRow(c, target, effSize, w, tag, extraMeta);
        if (row) (isSoft ? tierB1Soft : tierB1Clean).push(row);
        return;
      }

      // B2 層：相鄰微型分區
      if (adjZone) {
        const w = 1.45 + (sameRoad ? 0.35 : 0) + (sClose + aClose) * 0.2;
        const row = computeAdjustedCompRow(c, target, effSize, w, `鄰近 ${cZone}`, extraMeta);
        if (row) (isSoft ? tierB2Soft : tierB2Clean).push(row);
        return;
      }

      // B3 層：同路段／同里／同區相似產品
      if (sameRoad) {
        const row = computeAdjustedCompRow(c, target, effSize, 1.9 + sClose * 0.5, '同路段', extraMeta);
        if (row) (isSoft ? tierB3Soft : tierB3Clean).push(row);
      } else if (sameLi) {
        const row = computeAdjustedCompRow(c, target, effSize, 1.7 + sClose * 0.4, `同里・${formatLiDisplayName(cLi)}`, extraMeta);
        if (row) (isSoft ? tierB3Soft : tierB3Clean).push(row);
      } else if (cType === typeKey && (effSize !== null || ageVal !== null)) {
        const row = computeAdjustedCompRow(c, target, effSize, 1.0 + (sClose + aClose) * 0.35, '同區相似', extraMeta);
        if (row) (isSoft ? tierB3Soft : tierB3Clean).push(row);
      }
    });

    const mergeWithSoftBackfill = (cleanArr, softArr, maxTake = 8) => {
      const cSorted = [...cleanArr].sort((a, b) => b.weight - a.weight);
      const sSorted = [...softArr].sort((a, b) => b.weight - a.weight);
      if (cSorted.length >= 5) return cSorted.slice(0, maxTake);
      const need = Math.min(maxTake, 6) - cSorted.length;
      if (need > 0 && sSorted.length > 0) {
        return [...cSorted, ...sSorted.slice(0, need)].sort((a, b) => b.weight - a.weight).slice(0, maxTake);
      }
      return cSorted.slice(0, maxTake);
    };

    const poolA = mergeWithSoftBackfill(tierAClean, tierASoft, 8);
    const poolB1 = mergeWithSoftBackfill(tierB1Clean, tierB1Soft, 8);
    const poolB2 = mergeWithSoftBackfill(tierB2Clean, tierB2Soft, 8);
    const poolB3 = mergeWithSoftBackfill(tierB3Clean, tierB3Soft, 8);
    const poolBAll = mergeWithSoftBackfill(
      [...tierB1Clean, ...tierB2Clean, ...tierB3Clean],
      [...tierB1Soft, ...tierB2Soft, ...tierB3Soft],
      8
    );

    let chosenRows = [];
    if (poolA.length >= 3) {
      chosenRows = poolA.slice(0, 8);
      tier = 'A';
      tierLabel = 'A 層・同社區成交';
      basisSummary = `同社區近案 ${chosenRows.length} 筆（條件修正後中位數）`;
    } else if (poolA.length >= 1 && (poolA.length + poolBAll.length) >= 3) {
      chosenRows = [...poolA, ...poolBAll.slice(0, 8 - poolA.length)];
      tier = 'AB';
      tierLabel = targetZone ? `A+B 層・同社區＋${targetZone}` : 'A+B 層・同社區＋同生活圈';
      basisSummary = `含同社區 ${poolA.length} 筆＋鄰近可比 ${chosenRows.length - poolA.length} 筆`;
    } else if (poolB1.length >= 3) {
      chosenRows = poolB1.slice(0, 8);
      tier = 'B1';
      tierLabel = `B1 層・同微型區（${targetZone}）`;
      basisSummary = `${targetGeo.zoneName ? `${targetZone} ${targetGeo.zoneName}` : targetZone} 同類相近產品 ${chosenRows.length} 筆`;
    } else if (poolB1.length >= 1 && (poolB1.length + poolB2.length) >= 3) {
      chosenRows = [...poolB1, ...poolB2.slice(0, 8 - poolB1.length)];
      tier = 'B1B2';
      tierLabel = `B 層・${targetZone}＋相鄰微型區`;
      basisSummary = `同微型區 ${poolB1.length} 筆＋相鄰微型區 ${chosenRows.length - poolB1.length} 筆`;
    } else if (poolB2.length >= 3) {
      chosenRows = poolB2.slice(0, 8);
      tier = 'B2';
      tierLabel = 'B2 層・相鄰微型區';
      basisSummary = `相鄰微型區同類相似產品 ${chosenRows.length} 筆`;
    } else if (poolBAll.length >= 3) {
      chosenRows = poolBAll.slice(0, 8);
      tier = 'B';
      tierLabel = 'B 層・同生活圈相似產品';
      const roadCnt = chosenRows.filter((r) => String(r.matchTag).includes('同路')).length;
      basisSummary = roadCnt > 0
        ? `同路段 ${roadCnt} 筆＋同區相似 ${chosenRows.length - roadCnt} 筆`
        : `同區同類相近坪數／屋齡 ${chosenRows.length} 筆`;
    }

    if (chosenRows.length >= 3) {
      const q = calcWeightedQuantiles(chosenRows);
      if (q) {
        centerUnit = q.median;
        p25 = q.p25;
        p75 = q.p75;
        sampleCount = chosenRows.length;
        topComps = chosenRows.slice(0, 5);
        softIncludedCount = chosenRows.filter((r) => r.softSpecialTags && r.softSpecialTags.length > 0).length;
        parkingPurifiedCount = chosenRows.filter((r) => r.parkingPurified).length;
        sameCommCount = chosenRows.filter((r) => r.matchTag === '同社區').length;
        sameZoneCount = targetZone ? chosenRows.filter((r) => r.comp?.z === targetZone).length : 0;
      }
    }
  }

  // --- Tier C: 同區 × 同建物類型 × 同屋齡帶（byTypeAgeBand）---
  if (centerUnit === null && ageBand && dObj.byTypeAgeBand && dObj.byTypeAgeBand[typeKey]) {
    const bandObj = dObj.byTypeAgeBand[typeKey][ageBand];
    const bCnt = Number(bandObj?.sampleCount) || 0;
    const bMed = toNullableNumber(bandObj?.median);
    const bAvg = toNullableNumber(bandObj?.avg);
    const bCenter = (bMed !== null && bMed > 0) ? bMed : ((bAvg !== null && bAvg > 0) ? bAvg : null);
    if (bCnt >= 3 && bCenter !== null) {
      tier = 'C';
      tierLabel = `C 層・同區同類（${ageBand}）`;
      centerUnit = Number(bCenter.toFixed(1));
      const bP25 = toNullableNumber(bandObj?.p25);
      const bP75 = toNullableNumber(bandObj?.p75);
      p25 = (bP25 !== null && bP25 > 0) ? Number(Math.min(bP25, centerUnit).toFixed(1)) : Number((centerUnit * 0.90).toFixed(1));
      p75 = (bP75 !== null && bP75 > 0) ? Number(Math.max(bP75, centerUnit).toFixed(1)) : Number((centerUnit * 1.10).toFixed(1));
      sampleCount = bCnt;
      basisSummary = `${distLabel} ${typeKey}（${ageBand}）${bCnt} 筆實價中位數`;
    }
  }

  // --- Tier D: 行政區同建物類型行情（優先中位數＋屋齡折減）---
  if (centerUnit === null) {
    const rawMed = dObj.medianUnitPrice ? toNullableNumber(dObj.medianUnitPrice[typeKey]) : null;
    const rawAvg = dObj.avgUnitPrice ? toNullableNumber(dObj.avgUnitPrice[typeKey]) : null;
    const baseRaw = (rawMed !== null && rawMed > 0) ? rawMed : ((rawAvg !== null && rawAvg > 0) ? rawAvg : null);
    if (baseRaw === null) {
      return { state: 'no_type_data', distLabel, typeKey, compsStatus, targetGeo };
    }
    usedAgeDiscount = getAgeDiscountFactor(ageVal);
    centerUnit = Number((baseRaw * usedAgeDiscount).toFixed(1));
    const pObj = dObj.priceRangeP25P75 ? dObj.priceRangeP25P75[typeKey] : null;
    const rawP25 = pObj ? toNullableNumber(pObj.p25) : null;
    const rawP75 = pObj ? toNullableNumber(pObj.p75) : null;
    p25 = (rawP25 !== null && rawP25 > 0)
      ? Number(Math.min(rawP25 * usedAgeDiscount, centerUnit).toFixed(1))
      : Number((centerUnit * 0.90).toFixed(1));
    p75 = (rawP75 !== null && rawP75 > 0)
      ? Number(Math.max(rawP75 * usedAgeDiscount, centerUnit).toFixed(1))
      : Number((centerUnit * 1.10).toFixed(1));
    sampleCount = Number(dObj.sampleCount) || 0;
    tier = 'D';
    tierLabel = 'D 層・行政區同類行情';
    const statWord = (rawMed !== null && rawMed > 0) ? '中位數' : '均價';
    basisSummary = usedAgeDiscount < 1
      ? `${distLabel} ${typeKey}${statWord} ${baseRaw.toFixed(1)} × 屋齡折減 ${usedAgeDiscount.toFixed(2)}`
      : `${distLabel} ${typeKey}${statWord} ${baseRaw.toFixed(1)} 萬/坪`;
  }

  // 資料可信度分數（0–100）與分級（高 / 中高 / 中 / 低）
  let confScore = 52;
  if (tier === 'A') confScore = Math.min(96, 82 + Math.min(sampleCount, 7) * 2);
  else if (tier === 'AB') confScore = Math.min(90, 74 + Math.min(sampleCount, 8) * 2);
  else if (tier === 'B1') confScore = Math.min(88, 72 + Math.min(sampleCount, 8) * 2);
  else if (tier === 'B1B2') confScore = Math.min(82, 65 + Math.min(sampleCount, 8) * 2);
  else if (tier === 'B2' || tier === 'B') confScore = Math.min(78, 60 + Math.min(sampleCount, 8) * 2);
  else if (tier === 'C') confScore = Math.min(72, 52 + Math.min(sampleCount, 15));
  else confScore = sampleCount >= 15 ? 45 : 32;

  const confReasons = [];
  if (tier === 'D') confReasons.push('目前為行政區大盤背景參考，尚未命中同社區／同屋齡帶案例');
  if (targetGeo?.ambiguous) { confScore -= 4; confReasons.push('跨里路段門牌，補完整門牌可進一步精準分區'); }
  if (softIncludedCount > 0) { confScore -= Math.min(8, softIncludedCount * 2); confReasons.push(`含 ${softIncludedCount} 筆增建／裝潢降權補位`); }
  if (specialFlags.isFirstFloor) { confScore -= 12; confReasons.push('一樓產品具特殊性'); }
  if (specialFlags.isLandDriven) { confScore -= 14; confReasons.push('土地／都更價值占比高'); }
  if (specialFlags.hasParkingBundle && !validParkSplit) { confScore -= 10; confReasons.push('小坪數含車位未拆算'); }
  const spreadRatio = centerUnit > 0 ? (p75 - p25) / centerUnit : 0;
  if (spreadRatio > 0.35) { confScore -= 10; confReasons.push('區域單價離散度偏高'); }

  const confidenceScore = Math.max(15, Math.min(98, Math.round(confScore)));
  const confidence = confidenceScore >= 80 ? '高' : confidenceScore >= 65 ? '中高' : confidenceScore >= 45 ? '中' : '低';
  const confidenceReason = confReasons.length
    ? confReasons.join('、')
    : (tier === 'A' || tier === 'AB'
      ? '命中同社區近案且價格集中'
      : tier === 'B1' || tier === 'B1B2'
        ? '命中中山微型生活圈相似成交'
        : tier === 'B' || tier === 'B2'
          ? '命中同生活圈相似成交'
          : '同區同屋齡帶樣本充足');

  // 三段式價格策略（以中位數為核心，不採 P75×1.05 避免高離散區開價過高；車位拆算後加回總價）
  const addPark = validParkSplit ? parkPrice : 0;
  let totals = null;
  if (effSize !== null && effSize > 0) {
    const fairLowUnit = Number(Math.max(p25, centerUnit * 0.95).toFixed(1));
    const fairHighUnit = Number(Math.min(p75, centerUnit * 1.05).toFixed(1));
    const safeFairLowU = Math.min(fairLowUnit, centerUnit);
    const safeFairHighU = Math.max(fairHighUnit, centerUnit);

    const fastLowU = Number((centerUnit * 0.95).toFixed(1));
    const fastHighU = Number(centerUnit.toFixed(1));
    const askLowU = Number((centerUnit * 1.08).toFixed(1));
    const askHighU = Number((centerUnit * 1.15).toFixed(1));
    const resistU = askHighU;

    totals = {
      fairLow: Math.round(safeFairLowU * effSize + addPark),
      fairCenter: Math.round(centerUnit * effSize + addPark),
      fairHigh: Math.round(safeFairHighU * effSize + addPark),
      fast: {
        unitLow: fastLowU,
        unitHigh: fastHighU,
        totalLow: Math.round(fastLowU * effSize + addPark),
        totalHigh: Math.round(fastHighU * effSize + addPark),
      },
      fair: {
        unitLow: safeFairLowU,
        unitHigh: safeFairHighU,
        totalLow: Math.round(safeFairLowU * effSize + addPark),
        totalHigh: Math.round(safeFairHighU * effSize + addPark),
      },
      ask: {
        unitLow: askLowU,
        unitHigh: askHighU,
        totalLow: Math.round(askLowU * effSize + addPark),
        totalHigh: Math.round(askHighU * effSize + addPark),
      },
      resist: {
        unit: resistU,
        total: Math.round(resistU * effSize + addPark),
      },
    };
  }

  return {
    state: 'ready',
    tier,
    tierLabel,
    basisSummary,
    distLabel,
    typeKey,
    ageBand,
    sampleCount,
    centerUnit,
    p25,
    p75,
    usedAgeDiscount,
    confidence,
    confidenceScore,
    confidenceReason,
    tradeWindow,
    compsStatus,
    targetGeo,
    excludedHardSpecialCount,
    softIncludedCount,
    parkingPurifiedCount,
    sameCommCount,
    sameZoneCount,
    topComps,
    specialFlags,
    parkingSplit: {
      active: validParkSplit,
      priceWan: parkPrice,
      ping: parkPing,
      effSize,
      effPrice,
      effUnitPrice,
    },
    totals,
  };
}

// =========================================================================
// V1.1.0 三指標職責分離（市場熱度 % ｜ 價格競爭力 % ｜ 可比可信度 %）
// =========================================================================
function computeThreeMarketIndicators(target, marketData, valRes) {
  if (!target || !marketData) return null;
  const eng = typeof window !== 'undefined' ? window.CCLinMarketEngine : null;
  let demandScore = null;
  try {
    if (eng && typeof eng.calcMarketDemandScore === 'function') {
      const s = eng.calcMarketDemandScore(target, marketData);
      if (Number.isFinite(Number(s))) demandScore = Math.round(Number(s));
    }
  } catch (_) {}
  if (demandScore === null) {
    const localFit = computeMarketFitDetailLocal(target, marketData);
    if (localFit && Number.isFinite(localFit.specScore)) demandScore = Math.round(localFit.specScore);
  }

  let priceCompScore = null;
  const effUnit = valRes?.parkingSplit?.active && valRes.parkingSplit.effUnitPrice > 0
    ? valRes.parkingSplit.effUnitPrice
    : (toNullableNumber(target.price) > 0 && toNullableNumber(target.size) > 0
      ? Number((Number(target.price) / Number(target.size)).toFixed(1))
      : null);
  if (effUnit !== null && valRes && valRes.state === 'ready' && valRes.centerUnit > 0) {
    try {
      if (eng && typeof eng.calcPriceCompetitivenessScore === 'function') {
        const s = eng.calcPriceCompetitivenessScore(
          { ...target, unitPriceWan: effUnit },
          { medianUnitPrice: valRes.centerUnit, p25UnitPrice: valRes.p25, p75UnitPrice: valRes.p75 }
        );
        if (Number.isFinite(Number(s))) priceCompScore = Math.round(Number(s));
      }
    } catch (_) {}
    if (priceCompScore === null) {
      const diffPct = ((effUnit - valRes.centerUnit) / valRes.centerUnit) * 100;
      priceCompScore = Math.round(scoreUnitPriceAdvantage(diffPct));
    }
  }

  let confidenceScore = null;
  if (valRes && valRes.state === 'ready') {
    try {
      if (eng && typeof eng.calcComparableConfidenceScore === 'function') {
        const s = eng.calcComparableConfidenceScore({
          confidenceScore: valRes.confidenceScore,
          sampleCount: valRes.sampleCount,
        });
        if (Number.isFinite(Number(s))) confidenceScore = Math.round(Number(s));
      }
    } catch (_) {}
    if (confidenceScore === null && Number.isFinite(valRes.confidenceScore)) {
      confidenceScore = Math.round(valRes.confidenceScore);
    }
  }

  return {
    demandScore,
    priceCompScore,
    confidenceScore,
    confidenceLabel: valRes?.confidence || '',
  };
}

function renderThreeMarketIndicatorsRow(indicators) {
  if (!indicators) return '';
  const fmt = (v) => (typeof v === 'number' && Number.isFinite(v) ? `${v}%` : '—');
  const tone = (v) => {
    if (typeof v !== 'number' || !Number.isFinite(v)) return 'text-[var(--muted-foreground)]';
    if (v >= 80) return 'text-[var(--primary)]';
    if (v >= 60) return 'text-[var(--foreground)]';
    return 'text-amber-700';
  };
  return `
    <div class="grid grid-cols-3 gap-1.5 sm:gap-2">
      <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-center space-y-0.5">
        <div class="text-[11px] font-semibold text-[var(--muted-foreground)]">🔥 市場熱度</div>
        <div class="text-base sm:text-lg font-extrabold tabular-nums ${tone(indicators.demandScore)}">${fmt(indicators.demandScore)}</div>
        <div class="text-[10px] text-[var(--muted-foreground)]">產品主流需求</div>
      </div>
      <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-center space-y-0.5">
        <div class="text-[11px] font-semibold text-[var(--muted-foreground)]">💰 價格競爭力</div>
        <div class="text-base sm:text-lg font-extrabold tabular-nums ${tone(indicators.priceCompScore)}">${fmt(indicators.priceCompScore)}</div>
        <div class="text-[10px] text-[var(--muted-foreground)]">開價 vs. 可比行情</div>
      </div>
      <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-center space-y-0.5">
        <div class="text-[11px] font-semibold text-[var(--muted-foreground)]">🎯 可比可信度</div>
        <div class="text-base sm:text-lg font-extrabold tabular-nums ${tone(indicators.confidenceScore)}">${fmt(indicators.confidenceScore)}</div>
        <div class="text-[10px] text-[var(--muted-foreground)]">${indicators.confidenceLabel ? `等級：${esc(indicators.confidenceLabel)}` : '案例樣本紮實度'}</div>
      </div>
    </div>
  `;
}

// =========================================================================
// 市調 ⇄ 銷售／開發 雙向快速跳轉（切換後自動歸零捲動位置）
// =========================================================================
function openPropDetailFromMarket(ref) {
  const r = String(ref || '');
  if (r.startsWith('listing:')) {
    ui.tab = 'sales';
    ui.salesSub = 'listing';
    ui.selectedListingId = r.slice(8);
    ui.mobileDetailOpen = true;
    render();
    resetViewScrollToTop();
  } else if (r.startsWith('dev:')) {
    ui.tab = 'dev';
    ui.devSub = 'devCase';
    ui.selectedDevId = r.slice(4);
    ui.mobileDetailOpen = true;
    render();
    resetViewScrollToTop();
  }
}

let __pendingMarketPropAnchor = false;

function scrollMarketToSelectedPropCard() {
  const applyScroll = () => {
    try {
      if (typeof document === 'undefined' || typeof window === 'undefined') return false;
      const card = document.getElementById('market-selected-prop-card');
      if (!card || typeof card.getBoundingClientRect !== 'function') return false;
      const headerEl = document.querySelector('header');
      const subBarEl = document.querySelector('#app-main .list-sticky-head');
      const headerH = headerEl && typeof headerEl.getBoundingClientRect === 'function'
        ? Math.max(0, headerEl.getBoundingClientRect().height || 0)
        : 56;
      const subBarH = subBarEl && typeof subBarEl.getBoundingClientRect === 'function'
        ? Math.max(0, subBarEl.getBoundingClientRect().height || 0)
        : 44;
      const rect = card.getBoundingClientRect();
      const scrollY = window.scrollY || window.pageYOffset || document.documentElement?.scrollTop || 0;
      const targetY = Math.max(0, Math.round(rect.top + scrollY - headerH - subBarH - 8));
      if (typeof window.scrollTo === 'function') {
        window.scrollTo(0, targetY);
      }
      return true;
    } catch (_) {
      return false;
    }
  };
  applyScroll();
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => applyScroll());
  }
  setTimeout(applyScroll, 40);
}

function jumpListingToMarket(listingId) {
  const l = getListing(listingId);
  if (!l) return;
  const h = getHouse(l.houseId);
  const dist = String(h?.district || '').trim();
  const city = normalizeTaiwanCity(h?.city || inferCityFromDistrict(dist) || '台北市');
  if (MARKET_TAIPEI_SET.has(dist)) {
    marketSandbox.scope = 'taipei';
    marketSandbox.selectedTaipeiDist = dist;
  } else if (MARKET_NTPC_SET.has(dist)) {
    marketSandbox.scope = 'ntpc';
    marketSandbox.selectedNtpcDist = dist;
  } else if (city && MARKET_TAIWAN_CITIES.includes(city)) {
    marketSandbox.scope = 'national';
    marketSandbox.selectedCity = city;
  }
  syncAnalysisDistrictFromDashboard();
  marketSandbox.calcTab = 'prop';
  marketSandbox.selectedPropRef = `listing:${l.id}`;
  marketSandbox.propSearch = '';
  marketSandbox.propSourceFilter = '全部';
  marketSandbox.propOnlyHasMarket = false;
  marketSandbox.propListScrollTop = 0;
  marketSandbox.parkingAdjust = { enabled: false, priceWan: '', ping: '' };
  __pendingMarketPropAnchor = true;
  ui.tab = 'dev';
  ui.devSub = 'market';
  ui.mobileDetailOpen = false;
  if (marketSandbox.status === 'idle') {
    loadMarketSummary(false);
  }
  render();
  scrollMarketToSelectedPropCard();
  if (marketSandbox.status === 'ready') {
    __pendingMarketPropAnchor = false;
  }
  showToast(`已帶入「${getHouseDisplayTitle(h)}」市調對照`);
}

// CRM 內部在售競品比對（僅供仲介內部研判競爭力，不對外輸出）
function findCrmActiveCompetitors(target, excludeRef = '') {
  if (!target || !Array.isArray(db?.listings)) return { totalMatches: 0, items: [], medianAskUnit: null };
  const tDist = String(target.district || '').trim();
  const tType = normalizeMarketTypeKey(target.buildingType || '');
  const tSize = toNullableNumber(target.size);
  const tPrice = toNullableNumber(target.price);
  if (!tDist || !tType || isNonResidentialMarketType(target.buildingType)) {
    return { totalMatches: 0, items: [], medianAskUnit: null };
  }

  const byHouse = new Map();
  db.listings.forEach((l) => {
    if (!['銷售中', '收斡議價中'].includes(l.status)) return;
    if (excludeRef && `listing:${l.id}` === excludeRef) return;
    if (l.syncSheet === '租賃' || /月租|租金/.test(String(l.viewingRule || ''))) return;
    const h = getHouse(l.houseId);
    if (!h) return;
    if (String(h.district || '').trim() !== tDist) return;
    if (normalizeMarketTypeKey(h.buildingType) !== tType) return;
    const ask = toNullableNumber(l.priceAsk);
    const sz = toNullableNumber(h.pingTotal);
    if (ask === null || ask <= 0 || sz === null || sz <= 0) return;
    const u = Number((ask / sz).toFixed(1));
    if (u < 15) return;
    const sizeGap = (tSize !== null && tSize > 0) ? Math.abs(sz - tSize) / tSize : 0.2;
    const priceGap = (tPrice !== null && tPrice > 0) ? Math.abs(ask - tPrice) / tPrice : 0.2;
    const rec = {
      listingId: l.id,
      houseId: h.id,
      title: getHouseDisplayTitle(h),
      source: l.source || '公司',
      priceAsk: ask,
      size: sz,
      unitPrice: u,
      age: calcHouseAge(h.builtDate),
      distScore: sizeGap * 2 + priceGap,
      sizeGap,
    };
    const prev = byHouse.get(h.id);
    if (!prev || (rec.source === '個人' && prev.source !== '個人')) {
      byHouse.set(h.id, rec);
    }
  });
  const allSame = [...byHouse.values()];

  if (!allSame.length) return { totalMatches: 0, items: [], medianAskUnit: null };
  let pool = (tSize !== null && tSize > 0) ? allSame.filter((x) => x.sizeGap <= 0.35) : allSame;
  if (pool.length < 2) pool = allSame;
  pool.sort((a, b) => a.distScore - b.distScore);

  const units = pool.map((x) => x.unitPrice).sort((a, b) => a - b);
  const mid = Math.floor(units.length / 2);
  const medianAskUnit = units.length % 2 === 1
    ? units[mid]
    : Number(((units[mid - 1] + units[mid]) / 2).toFixed(1));

  return {
    totalMatches: pool.length,
    items: pool.slice(0, 5),
    medianAskUnit,
    minAskUnit: units[0],
    maxAskUnit: units[units.length - 1],
  };
}

function renderMarketValuationPanel(val, opts = {}) {
  if (!val || val.state !== 'ready') return '';
  const isInternal = Boolean(opts.isInternal);
  const audience = (!isInternal && opts.audience === 'buyer') ? 'buyer' : 'owner';
  const confTone = val.confidence === '高'
    ? 'tint-success text-[var(--primary)]'
    : val.confidence === '中高'
      ? 'tint-primary text-[var(--primary)]'
      : val.confidence === '中'
        ? 'tint-warning text-amber-800'
        : 'tint-error text-red-700';

  const tierTone = (val.tier === 'A' || val.tier === 'AB')
    ? 'bg-[var(--primary)] text-white'
    : ['B1', 'B1B2', 'B2', 'B'].includes(val.tier)
      ? 'tint-success text-[var(--primary)] border border-primary-soft'
      : val.tier === 'C'
        ? 'tint-primary text-[var(--primary)]'
        : 'tint-muted text-[var(--muted-foreground)]';

  const t = val.totals;
  const pSplit = val.parkingSplit;
  const showParkingBox = isInternal && opts.showParkingControl !== false;
  const pCfg = marketSandbox.parkingAdjust || { enabled: false, priceWan: '', ping: '' };
  const suggestParking = val.specialFlags?.hasParkingBundle && !pCfg.enabled;
  const geo = val.targetGeo;
  const zoneBadgeHtml = (geo && geo.status === 'ready' && geo.label)
    ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap">📍 ${esc(geo.label)}${geo.ambiguous ? '・跨里待確認' : ''}</span>`
    : '';

  const parkingControlHtml = showParkingBox ? `
    <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2 text-xs">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <label class="inline-flex items-center gap-1.5 font-semibold text-[var(--foreground)] cursor-pointer select-none">
          <input type="checkbox" id="chk-market-park-split" ${pCfg.enabled ? 'checked' : ''} class="!w-3.5 !h-3.5 accent-[var(--primary)]" />
          <span>車位拆算試算（純房屋單價）</span>
        </label>
        ${suggestParking ? `<span class="text-[11px] font-semibold text-amber-700">建議開啟：小坪數含車位易拉偏單價</span>` : ''}
      </div>
      ${pCfg.enabled ? `
        <div class="grid grid-cols-2 gap-2">
          <label class="space-y-0.5 block">
            <span class="text-[11px] text-[var(--muted-foreground)]">預估車位價（萬）</span>
            <input type="number" id="inp-market-park-price" min="0" step="10" value="${esc(pCfg.priceWan)}" placeholder="例：200" class="bg-[var(--card)] !py-1 text-xs" />
          </label>
          <label class="space-y-0.5 block">
            <span class="text-[11px] text-[var(--muted-foreground)]">車位坪數（坪）</span>
            <input type="number" id="inp-market-park-ping" min="0" step="0.5" value="${esc(pCfg.ping)}" placeholder="例：8" class="bg-[var(--card)] !py-1 text-xs" />
          </label>
        </div>
        ${pSplit.active ? `
          <div class="text-[11px] text-[var(--primary)] font-semibold tabular-nums">
            ✓ 拆算後純屋坪數 ${pSplit.effSize} 坪${pSplit.effUnitPrice ? `｜純屋單價 ${pSplit.effUnitPrice} 萬/坪` : ''}（總價策略已自動加回車位 ${pSplit.priceWan} 萬）
          </div>
        ` : `<div class="text-[11px] text-[var(--muted-foreground)]">輸入預估車位價或坪數即可自動重算純房屋行情。</div>`}
      ` : ''}
    </div>
  ` : '';

  const qualityBits = [];
  if (val.tradeWindow) qualityBits.push(`資料期間：${val.tradeWindow}`);
  if (val.sampleCount > 0) qualityBits.push(`採用樣本：${val.sampleCount.toLocaleString()} 筆`);
  if (val.sameCommCount > 0) qualityBits.push(`同社區 ${val.sameCommCount} 筆`);
  if (val.sameZoneCount > 0) qualityBits.push(`同微型區 ${val.sameZoneCount} 筆`);
  if (val.excludedHardSpecialCount > 0) qualityBits.push(`排除失真交易 ${val.excludedHardSpecialCount} 筆`);
  if (val.softIncludedCount > 0) qualityBits.push(`補位增建／裝潢 ${val.softIncludedCount} 筆（降權）`);
  if (val.parkingPurifiedCount > 0) qualityBits.push(`純房拆車位 ${val.parkingPurifiedCount} 筆`);
  const qualityBarHtml = qualityBits.length ? `
    <div class="px-2.5 py-2 rounded-xl bg-[var(--background)] border border-[var(--card-border)] text-[11px] text-[var(--muted-foreground)] flex flex-wrap gap-x-2.5 gap-y-0.5 tabular-nums leading-relaxed">
      <span class="font-bold text-[var(--foreground)]">🛡 資料品質</span>
      ${qualityBits.map((b) => `<span>${esc(b)}</span>`).join('<span class="opacity-40">·</span>')}
    </div>
  ` : '';

  const compsTableHtml = val.topComps && val.topComps.length ? `
    <div class="space-y-1.5 pt-1">
      <div class="flex flex-wrap items-center justify-between gap-1 text-xs">
        <span class="font-bold text-[var(--foreground)]">📋 可比成交案例（前 ${val.topComps.length} 筆）</span>
        <span class="text-[11px] text-[var(--muted-foreground)]">已排除親友／瑕疵等失真交易並做條件微調</span>
      </div>
      <div class="rounded-xl border border-[var(--border)] bg-[var(--background)] divide-y divide-[var(--card-border)] text-[11px]">
        ${val.topComps.map((r) => {
          const c = r.comp;
          const compAddr = isInternal ? String(c.ad || c.addr || c.rd || '').trim() : String(c.rd || '').trim();
          const loc = [c.cm && (!compAddr || !compAddr.includes(c.cm)) ? c.cm : '', compAddr].filter(Boolean).join('・') || val.distLabel;
          const meta = [
            c.s ? `${c.s}坪` : '',
            c.a !== null && c.a !== undefined ? `${c.a}年` : '',
            c.fl ? `${c.fl}F${c.ft ? `/${c.ft}F` : ''}` : '',
            c.z ? `${c.z}${c.li ? `・${formatLiDisplayName(c.li)}` : ''}` : '',
            c.pk ? (r.parkingPurified ? '含車位（已拆）' : '含車位') : '',
          ].filter(Boolean).join('｜');
          const adjStr = r.adjPct === 0 ? '' : `（調 ${r.adjPct > 0 ? '+' : ''}${r.adjPct}% → ${r.adjUnit}）`;
          const totalLine = `${c.p ? `${Math.round(c.p).toLocaleString()}萬` : ''}${adjStr}`;
          const softBadges = (r.softSpecialTags || []).map((tg) => `<span class="px-1 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-800 shrink-0">${esc(tg)}</span>`).join('');
          const pkBadge = r.parkingPurified ? `<span class="px-1 py-0.5 rounded text-[9px] font-bold bg-emerald-100 text-emerald-800 shrink-0">純房</span>` : '';
          return `
            <div class="px-3 py-2.5 space-y-1">
              <div class="text-xs font-bold text-[var(--foreground)] break-words leading-snug">${esc(loc)}</div>
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <div class="flex items-center gap-1 flex-wrap min-w-0">
                  <span class="px-1.5 py-0.5 rounded text-[10px] font-bold tint-primary shrink-0">${esc(r.matchTag)}</span>
                  ${softBadges}${pkBadge}
                  <span class="text-[var(--muted-foreground)] shrink-0 tabular-nums">${esc(String(c.d || '').slice(0, 7))}</span>
                </div>
                ${totalLine ? `<div class="text-[10px] text-[var(--muted-foreground)] text-right tabular-nums shrink-0">${esc(totalLine)}</div>` : ''}
              </div>
              <div class="flex items-baseline justify-between gap-2">
                <div class="text-[var(--muted-foreground)] tabular-nums min-w-0 break-words">${esc(meta)}</div>
                <div class="font-extrabold text-[var(--primary)] text-xs shrink-0 tabular-nums whitespace-nowrap">${r.rawUnit.toFixed(1)} <span class="font-normal text-[11px] text-[var(--muted-foreground)]">萬/坪</span></div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  ` : (val.compsStatus === 'loading' ? `
    <div class="text-[11px] text-[var(--muted-foreground)] flex items-center gap-1.5">
      <span>⏳ 正在載入 ${esc(val.distLabel)} 逐筆可比成交案例（A／B 層）...</span>
    </div>
  ` : '');

  const bottomPriceNoteHtml = (isInternal && toNullableNumber(opts.bottomPrice) > 0) ? `
    <div class="p-2.5 rounded-xl bg-[var(--background)] border border-dashed border-[var(--border)] text-[11px] text-[var(--muted-foreground)] flex items-center justify-between gap-2">
      <span>🔒 屋主底價（內部談判條件，不計入市場價值）：</span>
      <b class="text-[var(--foreground)] tabular-nums">${Number(opts.bottomPrice).toLocaleString()} 萬</b>
    </div>
  ` : '';

  const strategyCardsHtml = t ? (audience === 'buyer' ? `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
      <div class="p-2.5 rounded-xl border border-primary-soft tint-success space-y-0.5">
        <div class="text-xs font-bold text-[var(--primary)]">① 積極出價參考</div>
        <div class="text-[10px] text-[var(--muted-foreground)]">實價基準 -5% ～ 0%・較具價格優勢</div>
        <div class="text-base font-extrabold text-[var(--foreground)] tabular-nums">${t.fast.totalLow.toLocaleString()} ～ ${t.fast.totalHigh.toLocaleString()} <span class="text-xs font-normal">萬</span></div>
        <div class="text-[10px] text-[var(--muted-foreground)] tabular-nums">換算 ${t.fast.unitLow.toFixed(1)} ～ ${t.fast.unitHigh.toFixed(1)} 萬/坪</div>
      </div>
      <div class="p-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] space-y-0.5">
        <div class="text-xs font-bold text-[var(--foreground)]">② 市場合理成交區間</div>
        <div class="text-[10px] text-[var(--muted-foreground)]">同類實價中位數核心區間</div>
        <div class="text-base font-extrabold text-[var(--primary)] tabular-nums">${t.fair.totalLow.toLocaleString()} ～ ${t.fair.totalHigh.toLocaleString()} <span class="text-xs font-normal">萬</span></div>
        <div class="text-[10px] text-[var(--muted-foreground)] tabular-nums">換算 ${t.fair.unitLow.toFixed(1)} ～ ${t.fair.unitHigh.toFixed(1)} 萬/坪</div>
      </div>
    </div>
  ` : `
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
      <div class="p-2.5 rounded-xl border border-primary-soft tint-success space-y-0.5">
        <div class="text-xs font-bold text-[var(--primary)]">① 快速成交價</div>
        <div class="text-[10px] text-[var(--muted-foreground)]">基準 -5% ～ 0%・縮短銷售期</div>
        <div class="text-base font-extrabold text-[var(--foreground)] tabular-nums">${t.fast.totalLow.toLocaleString()} ～ ${t.fast.totalHigh.toLocaleString()} <span class="text-xs font-normal">萬</span></div>
        <div class="text-[10px] text-[var(--muted-foreground)] tabular-nums">純屋 ${t.fast.unitLow.toFixed(1)} ～ ${t.fast.unitHigh.toFixed(1)} 萬/坪</div>
      </div>
      <div class="p-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] space-y-0.5">
        <div class="text-xs font-bold text-[var(--foreground)]">② 合理成交價</div>
        <div class="text-[10px] text-[var(--muted-foreground)]">實價中位數核心區間</div>
        <div class="text-base font-extrabold text-[var(--primary)] tabular-nums">${t.fair.totalLow.toLocaleString()} ～ ${t.fair.totalHigh.toLocaleString()} <span class="text-xs font-normal">萬</span></div>
        <div class="text-[10px] text-[var(--muted-foreground)] tabular-nums">純屋 ${t.fair.unitLow.toFixed(1)} ～ ${t.fair.unitHigh.toFixed(1)} 萬/坪</div>
      </div>
      <div class="p-2.5 rounded-xl border border-amber-300/70 bg-amber-50/70 space-y-0.5">
        <div class="text-xs font-bold text-amber-800">③ 建議銷售開價</div>
        <div class="text-[10px] text-amber-700/90">基準 +8% ～ +15%・抗性線 &gt; ${t.resist.total.toLocaleString()} 萬</div>
        <div class="text-base font-extrabold text-[var(--foreground)] tabular-nums">${t.ask.totalLow.toLocaleString()} ～ ${t.ask.totalHigh.toLocaleString()} <span class="text-xs font-normal">萬</span></div>
        <div class="text-[10px] text-[var(--muted-foreground)] tabular-nums">純屋 ${t.ask.unitLow.toFixed(1)} ～ ${t.ask.unitHigh.toFixed(1)} 萬/坪</div>
      </div>
    </div>
  `) : '';

  const isCollapsible = isInternal;
  const isOpen = !isCollapsible || Boolean(marketSandbox.valuationExpanded);
  const collapsedPreview = t
    ? `合理值 ${t.fairLow.toLocaleString()}～${t.fairHigh.toLocaleString()} 萬`
    : `中位 ${val.centerUnit.toFixed(1)} 萬/坪`;

  const bodyHtml = `
    <div class="${isCollapsible ? 'pt-3 border-t border-[var(--card-border)] ' : ''}space-y-3">
      ${t ? `
        <div class="p-3 rounded-xl tint-success border border-primary-soft flex flex-wrap items-center justify-between gap-2">
          <div>
            <div class="text-[11px] font-semibold text-[var(--muted-foreground)]">合理市場價值區間${pSplit.active ? '（含拆算後加回車位）' : ''}</div>
            <div class="text-xl sm:text-2xl font-extrabold text-[var(--primary)] tabular-nums mt-0.5">
              ${t.fairLow.toLocaleString()} ～ ${t.fairHigh.toLocaleString()} <span class="text-xs font-semibold">萬</span>
            </div>
          </div>
          <div class="text-left sm:text-right text-xs tabular-nums">
            <div class="text-[var(--muted-foreground)]">估價中心 <b class="text-[var(--foreground)] text-sm">${t.fairCenter.toLocaleString()} 萬</b></div>
            <div class="text-[11px] text-[var(--muted-foreground)]">基準中位數 <b>${val.centerUnit.toFixed(1)}</b>｜P25–75：<b>${val.p25.toFixed(1)}–${val.p75.toFixed(1)}</b> 萬/坪</div>
          </div>
        </div>
      ` : `
        <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs flex flex-wrap items-center justify-between gap-2 tabular-nums">
          <span>基準中位數 <b class="text-[var(--primary)] text-sm">${val.centerUnit.toFixed(1)} 萬/坪</b>（P25–75：${val.p25.toFixed(1)}–${val.p75.toFixed(1)}）</span>
          <span class="text-[11px] text-[var(--muted-foreground)]">填寫權狀坪數即可換算合理總價區間</span>
        </div>
      `}

      <div class="text-[11px] text-[var(--muted-foreground)] flex flex-wrap items-center gap-x-3 gap-y-0.5 leading-relaxed">
        <span>依據：${esc(val.basisSummary)}</span>
        <span>可信度說明：${esc(val.confidenceReason)}</span>
      </div>

      ${qualityBarHtml}
      ${strategyCardsHtml}
      ${parkingControlHtml}
      ${compsTableHtml}
      ${bottomPriceNoteHtml}
      ${isInternal && opts.competitorsHtml ? opts.competitorsHtml : ''}
    </div>
  `;

  if (isCollapsible) {
    const compCount = Number(opts.compCount) || 0;
    return `
      <div class="p-3.5 rounded-2xl border border-primary-soft bg-[var(--card)] ${isOpen ? 'space-y-3' : ''}">
        <button type="button" data-act="toggle-market-valuation" class="w-full text-left flex flex-wrap items-center justify-between gap-1.5 cursor-pointer select-none">
          <div class="flex items-center gap-1.5 flex-wrap min-w-0">
            <span class="text-xs font-extrabold text-[var(--primary)]">⚖ 參考價格與推薦</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${tierTone}">${esc(val.tierLabel)}</span>
            ${zoneBadgeHtml}
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${confTone}">可信度：${esc(val.confidence)}${val.confidenceScore ? ` (${val.confidenceScore}%)` : ''}</span>
            ${compCount > 0 ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold tint-muted text-[var(--foreground)]">推薦 ${compCount} 筆</span>` : ''}
          </div>
          <div class="flex items-center gap-2 shrink-0 text-[11px] font-semibold">
            ${!isOpen ? `<span class="text-[var(--foreground)] tabular-nums">${esc(collapsedPreview)}</span>` : ''}
            <span class="text-[var(--primary)] whitespace-nowrap">${isOpen ? '收合 ▴' : '展開 ▾'}</span>
          </div>
        </button>
        ${isOpen ? bodyHtml : ''}
      </div>
    `;
  }

  return `
    <div class="p-3.5 rounded-2xl border border-primary-soft bg-[var(--card)] space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-1.5">
        <div class="flex items-center gap-1.5 flex-wrap">
          <span class="text-xs font-extrabold text-[var(--primary)]">${audience === 'buyer' ? '⚖ 實價行情定位與出價參考' : '⚖ 參考定價建議（市場比較法）'}</span>
          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${tierTone}">${esc(val.tierLabel)}</span>
          ${zoneBadgeHtml}
        </div>
        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${confTone}">可信度：${esc(val.confidence)}${val.confidenceScore ? ` (${val.confidenceScore}%)` : ''}</span>
      </div>
      ${bodyHtml}
    </div>
  `;
}

function renderCrmCompetitorsCard(compRes, targetUnitPrice) {
  if (!compRes || !compRes.items || !compRes.items.length) return '';
  const vsMed = (targetUnitPrice !== null && compRes.medianAskUnit)
    ? Number((((targetUnitPrice - compRes.medianAskUnit) / compRes.medianAskUnit) * 100).toFixed(1))
    : null;
  const vsText = vsMed !== null
    ? (vsMed <= -3 ? `開價低於同區中位 ${Math.abs(vsMed)}%（具曝光優勢）` : vsMed <= 5 ? `貼近同區開價中位（${vsMed >= 0 ? '+' : ''}${vsMed}%）` : `高於同區開價中位 +${vsMed}%（需靠條件支撐）`)
    : '';
  return `
    <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2 text-xs">
      <div class="flex flex-wrap items-center justify-between gap-1">
        <span class="font-bold text-[var(--foreground)]">🏠 區域再售物件推薦 (共 ${compRes.totalMatches} 筆)</span>
        <span class="text-[11px] text-[var(--muted-foreground)] tabular-nums">同區開價中位 <b>${compRes.medianAskUnit}</b> 萬/坪</span>
      </div>
      ${vsText ? `<div class="text-[11px] font-semibold text-[var(--primary)]">・${esc(vsText)}</div>` : ''}
      <div class="rounded-lg border border-[var(--card-border)] bg-[var(--card)] divide-y divide-[var(--card-border)] text-[11px]">
        ${compRes.items.map((it) => `
          <div class="px-2.5 py-2 space-y-1">
            <div class="flex items-start gap-1.5">
              <span class="px-1.5 py-0.5 rounded text-[10px] font-semibold tint-muted shrink-0 mt-0.5">${esc(it.source)}</span>
              <button type="button" data-act="market-open-prop-detail" data-ref="listing:${esc(it.listingId)}" class="font-semibold text-[var(--primary)] hover:underline underline-offset-2 text-left break-words leading-snug cursor-pointer" title="點擊前往銷售庫存詳情">${esc(it.title)} ↗</button>
            </div>
            <div class="flex items-center justify-between gap-2 text-[11px] tabular-nums pl-0.5">
              <span class="text-[var(--muted-foreground)]">${it.size}坪${it.age !== null ? `・${it.age}年` : ''}</span>
              <span class="font-bold text-[var(--foreground)]">${it.priceAsk.toLocaleString()}萬 <span class="text-[var(--muted-foreground)] font-normal">(${it.unitPrice}萬/坪)</span></span>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function renderDevSubBar(sub) {
  const isScout = sub === 'scout';
  const isDev = sub === 'devCase';
  const isComm = sub === 'comm';
  const isMarket = sub === 'market';
  const sortDir = isDev ? ui.devSort : ui.commSort;
  const sortAct = isDev ? 'toggle-dev-sort' : 'toggle-comm-sort';
  const pillCls = (active) => `px-2 sm:px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap ${active ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}`;
  return `
    <div class="flex items-center justify-between gap-1.5">
      <div class="inline-flex bg-[var(--card)] border border-[var(--border)] rounded-lg p-0.5 shrink-0">
        <button data-act="dev-sub" data-sub="scout" class="${pillCls(isScout)}">掃街</button>
        <button data-act="dev-sub" data-sub="devCase" class="${pillCls(isDev)}">開發</button>
        <button data-act="dev-sub" data-sub="comm" class="${pillCls(isComm)}">經營</button>
        <button data-act="dev-sub" data-sub="market" class="${pillCls(isMarket)}">市調</button>
      </div>
      <div class="flex items-center gap-1 sm:gap-1.5 shrink-0">
        ${isScout ? `
          <button type="button" data-act="scout-sync" class="px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-semibold tint-primary border border-primary-soft hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] shrink-0 whitespace-nowrap" ${scoutState.inFlight ? 'disabled' : ''}>${scoutState.inFlight ? '同步中' : '<span class="sm:hidden">↻ 同步</span><span class="hidden sm:inline">↻ 同步隨手拍</span>'}</button>
          <button type="button" data-act="open-scout-settings" class="px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)] shrink-0 whitespace-nowrap"><span class="sm:hidden">⚙ 設定</span><span class="hidden sm:inline">⚙ 連線設定</span></button>
        ` : isMarket ? `
          <button type="button" data-act="open-market-share" class="px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-semibold tint-primary border border-primary-soft hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] shrink-0 whitespace-nowrap">🔗 分享</button>
          <button type="button" data-act="market-reload" class="px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)] shrink-0 whitespace-nowrap"><span class="sm:hidden">↻ 更新</span><span class="hidden sm:inline">↻ 更新行情</span></button>
        ` : `
          <button type="button" data-act="${sortAct}" class="px-2 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)] shrink-0 whitespace-nowrap" title="切換最新／最舊排序">${sortDir === 'asc' ? '↑ 最舊' : '↓ 最新'}</button>
          ${isDev
            ? `<button data-act="open-new-dev" class="px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[var(--primary)] text-[var(--primary-foreground)] shrink-0 whitespace-nowrap"><span class="sm:hidden">＋ 新增</span><span class="hidden sm:inline">＋ 新增開發</span></button>`
            : `<button data-act="open-new-comm" class="px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[var(--primary)] text-[var(--primary-foreground)] shrink-0 whitespace-nowrap"><span class="sm:hidden">＋ 社區</span><span class="hidden sm:inline">＋ 新增社區</span></button>`}
        `}
      </div>
    </div>
  `;
}

function renderMarketInlineScoreBadge(fitRes) {
  const st = fitRes?.state || 'loading';
  if (st === 'excluded') {
    const reason = fitRes.excludeReason || '非住宅／價異常';
    return `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-semibold tint-muted shrink-0 whitespace-nowrap" title="${esc(reason)}・不套用住宅行情評分">${esc(reason)}</span>`;
  }
  if (st === 'ready' && typeof fitRes.score === 'number' && Number.isFinite(fitRes.score)) {
    const s = fitRes.score;
    const cls = s >= 80 ? 'tint-success text-[var(--primary)]' : s >= 60 ? 'tint-primary' : 'tint-warning';
    return `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums shrink-0 ${cls}">${s}%</span>`;
  }
  return `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-semibold tint-muted shrink-0" title="${st === 'no_market' ? '暫無該區行情' : '待載入'}">—</span>`;
}

function renderMarketScoreTile(label, subLabel, fitRes) {
  const state = fitRes?.state || 'loading';
  const hasVal = state === 'ready' && typeof fitRes.score === 'number' && Number.isFinite(fitRes.score);
  const val = hasVal ? fitRes.score : 0;

  if (state === 'excluded') {
    const reason = fitRes.excludeReason || '非住宅／價異常';
    const desc = reason === '非住宅'
      ? '非住宅類型（土地／車位／店面辦公），不套用住宅行情評分'
      : '換算單價異常（< 15 萬/坪，疑似月租金或資料待確認），不套用住宅行情評分';
    return `
      <div class="bg-[var(--background)] border border-[var(--border)] rounded-2xl p-3.5 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-bold text-[var(--foreground)] truncate">${esc(label)}</span>
          <span class="px-2 py-0.5 rounded-full text-[11px] font-bold tint-muted shrink-0">${esc(reason)}</span>
        </div>
        <div class="flex items-baseline gap-2">
          <span class="text-2xl sm:text-3xl font-extrabold tabular-nums text-[var(--muted-foreground)]">—</span>
          <span class="text-xs font-semibold text-[var(--muted-foreground)]">未計入住宅評分</span>
        </div>
        <div class="text-[11px] text-[var(--muted-foreground)] leading-relaxed">${esc(desc)}</div>
      </div>
    `;
  }

  if (state === 'invalid') {
    const errs = Array.isArray(fitRes.errors) ? fitRes.errors : ['請檢查輸入數值'];
    return `
      <div class="tint-error border border-error-soft rounded-2xl p-3.5 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-bold text-[var(--foreground)] truncate">${esc(label)}</span>
          <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--error)] text-white shrink-0">數值有誤</span>
        </div>
        <div class="flex items-baseline gap-2">
          <span class="text-2xl sm:text-3xl font-extrabold tabular-nums text-[var(--error)]">—</span>
          <span class="text-xs font-bold text-[var(--error)]">條件數值不合理</span>
        </div>
        <div class="text-[11px] text-[var(--foreground)] leading-relaxed space-y-0.5">
          ${errs.map((e) => `<div>・${esc(e)}</div>`).join('')}
        </div>
      </div>
    `;
  }

  if (state === 'no_market') {
    const availText = (fitRes.availableDistricts || []).length
      ? `已收錄：${fitRes.availableDistricts.slice(0, 6).join('、')}${fitRes.availableDistricts.length > 6 ? ` 等 ${fitRes.availableDistricts.length} 區` : ''}`
      : '尚未載入區域行情';
    return `
      <div class="bg-[var(--background)] border border-[var(--border)] rounded-2xl p-3.5 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-bold text-[var(--foreground)] truncate">${esc(label)}</span>
          <span class="px-2 py-0.5 rounded-full text-[11px] font-bold tint-muted shrink-0">暫無行情</span>
        </div>
        <div class="flex items-baseline gap-2">
          <span class="text-2xl sm:text-3xl font-extrabold tabular-nums text-[var(--muted-foreground)]">—</span>
          <span class="text-xs font-semibold text-[var(--muted-foreground)]">尚無「${esc(fitRes.missingLabel || '該區')}」實價統計</span>
        </div>
        <div class="text-[11px] text-[var(--muted-foreground)] leading-relaxed">${esc(availText)}</div>
      </div>
    `;
  }

  const toneCls = !hasVal
    ? 'text-[var(--muted-foreground)]'
    : val >= 80
      ? 'text-[var(--primary)]'
      : val >= 60
        ? 'text-[var(--accent)]'
        : 'text-[var(--warning)]';
  const barColor = !hasVal
    ? 'var(--border)'
    : val >= 80
      ? 'var(--primary)'
      : val >= 60
        ? 'var(--accent)'
        : 'var(--warning)';
  const tagText = !hasVal ? (state === 'no_engine' ? '引擎未載入' : '待載入') : val >= 80 ? '高競爭力' : val >= 60 ? '中等' : '偏弱';
  const breakdown = String(fitRes?.breakdownText || fitRes?.detail?.breakdownText || '').trim();
  return `
    <div class="bg-[var(--background)] border border-[var(--border)] rounded-2xl p-3.5 space-y-2">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-bold text-[var(--foreground)] truncate">${esc(label)}</span>
        <span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${hasVal && val >= 80 ? 'tint-success' : hasVal && val >= 60 ? 'tint-primary' : 'tint-muted'} shrink-0">${tagText}</span>
      </div>
      <div class="flex items-baseline gap-1.5">
        <span class="text-2xl sm:text-3xl font-extrabold tabular-nums ${toneCls}">${hasVal ? `${val}%` : '—'}</span>
        <span class="text-[11px] text-[var(--muted-foreground)] truncate">${esc(subLabel)}</span>
      </div>
      <div class="w-full h-2 rounded-full bg-[var(--card)] overflow-hidden border border-[var(--card-border)]">
        <div class="h-full rounded-full transition-all duration-300" style="width:${hasVal ? val : 0}%; background:${barColor};"></div>
      </div>
      ${breakdown ? `<div class="text-[11px] font-semibold text-[var(--muted-foreground)] tabular-nums">${esc(breakdown)}</div>` : ''}
    </div>
  `;
}

function renderUnitPriceDiffBanner(insight, invalidErrors = null) {
  if (Array.isArray(invalidErrors) && invalidErrors.length > 0) {
    return `
      <div class="p-3 rounded-xl tint-error border border-error-soft text-xs text-[var(--foreground)]">
        ⚠ 請先修正數值錯誤。
      </div>
    `;
  }
  if (!insight) {
    return `
      <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--muted-foreground)]">
        填妥總價與坪數即可換算單價並對照區域行情。
      </div>
    `;
  }
  const unitText = `${insight.unitPrice.toFixed(1)} 萬/坪`;
  if (insight.refAvg === null || insight.diffPct === null) {
    return `
      <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--foreground)] space-y-1">
        <div class="flex items-center justify-between gap-2">
          <span class="font-bold">💰 換算單價</span>
          <span class="px-2 py-0.5 rounded-full text-[11px] font-bold tint-muted">暫無對照</span>
        </div>
        <div class="text-[var(--muted-foreground)]">
          換算 <b class="text-[var(--foreground)]">${unitText}</b>（尚無 ${esc(insight.distLabel)}${esc(insight.typeKey)}均價）
        </div>
      </div>
    `;
  }
  const sign = insight.diffPct >= 0 ? '+' : '';
  const absPct = Math.abs(insight.diffPct);
  const toneCls = insight.diffPct <= -3
    ? 'tint-success border-primary-soft text-[var(--primary)]'
    : insight.diffPct <= 5
      ? 'tint-primary border-primary-soft text-[var(--foreground)]'
      : 'tint-warning border-warning-soft text-[var(--foreground)]';
  const verdict = insight.diffPct < -1
    ? '具價格優勢'
    : insight.diffPct <= 5
      ? '落於行情帶內'
      : absPct >= 15
        ? '明顯高於行情，留意議價空間'
        : '略高於行情';

  const extraParts = [];
  if (insight.refMedian !== null) {
    extraParts.push(`中位數 <b>${insight.refMedian.toFixed(1)}</b>`);
  }
  if (insight.p25 !== null && insight.p75 !== null) {
    const bandLabel = insight.bandStatus === 'below'
      ? '低於 P25'
      : insight.bandStatus === 'in'
        ? '常見成交帶'
        : '高於 P75';
    extraParts.push(`P25–75：<b>${insight.p25.toFixed(1)}–${insight.p75.toFixed(1)}</b>（${bandLabel}）`);
  }

  return `
    <div class="p-3 rounded-xl border text-xs space-y-1.5 ${toneCls}">
      <div class="flex flex-wrap items-center justify-between gap-1.5">
        <span class="font-bold">💰 單價 vs. 區域同類均價</span>
        <span class="font-extrabold tabular-nums">${sign}${insight.diffPct.toFixed(1)}%</span>
      </div>
      <div class="leading-relaxed">
        <b>${unitText}</b> vs. ${esc(insight.distLabel)}${esc(insight.typeKey)} <b>${insight.refAvg.toFixed(1)} 萬/坪</b>・<b>${verdict}</b>
      </div>
      ${extraParts.length ? `
        <div class="pt-1 border-t border-black/10 text-[11px] leading-relaxed opacity-90">
          ${extraParts.join(' ｜ ')}
        </div>
      ` : ''}
    </div>
  `;
}

function renderMarketBarCard(title, rows, labelKey) {
  if (!Array.isArray(rows) || rows.length === 0) return '';
  // v1.1.5：過濾 ratio > 0 並移除排名 # 字號
  const sorted = rows
    .filter((x) => (Number(x?.ratio) || 0) > 0)
    .sort((a, b) => (Number(b.ratio) || 0) - (Number(a.ratio) || 0));
  if (!sorted.length) return '';
  const maxRatio = Math.max(1, ...sorted.map((x) => Number(x.ratio) || 0));
  return `
    <div class="p-3.5 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2.5">
      <div class="text-xs font-bold text-[var(--foreground)]">${esc(title)}</div>
      <div class="space-y-2">
        ${sorted.map((item, idx) => {
          const ratio = Number(item.ratio) || 0;
          const barPct = Math.max(4, Math.round((ratio / maxRatio) * 100));
          const barBg = idx === 0 ? 'var(--primary)' : idx === 1 ? 'var(--accent)' : '#9ec6a8';
          const lbl = item[labelKey] || item.range || item.name || item.label || '—';
          return `
            <div class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold text-[var(--foreground)]"><span class="inline-block w-4 text-[var(--muted-foreground)] tabular-nums">${idx + 1}.</span>${esc(lbl)}</span>
                <span class="font-bold tabular-nums text-[var(--foreground)]">${ratio.toFixed(1)}%</span>
              </div>
              <div class="w-full h-2 rounded-full bg-[var(--card)] border border-[var(--card-border)] overflow-hidden">
                <div class="h-full rounded-full" style="width:${barPct}%; background:${barBg};"></div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderMarketExtMetrics(distData) {
  if (!distData) return '';
  const pills = [];
  const scalarMedian = (typeof distData.medianUnitPrice === 'number' || typeof distData.medianUnitPrice === 'string')
    ? toNullableNumber(distData.medianUnitPrice)
    : toNullableNumber(distData.unitPriceMedian);
  const uRange = distData.unitPriceRange || distData.priceRangePerPing;
  if (scalarMedian !== null || uRange) {
    let rangeText = '';
    if (typeof uRange === 'string' && uRange.trim()) rangeText = uRange.trim();
    else if (uRange && typeof uRange === 'object' && (uRange.min != null || uRange.max != null)) {
      rangeText = `${uRange.min ?? '—'}–${uRange.max ?? '—'} 萬/坪`;
    }
    pills.push({
      label: '全區單價區間／中位數',
      value: [rangeText, scalarMedian !== null ? `中位數 ${scalarMedian.toFixed(1)} 萬/坪` : ''].filter(Boolean).join(' · '),
    });
  }
  const trendRaw = distData.trend ?? distData.priceTrend ?? distData.momChange ?? distData.yoyChange ?? distData.changeRate;
  if (trendRaw !== undefined && trendRaw !== null && trendRaw !== '') {
    let trendText = '';
    if (typeof trendRaw === 'number') {
      trendText = `${trendRaw >= 0 ? '▲ +' : '▼ '}${trendRaw.toFixed(1)}%`;
    } else if (typeof trendRaw === 'string') {
      trendText = trendRaw.trim();
    } else if (typeof trendRaw === 'object') {
      const parts = [];
      if (trendRaw.mom != null) parts.push(`月變動 ${Number(trendRaw.mom) >= 0 ? '+' : ''}${Number(trendRaw.mom).toFixed(1)}%`);
      if (trendRaw.yoy != null) parts.push(`年變動 ${Number(trendRaw.yoy) >= 0 ? '+' : ''}${Number(trendRaw.yoy).toFixed(1)}%`);
      if (trendRaw.label) parts.push(String(trendRaw.label));
      trendText = parts.join(' · ');
    }
    if (trendText) pills.push({ label: '前期漲跌趨勢', value: trendText });
  }
  if (!pills.length) return '';
  return `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
      ${pills.map((p) => `
        <div class="px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] flex items-center justify-between gap-2 text-xs">
          <span class="text-[var(--muted-foreground)] font-semibold">${esc(p.label)}</span>
          <span class="font-bold text-[var(--primary)] tabular-nums">${esc(p.value)}</span>
        </div>
      `).join('')}
    </div>
  `;
}

function renderMarketPropCompositeSummary(target, marketData) {
  const distHit = resolveMarketDistrictData(target?.district, marketData);
  if (!distHit || !target) return '';
  const dObj = distHit.data;
  const typeKey = normalizeMarketTypeKey(target.buildingType) || '其他';
  const sortedTypes = (Array.isArray(dObj.popularTypes) ? dObj.popularTypes : [])
    .filter((x) => (Number(x?.ratio) || 0) > 0)
    .sort((a, b) => (Number(b.ratio) || 0) - (Number(a.ratio) || 0));
  const typeHit = sortedTypes.find((x) => normalizeMarketTypeKey(x.name) === typeKey || x.name === typeKey);
  const sizeMatch = findMatchedBandRow(dObj.popularSizeRanges, target.size);
  const priceMatch = findMatchedBandRow(dObj.popularPriceRanges, target.price);

  const dims = [];
  if (typeHit) dims.push(`類型「${typeHit.name}」占比 ${Number(typeHit.ratio).toFixed(1)}%`);
  if (sizeMatch) dims.push(`坪數「${sizeMatch.row.range}」占比 ${Number(sizeMatch.row.ratio).toFixed(1)}%`);
  if (priceMatch) dims.push(`總價「${priceMatch.row.range}」占比 ${Number(priceMatch.row.ratio).toFixed(1)}%`);
  if (!dims.length) return '';
  return `
    <div class="px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-[11px] text-[var(--muted-foreground)] leading-relaxed">
      <span class="font-bold text-[var(--foreground)]">多維度行情參考：</span>${esc(dims.join(' ｜ '))}
    </div>
  `;
}

function renderMarketCalculatorBody(engineReady) {
  const tab = marketSandbox.calcTab === 'analysis' || marketSandbox.calcTab === 'sandbox' ? 'analysis' : 'prop';

  if (tab === 'prop') {
    const opts = getCrmPropertyOptionsForMarket();
    if (!opts.all.length) {
      return `<div class="p-4 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--muted-foreground)] text-center">尚無在售庫存或進行中開發案件，可切換至「市場分析」手動輸入條件。</div>`;
    }

    const q = marketSandbox.propSearch;
    const srcFilter = marketSandbox.propSourceFilter || '全部';
    const onlyMarket = Boolean(marketSandbox.propOnlyHasMarket);
    const sortMode = marketSandbox.propSort || 'default';

    const baseFiltered = opts.all.filter((o) => {
      if (onlyMarket && !o.hasMarket) return false;
      return matchMultiKeywords(o.searchFields, q);
    });
    const cntAll = baseFiltered.length;
    const cntListing = baseFiltered.filter((o) => o.sourceGroup === '庫存房源').length;
    const cntDev = baseFiltered.filter((o) => o.sourceGroup === '開發物件').length;

    const enriched = baseFiltered
      .filter((o) => srcFilter === '全部' || o.sourceGroup === srcFilter)
      .map((o, idx) => {
        const h = o.house;
        const dynAge = calcHouseAge(h.builtDate);
        const target = {
          district: h.district || '',
          road: h.addressRaw || '',
          price: o.price,
          rooms: toNullableNumber(h.rooms),
          size: toNullableNumber(h.pingTotal) > 0 ? Number(h.pingTotal) : null,
          age: dynAge,
          buildingType: h.buildingType || '',
          isRental: Boolean(o.isRental),
        };
        const fitRes = calcMarketFitWithGuard(target, 'prop');
        return { ...o, _idx: idx, _dynAge: dynAge, _target: target, _fitRes: fitRes };
      });

    const filtered = enriched.sort((a, b) => {
      const aOk = a._fitRes?.state === 'ready' && typeof a._fitRes.score === 'number';
      const bOk = b._fitRes?.state === 'ready' && typeof b._fitRes.score === 'number';
      if (sortMode === 'score_desc') {
        if (aOk !== bOk) return aOk ? -1 : 1;
        if (aOk && bOk && b._fitRes.score !== a._fitRes.score) return b._fitRes.score - a._fitRes.score;
        return a._idx - b._idx;
      }
      if (sortMode === 'score_asc') {
        if (aOk !== bOk) return aOk ? -1 : 1;
        if (aOk && bOk && a._fitRes.score !== b._fitRes.score) return a._fitRes.score - b._fitRes.score;
        return a._idx - b._idx;
      }
      return a._idx - b._idx;
    });

    let chosen = filtered.find((x) => x.ref === marketSandbox.selectedPropRef) || null;
    if (!chosen && filtered.length) {
      chosen = filtered.find((x) => x.hasMarket) || filtered[0];
      marketSandbox.selectedPropRef = chosen.ref;
    }

    let resultHtml = '';
    if (chosen) {
      const h = chosen.house;
      const dynAge = chosen._dynAge;
      const target = chosen._target;
      const fitRes = chosen._fitRes;
      const isExcluded = fitRes?.state === 'excluded';
      const floorNorm = typeof normalizeFloorPair === 'function'
        ? normalizeFloorPair(h.floor, h.floorTotal, `${chosen.title || ''} ${h.addressRaw || ''} ${h.note || ''}`)
        : { floor: toNullableNumber(h.floor), floorTotal: toNullableNumber(h.floorTotal), needsCheck: false };
      const commName = h.communityId ? (getComm(h.communityId)?.title || '') : '';
      const listingObj = chosen.group === 'listing' ? byId(db.listings, chosen.ref.slice(8)) : null;
      const bottomPrice = listingObj ? toNullableNumber(listingObj.priceBottom) : null;
      const fullTarget = {
        ...target,
        title: chosen.title,
        communityName: commName,
        addressRaw: h.addressRaw || '',
        road: extractRoadOnlyForShare(h.addressRaw || ''),
        note: h.note || '',
        parkingType: h.parkingType || '',
        parkingNote: h.parkingNote || '',
        floor: floorNorm.floor,
        floorTotal: floorNorm.floorTotal,
      };
      const priceInsight = isExcluded
        ? null
        : calcUnitPriceDiffInsight(target.price, target.size, target.district, target.buildingType, marketSandbox.data);
      const valRes = isExcluded
        ? null
        : computeMarketComparisonValuation(fullTarget, marketSandbox.data, {
            parkingAdjust: marketSandbox.parkingAdjust,
            autoFetchComps: true,
          });
      const compRes = isExcluded ? null : findCrmActiveCompetitors(fullTarget, chosen.ref);
      const effUnitForComp = valRes?.parkingSplit?.active
        ? valRes.parkingSplit.effUnitPrice
        : (priceInsight ? Number(priceInsight.unitPrice.toFixed(1)) : null);
      const competitorsHtml = isExcluded ? '' : renderCrmCompetitorsCard(compRes, effUnitForComp);
      const compCount = compRes?.totalMatches || 0;
      const threeInd = (!isExcluded && valRes && valRes.state === 'ready')
        ? computeThreeMarketIndicators(fullTarget, marketSandbox.data, valRes)
        : null;
      const threeIndHtml = threeInd ? renderThreeMarketIndicatorsRow(threeInd) : '';
      const topoGeo = valRes?.targetGeo;
      const topoInlineHtml = (topoGeo && topoGeo.status === 'ready' && topoGeo.label)
        ? `<span>微型分區：<b class="text-[var(--primary)]">${esc(topoGeo.label)}${topoGeo.ambiguous ? '（跨里待確認）' : ''}</b></span>`
        : '';
      const valuationHtml = (valRes && valRes.state === 'ready')
        ? renderMarketValuationPanel(valRes, { isInternal: true, listingId: listingObj?.id || '', bottomPrice, competitorsHtml, compCount })
        : (competitorsHtml ? `
          <div class="p-3.5 rounded-2xl border border-primary-soft bg-[var(--card)] ${marketSandbox.valuationExpanded ? 'space-y-3' : ''}">
            <button type="button" data-act="toggle-market-valuation" class="w-full text-left flex flex-wrap items-center justify-between gap-1.5 cursor-pointer select-none">
              <div class="flex items-center gap-1.5 flex-wrap min-w-0">
                <span class="text-xs font-extrabold text-[var(--primary)]">⚖ 參考價格與推薦</span>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold tint-muted text-[var(--foreground)]">推薦 ${compCount} 筆</span>
              </div>
              <span class="text-[11px] font-semibold text-[var(--primary)] whitespace-nowrap">${marketSandbox.valuationExpanded ? '收合 ▴' : '展開 ▾'}</span>
            </button>
            ${marketSandbox.valuationExpanded ? `<div class="pt-3 border-t border-[var(--card-border)]">${competitorsHtml}</div>` : ''}
          </div>
        ` : '');
      const compositeHtml = isExcluded ? '' : renderMarketPropCompositeSummary(target, marketSandbox.data);
      const specialFlagsHtml = isExcluded
        ? ''
        : renderSpecialPropertyFlagsTip(detectPropertySpecialFlags(fullTarget));
      const highAgeHtml = isExcluded ? '' : renderHighAgePracticalTip(dynAge);

      resultHtml = `
        <div class="pt-1 space-y-2.5">
          <div id="market-selected-prop-card" class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs flex flex-wrap gap-x-3 gap-y-1 text-[var(--muted-foreground)]">
            <button type="button" data-act="market-open-prop-detail" data-ref="${esc(chosen.ref)}" class="font-bold text-[var(--primary)] hover:underline underline-offset-2 inline-flex items-center gap-1 text-left w-full sm:w-auto cursor-pointer" title="${chosen.group === 'listing' ? '點擊前往銷售庫存該筆物件詳情' : '點擊前往開發追蹤該筆物件詳情'}">
              <span>📌 ${esc(chosen.title)}</span>
              <span class="text-[11px] font-semibold opacity-75">↗</span>
            </button>
            <span>來源：<b class="text-[var(--foreground)]">${esc(chosen.sourceLabel)}</b></span>
            <span>區域：<b class="text-[var(--foreground)]">${esc(`${chosen.city}${chosen.district}` || '未填')}</b></span>
            ${topoInlineHtml}
            ${commName ? `<span>社區：<b class="text-[var(--foreground)]">${esc(commName)}</b></span>` : ''}
            <span>類型：<b class="text-[var(--foreground)]">${esc(h.buildingType || '未填')}</b></span>
            <span>總價：<b class="text-[var(--foreground)]">${target.price !== null ? `${target.price} 萬` : '未填'}</b></span>
            <span>權狀：<b class="text-[var(--foreground)]">${target.size !== null ? `${target.size} 坪` : '未填'}</b></span>
            <span>格局：<b class="text-[var(--foreground)]">${target.rooms !== null ? `${target.rooms} 房` : '未填'}</b></span>
            <span>樓層：<b class="text-[var(--foreground)]">${floorNorm.floor !== null ? `${floorNorm.floor}F${floorNorm.floorTotal !== null ? `/${floorNorm.floorTotal}F` : ''}${floorNorm.needsCheck ? '（待核對）' : ''}` : '未填'}</b></span>
            <span>屋齡：<b class="text-[var(--foreground)]">${dynAge !== null ? `約 ${dynAge} 年` : (h.builtDate ? esc(h.builtDate) : '未填')}</b></span>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5 items-stretch">
            ${renderMarketScoreTile('實戰行情評分', `${fitRes.matchedDistrict || h.district || ''}・規格 60%＋單價 40%＋屋齡修正`, fitRes)}
            <div class="flex flex-col justify-center">
              ${isExcluded
                ? `<div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--muted-foreground)]">${fitRes.excludeReason === '非住宅' ? '非住宅產品不進行住宅均價對照。' : '開價／單價異常（疑似月租金），略過住宅均價對照。'}</div>`
                : renderUnitPriceDiffBanner(priceInsight)}
            </div>
          </div>
          ${threeIndHtml}
          ${compositeHtml}
          ${specialFlagsHtml}
          ${highAgeHtml}
          ${valuationHtml}
        </div>
      `;
    }

    return `
      <div class="space-y-3">
        <div class="flex items-center gap-1.5">
          <div class="relative flex-1 min-w-0">
            <input id="search-market-prop" type="search" value="${esc(q)}" placeholder="搜尋案名、地址、區域、類型" class="bg-[var(--background)] pr-8 text-xs" />
            ${q ? `<button type="button" data-act="market-clear-prop-search" class="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] px-1" title="清除搜尋">✕</button>` : ''}
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex items-center gap-1 overflow-x-auto no-scrollbar">
            ${[
              ['全部', cntAll],
              ['庫存房源', cntListing],
              ['開發物件', cntDev],
            ].map(([lbl, cnt]) => `
              <button type="button" data-act="market-prop-src" data-val="${esc(lbl)}" class="px-2.5 py-1 rounded-full font-semibold whitespace-nowrap border transition ${srcFilter === lbl ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]' : 'bg-[var(--background)] text-[var(--muted-foreground)] border-[var(--border)] hover:border-[var(--primary)]'}">
                ${esc(lbl)} (${cnt})
              </button>
            `).join('')}
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <div class="inline-flex bg-[var(--background)] border border-[var(--border)] rounded-lg p-0.5 text-[11px]">
              ${[
                ['default', '預設'],
                ['score_desc', '高分優先'],
                ['score_asc', '低分優先'],
              ].map(([m, lbl]) => `
                <button type="button" data-act="market-prop-sort" data-val="${m}" class="px-2 py-0.5 rounded-md font-semibold whitespace-nowrap ${sortMode === m ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}">${lbl}</button>
              `).join('')}
            </div>
            <label class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--muted-foreground)] cursor-pointer select-none whitespace-nowrap">
              <input id="chk-market-prop-only" type="checkbox" ${onlyMarket ? 'checked' : ''} class="!w-3.5 !h-3.5 accent-[var(--primary)]" />
              只看有行情區
            </label>
          </div>
        </div>

        <div class="rounded-xl border border-[var(--border)] bg-[var(--background)] overflow-hidden">
          <div class="px-3 py-1.5 border-b border-[var(--card-border)] flex items-center justify-between text-[11px] text-[var(--muted-foreground)]">
            <span>挑選物件</span>
            <span class="font-semibold tabular-nums">符合 ${filtered.length} / 共 ${opts.all.length} 筆</span>
          </div>
          ${filtered.length ? `
            <div id="market-prop-list" class="max-h-56 overflow-y-auto divide-y divide-[var(--card-border)]">
              ${filtered.map((o) => {
                const isSel = chosen && o.ref === chosen.ref;
                return `
                  <button type="button" data-act="market-sel-prop" data-ref="${esc(o.ref)}" class="w-full text-left px-3 py-2 flex items-center justify-between gap-2 transition ${isSel ? 'bg-[var(--primary-light)]' : 'bg-[var(--card)] hover:bg-[var(--background)]'}">
                    <div class="min-w-0 flex-1 space-y-0.5">
                      <div class="flex items-center gap-1.5 min-w-0">
                        <span class="px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${o.srcTone}">${esc(o.srcBadge)}</span>
                        <span class="text-xs font-bold text-[var(--foreground)] truncate">${esc(o.title)}</span>
                      </div>
                      <div class="text-[11px] text-[var(--muted-foreground)] flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                        <span>${esc(o.district || '未填區')}</span>
                        ${o.house.buildingType ? `<span>${esc(o.house.buildingType)}</span>` : ''}
                        <span class="font-semibold text-[var(--foreground)]">${esc(o.priceText)}</span>
                        <span>${esc(o.pingText)}</span>
                      </div>
                    </div>
                    <div class="flex items-center gap-2 shrink-0">
                      ${renderMarketInlineScoreBadge(o._fitRes)}
                      <span class="w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${isSel ? 'border-[var(--primary)]' : 'border-[var(--border)]'}">
                        ${isSel ? `<span class="w-2 h-2 rounded-full bg-[var(--primary)]"></span>` : ''}
                      </span>
                    </div>
                  </button>
                `;
              }).join('')}
            </div>
          ` : `
            <div class="p-4 text-center text-xs text-[var(--muted-foreground)]">
              無符合條件物件
            </div>
          `}
        </div>

        ${resultHtml}
      </div>
    `;
  }

  // tab === 'analysis' ([ 市場分析 ]) — 聚焦主力定位、價格帶策略與實戰變數提醒
  const p = marketSandbox.prop;
  const pTarget = buildSandboxPropTarget();
  const sandboxTypeOpts = MARKET_BUILDING_TYPES;

  return `
    <div class="space-y-3">
      <div class="flex flex-wrap items-center justify-end gap-1.5">
        <button type="button" id="btn-market-hot-preset" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold tint-primary border border-primary-soft hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] whitespace-nowrap">✨ 帶入目前看板區域最熱門</button>
        <button type="button" id="btn-market-reset" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)] whitespace-nowrap">↺ 清空條件</button>
        <button type="button" id="btn-market-calc" class="px-3.5 py-1.5 rounded-lg text-xs font-bold btn-primary whitespace-nowrap">🔍 更新分析</button>
      </div>

      <div id="market-sandbox-result" class="space-y-3">
        ${renderMarketSandboxAnalysisWithAdvice(pTarget, marketSandbox.data)}
      </div>

      <div class="p-3.5 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2.5">
        <div class="text-xs font-bold text-[var(--primary)]">🏠 分析條件</div>
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
          <label class="space-y-1 block">
            <span class="text-[var(--muted-foreground)]">行政區</span>
            <input data-ms-prop="district" type="text" value="${esc(p.district)}" placeholder="行政區" class="bg-[var(--card)]" />
          </label>
          <label class="space-y-1 block col-span-1 sm:col-span-2">
            <span class="text-[var(--muted-foreground)]">路段</span>
            <input data-ms-prop="road" type="text" value="${esc(p.road)}" placeholder="路段" class="bg-[var(--card)]" />
          </label>
          <label class="space-y-1 block">
            <span class="text-[var(--muted-foreground)]">總價</span>
            <input data-ms-prop="price" type="number" min="1" step="10" value="${esc(p.price)}" placeholder="萬" class="bg-[var(--card)]" />
          </label>
          <label class="space-y-1 block">
            <span class="text-[var(--muted-foreground)]">房數</span>
            <input data-ms-prop="rooms" type="number" step="1" min="0" max="50" value="${esc(p.rooms)}" placeholder="房" class="bg-[var(--card)]" />
          </label>
          <label class="space-y-1 block">
            <span class="text-[var(--muted-foreground)]">坪數</span>
            <input data-ms-prop="size" type="number" min="0.1" step="0.1" value="${esc(p.size)}" placeholder="坪" class="bg-[var(--card)]" />
          </label>
          <label class="space-y-1 block">
            <span class="text-[var(--muted-foreground)]">屋齡</span>
            <input data-ms-prop="age" type="number" step="1" min="0" max="120" value="${esc(p.age)}" placeholder="年" class="bg-[var(--card)]" />
          </label>
          <label class="space-y-1 block col-span-1 sm:col-span-2">
            <span class="text-[var(--muted-foreground)]">建物類型</span>
            <select data-ms-prop="buildingType" class="bg-[var(--card)]">
              ${sandboxTypeOpts.map((t) => `<option value="${esc(t)}" ${p.buildingType === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
            </select>
          </label>
        </div>
      </div>
    </div>
  `;
}

function renderMarketPanel() {
  if (marketSandbox.status === 'idle') {
    setTimeout(() => loadMarketSummary(false), 0);
  }
  const engineReady = Boolean(typeof window !== 'undefined' && window.CCLinMarketEngine);

  const data = marketSandbox.data;
  const view = resolveMarketDashboardSelection(data);
  const distData = view.summary;
  const avgUnitPrice = (distData && distData.avgUnitPrice) || {};
  const medianUnitPrice = (distData && distData.medianUnitPrice && typeof distData.medianUnitPrice === 'object') ? distData.medianUnitPrice : {};
  const priceRangeP25P75 = (distData && distData.priceRangeP25P75 && typeof distData.priceRangeP25P75 === 'object') ? distData.priceRangeP25P75 : {};
  const availTypes = getAvailableBuildingTypesForSummary(distData);
  const quickChips = getAvailableMarketQuickChips(data);
  const refWindowLabel = formatMarketRefWindowLabel(data, distData);
  const activeCalcTab = marketSandbox.calcTab === 'analysis' || marketSandbox.calcTab === 'sandbox' ? 'analysis' : 'prop';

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

  return `
    <div class="space-y-4">
      <div class="list-sticky-head -mx-3 px-3 sm:-mx-5 sm:px-5 -mt-1.5 pt-1.5 pb-2 space-y-2 border-b border-[var(--card-border)]">
        ${renderDevSubBar('market')}
      </div>

      <!-- (A) 市場行情看板（台北｜新北｜全國） -->
      <section class="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-4 space-y-3.5 shadow-[0_8px_24px_rgba(0,0,0,0.04)]">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="px-2 py-0.5 rounded-md text-[11px] font-bold tint-primary shrink-0">A. 市場行情看板</span>
            <h2 class="font-bold text-sm sm:text-base text-[var(--foreground)] truncate">${esc(view.title)}</h2>
          </div>
          ${data?.updatedAt ? `<span id="market-updated-at" class="text-[11px] font-semibold text-[var(--muted-foreground)] tabular-nums shrink-0">更新時間：${esc(data.updatedAt)}</span>` : ''}
        </div>

        <!-- 層級切換 ＋ 區域下拉 ＋ 資料引用時間與樣本數 -->
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2">
            <div class="inline-flex bg-[var(--background)] border border-[var(--border)] rounded-xl p-0.5 text-xs shrink-0">
              ${[
                ['taipei', '台北'],
                ['ntpc', '新北'],
                ['national', '全國'],
              ].map(([sc, lbl]) => `
                <button type="button" data-act="market-scope" data-scope="${sc}" class="px-3 py-1 rounded-lg font-bold whitespace-nowrap ${view.scope === sc ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}">${lbl}</button>
              `).join('')}
            </div>
            <select id="sel-market-area" class="!w-auto !py-1.5 !px-2.5 text-xs font-semibold bg-[var(--background)] max-w-full">
              ${view.options.map((opt) => {
                const suffix = opt.count > 0 ? `（${opt.count.toLocaleString()} 筆）` : '（尚無資料）';
                return `<option value="${esc(opt.value)}" ${opt.value === view.selected ? 'selected' : ''}>${esc(opt.label)}${suffix}</option>`;
              }).join('')}
            </select>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            ${refWindowLabel ? `<span id="market-ref-period" class="px-2 py-0.5 rounded-full text-[11px] font-semibold tint-muted tabular-nums">資料引用：${esc(refWindowLabel)}</span>` : ''}
            ${distData ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold tint-primary tabular-nums">樣本 ${Number(distData.sampleCount || 0).toLocaleString()} 筆</span>` : ''}
          </div>
        </div>

        ${marketSandbox.status === 'loading' ? `
          <div class="p-6 text-center text-xs text-[var(--muted-foreground)] bg-[var(--background)] rounded-xl border border-[var(--border)]">
            載入行情中...
          </div>
        ` : marketSandbox.status === 'error' ? `
          <div class="p-4 rounded-xl tint-error border border-error-soft text-xs flex flex-wrap items-center justify-between gap-2">
            <span>無法載入行情：${esc(marketSandbox.error || '連線異常')}</span>
            <button type="button" data-act="market-reload" class="px-3 py-1 rounded-lg font-bold bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] hover:border-[var(--primary)]">重試</button>
          </div>
        ` : distData ? `
          <!-- 參考單價（依實際資料動態渲染，有值才顯示、無值不留空白格） -->
          ${availTypes.length ? `
            <div class="space-y-1.5">
              <div class="text-xs font-bold text-[var(--foreground)]">💰 參考單價（萬／坪）</div>
              <div class="grid ${typeGridCls} gap-1.5 sm:gap-2">
                ${availTypes.map((t, idx) => {
                  const avgVal = toNullableNumber(avgUnitPrice[t]);
                  const medVal = toNullableNumber(medianUnitPrice[t]);
                  const pObj = priceRangeP25P75[t];
                  const p25 = pObj ? toNullableNumber(pObj.p25) : null;
                  const p75 = pObj ? toNullableNumber(pObj.p75) : null;
                  const spanLast = availTypes.length > 2 && availTypes.length % 2 === 1 && idx === availTypes.length - 1;
                  const hasSub = (medVal !== null && medVal > 0) || (p25 !== null && p75 !== null && p25 > 0);
                  return `
                    <div class="${spanLast ? 'col-span-2 sm:col-span-1 py-2.5 px-3' : 'p-2.5 sm:p-3'} rounded-xl border ${idx === 0 ? 'border-primary-soft tint-success' : 'border-[var(--border)] bg-[var(--background)]'} space-y-1">
                      <div class="${spanLast ? 'flex items-center justify-between sm:block' : ''}">
                        <div class="text-xs font-semibold text-[var(--muted-foreground)]">${esc(t)}</div>
                        <div class="text-base sm:text-lg font-extrabold tabular-nums ${idx === 0 ? 'text-[var(--primary)]' : 'text-[var(--foreground)]'}">${avgVal !== null && avgVal > 0 ? `${avgVal.toFixed(1)}` : '—'} <span class="text-[11px] font-medium text-[var(--muted-foreground)]">萬/坪</span></div>
                      </div>
                      ${hasSub ? `
                        <div class="pt-1 border-t border-black/5 text-[10px] sm:text-[11px] text-[var(--muted-foreground)] leading-snug tabular-nums ${spanLast ? 'flex flex-wrap gap-x-3 sm:block' : 'space-y-0.5'}">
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

          ${barCards.length ? `
            <div class="rounded-xl border border-[var(--border)] bg-[var(--background)] ${marketSandbox.chartsExpanded ? 'p-3 space-y-2.5' : 'px-3 py-2'}">
              <button type="button" data-act="toggle-market-charts" class="w-full text-left flex items-center justify-between gap-2 cursor-pointer select-none">
                <div class="flex items-center gap-1.5 min-w-0">
                  <span class="text-xs font-bold text-[var(--foreground)]">📊 詳細圖表</span>
                  <span class="text-[11px] text-[var(--muted-foreground)] truncate">建物類型・坪數帶・總價帶占比</span>
                </div>
                <span class="text-[11px] font-semibold text-[var(--primary)] whitespace-nowrap shrink-0">${marketSandbox.chartsExpanded ? '收合 ▴' : '展開 ▾'}</span>
              </button>
              ${marketSandbox.chartsExpanded ? `<div class="pt-2 border-t border-[var(--card-border)] grid grid-cols-1 md:grid-cols-2 gap-3">${barCards.join('')}</div>` : ''}
            </div>
          ` : ''}
          ${(data?.quality || data?.version) ? `
            <div class="pt-1 text-[10px] text-[var(--muted-foreground)] flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
              ${data?.quality ? `<span>數據提純：排除 ${Number(data.quality.rejectedAnomalyCount || 0).toLocaleString()} 筆</span>` : ''}
              ${(data?.quality && data?.version) ? `<span class="opacity-50">｜</span>` : ''}
              ${data?.version ? `<span>市調引擎：v${esc(data.version)}</span>` : ''}
            </div>
          ` : ''}
        ` : `
          <div class="p-5 text-center space-y-2.5 bg-[var(--background)] rounded-xl border border-[var(--border)]">
            <div class="text-xs font-bold text-[var(--foreground)]">尚無「${esc(view.title)}」實價登錄統計資料</div>
            ${quickChips.length ? `
              <div class="pt-1 flex flex-wrap items-center justify-center gap-1.5">
                <span class="text-[11px] text-[var(--muted-foreground)]">目前已收錄：</span>
                ${quickChips.slice(0, 8).map((c) => `
                  <button type="button" data-act="market-jump-area" data-scope="${c.scope}" data-val="${esc(c.val)}" class="px-2.5 py-1 rounded-full text-[11px] font-semibold tint-primary border border-primary-soft hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] transition">
                    ${esc(c.label)}（${c.count.toLocaleString()}）
                  </button>
                `).join('')}
              </div>
            ` : ''}
          </div>
        `}
      </section>

      <!-- (B) 物件比對與市場分析（物件｜市場分析） -->
      <section class="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-4 space-y-3.5 shadow-[0_8px_24px_rgba(0,0,0,0.04)]">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <span class="px-2 py-0.5 rounded-md text-[11px] font-bold tint-primary">B. 行情對照</span>
          </div>
          <div class="inline-flex bg-[var(--background)] border border-[var(--border)] rounded-xl p-0.5 text-xs">
            <button type="button" data-act="market-calc-tab" data-tab="prop" class="px-3 py-1 rounded-lg font-bold whitespace-nowrap ${activeCalcTab === 'prop' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}">物件</button>
            <button type="button" data-act="market-calc-tab" data-tab="analysis" class="px-3 py-1 rounded-lg font-bold whitespace-nowrap ${activeCalcTab === 'analysis' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}">市場分析</button>
          </div>
        </div>

        ${!engineReady && activeCalcTab === 'prop' ? `
          <div class="p-3 rounded-xl tint-warning border border-warning-soft text-xs">
            ⚠ 尚未偵測到算分引擎（<code>scoring.js</code>），請確認網路連線。
          </div>
        ` : ''}

        ${renderMarketCalculatorBody(engineReady)}
      </section>
    </div>
  `;
}

// =========================================================================
// 9B. 市調極簡分享連結與 LINE 文字摘要（唯讀、零底價／聯絡人外洩）
// =========================================================================
function encodeMarketSharePayload(obj) {
  const jsonStr = JSON.stringify(obj);
  if (typeof TextEncoder !== 'undefined' && typeof btoa === 'function') {
    const bytes = new TextEncoder().encode(jsonStr);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }
  return encodeURIComponent(jsonStr);
}

function decodeMarketSharePayload(encoded) {
  const raw = String(encoded || '').trim();
  if (!raw) return null;
  try {
    if (raw.startsWith('%7B') || raw.startsWith('{')) {
      return JSON.parse(decodeURIComponent(raw));
    }
    if (typeof atob === 'function' && typeof TextDecoder !== 'undefined') {
      const b64 = raw.replace(/-/g, '+').replace(/_/g, '/');
      const pad = b64.length % 4 ? '='.repeat(4 - (b64.length % 4)) : '';
      const bin = atob(b64 + pad);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
      return JSON.parse(new TextDecoder().decode(bytes));
    }
  } catch (_) {}
  return null;
}

function resolveMarketAreaSummaryByScope(scope, area, marketData) {
  if (!marketData) return { scope, area, title: area || '', summary: null, options: [] };
  const prevScope = marketSandbox.scope;
  const prevTp = marketSandbox.selectedTaipeiDist;
  const prevNt = marketSandbox.selectedNtpcDist;
  const prevCity = marketSandbox.selectedCity;
  try {
    marketSandbox.scope = scope === 'ntpc' || scope === 'national' ? scope : 'taipei';
    if (marketSandbox.scope === 'taipei' && area) marketSandbox.selectedTaipeiDist = area;
    else if (marketSandbox.scope === 'ntpc' && area) marketSandbox.selectedNtpcDist = area;
    else if (marketSandbox.scope === 'national' && area) marketSandbox.selectedCity = area;
    return resolveMarketDashboardSelection(marketData);
  } finally {
    marketSandbox.scope = prevScope;
    marketSandbox.selectedTaipeiDist = prevTp;
    marketSandbox.selectedNtpcDist = prevNt;
    marketSandbox.selectedCity = prevCity;
  }
}

function extractRoadOnlyForShare(rawAddr) {
  let s = sanitizeShareText(rawAddr || '').replace(/\s+/g, '');
  if (!s) return '';
  // 先去掉前置縣市與行政區（避免與「區域」重複）
  s = s.replace(/^(?:[台臺](?:北|中|南|東)|新北|桃園|新竹|基隆|嘉義|高雄|苗栗|彰化|南投|雲林|屏東|宜蘭|花蓮|澎湖|金門|連江)[市縣]/, '');
  s = s.replace(/^[\u4e00-\u9fa5]{1,3}[區鄉鎮市](?=[\u4e00-\u9fa5])/, '');
  // 優先擷取「XX大道／路／街（＋X段）」，嚴格去掉巷、弄、號、樓、室、之
  const roadMatch = s.match(/^([\u4e00-\u9fa5A-Za-z0-9]+?(?:大道|路|街)(?:[一二三四五六七八九十0-9]+段)?)/);
  if (roadMatch && roadMatch[1]) {
    return roadMatch[1].trim();
  }
  // 若無路／街／大道（如鄉鎮地段），仍剝除巷／弄／號／樓／F／地號等精確門牌資訊
  const stripped = s
    .replace(/\d+巷.*$/, '')
    .replace(/\d+弄.*$/, '')
    .replace(/\d+[-之]?\d*地?號.*$/, '')
    .replace(/(?:B?\d+|[一二三四五六七八九十]+)(?:樓|F|f).*$/, '')
    .trim();
  return stripped;
}

function getSelectedPropPublicCaseForShare() {
  const opts = getCrmPropertyOptionsForMarket();
  const chosen = opts.all.find((x) => x.ref === marketSandbox.selectedPropRef)
    || opts.all.find((x) => x.hasMarket)
    || opts.all[0]
    || null;
  if (!chosen) return null;
  const h = chosen.house || {};
  const dynAge = calcHouseAge(h.builtDate);
  const commName = h.communityId ? (getComm(h.communityId)?.title || '') : '';
  const floorNorm = typeof normalizeFloorPair === 'function'
    ? normalizeFloorPair(h.floor, h.floorTotal, `${chosen.title || ''} ${h.addressRaw || ''} ${h.note || ''}`)
    : { floor: toNullableNumber(h.floor), floorTotal: toNullableNumber(h.floorTotal) };
  // 嚴格白名單：僅含公開規格與路段（不含精確巷弄門牌號、底價、聯絡人、電話、LINE 或內部備註）
  return {
    title: sanitizeShareText(chosen.title || ''),
    communityName: sanitizeShareText(commName),
    city: chosen.city || '',
    district: h.district || '',
    road: extractRoadOnlyForShare(h.addressRaw || ''),
    buildingType: h.buildingType || '',
    parkingType: h.parkingType && h.parkingType !== '無' ? h.parkingType : '',
    price: chosen.price,
    size: toNullableNumber(h.pingTotal) > 0 ? Number(h.pingTotal) : null,
    rooms: toNullableNumber(h.rooms),
    floor: floorNorm.floor,
    floorTotal: floorNorm.floorTotal,
    age: dynAge,
    isRental: Boolean(chosen.isRental),
  };
}

function getAnalysisPublicCaseForShare(fallbackArea) {
  const t = buildSandboxPropTarget();
  return {
    title: `${t.district || fallbackArea || ''} 市場分析條件`.trim(),
    district: t.district || fallbackArea || '',
    road: extractRoadOnlyForShare(t.road || ''),
    buildingType: t.buildingType || '電梯大樓',
    price: t.price,
    size: t.size,
    rooms: t.rooms,
    age: t.age,
  };
}

function getAgeDiscountFactor(age) {
  const a = toNullableNumber(age);
  if (a === null || a < 0) return 1.00;
  if (a >= 40) return 0.85;
  if (a >= 35) return 0.90;
  if (a >= 30) return 0.95;
  return 1.00;
}

function calcPricingAdviceBands(refAvgUnitPrice, sizePing, age = null) {
  const rawAvg = toNullableNumber(refAvgUnitPrice);
  const sz = toNullableNumber(sizePing);
  if (rawAvg === null || rawAvg <= 0 || sz === null || sz <= 0) return null;
  const ageVal = toNullableNumber(age);
  const ageDiscountFactor = getAgeDiscountFactor(ageVal);
  const baseUnitPrice = rawAvg * ageDiscountFactor;
  const sweetUnitLow = baseUnitPrice * 0.95;
  const sweetUnitHigh = baseUnitPrice;
  const negoUnitLow = baseUnitPrice * 1.10;
  const negoUnitHigh = baseUnitPrice * 1.15;
  const resistUnit = baseUnitPrice * 1.15;
  return {
    size: sz,
    refAvg: rawAvg,
    age: ageVal,
    ageDiscountFactor,
    baseUnitPrice,
    sweet: {
      unitLow: sweetUnitLow,
      unitHigh: sweetUnitHigh,
      totalLow: Math.round(sweetUnitLow * sz),
      totalHigh: Math.round(sweetUnitHigh * sz),
    },
    nego: {
      unitLow: negoUnitLow,
      unitHigh: negoUnitHigh,
      totalLow: Math.round(negoUnitLow * sz),
      totalHigh: Math.round(negoUnitHigh * sz),
    },
    resist: {
      unit: resistUnit,
      total: Math.round(resistUnit * sz),
    },
  };
}

function calcMarketPriceAdviceAnchors(sizePing, districtName, buildingType, marketData, isRental = false, age = null) {
  if (isRental === true || isNonResidentialMarketType(buildingType)) return null;
  const sz = toNullableNumber(sizePing);
  if (sz === null || sz <= 0) return null;
  const areaHit = resolveMarketAreaForAnalysis(districtName, marketData);
  const typeKey = normalizeMarketTypeKey(buildingType) || '其他';
  const dObj = areaHit?.data || null;
  const refAvg = dObj?.avgUnitPrice ? toNullableNumber(dObj.avgUnitPrice[typeKey]) : null;
  const bands = calcPricingAdviceBands(refAvg, sz, age);
  if (!bands) return null;
  return {
    ...bands,
    distLabel: areaHit ? areaHit.label : (districtName || '該區'),
    typeKey,
  };
}

function renderMarketPriceAdviceCards(anchors) {
  if (!anchors) return '';
  const hasAgeDiscount = anchors.ageDiscountFactor < 1;
  const basisNote = hasAgeDiscount
    ? `依 ${esc(anchors.distLabel)} ${esc(anchors.typeKey)}均價 ${anchors.refAvg.toFixed(1)} 萬/坪 × 屋齡折減 ${anchors.ageDiscountFactor.toFixed(2)}（${anchors.baseUnitPrice.toFixed(1)} 萬/坪）× ${anchors.size} 坪換算`
    : `依 ${esc(anchors.distLabel)} ${esc(anchors.typeKey)}均價 ${anchors.refAvg.toFixed(1)} 萬/坪 × ${anchors.size} 坪換算`;
  return `
    <div class="space-y-2 pt-1">
      <div class="flex flex-wrap items-center justify-between gap-1 text-xs">
        <span class="font-bold text-[var(--primary)]">💡 參考定價建議</span>
        <span class="text-[11px] text-[var(--muted-foreground)] tabular-nums">${basisNote}</span>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div class="p-3 rounded-xl border border-primary-soft tint-success space-y-1">
          <div class="text-xs font-bold text-[var(--primary)]">搶手甜蜜價</div>
          <div class="text-[11px] text-[var(--muted-foreground)]">${hasAgeDiscount ? '折減基準' : '均價'} -5% ～ 0%</div>
          <div class="text-base font-extrabold text-[var(--foreground)] tabular-nums">${anchors.sweet.totalLow.toLocaleString()} ～ ${anchors.sweet.totalHigh.toLocaleString()} <span class="text-xs font-normal">萬</span></div>
          <div class="text-[11px] text-[var(--muted-foreground)] tabular-nums">單價 ${anchors.sweet.unitLow.toFixed(1)} ～ ${anchors.sweet.unitHigh.toFixed(1)} 萬/坪</div>
        </div>
        <div class="p-3 rounded-xl border border-amber-300/70 bg-amber-50/70 space-y-1">
          <div class="text-xs font-bold text-amber-800">合理議價上限</div>
          <div class="text-[11px] text-amber-700/90">${hasAgeDiscount ? '折減基準' : '均價'} +10% ～ +15%</div>
          <div class="text-base font-extrabold text-[var(--foreground)] tabular-nums">${anchors.nego.totalLow.toLocaleString()} ～ ${anchors.nego.totalHigh.toLocaleString()} <span class="text-xs font-normal">萬</span></div>
          <div class="text-[11px] text-[var(--muted-foreground)] tabular-nums">單價 ${anchors.nego.unitLow.toFixed(1)} ～ ${anchors.nego.unitHigh.toFixed(1)} 萬/坪</div>
        </div>
        <div class="p-3 rounded-xl border border-red-300/70 bg-red-50/70 space-y-1">
          <div class="text-xs font-bold text-red-700">抗性警戒線</div>
          <div class="text-[11px] text-red-600/90">高於${hasAgeDiscount ? '折減基準' : '均價'} +15%</div>
          <div class="text-base font-extrabold text-red-700 tabular-nums">&gt; ${anchors.resist.total.toLocaleString()} <span class="text-xs font-normal">萬</span></div>
          <div class="text-[11px] text-[var(--muted-foreground)] tabular-nums">單價 &gt; ${anchors.resist.unit.toFixed(1)} 萬/坪</div>
        </div>
      </div>
    </div>
  `;
}

function renderMarketSandboxAnalysisWithAdvice(target, marketData) {
  const reportHtml = renderMarketAnalysisReport(target, marketData);
  const errs = validateMarketSandboxInput(target);
  if (errs.length) return reportHtml;
  const valRes = computeMarketComparisonValuation(target, marketData, {
    parkingAdjust: marketSandbox.parkingAdjust,
    autoFetchComps: true,
  });
  const threeInd = (valRes && valRes.state === 'ready')
    ? computeThreeMarketIndicators(target, marketData, valRes)
    : null;
  const threeIndHtml = threeInd ? renderThreeMarketIndicatorsRow(threeInd) : '';
  const compRes = findCrmActiveCompetitors(target, '');
  const uForComp = valRes?.parkingSplit?.active
    ? valRes.parkingSplit.effUnitPrice
    : ((target?.price > 0 && target?.size > 0) ? Number((target.price / target.size).toFixed(1)) : null);
  const competitorsHtml = renderCrmCompetitorsCard(compRes, uForComp);
  const compCount = compRes?.totalMatches || 0;
  const valuationHtml = (valRes && valRes.state === 'ready')
    ? renderMarketValuationPanel(valRes, { isInternal: true, competitorsHtml, compCount })
    : (competitorsHtml ? `
      <div class="p-3.5 rounded-2xl border border-primary-soft bg-[var(--card)] ${marketSandbox.valuationExpanded ? 'space-y-3' : ''}">
        <button type="button" data-act="toggle-market-valuation" class="w-full text-left flex flex-wrap items-center justify-between gap-1.5 cursor-pointer select-none">
          <div class="flex items-center gap-1.5 flex-wrap min-w-0">
            <span class="text-xs font-extrabold text-[var(--primary)]">⚖ 參考價格與推薦</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold tint-muted text-[var(--foreground)]">推薦 ${compCount} 筆</span>
          </div>
          <span class="text-[11px] font-semibold text-[var(--primary)] whitespace-nowrap">${marketSandbox.valuationExpanded ? '收合 ▴' : '展開 ▾'}</span>
        </button>
        ${marketSandbox.valuationExpanded ? `<div class="pt-3 border-t border-[var(--card-border)]">${competitorsHtml}</div>` : ''}
      </div>
    ` : '');
  return `${threeIndHtml}${reportHtml}${valuationHtml}`;
}

function buildMarketSharePayload(scope, area, caseMode, includePriceAdvice = false, audience = 'owner') {
  const safeScope = scope === 'ntpc' || scope === 'national' ? scope : 'taipei';
  const safeMode = ['none', 'prop', 'analysis'].includes(caseMode) ? caseMode : 'none';
  let caseData = null;
  if (safeMode === 'prop') {
    caseData = getSelectedPropPublicCaseForShare();
  } else if (safeMode === 'analysis') {
    caseData = getAnalysisPublicCaseForShare(area);
  }
  const finalMode = caseData ? safeMode : 'none';
  const safeAudience = (finalMode !== 'none' && audience === 'buyer') ? 'buyer' : 'owner';
  return {
    type: 'market',
    v: 1,
    scope: safeScope,
    area: String(area || '').trim(),
    caseMode: finalMode,
    audience: safeAudience,
    caseData,
    includePriceAdvice: finalMode !== 'none' && Boolean(includePriceAdvice),
    ownerLabel: db.meta?.owner || 'C.C.LIN',
    storeLabel: db.meta?.store || '',
    generatedAt: todayStr(),
  };
}

function buildMarketShareUrl(payload) {
  const base = `${window.location.origin || ''}${window.location.pathname || ''}`;
  const encoded = encodeMarketSharePayload(payload);
  return `${base}#share=market&d=${encoded}`;
}

function buildMarketShareLineText(scope, area, caseMode, marketData, includePriceAdvice = false, audience = 'owner') {
  const view = resolveMarketAreaSummaryByScope(scope, area, marketData);
  const distData = view.summary;
  const refLabel = formatMarketRefWindowLabel(marketData, distData);
  const payload = buildMarketSharePayload(scope, area, caseMode, includePriceAdvice, audience);
  const isBuyer = payload.caseMode !== 'none' && payload.audience === 'buyer';
  const lines = [];
  const headTag = payload.caseMode !== 'none'
    ? (isBuyer ? '買方購屋行情參考' : '屋主專用行情速覽')
    : '市場行情速覽';
  lines.push(`📊 【${view.title || area}・${headTag}】`);
  const metaBits = [];
  if (refLabel) metaBits.push(`資料引用：${refLabel}`);
  if (distData?.sampleCount) metaBits.push(`樣本 ${Number(distData.sampleCount).toLocaleString()} 筆`);
  if (marketData?.updatedAt) metaBits.push(`更新 ${marketData.updatedAt}`);
  if (metaBits.length) lines.push(metaBits.join('｜'));

  if (distData) {
    const availTypes = getAvailableBuildingTypesForSummary(distData);
    if (availTypes.length) {
      lines.push('');
      lines.push('💰 參考單價（萬／坪）');
      availTypes.forEach((t) => {
        const avg = toNullableNumber(distData.avgUnitPrice?.[t]);
        const med = toNullableNumber(distData.medianUnitPrice?.[t]);
        const pObj = distData.priceRangeP25P75?.[t];
        const p25 = pObj ? toNullableNumber(pObj.p25) : null;
        const p75 = pObj ? toNullableNumber(pObj.p75) : null;
        const extra = [];
        if (med !== null && med > 0) extra.push(`中位數 ${med.toFixed(1)}`);
        if (p25 !== null && p75 !== null && p25 > 0) extra.push(`P25–75 ${p25.toFixed(1)}–${p75.toFixed(1)}`);
        lines.push(`・${t}：${avg !== null ? avg.toFixed(1) : '—'} 萬/坪${extra.length ? `（${extra.join('｜')}）` : ''}`);
      });
    }
    const topStr = (rows, key) => (Array.isArray(rows) ? rows : [])
      .filter((x) => (Number(x?.ratio) || 0) > 0)
      .sort((a, b) => (Number(b.ratio) || 0) - (Number(a.ratio) || 0))
      .slice(0, 3)
      .map((x) => `${x[key] || x.range || x.name} ${Number(x.ratio).toFixed(1)}%`)
      .join('、');
    const tTop = topStr(distData.popularTypes, 'name');
    const sTop = topStr(distData.popularSizeRanges, 'range');
    const pTop = topStr(distData.popularPriceRanges, 'range');
    if (tTop || sTop || pTop) {
      lines.push('');
      lines.push('📈 主流成交分布');
      if (tTop) lines.push(`・類型：${tTop}`);
      if (sTop) lines.push(`・坪數：${sTop}`);
      if (pTop) lines.push(`・總價：${pTop}`);
    }
  }

  if (payload.caseMode !== 'none' && payload.caseData) {
    const c = payload.caseData;
    const targetObj = { ...c, district: c.district || area };
    const val = computeMarketComparisonValuation(targetObj, marketData, { autoFetchComps: false });
    const zoneLabel = val?.targetGeo?.status === 'ready' ? val.targetGeo.label : '';
    const specBits = [
      c.district,
      zoneLabel ? `微型區 ${zoneLabel}` : '',
      c.road,
      c.buildingType,
      c.price ? `${c.price}萬` : '',
      c.size ? `${c.size}坪` : '',
      c.rooms !== null && c.rooms !== undefined ? `${c.rooms}房` : '',
      c.floor !== null && c.floor !== undefined ? `${c.floor}F${c.floorTotal ? `/${c.floorTotal}F` : ''}` : '',
      c.age !== null && c.age !== undefined ? `屋齡約${c.age}年` : '',
    ].filter(Boolean);
    lines.push('');
    lines.push(`🏠 ${c.title || '分析案件'}${payload.generatedAt ? `（發布時間：${payload.generatedAt}）` : ''}`);
    if (specBits.length) lines.push(`・條件：${specBits.join('｜')}`);
    const fit = calcMarketFitWithGuard(c, 'prop', { marketData });
    if (fit.state === 'ready') {
      const ind = (val && val.state === 'ready') ? computeThreeMarketIndicators(targetObj, marketData, val) : null;
      if (ind) {
        const indParts = [
          typeof ind.demandScore === 'number' ? `市場熱度 ${ind.demandScore}%` : '',
          typeof ind.priceCompScore === 'number' ? `價格競爭力 ${ind.priceCompScore}%` : '',
          typeof ind.confidenceScore === 'number' ? `可比可信度 ${ind.confidenceScore}%` : '',
        ].filter(Boolean);
        if (indParts.length) lines.push(`・行情三指標：${indParts.join('｜')}`);
      } else {
        lines.push(`・實戰行情評分：${fit.score}%${fit.breakdownText ? `（${fit.breakdownText}）` : ''}`);
      }
    } else if (fit.state === 'excluded') {
      lines.push(`・評分說明：${fit.excludeReason}（不套用住宅評分）`);
    }
    const insight = fit.state === 'excluded'
      ? null
      : calcUnitPriceDiffInsight(c.price, c.size, c.district || area, c.buildingType, marketData);
    if (insight && insight.refAvg !== null && insight.diffPct !== null) {
      const sign = insight.diffPct >= 0 ? '+' : '';
      lines.push(`・換算單價：${insight.unitPrice.toFixed(1)} 萬/坪（vs. 同類均價 ${insight.refAvg.toFixed(1)} 萬/坪，${sign}${insight.diffPct.toFixed(1)}%）`);
    }
    if (payload.includePriceAdvice && fit.state !== 'excluded' && val && val.state === 'ready' && val.totals) {
      const t = val.totals;
      if (isBuyer) {
        lines.push(`・實價行情定位（${val.tierLabel}｜可信度：${val.confidence} ${val.confidenceScore}%）：`);
        lines.push(`  合理成交區間：${t.fairLow.toLocaleString()}～${t.fairHigh.toLocaleString()} 萬（基準中位 ${val.centerUnit.toFixed(1)} 萬/坪）`);
        lines.push(`  ├ ① 積極出價參考（-5%～0%）：${t.fast.totalLow.toLocaleString()}～${t.fast.totalHigh.toLocaleString()} 萬（${t.fast.unitLow.toFixed(1)}～${t.fast.unitHigh.toFixed(1)} 萬/坪）`);
        lines.push(`  └ ② 市場合理區間（核心）：${t.fair.totalLow.toLocaleString()}～${t.fair.totalHigh.toLocaleString()} 萬（${t.fair.unitLow.toFixed(1)}～${t.fair.unitHigh.toFixed(1)} 萬/坪）`);
      } else {
        lines.push(`・市場比較法評估（${val.tierLabel}｜可信度：${val.confidence} ${val.confidenceScore}%）：`);
        lines.push(`  合理市場價值：${t.fairLow.toLocaleString()}～${t.fairHigh.toLocaleString()} 萬（估價中心 ${t.fairCenter.toLocaleString()} 萬｜基準中位 ${val.centerUnit.toFixed(1)} 萬/坪）`);
        lines.push(`  ├ ① 快速成交價（-5%～0%）：${t.fast.totalLow.toLocaleString()}～${t.fast.totalHigh.toLocaleString()} 萬（${t.fast.unitLow.toFixed(1)}～${t.fast.unitHigh.toFixed(1)} 萬/坪）`);
        lines.push(`  ├ ② 合理成交價（核心區間）：${t.fair.totalLow.toLocaleString()}～${t.fair.totalHigh.toLocaleString()} 萬（${t.fair.unitLow.toFixed(1)}～${t.fair.unitHigh.toFixed(1)} 萬/坪）`);
        lines.push(`  └ ③ 建議銷售開價（+8%～+15%）：${t.ask.totalLow.toLocaleString()}～${t.ask.totalHigh.toLocaleString()} 萬（抗性警戒 > ${t.resist.total.toLocaleString()} 萬）`);
      }
    }
    if (fit.state !== 'excluded') {
      const flags = detectPropertySpecialFlags(c);
      if (flags.hasAny) {
        flags.tips.forEach((tip) => lines.push(`・${isBuyer ? '購屋留意' : '實務提醒'}：${tip}`));
      }
    }
    const ageTip = buildHighAgeNoticeText(c.age);
    if (ageTip) lines.push(`・屋齡提醒：${ageTip}`);
  }

  const sig = [payload.ownerLabel, payload.storeLabel].filter(Boolean).join('｜');
  if (sig) {
    lines.push('');
    lines.push(`— ${sig}`);
  }
  return lines.join('\n');
}

function openMarketShareModal() {
  const data = marketSandbox.data;
  if (!data) {
    showToast('請先等待行情數據載入完成');
    return;
  }
  let selScope = marketSandbox.scope || 'taipei';
  let selArea = getDashboardSelectedAreaName();
  const propCase = getSelectedPropPublicCaseForShare();
  let selCaseMode = 'none'; // 'none' | 'prop' | 'analysis'
  let includePriceAdvice = false;
  let selAudience = 'owner'; // 'owner' | 'buyer'

  function renderShareModal() {
    const view = resolveMarketAreaSummaryByScope(selScope, selArea, data);
    selArea = view.selected;
    const analysisTarget = buildSandboxPropTarget();
    const analysisHasExtra = Boolean(analysisTarget.price || analysisTarget.size || analysisTarget.rooms || analysisTarget.age || analysisTarget.road);
    const analysisPreview = [
      analysisTarget.district || selArea,
      analysisTarget.buildingType || '電梯大樓',
      analysisTarget.price ? `${analysisTarget.price}萬` : '',
      analysisTarget.size ? `${analysisTarget.size}坪` : '',
    ].filter(Boolean).join('・');

    const priceAdviceToggleHtml = `
      <div class="mt-2 pt-2 border-t border-black/5 flex flex-wrap items-center justify-between gap-2" onclick="event.stopPropagation()">
        <div class="inline-flex bg-[var(--card)] border border-[var(--border)] rounded-lg p-0.5 text-[11px]">
          <button type="button" data-mshare-aud="owner" class="px-2 py-0.5 rounded-md font-bold whitespace-nowrap ${selAudience === 'owner' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}">屋主版</button>
          <button type="button" data-mshare-aud="buyer" class="px-2 py-0.5 rounded-md font-bold whitespace-nowrap ${selAudience === 'buyer' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}">買方版</button>
        </div>
        <label class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--primary)] cursor-pointer select-none">
          <input type="checkbox" id="chk-mshare-price-advice" ${includePriceAdvice ? 'checked' : ''} class="!w-3.5 !h-3.5 accent-[var(--primary)]" />
          <span>${selAudience === 'buyer' ? '帶入出價區間參考' : '帶入價格建議'}</span>
        </label>
      </div>
    `;

    openModal(`
      <div class="space-y-4">
        <div class="flex items-center justify-between gap-2">
          <h3 class="font-bold text-base">🔗 分享市場行情</h3>
          <button type="button" id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)]">✕</button>
        </div>

        <!-- 一、城市／區域 -->
        <div class="space-y-2">
          <div class="text-xs font-bold text-[var(--primary)]">一、城市／區域</div>
          <div class="flex flex-wrap items-center gap-2">
            <div class="inline-flex bg-[var(--background)] border border-[var(--border)] rounded-xl p-0.5 text-xs shrink-0">
              ${[
                ['taipei', '台北'],
                ['ntpc', '新北'],
                ['national', '全國'],
              ].map(([sc, lbl]) => `
                <button type="button" data-mshare-scope="${sc}" class="px-3 py-1 rounded-lg font-bold whitespace-nowrap ${selScope === sc ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}">${lbl}</button>
              `).join('')}
            </div>
            <select id="mshare-area" class="flex-1 min-w-[140px] !py-1.5 !px-2.5 text-xs font-semibold bg-[var(--background)]">
              ${view.options.map((opt) => {
                const suffix = opt.count > 0 ? `（${opt.count.toLocaleString()} 筆）` : '（尚無資料）';
                return `<option value="${esc(opt.value)}" ${opt.value === selArea ? 'selected' : ''}>${esc(opt.label)}${suffix}</option>`;
              }).join('')}
            </select>
          </div>
        </div>

        <!-- 二、分析的案件（選填） -->
        <div class="space-y-2">
          <div class="text-xs font-bold text-[var(--primary)]">二、分析的案件（選填）</div>
          <div class="space-y-1.5 text-xs">
            <label class="flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition ${selCaseMode === 'none' ? 'border-[var(--primary)] bg-[var(--primary-light)]/60' : 'border-[var(--border)] bg-[var(--background)]'}">
              <input type="radio" name="mshare-case" value="none" ${selCaseMode === 'none' ? 'checked' : ''} class="!w-4 !h-4 accent-[var(--primary)]" />
              <span class="font-semibold text-[var(--foreground)]">不含分析案件</span>
            </label>
            <div class="p-2.5 rounded-xl border transition ${!propCase ? 'opacity-50 border-[var(--border)] bg-[var(--background)]' : selCaseMode === 'prop' ? 'border-[var(--primary)] bg-[var(--primary-light)]/60' : 'border-[var(--border)] bg-[var(--background)]'}">
              <label class="flex items-center gap-2 ${!propCase ? 'cursor-not-allowed' : 'cursor-pointer'}">
                <input type="radio" name="mshare-case" value="prop" ${selCaseMode === 'prop' ? 'checked' : ''} ${!propCase ? 'disabled' : ''} class="!w-4 !h-4 accent-[var(--primary)]" />
                <div class="min-w-0 flex-1">
                  <div class="font-semibold text-[var(--foreground)]">帶入目前物件</div>
                  <div class="text-[11px] text-[var(--muted-foreground)] truncate">${propCase ? esc(`${propCase.title}（${[propCase.district, propCase.price ? `${propCase.price}萬` : '', propCase.size ? `${propCase.size}坪` : ''].filter(Boolean).join('・')}）`) : '尚無可選物件'}</div>
                </div>
              </label>
              ${selCaseMode === 'prop' && propCase ? priceAdviceToggleHtml : ''}
            </div>
            <div class="p-2.5 rounded-xl border transition ${selCaseMode === 'analysis' ? 'border-[var(--primary)] bg-[var(--primary-light)]/60' : 'border-[var(--border)] bg-[var(--background)]'}">
              <label class="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="mshare-case" value="analysis" ${selCaseMode === 'analysis' ? 'checked' : ''} class="!w-4 !h-4 accent-[var(--primary)]" />
                <div class="min-w-0 flex-1">
                  <div class="font-semibold text-[var(--foreground)]">帶入目前市場分析</div>
                  <div class="text-[11px] text-[var(--muted-foreground)] truncate">${esc(analysisPreview)}${analysisHasExtra ? '' : '（僅區域與建物類型）'}</div>
                </div>
              </label>
              ${selCaseMode === 'analysis' ? priceAdviceToggleHtml : ''}
            </div>
          </div>
        </div>

        <!-- 底部僅留兩顆動作鈕 -->
        <div class="grid grid-cols-2 gap-2 pt-1">
          <button type="button" id="btn-mshare-copy-url" class="py-2.5 px-3 rounded-xl text-xs font-bold btn-primary whitespace-nowrap">🔗 複製分享連結</button>
          <button type="button" id="btn-mshare-copy-line" class="py-2.5 px-3 rounded-xl text-xs font-bold border border-[var(--primary)] text-[var(--primary)] bg-[var(--primary-light)]/40 hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] whitespace-nowrap">💬 複製 LINE 文字摘要</button>
        </div>
      </div>
    `);

    document.getElementById('m-close').onclick = closeModal;
    document.querySelectorAll('[data-mshare-scope]').forEach((b) => {
      b.onclick = () => {
        selScope = b.dataset.mshareScope;
        selArea = selScope === 'taipei' ? '台北全區' : selScope === 'ntpc' ? '新北全區' : '全台';
        renderShareModal();
      };
    });
    const areaEl = document.getElementById('mshare-area');
    if (areaEl) {
      areaEl.onchange = () => {
        selArea = areaEl.value;
        renderShareModal();
      };
    }
    document.querySelectorAll('input[name="mshare-case"]').forEach((r) => {
      r.onchange = () => {
        selCaseMode = r.value;
        if (selCaseMode === 'none') {
          includePriceAdvice = false;
          selAudience = 'owner';
        }
        renderShareModal();
      };
    });
    document.querySelectorAll('[data-mshare-aud]').forEach((b) => {
      b.onclick = (ev) => {
        ev.stopPropagation();
        selAudience = b.dataset.mshareAud === 'buyer' ? 'buyer' : 'owner';
        renderShareModal();
      };
    });
    const chkAdvice = document.getElementById('chk-mshare-price-advice');
    if (chkAdvice) {
      chkAdvice.onchange = () => {
        includePriceAdvice = Boolean(chkAdvice.checked);
      };
    }
    document.getElementById('btn-mshare-copy-url').onclick = () => {
      const payload = buildMarketSharePayload(selScope, selArea, selCaseMode, includePriceAdvice, selAudience);
      const url = buildMarketShareUrl(payload);
      const audTxt = selCaseMode !== 'none' ? (selAudience === 'buyer' ? '（買方版）' : '（屋主版）') : '';
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(url).then(() => showToast(`已複製市調分享連結${audTxt}`)).catch(() => showToast(`已產生市調分享連結${audTxt}`));
      } else {
        showToast(`已產生市調分享連結${audTxt}`);
      }
      closeModal();
    };
    document.getElementById('btn-mshare-copy-line').onclick = () => {
      const text = buildMarketShareLineText(selScope, selArea, selCaseMode, data, includePriceAdvice, selAudience);
      const audTxt = selCaseMode !== 'none' ? (selAudience === 'buyer' ? '（買方版）' : '（屋主版）') : '';
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).then(() => showToast(`已複製 LINE 文字摘要${audTxt}`)).catch(() => showToast(`已產生 LINE 文字摘要${audTxt}`));
      } else {
        showToast(`已產生 LINE 文字摘要${audTxt}`);
      }
      closeModal();
    };
  }

  renderShareModal();
}

// =========================================================================
// 8.5 外勤隨手拍（掃街收件匣）比對、雙軌關聯與現場拍攝排程（v1.1.9）
// =========================================================================
function findScoutCrmMatches(mission) {
  if (!mission) {
    return {
      linkedDevCases: [],
      matchedDevCases: [],
      pendingPhotoDevCases: [],
      matchedHouses: [],
      activeListings: [],
      matchedContacts: [],
      hasDuplicate: false,
      hasCoexistence: false,
      hasPendingPhoto: false,
      primaryTargetDevId: '',
      badges: [],
    };
  }
  const mId = String(mission.missionId || mission.id || '').trim();
  const phoneKeys = (mission.phones || [mission.phone]).map((p) => normalizePhone(p)).filter((k) => k && k.length >= 6);
  const locNorm = normalizeAddressKey(mission.city || '', mission.district || '', mission.primaryLocation || '');
  const locCore = String(mission.primaryLocation || '').replace(/[\s,，\-－之]/g, '').toLowerCase();

  const linkedDevCases = (db.devCases || []).filter((dv) =>
    Array.isArray(dv.scoutMissionRefs) && dv.scoutMissionRefs.some((r) => (r.missionId || r.id) === mId)
  );

  const matchedContacts = [];
  if (phoneKeys.length > 0) {
    (db.contacts || []).forEach((c) => {
      const hit = (c.phones || []).some((p) => {
        const pk = p.phoneKey || normalizePhone(p.raw);
        return pk && phoneKeys.includes(pk);
      });
      if (hit) matchedContacts.push(c);
    });
  }

  const matchedHouses = [];
  const houseIdSet = new Set();
  const addHouse = (h) => {
    if (h && !houseIdSet.has(h.id)) {
      houseIdSet.add(h.id);
      matchedHouses.push(h);
    }
  };
  if (locCore.length >= 4 || (locNorm && locNorm.split('|')[2])) {
    const locTail = (locNorm.split('|')[2] || '').trim();
    (db.houses || []).forEach((h) => {
      const hKey = h.addressKey || normalizeAddressKey(h.city, h.district, h.addressRaw);
      const hTail = (hKey.split('|')[2] || '').trim();
      const hCore = `${h.city || ''}${h.district || ''}${h.addressRaw || ''}`.replace(/[\s,，\-－之]/g, '').toLowerCase();
      if (locNorm && hKey && locTail.length >= 4 && hKey === locNorm) {
        addHouse(h);
      } else if (locTail.length >= 6 && hTail && (hTail.includes(locTail) || locTail.includes(hTail))) {
        addHouse(h);
      } else if (locCore.length >= 6 && hCore && (hCore.includes(locCore) || locCore.includes(hCore))) {
        addHouse(h);
      }
    });
  }
  if (matchedContacts.length > 0) {
    const cIds = new Set(matchedContacts.map((c) => c.id));
    (db.houses || []).forEach((h) => {
      if ((h.owners || []).some((o) => cIds.has(o.contactId))) addHouse(h);
    });
  }

  const activeListings = (db.listings || []).filter((l) =>
    houseIdSet.has(l.houseId) && ['銷售中', '收斡議價中'].includes(l.status)
  );

  const matchedDevCases = (db.devCases || []).filter((dv) =>
    houseIdSet.has(dv.houseId) || linkedDevCases.some((x) => x.id === dv.id)
  );
  // 也比對待拍開發單的標題／地址
  const openPhotoDevIds = new Set(
    (db.reminders || [])
      .filter((r) => r.status === 'open' && r.kind === 'field_photo' && r.sourceType === 'devCase')
      .map((r) => r.sourceId)
  );
  const pendingPhotoDevCases = matchedDevCases.filter((dv) => openPhotoDevIds.has(dv.id));

  const hasPendingPhoto = pendingPhotoDevCases.length > 0;
  const hasCoexistence = activeListings.length > 0;
  const hasDuplicate = linkedDevCases.length === 0 && (matchedDevCases.length > 0 || matchedHouses.length > 0 || matchedContacts.length > 0);

  const badges = [];
  if (linkedDevCases.length > 0) badges.push({ text: '✓ 已關聯開發案', cls: 'tint-success' });
  if (hasPendingPhoto) badges.push({ text: '✓ 對應待拍開發單', cls: 'tint-primary' });
  if (hasCoexistence) badges.push({ text: '⚠ 同事在售中', cls: 'tint-warning' });
  if (hasDuplicate && !hasPendingPhoto) badges.push({ text: '⚠ 疑似重複', cls: 'tint-warning' });

  const primaryTargetDevId = pendingPhotoDevCases[0]?.id || linkedDevCases[0]?.id || matchedDevCases[0]?.id || '';
  return {
    linkedDevCases,
    matchedDevCases,
    pendingPhotoDevCases,
    matchedHouses,
    activeListings,
    matchedContacts,
    hasDuplicate,
    hasCoexistence,
    hasPendingPhoto,
    primaryTargetDevId,
    badges,
  };
}

function getFilteredScoutMissions() {
  const all = Array.isArray(scoutState.missions) ? scoutState.missions : [];
  const pendingCount = all.filter((m) => m.status !== '已轉CRM' && m.status !== '略過').length;
  const kw = String(ui.scoutSearch || '').trim();
  const filtered = all.filter((m) => {
    const st = ui.scoutStatusFilter || '待轉入';
    if (st === '待轉入') {
      if (m.status === '已轉CRM' || m.status === '略過') return false;
    } else if (st !== '全部') {
      if (m.status !== st) return false;
    }
    const tf = ui.scoutTypeFilter || '全部';
    if (tf !== '全部' && m.type !== tf) return false;
    if (kw) {
      return matchMultiKeywords([
        m.missionId,
        m.title,
        m.primaryLocation,
        m.road,
        m.district,
        m.brand,
        m.contactName,
        m.phone,
        ...(m.phones || []),
        m.rawText,
        m.summary,
        m.type,
      ], kw);
    }
    return true;
  });
  return { all, pendingCount, filtered };
}

function buildScoutMissionRef(mission) {
  return {
    missionId: String(mission.missionId || mission.id || '').trim(),
    id: String(mission.id || mission.missionId || '').trim(),
    date: String(mission.date || '').trim(),
    title: String(mission.title || '').trim(),
    type: String(mission.type || '').trim(),
    primaryLocation: String(mission.primaryLocation || '').trim(),
    folderUrl: sanitizeScoutRemoteUrl(mission.folderUrl || ''),
    linkedAt: nowIso(),
  };
}

function buildScoutActivityNote(mission, modeLabel = '關聯隨手拍') {
  const lines = [`【${modeLabel}】${mission.missionId}${mission.date ? `（${mission.date}）` : ''}｜${mission.type}｜${mission.title}`];
  if (mission.primaryLocation) lines.push(`地點：${mission.primaryLocation}`);
  if (mission.brand || mission.phone) {
    lines.push(`看板聯絡：${[mission.brand, mission.contactName, mission.phone].filter(Boolean).join(' ')}`);
  }
  const summaryText = mission.fieldAnalysis?.discovery || mission.summary || (mission.fieldAnalysis?.facts?.[0] || '') || (mission.rawText || '').slice(0, 120);
  if (summaryText) lines.push(`摘要：${summaryText}`);
  if (mission.fieldAnalysis?.suggestedActions?.length) {
    lines.push(`建議行動：${mission.fieldAnalysis.suggestedActions.join('、')}`);
  }
  if (mission.folderUrl) lines.push(`照片資料夾：${mission.folderUrl}`);
  return lines.join('\n');
}

function inferCityAndDistrictFromScout(mission) {
  const loc = `${mission.city || ''}${mission.district || ''}${mission.primaryLocation || ''}`;
  let district = String(mission.district || '').trim();
  let city = String(mission.city || '').trim();
  if (!district && typeof MARKET_TAIPEI_SET !== 'undefined') {
    for (const d of MARKET_TAIPEI_SET) {
      if (loc.includes(d)) { district = d; if (!city) city = '台北市'; break; }
    }
  }
  if (!district && typeof MARKET_NTPC_SET !== 'undefined') {
    for (const d of MARKET_NTPC_SET) {
      if (loc.includes(d)) { district = d; if (!city) city = '新北市'; break; }
    }
  }
  if (!city && district) city = inferCityFromDistrict(district) || '台北市';
  return { city: city || '台北市', district: district || '中山區' };
}

function jumpScoutToMarket(mission) {
  const { city, district } = inferCityAndDistrictFromScout(mission);
  if (typeof MARKET_TAIPEI_SET !== 'undefined' && MARKET_TAIPEI_SET.has(district)) {
    marketSandbox.scope = 'taipei';
    marketSandbox.selectedTaipeiDist = district;
  } else if (typeof MARKET_NTPC_SET !== 'undefined' && MARKET_NTPC_SET.has(district)) {
    marketSandbox.scope = 'ntpc';
    marketSandbox.selectedNtpcDist = district;
  } else if (typeof MARKET_TAIWAN_CITIES !== 'undefined' && MARKET_TAIWAN_CITIES.includes(city)) {
    marketSandbox.scope = 'national';
    marketSandbox.selectedCity = city;
  }
  syncAnalysisDistrictFromDashboard();
  marketSandbox.calcTab = 'analysis';
  const defaults = createDefaultMarketSandboxInputs(getDashboardSelectedAreaName() || district);
  marketSandbox.prop = defaults.prop;
  if (mission.road || mission.primaryLocation) {
    marketSandbox.prop.road = mission.road || mission.primaryLocation;
  }
  ui.tab = 'dev';
  ui.devSub = 'market';
  ui.mobileDetailOpen = false;
  if (marketSandbox.status === 'idle') loadMarketSummary(false);
  render();
  resetViewScrollToTop();
  showToast(`已帶入「${city}${district}」市場分析`);
}

function jumpScoutMission(missionId) {
  const mId = String(missionId || '').trim();
  if (!mId) return;
  ui.tab = 'dev';
  ui.devSub = 'scout';
  ui.scoutSearch = '';
  ui.scoutTypeFilter = '全部';
  const hit = (scoutState.missions || []).find((x) => x.missionId === mId || x.id === mId);
  if (hit) {
    ui.selectedScoutId = hit.id;
    // 若該任務已轉 CRM 或略過，自動切到對應篩選（全部），避免跳轉後找不到
    if (ui.scoutStatusFilter === '待轉入' && (hit.status === '已轉CRM' || hit.status === '略過')) {
      ui.scoutStatusFilter = '全部';
    } else if (ui.scoutStatusFilter !== '全部' && ui.scoutStatusFilter !== '待轉入' && ui.scoutStatusFilter !== hit.status) {
      ui.scoutStatusFilter = '全部';
    }
    ui.mobileDetailOpen = true;
    render();
    resetViewScrollToTop();
    return;
  }
  ui.scoutStatusFilter = '全部';
  ui.mobileDetailOpen = true;
  if (isScoutConfigured()) {
    scoutState.pendingSelectMid = mId;
    render();
    fetchScoutMissions({ silent: true });
    showToast(`正在同步並定位隨手拍任務 ${mId}...`);
  } else {
    render();
    showToast(`尚未連接隨手拍，無法載入任務 ${mId}`);
  }
}

function getOpenFieldPhotoRemindersForDev(devCaseId) {
  return (db.reminders || []).filter((r) =>
    r.status === 'open' && r.sourceType === 'devCase' && r.sourceId === devCaseId && r.kind === 'field_photo'
  );
}

const SCOUT_LOG_TYPES = ['現場判斷', '電話／LINE', '查詢紀錄', '備忘紀錄'];

function getScoutContextLogs(missionId) {
  const mId = String(missionId || '').trim();
  if (!mId) return [];
  return (db.activityLogs || [])
    .filter((l) => l && l.isMergedScoutCopy !== true && ((l.refType === 'scoutMission' && l.refId === mId) || l.scoutMissionId === mId))
    .sort((a, b) => {
      const da = `${a.date || ''}|${a.createdAt || ''}`;
      const dbStr = `${b.date || ''}|${b.createdAt || ''}`;
      return dbStr.localeCompare(da);
    });
}

function mergeScoutContextLogsIntoDevCase(missionId, devCaseId) {
  const mId = String(missionId || '').trim();
  const dv = getDevCase(devCaseId);
  if (!mId || !dv) return 0;
  const h = getHouse(dv.houseId);
  const tagPrefix = `【掃街脈絡・${mId}】`;
  const sourceLogs = getScoutContextLogs(mId);
  let mergedCount = 0;

  sourceLogs.forEach((src) => {
    if (src.refType === 'scoutMission') {
      // 直接轉錄（重新掛載）至目標開發案，並保留 scoutMissionId 以便在掃街頁持續檢視、零重複計數
      src.refType = 'devCase';
      src.refId = dv.id;
      src.scoutMissionId = mId;
      src.houseId = dv.houseId || '';
      src.communityId = h?.communityId || '';
      if (!String(src.note || '').includes(tagPrefix)) {
        src.note = `${tagPrefix}${src.note || ''}`;
      }
      mergedCount++;
    } else if (src.refType === 'devCase' && src.refId !== dv.id && src.scoutMissionId === mId) {
      // 若同一掃街任務先前已掛到另一筆開發案，補建一份複本（標記 isMergedScoutCopy 避免報表重複計數）
      const exists = (db.activityLogs || []).some((x) =>
        x.refType === 'devCase' && x.refId === dv.id && x.originScoutLogId === src.id
      );
      if (!exists) {
        const noteText = String(src.note || '').includes(tagPrefix) ? src.note : `${tagPrefix}${src.note || ''}`;
        db.activityLogs.push({
          id: genId('AL'),
          date: src.date || todayStr(),
          type: src.type || '現場判斷',
          direction: src.direction || '內部紀錄',
          note: noteText,
          contactIds: Array.isArray(src.contactIds) ? [...src.contactIds] : [],
          houseId: dv.houseId || '',
          communityId: h?.communityId || '',
          listingId: '',
          refType: 'devCase',
          refId: dv.id,
          scoutMissionId: mId,
          originScoutLogId: src.id,
          isMergedScoutCopy: true,
          isSystem: false,
          createdAt: src.createdAt || nowIso(),
        });
        mergedCount++;
      }
    }
  });
  return mergedCount;
}

function openAddScoutLogModal(missionId) {
  const mId = String(missionId || '').trim();
  if (!mId) return;
  const mission = (scoutState.missions || []).find((x) => (x.missionId || x.id) === mId || x.id === mId);
  const titleText = mission ? mission.title : mId;

  openModal(`
    <form id="form-scout-log" class="space-y-3.5 text-xs">
      <div class="flex items-center justify-between gap-2">
        <div class="min-w-0">
          <h3 class="font-bold text-base">＋ 新增判斷脈絡紀錄</h3>
          <div class="text-[11px] text-[var(--muted-foreground)] truncate mt-0.5">${esc(mId)}｜${esc(titleText)}</div>
        </div>
        <button type="button" data-close="1" class="px-2.5 py-1 rounded-lg border border-[var(--border)] text-xs shrink-0">✕</button>
      </div>

      <div class="grid grid-cols-2 gap-2.5">
        <label class="space-y-1">
          <span class="font-semibold">日期</span>
          <input id="sl-date" type="date" value="${todayStr()}" required />
        </label>
        <label class="space-y-1">
          <span class="font-semibold">類型</span>
          <select id="sl-type">
            ${SCOUT_LOG_TYPES.map((t) => `<option value="${t}">${t}</option>`).join('')}
          </select>
        </label>
      </div>

      <label class="space-y-1 block">
        <span class="font-semibold">當時判斷與脈絡（僅存於 CRM，不修改隨手拍原檔）</span>
        <textarea id="sl-note" rows="4" placeholder="例如：二樓紅布條退色疑似掛很久、巷寬目測可會車、鄰居說屋主已搬去國外..." required></textarea>
      </label>

      <div class="text-[11px] text-[var(--muted-foreground)] bg-[var(--background)] border border-[var(--border)] rounded-lg px-2.5 py-2">
        點擊「✓ 轉入新開發案」或「＋ 關聯至既有開發案」時，此處留存的脈絡紀錄會一併並入目標開發案的「歷史交流」。
      </div>

      <div class="flex justify-end gap-2 pt-2 border-t border-[var(--card-border)]">
        <button type="button" data-close="1" class="px-3 py-2 rounded-xl border border-[var(--border)]">取消</button>
        <button type="submit" class="px-4 py-2 rounded-xl font-bold btn-primary">儲存紀錄</button>
      </div>
    </form>
  `);

  document.getElementById('form-scout-log').onsubmit = (e) => {
    e.preventDefault();
    const note = document.getElementById('sl-note').value.trim();
    if (!note) return;
    const date = document.getElementById('sl-date').value || todayStr();
    const type = document.getElementById('sl-type').value || '現場判斷';
    db.activityLogs.push({
      id: genId('AL'),
      date,
      type,
      direction: '內部紀錄',
      note,
      contactIds: [],
      houseId: '',
      communityId: '',
      listingId: '',
      refType: 'scoutMission',
      refId: mId,
      scoutMissionId: mId,
      isSystem: false,
      createdAt: nowIso(),
    });
    closeModal();
    persist(`已新增 ${mId} 判斷脈絡紀錄`);
    render();
  };
}

function renderScoutContextTimeline(mission) {
  if (!mission) return '';
  const mId = String(mission.missionId || mission.id || '').trim();
  return `
    ${renderActivityTimeline('scoutMission', mId, '')}
    <div class="text-[11px] text-[var(--muted-foreground)] -mt-2">僅留存於 CRM（不修改隨手拍原檔）；轉入或關聯開發案時，脈絡紀錄會一併並入開發案 03｜歷史。</div>
  `;
}

async function applyScoutLinkToDevCase(mission, devCaseId, opts = {}) {
  const { completePhotoReminders = false, modeLabel = '關聯隨手拍', navigateToDev = false, skipCallback = false } = opts;
  const dv = getDevCase(devCaseId);
  if (!dv || !mission) return { ok: false, reason: 'missing' };

  if (!Array.isArray(dv.scoutMissionRefs)) dv.scoutMissionRefs = [];
  const refObj = buildScoutMissionRef(mission);
  const alreadyLinked = dv.scoutMissionRefs.some((x) => (x.missionId || x.id) === refObj.missionId);
  if (!alreadyLinked) {
    dv.scoutMissionRefs.unshift(refObj);
  }
  dv.updatedAt = nowIso();

  const h = getHouse(dv.houseId);
  db.activityLogs.push({
    id: genId('AL'),
    date: mission.date || todayStr(),
    type: '其他',
    direction: '內部紀錄',
    note: buildScoutActivityNote(mission, modeLabel),
    contactIds: [],
    houseId: dv.houseId || '',
    communityId: h?.communityId || '',
    listingId: '',
    refType: 'devCase',
    refId: dv.id,
    scoutMissionId: refObj.missionId,
    folderUrl: refObj.folderUrl || '',
    isSystem: false,
    createdAt: nowIso(),
  });

  // 將掃街頁留存的所有判斷脈絡紀錄一併轉錄（並入）目標開發案的 activityLogs
  const mergedLogCount = mergeScoutContextLogsIntoDevCase(refObj.missionId, dv.id);

  let completedRemCount = 0;
  if (completePhotoReminders) {
    const openPhotoRems = getOpenFieldPhotoRemindersForDev(dv.id);
    openPhotoRems.forEach((rem) => {
      rem.status = 'done';
      rem.completedAt = nowIso();
      rem.updatedAt = nowIso();
      completedRemCount++;
      syncReminderToCalendar('delete', rem);
    });
  }

  let cbRes = { ok: true, skipped: true };
  if (!skipCallback) {
    cbRes = await markScoutMissionImported(mission.id, dv.id);
  }

  if (navigateToDev) {
    ui.tab = 'dev';
    ui.devSub = 'devCase';
    ui.selectedDevId = dv.id;
    ui.mobileDetailOpen = true;
  }

  const cbSuffix = (!skipCallback && !cbRes.ok && !cbRes.skipped) ? '（隨手拍回標待重試）' : '';
  const mergedSuffix = mergedLogCount > 0 ? `，並轉錄 ${mergedLogCount} 筆脈絡紀錄` : '';
  const remSuffix = completedRemCount > 0 ? `，完成 ${completedRemCount} 筆拍攝待辦` : '';
  persist(`${alreadyLinked ? '已更新隨手拍紀錄' : `已關聯 ${refObj.missionId}`}${mergedSuffix}${remSuffix}${cbSuffix}`);
  render();
  if (navigateToDev) resetViewScrollToTop();
  return { ok: true, alreadyLinked, mergedLogCount, completedRemCount, callback: cbRes };
}

async function promoteScoutToNewDevCase(mission) {
  if (!mission) return { ok: false };
  const now = nowIso();
  const { city, district } = inferCityAndDistrictFromScout(mission);
  const addrRaw = mission.primaryLocation || mission.road || '';
  const houseId = genId('H');
  const devId = genId('D');

  const newHouse = {
    id: houseId,
    title: mission.title || `${district}${mission.type}`,
    city,
    district,
    addressRaw: addrRaw,
    addressKey: normalizeAddressKey(city, district, addrRaw),
    buildingRegNo: '',
    communityId: '',
    buildingType: '電梯大樓',
    pingTotal: 0,
    pingMain: 0,
    pingAttach: 0,
    pingCommon: 0,
    rooms: null,
    floor: null,
    floorTotal: null,
    builtDate: '',
    hasElevator: '',
    parkingType: '無',
    parkingDesc: '',
    owners: [],
    relatedContacts: [],
    note: mission.summary ? `隨手拍摘要：${mission.summary}` : '',
    createdAt: now,
    updatedAt: now,
    archivedAt: null,
  };
  db.houses.unshift(newHouse);

  const noteLines = [];
  if (mission.brand || mission.phone) noteLines.push(`看板聯絡：${[mission.brand, mission.contactName, mission.phone].filter(Boolean).join(' ')}`);
  if (mission.rawText) noteLines.push(`原文：${mission.rawText}`);
  if (mission.fieldAnalysis?.toVerify?.length) noteLines.push(`待查證：${mission.fieldAnalysis.toVerify.join('；')}`);

  const newDev = {
    id: devId,
    houseId,
    devSource: '路過／看板',
    status: mission.status === '可開發' ? 'B・持續追蹤' : 'C・初接觸',
    ownerName: mission.contactName || mission.brand || '',
    ownerMotivation: '未接觸',
    estPriceAsk: Number(String(mission.priceHint || '').replace(/[^\d.]/g, '')) || 0,
    competitorRef: mission.brand || '',
    competitorPrice: 0,
    competitorUrl: '',
    competitorUrls: [],
    scoutMissionRefs: [],
    promotedListingId: '',
    closedReason: '',
    note: noteLines.join('\n'),
    createdAt: now,
    updatedAt: now,
    archivedAt: null,
  };
  db.devCases.unshift(newDev);

  return await applyScoutLinkToDevCase(mission, devId, {
    completePhotoReminders: false,
    modeLabel: '隨手拍轉入開發',
    navigateToDev: true,
  });
}

function unlinkScoutFromDevCase(devCaseId, missionId) {
  const dv = getDevCase(devCaseId);
  if (!dv || !Array.isArray(dv.scoutMissionRefs)) return;
  dv.scoutMissionRefs = dv.scoutMissionRefs.filter((r) => (r.missionId || r.id) !== missionId);
  dv.updatedAt = nowIso();
  persist(`已移除隨手拍關聯 ${missionId}`);
  render();
}

function openLinkScoutToDevModal(mission) {
  if (!mission) return;
  const matches = findScoutCrmMatches(mission);
  const recIds = new Set(matches.matchedDevCases.map((d) => d.id));
  const candidates = [...db.devCases].sort((a, b) => {
    const ar = recIds.has(a.id) ? 0 : 1;
    const br = recIds.has(b.id) ? 0 : 1;
    if (ar !== br) return ar - br;
    return String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || ''));
  });
  let chosenId = matches.primaryTargetDevId || candidates[0]?.id || '';

  const renderBody = () => {
    const openRems = chosenId ? getOpenFieldPhotoRemindersForDev(chosenId) : [];
    openModal(`
      <div class="space-y-3.5">
        <div class="flex items-center justify-between gap-2">
          <div>
            <h3 class="font-bold text-base">＋ 關聯至既有開發案</h3>
            <div class="text-[11px] text-[var(--muted-foreground)] mt-0.5">${esc(mission.missionId)}｜${esc(mission.title)}</div>
          </div>
          <button type="button" data-close="1" class="px-2.5 py-1 rounded-lg border border-[var(--border)] text-xs">✕</button>
        </div>

        ${candidates.length === 0 ? `
          <div class="p-4 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-center text-[var(--muted-foreground)]">
            目前尚無任何開發案，請改用「✓ 轉入新開發案」。
          </div>
        ` : `
          <input id="inp-scout-link-q" type="text" placeholder="搜尋案名、路段、屋主..." class="w-full" />
          <div id="scout-link-list" class="max-h-60 overflow-y-auto space-y-1.5 pr-0.5">
            ${candidates.map((dv) => {
              const h = getHouse(dv.houseId);
              const isRec = recIds.has(dv.id);
              const hasOpenPhoto = getOpenFieldPhotoRemindersForDev(dv.id).length > 0;
              return `
                <button type="button" data-pick-dev="${dv.id}" class="w-full text-left p-2.5 rounded-xl border transition text-xs ${chosenId === dv.id ? 'border-[var(--primary)] bg-[var(--primary-light)]' : 'border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]'}">
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-bold truncate">${esc(getHouseDisplayTitle(h))}</span>
                    <div class="flex items-center gap-1 shrink-0">
                      ${hasOpenPhoto ? `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold tint-primary">待拍</span>` : ''}
                      ${isRec ? `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold tint-warning">比對命中</span>` : ''}
                    </div>
                  </div>
                  <div class="text-[11px] text-[var(--muted-foreground)] truncate mt-0.5">${esc(`${h?.city || ''}${h?.district || ''}${h?.addressRaw || ''}`)} · ${esc(dv.status)}</div>
                </button>
              `;
            }).join('')}
          </div>

          ${openRems.length > 0 ? `
            <label class="flex items-center gap-2 p-2.5 rounded-xl tint-primary border border-primary-soft text-xs cursor-pointer">
              <input id="chk-complete-photo-rems" type="checkbox" class="w-auto accent-[var(--primary)]" checked />
              <span>同步標記完成 <b>${openRems.length}</b> 筆「📸 現場拍攝」待辦提醒</span>
            </label>
          ` : ''}

          <div class="flex justify-end gap-2 pt-2 border-t border-[var(--card-border)]">
            <button type="button" data-close="1" class="px-3 py-2 rounded-xl text-xs border border-[var(--border)]">取消</button>
            <button type="button" id="btn-confirm-scout-link" class="px-4 py-2 rounded-xl text-xs font-bold btn-primary">確認關聯並回標</button>
          </div>
        `}
      </div>
    `);

    const qEl = document.getElementById('inp-scout-link-q');
    if (qEl) {
      qEl.oninput = () => {
        const kw = qEl.value.trim();
        document.querySelectorAll('[data-pick-dev]').forEach((b) => {
          const dv = getDevCase(b.dataset.pickDev);
          const h = getHouse(dv?.houseId);
          const hit = !kw || matchMultiKeywords([getHouseDisplayTitle(h), h?.city, h?.district, h?.addressRaw, dv?.ownerName], kw);
          b.classList.toggle('hidden', !hit);
        });
      };
    }
    document.querySelectorAll('[data-pick-dev]').forEach((b) => {
      b.onclick = () => {
        chosenId = b.dataset.pickDev;
        renderBody();
      };
    });
    const confirmBtn = document.getElementById('btn-confirm-scout-link');
    if (confirmBtn) {
      confirmBtn.onclick = async () => {
        if (!chosenId) return;
        const completePhotoReminders = Boolean(document.getElementById('chk-complete-photo-rems')?.checked);
        closeModal();
        await applyScoutLinkToDevCase(mission, chosenId, { completePhotoReminders, modeLabel: '關聯隨手拍', navigateToDev: false });
      };
    }
  };
  renderBody();
}

function openPickScoutForDevModal(devCaseId) {
  const dv = getDevCase(devCaseId);
  if (!dv) return;
  const h = getHouse(dv.houseId);
  const linkedSet = new Set((dv.scoutMissionRefs || []).map((r) => r.missionId || r.id));
  const list = (scoutState.missions || []).filter((m) => !linkedSet.has(m.missionId || m.id));
  const openRems = getOpenFieldPhotoRemindersForDev(devCaseId);

  openModal(`
    <div class="space-y-3.5">
      <div class="flex items-center justify-between gap-2">
        <div>
          <h3 class="font-bold text-base">＋ 關聯掃街任務</h3>
          <div class="text-[11px] text-[var(--muted-foreground)] mt-0.5">${esc(getHouseDisplayTitle(h))}</div>
        </div>
        <button type="button" data-close="1" class="px-2.5 py-1 rounded-lg border border-[var(--border)] text-xs">✕</button>
      </div>

      ${!isScoutConfigured() ? `
        <div class="p-4 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-center space-y-2">
          <div class="text-[var(--muted-foreground)]">尚未設定外勤隨手拍連線。</div>
          <button type="button" id="btn-pick-scout-cfg" class="px-3 py-1.5 rounded-lg font-bold btn-primary">⚙ 立即設定連線</button>
        </div>
      ` : list.length === 0 ? `
        <div class="p-4 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-center space-y-2">
          <div class="text-[var(--muted-foreground)]">${scoutState.missions.length === 0 ? '尚未拉取隨手拍任務清單。' : '目前沒有其他尚未關聯的隨手拍任務。'}</div>
          <button type="button" id="btn-pick-scout-sync" class="px-3 py-1.5 rounded-lg font-bold tint-primary border border-primary-soft">↻ 立即同步隨手拍</button>
        </div>
      ` : `
        <input id="inp-pick-scout-q" type="text" placeholder="搜尋任務編號、路名、品牌、電話..." class="w-full" />
        ${openRems.length > 0 ? `
          <label class="flex items-center gap-2 p-2.5 rounded-xl tint-primary border border-primary-soft text-xs cursor-pointer">
            <input id="chk-pick-complete-photo" type="checkbox" class="w-auto accent-[var(--primary)]" checked />
            <span>關聯後同步標記完成 <b>${openRems.length}</b> 筆「📸 現場拍攝」待辦</span>
          </label>
        ` : ''}
        <div class="max-h-64 overflow-y-auto space-y-1.5 pr-0.5">
          ${list.map((m) => `
            <button type="button" data-attach-scout="${esc(m.id)}" class="w-full text-left p-2.5 rounded-xl border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)] text-xs">
              <div class="flex items-center justify-between gap-2">
                <span class="font-bold truncate">${esc(m.title)}</span>
                <span class="px-1.5 py-0.5 rounded-full text-[10px] font-semibold tint-muted shrink-0">${esc(m.type)}</span>
              </div>
              <div class="text-[11px] text-[var(--muted-foreground)] truncate mt-0.5">${esc(m.missionId)} · ${esc(m.date || '未記日期')}${m.primaryLocation ? ` · ${esc(m.primaryLocation)}` : ''}</div>
            </button>
          `).join('')}
        </div>
      `}
    </div>
  `);

  const cfgBtn = document.getElementById('btn-pick-scout-cfg');
  if (cfgBtn) cfgBtn.onclick = () => openScoutSettingsModal(() => openPickScoutForDevModal(devCaseId));
  const syncBtn = document.getElementById('btn-pick-scout-sync');
  if (syncBtn) syncBtn.onclick = async () => { await fetchScoutMissions(); openPickScoutForDevModal(devCaseId); };
  const qEl = document.getElementById('inp-pick-scout-q');
  if (qEl) {
    qEl.oninput = () => {
      const kw = qEl.value.trim();
      document.querySelectorAll('[data-attach-scout]').forEach((b) => {
        const m = scoutState.missions.find((x) => x.id === b.dataset.attachScout);
        const hit = !kw || (m && matchMultiKeywords([m.missionId, m.title, m.primaryLocation, m.brand, m.phone, m.rawText], kw));
        b.classList.toggle('hidden', !hit);
      });
    };
  }
  document.querySelectorAll('[data-attach-scout]').forEach((b) => {
    b.onclick = async () => {
      const m = scoutState.missions.find((x) => x.id === b.dataset.attachScout);
      if (!m) return;
      const completePhotoReminders = Boolean(document.getElementById('chk-pick-complete-photo')?.checked);
      closeModal();
      await applyScoutLinkToDevCase(m, devCaseId, { completePhotoReminders, modeLabel: '關聯隨手拍', navigateToDev: false });
    };
  });
}

function openScheduleFieldPhotoModal(devCaseId) {
  const dv = getDevCase(devCaseId);
  if (!dv) return;
  const h = getHouse(dv.houseId);
  const title = getHouseDisplayTitle(h);
  const defaultDate = addDays(todayStr(), 1);
  const presets = ['外觀', '門牌', '信箱與佈告欄', '巷寬與環境'];

  openModal(`
    <form id="form-field-photo" class="space-y-3.5 text-xs">
      <div class="flex items-center justify-between gap-2">
        <div>
          <h3 class="font-bold text-base">📸 排定現場拍攝</h3>
          <div class="text-[11px] text-[var(--muted-foreground)] mt-0.5">${esc(title)}${h?.addressRaw ? ` · ${esc(h.addressRaw)}` : ''}</div>
        </div>
        <button type="button" data-close="1" class="px-2.5 py-1 rounded-lg border border-[var(--border)] text-xs">✕</button>
      </div>

      <div class="grid grid-cols-2 gap-2.5">
        <label class="space-y-1">
          <span class="font-semibold">拍攝日期</span>
          <input id="fp-date" type="date" value="${defaultDate}" required />
        </label>
        <label class="space-y-1">
          <span class="font-semibold">時間（選填）</span>
          <input id="fp-time" type="time" value="" />
        </label>
      </div>

      <div class="space-y-1.5">
        <span class="font-semibold block">拍攝重點</span>
        <div class="flex flex-wrap gap-1.5">
          ${presets.map((p) => `
            <label class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] cursor-pointer select-none">
              <input type="checkbox" name="fp-focus" value="${p}" class="w-auto accent-[var(--primary)]" ${['外觀', '門牌'].includes(p) ? 'checked' : ''} />
              <span>${p}</span>
            </label>
          `).join('')}
        </div>
        <input id="fp-note" type="text" placeholder="補充說明（例：確認一樓店面現況、轉角紅布條電話）" />
      </div>

      <div class="flex items-center gap-3">
        <span class="font-semibold">優先級</span>
        <label class="inline-flex items-center gap-1 cursor-pointer">
          <input type="radio" name="fp-priority" value="P2" class="w-auto accent-[var(--primary)]" checked />
          <span>P2 一般</span>
        </label>
        <label class="inline-flex items-center gap-1 cursor-pointer">
          <input type="radio" name="fp-priority" value="P1" class="w-auto accent-[var(--primary)]" />
          <span>P1 優先</span>
        </label>
      </div>

      <div class="flex justify-end gap-2 pt-2 border-t border-[var(--card-border)]">
        <button type="button" data-close="1" class="px-3 py-2 rounded-xl border border-[var(--border)]">取消</button>
        <button type="submit" class="px-4 py-2 rounded-xl font-bold btn-primary">建立拍攝提醒</button>
      </div>
    </form>
  `);

  document.getElementById('form-field-photo').onsubmit = (e) => {
    e.preventDefault();
    const dueDate = document.getElementById('fp-date').value || defaultDate;
    const dueTime = normalizeDueTime(document.getElementById('fp-time').value);
    const checked = [...document.querySelectorAll('input[name="fp-focus"]:checked')].map((el) => el.value);
    const extra = document.getElementById('fp-note').value.trim();
    const priority = document.querySelector('input[name="fp-priority"]:checked')?.value === 'P1' ? 'P1' : 'P2';
    const focusParts = [...checked];
    if (extra) focusParts.push(extra);
    const remTitle = `📸 現場拍攝：${title}${focusParts.length ? `（${focusParts.join('、')}）` : ''}`;
    const newRem = {
      id: genId('R'),
      sourceType: 'devCase',
      sourceId: dv.id,
      kind: 'field_photo',
      priority,
      dedupKey: `devCase:${dv.id}:field_photo:${dueDate}`,
      title: remTitle,
      dueDate,
      dueTime,
      gcalEventId: '',
      contactIds: [],
      isContractObligation: false,
      status: 'open',
      snoozeCount: 0,
      originLogId: '',
      completedAt: null,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    db.reminders.unshift(newRem);
    syncReminderToCalendar('upsert', newRem);
    closeModal();
    persist(`已排定 ${dueDate} 現場拍攝提醒`);
    render();
  };
}

function renderScoutPanel() {
  const { all, pendingCount, filtered } = getFilteredScoutMissions();
  if (!filtered.some((m) => m.id === ui.selectedScoutId)) {
    ui.selectedScoutId = filtered[0]?.id || null;
  }
  const sel = filtered.find((m) => m.id === ui.selectedScoutId) || null;
  const selMatches = sel ? findScoutCrmMatches(sel) : null;
  const scoutStCls = {
    '可開發': 'tint-success',
    '待查證': 'tint-warning',
    '待補拍': 'tint-error',
    '已轉CRM': 'tint-primary',
    '略過': 'tint-muted',
  };
  const mapUrl = sel && (sel.primaryLocation || (sel.gps?.lat && sel.gps?.lng))
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(sel.primaryLocation || `${sel.gps.lat},${sel.gps.lng}`)}`
    : '';

  return `
    <div class="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-start">
      <!-- Left: Sticky Filters + List -->
      <div class="md:col-span-5 lg:col-span-4 md:sticky md:top-[68px] md:max-h-[calc(100vh-5.25rem)] flex flex-col gap-2 min-w-0 ${ui.mobileDetailOpen ? 'hidden md:flex' : 'flex'}">
        <div class="list-sticky-head shrink-0 -mx-3 px-3 sm:-mx-5 sm:px-5 md:mx-0 md:px-0 -mt-1.5 md:mt-0 pt-1.5 md:pt-0 pb-2 space-y-2 border-b border-[var(--card-border)] overflow-x-hidden">
          ${renderDevSubBar('scout')}
          <input id="search-scout" type="text" placeholder="關鍵字（空白且 +或 -排除）" value="${esc(ui.scoutSearch || '')}" class="w-full" />
          <div id="scout-st-filter-bar" class="flex gap-1 overflow-x-auto no-scrollbar pb-0.5">
            ${SCOUT_STATUS_FILTERS.map((s) => {
              const active = (ui.scoutStatusFilter || '待轉入') === s;
              const stCount = s === '待轉入'
                ? pendingCount
                : (s === '全部' ? all.length : all.filter((x) => x.status === s).length);
              const label = (s === '待轉入' || s === '已轉CRM' || s === '全部')
                ? `${s} (${stCount})`
                : (stCount > 0 ? `${s} (${stCount})` : s);
              return `<button type="button" data-act="scout-st" data-val="${s}" data-active="${active}" class="px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 whitespace-nowrap ${active ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]'}">${label}</button>`;
            }).join('')}
          </div>
          <div id="scout-type-filter-bar" class="flex gap-1 overflow-x-auto no-scrollbar pb-0.5">
            ${SCOUT_TYPE_FILTERS.map((t) => {
              const active = (ui.scoutTypeFilter || '全部') === t;
              return `<button type="button" data-act="scout-type" data-val="${t}" data-active="${active}" class="px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 whitespace-nowrap ${active ? 'tint-accent border border-[var(--accent)]' : 'bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]'}">${t}</button>`;
            }).join('')}
          </div>
        </div>

        <div data-scroll-box="list" class="space-y-1.5 md:flex-1 md:min-h-0 md:overflow-y-auto md:pr-0.5">
          ${!isScoutConfigured() ? `
            <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-5 text-center text-xs space-y-2.5">
              <div class="font-bold text-sm">尚未連接外勤隨手拍</div>
              <div class="text-[var(--muted-foreground)] leading-relaxed">填入獨立的 <code>cclin-field-scout</code> GAS 網址與存取密鑰，即可在這裡單向拉取路上拍攝的任務包並一鍵轉入開發。</div>
              <button type="button" data-act="open-scout-settings" class="px-4 py-2 rounded-xl font-bold btn-primary">⚙ 設定隨手拍連線</button>
            </div>
          ` : scoutState.status === 'loading' && all.length === 0 ? `
            <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-5 text-center text-xs text-[var(--muted-foreground)]">正在同步隨手拍任務...</div>
          ` : scoutState.status === 'error' && all.length === 0 ? `
            <div class="bg-[var(--card)] border border-error-soft rounded-xl p-5 text-center text-xs space-y-2">
              <div class="font-bold text-[var(--error)]">同步失敗：${esc(scoutState.message)}</div>
              <button type="button" data-act="scout-sync" class="px-3 py-1.5 rounded-lg font-bold tint-primary border border-primary-soft">↻ 重試同步</button>
            </div>
          ` : all.length === 0 ? `
            <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-5 text-center text-xs space-y-2">
              <div class="text-[var(--muted-foreground)]">${scoutState.status === 'ready' ? '隨手拍目前尚無任務紀錄。' : '已設定連線，點下方同步拉取最新任務。'}</div>
              <button type="button" data-act="scout-sync" class="px-3.5 py-1.5 rounded-lg font-bold btn-primary">↻ 同步隨手拍</button>
            </div>
          ` : filtered.length === 0 ? `
            <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 text-center text-xs space-y-2">
              <div class="text-[var(--muted-foreground)]">${(ui.scoutStatusFilter || '待轉入') === '待轉入' && pendingCount === 0 ? `目前無待轉入任務（已同步共 ${all.length} 筆，可查看「已轉CRM」或「全部」）` : '目前篩選無符合任務'}</div>
              <div class="flex flex-wrap items-center justify-center gap-1.5">
                ${(ui.scoutStatusFilter || '待轉入') === '待轉入' && all.some((x) => x.status === '已轉CRM') ? `<button type="button" data-act="scout-st" data-val="已轉CRM" class="px-3 py-1 rounded-lg font-semibold tint-primary border border-primary-soft">查看已轉CRM</button>` : ''}
                <button type="button" data-act="clear-scout-filters" class="px-3 py-1 rounded-lg font-semibold border border-[var(--border)] hover:border-[var(--primary)]">顯示全部</button>
              </div>
            </div>
          ` : filtered.map((m) => {
            const mt = findScoutCrmMatches(m);
            const active = m.id === ui.selectedScoutId;
            return `
              <button type="button" data-sel-scout="${esc(m.id)}" class="w-full text-left p-2.5 rounded-xl border transition ${active ? 'border-[var(--primary)] bg-[var(--primary-light)]' : 'border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]'}">
                <div class="flex items-start justify-between gap-2">
                  <div class="text-sm font-bold truncate">${esc(m.title)}</div>
                  <span class="px-1.5 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${scoutStCls[m.status] || 'tint-muted'}">${esc(m.status)}</span>
                </div>
                <div class="text-[11px] text-[var(--muted-foreground)] truncate mt-0.5">${esc(m.missionId)} · ${esc(m.type)}${m.date ? ` · ${esc(m.date)}` : ''}</div>
                <div class="flex flex-wrap items-center gap-1 mt-1">
                  ${m.brand ? `<span class="text-[11px] text-[var(--foreground)] font-medium truncate max-w-[140px]">${esc(m.brand)}</span>` : ''}
                  ${m.phone ? `<span class="text-[11px] text-[var(--muted-foreground)] tabular-nums">${esc(m.phone)}</span>` : ''}
                  ${mt.badges.map((b) => `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold ${b.cls}">${esc(b.text)}</span>`).join('')}
                </div>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <!-- Right: Detail -->
      <div data-scroll-box="detail" class="md:col-span-7 lg:col-span-8 md:sticky md:top-[68px] md:max-h-[calc(100vh-5.25rem)] md:overflow-y-auto md:pr-1 ${ui.mobileDetailOpen ? 'block' : 'hidden md:block'}">
        ${!sel ? `
          <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-8 text-center text-sm text-[var(--muted-foreground)]">
            ${isScoutConfigured() ? '請點選左側任務檢視 AI 現場辨識與照片連結' : '請先完成外勤隨手拍連線設定'}
          </div>
        ` : `
          <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <button data-act="mobile-back" class="md:hidden text-xs font-semibold text-[var(--primary)]">← 返回</button>
              <div class="flex flex-wrap items-center gap-1.5 ml-auto">
                <button type="button" data-act="scout-promote-new" data-id="${esc(sel.id)}" class="px-3 py-1.5 rounded-lg text-xs font-bold btn-primary">✓ 轉入新開發案</button>
                <button type="button" data-act="scout-link-existing" data-id="${esc(sel.id)}" class="px-2.5 py-1.5 rounded-lg text-xs font-bold ${selMatches?.primaryTargetDevId ? 'btn-accent ring-2 ring-[var(--warning)]' : 'border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]'}">＋ 關聯至既有開發案</button>
                ${sel.phone ? `<a href="tel:${esc(normalizePhone(sel.phone) || sel.phone)}" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]">📞 撥號</a>` : ''}
                ${mapUrl ? `<a href="${esc(mapUrl)}" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]">🗺 地圖</a>` : ''}
                <button type="button" data-act="scout-jump-market" data-id="${esc(sel.id)}" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold tint-primary border border-primary-soft">📊 查這區行情</button>
                ${sel.folderUrl ? `<a href="${esc(sel.folderUrl)}" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]">📂 開雲端資料夾</a>` : ''}
              </div>
            </div>

            ${selMatches && (selMatches.badges.length > 0) ? `
              <div class="p-3 rounded-xl tint-warning border border-warning-soft text-xs space-y-1.5">
                <div class="flex flex-wrap items-center gap-1.5">
                  ${selMatches.badges.map((b) => `<span class="px-2 py-0.5 rounded-full font-bold ${b.cls}">${esc(b.text)}</span>`).join('')}
                </div>
                ${selMatches.pendingPhotoDevCases.map((dv) => {
                  const h = getHouse(dv.houseId);
                  return `<div>• 待拍開發單：<button type="button" data-act="jump-entity" data-type="devCase" data-id="${dv.id}" class="font-bold text-[var(--primary)] hover:underline">${esc(getHouseDisplayTitle(h))}</button></div>`;
                }).join('')}
                ${selMatches.linkedDevCases.map((dv) => {
                  const h = getHouse(dv.houseId);
                  return `<div>• 已關聯開發案：<button type="button" data-act="jump-entity" data-type="devCase" data-id="${dv.id}" class="font-bold text-[var(--primary)] hover:underline">${esc(getHouseDisplayTitle(h))}</button></div>`;
                }).join('')}
                ${selMatches.activeListings.slice(0, 2).map((l) => {
                  const h = getHouse(l.houseId);
                  const lTitle = typeof getListingDisplayTitle === 'function' ? getListingDisplayTitle(l, h) : getHouseDisplayTitle(h);
                  return `<div>• 在售中案件：<button type="button" data-act="jump-entity" data-type="listing" data-id="${l.id}" class="font-bold text-[var(--primary)] hover:underline">${esc(lTitle)}（${esc(l.source)}・${l.priceAsk}萬）</button></div>`;
                }).join('')}
                ${selMatches.matchedContacts.slice(0, 2).map((c) => `<div>• 符合聯絡人：<button type="button" data-act="jump-entity" data-type="contact" data-id="${c.id}" class="font-bold text-[var(--primary)] hover:underline">${esc(c.name)}</button></div>`).join('')}
              </div>
            ` : ''}

            ${(sel.locationSource === 'gps' || sel.locationVerified === false) ? `
              <div class="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                ⚠ 目前僅有 GPS 反查地址，建議先補確認正式門牌
              </div>
            ` : ''}

            <!-- 01｜資料 -->
            <section class="space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="px-2 py-0.5 rounded-md text-[11px] font-bold tint-primary">01｜資料</span>
                  <span class="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold bg-[var(--foreground)] text-[var(--background)]">${esc(sel.missionId)}</span>
                  <span class="px-2 py-0.5 rounded-full font-semibold ${scoutStCls[sel.status] || 'tint-muted'}">${esc(sel.status)}</span>
                  <span class="px-2 py-0.5 rounded-full font-semibold tint-accent">${esc(sel.type)}</span>
                </div>
                ${sel.capturedAt || sel.date ? `<span class="text-[11px] text-[var(--muted-foreground)] tabular-nums">${esc(sel.capturedAt || sel.date)}</span>` : ''}
              </div>
              <div class="space-y-1">
                <div class="text-lg font-bold">${esc(sel.title)}</div>
                <div class="text-xs text-[var(--muted-foreground)] flex flex-wrap gap-x-3 gap-y-1">
                  ${sel.primaryLocation ? `<span>📍 ${esc(sel.primaryLocation)}</span>` : ''}
                  ${sel.brand ? `<span>🏢 ${esc(sel.brand)}</span>` : ''}
                  ${sel.contactName ? `<span>👤 ${esc(sel.contactName)}</span>` : ''}
                  ${sel.phone ? `<span>📞 <b class="text-[var(--foreground)]">${esc(sel.phone)}</b></span>` : ''}
                  ${sel.priceHint ? `<span>💰 ${esc(sel.priceHint)}</span>` : ''}
                  ${sel.sizeHint ? `<span>📐 ${esc(sel.sizeHint)}</span>` : ''}
                </div>
              </div>

              ${sel.photos && sel.photos.length > 0 ? `
                <div class="space-y-1.5">
                  <div class="text-xs font-bold">📷 現場照片（${sel.photos.length}）</div>
                  <div class="flex gap-2 overflow-x-auto pb-1">
                    ${sel.photos.map((p) => `
                      <a href="${esc(p.fileUrl || sel.folderUrl || '#')}" ${p.fileUrl || sel.folderUrl ? 'target="_blank" rel="noopener noreferrer"' : ''} class="shrink-0 w-24 rounded-xl border border-[var(--border)] bg-[var(--background)] overflow-hidden hover:border-[var(--primary)] block">
                        ${p.thumb
                          ? `<img src="${esc(p.thumb)}" alt="${esc(p.role)}" class="w-24 h-20 object-cover block" loading="lazy" />`
                          : `<div class="w-24 h-20 flex items-center justify-center text-[11px] text-[var(--muted-foreground)]">開啟原圖 ↗</div>`}
                        <div class="px-1.5 py-1 text-[10px] font-semibold truncate text-center">${esc(p.role)}</div>
                      </a>
                    `).join('')}
                  </div>
                </div>
              ` : ''}

              <!-- AI 三層情報檢視 -->
              ${sel.fieldAnalysis.discovery ? `
                <div class="p-3 rounded-xl tint-primary border border-primary-soft text-xs space-y-1">
                  <div class="font-bold text-[var(--primary)]">整組發現摘要</div>
                  <div class="text-[var(--foreground)] leading-relaxed">${esc(sel.fieldAnalysis.discovery)}</div>
                </div>
              ` : ''}
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-1.5">
                  <div class="font-bold text-[var(--primary)]">現場事實</div>
                  ${sel.fieldAnalysis.facts.length
                    ? `<ul class="list-disc pl-4 space-y-0.5 text-[var(--foreground)]">${sel.fieldAnalysis.facts.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`
                    : `<div class="text-[var(--muted-foreground)]">無</div>`}
                </div>
                <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-1.5">
                  <div class="font-bold text-[var(--foreground)]">推論</div>
                  ${sel.fieldAnalysis.leads.length
                    ? `<ul class="list-disc pl-4 space-y-0.5 text-[var(--foreground)]">${sel.fieldAnalysis.leads.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`
                    : `<div class="text-[var(--muted-foreground)]">無</div>`}
                </div>
                <div class="p-3 rounded-xl bg-[var(--background)] border border-warning-soft space-y-1.5">
                  <div class="font-bold text-[var(--warning)]">待查證清單</div>
                  ${sel.fieldAnalysis.toVerify.length
                    ? `<ul class="list-disc pl-4 space-y-0.5 text-[var(--foreground)]">${sel.fieldAnalysis.toVerify.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`
                    : `<div class="text-[var(--muted-foreground)]">無</div>`}
                </div>
              </div>
              ${sel.fieldAnalysis.suggestedActions && sel.fieldAnalysis.suggestedActions.length ? `
                <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs space-y-1">
                  <div class="font-bold text-[var(--foreground)]">建議後續行動</div>
                  <ul class="list-disc pl-4 space-y-0.5 text-[var(--foreground)]">${sel.fieldAnalysis.suggestedActions.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
                </div>
              ` : ''}
              ${sel.fieldAnalysis.usedLegacy ? `<div class="text-[10px] text-[var(--muted-foreground)]">（向下相容舊版欄位顯示）</div>` : ''}

              ${sel.rawText || sel.summary ? `
                <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs space-y-1.5">
                  ${sel.summary ? `<div><span class="font-bold">摘要：</span>${esc(sel.summary)}</div>` : ''}
                  ${sel.rawText ? `<div class="whitespace-pre-wrap text-[var(--muted-foreground)]"><span class="font-bold text-[var(--foreground)]">看板原文：</span>${esc(sel.rawText)}</div>` : ''}
                </div>
              ` : ''}
            </section>

            <!-- 02｜關聯（預設縮列） -->
            <details class="pt-4 border-t border-[var(--card-border)] group text-xs">
              <summary class="flex items-center justify-between gap-2 cursor-pointer select-none list-none py-1">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="px-2 py-0.5 rounded-md text-[11px] font-bold tint-primary shrink-0">02｜關聯</span>
                  <span class="text-[var(--muted-foreground)] truncate">無相關資料</span>
                </div>
                <span class="text-[11px] text-[var(--muted-foreground)] shrink-0 group-open:rotate-180 transition-transform">▾</span>
              </summary>
              <div class="mt-2 p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)]">
                無相關資料（維持外勤情報收件匣定位，轉入／關聯後統一由 A / AT 物件端管理）。
              </div>
            </details>

            <!-- 03｜歷史 -->
            ${renderScoutContextTimeline(sel)}

            <!-- 04｜未來擴充模塊 -->
            ${renderFutureModuleStub()}
          </div>
        `}
      </div>
    </div>
  `;
}

function renderDev() {
  const sub = ['scout', 'devCase', 'comm', 'market'].includes(ui.devSub) ? ui.devSub : 'devCase';
  if (ui.devSub !== sub) ui.devSub = sub;
  if (sub === 'scout') return renderScoutPanel();
  if (sub === 'devCase') return renderDevCasePanel();
  if (sub === 'comm') return renderCommPanel();
  return renderMarketPanel();
}

function renderDevCasePanel() {
  const advFilterCount = (ui.devTypeFilter !== '全部' ? 1 : 0) + (ui.devParkFilter !== '全部' ? 1 : 0);
  const matchesBase = (d) => {
    if (ui.devStFilter !== '全部' && d.status !== ui.devStFilter) return false;
    const h = getHouse(d.houseId);
    if (ui.devTypeFilter !== '全部' && (h?.buildingType || '') !== ui.devTypeFilter) return false;
    if (!matchesParkingFilter(h?.parkingType, ui.devParkFilter)) return false;
    const fullAddr = `${h?.city || ''}${h?.district || ''}${h?.addressRaw || ''}`;
    const urls = Array.isArray(d.competitorUrls) ? d.competitorUrls : (d.competitorUrl ? [d.competitorUrl] : []);
    return matchMultiKeywords([
      d.code,
      h?.code,
      h?.tempCode,
      h?.title,
      h?.city,
      h?.district,
      h?.addressRaw,
      fullAddr,
      h?.buildingRegNo,
      h?.buildingType,
      h?.parkingType,
      h?.parkingNote,
      h?.ownerMailAddress,
      h?.acquiredNote,
      d.ownerName,
      d.devSource,
      d.status,
      ...urls,
      d.note,
    ], ui.searchDev);
  };
  const baseMatches = db.devCases.filter(matchesBase);
  const srcCounts = { 全部: baseMatches.length };
  DEV_SOURCES.forEach((s) => {
    srcCounts[s] = baseMatches.filter((d) => d.devSource === s).length;
  });
  const filteredRaw = ui.devSrcFilter === '全部'
    ? baseMatches
    : baseMatches.filter((d) => d.devSource === ui.devSrcFilter);
  const filtered = sortByLatest(filteredRaw, ui.devSort);

  const sel = getDevCase(ui.selectedDevId) || filtered[0] || null;
  const selH = sel ? getHouse(sel.houseId) : null;
  const ls = sel ? getDevLetterSummary(sel.id) : { round: 0, lastDate: '', history: [] };
  const selUrls = sel
    ? (Array.isArray(sel.competitorUrls) ? sel.competitorUrls : (sel.competitorUrl ? [sel.competitorUrl] : []))
    : [];
  const dupHouseHits = selH
    ? findDuplicateHouses(selH.buildingRegNo, selH.city, selH.district, selH.addressRaw, selH.id)
    : [];
  const selComm = selH?.communityId ? getComm(selH.communityId) : null;
  const suggestedComm = (selH && !selH.communityId)
    ? matchCommunityByNameAndAddress(extractCommunityNameFromText(selH.acquiredNote) || '', selH.city, selH.district, selH.addressRaw, selH.id)
    : null;
  const selListings = selH ? db.listings.filter((l) => l.houseId === selH.id) : [];
  const primaryOwnerObj = (selH?.owners || []).find((o) => o.isPrimaryContact) || (selH?.owners || [])[0] || null;
  const primaryOwnerContact = primaryOwnerObj ? getContact(primaryOwnerObj.contactId) : null;

  return `
    <div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
      <div class="md:col-span-5 lg:col-span-4 md:sticky md:top-[68px] md:h-[calc(100vh-5.25rem)] md:flex md:flex-col ${ui.mobileDetailOpen ? 'hidden md:flex' : 'flex flex-col'}">
        <div class="list-sticky-head shrink-0 -mx-3 px-3 sm:-mx-5 sm:px-5 md:mx-0 md:px-0 -mt-1.5 md:mt-0 pt-1.5 md:pt-0 pb-2 space-y-2 border-b border-[var(--card-border)] overflow-x-hidden">
          ${renderDevSubBar('devCase')}
          <div class="flex items-center gap-1.5">
            <input id="search-dev-case" type="search" value="${esc(ui.searchDev)}" placeholder="編號 / 關鍵字（空白且 +或 -排除）" class="flex-1 min-w-0 bg-[var(--card)]" />
            <button type="button" data-act="toggle-dev-filter" class="px-2.5 py-2 rounded-lg text-xs font-bold shrink-0 whitespace-nowrap border ${advFilterCount > 0 || ui.devFilterOpen ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]' : 'bg-[var(--card)] border-[var(--border)] text-[var(--foreground)] hover:border-[var(--primary)]'}">篩選${advFilterCount > 0 ? ` (${advFilterCount})` : ''}</button>
          </div>
          ${ui.devFilterOpen ? `
            <div class="p-2.5 rounded-xl bg-[var(--card)] border border-primary-soft space-y-2 text-xs">
              <div class="grid grid-cols-2 gap-2">
                <label class="space-y-1 block">
                  <span class="text-[var(--muted-foreground)] font-semibold">建築類型</span>
                  <select id="sel-dev-type-filter">
                    <option value="全部" ${ui.devTypeFilter === '全部' ? 'selected' : ''}>全部</option>
                    ${BUILDING_TYPES.map((t) => `<option value="${esc(t)}" ${ui.devTypeFilter === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
                  </select>
                </label>
                <label class="space-y-1 block">
                  <span class="text-[var(--muted-foreground)] font-semibold">車位條件</span>
                  <select id="sel-dev-park-filter">
                    ${PARKING_FILTER_OPTIONS.map((p) => `<option value="${esc(p)}" ${ui.devParkFilter === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
                  </select>
                </label>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-[11px] text-[var(--muted-foreground)]">符合條件：${filtered.length} 筆</span>
                <button type="button" data-act="clear-dev-filter" class="text-xs font-semibold text-[var(--primary)] hover:underline">清除篩選</button>
              </div>
            </div>
          ` : ''}
          <!-- Source filter row: pinned left "全部" + independently scrollable right track -->
          <div class="flex items-center gap-1.5 overflow-x-hidden">
            <button data-act="dev-src" data-val="全部" ${ui.devSrcFilter === '全部' ? 'data-active="true"' : ''} class="px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 whitespace-nowrap ${ui.devSrcFilter === '全部' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]'}">全部</button>
            <div id="dev-src-filter-bar" class="pill-scroll-track items-center gap-1.5 no-scrollbar">
              ${DEV_SOURCES.map((s) => `<button data-act="dev-src" data-val="${esc(s)}" ${ui.devSrcFilter === s ? 'data-active="true"' : ''} class="px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 whitespace-nowrap ${ui.devSrcFilter === s ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]'}">${esc(s)} (${srcCounts[s] ?? 0})</button>`).join('')}
            </div>
          </div>
          <!-- Status filter row: pinned left "全部" + independently scrollable right track -->
          <div class="flex items-center gap-1.5 overflow-x-hidden">
            <button data-act="dev-st" data-val="全部" ${ui.devStFilter === '全部' ? 'data-active="true"' : ''} class="px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 whitespace-nowrap ${ui.devStFilter === '全部' ? 'bg-[var(--foreground)] text-[var(--background)]' : 'bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]'}">全部</button>
            <div id="dev-st-filter-bar" class="pill-scroll-track items-center gap-1.5 no-scrollbar">
              ${DEV_STATUSES.map((s) => `<button data-act="dev-st" data-val="${esc(s)}" ${ui.devStFilter === s ? 'data-active="true"' : ''} class="px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 whitespace-nowrap ${ui.devStFilter === s ? 'bg-[var(--foreground)] text-[var(--background)]' : 'bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]'}">${esc(s)}</button>`).join('')}
            </div>
          </div>
        </div>
        <div data-scroll-box="list" class="flex-1 min-h-0 md:overflow-y-auto md:pr-1 pt-2 space-y-2">
          ${filtered.length === 0 ? (() => {
            const hasKw = Boolean(String(ui.searchDev || '').trim());
            const hasOtherF = ui.devSrcFilter !== '全部' || ui.devStFilter !== '全部' || advFilterCount > 0;
            return `
              <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-5 text-center space-y-2.5">
                <div class="text-xs font-semibold text-[var(--muted-foreground)]">${hasKw || hasOtherF ? '查無符合條件的開發案件' : '目前尚無開發案件'}</div>
                <div class="flex flex-wrap items-center justify-center gap-1.5">
                  ${hasKw ? `<button type="button" data-act="clear-dev-search" class="px-3 py-1.5 rounded-lg text-xs font-semibold tint-primary border border-primary-soft hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)]">清除關鍵字</button>` : ''}
                  ${hasOtherF ? `<button type="button" data-act="reset-dev-all-filters" class="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--background)] hover:border-[var(--primary)]">重設篩選</button>` : ''}
                  ${!hasKw && !hasOtherF ? `<button type="button" data-act="open-new-dev" class="px-3 py-1.5 rounded-lg text-xs font-bold btn-primary">＋ 新增開發</button>` : ''}
                </div>
              </div>
            `;
          })() : filtered.map((d) => {
            const h = getHouse(d.houseId);
            const lsum = getDevLetterSummary(d.id);
            const active = sel?.id === d.id;
            const dispTitle = getHouseDisplayTitle(h);
            const addrSub = [h?.district, h?.addressRaw].filter(Boolean).join(' ');
            const urlCount = (Array.isArray(d.competitorUrls) ? d.competitorUrls.filter(Boolean) : (d.competitorUrl ? [d.competitorUrl] : [])).length;
            return `
              <button data-act="sel-dev" data-id="${d.id}" class="w-full text-left bg-[var(--card)] border rounded-xl p-3 space-y-1 transition ${active ? 'border-[var(--primary)] ring-1 ring-[var(--primary)]' : 'border-[var(--border)] card-hover'}">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-1 min-w-0">
                    ${d.code ? `<span class="px-1.5 py-0.5 rounded font-mono text-[11px] font-bold tint-accent shrink-0">${esc(d.code)}</span>` : ''}
                    ${h?.code ? `<span class="px-1.5 py-0.5 rounded font-mono text-[11px] font-bold tint-success shrink-0">${esc(h.code)}</span>` : ''}
                    <span class="px-2 py-0.5 rounded-full text-xs font-semibold tint-primary truncate">${esc(d.devSource)}</span>
                  </div>
                  <span class="px-2 py-0.5 rounded-full text-xs font-semibold ${DEV_ST_CLS[d.status] || 'tint-muted'} shrink-0">${esc(d.status)}</span>
                </div>
                <div class="font-bold text-sm truncate">${esc(dispTitle)}</div>
                ${addrSub && addrSub !== dispTitle ? `<div class="text-xs text-[var(--muted-foreground)] truncate">${esc(addrSub)}</div>` : ''}
                <div class="text-xs text-[var(--muted-foreground)] flex flex-wrap gap-x-2">
                  ${d.ownerName ? `<span class="font-semibold text-[var(--foreground)]">👤 ${esc(d.ownerName)}</span>` : ''}
                  <span>第 ${lsum.round} 輪信</span>
                  ${urlCount > 0 ? `<span class="text-[var(--primary)] font-semibold">🔗 競品 (${urlCount})</span>` : ''}
                  ${hasCoexistenceConflict(d.houseId) ? `<span class="text-[var(--warning)] font-bold">⚠ 同屋在售中</span>` : ''}
                </div>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <div data-scroll-box="detail" class="md:col-span-7 lg:col-span-8 md:sticky md:top-[68px] md:max-h-[calc(100vh-5.25rem)] md:overflow-y-auto md:pr-1 ${ui.mobileDetailOpen ? 'block' : 'hidden md:block'}">
        ${!sel ? `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-8 text-center text-sm text-[var(--muted-foreground)]">請選取或新增一筆開發物件</div>` : `
          <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <button data-act="mobile-back" class="md:hidden text-xs font-semibold text-[var(--primary)]">← 返回</button>
              <div class="flex flex-wrap gap-1.5 ml-auto">
                ${sel.status !== '已簽回' ? `<button data-act="open-promote-dev" data-id="${sel.id}" class="px-2.5 py-1.5 rounded-lg text-xs font-bold btn-accent">✓ 簽回轉入銷售</button>` : `<button data-act="jump-entity" data-type="listing" data-id="${sel.promotedListingId}" class="px-2.5 py-1.5 rounded-lg text-xs font-bold tint-success">已簽回・查看銷售 →</button>`}
                <button data-act="open-field-photo" data-id="${sel.id}" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]">📸 排定現場拍攝</button>
                <button data-act="open-letter-modal" data-id="${sel.id}" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold tint-primary">＋ 寄開發信</button>
                <button data-act="open-del-entity" data-type="devCase" data-id="${sel.id}" class="px-2.5 py-1.5 text-xs font-semibold btn-danger-outline">刪除</button>
              </div>
            </div>

            ${renderConflictBanner(sel.houseId)}

            ${dupHouseHits.length ? `
              <div class="p-3 rounded-xl tint-warning border border-warning-soft text-xs space-y-1">
                <div class="font-bold">⚠ 偵測到疑似重複房屋（建號或地址相近，請確認是否同一間）：</div>
                ${dupHouseHits.slice(0, 3).map((x) => `<div>• ${esc(getHouseAssetTag(x.house).full)}｜${esc(getHouseDisplayTitle(x.house))} — ${esc(x.reason)}</div>`).join('')}
              </div>
            ` : ''}

            <!-- 01｜資料（A / AT 物件與開發共用欄位） -->
            <section class="space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="px-2 py-0.5 rounded-md text-[11px] font-bold tint-primary">01｜資料</span>
                  ${sel.code ? `<span class="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold bg-[var(--foreground)] text-[var(--background)]">${esc(sel.code)}</span>` : ''}
                  ${selH?.code ? `<span class="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold tint-success">${esc(selH.code)}</span>` : ''}
                  <span class="px-2 py-0.5 rounded-full font-bold tint-primary">${esc(sel.devSource)}</span>
                  <span class="px-2 py-0.5 rounded-full font-semibold ${DEV_ST_CLS[sel.status] || 'tint-muted'}">${esc(sel.status)}</span>
                  <span class="text-[var(--muted-foreground)]">第 <b>${ls.round}</b> 輪開發信${ls.lastDate ? `（${ls.lastDate}）` : ''}</span>
                </div>
                ${formatEntityTimestamps(sel) ? `<span class="text-[11px] text-[var(--muted-foreground)] tabular-nums">${esc(formatEntityTimestamps(sel))}</span>` : ''}
              </div>

              <div>
                <div class="text-lg font-bold">${esc(getHouseDisplayTitle(selH))}</div>
                <div class="text-xs text-[var(--muted-foreground)] mt-0.5">${esc(selH?.city || '台北市')}${esc(selH?.district || '')} ${esc(selH?.addressRaw || '')} · ${esc(selH?.buildingType || '')} · 權狀 ${selH?.pingTotal || 0} 坪（主建 ${selH?.pingMain || 0} 坪）· ${selH?.parkingType || '無'}車位</div>
              </div>

              <!-- 房屋硬體與門牌欄位 -->
              ${selH ? `
                <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block col-span-2 sm:col-span-3">
                    <span>物件案名（選填，留空以地址顯示）</span>
                    <input data-bind="houses:${selH.id}:title" type="text" value="${esc(selH.title || '')}" placeholder="留空則以門牌地址顯示，簽回上架前再命名" />
                  </label>
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                    <span>縣市</span>
                    <input data-bind="houses:${selH.id}:city" type="text" value="${esc(selH.city || '台北市')}" placeholder="台北市" />
                  </label>
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                    <span>行政區</span>
                    <input data-bind="houses:${selH.id}:district" type="text" value="${esc(selH.district || '中山區')}" placeholder="中山區" />
                  </label>
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block col-span-2 sm:col-span-1">
                    <span>建築類型</span>
                    <select data-bind="houses:${selH.id}:buildingType">${BUILDING_TYPES.map((t) => `<option value="${esc(t)}" ${selH.buildingType === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
                  </label>
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block col-span-2 sm:col-span-3">
                    <span>門牌地址（含樓層／戶別）</span>
                    <input data-bind="houses:${selH.id}:addressRaw" type="text" value="${esc(selH.addressRaw || '')}" placeholder="例：建國北路二段107號3樓之1" />
                  </label>
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                    <span>建號</span>
                    <input data-bind="houses:${selH.id}:buildingRegNo" type="text" value="${esc(selH.buildingRegNo || '')}" placeholder="例：04383-000" />
                  </label>
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                    <span>地號</span>
                    <input data-bind="houses:${selH.id}:landRegNo" type="text" value="${esc(selH.landRegNo || '')}" />
                  </label>
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                    <span>車位</span>
                    <select data-bind="houses:${selH.id}:parkingType">${PARKING_TYPES.map((p) => `<option value="${p}" ${selH.parkingType === p ? 'selected' : ''}>${p}</option>`).join('')}</select>
                  </label>
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                    <span>主建實坪</span>
                    <input data-bind="houses:${selH.id}:pingMain" type="number" step="any" value="${selH.pingMain || 0}" />
                  </label>
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                    <span>權狀總坪</span>
                    <input data-bind="houses:${selH.id}:pingTotal" type="number" step="any" value="${selH.pingTotal || 0}" />
                  </label>
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                    <span>房數（選填）</span>
                    <input data-bind="houses:${selH.id}:rooms" type="number" step="1" min="0" value="${selH.rooms ?? ''}" placeholder="例：3" />
                  </label>
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                    <span>所在樓層</span>
                    <input data-bind="houses:${selH.id}:floor" type="number" step="1" value="${selH.floor ?? ''}" placeholder="例：5" />
                  </label>
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                    <span>總樓層</span>
                    <input data-bind="houses:${selH.id}:floorTotal" type="number" step="1" min="1" value="${selH.floorTotal ?? ''}" placeholder="例：12" />
                  </label>
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                    <span>有無電梯</span>
                    <select data-bind="houses:${selH.id}:hasElevator">
                      <option value="" ${!selH.hasElevator ? 'selected' : ''}>未填</option>
                      <option value="有" ${selH.hasElevator === '有' ? 'selected' : ''}>有電梯</option>
                      <option value="無" ${selH.hasElevator === '無' ? 'selected' : ''}>無電梯</option>
                    </select>
                  </label>
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block col-span-2 sm:col-span-2">
                    <span>建築完成日${calcHouseAge(selH.builtDate) !== null ? `（屋齡約 ${calcHouseAge(selH.builtDate)} 年）` : ''}</span>
                    <input data-bind="houses:${selH.id}:builtDate" type="text" value="${esc(selH.builtDate || '')}" placeholder="例：民國85年 或 1996-05" />
                  </label>
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block col-span-2 sm:col-span-1">
                    <span>使用分區</span>
                    <input data-bind="houses:${selH.id}:zoning" type="text" value="${esc(selH.zoning || '')}" placeholder="例：第四種住宅區" />
                  </label>
                </div>
              ` : ''}

              <!-- 開發追蹤進度欄位 -->
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2 border-t border-[var(--card-border)]">
                <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                  <span>開發狀態</span>
                  <select data-bind="devCases:${sel.id}:status">${DEV_STATUSES.map((s) => `<option value="${s}" ${sel.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
                </label>
                <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                  <span>開發來源</span>
                  <select data-bind="devCases:${sel.id}:devSource">${DEV_SOURCES.map((s) => `<option value="${s}" ${sel.devSource === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
                </label>
                <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                  <span>屋主意願</span>
                  <select data-bind="devCases:${sel.id}:ownerMotivation">${MOTIVATIONS.map((s) => `<option value="${s}" ${sel.ownerMotivation === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
                </label>
                <label class="text-xs text-[var(--muted-foreground)] space-y-1 block col-span-2 sm:col-span-3">
                  <span>屋主姓名／稱呼${primaryOwnerContact ? `（已連結：${primaryOwnerContact.code ? `${esc(primaryOwnerContact.code)} ` : ''}${esc(primaryOwnerContact.name)}）` : ''}</span>
                  <input data-bind="devCases:${sel.id}:ownerName" type="text" value="${esc(sel.ownerName || '')}" placeholder="${esc(primaryOwnerContact ? `已由 ${primaryOwnerContact.code || ''} ${primaryOwnerContact.name} 預帶` : '例：陳大明／王太太')}" />
                </label>
                ${selH ? `
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block col-span-2 sm:col-span-3">
                    <span>房東戶籍地／通訊地址（寄開發信自動預帶）</span>
                    <input data-bind="houses:${selH.id}:ownerMailAddress" type="text" value="${esc(selH.ownerMailAddress || '')}" placeholder="${esc(primaryOwnerContact?.mailAddress ? `已連結通訊地：${primaryOwnerContact.mailAddress}` : '例：台北市中正區南海路2巷...')}" />
                  </label>
                ` : ''}

                <!-- Multi-URL Competitor Links -->
                <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2 col-span-2 sm:col-span-3 text-xs">
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-bold text-[var(--foreground)] whitespace-nowrap">🔗 同業／競品網址（${selUrls.filter(Boolean).length}）</span>
                    <button type="button" data-act="add-dev-url" data-id="${sel.id}" class="px-2.5 py-1 rounded-lg text-xs font-bold tint-primary hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] shrink-0 whitespace-nowrap">＋ 新增網址</button>
                  </div>
                  ${selUrls.length === 0 ? `
                    <div class="text-[var(--muted-foreground)]">尚未記錄競品連結，點右上「＋ 新增網址」加入。</div>
                  ` : `
                    <div class="space-y-1.5">
                      ${selUrls.map((u, idx) => {
                        const href = normalizeExternalUrl(u);
                        return `
                          <div class="flex items-center gap-1.5">
                            <input data-dev-url-id="${sel.id}" data-dev-url-idx="${idx}" type="url" value="${esc(u)}" placeholder="https://sale.591.com.tw/..." class="flex-1 min-w-0 bg-[var(--card)]" />
                            ${href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer" class="hb-btn px-2.5 py-1.5 rounded-[10px] text-xs font-bold tint-primary hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] shrink-0 whitespace-nowrap inline-block">開啟 ↗</a>` : ''}
                            <button type="button" data-act="rm-dev-url" data-id="${sel.id}" data-idx="${idx}" class="px-2 py-1.5 rounded-[10px] text-xs font-semibold btn-danger-outline shrink-0" title="移除此網址">✕</button>
                          </div>
                        `;
                      }).join('')}
                    </div>
                  `}
                </div>
              </div>

              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                <span>開發切入點與策略筆記</span>
                <textarea data-bind="devCases:${sel.id}:note" rows="2">${esc(sel.note)}</textarea>
              </label>

              ${selH ? `
                <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                  <span>稅期／持有年限與陌生開發線索</span>
                  <textarea data-bind="houses:${selH.id}:acquiredNote" rows="2" placeholder="記錄取得年限、稅期推估、鄰居打聽到的資訊...">${esc(selH.acquiredNote || '')}</textarea>
                </label>
              ` : ''}
            </section>

            <!-- 02｜關聯（預設縮列・固定原始序號：1. 社區單位 / 3. 產權屋主 / 4. 相關人脈 / 6. 銷售履歷 / 7. 外勤任務） -->
            ${selH ? (() => {
              const sRefs = Array.isArray(sel.scoutMissionRefs) ? sel.scoutMissionRefs : [];
              return `
                <details class="pt-4 border-t border-[var(--card-border)] group text-xs">
                  <summary class="flex items-center justify-between gap-2 cursor-pointer select-none list-none py-1">
                    <div class="flex flex-wrap items-center gap-2 min-w-0">
                      <span class="px-2 py-0.5 rounded-md text-[11px] font-bold tint-primary shrink-0">02｜關聯</span>
                      <span class="text-[var(--muted-foreground)] truncate">單位 ${selComm ? 1 : 0} · 屋主 ${(selH.owners || []).length} · 人脈 ${(selH.relatedContacts || []).length} · 銷售 ${selListings.length} · 外勤 ${sRefs.length}</span>
                    </div>
                    <span class="text-[11px] text-[var(--muted-foreground)] shrink-0 group-open:rotate-180 transition-transform">▾</span>
                  </summary>
                  <div class="mt-3 space-y-3">
                    <!-- 1. 社區單位 -->
                    <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2">
                      <div class="flex flex-wrap items-center justify-between gap-2">
                        <span class="font-bold">1. 社區單位</span>
                        ${selComm ? `<button type="button" data-act="jump-entity" data-type="community" data-id="${selComm.id}" class="text-[var(--primary)] font-semibold hover:underline">前往「${selComm.code ? `${esc(selComm.code)} ` : ''}${esc(selComm.title)}」→</button>` : ''}
                      </div>
                      <select data-bind="houses:${selH.id}:communityId">
                        <option value="">（尚未歸類社區／單位）</option>
                        ${db.communities.map((c) => `<option value="${c.id}" ${selH.communityId === c.id ? 'selected' : ''}>${c.code ? `[${c.code}] ` : ''}${esc(c.title)}${c.district ? `（${esc(c.district)}）` : ''}</option>`).join('')}
                      </select>
                      ${suggestedComm?.community ? `
                        <div class="p-2 rounded-lg tint-success border border-primary-soft flex flex-wrap items-center justify-between gap-2">
                          <span>✨ 建議歸類單位：<b>${esc(suggestedComm.community.title)}</b>（相似度 ${Math.round(suggestedComm.similarity * 100)}%）</span>
                          <button type="button" data-act="apply-house-comm" data-house="${selH.id}" data-comm="${suggestedComm.community.id}" class="px-2.5 py-1 rounded-lg font-bold btn-primary shrink-0">套用關聯</button>
                        </div>
                      ` : ''}
                    </div>

                    <!-- 3. 產權屋主 & 4. 相關人脈 -->
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2">
                        <div class="flex items-center justify-between gap-2">
                          <span class="font-bold">3. 產權屋主（${(selH.owners || []).length}）</span>
                          <button type="button" data-act="open-add-owner" data-house="${selH.id}" class="text-[var(--primary)] font-semibold hover:underline shrink-0">＋ 關聯屋主</button>
                        </div>
                        ${(selH.owners || []).length === 0 ? `<div class="text-[var(--muted-foreground)]">尚未關聯正式屋主。</div>` : selH.owners.map((o, i) => {
                          const c = getContact(o.contactId);
                          return `
                            <div class="p-2 rounded-lg bg-[var(--card)] border border-[var(--card-border)] flex items-center justify-between gap-2">
                              <div class="min-w-0">
                                <button type="button" data-act="jump-entity" data-type="contact" data-id="${o.contactId}" class="font-bold hover:text-[var(--primary)] truncate">${c?.code ? `<span class="font-mono text-[var(--primary)] mr-1">${esc(c.code)}</span>` : ''}${esc(c?.name || o.contactId)}</button>
                                <span class="text-[var(--muted-foreground)] ml-1">持分 ${esc(o.shareRatio)}</span>
                                ${o.isPrimaryContact ? `<span class="ml-1 px-1.5 py-0.5 rounded tint-primary text-[10px] font-bold">主要</span>` : ''}
                              </div>
                              <button type="button" data-act="rm-owner" data-house="${selH.id}" data-idx="${i}" class="text-[var(--muted-foreground)] hover:text-[var(--error)] px-1 shrink-0" title="移除屋主">✕</button>
                            </div>
                          `;
                        }).join('')}
                      </div>

                      <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2">
                        <div class="flex items-center justify-between gap-2">
                          <span class="font-bold">4. 相關人脈（${(selH.relatedContacts || []).length}）</span>
                          <button type="button" data-act="open-add-house-related" data-house="${selH.id}" class="text-[var(--primary)] font-semibold hover:underline shrink-0">＋ 新增相關人</button>
                        </div>
                        ${(selH.relatedContacts || []).length === 0 ? `<div class="text-[var(--muted-foreground)]">可關聯租客、家屬、鄰居或同業窗口。</div>` : selH.relatedContacts.map((rc, i) => {
                          const c = getContact(rc.contactId);
                          return `
                            <div class="p-2 rounded-lg bg-[var(--card)] border border-[var(--card-border)] flex items-center justify-between gap-2">
                              <div class="min-w-0">
                                <button type="button" data-act="jump-entity" data-type="contact" data-id="${rc.contactId}" class="font-bold hover:text-[var(--primary)] truncate">${c?.code ? `<span class="font-mono text-[var(--primary)] mr-1">${esc(c.code)}</span>` : ''}${esc(c?.name || rc.contactId)}</button>
                                <span class="ml-1 px-1.5 py-0.5 rounded tint-warning text-[10px] font-semibold">${esc(rc.role || '其他')}</span>
                              </div>
                              <button type="button" data-act="rm-house-related" data-house="${selH.id}" data-idx="${i}" class="text-[var(--muted-foreground)] hover:text-[var(--error)] px-1 shrink-0" title="移除相關人">✕</button>
                            </div>
                          `;
                        }).join('')}
                      </div>
                    </div>

                    <!-- 6. 銷售履歷 -->
                    <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2">
                      <div class="flex flex-wrap items-center justify-between gap-2">
                        <span class="font-bold">6. 銷售履歷（${selListings.length}）</span>
                        ${sel.status !== '已簽回' ? `<button type="button" data-act="open-promote-dev" data-id="${sel.id}" class="px-2.5 py-1 rounded-lg font-bold btn-accent shrink-0">✓ 簽回轉入銷售</button>` : ''}
                      </div>
                      ${selListings.length === 0 ? `<div class="text-[var(--muted-foreground)]">尚未轉入銷售庫存；簽回委託後點「簽回轉入銷售」即可直接建立並取得正式 A 編號。</div>` : `
                        <div class="space-y-1.5">
                          ${selListings.map((l) => {
                            const lTitle = typeof getListingDisplayTitle === 'function' ? getListingDisplayTitle(l, selH) : '';
                            return `
                              <button type="button" data-act="jump-entity" data-type="listing" data-id="${l.id}" class="w-full text-left p-2 rounded-lg bg-[var(--card)] border border-[var(--card-border)] hover:border-[var(--primary)] flex flex-wrap items-center justify-between gap-2">
                                <span class="truncate">${l.code ? `<span class="font-mono font-bold text-[var(--primary)] mr-1.5">${esc(l.code)}</span>` : ''}<span class="px-1.5 py-0.5 rounded-full font-semibold mr-1.5 ${SRC_CLS[l.source]}">${esc(l.source)}案</span>${lTitle ? `${esc(lTitle)} · ` : ''}<b>${l.priceAsk} 萬</b> · ${esc(l.contractType || '')}</span>
                                <span class="px-2 py-0.5 rounded-full font-semibold ${LISTING_ST_CLS[l.status]} shrink-0">${esc(l.status)}</span>
                              </button>
                            `;
                          }).join('')}
                        </div>
                      `}
                    </div>

                    <!-- 7. 外勤任務（掃街單歸檔處・1:N 歷史關聯） -->
                    <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2">
                      <div class="flex flex-wrap items-center justify-between gap-2">
                        <span class="font-bold">7. 外勤任務（掃街單歸檔處・${sRefs.length}）</span>
                        <button type="button" data-act="open-pick-scout" data-id="${sel.id}" class="text-[var(--primary)] font-semibold hover:underline shrink-0">＋ 關聯掃街任務</button>
                      </div>
                      ${sRefs.length === 0 ? `<div class="text-[var(--muted-foreground)]">尚未關聯外勤隨手拍任務包；可從「掃街」轉入或點右上角手動關聯。</div>` : `
                        <div class="space-y-1.5">
                          ${sRefs.map((sr) => `
                            <div class="p-2 rounded-lg bg-[var(--card)] border border-[var(--card-border)] flex flex-wrap items-center justify-between gap-2">
                              <div class="min-w-0 flex-1">
                                <button type="button" data-act="jump-scout" data-mid="${esc(sr.missionId || sr.id)}" class="text-left font-bold text-[var(--primary)] hover:underline truncate block max-w-full cursor-pointer" title="跳轉至「掃街」檢視該任務"><span class="font-mono mr-1">${esc(sr.missionId || sr.id)}</span>${esc(sr.title || sr.missionId)} →</button>
                                <div class="text-[11px] text-[var(--muted-foreground)] truncate">${sr.date ? `${esc(sr.date)}` : ''}${sr.type ? ` · ${esc(sr.type)}` : ''}${sr.primaryLocation ? ` · ${esc(sr.primaryLocation)}` : ''}</div>
                              </div>
                              <div class="flex items-center gap-1.5 shrink-0">
                                ${sr.folderUrl ? `<a href="${esc(sr.folderUrl)}" target="_blank" rel="noopener noreferrer" class="px-2 py-1 rounded-lg font-semibold tint-primary hover:underline">開雲端 ↗</a>` : ''}
                                <button type="button" data-act="unlink-scout-dev" data-dev="${sel.id}" data-mid="${esc(sr.missionId || sr.id)}" class="px-2 py-1 rounded-lg text-[var(--muted-foreground)] hover:text-[var(--error)] border border-[var(--border)]" title="移除關聯">移除關聯</button>
                              </div>
                            </div>
                          `).join('')}
                        </div>
                      `}
                    </div>
                  </div>
                </details>
              `;
            })() : ''}

            <!-- 03｜歷史 -->
            ${renderActivityTimeline('devCase', sel.id, sel.houseId)}

            <!-- 04｜未來擴充模塊 -->
            ${renderFutureModuleStub()}
          </div>
        `}
      </div>
    </div>
  `;
}

function renderHousePanel() {
  const advFilterCount = (ui.houseTypeFilter !== '全部' ? 1 : 0) + (ui.houseParkFilter !== '全部' ? 1 : 0);
  const personalOrDevHouses = db.houses.filter(isPersonalOrDevHouse);
  const hiddenCompanyCount = db.houses.length - personalOrDevHouses.length;
  const basePool = ui.houseShowCompany ? db.houses : personalOrDevHouses;
  const filtered = basePool.filter((h) => {
    if (ui.houseTypeFilter !== '全部' && (h.buildingType || '') !== ui.houseTypeFilter) return false;
    if (!matchesParkingFilter(h.parkingType, ui.houseParkFilter)) return false;
    const fullAddr = `${h.city || ''}${h.district || ''}${h.addressRaw || ''}`;
    return matchMultiKeywords([
      h.title,
      h.city,
      h.district,
      h.addressRaw,
      fullAddr,
      h.buildingRegNo,
      h.landRegNo,
      h.buildingType,
      h.parkingType,
      h.parkingNote,
      h.zoning,
      h.ownerMailAddress,
      h.acquiredNote,
      h.archiveRef,
    ], ui.searchDevHouse);
  });
  const sel = filtered.find((x) => x.id === ui.selectedHouseId) || (ui.houseShowCompany ? getHouse(ui.selectedHouseId) : null) || filtered[0] || null;
  const selTag = sel ? getHouseAssetTag(sel) : null;
  const hDevs = sel ? db.devCases.filter((d) => d.houseId === sel.id) : [];
  const hLists = sel ? db.listings.filter((l) => l.houseId === sel.id) : [];
  const suggestedComm = (sel && !sel.communityId)
    ? matchCommunityByNameAndAddress(extractCommunityNameFromText(sel.acquiredNote) || '', sel.city, sel.district, sel.addressRaw, sel.id)
    : null;

  return `
    <div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
      <div class="md:col-span-5 lg:col-span-4 md:sticky md:top-20 md:max-h-[calc(100vh-6.5rem)] md:overflow-y-auto md:pr-1 space-y-2 ${ui.mobileDetailOpen ? 'hidden md:block' : 'block'}">
        <div class="flex items-center gap-1.5">
          <input id="search-dev-house" type="search" value="${esc(ui.searchDevHouse)}" placeholder="多關鍵字  空白分隔..." class="flex-1 min-w-0 bg-[var(--card)]" />
          <button type="button" data-act="toggle-house-filter" class="px-2.5 py-2 rounded-lg text-xs font-bold shrink-0 whitespace-nowrap border ${advFilterCount > 0 || ui.houseFilterOpen ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]' : 'bg-[var(--card)] border-[var(--border)] text-[var(--foreground)] hover:border-[var(--primary)]'}">篩選${advFilterCount > 0 ? ` (${advFilterCount})` : ''}</button>
        </div>
        <div class="flex items-center justify-between gap-2 px-1 text-xs text-[var(--muted-foreground)]">
          <label class="inline-flex items-center gap-1.5 cursor-pointer select-none">
            <input id="chk-house-show-company" type="checkbox" ${ui.houseShowCompany ? 'checked' : ''} class="accent-[var(--primary)]" />
            <span>含公司／配案房屋${!ui.houseShowCompany && hiddenCompanyCount > 0 ? `（已隱藏 ${hiddenCompanyCount} 筆）` : ''}</span>
          </label>
          <span class="shrink-0 tabular-nums">${filtered.length} 筆</span>
        </div>
        ${ui.houseFilterOpen ? `
          <div class="p-2.5 rounded-xl bg-[var(--card)] border border-primary-soft space-y-2 text-xs">
            <div class="grid grid-cols-2 gap-2">
              <label class="space-y-1 block">
                <span class="text-[var(--muted-foreground)] font-semibold">建築類型</span>
                <select id="sel-house-type-filter">
                  <option value="全部" ${ui.houseTypeFilter === '全部' ? 'selected' : ''}>全部</option>
                  ${BUILDING_TYPES.map((t) => `<option value="${esc(t)}" ${ui.houseTypeFilter === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
                </select>
              </label>
              <label class="space-y-1 block">
                <span class="text-[var(--muted-foreground)] font-semibold">車位條件</span>
                <select id="sel-house-park-filter">
                  ${PARKING_FILTER_OPTIONS.map((p) => `<option value="${esc(p)}" ${ui.houseParkFilter === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
                </select>
              </label>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-[11px] text-[var(--muted-foreground)]">符合條件：${filtered.length} 筆</span>
              <button type="button" data-act="clear-house-filter" class="text-xs font-semibold text-[var(--primary)] hover:underline">清除篩選</button>
            </div>
          </div>
        ` : ''}
        ${filtered.length === 0 ? `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-5 text-center text-xs text-[var(--muted-foreground)]">查無符合條件的房屋主檔${!ui.houseShowCompany && hiddenCompanyCount > 0 ? '（可勾選上方「含公司／配案房屋」查看全部）' : ''}</div>` : filtered.map((h) => {
          const tag = getHouseAssetTag(h);
          return `
          <button data-act="sel-house" data-id="${h.id}" class="w-full text-left bg-[var(--card)] border rounded-xl p-3 space-y-1 transition ${sel?.id === h.id ? 'border-[var(--primary)] ring-1 ring-[var(--primary)]' : 'border-[var(--border)] card-hover'}">
            <div class="flex items-center justify-between gap-1.5 text-xs">
              <span class="font-semibold text-[var(--primary)] truncate">${esc(tag.code)}</span>
              ${tag.regBadge ? `<span class="px-1.5 py-0.5 rounded tint-muted shrink-0">${esc(tag.regBadge)}</span>` : ''}
            </div>
            <div class="font-bold text-sm truncate">${esc(getHouseDisplayTitle(h))}</div>
            <div class="text-xs text-[var(--muted-foreground)]">${h.buildingType} · ${h.pingTotal}坪 · ${h.parkingType}車位</div>
            <div class="text-xs flex flex-wrap gap-1.5">
              <span class="tint-muted px-1.5 py-0.5 rounded">開發 ${db.devCases.filter((d) => d.houseId === h.id).length}</span>
              <span class="tint-primary px-1.5 py-0.5 rounded">委售 ${db.listings.filter((l) => l.houseId === h.id).length}</span>
              <span class="tint-success px-1.5 py-0.5 rounded">屋主 ${(h.owners || []).length}</span>
              ${(h.relatedContacts || []).length ? `<span class="tint-warning px-1.5 py-0.5 rounded">相關人 ${h.relatedContacts.length}</span>` : ''}
            </div>
          </button>
        `;
        }).join('')}
      </div>

      <div class="md:col-span-7 lg:col-span-8 md:sticky md:top-20 md:max-h-[calc(100vh-6.5rem)] md:overflow-y-auto md:pr-1 ${ui.mobileDetailOpen ? 'block' : 'hidden md:block'}">
        ${!sel ? `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-8 text-center text-sm text-[var(--muted-foreground)]">請選取或新增一筆房屋主檔</div>` : `
          <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <button data-act="mobile-back" class="md:hidden text-xs font-semibold text-[var(--primary)]">← 返回</button>
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="px-2.5 py-1 rounded-full text-xs font-bold tint-primary">資產識別｜${esc(selTag.code)}</span>
                ${selTag.regBadge ? `<span class="px-2 py-1 rounded-full text-xs font-semibold tint-accent">${esc(selTag.regBadge)}</span>` : `<span class="px-2 py-1 rounded-full text-xs tint-muted">未填建號</span>`}
              </div>
              <div class="flex items-center gap-1.5 ml-auto">
                <button data-act="quick-log" data-type="house" data-id="${sel.id}" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)]">＋ 互動</button>
                <button data-act="open-del-entity" data-type="house" data-id="${sel.id}" class="px-2.5 py-1.5 text-xs font-semibold btn-danger-outline">刪除</button>
              </div>
            </div>
            ${renderConflictBanner(sel.id)}
            ${suggestedComm?.community ? `
              <div class="p-2.5 rounded-xl tint-success border border-primary-soft flex flex-wrap items-center justify-between gap-2 text-xs">
                <span>🏢 智慧比對疑似所屬社區：<b>${esc(suggestedComm.community.title)}</b>（${suggestedComm.matchType === 'name' ? '社區同名' : `地址相似度 ${Math.round(suggestedComm.similarity * 100)}%`}）</span>
                <button type="button" data-act="apply-house-comm" data-house="${sel.id}" data-comm="${suggestedComm.community.id}" class="px-2.5 py-1 rounded-lg text-xs font-bold btn-primary shrink-0">一鍵套用關聯</button>
              </div>
            ` : ''}
            <input data-bind="houses:${sel.id}:title" type="text" value="${esc(sel.title)}" placeholder="留空則以門牌地址顯示" class="font-bold text-base" />
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block"><span>建號</span><input data-bind="houses:${sel.id}:buildingRegNo" type="text" value="${esc(sel.buildingRegNo)}" /></label>
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block"><span>地號</span><input data-bind="houses:${sel.id}:landRegNo" type="text" value="${esc(sel.landRegNo)}" /></label>
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block"><span>所屬社區</span>
                <select data-bind="houses:${sel.id}:communityId"><option value="">（無）</option>${db.communities.map((c) => `<option value="${c.id}" ${sel.communityId === c.id ? 'selected' : ''}>${esc(c.title)}</option>`).join('')}</select>
              </label>
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block"><span>縣市</span><input data-bind="houses:${sel.id}:city" type="text" value="${esc(sel.city || '台北市')}" placeholder="台北市" /></label>
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block"><span>行政區</span><input data-bind="houses:${sel.id}:district" type="text" value="${esc(sel.district || '中山區')}" placeholder="中山區" /></label>
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block col-span-2 sm:col-span-3"><span>門牌地址（含樓層／戶別）</span><input data-bind="houses:${sel.id}:addressRaw" type="text" value="${esc(sel.addressRaw)}" placeholder="例：建國北路二段107號3樓之1" /></label>
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block col-span-2 sm:col-span-3"><span>房東戶籍地／通訊地址</span><input data-bind="houses:${sel.id}:ownerMailAddress" type="text" value="${esc(sel.ownerMailAddress || '')}" placeholder="例：台北市中正區南海路2巷..." /></label>
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block"><span>車位</span>
                <select data-bind="houses:${sel.id}:parkingType">${PARKING_TYPES.map((p) => `<option value="${p}" ${sel.parkingType === p ? 'selected' : ''}>${p}</option>`).join('')}</select>
              </label>
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block"><span>主建實坪</span><input data-bind="houses:${sel.id}:pingMain" type="number" step="any" value="${sel.pingMain || 0}" /></label>
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block"><span>權狀總坪</span><input data-bind="houses:${sel.id}:pingTotal" type="number" step="any" value="${sel.pingTotal || 0}" /></label>
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block"><span>房數</span><input data-bind="houses:${sel.id}:rooms" type="number" step="1" min="0" value="${sel.rooms ?? ''}" placeholder="例：3" /></label>
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block"><span>所在樓層</span><input data-bind="houses:${sel.id}:floor" type="number" step="1" value="${sel.floor ?? ''}" placeholder="例：5" /></label>
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block"><span>總樓層</span><input data-bind="houses:${sel.id}:floorTotal" type="number" step="1" min="1" value="${sel.floorTotal ?? ''}" placeholder="例：12" /></label>
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block"><span>有無電梯</span>
                <select data-bind="houses:${sel.id}:hasElevator">
                  <option value="" ${!sel.hasElevator ? 'selected' : ''}>未填</option>
                  <option value="有" ${sel.hasElevator === '有' ? 'selected' : ''}>有電梯</option>
                  <option value="無" ${sel.hasElevator === '無' ? 'selected' : ''}>無電梯</option>
                </select>
              </label>
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block col-span-2 sm:col-span-2"><span>建築完成日${calcHouseAge(sel.builtDate) !== null ? `（屋齡約 ${calcHouseAge(sel.builtDate)} 年）` : ''}</span><input data-bind="houses:${sel.id}:builtDate" type="text" value="${esc(sel.builtDate || '')}" placeholder="例：民國85年 或 1996-05" /></label>
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block col-span-2 sm:col-span-1"><span>使用分區</span><input data-bind="houses:${sel.id}:zoning" type="text" value="${esc(sel.zoning)}" /></label>
            </div>

            <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
              <span>稅期／持有年限與陌生開發線索</span>
              <textarea data-bind="houses:${sel.id}:acquiredNote" rows="2">${esc(sel.acquiredNote)}</textarea>
            </label>

            <div class="pt-2 border-t border-[var(--card-border)] space-y-2">
              <div class="flex items-center justify-between gap-2">
                <div class="font-bold text-xs">共有屋主 owners[]（${(sel.owners || []).length}）</div>
                <button data-act="open-add-owner" data-house="${sel.id}" class="text-xs font-semibold text-[var(--primary)] hover:underline shrink-0 whitespace-nowrap">＋ 關聯屋主</button>
              </div>
              ${(sel.owners || []).length === 0 ? `<div class="text-xs text-[var(--muted-foreground)]">尚未關聯實際屋主 Contact。</div>` : sel.owners.map((o, i) => {
                const c = getContact(o.contactId);
                return `
                  <div class="p-2.5 rounded-lg bg-[var(--background)] border border-[var(--card-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <button data-act="jump-entity" data-type="contact" data-id="${o.contactId}" class="font-bold hover:text-[var(--primary)]">${esc(c?.name || o.contactId)}</button>
                      <span class="px-1.5 py-0.5 rounded tint-primary ml-1">持分 ${esc(o.shareRatio)}</span>
                      ${o.isPrimary ? `<span class="px-1.5 py-0.5 rounded tint-success ml-1">主要聯絡人</span>` : ''}
                      <div class="text-[var(--muted-foreground)] mt-0.5">${esc(o.contactStatus)} ${o.note ? `· ${esc(o.note)}` : ''}</div>
                    </div>
                    <button data-act="rm-owner" data-house="${sel.id}" data-idx="${i}" class="text-[var(--muted-foreground)] hover:text-[var(--error)]">移除關聯</button>
                  </div>
                `;
              }).join('')}
            </div>

            <!-- Other Related Contacts (Intermediary / Co-broke Agent / Introducer) -->
            <div class="pt-2 border-t border-[var(--card-border)] space-y-2">
              <div class="flex items-center justify-between gap-2">
                <div class="font-bold text-xs">🤝 其他相關人（中間人／仲介／介紹人）（${(sel.relatedContacts || []).length}）</div>
                <button type="button" data-act="open-add-house-related" data-house="${sel.id}" class="text-xs font-semibold text-[var(--primary)] hover:underline shrink-0 whitespace-nowrap">＋ 關聯相關人</button>
              </div>
              ${(sel.relatedContacts || []).length === 0 ? `<div class="text-xs text-[var(--muted-foreground)]">尚未關聯中間人、同業仲介、介紹人或代理人（不會與產權屋主混淆）。</div>` : sel.relatedContacts.map((rc, i) => {
                const c = getContact(rc.contactId);
                const firstPhone = (c?.phones || []).find((p) => p.raw)?.raw || '';
                return `
                  <div class="p-2.5 rounded-lg bg-[var(--background)] border border-[var(--card-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div class="min-w-0">
                      <button type="button" data-act="jump-entity" data-type="contact" data-id="${rc.contactId}" class="font-bold hover:text-[var(--primary)]">${esc(c?.name || rc.contactId)}</button>
                      <span class="px-1.5 py-0.5 rounded tint-warning font-semibold ml-1">${esc(rc.role || '其他')}</span>
                      <div class="text-[var(--muted-foreground)] mt-0.5">${firstPhone ? `📞 ${esc(firstPhone)}` : ''}${rc.note ? `${firstPhone ? ' · ' : ''}${esc(rc.note)}` : ''}</div>
                    </div>
                    <button type="button" data-act="rm-house-related" data-house="${sel.id}" data-idx="${i}" class="text-[var(--muted-foreground)] hover:text-[var(--error)] shrink-0">移除關聯</button>
                  </div>
                `;
              }).join('')}
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--card-border)] text-xs">
              <div class="space-y-1.5">
                <div class="font-bold">歷史開發單（${hDevs.length}）</div>
                ${hDevs.length === 0 ? `<div class="text-[var(--muted-foreground)]">無</div>` : hDevs.map((d) => `<button data-act="jump-entity" data-type="devCase" data-id="${d.id}" class="block w-full text-left px-2.5 py-1.5 rounded-lg bg-[var(--background)] hover:text-[var(--primary)]">${esc(d.devSource)} · ${esc(d.status)}${d.estPriceAsk ? ` · 預估 ${d.estPriceAsk}萬` : ''}</button>`).join('')}
              </div>
              <div class="space-y-1.5">
                <div class="font-bold">歷史委售單（${hLists.length}）</div>
                ${hLists.length === 0 ? `<div class="text-[var(--muted-foreground)]">無</div>` : hLists.map((l) => `<button data-act="jump-entity" data-type="listing" data-id="${l.id}" class="block w-full text-left px-2.5 py-1.5 rounded-lg bg-[var(--background)] hover:text-[var(--primary)]">${esc(l.source)}・${esc(l.contractType)} · ${esc(l.status)}（${l.priceAsk}萬）</button>`).join('')}
              </div>
            </div>
          </div>
        `}
      </div>
    </div>
  `;
}

function renderCommPanel() {
  const managedComms = db.communities.filter(isActiveManagedCommunity);
  const hiddenGeneralCount = db.communities.length - managedComms.length;
  const baseComms = ui.commShowGeneral ? db.communities : managedComms;
  const filteredComms = sortByLatest(
    baseComms.filter((c) => matchMultiKeywords([c.code, c.title, c.entityType, c.district, c.addressRange, ...(Array.isArray(c.addressRanges) ? c.addressRanges : []), c.status, c.note, ...(c.aliases || [])], ui.searchComm)),
    ui.commSort
  );
  const sel = filteredComms.find((c) => c.id === ui.selectedCommId) || getComm(ui.selectedCommId) || filteredComms[0] || null;
  const selAddrRanges = sel
    ? (Array.isArray(sel.addressRanges) ? sel.addressRanges : (sel.addressRange ? [sel.addressRange] : []))
    : [];
  const houses = sel ? db.houses.filter((h) => h.communityId === sel.id) : [];
  const suggestedCommHouses = sel ? findSuggestedHousesForCommunity(sel) : [];
  const hIds = new Set(houses.map((h) => h.id));
  const cLists = db.listings.filter((l) => hIds.has(l.houseId));
  const cDevs = db.devCases.filter((d) => hIds.has(d.houseId));
  const commContacts = sel ? (sel.contactIds || []).map((cid) => getContact(cid)).filter(Boolean) : [];
  const relatedComms = sel
    ? (sel.relatedCommunityIds || []).map((cid) => getComm(cid)).filter((x) => x && x.id !== sel.id)
    : [];

  return `
    <div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
      <div class="md:col-span-5 lg:col-span-4 md:sticky md:top-[68px] md:h-[calc(100vh-5.25rem)] md:flex md:flex-col ${ui.mobileDetailOpen ? 'hidden md:flex' : 'flex flex-col'}">
        <div class="list-sticky-head shrink-0 -mx-3 px-3 sm:-mx-5 sm:px-5 md:mx-0 md:px-0 -mt-1.5 md:mt-0 pt-1.5 md:pt-0 pb-2 space-y-2 border-b border-[var(--card-border)] overflow-x-hidden">
          ${renderDevSubBar('comm')}
          <input id="search-comm" type="search" value="${esc(ui.searchComm)}" placeholder="編號 / 關鍵字（空白且 +或 -排除）" class="bg-[var(--card)]" />
          <div class="flex items-center justify-between gap-2 px-1 text-xs text-[var(--muted-foreground)]">
            <label class="inline-flex items-center gap-1.5 cursor-pointer select-none">
              <input id="chk-comm-show-general" type="checkbox" ${ui.commShowGeneral ? 'checked' : ''} class="accent-[var(--primary)]" />
              <span>含一般／總表社區${!ui.commShowGeneral && hiddenGeneralCount > 0 ? `（已隱藏 ${hiddenGeneralCount} 個）` : ''}</span>
            </label>
            <span class="shrink-0 tabular-nums">${filteredComms.length} 個</span>
          </div>
        </div>
        <div data-scroll-box="list" class="flex-1 min-h-0 md:overflow-y-auto md:pr-1 pt-2 space-y-2">
          ${filteredComms.length === 0 ? `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-5 text-center text-xs text-[var(--muted-foreground)]">目前沒有重點經營社區${!ui.commShowGeneral && hiddenGeneralCount > 0 ? '（可勾選上方「含一般／總表社區」查看全部）' : ''}</div>` : filteredComms.map((c) => {
            const linkedCnt = db.houses.filter((h) => h.communityId === c.id).length;
            const cRanges = getCommunityAddressRanges(c);
            const addrSummary = cRanges.length > 1 ? `${cRanges[0]} (+${cRanges.length - 1})` : (cRanges[0] || '');
            return `
              <button data-act="sel-comm" data-id="${c.id}" class="w-full text-left bg-[var(--card)] border rounded-xl p-3 space-y-1 transition ${sel?.id === c.id ? 'border-[var(--primary)] ring-1 ring-[var(--primary)]' : 'border-[var(--border)] card-hover'}">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-1.5 min-w-0">
                    ${c.code ? `<span class="px-1.5 py-0.5 rounded font-mono text-[11px] font-bold tint-primary shrink-0">${esc(c.code)}</span>` : ''}
                    <span class="px-2 py-0.5 rounded-full text-xs font-semibold tint-primary shrink-0">${esc(c.entityType || '社區大樓')}</span>
                    <span class="px-2 py-0.5 rounded-full text-xs font-semibold tint-warning truncate">${esc(c.status)}</span>
                  </div>
                  <span class="text-xs text-[var(--muted-foreground)] shrink-0">${esc(c.mailDrop)}</span>
                </div>
                <div class="font-bold text-sm truncate">${esc(c.title)}</div>
                <div class="text-xs text-[var(--muted-foreground)] truncate">${esc(c.city || '')}${esc(c.district || '')}${addrSummary ? ` · ${esc(addrSummary)}` : ''} · 關聯物件 ${linkedCnt}</div>
              </button>
            `;
          }).join('')}
        </div>
      </div>
      <div data-scroll-box="detail" class="md:col-span-7 lg:col-span-8 md:sticky md:top-[68px] md:max-h-[calc(100vh-5.25rem)] md:overflow-y-auto md:pr-1 ${ui.mobileDetailOpen ? 'block' : 'hidden md:block'}">
        ${!sel ? `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-8 text-center text-sm text-[var(--muted-foreground)]">請選取或新增一筆社區／單位</div>` : `
          <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-5">
            <div class="flex md:hidden items-center justify-between gap-2">
              <button data-act="mobile-back" class="text-xs font-semibold text-[var(--primary)]">← 返回</button>
            </div>

            <!-- 01｜資料 -->
            <section class="space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="px-2 py-0.5 rounded-md text-[11px] font-bold tint-primary">01｜資料</span>
                  ${sel.code ? `<span class="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold bg-[var(--foreground)] text-[var(--background)]">${esc(sel.code)}</span>` : ''}
                  <span class="px-2 py-0.5 rounded-full text-xs font-semibold tint-primary">${esc(sel.entityType || '社區大樓')}</span>
                  <span class="px-2 py-0.5 rounded-full text-xs font-semibold tint-warning">${esc(sel.status)}</span>
                </div>
                <div class="flex items-center gap-2 ml-auto">
                  ${formatEntityTimestamps(sel) ? `<span class="text-[11px] text-[var(--muted-foreground)] tabular-nums">${esc(formatEntityTimestamps(sel))}</span>` : ''}
                  <button data-act="open-del-entity" data-type="community" data-id="${sel.id}" class="px-2.5 py-1 text-xs font-semibold btn-danger-outline shrink-0">刪除</button>
                </div>
              </div>
              <label class="text-xs text-[var(--muted-foreground)] space-y-1 block">
                <span>單位名稱</span>
                <input data-bind="communities:${sel.id}:title" type="text" value="${esc(sel.title)}" class="font-bold text-base" />
              </label>
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <label class="text-xs text-[var(--muted-foreground)] space-y-1 block"><span>類型</span><select data-bind="communities:${sel.id}:entityType">${COMM_ENTITY_TYPES.map((t) => `<option value="${esc(t)}" ${(sel.entityType || '社區大樓') === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
                <label class="text-xs text-[var(--muted-foreground)] space-y-1 block"><span>區域</span><input data-bind="communities:${sel.id}:district" type="text" value="${esc(sel.district || '')}" placeholder="例：中山區" /></label>
                <label class="text-xs text-[var(--muted-foreground)] space-y-1 block col-span-2 sm:col-span-1"><span>經營階段</span><select data-bind="communities:${sel.id}:status">${COMM_STATUSES.map((s) => `<option value="${s}" ${sel.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label>

                <!-- Multi-Address Ranges -->
                <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2 col-span-2 sm:col-span-3 text-xs">
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-bold text-[var(--foreground)] whitespace-nowrap">📍 門牌／範圍（${selAddrRanges.filter((x) => String(x || '').trim()).length}）</span>
                    <button type="button" data-act="add-comm-addr" data-id="${sel.id}" class="px-2.5 py-1 rounded-lg text-xs font-bold tint-primary hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] shrink-0 whitespace-nowrap">＋ 新增地址</button>
                  </div>
                  ${selAddrRanges.length === 0 ? `
                    <div class="text-[var(--muted-foreground)]">尚未記錄門牌範圍，點右上「＋ 新增地址」可新增正面、背面或巷弄門牌。</div>
                  ` : `
                    <div class="space-y-1.5">
                      ${selAddrRanges.map((addr, idx) => `
                        <div class="flex items-center gap-1.5">
                          <input data-comm-addr-id="${sel.id}" data-comm-addr-idx="${idx}" type="text" value="${esc(addr)}" placeholder="例：復興北路190巷1~30號 或 後門巷弄門牌" class="flex-1 min-w-0 bg-[var(--card)]" />
                          <button type="button" data-act="rm-comm-addr" data-id="${sel.id}" data-idx="${idx}" class="px-2 py-1.5 rounded-[10px] text-xs font-semibold btn-danger-outline shrink-0" title="移除此地址">✕</button>
                        </div>
                      `).join('')}
                    </div>
                  `}
                </div>

                <label class="text-xs text-[var(--muted-foreground)] space-y-1 block"><span>管理班制</span><select data-bind="communities:${sel.id}:shift">${SHIFTS.map((s) => `<option value="${s}" ${sel.shift === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
                <label class="text-xs text-[var(--muted-foreground)] space-y-1 block"><span>投信狀況</span><select data-bind="communities:${sel.id}:mailDrop">${MAIL_DROPS.map((s) => `<option value="${s}" ${sel.mailDrop === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
                <label class="text-xs text-[var(--muted-foreground)] space-y-1 block col-span-2 sm:col-span-3"><span>實價行情參考</span><input data-bind="communities:${sel.id}:priceRangeNote" type="text" value="${esc(sel.priceRangeNote || '')}" /></label>
                <label class="text-xs text-[var(--muted-foreground)] space-y-1 block col-span-2 sm:col-span-3"><span>經營備註</span><textarea data-bind="communities:${sel.id}:note" rows="2" placeholder="例：管理員習性、投信動線、里長／商圈動態...">${esc(sel.note || '')}</textarea></label>
              </div>
            </section>

            <!-- 02｜關聯（預設縮列・固定原始序號：1. 社區單位 / 2. 關聯物件 / 4. 相關人脈 / 6. 銷售履歷） -->
            <details class="pt-4 border-t border-[var(--card-border)] group text-xs">
              <summary class="flex items-center justify-between gap-2 cursor-pointer select-none list-none py-1">
                <div class="flex flex-wrap items-center gap-2 min-w-0">
                  <span class="px-2 py-0.5 rounded-md text-[11px] font-bold tint-primary shrink-0">02｜關聯</span>
                  <span class="text-[var(--muted-foreground)] truncate">單位 ${relatedComms.length} · 物件 ${houses.length} · 人脈 ${commContacts.length} · 銷售 ${cLists.length}</span>
                </div>
                <span class="text-[11px] text-[var(--muted-foreground)] shrink-0 group-open:rotate-180 transition-transform">▾</span>
              </summary>
              <div class="mt-3 space-y-3">
                <!-- 1. 社區單位 -->
                <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <div class="font-bold text-[var(--foreground)]">1. 社區單位（${relatedComms.length}）</div>
                    <button type="button" data-act="open-comm-link-comm" data-id="${sel.id}" class="px-2.5 py-1 rounded-lg text-xs font-bold tint-primary hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] shrink-0 whitespace-nowrap">＋ 關聯單位</button>
                  </div>
                  ${relatedComms.length === 0 ? `<div class="text-[var(--muted-foreground)]">可建立社區 ⇄ 鄰里或商圈單位的雙向關聯（例如：A 里 ⇄ A 單位）。</div>` : `
                    <div class="space-y-1.5">
                      ${relatedComms.map((rc) => `
                        <div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-[var(--card)] border border-[var(--card-border)]">
                          <button type="button" data-act="jump-entity" data-type="community" data-id="${rc.id}" class="text-left min-w-0 flex-1 hover:text-[var(--primary)] flex items-center gap-1.5">
                            ${rc.code ? `<span class="font-mono text-[11px] font-bold text-[var(--primary)] shrink-0">${esc(rc.code)}</span>` : ''}
                            <span class="px-1.5 py-0.5 rounded tint-primary text-[10px] font-semibold shrink-0">${esc(rc.entityType || '社區大樓')}</span>
                            <span class="font-bold truncate">${esc(rc.title)}</span>
                            ${rc.district ? `<span class="text-[11px] text-[var(--muted-foreground)] shrink-0">(${esc(rc.district)})</span>` : ''}
                          </button>
                          <button type="button" data-act="comm-unlink-comm" data-comm="${sel.id}" data-target="${rc.id}" class="px-2 py-1 rounded-lg text-[11px] font-semibold btn-danger-outline shrink-0 whitespace-nowrap">移除</button>
                        </div>
                      `).join('')}
                    </div>
                  `}
                </div>

                <!-- 2. 關聯物件（房屋主檔＋開發單） -->
                <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <div class="font-bold text-[var(--foreground)]">2. 關聯物件（${houses.length}）</div>
                    <button type="button" data-act="open-comm-link-house" data-id="${sel.id}" class="px-2.5 py-1 rounded-lg text-xs font-bold tint-primary hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] shrink-0 whitespace-nowrap">＋ 關聯物件</button>
                  </div>
                  ${suggestedCommHouses.length > 0 ? `
                    <div class="p-2.5 rounded-lg tint-success border border-primary-soft space-y-1.5">
                      <div class="font-bold text-[var(--primary)]">✨ 偵測到 ${suggestedCommHouses.length} 筆疑似同社區物件（同名＋地址相似度 ≥70%）</div>
                      ${suggestedCommHouses.slice(0, 5).map((item) => `
                        <div class="flex items-center justify-between gap-2 bg-[var(--card)]/90 px-2 py-1.5 rounded-lg border border-primary-soft">
                          <div class="min-w-0 flex-1">
                            <div class="font-semibold text-[var(--foreground)] truncate">${esc(getHouseDisplayTitle(item.house))}</div>
                            <div class="text-[11px] text-[var(--muted-foreground)] truncate">${esc(getHouseAssetTag(item.house).code)} · 地址相似度 ${Math.round(item.similarity * 100)}%</div>
                          </div>
                          <button type="button" data-act="apply-house-comm" data-house="${item.house.id}" data-comm="${sel.id}" class="px-2.5 py-1 rounded-lg text-[11px] font-bold btn-primary shrink-0 whitespace-nowrap">確認關聯</button>
                        </div>
                      `).join('')}
                    </div>
                  ` : ''}
                  ${houses.length === 0 ? `<div class="text-[var(--muted-foreground)]">尚未關聯物件。</div>` : `
                    <div class="space-y-1.5">
                      ${houses.map((h) => {
                        const tag = getHouseAssetTag(h);
                        const hc = typeof getHouseDisplayCode === 'function' ? getHouseDisplayCode(h) : (h.code || '');
                        return `
                          <div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-[var(--card)] border border-[var(--card-border)]">
                            <button type="button" data-act="jump-entity" data-type="house" data-id="${h.id}" class="text-left min-w-0 flex-1 hover:text-[var(--primary)]">
                              <div class="font-bold truncate">${hc ? `<span class="font-mono text-[var(--primary)] mr-1">${esc(hc)}</span>` : ''}${esc(h.title || tag.code)}</div>
                              <div class="text-[11px] text-[var(--muted-foreground)] truncate">${esc(tag.code)}${h.buildingRegNo ? ` · 建號 ${esc(h.buildingRegNo)}` : ''}</div>
                            </button>
                            <button type="button" data-act="comm-unlink-house" data-comm="${sel.id}" data-house="${h.id}" class="px-2 py-1 rounded-lg text-[11px] font-semibold btn-danger-outline shrink-0 whitespace-nowrap">移除</button>
                          </div>
                        `;
                      }).join('')}
                    </div>
                  `}
                  ${cDevs.length ? `
                    <div class="pt-2 border-t border-[var(--card-border)] space-y-1">
                      <div class="font-bold text-[var(--muted-foreground)]">開發中（${cDevs.length}）</div>
                      ${cDevs.map((d) => `<button data-act="jump-entity" data-type="devCase" data-id="${d.id}" class="block w-full text-left px-2.5 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--card-border)] hover:text-[var(--primary)] truncate">${d.code ? `<span class="font-mono text-[var(--primary)] font-bold mr-1">${esc(d.code)}</span>` : ''}${esc(getHouseDisplayTitle(getHouse(d.houseId)))} · ${esc(d.status)}</button>`).join('')}
                    </div>
                  ` : ''}
                </div>

                <!-- 4. 相關人脈（管理員／總幹事／里長／鄰居／單位窗口） -->
                <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <div class="font-bold text-[var(--foreground)]">4. 相關人脈（${commContacts.length}）</div>
                    <button type="button" data-act="open-comm-link-contact" data-id="${sel.id}" class="px-2.5 py-1 rounded-lg text-xs font-bold tint-primary hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] shrink-0 whitespace-nowrap">＋ 關聯窗口</button>
                  </div>
                  ${commContacts.length === 0 ? `<div class="text-[var(--muted-foreground)]">可關聯管理員、總幹事、主委、里長或商圈窗口。</div>` : `
                    <div class="space-y-1.5">
                      ${commContacts.map((c) => {
                        const firstPhone = (c.phones || []).find((p) => p.raw)?.raw || '';
                        return `
                          <div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-[var(--card)] border border-[var(--card-border)]">
                            <button type="button" data-act="jump-entity" data-type="contact" data-id="${c.id}" class="text-left min-w-0 flex-1 hover:text-[var(--primary)]">
                              <div class="font-bold truncate">${c.code ? `<span class="font-mono text-[var(--primary)] mr-1">${esc(c.code)}</span>` : ''}${esc(c.name)}${c.alias ? `（${esc(c.alias)}）` : ''}</div>
                              <div class="text-[11px] text-[var(--muted-foreground)] truncate">${firstPhone ? `📞 ${esc(firstPhone)}` : ''}${c.lineId ? `${firstPhone ? ' · ' : ''}LINE: ${esc(c.lineId)}` : ''}${!firstPhone && !c.lineId ? '查看詳情 →' : ''}</div>
                            </button>
                            <button type="button" data-act="comm-unlink-contact" data-comm="${sel.id}" data-contact="${c.id}" class="px-2 py-1 rounded-lg text-[11px] font-semibold btn-danger-outline shrink-0 whitespace-nowrap">移除</button>
                          </div>
                        `;
                      }).join('')}
                    </div>
                  `}
                </div>

                <!-- 6. 銷售履歷 -->
                <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2">
                  <div class="font-bold text-[var(--foreground)]">6. 銷售履歷（${cLists.length}）</div>
                  ${cLists.length === 0 ? `<div class="text-[var(--muted-foreground)]">目前此單位尚無銷售履歷。</div>` : `
                    <div class="space-y-1.5">
                      ${cLists.map((l) => {
                        const lh = getHouse(l.houseId);
                        const lTitle = typeof getListingDisplayTitle === 'function' ? getListingDisplayTitle(l, lh) : (lh?.title || l.houseId);
                        return `
                          <button type="button" data-act="jump-entity" data-type="listing" data-id="${l.id}" class="w-full text-left px-2.5 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--card-border)] hover:border-[var(--primary)] flex items-center justify-between gap-2">
                            <span class="truncate">${l.code ? `<span class="font-mono text-[var(--primary)] font-bold mr-1">${esc(l.code)}</span>` : ''}${esc(l.source)}案 · ${esc(lTitle)} · <b>${l.priceAsk}萬</b></span>
                            <span class="px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${LISTING_ST_CLS[l.status]} shrink-0">${esc(l.status)}</span>
                          </button>
                        `;
                      }).join('')}
                    </div>
                  `}
                </div>
              </div>
            </details>

            <!-- 03｜歷史 -->
            ${renderActivityTimeline('community', sel.id, '')}

            <!-- 04｜未來擴充模塊 -->
            ${renderFutureModuleStub()}
          </div>
        `}
      </div>
    </div>
  `;
}

// =========================================================================
// 10. Render: 4. 關係 (Contact + Directed Links + ActivityLog)
// =========================================================================
function renderSpecialDatesRows(c) {
  const list = Array.isArray(c?.specialDates) ? c.specialDates : [];
  if (list.length === 0) {
    return `<div class="text-xs text-[var(--muted-foreground)]">尚未設定日期，點右上角「＋ 新增日期」（支援免填出生年，每年自動提醒）。</div>`;
  }
  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  return `
    <div class="space-y-1.5">
      ${list.map((sd, idx) => {
        const p = parseSpecialDateParts(sd);
        return `
          <div class="flex flex-wrap sm:flex-nowrap items-center gap-1.5 p-1.5 rounded-lg bg-[var(--card)] border border-[var(--card-border)]">
            <div class="flex items-center gap-1 shrink-0">
              <select data-sdate-field="month" data-cid="${c.id}" data-idx="${idx}" title="月" class="sd-compact w-[4.1rem] bg-[var(--background)]">
                <option value="0" ${!p.month ? 'selected' : ''}>月</option>
                ${months.map((m) => `<option value="${m}" ${p.month === m ? 'selected' : ''}>${m}月</option>`).join('')}
              </select>
              <select data-sdate-field="day" data-cid="${c.id}" data-idx="${idx}" title="日" class="sd-compact w-[4.1rem] bg-[var(--background)]">
                <option value="0" ${!p.day ? 'selected' : ''}>日</option>
                ${days.map((d) => `<option value="${d}" ${p.day === d ? 'selected' : ''}>${d}日</option>`).join('')}
              </select>
              <input data-sdate-field="year" data-cid="${c.id}" data-idx="${idx}" type="text" inputmode="numeric" maxlength="4" value="${esc(p.year || '')}" placeholder="年(選填)" title="西元出生年（選填，留空仍每年自動提醒）" class="sd-compact w-[4.4rem] bg-[var(--background)]" />
            </div>
            <div class="flex items-center gap-1 flex-1 min-w-[140px]">
              <input data-sdate-field="note" data-cid="${c.id}" data-idx="${idx}" type="text" value="${esc(sd.note || '')}" placeholder="備註（例：本人生日、結婚紀念日）" class="sd-compact flex-1 min-w-0 bg-[var(--background)]" />
              <button type="button" data-act="rm-special-date" data-cid="${c.id}" data-idx="${idx}" class="px-2 py-1 rounded-lg text-xs font-semibold btn-danger-outline shrink-0" title="刪除此日期">✕</button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderRel() {
  const filteredRaw = db.contacts.filter((c) => {
    const effRoles = getEffectiveContactRoles(c);
    if (ui.relFilter === 'VIP核心' && c.careTier !== 'VIP核心') return false;
    else if ((ui.relFilter === '勿擾' || ui.relFilter === '勿擾拒聯') && c.contactPermission !== '勿擾' && c.contactPermission !== '明確拒聯') return false;
    else if (!['全部', 'VIP核心', '勿擾', '勿擾拒聯'].includes(ui.relFilter) && !effRoles.includes(ui.relFilter)) return false;
    return matchMultiKeywords([
      c.code,
      c.name,
      c.alias,
      c.lineId,
      c.mailAddress,
      c.note,
      ...(c.phones || []).map((p) => p.raw),
      ...effRoles,
    ], ui.searchRel);
  });
  const filtered = sortByLatest(filteredRaw, 'desc');
  const sel = getContact(ui.selectedContactId) || filtered[0] || null;
  const stats = sel ? getContactStats(sel.id) : null;
  const dRoles = sel ? getDerivedRoles(sel.id) : [];
  const selPartnerLight = sel && typeof getContactPartnerLight === 'function'
    ? getContactPartnerLight(sel.id)
    : { hasCompany: false, hasExternal: false };
  const refBy = sel?.referredByContactId ? getContact(sel.referredByContactId) : null;
  const refChildren = sel ? db.contacts.filter((c) => c.referredByContactId === sel.id) : [];
  const ownedHouses = sel ? db.houses.filter((h) => (h.owners || []).some((o) => o.contactId === sel.id)) : [];
  const demands = sel ? db.buyerDemands.filter((d) => d.buyerContactId === sel.id) : [];
  const linkedComms = sel ? db.communities.filter((cm) => (cm.contactIds || []).includes(sel.id)) : [];
  const relatedHouses = sel
    ? db.houses.flatMap((h) => (h.relatedContacts || [])
        .filter((rc) => rc.contactId === sel.id)
        .map((rc) => ({ house: h, role: rc.role || '其他', note: rc.note || '' })))
    : [];
  const autoRoleHint = {
    '屋主': '名下房屋（owners）有關聯資料時自動亮燈',
    '買方': '購屋需求（C-A/B/C）有關聯資料時自動亮燈',
    '配案': '公司庫存亮綠燈；非公司／非本人物件同業亮紅燈',
    '窗口': '單位表（U）有關聯窗口時自動亮燈',
  };

  return `
    <div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
      <div class="md:col-span-5 lg:col-span-4 md:sticky md:top-[68px] md:h-[calc(100vh-5.25rem)] md:flex md:flex-col ${ui.mobileDetailOpen ? 'hidden md:flex' : 'flex flex-col'}">
        <div class="list-sticky-head shrink-0 -mx-3 px-3 sm:-mx-5 sm:px-5 md:mx-0 md:px-0 -mt-1.5 md:mt-0 pt-1.5 md:pt-0 pb-2 space-y-2 border-b border-[var(--card-border)] overflow-x-hidden">
          <div class="flex items-center gap-1.5">
            <input id="search-rel" type="search" value="${esc(ui.searchRel)}" placeholder="編號 / 關鍵字（空白且 +或 -排除）" class="flex-1 min-w-0 bg-[var(--card)]" />
            <button data-act="open-new-contact" class="px-3 py-2 rounded-lg text-xs font-bold bg-[var(--primary)] text-[var(--primary-foreground)] shrink-0 whitespace-nowrap">＋ 新增關係</button>
          </div>
          <!-- Pinned left "全部" + independently scrollable right filter track -->
          <div class="flex items-center gap-1.5 overflow-x-hidden">
            <button data-act="rel-filter" data-val="全部" ${ui.relFilter === '全部' ? 'data-active="true"' : ''} class="px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 whitespace-nowrap ${ui.relFilter === '全部' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]'}">全部</button>
            <div id="rel-filter-bar" class="pill-scroll-track items-center gap-1.5 no-scrollbar">
              ${['VIP核心', '屋主', '買方', '配案', '窗口', '專業夥伴', '介紹人／親友', '勿擾'].map((f) => `
                <button data-act="rel-filter" data-val="${f}" ${ui.relFilter === f ? 'data-active="true"' : ''} class="px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 whitespace-nowrap ${ui.relFilter === f ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]'}">${f}</button>
              `).join('')}
            </div>
          </div>
        </div>
        <div data-scroll-box="list" class="flex-1 min-h-0 md:overflow-y-auto md:pr-1 pt-2 space-y-2">
          ${filtered.length === 0 ? (() => {
            const hasKw = Boolean(String(ui.searchRel || '').trim());
            const hasF = ui.relFilter !== '全部';
            return `
              <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-5 text-center space-y-2.5">
                <div class="text-xs font-semibold text-[var(--muted-foreground)]">${hasKw || hasF ? '查無符合條件的關係人' : '目前尚未建立關係人資料'}</div>
                <div class="flex flex-wrap items-center justify-center gap-1.5">
                  ${hasKw || hasF ? `<button type="button" data-act="clear-rel-filters" class="px-3 py-1.5 rounded-lg text-xs font-semibold tint-primary border border-primary-soft hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)]">清除篩選／關鍵字</button>` : ''}
                  <button type="button" data-act="open-new-contact" class="px-3 py-1.5 rounded-lg text-xs font-bold btn-primary">＋ 新增關係</button>
                </div>
              </div>
            `;
          })() : filtered.map((c) => {
            const st = getContactStats(c.id);
            const effRoles = getEffectiveContactRoles(c);
            const pLight = typeof getContactPartnerLight === 'function' ? getContactPartnerLight(c.id) : { hasCompany: false, hasExternal: false };
            const phones = c.phones || [];
            const firstPhone = phones.find((p) => p.raw)?.raw || '';
            const permActive = c.contactPermission === '啟用' || c.contactPermission === '正常聯絡';
            return `
              <button data-act="sel-contact" data-id="${c.id}" class="w-full text-left bg-[var(--card)] border rounded-xl p-3 space-y-1 ${sel?.id === c.id ? 'border-[var(--primary)] ring-1 ring-[var(--primary)]' : 'border-[var(--border)] card-hover'}">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-1.5 min-w-0">
                    ${c.code ? `<span class="px-1.5 py-0.5 rounded font-mono text-[11px] font-bold tint-primary shrink-0">${esc(c.code)}</span>` : ''}
                    <span class="font-bold text-sm truncate">${esc(c.name)}</span>
                  </div>
                  <span class="px-2 py-0.5 rounded-full text-xs font-semibold ${PERM_CLS[c.contactPermission] || 'tint-muted'} shrink-0">${permActive ? c.careTier : c.contactPermission}</span>
                </div>
                ${firstPhone || c.lineId ? `
                  <div class="text-xs text-[var(--muted-foreground)] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    ${firstPhone ? `<span class="font-medium text-[var(--foreground)]">📞 ${esc(firstPhone)}${phones.length > 1 ? ` <span class="px-1 py-0.5 rounded tint-accent text-[11px]">+${phones.length - 1}支</span>` : ''}</span>` : ''}
                    ${c.lineId ? `<span>LINE: ${esc(c.lineId)}</span>` : ''}
                  </div>
                ` : ''}
                <div class="flex flex-wrap gap-1 text-xs">
                  ${effRoles.map((r) => {
                    if (r === '配案') {
                      if (pLight.hasCompany && pLight.hasExternal) {
                        return `<span class="px-1.5 py-0.5 rounded bg-emerald-600 text-white font-semibold">● 配案(公司)</span><span class="px-1.5 py-0.5 rounded bg-[var(--error)] text-white font-semibold">● 配案(外部)</span>`;
                      }
                      if (pLight.hasCompany) return `<span class="px-1.5 py-0.5 rounded bg-emerald-600 text-white font-semibold">● 配案</span>`;
                      if (pLight.hasExternal) return `<span class="px-1.5 py-0.5 rounded bg-[var(--error)] text-white font-semibold">● 配案</span>`;
                    }
                    return `<span class="px-1.5 py-0.5 rounded tint-primary">${esc(r)}</span>`;
                  }).join('')}
                </div>
                <div class="text-xs text-[var(--muted-foreground)]">房 ${st.houseCount} · 成交 ${st.closedDealCount} · 介紹 ${st.referralCount} · ${st.daysSince === null ? '無互動' : `${st.daysSince}天前`}</div>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <div data-scroll-box="detail" class="md:col-span-7 lg:col-span-8 md:sticky md:top-[68px] md:max-h-[calc(100vh-5.25rem)] md:overflow-y-auto md:pr-1 ${ui.mobileDetailOpen ? 'block' : 'hidden md:block'}">
          ${!sel ? `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-8 text-center text-sm text-[var(--muted-foreground)]">請選取或新增一位關係人</div>` : `
            <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-4">
              <div class="flex md:hidden items-center justify-between gap-2">
                <button data-act="mobile-back" class="text-xs font-semibold text-[var(--primary)]">← 返回</button>
              </div>

              ${(sel.contactPermission === '勿擾' || sel.contactPermission === '明確拒聯') ? `
                <div class="p-3 rounded-xl tint-error border border-error-soft text-xs font-bold">
                  🚫 對方資料狀態為「勿擾」：系統已排除所有主動開發與聯繫提醒；僅若對方主動聯繫時補記互動。
                </div>
              ` : ''}

              <!-- 01｜資料 -->
              <section class="space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span class="px-2 py-0.5 rounded-md text-[11px] font-bold tint-primary">01｜資料</span>
                    ${sel.code ? `<span class="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold bg-[var(--foreground)] text-[var(--background)]">${esc(sel.code)}</span>` : ''}
                    <span class="px-2 py-0.5 rounded-full text-xs font-semibold ${PERM_CLS[sel.contactPermission] || 'tint-muted'}">${(sel.contactPermission === '啟用' || sel.contactPermission === '正常聯絡') ? sel.careTier : sel.contactPermission}</span>
                  </div>
                  <div class="flex items-center gap-2 ml-auto">
                    ${formatEntityTimestamps(sel) ? `<span class="text-[11px] text-[var(--muted-foreground)] tabular-nums">${esc(formatEntityTimestamps(sel))}</span>` : ''}
                    <button data-act="open-del-entity" data-type="contact" data-id="${sel.id}" class="px-2.5 py-1 text-xs font-semibold btn-danger-outline shrink-0">刪除</button>
                  </div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block"><span>姓名</span>
                    <input data-bind="contacts:${sel.id}:name" type="text" value="${esc(sel.name)}" class="font-bold text-base" />
                  </label>
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block"><span>稱謂（自填）</span>
                    <input data-bind="contacts:${sel.id}:alias" type="text" value="${esc(sel.alias || '')}" placeholder="例：天祥路大黃／LINE 顯示名" />
                  </label>
                </div>

                <!-- 系統身份（含配案綠/紅燈）與其他身份 -->
                <div class="space-y-1.5 text-xs">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span class="text-[var(--muted-foreground)] shrink-0">系統身份：</span>
                    ${AUTO_ROLES.map((role) => {
                      if (role === '配案') {
                        const { hasCompany, hasExternal } = selPartnerLight;
                        if (hasCompany && hasExternal) {
                          return `
                            <span data-role-kind="auto" data-role-name="配案" data-role-lit="1" data-partner-light="green" title="公司庫存配案（綠燈）" class="px-2.5 py-0.5 rounded-full shrink-0 whitespace-nowrap select-none bg-emerald-600 text-white font-bold shadow-sm">● 配案（公司）</span>
                            <span data-role-kind="auto" data-role-name="配案" data-role-lit="1" data-partner-light="red" title="非公司／非本人物件同業配案（紅燈）" class="px-2.5 py-0.5 rounded-full shrink-0 whitespace-nowrap select-none bg-[var(--error)] text-white font-bold shadow-sm">● 配案（外部）</span>
                          `;
                        }
                        if (hasCompany) {
                          return `<span data-role-kind="auto" data-role-name="配案" data-role-lit="1" data-partner-light="green" title="公司庫存配案（綠燈）" class="px-2.5 py-0.5 rounded-full shrink-0 whitespace-nowrap select-none bg-emerald-600 text-white font-bold shadow-sm">● 配案</span>`;
                        }
                        if (hasExternal) {
                          return `<span data-role-kind="auto" data-role-name="配案" data-role-lit="1" data-partner-light="red" title="非公司／非本人物件同業配案（紅燈）" class="px-2.5 py-0.5 rounded-full shrink-0 whitespace-nowrap select-none bg-[var(--error)] text-white font-bold shadow-sm">● 配案</span>`;
                        }
                        return `<span data-role-kind="auto" data-role-name="配案" data-role-lit="0" title="${esc(autoRoleHint[role] || '')}" class="px-2.5 py-0.5 rounded-full shrink-0 whitespace-nowrap select-none bg-[var(--background)] border border-dashed border-[var(--border)] text-[var(--muted-foreground)] opacity-50">配案</span>`;
                      }
                      const isLit = dRoles.includes(role);
                      const cls = isLit
                        ? 'bg-[var(--primary)] text-[var(--primary-foreground)] font-bold shadow-sm'
                        : 'bg-[var(--background)] border border-dashed border-[var(--border)] text-[var(--muted-foreground)] opacity-50';
                      return `<span data-role-kind="auto" data-role-name="${esc(role)}" data-role-lit="${isLit ? '1' : '0'}" title="${esc(autoRoleHint[role] || '')}" class="px-2.5 py-0.5 rounded-full shrink-0 whitespace-nowrap select-none ${cls}">${isLit ? '● ' : ''}${esc(role)}</span>`;
                    }).join('')}
                  </div>
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span class="text-[var(--muted-foreground)] shrink-0">其他身份：</span>
                    ${SELF_SELECT_ROLES.map((role) => {
                      const isDerived = dRoles.includes(role);
                      const isManual = (sel.manualRoles || []).includes(role);
                      const isActive = isManual || isDerived;
                      const cls = isActive
                        ? 'bg-[var(--primary)] text-[var(--primary-foreground)] font-bold'
                        : 'bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--primary)]';
                      return `<button type="button" data-act="toggle-manual-role" data-cid="${sel.id}" data-role="${esc(role)}" class="px-2.5 py-0.5 rounded-full font-semibold shrink-0 whitespace-nowrap transition ${cls}">${isActive ? '✓ ' : ''}${esc(role)}${isDerived && !isManual ? '（自動）' : ''}</button>`;
                    }).join('')}
                  </div>
                </div>

                <!-- Objective Stats -->
                <div class="grid grid-cols-4 gap-2 text-center">
                  <div class="p-2 sm:p-2.5 rounded-xl bg-[var(--background)] border border-[var(--card-border)]">
                    <div class="text-xl font-bold tabular-nums text-[var(--primary)]">${stats.houseCount}</div>
                    <div class="whitespace-nowrap text-[11px] sm:text-xs text-[var(--muted-foreground)]">關聯房屋</div>
                  </div>
                  <div class="p-2 sm:p-2.5 rounded-xl bg-[var(--background)] border border-[var(--card-border)]">
                    <div class="text-xl font-bold tabular-nums text-[var(--primary)]">${stats.closedDealCount}</div>
                    <div class="whitespace-nowrap text-[11px] sm:text-xs text-[var(--muted-foreground)]">歷史成交</div>
                  </div>
                  <div class="p-2 sm:p-2.5 rounded-xl bg-[var(--background)] border border-[var(--card-border)]">
                    <div class="text-xl font-bold tabular-nums text-[var(--accent)]">${stats.referralCount}</div>
                    <div class="whitespace-nowrap text-[11px] sm:text-xs text-[var(--muted-foreground)]">介紹人數</div>
                  </div>
                  <div class="p-2 sm:p-2.5 rounded-xl bg-[var(--background)] border border-[var(--card-border)]">
                    <div class="text-xl font-bold tabular-nums">${stats.daysSince === null ? '—' : stats.daysSince}</div>
                    <div class="whitespace-nowrap text-[11px] sm:text-xs text-[var(--muted-foreground)]">距上次(天)</div>
                  </div>
                </div>

                <!-- Multi-Phone Manager -->
                <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <div class="font-bold text-xs text-[var(--foreground)] whitespace-nowrap">📞 電話</div>
                    <button data-act="add-contact-phone" data-id="${sel.id}" class="px-2.5 py-1 rounded-lg text-xs font-bold tint-primary hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] shrink-0 whitespace-nowrap">＋ 新增電話</button>
                  </div>
                  ${(sel.phones || []).length === 0 ? `
                    <div class="text-xs text-[var(--muted-foreground)]">尚未登錄電話，點右上角「＋ 新增電話」。</div>
                  ` : `
                    <div class="space-y-2">
                      ${sel.phones.map((ph, idx) => {
                        const dupOthers = ph.phoneKey ? db.contacts.filter((other) => other.id !== sel.id && (other.phones || []).some((op) => op.phoneKey === ph.phoneKey)) : [];
                        const telHref = ph.raw ? `tel:${ph.raw.replace(/[^\d+#*]/g, '')}` : '';
                        return `
                          <div class="space-y-1">
                            <div class="flex flex-wrap sm:flex-nowrap items-center gap-1.5">
                              <select data-phone-field="label" data-cid="${sel.id}" data-idx="${idx}" class="w-28 shrink-0 bg-[var(--card)]">
                                ${PHONE_LABELS.map((lb) => `<option value="${lb}" ${(ph.label || '手機') === lb ? 'selected' : ''}>${lb}</option>`).join('')}
                              </select>
                              <input data-phone-field="raw" data-cid="${sel.id}" data-idx="${idx}" type="tel" value="${esc(ph.raw || '')}" placeholder="例：0912-345-678 或 02-2712-8899#205" class="flex-1 min-w-[140px] bg-[var(--card)]" />
                              <div class="flex items-center gap-1 shrink-0">
                                ${telHref ? `<a href="${telHref}" class="hb-btn px-2.5 py-1.5 rounded-[10px] text-xs font-bold btn-accent inline-block" title="立即撥號">撥號</a>` : ''}
                                ${ph.raw ? `<button data-act="copy-phone" data-val="${esc(ph.raw)}" class="px-2 py-1.5 rounded-[10px] text-xs font-semibold border border-[var(--border)] bg-[var(--card)]" title="複製號碼">複製</button>` : ''}
                                <button data-act="rm-contact-phone" data-cid="${sel.id}" data-idx="${idx}" class="px-2 py-1.5 rounded-[10px] text-xs font-semibold btn-danger-outline" title="移除這支電話">✕</button>
                              </div>
                            </div>
                            ${dupOthers.length ? `<div class="text-xs text-[var(--warning)] font-semibold">⚠ 此號碼與「${esc(dupOthers.map((x) => x.name).join('、'))}」重複，請確認是否為同一人。</div>` : ''}
                          </div>
                        `;
                      }).join('')}
                    </div>
                  `}
                </div>

                <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block"><span>資料狀態</span>
                    <select data-bind="contacts:${sel.id}:contactPermission">${CONTACT_PERMISSIONS.map((p) => `<option value="${p}" ${sel.contactPermission === p ? 'selected' : ''}>${p}</option>`).join('')}</select>
                  </label>
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block"><span>聯繫層級</span>
                    <select data-bind="contacts:${sel.id}:careTier">${CARE_TIERS.map((p) => `<option value="${p}" ${sel.careTier === p ? 'selected' : ''}>${p}</option>`).join('')}</select>
                  </label>
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block"><span>聯繫週期（天・0=免提醒）</span>
                    <input data-bind="contacts:${sel.id}:careCycleDays" type="number" min="0" value="${sel.careCycleDays || 0}" />
                  </label>
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block"><span>偏好管道</span>
                    <select data-bind="contacts:${sel.id}:preferredChannel">${PREFERRED_CHANNELS.map((p) => `<option value="${p}" ${sel.preferredChannel === p ? 'selected' : ''}>${p}</option>`).join('')}</select>
                  </label>
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block"><span>LINE ID</span>
                    <input data-bind="contacts:${sel.id}:lineId" type="text" value="${esc(sel.lineId || '')}" />
                  </label>
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block col-span-2 sm:col-span-3"><span>通訊地址</span>
                    <input data-bind="contacts:${sel.id}:mailAddress" type="text" value="${esc(sel.mailAddress || '')}" />
                  </label>
                  <label class="text-xs text-[var(--muted-foreground)] space-y-1 block col-span-2 sm:col-span-3"><span>備註（長期性備註，非單次互動紀錄）</span>
                    <textarea data-bind="contacts:${sel.id}:note" rows="2" placeholder="記錄個人習慣、偏好、背景與長期注意事項...">${esc(sel.note || '')}</textarea>
                  </label>
                </div>

                <!-- Special Dates (Year-Optional Compact Picker + Note) -->
                <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <div class="font-bold text-xs text-[var(--foreground)] whitespace-nowrap">📅 日期備註</div>
                    <button type="button" data-act="add-special-date" data-id="${sel.id}" class="px-2.5 py-1 rounded-lg text-xs font-bold tint-primary hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] shrink-0 whitespace-nowrap">＋ 新增日期</button>
                  </div>
                  <div id="special-dates-list" data-cid="${sel.id}">${renderSpecialDatesRows(sel)}</div>
                </div>
              </section>

              <!-- 02｜關聯（預設縮列・固定原始序號：1. 社區單位 / 2. 關聯物件 / 3. 產權屋主 / 4. 相關人脈 / 5. 購屋需求） -->
              <details class="pt-4 border-t border-[var(--card-border)] group text-xs">
                <summary class="flex items-center justify-between gap-2 cursor-pointer select-none list-none py-1">
                  <div class="flex flex-wrap items-center gap-2 min-w-0">
                    <span class="px-2 py-0.5 rounded-md text-[11px] font-bold tint-primary shrink-0">02｜關聯</span>
                    <span class="text-[var(--muted-foreground)] truncate">單位 ${linkedComms.length} · 物件 ${relatedHouses.length} · 屋主 ${ownedHouses.length} · 人脈 ${(sel.relatedContacts || []).length} · 需求 ${demands.length}</span>
                  </div>
                  <span class="text-[11px] text-[var(--muted-foreground)] shrink-0 group-open:rotate-180 transition-transform">▾</span>
                </summary>
                <div class="mt-3 space-y-3">
                  <!-- 1. 社區單位 & 2. 關聯物件 & 3. 產權屋主 -->
                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <!-- 1. 社區單位 -->
                    <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-1.5">
                      <div class="flex items-center justify-between gap-1">
                        <div class="font-bold whitespace-nowrap">1. 社區單位（${linkedComms.length}）</div>
                        <button type="button" data-act="open-contact-link-comm" data-id="${sel.id}" class="text-xs font-semibold text-[var(--primary)] hover:underline shrink-0 whitespace-nowrap">＋ 關聯</button>
                      </div>
                      ${linkedComms.map((cm) => `
                        <div class="flex items-center gap-1 rounded-lg bg-[var(--card)] border border-[var(--card-border)] px-2 py-1.5">
                          <button data-act="jump-entity" data-type="community" data-id="${cm.id}" class="flex-1 min-w-0 text-left hover:text-[var(--primary)] truncate">${cm.code ? `<span class="font-mono text-[var(--primary)] font-bold mr-1">${esc(cm.code)}</span>` : ''}${esc(cm.title)}${cm.district ? `（${esc(cm.district)}）` : ''}</button>
                          <button type="button" data-act="comm-unlink-contact" data-comm="${cm.id}" data-contact="${sel.id}" class="text-[var(--muted-foreground)] hover:text-[var(--error)] shrink-0 px-1" title="移除單位關聯">✕</button>
                        </div>
                      `).join('') || '<div class="text-[var(--muted-foreground)]">無</div>'}
                    </div>

                    <!-- 2. 關聯物件（非產權屋主） -->
                    <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-1.5">
                      <div class="font-bold whitespace-nowrap">2. 關聯物件（${relatedHouses.length}）</div>
                      ${relatedHouses.length === 0 ? '<div class="text-[var(--muted-foreground)]">無（租客／鄰居／同業關聯）</div>' : relatedHouses.map((item) => {
                        const hc = typeof getHouseDisplayCode === 'function' ? getHouseDisplayCode(item.house) : (item.house.code || '');
                        return `
                          <button type="button" data-act="jump-entity" data-type="house" data-id="${item.house.id}" class="w-full text-left px-2 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--card-border)] hover:text-[var(--primary)] flex items-center justify-between gap-1">
                            <span class="font-semibold truncate">${hc ? `<span class="font-mono text-[var(--primary)] mr-1">${esc(hc)}</span>` : ''}${esc(item.house.title || getHouseAssetTag(item.house).code)}</span>
                            <span class="px-1.5 py-0.5 rounded tint-warning text-[10px] font-semibold shrink-0">${esc(item.role)}</span>
                          </button>
                        `;
                      }).join('')}
                    </div>

                    <!-- 3. 產權屋主（名下物件） -->
                    <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-1.5">
                      <div class="flex items-center justify-between gap-1">
                        <div class="font-bold whitespace-nowrap">3. 產權屋主（${ownedHouses.length}）</div>
                        <button type="button" data-act="open-contact-link-house" data-id="${sel.id}" class="text-xs font-semibold text-[var(--primary)] hover:underline shrink-0 whitespace-nowrap">＋ 關聯</button>
                      </div>
                      ${ownedHouses.map((h) => {
                        const hc = typeof getHouseDisplayCode === 'function' ? getHouseDisplayCode(h) : (h.code || '');
                        return `
                          <div class="flex items-center gap-1 rounded-lg bg-[var(--card)] border border-[var(--card-border)] px-2 py-1.5">
                            <button data-act="jump-entity" data-type="house" data-id="${h.id}" class="flex-1 min-w-0 text-left hover:text-[var(--primary)] truncate">${hc ? `<span class="font-mono text-[var(--primary)] font-bold mr-1">${esc(hc)}</span>` : ''}${esc(h.title || getHouseAssetTag(h).code)}</button>
                            <button type="button" data-act="contact-unlink-house" data-cid="${sel.id}" data-house="${h.id}" class="text-[var(--muted-foreground)] hover:text-[var(--error)] shrink-0 px-1" title="移除屋主關聯">✕</button>
                          </div>
                        `;
                      }).join('') || '<div class="text-[var(--muted-foreground)]">無</div>'}
                    </div>
                  </div>

                  <!-- 4. 相關人脈（家人／代理／介紹） -->
                  <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2">
                    <div class="flex items-center justify-between gap-2">
                      <div class="font-bold">4. 相關人脈（${(sel.relatedContacts || []).length}）</div>
                      <button type="button" data-act="open-contact-link-related" data-id="${sel.id}" class="text-xs font-semibold text-[var(--primary)] hover:underline shrink-0 whitespace-nowrap">＋ 關聯人脈</button>
                    </div>
                    ${(sel.relatedContacts || []).length === 0 ? `<div class="text-[var(--muted-foreground)]">尚未關聯家人、代理人、合夥人或介紹人脈。</div>` : sel.relatedContacts.map((rc, idx) => {
                      const t = getContact(rc.targetContactId);
                      return `<div class="p-2 rounded-lg bg-[var(--card)] border border-[var(--card-border)] flex flex-wrap items-center justify-between gap-2">
                        <span class="min-w-0"><b>${esc(rc.relationType)}</b>${rc.direction ? `（${esc(rc.direction)}）` : ''} → <button data-act="jump-entity" data-type="contact" data-id="${rc.targetContactId}" class="text-[var(--primary)] font-semibold hover:underline">${t?.code ? `<span class="font-mono mr-1">${esc(t.code)}</span>` : ''}${esc(t?.name || rc.targetContactId)}</button></span>
                        <div class="flex items-center gap-2 shrink-0">
                          <span class="${rc.hasPOA ? 'text-[var(--success)] font-bold' : 'text-[var(--muted-foreground)]'}">${rc.hasPOA ? '✓ 具代理權' : '無代理權'}${rc.authDocNote ? ` · ${esc(rc.authDocNote)}` : ''}</span>
                          <button type="button" data-act="contact-unlink-related" data-cid="${sel.id}" data-idx="${idx}" class="text-[var(--muted-foreground)] hover:text-[var(--error)] px-1" title="移除人脈關聯">✕</button>
                        </div>
                      </div>`;
                    }).join('')}
                    ${refBy ? `<div>介紹來源：<button data-act="jump-entity" data-type="contact" data-id="${refBy.id}" class="text-[var(--primary)] font-semibold hover:underline">${refBy.code ? `${esc(refBy.code)} ` : ''}${esc(refBy.name)}</button>（${esc(sel.referralNote)}）</div>` : ''}
                    ${refChildren.length ? `<div>他介紹的人：${refChildren.map((c) => `<button data-act="jump-entity" data-type="contact" data-id="${c.id}" class="text-[var(--primary)] font-semibold hover:underline mr-2">${c.code ? `${esc(c.code)} ` : ''}${esc(c.name)}</button>`).join('')}</div>` : ''}
                  </div>

                  <!-- 5. 購屋需求（C001-A/B/C 缺位補齊） -->
                  <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2">
                    <div class="flex items-center justify-between gap-2">
                      <div class="font-bold">5. 購屋需求（${demands.length}）</div>
                      <button type="button" data-act="open-new-demand" data-cid="${sel.id}" class="px-2.5 py-1 rounded-lg text-xs font-bold tint-primary hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] shrink-0 whitespace-nowrap">＋ 新增需求</button>
                    </div>
                    ${demands.length === 0 ? `<div class="text-[var(--muted-foreground)]">尚未建立購屋需求單（自動依 ${esc(sel.code || 'C')}-A / B / C 缺位補齊編號）。</div>` : `
                      <div class="space-y-1.5">
                        ${demands.map((d) => `
                          <button data-act="jump-entity" data-type="demand" data-id="${d.id}" class="w-full text-left px-2.5 py-2 rounded-lg bg-[var(--card)] border border-[var(--card-border)] hover:border-[var(--primary)] flex flex-wrap items-center justify-between gap-2" title="點擊編輯購屋需求單">
                            <span class="truncate">${d.code ? `<span class="font-mono font-bold text-[var(--primary)] mr-1.5">${esc(d.code)}</span>` : ''}<b>${d.budgetMax}萬</b> · ${esc(d.status)}${d.prefDistricts?.length ? ` · ${esc(d.prefDistricts.slice(0, 2).join('/'))}` : ''}</span>
                            <span class="text-[11px] text-[var(--primary)] font-semibold shrink-0">✎ 編輯</span>
                          </button>
                        `).join('')}
                      </div>
                    `}
                  </div>
                </div>
              </details>

              <!-- 03｜歷史 -->
              ${renderActivityTimeline('contact', sel.id, '')}

              <!-- 04｜未來擴充模塊 -->
              ${renderFutureModuleStub()}
            </div>
          `}
      </div>
    </div>
  `;
}


// =========================================================================
// 11. Modals (Deduplication, Promote, Price Drop, Offer, Letter, Share, Complete, Quick Log, Legacy Import)
// =========================================================================
function openModal(html) {
  const box = document.getElementById('modal-box');
  box.innerHTML = html;
  document.getElementById('modal-root').classList.remove('hidden');
  box.querySelectorAll('[data-close]').forEach((el) => {
    el.onclick = () => closeModal();
  });
  const backdrop = document.getElementById('modal-backdrop');
  if (backdrop) backdrop.onclick = () => closeModal();
}
function closeModal() {
  document.getElementById('modal-root').classList.add('hidden');
  document.getElementById('modal-box').innerHTML = '';
}

function openSharePreviewModal(listingId) {
  const l = getListing(listingId);
  const h = getHouse(l?.houseId);
  if (!l || !h) return;
  const flOnly = (String(h.addressRaw || '').match(/(\d+(?:樓|F|f))/)?.[1]) || h.floor || '詳洽';
  const cleanTitle = (h.title || '').split('（')[0].trim();
  const city = h.city || '台北市';
  const dist = h.district || '中山區';
  const unitTxt = calcUnitPrice(l.priceAsk, h.pingTotal);
  const parkTxt = h.parkingType && h.parkingType !== '無'
    ? `${h.parkingType}${h.parkingNote ? `（${h.parkingNote}）` : ''}`
    : '無車位';

  const bulletText = [
    `【${city}${dist}精選推薦】${cleanTitle}`,
    `開價：${l.priceAsk} 萬（${unitTxt}）`,
    `類型：${h.buildingType}｜樓層：${flOnly}`,
    `坪數：權狀 ${h.pingTotal || 0} 坪${h.pingMain ? `（主建 ${h.pingMain} 坪）` : ''}`,
    `車位：${parkTxt}`,
    h.builtDate ? `屋齡／完工：${h.builtDate}` : '',
    `看屋：歡迎私訊或來電預約賞屋`,
  ].filter(Boolean).join('\n');

  const hashCity = `#${city.replace(/\s+/g, '')}`;
  const hashDist = `#${dist.replace(/\s+/g, '')}`;
  const hashType = `#${String(h.buildingType || '好房').replace(/[／/\s]+/g, '')}`;
  const socialText = [
    `🔥【${dist}好案推薦】${cleanTitle}`,
    `💰 總價 ${l.priceAsk} 萬（單價約 ${unitTxt}）`,
    `🏠 ${h.buildingType}｜${flOnly}｜權狀 ${h.pingTotal || 0} 坪${h.pingMain ? `（主建 ${h.pingMain} 坪）` : ''}`,
    `🚗 車位：${parkTxt}${h.builtDate ? `｜完工：${h.builtDate}` : ''}`,
    `📩 歡迎同業配案／買方私訊約看，現場感受最準！`,
    ``,
    `${hashCity} ${hashDist} ${hashType} #買房推薦 #住商不動產`,
  ].join('\n');

  let mode = 'bullet';

  function renderShareBody() {
    const currentText = mode === 'bullet' ? bulletText : socialText;
    openModal(`
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="font-bold text-base">配案／對外分享預覽（已自動遮蔽私密欄位）</h3>
          <button id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)]">✕</button>
        </div>
        <div class="inline-flex bg-[var(--background)] border border-[var(--border)] rounded-xl p-0.5 w-full">
          <button type="button" id="sh-mode-bullet" class="flex-1 py-1.5 rounded-lg text-xs font-bold ${mode === 'bullet' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}">📋 條列介紹版</button>
          <button type="button" id="sh-mode-social" class="flex-1 py-1.5 rounded-lg text-xs font-bold ${mode === 'social' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}">💬 LINE 群組／社團短文案（含 #標籤）</button>
        </div>
        <div class="text-xs tint-success p-2.5 rounded-lg">
          ✓ 兩種格式皆強制排除：<code>priceBottom</code>（內部參考底價及來源／可信度）、<code>owners[]</code>、<code>ownerMailAddress</code>、<code>acquiredNote</code>、<code>viewingRule</code> 內部備註、<code>ActivityLog</code>、<code>OfferHistory</code>。
        </div>
        <pre id="share-pre" class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs whitespace-pre-wrap leading-relaxed font-sans">${esc(currentText)}</pre>
        <button id="btn-copy-share" class="w-full py-2.5 rounded-xl text-sm font-bold btn-primary">📋 複製${mode === 'bullet' ? '條列配案文字' : 'LINE／社團短文案'}</button>
      </div>
    `);
    document.getElementById('m-close').onclick = closeModal;
    document.getElementById('sh-mode-bullet').onclick = () => { mode = 'bullet'; renderShareBody(); };
    document.getElementById('sh-mode-social').onclick = () => { mode = 'social'; renderShareBody(); };
    document.getElementById('btn-copy-share').onclick = () => {
      navigator.clipboard?.writeText(currentText).catch(() => {});
      showToast(mode === 'bullet' ? '已複製安全條列配案文案' : '已複製 LINE／社團短文案（已去敏）');
    };
  }
  renderShareBody();
}

function openPriceChangeModal(listingId) {
  const l = getListing(listingId);
  if (!l) return;
  openModal(`
    <form id="f-price" class="space-y-3">
      <div class="flex items-center justify-between"><h3 class="font-bold text-base">調價紀錄 PriceHistory</h3><button type="button" id="m-close">✕</button></div>
      <div class="text-xs text-[var(--muted-foreground)]">目前開價：<b>${l.priceAsk} 萬</b>（原始開價 ${l.priceAskOriginal} 萬）。降價後系統會立即重算配對、標記「降價新符合！」並自動建立 P1 降價通知提醒。</div>
      <label class="text-xs space-y-1 block"><span>新開價（萬）</span><input id="pc-new" type="number" step="any" value="${l.priceAsk}" required /></label>
      <label class="text-xs space-y-1 block"><span>調價原因</span><input id="pc-reason" type="text" placeholder="例：屋主配合降價搶看屋" /></label>
      <button type="submit" class="w-full py-2.5 rounded-xl text-sm font-bold bg-[var(--primary)] text-[var(--primary-foreground)]">確認調價並重算配對</button>
    </form>
  `);
  document.getElementById('m-close').onclick = closeModal;
  document.getElementById('f-price').onsubmit = (e) => {
    e.preventDefault();
    const np = Number(document.getElementById('pc-new').value);
    if (!np || np <= 0 || np === l.priceAsk) return;
    const old = Number(l.priceAsk || 0);
    const reason = document.getElementById('pc-reason').value.trim();
    const today = todayStr();
    const now = nowIso();
    const h = getHouse(l.houseId);
    db.priceHistory.push({ id: genId('PH'), listingId: l.id, changedAt: today, oldPrice: old, newPrice: np, reason });
    l.priceAsk = np;
    l.updatedAt = now;
    db.activityLogs.push({ id: genId('AL'), date: today, type: '狀態異動', direction: '內部紀錄', note: `開價調整：${old} 萬 → ${np} 萬${reason ? `（${reason}）` : ''}`, contactIds: [], houseId: l.houseId, listingId: l.id, refType: 'listing', refId: l.id, isSystem: true, createdAt: now });

    let dropRemCreated = false;
    if (np < old) {
      const matched = evaluateDynamicMatches().filter((m) => m.listing.id === l.id && m.score >= 70 && m.stage !== '跳過');
      const buyerIds = [...new Set(matched.map((m) => m.demand?.buyerContactId).filter(Boolean))];
      const dk = `listing:${l.id}:price_drop_notify:${today}:${np}`;
      if (!db.reminders.some((r) => r.status === 'open' && r.dedupKey === dk)) {
        const titleLabel = h?.title || getHouseDisplayTitle(h) || l.id;
        const dropRem = {
          id: genId('R'),
          sourceType: 'listing',
          sourceId: l.id,
          kind: 'price_drop_notify',
          dedupKey: dk,
          title: `${titleLabel} 降價通知：${old} 萬 → ${np} 萬（${matched.length ? `符合 ${matched.length} 組買方` : '請通知潛在買方'}）`,
          dueDate: today,
          dueTime: '',
          gcalEventId: '',
          contactIds: buyerIds,
          isContractObligation: false,
          status: 'open',
          snoozeCount: 0,
          originLogId: '',
          completedAt: null,
          createdAt: now,
          updatedAt: now,
        };
        db.reminders.push(dropRem);
        syncReminderToCalendar('upsert', dropRem);
        dropRemCreated = true;
      }
    }
    closeModal();
    persist(dropRemCreated ? `已降價為 ${np} 萬，並自動建立 P1 降價通知提醒` : `已調價為 ${np} 萬並即時重算配對`);
    render();
  };
}

function openScheduleViewingModal(listingId, demandId, stageName = '已預約帶看') {
  const l = getListing(listingId), d = getDemand(demandId), h = getHouse(l?.houseId), b = getContact(d?.buyerContactId);
  if (!l || !d) return;
  const m = ensureMatchRecord(listingId, demandId);
  const existingRem = db.reminders.find((r) => r.status === 'open' && r.dedupKey === `match:${m.id}:viewing_today`);
  const initDate = existingRem?.dueDate || addDays(todayStr(), 1);
  const initTime = existingRem?.dueTime || '';
  openModal(`
    <form id="f-sched-view" class="space-y-3">
      <div class="flex items-center justify-between">
        <h3 class="font-bold text-base">📅 預約帶看排程（自動建 P0 提醒）</h3>
        <button type="button" id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)]">✕</button>
      </div>
      <div class="text-xs text-[var(--muted-foreground)] bg-[var(--background)] border border-[var(--card-border)] rounded-lg px-2.5 py-2">
        <b>${esc(b?.name || '買方')}</b> ⇄ <b>${esc(h?.title || getHouseDisplayTitle(h) || l.id)}</b>（開價 ${l.priceAsk} 萬）
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <label class="text-xs space-y-1 block">
          <span class="font-semibold">帶看日期 *</span>
          <input id="sv-date" type="date" value="${esc(initDate)}" required />
        </label>
        <label class="text-xs space-y-1 block">
          <span class="font-semibold">帶看時間（選填・未填預設 21:00）</span>
          <input id="sv-time" type="time" value="${esc(initTime)}" />
        </label>
      </div>
      <div class="flex flex-wrap gap-1.5 text-xs">
        <button type="button" id="sv-today" class="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]">今天</button>
        <button type="button" id="sv-tomorrow" class="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]">明天</button>
        <button type="button" id="sv-t10" class="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]">10:00</button>
        <button type="button" id="sv-t14" class="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]">14:00</button>
        <button type="button" id="sv-t19" class="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]">19:00</button>
      </div>
      <label class="text-xs space-y-1 block">
        <span class="font-semibold">帶看備註（選填）</span>
        <input id="sv-note" type="text" placeholder="例：約一樓大廳碰面、先向管理室拿鑰匙" />
      </label>
      <div class="flex justify-end gap-2 pt-1">
        <button type="button" id="sv-cancel" class="px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--border)]">取消</button>
        <button type="submit" class="px-4 py-2 rounded-xl text-xs font-bold btn-primary">確認約看並同步行事曆</button>
      </div>
    </form>
  `);
  document.getElementById('m-close').onclick = closeModal;
  document.getElementById('sv-cancel').onclick = closeModal;
  document.getElementById('sv-today').onclick = () => { document.getElementById('sv-date').value = todayStr(); };
  document.getElementById('sv-tomorrow').onclick = () => { document.getElementById('sv-date').value = addDays(todayStr(), 1); };
  document.getElementById('sv-t10').onclick = () => { document.getElementById('sv-time').value = '10:00'; };
  document.getElementById('sv-t14').onclick = () => { document.getElementById('sv-time').value = '14:00'; };
  document.getElementById('sv-t19').onclick = () => { document.getElementById('sv-time').value = '19:00'; };

  document.getElementById('f-sched-view').onsubmit = (e) => {
    e.preventDefault();
    const vDate = document.getElementById('sv-date').value.trim();
    if (!vDate) return;
    const vTime = normalizeDueTime(document.getElementById('sv-time').value);
    const vNote = document.getElementById('sv-note').value.trim();
    const now = nowIso();
    m.stage = stageName;
    m.updatedAt = now;
    const titleLabel = h?.title || getHouseDisplayTitle(h) || l.id;
    db.activityLogs.push({
      id: genId('AL'),
      date: todayStr(),
      type: '買方帶看',
      direction: '主動聯繫',
      note: `【配對：${b?.name} ⇄ ${titleLabel}】階段變更為「${stageName}」（約看：${vDate}${vTime ? ` ${vTime}` : ''}）${vNote ? `｜${vNote}` : ''}`,
      contactIds: d ? [d.buyerContactId] : [],
      houseId: l.houseId || '',
      communityId: h?.communityId || '',
      listingId: l.id,
      refType: 'match',
      refId: m.id,
      isSystem: false,
      createdAt: now,
    });
    const dk = `match:${m.id}:viewing_today`;
    const remTitle = `帶看：${b?.name || '買方'} 看 ${titleLabel}${vTime ? `（${vTime}）` : ''}${vNote ? `・${vNote}` : ''}`;
    const openExisting = db.reminders.find((r) => r.status === 'open' && r.dedupKey === dk);
    if (openExisting) {
      openExisting.dueDate = vDate;
      openExisting.dueTime = vTime;
      openExisting.title = remTitle;
      openExisting.updatedAt = now;
      syncReminderToCalendar('upsert', openExisting);
    } else {
      const newRem = {
        id: genId('R'),
        sourceType: 'match',
        sourceId: m.id,
        kind: 'viewing_today',
        dedupKey: dk,
        title: remTitle,
        dueDate: vDate,
        dueTime: vTime,
        gcalEventId: '',
        contactIds: d ? [d.buyerContactId] : [],
        isContractObligation: false,
        status: 'open',
        snoozeCount: 0,
        originLogId: '',
        completedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      db.reminders.push(newRem);
      syncReminderToCalendar('upsert', newRem);
    }
    closeModal();
    persist(`已標記「${stageName}」並建立帶看提醒（${vDate}${vTime ? ` ${vTime}` : ''}）`);
    render();
  };
}

function openOfferModal(listingId, demandId) {
  const l = getListing(listingId), d = getDemand(demandId), h = getHouse(l?.houseId), b = getContact(d?.buyerContactId);
  if (!l || !d) return;
  openModal(`
    <form id="f-offer" class="space-y-3">
      <div class="flex items-center justify-between"><h3 class="font-bold text-base">新增出價／斡旋 OfferHistory</h3><button type="button" id="m-close">✕</button></div>
      <div class="text-xs text-[var(--muted-foreground)]">${esc(b?.name)} ⇄ ${esc(h?.title)}（開價 ${l.priceAsk} 萬）</div>
      <div class="grid grid-cols-2 gap-2.5">
        <label class="text-xs space-y-1 block"><span>出價（萬）</span><input id="of-price" type="number" step="any" required /></label>
        <label class="text-xs space-y-1 block"><span>屋主還價（萬）</span><input id="of-counter" type="number" step="any" /></label>
        <label class="text-xs space-y-1 block"><span>出價形式</span><select id="of-type">${OFFER_TYPES.map((t) => `<option>${t}</option>`).join('')}</select></label>
        <label class="text-xs space-y-1 block"><span>斡旋結果</span><select id="of-res">${OFFER_RESULTS.map((t) => `<option>${t}</option>`).join('')}</select></label>
      </div>
      <label class="text-xs space-y-1 block"><span>備註</span><input id="of-note" type="text" /></label>
      <button type="submit" class="w-full py-2.5 rounded-xl text-sm font-bold bg-[var(--primary)] text-[var(--primary-foreground)]">記錄斡旋並同步更新狀態</button>
    </form>
  `);
  document.getElementById('m-close').onclick = closeModal;
  document.getElementById('f-offer').onsubmit = (e) => {
    e.preventDefault();
    const m = ensureMatchRecord(listingId, demandId);
    const price = Number(document.getElementById('of-price').value);
    const counter = Number(document.getElementById('of-counter').value) || 0;
    const type = document.getElementById('of-type').value;
    const res = document.getElementById('of-res').value;
    const note = document.getElementById('of-note').value.trim();
    db.offerHistory.push({ id: genId('OF'), matchId: m.id, listingId, demandId, offerDate: todayStr(), offerPrice: price, offerType: type, result: res, counterPrice: counter, note, createdAt: nowIso() });
    m.stage = res === '合意成交' ? '已成交' : '出價／斡旋';
    if (res === '合意成交') {
      l.status = '已成交'; l.closedDate = todayStr(); l.closedPrice = price;
      d.status = '已成交'; d.closedListingId = l.id;
    } else {
      l.status = '收斡議價中';
    }
    db.activityLogs.push({ id: genId('AL'), date: todayStr(), type: '出價斡旋', direction: '主動聯繫', note: `${b?.name} ${type} ${price}萬（${res}）${counter ? `，屋主還價 ${counter}萬` : ''}`, contactIds: [d.buyerContactId], houseId: l.houseId, refType: 'match', refId: m.id, isSystem: false, createdAt: nowIso() });
    if (res === '議價中') {
      const dk = `match:${m.id}:offer_followup`;
      if (!db.reminders.some((r) => r.status === 'open' && r.dedupKey === dk)) {
        const newRem = { id: genId('R'), sourceType: 'match', sourceId: m.id, kind: 'offer_followup', dedupKey: dk, title: `${h?.title}：追蹤 ${b?.name} ${price}萬斡旋`, dueDate: todayStr(), dueTime: '', gcalEventId: '', contactIds: [d.buyerContactId], isContractObligation: false, status: 'open', snoozeCount: 0, originLogId: '', completedAt: null, createdAt: nowIso(), updatedAt: nowIso() };
        db.reminders.push(newRem);
        syncReminderToCalendar('upsert', newRem);
      }
    }
    closeModal();
    persist('已寫入斡旋歷程並更新狀態');
    render();
  };
}

function openLetterModal(devCaseId) {
  const dv = getDevCase(devCaseId);
  const h = getHouse(dv?.houseId);
  const ls = getDevLetterSummary(devCaseId);
  openModal(`
    <form id="f-letter" class="space-y-3">
      <div class="flex items-center justify-between"><h3 class="font-bold text-base">新增開發信紀錄（第 ${ls.round + 1} 輪）</h3><button type="button" id="m-close">✕</button></div>
      <div class="text-xs text-[var(--muted-foreground)]">${esc(h?.title)}</div>
      <div class="grid grid-cols-2 gap-2.5">
        <label class="text-xs space-y-1 block"><span>寄送日期</span><input id="lh-date" type="date" value="${todayStr()}" required /></label>
        <label class="text-xs space-y-1 block"><span>信件版本</span><input id="lh-ver" type="text" value="社區實價-v${ls.round + 1}" /></label>
      </div>
      <label class="text-xs space-y-1 block"><span>寄送地址</span><input id="lh-addr" type="text" value="${esc(h?.ownerMailAddress || h?.addressRaw || '')}" required /></label>
      <label class="inline-flex items-center gap-2 text-xs"><input id="lh-rep" type="checkbox" class="w-auto" />對方已回電／回應</label>
      <label class="text-xs space-y-1 block"><span>回應內容</span><input id="lh-note" type="text" /></label>
      <label class="text-xs space-y-1 block"><span>自動排下一輪提醒（天數後，0 為不排）</span><input id="lh-next" type="number" value="21" /></label>
      <button type="submit" class="w-full py-2.5 rounded-xl text-sm font-bold bg-[var(--primary)] text-[var(--primary-foreground)]">儲存開發信紀錄</button>
    </form>
  `);
  document.getElementById('m-close').onclick = closeModal;
  document.getElementById('f-letter').onsubmit = (e) => {
    e.preventDefault();
    const sentAt = document.getElementById('lh-date').value;
    const round = ls.round + 1;
    const sentAddress = document.getElementById('lh-addr').value.trim();
    const ver = document.getElementById('lh-ver').value.trim();
    const replied = document.getElementById('lh-rep').checked;
    const resp = document.getElementById('lh-note').value.trim();
    db.letterHistory.push({ id: genId('LH'), devCaseId, houseId: dv.houseId, round, sentAt, sentAddress, templateVersion: ver, replied, responseNote: resp, createdAt: nowIso() });
    db.activityLogs.push({ id: genId('AL'), date: sentAt, type: '寄開發信', direction: '主動聯繫', note: `寄出第 ${round} 輪開發信（${ver}）至 ${sentAddress}${resp ? `｜${resp}` : ''}`, contactIds: (h?.owners || []).map((o) => o.contactId), houseId: dv.houseId, communityId: h?.communityId || '', listingId: '', refType: 'devCase', refId: devCaseId, isSystem: false, createdAt: nowIso() });
    // Close previous open letter reminder & remove from CRM calendar
    db.reminders.forEach((r) => {
      if (r.status === 'open' && r.sourceType === 'devCase' && r.sourceId === devCaseId && r.kind === 'letter_next_round') {
        const snap = { ...r };
        r.status = 'done'; r.completedAt = nowIso(); r.gcalEventId = '';
        syncReminderToCalendar('delete', snap);
      }
    });
    const nextDays = Number(document.getElementById('lh-next').value) || 0;
    if (nextDays > 0 && !replied) {
      const newRem = { id: genId('R'), sourceType: 'devCase', sourceId: devCaseId, kind: 'letter_next_round', dedupKey: `devCase:${devCaseId}:letter_next_round`, title: `${h?.title}：寄出第 ${round + 1} 輪開發信`, dueDate: addDays(sentAt, nextDays), dueTime: '', gcalEventId: '', contactIds: (h?.owners || []).map((o) => o.contactId), isContractObligation: false, status: 'open', snoozeCount: 0, originLogId: '', completedAt: null, createdAt: nowIso(), updatedAt: nowIso() };
      db.reminders.push(newRem);
      syncReminderToCalendar('upsert', newRem);
    }
    closeModal();
    persist(`已寫入第 ${round} 輪開發信紀錄`);
    render();
  };
}

function openPromoteDevModal(devCaseId) {
  const dv = getDevCase(devCaseId);
  const h = getHouse(dv?.houseId);
  if (!dv || !h) return;
  openModal(`
    <form id="f-prom" class="space-y-3">
      <div class="flex items-center justify-between"><h3 class="font-bold text-base">✓ 簽回委託 → 建立 Listing（免重填 House）</h3><button type="button" id="m-close">✕</button></div>
      <div class="text-xs bg-[var(--background)] border border-[var(--border)] p-2.5 rounded-lg">
        同一筆房屋主檔 <b>${esc(getHouseAssetTag(h).full)}｜${esc(h.title)}</b> 將直接掛上新的 <code>Listing</code>，原 <code>DevCase</code> 標記為「已簽回」並完整保留歷史。
      </div>
      <div class="grid grid-cols-2 gap-2.5">
        <label class="text-xs space-y-1 block"><span>來源</span><select id="pm-src">${LISTING_SOURCES.map((s) => `<option>${s}</option>`).join('')}</select></label>
        <label class="text-xs space-y-1 block"><span>委託類型</span><select id="pm-ct">${CONTRACT_TYPES.map((s) => `<option>${s}</option>`).join('')}</select></label>
        <label class="text-xs space-y-1 block"><span>委託開價（萬）</span><input id="pm-ask" type="number" step="any" value="${dv.estPriceAsk || ''}" required /></label>
        <label class="text-xs space-y-1 block"><span>委託到期日</span><input id="pm-end" type="date" value="${addDays(todayStr(), 90)}" /></label>
        <label class="text-xs space-y-1 block"><span>內部參考底價（萬，選填）</span><input id="pm-bot" type="number" step="any" /></label>
        <label class="text-xs space-y-1 block"><span>底價來源</span><select id="pm-bot-src">${BOTTOM_PRICE_SOURCES.map((s) => `<option>${s}</option>`).join('')}</select></label>
        <label class="text-xs space-y-1 block col-span-2"><span>資訊可信度</span><select id="pm-bot-conf">${BOTTOM_PRICE_CONFIDENCE.map((s) => `<option>${s}</option>`).join('')}</select></label>
      </div>
      <div class="text-xs text-[var(--muted-foreground)]">底價僅供內部研判，不會出現在配案分享預覽或對外匯出；非個人案記錄底價不代表取得對外議價授權。</div>
      <button type="submit" class="w-full py-2.5 rounded-xl text-sm font-bold bg-[var(--success)] text-[var(--primary-foreground)]">確認簽回並進入「2. 銷售」配對</button>
    </form>
  `);
  document.getElementById('m-close').onclick = closeModal;
  document.getElementById('pm-src').onchange = (ev) => {
    const v = ev.target.value;
    document.getElementById('pm-bot-src').value = v === '個人' ? '屋主委託書' : v === '公司' ? '同事告知' : '配案窗口提供';
    document.getElementById('pm-bot-conf').value = v === '個人' ? '書面確認' : '口頭參考';
  };
  document.getElementById('f-prom').onsubmit = (e) => {
    e.preventDefault();
    const ask = Number(document.getElementById('pm-ask').value);
    const lId = genId('L');
    const l = {
      id: lId, houseId: h.id, source: document.getElementById('pm-src').value,
      sourceRefId: '', sourceDevCaseId: dv.id,
      contractType: document.getElementById('pm-ct').value,
      contractStart: todayStr(), contractEnd: document.getElementById('pm-end').value,
      priceAskOriginal: ask, priceAsk: ask,
      priceBottom: Number(document.getElementById('pm-bot').value) || 0,
      priceBottomSource: document.getElementById('pm-bot-src').value,
      priceBottomConfidence: document.getElementById('pm-bot-conf').value,
      status: '銷售中', viewingRule: '', externalRef: '', closedDate: '', closedPrice: 0, closedNote: '',
      createdAt: nowIso(), updatedAt: nowIso(), archivedAt: null,
    };
    db.listings.unshift(l);
    dv.status = '已簽回';
    dv.promotedListingId = lId;
    dv.updatedAt = nowIso();
    db.activityLogs.push({ id: genId('AL'), date: todayStr(), type: '狀態異動', direction: '內部紀錄', note: `開發單 ${dv.id} 簽回委託，建立庫存 ${lId}（${l.source}・開價 ${ask}萬）。`, contactIds: (h.owners || []).map((o) => o.contactId), houseId: h.id, refType: 'listing', refId: lId, isSystem: true, createdAt: nowIso() });
    ui.tab = 'sales'; ui.salesSub = 'listing'; ui.selectedListingId = lId; ui.mobileDetailOpen = true;
    closeModal();
    persist('已簽回轉入庫存並保留完整開發歷程');
    render();
  };
}


function openNewHouseModal(opts = {}) {
  let matchedCommId = '';
  openModal(`
    <form id="f-newhouse" class="space-y-3">
      <div class="flex items-center justify-between"><h3 class="font-bold text-base">新增房屋主檔（雙重防重＋智慧社區比對）</h3><button type="button" id="m-close">✕</button></div>
      <div class="grid grid-cols-2 gap-2.5">
        <label class="text-xs space-y-1 block col-span-2"><span>顯示案名</span><input id="nh-title" type="text" placeholder="例：建國北路二段三房" required /></label>
        <label class="text-xs space-y-1 block col-span-2"><span>所屬社區名稱（選填・需與地址相似度 ≥70% 才會自動建議歸類）</span><input id="nh-comm-name" type="text" placeholder="例：興安華城（空白不自動歸入其他社區）" /></label>
        <label class="text-xs space-y-1 block"><span>縣市</span><input id="nh-city" type="text" value="台北市" required /></label>
        <label class="text-xs space-y-1 block"><span>行政區</span><input id="nh-dist" type="text" value="中山區" required /></label>
        <label class="text-xs space-y-1 block col-span-2"><span>門牌地址（含樓層／戶別）</span><input id="nh-addr" type="text" placeholder="例：建國北路二段107號3樓之1" required /></label>
        <label class="text-xs space-y-1 block col-span-2"><span>建號（選填）</span><input id="nh-reg" type="text" placeholder="例：04383-000" /></label>
        <label class="text-xs space-y-1 block"><span>建築類型</span><select id="nh-type">${BUILDING_TYPES.map((t) => `<option>${t}</option>`).join('')}</select></label>
        <label class="text-xs space-y-1 block"><span>車位</span><select id="nh-park">${PARKING_TYPES.map((t) => `<option>${t}</option>`).join('')}</select></label>
      </div>
      <div id="nh-dup-warn" class="hidden p-2.5 rounded-lg tint-warning text-xs space-y-1"></div>
      <div id="nh-comm-suggest" class="hidden p-2.5 rounded-lg tint-success border border-primary-soft text-xs space-y-1"></div>
      <button type="submit" class="w-full py-2.5 text-sm font-bold btn-primary">確認建立房屋主檔</button>
    </form>
  `);
  document.getElementById('m-close').onclick = closeModal;
  const checkDup = () => {
    const city = document.getElementById('nh-city').value;
    const dist = document.getElementById('nh-dist').value;
    const addr = document.getElementById('nh-addr').value;
    const commName = document.getElementById('nh-comm-name').value;
    const hits = findDuplicateHouses(document.getElementById('nh-reg').value, city, dist, addr);
    const box = document.getElementById('nh-dup-warn');
    if (hits.length) {
      box.classList.remove('hidden');
      box.innerHTML = `<div class="font-bold">⚠ 偵測到疑似重複房屋（請確認是否同一間）：</div>` + hits.map((x) => `<div>• ${esc(getHouseAssetTag(x.house).full)}｜${esc(getHouseDisplayTitle(x.house))} — ${x.reason}</div>`).join('');
    } else box.classList.add('hidden');

    const cBox = document.getElementById('nh-comm-suggest');
    const cHit = matchCommunityByNameAndAddress(commName, city, dist, addr);
    if (cHit?.community) {
      matchedCommId = cHit.community.id;
      cBox.classList.remove('hidden');
      cBox.innerHTML = `
        <label class="inline-flex items-center gap-2 cursor-pointer select-none font-semibold text-[var(--primary)]">
          <input id="nh-bind-comm" type="checkbox" checked class="accent-[var(--primary)]" />
          <span>🏢 自動歸類至「${esc(cHit.community.title)}」（社區同名＋地址相似度 ${Math.round(cHit.similarity * 100)}%）</span>
        </label>
      `;
    } else {
      matchedCommId = '';
      cBox.classList.add('hidden');
    }
  };
  ['nh-comm-name', 'nh-reg', 'nh-city', 'nh-dist', 'nh-addr'].forEach((id) => { document.getElementById(id).oninput = checkDup; });
  document.getElementById('f-newhouse').onsubmit = (e) => {
    e.preventDefault();
    const city = document.getElementById('nh-city').value.trim() || '台北市';
    const dist = document.getElementById('nh-dist').value.trim() || '中山區';
    const addr = document.getElementById('nh-addr').value.trim();
    const bindChk = document.getElementById('nh-bind-comm');
    const commId = (matchedCommId && bindChk && bindChk.checked) ? matchedCommId : '';
    const id = genId('H');
    db.houses.unshift({ id, buildingRegNo: document.getElementById('nh-reg').value.trim(), landRegNo: '', city, district: dist, addressRaw: addr, addressKey: normalizeAddressKey(city, dist, addr), communityId: commId, title: document.getElementById('nh-title').value.trim(), buildingType: document.getElementById('nh-type').value, pingMain: 0, pingSub: 0, pingTotal: 0, pingLand: 0, parkingType: document.getElementById('nh-park').value, parkingNote: '', builtDate: '', zoning: '', owners: [], relatedContacts: [], ownerMailAddress: '', acquiredNote: '', transcriptDate: '', archiveRef: '', createdAt: nowIso(), updatedAt: nowIso(), archivedAt: null });
    ui.selectedHouseId = id;
    closeModal();
    persist(commId ? `已建立房屋主檔（已自動關聯「${getComm(commId)?.title || ''}」）` : '已建立房屋主檔');
    render();
    if (opts?.returnToNewListing) openNewListingModal(id);
  };
}

function openHouseMasterModal(houseId, opts = {}) {
  const h = getHouse(houseId);
  if (!h) { showToast('找不到該筆房屋主檔'); return; }
  const linkedListings = db.listings.filter((l) => l.houseId === h.id);
  const linkedDevs = db.devCases.filter((d) => d.houseId === h.id);
  const owners = Array.isArray(h.owners) ? h.owners : [];
  openModal(`
    <form id="f-edit-house" class="space-y-3">
      <div class="flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="text-xs font-semibold text-[var(--primary)]">🏠 房屋主檔｜${esc(getHouseAssetTag(h).full)}</div>
          <h3 class="font-bold text-base truncate">${esc(getHouseDisplayTitle(h))}</h3>
        </div>
        <button type="button" id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)] shrink-0">✕</button>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        <label class="text-xs space-y-1 block col-span-2 sm:col-span-3"><span>顯示案名（選填）</span><input id="eh-title" type="text" value="${esc(h.title || '')}" placeholder="留空則自動以地址顯示" /></label>
        <label class="text-xs space-y-1 block"><span>建號</span><input id="eh-reg" type="text" value="${esc(h.buildingRegNo || '')}" /></label>
        <label class="text-xs space-y-1 block"><span>地號</span><input id="eh-land" type="text" value="${esc(h.landRegNo || '')}" /></label>
        <label class="text-xs space-y-1 block col-span-2 sm:col-span-1"><span>所屬社區</span><select id="eh-comm"><option value="">（無）</option>${db.communities.map((c) => `<option value="${c.id}" ${h.communityId === c.id ? 'selected' : ''}>${esc(c.title)}</option>`).join('')}</select></label>
        <label class="text-xs space-y-1 block"><span>縣市</span><input id="eh-city" type="text" value="${esc(h.city || '台北市')}" /></label>
        <label class="text-xs space-y-1 block"><span>行政區</span><input id="eh-dist" type="text" value="${esc(h.district || '中山區')}" /></label>
        <label class="text-xs space-y-1 block col-span-2 sm:col-span-3"><span>門牌地址（含樓層／戶別）</span><input id="eh-addr" type="text" value="${esc(h.addressRaw || '')}" /></label>
        <label class="text-xs space-y-1 block col-span-2 sm:col-span-3"><span>房東戶籍地／通訊地址</span><input id="eh-mail" type="text" value="${esc(h.ownerMailAddress || '')}" /></label>
        <label class="text-xs space-y-1 block"><span>建築類型</span><select id="eh-type">${BUILDING_TYPES.map((t) => `<option value="${esc(t)}" ${h.buildingType === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
        <label class="text-xs space-y-1 block"><span>車位</span><select id="eh-park">${PARKING_TYPES.map((p) => `<option value="${esc(p)}" ${h.parkingType === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></label>
        <label class="text-xs space-y-1 block"><span>使用分區</span><input id="eh-zoning" type="text" value="${esc(h.zoning || '')}" /></label>
        <label class="text-xs space-y-1 block"><span>主建實坪</span><input id="eh-pmain" type="number" step="any" value="${h.pingMain || 0}" /></label>
        <label class="text-xs space-y-1 block"><span>權狀總坪</span><input id="eh-ptotal" type="number" step="any" value="${h.pingTotal || 0}" /></label>
        <label class="text-xs space-y-1 block"><span>房數（選填）</span><input id="eh-rooms" type="number" step="1" min="0" value="${h.rooms ?? ''}" placeholder="例：3" /></label>
        <label class="text-xs space-y-1 block"><span>所在樓層</span><input id="eh-floor" type="number" step="1" value="${h.floor ?? ''}" placeholder="例：5" /></label>
        <label class="text-xs space-y-1 block"><span>總樓層</span><input id="eh-ftotal" type="number" step="1" min="1" value="${h.floorTotal ?? ''}" placeholder="例：12" /></label>
        <label class="text-xs space-y-1 block"><span>有無電梯</span>
          <select id="eh-elev">
            <option value="" ${!h.hasElevator ? 'selected' : ''}>未填</option>
            <option value="有" ${h.hasElevator === '有' ? 'selected' : ''}>有電梯</option>
            <option value="無" ${h.hasElevator === '無' ? 'selected' : ''}>無電梯</option>
          </select>
        </label>
        <label class="text-xs space-y-1 block col-span-2 sm:col-span-3"><span>建築完成日${calcHouseAge(h.builtDate) !== null ? `（屋齡約 ${calcHouseAge(h.builtDate)} 年）` : ''}</span><input id="eh-built" type="text" value="${esc(h.builtDate || '')}" placeholder="例：民國85年 或 1996-05" /></label>
      </div>
      <label class="text-xs space-y-1 block"><span>取得方式、持有年限與稅期備註</span><textarea id="eh-acq" rows="2">${esc(h.acquiredNote || '')}</textarea></label>
      <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <span class="font-bold">共有屋主（${owners.length}）</span>
          <button type="button" id="eh-add-owner" class="text-[var(--primary)] font-semibold hover:underline">＋ 關聯屋主</button>
        </div>
        ${owners.length === 0 ? `<div class="text-[var(--muted-foreground)]">尚未關聯正式屋主 Contact。</div>` : owners.map((o, idx) => {
          const oc = getContact(o.contactId);
          return `<div class="flex items-center justify-between gap-2 bg-[var(--card)] px-2 py-1 rounded-lg border border-[var(--card-border)]"><span><b>${esc(oc?.name || o.contactId)}</b>${o.shareRatio ? `（持分 ${esc(o.shareRatio)}）` : ''}</span><button type="button" data-eh-rm-owner="${idx}" class="text-[var(--error)] font-semibold">移除</button></div>`;
        }).join('')}
      </div>
      ${(linkedListings.length || linkedDevs.length) ? `
        <div class="flex flex-wrap gap-1.5 text-xs">
          ${linkedListings.map((l) => `<button type="button" data-eh-jump="listing:${l.id}" class="px-2.5 py-1 rounded-lg tint-primary font-semibold">前往銷售庫存（${esc(l.source)}案・${l.priceAsk}萬）→</button>`).join('')}
          ${linkedDevs.map((d) => `<button type="button" data-eh-jump="devCase:${d.id}" class="px-2.5 py-1 rounded-lg tint-muted font-semibold">前往開發單（${esc(d.status)}）→</button>`).join('')}
        </div>
      ` : ''}
      <div class="flex items-center gap-2 pt-1">
        <button type="button" id="eh-del-house" class="px-3.5 py-2.5 rounded-xl text-xs font-bold btn-danger-outline shrink-0 whitespace-nowrap">刪除房屋</button>
        <button type="submit" class="flex-1 py-2.5 rounded-xl text-sm font-bold btn-primary">儲存房屋主檔變更</button>
      </div>
    </form>
  `);
  document.getElementById('m-close').onclick = () => {
    if (typeof opts.onReturn === 'function') opts.onReturn();
    else closeModal();
  };
  document.getElementById('eh-del-house').onclick = () => {
    openDeleteEntityModal('house', h.id, { onAfterDelete: opts.onReturn });
  };
  const addOwnerBtn = document.getElementById('eh-add-owner');
  if (addOwnerBtn) addOwnerBtn.onclick = () => openAddOwnerModal(h.id);
  document.querySelectorAll('[data-eh-rm-owner]').forEach((b) => {
    b.onclick = () => {
      h.owners.splice(Number(b.dataset.ehRmOwner), 1);
      h.updatedAt = nowIso();
      persist('已移除屋主關聯');
      render();
      openHouseMasterModal(h.id, opts);
    };
  });
  document.querySelectorAll('[data-eh-jump]').forEach((b) => {
    b.onclick = () => {
      const [jt, jid] = b.dataset.ehJump.split(':');
      closeModal();
      if (jt === 'listing') { ui.tab = 'sales'; ui.salesSub = 'listing'; ui.selectedListingId = jid; }
      else if (jt === 'devCase') { ui.tab = 'dev'; ui.devSub = 'devCase'; ui.selectedDevId = jid; }
      ui.mobileDetailOpen = true;
      render();
    };
  });
  document.getElementById('f-edit-house').onsubmit = (e) => {
    e.preventDefault();
    h.title = document.getElementById('eh-title').value.trim();
    h.buildingRegNo = document.getElementById('eh-reg').value.trim();
    h.landRegNo = document.getElementById('eh-land').value.trim();
    h.communityId = document.getElementById('eh-comm').value;
    h.city = document.getElementById('eh-city').value.trim() || '台北市';
    h.district = document.getElementById('eh-dist').value.trim() || '中山區';
    h.addressRaw = document.getElementById('eh-addr').value.trim();
    h.addressKey = normalizeAddressKey(h.city, h.district, h.addressRaw);
    h.ownerMailAddress = document.getElementById('eh-mail').value.trim();
    h.buildingType = document.getElementById('eh-type').value;
    h.parkingType = document.getElementById('eh-park').value;
    h.zoning = document.getElementById('eh-zoning').value.trim();
    h.pingMain = Number(document.getElementById('eh-pmain').value) || 0;
    h.pingTotal = Number(document.getElementById('eh-ptotal').value) || 0;
    h.rooms = toNullableNumber(document.getElementById('eh-rooms').value);
    h.floor = toNullableNumber(document.getElementById('eh-floor').value);
    h.floorTotal = toNullableNumber(document.getElementById('eh-ftotal').value);
    h.hasElevator = document.getElementById('eh-elev').value;
    h.builtDate = document.getElementById('eh-built').value.trim();
    h.acquiredNote = document.getElementById('eh-acq').value.trim();
    h.updatedAt = nowIso();
    persist(`已更新房屋主檔「${getHouseDisplayTitle(h)}」`);
    render();
    if (typeof opts.onReturn === 'function') opts.onReturn();
    else closeModal();
  };
}

function openHousesManagerModal(initialState = {}) {
  let query = String(initialState.query || '');
  let onlyOrphan = Boolean(initialState.onlyOrphan);
  const onBack = typeof initialState.onBack === 'function' ? initialState.onBack : null;

  const getHouseLinkStats = (hid) => {
    const devCount = db.devCases.filter((d) => d.houseId === hid).length;
    const listCount = db.listings.filter((l) => l.houseId === hid).length;
    return { devCount, listCount, isOrphan: devCount === 0 && listCount === 0 };
  };

  const renderManager = () => {
    const orphanTotal = db.houses.filter((h) => getHouseLinkStats(h.id).isOrphan).length;
    openModal(`
      <div class="space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            ${onBack ? `<button type="button" id="hm-back" class="px-2 py-1 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)] shrink-0">← 返回</button>` : ''}
            <div class="min-w-0">
              <h3 class="font-bold text-base truncate">🏠 管理房屋主檔（含未掛單歷史紀錄）</h3>
              <div class="text-xs text-[var(--muted-foreground)]">共 ${db.houses.length} 筆房屋主檔・其中未掛單孤兒房屋 <b>${orphanTotal}</b> 筆</div>
            </div>
          </div>
          <button type="button" id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)] shrink-0">✕</button>
        </div>
        <input id="hm-search" type="search" value="${esc(query)}" placeholder="關鍵字  空白分隔..." />
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <label class="inline-flex items-center gap-1.5 cursor-pointer select-none font-semibold text-[var(--foreground)]">
            <input id="hm-only-orphan" type="checkbox" ${onlyOrphan ? 'checked' : ''} class="accent-[var(--primary)]" />
            <span>僅顯示未掛單之歷史／孤兒房屋（${orphanTotal}）</span>
          </label>
          <span id="hm-match-count" class="text-[var(--muted-foreground)] tabular-nums"></span>
        </div>
        <div id="hm-list" class="space-y-1.5 max-h-[55vh] overflow-y-auto pr-1 text-xs"></div>
      </div>
    `);

    document.getElementById('m-close').onclick = closeModal;
    const backBtn = document.getElementById('hm-back');
    if (backBtn && onBack) backBtn.onclick = () => onBack();
    const searchEl = document.getElementById('hm-search');
    const onlyOrphanEl = document.getElementById('hm-only-orphan');
    const listEl = document.getElementById('hm-list');
    const countEl = document.getElementById('hm-match-count');

    const renderList = () => {
      const filtered = db.houses.filter((h) => {
        const st = getHouseLinkStats(h.id);
        if (onlyOrphan && !st.isOrphan) return false;
        const fullAddr = `${h.city || ''}${h.district || ''}${h.addressRaw || ''}`;
        return matchMultiKeywords([h.title, h.city, h.district, h.addressRaw, fullAddr, h.buildingRegNo], query);
      });
      countEl.textContent = `顯示 ${filtered.length} 筆`;
      if (!filtered.length) {
        listEl.innerHTML = `<div class="p-5 text-center rounded-xl bg-[var(--background)] border border-[var(--card-border)] text-[var(--muted-foreground)]">${onlyOrphan ? '目前沒有符合條件的未掛單／孤兒房屋。' : '查無符合條件的房屋主檔。'}</div>`;
        return;
      }
      listEl.innerHTML = filtered.map((h) => {
        const st = getHouseLinkStats(h.id);
        const tag = getHouseAssetTag(h);
        return `
          <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--card)] border border-[var(--border)]">
            <div class="min-w-0 flex-1 space-y-0.5">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="font-bold text-[var(--foreground)] truncate">${esc(getHouseDisplayTitle(h))}</span>
                ${st.isOrphan
                  ? `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold tint-warning shrink-0">未掛單／孤兒房屋</span>`
                  : `${st.listCount ? `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-semibold tint-primary shrink-0">庫存 ${st.listCount}</span>` : ''}${st.devCount ? `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-semibold tint-muted shrink-0">開發 ${st.devCount}</span>` : ''}`}
              </div>
              <div class="text-[11px] text-[var(--muted-foreground)] truncate">${esc(tag.code)}${h.buildingRegNo ? ` · 建號 ${esc(h.buildingRegNo)}` : ''}</div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button type="button" data-hm-edit="${h.id}" class="px-2.5 py-1 rounded-lg text-xs font-semibold tint-primary hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] whitespace-nowrap">編輯</button>
              <button type="button" data-hm-del="${h.id}" class="px-2.5 py-1 rounded-lg text-xs font-semibold btn-danger-outline whitespace-nowrap">刪除</button>
            </div>
          </div>
        `;
      }).join('');

      listEl.querySelectorAll('[data-hm-edit]').forEach((b) => {
        b.onclick = () => openHouseMasterModal(b.dataset.hmEdit, { onReturn: () => openHousesManagerModal({ query, onlyOrphan, onBack }) });
      });
      listEl.querySelectorAll('[data-hm-del]').forEach((b) => {
        b.onclick = () => openDeleteEntityModal('house', b.dataset.hmDel, { onAfterDelete: () => openHousesManagerModal({ query, onlyOrphan, onBack }) });
      });
    };

    renderList();
    let isComp = false;
    searchEl.addEventListener('compositionstart', () => { isComp = true; });
    searchEl.addEventListener('compositionend', () => { isComp = false; query = searchEl.value; renderList(); });
    searchEl.oninput = (e) => { if (!isComp && !e?.isComposing) { query = searchEl.value; renderList(); } };
    onlyOrphanEl.onchange = () => { onlyOrphan = onlyOrphanEl.checked; renderList(); };
  };

  renderManager();
}

function openNewContactModal() {
  const draftPhones = [{ label: '手機', raw: '' }];
  const preCheckedRoles = (ui.tab === 'rel' && SELF_SELECT_ROLES.includes(ui.relFilter)) ? [ui.relFilter] : [];
  openModal(`
    <form id="f-newc" class="space-y-3">
      <div class="flex items-center justify-between"><h3 class="font-bold text-base">新增關係人 Contact（分級防重）</h3><button type="button" id="m-close">✕</button></div>
      <div class="grid grid-cols-2 gap-2.5">
        <label class="text-xs space-y-1 block"><span>姓名／稱呼</span><input id="nc-name" type="text" required /></label>
        <label class="text-xs space-y-1 block"><span>LINE ID</span><input id="nc-line" type="text" /></label>
        <label class="text-xs space-y-1 block"><span>聯繫層級</span><select id="nc-tier">${CARE_TIERS.map((t) => `<option>${t}</option>`).join('')}</select></label>
        <label class="text-xs space-y-1 block"><span>偏好管道</span><select id="nc-ch">${PREFERRED_CHANNELS.map((t) => `<option>${t}</option>`).join('')}</select></label>
        <label class="text-xs space-y-1 block col-span-2"><span>通訊地址</span><input id="nc-addr" type="text" /></label>
      </div>
      <div class="space-y-1.5">
        <span class="text-xs font-bold block">🏷 其他身份（選填；屋主／買方／配案／窗口依關聯自動亮燈）</span>
        <div class="flex flex-wrap gap-1.5">
          ${SELF_SELECT_ROLES.map((role) => `
            <label class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--background)] text-xs cursor-pointer select-none">
              <input type="checkbox" name="nc-role" value="${esc(role)}" class="accent-[var(--primary)]" ${preCheckedRoles.includes(role) ? 'checked' : ''} />
              <span>${esc(role)}</span>
            </label>
          `).join('')}
        </div>
      </div>
      <div class="space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-bold whitespace-nowrap">📞 聯絡電話</span>
          <button type="button" id="nc-add-phone" class="px-2.5 py-1 rounded-lg text-xs font-semibold tint-primary shrink-0 whitespace-nowrap">＋ 再加一支</button>
        </div>
        <div id="nc-phones-wrap" class="space-y-1.5"></div>
      </div>
      <div id="nc-dup-warn" class="hidden p-2.5 rounded-lg tint-warning text-xs space-y-1"></div>
      <button type="submit" class="w-full py-2.5 text-sm font-bold btn-primary">確認建立人員</button>
    </form>
  `);
  document.getElementById('m-close').onclick = closeModal;
  const checkDup = () => {
    const nm = document.getElementById('nc-name').value;
    const ln = document.getElementById('nc-line').value;
    const ad = document.getElementById('nc-addr').value;
    const seenIds = new Set();
    const allHits = [];
    const phonesToCheck = draftPhones.map((p) => p.raw).filter(Boolean);
    (phonesToCheck.length ? phonesToCheck : ['']).forEach((ph) => {
      findDuplicateContacts(nm, ph, ln, ad).forEach((h) => {
        if (!seenIds.has(h.contact.id)) { seenIds.add(h.contact.id); allHits.push(h); }
      });
    });
    const box = document.getElementById('nc-dup-warn');
    if (allHits.length) {
      box.classList.remove('hidden');
      box.innerHTML = `<div class="font-bold">⚠ 偵測到疑似重複人脈（請人工確認）：</div>` + allHits.map((x) => `<div>• ${esc(x.contact.name)} — ${x.reason}</div>`).join('');
    } else box.classList.add('hidden');
  };
  const renderDraftPhones = () => {
    const wrap = document.getElementById('nc-phones-wrap');
    wrap.innerHTML = draftPhones.map((p, i) => `
      <div class="flex items-center gap-1.5">
        <select data-dp-lbl="${i}" class="w-28 shrink-0">${PHONE_LABELS.map((lb) => `<option value="${lb}" ${p.label === lb ? 'selected' : ''}>${lb}</option>`).join('')}</select>
        <input data-dp-raw="${i}" type="tel" value="${esc(p.raw)}" placeholder="例：0912-345-678" class="flex-1 min-w-0" />
        ${draftPhones.length > 1 ? `<button type="button" data-dp-rm="${i}" class="px-2 py-1.5 text-xs btn-danger-outline shrink-0">✕</button>` : ''}
      </div>
    `).join('');
    wrap.querySelectorAll('[data-dp-lbl]').forEach((el) => { el.onchange = () => { draftPhones[Number(el.dataset.dpLbl)].label = el.value; }; });
    wrap.querySelectorAll('[data-dp-raw]').forEach((el) => { el.oninput = () => { draftPhones[Number(el.dataset.dpRaw)].raw = el.value; checkDup(); }; });
    wrap.querySelectorAll('[data-dp-rm]').forEach((el) => { el.onclick = () => { draftPhones.splice(Number(el.dataset.dpRm), 1); renderDraftPhones(); checkDup(); }; });
  };
  renderDraftPhones();
  document.getElementById('nc-add-phone').onclick = () => { draftPhones.push({ label: '公司', raw: '' }); renderDraftPhones(); };
  ['nc-name', 'nc-line', 'nc-addr'].forEach((id) => { document.getElementById(id).oninput = checkDup; });
  document.getElementById('f-newc').onsubmit = (e) => {
    e.preventDefault();
    const phones = draftPhones
      .map((p) => ({ label: p.label || '手機', raw: p.raw.trim(), phoneKey: normalizePhone(p.raw) }))
      .filter((p) => p.raw);
    const manualRoles = [...document.querySelectorAll('input[name="nc-role"]:checked')].map((el) => el.value);
    const id = genId('C');
    db.contacts.unshift({ id, name: document.getElementById('nc-name').value.trim(), alias: '', phones, lineId: document.getElementById('nc-line').value.trim(), lineStatus: '不明', email: '', mailAddress: document.getElementById('nc-addr').value.trim(), manualRoles, companyTitle: '', contactPermission: '啟用', preferredChannel: document.getElementById('nc-ch').value, contactWindowNote: '', referredByContactId: '', referralNote: '', relatedContacts: [], careTier: document.getElementById('nc-tier').value, careCycleDays: 0, specialDates: [], note: '', createdAt: nowIso(), updatedAt: nowIso(), archivedAt: null });
    ui.selectedContactId = id; ui.mobileDetailOpen = true;
    closeModal(); persist('已建立關係人'); render();
  };
}

function openCommLinkHouseModal(commId) {
  const comm = getComm(commId);
  if (!comm) return;
  const selected = new Set();
  openModal(`
    <div class="space-y-3">
      <div class="flex items-center justify-between gap-2">
        <h3 class="font-bold text-base truncate">🏠 關聯房屋至「${esc(comm.title)}」</h3>
        <button type="button" id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)] shrink-0">✕</button>
      </div>
      <input id="clh-search" type="search" placeholder="搜尋案名、縣市／行政區、門牌地址、建號..." />
      <div id="clh-list" class="space-y-1.5 max-h-72 overflow-y-auto pr-1 text-xs"></div>
      <div class="flex justify-between items-center gap-2 pt-1">
        <span id="clh-count" class="text-xs text-[var(--muted-foreground)]">已選取 0 筆房屋</span>
        <button type="button" id="clh-save" class="px-4 py-2 rounded-xl text-xs font-bold btn-primary">確認關聯</button>
      </div>
    </div>
  `);
  document.getElementById('m-close').onclick = closeModal;
  const searchEl = document.getElementById('clh-search');
  const listEl = document.getElementById('clh-list');
  const countEl = document.getElementById('clh-count');

  const suggestedMap = new Map(
    findSuggestedHousesForCommunity(comm).map((x) => [x.house.id, x])
  );

  const renderList = () => {
    const candidates = db.houses
      .filter((h) => h.communityId !== comm.id)
      .filter((h) => matchMultiKeywords([
        h.title, h.city, h.district, h.addressRaw, h.buildingRegNo,
        `${h.city || ''}${h.district || ''}${h.addressRaw || ''}`,
      ], searchEl.value))
      .sort((a, b) => {
        const sa = suggestedMap.get(a.id)?.similarity || 0;
        const sb = suggestedMap.get(b.id)?.similarity || 0;
        if (sa !== sb) return sb - sa;
        return (a.communityId ? 1 : 0) - (b.communityId ? 1 : 0);
      });

    if (!candidates.length) {
      listEl.innerHTML = `<div class="p-4 text-center text-[var(--muted-foreground)] bg-[var(--background)] rounded-xl">找不到可關聯的房屋（所有符合條件的房屋皆已在本社區）。</div>`;
    } else {
      listEl.innerHTML = candidates.map((h) => {
        const tag = getHouseAssetTag(h);
        const curComm = h.communityId ? getComm(h.communityId) : null;
        const checked = selected.has(h.id);
        const sug = suggestedMap.get(h.id);
        return `
          <label class="flex items-start gap-2 p-2.5 rounded-xl border cursor-pointer ${checked ? 'border-[var(--primary)] bg-[var(--primary-light)]/60' : sug ? 'border-primary-soft tint-success/60 hover:border-[var(--primary)]' : 'border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]'}">
            <input type="checkbox" data-clh-id="${h.id}" class="mt-0.5 accent-[var(--primary)]" ${checked ? 'checked' : ''} />
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="font-bold text-[var(--foreground)] truncate">${esc(h.title || tag.code)}</span>
                ${sug ? `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold tint-success shrink-0">✨ 疑似同社區（同名＋相似度 ${Math.round(sug.similarity * 100)}%）</span>` : ''}
              </div>
              <div class="text-[11px] text-[var(--muted-foreground)] truncate">${esc(tag.code)}${curComm ? ` · 目前屬「${esc(curComm.title)}」` : ' · 尚未歸屬社區'}</div>
            </div>
          </label>
        `;
      }).join('');
      listEl.querySelectorAll('[data-clh-id]').forEach((cb) => {
        cb.onchange = () => {
          if (cb.checked) selected.add(cb.dataset.clhId);
          else selected.delete(cb.dataset.clhId);
          countEl.textContent = `已選取 ${selected.size} 筆房屋`;
          renderList();
        };
      });
    }
    countEl.textContent = `已選取 ${selected.size} 筆房屋`;
  };
  renderList();
  let isComp = false;
  searchEl.addEventListener('compositionstart', () => { isComp = true; });
  searchEl.addEventListener('compositionend', () => { isComp = false; renderList(); });
  searchEl.oninput = (e) => { if (!isComp && !e?.isComposing) renderList(); };

  document.getElementById('clh-save').onclick = () => {
    if (selected.size === 0) { showToast('請先勾選至少一筆房屋'); return; }
    let cnt = 0;
    selected.forEach((hid) => {
      const h = getHouse(hid);
      if (h) {
        h.communityId = comm.id;
        h.updatedAt = nowIso();
        cnt++;
      }
    });
    comm.updatedAt = nowIso();
    closeModal();
    persist(`已將 ${cnt} 筆房屋關聯至「${comm.title}」`);
    render();
  };
}

function openCommLinkContactModal(commId) {
  const comm = getComm(commId);
  if (!comm) return;
  if (!Array.isArray(comm.contactIds)) comm.contactIds = [];
  const existing = new Set(comm.contactIds);
  const selected = new Set();
  let showAll = false;
  openModal(`
    <div class="space-y-3">
      <div class="flex items-center justify-between gap-2">
        <h3 class="font-bold text-base truncate">👤 關聯社區窗口至「${esc(comm.title)}」</h3>
        <button type="button" id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)] shrink-0">✕</button>
      </div>
      <div class="flex items-center justify-between gap-2 text-xs">
        <span class="text-[var(--primary)] font-semibold">預設篩選：社區窗口</span>
        <label class="inline-flex items-center gap-1.5 cursor-pointer select-none text-[var(--muted-foreground)] shrink-0">
          <input id="clc-show-all" type="checkbox" class="accent-[var(--primary)]" />
          <span>顯示全部人脈</span>
        </label>
      </div>
      <input id="clc-search" type="search" placeholder="關鍵字  空白分隔..." />
      <div id="clc-list" class="space-y-1.5 max-h-72 overflow-y-auto pr-1 text-xs"></div>
      <div class="flex justify-between items-center gap-2 pt-1">
        <span id="clc-count" class="text-xs text-[var(--muted-foreground)]">已選取 0 位窗口</span>
        <button type="button" id="clc-save" class="px-4 py-2 rounded-xl text-xs font-bold btn-primary">確認關聯</button>
      </div>
    </div>
  `);
  document.getElementById('m-close').onclick = closeModal;
  const searchEl = document.getElementById('clc-search');
  const showAllEl = document.getElementById('clc-show-all');
  const listEl = document.getElementById('clc-list');
  const countEl = document.getElementById('clc-count');

  const renderList = () => {
    const availableAll = db.contacts.filter((c) => !existing.has(c.id));
    const rolePool = showAll
      ? availableAll
      : availableAll.filter((c) => (c.manualRoles || []).includes('社區窗口') || getDerivedRoles(c.id).includes('社區窗口'));
    const candidates = rolePool.filter((c) => {
      const allRoles = [...new Set([...(c.manualRoles || []), ...getDerivedRoles(c.id)])];
      return matchMultiKeywords([c.name, c.alias, c.lineId, ...(c.phones || []).map((p) => p.raw), ...allRoles], searchEl.value);
    });

    if (!candidates.length) {
      const hint = !showAll && availableAll.length > 0
        ? `目前沒有標記「社區窗口」的人脈（可勾選右上「顯示全部人脈」從全部 ${availableAll.length} 位聯絡人挑選）。`
        : '找不到可加入的關係人（可先至「4. 關係」新增管理員或總幹事）。';
      listEl.innerHTML = `<div class="p-4 text-center text-[var(--muted-foreground)] bg-[var(--background)] rounded-xl">${esc(hint)}</div>`;
    } else {
      listEl.innerHTML = candidates.map((c) => {
        const firstPhone = (c.phones || []).find((p) => p.raw)?.raw || '';
        const checked = selected.has(c.id);
        const allRoles = [...new Set([...(c.manualRoles || []), ...getDerivedRoles(c.id)])];
        return `
          <label class="flex items-start gap-2 p-2.5 rounded-xl border cursor-pointer ${checked ? 'border-[var(--primary)] bg-[var(--primary-light)]/60' : 'border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]'}">
            <input type="checkbox" data-clc-id="${c.id}" class="mt-0.5 accent-[var(--primary)]" ${checked ? 'checked' : ''} />
            <div class="min-w-0 flex-1">
              <div class="font-bold text-[var(--foreground)] truncate">${esc(c.name)}${c.alias ? `（${esc(c.alias)}）` : ''}</div>
              <div class="text-[11px] text-[var(--muted-foreground)] truncate">${[firstPhone ? `📞 ${firstPhone}` : '', c.lineId ? `LINE: ${c.lineId}` : '', allRoles.join('、')].filter(Boolean).join(' · ') || '尚無電話／LINE'}</div>
            </div>
          </label>
        `;
      }).join('');
      listEl.querySelectorAll('[data-clc-id]').forEach((cb) => {
        cb.onchange = () => {
          if (cb.checked) selected.add(cb.dataset.clcId);
          else selected.delete(cb.dataset.clcId);
          countEl.textContent = `已選取 ${selected.size} 位窗口`;
          renderList();
        };
      });
    }
    countEl.textContent = `已選取 ${selected.size} 位窗口`;
  };
  renderList();
  let isComp = false;
  searchEl.addEventListener('compositionstart', () => { isComp = true; });
  searchEl.addEventListener('compositionend', () => { isComp = false; renderList(); });
  searchEl.oninput = (e) => { if (!isComp && !e?.isComposing) renderList(); };
  showAllEl.onchange = () => { showAll = showAllEl.checked; renderList(); };

  document.getElementById('clc-save').onclick = () => {
    if (selected.size === 0) { showToast('請先勾選至少一位關係人'); return; }
    selected.forEach((cid) => {
      if (!comm.contactIds.includes(cid)) comm.contactIds.push(cid);
    });
    comm.updatedAt = nowIso();
    closeModal();
    persist(`已將 ${selected.size} 位窗口關聯至「${comm.title}」`);
    render();
  };
}

function openAddOwnerModal(houseId) {
  const h = getHouse(houseId);
  if (!h) return;
  if (!db.contacts.length) { showToast('尚無關係人，請先新增聯絡人'); openNewContactModal(); return; }
  if (!Array.isArray(h.owners)) h.owners = [];
  const existingOwnerIds = h.owners.map((o) => o.contactId);

  openModal(`
    <form id="f-add-own" class="space-y-3">
      <div class="flex items-center justify-between gap-2">
        <h3 class="font-bold text-base truncate">關聯共有屋主至「${esc(h.title)}」</h3>
        <button type="button" id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)] shrink-0">✕</button>
      </div>
      <div class="space-y-1">
        <span class="text-xs font-semibold text-[var(--foreground)] block">選擇屋主 Contact</span>
        <div id="ao-contact-picker"></div>
      </div>
      <div class="grid grid-cols-2 gap-2.5">
        <label class="text-xs space-y-1 block"><span>持分比例</span><input id="ao-ratio" type="text" value="1/1" /></label>
        <label class="text-xs space-y-1 block"><span>聯絡狀態</span><select id="ao-st">${OWNER_CONTACT_STATUSES.map((s) => `<option>${s}</option>`).join('')}</select></label>
      </div>
      <label class="inline-flex items-center gap-2 text-xs cursor-pointer"><input id="ao-pri" type="checkbox" class="accent-[var(--primary)]" ${h.owners.length === 0 ? 'checked' : ''} /><span>設為主要聯絡人</span></label>
      <button type="submit" class="w-full py-2.5 rounded-xl text-sm font-bold btn-primary">確認關聯屋主</button>
    </form>
  `);
  document.getElementById('m-close').onclick = closeModal;
  const picker = mountSearchablePicker({
    containerId: 'ao-contact-picker',
    hiddenInputId: 'ao-cid',
    items: buildContactPickerItems(existingOwnerIds),
    placeholder: '搜尋屋主姓名、電話、LINE（空白分隔）...',
    emptyText: '目前沒有標記「屋主」的可選聯絡人',
    filterRoles: ['屋主'],
    filterRoleLabel: '預設篩選：屋主',
  });
  document.getElementById('f-add-own').onsubmit = (e) => {
    e.preventDefault();
    const cid = picker.getValue();
    if (!cid) { showToast('請先點選一位屋主 Contact'); return; }
    h.owners.push({
      contactId: cid,
      shareRatio: document.getElementById('ao-ratio').value.trim() || '1/1',
      isPrimary: document.getElementById('ao-pri').checked,
      contactStatus: document.getElementById('ao-st').value,
      note: '',
    });
    h.updatedAt = nowIso();
    closeModal();
    persist('已關聯屋主持分');
    render();
  };
}

function openAddHouseRelatedModal(houseId) {
  const h = getHouse(houseId);
  if (!h) return;
  if (!db.contacts.length) { showToast('尚無關係人，請先新增聯絡人'); openNewContactModal(); return; }
  if (!Array.isArray(h.relatedContacts)) h.relatedContacts = [];

  openModal(`
    <form id="f-add-hrel" class="space-y-3">
      <div class="flex items-center justify-between gap-2">
        <h3 class="font-bold text-base truncate">🤝 關聯其他相關人至「${esc(h.title)}」</h3>
        <button type="button" id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)] shrink-0">✕</button>
      </div>
      <div class="text-xs text-[var(--muted-foreground)]">
        用於記錄中間人、同業仲介、介紹人或代理人，不會與產權屋主 <code>owners[]</code> 混淆。
      </div>
      <div class="space-y-1">
        <span class="text-xs font-semibold text-[var(--foreground)] block">選擇相關人 Contact</span>
        <div id="ahr-contact-picker"></div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <label class="text-xs space-y-1 block">
          <span>關係角色</span>
          <select id="ahr-role">${HOUSE_RELATED_ROLES.map((r) => `<option value="${esc(r)}">${esc(r)}</option>`).join('')}</select>
        </label>
        <label class="text-xs space-y-1 block">
          <span>簡短備註（選填）</span>
          <input id="ahr-note" type="text" placeholder="例：友店學長、屋主表哥牽線" />
        </label>
      </div>
      <button type="submit" class="w-full py-2.5 rounded-xl text-sm font-bold btn-primary">確認關聯相關人</button>
    </form>
  `);
  document.getElementById('m-close').onclick = closeModal;
  const picker = mountSearchablePicker({
    containerId: 'ahr-contact-picker',
    hiddenInputId: 'ahr-cid',
    items: buildContactPickerItems(),
    placeholder: '搜尋姓名、電話、LINE、身份（空白分隔）...',
    emptyText: '目前沒有標記同業配案／介紹人／專業夥伴的人脈',
    filterRoles: ['同業配案', '介紹人／親友', '專業夥伴'],
    filterRoleLabel: '預設篩選：同業配案／介紹人／專業夥伴',
  });
  document.getElementById('f-add-hrel').onsubmit = (e) => {
    e.preventDefault();
    const cid = picker.getValue();
    if (!cid) { showToast('請先點選一位相關人 Contact'); return; }
    h.relatedContacts.push({
      contactId: cid,
      role: document.getElementById('ahr-role').value,
      note: document.getElementById('ahr-note').value.trim(),
    });
    h.updatedAt = nowIso();
    closeModal();
    persist('已關聯房屋其他相關人');
    render();
  };
}

function openCommLinkCommModal(commId) {
  const comm = getComm(commId);
  if (!comm) return;
  if (!Array.isArray(comm.relatedCommunityIds)) comm.relatedCommunityIds = [];
  const existing = new Set([comm.id, ...comm.relatedCommunityIds]);
  const selected = new Set();

  openModal(`
    <div class="space-y-3">
      <div class="flex items-center justify-between gap-2">
        <h3 class="font-bold text-base truncate">🔗 關聯社區／單位至「${esc(comm.title)}」</h3>
        <button type="button" id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)] shrink-0">✕</button>
      </div>
      <div class="text-xs text-[var(--muted-foreground)]">將建立雙向關聯（例如：A 里 ⇄ A 單位），兩邊都會同步顯示彼此。</div>
      <input id="clm-search" type="search" placeholder="搜尋社區、鄰里、商圈單位、區域..." />
      <div id="clm-list" class="space-y-1.5 max-h-72 overflow-y-auto pr-1 text-xs"></div>
      <div class="flex justify-between items-center gap-2 pt-1">
        <span id="clm-count" class="text-xs text-[var(--muted-foreground)]">已選取 0 筆</span>
        <button type="button" id="clm-save" class="px-4 py-2 rounded-xl text-xs font-bold btn-primary">確認雙向關聯</button>
      </div>
    </div>
  `);
  document.getElementById('m-close').onclick = closeModal;
  const searchEl = document.getElementById('clm-search');
  const listEl = document.getElementById('clm-list');
  const countEl = document.getElementById('clm-count');

  const renderList = () => {
    const candidates = db.communities
      .filter((c) => !existing.has(c.id))
      .filter((c) => matchMultiKeywords([c.title, c.entityType, c.district, c.addressRange, ...(Array.isArray(c.addressRanges) ? c.addressRanges : []), c.status], searchEl.value));
    if (!candidates.length) {
      listEl.innerHTML = `<div class="p-4 text-center text-[var(--muted-foreground)] bg-[var(--background)] rounded-xl">找不到可關聯的社區或單位。</div>`;
    } else {
      listEl.innerHTML = candidates.slice(0, 60).map((c) => {
        const checked = selected.has(c.id);
        const cRanges = getCommunityAddressRanges(c);
        const addrText = cRanges.length > 1 ? `${cRanges[0]} (+${cRanges.length - 1})` : (cRanges[0] || '');
        return `
          <label class="flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition ${checked ? 'border-[var(--primary)] bg-[var(--primary-light)]/50' : 'border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]'}">
            <input type="checkbox" data-clm-id="${c.id}" class="mt-0.5 accent-[var(--primary)]" ${checked ? 'checked' : ''} />
            <div class="min-w-0 flex-1">
              <div class="font-bold truncate">${esc(c.title)} <span class="px-1.5 py-0.5 rounded tint-primary text-[10px] font-semibold">${esc(c.entityType || '社區大樓')}</span></div>
              <div class="text-[11px] text-[var(--muted-foreground)] truncate">${esc(c.district || '')}${addrText ? ` · ${esc(addrText)}` : ''} · ${esc(c.status)}</div>
            </div>
          </label>
        `;
      }).join('');
      listEl.querySelectorAll('[data-clm-id]').forEach((cb) => {
        cb.onchange = () => {
          if (cb.checked) selected.add(cb.dataset.clmId);
          else selected.delete(cb.dataset.clmId);
          countEl.textContent = `已選取 ${selected.size} 筆`;
        };
      });
    }
    countEl.textContent = `已選取 ${selected.size} 筆`;
  };

  let composing = false;
  searchEl.addEventListener('compositionstart', () => { composing = true; });
  searchEl.addEventListener('compositionend', () => { composing = false; renderList(); });
  searchEl.addEventListener('input', () => { if (!composing) renderList(); });

  document.getElementById('clm-save').onclick = () => {
    if (!selected.size) { showToast('請先勾選要關聯的社區或單位'); return; }
    const now = nowIso();
    selected.forEach((tid) => {
      const target = getComm(tid);
      if (!target) return;
      if (!comm.relatedCommunityIds.includes(tid)) comm.relatedCommunityIds.push(tid);
      if (!Array.isArray(target.relatedCommunityIds)) target.relatedCommunityIds = [];
      if (!target.relatedCommunityIds.includes(comm.id)) target.relatedCommunityIds.push(comm.id);
      target.updatedAt = now;
    });
    comm.updatedAt = now;
    closeModal();
    persist(`已雙向關聯 ${selected.size} 個社區／單位`);
    render();
  };
  renderList();
}

function openContactLinkHouseModal(contactId) {
  const c = getContact(contactId);
  if (!c) return;
  if (!db.houses.length) { showToast('尚無房屋主檔，請先建立房屋'); openNewHouseModal(); return; }
  const alreadyOwned = db.houses.filter((h) => (h.owners || []).some((o) => o.contactId === c.id)).map((h) => h.id);

  openModal(`
    <form id="f-cl-house" class="space-y-3">
      <div class="flex items-center justify-between gap-2">
        <h3 class="font-bold text-base truncate">🏠 為「${esc(c.name)}」關聯名下房屋</h3>
        <button type="button" id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)] shrink-0">✕</button>
      </div>
      <div class="space-y-1">
        <span class="text-xs font-semibold text-[var(--foreground)] block">搜尋並選擇房屋主檔</span>
        <div id="clh-owner-picker"></div>
      </div>
      <div class="grid grid-cols-2 gap-2.5">
        <label class="text-xs space-y-1 block"><span>持分比例</span><input id="clho-ratio" type="text" value="1/1" /></label>
        <label class="text-xs space-y-1 block"><span>聯絡狀態</span><select id="clho-st">${OWNER_CONTACT_STATUSES.map((s) => `<option>${s}</option>`).join('')}</select></label>
      </div>
      <label class="inline-flex items-center gap-2 text-xs cursor-pointer"><input id="clho-pri" type="checkbox" class="accent-[var(--primary)]" checked /><span>設為該屋主要聯絡人</span></label>
      <button type="submit" class="w-full py-2.5 rounded-xl text-sm font-bold btn-primary">確認加入名下房屋</button>
    </form>
  `);
  document.getElementById('m-close').onclick = closeModal;
  const picker = mountSearchablePicker({
    containerId: 'clh-owner-picker',
    hiddenInputId: 'clho-hid',
    items: buildHousePickerItems(alreadyOwned),
    placeholder: '關鍵字  空白分隔...',
    emptyText: '找不到可關聯的房屋（符合條件的房屋可能皆已在名下）',
  });
  document.getElementById('f-cl-house').onsubmit = (e) => {
    e.preventDefault();
    const hid = picker.getValue();
    if (!hid) { showToast('請先點選一筆房屋主檔'); return; }
    const h = getHouse(hid);
    if (!h) return;
    if (!Array.isArray(h.owners)) h.owners = [];
    if (!h.owners.some((o) => o.contactId === c.id)) {
      h.owners.push({
        contactId: c.id,
        shareRatio: document.getElementById('clho-ratio').value.trim() || '1/1',
        isPrimary: document.getElementById('clho-pri').checked,
        contactStatus: document.getElementById('clho-st').value,
        note: '',
      });
      h.updatedAt = nowIso();
    }
    closeModal();
    persist(`已將「${h.title || getHouseAssetTag(h).code}」加入「${c.name}」名下房屋`);
    render();
  };
}

const CONTACT_RELATION_TYPES = ['配偶', '父母／子女', '兄弟姊妹', '法定／授權代理人', '共有人／合夥人', '介紹人／親友', '同業夥伴', '其他'];

function openContactLinkRelatedModal(contactId) {
  const c = getContact(contactId);
  if (!c) return;
  if (db.contacts.length < 2) {
    showToast('需有至少兩位關係人才能建立人脈關聯，請先新增另一位聯絡人');
    return;
  }
  if (!Array.isArray(c.relatedContacts)) c.relatedContacts = [];
  openModal(`
    <form id="f-cl-rel" class="space-y-3">
      <div class="flex items-center justify-between gap-2">
        <h3 class="font-bold text-base truncate">👥 為「${esc(c.name)}」新增相關人脈</h3>
        <button type="button" id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)] shrink-0">✕</button>
      </div>
      <div class="space-y-1">
        <span class="text-xs font-semibold text-[var(--foreground)] block">搜尋並選擇另一位聯絡人（必填）</span>
        <div id="clr-target-picker"></div>
      </div>
      <div class="grid grid-cols-2 gap-2.5">
        <label class="text-xs space-y-1 block">
          <span>關係類型</span>
          <select id="clr-type">${CONTACT_RELATION_TYPES.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join('')}</select>
        </label>
        <label class="text-xs space-y-1 block">
          <span>關係方向</span>
          <select id="clr-dir">
            <option value="互為">互為（對等）</option>
            <option value="對方代理本人">對方代理本人</option>
            <option value="本人代理對方">本人代理對方</option>
            <option value="單向關聯">單向關聯</option>
          </select>
        </label>
      </div>
      <label class="inline-flex items-center gap-2 text-xs cursor-pointer select-none">
        <input id="clr-poa" type="checkbox" class="accent-[var(--primary)]" />
        <span>✓ 具有代理權（需確認書面授權，不可僅依親屬關係推定）</span>
      </label>
      <label class="text-xs space-y-1 block">
        <span>授權文件／關係備註（選填）</span>
        <input id="clr-note" type="text" placeholder="例：已確認授權書、實際看屋決策人..." />
      </label>
      <button type="submit" class="w-full py-2.5 rounded-xl text-sm font-bold btn-primary">確認關聯人脈</button>
    </form>
  `);
  document.getElementById('m-close').onclick = closeModal;
  const picker = mountSearchablePicker({
    containerId: 'clr-target-picker',
    hiddenInputId: 'clr-tid',
    items: buildContactPickerItems([c.id]),
    placeholder: '搜尋姓名、電話、LINE、身份（空白分隔）...',
    emptyText: '找不到可關聯的其他人脈',
  });
  document.getElementById('f-cl-rel').onsubmit = (e) => {
    e.preventDefault();
    const tid = picker.getValue();
    if (!tid) { showToast('請先點選一位聯絡人'); return; }
    c.relatedContacts.push({
      targetContactId: tid,
      relationType: document.getElementById('clr-type').value,
      direction: document.getElementById('clr-dir').value,
      hasPOA: document.getElementById('clr-poa').checked,
      authDocNote: document.getElementById('clr-note').value.trim(),
    });
    c.updatedAt = nowIso();
    closeModal();
    persist(`已為「${c.name}」關聯相關人脈「${getContact(tid)?.name || tid}」`);
    render();
  };
}

function openContactLinkCommModal(contactId) {
  const c = getContact(contactId);
  if (!c) return;
  if (!db.communities.length) { showToast('尚無社區資料，請先於「3. 開發 → 經營」建立社區'); return; }
  const alreadyLinked = new Set(db.communities.filter((cm) => (cm.contactIds || []).includes(c.id)).map((cm) => cm.id));
  const commItems = db.communities
    .filter((cm) => !alreadyLinked.has(cm.id))
    .map((cm) => {
      const cRanges = getCommunityAddressRanges(cm);
      const addrText = cRanges.length > 1 ? `${cRanges[0]} (+${cRanges.length - 1})` : (cRanges[0] || '');
      return {
        id: cm.id,
        title: cm.title || cm.id,
        sub: `${cm.district || ''}${addrText ? ` · ${addrText}` : ''} · ${cm.status || '一般社區'}`,
        searchFields: [cm.title, cm.district, cm.addressRange, ...(Array.isArray(cm.addressRanges) ? cm.addressRanges : []), cm.status, cm.note, ...(cm.aliases || [])],
      };
    });

  openModal(`
    <form id="f-cl-comm" class="space-y-3">
      <div class="flex items-center justify-between gap-2">
        <h3 class="font-bold text-base truncate">🏢 為「${esc(c.name)}」關聯社區</h3>
        <button type="button" id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)] shrink-0">✕</button>
      </div>
      <div class="text-xs text-[var(--muted-foreground)]">將此人加入社區窗口（管理員／總幹事／主委／熟悉住戶），系統將雙向同步顯示於「3. 開發 → 經營」與本頁。</div>
      <div class="space-y-1">
        <span class="text-xs font-semibold text-[var(--foreground)] block">搜尋並選擇社區（支援多關鍵字）</span>
        <div id="clc-comm-picker"></div>
      </div>
      <button type="submit" class="w-full py-2.5 rounded-xl text-sm font-bold btn-primary">確認關聯社區</button>
    </form>
  `);
  document.getElementById('m-close').onclick = closeModal;
  const picker = mountSearchablePicker({
    containerId: 'clc-comm-picker',
    hiddenInputId: 'clc-mid',
    items: commItems,
    placeholder: '關鍵字  空白分隔...',
    emptyText: '找不到可關聯的社區（可能皆已關聯）',
  });
  document.getElementById('f-cl-comm').onsubmit = (e) => {
    e.preventDefault();
    const mid = picker.getValue();
    if (!mid) { showToast('請先點選一個社區'); return; }
    const cm = getComm(mid);
    if (!cm) return;
    if (!Array.isArray(cm.contactIds)) cm.contactIds = [];
    if (!cm.contactIds.includes(c.id)) {
      cm.contactIds.push(c.id);
      cm.updatedAt = nowIso();
    }
    closeModal();
    persist(`已將「${c.name}」關聯至社區「${cm.title}」`);
    render();
  };
}

function openNewDemandModal(preselectContactId = '') {
  if (!db.contacts.length) {
    showToast('尚無關係人，請先新增買方聯絡人');
    openNewContactModal();
    return;
  }
  openModal(`
    <form id="f-new-demand" class="space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <h3 class="font-bold text-base">＋ 新增購屋需求</h3>
        <button type="button" id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)] shrink-0">✕</button>
      </div>
      <div class="space-y-1">
        <span class="text-xs font-semibold text-[var(--foreground)] block">買方聯絡人（必填）</span>
        <div id="ndm-buyer-picker"></div>
      </div>
      <!-- 第一層：核心需求 -->
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
        <label class="text-xs space-y-0.5 block">
          <span>急迫性</span>
          <select id="ndm-urgency">${DEMAND_URGENCIES.map((u) => `<option value="${esc(u)}" ${u === '中' ? 'selected' : ''}>${esc(u)}</option>`).join('')}</select>
        </label>
        <label class="text-xs space-y-0.5 block">
          <span>預算上限（萬）</span>
          <input id="ndm-budget" type="number" step="any" value="2800" />
        </label>
        <label class="text-xs space-y-0.5 block col-span-2 sm:col-span-1">
          <span>車位需求</span>
          <select id="ndm-parking">${PARKING_PREFS.map((p) => `<option value="${esc(p)}" ${p === '不限' ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>
        </label>
        <label class="text-xs space-y-0.5 block col-span-2 sm:col-span-3">
          <span>目標行政區</span>
          <input id="ndm-districts" type="text" value="中山區" placeholder="空白或逗號分隔，例：中山區 松山區" />
        </label>
      </div>
      <div class="space-y-1">
        <span class="text-xs font-semibold text-[var(--foreground)] block">目標建築類型（可複選）</span>
        <div class="grid grid-cols-4 gap-1.5">
          ${BUILDING_TYPES.map((t) => `
            <label class="flex items-center justify-center gap-1 px-1.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[11px] sm:text-xs cursor-pointer select-none min-w-0">
              <input type="checkbox" name="ndm-type" value="${esc(t)}" class="accent-[var(--primary)] shrink-0" ${t === '電梯大樓' ? 'checked' : ''} />
              <span class="truncate">${esc(t)}</span>
            </label>
          `).join('')}
        </div>
      </div>
      <label class="text-xs space-y-0.5 block">
        <span>必備條件／需求備註（選填）</span>
        <input id="ndm-must" type="text" placeholder="例：近捷運、需電梯、三房兩衛" />
      </label>

      <!-- 第二層：進階配對條件（折疊選填） -->
      <details class="rounded-xl border border-[var(--border)] bg-[var(--background)] p-2.5 text-xs">
        <summary class="cursor-pointer font-bold text-[var(--primary)] select-none">⚙ 進階配對條件（選填：路段、屋齡、房數、權狀坪、排除樓層、自備款）</summary>
        <div class="mt-2.5 space-y-2.5">
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <label class="space-y-0.5 block col-span-2 sm:col-span-3">
              <span class="text-[var(--muted-foreground)]">路段／捷運／學區關鍵字</span>
              <input id="ndm-road-kw" type="text" placeholder="空白或逗號分隔，例：南京東路 松江南京 敦化國小" class="bg-[var(--card)]" />
            </label>
            <label class="space-y-0.5 block">
              <span class="text-[var(--muted-foreground)]">屋齡上限（年）</span>
              <input id="ndm-max-age" type="number" step="1" min="0" placeholder="留空不限" class="bg-[var(--card)]" />
            </label>
            <label class="space-y-0.5 block">
              <span class="text-[var(--muted-foreground)]">最少房數</span>
              <input id="ndm-rooms-min" type="number" step="1" min="0" placeholder="不限" class="bg-[var(--card)]" />
            </label>
            <label class="space-y-0.5 block">
              <span class="text-[var(--muted-foreground)]">最多房數</span>
              <input id="ndm-rooms-max" type="number" step="1" min="0" placeholder="不限" class="bg-[var(--card)]" />
            </label>
            <label class="space-y-0.5 block">
              <span class="text-[var(--muted-foreground)]">權狀坪數（最小）</span>
              <input id="ndm-size-min" type="number" step="0.5" min="0" placeholder="不限" class="bg-[var(--card)]" />
            </label>
            <label class="space-y-0.5 block">
              <span class="text-[var(--muted-foreground)]">權狀坪數（最大）</span>
              <input id="ndm-size-max" type="number" step="0.5" min="0" placeholder="不限" class="bg-[var(--card)]" />
            </label>
            <label class="space-y-0.5 block">
              <span class="text-[var(--muted-foreground)]">自備款（萬）</span>
              <input id="ndm-down-pay" type="number" step="10" min="0" placeholder="選填" class="bg-[var(--card)]" />
            </label>
          </div>
          <div class="space-y-1">
            <span class="text-[var(--muted-foreground)] font-semibold block">排除樓層／條件（可複選）</span>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              ${FLOOR_AVOID_OPTIONS.map((opt) => `
                <label class="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] cursor-pointer select-none">
                  <input type="checkbox" name="ndm-floor-avoid" value="${esc(opt)}" class="accent-[var(--primary)] shrink-0" />
                  <span class="truncate">${esc(opt)}</span>
                </label>
              `).join('')}
            </div>
          </div>
        </div>
      </details>

      <label class="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs cursor-pointer select-none">
        <input id="ndm-external" type="checkbox" class="accent-[var(--primary)] shrink-0" />
        <span class="font-medium text-[var(--foreground)]">非本人自客（同業／中人介紹客需）</span>
      </label>
      <button type="submit" class="w-full py-2.5 rounded-xl text-sm font-bold btn-primary">確認建立需求</button>
    </form>
  `);
  document.getElementById('m-close').onclick = closeModal;
  const buyerPicker = mountSearchablePicker({
    containerId: 'ndm-buyer-picker',
    hiddenInputId: 'ndm-buyer-id',
    items: buildContactPickerItems(),
    initialId: preselectContactId || '',
    placeholder: '搜尋買方姓名、電話、LINE（空白分隔）...',
    emptyText: '目前沒有標記「買方」的人脈',
    filterRoles: ['買方'],
    filterRoleLabel: '預設篩選：買方',
  });
  document.getElementById('f-new-demand').onsubmit = (e) => {
    e.preventDefault();
    const buyerId = buyerPicker.getValue();
    if (!buyerId) { showToast('請先搜尋並選取一位買方聯絡人'); return; }
    const dists = document.getElementById('ndm-districts').value
      .split(/[\s,，、/／]+/)
      .map((x) => x.trim())
      .filter(Boolean);
    const prefTypes = [...document.querySelectorAll('input[name="ndm-type"]:checked')].map((el) => el.value);
    const floorAvoid = [...document.querySelectorAll('input[name="ndm-floor-avoid"]:checked')].map((el) => el.value);
    const budgetMax = Number(document.getElementById('ndm-budget').value) || 0;
    const isExternalBuyer = Boolean(document.getElementById('ndm-external')?.checked);
    const urgency = document.getElementById('ndm-urgency')?.value || '中';
    const id = genId('D');
    const demandCode = typeof allocateDemandCode === 'function' ? allocateDemandCode(buyerId) : '';
    db.buyerDemands.unshift({
      id,
      code: demandCode,
      buyerContactId: buyerId,
      isExternalBuyer,
      source: isExternalBuyer ? '配案' : '個人',
      urgency,
      partnerContactId: '',
      prefDistricts: dists.length ? dists : ['中山區'],
      prefTypes: prefTypes.length ? prefTypes : ['電梯大樓'],
      budgetMax,
      budgetFlexPct: 10,
      minPingMain: 0,
      layout: '2~3房',
      parkingPref: document.getElementById('ndm-parking').value || '不限',
      purpose: '首購',
      mustHave: document.getElementById('ndm-must').value.trim(),
      dealBreaker: '',
      roadKeywords: document.getElementById('ndm-road-kw').value.trim(),
      maxAge: toNullableNumber(document.getElementById('ndm-max-age').value),
      roomsMin: toNullableNumber(document.getElementById('ndm-rooms-min').value),
      roomsMax: toNullableNumber(document.getElementById('ndm-rooms-max').value),
      sizeMin: toNullableNumber(document.getElementById('ndm-size-min').value),
      sizeMax: toNullableNumber(document.getElementById('ndm-size-max').value),
      floorAvoid,
      downPayment: toNullableNumber(document.getElementById('ndm-down-pay').value),
      status: urgency === '高' ? '急尋積極' : '正常看屋',
      closedListingId: '',
      closedReason: '',
      createdAt: nowIso(),
      updatedAt: nowIso(),
      archivedAt: null,
    });
    if (!(ui.tab === 'sales' && ui.salesSub === 'demand')) {
      ui.tab = 'rel';
      ui.selectedContactId = buyerId;
      ui.mobileDetailOpen = true;
    }
    ui.selectedDemandId = id;
    closeModal();
    persist(`已為「${getContact(buyerId)?.name || '買方'}」建立購屋需求${demandCode ? `（${demandCode}）` : ''}`);
    render();
  };
}

function openEditDemandModal(demandId) {
  const d = getDemand(demandId);
  if (!d) return;
  const buyer = getContact(d.buyerContactId);
  const curTypes = new Set(Array.isArray(d.prefTypes) ? d.prefTypes : []);
  const curAvoid = new Set(Array.isArray(d.floorAvoid) ? d.floorAvoid : []);
  const isExt = isExternalBuyerDemand(d);
  const hasAdv = Boolean(
    d.roadKeywords
    || toNullableNumber(d.maxAge) !== null
    || toNullableNumber(d.roomsMin) !== null
    || toNullableNumber(d.roomsMax) !== null
    || toNullableNumber(d.sizeMin) !== null
    || toNullableNumber(d.sizeMax) !== null
    || toNullableNumber(d.downPayment) !== null
    || curAvoid.size > 0
  );
  openModal(`
    <form id="f-edit-demand" class="space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <div class="min-w-0 flex items-center gap-1.5">
          ${d.code ? `<span class="px-1.5 py-0.5 rounded font-mono text-xs font-bold tint-primary shrink-0">${esc(d.code)}</span>` : ''}
          <h3 class="font-bold text-base truncate">📋 ${esc(buyer?.name || '買方')} 的購屋需求單</h3>
        </div>
        <button type="button" id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)] shrink-0">✕</button>
      </div>
      <div class="flex flex-wrap gap-1.5">
        ${buyer ? `<button type="button" id="edm-go-contact" class="px-2.5 py-1 rounded-lg text-xs font-semibold border border-[var(--border)] hover:border-[var(--primary)]">前往買方人脈頁 →</button>` : ''}
        <button type="button" id="edm-quick-log" class="px-2.5 py-1 rounded-lg text-xs font-bold tint-primary">＋ 記互動</button>
        <button type="button" id="edm-del" class="px-2.5 py-1 text-xs font-semibold btn-danger-outline ml-auto">刪除需求</button>
      </div>
      <!-- 第一層：核心需求 -->
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
        <label class="text-xs space-y-0.5 block"><span>需求狀態</span><select id="edm-status">${DEMAND_STATUSES.map((s) => `<option value="${esc(s)}" ${d.status === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
        <label class="text-xs space-y-0.5 block"><span>急迫性</span><select id="edm-urgency">${DEMAND_URGENCIES.map((u) => `<option value="${esc(u)}" ${(d.urgency || '中') === u ? 'selected' : ''}>${esc(u)}</option>`).join('')}</select></label>
        <label class="text-xs space-y-0.5 block"><span>車位需求</span><select id="edm-parking">${PARKING_PREFS.map((s) => `<option value="${esc(s)}" ${d.parkingPref === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
        <label class="text-xs space-y-0.5 block"><span>預算上限（萬）</span><input id="edm-budget" type="number" step="any" value="${d.budgetMax || 0}" /></label>
        <label class="text-xs space-y-0.5 block"><span>預算彈性 %</span><input id="edm-flex" type="number" value="${d.budgetFlexPct ?? 10}" /></label>
        <label class="text-xs space-y-0.5 block"><span>最低實坪（坪）</span><input id="edm-ping" type="number" step="any" value="${d.minPingMain || 0}" /></label>
        <label class="text-xs space-y-0.5 block"><span>購屋目的</span><select id="edm-purpose">${PURPOSES.map((s) => `<option value="${esc(s)}" ${d.purpose === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
        <label class="text-xs space-y-0.5 block"><span>格局</span><input id="edm-layout" type="text" value="${esc(d.layout || '')}" /></label>
        <label class="text-xs space-y-0.5 block col-span-2 sm:col-span-1"><span>目標行政區</span><input id="edm-districts" type="text" value="${esc((d.prefDistricts || []).join(' '))}" placeholder="空白或逗號分隔" /></label>
      </div>
      <div class="space-y-1">
        <span class="text-xs font-semibold text-[var(--foreground)] block">目標建築類型（可複選）</span>
        <div class="grid grid-cols-4 gap-1.5">
          ${BUILDING_TYPES.map((t) => `
            <label class="flex items-center justify-center gap-1 px-1.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[11px] sm:text-xs cursor-pointer select-none min-w-0">
              <input type="checkbox" name="edm-type" value="${esc(t)}" class="accent-[var(--primary)] shrink-0" ${curTypes.has(t) ? 'checked' : ''} />
              <span class="truncate">${esc(t)}</span>
            </label>
          `).join('')}
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <label class="text-xs space-y-0.5 block"><span>必備條件／需求備註</span><input id="edm-must" type="text" value="${esc(d.mustHave || '')}" placeholder="例：近捷運、需電梯、三房兩衛" /></label>
        <label class="text-xs space-y-0.5 block"><span>明確抗性</span><input id="edm-deal" type="text" value="${esc(d.dealBreaker || '')}" placeholder="例：不看低樓層、不要無電梯" /></label>
      </div>

      <!-- 第二層：進階配對條件（折疊選填） -->
      <details class="rounded-xl border border-[var(--border)] bg-[var(--background)] p-2.5 text-xs" ${hasAdv ? 'open' : ''}>
        <summary class="cursor-pointer font-bold text-[var(--primary)] select-none">⚙ 進階配對條件（選填：路段、屋齡、房數、權狀坪、排除樓層、自備款）</summary>
        <div class="mt-2.5 space-y-2.5">
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <label class="space-y-0.5 block col-span-2 sm:col-span-3">
              <span class="text-[var(--muted-foreground)]">路段／捷運／學區關鍵字</span>
              <input id="edm-road-kw" type="text" value="${esc(d.roadKeywords || '')}" placeholder="空白或逗號分隔，例：南京東路 松江南京 敦化國小" class="bg-[var(--card)]" />
            </label>
            <label class="space-y-0.5 block">
              <span class="text-[var(--muted-foreground)]">屋齡上限（年）</span>
              <input id="edm-max-age" type="number" step="1" min="0" value="${d.maxAge ?? ''}" placeholder="留空不限" class="bg-[var(--card)]" />
            </label>
            <label class="space-y-0.5 block">
              <span class="text-[var(--muted-foreground)]">最少房數</span>
              <input id="edm-rooms-min" type="number" step="1" min="0" value="${d.roomsMin ?? ''}" placeholder="不限" class="bg-[var(--card)]" />
            </label>
            <label class="space-y-0.5 block">
              <span class="text-[var(--muted-foreground)]">最多房數</span>
              <input id="edm-rooms-max" type="number" step="1" min="0" value="${d.roomsMax ?? ''}" placeholder="不限" class="bg-[var(--card)]" />
            </label>
            <label class="space-y-0.5 block">
              <span class="text-[var(--muted-foreground)]">權狀坪數（最小）</span>
              <input id="edm-size-min" type="number" step="0.5" min="0" value="${d.sizeMin ?? ''}" placeholder="不限" class="bg-[var(--card)]" />
            </label>
            <label class="space-y-0.5 block">
              <span class="text-[var(--muted-foreground)]">權狀坪數（最大）</span>
              <input id="edm-size-max" type="number" step="0.5" min="0" value="${d.sizeMax ?? ''}" placeholder="不限" class="bg-[var(--card)]" />
            </label>
            <label class="space-y-0.5 block">
              <span class="text-[var(--muted-foreground)]">自備款（萬）</span>
              <input id="edm-down-pay" type="number" step="10" min="0" value="${d.downPayment ?? ''}" placeholder="選填" class="bg-[var(--card)]" />
            </label>
          </div>
          <div class="space-y-1">
            <span class="text-[var(--muted-foreground)] font-semibold block">排除樓層／條件（可複選）</span>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              ${FLOOR_AVOID_OPTIONS.map((opt) => `
                <label class="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] cursor-pointer select-none">
                  <input type="checkbox" name="edm-floor-avoid" value="${esc(opt)}" class="accent-[var(--primary)] shrink-0" ${curAvoid.has(opt) ? 'checked' : ''} />
                  <span class="truncate">${esc(opt)}</span>
                </label>
              `).join('')}
            </div>
          </div>
        </div>
      </details>

      <label class="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs cursor-pointer select-none">
        <input id="edm-external" type="checkbox" class="accent-[var(--primary)] shrink-0" ${isExt ? 'checked' : ''} />
        <span class="font-medium text-[var(--foreground)]">非本人自客（同業／中人介紹客需）</span>
      </label>
      <button type="submit" class="w-full py-2.5 rounded-xl text-sm font-bold btn-primary">儲存購屋需求</button>
    </form>
  `);
  document.getElementById('m-close').onclick = closeModal;
  const goBtn = document.getElementById('edm-go-contact');
  if (goBtn) goBtn.onclick = () => {
    ui.tab = 'rel';
    ui.selectedContactId = d.buyerContactId;
    ui.mobileDetailOpen = true;
    closeModal();
    render();
  };
  document.getElementById('edm-quick-log').onclick = () => openQuickLogModal('demand', d.id);
  document.getElementById('edm-del').onclick = () => openDeleteEntityModal('demand', d.id);
  document.getElementById('f-edit-demand').onsubmit = (e) => {
    e.preventDefault();
    const dists = document.getElementById('edm-districts').value
      .split(/[\s,，、/／]+/)
      .map((x) => x.trim())
      .filter(Boolean);
    const prefTypes = [...document.querySelectorAll('input[name="edm-type"]:checked')].map((el) => el.value);
    const floorAvoid = [...document.querySelectorAll('input[name="edm-floor-avoid"]:checked')].map((el) => el.value);
    const isExternalBuyer = Boolean(document.getElementById('edm-external')?.checked);
    d.status = document.getElementById('edm-status').value;
    d.urgency = document.getElementById('edm-urgency').value || '中';
    d.isExternalBuyer = isExternalBuyer;
    d.source = isExternalBuyer ? '配案' : '個人';
    d.parkingPref = document.getElementById('edm-parking').value;
    d.budgetMax = Number(document.getElementById('edm-budget').value) || 0;
    d.budgetFlexPct = Number(document.getElementById('edm-flex').value) || 0;
    d.minPingMain = Number(document.getElementById('edm-ping').value) || 0;
    d.layout = document.getElementById('edm-layout').value.trim();
    d.purpose = document.getElementById('edm-purpose').value;
    d.prefDistricts = dists.length ? dists : ['中山區'];
    d.prefTypes = prefTypes.length ? prefTypes : ['電梯大樓'];
    d.mustHave = document.getElementById('edm-must').value.trim();
    d.dealBreaker = document.getElementById('edm-deal').value.trim();
    d.roadKeywords = document.getElementById('edm-road-kw').value.trim();
    d.maxAge = toNullableNumber(document.getElementById('edm-max-age').value);
    d.roomsMin = toNullableNumber(document.getElementById('edm-rooms-min').value);
    d.roomsMax = toNullableNumber(document.getElementById('edm-rooms-max').value);
    d.sizeMin = toNullableNumber(document.getElementById('edm-size-min').value);
    d.sizeMax = toNullableNumber(document.getElementById('edm-size-max').value);
    d.floorAvoid = floorAvoid;
    d.downPayment = toNullableNumber(document.getElementById('edm-down-pay').value);
    d.updatedAt = nowIso();
    closeModal();
    persist(`已更新「${buyer?.name || '買方'}」的購屋需求單`);
    render();
  };
}

function openNewListingModal(preselectHouseId = '') {
  let pickedHouseId = preselectHouseId || '';
  let dupConfirmed = false;

  openModal(`
    <div class="space-y-3">
      <div class="flex items-center justify-between gap-2">
        <h3 class="font-bold text-base">＋ 新增庫存房源</h3>
        <button type="button" id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)] shrink-0">✕</button>
      </div>

      <!-- Merged entry switcher: 新增 vs 匯入 -->
      <div class="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs">
        <button type="button" id="nl-tab-new" class="py-1.5 px-2 rounded-lg font-bold bg-[var(--primary)] text-[var(--primary-foreground)]">✨ 新增（單筆建檔）</button>
        <button type="button" id="nl-tab-import" class="py-1.5 px-2 rounded-lg font-bold text-[var(--muted-foreground)] hover:text-[var(--primary)]">⚡ 匯入（文字／Excel）</button>
      </div>

      <form id="f-new-listing" class="space-y-3">
        <div class="space-y-1">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-[var(--foreground)]">選擇房屋主檔（必填）</span>
            <button type="button" id="nl-create-house" class="text-xs font-semibold text-[var(--primary)] hover:underline">＋ 尚未建檔？先建新房屋</button>
          </div>
          <div id="nl-house-picker"></div>
        </div>

        <div id="nl-dup-warn" class="hidden p-3 rounded-xl tint-warning border border-warning-soft text-xs space-y-2"></div>

        <div class="grid grid-cols-2 gap-2.5">
          <label class="text-xs space-y-1 block"><span>案件來源</span><select id="nl-src">${LISTING_SOURCES.map((s) => `<option value="${esc(s)}" ${s === '個人' ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
          <label class="text-xs space-y-1 block"><span>委託類型</span><select id="nl-ctype">${CONTRACT_TYPES.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}</select></label>
          <label class="text-xs space-y-1 block"><span>開價（萬・必填）</span><input id="nl-ask" type="number" step="any" placeholder="例：2880" required /></label>
          <label class="text-xs space-y-1 block"><span>委託到期日</span><input id="nl-end" type="date" value="${addDays(todayStr(), 90)}" /></label>
          <label class="text-xs space-y-1 block col-span-2"><span>案件編號（選填）</span><input id="nl-ref" type="text" placeholder="例：R295108" /></label>
        </div>

        <label class="text-xs space-y-1 block">
          <span>看屋規則／承辦備註（選填）</span>
          <textarea id="nl-rule" rows="2" placeholder="例：鑰匙在店、提前2小時約看..."></textarea>
        </label>

        <button type="submit" id="nl-submit" class="w-full py-2.5 rounded-xl text-sm font-bold btn-primary">確認建立庫存房源</button>
      </form>
    </div>
  `);

  document.getElementById('m-close').onclick = closeModal;
  document.getElementById('nl-tab-import').onclick = () => openQuickImportModal('listing');
  document.getElementById('nl-create-house').onclick = () => openNewHouseModal({ returnToNewListing: true });

  const updateDupWarning = (hid) => {
    pickedHouseId = hid || '';
    dupConfirmed = false;
    const box = document.getElementById('nl-dup-warn');
    if (!pickedHouseId) {
      box.classList.add('hidden');
      box.innerHTML = '';
      return;
    }
    const sameHouseListings = db.listings.filter((l) => l.houseId === pickedHouseId);
    if (sameHouseListings.length > 0) {
      box.classList.remove('hidden');
      box.innerHTML = `
        <div class="font-bold text-[var(--warning)]">⚠ 偵測到重複庫存警示：此房屋目前已有 ${sameHouseListings.length} 筆庫存紀錄！</div>
        <div class="space-y-1">
          ${sameHouseListings.map((l) => `<div>・<b>${esc(l.source)}案</b>｜${esc(l.status)}｜${esc(l.contractType)}｜開價 <b>${l.priceAsk} 萬</b>${l.externalRef ? `（${esc(l.externalRef)}）` : ''}</div>`).join('')}
        </div>
        <label class="inline-flex items-center gap-2 font-bold text-[var(--foreground)] cursor-pointer select-none pt-1">
          <input id="nl-dup-confirm" type="checkbox" class="accent-[var(--warning)]" />
          <span>我已知曉重複，仍要為此房屋建立新一筆庫存（例如重新委託／不同來源）</span>
        </label>
      `;
      const cb = document.getElementById('nl-dup-confirm');
      if (cb) cb.onchange = () => { dupConfirmed = cb.checked; };
    } else {
      box.classList.add('hidden');
      box.innerHTML = '';
    }
  };

  const housePicker = mountSearchablePicker({
    containerId: 'nl-house-picker',
    hiddenInputId: 'nl-hid',
    items: buildHousePickerItems(),
    initialId: preselectHouseId || '',
    placeholder: '關鍵字  空白分隔...',
    emptyText: '尚無房屋主檔，請先點右上「先建新房屋」或切換上方「⚡ 匯入」',
    onChange: updateDupWarning,
  });
  if (preselectHouseId) updateDupWarning(preselectHouseId);

  document.getElementById('f-new-listing').onsubmit = (e) => {
    e.preventDefault();
    const hId = housePicker.getValue() || pickedHouseId;
    if (!hId) { showToast('請先搜尋並選取一筆房屋主檔'); return; }
    const existingSame = db.listings.filter((l) => l.houseId === hId);
    const dupCb = document.getElementById('nl-dup-confirm');
    if (existingSame.length > 0 && !(dupConfirmed || dupCb?.checked)) {
      showToast('此房屋已有庫存紀錄，請先勾選上方重複確認方塊再送出');
      return;
    }
    const ask = Number(document.getElementById('nl-ask').value) || 0;
    const src = document.getElementById('nl-src').value || '個人';
    const id = genId('L');
    const now = nowIso();
    db.listings.unshift({
      id,
      houseId: hId,
      source: src,
      sourceRefId: '',
      sourceDevCaseId: '',
      contractType: document.getElementById('nl-ctype').value || '一般',
      contractStart: todayStr(),
      contractEnd: document.getElementById('nl-end').value || addDays(todayStr(), 90),
      priceAskOriginal: ask,
      priceAsk: ask,
      priceBottom: 0,
      priceBottomSource: src === '個人' ? '屋主委託書' : '同事告知',
      priceBottomConfidence: '待查證',
      priceLocked: false,
      status: '銷售中',
      viewingRule: document.getElementById('nl-rule').value.trim(),
      internalNote: '',
      externalRef: document.getElementById('nl-ref').value.trim(),
      closedDate: '',
      closedPrice: 0,
      closedNote: '',
      createdAt: now,
      updatedAt: now,
      archivedAt: null,
    });
    ui.tab = 'sales';
    ui.salesSub = 'listing';
    ui.selectedListingId = id;
    ui.mobileDetailOpen = true;
    closeModal();
    persist(`已新增庫存「${getHouseDisplayTitle(getHouse(hId))}」`);
    render();
  };
}

function openNewDevModal() {
  let mode = 'new'; // 'new' | 'existing'
  let includeActiveListings = false;
  let draftUrlsNew = [''];
  let draftUrlsExist = [''];
  const activeListingHouseIds = new Set(
    db.listings.filter((l) => ['銷售中', '收斡議價中'].includes(l.status)).map((l) => l.houseId)
  );

  const renderModalContent = () => {
    openModal(`
      <div class="space-y-3">
        <div class="flex items-center justify-between gap-2">
          <h3 class="font-bold text-base">＋ 建立新開發物件</h3>
          <button type="button" id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)] shrink-0">✕</button>
        </div>
        <div class="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs">
          <button type="button" id="ndv-tab-new" class="py-1.5 px-2 rounded-lg font-bold ${mode === 'new' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}">✨ 新建開發物件</button>
          <button type="button" id="ndv-tab-exist" class="py-1.5 px-2 rounded-lg font-bold ${mode === 'existing' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}">🔗 從既有房屋主檔</button>
        </div>

        ${mode === 'new' ? `
          <form id="f-new-dev-fresh" class="space-y-3">
            <div class="text-xs text-[var(--muted-foreground)]">
              以<b>門牌地址</b>為主快速留存線索，系統將同步建立一筆新的<b>房屋主檔</b>與<b>開發追蹤單</b>。
            </div>
            <div class="grid grid-cols-2 gap-2.5">
              <label class="text-xs space-y-1 block"><span>縣市</span><input id="ndv-city" type="text" value="台北市" required /></label>
              <label class="text-xs space-y-1 block"><span>行政區</span><input id="ndv-dist" type="text" value="中山區" required /></label>
              <label class="text-xs space-y-1 block col-span-2"><span>門牌地址（含樓層／戶別・必填）</span><input id="ndv-addr" type="text" placeholder="例：建國北路二段107號" required /></label>
              <label class="text-xs space-y-1 block col-span-2"><span>物件案名／標題（選填）</span><input id="ndv-title" type="text" placeholder="留空則自動以地址顯示，簽回上架前再命名" /></label>
              <label class="text-xs space-y-1 block col-span-2"><span>所屬社區名稱（選填・需與地址相似度 ≥70% 才會建議歸類）</span><input id="ndv-comm-name" type="text" placeholder="例：興安華城（空白不自動歸入其他社區）" /></label>
              <label class="text-xs space-y-1 block col-span-2"><span>屋主姓名／稱呼（選填・謄本或鄰居線索）</span><input id="ndv-owner-name" type="text" placeholder="例：陳大明／王太太" /></label>
              <label class="text-xs space-y-1 block col-span-2"><span>房東戶籍地／通訊地址（選填・寄開發信自動帶入）</span><input id="ndv-owner-mail" type="text" placeholder="例：台北市中正區南海路2巷..." /></label>
              <div class="col-span-2 space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-semibold text-[var(--foreground)]">🔗 同業／競品網址（選填・支援多組）</span>
                  <button type="button" id="ndv-add-url" class="px-2.5 py-1 rounded-lg text-xs font-bold tint-primary shrink-0 whitespace-nowrap">＋ 新增網址</button>
                </div>
                <div id="ndv-urls-wrap" class="space-y-1.5"></div>
              </div>
              <label class="text-xs space-y-1 block col-span-2"><span>建號（防重鍵，選填）</span><input id="ndv-reg" type="text" placeholder="例：04383-000" /></label>
              <label class="text-xs space-y-1 block"><span>建築類型</span><select id="ndv-btype">${BUILDING_TYPES.map((t) => `<option>${t}</option>`).join('')}</select></label>
              <label class="text-xs space-y-1 block"><span>車位</span><select id="ndv-park">${PARKING_TYPES.map((t) => `<option>${t}</option>`).join('')}</select></label>
              <label class="text-xs space-y-1 block"><span>開發來源</span><select id="ndv-src">${DEV_SOURCES.map((s) => `<option>${s}</option>`).join('')}</select></label>
              <label class="text-xs space-y-1 block"><span>初始開發狀態</span><select id="ndv-st">${DEV_STATUSES.map((s) => `<option value="${esc(s)}" ${s === 'C・初接觸' ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
            </div>
            <div id="ndv-dup-warn" class="hidden p-2.5 rounded-lg tint-warning text-xs space-y-1"></div>
            <div id="ndv-comm-suggest" class="hidden p-2.5 rounded-lg tint-success border border-primary-soft text-xs space-y-1"></div>
            <label class="text-xs space-y-1 block">
              <span>陌生開發／屋主與鄰居線索（選填・不強制建人脈）</span>
              <textarea id="ndv-clue" rows="2" placeholder="例：謄本姓林、鄰居說屋主已搬去永和、疑似空屋／繼承取得逾6年..."></textarea>
            </label>
            <label class="text-xs space-y-1 block">
              <span>初步開發筆記（選填）</span>
              <textarea id="ndv-note" rows="2" placeholder="例：對照同巷競品開價、預計本週寄第一輪開發信..."></textarea>
            </label>
            <details class="rounded-xl border border-[var(--border)] bg-[var(--background)] p-2.5 text-xs">
              <summary class="cursor-pointer font-semibold text-[var(--muted-foreground)] select-none">👤 關聯既有屋主／聯絡人（次要選填・陌生開發可留空）</summary>
              <div class="mt-2 space-y-1">
                <div class="text-[11px] text-[var(--muted-foreground)]">陌生開發可留空，先填上方文字線索即可；若已認識屋主可於此搜尋關聯。</div>
                <div id="ndv-owner-picker"></div>
              </div>
            </details>
            <button type="submit" class="w-full py-2.5 rounded-xl text-sm font-bold btn-primary">確認建立房屋主檔＋開發單</button>
          </form>
        ` : `
          <form id="f-new-dev-exist" class="space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span class="text-[var(--muted-foreground)]">預設排除目前已在售庫存的房屋，避免重複開單。</span>
              <label class="inline-flex items-center gap-1.5 cursor-pointer select-none text-[var(--primary)] font-semibold shrink-0">
                <input id="ndv-inc-active" type="checkbox" class="accent-[var(--primary)]" ${includeActiveListings ? 'checked' : ''} />
                <span>含在售庫存房屋</span>
              </label>
            </div>
            <div class="space-y-1">
              <span class="text-xs font-semibold text-[var(--foreground)] block">搜尋既有房屋主檔（必填）</span>
              <div id="ndv-house-picker"></div>
            </div>
            <div class="grid grid-cols-2 gap-2.5">
              <label class="text-xs space-y-1 block col-span-2"><span>屋主姓名／稱呼（選填）</span><input id="ndve-owner-name" type="text" placeholder="例：陳大明／王太太" /></label>
              <label class="text-xs space-y-1 block"><span>開發來源</span><select id="ndve-src">${DEV_SOURCES.map((s) => `<option>${s}</option>`).join('')}</select></label>
              <label class="text-xs space-y-1 block"><span>初始開發狀態</span><select id="ndve-st">${DEV_STATUSES.map((s) => `<option value="${esc(s)}" ${s === 'C・初接觸' ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
              <div class="col-span-2 space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-semibold text-[var(--foreground)]">🔗 同業／競品網址（選填・支援多組）</span>
                  <button type="button" id="ndve-add-url" class="px-2.5 py-1 rounded-lg text-xs font-bold tint-primary shrink-0 whitespace-nowrap">＋ 新增網址</button>
                </div>
                <div id="ndve-urls-wrap" class="space-y-1.5"></div>
              </div>
            </div>
            <label class="text-xs space-y-1 block">
              <span>開發切入點與備註（選填）</span>
              <textarea id="ndve-note" rows="2" placeholder="例：重啟追蹤原因、屋主近況..."></textarea>
            </label>
            <button type="submit" class="w-full py-2.5 rounded-xl text-sm font-bold btn-primary">確認建立開發追蹤單</button>
          </form>
        `}
      </div>
    `);

    document.getElementById('m-close').onclick = closeModal;
    document.getElementById('ndv-tab-new').onclick = () => { if (mode !== 'new') { mode = 'new'; renderModalContent(); } };
    document.getElementById('ndv-tab-exist').onclick = () => { if (mode !== 'existing') { mode = 'existing'; renderModalContent(); } };

    const mountUrlList = (wrapId, addBtnId, arr) => {
      const wrap = document.getElementById(wrapId);
      const renderUrls = () => {
        if (!wrap) return;
        wrap.innerHTML = arr.map((u, i) => `
          <div class="flex items-center gap-1.5">
            <input type="url" data-draft-url-idx="${i}" value="${esc(u)}" placeholder="例：https://sale.591.com.tw/..." class="flex-1 min-w-0" />
            ${arr.length > 1 ? `<button type="button" data-draft-url-rm="${i}" class="px-2 py-1.5 text-xs btn-danger-outline shrink-0" title="移除此網址">✕</button>` : ''}
          </div>
        `).join('');
        wrap.querySelectorAll('[data-draft-url-idx]').forEach((inp) => {
          inp.oninput = () => { arr[Number(inp.dataset.draftUrlIdx)] = inp.value; };
        });
        wrap.querySelectorAll('[data-draft-url-rm]').forEach((btn) => {
          btn.onclick = () => { arr.splice(Number(btn.dataset.draftUrlRm), 1); renderUrls(); };
        });
      };
      renderUrls();
      const addBtn = document.getElementById(addBtnId);
      if (addBtn) addBtn.onclick = () => { arr.push(''); renderUrls(); };
    };

    if (mode === 'new') {
      mountUrlList('ndv-urls-wrap', 'ndv-add-url', draftUrlsNew);
      let suggestedCommId = '';
      const checkDup = () => {
        const city = document.getElementById('ndv-city').value;
        const dist = document.getElementById('ndv-dist').value;
        const addr = document.getElementById('ndv-addr').value;
        const commName = document.getElementById('ndv-comm-name').value;
        const hits = findDuplicateHouses(
          document.getElementById('ndv-reg').value,
          city,
          dist,
          addr
        );
        const box = document.getElementById('ndv-dup-warn');
        if (hits.length) {
          box.classList.remove('hidden');
          box.innerHTML = `<div class="font-bold">⚠ 偵測到疑似重複房屋（可改切換上方「從既有房屋主檔」建立）：</div>` + hits.map((x) => `<div>• ${esc(getHouseAssetTag(x.house).full)}｜${esc(getHouseDisplayTitle(x.house))} — ${x.reason}</div>`).join('');
        } else box.classList.add('hidden');

        const cBox = document.getElementById('ndv-comm-suggest');
        const cHit = matchCommunityByNameAndAddress(commName, city, dist, addr);
        if (cHit?.community) {
          suggestedCommId = cHit.community.id;
          cBox.classList.remove('hidden');
          cBox.innerHTML = `
            <label class="inline-flex items-center gap-2 cursor-pointer select-none font-semibold text-[var(--primary)]">
              <input id="ndv-bind-comm" type="checkbox" checked class="accent-[var(--primary)]" />
              <span>🏢 偵測到所屬社區「${esc(cHit.community.title)}」（社區同名＋地址相似度 ${Math.round(cHit.similarity * 100)}%）— 自動歸類</span>
            </label>
          `;
        } else {
          suggestedCommId = '';
          cBox.classList.add('hidden');
        }
      };
      ['ndv-comm-name', 'ndv-reg', 'ndv-city', 'ndv-dist', 'ndv-addr'].forEach((id) => { document.getElementById(id).oninput = checkDup; });

      const ownerPicker = mountSearchablePicker({
        containerId: 'ndv-owner-picker',
        hiddenInputId: 'ndv-owner-id',
        items: buildContactPickerItems(),
        placeholder: '搜尋屋主或聯絡人姓名、電話、LINE（選填）...',
        emptyText: '查無符合人脈',
      });

      document.getElementById('f-new-dev-fresh').onsubmit = (e) => {
        e.preventDefault();
        const city = document.getElementById('ndv-city').value.trim() || '台北市';
        const dist = document.getElementById('ndv-dist').value.trim() || '中山區';
        const addr = document.getElementById('ndv-addr').value.trim();
        if (!addr) { showToast('請先填寫門牌地址（含樓層／戶別）'); return; }
        const rawTitle = document.getElementById('ndv-title').value.trim();
        const rawCommName = document.getElementById('ndv-comm-name').value.trim();
        const title = rawTitle || `${dist} ${addr}`.trim();
        const ownerName = document.getElementById('ndv-owner-name').value.trim();
        const ownerMail = document.getElementById('ndv-owner-mail').value.trim();
        const compUrls = draftUrlsNew.map((u) => String(u || '').trim()).filter(Boolean);
        const clue = document.getElementById('ndv-clue').value.trim();
        const devNote = document.getElementById('ndv-note').value.trim();
        const ownerCid = ownerPicker.getValue();
        const bindChk = document.getElementById('ndv-bind-comm');
        let finalCommId = '';
        if (suggestedCommId && bindChk && bindChk.checked) {
          finalCommId = suggestedCommId;
        } else if (!bindChk && rawCommName) {
          const autoHit = matchCommunityByNameAndAddress(rawCommName, city, dist, addr);
          if (autoHit?.community) finalCommId = autoHit.community.id;
        }
        const hId = genId('H');
        const now = nowIso();
        db.houses.unshift({
          id: hId,
          buildingRegNo: document.getElementById('ndv-reg').value.trim(),
          landRegNo: '',
          city,
          district: dist,
          addressRaw: addr,
          addressKey: normalizeAddressKey(city, dist, addr),
          communityId: finalCommId,
          title,
          buildingType: document.getElementById('ndv-btype').value,
          pingMain: 0,
          pingSub: 0,
          pingTotal: 0,
          pingLand: 0,
          parkingType: document.getElementById('ndv-park').value,
          parkingNote: '',
          builtDate: '',
          zoning: '',
          owners: ownerCid ? [{ contactId: ownerCid, shareRatio: '1/1', isPrimary: true, contactStatus: '尚未聯繫', note: '' }] : [],
          relatedContacts: [],
          ownerMailAddress: ownerMail,
          acquiredNote: clue,
          transcriptDate: '',
          archiveRef: '',
          createdAt: now,
          updatedAt: now,
          archivedAt: null,
        });
        const devId = genId('DV');
        db.devCases.unshift({
          id: devId,
          houseId: hId,
          ownerName,
          devSource: document.getElementById('ndv-src').value,
          status: document.getElementById('ndv-st').value,
          ownerMotivation: '未接觸',
          estPriceAsk: 0,
          competitorRef: '',
          competitorPrice: 0,
          competitorUrl: compUrls[0] || '',
          competitorUrls: compUrls,
          promotedListingId: '',
          closedReason: '',
          note: devNote,
          createdAt: now,
          updatedAt: now,
          archivedAt: null,
        });
        ui.tab = 'dev';
        ui.devSub = 'devCase';
        ui.selectedDevId = devId;
        ui.selectedHouseId = hId;
        ui.mobileDetailOpen = true;
        closeModal();
        persist(`已新建開發物件「${title}」（同步建立房屋主檔＋開發單）`);
        render();
      };
    } else {
      mountUrlList('ndve-urls-wrap', 'ndve-add-url', draftUrlsExist);
      const excludeIds = includeActiveListings ? [] : [...activeListingHouseIds];
      const housePicker = mountSearchablePicker({
        containerId: 'ndv-house-picker',
        hiddenInputId: 'ndve-hid',
        items: buildHousePickerItems(excludeIds),
        placeholder: '關鍵字  空白分隔...',
        emptyText: includeActiveListings ? '查無符合房屋主檔' : '查無非在售庫存之既有房屋（可切換上方「新建開發物件」或勾選含在售庫存）',
      });
      document.getElementById('ndv-inc-active').onchange = (e) => {
        includeActiveListings = e.target.checked;
        renderModalContent();
      };
      document.getElementById('f-new-dev-exist').onsubmit = (e) => {
        e.preventDefault();
        const hId = housePicker.getValue();
        if (!hId) { showToast('請先搜尋並選取一筆既有房屋主檔'); return; }
        const compUrls = draftUrlsExist.map((u) => String(u || '').trim()).filter(Boolean);
        const devId = genId('DV');
        const now = nowIso();
        db.devCases.unshift({
          id: devId,
          houseId: hId,
          ownerName: document.getElementById('ndve-owner-name').value.trim(),
          devSource: document.getElementById('ndve-src').value,
          status: document.getElementById('ndve-st').value,
          ownerMotivation: '未接觸',
          estPriceAsk: 0,
          competitorRef: '',
          competitorPrice: 0,
          competitorUrl: compUrls[0] || '',
          competitorUrls: compUrls,
          promotedListingId: '',
          closedReason: '',
          note: document.getElementById('ndve-note').value.trim(),
          createdAt: now,
          updatedAt: now,
          archivedAt: null,
        });
        ui.tab = 'dev';
        ui.devSub = 'devCase';
        ui.selectedDevId = devId;
        ui.mobileDetailOpen = true;
        closeModal();
        persist(`已為「${getHouseDisplayTitle(getHouse(hId)) || hId}」建立開發追蹤單`);
        render();
      };
    }
  };

  renderModalContent();
}

function getDeleteImpact(type, id) {
  if (type === 'devCase') {
    const dv = getDevCase(id);
    const h = getHouse(dv?.houseId);
    return {
      title: `開發追蹤單｜${h?.title || id}`,
      impacts: [
        `將移除 ${db.letterHistory.filter((x) => x.devCaseId === id).length} 筆對應開發信紀錄（LetterHistory）`,
        `將移除 ${db.reminders.filter((r) => r.sourceType === 'devCase' && r.sourceId === id).length} 筆關聯提醒`,
        `永久房屋主檔（${getHouseAssetTag(h).code}）與歷史互動紀錄仍會保留`,
      ],
    };
  }
  if (type === 'house') {
    const h = getHouse(id);
    const devCnt = db.devCases.filter((d) => d.houseId === id).length;
    const listCnt = db.listings.filter((l) => l.houseId === id).length;
    const tag = getHouseAssetTag(h);
    return {
      title: `房屋主檔｜${tag.full}`,
      impacts: [
        devCnt ? `⚠ 將同步刪除掛載於此房屋的 ${devCnt} 筆開發追蹤單與其寄信紀錄` : '無進行中或歷史開發單受影響',
        listCnt ? `⚠ 將同步刪除掛載於此房屋的 ${listCnt} 筆庫存委售單、調價／配對／斡旋紀錄` : '無庫存委售單受影響',
        '屋主人物主檔（4. 關係）會完整保留不被刪除',
      ],
    };
  }
  if (type === 'community') {
    const c = getComm(id);
    const hCnt = db.houses.filter((h) => h.communityId === id).length;
    return {
      title: `社區情報｜${c?.title || id}`,
      impacts: [
        hCnt ? `將自動解除 ${hCnt} 筆房屋主檔的所屬社區關聯（房屋主檔保留不刪）` : '目前無房屋主檔連結此社區',
        `將移除 ${db.reminders.filter((r) => r.sourceType === 'community' && r.sourceId === id).length} 筆社區提醒`,
      ],
    };
  }
  if (type === 'contact') {
    const c = getContact(id);
    const ownCnt = db.houses.filter((h) => (h.owners || []).some((o) => o.contactId === id)).length;
    const demCnt = db.buyerDemands.filter((d) => d.buyerContactId === id).length;
    const refCnt = db.listings.filter((l) => l.sourceRefId === id).length + db.buyerDemands.filter((d) => d.partnerContactId === id).length;
    return {
      title: `關係人｜${c?.name || id}`,
      impacts: [
        ownCnt ? `將自 ${ownCnt} 筆房屋的共有屋主名單中移除此人關聯` : '無關聯房屋屋主紀錄',
        demCnt ? `⚠ 將同步刪除該買方的 ${demCnt} 筆購屋需求單及其配對／斡旋紀錄` : '無關聯買方需求單',
        refCnt ? `將自動清空 ${refCnt} 筆承辦／配案窗口引用，避免殘留失效 ID` : '無承辦／配案窗口引用',
        '將自動清理他人名下的介紹人與定向關係連結',
      ],
    };
  }
  if (type === 'listing') {
    const l = getListing(id);
    const h = getHouse(l?.houseId);
    const mCnt = db.matches.filter((m) => m.listingId === id).length;
    return {
      title: `庫存房源｜${h?.title || id}`,
      impacts: [
        `將移除此委售單的 ${db.priceHistory.filter((p) => p.listingId === id).length} 筆調價紀錄與 ${mCnt} 筆配對／斡旋追蹤`,
        `房屋主檔（${getHouseAssetTag(h).code}）會完整保留`,
      ],
    };
  }
  if (type === 'demand') {
    const d = getDemand(id);
    const b = getContact(d?.buyerContactId);
    const mCnt = db.matches.filter((m) => m.demandId === id).length;
    return {
      title: `買方需求｜${b?.name || id}`,
      impacts: [
        `將移除此需求單的 ${mCnt} 筆配對／斡旋追蹤與對應提醒`,
        `買方人物主檔（${b?.name || ''}）仍永久保留於「4. 關係」`,
      ],
    };
  }
  return { title: id, impacts: [] };
}

function deleteEntitySafely(type, id) {
  const prevReminders = [...db.reminders];
  const isScoutTransferSummaryLog = (l) => /【(?:隨手拍轉入開發|關聯隨手拍)】/.test(String(l?.note || ''));
  const revertOrRemoveDevLog = (l) => {
    if (l.scoutMissionId && !isScoutTransferSummaryLog(l)) {
      if (l.isMergedScoutCopy) return false;
      l.refType = 'scoutMission';
      l.refId = l.scoutMissionId;
      l.houseId = '';
      l.communityId = '';
      return true;
    }
    return false;
  };
  if (type === 'devCase') {
    db.devCases = db.devCases.filter((x) => x.id !== id);
    db.letterHistory = db.letterHistory.filter((x) => x.devCaseId !== id);
    db.reminders = db.reminders.filter((r) => !(r.sourceType === 'devCase' && r.sourceId === id));
    db.listings.forEach((l) => { if (l.sourceDevCaseId === id) l.sourceDevCaseId = ''; });
    db.activityLogs = (db.activityLogs || []).filter((l) => {
      if (l.refType === 'devCase' && l.refId === id) return revertOrRemoveDevLog(l);
      return true;
    });
    ui.selectedDevId = db.devCases[0]?.id || null;
  } else if (type === 'house') {
    const devIds = new Set(db.devCases.filter((d) => d.houseId === id).map((d) => d.id));
    const listIds = new Set(db.listings.filter((l) => l.houseId === id).map((l) => l.id));
    const matchIds = new Set(db.matches.filter((m) => listIds.has(m.listingId)).map((m) => m.id));
    db.houses = db.houses.filter((x) => x.id !== id);
    db.devCases = db.devCases.filter((d) => d.houseId !== id);
    db.letterHistory = db.letterHistory.filter((lh) => lh.houseId !== id && !devIds.has(lh.devCaseId));
    db.listings = db.listings.filter((l) => l.houseId !== id);
    db.priceHistory = db.priceHistory.filter((ph) => !listIds.has(ph.listingId));
    db.matches = db.matches.filter((m) => !listIds.has(m.listingId));
    db.offerHistory = db.offerHistory.filter((of) => !listIds.has(of.listingId) && !matchIds.has(of.matchId));
    db.reminders = db.reminders.filter((r) => !(
      (r.sourceType === 'devCase' && devIds.has(r.sourceId)) ||
      (r.sourceType === 'listing' && listIds.has(r.sourceId)) ||
      (r.sourceType === 'match' && matchIds.has(r.sourceId))
    ));
    db.activityLogs = (db.activityLogs || []).filter((l) => {
      if (l.refType === 'devCase' && devIds.has(l.refId)) return revertOrRemoveDevLog(l);
      if (l.houseId === id || (l.refType === 'house' && l.refId === id) || (l.refType === 'listing' && listIds.has(l.refId))) {
        if (l.scoutMissionId && !isScoutTransferSummaryLog(l)) return revertOrRemoveDevLog(l);
        if ((l.contactIds || []).length > 0 || l.communityId) {
          l.houseId = '';
          if (listIds.has(l.listingId)) l.listingId = '';
          if (l.refType === 'house' || l.refType === 'listing') {
            if (l.communityId) { l.refType = 'community'; l.refId = l.communityId; }
            else if ((l.contactIds || []).length > 0) { l.refType = 'contact'; l.refId = l.contactIds[0]; }
            else { l.refType = ''; l.refId = ''; }
          }
          return true;
        }
        return false;
      }
      if (listIds.has(l.listingId)) l.listingId = '';
      return true;
    });
    ui.selectedHouseId = db.houses[0]?.id || null;
    ui.selectedDevId = db.devCases[0]?.id || null;
    ui.selectedListingId = db.listings[0]?.id || null;
  } else if (type === 'community') {
    db.communities = db.communities.filter((x) => x.id !== id);
    db.communities.forEach((cm) => {
      if (Array.isArray(cm.relatedCommunityIds)) {
        cm.relatedCommunityIds = cm.relatedCommunityIds.filter((rid) => rid !== id);
      }
    });
    db.houses.forEach((h) => { if (h.communityId === id) h.communityId = ''; });
    db.reminders = db.reminders.filter((r) => !(r.sourceType === 'community' && r.sourceId === id));
    db.activityLogs = (db.activityLogs || []).filter((l) => {
      if (l.communityId === id) l.communityId = '';
      if (l.refType === 'community' && l.refId === id) {
        if (l.houseId || l.listingId || (l.contactIds || []).length > 0) {
          if (l.listingId) { l.refType = 'listing'; l.refId = l.listingId; }
          else if ((l.contactIds || []).length > 0) { l.refType = 'contact'; l.refId = l.contactIds[0]; }
          else { l.refType = 'house'; l.refId = l.houseId; }
          return true;
        }
        return false;
      }
      return true;
    });
    ui.selectedCommId = db.communities[0]?.id || null;
  } else if (type === 'contact') {
    const demandIds = new Set(db.buyerDemands.filter((d) => d.buyerContactId === id).map((d) => d.id));
    const matchIds = new Set(db.matches.filter((m) => demandIds.has(m.demandId)).map((m) => m.id));
    db.contacts = db.contacts.filter((x) => x.id !== id);
    db.contacts.forEach((c) => {
      if (c.referredByContactId === id) c.referredByContactId = '';
      if (Array.isArray(c.relatedContacts)) c.relatedContacts = c.relatedContacts.filter((rc) => rc.targetContactId !== id);
    });
    db.houses.forEach((h) => {
      if (Array.isArray(h.owners)) h.owners = h.owners.filter((o) => o.contactId !== id);
      if (Array.isArray(h.relatedContacts)) h.relatedContacts = h.relatedContacts.filter((rc) => rc.contactId !== id);
    });
    db.communities.forEach((cm) => { if (Array.isArray(cm.contactIds)) cm.contactIds = cm.contactIds.filter((cid) => cid !== id); });
    db.listings.forEach((l) => { if (l.sourceRefId === id) l.sourceRefId = ''; });
    db.buyerDemands.forEach((d) => { if (d.partnerContactId === id) d.partnerContactId = ''; });
    db.buyerDemands = db.buyerDemands.filter((d) => d.buyerContactId !== id);
    db.matches = db.matches.filter((m) => !demandIds.has(m.demandId));
    db.offerHistory = db.offerHistory.filter((of) => !demandIds.has(of.demandId) && !matchIds.has(of.matchId));
    db.reminders = db.reminders.filter((r) => !(
      (r.sourceType === 'contact' && r.sourceId === id) ||
      (r.sourceType === 'demand' && demandIds.has(r.sourceId)) ||
      (r.sourceType === 'match' && matchIds.has(r.sourceId))
    ));
    db.reminders.forEach((r) => { if (Array.isArray(r.contactIds)) r.contactIds = r.contactIds.filter((cid) => cid !== id); });
    db.activityLogs = (db.activityLogs || []).filter((l) => {
      if (Array.isArray(l.contactIds)) l.contactIds = l.contactIds.filter((cid) => cid !== id);
      if (l.refType === 'contact' && l.refId === id) {
        if (l.listingId) { l.refType = 'listing'; l.refId = l.listingId; return true; }
        if (l.houseId) { l.refType = 'house'; l.refId = l.houseId; return true; }
        if (l.communityId) { l.refType = 'community'; l.refId = l.communityId; return true; }
        if ((l.contactIds || []).length > 0) { l.refId = l.contactIds[0]; return true; }
        return false;
      }
      if (l.refType === 'demand' && demandIds.has(l.refId)) return false;
      return true;
    });
    ui.selectedContactId = db.contacts[0]?.id || null;
    ui.selectedDemandId = db.buyerDemands[0]?.id || null;
  } else if (type === 'listing') {
    const matchIds = new Set(db.matches.filter((m) => m.listingId === id).map((m) => m.id));
    db.listings = db.listings.filter((x) => x.id !== id);
    db.priceHistory = db.priceHistory.filter((ph) => ph.listingId !== id);
    db.matches = db.matches.filter((m) => m.listingId !== id);
    db.offerHistory = db.offerHistory.filter((of) => of.listingId !== id && !matchIds.has(of.matchId));
    db.devCases.forEach((d) => { if (d.promotedListingId === id) d.promotedListingId = ''; });
    db.reminders = db.reminders.filter((r) => !(
      (r.sourceType === 'listing' && r.sourceId === id) ||
      (r.sourceType === 'match' && matchIds.has(r.sourceId))
    ));
    db.activityLogs = (db.activityLogs || []).filter((l) => {
      if (l.listingId === id) l.listingId = '';
      if (l.refType === 'listing' && l.refId === id) {
        if (l.houseId) { l.refType = 'house'; l.refId = l.houseId; return true; }
        if (l.communityId) { l.refType = 'community'; l.refId = l.communityId; return true; }
        if ((l.contactIds || []).length > 0) { l.refType = 'contact'; l.refId = l.contactIds[0]; return true; }
        return false;
      }
      return true;
    });
    ui.selectedListingId = db.listings[0]?.id || null;
  } else if (type === 'demand') {
    const matchIds = new Set(db.matches.filter((m) => m.demandId === id).map((m) => m.id));
    db.buyerDemands = db.buyerDemands.filter((x) => x.id !== id);
    db.matches = db.matches.filter((m) => m.demandId !== id);
    db.offerHistory = db.offerHistory.filter((of) => of.demandId !== id && !matchIds.has(of.matchId));
    db.reminders = db.reminders.filter((r) => !(
      (r.sourceType === 'demand' && r.sourceId === id) ||
      (r.sourceType === 'match' && matchIds.has(r.sourceId))
    ));
    db.activityLogs = (db.activityLogs || []).filter((l) => !(l.refType === 'demand' && l.refId === id));
    ui.selectedDemandId = db.buyerDemands[0]?.id || null;
  }
  const remainingIds = new Set(db.reminders.map((r) => r.id));
  prevReminders.forEach((r) => {
    if (!remainingIds.has(r.id) && (r.gcalEventId || (r.status !== 'done' && r.dueDate))) {
      syncReminderToCalendar('delete', r);
    }
  });
  pruneOrphanedActivityLogs(db);
  ui.mobileDetailOpen = false;
}

function openDeleteEntityModal(type, id, opts = {}) {
  const info = getDeleteImpact(type, id);
  let targetHouseId = '';
  let isOrphanHouse = false;
  if (type === 'devCase' || type === 'listing') {
    targetHouseId = (type === 'devCase' ? getDevCase(id)?.houseId : getListing(id)?.houseId) || '';
    if (targetHouseId && getHouse(targetHouseId)) {
      const otherDevCount = db.devCases.filter((d) => d.houseId === targetHouseId && !(type === 'devCase' && d.id === id)).length;
      const otherListCount = db.listings.filter((l) => l.houseId === targetHouseId && !(type === 'listing' && l.id === id)).length;
      isOrphanHouse = otherDevCount === 0 && otherListCount === 0;
    }
  }

  openModal(`
    <div class="space-y-3.5">
      <div class="flex items-center justify-between">
        <h3 class="font-bold text-base text-[var(--error)]">確認刪除資料</h3>
        <button id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)]">✕</button>
      </div>
      <div class="p-3 rounded-xl bg-[var(--background)] border border-error-soft text-sm font-bold">${esc(info.title)}</div>
      <div class="space-y-1.5 text-xs">
        <div class="font-semibold text-[var(--muted-foreground)]">刪除影響範圍（系統會自動清理外鍵引用，不殘留失效關聯）：</div>
        <ul class="list-disc pl-5 space-y-1 text-[var(--foreground)]">
          ${info.impacts.map((line) => `<li>${esc(line)}</li>`).join('')}
        </ul>
      </div>
      ${isOrphanHouse ? `
        <label class="flex items-start gap-2 p-2.5 rounded-xl tint-warning border border-warning-soft text-xs cursor-pointer select-none">
          <input id="m-del-orphan-house" type="checkbox" class="mt-0.5 accent-[var(--error)]" />
          <span class="font-semibold text-[var(--foreground)]">同時刪除底層房屋主檔（此房屋已無其他開發／庫存紀錄）</span>
        </label>
      ` : ''}
      <div class="grid grid-cols-2 gap-2 pt-1">
        <button id="m-cancel" class="py-2.5 rounded-[12px] text-xs font-semibold border border-[var(--border)] bg-[var(--card)]">取消</button>
        <button id="m-confirm-del" class="py-2.5 rounded-[12px] text-xs font-bold bg-[var(--error)] text-[var(--primary-foreground)]">確認永久刪除</button>
      </div>
    </div>
  `);
  document.getElementById('m-close').onclick = closeModal;
  document.getElementById('m-cancel').onclick = closeModal;
  document.getElementById('m-confirm-del').onclick = () => {
    const alsoDelHouse = isOrphanHouse && Boolean(document.getElementById('m-del-orphan-house')?.checked);
    deleteEntitySafely(type, id);
    if (alsoDelHouse && targetHouseId) {
      deleteEntitySafely('house', targetHouseId);
    }
    closeModal();
    persist(alsoDelHouse ? `已刪除：${info.title}（並一併刪除底層房屋主檔）` : `已刪除：${info.title}`);
    render();
    if (typeof opts.onAfterDelete === 'function') opts.onAfterDelete();
  };
}


// =========================================================================
// 12. Master Render & Event Wiring
// =========================================================================
function updateNav() {
  const f = computeTodayFeed();
  const badge = document.getElementById('mob-p0-badge');
  if (badge) {
    if (f.buckets.P0.length > 0) { badge.textContent = f.buckets.P0.length; badge.classList.remove('hidden'); }
    else badge.classList.add('hidden');
  }
  document.querySelectorAll('.nav-btn').forEach((b) => {
    const a = b.dataset.tab === ui.tab;
    b.className = a ? 'nav-btn px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[var(--primary)] text-[var(--primary-foreground)] transition whitespace-nowrap' : 'nav-btn px-3.5 py-1.5 rounded-lg text-xs font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition whitespace-nowrap';
  });
  document.querySelectorAll('.mob-nav-btn').forEach((b) => {
    const a = b.dataset.tab === ui.tab;
    b.className = a ? 'mob-nav-btn flex flex-col items-center gap-0.5 py-1 rounded-lg text-xs font-bold text-[var(--primary)] relative' : 'mob-nav-btn flex flex-col items-center gap-0.5 py-1 rounded-lg text-xs font-medium text-[var(--muted-foreground)] relative';
  });
}

const HORIZONTAL_SCROLL_BAR_IDS = ['match-role-filter-bar', 'demand-filter-bar', 'rel-filter-bar', 'listing-src-filter-bar', 'listing-st-filter-bar', 'dev-src-filter-bar', 'dev-st-filter-bar', 'scout-st-filter-bar', 'scout-type-filter-bar'];

let __lastRenderedTabKey = '';
let __lastRenderedEntityKey = '';

function resetViewScrollToTop() {
  const applyReset = () => {
    try {
      if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
        window.scrollTo(0, 0);
      }
      if (typeof document !== 'undefined') {
        if (document.documentElement) document.documentElement.scrollTop = 0;
        if (document.body) document.body.scrollTop = 0;
        const detailBox = document.querySelector('[data-scroll-box="detail"]');
        if (detailBox) detailBox.scrollTop = 0;
      }
    } catch (_) {}
  };
  applyReset();
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => applyReset());
  }
  setTimeout(applyReset, 0);
}

function render() {
  const tabKey = `${ui.tab}:${ui.tab === 'sales' ? ui.salesSub : ui.tab === 'dev' ? ui.devSub : ''}:${ui.mobileDetailOpen ? '1' : '0'}`;
  const entityKey = `${ui.selectedListingId || ''}:${ui.selectedDevId || ''}:${ui.selectedCommId || ''}:${ui.selectedContactId || ''}:${ui.selectedDemandId || ''}:${ui.selectedScoutId || ''}`;
  const sameView = tabKey === __lastRenderedTabKey;
  const sameEntity = entityKey === __lastRenderedEntityKey;
  const savedWinY = (sameView && sameEntity) && typeof window !== 'undefined' ? (window.scrollY || 0) : 0;
  const savedListTop = sameView ? (document.querySelector('[data-scroll-box="list"]')?.scrollTop || 0) : 0;
  const savedDetailTop = (sameView && sameEntity) ? (document.querySelector('[data-scroll-box="detail"]')?.scrollTop || 0) : 0;

  const savedScrolls = {};
  HORIZONTAL_SCROLL_BAR_IDS.forEach((id) => {
    const el = document.getElementById(id);
    if (el) savedScrolls[id] = el.scrollLeft || 0;
  });
  const main = document.getElementById('app-main');
  if (ui.tab === 'today') main.innerHTML = renderToday();
  else if (ui.tab === 'sales') main.innerHTML = renderSales();
  else if (ui.tab === 'dev') main.innerHTML = renderDev();
  else if (ui.tab === 'rel') main.innerHTML = renderRel();
  __lastRenderedTabKey = tabKey;
  __lastRenderedEntityKey = entityKey;
  updateNav();
  bindEvents();
  HORIZONTAL_SCROLL_BAR_IDS.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (id in savedScrolls) {
      el.scrollLeft = savedScrolls[id];
    }
    // 僅在工具列實際可見時才做水平微調，避免手機開啟詳情頁時 scrollIntoView 把視窗捲動拉偏
    if (el.offsetParent !== null) {
      const activeBtn = el.querySelector('[data-active="true"]');
      if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
        try { activeBtn.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (_) {}
      }
    }
  });
  const listBox = document.querySelector('[data-scroll-box="list"]');
  const detailBox = document.querySelector('[data-scroll-box="detail"]');
  if (__pendingMarketPropAnchor && ui.tab === 'dev' && ui.devSub === 'market') {
    scrollMarketToSelectedPropCard();
    if (marketSandbox.status === 'ready') __pendingMarketPropAnchor = false;
  } else if (sameView) {
    if (listBox && savedListTop > 0) listBox.scrollTop = savedListTop;
    if (sameEntity) {
      if (detailBox && savedDetailTop > 0) detailBox.scrollTop = savedDetailTop;
      if (savedWinY > 0 && typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
        try { window.scrollTo(0, savedWinY); } catch (_) {}
      }
    } else {
      if (detailBox) detailBox.scrollTop = 0;
      if (ui.mobileDetailOpen) resetViewScrollToTop();
    }
  } else {
    if (listBox) listBox.scrollTop = 0;
    resetViewScrollToTop();
  }
}

function bindSpecialDatesSection(rootEl) {
  const scope = rootEl || document;
  scope.querySelectorAll('[data-sdate-field]').forEach((el) => {
    const field = el.dataset.sdateField;
    const cid = el.dataset.cid;
    const idx = Number(el.dataset.idx);
    const updateSD = () => {
      const c = getContact(cid);
      if (!c || !Array.isArray(c.specialDates) || !c.specialDates[idx]) return;
      const sd = c.specialDates[idx];
      if (field === 'month' || field === 'day') {
        sd[field] = Number(el.value) || 0;
      } else if (field === 'year') {
        const cleanedY = String(el.value || '').replace(/\D/g, '').slice(0, 4);
        if (el.value !== cleanedY) el.value = cleanedY;
        sd.year = cleanedY;
      } else if (field === 'note') {
        sd.note = el.value;
      } else {
        sd[field] = el.value;
      }
      const p = parseSpecialDateParts(sd);
      sd.year = p.year;
      sd.month = p.month;
      sd.day = p.day;
      sd.date = formatSpecialDateStorage(p.year, p.month, p.day);
      c.updatedAt = nowIso();
      persist();
    };
    if (el.tagName === 'SELECT' || el.type === 'date') el.onchange = updateSD;
    else el.oninput = updateSD;
  });
  scope.querySelectorAll('[data-act="rm-special-date"]').forEach((btn) => {
    btn.onclick = () => {
      const c = getContact(btn.dataset.cid);
      if (!c || !Array.isArray(c.specialDates)) return;
      c.specialDates.splice(Number(btn.dataset.idx), 1);
      c.updatedAt = nowIso();
      persist('已移除該筆日期');
      refreshSpecialDatesList(c.id);
    };
  });
}

function refreshSpecialDatesList(cid, focusIdx = -1) {
  const c = getContact(cid);
  const box = document.getElementById('special-dates-list');
  if (!c || !box) { render(); return; }
  box.innerHTML = renderSpecialDatesRows(c);
  bindSpecialDatesSection(box);
  if (focusIdx >= 0) {
    const target = box.querySelector(`[data-sdate-field="month"][data-idx="${focusIdx}"]`);
    if (target && typeof target.focus === 'function') {
      try { target.focus({ preventScroll: true }); } catch (_) { target.focus(); }
    }
  }
}

function bindEvents() {
  // Standalone reminder (compact v1.1.0 with collapsible date/time)
  const fRem = document.getElementById('form-standalone-rem');
  if (fRem) {
    const btnDt = document.getElementById('btn-toggle-rem-dt');
    const dtRow = document.getElementById('standalone-dt-row');
    const inpDate = document.getElementById('inp-standalone-date');
    const inpTime = document.getElementById('inp-standalone-time');
    const syncDtBtnLabel = () => {
      if (!btnDt) return;
      const d = inpDate?.value || todayStr();
      const t = normalizeDueTime(inpTime?.value);
      const dLabel = d === todayStr() ? '今天' : d.slice(5).replace('-', '/');
      btnDt.textContent = `📅 ${dLabel}${t ? ` ${t}` : ''}`;
    };
    syncDtBtnLabel();
    if (inpDate) inpDate.onchange = syncDtBtnLabel;
    if (inpTime) inpTime.onchange = syncDtBtnLabel;
    if (btnDt && dtRow) {
      btnDt.onclick = () => {
        ui.todayFormDateOpen = !ui.todayFormDateOpen;
        dtRow.classList.toggle('hidden', !ui.todayFormDateOpen);
        dtRow.classList.toggle('grid', ui.todayFormDateOpen);
        btnDt.className = `px-2.5 py-2 rounded-lg text-xs font-semibold border ${ui.todayFormDateOpen ? 'border-[var(--primary)] tint-primary' : 'border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:border-[var(--primary)]'} shrink-0 whitespace-nowrap`;
      };
    }
    fRem.onsubmit = (e) => {
      e.preventDefault();
      const txt = document.getElementById('inp-standalone-rem').value.trim();
      if (!txt) return;
      const dueDate = inpDate?.value || todayStr();
      const dueTime = normalizeDueTime(inpTime?.value);
      const id = genId('R');
      const newRem = { id, sourceType: 'standalone', sourceId: '', kind: 'manual', dedupKey: `standalone:${id}`, title: txt, dueDate, dueTime, gcalEventId: '', contactIds: [], isContractObligation: false, status: 'open', snoozeCount: 0, originLogId: '', completedAt: null, createdAt: nowIso(), updatedAt: nowIso() };
      db.reminders.unshift(newRem);
      syncReminderToCalendar('upsert', newRem);
      ui.todayFormDateOpen = false;
      persist('已加入今日待辦事項'); render();
    };
  }

  // Skipped toggle & collapsible advanced filter selects
  const chkSkip = document.getElementById('chk-skip-match');
  if (chkSkip) chkSkip.onchange = () => { ui.matchShowSkipped = chkSkip.checked; render(); };
  const chkLow = document.getElementById('chk-low-match');
  if (chkLow) chkLow.onchange = () => { ui.matchShowLowScore = chkLow.checked; render(); };
  const chkHouseComp = document.getElementById('chk-house-show-company');
  if (chkHouseComp) chkHouseComp.onchange = () => { ui.houseShowCompany = chkHouseComp.checked; render(); };
  const chkCommGen = document.getElementById('chk-comm-show-general');
  if (chkCommGen) chkCommGen.onchange = () => { ui.commShowGeneral = chkCommGen.checked; render(); };
  [
    ['sel-list-type-filter', 'listingTypeFilter'],
    ['sel-list-park-filter', 'listingParkFilter'],
    ['sel-dev-type-filter', 'devTypeFilter'],
    ['sel-dev-park-filter', 'devParkFilter'],
    ['sel-house-type-filter', 'houseTypeFilter'],
    ['sel-house-park-filter', 'houseParkFilter'],
  ].forEach(([elId, key]) => {
    const selEl = document.getElementById(elId);
    if (selEl) selEl.onchange = () => { ui[key] = selEl.value; render(); };
  });

  // Searches (with IME compositionstart/compositionend protection for Zhuyin/Cangjie)
  [
    ['search-sales', 'searchSales'],
    ['search-scout', 'scoutSearch'],
    ['search-dev-case', 'searchDev'],
    ['search-dev-house', 'searchDevHouse'],
    ['search-comm', 'searchComm'],
    ['search-rel', 'searchRel'],
  ].forEach(([elId, key]) => {
    const el = document.getElementById(elId);
    if (!el) return;
    let isComposing = false;
    const commitSearch = () => {
      const p = typeof el.selectionStart === 'number' ? el.selectionStart : el.value.length;
      ui[key] = el.value;
      render();
      const ag = document.getElementById(elId);
      if (ag) {
        ag.focus();
        try { ag.setSelectionRange(p, p); } catch (_) {}
      }
    };
    el.addEventListener('compositionstart', () => { isComposing = true; });
    el.addEventListener('compositionend', () => {
      isComposing = false;
      commitSearch();
    });
    el.oninput = (e) => {
      if (isComposing || e?.isComposing) return;
      commitSearch();
    };
  });

  // Live bindings (auto-save)
  const NULLABLE_NUM_FIELDS = new Set(['rooms', 'floor', 'floorTotal', 'maxAge', 'roomsMin', 'roomsMax', 'sizeMin', 'sizeMax', 'downPayment']);
  document.querySelectorAll('[data-bind]').forEach((el) => {
    const [col, id, field] = el.dataset.bind.split(':');
    const apply = (rerender) => {
      const rec = byId(db[col], id);
      if (!rec) return;
      if (el.type === 'number') {
        rec[field] = NULLABLE_NUM_FIELDS.has(field)
          ? toNullableNumber(el.value)
          : (el.value === '' ? 0 : Number(el.value));
      } else {
        rec[field] = el.value;
      }
      rec.updatedAt = nowIso();
      if (col === 'houses' && ['city', 'district', 'addressRaw'].includes(field)) {
        rec.addressKey = normalizeAddressKey(rec.city, rec.district, rec.addressRaw);
      }
      persist();
      if (rerender) render();
    };
    if (el.tagName === 'SELECT' || el.type === 'date') el.onchange = () => apply(true);
    else { el.oninput = () => apply(false); el.onblur = () => { if (['title', 'name', 'alias', 'ownerName', 'buildingRegNo', 'city', 'district', 'addressRaw', 'addressRange', 'builtDate', 'priceAsk', 'competitorUrl'].includes(field)) render(); }; }
  });

  // Multi-phone live bindings (auto-save + auto-normalize phoneKey)
  document.querySelectorAll('[data-phone-field]').forEach((el) => {
    const field = el.dataset.phoneField;
    const cid = el.dataset.cid;
    const idx = Number(el.dataset.idx);
    const updatePhone = (shouldRerender) => {
      const c = getContact(cid);
      if (!c || !Array.isArray(c.phones) || !c.phones[idx]) return;
      if (field === 'label') {
        c.phones[idx].label = el.value;
      } else if (field === 'raw') {
        c.phones[idx].raw = el.value;
        c.phones[idx].phoneKey = normalizePhone(el.value);
      }
      c.updatedAt = nowIso();
      persist();
      if (shouldRerender) render();
    };
    if (el.tagName === 'SELECT') el.onchange = () => updatePhone(true);
    else { el.oninput = () => updatePhone(false); el.onblur = () => updatePhone(true); }
  });

  // Calendar specialDates live bindings (in-place auto-save, no scroll jump)
  bindSpecialDatesSection(document.getElementById('special-dates-list') || document);

  // DevCase multi competitorUrls live bindings (auto-save)
  document.querySelectorAll('[data-dev-url-id]').forEach((el) => {
    const dvId = el.dataset.devUrlId;
    const idx = Number(el.dataset.devUrlIdx);
    const updateUrl = (shouldRerender) => {
      const dv = byId(db.devCases, dvId);
      if (!dv) return;
      if (!Array.isArray(dv.competitorUrls)) dv.competitorUrls = dv.competitorUrl ? [dv.competitorUrl] : [];
      dv.competitorUrls[idx] = el.value;
      dv.competitorUrl = dv.competitorUrls.map((u) => String(u || '').trim()).find(Boolean) || '';
      dv.updatedAt = nowIso();
      persist();
      if (shouldRerender) render();
    };
    el.oninput = () => updateUrl(false);
    el.onblur = () => updateUrl(true);
  });

  // Community multi addressRanges live bindings (auto-save + sync legacy addressRange)
  document.querySelectorAll('[data-comm-addr-id]').forEach((el) => {
    const cmId = el.dataset.commAddrId;
    const idx = Number(el.dataset.commAddrIdx);
    const updateAddr = (shouldRerender) => {
      const cm = getComm(cmId);
      if (!cm) return;
      if (!Array.isArray(cm.addressRanges)) cm.addressRanges = cm.addressRange ? [cm.addressRange] : [];
      cm.addressRanges[idx] = el.value;
      cm.addressRange = cm.addressRanges.map((a) => String(a || '').trim()).find(Boolean) || '';
      cm.updatedAt = nowIso();
      persist();
      if (shouldRerender) render();
    };
    el.oninput = () => updateAddr(false);
    el.onblur = () => updateAddr(true);
  });

  // Market Research Sandbox (市調唯讀沙盒) bindings — purely in-memory, zero side-effects on db
  const marketPropListEl = document.getElementById('market-prop-list');
  if (marketPropListEl) {
    const restorePropScroll = () => {
      if (marketSandbox.propListScrollTop > 0) marketPropListEl.scrollTop = marketSandbox.propListScrollTop;
    };
    restorePropScroll();
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(restorePropScroll);
    marketPropListEl.onscroll = () => { marketSandbox.propListScrollTop = marketPropListEl.scrollTop; };
  }

  const selMarketArea = document.getElementById('sel-market-area');
  if (selMarketArea) {
    selMarketArea.onchange = () => {
      captureMarketListScroll();
      if (marketSandbox.scope === 'taipei') marketSandbox.selectedTaipeiDist = selMarketArea.value;
      else if (marketSandbox.scope === 'ntpc') marketSandbox.selectedNtpcDist = selMarketArea.value;
      else marketSandbox.selectedCity = selMarketArea.value;
      syncAnalysisDistrictFromDashboard();
      render();
    };
  }
  const searchMarketPropEl = document.getElementById('search-market-prop');
  if (searchMarketPropEl) {
    let isComposing = false;
    const commitMarketSearch = () => {
      const p = typeof searchMarketPropEl.selectionStart === 'number' ? searchMarketPropEl.selectionStart : searchMarketPropEl.value.length;
      marketSandbox.propSearch = searchMarketPropEl.value;
      marketSandbox.propListScrollTop = 0;
      render();
      const ag = document.getElementById('search-market-prop');
      if (ag) {
        ag.focus();
        try { ag.setSelectionRange(p, p); } catch (_) {}
      }
    };
    searchMarketPropEl.addEventListener('compositionstart', () => { isComposing = true; });
    searchMarketPropEl.addEventListener('compositionend', () => {
      isComposing = false;
      commitMarketSearch();
    });
    searchMarketPropEl.oninput = (e) => {
      if (isComposing || e?.isComposing) return;
      commitMarketSearch();
    };
  }
  const chkMarketPropOnly = document.getElementById('chk-market-prop-only');
  if (chkMarketPropOnly) {
    chkMarketPropOnly.onchange = () => {
      marketSandbox.propOnlyHasMarket = chkMarketPropOnly.checked;
      marketSandbox.propListScrollTop = 0;
      render();
    };
  }
  document.querySelectorAll('[data-ms-prop]').forEach((el) => {
    const key = el.dataset.msProp;
    const syncVal = () => { marketSandbox.prop[key] = el.value; };
    el.oninput = syncVal;
    el.onchange = syncVal;
  });
  const bindMarketParkingSplitControls = () => {
    document.querySelectorAll('[data-act="toggle-market-valuation"]').forEach((tBtn) => {
      tBtn.onclick = () => {
        captureMarketListScroll();
        marketSandbox.valuationExpanded = !marketSandbox.valuationExpanded;
        render();
      };
    });
    document.querySelectorAll('[data-act="market-open-prop-detail"]').forEach((pBtn) => {
      pBtn.onclick = () => openPropDetailFromMarket(pBtn.dataset.ref);
    });
    const chkParkSplit = document.getElementById('chk-market-park-split');
    if (chkParkSplit) {
      chkParkSplit.onchange = () => {
        captureMarketListScroll();
        marketSandbox.parkingAdjust.enabled = Boolean(chkParkSplit.checked);
        render();
      };
    }
    const inpParkPrice = document.getElementById('inp-market-park-price');
    if (inpParkPrice) {
      inpParkPrice.oninput = () => { marketSandbox.parkingAdjust.priceWan = inpParkPrice.value; };
      inpParkPrice.onchange = () => { captureMarketListScroll(); marketSandbox.parkingAdjust.priceWan = inpParkPrice.value; render(); };
    }
    const inpParkPing = document.getElementById('inp-market-park-ping');
    if (inpParkPing) {
      inpParkPing.oninput = () => { marketSandbox.parkingAdjust.ping = inpParkPing.value; };
      inpParkPing.onchange = () => { captureMarketListScroll(); marketSandbox.parkingAdjust.ping = inpParkPing.value; render(); };
    }
  };
  bindMarketParkingSplitControls();

  const btnMarketHotPreset = document.getElementById('btn-market-hot-preset');
  if (btnMarketHotPreset) {
    btnMarketHotPreset.onclick = () => {
      const res = applyCurrentBoardHotPreset();
      render();
      showToast(res.message);
    };
  }
  const btnMarketCalc = document.getElementById('btn-market-calc');
  if (btnMarketCalc) {
    btnMarketCalc.onclick = () => {
      document.querySelectorAll('[data-ms-prop]').forEach((el) => { marketSandbox.prop[el.dataset.msProp] = el.value; });
      const target = buildSandboxPropTarget();
      const validationErrors = validateMarketSandboxInput(target);
      const box = document.getElementById('market-sandbox-result');
      if (box) {
        box.innerHTML = renderMarketSandboxAnalysisWithAdvice(target, marketSandbox.data);
        bindMarketParkingSplitControls();
      } else {
        render();
      }
      if (validationErrors.length) {
        showToast(`數值有誤：${validationErrors[0] || '請檢查輸入條件'}`);
      } else if (!resolveMarketAreaForAnalysis(target.district, marketSandbox.data)) {
        showToast(`尚無「${target.district || '該區'}」實價行情資料`);
      } else {
        showToast('已更新市場分析');
      }
    };
  }
  const btnMarketReset = document.getElementById('btn-market-reset');
  if (btnMarketReset) {
    btnMarketReset.onclick = () => {
      const defaults = createDefaultMarketSandboxInputs(getDashboardSelectedAreaName());
      marketSandbox.prop = defaults.prop;
      marketSandbox.parkingAdjust = { enabled: false, priceWan: '', ping: '' };
      render();
      showToast('已清空分析條件');
    };
  }

  // Scout mission selection
  document.querySelectorAll('[data-sel-scout]').forEach((btn) => {
    btn.onclick = () => {
      ui.selectedScoutId = btn.dataset.selScout;
      ui.mobileDetailOpen = true;
      render();
    };
  });

  // Actions
  document.querySelectorAll('[data-act]').forEach((btn) => {
    btn.onclick = () => {
      const a = btn.dataset.act;
      if (a === 'toggle-today-view') { ui.todayView = btn.dataset.view; render(); }
      else if (a === 'toggle-bucket') { ui.todayExpanded[btn.dataset.key] = !ui.todayExpanded[btn.dataset.key]; render(); }
      else if (a === 'go-sales-match') { ui.tab = 'sales'; ui.salesSub = 'match'; ui.mobileDetailOpen = false; render(); }
      else if (a === 'sales-sub') { ui.salesSub = btn.dataset.sub; ui.mobileDetailOpen = false; render(); }
      else if (a === 'dev-sub') {
        ui.devSub = btn.dataset.sub;
        ui.mobileDetailOpen = false;
        render();
        if (ui.devSub === 'market' && marketSandbox.status === 'idle') loadMarketSummary(false);
        if (ui.devSub === 'scout' && isScoutConfigured() && scoutState.status === 'idle') fetchScoutMissions({ silent: true });
      }
      else if (a === 'scout-sync') { fetchScoutMissions({ silent: false }); }
      else if (a === 'open-scout-settings') { openScoutSettingsModal(); }
      else if (a === 'scout-st') { ui.scoutStatusFilter = btn.dataset.val; render(); }
      else if (a === 'scout-type') { ui.scoutTypeFilter = btn.dataset.val; render(); }
      else if (a === 'clear-scout-filters') { ui.scoutSearch = ''; ui.scoutStatusFilter = '全部'; ui.scoutTypeFilter = '全部'; render(); }
      else if (a === 'scout-promote-new') {
        const m = scoutState.missions.find((x) => x.id === btn.dataset.id);
        if (m) promoteScoutToNewDevCase(m);
      }
      else if (a === 'scout-link-existing') {
        const m = scoutState.missions.find((x) => x.id === btn.dataset.id);
        if (m) openLinkScoutToDevModal(m);
      }
      else if (a === 'scout-jump-market') {
        const m = scoutState.missions.find((x) => x.id === btn.dataset.id);
        if (m) jumpScoutToMarket(m);
      }
      else if (a === 'open-field-photo') { openScheduleFieldPhotoModal(btn.dataset.id); }
      else if (a === 'open-pick-scout') { openPickScoutForDevModal(btn.dataset.id); }
      else if (a === 'unlink-scout-dev') { unlinkScoutFromDevCase(btn.dataset.dev, btn.dataset.mid); }
      else if (a === 'open-add-scout-log') { openAddScoutLogModal(btn.dataset.mid); }
      else if (a === 'jump-scout') { jumpScoutMission(btn.dataset.mid); }
      else if (a === 'market-reload') { captureMarketListScroll(); loadMarketSummary(true); }
      else if (a === 'open-market-share') { openMarketShareModal(); }
      else if (a === 'toggle-market-valuation') { captureMarketListScroll(); marketSandbox.valuationExpanded = !marketSandbox.valuationExpanded; render(); }
      else if (a === 'toggle-market-charts') { captureMarketListScroll(); marketSandbox.chartsExpanded = !marketSandbox.chartsExpanded; render(); }
      else if (a === 'market-open-prop-detail') { openPropDetailFromMarket(btn.dataset.ref); }
      else if (a === 'jump-listing-to-market') { jumpListingToMarket(btn.dataset.lid); }
      else if (a === 'market-scope') { captureMarketListScroll(); marketSandbox.scope = btn.dataset.scope; syncAnalysisDistrictFromDashboard(); render(); }
      else if (a === 'market-jump-area') {
        captureMarketListScroll();
        const sc = btn.dataset.scope;
        const v = btn.dataset.val;
        if (sc === 'taipei') { marketSandbox.scope = 'taipei'; marketSandbox.selectedTaipeiDist = v; }
        else if (sc === 'ntpc') { marketSandbox.scope = 'ntpc'; marketSandbox.selectedNtpcDist = v; }
        else { marketSandbox.scope = 'national'; marketSandbox.selectedCity = v; }
        syncAnalysisDistrictFromDashboard();
        render();
      }
      else if (a === 'market-calc-tab') { captureMarketListScroll(); marketSandbox.calcTab = btn.dataset.tab === 'analysis' ? 'analysis' : 'prop'; render(); }
      else if (a === 'market-prop-src') { marketSandbox.propSourceFilter = btn.dataset.val; marketSandbox.propListScrollTop = 0; render(); }
      else if (a === 'market-prop-sort') { marketSandbox.propSort = btn.dataset.val; marketSandbox.propListScrollTop = 0; render(); }
      else if (a === 'market-clear-prop-search') { marketSandbox.propSearch = ''; marketSandbox.propListScrollTop = 0; render(); }
      else if (a === 'market-sel-prop') {
        captureMarketListScroll();
        if (marketSandbox.selectedPropRef !== btn.dataset.ref) {
          marketSandbox.parkingAdjust = { enabled: false, priceWan: '', ping: '' };
        }
        marketSandbox.selectedPropRef = btn.dataset.ref;
        render();
      }
      else if (a === 'clear-dev-search') { ui.searchDev = ''; render(); }
      else if (a === 'reset-dev-all-filters') { ui.searchDev = ''; ui.devSrcFilter = '全部'; ui.devStFilter = '全部'; ui.devTypeFilter = '全部'; ui.devParkFilter = '全部'; render(); }
      else if (a === 'clear-rel-filters') { ui.searchRel = ''; ui.relFilter = '全部'; render(); }
      else if (a === 'match-role') { ui.matchRoleFilter = btn.dataset.val; render(); }
      else if (a === 'demand-filter') { ui.demandFilter = btn.dataset.val; render(); }
      else if (a === 'toggle-demand-sort') { ui.demandSort = ui.demandSort === 'asc' ? 'desc' : 'asc'; render(); }
      else if (a === 'toggle-dev-sort') { ui.devSort = ui.devSort === 'asc' ? 'desc' : 'asc'; render(); }
      else if (a === 'toggle-comm-sort') { ui.commSort = ui.commSort === 'asc' ? 'desc' : 'asc'; render(); }
      else if (a === 'list-src') { ui.listingSrcFilter = btn.dataset.val; render(); }
      else if (a === 'list-st') { ui.listingStFilter = btn.dataset.val; render(); }
      else if (a === 'dev-src') { ui.devSrcFilter = btn.dataset.val; render(); }
      else if (a === 'dev-st') { ui.devStFilter = btn.dataset.val; render(); }
      else if (a === 'rel-filter') { ui.relFilter = btn.dataset.val; render(); }
      else if (a === 'set-history-filter') { ui.historyFilter = btn.dataset.val || 'all'; render(); }
      else if (a === 'sel-listing') { ui.selectedListingId = btn.dataset.id; ui.mobileDetailOpen = true; render(); }
      else if (a === 'sel-demand') { ui.selectedDemandId = btn.dataset.id; ui.mobileDetailOpen = true; render(); }
      else if (a === 'sel-dev') { ui.selectedDevId = btn.dataset.id; ui.mobileDetailOpen = true; render(); }
      else if (a === 'sel-house') { ui.selectedHouseId = btn.dataset.id; ui.mobileDetailOpen = true; render(); }
      else if (a === 'sel-comm') { ui.selectedCommId = btn.dataset.id; ui.mobileDetailOpen = true; render(); }
      else if (a === 'sel-contact') { ui.selectedContactId = btn.dataset.id; ui.mobileDetailOpen = true; render(); }
      else if (a === 'mobile-back') { ui.mobileDetailOpen = false; render(); }
      else if (a === 'toggle-bottom-price') { ui.showBottomPrice = !ui.showBottomPrice; render(); }
      else if (a === 'open-del-entity') { openDeleteEntityModal(btn.dataset.type, btn.dataset.id); }
      else if (a === 'toggle-manual-role') {
        const c = getContact(btn.dataset.cid);
        const role = btn.dataset.role;
        if (!c || !role || !SELF_SELECT_ROLES.includes(role)) return;
        if (!Array.isArray(c.manualRoles)) c.manualRoles = [];
        if (c.manualRoles.includes(role)) c.manualRoles = c.manualRoles.filter((x) => x !== role);
        else c.manualRoles.push(role);
        c.updatedAt = nowIso();
        persist(`已更新「${c.name}」自選身份標籤`);
        render();
      } else if (a === 'add-dev-url') {
        const dv = byId(db.devCases, btn.dataset.id);
        if (!dv) return;
        if (!Array.isArray(dv.competitorUrls)) dv.competitorUrls = dv.competitorUrl ? [dv.competitorUrl] : [];
        dv.competitorUrls.push('');
        dv.updatedAt = nowIso();
        persist('已新增競品網址欄位');
        render();
      } else if (a === 'rm-dev-url') {
        const dv = byId(db.devCases, btn.dataset.id);
        if (!dv || !Array.isArray(dv.competitorUrls)) return;
        dv.competitorUrls.splice(Number(btn.dataset.idx), 1);
        dv.competitorUrl = dv.competitorUrls.map((u) => String(u || '').trim()).find(Boolean) || '';
        dv.updatedAt = nowIso();
        persist('已移除該組競品網址');
        render();
      } else if (a === 'add-comm-addr') {
        const cm = getComm(btn.dataset.id);
        if (!cm) return;
        if (!Array.isArray(cm.addressRanges)) cm.addressRanges = cm.addressRange ? [cm.addressRange] : [];
        cm.addressRanges.push('');
        cm.addressRange = cm.addressRanges.map((x) => String(x || '').trim()).find(Boolean) || '';
        cm.updatedAt = nowIso();
        persist('已新增門牌範圍欄位');
        render();
        const newIdx = cm.addressRanges.length - 1;
        const addedInput = document.querySelector(`[data-comm-addr-id="${cm.id}"][data-comm-addr-idx="${newIdx}"]`);
        if (addedInput) addedInput.focus();
      } else if (a === 'rm-comm-addr') {
        const cm = getComm(btn.dataset.id);
        if (!cm) return;
        if (!Array.isArray(cm.addressRanges)) cm.addressRanges = cm.addressRange ? [cm.addressRange] : [];
        cm.addressRanges.splice(Number(btn.dataset.idx), 1);
        cm.addressRange = cm.addressRanges.map((x) => String(x || '').trim()).find(Boolean) || '';
        cm.updatedAt = nowIso();
        persist('已移除該組門牌範圍');
        render();
      } else if (a === 'open-comm-link-house') {
        openCommLinkHouseModal(btn.dataset.id);
      } else if (a === 'comm-unlink-house') {
        const h = getHouse(btn.dataset.house);
        if (!h) return;
        h.communityId = '';
        h.updatedAt = nowIso();
        persist(`已解除「${h.title || h.id}」的社區關聯`);
        render();
      } else if (a === 'open-comm-link-contact') {
        openCommLinkContactModal(btn.dataset.id);
      } else if (a === 'comm-unlink-contact') {
        const comm = getComm(btn.dataset.comm);
        const cid = btn.dataset.contact;
        if (!comm || !Array.isArray(comm.contactIds)) return;
        comm.contactIds = comm.contactIds.filter((x) => x !== cid);
        comm.updatedAt = nowIso();
        persist('已移除該位社區窗口');
        render();
      } else if (a === 'toggle-listing-filter') {
        ui.listingFilterOpen = !ui.listingFilterOpen;
        render();
      } else if (a === 'clear-listing-filter') {
        ui.listingTypeFilter = '全部';
        ui.listingParkFilter = '全部';
        render();
      } else if (a === 'toggle-dev-filter') {
        ui.devFilterOpen = !ui.devFilterOpen;
        render();
      } else if (a === 'clear-dev-filter') {
        ui.devTypeFilter = '全部';
        ui.devParkFilter = '全部';
        render();
      } else if (a === 'toggle-house-filter') {
        ui.houseFilterOpen = !ui.houseFilterOpen;
        render();
      } else if (a === 'clear-house-filter') {
        ui.houseTypeFilter = '全部';
        ui.houseParkFilter = '全部';
        render();
      } else if (a === 'open-contact-link-house') {
        openContactLinkHouseModal(btn.dataset.id);
      } else if (a === 'contact-unlink-house') {
        const h = getHouse(btn.dataset.house);
        const cid = btn.dataset.cid;
        if (!h || !Array.isArray(h.owners)) return;
        h.owners = h.owners.filter((o) => o.contactId !== cid);
        h.updatedAt = nowIso();
        persist('已移除該筆名下房屋關聯');
        render();
      } else if (a === 'open-contact-link-related') {
        openContactLinkRelatedModal(btn.dataset.id);
      } else if (a === 'contact-unlink-related') {
        const c = getContact(btn.dataset.cid);
        if (!c || !Array.isArray(c.relatedContacts)) return;
        c.relatedContacts.splice(Number(btn.dataset.idx), 1);
        c.updatedAt = nowIso();
        persist('已移除該筆人脈關聯');
        render();
      } else if (a === 'open-contact-link-comm') {
        openContactLinkCommModal(btn.dataset.id);
      } else if (a === 'apply-house-comm') {
        const h = getHouse(btn.dataset.house);
        const cm = getComm(btn.dataset.comm);
        if (!h || !cm) return;
        h.communityId = cm.id;
        h.updatedAt = nowIso();
        persist(`已將「${getHouseDisplayTitle(h)}」關聯至社區「${cm.title}」`);
        render();
      } else if (a === 'toggle-listing-lock') {
        const l = getListing(btn.dataset.id);
        if (!l) return;
        l.priceLocked = Boolean(btn.checked);
        l.updatedAt = nowIso();
        persist(l.priceLocked ? '🔒 已鎖定開價與到期日（總表同步不會覆蓋）' : '已解除手動鎖定');
        render();
      }
      else if (a === 'add-special-date') {
        const c = getContact(btn.dataset.id);
        if (!c) return;
        if (!Array.isArray(c.specialDates)) c.specialDates = [];
        c.specialDates.push({ year: '', month: 0, day: 0, date: '', note: '' });
        c.updatedAt = nowIso();
        persist('已新增日期欄位（可免填出生年，選月日即可）');
        refreshSpecialDatesList(c.id, c.specialDates.length - 1);
      } else if (a === 'rm-special-date') {
        const c = getContact(btn.dataset.cid);
        if (!c || !Array.isArray(c.specialDates)) return;
        c.specialDates.splice(Number(btn.dataset.idx), 1);
        c.updatedAt = nowIso();
        persist('已移除該筆日期');
        refreshSpecialDatesList(c.id);
      }
      else if (a === 'add-contact-phone') {
        const c = getContact(btn.dataset.id);
        if (!c) return;
        if (!Array.isArray(c.phones)) c.phones = [];
        c.phones.push({ label: c.phones.length ? '公司' : '手機', raw: '', phoneKey: '' });
        c.updatedAt = nowIso();
        persist('已新增電話欄位'); render();
      } else if (a === 'rm-contact-phone') {
        const c = getContact(btn.dataset.cid);
        if (!c || !Array.isArray(c.phones)) return;
        c.phones.splice(Number(btn.dataset.idx), 1);
        c.updatedAt = nowIso();
        persist('已移除該支電話'); render();
      } else if (a === 'copy-phone') {
        const val = btn.dataset.val || '';
        navigator.clipboard?.writeText(val).catch(() => {});
        showToast(`已複製電話：${val}`);
      }
      else if (a === 'snooze-rem') {
        const r = byId(db.reminders, btn.dataset.id);
        if (!r) return;
        const days = Number(btn.dataset.days);
        r.dueDate = addDays(todayStr(), days);
        r.snoozeCount = (r.snoozeCount || 0) + 1;
        r.updatedAt = nowIso();
        syncReminderToCalendar('upsert', r);
        const msg = days > 3
          ? `已延後至 ${r.dueDate}（超出今日 3 天視窗，已保留於「排程／下週」區・第 ${r.snoozeCount} 次）`
          : `已延後至 ${r.dueDate}（第 ${r.snoozeCount} 次・未完成）`;
        persist(msg);
        render();
      } else if (a === 'batch-snooze-overdue') {
        const f = computeTodayFeed();
        f.overdueLens.forEach((o) => {
          const r = byId(db.reminders, o.id);
          if (r) {
            r.dueDate = addDays(todayStr(), 1);
            r.snoozeCount = (r.snoozeCount || 0) + 1;
            r.updatedAt = nowIso();
            syncReminderToCalendar('upsert', r);
          }
        });
        persist('已將逾期提醒批次延至明天'); render();
      } else if (a === 'complete-rem') { openCompleteReminderModal(btn.dataset.id); }
      else if (a === 'open-edit-rem') { openEditReminderModal(btn.dataset.id); }
      else if (a === 'del-rem') {
        if (btn.dataset.armed !== '1') {
          btn.dataset.armed = '1';
          btn.textContent = '再點確認刪除';
          btn.className = 'px-2 py-1 rounded-lg text-xs font-bold bg-[var(--error)] text-white';
          return;
        }
        const rid = btn.dataset.id;
        const idx = db.reminders.findIndex((x) => x.id === rid);
        if (idx === -1) return;
        const [removedRem] = db.reminders.splice(idx, 1);
        if (removedRem) syncReminderToCalendar('delete', removedRem);
        persist('已刪除該筆待辦');
        render();
      }
      else if (a === 'reopen-rem') {
        const r = byId(db.reminders, btn.dataset.id);
        if (!r) return;
        r.status = 'open';
        r.completedAt = null;
        r.updatedAt = nowIso();
        if (r.dueDate) syncReminderToCalendar('upsert', r);
        persist('已將待辦復原為進行中');
        render();
      }
      else if (a === 'jump-entity') {
        const t = btn.dataset.type, id = btn.dataset.id;
        if (t === 'demand') {
          ui.selectedDemandId = id;
          openEditDemandModal(id);
          return;
        }
        if (t === 'listing') { ui.tab = 'sales'; ui.salesSub = 'listing'; ui.selectedListingId = id; }
        else if (t === 'match') { ui.tab = 'sales'; ui.salesSub = 'match'; }
        else if (t === 'devCase') { ui.tab = 'dev'; ui.devSub = 'devCase'; ui.selectedDevId = id; }
        else if (t === 'house') {
          ui.selectedHouseId = id;
          if (btn.dataset.mode === 'modal') {
            openHouseMasterModal(id);
            return;
          }
          const linkedDev = db.devCases.find((d) => d.houseId === id);
          if (linkedDev) {
            ui.tab = 'dev'; ui.devSub = 'devCase'; ui.selectedDevId = linkedDev.id;
          } else {
            const linkedListing = db.listings.find((l) => l.houseId === id);
            if (linkedListing) {
              ui.tab = 'sales'; ui.salesSub = 'listing'; ui.selectedListingId = linkedListing.id;
            } else {
              openHouseMasterModal(id);
              return;
            }
          }
        }
        else if (t === 'community') {
          const targetC = getComm(id);
          if (targetC && !isActiveManagedCommunity(targetC)) ui.commShowGeneral = true;
          ui.tab = 'dev'; ui.devSub = 'comm'; ui.selectedCommId = id;
        }
        else if (t === 'contact') { ui.tab = 'rel'; ui.selectedContactId = id; }
        ui.mobileDetailOpen = true; render();
      } else if (a === 'set-match-stage') {
        const targetStage = btn.dataset.stage;
        if (targetStage === '已預約帶看' || targetStage === '已約看') {
          openScheduleViewingModal(btn.dataset.listing, btn.dataset.demand, targetStage);
          return;
        }
        const m = ensureMatchRecord(btn.dataset.listing, btn.dataset.demand);
        m.stage = targetStage; m.updatedAt = nowIso();
        const l = getListing(m.listingId), d = getDemand(m.demandId), h = getHouse(l?.houseId), b = getContact(d?.buyerContactId);
        db.activityLogs.push({ id: genId('AL'), date: todayStr(), type: m.stage === '已帶看' ? '買方帶看' : '電話／LINE', direction: '主動聯繫', note: `【配對：${b?.name} ⇄ ${h?.title}】階段變更為「${m.stage}」`, contactIds: d ? [d.buyerContactId] : [], houseId: l?.houseId || '', communityId: h?.communityId || '', listingId: m.listingId || '', refType: 'match', refId: m.id, isSystem: false, createdAt: nowIso() });
        if (m.stage === '已帶看') {
          const dk = `match:${m.id}:viewing_feedback`;
          if (!db.reminders.some((r) => r.status === 'open' && r.dedupKey === dk)) {
            const newRem = { id: genId('R'), sourceType: 'match', sourceId: m.id, kind: 'viewing_feedback', dedupKey: dk, title: `${h?.title}：收集 ${b?.name} 帶看回饋`, dueDate: addDays(todayStr(), 1), dueTime: '', gcalEventId: '', contactIds: [d.buyerContactId], isContractObligation: false, status: 'open', snoozeCount: 0, originLogId: '', completedAt: null, createdAt: nowIso(), updatedAt: nowIso() };
            db.reminders.push(newRem);
            syncReminderToCalendar('upsert', newRem);
          }
        }
        persist(`已標記「${m.stage}」`); render();
      } else if (a === 'set-listing-source') {
        const l = getListing(btn.dataset.id);
        const nextSrc = btn.dataset.val;
        if (l && LISTING_SOURCES.includes(nextSrc)) {
          l.source = nextSrc;
          if (nextSrc === '個人') l.sourceRefId = '';
          l.updatedAt = nowIso();
          persist(`已將案件來源設為「${nextSrc}案」`);
          render();
        }
      } else if (a === 'set-dev-tl-filter') {
        ui.devTimelineFilter = btn.dataset.val || 'all';
        render();
      } else if (a === 'set-listing-tl-filter') {
        ui.listingTimelineFilter = btn.dataset.val || 'all';
        render();
      } else if (a === 'open-comm-link-comm') {
        openCommLinkCommModal(btn.dataset.id);
      } else if (a === 'comm-unlink-comm') {
        const cA = getComm(btn.dataset.comm);
        const cB = getComm(btn.dataset.target);
        if (cA && Array.isArray(cA.relatedCommunityIds)) {
          cA.relatedCommunityIds = cA.relatedCommunityIds.filter((x) => x !== btn.dataset.target);
          cA.updatedAt = nowIso();
        }
        if (cB && Array.isArray(cB.relatedCommunityIds)) {
          cB.relatedCommunityIds = cB.relatedCommunityIds.filter((x) => x !== btn.dataset.comm);
          cB.updatedAt = nowIso();
        }
        persist('已移除社區／單位雙向關聯');
        render();
      } else if (a === 'open-share-preview') { openSharePreviewModal(btn.dataset.id); }
      else if (a === 'open-price-change') { openPriceChangeModal(btn.dataset.id); }
      else if (a === 'open-offer-modal') { openOfferModal(btn.dataset.listing, btn.dataset.demand); }
      else if (a === 'open-letter-modal') { openLetterModal(btn.dataset.id); }
      else if (a === 'open-promote-dev') { openPromoteDevModal(btn.dataset.id); }
      else if (a === 'quick-log') { openQuickLogModal(btn.dataset.type, btn.dataset.id); }
      else if (a === 'attach-log-contact') { openAttachContactToLogModal(btn.dataset.id); }
      else if (a === 'open-quick-import') { openQuickImportModal(btn.dataset.target); }
      else if (a === 'open-master-sync') { openMasterExcelSyncModal(); }
      else if (a === 'open-new-house') { openNewHouseModal(); }
      else if (a === 'open-new-contact') { openNewContactModal(); }
      else if (a === 'open-new-dev') {
        openNewDevModal();
      } else if (a === 'open-new-comm') {
        const id = genId('M');
        db.communities.unshift({ id, title: `新社區 #${db.communities.length + 1}`, entityType: '社區大樓', aliases: [], district: '中山區', addressRange: '', addressRanges: [], shift: '日／夜班', mailDrop: '可投信', contactIds: [], relatedCommunityIds: [], totalUnits: 0, builtYear: '', priceRangeNote: '', status: '一般社區', note: '', createdAt: nowIso(), updatedAt: nowIso(), archivedAt: null });
        ui.selectedCommId = id; ui.mobileDetailOpen = true; persist('已新增社區／單位'); render();
      } else if (a === 'open-new-listing') {
        openNewListingModal();
      } else if (a === 'open-new-demand') {
        openNewDemandModal(btn.dataset.cid || '');
      } else if (a === 'open-add-owner') {
        openAddOwnerModal(btn.dataset.house);
      } else if (a === 'rm-owner') {
        const h = getHouse(btn.dataset.house);
        if (h) { h.owners.splice(Number(btn.dataset.idx), 1); h.updatedAt = nowIso(); persist('已移除屋主關聯'); render(); }
      } else if (a === 'open-add-house-related') {
        openAddHouseRelatedModal(btn.dataset.house);
      } else if (a === 'rm-house-related') {
        const h = getHouse(btn.dataset.house);
        if (h && Array.isArray(h.relatedContacts)) { h.relatedContacts.splice(Number(btn.dataset.idx), 1); h.updatedAt = nowIso(); persist('已移除房屋相關人'); render(); }
      }
    };
  });
}
