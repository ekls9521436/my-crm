// C.C.LIN.房仲作業系統 v2.0.0 — 統一流水編號（C/U/A/AT/S/M 與 C-A 缺位補齊）、01-04 標準模塊、雲端同步防覆蓋、每週快照、CRM 副行事曆同步、總表自動同步、外勤隨手拍串接與簡報分享

const STORAGE_KEY = 'zhongshan_crm_v1_frozen';
const CLOUD_CFG_KEY = 'cclin_crm_cloud_cfg_v1';
const LOCAL_SHARE_KEY = 'cclin_report_shares_v1';

// =========================================================================
// 1. Frozen Enums & Domain Config (v2.0.0 Unified Spec)
// =========================================================================
const BUILDING_TYPES = ['電梯大樓', '華廈', '公寓', '透天厝', '店面／辦公', '土地', '廠房／農舍', '車位／其他'];
const PARKING_TYPES = ['無', '坡平', '機械', '坡機', '有(未註明)'];
const PARKING_PREFS = ['必備坡平', '坡平或機械皆可', '不需要', '不限'];
const LISTING_SOURCES = ['個人', '公司', '配案'];
const DEMAND_SOURCES = ['個人', '配案'];
const CONTRACT_TYPES = ['專任', '一般', '口頭', '未提供'];
const LISTING_STATUSES = ['銷售中', '收斡議價中', '暫停銷售', '已成交', '委託到期／撤案'];
const DEMAND_STATUSES = ['急尋積極', '正常看屋', '暫緩', '已成交', '已失效／他購'];
const DEMAND_URGENCIES = ['高', '中', '低'];
const FLOOR_AVOID_OPTIONS = ['1F', '頂加', '4F', '無電梯高樓'];
const ELEVATOR_OPTIONS = ['', '有', '無'];
const MATCH_STAGES = ['未通知', '已推薦', '已預約帶看', '已帶看', '有興趣', '出價／斡旋', '已成交', '跳過'];
const OFFER_TYPES = ['口頭出價', '要約書', '斡旋金'];
const OFFER_RESULTS = ['議價中', '屋主婉拒', '加價再談', '合意成交', '買方撤回'];
const DEV_SOURCES = ['謄本開發', '社區投信', '同巷／競品', '轉介紹', '路過／看板', '其他'];
const DEV_STATUSES = ['A・重點開發', 'B・持續追蹤', 'C・初接觸', 'D・暫緩', '已簽回', '結案／無意願'];
const MOTIVATIONS = ['高', '中', '低', '未接觸'];
const OWNER_CONTACT_STATUSES = ['尚未聯繫', '聯繫中', '已接洽', '失聯', '請透過代理人'];
const COMM_STATUSES = ['重點經營(可投信)', '定期拜訪', '已建立管理室關係', '一般社區', '暫緩'];
const COMM_ENTITY_TYPES = ['社區大樓', '華廈', '公寓', '鄰里', '商圈單位', '公司組織'];
const SHIFTS = ['24H保全', '日／夜班', '僅日班', '無管理員', '未註明'];
const MAIL_DROPS = ['可投信', '需經管理室', '不可投信'];
const MANUAL_ROLES = ['屋主', '買方', '配案', '窗口', '專業夥伴', '介紹人／親友'];
const AUTO_ROLES = ['屋主', '買方', '配案', '窗口'];
const SELF_SELECT_ROLES = ['專業夥伴', '介紹人／親友'];
const CONTACT_PERMISSIONS = ['啟用', '暫緩', '封存', '勿擾'];
const PREFERRED_CHANNELS = ['LINE優先', '電話', '簡訊', '僅寄信', '面訪'];
const CARE_TIERS = ['VIP核心', '重點經營', '一般人脈', '無定聯繫'];
const RELATION_TYPES = ['配偶', '子女', '父母', '兄弟姊妹', '繼承人', '代理人', '合夥人', '同事', '其他'];
const LOG_TYPES = ['電話／LINE', '面談／拜訪', '買方帶看', '出價斡旋', '寄開發信', '調閱謄本／實價', '屋主回報', '節日問候／行情', '狀態異動', '現場判斷'];
const PURPOSES = ['首購', '換屋', '置產', '節稅', '其他'];
const BOTTOM_PRICE_SOURCES = ['屋主委託書', '屋主口頭透露', '同事告知', '配案窗口提供', '尚未確認'];
const BOTTOM_PRICE_CONFIDENCE = ['書面確認', '高可信', '口頭參考', '待查證'];
const PHONE_LABELS = ['手機', '公司', '市話', '住家', '秘書／家人', '傳真', '其他'];
const HOUSE_RELATED_ROLES = ['中間人', '同業仲介', '承辦窗口', '介紹人', '代理人', '專業夥伴', '其他'];
const PARKING_FILTER_OPTIONS = ['全部', '有車位', '坡平', '機械', '坡機', '無'];
const REQUIRED_TABLES = [
  'communities', 'contacts', 'houses', 'devCases', 'letterHistory',
  'listings', 'priceHistory', 'buyerDemands', 'matches', 'offerHistory',
  'activityLogs', 'reminders',
];

const SRC_CLS = { '個人': 'tint-success', '公司': 'tint-primary', '配案': 'tint-warning' };
const ROLE_CLS = { '全泡': 'tint-success', '出案': 'tint-primary', '出客': 'tint-warning' };
const PERM_CLS = {
  '啟用': 'tint-success', '暫緩': 'tint-warning', '封存': 'tint-muted', '勿擾': 'tint-error',
  '正常聯絡': 'tint-success', '暫停聯繫': 'tint-warning', '明確拒聯': 'tint-error',
};
const URGENCY_CLS = { '高': 'tint-error', '中': 'tint-warning', '低': 'tint-muted' };
const LISTING_ST_CLS = { '銷售中': 'tint-primary', '收斡議價中': 'tint-warning', '暫停銷售': 'tint-muted', '已成交': 'tint-success', '委託到期／撤案': 'tint-error' };

// =========================================================================
// 2. Date / Normalization / Formatting Utilities
// =========================================================================
function toNullableNumber(val) {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'string' && val.trim() === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

// 動態屋齡換算：支援民國年（民國85年、085/04/12、85年）與西元年（1996、1996-05-01），無法解析回傳 null
function calcHouseAge(builtDate) {
  const s = String(builtDate || '').trim();
  if (!s) return null;
  const nowYear = new Date().getFullYear();
  let westYear = null;

  const rocLabel = s.match(/民國\s*0?(\d{2,3})\s*年?/);
  if (rocLabel) {
    const ry = Number(rocLabel[1]);
    if (ry >= 1 && ry <= 200) westYear = ry + 1911;
  }
  if (westYear === null) {
    const westMatch = s.match(/(19\d{2}|20\d{2})/);
    if (westMatch) westYear = Number(westMatch[1]);
  }
  if (westYear === null) {
    const rocSlash = s.match(/^0?(\d{2,3})[\/\-.年]/);
    if (rocSlash) {
      const ry = Number(rocSlash[1]);
      if (ry >= 20 && ry <= 160) westYear = ry + 1911;
    }
  }
  if (westYear === null) {
    const compact7 = s.match(/^0?(\d{2,3})\d{4}$/);
    if (compact7) {
      const ry = Number(compact7[1]);
      if (ry >= 20 && ry <= 160) westYear = ry + 1911;
    }
  }
  if (westYear === null && /^\d{2,3}$/.test(s)) {
    const ry = Number(s);
    if (ry >= 20 && ry <= 160) westYear = ry + 1911;
  }
  if (westYear === null || !Number.isFinite(westYear) || westYear < 1912 || westYear > nowYear + 10) return null;
  return Math.max(0, nowYear - westYear);
}

// 樓層防呆修正：
// 1. floor > 0 && floorTotal > 0 && floor > floorTotal 時自動交換（防 7F/1F 顛倒）
// 2. 欄位抓到 4F 但案名／門牌／備註明確標示 1F–3F（如一樓、二樓、三樓、1F–3F）時修正並標記 needsCheck = true
function normalizeFloorPair(rawFloor, rawFloorTotal, contextText = '') {
  let floor = toNullableNumber(rawFloor);
  let floorTotal = toNullableNumber(rawFloorTotal);
  if (floorTotal !== null && floorTotal <= 0) floorTotal = null;

  let swapped = false;
  let correctedFromContext = false;
  let needsCheck = false;

  if (floor !== null && floorTotal !== null && floor > 0 && floorTotal > 0 && floor > floorTotal) {
    const tmp = floor;
    floor = floorTotal;
    floorTotal = tmp;
    swapped = true;
  }

  if (floor === 4 && contextText) {
    const cleaned = String(contextText)
      .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
      .replace(/[\/／]\s*共?\s*\d+\s*[fF樓層]?/g, ' ')
      .replace(/共\s*[一二三四五六七八九十\d]+\s*[fF樓層]/g, ' ');
    const cnMap = { '一': 1, '二': 2, '三': 3, '四': 4 };
    let ctxFloor = null;
    const cnM = cleaned.match(/(?:^|[^一二三四五六七八九十百])([一二三四])\s*樓/);
    if (cnM && cnMap[cnM[1]]) {
      ctxFloor = cnMap[cnM[1]];
    } else {
      const numM = cleaned.match(/(?:^|[^\dBb])([1-4])\s*(?:F|f|樓)(?![\d])/);
      if (numM) ctxFloor = Number(numM[1]);
    }
    if (ctxFloor !== null && ctxFloor >= 1 && ctxFloor <= 4 && ctxFloor !== 4) {
      floor = ctxFloor;
      correctedFromContext = true;
      needsCheck = true;
    }
  }

  return {
    floor: Number.isFinite(floor) ? floor : null,
    floorTotal: Number.isFinite(floorTotal) && floorTotal > 0 ? floorTotal : null,
    swapped,
    correctedFromContext,
    needsCheck,
  };
}

// 解析總表「樓層」或地址中的樓層／總樓層（例：5/12、5F/12F、5樓/共12層、3樓之1）
function parseMasterFloorInfo(rawFloor, rawAddr = '', contextText = '') {
  const clean = (s) => String(s || '').replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0)).trim();
  const s = clean(rawFloor);
  let floor = null;
  let floorTotal = null;

  if (s) {
    // Pattern: 5/12, 5F/12F, 5樓 / 共12層, B1/12, 1-2/3
    const slashM = s.match(/([bB]?\d+)\s*(?:[-~～]\s*\d+)?\s*[fF樓層]?\s*[\/／]\s*共?\s*(\d+)\s*[fF樓層]?/);
    if (slashM) {
      floor = /^b/i.test(slashM[1]) ? -Math.abs(Number(slashM[1].slice(1))) : Number(slashM[1]);
      floorTotal = Number(slashM[2]);
    } else {
      const totM = s.match(/共\s*(\d+)\s*[fF樓層]/);
      if (totM) floorTotal = Number(totM[1]);
      const flM = s.match(/(?:^|[^\d])([bB]\d+|\d+)\s*[fF樓]/);
      if (flM) {
        floor = /^b/i.test(flM[1]) ? -Math.abs(Number(flM[1].slice(1))) : Number(flM[1]);
      } else if (/^\d{1,2}$/.test(s)) {
        floor = Number(s);
      }
    }
  }

  if (floor === null && rawAddr) {
    const a = clean(rawAddr);
    const addrFl = a.match(/(?:號|巷|弄|路|街|段)[^\d]*?(\d{1,2})\s*[fF樓]/);
    if (addrFl) floor = Number(addrFl[1]);
  }

  return normalizeFloorPair(floor, floorTotal, `${rawAddr || ''} ${contextText || ''}`.trim());
}

// 解析總表「現況格局」房數（例：3房2廳2衛、2+1房、套房→1、開放式→null）
function parseMasterRoomsCount(rawLayout) {
  const s = String(rawLayout || '').replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0)).trim();
  if (!s) return null;
  const plusM = s.match(/(\d+)\s*\+\s*(\d+)\s*房/);
  if (plusM) return Number(plusM[1]) + Number(plusM[2]);
  const numM = s.match(/(\d+)\s*房/);
  if (numM) return Number(numM[1]);
  const cnMap = { '一': 1, '二': 2, '兩': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9 };
  const cnM = s.match(/([一二兩三四五六七八九])\s*房/);
  if (cnM && cnMap[cnM[1]]) return cnMap[cnM[1]];
  if (/套房/.test(s)) return 1;
  return null;
}

function formatDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function todayStr() { return formatDate(new Date()); }
function nowIso() { return new Date().toISOString(); }
function addDays(base, days) {
  const d = base ? new Date(base + 'T00:00:00') : new Date();
  if (isNaN(d.getTime())) return todayStr();
  d.setDate(d.getDate() + days);
  return formatDate(d);
}
function diffDaysFromToday(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr + 'T00:00:00');
  if (isNaN(d.getTime())) return null;
  const t = new Date(todayStr() + 'T00:00:00');
  return Math.round((d - t) / 86400000);
}
function dueBadge(dateStr) {
  const diff = diffDaysFromToday(dateStr);
  if (diff === null) return { text: '未設日期', cls: 'tint-muted' };
  if (diff < 0) return { text: `逾期 ${Math.abs(diff)} 天`, cls: 'tint-error' };
  if (diff === 0) return { text: '今天', cls: 'tint-warning' };
  if (diff === 1) return { text: '明天', cls: 'tint-primary' };
  return { text: `${diff} 天後`, cls: 'tint-success' };
}
function parseSpecialDateParts(sd) {
  if (!sd || typeof sd !== 'object') return { year: '', month: 0, day: 0 };
  const rawY = sd.year != null ? String(sd.year).trim() : '';
  const rawM = Number(sd.month) || 0;
  const rawD = Number(sd.day) || 0;
  if (rawM >= 1 && rawM <= 12 && rawD >= 1 && rawD <= 31) {
    return { year: /^\d{4}$/.test(rawY) ? rawY : '', month: rawM, day: rawD };
  }
  const s = String(sd.date || '').trim();
  if (!s) return { year: /^\d{4}$/.test(rawY) ? rawY : '', month: rawM >= 1 && rawM <= 12 ? rawM : 0, day: rawD >= 1 && rawD <= 31 ? rawD : 0 };
  let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (m) return { year: m[1], month: Number(m[2]), day: Number(m[3]) };
  m = s.match(/^--?(\d{1,2})[-/](\d{1,2})$/);
  if (m) return { year: '', month: Number(m[1]), day: Number(m[2]) };
  m = s.match(/^(\d{1,2})[-/](\d{1,2})$/);
  if (m) return { year: '', month: Number(m[1]), day: Number(m[2]) };
  return { year: '', month: 0, day: 0 };
}
function formatSpecialDateStorage(year, month, day) {
  const m = Number(month) || 0;
  const d = Number(day) || 0;
  if (m < 1 || m > 12 || d < 1 || d > 31) return '';
  const mm = String(m).padStart(2, '0');
  const dd = String(d).padStart(2, '0');
  const y = String(year || '').trim();
  return /^\d{4}$/.test(y) ? `${y}-${mm}-${dd}` : `--${mm}-${dd}`;
}
function getNextAnnualDateDiff(month, day, baseDateStr) {
  const m = Number(month) || 0;
  const d = Number(day) || 0;
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const base = new Date((baseDateStr || todayStr()) + 'T00:00:00');
  if (isNaN(base.getTime())) return null;
  const mkDate = (yr) => {
    const maxDay = new Date(yr, m, 0).getDate();
    return new Date(yr, m - 1, Math.min(d, maxDay));
  };
  let targetYear = base.getFullYear();
  let target = mkDate(targetYear);
  let diff = Math.round((target - base) / 86400000);
  if (diff < 0) {
    targetYear += 1;
    target = mkDate(targetYear);
    diff = Math.round((target - base) / 86400000);
  }
  return { targetDate: formatDate(target), targetYear, diff };
}
function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
let __idSeq = 0;
function genId(prefix) {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `${prefix}-${crypto.randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`;
    }
  } catch (_) {}
  __idSeq += 1;
  const ts = Date.now().toString(36).toUpperCase();
  const seq = __idSeq.toString(36).toUpperCase().padStart(3, '0');
  const rnd = (Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 8)).slice(0, 6).toUpperCase();
  return `${prefix}-${ts}${seq}${rnd}`;
}
function normalizePhone(raw) {
  let s = String(raw || '').replace(/[\s\-()]/g, '');
  if (s.startsWith('+886')) s = '0' + s.slice(4);
  else if (s.startsWith('886') && s.length >= 11) s = '0' + s.slice(3);
  return s.replace(/\D/g, '');
}
const PLACEHOLDER_RE = /^(未提供|無|無資料|不明|未知|待查|待補|暫無|暫缺|略|null|none|n\/a|na|-+|—+|_+)$/i;
function cleanPlaceholder(raw) {
  const s = String(raw ?? '').trim();
  return (!s || PLACEHOLDER_RE.test(s)) ? '' : s;
}
function isValidRegNo(raw) {
  const s = cleanPlaceholder(raw);
  return Boolean(s && /\d/.test(s));
}
function normalizeAddressKey(city, district, addrRaw) {
  const fullToHalf = (str) => String(str || '').replace(/[\uff01-\uff5e]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0));
  const normTW = (str) => fullToHalf(str).replace(/\s+/g, '').replace(/臺/g, '台');
  const c = normTW(city || '台北市');
  const d = normTW(district || '');
  let a = normTW(addrRaw || '');
  if (c && a.startsWith(c)) a = a.slice(c.length);
  if (d && a.startsWith(d)) a = a.slice(d.length);
  // Normalize 3F-1 / 3f-1 / 3樓-1 into 3樓之1 for consistent dedup
  a = a.replace(/(\d+)[fF](?:[-之](\d+))?/g, (_, fl, un) => un ? `${fl}樓之${un}` : `${fl}樓`)
       .replace(/樓-(\d+)/g, '樓之$1')
       .toLowerCase();
  return `${c}|${d}|${a}`;
}
function calcUnitPrice(priceAsk, pingTotal) {
  const p = Number(priceAsk), a = Number(pingTotal);
  if (!a || a <= 0 || isNaN(p) || p <= 0) return '—';
  return `${(p / a).toFixed(1)} 萬/坪`;
}

// =========================================================================
// 3. Seed Database (All 12 Normalized Tables from v1.0 Spec)
// =========================================================================
function getSeedDb() {
  const t = todayStr();
  const now = nowIso();
  return {
    meta: { owner: '林佳麒', store: '住商不動產建國民生加盟店', updatedAt: t, schemaVersion: '1.0' },
    communities: [
      {
        id: 'M-0001',
        title: '興安華城',
        aliases: ['興安華城社區'],
        district: '中山區',
        addressRange: '復興北路190巷',
        addressRanges: ['復興北路190巷'],
        shift: '日／夜班',
        mailDrop: '可投信',
        contactIds: ['C-0006'],
        totalUnits: 180,
        builtYear: '民國85年',
        priceRangeNote: '近期實價約 88–96 萬/坪，高樓層較具溢價',
        status: '重點經營(可投信)',
        note: '持續追蹤社區實價行情與委售動態，定期投遞社區行情單。',
        createdAt: now, updatedAt: now, archivedAt: null,
      },
    ],
    contacts: [
      {
        id: 'C-0001',
        name: '黃先生（範例共有屋主）',
        alias: '天祥路大黃',
        phones: [{ label: '手機', raw: '0911-222-333', phoneKey: '0911222333' }],
        lineId: 'huang_tianxiang',
        lineStatus: '已加好友',
        email: '',
        mailAddress: '中正區南海路2巷',
        manualRoles: ['屋主'],
        companyTitle: '',
        contactPermission: '正常聯絡',
        preferredChannel: 'LINE優先',
        contactWindowNote: '平日晚上 7 點後方便',
        referredByContactId: '',
        referralNote: '謄本開發取得聯絡',
        relatedContacts: [
          { targetContactId: 'C-0002', relationType: '兄弟姊妹', direction: '雙向', hasPOA: false, authDocNote: '尚未提供授權書，賣屋需兩人共同簽署' },
        ],
        careTier: '重點經營',
        careCycleDays: 60,
        specialDate: '',
        note: '對價格較堅持，在意同巷競品開價。',
        createdAt: now, updatedAt: now, archivedAt: null,
      },
      {
        id: 'C-0002',
        name: '黃小姐（範例共有屋主）',
        alias: '',
        phones: [],
        lineId: '',
        lineStatus: '不明',
        email: '',
        mailAddress: '大安區和平東路二段',
        manualRoles: ['屋主'],
        companyTitle: '',
        contactPermission: '正常聯絡',
        preferredChannel: '僅寄信',
        contactWindowNote: '',
        referredByContactId: '',
        referralNote: '謄本登載共有持分人',
        relatedContacts: [],
        careTier: '無定期關懷',
        careCycleDays: 0,
        specialDate: '',
        note: '持有 1/2 持分，目前尚未取得電話。',
        createdAt: now, updatedAt: now, archivedAt: null,
      },
      {
        id: 'C-0003',
        name: '陳先生（範例VIP買方）',
        alias: '陳大哥-換屋',
        phones: [
          { label: '手機', raw: '0912-345-678', phoneKey: '0912345678' },
          { label: '公司', raw: '02-2712-8899#205', phoneKey: '0227128899205' },
        ],
        lineId: 'chen_vip88',
        lineStatus: '已加好友',
        email: '',
        mailAddress: '松山區民生東路四段',
        manualRoles: ['買方', '介紹人／親友'],
        companyTitle: '科技業主管',
        contactPermission: '正常聯絡',
        preferredChannel: 'LINE優先',
        contactWindowNote: '午休或下班後回覆最快',
        referredByContactId: 'C-0004',
        referralNote: '2025成交客戶林先生介紹',
        relatedContacts: [],
        careTier: 'VIP核心',
        careCycleDays: 60,
        specialDates: [{ date: '1984-05-12', note: '本人生日' }],
        note: '喜歡高樓層採光好，一定要坡平車位。',
        createdAt: now, updatedAt: now, archivedAt: null,
      },
      {
        id: 'C-0004',
        name: '林先生（範例老屋主／介紹人）',
        alias: '林哥',
        phones: [{ label: '手機', raw: '0928-777-666', phoneKey: '0928777666' }],
        lineId: '',
        lineStatus: '已加好友',
        email: '',
        mailAddress: '中山區建國北路二段',
        manualRoles: ['屋主', '介紹人／親友'],
        companyTitle: '',
        contactPermission: '正常聯絡',
        preferredChannel: '電話',
        contactWindowNote: '周末方便聊天',
        referredByContactId: '',
        referralNote: '既有成交客戶',
        relatedContacts: [],
        careTier: 'VIP核心',
        careCycleDays: 60,
        specialDates: [{ date: '1976-12-28', note: '本人生日' }],
        note: '已介紹陳先生與另一位朋友，是高價值轉介紹節點。',
        createdAt: now, updatedAt: now, archivedAt: null,
      },
      {
        id: 'C-0005',
        name: '張學姐（範例友店配案）',
        alias: '友店小張',
        phones: [{ label: '手機', raw: '0933-111-222', phoneKey: '0933111222' }],
        lineId: 'chang_agent',
        lineStatus: '已加好友',
        email: '',
        mailAddress: '',
        manualRoles: ['同業配案'],
        companyTitle: '友好加盟店・業務主任',
        contactPermission: '正常聯絡',
        preferredChannel: 'LINE優先',
        contactWindowNote: '',
        referredByContactId: '',
        referralNote: '區域聯賣群組認識',
        relatedContacts: [],
        careTier: '重點經營',
        careCycleDays: 90,
        specialDate: '',
        note: '常有南京復興周邊兩房坡平配案。',
        createdAt: now, updatedAt: now, archivedAt: null,
      },
      {
        id: 'C-0006',
        name: '興安華城王總幹事（範例）',
        alias: '',
        phones: [{ label: '管理室', raw: '02-2515-0000', phoneKey: '0225150000' }],
        lineId: '',
        lineStatus: '未加',
        email: '',
        mailAddress: '復興北路190巷',
        manualRoles: ['社區窗口'],
        companyTitle: '興安華城管委會',
        contactPermission: '正常聯絡',
        preferredChannel: '面訪',
        contactWindowNote: '平日白天在班',
        referredByContactId: '',
        referralNote: '社區駐點拜訪',
        relatedContacts: [],
        careTier: '一般人脈',
        careCycleDays: 90,
        specialDate: '',
        note: '態度友善，同意將行情單放信箱旁架子。',
        createdAt: now, updatedAt: now, archivedAt: null,
      },
      {
        id: 'C-0007',
        name: '趙先生（範例拒聯名單）',
        alias: '',
        phones: [{ label: '手機', raw: '0955-000-999', phoneKey: '0955000999' }],
        lineId: '',
        lineStatus: '未加',
        email: '',
        mailAddress: '中山區松江路',
        manualRoles: ['屋主'],
        companyTitle: '',
        contactPermission: '明確拒聯',
        preferredChannel: '僅寄信',
        contactWindowNote: '已明確表達勿再致電開發',
        referredByContactId: '',
        referralNote: '先前電話開發',
        relatedContacts: [],
        careTier: '無定期關懷',
        careCycleDays: 0,
        specialDate: '',
        note: '示範資料：驗證「明確拒聯」先於優先級過濾，不會出現主動開發提醒。',
        createdAt: now, updatedAt: now, archivedAt: null,
      },
    ],
    houses: [
      {
        id: 'H-0001',
        buildingRegNo: '04383-000',
        landRegNo: '0309-0002',
        city: '台北市',
        district: '中山區',
        addressRaw: '天祥路48巷3號1樓',
        addressKey: normalizeAddressKey('台北市', '中山區', '天祥路48巷3號1樓'),
        communityId: '',
        title: '天祥路48巷3號（1樓收租／店住潛力）',
        buildingType: '公寓',
        pingMain: 10.76, pingSub: 0, pingTotal: 10.76, pingLand: 5.65,
        parkingType: '無', parkingNote: '',
        builtDate: '民國56年04月', zoning: '第四種住宅區',
        owners: [
          { contactId: 'C-0001', shareRatio: '1/2', isPrimary: true, contactStatus: '聯繫中', note: '主要接洽窗' },
          { contactId: 'C-0002', shareRatio: '1/2', isPrimary: false, contactStatus: '尚未聯繫', note: '待補電話' },
        ],
        ownerMailAddress: '中正區南海路2巷',
        acquiredNote: '繼承取得年份待複查；需確認是否適用舊制或房地合一（人工判讀）。',
        transcriptDate: '2024-12-03',
        archiveRef: '1131203台北市中山區天祥路48巷3號.pdf｜同巷競品 YC1232651',
        createdAt: now, updatedAt: now, archivedAt: null,
      },
      {
        id: 'H-0002',
        buildingRegNo: '05521-003',
        landRegNo: '0412-0010',
        city: '台北市',
        district: '中山區',
        addressRaw: '復興北路190巷13號15樓之5',
        addressKey: normalizeAddressKey('台北市', '中山區', '復興北路190巷13號15樓之5'),
        communityId: 'M-0001',
        title: '興安華城 15F-5（復興北路190巷13號）',
        buildingType: '電梯大樓',
        pingMain: 22.5, pingSub: 2.1, pingTotal: 31.2, pingLand: 4.8,
        parkingType: '坡平', parkingNote: 'B2 坡平車位 1 位',
        builtDate: '民國85年', zoning: '住三之二',
        owners: [],
        ownerMailAddress: '永和保生路',
        acquiredNote: '推算持有逾 6 年；是否曾辦贈與／重購退稅仍待與屋主確認（人工判讀）。',
        transcriptDate: '2026-11-19',
        archiveRef: '興安華城實價登錄分析檔',
        createdAt: now, updatedAt: now, archivedAt: null,
      },
      {
        id: 'H-0003',
        buildingRegNo: '',
        landRegNo: '',
        city: '台北市',
        district: '中山區',
        addressRaw: '民生東路三段88巷12號11樓',
        addressKey: normalizeAddressKey('台北市', '中山區', '民生東路三段88巷12號11樓'),
        communityId: 'M-0001',
        title: '民生東路三段・高樓層採光三房（範例）',
        buildingType: '電梯大樓',
        pingMain: 23.4, pingSub: 2.5, pingTotal: 32.8, pingLand: 5.1,
        parkingType: '坡平', parkingNote: 'B1 坡平',
        builtDate: '民國88年', zoning: '住三',
        owners: [{ contactId: 'C-0004', shareRatio: '1/1', isPrimary: true, contactStatus: '已接洽', note: '老客戶委託' }],
        ownerMailAddress: '中山區建國北路二段',
        acquiredNote: '屋主自住逾 10 年，實際稅負由代書試算確認。',
        transcriptDate: addDays(t, -20),
        archiveRef: '範例案件',
        createdAt: now, updatedAt: now, archivedAt: null,
      },
      {
        id: 'H-0004',
        buildingRegNo: '',
        landRegNo: '',
        city: '台北市',
        district: '中山區',
        addressRaw: '復興北路200號8樓之2',
        addressKey: normalizeAddressKey('台北市', '中山區', '復興北路200號8樓之2'),
        communityId: '',
        title: '南京復興捷運・質感兩房含坡平（範例配案）',
        buildingType: '電梯大樓',
        pingMain: 20.5, pingSub: 1.8, pingTotal: 34.0, pingLand: 4.2,
        parkingType: '坡平', parkingNote: 'B2 坡平',
        builtDate: '民國102年', zoning: '住三之二',
        owners: [],
        ownerMailAddress: '',
        acquiredNote: '',
        transcriptDate: '',
        archiveRef: '友店配案',
        createdAt: now, updatedAt: now, archivedAt: null,
      },
    ],
    devCases: [
      {
        id: 'DV-0001',
        houseId: 'H-0001',
        devSource: '謄本開發',
        status: 'A・重點開發',
        ownerMotivation: '中',
        estPriceAsk: 3368,
        competitorRef: 'YC1232651',
        competitorPrice: 3368,
        promotedListingId: '',
        closedReason: '',
        note: '對照同巷一樓收租案開價，第二輪準備強調稅務與共有處分協助。',
        createdAt: now, updatedAt: now, archivedAt: null,
      },
      {
        id: 'DV-0002',
        houseId: 'H-0002',
        devSource: '社區投信',
        status: 'A・重點開發',
        ownerMotivation: '中',
        estPriceAsk: 2880,
        competitorRef: '',
        competitorPrice: 0,
        promotedListingId: '',
        closedReason: '',
        note: '示範並存情境：同事已有公司 Listing，我同時經營屋主確認合作空間。',
        createdAt: now, updatedAt: now, archivedAt: null,
      },
    ],
    letterHistory: [
      {
        id: 'LH-0001',
        devCaseId: 'DV-0001',
        houseId: 'H-0001',
        round: 1,
        sentAt: addDays(t, -25),
        sentAddress: '中正區南海路2巷',
        templateVersion: '初訪行情-v1',
        replied: false,
        responseNote: '未回電，準備寄第二輪',
        createdAt: now,
      },
      {
        id: 'LH-0002',
        devCaseId: 'DV-0002',
        houseId: 'H-0002',
        round: 1,
        sentAt: addDays(t, -22),
        sentAddress: '永和保生路',
        templateVersion: '社區實價-v2',
        replied: true,
        responseNote: '屋主有回訊問最近成交行情',
        createdAt: now,
      },
    ],
    listings: [
      {
        id: 'L-0001',
        houseId: 'H-0003',
        source: '個人',
        sourceRefId: '',
        sourceDevCaseId: '',
        contractType: '專任',
        contractStart: addDays(t, -81),
        contractEnd: addDays(t, 9), // ≤14 天觸發 P0 委託到期！
        priceAskOriginal: 3150,
        priceAsk: 2950,
        priceBottom: 2780, // 內部參考底價（私密欄位）
        priceBottomSource: '屋主委託書',
        priceBottomConfidence: '書面確認',
        status: '收斡議價中',
        viewingRule: '專任鑰匙在店，提前 2 小時預約',
        externalRef: '591-DEMO-01',
        closedDate: '', closedPrice: 0, closedNote: '',
        createdAt: now, updatedAt: now, archivedAt: null,
      },
      {
        id: 'L-0002',
        houseId: 'H-0002', // 與 DV-0002 共用 H-0002，觸發並存衝突警示！
        source: '公司',
        sourceRefId: 'C-0005',
        sourceDevCaseId: '',
        contractType: '一般',
        contractStart: addDays(t, -30),
        contractEnd: addDays(t, 60),
        priceAskOriginal: 2880,
        priceAsk: 2880,
        priceBottom: 2720, // 同事口頭告知內部參考（不具對外議價授權）
        priceBottomSource: '同事告知',
        priceBottomConfidence: '口頭參考',
        status: '銷售中',
        viewingRule: '需先聯繫承辦確認屋主在宅時間',
        externalRef: 'CO-8821',
        closedDate: '', closedPrice: 0, closedNote: '',
        createdAt: now, updatedAt: now, archivedAt: null,
      },
      {
        id: 'L-0003',
        houseId: 'H-0004',
        source: '配案',
        sourceRefId: 'C-0005',
        sourceDevCaseId: '',
        contractType: '未提供',
        contractStart: addDays(t, -14),
        contractEnd: '',
        priceAskOriginal: 3250,
        priceAsk: 2980, // 降價後新符合陳先生 3000 萬預算！
        priceBottom: 0,
        priceBottomSource: '尚未確認',
        priceBottomConfidence: '待查證',
        status: '銷售中',
        viewingRule: '平日晚上可配合友店借鑰匙帶看',
        externalRef: 'PT-3309',
        closedDate: '', closedPrice: 0, closedNote: '',
        createdAt: now, updatedAt: now, archivedAt: null,
      },
    ],
    priceHistory: [
      { id: 'PH-0001', listingId: 'L-0001', changedAt: addDays(t, -10), oldPrice: 3150, newPrice: 2950, reason: '配合年前買氣調整開價' },
      { id: 'PH-0002', listingId: 'L-0003', changedAt: addDays(t, -2), oldPrice: 3250, newPrice: 2980, reason: '友店回報降價 270 萬，新符合 3000 萬買方！' },
    ],
    buyerDemands: [
      {
        id: 'D-0001',
        buyerContactId: 'C-0003',
        source: '個人',
        partnerContactId: '',
        prefDistricts: ['中山區'],
        prefTypes: ['電梯大樓'],
        budgetMax: 3000,
        budgetFlexPct: 10,
        minPingMain: 20,
        layout: '2~3房',
        parkingPref: '必備坡平',
        purpose: '換屋',
        mustHave: '高樓層、採光佳、坡平車位',
        dealBreaker: '不要頂加、不要 4 樓',
        status: '急尋積極',
        closedListingId: '', closedReason: '',
        createdAt: now, updatedAt: now, archivedAt: null,
      },
      {
        id: 'D-0002',
        buyerContactId: 'C-0005',
        source: '配案',
        partnerContactId: 'C-0005',
        prefDistricts: ['中山區', '松山區'],
        prefTypes: ['電梯大樓'],
        budgetMax: 3050,
        budgetFlexPct: 8,
        minPingMain: 21,
        layout: '3房',
        parkingPref: '坡平或機械皆可',
        purpose: '換屋',
        mustHave: '近捷運佳',
        dealBreaker: '',
        status: '正常看屋',
        closedListingId: '', closedReason: '',
        createdAt: now, updatedAt: now, archivedAt: null,
      },
    ],
    matches: [
      {
        id: 'MT-0001',
        listingId: 'L-0001',
        demandId: 'D-0001',
        stage: '出價／斡旋',
        viewingDate: addDays(t, -3),
        feedback: '陳先生非常喜歡採光與坡平動線，已下斡旋金議價。',
        skipReason: '',
        createdAt: now, updatedAt: now,
      },
    ],
    offerHistory: [
      {
        id: 'OF-0001',
        matchId: 'MT-0001',
        listingId: 'L-0001',
        demandId: 'D-0001',
        offerDate: addDays(t, -1),
        offerPrice: 2750,
        offerType: '斡旋金',
        result: '議價中',
        counterPrice: 2850,
        note: '買方最多可拉到 2800，約今晚回覆屋主',
        createdAt: now,
      },
    ],
    activityLogs: [
      {
        id: 'AL-0001', date: '2024-12-03', type: '調閱謄本／實價', direction: '內部紀錄',
        note: '調閱建物謄本，確認加強磚造1樓10.76坪、土地5.65坪。',
        contactIds: ['C-0001', 'C-0002'], houseId: 'H-0001', refType: 'devCase', refId: 'DV-0001', isSystem: false, createdAt: now,
      },
      {
        id: 'AL-0002', date: addDays(t, -3), type: '買方帶看', direction: '主動聯繫',
        note: '帶看民生東路三段高樓層三房，陳先生對坡平車位與採光滿意。',
        contactIds: ['C-0003'], houseId: 'H-0003', refType: 'match', refId: 'MT-0001', isSystem: false, createdAt: now,
      },
      {
        id: 'AL-0003', date: addDays(t, -1), type: '出價斡旋', direction: '主動聯繫',
        note: '收斡旋金出價 2,750 萬，林屋主初步還價 2,850 萬。',
        contactIds: ['C-0003', 'C-0004'], houseId: 'H-0003', refType: 'match', refId: 'MT-0001', isSystem: false, createdAt: now,
      },
      {
        id: 'AL-0004', date: addDays(t, -12), type: '節日問候／行情', direction: '主動聯繫',
        note: '傳送民生社區近季成交均價表給林先生參考。',
        contactIds: ['C-0004'], houseId: '', refType: 'contact', refId: 'C-0004', isSystem: false, createdAt: now,
      },
    ],
    reminders: [
      {
        id: 'R-0001', sourceType: 'match', sourceId: 'MT-0001', kind: 'offer_followup',
        dedupKey: 'match:MT-0001:offer_followup',
        title: '民生東路三段三房：追蹤陳先生 2,750 萬斡旋回覆',
        dueDate: t, contactIds: ['C-0003', 'C-0004'], isContractObligation: false,
        status: 'open', snoozeCount: 0, originLogId: 'AL-0003', completedAt: null, createdAt: now, updatedAt: now,
      },
      {
        id: 'R-0002', sourceType: 'listing', sourceId: 'L-0001', kind: 'contract_expiring',
        dedupKey: 'listing:L-0001:contract_expiring',
        title: '民生東路三段三房：專任委託 9 天後到期，洽談續簽',
        dueDate: t, contactIds: ['C-0004'], isContractObligation: true,
        status: 'open', snoozeCount: 0, originLogId: '', completedAt: null, createdAt: now, updatedAt: now,
      },
      {
        id: 'R-0003', sourceType: 'demand', sourceId: 'D-0001', kind: 'demand_check',
        dedupKey: 'demand:D-0001:demand_check',
        title: '陳先生：例行確認購屋需求（應被 P0 斡旋提醒收斂！）',
        dueDate: t, contactIds: ['C-0003'], isContractObligation: false,
        status: 'open', snoozeCount: 0, originLogId: '', completedAt: null, createdAt: now, updatedAt: now,
      },
      {
        id: 'R-0004', sourceType: 'devCase', sourceId: 'DV-0001', kind: 'letter_next_round',
        dedupKey: 'devCase:DV-0001:letter_next_round',
        title: '天祥路48巷3號：寄出第 2 輪開發信',
        dueDate: addDays(t, -2), contactIds: ['C-0001'], isContractObligation: false,
        status: 'open', snoozeCount: 3, originLogId: '', completedAt: null, createdAt: now, updatedAt: now,
      },
      {
        id: 'R-0005', sourceType: 'community', sourceId: 'M-0001', kind: 'community_visit',
        dedupKey: 'community:M-0001:community_visit',
        title: '興安華城：投遞本月實價行情單並拜訪總幹事',
        dueDate: t, contactIds: ['C-0006'], isContractObligation: false,
        status: 'open', snoozeCount: 0, originLogId: '', completedAt: null, createdAt: now, updatedAt: now,
      },
      {
        id: 'R-0006', sourceType: 'contact', sourceId: 'C-0004', kind: 'vip_care',
        dedupKey: 'contact:C-0004:vip_care',
        title: '林先生（VIP介紹人）：12 月生日與老客戶關懷',
        dueDate: t, contactIds: ['C-0004'], isContractObligation: false,
        status: 'open', snoozeCount: 0, originLogId: '', completedAt: null, createdAt: now, updatedAt: now,
      },
      {
        id: 'R-0007', sourceType: 'contact', sourceId: 'C-0007', kind: 'dev_followup',
        dedupKey: 'contact:C-0007:dev_followup',
        title: '趙先生：主動電話開發（此筆會被明確拒聯規則自動過濾）',
        dueDate: addDays(t, -1), contactIds: ['C-0007'], isContractObligation: false,
        status: 'open', snoozeCount: 0, originLogId: '', completedAt: null, createdAt: now, updatedAt: now,
      },
      {
        id: 'R-0008', sourceType: 'listing', sourceId: 'L-0003', kind: 'price_drop_notify',
        dedupKey: 'listing:L-0003:price_drop_notify',
        title: '南京復興兩房降價至 2,980 萬：通知新符合買方（陳先生）',
        dueDate: t, contactIds: ['C-0005'], isContractObligation: false,
        status: 'open', snoozeCount: 0, originLogId: '', completedAt: null, createdAt: now, updatedAt: now,
      },
    ],
  };
}

function getEmptyDb() {
  return {
    meta: { owner: db?.meta?.owner || '林佳麒', store: db?.meta?.store || '住商不動產建國民生加盟店', updatedAt: todayStr(), schemaVersion: '1.0' },
    communities: [],
    contacts: [],
    houses: [],
    devCases: [],
    letterHistory: [],
    listings: [],
    priceHistory: [],
    buyerDemands: [],
    matches: [],
    offerHistory: [],
    activityLogs: [],
    reminders: [],
  };
}

function pruneOrphanedActivityLogs(d) {
  if (!Array.isArray(d.activityLogs)) { d.activityLogs = []; return d; }
  const live = {
    contact: new Set((d.contacts || []).map((x) => x.id)),
    house: new Set((d.houses || []).map((x) => x.id)),
    devCase: new Set((d.devCases || []).map((x) => x.id)),
    listing: new Set((d.listings || []).map((x) => x.id)),
    demand: new Set((d.buyerDemands || []).map((x) => x.id)),
    match: new Set((d.matches || []).map((x) => x.id)),
    community: new Set((d.communities || []).map((x) => x.id)),
  };
  d.activityLogs = d.activityLogs.filter((log) => {
    if (!log || typeof log !== 'object') return false;
    if (Array.isArray(log.contactIds)) {
      log.contactIds = log.contactIds.filter((cid) => live.contact.has(cid));
    } else {
      log.contactIds = [];
    }
    if (log.houseId && !live.house.has(log.houseId)) {
      log.houseId = '';
    }
    if (log.communityId && !live.community.has(log.communityId)) {
      log.communityId = '';
    }
    if (log.listingId && !live.listing.has(log.listingId)) {
      log.listingId = '';
    }
    if (log.refType && log.refId && live[log.refType] && !live[log.refType].has(log.refId)) {
      log.refType = '';
      log.refId = '';
    }
    const hasLiveContact = log.contactIds.length > 0;
    const hasLiveHouse = Boolean(log.houseId);
    const hasLiveComm = Boolean(log.communityId);
    const hasLiveListing = Boolean(log.listingId);
    const hasLiveRef = Boolean(log.refId && log.refType && live[log.refType]?.has(log.refId));
    const hasLiveScout = Boolean(log.refType === 'scoutMission' && (log.refId || log.scoutMissionId));
    const hasLiveLinkedRef = Array.isArray(log.linkedRefs) && log.linkedRefs.some((r) => (
      r && r.id && ((r.type === 'scoutMission') || (live[r.type] && live[r.type].has(r.id)))
    ));
    return hasLiveContact || hasLiveHouse || hasLiveComm || hasLiveListing || hasLiveRef || hasLiveScout || hasLiveLinkedRef;
  });
  return d;
}

// =========================================================================
// 2.6 v2.0.0 統一流水編號引擎（C / U / A / AT / S / M 與 {C}-A/B/C 缺位補齊）
// =========================================================================
function normalizeContactPermission(val) {
  const s = String(val || '').trim();
  if (s === '正常聯絡' || s === '啟用') return '啟用';
  if (s === '暫停聯繫' || s === '暫緩') return '暫緩';
  if (s === '封存') return '封存';
  if (s === '明確拒聯' || s === '勿擾') return '勿擾';
  return '啟用';
}

function normalizeCareTier(val) {
  const s = String(val || '').trim();
  if (s === '無定期關懷' || s === '無定聯繫') return '無定聯繫';
  if (CARE_TIERS.includes(s)) return s;
  return '一般人脈';
}

function formatSeqCode(prefix, num) {
  const n = Math.max(1, Number(num) || 1);
  return `${prefix}${String(n).padStart(3, '0')}`;
}

function parseSeqCodeNum(code, prefix) {
  const s = String(code || '').trim();
  const re = new RegExp(`^${prefix}(\\d+)$`);
  const m = s.match(re);
  return m ? Number(m[1]) : 0;
}

function demandIdxToLetters(idx) {
  let n = Math.max(0, Number(idx) || 0);
  let out = '';
  while (true) {
    out = String.fromCharCode(65 + (n % 26)) + out;
    n = Math.floor(n / 26) - 1;
    if (n < 0) break;
  }
  return out;
}

function allocateDemandCode(buyerContactId, targetDb = null, excludeDemandId = '') {
  const d = targetDb || (typeof db !== 'undefined' ? db : null);
  if (!d || !buyerContactId) return '';
  const contact = (d.contacts || []).find((c) => c.id === buyerContactId);
  const baseCode = String(contact?.code || '').trim();
  if (!baseCode) return '';
  const used = new Set();
  const prefix = `${baseCode}-`;
  (d.buyerDemands || []).forEach((dm) => {
    if (!dm || dm.id === excludeDemandId || dm.buyerContactId !== buyerContactId) return;
    const c = String(dm.code || '').trim();
    if (c.startsWith(prefix)) {
      const suf = c.slice(prefix.length);
      if (/^[A-Z]+$/.test(suf)) used.add(suf);
    }
  });
  for (let i = 0; i < 702; i++) {
    const letters = demandIdxToLetters(i);
    if (!used.has(letters)) return `${prefix}${letters}`;
  }
  return `${prefix}${used.size + 1}`;
}

function getHouseDisplayCode(h, targetDb = null) {
  if (!h) return '';
  if (h.code) return h.code;
  if (h.tempCode) return h.tempCode;
  const d = targetDb || (typeof db !== 'undefined' ? db : null);
  if (d) {
    const dv = (d.devCases || []).find((x) => x.houseId === h.id && x.code);
    if (dv?.code) return dv.code;
  }
  return '';
}

function ensureEntityCodes(d) {
  if (!d || typeof d !== 'object') return d;
  if (!d.meta || typeof d.meta !== 'object') d.meta = {};
  const seq = (d.meta.codeSeq && typeof d.meta.codeSeq === 'object') ? d.meta.codeSeq : {};
  ['C', 'U', 'A', 'AT', 'S'].forEach((p) => { seq[p] = Math.max(0, Number(seq[p]) || 0); });

  const chronoOrder = (arr) => [...(arr || [])].sort((a, b) => {
    const ca = String(a?.createdAt || '');
    const cb = String(b?.createdAt || '');
    return ca.localeCompare(cb);
  });

  // 1) C 人員表 -> C001...（超過 999 自然往左進位 C1000）
  (d.contacts || []).forEach((c) => { seq.C = Math.max(seq.C, parseSeqCodeNum(c?.code, 'C')); });
  chronoOrder(d.contacts).forEach((c) => {
    if (c && !parseSeqCodeNum(c.code, 'C')) {
      seq.C += 1;
      c.code = formatSeqCode('C', seq.C);
    }
  });

  // 2) U 單位表 -> U001...
  (d.communities || []).forEach((u) => { seq.U = Math.max(seq.U, parseSeqCodeNum(u?.code, 'U')); });
  chronoOrder(d.communities).forEach((u) => {
    if (u && !parseSeqCodeNum(u.code, 'U')) {
      seq.U += 1;
      u.code = formatSeqCode('U', seq.U);
    }
  });

  // 3) AT 開發單（暫存物件）-> AT001...
  (d.devCases || []).forEach((dv) => { seq.AT = Math.max(seq.AT, parseSeqCodeNum(dv?.code, 'AT')); });
  chronoOrder(d.devCases).forEach((dv) => {
    if (dv && !parseSeqCodeNum(dv.code, 'AT')) {
      seq.AT += 1;
      dv.code = formatSeqCode('AT', seq.AT);
    }
  });

  // 4) S 銷售單 -> S001...
  (d.listings || []).forEach((l) => { seq.S = Math.max(seq.S, parseSeqCodeNum(l?.code, 'S')); });
  chronoOrder(d.listings).forEach((l) => {
    if (l && !parseSeqCodeNum(l.code, 'S')) {
      seq.S += 1;
      l.code = formatSeqCode('S', seq.S);
    }
  });

  // 5) A 物件表（正式主檔）-> A001...；僅存在開發單者先持 tempCode = AT001，簽回進入銷售即升級 A 編號
  const listedHouseIds = new Set((d.listings || []).map((l) => l.houseId).filter(Boolean));
  const devCodeByHouse = new Map();
  (d.devCases || []).forEach((dv) => {
    if (dv?.houseId && dv.code && !devCodeByHouse.has(dv.houseId)) devCodeByHouse.set(dv.houseId, dv.code);
  });
  (d.houses || []).forEach((h) => { seq.A = Math.max(seq.A, parseSeqCodeNum(h?.code, 'A')); });
  chronoOrder(d.houses).forEach((h) => {
    if (!h) return;
    if (devCodeByHouse.has(h.id) && !h.tempCode) {
      h.tempCode = devCodeByHouse.get(h.id);
    }
    const isDevOnly = devCodeByHouse.has(h.id) && !listedHouseIds.has(h.id);
    if (!isDevOnly && !parseSeqCodeNum(h.code, 'A')) {
      seq.A += 1;
      h.code = formatSeqCode('A', seq.A);
    }
  });

  // 6) 購屋需求 -> {C001}-A/B/C（非流水號・缺位補齊規則）
  const contactCodeById = new Map((d.contacts || []).map((c) => [c.id, c.code || '']));
  chronoOrder(d.buyerDemands).forEach((dm) => {
    if (!dm || !dm.buyerContactId) return;
    const baseCode = contactCodeById.get(dm.buyerContactId) || '';
    if (!baseCode) return;
    const validRe = new RegExp(`^${baseCode}-[A-Z]+$`);
    if (!validRe.test(String(dm.code || '').trim())) {
      dm.code = allocateDemandCode(dm.buyerContactId, d, dm.id);
    }
  });

  d.meta.codeSeq = seq;
  return d;
}

function normalizeListingBottomMeta(d) {
  if (!d.meta || typeof d.meta !== 'object') d.meta = {};
  if (!d.meta.masterSyncKeepDecisions || typeof d.meta.masterSyncKeepDecisions !== 'object' || Array.isArray(d.meta.masterSyncKeepDecisions)) {
    d.meta.masterSyncKeepDecisions = {};
  }
  const listingById = new Map((d.listings || []).map((l) => [l.id, l]));
  const commIdSet = new Set((d.communities || []).map((c) => c.id));
  (d.listings || []).forEach((l) => {
    if (!l.priceBottomSource) l.priceBottomSource = l.source === '個人' ? '屋主委託書' : (l.source === '公司' ? '同事告知' : '尚未確認');
    if (!l.priceBottomConfidence) l.priceBottomConfidence = l.source === '個人' && l.priceBottom > 0 ? '書面確認' : '待查證';
    if (typeof l.internalNote !== 'string') l.internalNote = '';
    if (typeof l.priceLocked !== 'boolean') l.priceLocked = false;
    if (!Array.isArray(l.valuationSnapshots)) l.valuationSnapshots = [];
    else if (l.valuationSnapshots.length > 12) l.valuationSnapshots = l.valuationSnapshots.slice(0, 12);
  });
  (d.buyerDemands || []).forEach((dm) => {
    if (typeof dm.isExternalBuyer !== 'boolean') {
      dm.isExternalBuyer = dm.source === '配案';
    }
    dm.source = dm.isExternalBuyer ? '配案' : '個人';
    if (!DEMAND_URGENCIES.includes(dm.urgency)) dm.urgency = '中';
    if (typeof dm.roadKeywords !== 'string') dm.roadKeywords = '';
    dm.maxAge = toNullableNumber(dm.maxAge);
    dm.roomsMin = toNullableNumber(dm.roomsMin);
    dm.roomsMax = toNullableNumber(dm.roomsMax);
    dm.sizeMin = toNullableNumber(dm.sizeMin);
    dm.sizeMax = toNullableNumber(dm.sizeMax);
    dm.downPayment = toNullableNumber(dm.downPayment);
    if (!Array.isArray(dm.floorAvoid)) dm.floorAvoid = [];
    else dm.floorAvoid = [...new Set(dm.floorAvoid.filter((x) => FLOOR_AVOID_OPTIONS.includes(x)))];
  });
  (d.devCases || []).forEach((dv) => {
    if (typeof dv.ownerName !== 'string') dv.ownerName = '';
    if (typeof dv.competitorUrl !== 'string') dv.competitorUrl = '';
    if (!Array.isArray(dv.competitorUrls)) {
      dv.competitorUrls = dv.competitorUrl.trim() ? [dv.competitorUrl.trim()] : [];
    } else {
      dv.competitorUrls = dv.competitorUrls.map((u) => String(u || '').trim()).filter(Boolean);
    }
    dv.competitorUrl = dv.competitorUrls[0] || '';
    if (!Array.isArray(dv.scoutMissionRefs)) {
      dv.scoutMissionRefs = [];
    } else {
      dv.scoutMissionRefs = dv.scoutMissionRefs
        .filter((r) => r && (r.missionId || r.id))
        .map((r) => ({
          missionId: String(r.missionId || r.id || '').trim(),
          id: String(r.id || r.missionId || '').trim(),
          date: String(r.date || '').trim(),
          title: String(r.title || '').trim(),
          type: String(r.type || '').trim(),
          primaryLocation: String(r.primaryLocation || '').trim(),
          folderUrl: String(r.folderUrl || '').trim(),
          linkedAt: String(r.linkedAt || '').trim(),
        }));
    }
  });
  (d.houses || []).forEach((h) => {
    if (!h.city) h.city = '台北市';
    if (!h.district) h.district = '中山區';
    if (h.buildingRegNo && !isValidRegNo(h.buildingRegNo)) h.buildingRegNo = '';
    if (h.builtDate) h.builtDate = cleanPlaceholder(h.builtDate);
    // Smoothly merge legacy string floor/unit (e.g. "15F-5") into addressRaw and parse structured floor/floorTotal
    const rawFloorStr = typeof h.floor === 'string' ? h.floor.trim() : '';
    const legacyPos = String(h.unit || (/[樓fF層]/.test(rawFloorStr) ? rawFloorStr : '')).trim();
    if (legacyPos && h.addressRaw && !/[樓fF]/.test(h.addressRaw)) {
      const prettyPos = legacyPos.replace(/(\d+)[fF](?:[-之](\d+))?/g, (_, fl, un) => un ? `${fl}樓之${un}` : `${fl}樓`);
      h.addressRaw = `${h.addressRaw}${prettyPos}`;
    }
    const floorCtx = `${h.title || ''} ${h.addressRaw || ''} ${h.note || ''}`.trim();
    if (rawFloorStr && !/^-?\d+$/.test(rawFloorStr)) {
      const parsedFl = parseMasterFloorInfo(rawFloorStr, h.addressRaw, floorCtx);
      h.floor = parsedFl.floor;
      if (toNullableNumber(h.floorTotal) === null && parsedFl.floorTotal !== null) {
        h.floorTotal = parsedFl.floorTotal;
      }
    } else {
      h.floor = toNullableNumber(h.floor);
    }
    const normFl = normalizeFloorPair(h.floor, h.floorTotal, floorCtx);
    h.floor = normFl.floor;
    h.floorTotal = normFl.floorTotal;
    h.rooms = toNullableNumber(h.rooms);
    if (h.hasElevator === true) h.hasElevator = '有';
    else if (h.hasElevator === false) h.hasElevator = '無';
    else if (!ELEVATOR_OPTIONS.includes(h.hasElevator)) h.hasElevator = '';
    h.addressKey = normalizeAddressKey(h.city, h.district, h.addressRaw);
    if (!Array.isArray(h.owners)) h.owners = [];
    if (!Array.isArray(h.relatedContacts)) h.relatedContacts = [];
  });
  (d.communities || []).forEach((cm) => {
    if (!cm.entityType || !COMM_ENTITY_TYPES.includes(cm.entityType)) cm.entityType = '社區大樓';
    if (typeof cm.addressRange !== 'string') cm.addressRange = '';
    if (!Array.isArray(cm.addressRanges)) {
      const legacyAddr = String(cm.addressRange || '').trim();
      cm.addressRanges = legacyAddr ? [legacyAddr] : [];
    } else {
      cm.addressRanges = cm.addressRanges.map((a) => String(a || '').trim()).filter(Boolean);
      if (cm.addressRanges.length === 0 && cm.addressRange.trim()) {
        cm.addressRanges = [cm.addressRange.trim()];
      }
    }
    cm.addressRange = cm.addressRanges[0] || '';
    if (!Array.isArray(cm.contactIds)) cm.contactIds = [];
    if (!Array.isArray(cm.relatedCommunityIds)) cm.relatedCommunityIds = [];
    else cm.relatedCommunityIds = [...new Set(cm.relatedCommunityIds.filter((cid) => cid && cid !== cm.id && commIdSet.has(cid)))];
  });
  (d.contacts || []).forEach((c) => {
    c.contactPermission = normalizeContactPermission(c.contactPermission);
    c.careTier = normalizeCareTier(c.careTier);
    if (c.careCycleDays === undefined || c.careCycleDays === null || Number.isNaN(Number(c.careCycleDays))) {
      c.careCycleDays = 0;
    } else {
      c.careCycleDays = Math.max(0, Number(c.careCycleDays) || 0);
    }
    if (Array.isArray(c.manualRoles)) {
      c.manualRoles = [...new Set(c.manualRoles.map((r) => (r === '同業／配案' || r === '同業配案' ? '配案' : (r === '社區窗口' ? '窗口' : r))))];
    }
    if (!Array.isArray(c.specialDates)) {
      c.specialDates = [];
      if (c.specialDate && String(c.specialDate).trim()) {
        c.specialDates.push({ year: '', month: 0, day: 0, date: '', note: String(c.specialDate).trim() });
      }
    } else {
      c.specialDates = c.specialDates.map((sd) => {
        if (!sd || typeof sd !== 'object') return { year: '', month: 0, day: 0, date: '', note: '' };
        const p = parseSpecialDateParts(sd);
        return {
          year: p.year,
          month: p.month,
          day: p.day,
          date: formatSpecialDateStorage(p.year, p.month, p.day) || String(sd.date || ''),
          note: String(sd.note || ''),
        };
      });
    }
  });
  (d.activityLogs || []).forEach((log) => {
    if (!Array.isArray(log.contactIds)) log.contactIds = [];
    if (typeof log.houseId !== 'string') log.houseId = '';
    if (typeof log.communityId !== 'string') log.communityId = '';
    if (typeof log.listingId !== 'string') log.listingId = '';
    if (typeof log.viewerLabel !== 'string') log.viewerLabel = '';
    if (!Array.isArray(log.linkedRefs)) log.linkedRefs = [];
    // Legacy backward compatibility: backfill communityId / listingId from refType/refId
    if (!log.communityId && log.refType === 'community' && log.refId) log.communityId = log.refId;
    if (!log.listingId && log.refType === 'listing' && log.refId) log.listingId = log.refId;
    // Safeguard: linking a listingId automatically binds its underlying houseId
    if (log.listingId) {
      const linkedL = listingById.get(log.listingId);
      if (linkedL?.houseId && !log.houseId) log.houseId = linkedL.houseId;
    }
  });
  (d.reminders || []).forEach((r) => {
    if (typeof r.gcalEventId !== 'string') r.gcalEventId = '';
    if (typeof r.dueTime !== 'string') r.dueTime = '';
  });
  pruneOrphanedActivityLogs(d);
  ensureEntityCodes(d);
  return d;
}

function loadDb() {
  try {
    const s = localStorage.getItem(STORAGE_KEY);
    if (s) {
      const d = JSON.parse(s);
      REQUIRED_TABLES.forEach((k) => {
        if (!Array.isArray(d[k])) d[k] = [];
      });
      return normalizeListingBottomMeta(d);
    }
  } catch (e) {}
  return normalizeListingBottomMeta(getSeedDb());
}

let db = loadDb();
let ui = {
  tab: 'today',            // today | sales | dev | rel
  todayView: 'priority',   // priority | overdue | upcoming | done
  todayFormDateOpen: false,
  todayExpanded: { P1: false, P2: false, P3: false, OV: false },
  salesSub: 'match',       // match | listing | demand
  devSub: 'devCase',       // scout | devCase | comm | market
  relFilter: '全部',
  matchRoleFilter: '全部',
  matchSourceFilter: '全部',
  matchShowSkipped: false,
  matchShowLowScore: false,
  demandFilter: '全部',    // 全部 | 自客 | 同業配合
  demandSort: 'desc',      // desc (↓ 最新) | asc (↑ 最舊)
  listingSrcFilter: '全部',
  listingStFilter: '全部',
  listingFilterOpen: false,
  listingTypeFilter: '全部',
  listingParkFilter: '全部',
  devSrcFilter: '全部',
  devStFilter: '全部',
  devSort: 'desc',         // desc (↓ 最新) | asc (↑ 最舊)
  commSort: 'desc',        // desc (↓ 最新) | asc (↑ 最舊)
  scoutStatusFilter: '待轉入', // 待轉入 | 可開發 | 待查證 | 待補拍 | 已轉CRM | 全部
  scoutTypeFilter: '全部',     // 全部 | 屋主自售 | 同業看板 | 招租 | 整合公告 | 現場觀察
  scoutSearch: '',
  scoutSort: 'desc',
  devFilterOpen: false,
  devTypeFilter: '全部',
  devParkFilter: '全部',
  houseFilterOpen: false,
  houseTypeFilter: '全部',
  houseParkFilter: '全部',
  houseShowCompany: false,
  commShowGeneral: false,
  searchSales: '台北',
  searchDev: '',
  searchDevHouse: '',
  searchComm: '',
  searchRel: '',
  devTimelineFilter: 'all',
  listingTimelineFilter: 'all',
  historyFilter: 'all',    // all | interact | viewing | status_price | scout
  selectedListingId: db.listings[0]?.id || null,
  selectedDemandId: db.buyerDemands[0]?.id || null,
  selectedDevId: db.devCases[0]?.id || null,
  selectedHouseId: db.houses[0]?.id || null,
  selectedCommId: db.communities[0]?.id || null,
  selectedContactId: db.contacts[0]?.id || null,
  selectedScoutId: null,
  mobileDetailOpen: false,
  showBottomPrice: false,
};

// =========================================================================
// 3.5 Cloud Sync & Weekly Google Drive Backup Engine (Token stays local only)
// =========================================================================
const MASTER_EXCEL_SHEETS = ['中山區', '松山區', '大同區', '內湖區', '大安區', '台北其他區', '新北區', '租賃', '其他'];

function getDefaultCloudCfg() {
  return {
    url: '',
    token: '',
    autoSync: true,
    weeklyBackup: true,
    backupCycleDays: 7,
    lastCloudSyncAt: '',
    lastCloudRev: 0,
    lastWeeklyBackupAt: '',
    pendingSync: false,
    masterFileRef: '',
    masterSheets: ['中山區'],
    masterSource: '公司',
    lastMasterSyncAt: '',
    lastCalendarSyncAt: '',
    // 外勤隨手拍（cclin-field-scout）獨立連線設定（僅存本機，不與 CRM GAS 混用）
    scoutUrl: '',
    scoutToken: '',
    scoutAppUrl: '',
    lastScoutSyncAt: '',
  };
}

function loadCloudCfg() {
  try {
    const raw = localStorage.getItem(CLOUD_CFG_KEY);
    if (raw) return { ...getDefaultCloudCfg(), ...JSON.parse(raw) };
  } catch (e) {}
  return getDefaultCloudCfg();
}

let cloudCfg = loadCloudCfg();
let cloudSyncTimer = null;
let cloudState = { status: 'idle', message: '', inFlight: false, conflictData: null };
// 隨手拍任務暫存於記憶體（絕不寫入 db / C.C.LIN_CRM_LIVE.json，絕不保存照片 Base64）
let scoutState = { status: 'idle', message: '', inFlight: false, missions: [], lastLoadedAt: '', pendingSelectMid: '' };

function saveCloudCfg() {
  try {
    localStorage.setItem(CLOUD_CFG_KEY, JSON.stringify(cloudCfg));
  } catch (e) {}
}

function isCloudConfigured() {
  return Boolean(cloudCfg.url && cloudCfg.url.trim().startsWith('http') && cloudCfg.token && cloudCfg.token.trim());
}

function isScoutConfigured() {
  return Boolean(cloudCfg.scoutUrl && cloudCfg.scoutUrl.trim().startsWith('http') && cloudCfg.scoutToken && cloudCfg.scoutToken.trim());
}

async function scoutRequest(payload, overrideCfg = null) {
  const targetUrl = String((overrideCfg && overrideCfg.url) || cloudCfg.scoutUrl || '').trim();
  const targetToken = String((overrideCfg && overrideCfg.token) || cloudCfg.scoutToken || '').trim();
  if (!targetUrl.startsWith('http') || !targetToken) {
    throw new Error('尚未設定外勤隨手拍 GAS 網址或存取密鑰');
  }
  const hasAbort = typeof AbortController !== 'undefined';
  const controller = hasAbort ? new AbortController() : null;
  const timer = hasAbort ? setTimeout(() => { try { controller.abort(); } catch (_) {} }, 25000) : null;
  let resp;
  try {
    resp = await fetch(targetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...(payload || {}), token: targetToken }),
      redirect: 'follow',
      ...(controller ? { signal: controller.signal } : {}),
    });
  } catch (netErr) {
    if (netErr && netErr.name === 'AbortError') {
      throw new Error('隨手拍 API 連線逾時（25 秒），請稍後重試');
    }
    throw netErr;
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
  const txt = await resp.text();
  let json;
  try {
    json = JSON.parse(txt);
  } catch (e) {
    throw new Error(`隨手拍 API 回應非 JSON（HTTP ${resp.status}），請確認網址與部署權限`);
  }
  if (!resp.ok || json.ok === false) {
    throw new Error(json.error || `隨手拍 API 錯誤（HTTP ${resp.status}）`);
  }
  return json;
}

function formatNowTimeShort() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function updateSaveStatusUI() {
  const dot = document.getElementById('save-dot');
  const st = document.getElementById('save-status');
  if (!st) return;
  const setDot = (cls) => {
    if (dot) dot.className = `inline-block w-2 h-2 rounded-full ${cls}`;
  };
  if (!isCloudConfigured()) {
    setDot('bg-[var(--accent)]');
    st.textContent = `已自動存檔 ${formatNowTimeShort()}・本機模式`;
    return;
  }
  if (cloudState.status === 'syncing') {
    setDot('bg-[var(--warning)] animate-pulse');
    st.textContent = '☁ 雲端同步中...';
  } else if (cloudState.status === 'conflict') {
    setDot('bg-[var(--error)]');
    st.textContent = '⚠ 雲端版本衝突（點右上「雲端／備份」處理）';
  } else if (cloudState.status === 'error' || cloudCfg.pendingSync) {
    setDot('bg-[var(--warning)]');
    st.textContent = `本機已存・待雲端同步${cloudState.message ? `（${cloudState.message}）` : ''}`;
  } else if (cloudCfg.lastCloudSyncAt) {
    setDot('bg-[var(--primary)]');
    st.textContent = `☁ 雲端已同步 ${cloudCfg.lastCloudSyncAt}`;
  } else {
    setDot('bg-[var(--accent)]');
    st.textContent = '☁ 雲端已設定・待首次同步';
  }
}

function buildGasScript(tokenSample) {
  const safeTok = String(tokenSample || '請換成你的專屬隨機密鑰_例如_CCLIN2026xyz').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      return `// =========================================================================
// C.C.LIN.房仲作業系統 v1.1.7 — Google 硬碟雲端資料庫（嚴格防覆蓋＋覆蓋前快照）＋總表同步＋永久鎖檔快照＋CRM 副行事曆（含鏡像清理）＋簡報分享 (Code.gs)
// 1. 必開服務：Apps Script 左側「服務 +」→ 新增「Drive API」（v2 或 v3 皆相容）
// 2. 升級部署步驟：覆蓋貼上本腳本 → Ctrl+S 存檔 → 部署 → 管理部署作業 → 編輯
//    → 版本選「建立新版本」→ 部署（網址不變！首次啟用行事曆同步時請允許 Google 日曆授權）
//    （初次部署：新增部署 → 網頁應用程式 → 執行身分：我 ｜ 誰可以存取：所有人）
// 3. 每日 00:00～01:00 自動同步：在 GAS 左側「觸發條件」（時鐘圖示）新增觸發條件：
//    執行函式選「autoSyncRemindersToCalendar」→ 事件來源「時間驅動」→「日計時器」→「午夜至凌晨 1 點」
// =========================================================================
const SECRET_TOKEN = '${safeTok}';
const FOLDER_NAME = 'C.C.LIN_房仲作業系統備份';
const LIVE_FILE_NAME = 'C.C.LIN_CRM_LIVE.json';
const REPORT_SHARES_FILE_NAME = 'C.C.LIN_REPORT_SHARES.json';
const MAX_SNAPSHOTS = 24; // 一般快照最多保留 24 份；檔名含 _LOCKED_ 的永久鎖定快照永遠保留不清理
const CRM_CALENDAR_NAME = 'CRM 待辦'; // 獨立副行事曆，與主行事曆及其他行事曆完全隔離

// 共用網盤 Excel 總表設定
const MASTER_EXCEL_NAME = '安居聯盟     庫存強打總表.xlsx';
const MASTER_SHEETS_ALL = ['中山區', '松山區', '大同區', '內湖區', '大安區', '台北其他區', '新北區', '租賃', '其他'];

function getOrCreateFolder_() {
  const it = DriveApp.getFoldersByName(FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
}

function findFile_(folder, name) {
  const it = folder.getFilesByName(name);
  return it.hasNext() ? it.next() : null;
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function readReportShares_(folder) {
  const f = findFile_(folder, REPORT_SHARES_FILE_NAME);
  if (!f) return { shares: [] };
  try {
    const parsed = JSON.parse(f.getBlob().getDataAsString('UTF-8'));
    return { shares: Array.isArray(parsed && parsed.shares) ? parsed.shares : [] };
  } catch (e) {
    return { shares: [] };
  }
}

function writeReportShares_(folder, store) {
  const f = findFile_(folder, REPORT_SHARES_FILE_NAME);
  const body = JSON.stringify({ shares: Array.isArray(store && store.shares) ? store.shares : [] }, null, 2);
  if (f) f.setContent(body);
  else folder.createFile(REPORT_SHARES_FILE_NAME, body, MimeType.PLAIN_TEXT);
}

function handleViewReportShare_(shareId, consume) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sid = String(shareId || '').trim();
    if (!sid) return { ok: false, reason: 'not_found', error: '缺少簡報分享代碼。' };
    const folder = getOrCreateFolder_();
    const store = readReportShares_(folder);
    const s = store.shares.find((x) => x && x.id === sid);
    if (!s) return { ok: false, reason: 'not_found', error: '找不到此簡報分享連結，可能已被刪除。' };
    if (s.enabled === false) return { ok: false, reason: 'disabled', error: '此簡報分享連結已被手動停用。' };
    if (s.expiresAt) {
      const expMs = new Date(s.expiresAt).getTime();
      if (!isNaN(expMs) && Date.now() > expMs) {
        return { ok: false, reason: 'expired', error: '此簡報分享連結已超過有效期限。' };
      }
    }
    const maxViews = Number(s.maxViews) || (s.singleUse ? 1 : 0);
    const curViews = Number(s.viewCount) || 0;
    if (maxViews > 0 && curViews >= maxViews) {
      return { ok: false, reason: 'consumed', error: '此簡報為單次閱覽連結，次數已用完。' };
    }
    if (s.singleUse && !consume) {
      return {
        ok: true,
        requiresConfirm: true,
        meta: {
          id: s.id,
          title: s.title || '工作情況簡報',
          createdAt: s.createdAt || '',
          expiresAt: s.expiresAt || '',
          singleUse: true,
          maxViews: maxViews,
          viewCount: curViews,
        },
      };
    }
    s.viewCount = curViews + 1;
    s.lastViewedAt = new Date().toISOString();
    writeReportShares_(folder, store);
    return {
      ok: true,
      requiresConfirm: false,
      share: {
        id: s.id,
        title: s.title || '工作情況簡報',
        createdAt: s.createdAt || '',
        expiresAt: s.expiresAt || '',
        singleUse: Boolean(s.singleUse),
        maxViews: maxViews,
        viewCount: s.viewCount,
        report: s.report || null,
      },
    };
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  const params = (e && e.parameter) || {};
  if (params.action === 'viewShare') {
    return jsonOut_(handleViewReportShare_(params.shareId, params.consume === '1'));
  }
  return jsonOut_({
    ok: true,
    service: 'C.C.LIN CRM Drive & Calendar Sync v1.1.7',
    version: '1.1.7',
    supportsLockedBackups: true,
    supportsCalendarSync: true,
    supportsFullCalendarSync: true,
    supportsReportShare: true,
    supportsStrictConflictGuard: true,
    calendarName: CRM_CALENDAR_NAME,
    driveApiEnabled: typeof Drive !== 'undefined',
  });
}

// -------------------------------------------------------------------------
// 共用總表 Excel 搜尋、暫存轉換（相容 Drive API v2/v3）與欄位清洗
// -------------------------------------------------------------------------
function extractDriveFileId_(ref) {
  const s = String(ref || '').trim();
  if (!s) return '';
  const m1 = s.match(/\\/d\\/([a-zA-Z0-9_-]{15,})/);
  if (m1) return m1[1];
  const m2 = s.match(/[?&]id=([a-zA-Z0-9_-]{15,})/);
  if (m2) return m2[1];
  if (/^[a-zA-Z0-9_-]{15,}$/.test(s)) return s;
  return '';
}

function findMasterExcelFile_(fileRef) {
  const explicitId = extractDriveFileId_(fileRef);
  if (explicitId) {
    try {
      const f = Drive.Files.get(explicitId, { supportsAllDrives: true, fields: 'id,name,mimeType,modifiedTime' });
      return { id: f.id, name: f.name || f.title || MASTER_EXCEL_NAME, mimeType: f.mimeType || '', modifiedTime: f.modifiedTime || f.modifiedDate || '' };
    } catch (e1) {
      try {
        const f2 = Drive.Files.get(explicitId, { supportsAllDrives: true });
        return { id: f2.id, name: f2.title || f2.name || MASTER_EXCEL_NAME, mimeType: f2.mimeType || '', modifiedTime: f2.modifiedDate || f2.modifiedTime || '' };
      } catch (e2) {
        const f3 = DriveApp.getFileById(explicitId);
        return { id: f3.getId(), name: f3.getName(), mimeType: f3.getMimeType(), modifiedTime: f3.getLastUpdated().toISOString() };
      }
    }
  }

  // 透過 Drive API 搜尋（含「共用雲端硬碟」與「與我共用」）
  let candidates = [];
  if (typeof Drive !== 'undefined' && Drive.Files && Drive.Files.list) {
    try {
      // Drive API v3 語法
      const resV3 = Drive.Files.list({
        q: "trashed = false and name contains '安居聯盟' and name contains '庫存強打總表'",
        includeItemsFromAllDrives: true,
        supportsAllDrives: true,
        corpora: 'allDrives',
        orderBy: 'modifiedTime desc',
        pageSize: 10,
        fields: 'files(id,name,mimeType,modifiedTime)',
      });
      if (resV3 && resV3.files && resV3.files.length) candidates = resV3.files;
    } catch (errV3) {
      try {
        // Drive API v2 相容語法
        const resV2 = Drive.Files.list({
          q: "trashed = false and title contains '安居聯盟' and title contains '庫存強打總表'",
          includeItemsFromAllDrives: true,
          supportsAllDrives: true,
          corpora: 'allDrives',
          maxResults: 10,
        });
        if (resV2 && resV2.items && resV2.items.length) {
          candidates = resV2.items.map((x) => ({ id: x.id, name: x.title || x.name, mimeType: x.mimeType, modifiedTime: x.modifiedDate || '' }));
        }
      } catch (errV2) {}
    }
  }

  if (candidates.length) {
    const exact = candidates.find((c) => c.name === MASTER_EXCEL_NAME);
    const picked = exact || candidates[0];
    return { id: picked.id, name: picked.name, mimeType: picked.mimeType || '', modifiedTime: picked.modifiedTime || '' };
  }

  // 最後備援：DriveApp 搜尋
  const it = DriveApp.getFilesByName(MASTER_EXCEL_NAME);
  if (it.hasNext()) {
    const f = it.next();
    return { id: f.getId(), name: f.getName(), mimeType: f.getMimeType(), modifiedTime: f.getLastUpdated().toISOString() };
  }
  return null;
}

function convertXlsxToTempSheet_(fileMeta) {
  if (fileMeta.mimeType === 'application/vnd.google-apps.spreadsheet') {
    return { spreadsheetId: fileMeta.id, isTemp: false };
  }
  if (typeof Drive === 'undefined' || !Drive.Files || !Drive.Files.copy) {
    throw new Error('尚未啟用 Drive API 服務！請在 Apps Script 左側點「服務 +」新增「Drive API」後，重新部署為新版本。');
  }
  const tmpName = '__TMP_CCLIN_MASTER_' + Date.now();
  try {
    // Drive API v3（透過 mimeType 自動轉換 .xlsx 為 Google 試算表）
    const copiedV3 = Drive.Files.copy(
      { name: tmpName, mimeType: 'application/vnd.google-apps.spreadsheet' },
      fileMeta.id,
      { supportsAllDrives: true }
    );
    return { spreadsheetId: copiedV3.id, isTemp: true };
  } catch (errV3) {
    // Drive API v2 相容備援
    const copiedV2 = Drive.Files.copy(
      { title: tmpName, mimeType: 'application/vnd.google-apps.spreadsheet' },
      fileMeta.id,
      { convert: true, supportsAllDrives: true }
    );
    return { spreadsheetId: copiedV2.id, isTemp: true };
  }
}

function trashTempFile_(fileId) {
  if (!fileId) return;
  try {
    DriveApp.getFileById(fileId).setTrashed(true);
  } catch (e1) {
    try {
      Drive.Files.update({ trashed: true }, fileId, null, { supportsAllDrives: true });
    } catch (e2) {}
  }
}

function cleanVal_(v) {
  const s = String(v == null ? '' : v).trim();
  if (!s || /^(未提供|無資料|不明|未知|待查|暫無|null|none|n\\/a|-+|—+)$/i.test(s)) return '';
  return s;
}

function parseNum_(v) {
  const s = cleanVal_(v).replace(/,/g, '');
  const m = s.match(/-?\\d+(?:\\.\\d+)?/);
  return m ? Number(m[0]) : 0;
}

function formatRocBuiltYear_(raw) {
  const s = cleanVal_(raw);
  if (!s) return '';
  if (/^民國\\d+年/.test(s)) return s.match(/^(民國\\d+年)/)[1];
  const westM = s.match(/(19\\d{2}|20\\d{2})/);
  if (westM) {
    const roc = Number(westM[1]) - 1911;
    if (roc > 0 && roc < 200) return '民國' + roc + '年';
  }
  const rocSlash = s.match(/^0?(\\d{2,3})[\\/\\-.年]/);
  if (rocSlash) {
    const y = Number(rocSlash[1]);
    if (y >= 30 && y <= 150) return '民國' + y + '年';
  }
  const compact7 = s.match(/^0?(\\d{2,3})\\d{4}$/);
  if (compact7) {
    const y = Number(compact7[1]);
    if (y >= 30 && y <= 150) return '民國' + y + '年';
  }
  if (/^\\d{2,3}$/.test(s)) {
    const y = Number(s);
    if (y >= 30 && y <= 150) return '民國' + y + '年';
  }
  return s;
}

function normalizeContractEnd_(raw) {
  const s = cleanVal_(raw);
  if (!s) return '';
  const west = s.match(/(20\\d{2})[\\/\\-.](\\d{1,2})[\\/\\-.](\\d{1,2})/);
  if (west) {
    return west[1] + '-' + ('0' + west[2]).slice(-2) + '-' + ('0' + west[3]).slice(-2);
  }
  const roc = s.match(/^0?(1\\d{2})[\\/\\-.](\\d{1,2})[\\/\\-.](\\d{1,2})/);
  if (roc) {
    return (Number(roc[1]) + 1911) + '-' + ('0' + roc[2]).slice(-2) + '-' + ('0' + roc[3]).slice(-2);
  }
  return '';
}

function mapMasterBuildingType_(raw, sectionHint) {
  const s = (cleanVal_(raw) || cleanVal_(sectionHint) || '').trim();
  if (/土地|建地|農地|林地|道路/.test(s)) return '土地';
  if (/廠房|農舍|倉庫|工業/.test(s)) return '廠房／農舍';
  if (/^車位$|停車位/.test(s)) return '車位／其他';
  if (/純辦|店面|辦公|商辦|住辦/.test(s)) return '店面／辦公';
  if (/透天|別墅/.test(s)) return '透天厝';
  if (/華廈/.test(s)) return '華廈';
  if (/公寓/.test(s)) return '公寓';
  if (/電梯|大樓/.test(s)) return '電梯大樓';
  return '電梯大樓';
}

function mapMasterParking_(raw) {
  const s = cleanVal_(raw);
  if (!s || /^[xX✗✘無沒有]+$/.test(s)) return { parkingType: '無', parkingNote: '' };
  if (/可另購|另購|可排隊|可抽|可購|無車位|無產權/.test(s)) return { parkingType: '無', parkingNote: s };
  if (/坡道[-\\s]*機械|坡機|坡道機械|倉儲/.test(s)) return { parkingType: '坡機', parkingNote: s };
  if (/坡平|坡道平面|平面車位|庭院車位|前院可停車/.test(s)) return { parkingType: '坡平', parkingNote: s };
  if (/機械/.test(s)) return { parkingType: '機械', parkingNote: s };
  return { parkingType: '有(未註明)', parkingNote: s };
}

function normalizeMasterAddress_(addrRaw, sheetName) {
  const s = cleanVal_(addrRaw).replace(/臺/g, '台');
  const defaultCityMap = {
    '中山區': { city: '台北市', district: '中山區' },
    '松山區': { city: '台北市', district: '松山區' },
    '大同區': { city: '台北市', district: '大同區' },
    '內湖區': { city: '台北市', district: '內湖區' },
    '大安區': { city: '台北市', district: '大安區' },
    '台北其他區': { city: '台北市', district: '' },
    '新北區': { city: '新北市', district: '' },
  };
  const def = defaultCityMap[sheetName] || { city: '台北市', district: '中山區' };
  const cityM = s.match(/(台北市|新北市|桃園市|台中市|台南市|高雄市|基隆市|新竹市|嘉義市|新竹縣|苗栗縣|彰化縣|南投縣|雲林縣|嘉義縣|屏東縣|宜蘭縣|花蓮縣|台東縣)/);
  const city = cityM ? cityM[1] : def.city;
  const afterCity = cityM ? s.slice(s.indexOf(cityM[1]) + cityM[1].length) : s;
  const distM = afterCity.match(/^([\\u4e00-\\u9fa5]{1,3}(?:區|鄉|鎮|市))/);
  const district = distM ? distM[1] : (def.district || '中山區');
  let cleanAddr = s;
  if (city && cleanAddr.indexOf(city) === 0) cleanAddr = cleanAddr.slice(city.length).trim();
  if (district && cleanAddr.indexOf(district) === 0) cleanAddr = cleanAddr.slice(district.length).trim();
  return { city: city, district: district, addressRaw: cleanAddr };
}

function parseMasterSheet_(sheet, sheetName) {
  const rows = sheet.getDataRange().getDisplayValues();
  if (!rows || rows.length < 2) return [];

  // 預設第 2 列（index 1）為表頭，若不符則於前 4 列自動偵測
  let headerIdx = 1;
  const looksLikeHeader = (r) => {
    const joined = (r || []).join('|');
    let hits = 0;
    ['案名', '地址', '編號', '委託價', '登記', '車位', '類別'].forEach((k) => { if (joined.indexOf(k) !== -1) hits++; });
    return hits >= 2;
  };
  if (!looksLikeHeader(rows[1])) {
    for (let i = 0; i < Math.min(4, rows.length); i++) {
      if (looksLikeHeader(rows[i])) { headerIdx = i; break; }
    }
  }

  const headerRow = rows[headerIdx].map((h) => String(h || '').replace(/[\\s\\n\\r]+/g, ''));
  const findCol = (patterns) => {
    for (let p = 0; p < patterns.length; p++) {
      for (let c = 0; c < headerRow.length; c++) {
        if (patterns[p].test(headerRow[c])) return c;
      }
    }
    return -1;
  };

  const col = {
    caseCode: findCol([/^案件編號$/, /案件編號|案編|編號/]),
    title: findCol([/^物件案名$/, /物件案名|案名|標題/]),
    address: findCol([/^地址$/, /門牌|地址/]),
    category: findCol([/^現況類別$/, /現況類別|類別|建物類型|建築類型|類型/]),
    pingTotal: findCol([/^登記坪?數$/, /登記數|登記坪數|權狀|總坪/]),
    priceAsk: findCol([/^委託價$/, /委託價|開價|總價|租金|價格/]),
    parking: findCol([/^車位$/, /車位/]),
    builtDate: findCol([/^建築完成日$/, /建築完成|完工|屋齡/]),
    community: findCol([/^社區/, /社區/]),
    store: findCol([/^店別$/, /店別|分店|店名/]),
    agent: findCol([/^開發人員$/, /開發人員|承辦人員|承辦|業務/]),
    phone: findCol([/^電話$/, /電話|手機/]),
    viewing: findCol([/^帶看方式$/, /帶看方式|帶看/]),
    floor: findCol([/^樓層$/, /樓層/]),
    layout: findCol([/^現況格局$/, /現況格局|格局/]),
    currentUse: findCol([/^使用現況$/, /使用現況|現況$/]),
    purpose: findCol([/^可使用用途$/, /可使用用途|用途/]),
    dueDate: findCol([/^到期日$/, /到期日|委託到期/]),
    contract: findCol([/^委託方式$/, /契約|約別|委託方式|專約/]),
  };

  const getCell = (r, idx) => (idx >= 0 && idx < r.length) ? String(r[idx] || '').trim() : '';
  const items = [];
  let sectionHint = '';

  for (let i = headerIdx + 1; i < rows.length; i++) {
    const r = rows[i];
    const nonEmpty = r.map((x) => String(x || '').trim()).filter(Boolean);
    if (!nonEmpty.length) continue;

    // 偵測並跳過 ◆ 土地 ◆、◆ 公寓 ◆ 等分隔列
    const firstText = nonEmpty[0];
    if (/^[◆■●★▼►]/.test(firstText) || (nonEmpty.length === 1 && /[◆■●]/.test(firstText))) {
      sectionHint = firstText.replace(/[◆■●★▼►\\s]/g, '');
      continue;
    }

    const rawTitle = cleanVal_(getCell(r, col.title));
    const rawAddr = cleanVal_(getCell(r, col.address));
    const rawCode = cleanVal_(getCell(r, col.caseCode));
    if (!rawTitle && !rawAddr && !rawCode) continue;
    if (rawTitle === '物件案名' || rawCode === '案件編號') continue;

    const isRental = sheetName === '租賃';
    const cleanCode = rawCode ? (rawCode.match(/^([A-Za-z0-9\\-]+)/) ? rawCode.match(/^([A-Za-z0-9\\-]+)/)[1] : rawCode) : '';
    const title = rawTitle || (sheetName + '物件 ' + cleanCode).trim();
    const addrObj = normalizeMasterAddress_(rawAddr, sheetName);
    const buildingType = mapMasterBuildingType_(getCell(r, col.category), sectionHint);
    const pingTotal = parseNum_(getCell(r, col.pingTotal));
    const rawPriceStr = cleanVal_(getCell(r, col.priceAsk));
    const priceAsk = parseNum_(rawPriceStr);
    const parkObj = mapMasterParking_(getCell(r, col.parking));
    const builtDate = formatRocBuiltYear_(getCell(r, col.builtDate));
    const communityName = cleanVal_(getCell(r, col.community));
    const zoning = cleanVal_(getCell(r, col.purpose));
    const contractEnd = normalizeContractEnd_(getCell(r, col.dueDate));

    const contractRaw = [rawTitle, rawCode, getCell(r, col.contract)].join(' ');
    const contractType = (/專約|專任/.test(contractRaw) && !/轉一般/.test(contractRaw)) ? '專任' : '一般';

    // 組合結構化備註
    const noteParts = [];
    if (rawCode) noteParts.push('案編：' + rawCode);
    if (isRental && rawPriceStr) noteParts.push('【租賃】租金：' + rawPriceStr);
    if (communityName) noteParts.push('社區：' + communityName);
    const handlerText = [cleanVal_(getCell(r, col.store)), cleanVal_(getCell(r, col.agent)), cleanVal_(getCell(r, col.phone))].filter(Boolean).join(' ');
    if (handlerText) noteParts.push('承辦：' + handlerText);
    const viewingText = cleanVal_(getCell(r, col.viewing));
    if (viewingText) noteParts.push('帶看：' + viewingText);
    const floorText = cleanVal_(getCell(r, col.floor));
    if (floorText) noteParts.push('樓層：' + floorText);
    const layoutText = cleanVal_(getCell(r, col.layout));
    if (layoutText) noteParts.push('格局：' + layoutText);
    const curUseText = cleanVal_(getCell(r, col.currentUse));
    if (curUseText) noteParts.push('現況：' + curUseText);
    if (zoning) noteParts.push('用途：' + zoning);
    if (contractEnd) noteParts.push('到期：' + contractEnd);

    items.push({
      sheetName: sheetName,
      isRental: isRental,
      externalRef: cleanCode,
      title: title,
      city: addrObj.city,
      district: addrObj.district,
      addressRaw: addrObj.addressRaw,
      buildingRegNo: '',
      buildingType: buildingType,
      pingTotal: pingTotal,
      pingMain: 0,
      priceAsk: priceAsk,
      priceRaw: rawPriceStr,
      parkingType: parkObj.parkingType,
      parkingNote: parkObj.parkingNote,
      builtDate: builtDate,
      communityName: communityName,
      zoning: zoning,
      contractType: contractType,
      contractEnd: contractEnd,
      floor: floorText,
      layout: layoutText,
      note: noteParts.join('\\n'),
    });
  }
  return items;
}

function handleSyncFromMasterExcel_(req) {
  const targetSheets = (Array.isArray(req.sheets) && req.sheets.length) ? req.sheets : MASTER_SHEETS_ALL;
  const fileMeta = findMasterExcelFile_(req.fileRef);
  if (!fileMeta) {
    return {
      ok: false,
      error: '在雲端硬碟（含共用雲端硬碟）找不到「' + MASTER_EXCEL_NAME + '」。請確認已將總表加入共用，或在前端貼上該檔案的 Google 硬碟連結／檔案 ID。',
    };
  }

  let tempIdToTrash = '';
  try {
    const conv = convertXlsxToTempSheet_(fileMeta);
    if (conv.isTemp) tempIdToTrash = conv.spreadsheetId;
    const ss = SpreadsheetApp.openById(conv.spreadsheetId);
    const allItems = [];
    const sheetStats = {};
    const missingSheets = [];

    targetSheets.forEach((name) => {
      const sh = ss.getSheetByName(name);
      if (!sh) {
        missingSheets.push(name);
        sheetStats[name] = 0;
        return;
      }
      const parsed = parseMasterSheet_(sh, name);
      sheetStats[name] = parsed.length;
      parsed.forEach((it) => allItems.push(it));
    });

    return {
      ok: true,
      fileName: fileMeta.name,
      fileId: fileMeta.id,
      fileUpdatedAt: fileMeta.modifiedTime || '',
      sheetStats: sheetStats,
      missingSheets: missingSheets,
      totalCount: allItems.length,
      items: allItems,
    };
  } finally {
    // 務必立刻將暫存轉換檔移至垃圾桶，絕不佔用硬碟空間
    if (tempIdToTrash) trashTempFile_(tempIdToTrash);
  }
}

// -------------------------------------------------------------------------
// 獨立「CRM 待辦」副行事曆同步（嚴格隔離：絕不修改或刪除主行事曆或其他行事曆事件）
// -------------------------------------------------------------------------
function getOrCreateCrmCalendar_() {
  const cals = CalendarApp.getCalendarsByName(CRM_CALENDAR_NAME);
  if (cals && cals.length > 0) return cals[0];
  const cal = CalendarApp.createCalendar(CRM_CALENDAR_NAME, {
    summary: 'C.C.LIN.房仲作業系統自動同步待辦（獨立隔離副行事曆）',
    timeZone: 'Asia/Taipei',
  });
  try { cal.setColor('#006837'); } catch (e) {}
  return cal;
}

function findCrmCalendarEvent_(cal, reminder) {
  const gcalId = String((reminder && reminder.gcalEventId) || '').trim();
  if (gcalId) {
    try {
      const ev = cal.getEventById(gcalId);
      if (ev) return ev;
    } catch (e) {}
  }
  const refId = String((reminder && reminder.id) || '').trim();
  if (!refId) return null;
  const tag = 'CRM_REF:' + refId;
  const now = new Date();
  const winStart = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
  const winEnd = new Date(now.getTime() + 730 * 24 * 60 * 60 * 1000);
  const events = cal.getEvents(winStart, winEnd);
  for (let i = 0; i < events.length; i++) {
    const desc = String(events[i].getDescription() || '');
    if (desc.indexOf(tag) !== -1) return events[i];
  }
  return null;
}

function buildCrmCalendarEventPayload_(rem) {
  const dueDate = String((rem && rem.dueDate) || '').trim();
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(dueDate)) {
    return { ok: false, error: '待辦缺少有效的到期日期（YYYY-MM-DD）。' };
  }
  const rawTime = String((rem && rem.dueTime) || '').trim();
  const effectiveTime = /^\\d{2}:\\d{2}$/.test(rawTime) ? rawTime : '21:00';
  const durationMin = Math.max(15, Math.min(240, Number(rem && rem.durationMin) || 30));
  const start = new Date(dueDate + 'T' + effectiveTime + ':00+08:00');
  if (isNaN(start.getTime())) {
    return { ok: false, error: '無法解析待辦日期時間：' + dueDate + ' ' + effectiveTime };
  }
  const end = new Date(start.getTime() + durationMin * 60000);
  const rawTitle = String((rem && rem.title) || 'CRM 待辦').trim();
  const evTitle = rawTitle.indexOf('[CRM]') === 0 ? rawTitle : ('[CRM] ' + rawTitle);
  const descLines = [
    'CRM_REF:' + String(rem.id).trim(),
    '到期日：' + dueDate + ' ' + effectiveTime + (rawTime ? '（指定時間）' : '（預設晚間收尾提醒）'),
    rem.priority ? ('優先級：' + rem.priority) : '',
    rem.sourceType ? ('來源模組：' + rem.sourceType) : '',
    '— 由 C.C.LIN.房仲作業系統自動同步至「' + CRM_CALENDAR_NAME + '」副行事曆',
  ].filter(Boolean).join('\\n');
  return { ok: true, evTitle: evTitle, start: start, end: end, descLines: descLines };
}

function handleSyncCalendar_(req) {
  const op = String(req.op || 'upsert').trim();
  const rem = req.reminder;
  if (!rem || typeof rem !== 'object' || !String(rem.id || '').trim()) {
    return { ok: false, error: '缺少有效的待辦資料（reminder.id）。' };
  }
  const cal = getOrCreateCrmCalendar_();
  const existing = findCrmCalendarEvent_(cal, rem);

  if (op === 'delete') {
    if (existing) {
      existing.deleteEvent();
      return { ok: true, deleted: true, calendarName: CRM_CALENDAR_NAME };
    }
    return { ok: true, deleted: false, calendarName: CRM_CALENDAR_NAME };
  }

  const built = buildCrmCalendarEventPayload_(rem);
  if (!built.ok) return built;

  let ev;
  if (existing) {
    existing.setTitle(built.evTitle);
    existing.setTime(built.start, built.end);
    existing.setDescription(built.descLines);
    ev = existing;
  } else {
    ev = cal.createEvent(built.evTitle, built.start, built.end, { description: built.descLines });
  }
  return {
    ok: true,
    eventId: ev.getId(),
    calendarName: CRM_CALENDAR_NAME,
    startIso: built.start.toISOString(),
    endIso: built.end.toISOString(),
  };
}

// -------------------------------------------------------------------------
// 每日凌晨定時自動同步：讀取 C.C.LIN_CRM_LIVE.json 同步至獨立「CRM 待辦」副行事曆
// （單次讀取事件清單、無異動略過寫入、自動去重、逾期未完成待辦保留原日期不自動順延）
// -------------------------------------------------------------------------
function runAutoSyncRemindersToCalendar_(opts) {
  const folder = getOrCreateFolder_();
  const live = findFile_(folder, LIVE_FILE_NAME);
  const useOverride = Boolean(opts && Array.isArray(opts.remindersOverride));
  let data = null;
  let reminders = [];

  if (useOverride) {
    reminders = opts.remindersOverride;
  } else {
    if (!live) {
      Logger.log('找不到 ' + LIVE_FILE_NAME + '，略過自動行事曆同步。');
      return { ok: true, skipped: true, created: 0, updated: 0, unchanged: 0, deleted: 0, failed: 0 };
    }
    data = JSON.parse(live.getBlob().getDataAsString('UTF-8'));
    reminders = Array.isArray(data && data.reminders) ? data.reminders : [];
  }

  const cal = getOrCreateCrmCalendar_();

  // 建立目前仍有效（未完成且有到期日；含逾期未完成，維持原到期日不順延）的待辦對照表
  const activeById = {};
  reminders.forEach((r) => {
    if (r && r.id && r.status !== 'done' && /^\\d{4}-\\d{2}-\\d{2}$/.test(String(r.dueDate || '').trim())) {
      activeById[String(r.id).trim()] = r;
    }
  });

  // 1. 單次讀取副行事曆事件，建立 CRM_REF 對照表並清理所有已不存在於 CRM 清單（含已完成／已刪除／舊 contact 生日紀念日／重複）的 CRM_REF: 事件
  //    （僅處理含 CRM_REF: 標記之事件，絕不影響主行事曆與副行事曆中其他手動排班）
  const now = new Date();
  const winStart = new Date(now.getTime() - 730 * 24 * 60 * 60 * 1000);
  const winEnd = new Date(now.getTime() + 730 * 24 * 60 * 60 * 1000);
  const events = cal.getEvents(winStart, winEnd);
  const eventByRefId = {};
  let deletedCount = 0;

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    const desc = String(ev.getDescription() || '');
    const m = desc.match(/CRM_REF:([^\\s\\n]+)/);
    if (m && m[1]) {
      const refId = m[1].trim();
      if (!activeById[refId] || eventByRefId[refId]) {
        ev.deleteEvent();
        deletedCount++;
      } else {
        eventByRefId[refId] = ev;
      }
    }
  }

  // 2. 僅針對新增或內容／時間有變動的待辦寫入日曆，無異動直接略過以節省 API 配額
  let createdCount = 0;
  let updatedCount = 0;
  let unchangedCount = 0;
  let failedCount = 0;
  let updatedLiveJson = false;

  Object.keys(activeById).forEach((id) => {
    const r = activeById[id];
    const built = buildCrmCalendarEventPayload_(r);
    if (!built.ok) {
      failedCount++;
      return;
    }
    let existing = eventByRefId[id] || null;
    if (!existing && r.gcalEventId) {
      try { existing = cal.getEventById(String(r.gcalEventId).trim()); } catch (e) {}
    }

    let ev;
    if (existing) {
      const sameTitle = String(existing.getTitle() || '') === built.evTitle;
      const sameStart = existing.getStartTime && existing.getStartTime().getTime() === built.start.getTime();
      const sameEnd = existing.getEndTime && existing.getEndTime().getTime() === built.end.getTime();
      const sameDesc = String(existing.getDescription() || '') === built.descLines;
      if (sameTitle && sameStart && sameEnd && sameDesc) {
        unchangedCount++;
        ev = existing;
      } else {
        existing.setTitle(built.evTitle);
        existing.setTime(built.start, built.end);
        existing.setDescription(built.descLines);
        updatedCount++;
        ev = existing;
      }
    } else {
      ev = cal.createEvent(built.evTitle, built.start, built.end, { description: built.descLines });
      createdCount++;
    }

    const evId = ev.getId();
    if (!useOverride && evId && r.gcalEventId !== evId) {
      r.gcalEventId = evId;
      updatedLiveJson = true;
    }
  });

  if (!useOverride && live && data && updatedLiveJson) {
    // 僅回寫 gcalEventId，不更動 data.meta.updatedAtMs，避免造成其他裝置誤判版本衝突
    live.setContent(JSON.stringify(data, null, 2));
  }

  const summary = {
    ok: true,
    calendarName: CRM_CALENDAR_NAME,
    totalActive: Object.keys(activeById).length,
    created: createdCount,
    updated: updatedCount,
    unchanged: unchangedCount,
    deleted: deletedCount,
    failed: failedCount,
    updatedLiveJson: updatedLiveJson,
  };
  Logger.log(
    'autoSyncRemindersToCalendar 完成：新增 ' + createdCount
    + '、更新 ' + updatedCount
    + '、無異動略過 ' + unchangedCount
    + '、移除已完成/已刪除/重複 ' + deletedCount
    + '、失敗 ' + failedCount
  );
  return summary;
}

function autoSyncRemindersToCalendar() {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    return runAutoSyncRemindersToCalendar_({});
  } finally {
    lock.releaseLock();
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!req.token || req.token !== SECRET_TOKEN) {
      return jsonOut_({ ok: false, error: '密鑰驗證失敗，請確認網頁端與腳本的密鑰完全一致。' });
    }
    const action = req.action || 'ping';

    if (action === 'syncFromMasterExcel') {
      return jsonOut_(handleSyncFromMasterExcel_(req));
    }

    if (action === 'syncCalendar') {
      return jsonOut_(handleSyncCalendar_(req));
    }

    if (action === 'fullSyncCalendar') {
      return jsonOut_(runAutoSyncRemindersToCalendar_({
        remindersOverride: Array.isArray(req.reminders) ? req.reminders : null,
      }));
    }

    const folder = getOrCreateFolder_();

    if (action === 'ping') {
      const live = findFile_(folder, LIVE_FILE_NAME);
      let liveRev = 0;
      if (live) {
        try {
          const curPing = JSON.parse(live.getBlob().getDataAsString('UTF-8'));
          liveRev = Number(curPing && curPing.meta && curPing.meta.updatedAtMs) || live.getLastUpdated().getTime();
        } catch (e) {
          liveRev = live.getLastUpdated().getTime();
        }
      }
      return jsonOut_({
        ok: true,
        version: '1.1.7',
        supportsLockedBackups: true,
        supportsCalendarSync: true,
        supportsFullCalendarSync: true,
        supportsReportShare: true,
        supportsStrictConflictGuard: true,
        calendarName: CRM_CALENDAR_NAME,
        folderName: FOLDER_NAME,
        hasLive: !!live,
        liveRev: liveRev,
        driveApiEnabled: typeof Drive !== 'undefined',
        updatedAt: live ? live.getLastUpdated().toISOString() : '',
      });
    }

    if (action === 'createReportShare') {
      if (!req.report || typeof req.report !== 'object') {
        return jsonOut_({ ok: false, error: '缺少簡報內容。' });
      }
      const store = readReportShares_(folder);
      const sid = String(req.shareId || '').trim() || ('SH-' + Utilities.getUuid().replace(/-/g, '').slice(0, 14).toUpperCase());
      const singleUse = Boolean(req.singleUse);
      const record = {
        id: sid,
        title: String(req.title || '工作情況簡報').trim().slice(0, 80),
        enabled: true,
        createdAt: new Date().toISOString(),
        expiresAt: String(req.expiresAt || '').trim(),
        singleUse: singleUse,
        maxViews: singleUse ? 1 : (Number(req.maxViews) || 0),
        viewCount: 0,
        lastViewedAt: '',
        report: req.report,
      };
      store.shares.unshift(record);
      if (store.shares.length > 50) store.shares = store.shares.slice(0, 50);
      writeReportShares_(folder, store);
      return jsonOut_({
        ok: true,
        share: {
          id: record.id,
          title: record.title,
          enabled: record.enabled,
          createdAt: record.createdAt,
          expiresAt: record.expiresAt,
          singleUse: record.singleUse,
          maxViews: record.maxViews,
          viewCount: record.viewCount,
          lastViewedAt: record.lastViewedAt,
        },
      });
    }

    if (action === 'listReportShares') {
      const store = readReportShares_(folder);
      const items = store.shares.map((s) => ({
        id: s.id,
        title: s.title || '工作情況簡報',
        enabled: s.enabled !== false,
        createdAt: s.createdAt || '',
        expiresAt: s.expiresAt || '',
        singleUse: Boolean(s.singleUse),
        maxViews: Number(s.maxViews) || (s.singleUse ? 1 : 0),
        viewCount: Number(s.viewCount) || 0,
        lastViewedAt: s.lastViewedAt || '',
        period: s.report ? ((s.report.startDate || '') + ' ～ ' + (s.report.endDate || '')) : '',
      }));
      return jsonOut_({ ok: true, shares: items });
    }

    if (action === 'toggleReportShare') {
      const sid = String(req.shareId || '').trim();
      const store = readReportShares_(folder);
      const target = store.shares.find((x) => x && x.id === sid);
      if (!target) return jsonOut_({ ok: false, error: '找不到指定的簡報分享連結。' });
      target.enabled = typeof req.enabled === 'boolean' ? req.enabled : !(target.enabled !== false);
      writeReportShares_(folder, store);
      return jsonOut_({ ok: true, shareId: target.id, enabled: target.enabled });
    }

    if (action === 'deleteReportShare') {
      const sid = String(req.shareId || '').trim();
      const store = readReportShares_(folder);
      const before = store.shares.length;
      store.shares = store.shares.filter((x) => x && x.id !== sid);
      if (store.shares.length === before) return jsonOut_({ ok: false, error: '找不到指定的簡報分享連結。' });
      writeReportShares_(folder, store);
      return jsonOut_({ ok: true, shareId: sid });
    }

    if (action === 'meta' || action === 'pull') {
      const live = findFile_(folder, LIVE_FILE_NAME);
      if (!live) return jsonOut_({ ok: true, empty: true, rev: 0 });
      const raw = JSON.parse(live.getBlob().getDataAsString('UTF-8'));
      const rev = Number(raw && raw.meta && raw.meta.updatedAtMs) || live.getLastUpdated().getTime();
      if (action === 'meta') {
        return jsonOut_({ ok: true, empty: false, rev: rev, updatedAt: (raw.meta && raw.meta.updatedAt) || '' });
      }
      return jsonOut_({ ok: true, empty: false, rev: rev, data: raw });
    }

    if (action === 'push') {
      if (!req.data || typeof req.data !== 'object') {
        return jsonOut_({ ok: false, error: '缺少有效資料庫內容。' });
      }
      const live = findFile_(folder, LIVE_FILE_NAME);
      let curRawText = '';
      let curRev = 0;
      let curSeq = 0;
      let curUpdatedAt = '';
      if (live) {
        try {
          curRawText = live.getBlob().getDataAsString('UTF-8');
          const cur = JSON.parse(curRawText);
          curRev = Number(cur && cur.meta && cur.meta.updatedAtMs) || live.getLastUpdated().getTime();
          curSeq = Number(cur && cur.meta && cur.meta.cloudSeq) || 0;
          curUpdatedAt = (cur && cur.meta && cur.meta.updatedAt) || '';
        } catch (parseErr) {
          curRev = live.getLastUpdated().getTime();
        }
        if (!req.force) {
          const expectedRev = Number(req.expectedRev) || 0;
          if (curRev > 0 && expectedRev === 0) {
            return jsonOut_({
              ok: false,
              conflict: true,
              conflictReason: 'uninitialized_device',
              cloudRev: curRev,
              cloudUpdatedAt: curUpdatedAt,
              error: 'Google 硬碟已有正式資料庫，但本裝置尚未同步過（版本號為 0）。為防覆蓋，請先「雲端載入」或明確確認覆蓋。',
            });
          }
          if (curRev > 0 && expectedRev > 0 && curRev > expectedRev) {
            return jsonOut_({
              ok: false,
              conflict: true,
              conflictReason: 'stale_local',
              cloudRev: curRev,
              cloudUpdatedAt: curUpdatedAt,
              error: '雲端已有較新版本（可能在其他裝置編輯過）。',
            });
          }
        }
      }

      // 強制覆蓋既有雲端主檔前，自動於 Google 硬碟建立一份「覆蓋前備份」快照
      let preOverwriteBackup = '';
      if (live && curRawText && (req.force || req.backupBeforeOverwrite)) {
        try {
          const nowB = new Date();
          const padB = (n) => ('0' + n).slice(-2);
          const stampB = nowB.getFullYear() + '-' + padB(nowB.getMonth() + 1) + '-' + padB(nowB.getDate())
            + '_' + padB(nowB.getHours()) + padB(nowB.getMinutes()) + padB(nowB.getSeconds());
          preOverwriteBackup = 'C.C.LIN_覆蓋前備份_' + stampB + '.json';
          folder.createFile(preOverwriteBackup, curRawText, MimeType.PLAIN_TEXT);
        } catch (bkErr) {}
      }

      // 由 GAS 伺服器端管理嚴格單調遞增版本號（避免裝置時鐘偏差或同毫秒碰撞）
      const nextRev = Math.max(Date.now(), curRev + 1);
      const nextSeq = curSeq + 1;
      req.data.meta = req.data.meta || {};
      req.data.meta.updatedAtMs = nextRev;
      req.data.meta.cloudSeq = nextSeq;
      const body = JSON.stringify(req.data, null, 2);
      if (live) live.setContent(body);
      else folder.createFile(LIVE_FILE_NAME, body, MimeType.PLAIN_TEXT);
      return jsonOut_({
        ok: true,
        rev: nextRev,
        cloudSeq: nextSeq,
        preOverwriteBackup: preOverwriteBackup,
        savedAt: new Date().toISOString(),
      });
    }

    if (action === 'backup') {
      const isWeekly = req.kind === 'weekly';
      const isLocked = Boolean(req.locked);
      const safeLabel = String(req.label || '')
        .trim()
        .replace(/[\\\\/:*?"<>|\\s]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 32);
      const now = new Date();
      const pad = (n) => ('0' + n).slice(-2);
      const stamp = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate())
        + ((isWeekly && !isLocked) ? '' : '_' + pad(now.getHours()) + pad(now.getMinutes()));
      const fileName = isLocked
        ? 'C.C.LIN_LOCKED_' + stamp + (safeLabel ? '_' + safeLabel : '') + '.json'
        : (isWeekly
          ? 'C.C.LIN_每週備份_' + stamp + '.json'
          : 'C.C.LIN_手動備份_' + stamp + (safeLabel ? '_' + safeLabel : '') + '.json');
      const existing = findFile_(folder, fileName);
      const body = JSON.stringify(req.data || {}, null, 2);
      if (existing) existing.setContent(body);
      else folder.createFile(fileName, body, MimeType.PLAIN_TEXT);

      // 清理過舊一般快照：檔名含 _LOCKED_ 之永久鎖定檔一律跳過，永遠不被自動刪除！
      const snaps = [];
      let lockedCount = 0;
      const it = folder.getFiles();
      while (it.hasNext()) {
        const f = it.next();
        if (typeof f.isTrashed === 'function' && f.isTrashed()) continue;
        const n = f.getName();
        if (n === LIVE_FILE_NAME || n === REPORT_SHARES_FILE_NAME || n.indexOf('C.C.LIN_') !== 0 || !/\\.json$/i.test(n)) continue;
        if (n.indexOf('_LOCKED_') !== -1) {
          lockedCount++;
          continue;
        }
        snaps.push(f);
      }
      snaps.sort((a, b) => b.getLastUpdated().getTime() - a.getLastUpdated().getTime());
      for (let i = MAX_SNAPSHOTS; i < snaps.length; i++) snaps[i].setTrashed(true);

      return jsonOut_({
        ok: true,
        fileName: fileName,
        locked: isLocked,
        snapshotCount: Math.min(snaps.length, MAX_SNAPSHOTS),
        lockedCount: lockedCount,
      });
    }

    if (action === 'listBackups') {
      const backups = [];
      const it = folder.getFiles();
      while (it.hasNext()) {
        const f = it.next();
        if (typeof f.isTrashed === 'function' && f.isTrashed()) continue;
        const name = f.getName();
        if (name === LIVE_FILE_NAME || name === REPORT_SHARES_FILE_NAME || name.indexOf('C.C.LIN_') !== 0 || !/\\.json$/i.test(name)) continue;
        backups.push({
          id: f.getId(),
          name: name,
          updatedAt: f.getLastUpdated().toISOString(),
          size: f.getSize(),
          locked: name.indexOf('_LOCKED_') !== -1,
        });
      }
      backups.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      return jsonOut_({ ok: true, backups: backups });
    }

    if (action === 'pullBackup') {
      const fileId = String(req.fileId || '').trim();
      if (!fileId) {
        return jsonOut_({ ok: false, error: '缺少快照檔案 ID（fileId）。' });
      }
      const f = DriveApp.getFileById(fileId);
      const raw = JSON.parse(f.getBlob().getDataAsString('UTF-8'));
      return jsonOut_({
        ok: true,
        fileId: f.getId(),
        fileName: f.getName(),
        updatedAt: f.getLastUpdated().toISOString(),
        data: raw,
      });
    }

    return jsonOut_({ ok: false, error: '不支援的操作：' + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    lock.releaseLock();
  }
}`;
    }

async function cloudRequest(payload, overrideCfg) {
  const cfg = overrideCfg || cloudCfg;
  const url = String(cfg.url || '').trim();
  const token = String(cfg.token || '').trim();
  if (!url || !token) throw new Error('請先填寫 Google Apps Script 網址與專屬密鑰');
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...payload, token }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch (_) {
    throw new Error('GAS 回傳非 JSON（請確認部署權限已設為「所有人」）');
  }
  return json;
}

function normalizeDueTime(t) {
  const s = String(t || '').trim();
  return /^\d{2}:\d{2}$/.test(s) ? s : '';
}

async function syncReminderToCalendar(op, reminder) {
  if (!isCloudConfigured() || !reminder || !reminder.id) return { skipped: true };
  const mode = op === 'delete' ? 'delete' : 'upsert';
  if (mode === 'upsert') {
    if (!reminder.dueDate || reminder.status === 'done') return { skipped: true };
  }
  const dueTime = normalizeDueTime(reminder.dueTime);
  const effectiveTime = dueTime || '21:00';
  const rawTitle = String(reminder.title || 'CRM 待辦').trim();
  const payload = {
    action: 'syncCalendar',
    op: mode,
    reminder: {
      id: reminder.id,
      title: rawTitle.startsWith('[CRM]') ? rawTitle : `[CRM] ${rawTitle}`,
      dueDate: String(reminder.dueDate || '').trim(),
      dueTime,
      effectiveTime,
      durationMin: 30,
      gcalEventId: String(reminder.gcalEventId || '').trim(),
      sourceType: reminder.sourceType || 'standalone',
      sourceId: reminder.sourceId || '',
      kind: reminder.kind || 'manual',
      priority: reminder.priority || '',
      status: reminder.status || 'open',
      refTag: `CRM_REF:${reminder.id}`,
    },
  };
  try {
    const res = await cloudRequest(payload);
    if (res && res.ok) {
      const liveRec = byId(db.reminders, reminder.id);
      if (mode === 'upsert' && res.eventId && liveRec && liveRec.gcalEventId !== res.eventId) {
        liveRec.gcalEventId = res.eventId;
        persist();
      } else if (mode === 'delete' && liveRec && liveRec.gcalEventId) {
        liveRec.gcalEventId = '';
        persist();
      }
    }
    return res || { ok: false };
  } catch (err) {
    try { console.warn('[CRM Calendar Sync]', mode, reminder.id, err?.message || err); } catch (_) {}
    return { ok: false, error: String(err?.message || err) };
  }
}

async function syncAllOpenRemindersToCalendar() {
  if (!isCloudConfigured()) return { ok: false, error: '尚未設定 Google 硬碟 GAS 雲端連線。', synced: 0, failed: 0, total: 0, fullSync: null };
  const targets = (db.reminders || []).filter((r) => r.status !== 'done' && Boolean(r.dueDate));
  let synced = 0;
  let failed = 0;
  for (const r of targets) {
    const res = await syncReminderToCalendar('upsert', r);
    if (res && res.ok) synced++;
    else failed++;
  }
  // 追加呼叫 fullSyncCalendar：鏡像清理「CRM 待辦」副行事曆中已不存在於目前 CRM 清單的 CRM_REF: 殘留事件
  let fullSync = { ok: false, deleted: 0, unsupported: false, error: '' };
  try {
    const fsRes = await cloudRequest({
      action: 'fullSyncCalendar',
      reminders: (db.reminders || []).map((r) => ({
        id: r.id,
        title: r.title,
        dueDate: r.dueDate,
        dueTime: r.dueTime || '',
        status: r.status,
        priority: r.priority || '',
        sourceType: r.sourceType || '',
        gcalEventId: r.gcalEventId || '',
      })),
    });
    if (fsRes && fsRes.ok) {
      fullSync = {
        ok: true,
        deleted: Number(fsRes.deleted) || 0,
        created: Number(fsRes.created) || 0,
        updated: Number(fsRes.updated) || 0,
        unchanged: Number(fsRes.unchanged) || 0,
        unsupported: false,
        error: '',
      };
    } else {
      const errMsg = String(fsRes?.error || '');
      fullSync = {
        ok: false,
        deleted: 0,
        unsupported: errMsg.includes('不支援') || errMsg.includes('unknown'),
        error: errMsg,
      };
    }
  } catch (err) {
    fullSync = { ok: false, deleted: 0, unsupported: false, error: String(err?.message || err) };
  }
  return { ok: failed === 0, total: targets.length, synced, failed, fullSync };
}

const LOCAL_PRE_OVERWRITE_KEY = 'cclin_crm_local_pre_overwrite_v1';

function saveLocalPreOverwriteBackup(reason) {
  try {
    if (!db || typeof db !== 'object') return false;
    const payload = {
      savedAt: nowIso(),
      reason: String(reason || '雲端載入前自動備份'),
      summary: {
        houses: (db.houses || []).length,
        listings: (db.listings || []).length,
        contacts: (db.contacts || []).length,
        logs: (db.activityLogs || []).length,
      },
      data: db,
    };
    localStorage.setItem(LOCAL_PRE_OVERWRITE_KEY, JSON.stringify(payload));
    return true;
  } catch (_) {
    return false;
  }
}

function loadLocalPreOverwriteBackup() {
  try {
    const raw = localStorage.getItem(LOCAL_PRE_OVERWRITE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.data) return null;
    return parsed;
  } catch (_) {
    return null;
  }
}

function clearLocalPreOverwriteBackup() {
  try {
    localStorage.removeItem(LOCAL_PRE_OVERWRITE_KEY);
  } catch (_) {}
}

function restoreLocalPreOverwriteBackup() {
  const bk = loadLocalPreOverwriteBackup();
  if (!bk || !bk.data) {
    showToast('目前沒有可還原的覆蓋前本機備份');
    return false;
  }
  const v = validateImportedV1(bk.data);
  if (!v.ok) {
    showValidationErrorsModal('覆蓋前本機備份驗證失敗', v.errors);
    return false;
  }
  db = normalizeListingBottomMeta(bk.data);
  if (!db.meta) db.meta = {};
  db.meta.updatedAt = todayStr();
  db.meta.updatedAtMs = Date.now();
  ui.selectedListingId = db.listings[0]?.id || null;
  ui.selectedDemandId = db.buyerDemands[0]?.id || null;
  ui.selectedDevId = db.devCases[0]?.id || null;
  ui.selectedHouseId = db.houses[0]?.id || null;
  ui.selectedCommId = db.communities[0]?.id || null;
  ui.selectedContactId = db.contacts[0]?.id || null;
  ui.mobileDetailOpen = false;
  persist('↩ 已還原載入前的本機資料（尚未自動覆蓋雲端）', { skipCloud: true, keepRev: true });
  render();
  return true;
}

function openCloudConflictModal(conflictInfo) {
  const isUninitialized = conflictInfo?.conflictReason === 'uninitialized_device';
  const cloudTime = conflictInfo?.cloudRev ? new Date(conflictInfo.cloudRev).toLocaleString('zh-TW', { hour12: false }) : (conflictInfo?.cloudUpdatedAt || '既有正式版本');
  const localTime = db?.meta?.updatedAtMs ? new Date(db.meta.updatedAtMs).toLocaleString('zh-TW', { hour12: false }) : (db?.meta?.updatedAt || '本機版本');
  openModal(`
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <h3 class="font-bold text-base text-[var(--error)]">${isUninitialized ? '🛡 新裝置首次同步保護（已攔截自動覆蓋）' : '⚠ 偵測到跨裝置雲端版本衝突'}</h3>
        <button id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)]">✕</button>
      </div>
      <div class="text-xs leading-relaxed text-[var(--muted-foreground)]">
        ${isUninitialized
          ? 'Google 硬碟已經有您的正式資料庫，但<b>目前這台裝置尚未從雲端載入過</b>（版本號為 0）。為避免空白或舊範例覆蓋正式資料，系統已自動攔截上傳。'
          : 'Google 硬碟上的資料庫比您上次同步的版本更新（可能剛在另一支手機或電腦修改過）。為避免互相覆蓋，請選擇處理方式：'}
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        <div class="p-3 rounded-xl bg-[var(--background)] border border-primary-soft">
          <div class="font-bold text-[var(--primary)]">☁ 雲端最新版</div>
          <div class="text-[var(--muted-foreground)] mt-1">${esc(cloudTime)}</div>
        </div>
        <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)]">
          <div class="font-bold text-[var(--foreground)]">📱 目前裝置本機版</div>
          <div class="text-[var(--muted-foreground)] mt-1">${esc(localTime)}</div>
          <div class="text-[11px] text-[var(--muted-foreground)] mt-0.5">房屋 ${(db.houses || []).length} · 庫存 ${(db.listings || []).length} · 關係人 ${(db.contacts || []).length}</div>
        </div>
      </div>
      <div class="text-[11px] text-[var(--muted-foreground)] bg-[var(--primary-light)]/45 border border-primary-soft rounded-xl p-2.5 leading-relaxed">
        ・選「<b>下載雲端最新版</b>」前，系統會先將目前本機資料留存一份安全備份於此裝置。<br/>
        ・選「<b>以本機覆蓋雲端</b>」前，GAS 會先在 Google 硬碟自動建立一份「<b>覆蓋前備份</b>」快照。
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button id="m-pull-cloud" class="py-2.5 rounded-xl text-xs font-bold btn-primary">⬇ 下載雲端最新版（建議）</button>
        <button id="m-force-push" class="py-2.5 rounded-xl text-xs font-bold btn-danger-outline">⬆ 先備份雲端再以本機覆蓋</button>
      </div>
    </div>
  `);
  document.getElementById('m-close').onclick = closeModal;
  document.getElementById('m-pull-cloud').onclick = async () => {
    closeModal();
    await cloudPull({ silent: false });
  };
  document.getElementById('m-force-push').onclick = async () => {
    closeModal();
    await cloudPush({ force: true, silent: false });
  };
}

async function cloudPush({ force = false, silent = false } = {}) {
  if (!isCloudConfigured()) {
    if (!silent) showToast('請先在「雲端／備份」完成 Google 硬碟設定');
    return { ok: false, skipped: true };
  }
  if (cloudState.inFlight) return { ok: false, busy: true };

  // Pre-upload self-validation: NEVER push duplicate IDs or malformed tables to Google Drive!
  const localCheck = validateImportedV1(db);
  if (!localCheck.ok) {
    cloudState.status = 'error';
    cloudState.message = '本機資料異常已攔截';
    updateSaveStatusUI();
    if (!silent) {
      showValidationErrorsModal('上傳已中止：本機資料存在重複 ID 或格式異常', localCheck.errors, { repairTarget: 'local' });
    } else {
      showToast('⚠ 上傳已中止：本機偵測到重複 ID，請至「雲端／備份」一鍵修復');
    }
    return { ok: false, validationFailed: true, errors: localCheck.errors };
  }

  cloudState.inFlight = true;
  cloudState.status = 'syncing';
  cloudState.message = '';
  updateSaveStatusUI();
  try {
    const expectedRev = Number(cloudCfg.lastCloudRev) || 0;
    // Client-side first-sync guard: even before GAS v1.1.7 is redeployed, NEVER allow expectedRev===0 to blindly overwrite an existing cloud LIVE.json!
    if (!force && expectedRev === 0) {
      const metaCheck = await cloudRequest({ action: 'meta' });
      if (metaCheck && metaCheck.ok && !metaCheck.empty && Number(metaCheck.rev) > 0) {
        const conflictObj = {
          ok: false,
          conflict: true,
          conflictReason: 'uninitialized_device',
          cloudRev: Number(metaCheck.rev) || 0,
          cloudUpdatedAt: metaCheck.updatedAt || '',
          error: 'Google 硬碟已有正式資料庫，但本裝置尚未同步過（版本號為 0）。',
        };
        cloudState.status = 'conflict';
        cloudState.conflictData = conflictObj;
        updateSaveStatusUI();
        openCloudConflictModal(conflictObj);
        return conflictObj;
      }
    }

    const res = await cloudRequest({
      action: 'push',
      expectedRev,
      force: Boolean(force),
      backupBeforeOverwrite: Boolean(force),
      data: db,
    });
    if (res.conflict) {
      cloudState.status = 'conflict';
      cloudState.conflictData = res;
      updateSaveStatusUI();
      openCloudConflictModal(res);
      return res;
    }
    if (!res.ok) {
      throw new Error(res.error || '雲端上傳失敗');
    }
    const serverRev = Number(res.rev) || db.meta.updatedAtMs || Date.now();
    if (!db.meta) db.meta = {};
    db.meta.updatedAtMs = serverRev;
    if (Number(res.cloudSeq) > 0) db.meta.cloudSeq = Number(res.cloudSeq);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(db)); } catch (_) {}

    cloudCfg.lastCloudRev = serverRev;
    cloudCfg.lastCloudSyncAt = formatNowTimeShort();
    cloudCfg.pendingSync = false;
    saveCloudCfg();
    cloudState.status = 'synced';
    cloudState.message = '';
    updateSaveStatusUI();
    if (!silent) {
      const bkNote = res.preOverwriteBackup ? '（已先自動留存覆蓋前快照）' : '';
      showToast(`☁ 已同步至 Google 硬碟 (${cloudCfg.lastCloudSyncAt})${bkNote}`);
    }
    maybeRunWeeklyCloudBackup();
    return res;
  } catch (err) {
    cloudCfg.pendingSync = true;
    saveCloudCfg();
    cloudState.status = 'error';
    cloudState.message = navigator.onLine === false ? '離線中' : '連線失敗';
    updateSaveStatusUI();
    if (!silent) showToast(`雲端同步失敗：${err?.message || '請檢查網路或 GAS 設定'}`);
    return { ok: false, error: err?.message || 'error' };
  } finally {
    cloudState.inFlight = false;
  }
}

async function cloudPull({ silent = false } = {}) {
  if (!isCloudConfigured()) {
    if (!silent) showToast('請先在「雲端／備份」完成 Google 硬碟設定');
    return { ok: false, skipped: true };
  }
  cloudState.inFlight = true;
  cloudState.status = 'syncing';
  updateSaveStatusUI();
  try {
    const res = await cloudRequest({ action: 'pull' });
    if (!res.ok) throw new Error(res.error || '讀取雲端失敗');
    if (res.empty || !res.data) {
      cloudState.status = 'idle';
      updateSaveStatusUI();
      if (!silent) showToast('Google 硬碟尚無雲端資料庫，請先按「雲端上傳」建立');
      return res;
    }
    const v = validateImportedV1(res.data);
    if (!v.ok) {
      cloudState.status = 'error';
      cloudState.message = '雲端格式異常';
      updateSaveStatusUI();
      showValidationErrorsModal('雲端資料驗證失敗', v.errors, { repairTarget: 'cloud', rawData: res.data, cloudRev: res.rev });
      return { ok: false, errors: v.errors };
    }
    // 本機資料被雲端版本取代前，先在本機留存一份可還原的覆蓋前備份
    saveLocalPreOverwriteBackup(silent ? '自動雲端載入前備份' : '手動雲端載入前備份');
    db = normalizeListingBottomMeta(res.data);
    if (!db.meta) db.meta = {};
    if (!db.meta.updatedAtMs) db.meta.updatedAtMs = Number(res.rev) || Date.now();
    ui.selectedListingId = db.listings[0]?.id || null;
    ui.selectedDemandId = db.buyerDemands[0]?.id || null;
    ui.selectedDevId = db.devCases[0]?.id || null;
    ui.selectedHouseId = db.houses[0]?.id || null;
    ui.selectedCommId = db.communities[0]?.id || null;
    ui.selectedContactId = db.contacts[0]?.id || null;
    ui.mobileDetailOpen = false;
    cloudCfg.lastCloudRev = Number(res.rev) || db.meta.updatedAtMs;
    cloudCfg.lastCloudSyncAt = formatNowTimeShort();
    cloudCfg.pendingSync = false;
    saveCloudCfg();
    cloudState.status = 'synced';
    cloudState.message = '';
    persist('', { skipCloud: true, keepRev: true });
    render();
    if (!silent) showToast(`☁ 已載入雲端最新資料 (${cloudCfg.lastCloudSyncAt})｜原資料已暫存本機備份`);
    return { ok: true, rev: cloudCfg.lastCloudRev };
  } catch (err) {
    cloudState.status = 'error';
    cloudState.message = '讀取失敗';
    updateSaveStatusUI();
    if (!silent) showToast(`雲端下載失敗：${err?.message || '請檢查設定'}`);
    return { ok: false, error: err?.message || 'error' };
  } finally {
    cloudState.inFlight = false;
  }
}

function sanitizeSnapshotLabel(raw) {
  return String(raw || '')
    .trim()
    .replace(/[\\/:*?"<>|\s]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
}

function buildSnapshotFileNamePreview(label, locked) {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;
  const safe = sanitizeSnapshotLabel(label);
  return locked
    ? `C.C.LIN_LOCKED_${stamp}${safe ? `_${safe}` : ''}.json`
    : `C.C.LIN_手動備份_${stamp}${safe ? `_${safe}` : ''}.json`;
}

function parseSnapshotDisplayInfo(name) {
  const n = String(name || '');
  const locked = n.includes('_LOCKED_');
  const mLocked = n.match(/^C\.C\.LIN_LOCKED_(\d{4}-\d{2}-\d{2}_\d{4})(?:_(.+))?\.json$/i);
  if (mLocked) {
    return { locked: true, badge: '🔒 永久', label: mLocked[2] ? mLocked[2].replace(/_/g, ' ') : '永久鎖定快照', stamp: mLocked[1].replace('_', ' ') };
  }
  const mPreOver = n.match(/^C\.C\.LIN_覆蓋前備份_(\d{4}-\d{2}-\d{2}_\d{4,6})\.json$/i);
  if (mPreOver) {
    return { locked: false, badge: '覆蓋前備份', label: '覆蓋前自動保護快照', stamp: mPreOver[1].replace('_', ' ') };
  }
  const mManual = n.match(/^C\.C\.LIN_手動備份_(\d{4}-\d{2}-\d{2}_\d{4})(?:_(.+))?\.json$/i);
  if (mManual) {
    return { locked: false, badge: '手動快照', label: mManual[2] ? mManual[2].replace(/_/g, ' ') : '手動快照', stamp: mManual[1].replace('_', ' ') };
  }
  const mWeekly = n.match(/^C\.C\.LIN_每週備份_(\d{4}-\d{2}-\d{2})\.json$/i);
  if (mWeekly) {
    return { locked: false, badge: '每週自動', label: '每週自動備份', stamp: mWeekly[1] };
  }
  return { locked, badge: locked ? '🔒 永久' : '一般備份', label: n.replace(/\.json$/i, ''), stamp: '' };
}

async function cloudSnapshotBackup(kind = 'manual', { silent = false, label = '', locked = false } = {}) {
  if (!isCloudConfigured()) {
    if (!silent) showToast('請先在「雲端／備份」完成 Google 硬碟設定');
    return { ok: false, skipped: true };
  }
  try {
    const cleanLabel = String(label || '').trim();
    const isLocked = Boolean(locked);
    if (!silent) showToast(isLocked ? '🔒 正在建立永久鎖定雲端快照...' : '☁ 正在建立 Google 硬碟快照備份...');
    const res = await cloudRequest({
      action: 'backup',
      kind,
      label: cleanLabel,
      locked: isLocked,
      data: db,
    });
    if (!res.ok) throw new Error(res.error || '快照備份失敗');
    if (kind === 'weekly') {
      cloudCfg.lastWeeklyBackupAt = todayStr();
      saveCloudCfg();
    }
    if (!silent) {
      showToast(isLocked
        ? `🔒 已建立永久鎖定快照：${res.fileName || '成功'}`
        : `☁ 已備份快照至 Google 硬碟：${res.fileName || '成功'}`);
    }
    return res;
  } catch (err) {
    if (!silent) showToast(`雲端快照備份失敗：${err?.message || '請檢查網路'}`);
    return { ok: false, error: err?.message || 'error' };
  }
}

const BACKUP_CYCLE_OPTIONS = [
  { days: 1, label: '1天' },
  { days: 7, label: '7天' },
  { days: 30, label: '1月' },
];
const AUTO_BACKUP_FILE_RE = /^C\.C\.LIN_每週備份_(\d{4}-\d{2}-\d{2})\.json$/i;
let autoBackupInFlight = false;

function getBackupCycleDays() {
  const d = Number(cloudCfg.backupCycleDays);
  return [1, 7, 30].includes(d) ? d : 7;
}

function getBackupCycleLabel(days = getBackupCycleDays()) {
  const found = BACKUP_CYCLE_OPTIONS.find((opt) => opt.days === Number(days));
  return found ? found.label : '7天';
}

function extractLatestAutoBackupDate(backups) {
  if (!Array.isArray(backups)) return '';
  let latest = '';
  backups.forEach((b) => {
    const name = String(b?.name || '');
    const m = name.match(AUTO_BACKUP_FILE_RE);
    if (!m) return;
    const dStr = m[1];
    if (!latest || dStr > latest) latest = dStr;
  });
  return latest;
}

function getNextAutoBackupDateStr() {
  if (!cloudCfg.lastWeeklyBackupAt) return '';
  const d = new Date(cloudCfg.lastWeeklyBackupAt + 'T00:00:00');
  if (isNaN(d.getTime())) return '';
  d.setDate(d.getDate() + getBackupCycleDays());
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function isWeeklyBackupDue() {
  if (!isCloudConfigured() || !cloudCfg.weeklyBackup) return false;
  if (!cloudCfg.lastWeeklyBackupAt) return true;
  const cycleDays = getBackupCycleDays();
  // 以日期 00:00 為基準：當現在日期 >= 最新自動備份檔日期 A + X 天（即 diff <= -X）視為已到期
  const diff = diffDaysFromToday(cloudCfg.lastWeeklyBackupAt);
  return diff === null || diff <= -cycleDays;
}

function formatNextAutoBackupHtml() {
  if (!cloudCfg.weeklyBackup) return '';
  if (autoBackupInFlight) return '下次備份：<b>已到期（自動備份中…）</b>';
  const nextStr = getNextAutoBackupDateStr();
  if (!nextStr) return isCloudConfigured() ? '下次備份：<b>尚無自動備份檔</b>' : '';
  // 內部嚴格以 YYYY-MM-DD 00:00 為基準判斷，但畫面僅顯示日期
  const dueNow = isWeeklyBackupDue();
  return dueNow
    ? `下次備份：<b>${esc(nextStr)}</b><span class="text-[var(--warning)] font-semibold">（已到期）</span>`
    : `下次備份：<b>${esc(nextStr)}</b>`;
}

function refreshOpenCloudModalBackupStatus() {
  const lastEl = document.getElementById('c-last-backup-val');
  if (lastEl) lastEl.textContent = cloudCfg.lastWeeklyBackupAt || '尚未建立';
  const nextEl = document.getElementById('c-next-backup-note');
  if (nextEl) {
    const html = formatNextAutoBackupHtml();
    if (cloudCfg.weeklyBackup && html) {
      nextEl.innerHTML = html;
      nextEl.classList.remove('hidden');
    } else {
      nextEl.classList.add('hidden');
    }
  }
}

async function syncLatestAutoBackupDateFromCloud() {
  if (!isCloudConfigured()) return { ok: false, skipped: true };
  try {
    const res = await cloudRequest({ action: 'listBackups' });
    if (!res || !res.ok) return { ok: false, error: res?.error || 'listBackups failed' };
    const latest = extractLatestAutoBackupDate(res.backups);
    if (cloudCfg.lastWeeklyBackupAt !== latest) {
      cloudCfg.lastWeeklyBackupAt = latest;
      saveCloudCfg();
    }
    refreshOpenCloudModalBackupStatus();
    return { ok: true, latest };
  } catch (err) {
    return { ok: false, error: err?.message || 'error' };
  }
}

async function maybeRunWeeklyCloudBackup({ refreshRemote = false } = {}) {
  if (!isCloudConfigured() || !cloudCfg.weeklyBackup) return false;
  if (autoBackupInFlight) return false;
  if (refreshRemote) {
    await syncLatestAutoBackupDateFromCloud();
  }
  if (!isWeeklyBackupDue()) {
    refreshOpenCloudModalBackupStatus();
    return false;
  }
  autoBackupInFlight = true;
  refreshOpenCloudModalBackupStatus();
  try {
    const res = await cloudSnapshotBackup('weekly', { silent: true });
    if (res && res.ok) {
      showToast(`☁ 已自動完成定期雲端備份（${getBackupCycleLabel()}｜${todayStr()}）`);
      return true;
    }
    showToast(`自動備份失敗：${res?.error || '請檢查網路或 GAS 設定'}`);
    return false;
  } finally {
    autoBackupInFlight = false;
    refreshOpenCloudModalBackupStatus();
  }
}

async function cloudStartupCheck() {
  if (!isCloudConfigured()) return;
  if (cloudCfg.autoSync) {
    try {
      const meta = await cloudRequest({ action: 'meta' });
      if (meta && meta.ok) {
        const localRev = Number(db?.meta?.updatedAtMs) || 0;
        const lastKnownRev = Number(cloudCfg.lastCloudRev) || 0;
        const cloudRev = Number(meta.rev) || 0;
        if (cloudCfg.pendingSync) {
          if (!meta.empty && cloudRev > 0 && (lastKnownRev === 0 || cloudRev > lastKnownRev)) {
            const conflictObj = {
              ok: false,
              conflict: true,
              conflictReason: lastKnownRev === 0 ? 'uninitialized_device' : 'stale_local',
              cloudRev,
              cloudUpdatedAt: meta.updatedAt || '',
            };
            cloudState.status = 'conflict';
            cloudState.conflictData = conflictObj;
            updateSaveStatusUI();
            openCloudConflictModal(conflictObj);
            return;
          } else {
            await cloudPush({ silent: true });
          }
        } else if (!meta.empty && cloudRev > 0 && (lastKnownRev === 0 || (cloudRev > localRev && cloudRev > lastKnownRev))) {
          await cloudPull({ silent: true });
          showToast('☁ 已自動同步其他裝置的最新雲端資料');
        } else {
          cloudState.status = 'synced';
          updateSaveStatusUI();
        }
      }
    } catch (_) {}
  }
  if (cloudCfg.weeklyBackup) {
    await maybeRunWeeklyCloudBackup({ refreshRemote: true });
  } else {
    await syncLatestAutoBackupDateFromCloud();
  }
}

function scheduleAutoCloudPush() {
  if (!isCloudConfigured() || !cloudCfg.autoSync) return;
  cloudCfg.pendingSync = true;
  saveCloudCfg();
  updateSaveStatusUI();
  clearTimeout(cloudSyncTimer);
  cloudSyncTimer = setTimeout(() => {
    cloudPush({ silent: true });
  }, 2500);
}

function persist(msg, opts) {
  const o = opts || {};
  if (!db.meta) db.meta = {};
  ensureEntityCodes(db);
  db.meta.updatedAt = todayStr();
  if (!o.keepRev) db.meta.updatedAtMs = Date.now();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    updateSaveStatusUI();
  } catch (e) {
    showToast('儲存空間已滿，請立即匯出 JSON 備份');
  }
  if (!o.skipCloud) scheduleAutoCloudPush();
  if (msg) showToast(msg);
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}

// =========================================================================
// 4. Lookup & Derived Helpers
// =========================================================================
const byId = (arr, id) => arr.find((x) => x.id === id) || null;
const getHouse = (id) => byId(db.houses, id);
const getContact = (id) => byId(db.contacts, id);
const getComm = (id) => byId(db.communities, id);
const getListing = (id) => byId(db.listings, id);
const getDemand = (id) => byId(db.buyerDemands, id);
const getDevCase = (id) => byId(db.devCases, id);

// Multi-keyword boolean matcher:
// - 空白 = AND（且）、+ = OR（或）、開頭 - = NOT（排除），例：中山+松山 3房 -電梯
// - 保留中間連字號（C001-A、0912-345-678）與開頭 + 電話（+886）為一般比對
// - 臺->台 normalized, case-insensitive
function matchMultiKeywords(fields, rawQuery) {
  const normalizedQuery = String(rawQuery || '').trim().replace(/臺/g, '台').toLowerCase();
  if (!normalizedQuery) return true;
  const terms = normalizedQuery.split(/\s+/).filter(Boolean);
  if (!terms.length) return true;
  const haystacks = (Array.isArray(fields) ? fields : [fields])
    .flat()
    .map((v) => String(v || '').replace(/臺/g, '台').toLowerCase())
    .filter(Boolean);
  if (!haystacks.length) return false;
  const hasMatch = (sub) => haystacks.some((h) => h.includes(sub));
  return terms.every((term) => {
    if (term.startsWith('-') && term.length > 1) {
      const negBody = term.slice(1);
      const negParts = negBody.startsWith('+')
        ? [negBody]
        : negBody.split('+').filter(Boolean);
      if (!negParts.length) return true;
      return !negParts.some((p) => hasMatch(p));
    }
    if (term.includes('+') && !term.startsWith('+')) {
      const orParts = term.split('+').filter(Boolean);
      if (!orParts.length) return true;
      return orParts.some((p) => hasMatch(p));
    }
    return hasMatch(term);
  });
}

// v2.0.0：銷售單獨立行銷案名優先（避免聯盟同屋重複接案互相覆蓋共享房屋案名），空白時自然退回房屋主檔案名
function getListingDisplayTitle(listing, house) {
  const lTitle = cleanPlaceholder(listing?.title);
  if (lTitle) return lTitle;
  const h = house || (listing?.houseId ? getHouse(listing.houseId) : null);
  if (typeof getHouseDisplayTitle === 'function') return getHouseDisplayTitle(h) || '';
  return cleanPlaceholder(h?.title) || cleanPlaceholder(h?.addressRaw) || h?.id || listing?.id || '';
}

function matchesParkingFilter(parkingType, filterVal) {
  if (!filterVal || filterVal === '全部') return true;
  const p = String(parkingType || '無').trim() || '無';
  if (filterVal === '有車位') return p !== '無';
  return p === filterVal;
}

// Human-readable semantic asset identifier (replaces opaque H-0003 in UI; immutable id stays internal FK)
function getHouseAssetTag(h) {
  if (!h) return { code: '未關聯房屋', regBadge: '', full: '未關聯房屋' };
  const distFull = String(h.district || '').trim();
  const comm = h.communityId ? getComm(h.communityId) : null;
  const addr = String(h.addressRaw || '').trim();
  let code = '';
  if (comm?.title) {
    const rawCommTitle = String(comm.title).trim();
    const commClean = rawCommTitle.length > 3 ? rawCommTitle.replace(/社區$/, '').trim() : rawCommTitle;
    const flMatch = addr.match(/(\d+(?:樓|F|f)(?:[之\-]\d+)?)$/);
    const pos = flMatch ? flMatch[1] : String(h.unit || h.floor || '').trim();
    code = [distFull, commClean, pos].filter(Boolean).join('・');
  } else {
    code = [distFull, addr || h.title || ''].filter(Boolean).join('・');
  }
  code = code || h.title || '未命名房屋';
  const regBadge = h.buildingRegNo ? `建號 ${h.buildingRegNo}` : '';
  return { code, regBadge, full: regBadge ? `${code}（${regBadge}）` : code };
}

// v2.0.0 配案亮燈判定：公司庫存亮綠燈，非公司／非本人物件同業亮紅燈
function getContactPartnerLight(contactId) {
  const hasCompany = db.listings.some((l) => l.source === '公司' && l.sourceRefId === contactId);
  const hasExternal = db.listings.some((l) => l.source === '配案' && l.sourceRefId === contactId)
    || db.buyerDemands.some((d) => d.partnerContactId === contactId)
    || db.houses.some((h) => (h.relatedContacts || []).some((rc) => rc.contactId === contactId && ['同業仲介', '承辦窗口', '中間人'].includes(rc.role)));
  return { hasCompany, hasExternal, any: hasCompany || hasExternal };
}

function getDerivedRoles(contactId) {
  const roles = new Set();
  if (db.houses.some((h) => (h.owners || []).some((o) => o.contactId === contactId))) roles.add('屋主');
  if (db.buyerDemands.some((d) => d.buyerContactId === contactId)) roles.add('買方');
  if (getContactPartnerLight(contactId).any) roles.add('配案');
  if (db.communities.some((c) => (c.contactIds || []).includes(contactId))) roles.add('窗口');
  if (db.contacts.some((c) => c.referredByContactId === contactId)) roles.add('介紹人／親友');
  return [...roles];
}

function getEffectiveContactRoles(contact) {
  if (!contact) return [];
  const derived = getDerivedRoles(contact.id);
  const selfSelected = (contact.manualRoles || []).filter((r) => SELF_SELECT_ROLES.includes(r));
  return [...new Set([...derived, ...selfSelected])];
}

function getContactStats(contactId) {
  const houseCount = db.houses.filter((h) => (h.owners || []).some((o) => o.contactId === contactId)).length;
  const sellerDeals = db.listings.filter((l) => l.status === '已成交' && (getHouse(l.houseId)?.owners || []).some((o) => o.contactId === contactId)).length;
  const buyerDeals = db.buyerDemands.filter((d) => d.status === '已成交' && d.buyerContactId === contactId).length;
  const referralCount = db.contacts.filter((c) => c.referredByContactId === contactId).length;
  const logs = db.activityLogs
    .filter((l) => (l.contactIds || []).includes(contactId) || (l.refType === 'contact' && l.refId === contactId) || (Array.isArray(l.linkedRefs) && l.linkedRefs.some((r) => r.type === 'contact' && r.id === contactId)))
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  const daysSince = logs.length ? Math.max(0, -diffDaysFromToday(logs[0].date)) : null;
  return { houseCount, closedDealCount: sellerDeals + buyerDeals, referralCount, daysSince };
}

function getDevLetterSummary(devCaseId) {
  const list = db.letterHistory.filter((x) => x.devCaseId === devCaseId).sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  return {
    round: list.length ? Math.max(...list.map((x) => x.round)) : 0,
    lastDate: list[0]?.sentAt || '',
    history: list,
  };
}

function hasCoexistenceConflict(houseId) {
  const activeListings = db.listings.filter((l) => l.houseId === houseId && ['銷售中', '收斡議價中'].includes(l.status));
  const activeDevs = db.devCases.filter((d) => d.houseId === houseId && ['A・重點開發', 'B・持續追蹤', 'C・初接觸'].includes(d.status));
  return activeListings.length > 0 && activeDevs.length > 0 ? { activeListings, activeDevs } : null;
}

function renderConflictBanner(houseId) {
  const c = hasCoexistenceConflict(houseId);
  if (!c) return '';
  const h = getHouse(houseId);
  return `
    <div class="p-3 rounded-xl tint-warning border border-warning-soft text-xs space-y-1">
      <div class="font-bold">⚠ 開發與在售庫存並存警示：${esc(h?.title || '')}</div>
      <div>此房屋同時存在 <b>${c.activeListings.length} 筆在售庫存</b>（${c.activeListings.map((l) => `${l.source}・${l.status}`).join('、')}）與 <b>${c.activeDevs.length} 筆開發追蹤</b>（${c.activeDevs.map((d) => d.status).join('、')}）。共用同筆房屋主檔，請確認委託權限與同業／同事合作關係。</div>
    </div>
  `;
}

function findEntityNextOpenReminder(sourceType, sourceId) {
  return db.reminders
    .filter((r) => r.status === 'open' && r.sourceType === sourceType && r.sourceId === sourceId)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0] || null;
}

// Deduplication checkers (never auto-merge!)
function findDuplicateHouses(buildingRegNo, city, district, addrRaw, excludeId) {
  const reg = isValidRegNo(buildingRegNo) ? cleanPlaceholder(buildingRegNo) : '';
  const cleanAddr = cleanPlaceholder(addrRaw);
  const key = cleanAddr ? normalizeAddressKey(city, district, cleanAddr) : '';
  if (!reg && !key) return [];
  return db.houses.filter((h) => {
    if (h.id === excludeId) return false;
    const hReg = isValidRegNo(h.buildingRegNo) ? cleanPlaceholder(h.buildingRegNo) : '';
    if (reg && hReg && hReg === reg) return true;
    if (key && cleanPlaceholder(h.addressRaw) && h.addressKey === key) return true;
    return false;
  }).map((h) => {
    const hReg = isValidRegNo(h.buildingRegNo) ? cleanPlaceholder(h.buildingRegNo) : '';
    return {
      house: h,
      reason: (reg && hReg === reg) ? '建號完全相同（高信心）' : '正規化縣市＋行政區＋門牌地址相同（中信心）',
    };
  });
}

function normalizeMailAddrForDup(raw) {
  const fullToHalf = (str) => String(str || '').replace(/[\uff01-\uff5e]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0));
  return fullToHalf(raw)
    .replace(/\s+/g, '')
    .replace(/^(中華民國)?(臺灣|台灣)?(臺北市|台北市|新北市|桃園市|臺中市|台中市|臺南市|台南市|高雄市)/, '')
    .replace(/^[^\s]{1,3}[區鄉鎮市]/, '')
    .toLowerCase();
}

function isSimilarMailAddress(aRaw, bRaw) {
  const a = normalizeMailAddrForDup(aRaw);
  const b = normalizeMailAddrForDup(bRaw);
  if (!a || !b || a.length < 4 || b.length < 4) return false;
  if (a === b) return true;
  // Extract street + lane + number core up to first 號/樓/之 to avoid matching different numbers on same road
  const numCore = (s) => {
    const m = s.match(/^(.+?\d+號)/);
    return m ? m[1] : s;
  };
  const ca = numCore(a);
  const cb = numCore(b);
  if (ca === cb && ca.includes('號')) return true;
  return false;
}

function findDuplicateContacts(name, phoneRaw, lineId, mailAddress, excludeId) {
  const pKey = normalizePhone(phoneRaw);
  const lId = String(lineId || '').trim().toLowerCase();
  const nm = String(name || '').trim();
  const hits = [];
  db.contacts.forEach((c) => {
    if (c.id === excludeId) return;
    if (pKey && (c.phones || []).some((p) => p.phoneKey === pKey)) {
      hits.push({ contact: c, reason: '電話號碼相同（高信心）' });
    } else if (lId && c.lineId && c.lineId.trim().toLowerCase() === lId) {
      hits.push({ contact: c, reason: 'LINE ID 相同（高信心）' });
    } else if (nm && mailAddress && c.name === nm && c.mailAddress && isSimilarMailAddress(mailAddress, c.mailAddress)) {
      hits.push({ contact: c, reason: '姓名與正規化通訊地址（含門牌號）相符（中信心）' });
    }
  });
  return hits;
}

// =========================================================================
// 5. Dynamic Matching Engine (Spec Section 5.2)
// =========================================================================
function isExternalBuyerDemand(demand) {
  if (!demand) return false;
  return typeof demand.isExternalBuyer === 'boolean' ? demand.isExternalBuyer : demand.source === '配案';
}

function sortByLatest(arr, dir = 'desc') {
  return [...(arr || [])]
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => {
      const ta = String(a.item?.updatedAt || a.item?.createdAt || a.item?.contractStart || '');
      const tb = String(b.item?.updatedAt || b.item?.createdAt || b.item?.contractStart || '');
      const cmp = dir === 'asc' ? ta.localeCompare(tb) : tb.localeCompare(ta);
      if (cmp !== 0) return cmp;
      return dir === 'asc' ? (a.idx - b.idx) : (b.idx - a.idx);
    })
    .map((x) => x.item);
}

function getMatchRole(listing, demand) {
  const isExt = isExternalBuyerDemand(demand);
  if (!isExt && listing.source === '個人') return '全泡';
  if (!isExt && listing.source !== '個人') return '出客';
  if (isExt && listing.source === '個人') return '出案';
  return null; // 外部客需 × 非個人案 自動排除
}

const NON_RESIDENTIAL_MATCH_TYPES = ['土地', '農地', '保育地', '車位／其他'];

function evaluateDynamicMatches() {
  const results = [];
  const activeListings = db.listings.filter((l) => ['銷售中', '收斡議價中'].includes(l.status));
  const activeDemands = db.buyerDemands.filter((d) => ['急尋積極', '正常看屋'].includes(d.status));

  activeListings.forEach((listing) => {
    const house = getHouse(listing.houseId);
    if (!house) return;
    const recentDrop = db.priceHistory
      .filter((ph) => ph.listingId === listing.id && ph.newPrice < ph.oldPrice)
      .sort((a, b) => b.changedAt.localeCompare(a.changedAt))[0];

    activeDemands.forEach((demand) => {
      const role = getMatchRole(listing, demand);
      if (!role) return; // Exclude non-personal × non-personal

      const buyer = getContact(demand.buyerContactId);

      // Hard filter 0: Exclude land / farmland / conservation / parking-only when buyer wants residential
      const pt = demand.prefTypes || [];
      const hType = String(house.buildingType || '').trim();
      const buyerWantsLandOrParking = pt.some((t) => NON_RESIDENTIAL_MATCH_TYPES.includes(t) || /土地|農地|保育地|車位/.test(String(t || '')));
      const buyerIsResidential = pt.length > 0 && !pt.includes('不限') && !buyerWantsLandOrParking;
      const houseIsLandOrParking = NON_RESIDENTIAL_MATCH_TYPES.includes(hType) || /^(土地|農地|保育地|車位)$/.test(hType);
      if (buyerIsResidential && houseIsLandOrParking) return;

      // Hard filter 1: Parking
      const pType = house.parkingType || '無';
      if (demand.parkingPref === '必備坡平' && pType !== '坡平') return;
      if (demand.parkingPref === '坡平或機械皆可' && pType === '無') return;

      // Hard filter 2: Budget upper (+flex %) & lower (50% floor) protection
      const flex = Number(demand.budgetFlexPct ?? 10);
      const ask = Number(listing.priceAsk) || 0;
      const bud = Number(demand.budgetMax) || 0;
      let budgetLevel = 'ok';
      if (bud > 0 && ask > 0) {
        if (ask > bud * (1 + flex / 100)) return;
        if (ask < bud * 0.5) return; // 價格層級不符（開價低於買方預算 50%），不列入配對
        if (ask > bud) budgetLevel = 'stretch';
      }

      let score = 0;
      const reasons = [];
      const warns = [];

      // District (30)
      const pd = demand.prefDistricts || [];
      if (!pd.length || pd.includes('不限') || pd.includes(house.district)) {
        score += 30;
        reasons.push(`區域相符（${house.district}）`);
      } else {
        warns.push(`區域不同（要 ${pd.join('/')}）`);
      }

      // Budget (35 / 22)
      if (bud <= 0 || ask <= 0) {
        score += 20;
        reasons.push('預算或開價待補');
      } else if (budgetLevel === 'ok') {
        score += 35;
        reasons.push(`預算 ${bud}萬 ≥ 開價 ${ask}萬`);
      } else {
        score += 22;
        const pct = (((ask - bud) / bud) * 100).toFixed(1);
        warns.push(`微超預算 +${pct}%（彈性 ${flex}% 內）`);
      }

      // Building Type (20)
      if (!pt.length || pt.includes('不限') || pt.includes(house.buildingType)) {
        score += 20;
        reasons.push(`類型相符（${house.buildingType}）`);
      } else {
        warns.push(`類型不同（案為 ${house.buildingType}）`);
      }

      // Main Ping (15)
      const pMain = Number(house.pingMain) || 0;
      const minP = Number(demand.minPingMain) || 0;
      if (minP <= 0 || pMain <= 0) {
        score += 8;
      } else if (pMain >= minP) {
        score += 15;
        reasons.push(`主建 ${pMain}坪 ≥ ${minP}坪`);
      } else {
        warns.push(`主建偏小（${pMain} < ${minP}坪）`);
      }

      // Parking bonus reason
      if (demand.parkingPref === '必備坡平') reasons.push('具坡平車位');
      else if (demand.parkingPref === '坡平或機械皆可') reasons.push(`具${pType}車位`);

      // v1.1.2 Advanced Demand Criteria (optional — legacy demands with blank fields stay 100% untouched)
      const advRoadKws = String(demand.roadKeywords || '')
        .split(/[\s,，、/／]+/)
        .map((x) => x.trim().toLowerCase())
        .filter(Boolean);
      if (advRoadKws.length > 0) {
        const houseBlob = [house.district, house.addressRaw, house.title, house.acquiredNote, listing.viewingRule].join(' ').toLowerCase();
        const kwHits = advRoadKws.filter((kw) => houseBlob.includes(kw));
        if (kwHits.length > 0) {
          score += 5;
          reasons.push(`命中路段／關鍵字（${kwHits.join('、')}）`);
        } else {
          warns.push(`未含偏好路段（${advRoadKws.slice(0, 3).join('／')}）`);
        }
      }

      const dMaxAge = toNullableNumber(demand.maxAge);
      if (dMaxAge !== null && dMaxAge > 0) {
        const hAge = calcHouseAge(house.builtDate);
        if (hAge !== null) {
          if (hAge <= dMaxAge) {
            reasons.push(`屋齡約 ${hAge} 年（≤ ${dMaxAge} 年）`);
          } else {
            score -= (hAge - dMaxAge > 10 ? 15 : 8);
            warns.push(`屋齡約 ${hAge} 年（超過上限 ${dMaxAge} 年）`);
          }
        }
      }

      const dRoomsMin = toNullableNumber(demand.roomsMin);
      const dRoomsMax = toNullableNumber(demand.roomsMax);
      const hRooms = toNullableNumber(house.rooms);
      if ((dRoomsMin !== null || dRoomsMax !== null) && hRooms !== null) {
        const lo = dRoomsMin !== null ? dRoomsMin : 0;
        const hi = dRoomsMax !== null ? dRoomsMax : Infinity;
        if (hRooms >= lo && hRooms <= hi) {
          reasons.push(`${hRooms} 房符合區間`);
        } else {
          score -= 10;
          warns.push(`格局 ${hRooms} 房（要 ${dRoomsMin ?? '不限'}–${dRoomsMax ?? '不限'} 房）`);
        }
      }

      const dSizeMin = toNullableNumber(demand.sizeMin);
      const dSizeMax = toNullableNumber(demand.sizeMax);
      const hPingTotal = Number(house.pingTotal) || 0;
      if ((dSizeMin !== null || dSizeMax !== null) && hPingTotal > 0) {
        const lo = dSizeMin !== null ? dSizeMin : 0;
        const hi = dSizeMax !== null ? dSizeMax : Infinity;
        if (hPingTotal >= lo && hPingTotal <= hi) {
          reasons.push(`權狀 ${hPingTotal} 坪符合區間`);
        } else {
          score -= 10;
          warns.push(`權狀 ${hPingTotal} 坪（要 ${dSizeMin ?? '不限'}–${dSizeMax ?? '不限'} 坪）`);
        }
      }

      const dFloorAvoid = Array.isArray(demand.floorAvoid) ? demand.floorAvoid.filter(Boolean) : [];
      let floorAvoidHits = [];
      if (dFloorAvoid.length > 0) {
        const parsedFl = parseMasterFloorInfo('', house.addressRaw);
        const effFloor = toNullableNumber(house.floor) ?? parsedFl.floor;
        const houseText = [house.title, house.addressRaw, house.acquiredNote, listing.viewingRule].join(' ');
        const noElevator = house.hasElevator === '無' || (!house.hasElevator && house.buildingType === '公寓');
        if (dFloorAvoid.includes('1F') && effFloor === 1) floorAvoidHits.push('1F');
        if (dFloorAvoid.includes('4F') && effFloor === 4) floorAvoidHits.push('4F');
        if (dFloorAvoid.includes('頂加') && /頂加|頂樓加蓋/.test(houseText)) floorAvoidHits.push('頂加');
        if (dFloorAvoid.includes('無電梯高樓') && noElevator && effFloor !== null && effFloor >= 4) floorAvoidHits.push('無電梯高樓');
        if (floorAvoidHits.length > 0) {
          score -= 25;
          warns.push(`命中排除條件（${floorAvoidHits.join('、')}）`);
        }
      }

      const dDownPay = toNullableNumber(demand.downPayment);
      if (dDownPay !== null && dDownPay > 0 && ask > 0) {
        const dpPct = Math.round((dDownPay / ask) * 100);
        if (dpPct >= 20) reasons.push(`自備款 ${dDownPay}萬（約 ${dpPct}%）`);
        else warns.push(`自備款 ${dDownPay}萬（僅約 ${dpPct}%，留意貸款成數）`);
      }

      score = Math.max(0, Math.min(100, Math.round(score)));

      // Detect price drop newly fitting
      const isPriceDropNewFit = !!(recentDrop && bud > 0 && recentDrop.oldPrice > bud && recentDrop.newPrice <= bud);

      let fitTier = '部分符合';
      let fitCls = 'tint-primary';
      if (floorAvoidHits.length > 0) { fitTier = '命中排除條件'; fitCls = 'tint-error'; }
      else if (score >= 85 && budgetLevel === 'ok') { fitTier = '高度吻合'; fitCls = 'tint-success'; }
      else if (budgetLevel === 'stretch') { fitTier = '微超預算・可談'; fitCls = 'tint-warning'; }

      const existing = db.matches.find((m) => m.listingId === listing.id && m.demandId === demand.id) || null;
      results.push({
        key: `${listing.id}__${demand.id}`,
        match: existing,
        listing, house, demand, buyer,
        role, score, fitTier, fitCls, reasons, warns,
        isPriceDropNewFit,
        stage: existing ? existing.stage : '未通知',
      });
    });
  });

  // Score-first sorting (high matchScore first; urgency & roleWeight as tiebreakers)
  const roleWeight = { '全泡': 3, '出案': 2, '出客': 1 };
  const urgencyWeight = { '高': 3, '中': 2, '低': 1 };
  results.sort((a, b) => (b.score - a.score) || ((urgencyWeight[b.demand?.urgency] || 2) - (urgencyWeight[a.demand?.urgency] || 2)) || (roleWeight[b.role] - roleWeight[a.role]));
  return results;
}

function ensureMatchRecord(listingId, demandId) {
  let m = db.matches.find((x) => x.listingId === listingId && x.demandId === demandId);
  if (!m) {
    m = { id: genId('MT'), listingId, demandId, stage: '未通知', viewingDate: '', feedback: '', skipReason: '', createdAt: nowIso(), updatedAt: nowIso() };
    db.matches.push(m);
  }
  return m;
}


function validateImportedV1(raw) {
  const errors = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['JSON 根節點必須是物件（{ ... }）。'] };
  }
  REQUIRED_TABLES.forEach((tbl) => {
    if (!Array.isArray(raw[tbl])) {
      errors.push(`缺少資料表或型態錯誤：「${tbl}」必須是陣列。`);
      return;
    }
    const seen = new Set();
    raw[tbl].forEach((row, idx) => {
      if (!row || typeof row !== 'object' || Array.isArray(row)) {
        errors.push(`「${tbl}」第 ${idx + 1} 筆不是有效物件。`);
        return;
      }
      if (typeof row.id !== 'string' || !row.id.trim()) {
        errors.push(`「${tbl}」第 ${idx + 1} 筆缺少有效的字串 id。`);
        return;
      }
      if (seen.has(row.id)) {
        errors.push(`「${tbl}」存在重複 id：${row.id}。`);
      }
      seen.add(row.id);
    });
  });
  return { ok: errors.length === 0, errors };
}

function validateLegacyPython(raw) {
  const errors = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['JSON 根節點必須是物件（{ ... }）。'] };
  }
  const keys = ['properties', 'sales', 'communities', 'todos'];
  const present = keys.filter((k) => k in raw);
  if (!present.length) {
    return { ok: false, errors: ['既非 v1.0 十二表格式，也未包含舊版 properties／sales／communities／todos 欄位。'] };
  }
  present.forEach((k) => {
    if (!Array.isArray(raw[k])) {
      errors.push(`舊版欄位「${k}」必須是陣列。`);
    } else {
      raw[k].forEach((row, idx) => {
        if (!row || typeof row !== 'object' || Array.isArray(row)) {
          errors.push(`舊版「${k}」第 ${idx + 1} 筆不是有效物件。`);
        }
      });
    }
  });
  return { ok: errors.length === 0, errors };
}

function buildSanitizedExport(sourceDb) {
  return {
    meta: { store: sourceDb.meta?.store || '', updatedAt: todayStr(), exportType: 'sanitized_share_safe', schemaVersion: '1.0' },
    houses: (sourceDb.houses || []).map((h) => ({
      id: h.id, district: h.district, title: (h.title || '').split('（')[0],
      buildingType: h.buildingType, floor: h.floor, floorTotal: h.floorTotal,
      pingMain: h.pingMain, pingSub: h.pingSub, pingTotal: h.pingTotal,
      parkingType: h.parkingType, builtDate: h.builtDate, zoning: h.zoning,
      communityId: h.communityId,
    })),
    listings: (sourceDb.listings || [])
      .filter((l) => ['銷售中', '收斡議價中'].includes(l.status))
      .map((l) => ({
        id: l.id, houseId: l.houseId, source: l.source,
        contractType: l.contractType, priceAsk: l.priceAsk,
        status: l.status, viewingRule: l.viewingRule, externalRef: l.externalRef,
      })),
  };
}

const TABLE_ID_PREFIX = {
  communities: 'M',
  contacts: 'C',
  houses: 'H',
  devCases: 'DV',
  letterHistory: 'LH',
  listings: 'L',
  priceHistory: 'PH',
  buyerDemands: 'D',
  matches: 'MT',
  offerHistory: 'OF',
  activityLogs: 'AL',
  reminders: 'R',
};

function repairDuplicateIds(targetDb) {
  const d = targetDb || db;
  const repaired = [];
  if (!d || typeof d !== 'object') return { count: 0, repaired, validAfter: false };

  REQUIRED_TABLES.forEach((tbl) => {
    if (!Array.isArray(d[tbl])) d[tbl] = [];
    const prefix = TABLE_ID_PREFIX[tbl] || 'ID';
    const seen = new Set();
    d[tbl].forEach((row) => {
      if (!row || typeof row !== 'object' || Array.isArray(row)) return;
      const oldId = typeof row.id === 'string' ? row.id.trim() : '';
      if (!oldId || seen.has(oldId)) {
        let nextId = genId(prefix);
        while (seen.has(nextId)) nextId = genId(prefix);
        row.id = nextId;
        if ('updatedAt' in row) row.updatedAt = nowIso();
        repaired.push({
          table: tbl,
          oldId: oldId || '(空白)',
          newId: nextId,
          label: row.title || row.name || row.externalRef || '',
        });
      }
      seen.add(row.id);
    });
  });

  const checkAfter = validateImportedV1(d);
  return { count: repaired.length, repaired, validAfter: checkAfter.ok, errorsAfter: checkAfter.errors };
}

function showValidationErrorsModal(title, errors, opts) {
  const o = opts || {};
  const hasDupOrMissingId = (errors || []).some((e) => /重複 id|缺少有效的字串 id/.test(String(e)));
  const canRepairLocal = hasDupOrMissingId && (o.repairTarget === 'local' || !o.rawData);
  const canRepairCloud = hasDupOrMissingId && o.repairTarget === 'cloud' && o.rawData && typeof o.rawData === 'object';

  openModal(`
    <div class="space-y-3">
      <div class="flex items-center justify-between">
        <h3 class="font-bold text-base text-[var(--error)]">${esc(title)}</h3>
        <button id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)]">✕</button>
      </div>
      <div class="text-xs text-[var(--muted-foreground)]">${o.repairTarget === 'local' ? '為保護雲端主檔不被異常資料覆蓋，已自動攔截此次上傳。' : '已暫停套用，原本本機資料<b>完全保留未受影響</b>。'}請檢查以下問題：</div>
      <ul class="text-xs bg-[var(--background)] border border-error-soft rounded-xl p-3 space-y-1 max-h-60 overflow-y-auto list-disc pl-6">
        ${errors.slice(0, 20).map((err) => `<li>${esc(err)}</li>`).join('')}
        ${errors.length > 20 ? `<li class="text-[var(--muted-foreground)]">... 其餘 ${errors.length - 20} 項省略</li>` : ''}
      </ul>
      <div id="m-repair-result" class="hidden text-xs p-2.5 rounded-xl"></div>
      <div class="space-y-2">
        ${canRepairCloud ? `<button id="m-repair-cloud" class="w-full py-2.5 rounded-xl text-xs font-bold btn-accent">🛠 自動修復這份雲端資料的重複 ID 並載入</button>` : ''}
        ${canRepairLocal ? `<button id="m-repair-local" class="w-full py-2.5 rounded-xl text-xs font-bold btn-accent">🛠 一鍵修復本機重複 ID</button>` : ''}
        <button id="m-ok" class="w-full py-2 rounded-xl text-xs font-bold bg-[var(--primary)] text-[var(--primary-foreground)]">知道了</button>
      </div>
    </div>
  `);
  document.getElementById('m-close').onclick = closeModal;
  document.getElementById('m-ok').onclick = closeModal;

  const resBox = document.getElementById('m-repair-result');
  const btnLocal = document.getElementById('m-repair-local');
  if (btnLocal) btnLocal.onclick = async () => {
    const rep = repairDuplicateIds(db);
    if (rep.validAfter) {
      persist(`🛠 已修復 ${rep.count} 筆重複 ID，資料驗證通過`, { skipCloud: true });
      render();
      btnLocal.disabled = true;
      resBox.classList.remove('hidden');
      resBox.className = 'text-xs p-2.5 rounded-xl tint-success border border-primary-soft space-y-2';
      resBox.innerHTML = `
        <div class="font-bold">✓ 已修復 ${rep.count} 筆重複 ID（12 表結構驗證已通過！）</div>
        ${isCloudConfigured() ? `<button type="button" id="m-push-repaired" class="w-full py-2 rounded-lg text-xs font-bold btn-primary">⬆ 立即以修復版覆蓋同步回 Google 硬碟</button>` : ''}
      `;
      const pushBtn = document.getElementById('m-push-repaired');
      if (pushBtn) pushBtn.onclick = async () => {
        closeModal();
        await cloudPush({ force: true, silent: false });
      };
    } else {
      resBox.classList.remove('hidden');
      resBox.className = 'text-xs p-2.5 rounded-xl tint-warning border border-warning-soft';
      resBox.textContent = `已修復 ${rep.count} 筆 ID，但仍有其他結構錯誤：${(rep.errorsAfter || [])[0] || ''}`;
    }
  };

  const btnCloud = document.getElementById('m-repair-cloud');
  if (btnCloud) btnCloud.onclick = async () => {
    const cloned = JSON.parse(JSON.stringify(o.rawData));
    const rep = repairDuplicateIds(cloned);
    if (!rep.validAfter) {
      resBox.classList.remove('hidden');
      resBox.className = 'text-xs p-2.5 rounded-xl tint-error border border-error-soft';
      resBox.textContent = `修復重複 ID 後仍有其他格式異常：${(rep.errorsAfter || [])[0] || ''}`;
      return;
    }
    db = normalizeListingBottomMeta(cloned);
    if (!db.meta) db.meta = {};
    db.meta.updatedAtMs = Date.now();
    ui.selectedListingId = db.listings[0]?.id || null;
    ui.selectedDemandId = db.buyerDemands[0]?.id || null;
    ui.selectedDevId = db.devCases[0]?.id || null;
    ui.selectedHouseId = db.houses[0]?.id || null;
    ui.selectedCommId = db.communities[0]?.id || null;
    ui.selectedContactId = db.contacts[0]?.id || null;
    ui.mobileDetailOpen = false;
    persist(`🛠 已載入並修復雲端 ${rep.count} 筆重複 ID`, { skipCloud: true });
    render();
    btnCloud.disabled = true;
    resBox.classList.remove('hidden');
    resBox.className = 'text-xs p-2.5 rounded-xl tint-success border border-primary-soft space-y-2';
    resBox.innerHTML = `
      <div class="font-bold">✓ 已修復雲端資料中的 ${rep.count} 筆重複 ID 並載入本機！</div>
      <button type="button" id="m-push-cloud-repaired" class="w-full py-2 rounded-lg text-xs font-bold btn-primary">⬆ 立即將修復後乾淨資料覆蓋回 Google 硬碟</button>
    `;
    document.getElementById('m-push-cloud-repaired').onclick = async () => {
      closeModal();
      await cloudPush({ force: true, silent: false });
    };
  };
}

function openManualSnapshotModal() {
  if (!isCloudConfigured()) {
    showToast('請先在「雲端／備份」完成 Google 硬碟設定');
    openDataModal();
    return;
  }
  const quickTags = ['升級前', '同步前', '月底結算', '年底留底'];
  openModal(`
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <h3 class="font-bold text-base">📦 建立手動雲端快照（可永久鎖檔）</h3>
        <button id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)]">✕</button>
      </div>
      <div class="text-xs text-[var(--muted-foreground)] leading-relaxed bg-[var(--background)] border border-[var(--border)] p-3 rounded-xl">
        就像行車紀錄器的「緊急鎖檔」：勾選永久保存後，檔名會加上 <code>_LOCKED_</code> 標記，<b>永遠不會被系統 24 份自動清理上限刪除</b>，適合重大操作或月底留底。
      </div>

      <div class="space-y-2">
        <label class="text-xs space-y-1 block">
          <span class="font-semibold text-[var(--foreground)]">快照自訂名稱（選填）</span>
          <input id="msnap-label" type="text" maxlength="32" placeholder="例如：同步總表前、v1.0.10升級前、年底留底" />
        </label>
        <div class="flex flex-wrap items-center gap-1.5 text-xs">
          <span class="text-[var(--muted-foreground)]">快速標籤：</span>
          ${quickTags.map((t) => `<button type="button" class="msnap-tag px-2.5 py-1 rounded-full bg-[var(--background)] border border-[var(--border)] hover:border-[var(--primary)] hover:text-[var(--primary)] font-semibold" data-tag="${esc(t)}">${esc(t)}</button>`).join('')}
        </div>
      </div>

      <label class="flex items-start gap-2 p-3 rounded-xl border border-primary-soft bg-[var(--primary-light)]/50 cursor-pointer select-none text-xs">
        <input id="msnap-lock" type="checkbox" class="mt-0.5 accent-[var(--primary)]" checked />
        <div>
          <div class="font-bold text-[var(--primary)]">🔒 永久保存（鎖檔，不計入 24 份自動清理上限）</div>
          <div class="text-[var(--muted-foreground)] mt-0.5">取消勾選則存為一般手動備份，與自動快照共用最多 24 份輪替額度。</div>
        </div>
      </label>

      <div class="text-xs bg-[var(--background)] border border-[var(--border)] rounded-xl p-2.5">
        <span class="text-[var(--muted-foreground)]">預計雲端檔名：</span>
        <div id="msnap-preview" class="font-mono text-[11px] font-bold text-[var(--foreground)] mt-0.5 break-all"></div>
      </div>

      <div id="msnap-status" class="hidden text-xs p-3 rounded-xl"></div>

      <div class="flex justify-between items-center gap-2 pt-1">
        <button type="button" id="btn-msnap-back" class="px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--border)] hover:border-[var(--primary)]">← 回雲端中心</button>
        <button type="button" id="btn-msnap-submit" class="px-4 py-2 rounded-xl text-xs font-bold btn-primary">📦 立即建立雲端快照</button>
      </div>
    </div>
  `);

  const labelEl = document.getElementById('msnap-label');
  const lockEl = document.getElementById('msnap-lock');
  const previewEl = document.getElementById('msnap-preview');
  const statusEl = document.getElementById('msnap-status');
  const submitBtn = document.getElementById('btn-msnap-submit');

  const refreshPreview = () => {
    previewEl.textContent = buildSnapshotFileNamePreview(labelEl.value, lockEl.checked);
  };
  refreshPreview();
  labelEl.oninput = refreshPreview;
  lockEl.onchange = refreshPreview;

  document.querySelectorAll('.msnap-tag').forEach((btn) => {
    btn.onclick = () => {
      labelEl.value = btn.dataset.tag || '';
      refreshPreview();
      labelEl.focus();
    };
  });

  document.getElementById('m-close').onclick = closeModal;
  document.getElementById('btn-msnap-back').onclick = openDataModal;
  submitBtn.onclick = async () => {
    const label = labelEl.value.trim();
    const locked = lockEl.checked;
    submitBtn.disabled = true;
    submitBtn.textContent = '建立中...';
    statusEl.classList.remove('hidden');
    statusEl.className = 'text-xs p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)]';
    statusEl.textContent = locked ? '🔒 正在將永久鎖定快照寫入 Google 硬碟...' : '☁ 正在建立手動雲端快照...';

    const res = await cloudSnapshotBackup('manual', { silent: false, label, locked });
    submitBtn.disabled = false;
    submitBtn.textContent = '📦 立即建立雲端快照';
    if (res && res.ok) {
      const isOldGas = locked && res.fileName && !String(res.fileName).includes('_LOCKED_');
      statusEl.className = isOldGas
        ? 'text-xs p-3 rounded-xl tint-warning border border-warning-soft space-y-2'
        : 'text-xs p-3 rounded-xl tint-success border border-primary-soft space-y-2';
      statusEl.innerHTML = isOldGas
        ? `
          <div class="font-bold">⚠ 快照已建立，但 GAS 似乎尚未升級至 v1.0.10</div>
          <div>實際檔名：<code>${esc(res.fileName)}</code>（未含 <code>_LOCKED_</code>）。請回「雲端／備份」重新複製 <b>v1.0.10</b> 的 <code>Code.gs</code> 並執行「管理部署作業 → 建立新版本」。</div>
        `
        : `
          <div class="font-bold">${locked ? '🔒 永久鎖定快照已建立完成！' : '✓ 手動雲端快照已建立完成！'}</div>
          <div class="font-mono text-[11px] break-all">${esc(res.fileName || '')}</div>
          <div class="flex flex-wrap gap-2 pt-1">
            <button type="button" id="btn-msnap-open-list" class="px-3 py-1.5 rounded-lg text-xs font-bold btn-primary">📂 查看／載入雲端快照</button>
            <button type="button" id="btn-msnap-done" class="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--card)]">完成關閉</button>
          </div>
        `;
      const openListBtn = document.getElementById('btn-msnap-open-list');
      if (openListBtn) openListBtn.onclick = openCloudSnapshotsModal;
      const doneBtn = document.getElementById('btn-msnap-done');
      if (doneBtn) doneBtn.onclick = closeModal;
    } else {
      statusEl.className = 'text-xs p-3 rounded-xl tint-error border border-error-soft';
      statusEl.textContent = `建立快照失敗：${res?.error || '請確認網路連線與 GAS 設定'}`;
    }
  };
}

async function openCloudSnapshotsModal() {
  if (!isCloudConfigured()) {
    showToast('請先在「雲端／備份」完成 Google 硬碟設定');
    openDataModal();
    return;
  }
  openModal(`
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <h3 class="font-bold text-base">📂 從雲端快照快速還原</h3>
        <button id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)]">✕</button>
      </div>
      <div id="csnap-body" class="space-y-3">
        <div class="text-xs text-[var(--muted-foreground)] bg-[var(--background)] border border-[var(--border)] rounded-xl p-4 text-center">
          ☁ 正在讀取 Google 硬碟資料夾中的所有雲端快照...
        </div>
      </div>
      <div class="flex justify-between items-center pt-1">
        <button type="button" id="btn-csnap-back" class="px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--border)] hover:border-[var(--primary)]">← 回雲端中心</button>
        <button type="button" id="btn-csnap-new" class="px-3 py-2 rounded-xl text-xs font-bold btn-accent">＋ 建立新鎖檔快照</button>
      </div>
    </div>
  `);
  document.getElementById('m-close').onclick = closeModal;
  document.getElementById('btn-csnap-back').onclick = openDataModal;
  document.getElementById('btn-csnap-new').onclick = openManualSnapshotModal;

  const bodyEl = document.getElementById('csnap-body');
  let backups = [];
  try {
    const res = await cloudRequest({ action: 'listBackups' });
    if (!res.ok) throw new Error(res.error || '無法讀取快照清單');
    backups = Array.isArray(res.backups) ? res.backups : [];
  } catch (err) {
    const msg = String(err?.message || '讀取失敗');
    const needUpgrade = msg.includes('不支援的操作') || msg.includes('listBackups');
    bodyEl.innerHTML = `
      <div class="text-xs p-3.5 rounded-xl tint-error border border-error-soft space-y-2">
        <div class="font-bold">無法讀取雲端快照清單</div>
        <div>${esc(msg)}</div>
        ${needUpgrade ? `<div class="pt-1 text-[var(--foreground)] font-semibold">👉 請回「雲端／備份」展開 GAS 教學，複製 <b>v1.0.10</b> 新版 <code>Code.gs</code> 並執行「<b>部署 → 管理部署作業 → 建立新版本 → 部署</b>」後再試。</div>` : ''}
      </div>
    `;
    return;
  }

  if (!backups.length) {
    bodyEl.innerHTML = `
      <div class="text-xs p-4 rounded-xl bg-[var(--background)] border border-[var(--border)] text-center text-[var(--muted-foreground)] space-y-2">
        <div>目前 Google 硬碟備份資料夾尚無歷史快照檔。</div>
        <div>可點右下角「<b>＋ 建立新鎖檔快照</b>」立即留存一份永久備份。</div>
      </div>
    `;
    return;
  }

  // Default chronological order: newest-first across all snapshots
  const sorted = [...backups].sort((a, b) => (
    new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()
  ));

  const lockedCount = sorted.filter((x) => x.locked).length;
  const regularCount = sorted.length - lockedCount;
  let onlyLocked = false;
  let selectedId = sorted[0].id;
  let confirmArmedId = null;

  const formatSize = (bytes) => {
    const n = Number(bytes) || 0;
    if (n < 1024) return `${n} B`;
    return `${(n / 1024).toFixed(1)} KB`;
  };
  const formatTime = (iso) => {
    if (!iso) return '—';
    try { return new Date(iso).toLocaleString('zh-TW', { hour12: false }); } catch (_) { return iso; }
  };

  const renderSnapList = () => {
    const visible = onlyLocked ? sorted.filter((x) => x.locked) : sorted;
    if (visible.length && !visible.some((x) => x.id === selectedId)) {
      selectedId = visible[0].id;
      confirmArmedId = null;
    }
    const picked = visible.find((x) => x.id === selectedId) || visible[0] || null;
    const pickedInfo = picked ? parseSnapshotDisplayInfo(picked.name) : null;
    bodyEl.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs bg-[var(--background)] border border-[var(--border)] px-3 py-2 rounded-xl">
        <span>共 <b>${visible.length}</b>${onlyLocked ? ` / ${sorted.length}` : ''} 份雲端快照</span>
        <div class="flex items-center gap-2">
          <button type="button" id="csnap-filter-locked" aria-pressed="${onlyLocked ? 'true' : 'false'}" class="px-2 py-0.5 rounded-full font-bold transition-all cursor-pointer ${onlyLocked ? 'tint-warning border border-[var(--warning)] ring-1 ring-[var(--warning)]' : 'tint-warning border border-transparent opacity-85 hover:opacity-100 hover:border-warning-soft'}">🔒 永久鎖檔 ${lockedCount}${onlyLocked ? ' ✓' : ''}</button>
          <span class="px-2 py-0.5 rounded-full font-semibold tint-muted">一般備份 ${regularCount}</span>
        </div>
      </div>

      ${visible.length === 0 ? `
        <div class="text-xs p-4 rounded-xl bg-[var(--background)] border border-[var(--border)] text-center text-[var(--muted-foreground)] space-y-1.5">
          <div>目前沒有「永久鎖檔」快照。</div>
          <div>可再點一次上方「<b>🔒 永久鎖檔</b>」切回全部快照，或點右下角建立新鎖檔快照。</div>
        </div>
      ` : `
        <div class="space-y-1.5 max-h-72 overflow-y-auto pr-1">
          ${visible.map((b) => {
            const info = parseSnapshotDisplayInfo(b.name);
            const active = b.id === selectedId;
            return `
              <button type="button" class="csnap-item w-full text-left p-2.5 rounded-xl border transition-all ${active ? 'border-[var(--primary)] bg-[var(--primary-light)]/70 ring-1 ring-[var(--primary)]' : 'border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]'}" data-id="${esc(b.id)}">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-1.5 min-w-0">
                    <span class="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-bold ${b.locked ? 'tint-warning' : 'tint-muted'}">${esc(info.badge)}</span>
                    <span class="font-bold text-xs text-[var(--foreground)] truncate">${esc(info.label)}</span>
                  </div>
                  <span class="shrink-0 text-[11px] text-[var(--muted-foreground)]">${esc(formatSize(b.size))}</span>
                </div>
                <div class="flex flex-wrap items-center justify-between gap-1 mt-1 text-[11px] text-[var(--muted-foreground)]">
                  <span class="font-mono truncate max-w-[70%]">${esc(b.name)}</span>
                  <span>${esc(formatTime(b.updatedAt))}</span>
                </div>
              </button>
            `;
          }).join('')}
        </div>

        <div class="p-3 rounded-xl border border-primary-soft bg-[var(--primary-light)]/35 space-y-2">
          <div class="text-xs">
            <span class="text-[var(--muted-foreground)]">目前選取：</span>
            <b class="text-[var(--foreground)]">${picked.locked ? '🔒 ' : ''}${esc(pickedInfo.label)}</b>
            <div class="font-mono text-[11px] text-[var(--muted-foreground)] break-all mt-0.5">${esc(picked.name)}</div>
          </div>
          <div class="text-[11px] text-[var(--muted-foreground)]">
            還原前將執行 <b>12 表結構與唯一 ID 驗證</b>，僅先載入本機，確認無誤後可再決定是否覆蓋回雲端主檔 <code>LIVE.json</code>。
          </div>
          <button type="button" id="btn-csnap-restore" class="w-full py-2.5 rounded-xl text-xs font-bold ${confirmArmedId === picked.id ? 'bg-[var(--error)] text-white' : 'btn-primary'}">
            ${confirmArmedId === picked.id ? '⚠ 再點一次：確認以此快照覆蓋本機資料' : '♻ 確認還原此快照'}
          </button>
          <div id="csnap-restore-msg" class="hidden text-xs p-2.5 rounded-xl"></div>
        </div>
      `}
    `;

    const filterLockedBtn = document.getElementById('csnap-filter-locked');
    if (filterLockedBtn) {
      filterLockedBtn.onclick = () => {
        onlyLocked = !onlyLocked;
        confirmArmedId = null;
        renderSnapList();
      };
    }

    if (!picked) return;

    bodyEl.querySelectorAll('.csnap-item').forEach((btn) => {
      btn.onclick = () => {
        selectedId = btn.dataset.id;
        confirmArmedId = null;
        renderSnapList();
      };
    });

    const restoreBtn = document.getElementById('btn-csnap-restore');
    const msgEl = document.getElementById('csnap-restore-msg');
    restoreBtn.onclick = async () => {
      if (confirmArmedId !== picked.id) {
        confirmArmedId = picked.id;
        renderSnapList();
        return;
      }
      restoreBtn.disabled = true;
      restoreBtn.textContent = '正在下載並驗證快照...';
      msgEl.classList.remove('hidden');
      msgEl.className = 'text-xs p-2.5 rounded-xl bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]';
      msgEl.textContent = '☁ 正在從 Google 硬碟讀取快照並執行 12 表結構驗證...';

      try {
        const pulled = await cloudRequest({ action: 'pullBackup', fileId: picked.id });
        if (!pulled.ok || !pulled.data) throw new Error(pulled.error || '快照內容讀取失敗');
        const v = validateImportedV1(pulled.data);
        if (!v.ok) {
          showValidationErrorsModal('雲端快照驗證失敗（已保護目前本機資料）', v.errors, { repairTarget: 'cloud', rawData: pulled.data });
          return;
        }
        // 還原快照前先留存目前本機資料備份
        saveLocalPreOverwriteBackup(`還原快照「${pulled.fileName || picked.name}」前備份`);
        db = normalizeListingBottomMeta(pulled.data);
        if (!db.meta) db.meta = {};
        db.meta.updatedAt = todayStr();
        db.meta.updatedAtMs = Date.now();
        ui.selectedListingId = db.listings[0]?.id || null;
        ui.selectedDemandId = db.buyerDemands[0]?.id || null;
        ui.selectedDevId = db.devCases[0]?.id || null;
        ui.selectedHouseId = db.houses[0]?.id || null;
        ui.selectedCommId = db.communities[0]?.id || null;
        ui.selectedContactId = db.contacts[0]?.id || null;
        ui.mobileDetailOpen = false;
        persist('', { skipCloud: true, keepRev: true });
        render();
        showToast(`♻ 已還原快照至本機：${pulled.fileName || picked.name}`);

        bodyEl.innerHTML = `
          <div class="p-4 rounded-2xl tint-success border border-primary-soft space-y-3">
            <div class="font-bold text-sm text-[var(--primary)]">✓ 已通過 12 表驗證並還原至本機！</div>
            <div class="text-xs space-y-1">
              <div>還原快照：<b>${esc(pulled.fileName || picked.name)}</b></div>
              <div>已載入：房屋 <b>${db.houses.length}</b> · 庫存 <b>${db.listings.length}</b> · 開發 <b>${db.devCases.length}</b> · 買方 <b>${db.buyerDemands.length}</b> · 關係人 <b>${db.contacts.length}</b> · 互動 <b>${db.activityLogs.length}</b></div>
            </div>
            <div class="text-xs text-[var(--muted-foreground)] bg-[var(--card)]/80 border border-[var(--border)] p-2.5 rounded-xl">
              目前僅還原於此裝置本機，Google 硬碟主檔 <code>C.C.LIN_CRM_LIVE.json</code> 尚未覆蓋。是否要立即同步覆蓋回雲端主檔，讓其他裝置（手機／電腦）也同步成此版本？
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button type="button" id="btn-csnap-push-live" class="py-2.5 rounded-xl text-xs font-bold btn-primary">⬆ 立即覆蓋回雲端主檔 (LIVE.json)</button>
              <button type="button" id="btn-csnap-keep-local" class="py-2.5 rounded-xl text-xs font-semibold border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]">僅保留於本機（先檢視看看）</button>
            </div>
            <div id="csnap-push-msg" class="hidden text-xs p-2 rounded-lg"></div>
          </div>
        `;
        document.getElementById('btn-csnap-keep-local').onclick = closeModal;
        document.getElementById('btn-csnap-push-live').onclick = async (e) => {
          const b = e.currentTarget;
          b.disabled = true;
          b.textContent = '覆蓋同步中...';
          const pushRes = await cloudPush({ force: true, silent: false });
          const pMsg = document.getElementById('csnap-push-msg');
          if (pushRes && pushRes.ok) {
            closeModal();
          } else {
            b.disabled = false;
            b.textContent = '⬆ 立即覆蓋回雲端主檔 (LIVE.json)';
            if (pMsg) {
              pMsg.classList.remove('hidden');
              pMsg.className = 'text-xs p-2 rounded-lg tint-error border border-error-soft';
              pMsg.textContent = `覆蓋雲端失敗：${pushRes?.error || '請檢查網路連線'}`;
            }
          }
        };
      } catch (err) {
        restoreBtn.disabled = false;
        restoreBtn.textContent = '♻ 確認還原此快照';
        confirmArmedId = null;
        msgEl.className = 'text-xs p-2.5 rounded-xl tint-error border border-error-soft';
        msgEl.textContent = `還原失敗：${err?.message || '請檢查網路連線或 GAS 版本'}`;
      }
    };
  };

  renderSnapList();
}

function auditCrossTableIntegrity(targetDb) {
  const d = targetDb || db;
  const issues = [];
  if (!d || typeof d !== 'object') return { ok: false, totalIssues: 1, byCategory: {}, issues: [{ category: '資料庫', recordId: '-', recordLabel: '資料庫無效', field: 'db', missingId: '-' }] };

  const idSet = (arr) => new Set((Array.isArray(arr) ? arr : []).map((x) => x && typeof x.id === 'string' ? x.id.trim() : '').filter(Boolean));
  const sets = {
    houses: idSet(d.houses),
    communities: idSet(d.communities),
    devCases: idSet(d.devCases),
    listings: idSet(d.listings),
    contacts: idSet(d.contacts),
    buyerDemands: idSet(d.buyerDemands),
    matches: idSet(d.matches),
    activityLogs: idSet(d.activityLogs),
    letterHistory: idSet(d.letterHistory),
    priceHistory: idSet(d.priceHistory),
    offerHistory: idSet(d.offerHistory),
    reminders: idSet(d.reminders),
  };

  const addIssue = (category, recordId, recordLabel, field, missingId) => {
    issues.push({
      category,
      recordId: String(recordId || '(無ID)'),
      recordLabel: String(recordLabel || recordId || '未命名'),
      field,
      missingId: String(missingId || ''),
    });
  };

  // 1. 房屋－屋主 & 房屋－社區
  (d.houses || []).forEach((h) => {
    if (!h) return;
    const hLabel = h.title || h.addressRaw || h.id;
    if (h.communityId && !sets.communities.has(h.communityId)) {
      addIssue('房屋－社區', h.id, hLabel, 'communityId', h.communityId);
    }
    (Array.isArray(h.owners) ? h.owners : []).forEach((ow, idx) => {
      if (ow && ow.contactId && !sets.contacts.has(ow.contactId)) {
        addIssue('房屋－屋主', h.id, hLabel, `owners[${idx}].contactId`, ow.contactId);
      }
    });
    (Array.isArray(h.relatedContacts) ? h.relatedContacts : []).forEach((rc, idx) => {
      const cid = typeof rc === 'string' ? rc : rc?.contactId;
      if (cid && !sets.contacts.has(cid)) {
        addIssue('房屋－關聯人', h.id, hLabel, `relatedContacts[${idx}]`, cid);
      }
    });
  });

  // 2. 委託－房屋 & 委託－窗口／開發來源
  (d.listings || []).forEach((l) => {
    if (!l) return;
    const lLabel = l.externalRef || l.id;
    if (!l.houseId || !sets.houses.has(l.houseId)) {
      addIssue('委託－房屋', l.id, lLabel, 'houseId', l.houseId || '(空白)');
    }
    if (l.sourceRefId && !sets.contacts.has(l.sourceRefId)) {
      addIssue('委託－承辦窗口', l.id, lLabel, 'sourceRefId', l.sourceRefId);
    }
    if (l.sourceDevCaseId && !sets.devCases.has(l.sourceDevCaseId)) {
      addIssue('委託－來源開發案', l.id, lLabel, 'sourceDevCaseId', l.sourceDevCaseId);
    }
  });

  // 3. 開發－房屋 & 開發信－開發／房屋
  (d.devCases || []).forEach((dv) => {
    if (!dv) return;
    if (!dv.houseId || !sets.houses.has(dv.houseId)) {
      addIssue('開發－房屋', dv.id, dv.id, 'houseId', dv.houseId || '(空白)');
    }
  });
  (d.letterHistory || []).forEach((lh) => {
    if (!lh) return;
    if (lh.devCaseId && !sets.devCases.has(lh.devCaseId)) {
      addIssue('開發信－開發案', lh.id, `第 ${lh.round || 1} 輪開發信`, 'devCaseId', lh.devCaseId);
    }
    if (lh.houseId && !sets.houses.has(lh.houseId)) {
      addIssue('開發信－房屋', lh.id, `第 ${lh.round || 1} 輪開發信`, 'houseId', lh.houseId);
    }
  });

  // 4. 買方需求－客戶
  (d.buyerDemands || []).forEach((dm) => {
    if (!dm) return;
    const dmLabel = dm.layout || dm.purpose || dm.id;
    if (!dm.buyerContactId || !sets.contacts.has(dm.buyerContactId)) {
      addIssue('買方需求－客戶', dm.id, dmLabel, 'buyerContactId', dm.buyerContactId || '(空白)');
    }
    if (dm.partnerContactId && !sets.contacts.has(dm.partnerContactId)) {
      addIssue('買方需求－配合夥伴', dm.id, dmLabel, 'partnerContactId', dm.partnerContactId);
    }
  });

  // 5. 配對－物件 & 配對－買方
  (d.matches || []).forEach((m) => {
    if (!m) return;
    if (!m.listingId || !sets.listings.has(m.listingId)) {
      addIssue('配對－物件', m.id, m.stage || m.id, 'listingId', m.listingId || '(空白)');
    }
    if (!m.demandId || !sets.buyerDemands.has(m.demandId)) {
      addIssue('配對－買方', m.id, m.stage || m.id, 'demandId', m.demandId || '(空白)');
    }
  });

  // 6. 調價與斡旋
  (d.priceHistory || []).forEach((ph) => {
    if (!ph) return;
    if (ph.listingId && !sets.listings.has(ph.listingId)) {
      addIssue('調價－委託', ph.id, `${ph.oldPrice || 0}→${ph.newPrice || 0}萬`, 'listingId', ph.listingId);
    }
  });
  (d.offerHistory || []).forEach((of) => {
    if (!of) return;
    if (of.matchId && !sets.matches.has(of.matchId)) {
      addIssue('斡旋－配對', of.id, `${of.offerPrice || 0}萬`, 'matchId', of.matchId);
    }
    if (of.listingId && !sets.listings.has(of.listingId)) {
      addIssue('斡旋－委託', of.id, `${of.offerPrice || 0}萬`, 'listingId', of.listingId);
    }
    if (of.demandId && !sets.buyerDemands.has(of.demandId)) {
      addIssue('斡旋－需求', of.id, `${of.offerPrice || 0}萬`, 'demandId', of.demandId);
    }
  });

  // 7. 提醒－來源與聯絡人
  const srcTableMap = {
    listing: sets.listings,
    house: sets.houses,
    devCase: sets.devCases,
    contact: sets.contacts,
    demand: sets.buyerDemands,
    buyerDemand: sets.buyerDemands,
    match: sets.matches,
    community: sets.communities,
  };
  (d.reminders || []).forEach((r) => {
    if (!r) return;
    const rLabel = r.title || r.id;
    if (r.sourceType && r.sourceType !== 'manual' && r.sourceType !== 'general' && r.sourceId) {
      const targetSet = srcTableMap[r.sourceType];
      if (targetSet && !targetSet.has(r.sourceId)) {
        addIssue('提醒－來源', r.id, rLabel, `${r.sourceType}:${r.sourceId}`, r.sourceId);
      }
    }
    (Array.isArray(r.contactIds) ? r.contactIds : []).forEach((cid) => {
      if (cid && !sets.contacts.has(cid)) {
        addIssue('提醒－聯絡人', r.id, rLabel, 'contactIds', cid);
      }
    });
  });

  // 8. 活動紀錄－對象
  (d.activityLogs || []).forEach((al) => {
    if (!al) return;
    const aLabel = `${al.date || ''} ${al.type || '互動'}`.trim();
    if (al.houseId && !sets.houses.has(al.houseId)) {
      addIssue('活動紀錄－房屋', al.id, aLabel, 'houseId', al.houseId);
    }
    if (al.listingId && !sets.listings.has(al.listingId)) {
      addIssue('活動紀錄－委託', al.id, aLabel, 'listingId', al.listingId);
    }
    (Array.isArray(al.contactIds) ? al.contactIds : []).forEach((cid) => {
      if (cid && !sets.contacts.has(cid)) {
        addIssue('活動紀錄－聯絡人', al.id, aLabel, 'contactIds', cid);
      }
    });
  });

  const byCategory = {};
  issues.forEach((it) => {
    byCategory[it.category] = (byCategory[it.category] || 0) + 1;
  });

  return {
    ok: issues.length === 0,
    totalIssues: issues.length,
    byCategory,
    issues,
  };
}

// v2.0.0：一鍵清理歷史總表同步「案名」互蓋系統紀錄（僅清理 isSystem === true 之系統案名套用紀錄，絕不動人工紀錄與調價紀錄）
function cleanDuplicateMasterTitleLogs(targetDb = db) {
  const logs = Array.isArray(targetDb?.activityLogs) ? targetDb.activityLogs : [];
  const before = logs.length;
  const isMasterTitleSysLog = (l) => Boolean(
    l && l.isSystem === true && /^📥?\s*總表同步確認套用「案名」/.test(String(l.note || '').trim())
  );
  const kept = logs.filter((l) => !isMasterTitleSysLog(l));
  const removed = before - kept.length;
  if (removed > 0 && targetDb) {
    targetDb.activityLogs = kept;
  }
  return { removed, remaining: kept.length };
}

function openDataCalibrationModal() {
  openModal(`
    <div class="space-y-3.5">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <button type="button" id="dc-back" class="px-2 py-1 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)] shrink-0">← 返回</button>
          <h3 class="font-bold text-base truncate">🛠 資料校正</h3>
        </div>
        <button type="button" id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)] shrink-0">✕</button>
      </div>
      <div class="text-xs text-[var(--muted-foreground)] leading-relaxed">
        可單獨執行任一項校正或健檢，或點選「⚡ 全部執行」依序完成（關聯健檢採只讀診斷，絕不擅自改寫外鍵）。
      </div>

      <div class="space-y-2">
        <button type="button" id="dc-fix-personal" class="w-full text-left p-3 rounded-xl border border-primary-soft tint-success hover:border-[var(--primary)] transition space-y-0.5">
          <div class="text-xs font-bold text-[var(--foreground)]">✨ 校正既有個人案（佳麒）</div>
          <div class="text-[11px] text-[var(--muted-foreground)]">將備註／承辦含「佳麒／林佳麒」且目前為公司案的庫存批次歸類為個人案</div>
        </button>

        <button type="button" id="dc-backfill-comm" class="w-full text-left p-3 rounded-xl border border-primary-soft bg-[var(--card)] hover:bg-[var(--primary-light)] transition space-y-0.5">
          <div class="text-xs font-bold text-[var(--primary)]">🏢 社區誤綁校對與回填所屬社區</div>
          <div class="text-[11px] text-[var(--muted-foreground)]">兩段式驗證「先社區名稱相符 → 再比對多組門牌範圍（任一條 ≥70%）」：自動解除／改綁誤綁社區，並為未歸屬房屋補上社區</div>
        </button>

        <button type="button" id="dc-repair-ids" class="w-full text-left p-3 rounded-xl border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)] transition space-y-0.5">
          <div class="text-xs font-bold text-[var(--foreground)]">🔧 檢查並修復重複 ID（12 表）</div>
          <div class="text-[11px] text-[var(--muted-foreground)]">保留第 1 筆原 ID、重編第 2 筆起重複／空白 ID（不盲目改寫他表關聯）</div>
        </button>

        <button type="button" id="dc-clean-title-logs" class="w-full text-left p-3 rounded-xl border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)] transition space-y-0.5">
          <div class="text-xs font-bold text-[var(--foreground)]">🧹 清理歷史重複案名同步紀錄</div>
          <div class="text-[11px] text-[var(--muted-foreground)]">清除舊版聯盟同屋多件產生的「總表同步確認套用『案名』」系統紀錄（完全保留人工互動與調價紀錄）</div>
        </button>

        <button type="button" id="dc-audit-links" class="w-full text-left p-3 rounded-xl border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)] transition space-y-0.5">
          <div class="text-xs font-bold text-[var(--foreground)]">🔗 跨表關聯完整性檢查（只讀診斷）</div>
          <div class="text-[11px] text-[var(--muted-foreground)]">檢查房屋、屋主、社區、委託、開發、買方需求、配對、提醒與活動紀錄之 ID 對應是否斷裂</div>
        </button>

        <button type="button" id="dc-run-all" class="w-full text-left p-3 rounded-xl btn-primary space-y-0.5">
          <div class="text-xs font-bold">⚡ 全部執行（依序完成五項校正與健檢）</div>
          <div class="text-[11px] opacity-90">依序：1. 修復重複 ID → 2. 校正個人案 → 3. 社區誤綁校對 → 4. 清理重複案名同步紀錄 → 5. 跨表關聯健檢</div>
        </button>

        <div class="pt-1.5 border-t border-[var(--card-border)]">
          <button type="button" id="dc-manage-houses" class="w-full text-left p-3 rounded-xl border border-primary-soft bg-[var(--card)] hover:bg-[var(--primary-light)] transition space-y-0.5">
            <div class="text-xs font-bold text-[var(--primary)]">🏠 管理房屋主檔（含未掛單歷史紀錄）</div>
            <div class="text-[11px] text-[var(--muted-foreground)]">檢視、編輯或清理所有房屋資產主檔與未掛單孤兒紀錄</div>
          </button>
        </div>
      </div>

      <div id="dc-result" class="hidden text-xs p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2"></div>
    </div>
  `);

  const resEl = document.getElementById('dc-result');
  document.getElementById('m-close').onclick = closeModal;
  document.getElementById('dc-back').onclick = openDataModal;
  document.getElementById('dc-manage-houses').onclick = () => openHousesManagerModal({ onBack: openDataCalibrationModal });

  const renderAuditResultHtml = (aud) => {
    if (aud.ok) {
      return '<div class="font-semibold text-[var(--primary)]">✓ 跨表關聯完整無異常！所有 12 張資料表的關聯 ID 皆可正常對應。</div>';
    }
    const catSummary = Object.entries(aud.byCategory)
      .map(([cat, cnt]) => `<span class="px-2 py-0.5 rounded-full tint-warning font-semibold">${esc(cat)}：${cnt}</span>`)
      .join('');
    const listHtml = aud.issues.slice(0, 20).map((it) => (
      `<div class="p-1.5 rounded-lg bg-[var(--card)] border border-[var(--card-border)] text-[11px]">・<b>[${esc(it.category)}]</b> ${esc(it.recordLabel)}（<code>${esc(it.recordId)}</code>）的 <code>${esc(it.field)}</code> 找不到對應 <code>${esc(it.missingId)}</code></div>`
    )).join('');
    const moreHtml = aud.issues.length > 20 ? `<div class="text-[11px] text-[var(--muted-foreground)]">…其餘 ${aud.issues.length - 20} 筆異常</div>` : '';
    return `
      <div class="font-bold text-[var(--warning)]">⚠ 偵測到 ${aud.totalIssues} 筆跨表關聯斷裂（只讀診斷・未自動改寫）：</div>
      <div class="flex flex-wrap gap-1 text-[11px]">${catSummary}</div>
      <div class="space-y-1 max-h-48 overflow-y-auto pr-0.5">${listHtml}${moreHtml}</div>
      <div class="text-[11px] text-[var(--muted-foreground)]">請依清單至對應案件／聯絡人手動確認或重新綁定，避免系統誤改正確關聯。</div>
    `;
  };

  document.getElementById('dc-fix-personal').onclick = () => {
    const r = correctExistingPersonalListings();
    resEl.classList.remove('hidden');
    if (r.count > 0) {
      resEl.className = 'text-xs p-3 rounded-xl tint-success border border-primary-soft font-semibold space-y-1';
      resEl.textContent = `✓ 已將 ${r.count} 筆承辦含佳麒／林佳麒的案件批次校正為「個人」案，並已存檔上雲。`;
      persist(`✨ 已校正 ${r.count} 筆既有個人案（佳麒）`);
      render();
    } else {
      resEl.className = 'text-xs p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)]';
      resEl.textContent = '目前無需校正（系統內含佳麒／林佳麒的案件皆已為個人案）。';
    }
  };

  document.getElementById('dc-backfill-comm').onclick = () => {
    const r = backfillCommunitiesFromNotes();
    resEl.classList.remove('hidden');
    const fixedTotal = (r.unlinked || 0) + (r.rebound || 0);
    if (fixedTotal > 0 || r.linkedHouses > 0 || r.createdCommunities > 0) {
      resEl.className = 'text-xs p-3 rounded-xl tint-success border border-primary-soft space-y-1.5';
      const detailHtml = (r.fixes || []).length
        ? `<div class="text-[11px] text-[var(--foreground)] pt-1 border-t border-primary-soft space-y-0.5 max-h-40 overflow-y-auto">${r.fixes.slice(0, 12).map((fx) => `<div>・<b>${esc(fx.houseTitle)}</b>：${esc(fx.oldComm)} → ${esc(fx.newComm)}${fx.sim != null ? `（相似度 ${fx.sim}%）` : ''}</div>`).join('')}${r.fixes.length > 12 ? `<div class="text-[var(--muted-foreground)]">…其餘 ${r.fixes.length - 12} 筆</div>` : ''}</div>`
        : '';
      resEl.innerHTML = `
        <div class="font-semibold">✓ 社區校對與回填完成（雙重條件：社區同名＋地址相似度 ≥70%）：</div>
        <div class="text-[11px] text-[var(--foreground)]">解除誤綁 <b>${r.unlinked || 0}</b> 筆、改綁正確社區 <b>${r.rebound || 0}</b> 筆、新回填 <b>${r.linkedHouses}</b> 筆（新建 ${r.createdCommunities} 個社區）。</div>
        ${detailHtml}
      `;
      persist(`🏢 社區校對完成：解除誤綁 ${r.unlinked || 0}、改綁 ${r.rebound || 0}、回填 ${r.linkedHouses} 筆`);
      render();
    } else {
      resEl.className = 'text-xs p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)]';
      resEl.textContent = '✓ 社區校對通過：無誤綁案件，也無待回填之符合雙重條件房屋。';
    }
  };

  document.getElementById('dc-repair-ids').onclick = () => {
    const rep = repairDuplicateIds(db);
    resEl.classList.remove('hidden');
    if (rep.count === 0 && rep.validAfter) {
      resEl.className = 'text-xs p-3 rounded-xl tint-success border border-primary-soft font-semibold';
      resEl.textContent = '✓ 健檢通過！全部 12 張資料表均無重複或空白 ID。';
    } else if (rep.validAfter) {
      persist(`🛠 已修復 ${rep.count} 筆重複 ID`, { skipCloud: true });
      render();
      resEl.className = 'text-xs p-3 rounded-xl tint-success border border-primary-soft space-y-2';
      resEl.innerHTML = `
        <div class="font-bold">✓ 已自動修復 ${rep.count} 筆重複 ID（${rep.repaired.slice(0, 3).map((x) => `${esc(x.table)}:${esc(x.oldId)}→${esc(x.newId)}`).join('、')}${rep.count > 3 ? '...' : ''}）！</div>
        ${isCloudConfigured() ? `<button type="button" id="btn-push-after-repair" class="w-full py-1.5 rounded-lg text-xs font-bold btn-primary">⬆ 立即將修復後乾淨資料覆蓋同步至 Google 硬碟</button>` : ''}
      `;
      const pBtn = document.getElementById('btn-push-after-repair');
      if (pBtn) pBtn.onclick = async () => { await cloudPush({ force: true, silent: false }); };
    } else {
      resEl.className = 'text-xs p-3 rounded-xl tint-error border border-error-soft';
      resEl.textContent = `已修復 ${rep.count} 筆重複 ID，但仍有結構異常：${(rep.errorsAfter || [])[0] || ''}`;
    }
  };

  document.getElementById('dc-clean-title-logs').onclick = () => {
    const r = cleanDuplicateMasterTitleLogs(db);
    resEl.classList.remove('hidden');
    if (r.removed > 0) {
      resEl.className = 'text-xs p-3 rounded-xl tint-success border border-primary-soft font-semibold space-y-1';
      resEl.textContent = `✓ 已清理 ${r.removed} 筆歷史重複案名同步系統紀錄（已完整保留所有人工互動與調價紀錄），並已存檔。`;
      persist(`🧹 已清理 ${r.removed} 筆重複案名同步紀錄`);
      render();
    } else {
      resEl.className = 'text-xs p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)]';
      resEl.textContent = '✓ 目前無歷史重複案名同步系統紀錄需要清理。';
    }
  };

  document.getElementById('dc-audit-links').onclick = () => {
    const aud = auditCrossTableIntegrity(db);
    resEl.classList.remove('hidden');
    resEl.className = aud.ok
      ? 'text-xs p-3 rounded-xl tint-success border border-primary-soft space-y-1.5'
      : 'text-xs p-3 rounded-xl tint-warning border border-warning-soft space-y-2';
    resEl.innerHTML = renderAuditResultHtml(aud);
  };

  document.getElementById('dc-run-all').onclick = () => {
    // 嚴格依序執行：1. 修復重複 ID → 2. 校正既有個人案 → 3. 社區誤綁校對與回填 → 4. 清理重複案名同步紀錄 → 5. 跨表關聯完整性健檢（只讀）
    const rep = repairDuplicateIds(db);
    const pers = correctExistingPersonalListings();
    const comm = backfillCommunitiesFromNotes();
    const cleanedLogs = cleanDuplicateMasterTitleLogs(db);
    const aud = auditCrossTableIntegrity(db);
    const commFixed = (comm.unlinked || 0) + (comm.rebound || 0);

    const hasAnyChange = rep.count > 0 || pers.count > 0 || commFixed > 0 || comm.linkedHouses > 0 || comm.createdCommunities > 0 || cleanedLogs.removed > 0;
    const step1Text = rep.validAfter
      ? (rep.count > 0 ? `已修復 ${rep.count} 筆重複／空白 ID（結構驗證通過）` : '0 筆異常（12 表健檢通過）')
      : `已修復 ${rep.count} 筆，但仍有結構異常：${(rep.errorsAfter || [])[0] || ''}`;
    const step2Text = pers.count > 0
      ? `已校正 ${pers.count} 筆為「個人」案`
      : '0 筆需校正（均已歸類為個人案）';
    const step3Text = (commFixed > 0 || comm.linkedHouses > 0 || comm.createdCommunities > 0)
      ? `解除誤綁 ${comm.unlinked || 0} 筆、改綁 ${comm.rebound || 0} 筆、補回 ${comm.linkedHouses} 筆（新建 ${comm.createdCommunities} 個社區）`
      : '0 筆誤綁、0 筆待補（社區歸屬均正確）';
    const step4Text = cleanedLogs.removed > 0
      ? `已清理 ${cleanedLogs.removed} 筆重複案名同步系統紀錄`
      : '0 筆需清理';
    const step5Text = aud.ok
      ? '0 筆斷裂（跨表關聯完整）'
      : `偵測到 ${aud.totalIssues} 筆斷裂關聯（請見下方清單手動確認）`;

    if (hasAnyChange) {
      persist(
        `⚡ 資料校正完成：修復 ID ${rep.count} 筆、個人案 ${pers.count} 筆、社區修正 ${commFixed + comm.linkedHouses} 筆、清理重複紀錄 ${cleanedLogs.removed} 筆`,
        { skipCloud: !rep.validAfter }
      );
      render();
    } else {
      persist(aud.ok ? '⚡ 資料校正完成：全部資料與關聯均正常' : `⚡ 資料校正完成：另檢出 ${aud.totalIssues} 筆跨表關聯斷裂`);
      render();
    }

    resEl.classList.remove('hidden');
    resEl.className = (rep.validAfter && aud.ok)
      ? 'text-xs p-3 rounded-xl tint-success border border-primary-soft space-y-2'
      : 'text-xs p-3 rounded-xl tint-warning border border-warning-soft space-y-2';
    resEl.innerHTML = `
      <div class="font-bold text-[var(--foreground)]">⚡ 全部資料校正與健檢已完成（共 5 項）</div>
      <ul class="space-y-1 text-[var(--foreground)]">
        <li><b>1. 🔧 修復重複 ID：</b>${esc(step1Text)}</li>
        <li><b>2. ✨ 校正個人案（佳麒）：</b>${esc(step2Text)}</li>
        <li><b>3. 🏢 社區誤綁校對與回填：</b>${esc(step3Text)}</li>
        <li><b>4. 🧹 清理重複案名同步紀錄：</b>${esc(step4Text)}</li>
        <li><b>5. 🔗 跨表關聯健檢：</b>${esc(step5Text)}</li>
      </ul>
      ${!aud.ok ? `<div class="pt-1.5 border-t border-warning-soft space-y-1.5">${renderAuditResultHtml(aud)}</div>` : ''}
      ${(rep.count > 0 && rep.validAfter && isCloudConfigured())
        ? `<button type="button" id="btn-push-after-repair-all" class="w-full py-1.5 rounded-lg text-xs font-bold btn-primary">⬆ 立即將修復後乾淨資料覆蓋同步至 Google 硬碟</button>`
        : ''}
    `;
    const pBtnAll = document.getElementById('btn-push-after-repair-all');
    if (pBtnAll) pBtnAll.onclick = async () => { await cloudPush({ force: true, silent: false }); };
  };
}

function openCloudSnapshotManagerModal() {
  const configured = isCloudConfigured();
  openModal(`
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <h3 class="font-bold text-base">📦 存檔管理</h3>
        <button id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)]">✕</button>
      </div>
      ${!configured ? `
        <div class="p-3 rounded-xl tint-warning border border-warning-soft text-xs">
          尚未設定雲端連線，請先填寫 Google Apps Script 與存取密鑰並點「儲存執行」。
        </div>
      ` : ''}
      <div class="space-y-2">
        <button type="button" id="snap-mgr-save" class="w-full py-3 rounded-xl text-sm font-bold btn-accent">📦 手動存檔</button>
        <button type="button" id="snap-mgr-load" class="w-full py-3 rounded-xl text-sm font-bold border border-primary-soft bg-[var(--card)] text-[var(--primary)] hover:bg-[var(--primary-light)]">📂 手動載入</button>
      </div>
      <button type="button" id="snap-mgr-back" class="w-full py-2 rounded-xl text-xs font-semibold border border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:border-[var(--primary)]">← 返回雲端同步與備份中心</button>
    </div>
  `);
  document.getElementById('m-close').onclick = closeModal;
  document.getElementById('snap-mgr-back').onclick = openDataModal;
  document.getElementById('snap-mgr-save').onclick = openManualSnapshotModal;
  document.getElementById('snap-mgr-load').onclick = openCloudSnapshotsModal;
}

function openDataModal() {
  const configured = isCloudConfigured();
  const cycleDays = getBackupCycleDays();
  const nextBackupDate = getNextAutoBackupDateStr();
  openModal(`
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <h3 class="font-bold text-base">☁ 雲端同步與備份中心</h3>
        <button id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)]">✕</button>
      </div>

      <div class="text-xs bg-[var(--background)] border border-[var(--border)] p-3 rounded-xl space-y-1">
        <div>房屋 <b>${db.houses.length}</b> · 開發 <b>${db.devCases.length}</b> · 庫存 <b>${db.listings.length}</b> · 買方需求 <b>${db.buyerDemands.length}</b> · 關係人 <b>${db.contacts.length}</b></div>
        <div>互動 <b>${db.activityLogs.length}</b> · 提醒 <b>${db.reminders.length}</b> · 開發信 <b>${db.letterHistory.length}</b> · 調價 <b>${db.priceHistory.length}</b> · 斡旋 <b>${db.offerHistory.length}</b></div>
      </div>

      <!-- Section 1: Google Drive Cloud Database & Scheduled Backup -->
      <div class="p-3.5 rounded-2xl border border-primary-soft bg-[var(--primary-light)]/40 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div class="font-bold text-sm text-[var(--primary)]">☁ Google 硬碟雙重保護</div>
          <span class="px-2 py-0.5 rounded-full text-xs font-bold ${configured ? 'tint-success' : 'tint-muted'}">${configured ? '已設定雲端' : '尚未連線'}</span>
        </div>
        <div class="text-xs leading-relaxed space-y-0.5">
          <div class="font-bold text-[var(--foreground)]">① 即時雲端資料庫</div>
          <div class="font-bold text-[var(--foreground)]">② 永久存檔快照＋自動備份</div>
          <div class="text-[11px] text-[var(--muted-foreground)]">密鑰僅存於此裝置本機</div>
        </div>

        <div class="space-y-2">
          <label class="text-xs space-y-1 block">
            <span class="font-semibold text-[var(--foreground)]">Google Apps Script</span>
            <input id="c-url" type="password" autocomplete="off" placeholder="https://script.google.com/macros/s/....../exec" value="${esc(cloudCfg.url)}" />
          </label>
          <div class="space-y-1">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-[var(--foreground)]">存取密鑰</span>
              <button type="button" id="btn-gen-token" class="text-xs font-semibold text-[var(--primary)] hover:underline">🎲 產生隨機密鑰</button>
            </div>
            <input id="c-token" type="password" autocomplete="off" placeholder="輸入或產生存取密鑰" value="${esc(cloudCfg.token)}" />
          </div>
          <button type="button" id="btn-cloud-save-test" class="w-full py-2.5 rounded-xl text-xs font-bold btn-primary">儲存執行</button>
          <div class="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 text-xs">
            <label class="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
              <input id="c-auto" type="checkbox" class="w-auto accent-[var(--primary)]" ${cloudCfg.autoSync ? 'checked' : ''} />
              <span>自動更新</span>
            </label>
            <label class="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
              <input id="c-weekly" type="checkbox" class="w-auto accent-[var(--primary)]" ${cloudCfg.weeklyBackup ? 'checked' : ''} />
              <span>雲端存檔</span>
            </label>
            <div id="c-cycle-group" class="inline-flex items-center gap-2.5 ${cloudCfg.weeklyBackup ? '' : 'opacity-45'}">
              ${BACKUP_CYCLE_OPTIONS.map((opt) => `
                <label class="inline-flex items-center gap-1 cursor-pointer select-none whitespace-nowrap">
                  <input type="radio" name="c-backup-cycle" value="${opt.days}" class="w-auto accent-[var(--primary)]" ${cycleDays === opt.days ? 'checked' : ''} ${cloudCfg.weeklyBackup ? '' : 'disabled'} />
                  <span>${opt.label}</span>
                </label>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="text-xs text-[var(--muted-foreground)] space-y-0.5">
          <div class="flex flex-wrap gap-x-3 gap-y-0.5">
            <span>上次同步：<b>${esc(cloudCfg.lastCloudSyncAt || '尚未同步')}</b></span>
            <span>上次備份：<b id="c-last-backup-val">${esc(cloudCfg.lastWeeklyBackupAt || '尚未建立')}</b></span>
          </div>
          <div id="c-next-backup-note" class="${cloudCfg.weeklyBackup && formatNextAutoBackupHtml() ? '' : 'hidden'}">${formatNextAutoBackupHtml()}</div>
        </div>

        <div class="grid grid-cols-2 gap-1.5">
          <button type="button" id="btn-cloud-push" class="py-2.5 rounded-xl text-xs font-bold tint-primary border border-primary-soft">⬆ 雲端上傳</button>
          <button type="button" id="btn-cloud-pull" class="py-2.5 rounded-xl text-xs font-bold border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]">⬇ 雲端載入</button>
        </div>
        <button type="button" id="btn-cloud-snap-mgr" class="w-full py-2.5 rounded-xl text-xs font-bold btn-accent">📦 存檔管理</button>
        <div class="space-y-1">
          <button type="button" id="btn-open-master-sync-in-cloud" class="w-full py-2.5 rounded-xl text-xs font-bold tint-primary border border-primary-soft hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)]">
            📥 同步共用總表
          </button>
          <div class="text-right text-[11px] text-[var(--muted-foreground)] pr-1">總表同步：<b>${esc(cloudCfg.lastMasterSyncAt || '尚未同步')}</b></div>
        </div>
        <div class="space-y-1">
          <button type="button" id="btn-sync-gcal-all" class="w-full py-2.5 rounded-xl text-xs font-bold tint-primary border border-primary-soft hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)]">
            📆 手動更新「CRM 待辦」行事曆
          </button>
          <div class="text-right text-[11px] text-[var(--muted-foreground)] pr-1">待辦同步：<b id="c-last-cal-sync-val">${esc(cloudCfg.lastCalendarSyncAt || '尚未同步')}</b></div>
        </div>
        <div class="space-y-1 pt-1 border-t border-[var(--card-border)]">
          <button type="button" id="btn-open-scout-settings" class="w-full py-2 rounded-xl text-xs font-bold border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)] flex items-center justify-between px-3">
            <span>📸 外勤隨手拍連線設定（獨立 API）</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${isScoutConfigured() ? 'tint-success' : 'tint-muted'}">${isScoutConfigured() ? '已設定' : '未設定'}</span>
          </button>
          <div class="text-right text-[11px] text-[var(--muted-foreground)] pr-1">隨手拍同步：<b>${esc(cloudCfg.lastScoutSyncAt || '尚未同步')}</b></div>
        </div>
        <div id="cloud-test-msg" class="hidden text-xs p-2.5 rounded-xl bg-[var(--card)] border border-[var(--border)]"></div>

        <!-- Collapsible Setup Guide + Copyable GAS Code -->
        <details class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3 text-xs">
          <summary class="cursor-pointer font-bold text-[var(--primary)] select-none">GAS設定與v2.0.0相容教學（沿用v1.1.7腳本）</summary>
          <div class="mt-2.5 space-y-2 text-[var(--muted-foreground)] leading-relaxed">
            <div class="p-2.5 rounded-lg tint-warning border border-warning-soft text-[var(--foreground)]">
              <b>ℹ v2.0.0 雲端相容說明：</b>若你已部署過 <b>v1.1.7 <code>Code.gs</code></b>，本次 v2.0.0 <b>無需重新部署 GAS</b>，且既有的雲端資料載入時會自動補齊 <code>C/U/A/AT/S</code> 與 <code>C-A</code> 流水編號！若仍為更舊版，請複製下方最新版 <code>Code.gs</code> 並執行「<b>部署 → 管理部署作業 → 建立新版本</b>」。
            </div>
            <ol class="list-decimal pl-4 space-y-1">
              <li>打開 <a href="https://script.google.com/" target="_blank" rel="noopener noreferrer" class="text-[var(--primary)] font-semibold underline">script.google.com</a>（登入你的 Google 帳號）→ 進入既有專案（或點「新專案」）。</li>
              <li><b>確認服務（總表同步專用）</b>：左側選單「<b>服務 +</b>」已新增「<b>Drive API</b>」（v2 或 v3 皆可）。</li>
              <li>清空 <code>Code.gs</code>，按下方「<b>📋 一鍵複製 GAS 腳本 v1.1.7</b>」貼上並按 <code>Ctrl+S</code> 存檔（已自動帶入你的密鑰）。</li>
              <li>點右上「<b>部署 → 管理部署作業 → 點鉛筆編輯 → 版本選「建立新版本」→ 部署</b>」（首次啟用日曆會跳出 Google 日曆授權確認，請點允許）。</li>
              <li>回到上方按「<b>儲存執行</b>」，看到 <code>防覆蓋保護已就緒 ✓</code> 即可使用！</li>
            </ol>
            <div class="flex justify-end">
              <button type="button" id="btn-copy-gas" class="px-3 py-1.5 rounded-lg text-xs font-bold btn-primary">📋 一鍵複製 GAS 腳本 v1.1.7（自動帶入密鑰）</button>
            </div>
            <pre id="gas-code-preview" class="text-[11px] bg-[var(--background)] border border-[var(--border)] rounded-lg p-2.5 overflow-x-auto max-h-44 whitespace-pre"></pre>
          </div>
        </details>
      </div>

      <!-- Section 2: Local JSON Backup & Import -->
      <div class="space-y-2.5 pt-1">
        <div class="font-bold text-sm text-[var(--foreground)]">💾 離線檔案備份與匯入</div>
        <div class="grid grid-cols-2 gap-2">
          <button id="btn-export" class="py-2.5 rounded-xl text-xs font-bold bg-[var(--primary)] text-[var(--primary-foreground)]">匯出完整備份</button>
          <button id="btn-export-safe" class="py-2.5 rounded-xl text-xs font-bold tint-success border border-[var(--border)]">匯出去敏版</button>
        </div>
        <button id="btn-import" class="w-full py-2 rounded-xl text-xs font-bold border border-[var(--border)] hover:border-[var(--primary)]">匯入備份檔 (.json)</button>
        ${(() => {
          const preBk = loadLocalPreOverwriteBackup();
          if (!preBk) return '';
          const tStr = preBk.savedAt ? new Date(preBk.savedAt).toLocaleString('zh-TW', { hour12: false }) : '';
          const sm = preBk.summary || {};
          return `
            <div class="p-2.5 rounded-xl bg-[var(--background)] border border-warning-soft text-[11px] space-y-1.5">
              <div class="flex items-center justify-between gap-2">
                <span class="font-bold text-[var(--foreground)]">🛡 偵測到覆蓋前本機安全備份</span>
                <span class="text-[var(--muted-foreground)]">${esc(tStr)}</span>
              </div>
              <div class="text-[var(--muted-foreground)]">${esc(preBk.reason || '')}（房屋 ${sm.houses || 0}・庫存 ${sm.listings || 0}・關係人 ${sm.contacts || 0}）</div>
              <div class="flex gap-1.5">
                <button type="button" id="btn-restore-pre-bk" class="flex-1 py-1.5 rounded-lg font-bold tint-primary border border-primary-soft">↩ 還原載入前本機資料</button>
                <button type="button" id="btn-clear-pre-bk" class="px-2.5 py-1.5 rounded-lg font-semibold border border-[var(--border)] text-[var(--muted-foreground)]">清除</button>
              </div>
            </div>
          `;
        })()}
      </div>

      <div class="pt-2.5 border-t border-[var(--card-border)] space-y-2">
        <div class="flex justify-between items-center gap-2">
          <span class="text-xs text-[var(--muted-foreground)]">清空全部</span>
          <button id="btn-clear-all" class="min-w-[136px] px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 btn-danger-outline shrink-0 whitespace-nowrap">🗑️ 清空全部資料</button>
        </div>
        <div class="flex justify-between items-center gap-2">
          <span class="text-xs text-[var(--muted-foreground)]">示範資料</span>
          <button id="btn-reset" class="min-w-[136px] px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 border border-primary-soft bg-[var(--card)] text-[var(--primary)] hover:bg-[var(--primary-light)] shrink-0 whitespace-nowrap">♻️ 還原預設範例</button>
        </div>
        <div class="flex justify-between items-center gap-2">
          <span class="text-xs text-[var(--muted-foreground)]">清除驗證</span>
          <button type="button" id="btn-lock-device" class="min-w-[136px] px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:border-[var(--primary)] hover:bg-[var(--primary-light)] shrink-0 whitespace-nowrap">🔒 鎖定目前設備</button>
        </div>
      </div>
    </div>
  `);

  const urlEl = document.getElementById('c-url');
  const tokEl = document.getElementById('c-token');
  const autoEl = document.getElementById('c-auto');
  const weeklyEl = document.getElementById('c-weekly');
  const cycleGroupEl = document.getElementById('c-cycle-group');
  const cycleRadios = document.querySelectorAll('input[name="c-backup-cycle"]');
  const nextBackupNoteEl = document.getElementById('c-next-backup-note');
  const gasPre = document.getElementById('gas-code-preview');
  const testMsgEl = document.getElementById('cloud-test-msg');

  const refreshGasPreview = () => {
    if (gasPre) gasPre.textContent = buildGasScript(tokEl.value.trim());
  };
  refreshGasPreview();
  tokEl.oninput = refreshGasPreview;

  const refreshCycleUI = () => {
    const enabled = weeklyEl.checked;
    if (cycleGroupEl) cycleGroupEl.classList.toggle('opacity-45', !enabled);
    cycleRadios.forEach((r) => { r.disabled = !enabled; });
    refreshOpenCloudModalBackupStatus();
  };

  const syncCfgFromInputs = () => {
    cloudCfg.url = urlEl.value.trim();
    cloudCfg.token = tokEl.value.trim();
    cloudCfg.autoSync = autoEl.checked;
    cloudCfg.weeklyBackup = weeklyEl.checked;
    const checkedCycle = document.querySelector('input[name="c-backup-cycle"]:checked');
    if (checkedCycle) cloudCfg.backupCycleDays = Number(checkedCycle.value) || 7;
    saveCloudCfg();
    updateSaveStatusUI();
  };

  weeklyEl.onchange = () => {
    syncCfgFromInputs();
    refreshCycleUI();
    if (cloudCfg.weeklyBackup && isCloudConfigured()) {
      maybeRunWeeklyCloudBackup({ refreshRemote: true });
    }
  };
  autoEl.onchange = () => {
    syncCfgFromInputs();
  };
  cycleRadios.forEach((r) => {
    r.onchange = () => {
      syncCfgFromInputs();
      refreshCycleUI();
      if (cloudCfg.weeklyBackup && isCloudConfigured()) {
        maybeRunWeeklyCloudBackup({ refreshRemote: true });
      }
    };
  });

  if (configured) {
    if (cloudCfg.weeklyBackup) {
      maybeRunWeeklyCloudBackup({ refreshRemote: true });
    } else {
      syncLatestAutoBackupDateFromCloud();
    }
  }

  document.getElementById('m-close').onclick = closeModal;
  const restorePreBtn = document.getElementById('btn-restore-pre-bk');
  if (restorePreBtn) restorePreBtn.onclick = () => {
    if (restoreLocalPreOverwriteBackup()) openDataModal();
  };
  const clearPreBtn = document.getElementById('btn-clear-pre-bk');
  if (clearPreBtn) clearPreBtn.onclick = () => {
    clearLocalPreOverwriteBackup();
    showToast('已清除覆蓋前本機備份');
    openDataModal();
  };
  document.getElementById('btn-sync-gcal-all').onclick = async () => {
    syncCfgFromInputs();
    testMsgEl.classList.remove('hidden');
    if (!isCloudConfigured()) {
      testMsgEl.className = 'text-xs p-2.5 rounded-xl tint-warning border border-warning-soft';
      testMsgEl.textContent = '請先設定 Google Apps Script 網址與專屬密鑰後再同步行事曆。';
      return;
    }
    testMsgEl.className = 'text-xs p-2.5 rounded-xl bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]';
    testMsgEl.textContent = '正在同步進行中待辦並清理「CRM 待辦」副行事曆殘留事件...';
    const res = await syncAllOpenRemindersToCalendar();
    const fs = res.fullSync || {};
    if (res.failed === 0) {
      cloudCfg.lastCalendarSyncAt = `${todayStr()} ${formatNowTimeShort()}`;
      saveCloudCfg();
      const calValEl = document.getElementById('c-last-cal-sync-val');
      if (calValEl) calValEl.textContent = cloudCfg.lastCalendarSyncAt;
      if (fs.ok) {
        testMsgEl.className = 'text-xs p-2.5 rounded-xl tint-success border border-primary-soft font-semibold';
        testMsgEl.textContent = `✓ 已同步 ${res.synced} / ${res.total} 筆進行中待辦至「CRM 待辦」副行事曆，並鏡像清理 ${fs.deleted || 0} 筆已不存在於 CRM 的殘留事件（未指定時間預設排於當天 21:00–21:30）。`;
      } else if (fs.unsupported) {
        testMsgEl.className = 'text-xs p-2.5 rounded-xl tint-warning border border-warning-soft';
        testMsgEl.textContent = `✓ 已同步 ${res.synced} / ${res.total} 筆進行中待辦；但雲端 GAS 尚未支援 fullSyncCalendar 鏡像清理，請複製下方 v1.1.7 GAS 腳本並「管理部署作業 → 建立新版本」重新部署。`;
      } else {
        testMsgEl.className = 'text-xs p-2.5 rounded-xl tint-warning border border-warning-soft';
        testMsgEl.textContent = `✓ 已同步 ${res.synced} / ${res.total} 筆進行中待辦，但鏡像清理未完成（${fs.error || '請確認 GAS 版本與授權'}）。`;
      }
      render();
    } else {
      testMsgEl.className = 'text-xs p-2.5 rounded-xl tint-warning border border-warning-soft';
      testMsgEl.textContent = `同步完成：成功 ${res.synced} 筆、失敗 ${res.failed} 筆${fs.ok ? `、清理殘留 ${fs.deleted || 0} 筆` : ''}（請確認 GAS 已升級為 v1.1.7 並授權日曆權限）。`;
      render();
    }
  };
  document.getElementById('btn-gen-token').onclick = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    let tok = 'CCLIN_';
    const len = 24;
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(len);
      crypto.getRandomValues(buf);
      for (let i = 0; i < len; i++) tok += chars[buf[i] % chars.length];
    } else {
      for (let i = 0; i < len; i++) tok += chars[Math.floor(Math.random() * chars.length)];
    }
    tokEl.type = 'text';
    tokEl.value = tok;
    refreshGasPreview();
    showToast('已使用安全亂數產生密鑰，請記得一併更新下方 GAS 腳本');
  };
  document.getElementById('btn-copy-gas').onclick = () => {
    const scriptText = buildGasScript(tokEl.value.trim());
    navigator.clipboard?.writeText(scriptText).catch(() => {});
    showToast('已複製 Google Apps Script v1.1.7 腳本（含你的密鑰）');
  };
  document.getElementById('btn-cloud-save-test').onclick = async () => {
    syncCfgFromInputs();
    testMsgEl.classList.remove('hidden');
    if (!isCloudConfigured()) {
      testMsgEl.className = 'text-xs p-2.5 rounded-xl tint-warning border border-warning-soft';
      testMsgEl.textContent = '請先填寫完整的 GAS 網頁應用程式網址（https://...）與專屬密鑰。';
      return;
    }
    testMsgEl.className = 'text-xs p-2.5 rounded-xl bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]';
    testMsgEl.textContent = '正在連線測試 Google 硬碟 Apps Script...';
    try {
      const res = await cloudRequest({ action: 'ping' });
      if (res.ok) {
        const driveStatus = res.driveApiEnabled === true
          ? '｜Drive API 已啟用 ✓'
          : '｜⚠ 尚未啟用 Drive API（總表同步需先在 GAS 左側「服務 +」新增 Drive API）';
        const snapStatus = res.supportsLockedBackups
          ? '｜鎖檔快照已就緒 ✓'
          : '｜⚠ 請更新 GAS 腳本以啟用鎖檔快照';
        const guardStatus = res.supportsStrictConflictGuard
          ? '｜防覆蓋保護已就緒 ✓'
          : '｜⚠ 建議更新 v1.1.7 GAS 啟用伺服器端防覆蓋與覆蓋前快照';
        const calStatus = res.supportsCalendarSync
          ? (res.supportsFullCalendarSync
            ? `｜「${res.calendarName || 'CRM 待辦'}」副行事曆同步＋鏡像清理已就緒 ✓`
            : `｜「${res.calendarName || 'CRM 待辦'}」副行事曆同步已就緒（⚠ 更新 v1.1.7 GAS 可啟用殘留事件鏡像清理）`)
          : '｜⚠ 請複製 v1.1.7 GAS 腳本並「管理部署作業 → 建立新版本」以啟用「CRM 待辦」副行事曆同步';
        const isFirstDeviceWithCloudData = Boolean(res.hasLive) && !(Number(cloudCfg.lastCloudRev) > 0);
        if (isFirstDeviceWithCloudData) {
          testMsgEl.className = 'text-xs p-2.5 rounded-xl tint-warning border border-warning-soft font-semibold';
          testMsgEl.textContent = `✓ 連線成功！偵測到 Google 硬碟已有正式資料庫，但本裝置尚未載入過。請先點「⬇ 雲端載入」同步資料（系統已啟用防覆蓋保護）${driveStatus}${guardStatus}。`;
          syncLatestAutoBackupDateFromCloud();
        } else {
          testMsgEl.className = 'text-xs p-2.5 rounded-xl tint-success border border-primary-soft font-semibold';
          testMsgEl.textContent = `✓ 連線成功！資料夾「${res.folderName || 'C.C.LIN_房仲作業系統備份'}」${res.hasLive ? '已有雲端資料庫' : '尚未建立雲端檔'}${driveStatus}${snapStatus}${guardStatus}${calStatus}。`;
          if (cloudCfg.weeklyBackup) {
            maybeRunWeeklyCloudBackup({ refreshRemote: true });
          } else {
            syncLatestAutoBackupDateFromCloud();
          }
        }
      } else {
        testMsgEl.className = 'text-xs p-2.5 rounded-xl tint-error border border-error-soft';
        testMsgEl.textContent = `連線失敗：${res.error || '未知錯誤'}`;
      }
    } catch (err) {
      testMsgEl.className = 'text-xs p-2.5 rounded-xl tint-error border border-error-soft';
      testMsgEl.textContent = `連線失敗：${err?.message || '請確認網路與 GAS 部署權限（所有人）'}`;
    }
  };
  document.getElementById('btn-cloud-push').onclick = async () => {
    syncCfgFromInputs();
    await cloudPush({ force: false, silent: false });
  };
  document.getElementById('btn-cloud-pull').onclick = async () => {
    syncCfgFromInputs();
    await cloudPull({ silent: false });
  };
  document.getElementById('btn-cloud-snap-mgr').onclick = () => {
    syncCfgFromInputs();
    openCloudSnapshotManagerModal();
  };
  document.getElementById('btn-open-master-sync-in-cloud').onclick = () => {
    syncCfgFromInputs();
    openMasterExcelSyncModal();
  };
  const scoutCfgBtn = document.getElementById('btn-open-scout-settings');
  if (scoutCfgBtn) {
    scoutCfgBtn.onclick = () => {
      syncCfgFromInputs();
      openScoutSettingsModal(() => openCloudDataModal());
    };
  }

  document.getElementById('btn-export').onclick = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `C.C.LIN_房仲OS_完整私密備份_${todayStr()}.json`;
    a.click();
    showToast('已匯出完整私密備份（含底價・請妥善保管）');
  };
  document.getElementById('btn-export-safe').onclick = () => {
    const safe = buildSanitizedExport(db);
    const blob = new Blob([JSON.stringify(safe, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `C.C.LIN_房仲OS_對外去敏版_${todayStr()}.json`;
    a.click();
    showToast('已匯出對外去敏版（已移除底價與個資）');
  };
  document.getElementById('btn-import').onclick = () => document.getElementById('file-import').click();
  let clearArmed = false;
  document.getElementById('btn-clear-all').onclick = (e) => {
    if (!clearArmed) { clearArmed = true; e.target.textContent = '再點確認清空'; return; }
    db = getEmptyDb();
    ui.selectedListingId = null;
    ui.selectedDemandId = null;
    ui.selectedDevId = null;
    ui.selectedHouseId = null;
    ui.selectedCommId = null;
    ui.selectedContactId = null;
    ui.mobileDetailOpen = false;
    closeModal(); persist('已清空全部 12 張資料表（無任何殘餘）'); render();
  };
  let armed = false;
  document.getElementById('btn-reset').onclick = (e) => {
    if (!armed) { armed = true; e.target.textContent = '再點確認還原'; return; }
    db = getSeedDb();
    ui.selectedListingId = db.listings[0]?.id || null;
    ui.selectedDemandId = db.buyerDemands[0]?.id || null;
    ui.selectedDevId = db.devCases[0]?.id || null;
    ui.selectedHouseId = db.houses[0]?.id || null;
    ui.selectedCommId = db.communities[0]?.id || null;
    ui.selectedContactId = db.contacts[0]?.id || null;
    closeModal(); persist('已還原 v2.0.0 示範資料庫'); render();
  };
  const lockBtn = document.getElementById('btn-lock-device');
  if (lockBtn) {
    lockBtn.onclick = () => {
      try { localStorage.removeItem('cclin_crm_device_trusted'); } catch (_) {}
      try { sessionStorage.removeItem('cclin_crm_session_unlocked'); } catch (_) {}
      window.location.reload();
    };
  }
}

function migrateLegacyPythonJson(raw) {
  const now = nowIso();
  const next = { meta: { ...(raw.meta || {}), schemaVersion: '1.0', updatedAt: todayStr() }, communities: [], contacts: [], houses: [], devCases: [], letterHistory: [], listings: [], priceHistory: [], buyerDemands: [], matches: [], offerHistory: [], activityLogs: [], reminders: [] };
  (raw.communities || []).forEach((c) => {
    const legacyAddr = String(c.address || '').trim();
    next.communities.push({ id: c.id || genId('M'), title: c.title || '', aliases: [], district: c.district || '中山區', addressRange: legacyAddr, addressRanges: legacyAddr ? [legacyAddr] : [], shift: c.shift || '日／夜班', mailDrop: c.mailDrop || '可投信', contactIds: [], totalUnits: 0, builtYear: '', priceRangeNote: '', status: c.status || '一般社區', note: c.note || '', createdAt: now, updatedAt: now, archivedAt: null });
    if (c.nextFollowUp) next.reminders.push({ id: genId('R'), sourceType: 'community', sourceId: c.id, kind: 'community_visit', dedupKey: `community:${c.id}:community_visit`, title: `${c.title}：社區追蹤`, dueDate: c.nextFollowUp, contactIds: [], isContractObligation: false, status: 'open', snoozeCount: 0, originLogId: '', completedAt: null, createdAt: now, updatedAt: now });
  });
  (raw.properties || []).forEach((p) => {
    const hId = `H_${p.id || genId('P')}`;
    const commHit = next.communities.find((c) => c.title && String(p.title || '').includes(c.title.replace(/社區$/, '')));
    const dist = p.district || '中山區';
    const mergedAddr = p.floor && p.title && !String(p.title).includes(p.floor) ? `${p.title}${p.floor}` : (p.title || '');
    next.houses.push({ id: hId, buildingRegNo: '', landRegNo: '', city: '台北市', district: dist, addressRaw: mergedAddr, addressKey: normalizeAddressKey('台北市', dist, mergedAddr), communityId: commHit?.id || '', title: p.title || '', buildingType: p.buildingType || '電梯大樓', pingMain: Number(p.pingMain) || 0, pingSub: 0, pingTotal: Number(p.pingTotal) || 0, pingLand: 0, parkingType: '無', parkingNote: '', builtDate: p.builtYear || '', zoning: p.zoning || '', owners: [], ownerMailAddress: '', acquiredNote: p.note || '', transcriptDate: '', archiveRef: p.archiveRef || '', createdAt: now, updatedAt: now, archivedAt: null });
    if (p.status === '已簽委託') {
      const lId = `L_${p.id}`;
      next.listings.push({ id: lId, houseId: hId, source: '個人', sourceRefId: '', sourceDevCaseId: '', contractType: '未提供', contractStart: '', contractEnd: '', priceAskOriginal: Number(p.priceAsk) || 0, priceAsk: Number(p.priceAsk) || 0, priceBottom: 0, priceBottomSource: '尚未確認', priceBottomConfidence: '待查證', status: '銷售中', viewingRule: '', externalRef: '', closedDate: '', closedPrice: 0, closedNote: '', createdAt: now, updatedAt: now, archivedAt: null });
      (p.logs || []).forEach((lg) => next.activityLogs.push({ id: genId('AL'), date: lg.date || todayStr(), type: lg.type || '電話／LINE', direction: '內部紀錄', note: lg.note || '', contactIds: [], houseId: hId, refType: 'listing', refId: lId, isSystem: false, createdAt: now }));
    } else {
      const dvId = `DV_${p.id}`;
      const st = DEV_STATUSES.includes(p.status) ? p.status : (p.status === 'A案・重點開發' ? 'A・重點開發' : 'B・持續追蹤');
      next.devCases.push({ id: dvId, houseId: hId, devSource: '謄本開發', status: st, ownerMotivation: '未接觸', estPriceAsk: Number(p.priceAsk) || 0, competitorRef: '', competitorPrice: 0, promotedListingId: '', closedReason: '', note: p.note || '', createdAt: now, updatedAt: now, archivedAt: null });
      (p.logs || []).forEach((lg) => next.activityLogs.push({ id: genId('AL'), date: lg.date || todayStr(), type: lg.type || '電話／LINE', direction: '內部紀錄', note: lg.note || '', contactIds: [], houseId: hId, refType: 'devCase', refId: dvId, isSystem: false, createdAt: now }));
      if (p.nextFollowUp) next.reminders.push({ id: genId('R'), sourceType: 'devCase', sourceId: dvId, kind: 'dev_followup', dedupKey: `devCase:${dvId}:dev_followup`, title: `${p.title}：開發追蹤`, dueDate: p.nextFollowUp, contactIds: [], isContractObligation: false, status: 'open', snoozeCount: 0, originLogId: '', completedAt: null, createdAt: now, updatedAt: now });
    }
  });
  (raw.sales || []).forEach((s) => {
    const cId = `C_${s.id || genId('S')}`;
    const dId = `D_${s.id || genId('S')}`;
    next.contacts.push({ id: cId, name: s.name || '客戶', alias: '', phones: s.phone ? [{ label: '手機', raw: String(s.phone), phoneKey: normalizePhone(s.phone) }] : [], lineId: '', lineStatus: '不明', email: '', mailAddress: '', manualRoles: ['買方'], companyTitle: '', contactPermission: '正常聯絡', preferredChannel: '電話', contactWindowNote: '', referredByContactId: '', referralNote: '舊版匯入', relatedContacts: [], careTier: '一般人脈', careCycleDays: 90, specialDates: [], note: s.note || '', createdAt: now, updatedAt: now, archivedAt: null });
    next.buyerDemands.push({ id: dId, buyerContactId: cId, source: '個人', partnerContactId: '', prefDistricts: [s.prefDistrict || '中山區'], prefTypes: [s.prefType || '不限'], budgetMax: Number(s.budgetMax) || 0, budgetFlexPct: 10, minPingMain: Number(s.minPing) || 0, layout: s.layout || '', parkingPref: '不限', purpose: s.purpose || '首購', mustHave: '', dealBreaker: '', status: '正常看屋', closedListingId: '', closedReason: '', createdAt: now, updatedAt: now, archivedAt: null });
  });
  (raw.todos || []).forEach((t) => {
    next.reminders.push({ id: genId('R'), sourceType: 'standalone', sourceId: '', kind: 'manual', dedupKey: `standalone:${t.id || genId('T')}`, title: t.title || '', dueDate: t.dueDate || todayStr(), contactIds: [], isContractObligation: false, status: t.done ? 'done' : 'open', snoozeCount: 0, originLogId: '', completedAt: t.done ? now : null, createdAt: now, updatedAt: now });
  });
  return next;
}

// =========================================================================
// 11.5 Quick Property Import Engine (Freeform LINE/591 + Excel/CSV/TXT Batch)
// =========================================================================
const QUICK_IMPORT_TEMPLATE_HEADER = '案名\t縣市\t行政區\t門牌地址\t建號\t建築類型\t權狀總坪\t主建坪\t車位\t開價(萬)\t底價(萬)\t屋齡/完工\t備註';
    const QUICK_IMPORT_SAMPLE_TEXT = `案名：中山公園景觀三房（LINE轉傳範例）
地址：台北市中山區吉林路218巷12號8樓之2
建築類型：電梯大樓
權狀：34.6坪｜主建：23.1坪｜車位：坡平
開價：3180萬｜底價：2950萬
建號：05128-000｜完工：民國98年
備註：案編：Z1999999；承辦：住商建國民生 同事0912345678；帶看：提前兩小時約；到期：2027-06-30`;

function parseNumClean(str) {
  const cleaned = cleanPlaceholder(str);
  if (!cleaned) return 0;
  const m = cleaned.replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : 0;
}

function mapBuildingType(raw) {
  const s = String(raw || '').trim();
  if (/土地|建地|農地|林地|道路用地/.test(s)) return '土地';
  if (/廠房|農舍|倉庫|工業/.test(s)) return '廠房／農舍';
  if (/^車位$|停車位/.test(s)) return '車位／其他';
  if (/店面|辦公|商辦|住辦/.test(s)) return '店面／辦公';
  if (/透天|別墅/.test(s)) return '透天厝';
  if (/華廈/.test(s)) return '華廈';
  if (/公寓/.test(s)) return '公寓';
  if (/大樓|電梯/.test(s)) return '電梯大樓';
  return '電梯大樓';
}

function mapParkingType(raw) {
  const s = cleanPlaceholder(raw);
  if (!s) return '無';
  if (/可另購|另購|可排隊|可抽|可購|無車位|無產權/.test(s)) return '無';
  if (/坡道[-\s]*機械|坡機|坡道機械|倉儲/.test(s)) return '坡機';
  if (/坡平|坡道平面|平面車位|庭院車位|前院可停車/.test(s)) return '坡平';
  if (/機械/.test(s)) return '機械';
  if (/\d+\s*個?車位|有車位|車位|停車/.test(s)) return '有(未註明)';
  return '無';
}

function splitDelimitedLine(line, sep) {
  if (sep === '\t') return line.split('\t').map((c) => c.trim());
  const out = [];
  let cur = '', inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
      else inQ = !inQ;
    } else if (ch === sep && !inQ) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function extractCityDistrictFromText(txt) {
  const s = String(txt || '').replace(/臺/g, '台');
  const cityM = s.match(/(台北市|新北市|桃園市|台中市|台南市|高雄市|基隆市|新竹市|嘉義市|新竹縣|苗栗縣|彰化縣|南投縣|雲林縣|嘉義縣|屏東縣|宜蘭縣|花蓮縣|台東縣|澎湖縣)/);
  let city = cityM ? cityM[1] : '';
  let rest = city ? s.slice(s.indexOf(city) + city.length) : s;
  const distM = rest.match(/([\u4e00-\u9fa5]{1,3}(?:區|鄉|鎮|市))/);
  let district = distM ? distM[1] : '';
  return { city, district };
}

function cleanAddressRaw(addr, city, district) {
  let a = cleanPlaceholder(addr).replace(/臺/g, '台');
  if (city && a.startsWith(city)) a = a.slice(city.length).trim();
  if (district && a.startsWith(district)) a = a.slice(district.length).trim();
  return a;
}

function extractNoteMetadata(noteStr, item) {
  const parts = String(noteStr || '').split(/[；;\n]/).map((x) => x.trim()).filter(Boolean);
  const formattedLines = [];
  parts.forEach((p) => {
    const kv = p.match(/^([^：:]{1,10})[：:]\s*(.+)$/);
    if (kv) {
      const k = kv[1].replace(/\s+/g, '');
      const v = kv[2].trim();
      if (k === '案編' && !item.externalRef) {
        const codeM = v.match(/^([A-Za-z0-9\-]+)/);
        item.externalRef = codeM ? codeM[1] : v;
        if (/專約|專任/.test(v) && !/轉一般/.test(v)) item.contractType = '專任';
      } else if (k === '到期' && !item.contractEnd) {
        const dm = v.match(/(\d{4}-\d{2}-\d{2})/);
        if (dm) item.contractEnd = dm[1];
      } else if ((k === '社區' || k === '社區名') && !item.communityName) {
        item.communityName = cleanPlaceholder(v);
      } else if (k === '用途' && !item.zoning) {
        item.zoning = cleanPlaceholder(v);
      }
    }
    formattedLines.push(p);
  });
  return formattedLines.join('\n');
}

function parseFreeformPropertyBlock(block) {
  const text = String(block || '').trim();
  if (!text) return null;
  const norm = text.replace(/臺/g, '台');
  const item = {
    title: '',
    city: '台北市',
    district: '中山區',
    addressRaw: '',
    buildingRegNo: '',
    buildingType: '電梯大樓',
    pingTotal: 0,
    pingMain: 0,
    parkingType: '無',
    parkingNote: '',
    priceAsk: 0,
    priceBottom: 0,
    builtDate: '',
    zoning: '',
    communityName: '',
    externalRef: '',
    contractType: '',
    contractEnd: '',
    source: '',
    note: '',
  };

  const lines = norm.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const unparsedNotes = [];

  // First scan city/district across non-note lines (avoid picking up agent store city inside 備註)
  const nonNoteText = lines.filter((ln) => !/^(備註|說明|特色|屋況)[：:]/.test(ln)).join('\n');
  const cdAll = extractCityDistrictFromText(nonNoteText || norm);
  if (cdAll.city) item.city = cdAll.city;
  if (cdAll.district) item.district = cdAll.district;

  lines.forEach((ln) => {
    // Handle 備註 / 說明 line as a whole so inner fields like 「社區：」 NEVER overwrite 案名!
    const noteLineM = ln.match(/^(備註|說明|特色|屋況)[：:]\s*(.+)$/);
    if (noteLineM) {
      const parsedNote = extractNoteMetadata(noteLineM[2], item);
      if (parsedNote) unparsedNotes.push(parsedNote);
      return;
    }

    const segments = /[｜|]/.test(ln)
      ? ln.split(/[｜|]/).map((x) => x.trim()).filter(Boolean)
      : [ln];

    segments.forEach((seg) => {
      const kv = seg.match(/^([^：:]{1,12})[：:]\s*(.+)$/);
      if (kv) {
        const k = kv[1].replace(/\s+/g, '');
        const v = kv[2].trim();
        if (/^(案名|標題|物件名稱|名稱)$/.test(k)) {
          item.title = cleanPlaceholder(v);
          if (/專約|專任/.test(v) && !/轉一般/.test(v)) item.contractType = '專任';
          return;
        }
        if (/^(社區|社區名)$/.test(k)) {
          item.communityName = cleanPlaceholder(v);
          if (!item.title) item.title = item.communityName;
          return;
        }
        if (/^(縣市|城市)$/.test(k)) { const c = cleanPlaceholder(v); if (c) item.city = c; return; }
        if (/^(行政區|區域|區)$/.test(k)) { const d = cleanPlaceholder(v); if (d) item.district = d; return; }
        if (/^(地址|門牌|門牌地址|位置|路名)$/.test(k)) {
          const cd = extractCityDistrictFromText(v);
          if (cd.city) item.city = cd.city;
          if (cd.district) item.district = cd.district;
          item.addressRaw = cleanAddressRaw(v, item.city, item.district);
          return;
        }
        if (/^(建號|建物建號)$/.test(k)) {
          item.buildingRegNo = isValidRegNo(v) ? cleanPlaceholder(v) : '';
          return;
        }
        if (/^(建築類型|建物類型|類型|型態)$/.test(k)) { item.buildingType = mapBuildingType(v); return; }
        if (/^(權狀|權狀坪|權狀總坪|總坪|總坪數|建坪|登記坪|登記坪數)$/.test(k)) { item.pingTotal = parseNumClean(v); return; }
        if (/^(主建|主建坪|主建實坪|實坪|室內|室內坪)$/.test(k)) { item.pingMain = parseNumClean(v); return; }
        if (/^(車位|車位類型|停車)$/.test(k)) {
          const rawPark = cleanPlaceholder(v);
          item.parkingType = mapParkingType(rawPark);
          if (rawPark && rawPark !== item.parkingType) item.parkingNote = rawPark;
          return;
        }
        if (/^(開價|總價|售價|價格|預估開價)$/.test(k)) { item.priceAsk = parseNumClean(v); return; }
        if (/^(底價|屋主底價|可談價|內部底價)$/.test(k)) { item.priceBottom = parseNumClean(v); return; }
        if (/^(屋齡|完工|完工日|建築完成日|屋齡\/完工)$/.test(k)) { item.builtDate = cleanPlaceholder(v); return; }
        if (/^(案編|案件編號|編號)$/.test(k)) { item.externalRef = cleanPlaceholder(v); return; }
        if (/^(到期|到期日|委託到期)$/.test(k)) {
          const dm = v.match(/(\d{4}-\d{2}-\d{2})/);
          if (dm) item.contractEnd = dm[1];
          return;
        }
        if (/^(來源|案件來源)$/.test(k)) { item.source = cleanPlaceholder(v); return; }
        unparsedNotes.push(seg);
        return;
      }

      // Inline natural-language extraction for unlabeled lines
      let matchedAny = false;
      const regM = seg.match(/建號\s*([0-9][0-9\-]*)/);
      if (regM && !item.buildingRegNo) { item.buildingRegNo = regM[1]; matchedAny = true; }

      const addrM = seg.match(/((?:台北市|新北市|桃園市|台中市|台南市|高雄市)?(?:[\u4e00-\u9fa5]{1,3}區)?[\u4e00-\u9fa5]{2,8}(?:路|街|大道)(?:[一二三四五六七八九十\d]+段)?(?:\d+巷)?(?:\d+弄)?\d+號(?:[^\s,，。；｜|]{0,12})?)/);
      if (addrM && !item.addressRaw) {
        const cd = extractCityDistrictFromText(addrM[1]);
        if (cd.city) item.city = cd.city;
        if (cd.district) item.district = cd.district;
        item.addressRaw = cleanAddressRaw(addrM[1], item.city, item.district);
        matchedAny = true;
      }

      const pTotM = seg.match(/(?:權狀|總坪|建坪|登記)\s*([\d\.]+)\s*坪?/);
      if (pTotM && !item.pingTotal) { item.pingTotal = Number(pTotM[1]) || 0; matchedAny = true; }
      const pMainM = seg.match(/(?:主建|實坪|室內)\s*([\d\.]+)\s*坪?/);
      if (pMainM && !item.pingMain) { item.pingMain = Number(pMainM[1]) || 0; matchedAny = true; }

      const askM = seg.match(/(?:開價|總價|售價)\s*([\d,\.]+)\s*萬?/);
      if (askM && !item.priceAsk) { item.priceAsk = parseNumClean(askM[1]); matchedAny = true; }
      else if (!item.priceAsk) {
        const genericWan = seg.match(/(?<!底價)(?<!\/)([\d,]{3,6}(?:\.\d+)?)\s*萬(?!\/坪)/);
        if (genericWan) { item.priceAsk = parseNumClean(genericWan[1]); matchedAny = true; }
      }
      const botM = seg.match(/(?:底價|可談)\s*([\d,\.]+)\s*萬?/);
      if (botM && !item.priceBottom) { item.priceBottom = parseNumClean(botM[1]); matchedAny = true; }

      if (/電梯大樓|大樓|華廈|公寓|透天|別墅|店面|辦公|土地|廠房|農舍/.test(seg)) {
        item.buildingType = mapBuildingType(seg);
        matchedAny = true;
      }
      if (/坡平|坡道平面|平面車位|坡機|坡道機械|機械車位/.test(seg)) {
        item.parkingType = mapParkingType(seg);
        matchedAny = true;
      }
      const builtM = seg.match(/(民國\d+年(?:\d+月)?|屋齡\s*\d+年)/);
      if (builtM && !item.builtDate) { item.builtDate = builtM[1]; matchedAny = true; }

      if (!matchedAny) {
        if (!item.title && seg.length <= 45) item.title = seg.replace(/^[【\[][^】\]]+[】\]]\s*/, '').trim() || seg;
        else unparsedNotes.push(seg);
      }
    });
  });

  if (!item.title) {
    item.title = item.addressRaw ? `${item.district} ${item.addressRaw}` : (lines[0] || '').slice(0, 32);
  }
  if (!item.pingTotal && item.pingMain) item.pingTotal = item.pingMain;
  item.note = unparsedNotes.join('\n').trim();
  if (!item.title && !item.addressRaw && !item.priceAsk && !item.buildingRegNo) return null;
  return item;
}

function parseQuickImportText(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return { mode: 'empty', items: [] };

  const rawLines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const hasTabs = rawLines.some((l) => l.includes('\t'));
  const headerKeywords = ['案名', '標題', '門牌', '地址', '建號', '權狀', '主建', '開價', '總價', '底價', '車位', '行政區', '縣市', '類型', '備註'];
  const firstLineHits = headerKeywords.filter((kw) => rawLines[0].includes(kw)).length;
  const isTableMode = (hasTabs && rawLines.length >= 2) || (firstLineHits >= 3 && rawLines.length >= 2 && (rawLines[0].includes('\t') || rawLines[0].includes(',')));

  if (isTableMode) {
    const sep = rawLines[0].includes('\t') ? '\t' : ',';
    const headerCols = splitDelimitedLine(rawLines[0], sep);
    const colMap = {};
    const mapCol = (h) => {
      const k = h.replace(/[\s()（）萬坪]/g, '').toLowerCase();
      if (/^(案名|標題|物件名稱|名稱|title)$/.test(k)) return 'title';
      if (/^(縣市|市|city)$/.test(k)) return 'city';
      if (/^(行政區|區域|區|district)$/.test(k)) return 'district';
      if (/^(門牌地址|門牌|地址|路名|address|addressraw)$/.test(k)) return 'addressRaw';
      if (/^(建號|建物建號|buildingregno)$/.test(k)) return 'buildingRegNo';
      if (/^(建築類型|建物類型|類型|型態|buildingtype)$/.test(k)) return 'buildingType';
      if (/^(權狀總|權狀|總|建|登記|pingtotal)$/.test(k)) return 'pingTotal';
      if (/^(主建實|主建|實|室內|pingmain)$/.test(k)) return 'pingMain';
      if (/^(車位|車位類型|parkingtype)$/.test(k)) return 'parkingType';
      if (/^(開價|總價|售價|價格|priceask)$/.test(k)) return 'priceAsk';
      if (/^(底價|屋主底價|內部底價|pricebottom)$/.test(k)) return 'priceBottom';
      if (/^(屋齡|完工|屋齡\/完工|完工日|builtdate)$/.test(k)) return 'builtDate';
      if (/^(案編|案件編號|externalref)$/.test(k)) return 'externalRef';
      if (/^(到期|到期日|contractend)$/.test(k)) return 'contractEnd';
      if (/^(來源|案件來源|source)$/.test(k)) return 'source';
      if (/^(備註|說明|特色|note)$/.test(k)) return 'note';
      return null;
    };

    let matchedCols = 0;
    headerCols.forEach((h, idx) => {
      const field = mapCol(h);
      if (field) { colMap[idx] = field; matchedCols++; }
    });

    const startRow = matchedCols >= 2 ? 1 : 0;
    if (matchedCols < 2) {
      ['title', 'city', 'district', 'addressRaw', 'buildingRegNo', 'buildingType', 'pingTotal', 'pingMain', 'parkingType', 'priceAsk', 'priceBottom', 'builtDate', 'note']
        .forEach((f, idx) => { colMap[idx] = f; });
    }

    const items = [];
    for (let r = startRow; r < rawLines.length; r++) {
      const cols = splitDelimitedLine(rawLines[r], sep);
      if (cols.every((c) => !c)) continue;
      const obj = {
        title: '', city: '台北市', district: '中山區', addressRaw: '', buildingRegNo: '',
        buildingType: '電梯大樓', pingTotal: 0, pingMain: 0, parkingType: '無', parkingNote: '',
        priceAsk: 0, priceBottom: 0, builtDate: '', zoning: '', communityName: '',
        externalRef: '', contractType: '', contractEnd: '', source: '', note: '',
      };
      cols.forEach((val, idx) => {
        const f = colMap[idx];
        if (!f || !val) return;
        if (f === 'pingTotal' || f === 'pingMain' || f === 'priceAsk' || f === 'priceBottom') obj[f] = parseNumClean(val);
        else if (f === 'buildingType') obj[f] = mapBuildingType(val);
        else if (f === 'parkingType') {
          const rp = cleanPlaceholder(val);
          obj.parkingType = mapParkingType(rp);
          if (rp && rp !== obj.parkingType) obj.parkingNote = rp;
        } else if (f === 'buildingRegNo') obj[f] = isValidRegNo(val) ? cleanPlaceholder(val) : '';
        else if (f === 'builtDate') obj[f] = cleanPlaceholder(val);
        else if (f === 'note') obj[f] = extractNoteMetadata(val, obj);
        else obj[f] = cleanPlaceholder(val).replace(/臺/g, '台');
      });
      if (obj.addressRaw) {
        const cd = extractCityDistrictFromText(obj.addressRaw);
        if (cd.city && obj.city === '台北市') obj.city = cd.city;
        if (cd.district && obj.district === '中山區') obj.district = cd.district;
        obj.addressRaw = cleanAddressRaw(obj.addressRaw, obj.city, obj.district);
      }
      if (!obj.title && obj.addressRaw) obj.title = `${obj.district} ${obj.addressRaw}`;
      if (!obj.pingTotal && obj.pingMain) obj.pingTotal = obj.pingMain;
      if (obj.title || obj.addressRaw || obj.priceAsk) items.push(obj);
    }
    return { mode: 'table', items };
  }

  // Freeform text mode: split by --- / === or blank lines if multi-block
  const blocks = /\r?\n\s*(?:---+|\=\=\=+)\s*\r?\n/.test(text)
    ? text.split(/\r?\n\s*(?:---+|\=\=\=+)\s*\r?\n/)
    : (/\r?\n\s*\r?\n/.test(text) && text.split(/\r?\n\s*\r?\n/).every((b) => /(?:地址|門牌|開價|總價|權狀|主建|案名)/.test(b))
      ? text.split(/\r?\n\s*\r?\n/)
      : [text]);

  const items = blocks.map(parseFreeformPropertyBlock).filter(Boolean);
  return { mode: 'freeform', items };
}

function annotateQuickImportDuplicates(items) {
  // Check against BOTH existing db.houses AND earlier items in the same batch (so preview === execution!)
  const batchSeenReg = new Map();
  const batchSeenAddr = new Map();
  return items.map((it, idx) => {
    const reg = isValidRegNo(it.buildingRegNo) ? cleanPlaceholder(it.buildingRegNo) : '';
    const cleanAddr = cleanPlaceholder(it.addressRaw);
    const addrKey = cleanAddr ? normalizeAddressKey(it.city || '台北市', it.district || '中山區', cleanAddr) : '';
    const dbDups = findDuplicateHouses(reg, it.city || '台北市', it.district || '中山區', cleanAddr, '');

    let dupInfo = null;
    if (dbDups.length) {
      dupInfo = { source: 'db', title: dbDups[0].house.title, reason: dbDups[0].reason, houseId: dbDups[0].house.id };
    } else if (reg && batchSeenReg.has(reg)) {
      const prev = batchSeenReg.get(reg);
      dupInfo = { source: 'batch', title: `#${prev.idx + 1} ${prev.title}`, reason: '與本批較前項目建號相同' };
    } else if (addrKey && batchSeenAddr.has(addrKey)) {
      const prev = batchSeenAddr.get(addrKey);
      dupInfo = { source: 'batch', title: `#${prev.idx + 1} ${prev.title}`, reason: '與本批較前項目門牌相同' };
    }

    if (reg && !batchSeenReg.has(reg)) batchSeenReg.set(reg, { idx, title: it.title });
    if (addrKey && !batchSeenAddr.has(addrKey)) batchSeenAddr.set(addrKey, { idx, title: it.title });

    return {
      ...it,
      _skip: false,
      _dupAction: dupInfo ? 'reuse' : 'new',
      _dupInfo: dupInfo,
    };
  });
}

function executeQuickImport(items, opts) {
  const target = opts?.target === 'listing' ? 'listing' : 'devCase';
  const now = nowIso();
  let importedHouses = 0;
  let reusedHouses = 0;
  let importedRecords = 0;
  let firstRecordId = null;

  items.forEach((item) => {
    if (item._skip) return;
    const city = item.city || '台北市';
    const district = item.district || '中山區';
    const addressRaw = cleanPlaceholder(item.addressRaw);
    const regNo = isValidRegNo(item.buildingRegNo) ? cleanPlaceholder(item.buildingRegNo) : '';
    const addressKey = addressRaw ? normalizeAddressKey(city, district, addressRaw) : '';
    const dups = findDuplicateHouses(regNo, city, district, addressRaw, '');

    let houseId = '';
    if (item._dupAction === 'reuse' && dups.length) {
      houseId = dups[0].house.id;
      reusedHouses++;
    } else {
      const commHit = db.communities.find((c) => {
        const core = String(c.title || '').replace(/社區$/, '').trim();
        return core.length >= 2 && (
          (item.communityName && item.communityName.includes(core)) ||
          String(item.title || '').includes(core) ||
          addressRaw.includes(core)
        );
      });
      houseId = genId('H');
      db.houses.unshift({
        id: houseId,
        buildingRegNo: regNo,
        landRegNo: '',
        city,
        district,
        addressRaw,
        addressKey,
        communityId: commHit?.id || '',
        title: item.title || `${district} ${addressRaw || '新物件'}`,
        buildingType: BUILDING_TYPES.includes(item.buildingType) ? item.buildingType : '電梯大樓',
        pingMain: Number(item.pingMain) || 0,
        pingSub: 0,
        pingTotal: Number(item.pingTotal) || 0,
        pingLand: 0,
        parkingType: PARKING_TYPES.includes(item.parkingType) ? item.parkingType : '無',
        parkingNote: item.parkingNote || '',
        builtDate: cleanPlaceholder(item.builtDate),
        zoning: cleanPlaceholder(item.zoning),
        owners: [],
        ownerMailAddress: '',
        acquiredNote: target === 'devCase' ? (item.note || '') : '',
        transcriptDate: '',
        archiveRef: '',
        createdAt: now,
        updatedAt: now,
        archivedAt: null,
      });
      importedHouses++;
    }

    if (target === 'listing') {
      const src = LISTING_SOURCES.includes(item.source) ? item.source : (opts?.listingSource || '公司');
      const cType = item.contractType || opts?.contractType || '一般';
      const cEnd = item.contractEnd || addDays(todayStr(), 90);
      const lId = genId('L');
      const ask = Number(item.priceAsk) || 0;
      const bot = Number(item.priceBottom) || 0;
      db.listings.unshift({
        id: lId,
        houseId,
        source: src,
        sourceRefId: '',
        sourceDevCaseId: '',
        contractType: cType,
        contractStart: todayStr(),
        contractEnd: cEnd,
        priceAskOriginal: ask,
        priceAsk: ask,
        priceBottom: bot,
        priceBottomSource: bot > 0 ? (src === '個人' ? '屋主口頭透露' : (src === '公司' ? '同事告知' : '配案窗口提供')) : '尚未確認',
        priceBottomConfidence: bot > 0 ? '口頭參考' : '待查證',
        status: '銷售中',
        viewingRule: item.note || '',
        externalRef: item.externalRef || '',
        closedDate: '',
        closedPrice: 0,
        closedNote: '',
        createdAt: now,
        updatedAt: now,
        archivedAt: null,
      });
      db.activityLogs.push({
        id: genId('AL'),
        date: todayStr(),
        type: '狀態異動',
        direction: '內部紀錄',
        note: `⚡ 快速匯入庫存房源（${src}案・開價 ${ask} 萬${item.externalRef ? `・${item.externalRef}` : ''}）`,
        contactIds: [],
        houseId,
        refType: 'listing',
        refId: lId,
        isSystem: false,
        createdAt: now,
      });
      if (!firstRecordId) firstRecordId = lId;
      importedRecords++;
    } else {
      const dvId = genId('DV');
      const botNote = item.priceBottom > 0 ? `屋主參考底價：${item.priceBottom}萬` : '';
      const combinedNote = [item.note, botNote].filter(Boolean).join('\n');
      db.devCases.unshift({
        id: dvId,
        houseId,
        devSource: opts?.devSource || '謄本開發',
        status: opts?.devStatus || 'B・持續追蹤',
        ownerMotivation: '未接觸',
        estPriceAsk: Number(item.priceAsk) || 0,
        competitorRef: item.externalRef || '',
        competitorPrice: 0,
        promotedListingId: '',
        closedReason: '',
        note: combinedNote,
        createdAt: now,
        updatedAt: now,
        archivedAt: null,
      });
      db.activityLogs.push({
        id: genId('AL'),
        date: todayStr(),
        type: '調閱謄本／實價',
        direction: '內部紀錄',
        note: `⚡ 快速匯入開發案件（預估 ${item.priceAsk || 0} 萬）`,
        contactIds: [],
        houseId,
        refType: 'devCase',
        refId: dvId,
        isSystem: false,
        createdAt: now,
      });
      if (!firstRecordId) firstRecordId = dvId;
      importedRecords++;
    }
  });

  return { importedHouses, reusedHouses, importedRecords, firstRecordId, target };
}

function openQuickImportModal(defaultTarget) {
  let state = {
    target: defaultTarget === 'listing' ? 'listing' : 'devCase',
    listingSource: '公司',
    contractType: '一般',
    devSource: '謄本開發',
    devStatus: 'B・持續追蹤',
    parsed: [],
    mode: 'empty',
    showAllPreview: false,
  };

  openModal(`
    <div class="space-y-3.5">
      <div class="flex items-center justify-between">
        <h3 class="font-bold text-base">⚡ 快速匯入物件（選檔或貼上即建檔）</h3>
        <button id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)]">✕</button>
      </div>
      <div class="text-xs text-[var(--muted-foreground)] leading-relaxed">
        支援 <b>.txt／.csv 直接選檔匯入</b>（手機大量匯入最順手），或貼上 LINE／安居聯盟文案（多筆用 <code>---</code> 分隔）及 Excel 表格。會自動過濾「未提供」避免誤判重複，並自動擷取案編、專約、到期日與車位說明。
      </div>

      <div class="grid grid-cols-2 gap-2">
        <label class="text-xs space-y-1 block">
          <span class="font-semibold">匯入目標</span>
          <select id="qi-target">
            <option value="devCase" ${state.target === 'devCase' ? 'selected' : ''}>3. 開發追蹤（未接回）</option>
            <option value="listing" ${state.target === 'listing' ? 'selected' : ''}>2. 庫存房源（在售）</option>
          </select>
        </label>
        <div id="qi-target-extra"></div>
      </div>

      <div class="space-y-1.5">
        <div class="flex flex-wrap items-center justify-between gap-1.5">
          <span class="text-xs font-semibold">選擇文字檔或直接貼上：</span>
          <div class="flex flex-wrap gap-1.5">
            <button type="button" id="qi-pick-file" class="px-2.5 py-1 rounded-lg text-xs font-bold btn-accent">📄 選擇 .txt/.csv 檔</button>
            <button type="button" id="qi-fill-sample" class="px-2 py-1 rounded-lg text-xs font-semibold tint-primary">示範文案</button>
            <button type="button" id="qi-copy-tpl" class="px-2 py-1 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]">📋 Excel 表頭</button>
          </div>
        </div>
        <input id="qi-file-input" type="file" accept=".txt,.csv,.tsv,text/plain,text/csv" class="hidden" />
        <textarea id="qi-raw" rows="5" placeholder="點上方「📄 選擇 .txt/.csv 檔」直接匯入整份清單，或直接貼上 LINE / 591 / 安居聯盟文案..."></textarea>
      </div>

      <div id="qi-preview-wrap" class="space-y-2 max-h-64 overflow-y-auto"></div>

      <button type="button" id="qi-submit" disabled class="w-full py-2.5 rounded-xl text-sm font-bold btn-primary disabled:opacity-40">請先選擇檔案或貼上物件資料</button>
    </div>
  `);

  const targetEl = document.getElementById('qi-target');
  const extraEl = document.getElementById('qi-target-extra');
  const rawEl = document.getElementById('qi-raw');
  const fileEl = document.getElementById('qi-file-input');
  const previewEl = document.getElementById('qi-preview-wrap');
  const submitBtn = document.getElementById('qi-submit');

  function renderExtraSelect() {
    if (state.target === 'listing') {
      extraEl.innerHTML = `
        <label class="text-xs space-y-1 block">
          <span class="font-semibold">庫存案件來源</span>
          <select id="qi-lsrc">${LISTING_SOURCES.map((s) => `<option value="${s}" ${state.listingSource === s ? 'selected' : ''}>${s}案</option>`).join('')}</select>
        </label>
      `;
      document.getElementById('qi-lsrc').onchange = (e) => { state.listingSource = e.target.value; };
    } else {
      extraEl.innerHTML = `
        <label class="text-xs space-y-1 block">
          <span class="font-semibold">開發來源</span>
          <select id="qi-dsrc">${DEV_SOURCES.map((s) => `<option value="${s}" ${state.devSource === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
        </label>
      `;
      document.getElementById('qi-dsrc').onchange = (e) => { state.devSource = e.target.value; };
    }
  }

  function renderPreview() {
    const activeCount = state.parsed.filter((x) => !x._skip).length;
    const dupCount = state.parsed.filter((x) => !x._skip && x._dupInfo).length;
    const newHouseCount = state.parsed.filter((x) => !x._skip && (!x._dupInfo || x._dupAction === 'new')).length;

    if (!state.parsed.length) {
      previewEl.innerHTML = `<div class="text-xs text-center text-[var(--muted-foreground)] py-3 border border-dashed border-[var(--border)] rounded-xl">選檔或貼上文字後，這裡會即時顯示自動解析結果與防重檢查</div>`;
      submitBtn.disabled = true;
      submitBtn.textContent = '請先選擇檔案或貼上物件資料';
      return;
    }

    const PREVIEW_CAP = 30;
    const visibleItems = state.showAllPreview ? state.parsed : state.parsed.slice(0, PREVIEW_CAP);

    previewEl.innerHTML = `
      <div class="p-2.5 rounded-xl tint-primary border border-primary-soft text-xs flex flex-wrap items-center justify-between gap-1.5">
        <span class="font-bold">✓ 已辨識 ${state.parsed.length} 筆（${state.mode === 'table' ? '表格模式' : '文案模式'}）</span>
        <span>新房屋 <b>${newHouseCount}</b> 筆 · 偵測重複 <b>${dupCount}</b> 筆</span>
      </div>
      ${visibleItems.map((it, idx) => {
        const hasDup = Boolean(it._dupInfo);
        return `
          <div class="p-2.5 rounded-xl border ${it._skip ? 'opacity-50 border-[var(--border)] bg-[var(--background)]' : (hasDup ? 'border-warning-soft bg-[#fffbeb]' : 'border-primary-soft bg-[var(--background)]')} text-xs space-y-1">
            <div class="flex items-center justify-between gap-2">
              <label class="inline-flex items-center gap-1.5 font-bold cursor-pointer min-w-0">
                <input type="checkbox" data-qi-chk="${idx}" class="w-auto accent-[var(--primary)] shrink-0" ${it._skip ? '' : 'checked'} />
                <span class="truncate">#${idx + 1} ${esc(it.title || '未命名物件')}</span>
              </label>
              <span class="font-bold text-[var(--primary)] shrink-0">${it.priceAsk ? `${it.priceAsk} 萬` : '未填開價'}${it.priceBottom ? `（底 ${it.priceBottom}萬）` : ''}</span>
            </div>
            <div class="text-[var(--muted-foreground)] flex flex-wrap gap-x-2 gap-y-0.5">
              <span>📍 ${esc(it.city)}${esc(it.district)} ${esc(it.addressRaw || '未填門牌')}</span>
              <span>${esc(it.buildingType)}</span>
              <span>權狀 ${it.pingTotal || 0}坪${it.pingMain ? ` / 主建 ${it.pingMain}坪` : ''}</span>
              <span>車位:${esc(it.parkingType)}${it.parkingNote ? `（${esc(it.parkingNote)}）` : ''}</span>
              ${it.externalRef ? `<span>案編:${esc(it.externalRef)}</span>` : ''}
              ${it.contractType ? `<span class="text-[var(--primary)] font-semibold">${esc(it.contractType)}</span>` : ''}
              ${it.contractEnd ? `<span>到期:${esc(it.contractEnd)}</span>` : ''}
              ${it.buildingRegNo ? `<span>建號:${esc(it.buildingRegNo)}</span>` : ''}
            </div>
            ${hasDup ? `
              <div class="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-warning-soft">
                <span class="text-[var(--warning)] font-semibold">⚠ 重複房屋：${esc(it._dupInfo.title)}（${esc(it._dupInfo.reason)}）</span>
                <select data-qi-dup="${idx}" class="w-auto text-xs py-0.5 px-2">
                  <option value="reuse" ${it._dupAction === 'reuse' ? 'selected' : ''}>沿用既有房屋主檔</option>
                  <option value="new" ${it._dupAction === 'new' ? 'selected' : ''}>仍建立新房屋主檔</option>
                </select>
              </div>
            ` : ''}
          </div>
        `;
      }).join('')}
      ${!state.showAllPreview && state.parsed.length > PREVIEW_CAP ? `
        <button type="button" id="qi-show-all" class="w-full py-2 rounded-xl text-xs font-semibold border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]">
          展開其餘 ${state.parsed.length - PREVIEW_CAP} 筆預覽（已全部列入匯入）
        </button>
      ` : ''}
    `;

    submitBtn.disabled = activeCount === 0;
    submitBtn.textContent = activeCount > 0 ? `⚡ 確認一鍵匯入（${activeCount} 筆 → ${state.target === 'listing' ? '庫存房源' : '開發追蹤'}）` : '請至少勾選 1 筆';

    previewEl.querySelectorAll('[data-qi-chk]').forEach((chk) => {
      chk.onchange = () => {
        state.parsed[Number(chk.dataset.qiChk)]._skip = !chk.checked;
        renderPreview();
      };
    });
    previewEl.querySelectorAll('[data-qi-dup]').forEach((sel) => {
      sel.onchange = () => {
        state.parsed[Number(sel.dataset.qiDup)]._dupAction = sel.value;
        renderPreview();
      };
    });
    const showAllBtn = document.getElementById('qi-show-all');
    if (showAllBtn) showAllBtn.onclick = () => { state.showAllPreview = true; renderPreview(); };
  }

  function reparse() {
    const res = parseQuickImportText(rawEl.value);
    state.mode = res.mode;
    state.showAllPreview = false;
    state.parsed = annotateQuickImportDuplicates(res.items);
    renderPreview();
  }

  renderExtraSelect();
  renderPreview();

  document.getElementById('m-close').onclick = closeModal;
  targetEl.onchange = () => { state.target = targetEl.value; renderExtraSelect(); renderPreview(); };
  rawEl.oninput = reparse;
  document.getElementById('qi-pick-file').onclick = () => fileEl.click();
  fileEl.onchange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      rawEl.value = String(rd.result || '');
      reparse();
      showToast(`已讀取「${f.name}」，共辨識 ${state.parsed.length} 筆`);
    };
    rd.readAsText(f, 'utf-8');
    e.target.value = '';
  };
  document.getElementById('qi-fill-sample').onclick = () => {
    rawEl.value = QUICK_IMPORT_SAMPLE_TEXT;
    reparse();
  };
  document.getElementById('qi-copy-tpl').onclick = () => {
    navigator.clipboard?.writeText(QUICK_IMPORT_TEMPLATE_HEADER).catch(() => {});
    showToast('已複製 Excel 範本表頭，直接貼到試算表第 1 列即可使用');
  };
  submitBtn.onclick = () => {
    const active = state.parsed.filter((x) => !x._skip);
    if (!active.length) return;
    const result = executeQuickImport(active, {
      target: state.target,
      listingSource: state.listingSource,
      contractType: state.contractType,
      devSource: state.devSource,
      devStatus: state.devStatus,
    });
    if (result.target === 'listing') {
      ui.tab = 'sales'; ui.salesSub = 'listing';
      if (result.firstRecordId) ui.selectedListingId = result.firstRecordId;
    } else {
      ui.tab = 'dev'; ui.devSub = 'devCase';
      if (result.firstRecordId) ui.selectedDevId = result.firstRecordId;
    }
    ui.mobileDetailOpen = active.length === 1;
    closeModal();
    const dupMsg = result.reusedHouses ? `（沿用 ${result.reusedHouses} 筆既有房屋防重）` : '';
    persist(`⚡ 已快速匯入 ${result.importedRecords} 筆${result.target === 'listing' ? '庫存房源' : '開發單'}（新建 ${result.importedHouses} 間房屋${dupMsg}）`);
    render();
  };
}

// =========================================================================
// 11.55 Google Shared Drive Master Excel Auto-Sync & Safe Merge Engine
// =========================================================================
const PERSONAL_AGENT_RE = /(林佳麒|佳麒)/;

function isPersonalAgentMatch(text) {
  return PERSONAL_AGENT_RE.test(String(text || ''));
}

function inferListingMasterSheet(listing, house) {
  if (listing?.syncSheet && MASTER_EXCEL_SHEETS.includes(listing.syncSheet)) {
    return listing.syncSheet;
  }
  const rule = String(listing?.viewingRule || '');
  const ref = String(listing?.externalRef || '');
  if (/【租賃】|租金[：:]/.test(rule) || /^RT/i.test(ref)) return '租賃';
  const city = String(house?.city || '').replace(/臺/g, '台').trim();
  const dist = String(house?.district || '').trim();
  if (['中山區', '松山區', '大同區', '內湖區', '大安區'].includes(dist)) return dist;
  if (city === '台北市') return '台北其他區';
  if (city === '新北市') return '新北區';
  return '其他';
}

function correctExistingPersonalListings() {
  const now = nowIso();
  const today = todayStr();
  const updatedIds = [];
  const updatedTitles = [];
  (db.listings || []).forEach((l) => {
    if (l.source === '個人') return;
    if (!isPersonalAgentMatch(l.viewingRule)) return;
    const prevSrc = l.source || '公司';
    l.source = '個人';
    l.updatedAt = now;
    const h = getHouse(l.houseId);
    db.activityLogs.push({
      id: genId('AL'),
      date: today,
      type: '狀態異動',
      direction: '內部紀錄',
      note: `✨ 個人案批次校正：偵測承辦／備註含佳麒，案件來源由「${prevSrc}」更新為「個人」${l.externalRef ? `（${l.externalRef}）` : ''}`,
      contactIds: [],
      houseId: l.houseId || '',
      refType: 'listing',
      refId: l.id,
      isSystem: true,
      createdAt: now,
    });
    updatedIds.push(l.id);
    updatedTitles.push(h?.title || l.externalRef || l.id);
  });
  return { count: updatedIds.length, updatedIds, updatedTitles };
}

const INVALID_COMMUNITY_NAMES = new Set(['無', '無社區', '無名', '無管委會', '未提供', '暫無', 'x', 'X', '-', '—', 'n/a', 'N/A', 'none', 'None']);

function cleanCommunityName(raw) {
  const cleaned = cleanPlaceholder(raw).replace(/[｜|,，;；。]+$/g, '').trim();
  if (!cleaned || cleaned.length < 2) return '';
  if (INVALID_COMMUNITY_NAMES.has(cleaned) || INVALID_COMMUNITY_NAMES.has(cleaned.toLowerCase())) return '';
  return cleaned;
}

function extractCommunityNameFromText(text) {
  const s = String(text || '');
  if (!s) return '';
  const m = s.match(/(?:^|[\n\r｜|·•\s、，,])社區(?:名稱)?[：:]\s*([^｜|\n\r]+)/);
  if (!m) return '';
  return cleanCommunityName(m[1]);
}

function normCommunityKey(name) {
  const n = String(name || '').replace(/臺/g, '台').replace(/\s+/g, '').toLowerCase();
  return n.length > 3 ? n.replace(/社區$/, '') : n;
}

function toHalfWidthClean(str) {
  return String(str || '')
    .replace(/[\uFF01-\uFF5E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
    .replace(/\u3000/g, '')
    .replace(/臺/g, '台')
    .replace(/\s+/g, '')
    .toLowerCase();
}

const TW_CITY_RE = /^(?:台北|新北|桃園|台中|台南|高雄|基隆|新竹|嘉義|宜蘭|花蓮|台東|苗栗|彰化|南投|雲林|屏東|澎湖|金門|連江)[市縣]/;
const TW_DIST_RE = /^[\u4e00-\u9fa5]{1,3}[區鄉鎮市]/;

function parseAddressCoreForSim(rawAddr) {
  let s = toHalfWidthClean(rawAddr);
  if (!s) return { city: '', district: '', street: '', full: '' };
  let city = '';
  let district = '';
  const cm = s.match(TW_CITY_RE);
  if (cm) { city = cm[0]; s = s.slice(city.length); }
  const dm = s.match(TW_DIST_RE);
  if (dm) { district = dm[0]; s = s.slice(district.length); }
  // Strip floor / unit suffixes (keep road/street/sec/lane/alley + house number)
  const numMatch = s.match(/^(.+?號)/);
  if (numMatch) {
    s = numMatch[1];
  } else {
    s = s.replace(/(?:地下)?(?:[一二三四五六七八九十百\d]+[樓fF](?:[之\-－]?[一二三四五六七八九十\d]+)?|[bB]\d+|頂樓|夾層|室|戶).*$/i, '');
  }
  return { city, district, street: s, full: `${city}${district}${s}` };
}

function buildFullAddrForSim(city, district, addressRaw) {
  const a = toHalfWidthClean(addressRaw);
  const c = toHalfWidthClean(city);
  const d = toHalfWidthClean(district);
  if (!a) return '';
  if (TW_CITY_RE.test(a)) return a;
  if (d && a.startsWith(d)) return `${c}${a}`;
  return `${c}${d}${a}`;
}

function calcLcsLength(a, b) {
  const m = a.length, n = b.length;
  if (!m || !n) return 0;
  let prev = new Array(n + 1).fill(0);
  let curr = new Array(n + 1).fill(0);
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) curr[j] = prev[j - 1] + 1;
      else curr[j] = prev[j] > curr[j - 1] ? prev[j] : curr[j - 1];
    }
    const tmp = prev; prev = curr; curr = tmp; curr.fill(0);
  }
  return prev[n];
}

function calcAddressSimilarity(addrA, addrB) {
  const pA = parseAddressCoreForSim(addrA);
  const pB = parseAddressCoreForSim(addrB);
  if (!pA.street || !pB.street) return 0;
  if (pA.city && pB.city && pA.city !== pB.city) return 0;
  if (pA.district && pB.district && pA.district !== pB.district) return 0;
  if (pA.street === pB.street) return 1;
  const minLen = Math.min(pA.street.length, pB.street.length);
  if (minLen < 3) return 0;
  // Handle community addressRange prefix (e.g., 復興北路190巷 vs 復興北路190巷13號)
  if ((pA.street.startsWith(pB.street) || pB.street.startsWith(pA.street)) && minLen >= 4) {
    return Math.max(0.85, (2 * minLen) / (pA.street.length + pB.street.length));
  }
  const lcs = calcLcsLength(pA.street, pB.street);
  return (2 * lcs) / (pA.street.length + pB.street.length);
}

function isCommunityNameMatch(comm, rawName) {
  const cleaned = cleanCommunityName(rawName);
  if (!cleaned || !comm) return false;
  const targetKey = normCommunityKey(cleaned);
  if (!targetKey) return false;
  const names = [comm.title, ...(Array.isArray(comm.aliases) ? comm.aliases : [])].filter(Boolean);
  return names.some((nm) => {
    const k = normCommunityKey(nm);
    return k && k === targetKey;
  });
}

function getCommunityAddressRanges(comm) {
  if (!comm) return [];
  const list = [];
  if (Array.isArray(comm.addressRanges)) {
    comm.addressRanges.forEach((a) => {
      const t = cleanPlaceholder(a);
      if (t && !list.includes(t)) list.push(t);
    });
  }
  const legacy = cleanPlaceholder(comm.addressRange);
  if (legacy && !list.includes(legacy)) list.push(legacy);
  return list;
}

function calcCommunityAddressSimilarity(comm, city, district, addressRaw, excludeHouseId = '') {
  if (!comm) return { similarity: 0, matchedRef: '' };
  const targetFull = buildFullAddrForSim(city, district, addressRaw);
  const targetParsed = parseAddressCoreForSim(targetFull);
  if (!targetParsed.street || targetParsed.street.length < 3) {
    return { similarity: 0, matchedRef: '' };
  }

  const ranges = getCommunityAddressRanges(comm);
  const parsedRanges = ranges.map((r) => ({ raw: r, parsed: parseAddressCoreForSim(r) }));
  const linkedHouses = (db.houses || []).filter((h) => h.communityId === comm.id && h.id !== excludeHouseId && h.addressRaw);
  const commCity = cleanPlaceholder(comm.city) || parsedRanges.find((x) => x.parsed.city)?.parsed.city || linkedHouses.find((h) => h.city)?.city || '';
  const commDist = cleanPlaceholder(comm.district) || parsedRanges.find((x) => x.parsed.district)?.parsed.district || linkedHouses.find((h) => h.district)?.district || '';

  // Strict city & district check when both sides are known
  if (commCity && targetParsed.city && toHalfWidthClean(commCity) !== toHalfWidthClean(targetParsed.city)) {
    return { similarity: 0, matchedRef: '' };
  }
  if (commDist && targetParsed.district && toHalfWidthClean(commDist) !== toHalfWidthClean(targetParsed.district)) {
    return { similarity: 0, matchedRef: '' };
  }

  let bestSim = 0;
  let bestRef = '';

  parsedRanges.forEach((item) => {
    const cFull = buildFullAddrForSim(
      item.parsed.city || commCity || targetParsed.city,
      item.parsed.district || commDist || targetParsed.district,
      item.raw
    );
    const sim = calcAddressSimilarity(targetFull, cFull);
    if (sim > bestSim) {
      bestSim = sim;
      bestRef = item.raw;
    }
  });

  linkedHouses.forEach((h) => {
    const hFull = buildFullAddrForSim(h.city || commCity, h.district || commDist, h.addressRaw);
    const sim = calcAddressSimilarity(targetFull, hFull);
    if (sim > bestSim) {
      bestSim = sim;
      bestRef = `${h.district || ''}${h.addressRaw}`;
    }
  });

  return { similarity: bestSim, matchedRef: bestRef };
}

// Strict v1.1.1 two-stage condition:
// 1. Explicit non-empty communityName matching comm.title / aliases (blank NEVER auto-matches)
// 2. Core address similarity >= 0.70 (70%) against ANY entry in community addressRanges (or addressRange fallback) or linked houses
function matchCommunityByNameAndAddress(communityName, city, district, addressRaw, excludeHouseId = '') {
  const cleanedName = cleanCommunityName(communityName);
  if (!cleanedName) return null;

  let best = null;
  (db.communities || []).forEach((c) => {
    if (!isCommunityNameMatch(c, cleanedName)) return;
    const res = calcCommunityAddressSimilarity(c, city, district, addressRaw, excludeHouseId);
    if (res.similarity >= 0.70 && (!best || res.similarity > best.similarity)) {
      best = {
        community: c,
        matchType: 'dual',
        similarity: res.similarity,
        matchedRef: res.matchedRef || c.title,
      };
    }
  });

  return best;
}

function getExplicitHouseCommunityName(h) {
  if (!h) return '';
  const fromHouse = extractCommunityNameFromText(h.acquiredNote) || extractCommunityNameFromText(h.archiveRef);
  if (fromHouse) return fromHouse;
  const listings = (db.listings || []).filter((l) => l.houseId === h.id);
  for (const l of listings) {
    const nm = extractCommunityNameFromText(l.viewingRule) || extractCommunityNameFromText(l.internalNote);
    if (nm) return nm;
  }
  return '';
}

function findSuggestedHousesForCommunity(comm) {
  if (!comm) return [];
  const hits = [];
  (db.houses || []).forEach((h) => {
    if (!h.id || h.communityId === comm.id || !h.addressRaw) return;
    const explicitName = getExplicitHouseCommunityName(h);
    const nameMatches = isCommunityNameMatch(comm, explicitName) || isCommunityNameMatch(comm, h.title);
    if (!nameMatches) return;
    const simRes = calcCommunityAddressSimilarity(comm, h.city, h.district, h.addressRaw, h.id);
    if (simRes.similarity >= 0.70) {
      hits.push({ house: h, similarity: simRes.similarity, matchedRef: simRes.matchedRef });
    }
  });
  return hits.sort((a, b) => b.similarity - a.similarity);
}

function findOrCreateCommunityByName(rawName, city, district, addressRaw = '') {
  const cleaned = cleanCommunityName(rawName);
  if (!cleaned) return { community: null, created: false };

  const dualHit = matchCommunityByNameAndAddress(cleaned, city, district, addressRaw, '');
  if (dualHit?.community) return { community: dualHit.community, created: false };

  const coreParsed = parseAddressCoreForSim(buildFullAddrForSim(city, district, addressRaw));
  const initAddr = coreParsed.street || cleanPlaceholder(addressRaw) || '';
  const now = nowIso();
  const comm = {
    id: genId('M'),
    title: cleaned,
    aliases: [],
    city: cleanPlaceholder(city) || coreParsed.city || '',
    district: cleanPlaceholder(district) || coreParsed.district || '中山區',
    addressRange: initAddr,
    addressRanges: initAddr ? [initAddr] : [],
    shift: '未註明',
    mailDrop: '可投信',
    contactIds: [],
    totalUnits: 0,
    builtYear: '',
    priceRangeNote: '',
    status: '一般社區',
    note: '由總表自動建立',
    createdAt: now,
    updatedAt: now,
    archivedAt: null,
  };
  db.communities.push(comm);
  return { community: comm, created: true };
}

function calibrateCommunityBindings() {
  const now = nowIso();
  let unlinked = 0;
  let rebound = 0;
  const fixes = [];

  (db.houses || []).forEach((h) => {
    if (!h || !h.id || !h.communityId) return;
    const boundComm = getComm(h.communityId);
    const houseTitle = getHouseDisplayTitle(h) || h.id;
    if (!boundComm) {
      const oldId = h.communityId;
      h.communityId = '';
      h.updatedAt = now;
      unlinked++;
      fixes.push({ houseId: h.id, houseTitle, oldComm: oldId, newComm: '（已解除：無效社區）', sim: null });
      return;
    }

    const explicitName = getExplicitHouseCommunityName(h);
    const boundKey = normCommunityKey(boundComm.title);
    const titleKey = normCommunityKey(h.title);
    const titleMatchesBound = isCommunityNameMatch(boundComm, h.title) || Boolean(boundKey && titleKey && titleKey.includes(boundKey));
    const simRes = calcCommunityAddressSimilarity(boundComm, h.city, h.district, h.addressRaw, h.id);
    const hasAddrRef = getCommunityAddressRanges(boundComm).length > 0 || (db.houses || []).some((oh) => oh.communityId === boundComm.id && oh.id !== h.id && oh.addressRaw);
    const regionConflict = (
      (cleanPlaceholder(boundComm.city) && cleanPlaceholder(h.city) && toHalfWidthClean(boundComm.city) !== toHalfWidthClean(h.city)) ||
      (cleanPlaceholder(boundComm.district) && cleanPlaceholder(h.district) && toHalfWidthClean(boundComm.district) !== toHalfWidthClean(h.district))
    );

    // 兩段式嚴格判斷（v1.1.1）：
    // 第一關（社區名稱）：若有明確擷取到 explicitName 且與目前 boundComm 名稱不符，直接判定誤綁（不受地址相似度 >= 70% 保護）
    // 第二關（多組門牌）：無明確社區名時，案名不符且所有門牌範圍／已關聯屋地址相似度均 < 70%，亦判定誤綁
    const explicitNameMismatch = Boolean(explicitName) && !isCommunityNameMatch(boundComm, explicitName);
    const isMisbound = explicitNameMismatch || (!explicitName && !titleMatchesBound && simRes.similarity < 0.70 && (hasAddrRef || regionConflict));
    if (!isMisbound) return;

    const simPct = Math.round((simRes.similarity || 0) * 100);
    if (explicitName) {
      const correctMatch = matchCommunityByNameAndAddress(explicitName, h.city, h.district, h.addressRaw, h.id);
      if (correctMatch?.community && correctMatch.community.id !== boundComm.id) {
        h.communityId = correctMatch.community.id;
        h.updatedAt = now;
        rebound++;
        fixes.push({ houseId: h.id, houseTitle, oldComm: boundComm.title, newComm: correctMatch.community.title, sim: Math.round((correctMatch.similarity || 0) * 100) });
        return;
      }
    }

    h.communityId = '';
    h.updatedAt = now;
    unlinked++;
    fixes.push({
      houseId: h.id,
      houseTitle,
      oldComm: boundComm.title,
      newComm: explicitNameMismatch ? `（已解除誤綁：社區名稱不符，應為 ${explicitName}）` : '（已解除誤綁）',
      sim: simPct,
    });
  });

  return { unlinked, rebound, fixes };
}

function backfillCommunitiesFromNotes() {
  const cal = calibrateCommunityBindings();
  const now = nowIso();
  let createdCommunities = 0;
  let linkedHouses = 0;
  let byDualCount = 0;
  const houseNameMap = new Map();

  (db.listings || []).forEach((l) => {
    if (!l.houseId || houseNameMap.has(l.houseId)) return;
    const nm = extractCommunityNameFromText(l.viewingRule) || extractCommunityNameFromText(l.internalNote);
    if (nm) houseNameMap.set(l.houseId, nm);
  });

  // Strict dual condition: ONLY process houses with explicit non-empty community name
  // AND match existing communities ONLY when same name AND address similarity >= 70%
  (db.houses || []).forEach((h) => {
    if (!h.id || h.communityId) return;
    const nm = houseNameMap.get(h.id) || extractCommunityNameFromText(h.acquiredNote) || extractCommunityNameFromText(h.archiveRef);
    if (!nm) return;
    const smart = matchCommunityByNameAndAddress(nm, h.city, h.district, h.addressRaw, h.id);
    if (smart?.community) {
      h.communityId = smart.community.id;
      h.updatedAt = now;
      linkedHouses++;
      byDualCount++;
      return;
    }
    const res = findOrCreateCommunityByName(nm, h.city, h.district, h.addressRaw);
    if (res.community) {
      h.communityId = res.community.id;
      h.updatedAt = now;
      linkedHouses++;
      if (res.created) createdCommunities++;
      else byDualCount++;
    }
  });

  return {
    unlinked: cal.unlinked,
    rebound: cal.rebound,
    fixes: cal.fixes,
    createdCommunities,
    linkedHouses,
    byNameCount: byDualCount,
    byAddressCount: 0,
    byDualCount,
  };
}

function isListingSyncProtected(listing) {
  if (!listing) return { protected: false, reasons: [] };
  const reasons = [];
  if (listing.source === '個人') reasons.push('個人案');
  if (listing.priceLocked === true) reasons.push('已鎖定');
  const hasManualPriceChange = (db.priceHistory || []).some(
    (ph) => ph.listingId === listing.id && !String(ph.reason || '').includes('總表自動同步')
  );
  if (hasManualPriceChange) reasons.push('手動調價');
  return { protected: reasons.length > 0, reasons };
}

function applyDelistedListingStatus(listingId, newStatus) {
  const allowed = ['委託到期／撤案', '已成交', '暫停銷售'];
  if (!allowed.includes(newStatus)) return false;
  const l = getListing(listingId);
  if (!l) return false;
  const prevStatus = l.status;
  l.status = newStatus;
  l.updatedAt = nowIso();
  if (newStatus === '已成交' && !l.closedDate) l.closedDate = todayStr();
  db.activityLogs.push({
    id: genId('AL'),
    date: todayStr(),
    type: '狀態異動',
    direction: '內部紀錄',
    note: `⚠ 總表已移除，手動標記為「${newStatus}」（原狀態：${prevStatus}${l.externalRef ? `・${l.externalRef}` : ''}）`,
    contactIds: [],
    houseId: l.houseId || '',
    listingId: l.id,
    refType: 'listing',
    refId: l.id,
    isSystem: true,
    createdAt: nowIso(),
  });
  return true;
}

function normalizeMasterDiffSnapVal(val, fieldKey) {
  if (val === null || val === undefined) return '';
  if (fieldKey === 'priceAsk') {
    const n = Number(val);
    return Number.isFinite(n) ? String(Math.round(n * 1000) / 1000) : '';
  }
  if (fieldKey === 'pingTotal') {
    const n = Number(val);
    return Number.isFinite(n) ? n.toFixed(2) : '';
  }
  return String(val).replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
}

function getMasterSyncKeepMap() {
  if (!db.meta || typeof db.meta !== 'object') db.meta = {};
  if (!db.meta.masterSyncKeepDecisions || typeof db.meta.masterSyncKeepDecisions !== 'object' || Array.isArray(db.meta.masterSyncKeepDecisions)) {
    db.meta.masterSyncKeepDecisions = {};
  }
  return db.meta.masterSyncKeepDecisions;
}

function makeMasterDiffKeepKey(listingId, fieldKey) {
  return `${String(listingId || '').trim()}::${String(fieldKey || '').trim()}`;
}

function recordMasterDiffKeep(diffItem, fieldObj) {
  if (!diffItem || !diffItem.listingId || !fieldObj || !fieldObj.key) return false;
  const map = getMasterSyncKeepMap();
  const key = makeMasterDiffKeepKey(diffItem.listingId, fieldObj.key);
  map[key] = {
    listingId: diffItem.listingId,
    externalRef: diffItem.externalRef || '',
    fieldKey: fieldObj.key,
    localVal: normalizeMasterDiffSnapVal(fieldObj.localVal, fieldObj.key),
    incomingVal: normalizeMasterDiffSnapVal(fieldObj.incomingVal, fieldObj.key),
    keptAt: nowIso(),
  };
  return true;
}

function clearMasterDiffKeep(listingId, fieldKey) {
  const map = getMasterSyncKeepMap();
  const key = makeMasterDiffKeepKey(listingId, fieldKey);
  if (key in map) delete map[key];
}

function shouldSkipKeptMasterDiff(listingId, fieldObj) {
  if (!listingId || !fieldObj || !fieldObj.key) return false;
  const map = getMasterSyncKeepMap();
  const key = makeMasterDiffKeepKey(listingId, fieldObj.key);
  const rec = map[key];
  if (!rec || typeof rec !== 'object') return false;
  const curLocal = normalizeMasterDiffSnapVal(fieldObj.localVal, fieldObj.key);
  const curIncoming = normalizeMasterDiffSnapVal(fieldObj.incomingVal, fieldObj.key);
  if (rec.localVal === curLocal && rec.incomingVal === curIncoming) {
    return true;
  }
  // 若本地值或總表值任一方已變動，清除舊保留紀錄並重新提示確認
  delete map[key];
  return false;
}

function applyMasterDiffField(diffItem, fieldObj) {
  if (!diffItem || !fieldObj || fieldObj.resolution) return false;
  const l = getListing(diffItem.listingId);
  const h = getHouse(diffItem.houseId || l?.houseId);
  const now = nowIso();
  const today = todayStr();

  if (fieldObj.key === 'priceAsk') {
    if (!l) return false;
    const oldPrice = Number(l.priceAsk || 0);
    const newPrice = Number(fieldObj.incomingVal || 0);
    if (newPrice <= 0) return false;
    db.priceHistory.push({
      id: genId('PH'),
      listingId: l.id,
      changedAt: today,
      date: today,
      oldPrice,
      newPrice,
      reason: `總表同步確認套用（${diffItem.sheetName || '安居聯盟'}）`,
      createdAt: now,
    });
    l.priceAsk = newPrice;
    l.updatedAt = now;
    db.activityLogs.push({
      id: genId('AL'),
      date: today,
      type: '狀態異動',
      direction: '內部紀錄',
      note: `📥 總表同步確認套用開價：${oldPrice} 萬 → ${newPrice} 萬${l.externalRef ? `（${l.externalRef}）` : ''}`,
      contactIds: [],
      houseId: l.houseId || '',
      listingId: l.id,
      refType: 'listing',
      refId: l.id,
      isSystem: true,
      createdAt: now,
    });
    // v1.1.4：總表同步套用降價時，僅針對「個人案」建立降價通知待辦與同步行事曆；公司案／配案僅寫入調價與活動紀錄
    if (newPrice < oldPrice && l.source === '個人') {
      const dk = `listing:${l.id}:price_drop_notify:${today}:${newPrice}`;
      if (!db.reminders.some((r) => r.status === 'open' && r.dedupKey === dk)) {
        const rem = {
          id: genId('R'),
          sourceType: 'listing',
          sourceId: l.id,
          kind: 'price_drop_notify',
          dedupKey: dk,
          title: `${getHouseDisplayTitle(h) || l.id} 降價通知：${oldPrice} 萬 → ${newPrice} 萬`,
          dueDate: today,
          dueTime: '',
          gcalEventId: '',
          contactIds: [],
          isContractObligation: false,
          status: 'open',
          snoozeCount: 0,
          originLogId: '',
          completedAt: null,
          createdAt: now,
          updatedAt: now,
        };
        db.reminders.push(rem);
        syncReminderToCalendar('upsert', rem);
      }
    }
  } else if (fieldObj.key === 'contractEnd' || fieldObj.key === 'contractType' || fieldObj.key === 'viewingRule') {
    if (!l) return false;
    l[fieldObj.key] = fieldObj.key === 'viewingRule'
      ? normalizeMasterDiffSnapVal(fieldObj.incomingVal, 'viewingRule')
      : fieldObj.incomingVal;
    l.updatedAt = now;
    db.activityLogs.push({
      id: genId('AL'),
      date: today,
      type: '狀態異動',
      direction: '內部紀錄',
      note: `📥 總表同步確認套用「${fieldObj.label}」：${fieldObj.localDisplay} → ${fieldObj.incomingDisplay}`,
      contactIds: [],
      houseId: l.houseId || '',
      listingId: l.id,
      refType: 'listing',
      refId: l.id,
      isSystem: true,
      createdAt: now,
    });
  } else if (fieldObj.key === 'title') {
    if (!l && !h) return false;
    if (l) {
      l.title = fieldObj.incomingVal;
      l.updatedAt = now;
    }
    const siblingCount = h ? db.listings.filter((x) => x.houseId === h.id).length : 0;
    if (h && siblingCount <= 1) {
      h.title = fieldObj.incomingVal;
      h.updatedAt = now;
    }
    db.activityLogs.push({
      id: genId('AL'),
      date: today,
      type: '狀態異動',
      direction: '內部紀錄',
      note: `📥 總表同步確認套用「${fieldObj.label}」：${fieldObj.localDisplay} → ${fieldObj.incomingDisplay}`,
      contactIds: [],
      houseId: h?.id || l?.houseId || '',
      listingId: l?.id || '',
      refType: l ? 'listing' : 'house',
      refId: l ? l.id : (h?.id || ''),
      isSystem: true,
      createdAt: now,
    });
  } else if (fieldObj.key === 'pingTotal' || fieldObj.key === 'parkingType') {
    if (!h) return false;
    h[fieldObj.key] = fieldObj.incomingVal;
    h.updatedAt = now;
    db.activityLogs.push({
      id: genId('AL'),
      date: today,
      type: '狀態異動',
      direction: '內部紀錄',
      note: `📥 總表同步確認套用「${fieldObj.label}」：${fieldObj.localDisplay} → ${fieldObj.incomingDisplay}`,
      contactIds: [],
      houseId: h.id,
      listingId: l?.id || '',
      refType: l ? 'listing' : 'house',
      refId: l ? l.id : h.id,
      isSystem: true,
      createdAt: now,
    });
  } else if (fieldObj.key === 'community') {
    if (!h) return false;
    const commName = cleanCommunityName(fieldObj.incomingVal);
    if (!commName) return false;
    const smart = matchCommunityByNameAndAddress(commName, h.city, h.district, h.addressRaw, h.id);
    const targetComm = smart?.community || findOrCreateCommunityByName(commName, h.city, h.district, h.addressRaw)?.community;
    if (!targetComm) return false;
    h.communityId = targetComm.id;
    h.updatedAt = now;
    db.activityLogs.push({
      id: genId('AL'),
      date: today,
      type: '狀態異動',
      direction: '內部紀錄',
      note: `📥 總表同步確認套用「所屬社區」：${fieldObj.localDisplay} → ${targetComm.title}`,
      contactIds: [],
      houseId: h.id,
      listingId: l?.id || '',
      refType: l ? 'listing' : 'house',
      refId: l ? l.id : h.id,
      isSystem: true,
      createdAt: now,
    });
  } else {
    return false;
  }

  if (l?.id) clearMasterDiffKeep(l.id, fieldObj.key);
  fieldObj.resolution = 'excel';
  const allResolved = (diffItem.fields || []).every((f) => f.resolution);
  if (allResolved) {
    const allExcel = diffItem.fields.every((f) => f.resolution === 'excel');
    const allLocal = diffItem.fields.every((f) => f.resolution === 'local');
    diffItem.resolution = allExcel ? 'excel' : allLocal ? 'local' : 'partial';
  }
  return true;
}

function mergeMasterExcelItems(items, opts) {
  const src = LISTING_SOURCES.includes(opts?.source) ? opts.source : '公司';
  const forceOverwriteProtected = Boolean(opts?.forceOverwriteProtected);
  const now = nowIso();
  const today = todayStr();
  const stats = {
    added: 0,
    newHouses: 0,
    reusedHouses: 0,
    priceUpdated: 0,
    metaUpdated: 0,
    skipped: 0,
    keptDiffSkipped: 0,
    keptDiffList: [],
    sharedHouseConflicts: [],
    personalDetected: 0,
    protectedSkipped: 0,
    protectedSkippedList: [],
    diffCount: 0,
    diffList: [],
    communitiesCreated: 0,
    housesLinkedCommunity: 0,
    communitiesMatchedByAddress: 0,
    priceChangesList: [],
    missingListings: [],
    syncedSheets: [],
    firstListingId: null,
  };

  const normCode = (s) => cleanPlaceholder(s).toUpperCase();
  const normCommConflictKey = (s) => cleanCommunityName(s).replace(/\s+/g, '').replace(/社區$/g, '').toLowerCase();
  const resolveHouseMatchForPreScan = (raw) => {
    const extRefNorm = normCode(raw.externalRef);
    let mListing = null;
    let mHouse = null;
    if (extRefNorm) {
      mListing = db.listings.find((l) => normCode(l.externalRef) === extRefNorm) || null;
      if (mListing) mHouse = getHouse(mListing.houseId);
    }
    if (!mHouse) {
      const city = cleanPlaceholder(raw.city) || '台北市';
      const district = cleanPlaceholder(raw.district) || '中山區';
      const addressRaw = cleanPlaceholder(raw.addressRaw);
      const regNo = isValidRegNo(raw.buildingRegNo) ? cleanPlaceholder(raw.buildingRegNo) : '';
      const dups = findDuplicateHouses(regNo, city, district, addressRaw, '');
      if (dups.length) {
        mHouse = dups[0].house;
        if (!mListing) {
          const candidates = db.listings.filter((l) => l.houseId === mHouse.id);
          mListing = candidates.find((l) => !normCode(l.externalRef) || (extRefNorm && normCode(l.externalRef) === extRefNorm)) || null;
        }
      }
    }
    return { mListing, mHouse };
  };

  // Pre-scan House-level fields across the entire batch to detect 同屋多件 conflicts (e.g. Z1913195 vs Z1800220 sharing one House)
  const houseFieldBuckets = new Map(); // houseId -> { fieldKey -> Map<normKey, candidateObj> }
  const pushHouseCand = (mHouse, mListing, raw, fieldKey, normKey, val, display) => {
    if (!mHouse || !normKey) return;
    if (!houseFieldBuckets.has(mHouse.id)) houseFieldBuckets.set(mHouse.id, {});
    const fb = houseFieldBuckets.get(mHouse.id);
    if (!fb[fieldKey]) fb[fieldKey] = new Map();
    const sheetName = cleanPlaceholder(raw.sheetName);
    const extRef = cleanPlaceholder(raw.externalRef);
    if (!fb[fieldKey].has(normKey)) {
      fb[fieldKey].set(normKey, {
        normKey,
        val,
        display,
        listingIds: [],
        externalRefs: [],
        sheetNames: [],
      });
    }
    const cand = fb[fieldKey].get(normKey);
    if (mListing?.id && !cand.listingIds.includes(mListing.id)) cand.listingIds.push(mListing.id);
    if (extRef && !cand.externalRefs.includes(extRef)) cand.externalRefs.push(extRef);
    if (sheetName && !cand.sheetNames.includes(sheetName)) cand.sheetNames.push(sheetName);
  };

  const multiListingHouseIds = new Set();
  const houseBatchRefs = new Map(); // houseId -> Set of distinct listing/extRef keys in current batch
  const dbHouseListingCounts = new Map();
  db.listings.forEach((l) => {
    if (!l.houseId) return;
    const c = (dbHouseListingCounts.get(l.houseId) || 0) + 1;
    dbHouseListingCounts.set(l.houseId, c);
    if (c >= 2) multiListingHouseIds.add(l.houseId);
  });

  (items || []).forEach((raw) => {
    if (!raw || typeof raw !== 'object') return;
    const { mListing, mHouse } = resolveHouseMatchForPreScan(raw);
    if (!mHouse) return;
    const district = cleanPlaceholder(raw.district) || '中山區';
    const addressRaw = cleanPlaceholder(raw.addressRaw);
    const sheetName = cleanPlaceholder(raw.sheetName);
    const extRef = cleanPlaceholder(raw.externalRef);
    const incomingNote = normalizeMasterDiffSnapVal(raw.note, 'viewingRule');
    const incPing = Number(raw.pingTotal) || 0;
    const pType = PARKING_TYPES.includes(raw.parkingType) ? raw.parkingType : mapParkingType(raw.parkingType);
    const commName = cleanCommunityName(raw.communityName) || extractCommunityNameFromText(incomingNote);

    if (!houseBatchRefs.has(mHouse.id)) houseBatchRefs.set(mHouse.id, new Set());
    const refKey = mListing?.id || extRef || `${sheetName}::${cleanPlaceholder(raw.title)}`;
    if (refKey) houseBatchRefs.get(mHouse.id).add(refKey);
    if (houseBatchRefs.get(mHouse.id).size >= 2) multiListingHouseIds.add(mHouse.id);

    // v2.0.0：案名已改由每筆銷售單 listing.title 獨立保存，不再視為共享房屋衝突欄位（僅硬體坪數／車位／社區屬房屋共用）
    if (incPing > 0) pushHouseCand(mHouse, mListing, raw, 'pingTotal', normalizeMasterDiffSnapVal(incPing, 'pingTotal'), incPing, `${incPing} 坪`);
    if (pType) pushHouseCand(mHouse, mListing, raw, 'parkingType', pType, pType, pType);
    if (commName) pushHouseCand(mHouse, mListing, raw, 'community', normCommConflictKey(commName), commName, commName);
  });

  const HOUSE_FIELD_LABELS = {
    title: '案名',
    pingTotal: '權狀總坪',
    parkingType: '車位',
    community: '所屬社區',
  };
  const sharedHouseConflictMap = new Map(); // `${houseId}::${fieldKey}` -> conflictObj
  houseFieldBuckets.forEach((fb, houseId) => {
    const h = getHouse(houseId);
    if (!h) return;
    Object.entries(fb).forEach(([fieldKey, candMap]) => {
      if (candMap.size < 2) return;
      const candidates = [...candMap.values()];
      let localVal = '';
      let localDisplay = '（未填）';
      let localNorm = '';
      if (fieldKey === 'title') {
        localVal = cleanPlaceholder(h.title);
        localDisplay = localVal || '（未填）';
        localNorm = localVal;
      } else if (fieldKey === 'pingTotal') {
        const lp = Number(h.pingTotal || 0);
        localVal = lp;
        localDisplay = lp > 0 ? `${lp} 坪` : '（未填）';
        localNorm = lp > 0 ? normalizeMasterDiffSnapVal(lp, 'pingTotal') : '';
      } else if (fieldKey === 'parkingType') {
        localVal = cleanPlaceholder(h.parkingType);
        localDisplay = localVal || '無';
        localNorm = localVal;
      } else if (fieldKey === 'community') {
        const bc = h.communityId ? getComm(h.communityId) : null;
        localVal = bc ? bc.title : '';
        localDisplay = bc ? bc.title : '（未綁定）';
        localNorm = bc ? normCommConflictKey(bc.title) : '';
      }
      const localMatchesCandidate = Boolean(localNorm && candMap.has(localNorm));
      const conflictObj = {
        key: `${houseId}::${fieldKey}`,
        houseId,
        addressLabel: `${h.district || ''}${h.addressRaw ? ` ${h.addressRaw}` : ''}`.trim() || houseId,
        houseTitle: getHouseDisplayTitle(h) || houseId,
        fieldKey,
        label: HOUSE_FIELD_LABELS[fieldKey] || fieldKey,
        localVal,
        localDisplay,
        localNorm,
        localMatchesCandidate,
        candidates,
      };
      sharedHouseConflictMap.set(conflictObj.key, conflictObj);
      stats.sharedHouseConflicts.push(conflictObj);
    });
  });

  // Sort unmatched conflicts first so the user sees them immediately
  stats.sharedHouseConflicts.sort((a, b) => Number(a.localMatchesCandidate) - Number(b.localMatchesCandidate));

  const matchedListingIds = new Set();
  const incomingExtRefs = new Set();
  const incomingAddrKeys = new Set();
  const incomingRegNos = new Set();
  const syncedSheetSet = new Set();

  if (Array.isArray(opts?.syncedSheets) && opts.syncedSheets.length) {
    opts.syncedSheets.forEach((s) => { if (s) syncedSheetSet.add(s); });
  }

  const resolveCommunityForHouse = (commName, city, district, addressRaw, excludeHouseId = '') => {
    const cleaned = cleanCommunityName(commName);
    if (!cleaned) return ''; // Blank community name NEVER auto-binds
    const smart = matchCommunityByNameAndAddress(cleaned, city, district, addressRaw, excludeHouseId);
    if (smart?.community) {
      stats.housesLinkedCommunity++;
      stats.communitiesMatchedByAddress++;
      return smart.community.id;
    }
    const created = findOrCreateCommunityByName(cleaned, city, district, addressRaw);
    if (created.community) {
      stats.housesLinkedCommunity++;
      if (created.created) stats.communitiesCreated++;
      return created.community.id;
    }
    return '';
  };

  (items || []).forEach((raw) => {
    if (!raw || typeof raw !== 'object') return;
    const sheetName = cleanPlaceholder(raw.sheetName);
    if (sheetName) syncedSheetSet.add(sheetName);

    const city = cleanPlaceholder(raw.city) || '台北市';
    const district = cleanPlaceholder(raw.district) || '中山區';
    const addressRaw = cleanPlaceholder(raw.addressRaw);
    const regNo = isValidRegNo(raw.buildingRegNo) ? cleanPlaceholder(raw.buildingRegNo) : '';
    const addressKey = addressRaw ? normalizeAddressKey(city, district, addressRaw) : '';
    const extRef = cleanPlaceholder(raw.externalRef);
    const extRefNorm = normCode(extRef);
    const incomingAsk = Number(raw.priceAsk) || 0;
    const incomingNote = normalizeMasterDiffSnapVal(raw.note, 'viewingRule');
    const incomingEnd = cleanPlaceholder(raw.contractEnd);
    const incomingCType = raw.contractType === '專任' ? '專任' : '一般';
    const bType = BUILDING_TYPES.includes(raw.buildingType) ? raw.buildingType : mapBuildingType(raw.buildingType);
    const pType = PARKING_TYPES.includes(raw.parkingType) ? raw.parkingType : mapParkingType(raw.parkingType);
    const pNote = cleanPlaceholder(raw.parkingNote);
    const builtDate = cleanPlaceholder(raw.builtDate);
    const zoning = cleanPlaceholder(raw.zoning);
    const noteFloorMatch = incomingNote.match(/樓層[：:]\s*([^\n]+)/);
    const noteLayoutMatch = incomingNote.match(/格局[：:]\s*([^\n]+)/);
    const rawFloorText = cleanPlaceholder(raw.floor) || (noteFloorMatch ? noteFloorMatch[1].trim() : '');
    const rawLayoutText = cleanPlaceholder(raw.layout) || (noteLayoutMatch ? noteLayoutMatch[1].trim() : '');
    const title = cleanPlaceholder(raw.title) || (addressRaw ? `${district} ${addressRaw}` : `${sheetName}物件 ${extRef}`.trim());
    const parsedFloor = parseMasterFloorInfo(rawFloorText, addressRaw, `${title} ${incomingNote}`);
    const parsedRooms = parseMasterRoomsCount(rawLayoutText);
    const commName = cleanCommunityName(raw.communityName) || extractCommunityNameFromText(incomingNote);
    const isPersonalItem = isPersonalAgentMatch([incomingNote, raw.agent, raw.handler].filter(Boolean).join(' '));

    if (extRefNorm) incomingExtRefs.add(extRefNorm);
    if (addressKey) incomingAddrKeys.add(addressKey);
    if (regNo) incomingRegNos.add(regNo);

    // Step 1: Match existing Listing (externalRef first -> duplicate house second)
    let matchedListing = null;
    let matchedHouse = null;

    if (extRefNorm) {
      matchedListing = db.listings.find((l) => normCode(l.externalRef) === extRefNorm) || null;
      if (matchedListing) matchedHouse = getHouse(matchedListing.houseId);
    }

    if (!matchedHouse) {
      const dups = findDuplicateHouses(regNo, city, district, addressRaw, '');
      if (dups.length) {
        matchedHouse = dups[0].house;
        if (!matchedListing) {
          const candidates = db.listings.filter((l) => l.houseId === matchedHouse.id);
          matchedListing = candidates.find((l) => !normCode(l.externalRef) || (extRefNorm && normCode(l.externalRef) === extRefNorm)) || null;
        }
      }
    }

    // Step 2B: Existing Listing -> v1.1.0 DIFF-FIRST SAFE MERGE
    // NEVER silently overwrite differing fields (or private fields); backfill ONLY empty fields and surface diffs for user confirmation!
    if (matchedListing) {
      matchedListingIds.add(matchedListing.id);
      let changedPrice = false;
      let changedMeta = false;
      const rawFieldDiffs = [];

      if (sheetName && matchedListing.syncSheet !== sheetName) {
        matchedListing.syncSheet = sheetName;
      }

      // Auto-promote to 個人 if 佳麒/林佳麒 detected; NEVER downgrade existing 個人 back to 公司/配案!
      if (isPersonalItem && matchedListing.source !== '個人') {
        const prevSrc = matchedListing.source || src;
        matchedListing.source = '個人';
        changedMeta = true;
        stats.personalDetected++;
        db.activityLogs.push({
          id: genId('AL'),
          date: today,
          type: '狀態異動',
          direction: '內部紀錄',
          note: `✨ 總表同步偵測承辦含佳麒，案件來源由「${prevSrc}」自動歸類為「個人」${extRef ? `（${extRef}）` : ''}`,
          contactIds: [],
          houseId: matchedListing.houseId || '',
          listingId: matchedListing.id,
          refType: 'listing',
          refId: matchedListing.id,
          isSystem: true,
          createdAt: now,
        });
      }

      const syncProt = isListingSyncProtected(matchedListing);

      // Safe backfill of empty externalRef
      if (extRef && !cleanPlaceholder(matchedListing.externalRef)) {
        matchedListing.externalRef = extRef;
        changedMeta = true;
      }

      // 1) 開價比對
      const localAsk = Number(matchedListing.priceAsk || 0);
      if (incomingAsk > 0 && localAsk === 0) {
        matchedListing.priceAsk = incomingAsk;
        changedMeta = true;
      } else if (incomingAsk > 0 && Math.abs(localAsk - incomingAsk) >= 0.001) {
        rawFieldDiffs.push({
          key: 'priceAsk',
          label: '開價',
          localDisplay: `${localAsk} 萬`,
          incomingDisplay: `${incomingAsk} 萬`,
          localVal: localAsk,
          incomingVal: incomingAsk,
          resolution: '',
        });
      }

      // 2) 委託到期日比對
      const localEnd = cleanPlaceholder(matchedListing.contractEnd);
      if (incomingEnd && !localEnd) {
        matchedListing.contractEnd = incomingEnd;
        changedMeta = true;
      } else if (incomingEnd && localEnd && localEnd !== incomingEnd) {
        rawFieldDiffs.push({
          key: 'contractEnd',
          label: '委託到期日',
          localDisplay: localEnd,
          incomingDisplay: incomingEnd,
          localVal: localEnd,
          incomingVal: incomingEnd,
          resolution: '',
        });
      }

      // 3) 委託類型比對
      const localCType = cleanPlaceholder(matchedListing.contractType);
      if (incomingCType && !localCType) {
        matchedListing.contractType = incomingCType;
        changedMeta = true;
      } else if (incomingCType && localCType && localCType !== incomingCType) {
        rawFieldDiffs.push({
          key: 'contractType',
          label: '委託類型',
          localDisplay: localCType,
          incomingDisplay: incomingCType,
          localVal: localCType,
          incomingVal: incomingCType,
          resolution: '',
        });
      }

      // 4) 承辦／帶看備註比對（統一換行符避免 CRLF/LF 假差異）
      const localRule = normalizeMasterDiffSnapVal(matchedListing.viewingRule, 'viewingRule');
      if (incomingNote && !localRule) {
        matchedListing.viewingRule = incomingNote;
        changedMeta = true;
      } else if (incomingNote && localRule && localRule !== incomingNote) {
        const trimPreview = (s) => (s.length > 72 ? s.slice(0, 72) + '…' : s);
        rawFieldDiffs.push({
          key: 'viewingRule',
          label: '承辦／帶看備註',
          localDisplay: trimPreview(localRule),
          incomingDisplay: trimPreview(incomingNote),
          localVal: localRule,
          incomingVal: incomingNote,
          resolution: '',
        });
      }

      // 5) House non-private hardware & community comparison + per-listing independent marketing title
      if (matchedHouse) {
        const hasSharedConflict = (fk) => sharedHouseConflictMap.has(`${matchedHouse.id}::${fk}`);
        const isMultiListingHouse = multiListingHouseIds.has(matchedHouse.id)
          || db.listings.filter((x) => x.houseId === matchedHouse.id).length >= 2;

        // v2.0.0：每筆銷售單獨立維護 listing.title（同屋多件時各留各自的行銷案名，絕不互相覆蓋共享 house.title）
        const localListingTitle = cleanPlaceholder(matchedListing.title);
        const localHouseTitle = cleanPlaceholder(matchedHouse.title);
        if (title) {
          if (isMultiListingHouse) {
            if (!localHouseTitle) {
              matchedHouse.title = title;
              changedMeta = true;
            }
            if (!localListingTitle) {
              matchedListing.title = title;
              changedMeta = true;
            } else if (localListingTitle !== title) {
              rawFieldDiffs.push({
                key: 'title',
                label: '案名',
                localDisplay: localListingTitle,
                incomingDisplay: title,
                localVal: localListingTitle,
                incomingVal: title,
                resolution: '',
              });
            }
          } else {
            const effectiveLocalTitle = localListingTitle || localHouseTitle;
            if (!effectiveLocalTitle) {
              matchedHouse.title = title;
              matchedListing.title = title;
              changedMeta = true;
            } else if (effectiveLocalTitle !== title) {
              rawFieldDiffs.push({
                key: 'title',
                label: '案名',
                localDisplay: effectiveLocalTitle,
                incomingDisplay: title,
                localVal: effectiveLocalTitle,
                incomingVal: title,
                resolution: '',
              });
            } else if (!localListingTitle) {
              matchedListing.title = title;
            }
          }
        }

        const localPing = Number(matchedHouse.pingTotal || 0);
        const incPing = Number(raw.pingTotal || 0);
        if (incPing > 0 && localPing === 0) {
          matchedHouse.pingTotal = incPing;
          changedMeta = true;
        } else if (incPing > 0 && localPing > 0 && Math.abs(localPing - incPing) >= 0.01 && !hasSharedConflict('pingTotal')) {
          rawFieldDiffs.push({
            key: 'pingTotal',
            label: '權狀總坪',
            localDisplay: `${localPing} 坪`,
            incomingDisplay: `${incPing} 坪`,
            localVal: localPing,
            incomingVal: incPing,
            resolution: '',
          });
        }

        if (matchedHouse.parkingType === '無' && pType !== '無' && !hasSharedConflict('parkingType')) {
          matchedHouse.parkingType = pType;
          changedMeta = true;
        } else if (pType && matchedHouse.parkingType && matchedHouse.parkingType !== pType && !hasSharedConflict('parkingType')) {
          rawFieldDiffs.push({
            key: 'parkingType',
            label: '車位',
            localDisplay: matchedHouse.parkingType,
            incomingDisplay: pType,
            localVal: matchedHouse.parkingType,
            incomingVal: pType,
            resolution: '',
          });
        }

        if (!matchedHouse.communityId && commName && !hasSharedConflict('community')) {
          const cid = resolveCommunityForHouse(commName, city || matchedHouse.city, district || matchedHouse.district, addressRaw || matchedHouse.addressRaw, matchedHouse.id);
          if (cid) {
            matchedHouse.communityId = cid;
            changedMeta = true;
          }
        } else if (matchedHouse.communityId && commName && !hasSharedConflict('community')) {
          const boundComm = getComm(matchedHouse.communityId);
          if (!boundComm || !isCommunityNameMatch(boundComm, commName)) {
            rawFieldDiffs.push({
              key: 'community',
              label: '所屬社區',
              localDisplay: boundComm ? boundComm.title : '（無效社區）',
              incomingDisplay: commName,
              localVal: boundComm ? boundComm.title : '',
              incomingVal: commName,
              resolution: '',
            });
          }
        }

        if (!matchedHouse.builtDate && builtDate) { matchedHouse.builtDate = builtDate; changedMeta = true; }
        if (!matchedHouse.zoning && zoning) { matchedHouse.zoning = zoning; changedMeta = true; }
        if (!matchedHouse.parkingNote && pNote) { matchedHouse.parkingNote = pNote; changedMeta = true; }
        if (toNullableNumber(matchedHouse.rooms) === null && parsedRooms !== null) { matchedHouse.rooms = parsedRooms; changedMeta = true; }
        if (toNullableNumber(matchedHouse.floor) === null && parsedFloor.floor !== null) { matchedHouse.floor = parsedFloor.floor; changedMeta = true; }
        if (toNullableNumber(matchedHouse.floorTotal) === null && parsedFloor.floorTotal !== null) { matchedHouse.floorTotal = parsedFloor.floorTotal; changedMeta = true; }
        if (changedMeta) matchedHouse.updatedAt = now;
      }

      // 過濾使用者先前已「保留目前」且本地／總表值皆未變動的欄位（force 覆蓋模式則無視保留紀錄）
      const fieldDiffs = forceOverwriteProtected
        ? rawFieldDiffs
        : rawFieldDiffs.filter((fObj) => {
            if (shouldSkipKeptMasterDiff(matchedListing.id, fObj)) {
              stats.keptDiffSkipped++;
              stats.keptDiffList.push({
                listingId: matchedListing.id,
                houseId: matchedHouse?.id || '',
                title: getListingDisplayTitle(matchedListing, matchedHouse) || title,
                externalRef: matchedListing.externalRef || extRef,
                sheetName: sheetName || matchedListing.syncSheet || '',
                key: fObj.key,
                label: fObj.label,
                localDisplay: fObj.localDisplay,
                incomingDisplay: fObj.incomingDisplay,
                localVal: fObj.localVal,
                incomingVal: fObj.incomingVal,
                resolution: '',
              });
              return false;
            }
            return true;
          });

      if (fieldDiffs.length > 0) {
        const diffEntry = {
          listingId: matchedListing.id,
          houseId: matchedHouse?.id || '',
          title: getListingDisplayTitle(matchedListing, matchedHouse) || title,
          externalRef: matchedListing.externalRef || extRef,
          source: matchedListing.source,
          sheetName: sheetName || matchedListing.syncSheet || '',
          isProtected: syncProt.protected,
          protectReasons: syncProt.reasons,
          fields: fieldDiffs,
          resolution: '',
        };
        if (forceOverwriteProtected) {
          // Explicit force mode: apply all diffs immediately
          diffEntry.fields.forEach((fObj) => {
            if (fObj.key === 'priceAsk') {
              stats.priceUpdated++;
              stats.priceChangesList.push({ title: diffEntry.title, oldPrice: fObj.localVal, newPrice: fObj.incomingVal });
              changedPrice = true;
            } else {
              changedMeta = true;
            }
            applyMasterDiffField(diffEntry, fObj);
          });
        } else {
          // Default v1.1.0 safe mode: DO NOT silently overwrite; surface for user confirmation
          stats.diffList.push(diffEntry);
          stats.diffCount++;
          if (syncProt.protected) {
            stats.protectedSkipped++;
            stats.protectedSkippedList.push({
              title: diffEntry.title,
              externalRef: diffEntry.externalRef,
              reasons: syncProt.reasons,
              fields: fieldDiffs.map((f) => f.label),
            });
          }
        }
      }

      if (changedMeta) matchedListing.updatedAt = now;
      if (!changedPrice && changedMeta) stats.metaUpdated++;
      else if (!changedPrice && !changedMeta && fieldDiffs.length === 0) stats.skipped++;
      return;
    }

    // Step 2A: Brand New Listing (create House or reuse matchedHouse)
    let houseId = '';
    if (matchedHouse) {
      houseId = matchedHouse.id;
      let houseTouched = false;
      if (!matchedHouse.communityId) {
        const cid = resolveCommunityForHouse(commName, city || matchedHouse.city, district || matchedHouse.district, addressRaw || matchedHouse.addressRaw, matchedHouse.id);
        if (cid) {
          matchedHouse.communityId = cid;
          houseTouched = true;
        }
      }
      if (toNullableNumber(matchedHouse.rooms) === null && parsedRooms !== null) { matchedHouse.rooms = parsedRooms; houseTouched = true; }
      if (toNullableNumber(matchedHouse.floor) === null && parsedFloor.floor !== null) { matchedHouse.floor = parsedFloor.floor; houseTouched = true; }
      if (toNullableNumber(matchedHouse.floorTotal) === null && parsedFloor.floorTotal !== null) { matchedHouse.floorTotal = parsedFloor.floorTotal; houseTouched = true; }
      if (houseTouched) matchedHouse.updatedAt = now;
      stats.reusedHouses++;
    } else {
      const linkedCommId = resolveCommunityForHouse(commName, city, district, addressRaw, '');
      houseId = genId('H');
      db.houses.unshift({
        id: houseId,
        buildingRegNo: regNo,
        landRegNo: '',
        city,
        district,
        addressRaw,
        addressKey,
        communityId: linkedCommId,
        title,
        buildingType: bType,
        rooms: parsedRooms,
        floor: parsedFloor.floor,
        floorTotal: parsedFloor.floorTotal,
        hasElevator: '',
        pingMain: Number(raw.pingMain) || 0,
        pingSub: 0,
        pingTotal: Number(raw.pingTotal) || 0,
        pingLand: 0,
        parkingType: pType,
        parkingNote: pNote,
        builtDate,
        zoning,
        owners: [],
        relatedContacts: [],
        ownerMailAddress: '',
        acquiredNote: '',
        transcriptDate: '',
        archiveRef: '',
        createdAt: now,
        updatedAt: now,
        archivedAt: null,
      });
      stats.newHouses++;
    }

    const effectiveSrc = isPersonalItem ? '個人' : src;
    if (isPersonalItem) stats.personalDetected++;
    const lId = genId('L');
    matchedListingIds.add(lId);
    db.listings.unshift({
      id: lId,
      houseId,
      title,
      source: effectiveSrc,
      sourceRefId: '',
      sourceDevCaseId: '',
      syncSheet: sheetName || inferListingMasterSheet({ viewingRule: incomingNote, externalRef: extRef }, { city, district }),
      contractType: incomingCType,
      contractStart: today,
      contractEnd: incomingEnd || addDays(today, 90),
      priceAskOriginal: incomingAsk,
      priceAsk: incomingAsk,
      priceBottom: 0,
      priceBottomSource: '尚未確認',
      priceBottomConfidence: '待查證',
      priceLocked: false,
      status: '銷售中',
      viewingRule: incomingNote,
      internalNote: '',
      externalRef: extRef,
      closedDate: '',
      closedPrice: 0,
      closedNote: '',
      createdAt: now,
      updatedAt: now,
      archivedAt: null,
    });
    db.activityLogs.push({
      id: genId('AL'),
      date: today,
      type: '狀態異動',
      direction: '內部紀錄',
      note: `📥 總表自動同步新增（${sheetName || '總表'}・${effectiveSrc}案${isPersonalItem ? '・偵測佳麒自動歸類個人' : ''}・${raw.isRental && raw.priceRaw ? `租金 ${raw.priceRaw}` : `開價 ${incomingAsk} 萬`}${extRef ? `・${extRef}` : ''}）`,
      contactIds: [],
      houseId,
      listingId: lId,
      refType: 'listing',
      refId: lId,
      isSystem: true,
      createdAt: now,
    });
    if (!stats.firstListingId) stats.firstListingId = lId;
    stats.added++;
  });

  // Step 3: Detect possibly delisted non-personal listings ONLY within actually synced sheets (NEVER auto-delete!)
  stats.syncedSheets = [...syncedSheetSet];
  if (syncedSheetSet.size > 0 && src !== '個人') {
    (db.listings || []).forEach((l) => {
      if (matchedListingIds.has(l.id)) return;
      if (!['銷售中', '收斡議價中'].includes(l.status)) return;
      if (l.source === '個人') return;
      if (l.source !== src) return;

      const h = getHouse(l.houseId);
      const listingSheet = inferListingMasterSheet(l, h);
      if (!syncedSheetSet.has(listingSheet)) return;

      // Double-check against incoming externalRef / regNo / normalized address
      const lCode = normCode(l.externalRef);
      if (lCode && incomingExtRefs.has(lCode)) return;
      if (!lCode && h) {
        const hReg = isValidRegNo(h.buildingRegNo) ? cleanPlaceholder(h.buildingRegNo) : '';
        if (hReg && incomingRegNos.has(hReg)) return;
        if (h.addressKey && incomingAddrKeys.has(h.addressKey)) return;
      }

      stats.missingListings.push({
        listingId: l.id,
        title: getHouseDisplayTitle(h) || l.houseId,
        region: `${h?.city || ''}${h?.district || ''}` || listingSheet,
        sheetName: listingSheet,
        externalRef: l.externalRef || '',
        priceAsk: Number(l.priceAsk) || 0,
        status: l.status,
        handledAs: '',
      });
    });
  }

  return stats;
}

function openMasterExcelSyncModal() {
  const configured = isCloudConfigured();
  let selectedSheets = new Set(Array.isArray(cloudCfg.masterSheets) && cloudCfg.masterSheets.length ? cloudCfg.masterSheets : ['中山區']);
  let selectedSource = ['公司', '配案'].includes(cloudCfg.masterSource) ? cloudCfg.masterSource : '公司';
  let fileRefVal = cloudCfg.masterFileRef || '';
  let forceOverwriteProtected = false;
  let isRunning = false;
  let lastResult = null;
  let lastError = '';
  let correctionMsg = '';
  let showKeptDetails = false;
  let showSharedDetails = false;

  function renderSyncModal() {
    // v1.1.4：重繪總表同步彈窗前先保存外層與差異／下架清單捲軸位置，避免點選「保留目前／套用總表」後跳回頂部
    const prevModalBox = document.getElementById('modal-box');
    const savedModalScroll = prevModalBox ? prevModalBox.scrollTop : 0;
    const prevDiffScrollEl = document.getElementById('ms-diff-scroll');
    const savedDiffScroll = prevDiffScrollEl ? prevDiffScrollEl.scrollTop : 0;
    const prevMissScrollEl = document.getElementById('ms-miss-scroll');
    const savedMissScroll = prevMissScrollEl ? prevMissScrollEl.scrollTop : 0;
    const prevKeptScrollEl = document.getElementById('ms-kept-scroll');
    const savedKeptScroll = prevKeptScrollEl ? prevKeptScrollEl.scrollTop : 0;
    const prevSharedScrollEl = document.getElementById('ms-shared-scroll');
    const savedSharedScroll = prevSharedScrollEl ? prevSharedScrollEl.scrollTop : 0;

    const pendingPersonalCount = (db.listings || []).filter((l) => l.source !== '個人' && isPersonalAgentMatch(l.viewingRule)).length;
    const diffList = lastResult?.stats?.diffList || [];
    const unhandledDiffCount = diffList.filter((d) => !d.resolution).length;
    const keptList = lastResult?.stats?.keptDiffList || [];
    const sharedList = lastResult?.stats?.sharedHouseConflicts || [];
    const unmatchedSharedCount = sharedList.filter((c) => !c.localMatchesCandidate).length;
    const missingList = lastResult?.stats?.missingListings || [];
    const unhandledMissingCount = missingList.filter((m) => !m.handledAs).length;

    openModal(`
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="font-bold text-base">📥 Google 共用網盤總表自動同步</h3>
          <button id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)]">✕</button>
        </div>

        ${!configured ? `
          <div class="p-3.5 rounded-xl tint-warning border border-warning-soft text-xs space-y-2">
            <div class="font-bold">⚠ 尚未設定 Google Apps Script 雲端連線</div>
            <div>請先在「☁ 雲端／備份」完成 GAS 網址與密鑰設定，並於 Apps Script 左側「服務 +」新增 <b>Drive API</b> 後重新部署。</div>
            <button type="button" id="ms-go-cloud" class="px-3 py-1.5 rounded-lg text-xs font-bold btn-primary">前往「☁ 雲端／備份」設定 →</button>
          </div>
        ` : `
          <div class="p-3 rounded-xl bg-[var(--primary-light)]/50 border border-primary-soft text-xs space-y-1 leading-relaxed">
            <div class="font-bold text-[var(--primary)]">🛡 差異對照不靜默覆蓋＋智慧社區雙重校對＋下架偵測</div>
            <div class="text-[var(--muted-foreground)]">
              ・承辦含 <b>佳麒／林佳麒</b> 自動歸為<b>個人案</b>，既有個人案永不被覆寫回公司案。<br/>
              ・逐欄比對本地資料與總表最新值：發現不一致時<b>不靜默覆蓋</b>，改標示「<b>有差異</b>」並列出「目前值 vs. 總表值」，由你選擇套用或保留。<br/>
              ・自動以「社區同名＋地址相似度 ≥70%」關聯所屬社區；空白欄位會安全自動補齊。<br/>
              ・絕不自動刪除舊案，也絕不覆蓋底價／內部備註／屋主／互動與斡旋紀錄。
            </div>
          </div>

          <!-- One-click existing personal listing correction -->
          <div class="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs">
            <span class="text-[var(--muted-foreground)]">
              既有庫存校正（承辦含佳麒／林佳麒 → 個人案）${pendingPersonalCount > 0 ? `：<b class="text-[var(--primary)]">待校正 ${pendingPersonalCount} 筆</b>` : '：皆已正確'}
            </span>
            <button type="button" id="ms-fix-personal" class="px-2.5 py-1 rounded-lg text-xs font-bold tint-success border border-primary-soft">✨ 校正既有個人案</button>
          </div>
          ${correctionMsg ? `<div class="p-2.5 rounded-xl tint-success border border-primary-soft text-xs font-semibold">${esc(correctionMsg)}</div>` : ''}

          <!-- Sheet selector -->
          <div class="space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-1.5">
              <span class="text-xs font-bold">選擇要同步的工作表（已選 ${selectedSheets.size} / ${MASTER_EXCEL_SHEETS.length}）</span>
              <div class="flex gap-1.5">
                <button type="button" id="ms-sel-zs" class="px-2 py-0.5 rounded-lg text-xs font-semibold tint-primary">僅中山區</button>
                <button type="button" id="ms-sel-all" class="px-2 py-0.5 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]">全選 9 區</button>
                <button type="button" id="ms-sel-none" class="px-2 py-0.5 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--card)]">清除</button>
              </div>
            </div>
            <div class="grid grid-cols-3 gap-1.5">
              ${MASTER_EXCEL_SHEETS.map((sh) => {
                const checked = selectedSheets.has(sh);
                return `
                  <label class="flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer select-none ${checked ? 'border-[var(--primary)] bg-[var(--primary-light)] text-[var(--primary)]' : 'border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)]'}">
                    <input type="checkbox" data-ms-sheet="${esc(sh)}" class="w-auto accent-[var(--primary)]" ${checked ? 'checked' : ''} />
                    <span class="truncate">${esc(sh)}</span>
                  </label>
                `;
              }).join('')}
            </div>
          </div>

          <!-- Source + optional file ref -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label class="text-xs space-y-1 block">
              <span class="font-semibold">非個人案預設來源</span>
              <select id="ms-source">
                <option value="公司" ${selectedSource === '公司' ? 'selected' : ''}>公司案（同事接的）</option>
                <option value="配案" ${selectedSource === '配案' ? 'selected' : ''}>配案（友店／他牌）</option>
              </select>
            </label>
            <label class="text-xs space-y-1 block">
              <span class="font-semibold">總表檔案 ID 或連結（選填・留空自動搜尋）</span>
              <input id="ms-fileref" type="text" placeholder="留空自動找「安居聯盟 庫存強打總表.xlsx」" value="${esc(fileRefVal)}" />
            </label>
          </div>

          <label class="flex items-center gap-2 text-xs text-[var(--muted-foreground)] cursor-pointer select-none px-1">
            <input id="ms-force-overwrite" type="checkbox" class="accent-[var(--warning)]" ${forceOverwriteProtected ? 'checked' : ''} />
            <span>強制直接以總表覆蓋全部差異欄位（預設不勾選，改為「顯示有差異」由你逐筆確認）</span>
          </label>

          ${cloudCfg.lastMasterSyncAt ? `<div class="text-xs text-[var(--muted-foreground)]">上次同步時間：<b>${esc(cloudCfg.lastMasterSyncAt)}</b></div>` : ''}

          ${lastError ? `
            <div class="p-3 rounded-xl tint-error border border-error-soft text-xs space-y-1 leading-relaxed">
              <div class="font-bold">同步失敗</div>
              <div>${esc(lastError)}</div>
            </div>
          ` : ''}

          ${lastResult ? `
            <div class="p-3.5 rounded-2xl border border-primary-soft bg-[var(--background)] space-y-3 text-xs">
              <div class="flex items-center justify-between gap-2">
                <span class="font-bold text-[var(--primary)] truncate">✓ 總表同步完成（${esc(lastResult.fileName)}）</span>
                <span class="text-[var(--muted-foreground)] shrink-0">共讀取 ${lastResult.totalCount} 筆</span>
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-center">
                <div class="p-2 rounded-xl bg-[var(--card)] border border-[var(--border)]">
                  <div class="text-[11px] text-[var(--muted-foreground)]">本次新增</div>
                  <div class="text-base font-extrabold text-[var(--primary)]">${lastResult.stats.added}</div>
                </div>
                <div class="p-2 rounded-xl bg-[var(--card)] border ${unhandledDiffCount > 0 ? 'border-warning-soft tint-warning' : 'border-[var(--border)]'}">
                  <div class="text-[11px] text-[var(--muted-foreground)]">有差異待確認</div>
                  <div class="text-base font-extrabold text-[var(--warning)]">${diffList.length}</div>
                </div>
                <div class="p-2 rounded-xl bg-[var(--card)] border border-[var(--border)]">
                  <div class="text-[11px] text-[var(--muted-foreground)]">補齊空白欄</div>
                  <div class="text-base font-extrabold text-[var(--foreground)]">${lastResult.stats.metaUpdated}</div>
                </div>
                <div class="p-2 rounded-xl bg-[var(--card)] border border-[var(--border)]">
                  <div class="text-[11px] text-[var(--muted-foreground)]">無異動略過</div>
                  <div class="text-base font-extrabold text-[var(--muted-foreground)]">${lastResult.stats.skipped}</div>
                </div>
              </div>
              <div class="flex flex-wrap gap-1.5 text-[11px] text-[var(--muted-foreground)]">
                ${Object.entries(lastResult.sheetStats || {}).map(([k, v]) => `<span class="px-2 py-0.5 rounded-full bg-[var(--card)] border border-[var(--border)]">${esc(k)}：<b>${v}</b> 筆</span>`).join('')}
                ${keptList.length > 0 ? `<button type="button" id="ms-toggle-kept" class="px-2 py-0.5 rounded-full tint-muted font-semibold hover:border hover:border-[var(--primary)]">✓ 已保留略過：<b>${keptList.length}</b> 欄 ${showKeptDetails ? '收合▴' : '檢視▾'}</button>` : ''}
                ${sharedList.length > 0 ? `<button type="button" id="ms-toggle-shared" class="px-2 py-0.5 rounded-full ${unmatchedSharedCount > 0 ? 'tint-warning border border-warning-soft' : 'tint-primary'} font-semibold">⇄ 同屋多件並存：<b>${sharedList.length}</b> 項 ${showSharedDetails ? '收合▴' : '檢視▾'}</button>` : ''}
                ${lastResult.stats.personalDetected > 0 ? `<span class="px-2 py-0.5 rounded-full tint-success font-bold">✨ 辨識個人案（佳麒）：${lastResult.stats.personalDetected} 筆</span>` : ''}
                ${(lastResult.stats.communitiesCreated > 0 || lastResult.stats.housesLinkedCommunity > 0) ? `<span class="px-2 py-0.5 rounded-full tint-primary font-bold">🏢 關聯社區：${lastResult.stats.housesLinkedCommunity} 筆（新建 ${lastResult.stats.communitiesCreated} 個${lastResult.stats.communitiesMatchedByAddress > 0 ? `・地址相似 ${lastResult.stats.communitiesMatchedByAddress} 筆` : ''}）</span>` : ''}
                ${Object.keys(getMasterSyncKeepMap()).length > 0 ? `<button type="button" id="ms-reset-kept" class="px-2 py-0.5 rounded-full bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--primary)] hover:text-[var(--primary)]">↺ 重設保留紀錄 (${Object.keys(getMasterSyncKeepMap()).length})</button>` : ''}
              </div>

              ${showKeptDetails && keptList.length > 0 ? `
                <div class="p-3 rounded-xl border border-[var(--border)] bg-[var(--card)] space-y-2">
                  <div class="flex flex-wrap items-center justify-between gap-1.5">
                    <div class="font-bold text-[var(--foreground)]">✓ 已保留略過的欄位（${keptList.length} 欄）</div>
                    <button type="button" id="ms-kept-close" class="text-[11px] text-[var(--muted-foreground)] hover:text-[var(--primary)]">收合</button>
                  </div>
                  <div class="text-[11px] text-[var(--muted-foreground)]">以下項目先前曾點選「保留目前」，因本地與總表值皆未變動故自動略過；可隨時改套用總表或恢復待確認：</div>
                  <div id="ms-kept-scroll" class="max-h-56 overflow-y-auto space-y-1.5 pr-0.5">
                    ${keptList.map((kItem, kIdx) => `
                      <div class="p-2 rounded-lg bg-[var(--background)] border border-[var(--card-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[11px]">
                        <div class="min-w-0 space-y-0.5">
                          <div class="font-bold text-[var(--foreground)] truncate">${esc(kItem.title)} ${kItem.externalRef ? `<span class="font-normal text-[var(--muted-foreground)]">（${esc(kItem.externalRef)}）</span>` : ''}・${esc(kItem.label)}</div>
                          <div class="flex flex-wrap items-center gap-x-2">
                            <span class="text-[var(--muted-foreground)]">目前：<b class="text-[var(--foreground)]">${esc(kItem.localDisplay)}</b></span>
                            <span class="text-[var(--muted-foreground)]">vs.</span>
                            <span class="text-[var(--primary)]">總表：<b>${esc(kItem.incomingDisplay)}</b></span>
                          </div>
                        </div>
                        <div class="flex items-center gap-1 shrink-0">
                          ${kItem.resolution ? `
                            <span class="px-2 py-0.5 rounded-full font-bold ${kItem.resolution === 'excel' ? 'tint-success' : 'tint-primary'}">${kItem.resolution === 'excel' ? '✓ 已改套用總表' : '↩ 已恢復待確認'}</span>
                          ` : `
                            <button type="button" data-ms-kept-idx="${kIdx}" data-ms-kept-act="excel" class="px-2 py-1 rounded-lg font-bold btn-primary">改套用總表</button>
                            <button type="button" data-ms-kept-idx="${kIdx}" data-ms-kept-act="undo" class="px-2 py-1 rounded-lg font-semibold bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)]">恢復待確認</button>
                          `}
                        </div>
                      </div>
                    `).join('')}
                  </div>
                </div>
              ` : ''}

              ${showSharedDetails && sharedList.length > 0 ? `
                <div class="p-3 rounded-xl border ${unmatchedSharedCount > 0 ? 'border-warning-soft' : 'border-primary-soft'} bg-[var(--card)] space-y-2">
                  <div class="flex flex-wrap items-center justify-between gap-1.5">
                    <div class="font-bold ${unmatchedSharedCount > 0 ? 'text-[var(--warning)]' : 'text-[var(--primary)]'}">⇄ 同屋多件欄位並存（已防互相覆蓋：${sharedList.length} 項）</div>
                    <button type="button" id="ms-shared-close" class="text-[11px] text-[var(--muted-foreground)] hover:text-[var(--primary)]">收合</button>
                  </div>
                  <div class="text-[11px] text-[var(--muted-foreground)]">同一門牌房屋在總表中有多筆不同案編且欄位寫法不同，系統已防止「全部套用」時互相覆蓋迴圈；可於下方自由指定要顯示在主檔的值：</div>
                  <div id="ms-shared-scroll" class="max-h-64 overflow-y-auto space-y-2 pr-0.5">
                    ${sharedList.map((sc, sIdx) => `
                      <div class="p-2.5 rounded-xl bg-[var(--background)] border ${sc.localMatchesCandidate ? 'border-[var(--border)]' : 'border-warning-soft'} space-y-1.5 text-[11px]">
                        <div class="flex flex-wrap items-center justify-between gap-1">
                          <div class="font-bold text-[var(--foreground)]">${esc(sc.addressLabel)}・${esc(sc.label)}</div>
                          <span class="px-1.5 py-0.5 rounded-full font-bold ${sc.localMatchesCandidate ? 'tint-success' : 'tint-warning'}">${sc.localMatchesCandidate ? '已採用其中一筆' : '目前值與總表皆不同'}</span>
                        </div>
                        <div class="text-[var(--muted-foreground)]">目前主檔：<b class="text-[var(--foreground)]">${esc(sc.localDisplay)}</b></div>
                        <div class="space-y-1">
                          ${(sc.candidates || []).map((cand, cIdx) => {
                            const isCurrent = Boolean(sc.localNorm && sc.localNorm === cand.normKey);
                            return `
                              <div class="p-1.5 rounded-lg bg-[var(--card)] border ${isCurrent ? 'border-[var(--primary)]' : 'border-[var(--card-border)]'} flex flex-wrap items-center justify-between gap-1.5">
                                <div class="min-w-0">
                                  <span class="font-bold text-[var(--foreground)]">${esc(cand.display)}</span>
                                  ${cand.externalRefs?.length ? `<span class="text-[var(--muted-foreground)]">（${esc(cand.externalRefs.join('、'))}）</span>` : ''}
                                </div>
                                ${isCurrent
                                  ? `<span class="px-2 py-0.5 rounded-full font-bold tint-primary shrink-0">✓ 目前採用</span>`
                                  : `<button type="button" data-ms-shared-idx="${sIdx}" data-ms-shared-cand="${cIdx}" class="px-2 py-0.5 rounded-lg font-bold btn-primary shrink-0">採用此值</button>`
                                }
                              </div>
                            `;
                          }).join('')}
                        </div>
                      </div>
                    `).join('')}
                  </div>
                </div>
              ` : ''}

              ${diffList.length > 0 ? `
                <div class="p-3 rounded-xl border border-warning-soft bg-[var(--card)] space-y-2.5">
                  <div class="flex flex-wrap items-center justify-between gap-1.5">
                    <div class="font-bold text-[var(--warning)]">⚖ 顯示有差異：${diffList.length} 筆物件欄位不一致（未確認 ${unhandledDiffCount} 筆）</div>
                    ${unhandledDiffCount > 0 ? `
                      <div class="flex flex-wrap gap-1">
                        <button type="button" id="ms-diff-apply-all" class="px-2 py-0.5 rounded-lg text-[11px] font-bold btn-primary">全部套用總表</button>
                        <button type="button" id="ms-diff-keep-all" class="px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-[var(--background)] border border-[var(--border)] text-[var(--foreground)]">全部保留目前</button>
                      </div>
                    ` : ''}
                  </div>
                  <div class="text-[11px] text-[var(--muted-foreground)]">系統未靜默覆蓋任何手改內容；請比對「目前值 vs. 總表值」後選擇套用總表或保留目前：</div>
                  <div id="ms-diff-scroll" class="max-h-72 overflow-y-auto space-y-2 pr-0.5">
                    ${diffList.map((dItem, dIdx) => `
                      <div class="p-2.5 rounded-xl bg-[var(--background)] border ${dItem.resolution ? 'border-[var(--border)] opacity-70' : 'border-warning-soft'} space-y-2">
                        <div class="flex flex-wrap items-center justify-between gap-1.5">
                          <div class="min-w-0">
                            <div class="flex flex-wrap items-center gap-1">
                              <span class="px-1.5 py-0.5 rounded-full text-[11px] font-bold tint-warning">有差異</span>
                              <span class="font-bold text-[var(--foreground)] truncate">${esc(dItem.title)}</span>
                              ${dItem.externalRef ? `<span class="text-[11px] text-[var(--muted-foreground)]">（${esc(dItem.externalRef)}）</span>` : ''}
                              ${dItem.isProtected ? `<span class="px-1.5 py-0.5 rounded-full text-[11px] font-bold tint-success">🔒 ${esc(dItem.protectReasons.join('／'))}</span>` : ''}
                            </div>
                          </div>
                          ${dItem.resolution ? `
                            <span class="px-2 py-0.5 rounded-full text-[11px] font-bold tint-primary shrink-0">✓ ${dItem.resolution === 'excel' ? '已套用總表' : dItem.resolution === 'local' ? '已保留目前' : '已逐欄處理'}</span>
                          ` : `
                            <div class="flex gap-1 shrink-0">
                              <button type="button" data-ms-diff-item="${dIdx}" data-ms-diff-act="excel" class="px-2 py-0.5 rounded-lg text-[11px] font-bold tint-primary border border-primary-soft">整筆套用</button>
                              <button type="button" data-ms-diff-item="${dIdx}" data-ms-diff-act="local" class="px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]">整筆保留</button>
                            </div>
                          `}
                        </div>
                        <div class="space-y-1.5">
                          ${(dItem.fields || []).map((fObj, fIdx) => `
                            <div class="p-2 rounded-lg bg-[var(--card)] border border-[var(--card-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                              <div class="min-w-0 space-y-0.5 text-[11px]">
                                <div class="font-bold text-[var(--foreground)]">${esc(fObj.label)}</div>
                                <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                  <span class="text-[var(--muted-foreground)]">目前：<b class="text-[var(--foreground)]">${esc(fObj.localDisplay)}</b></span>
                                  <span class="text-[var(--muted-foreground)]">vs.</span>
                                  <span class="text-[var(--primary)]">總表：<b>${esc(fObj.incomingDisplay)}</b></span>
                                </div>
                              </div>
                              <div class="flex items-center gap-1 shrink-0">
                                ${fObj.resolution ? `
                                  <span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${fObj.resolution === 'excel' ? 'tint-success' : 'tint-muted'}">${fObj.resolution === 'excel' ? '✓ 已套用總表' : '✓ 保留目前'}</span>
                                ` : `
                                  <button type="button" data-ms-df-item="${dIdx}" data-ms-df-field="${fIdx}" data-ms-df-act="excel" class="px-2 py-1 rounded-lg text-[11px] font-bold btn-primary">套用總表</button>
                                  <button type="button" data-ms-df-item="${dIdx}" data-ms-df-field="${fIdx}" data-ms-df-act="local" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)]">保留目前</button>
                                `}
                              </div>
                            </div>
                          `).join('')}
                        </div>
                      </div>
                    `).join('')}
                  </div>
                </div>
              ` : ''}

              ${lastResult.stats.priceChangesList.length ? `
                <div class="p-2 rounded-xl tint-warning border border-warning-soft space-y-0.5">
                  <div class="font-bold">已套用調價明細（已寫入調價紀錄）：</div>
                  ${lastResult.stats.priceChangesList.slice(0, 8).map((pc) => `<div>・${esc(pc.title)}：${pc.oldPrice} 萬 → <b>${pc.newPrice} 萬</b></div>`).join('')}
                </div>
              ` : ''}

              ${missingList.length > 0 ? `
                <div class="p-3 rounded-xl tint-warning border border-warning-soft space-y-2.5">
                  <div class="flex flex-wrap items-center justify-between gap-1.5">
                    <div class="font-bold text-[var(--warning)]">⚠ 偵測到 ${missingList.length} 筆舊案已從本次總表消失（未處理 ${unhandledMissingCount} 筆）</div>
                    ${unhandledMissingCount > 0 ? `
                      <div class="flex flex-wrap gap-1">
                        <button type="button" id="ms-batch-expire" class="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-[var(--error)] text-white">全部改「委託到期／撤案」</button>
                        <button type="button" id="ms-batch-ignore" class="px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)]">全部忽略保留</button>
                      </div>
                    ` : ''}
                  </div>
                  <div class="text-[11px] text-[var(--muted-foreground)]">僅比對本次有同步之工作表（${esc(lastResult.stats.syncedSheets.join('、'))}）內的在售非個人案；系統絕不自動刪除，請人工點選狀態：</div>
                  <div id="ms-miss-scroll" class="max-h-56 overflow-y-auto space-y-2 pr-0.5">
                    ${missingList.map((m, idx) => `
                      <div class="p-2.5 rounded-xl bg-[var(--card)] border border-[var(--border)] space-y-1.5 ${m.handledAs ? 'opacity-65' : ''}">
                        <div class="flex items-start justify-between gap-2">
                          <div class="min-w-0">
                            <div class="font-bold text-[var(--foreground)] truncate">${esc(m.title)}</div>
                            <div class="text-[11px] text-[var(--muted-foreground)] flex flex-wrap gap-x-2">
                              <span>📍 ${esc(m.region)}</span>
                              ${m.externalRef ? `<span>案編：${esc(m.externalRef)}</span>` : ''}
                              <span>開價：${m.priceAsk} 萬</span>
                              <span>目前：${esc(m.status)}</span>
                            </div>
                          </div>
                          ${m.handledAs ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold tint-primary shrink-0">✓ ${esc(m.handledAs)}</span>` : ''}
                        </div>
                        ${!m.handledAs ? `
                          <div class="flex flex-wrap gap-1 pt-1 border-t border-[var(--card-border)]">
                            <button type="button" data-ms-miss-idx="${idx}" data-ms-miss-act="委託到期／撤案" class="px-2 py-1 rounded-lg text-[11px] font-bold tint-error border border-error-soft">委託到期／撤案</button>
                            <button type="button" data-ms-miss-idx="${idx}" data-ms-miss-act="已成交" class="px-2 py-1 rounded-lg text-[11px] font-bold tint-success border border-primary-soft">已成交</button>
                            <button type="button" data-ms-miss-idx="${idx}" data-ms-miss-act="暫停銷售" class="px-2 py-1 rounded-lg text-[11px] font-semibold tint-muted border border-[var(--border)]">暫停銷售</button>
                            <button type="button" data-ms-miss-idx="${idx}" data-ms-miss-act="忽略保留" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)] ml-auto">忽略保留</button>
                          </div>
                        ` : ''}
                      </div>
                    `).join('')}
                  </div>
                </div>
              ` : ''}

              <div class="text-[11px] text-[var(--primary)] font-semibold">✓ 已完整保留原有底價、內部備註、屋主、開發備註、互動與斡旋紀錄；並已觸發自動存檔與雲端同步。</div>
              <button type="button" id="ms-go-listings" class="w-full py-2 rounded-xl text-xs font-bold btn-accent">前往庫存房源查看 →</button>
            </div>
          ` : ''}

          <button type="button" id="ms-run" ${isRunning || selectedSheets.size === 0 ? 'disabled' : ''} class="w-full py-2.5 rounded-xl text-sm font-bold btn-primary disabled:opacity-45">
            ${isRunning ? '⏳ 正在透過 Google Drive API 轉換並讀取總表（約需 5~15 秒）...' : `📥 立即同步所選 ${selectedSheets.size} 個工作表`}
          </button>
        `}

        <div class="pt-2 border-t border-[var(--card-border)]">
          <button type="button" id="btn-data-calibration" class="w-full py-2.5 rounded-xl text-xs font-bold tint-success border border-primary-soft hover:bg-[var(--accent)] hover:text-white">
            🛠 資料校正${pendingPersonalCount > 0 ? `（待校正 ${pendingPersonalCount} 筆）` : ''}
          </button>
        </div>
      </div>
    `);

    // 還原外層彈窗與差異／下架／已略過／同屋多件清單捲軸位置，避免點選後跳回頂部
    const restoreSyncScroll = () => {
      const mb = document.getElementById('modal-box');
      if (mb && savedModalScroll > 0) mb.scrollTop = savedModalScroll;
      const ds = document.getElementById('ms-diff-scroll');
      if (ds && savedDiffScroll > 0) ds.scrollTop = savedDiffScroll;
      const ms = document.getElementById('ms-miss-scroll');
      if (ms && savedMissScroll > 0) ms.scrollTop = savedMissScroll;
      const ks = document.getElementById('ms-kept-scroll');
      if (ks && savedKeptScroll > 0) ks.scrollTop = savedKeptScroll;
      const ss = document.getElementById('ms-shared-scroll');
      if (ss && savedSharedScroll > 0) ss.scrollTop = savedSharedScroll;
    };
    restoreSyncScroll();
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(restoreSyncScroll);

    document.getElementById('m-close').onclick = closeModal;
    const goCloud = document.getElementById('ms-go-cloud');
    if (goCloud) goCloud.onclick = openDataModal;
    const calBtn = document.getElementById('btn-data-calibration');
    if (calBtn) calBtn.onclick = openDataCalibrationModal;
    const goListings = document.getElementById('ms-go-listings');
    if (goListings) goListings.onclick = () => {
      ui.tab = 'sales'; ui.salesSub = 'listing'; ui.mobileDetailOpen = false;
      closeModal(); render();
    };

    const fixPersBtn = document.getElementById('ms-fix-personal');
    if (fixPersBtn) fixPersBtn.onclick = () => {
      const r = correctExistingPersonalListings();
      if (r.count > 0) {
        correctionMsg = `✓ 已成功將 ${r.count} 筆承辦含佳麒／林佳麒的案件校正為「個人」案，並已寫入紀錄與觸發存檔上雲。`;
        persist(`✨ 已校正 ${r.count} 筆既有個人案（佳麒）`);
        render();
      } else {
        correctionMsg = '目前無需校正（系統內含佳麒／林佳麒的案件皆已歸類為個人案）。';
      }
      renderSyncModal();
    };

    document.querySelectorAll('[data-ms-sheet]').forEach((chk) => {
      chk.onchange = () => {
        const name = chk.dataset.msSheet;
        if (chk.checked) selectedSheets.add(name);
        else selectedSheets.delete(name);
        renderSyncModal();
      };
    });
    const selZs = document.getElementById('ms-sel-zs');
    if (selZs) selZs.onclick = () => { selectedSheets = new Set(['中山區']); renderSyncModal(); };
    const selAll = document.getElementById('ms-sel-all');
    if (selAll) selAll.onclick = () => { selectedSheets = new Set(MASTER_EXCEL_SHEETS); renderSyncModal(); };
    const selNone = document.getElementById('ms-sel-none');
    if (selNone) selNone.onclick = () => { selectedSheets = new Set(); renderSyncModal(); };

    const srcEl = document.getElementById('ms-source');
    if (srcEl) srcEl.onchange = () => { selectedSource = srcEl.value; };
    const refEl = document.getElementById('ms-fileref');
    if (refEl) refEl.oninput = () => { fileRefVal = refEl.value.trim(); };
    const forceEl = document.getElementById('ms-force-overwrite');
    if (forceEl) forceEl.onchange = () => { forceOverwriteProtected = forceEl.checked; };

    const toggleKeptBtn = document.getElementById('ms-toggle-kept');
    if (toggleKeptBtn) toggleKeptBtn.onclick = () => { showKeptDetails = !showKeptDetails; renderSyncModal(); };
    const keptCloseBtn = document.getElementById('ms-kept-close');
    if (keptCloseBtn) keptCloseBtn.onclick = () => { showKeptDetails = false; renderSyncModal(); };
    const toggleSharedBtn = document.getElementById('ms-toggle-shared');
    if (toggleSharedBtn) toggleSharedBtn.onclick = () => { showSharedDetails = !showSharedDetails; renderSyncModal(); };
    const sharedCloseBtn = document.getElementById('ms-shared-close');
    if (sharedCloseBtn) sharedCloseBtn.onclick = () => { showSharedDetails = false; renderSyncModal(); };

    const resetKeptBtn = document.getElementById('ms-reset-kept');
    if (resetKeptBtn) resetKeptBtn.onclick = () => {
      const cnt = Object.keys(getMasterSyncKeepMap()).length;
      if (cnt === 0) return;
      db.meta.masterSyncKeepDecisions = {};
      persist(`已清除 ${cnt} 筆總表「保留目前」紀錄，下次同步將重新比對`);
      renderSyncModal();
    };

    // Kept-local skipped items actions (apply Excel now or restore back to pending diff list)
    document.querySelectorAll('[data-ms-kept-idx]').forEach((btn) => {
      btn.onclick = () => {
        const kIdx = Number(btn.dataset.msKeptIdx);
        const act = btn.dataset.msKeptAct;
        const kItem = lastResult?.stats?.keptDiffList?.[kIdx];
        if (!kItem || kItem.resolution) return;
        clearMasterDiffKeep(kItem.listingId, kItem.key);
        if (act === 'excel') {
          const fObj = {
            key: kItem.key,
            label: kItem.label,
            localDisplay: kItem.localDisplay,
            incomingDisplay: kItem.incomingDisplay,
            localVal: kItem.localVal,
            incomingVal: kItem.incomingVal,
            resolution: '',
          };
          const diffStub = {
            listingId: kItem.listingId,
            houseId: kItem.houseId,
            title: kItem.title,
            externalRef: kItem.externalRef,
            sheetName: kItem.sheetName,
            fields: [fObj],
            resolution: '',
          };
          if (applyMasterDiffField(diffStub, fObj)) {
            kItem.resolution = 'excel';
            persist(`✓ 已改套用「${kItem.title}」的總表${kItem.label}`);
            render();
          }
        } else {
          kItem.resolution = 'undo';
          const list = lastResult?.stats?.diffList;
          if (Array.isArray(list)) {
            let target = list.find((d) => d.listingId === kItem.listingId);
            const fObj = {
              key: kItem.key,
              label: kItem.label,
              localDisplay: kItem.localDisplay,
              incomingDisplay: kItem.incomingDisplay,
              localVal: kItem.localVal,
              incomingVal: kItem.incomingVal,
              resolution: '',
            };
            if (!target) {
              const lObj = getListing(kItem.listingId);
              const syncProt = lObj ? isListingSyncProtected(lObj) : { protected: false, reasons: [] };
              target = {
                listingId: kItem.listingId,
                houseId: kItem.houseId,
                title: kItem.title,
                externalRef: kItem.externalRef,
                source: lObj?.source || '',
                sheetName: kItem.sheetName,
                isProtected: syncProt.protected,
                protectReasons: syncProt.reasons,
                fields: [],
                resolution: '',
              };
              list.push(target);
              lastResult.stats.diffCount = list.length;
            } else if (target.resolution) {
              target.resolution = '';
            }
            if (!target.fields.some((f) => f.key === kItem.key)) target.fields.push(fObj);
          }
          persist(`↩ 已將「${kItem.title}」的${kItem.label}恢復至待確認清單`);
        }
        renderSyncModal();
      };
    });

    // Shared-House multi-listing conflict candidate selection (prevents ping-pong overwrites)
    document.querySelectorAll('[data-ms-shared-idx]').forEach((btn) => {
      btn.onclick = () => {
        const sIdx = Number(btn.dataset.msSharedIdx);
        const cIdx = Number(btn.dataset.msSharedCand);
        const sc = lastResult?.stats?.sharedHouseConflicts?.[sIdx];
        const cand = sc?.candidates?.[cIdx];
        if (!sc || !cand) return;
        const fObj = {
          key: sc.fieldKey,
          label: sc.label,
          localDisplay: sc.localDisplay,
          incomingDisplay: cand.display,
          localVal: sc.localVal,
          incomingVal: cand.val,
          resolution: '',
        };
        const diffStub = {
          listingId: cand.listingIds?.[0] || '',
          houseId: sc.houseId,
          title: sc.houseTitle || sc.addressLabel,
          externalRef: cand.externalRefs?.join('、') || '',
          sheetName: cand.sheetNames?.[0] || '',
          fields: [fObj],
          resolution: '',
        };
        if (applyMasterDiffField(diffStub, fObj)) {
          sc.localVal = cand.val;
          sc.localDisplay = cand.display;
          sc.localNorm = cand.normKey;
          sc.localMatchesCandidate = true;
          if (sc.fieldKey === 'title') sc.houseTitle = cand.display;
          persist(`✓ 已將「${sc.addressLabel}」的${sc.label}設為「${cand.display}」（不會與同屋另一筆互相覆蓋）`);
          render();
          renderSyncModal();
        }
      };
    });

    // Per-field diff actions
    document.querySelectorAll('[data-ms-df-item]').forEach((btn) => {
      btn.onclick = () => {
        const dIdx = Number(btn.dataset.msDfItem);
        const fIdx = Number(btn.dataset.msDfField);
        const act = btn.dataset.msDfAct;
        const dItem = lastResult?.stats?.diffList?.[dIdx];
        const fObj = dItem?.fields?.[fIdx];
        if (!dItem || !fObj || fObj.resolution) return;
        if (act === 'excel') {
          if (applyMasterDiffField(dItem, fObj)) {
            persist(`✓ 已套用「${dItem.title}」的總表${fObj.label}`);
            render();
          }
        } else {
          fObj.resolution = 'local';
          recordMasterDiffKeep(dItem, fObj);
          if (dItem.fields.every((f) => f.resolution)) {
            dItem.resolution = dItem.fields.every((f) => f.resolution === 'local') ? 'local' : 'partial';
          }
          persist(`✓ 已保留「${dItem.title}」的目前${fObj.label}（總表未變動前不再跳出）`);
        }
        renderSyncModal();
      };
    });

    // Per-listing diff actions
    document.querySelectorAll('[data-ms-diff-item]').forEach((btn) => {
      btn.onclick = () => {
        const dIdx = Number(btn.dataset.msDiffItem);
        const act = btn.dataset.msDiffAct;
        const dItem = lastResult?.stats?.diffList?.[dIdx];
        if (!dItem || dItem.resolution) return;
        let applied = 0;
        let kept = 0;
        (dItem.fields || []).forEach((fObj) => {
          if (fObj.resolution) return;
          if (act === 'excel') {
            if (applyMasterDiffField(dItem, fObj)) applied++;
          } else {
            fObj.resolution = 'local';
            if (recordMasterDiffKeep(dItem, fObj)) kept++;
          }
        });
        dItem.resolution = act === 'excel' ? 'excel' : 'local';
        if (applied > 0) {
          persist(`✓ 已套用「${dItem.title}」共 ${applied} 項總表更新`);
          render();
        } else if (kept > 0) {
          persist(`✓ 已保留「${dItem.title}」共 ${kept} 項目前值（總表未變動前不再跳出）`);
        }
        renderSyncModal();
      };
    });

    // Batch diff actions
    const diffApplyAll = document.getElementById('ms-diff-apply-all');
    if (diffApplyAll) diffApplyAll.onclick = () => {
      let appliedFields = 0;
      let appliedListings = 0;
      (lastResult?.stats?.diffList || []).forEach((dItem) => {
        if (dItem.resolution) return;
        let hit = false;
        (dItem.fields || []).forEach((fObj) => {
          if (!fObj.resolution && applyMasterDiffField(dItem, fObj)) {
            appliedFields++;
            hit = true;
          }
        });
        if (hit) {
          dItem.resolution = 'excel';
          appliedListings++;
        }
      });
      if (appliedFields > 0) {
        persist(`✓ 已批次套用 ${appliedListings} 筆物件（共 ${appliedFields} 欄位）之總表更新`);
        render();
      }
      renderSyncModal();
    };
    const diffKeepAll = document.getElementById('ms-diff-keep-all');
    if (diffKeepAll) diffKeepAll.onclick = () => {
      let keptFields = 0;
      let keptListings = 0;
      (lastResult?.stats?.diffList || []).forEach((dItem) => {
        let hit = false;
        (dItem.fields || []).forEach((fObj) => {
          if (!fObj.resolution) {
            fObj.resolution = 'local';
            if (recordMasterDiffKeep(dItem, fObj)) keptFields++;
            hit = true;
          }
        });
        if (!dItem.resolution && hit) {
          dItem.resolution = 'local';
          keptListings++;
        }
      });
      if (keptFields > 0) {
        persist(`✓ 已批次保留 ${keptListings} 筆物件（共 ${keptFields} 欄位）目前值（總表未變動前不再跳出）`);
      }
      renderSyncModal();
    };

    // Delisted item single actions
    document.querySelectorAll('[data-ms-miss-idx]').forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.msMissIdx);
        const act = btn.dataset.msMissAct;
        const item = lastResult?.stats?.missingListings?.[idx];
        if (!item || item.handledAs) return;
        if (act === '忽略保留') {
          item.handledAs = '已忽略保留';
          renderSyncModal();
          return;
        }
        if (applyDelistedListingStatus(item.listingId, act)) {
          item.handledAs = `已改為「${act}」`;
          item.status = act;
          persist(`已將「${item.title}」標記為「${act}」`);
          render();
          renderSyncModal();
        }
      };
    });

    // Delisted batch actions
    const batchExpire = document.getElementById('ms-batch-expire');
    if (batchExpire) batchExpire.onclick = () => {
      let cnt = 0;
      (lastResult?.stats?.missingListings || []).forEach((item) => {
        if (item.handledAs) return;
        if (applyDelistedListingStatus(item.listingId, '委託到期／撤案')) {
          item.handledAs = '已改為「委託到期／撤案」';
          item.status = '委託到期／撤案';
          cnt++;
        }
      });
      if (cnt > 0) {
        persist(`已批次將 ${cnt} 筆下架舊案標記為「委託到期／撤案」`);
        render();
      }
      renderSyncModal();
    };
    const batchIgnore = document.getElementById('ms-batch-ignore');
    if (batchIgnore) batchIgnore.onclick = () => {
      (lastResult?.stats?.missingListings || []).forEach((item) => {
        if (!item.handledAs) item.handledAs = '已忽略保留';
      });
      renderSyncModal();
    };

    const runBtn = document.getElementById('ms-run');
    if (runBtn) runBtn.onclick = async () => {
      if (isRunning || selectedSheets.size === 0) return;
      isRunning = true;
      lastError = '';
      lastResult = null;
      cloudCfg.masterSheets = [...selectedSheets];
      cloudCfg.masterSource = selectedSource;
      cloudCfg.masterFileRef = fileRefVal;
      saveCloudCfg();
      renderSyncModal();

      try {
        const res = await cloudRequest({
          action: 'syncFromMasterExcel',
          sheets: [...selectedSheets],
          fileRef: fileRefVal,
        });
        if (!res.ok) {
          throw new Error(res.error || '後端讀取總表失敗（請確認已升級 GAS 並啟用 Drive API）');
        }
        const missingSet = new Set(Array.isArray(res.missingSheets) ? res.missingSheets : []);
        const actuallySyncedSheets = Object.keys(res.sheetStats || {}).filter((sh) => !missingSet.has(sh));
        const stats = mergeMasterExcelItems(res.items || [], {
          source: selectedSource,
          syncedSheets: actuallySyncedSheets.length ? actuallySyncedSheets : [...selectedSheets],
          forceOverwriteProtected,
        });
        cloudCfg.lastMasterSyncAt = `${todayStr()} ${formatNowTimeShort()}`;
        saveCloudCfg();
        lastResult = {
          fileName: res.fileName || '安居聯盟 庫存強打總表.xlsx',
          sheetStats: res.sheetStats || {},
          totalCount: res.totalCount || (res.items || []).length,
          stats,
        };
        if (stats.firstListingId && !ui.selectedListingId) ui.selectedListingId = stats.firstListingId;
        showKeptDetails = false;
        showSharedDetails = (stats.sharedHouseConflicts || []).some((c) => !c.localMatchesCandidate);
        const diffMsg = stats.diffList.length ? `・⚖ 有差異 ${stats.diffList.length} 筆待確認` : '';
        const sharedMsg = (stats.sharedHouseConflicts || []).length ? `・⇄ 同屋多件並存 ${stats.sharedHouseConflicts.length} 項` : '';
        const missMsg = stats.missingListings.length ? `・⚠ 疑似下架 ${stats.missingListings.length} 筆` : '';
        persist(`📥 總表同步完成：新增 ${stats.added}、補齊 ${stats.metaUpdated}、無異動 ${stats.skipped}${diffMsg}${sharedMsg}${missMsg}`);
        render();
      } catch (err) {
        lastError = err?.message || '同步過程發生錯誤，請確認網路與 GAS 設定。';
      } finally {
        isRunning = false;
        renderSyncModal();
      }
    };
  }

  renderSyncModal();
}


// =========================================================================
// 11B. Work Report Presentation Share Links & Read-Only Presentation Mode
// =========================================================================
function sanitizeShareText(str) {
  return String(str || '')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[Email已隱藏]')
    .replace(/09\d{2}[-\s]?\d{3}[-\s]?\d{3}/g, '[電話已隱藏]')
    .replace(/0\d{1,2}[-\s]?\d{3,4}[-\s]?\d{4}/g, '[電話已隱藏]')
    .replace(/(?:LINE\s*ID|line\s*id|Line)\s*[:：]?\s*[A-Za-z0-9._-]+/g, '[LINE已隱藏]')
    .replace(/(?:底價|內部參考底價|屋主底價)[^，。\n；;]*/g, '[內部資訊已隱藏]')
    .trim();
}

function buildSanitizedReportSnapshot(r, customTitle, shareOpts) {
  const opts = shareOpts || {};
  const includeTimeline = opts.includeTimeline !== false;
  const includeTitles = opts.includeTitles !== false;
  // v1.1.7：預設不公開自由輸入備註內容，避免姓名、門牌或內部紀錄外洩
  const includeDetails = Boolean(opts.includeDetails);
  const timeline = includeTimeline
    ? (r.timeline || []).slice(0, 50).map((t) => ({
        date: t.date,
        pillar: t.pillar || 'relation',
        badge: t.badge,
        title: includeTitles ? sanitizeShareText(t.title) : `[${t.badge || '作業'}紀錄]`,
        detail: includeDetails ? sanitizeShareText(t.detail) : '',
      }))
    : [];
  return {
    title: String(customTitle || `個人工作複盤簡報（${r.startDate} ～ ${r.endDate}）`).trim().slice(0, 80),
    ownerLabel: db.meta?.owner || 'C.C.LIN',
    storeLabel: db.meta?.store || '',
    startDate: r.startDate,
    endDate: r.endDate,
    generatedAt: nowIso(),
    privacy: {
      includeTimeline,
      includeTitles,
      includeDetails,
    },
    totalLogs: r.totalLogs,
    totalActions: Number(r.totalActions) || timeline.length,
    pillarCounts: r.pillarCounts ? {
      dev: Number(r.pillarCounts.dev) || 0,
      inventory: Number(r.pillarCounts.inventory) || 0,
      buyer: Number(r.pillarCounts.buyer) || 0,
      relation: Number(r.pillarCounts.relation) || 0,
    } : null,
    callsAndLine: r.callsAndLine,
    visits: r.visits,
    viewings: r.viewings,
    ownerReports: r.ownerReports,
    lettersSent: r.lettersSent,
    lettersReplied: r.lettersReplied,
    letterReplyRate: r.letterReplyRate,
    offersCount: r.offersCount,
    priceChangesCount: r.priceChangesCount,
    closedCount: r.closedCount,
    closedWithPriceCount: Number(r.closedWithPriceCount) || 0,
    missingClosedPriceCount: Number(r.missingClosedPriceCount) || 0,
    closedVolume: r.closedVolume,
    remindersCompletedCount: r.remindersCompletedCount,
    remindersOpenInRangeCount: r.remindersOpenInRangeCount,
    reminderCompletionRate: r.reminderCompletionRate,
    newListingsPersonal: r.newListingsPersonal,
    newListings: r.newListingsPersonal,
    newDevCases: r.newDevCases,
    promotedDevs: r.promotedDevs,
    newDemands: r.newDemands,
    newContacts: r.newContacts,
    newHouses: r.newHouses,
    byType: (r.byType || []).map((b) => ({ type: String(b.type || ''), count: Number(b.count) || 0 })),
    timeline,
  };
}

function loadLocalShares() {
  try {
    const raw = localStorage.getItem(LOCAL_SHARE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalShares(list) {
  try {
    localStorage.setItem(LOCAL_SHARE_KEY, JSON.stringify((list || []).slice(0, 50)));
  } catch {}
}

function createLocalShareRecord({ title, expiresAt, singleUse, report }) {
  const shares = loadLocalShares();
  const rec = {
    id: genId('SH'),
    mode: 'local',
    title: String(title || '工作情況簡報').trim().slice(0, 80),
    enabled: true,
    createdAt: nowIso(),
    expiresAt: String(expiresAt || '').trim(),
    singleUse: Boolean(singleUse),
    maxViews: singleUse ? 1 : 0,
    viewCount: 0,
    lastViewedAt: '',
    period: report ? `${report.startDate} ～ ${report.endDate}` : '',
    report,
  };
  shares.unshift(rec);
  saveLocalShares(shares);
  return rec;
}

function evaluateLocalShare(shareId, consume) {
  const shares = loadLocalShares();
  const s = shares.find((x) => x && x.id === shareId);
  if (!s) return { ok: false, reason: 'not_found', error: '找不到此簡報分享連結，可能已被刪除或僅存於其他裝置。' };
  if (s.enabled === false) return { ok: false, reason: 'disabled', error: '此簡報分享連結已手動停用。' };
  if (s.expiresAt) {
    const expMs = new Date(s.expiresAt).getTime();
    if (!Number.isNaN(expMs) && Date.now() > expMs) {
      return { ok: false, reason: 'expired', error: '此簡報分享連結已超過有效期限。' };
    }
  }
  const maxViews = Number(s.maxViews) || (s.singleUse ? 1 : 0);
  const curViews = Number(s.viewCount) || 0;
  if (maxViews > 0 && curViews >= maxViews) {
    return { ok: false, reason: 'consumed', error: '此簡報為單次閱覽連結，次數已用完。' };
  }
  if (s.singleUse && !consume) {
    return {
      ok: true,
      requiresConfirm: true,
      meta: {
        id: s.id,
        title: s.title || '工作情況簡報',
        createdAt: s.createdAt || '',
        expiresAt: s.expiresAt || '',
        singleUse: true,
        maxViews,
        viewCount: curViews,
      },
    };
  }
  s.viewCount = curViews + 1;
  s.lastViewedAt = nowIso();
  saveLocalShares(shares);
  return {
    ok: true,
    requiresConfirm: false,
    share: {
      id: s.id,
      title: s.title || '工作情況簡報',
      createdAt: s.createdAt || '',
      expiresAt: s.expiresAt || '',
      singleUse: Boolean(s.singleUse),
      maxViews,
      viewCount: s.viewCount,
      report: s.report || null,
    },
  };
}

function buildShareUrl(shareId, mode, gasUrl) {
  const base = `${window.location.origin === 'null' ? window.location.href.split('#')[0].split('?')[0] : `${window.location.origin}${window.location.pathname}`}`;
  if (mode === 'cloud' && gasUrl) {
    return `${base}?share=${encodeURIComponent(shareId)}&gas=${encodeURIComponent(gasUrl)}`;
  }
  return `${base}#share=${encodeURIComponent(shareId)}&mode=local`;
}

function getShareStatusInfo(s) {
  if (s.enabled === false) return { label: '已停用', cls: 'tint-muted' };
  if (s.expiresAt) {
    const ms = new Date(s.expiresAt).getTime();
    if (!Number.isNaN(ms) && Date.now() > ms) return { label: '已過期', cls: 'tint-error' };
  }
  const maxViews = Number(s.maxViews) || (s.singleUse ? 1 : 0);
  if (maxViews > 0 && (Number(s.viewCount) || 0) >= maxViews) return { label: '單次已用完', cls: 'tint-warning' };
  return { label: '啟用中', cls: 'tint-success' };
}

function formatLocalDateTimeInput(d) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function openReportShareModal(r, onBackToReport) {
  let titleVal = `工作情況簡報（${r.startDate} ～ ${r.endDate}）`;
  let expirePreset = '24h';
  let customExpire = formatLocalDateTimeInput(new Date(Date.now() + 24 * 60 * 60 * 1000));
  let singleUseVal = false;
  let includeTimeline = true;
  let includeTitles = true;
  let includeDetails = false; // 預設不公開自由輸入備註，採最小揭露原則
  let sharesList = [];
  let shareSourceMode = isCloudConfigured() ? 'cloud' : 'local';
  let loadingList = false;
  let creating = false;
  let statusBanner = '';
  let confirmDeleteId = '';

  async function refreshShares() {
    loadingList = true;
    renderShareModal();
    const localItems = loadLocalShares().map((x) => ({ ...x, mode: 'local' }));
    if (isCloudConfigured()) {
      try {
        const res = await cloudRequest({ action: 'listReportShares' });
        if (res && res.ok && Array.isArray(res.shares)) {
          shareSourceMode = 'cloud';
          const cloudItems = res.shares.map((x) => ({ ...x, mode: 'cloud' }));
          sharesList = [...cloudItems, ...localItems];
          statusBanner = '';
        } else {
          shareSourceMode = 'local';
          sharesList = localItems;
          statusBanner = '雲端腳本尚未升級至 v1.1.7，目前改以本機簡報連結模式運作（升級 Code.gs 後即可跨裝置開會投影）。';
        }
      } catch {
        shareSourceMode = 'local';
        sharesList = localItems;
        statusBanner = '無法連線雲端簡報服務，暫時以本機連結模式運作。';
      }
    } else {
      shareSourceMode = 'local';
      sharesList = localItems;
    }
    loadingList = false;
    renderShareModal();
  }

  function computeExpiresAtIso() {
    if (expirePreset === 'none') return '';
    const nowMs = Date.now();
    if (expirePreset === '1h') return new Date(nowMs + 1 * 60 * 60 * 1000).toISOString();
    if (expirePreset === '24h') return new Date(nowMs + 24 * 60 * 60 * 1000).toISOString();
    if (expirePreset === '3d') return new Date(nowMs + 3 * 24 * 60 * 60 * 1000).toISOString();
    if (expirePreset === '7d') return new Date(nowMs + 7 * 24 * 60 * 60 * 1000).toISOString();
    if (expirePreset === 'custom' && customExpire) {
      const dt = new Date(customExpire);
      if (!Number.isNaN(dt.getTime())) return dt.toISOString();
    }
    return '';
  }

  function buildPreSharePreviewHtml() {
    const snap = buildSanitizedReportSnapshot(r, titleVal, { includeTimeline, includeTitles, includeDetails });
    const tl = snap.timeline || [];
    const missNote = snap.missingClosedPriceCount > 0 ? `（另 ${snap.missingClosedPriceCount} 件待補價）` : '';
    return `
      <div class="space-y-1.5 text-[11px]">
        <div class="font-bold text-[var(--foreground)] truncate">標題：${esc(snap.title)}</div>
        <div class="flex flex-wrap gap-x-2.5 gap-y-0.5 text-[var(--muted-foreground)]">
          <span>互動 <b>${snap.totalLogs}</b> 筆</span>
          <span>帶看 <b>${snap.viewings}</b></span>
          <span>斡旋 <b>${snap.offersCount}</b></span>
          <span>成交 <b>${snap.closedCount}</b> 件 / <b>${snap.closedVolume}</b> 萬${esc(missNote)}</span>
        </div>
        ${!includeTimeline ? `
          <div class="text-[var(--primary)] font-semibold">✓ 已隱藏期間工作明細（僅公開統計數字與分布圖）。</div>
        ` : tl.length === 0 ? `
          <div class="text-[var(--muted-foreground)]">此期間無工作明細。</div>
        ` : `
          <div class="space-y-1 max-h-36 overflow-y-auto pr-0.5">
            ${tl.slice(0, 6).map((t) => `
              <div class="p-1.5 rounded-lg bg-[var(--card)] border border-[var(--card-border)] space-y-0.5">
                <div class="flex items-center justify-between gap-1.5">
                  <span class="font-semibold text-[var(--foreground)] truncate">${esc(t.title)}</span>
                  <span class="text-[10px] text-[var(--muted-foreground)] shrink-0">${esc(t.badge)} · ${esc(t.date)}</span>
                </div>
                ${t.detail ? `<div class="text-[var(--muted-foreground)] break-words">${esc(t.detail)}</div>` : ''}
              </div>
            `).join('')}
            ${tl.length > 6 ? `<div class="text-[var(--muted-foreground)] text-center">…其餘 ${tl.length - 6} 筆將依相同規則去敏顯示</div>` : ''}
          </div>
        `}
      </div>
    `;
  }

  function renderShareModal() {
    const expPill = (k, lbl) => `<button type="button" data-exp-preset="${k}" class="px-2.5 py-1 rounded-full text-xs font-semibold ${expirePreset === k ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]'}">${lbl}</button>`;

    openModal(`
      <div class="space-y-4">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            ${onBackToReport ? `<button type="button" id="sh-back" class="px-2 py-1 rounded-lg text-xs border border-[var(--border)] hover:bg-[var(--background)]">← 返回報表</button>` : ''}
            <h3 class="font-bold text-base">📽 簡報分享連結（開會投影・唯讀）</h3>
          </div>
          <button id="m-close" class="w-7 h-7 rounded-full hover:bg-[var(--background)]">✕</button>
        </div>

        <div class="p-3 rounded-2xl bg-[var(--primary-light)]/50 border border-primary-soft text-xs text-[var(--foreground)] space-y-1">
          <div class="font-bold text-[var(--primary)]">開會投影最小揭露保護</div>
          <div class="text-[var(--muted-foreground)]">預設隱藏自由輸入備註內容並自動去敏電話、Email、LINE 與底價；產生連結前請先確認下方預覽內容。</div>
        </div>

        ${statusBanner ? `<div class="p-2.5 rounded-xl tint-warning text-xs">${esc(statusBanner)}</div>` : ''}

        <div class="p-3.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-3">
          <div class="text-xs font-bold">建立新的簡報分享連結</div>
          <label class="block text-xs space-y-1">
            <span class="text-[var(--muted-foreground)]">簡報標題</span>
            <input id="sh-title" value="${esc(titleVal)}" placeholder="例如：本週中山區作業簡報" />
          </label>

          <div class="space-y-1.5">
            <div class="text-xs text-[var(--muted-foreground)]">有效期限</div>
            <div class="flex flex-wrap gap-1.5">
              ${expPill('1h', '1 小時')}
              ${expPill('24h', '24 小時')}
              ${expPill('3d', '3 天')}
              ${expPill('7d', '7 天')}
              ${expPill('custom', '自訂時間')}
              ${expPill('none', '不限期')}
            </div>
            ${expirePreset === 'custom' ? `<input id="sh-custom-exp" type="datetime-local" value="${esc(customExpire)}" class="mt-1.5" />` : ''}
          </div>

          <div class="p-2.5 rounded-xl bg-[var(--card)] border border-[var(--border)] space-y-1.5 text-xs">
            <div class="font-bold text-[var(--foreground)]">公開欄位控制（最小揭露）</div>
            <label class="flex items-center gap-2 cursor-pointer select-none">
              <input id="sh-inc-timeline" type="checkbox" class="w-auto accent-[var(--primary)]" ${includeTimeline ? 'checked' : ''} />
              <span>公開「期間重點工作明細」清單</span>
            </label>
            <label class="flex items-center gap-2 cursor-pointer select-none pl-4 ${includeTimeline ? '' : 'opacity-45'}">
              <input id="sh-inc-titles" type="checkbox" class="w-auto accent-[var(--primary)]" ${includeTitles ? 'checked' : ''} ${includeTimeline ? '' : 'disabled'} />
              <span>顯示明細對象／案名（取消勾選則改顯示類別）</span>
            </label>
            <label class="flex items-center gap-2 cursor-pointer select-none pl-4 ${includeTimeline ? '' : 'opacity-45'}">
              <input id="sh-inc-details" type="checkbox" class="w-auto accent-[var(--primary)]" ${includeDetails ? 'checked' : ''} ${includeTimeline ? '' : 'disabled'} />
              <span>包含自由輸入備註內容（<b>預設關閉</b>，防洩漏客戶姓名／門牌）</span>
            </label>
          </div>

          <div class="p-2.5 rounded-xl bg-[var(--card)] border border-primary-soft space-y-1.5">
            <div class="flex items-center justify-between text-xs">
              <span class="font-bold text-[var(--primary)]">👁 產生前內容預覽（最終對外可見）</span>
              <span class="text-[11px] text-[var(--muted-foreground)]">${includeDetails ? '⚠ 含自由備註' : '✓ 最小揭露'}</span>
            </div>
            <div id="sh-live-preview">${buildPreSharePreviewHtml()}</div>
          </div>

          <label class="flex items-start gap-2 text-xs cursor-pointer select-none">
            <input id="sh-single-use" type="checkbox" class="mt-0.5 accent-[var(--primary)]" ${singleUseVal ? 'checked' : ''} />
            <span><b>單次閱覽</b>：開啟連結並點擊確認後扣除唯一閱覽次數，防止連結被重複轉傳。</span>
          </label>

          <button type="button" id="sh-create-btn" class="w-full py-2.5 rounded-xl text-xs font-bold btn-primary" ${creating ? 'disabled' : ''}>
            ${creating ? '產生中...' : `🔗 確認預覽並產生連結（${shareSourceMode === 'cloud' ? '雲端跨裝置' : '本機瀏覽器'}）`}
          </button>
        </div>

        <div class="space-y-2">
          <div class="flex items-center justify-between text-xs">
            <span class="font-bold">已建立的分享連結（${sharesList.length}）</span>
            <span class="text-[var(--muted-foreground)]">可隨時手動開關或刪除</span>
          </div>
          ${loadingList ? `<div class="text-xs text-[var(--muted-foreground)] py-4 text-center">載入分享清單中...</div>` : sharesList.length === 0 ? `
            <div class="text-xs text-center text-[var(--muted-foreground)] py-4 border border-dashed border-[var(--border)] rounded-xl">尚未建立任何簡報分享連結。</div>
          ` : `<div class="max-h-64 overflow-y-auto space-y-2 pr-0.5">
            ${sharesList.map((s) => {
              const st = getShareStatusInfo(s);
              const url = buildShareUrl(s.id, s.mode, cloudCfg.url);
              const expLabel = s.expiresAt ? new Date(s.expiresAt).toLocaleString('zh-TW', { hour12: false }) : '不限期';
              const viewLabel = s.singleUse ? `單次閱覽（已用 ${s.viewCount || 0}/1）` : `已閱覽 ${s.viewCount || 0} 次`;
              return `
                <div class="p-3 rounded-xl bg-[var(--card)] border border-[var(--border)] space-y-2 text-xs">
                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                      <div class="font-bold truncate">${esc(s.title)}</div>
                      <div class="text-[11px] text-[var(--muted-foreground)] mt-0.5">${s.mode === 'cloud' ? '☁ 雲端' : '💻 本機'} · 到期：${esc(expLabel)} · ${esc(viewLabel)}</div>
                    </div>
                    <span class="px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${st.cls}">${st.label}</span>
                  </div>
                  <input type="text" readonly value="${esc(url)}" class="text-[11px] bg-[var(--background)] text-[var(--muted-foreground)]" onclick="this.select()" />
                  <div class="flex flex-wrap gap-1.5">
                    <button type="button" data-sh-copy="${esc(s.id)}" data-sh-mode="${esc(s.mode)}" class="px-2.5 py-1 rounded-lg font-semibold tint-primary">📋 複製連結</button>
                    <button type="button" data-sh-preview="${esc(s.id)}" data-sh-mode="${esc(s.mode)}" class="px-2.5 py-1 rounded-lg font-semibold border border-[var(--border)] hover:bg-[var(--background)]">📽 投影預覽</button>
                    <button type="button" data-sh-toggle="${esc(s.id)}" data-sh-mode="${esc(s.mode)}" data-sh-next="${s.enabled === false ? '1' : '0'}" class="px-2.5 py-1 rounded-lg font-semibold ${s.enabled === false ? 'tint-success' : 'tint-warning'}">${s.enabled === false ? '▶ 重新啟用' : '⏸ 停用連結'}</button>
                    <button type="button" data-sh-del="${esc(s.id)}" data-sh-mode="${esc(s.mode)}" class="px-2.5 py-1 rounded-lg font-semibold ${confirmDeleteId === s.id ? 'bg-[var(--error)] text-white' : 'text-[var(--error)] border border-[var(--error)]/40'}">${confirmDeleteId === s.id ? '確認刪除' : '刪除'}</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>`}
        </div>
      </div>
    `);

    document.getElementById('m-close').onclick = closeModal;
    const backBtn = document.getElementById('sh-back');
    if (backBtn && onBackToReport) backBtn.onclick = onBackToReport;
    document.getElementById('sh-title').oninput = (e) => {
      titleVal = e.target.value;
      const pv = document.getElementById('sh-live-preview');
      if (pv) pv.innerHTML = buildPreSharePreviewHtml();
    };
    document.getElementById('sh-inc-timeline').onchange = (e) => { includeTimeline = e.target.checked; renderShareModal(); };
    document.getElementById('sh-inc-titles').onchange = (e) => { includeTitles = e.target.checked; renderShareModal(); };
    document.getElementById('sh-inc-details').onchange = (e) => { includeDetails = e.target.checked; renderShareModal(); };
    document.getElementById('sh-single-use').onchange = (e) => { singleUseVal = e.target.checked; };
    const ce = document.getElementById('sh-custom-exp');
    if (ce) ce.onchange = (e) => { customExpire = e.target.value; };
    document.querySelectorAll('[data-exp-preset]').forEach((b) => {
      b.onclick = () => { expirePreset = b.dataset.expPreset; renderShareModal(); };
    });

    document.getElementById('sh-create-btn').onclick = async () => {
      if (creating) return;
      creating = true;
      renderShareModal();
      const snapshot = buildSanitizedReportSnapshot(r, titleVal, { includeTimeline, includeTitles, includeDetails });
      const expiresAt = computeExpiresAtIso();
      let createdRec = null;
      let createdMode = 'local';
      if (isCloudConfigured() && shareSourceMode === 'cloud') {
        try {
          const res = await cloudRequest({
            action: 'createReportShare',
            title: snapshot.title,
            expiresAt,
            singleUse: singleUseVal,
            report: snapshot,
          });
          if (res && res.ok && res.share) {
            createdRec = res.share;
            createdMode = 'cloud';
          }
        } catch {}
      }
      if (!createdRec) {
        createdRec = createLocalShareRecord({ title: snapshot.title, expiresAt, singleUse: singleUseVal, report: snapshot });
        createdMode = 'local';
      }
      creating = false;
      const shareUrl = buildShareUrl(createdRec.id, createdMode, cloudCfg.url);
      navigator.clipboard?.writeText(shareUrl).catch(() => {});
      showToast('已產生並複製簡報分享連結');
      await refreshShares();
    };

    document.querySelectorAll('[data-sh-copy]').forEach((b) => {
      b.onclick = () => {
        const url = buildShareUrl(b.dataset.shCopy, b.dataset.shMode, cloudCfg.url);
        navigator.clipboard?.writeText(url).catch(() => {});
        showToast('已複製簡報分享連結');
      };
    });

    document.querySelectorAll('[data-sh-preview]').forEach((b) => {
      b.onclick = () => {
        closeModal();
        openPresentationMode({
          shareId: b.dataset.shPreview,
          mode: b.dataset.shMode,
          gasUrl: b.dataset.shMode === 'cloud' ? cloudCfg.url : '',
          allowExit: true,
        });
      };
    });

    document.querySelectorAll('[data-sh-toggle]').forEach((b) => {
      b.onclick = async () => {
        const sid = b.dataset.shToggle;
        const mode = b.dataset.shMode;
        const nextEnabled = b.dataset.shNext === '1';
        if (mode === 'cloud') {
          try {
            await cloudRequest({ action: 'toggleReportShare', shareId: sid, enabled: nextEnabled });
          } catch (err) {
            showToast(`切換失敗：${err?.message || err}`);
            return;
          }
        } else {
          const list = loadLocalShares();
          const item = list.find((x) => x.id === sid);
          if (item) { item.enabled = nextEnabled; saveLocalShares(list); }
        }
        showToast(nextEnabled ? '已重新啟用分享連結' : '已停用此分享連結');
        await refreshShares();
      };
    });

    document.querySelectorAll('[data-sh-del]').forEach((b) => {
      b.onclick = async () => {
        const sid = b.dataset.shDel;
        const mode = b.dataset.shMode;
        if (confirmDeleteId !== sid) {
          confirmDeleteId = sid;
          renderShareModal();
          return;
        }
        confirmDeleteId = '';
        if (mode === 'cloud') {
          try {
            await cloudRequest({ action: 'deleteReportShare', shareId: sid });
          } catch (err) {
            showToast(`刪除失敗：${err?.message || err}`);
            return;
          }
        } else {
          saveLocalShares(loadLocalShares().filter((x) => x.id !== sid));
        }
        showToast('已刪除簡報分享連結');
        await refreshShares();
      };
    });
  }

  refreshShares();
}

// =========================================================================
// 12. 外勤隨手拍（cclin-field-scout）單向拉取＋回標串接（v2.0.0）
// 規則：僅存純文字摘要與 Google Drive 連結；絕不寫入 Base64 至 CRM JSON
// =========================================================================
const SCOUT_STATUS_FILTERS = ['待轉入', '可開發', '待查證', '待補拍', '已轉CRM', '全部'];
const SCOUT_TYPE_FILTERS = ['全部', '屋主自售', '同業看板', '招租', '整合公告', '現場觀察'];

function toScoutLineArray(val) {
  if (Array.isArray(val)) {
    return val.map((x) => {
      if (x && typeof x === 'object') {
        const text = String(x.content || x.text || x.label || x.title || x.value || x.summary || x.statement || x.claim || '').trim();
        if (!text) return '';
        const pids = Array.isArray(x.photoIds)
          ? x.photoIds.map((p) => String(p || '').trim()).filter(Boolean)
          : [];
        if (pids.length > 0 && !pids.every((p) => text.includes(p))) {
          return `${text} [${pids.join(', ')}]`;
        }
        return text;
      }
      return String(x || '').trim();
    }).filter(Boolean);
  }
  const s = String(val || '').trim();
  if (!s) return [];
  return s.split(/[\n；;]+/).map((x) => x.replace(/^[•\-*\d.、\s]+/, '').trim()).filter(Boolean);
}

function normalizeScoutSourceType(rawType) {
  const t = String(rawType || '').trim();
  if (!t) return '現場觀察';
  if (/屋主|自售/.test(t)) return '屋主自售';
  if (/同業|仲介|看板|紅布條/.test(t)) return '同業看板';
  if (/租|招租|店租/.test(t)) return '招租';
  if (/整合|都更|危老|公告|管委會|建商/.test(t)) return '整合公告';
  if (/現場|觀察|街道|門牌|外觀/.test(t)) return '現場觀察';
  return t;
}

function normalizeScoutStatus(rawStatus, crmRefId = '') {
  const s = String(rawStatus || '').trim();
  const sl = s.toLowerCase();
  if (crmRefId || sl === 'imported_to_crm' || sl === 'imported' || s === '已轉CRM' || s === '已轉入') return '已轉CRM';
  if (sl === 'skipped' || sl === 'archived' || sl === 'ignored' || s === '略過' || s === '已略過') return '略過';
  if (sl === 'actionable' || sl === 'ready' || sl === 'develop' || s === '可開發') return '可開發';
  if (sl === 'verify' || sl === 'needs_verify' || sl === 'pending_verify' || s === '待查證') return '待查證';
  if (sl === 'retake' || sl === 'needs_photo' || sl === 'incomplete' || s === '待補拍') return '待補拍';
  return s || '待查證';
}

function sanitizeScoutRemoteUrl(u) {
  const s = String(u || '').trim();
  if (!s) return '';
  if (/^data:/i.test(s)) return ''; // 嚴格阻擋 Base64 寫入或暫存
  if (/^https?:\/\//i.test(s)) return s;
  return '';
}

function sanitizeScoutPhotoThumb(u) {
  const s = String(u || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  // microThumb 僅允許小於 60,000 字元的顯示縮圖（約 45KB 圖片），且絕不寫入 db
  if (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(s) && s.length < 60000) return s;
  return '';
}

function normalizeScoutMission(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id || raw.missionId || '').trim();
  const missionId = String(raw.missionId || raw.id || '').trim();
  if (!id && !missionId) return null;

  const fa = (raw.fieldAnalysis && typeof raw.fieldAnalysis === 'object') ? raw.fieldAnalysis : null;
  const faFacts = fa ? toScoutLineArray(fa.facts) : [];
  const faLeads = fa ? toScoutLineArray(fa.leads) : [];
  const faToVerify = fa ? toScoutLineArray(fa.toVerify) : [];
  const facts = faFacts.length ? faFacts : toScoutLineArray(raw.sceneSignals);
  const leads = faLeads.length ? faLeads : toScoutLineArray(raw.agentAngle);
  const toVerify = faToVerify.length ? faToVerify : toScoutLineArray(raw.nextCheck || raw.missingItems);
  const discovery = String(fa?.discovery || '').trim();
  const suggestedActions = fa ? toScoutLineArray(fa.suggestedActions) : [];
  const analysisStatus = String(fa?.analysisStatus || '').trim();
  const analyzedAt = String(fa?.analyzedAt || '').trim();
  const usedLegacyAnalysis = !fa && (facts.length > 0 || leads.length > 0 || toVerify.length > 0);

  const phones = [];
  const pushPhone = (p) => {
    const s = String(p || '').trim();
    if (s && !phones.includes(s)) phones.push(s);
  };
  if (Array.isArray(raw.phones)) raw.phones.forEach(pushPhone);
  pushPhone(raw.phone);
  pushPhone(raw.contactPhone);

  const rawDate = String(raw.date || raw.capturedAt || raw.createdAt || raw.updatedAt || '').trim();
  const dateShort = rawDate.slice(0, 10).replace(/\//g, '-');
  const rawType = raw.sourceType || raw.type || raw.category || '';
  const type = normalizeScoutSourceType(rawType);
  const crmRefId = String(raw.crmRefId || raw.importedRefId || '').trim();
  const status = normalizeScoutStatus(raw.status, crmRefId);
  const primaryLocation = String(raw.primaryLocation || raw.address || raw.location || raw.road || '').trim();
  const brand = String(raw.brand || raw.company || raw.agency || '').trim();
  const contactName = String(raw.contactName || raw.ownerName || '').trim();
  const rawText = String(raw.rawText || raw.ocrText || raw.signText || raw.transcript || '').trim();
  const summary = String(raw.summary || raw.note || raw.memo || '').trim();
  const title = String(raw.title || primaryLocation || brand || `${type} ${missionId}`).trim();
  const folderUrl = sanitizeScoutRemoteUrl(raw.folderUrl || raw.driveFolderUrl || '');
  const locationSource = String(raw.locationSource || '').trim().toLowerCase();
  const locationVerified = raw.locationVerified === undefined ? (locationSource !== 'gps') : Boolean(raw.locationVerified);

  const photos = (Array.isArray(raw.photos) ? raw.photos : []).map((p, idx) => {
    if (!p || typeof p !== 'object') return null;
    const fileUrl = sanitizeScoutRemoteUrl(p.fileUrl || p.url || p.driveUrl || p.viewUrl || '');
    const thumb = sanitizeScoutPhotoThumb(p.microThumb || p.thumbnailUrl || p.thumbUrl || '');
    const role = String(p.role || p.tag || p.label || `照片${idx + 1}`).trim();
    const name = String(p.name || p.fileName || `${role}`).trim();
    if (!fileUrl && !thumb) return null;
    return { fileUrl, thumb, role, name };
  }).filter(Boolean);

  return {
    id: id || missionId,
    missionId: missionId || id,
    date: dateShort,
    capturedAt: rawDate,
    title,
    type,
    rawType: String(rawType || '').trim(),
    status,
    rawStatus: String(raw.status || '').trim(),
    crmRefId,
    phone: phones[0] || '',
    phones,
    brand,
    contactName,
    primaryLocation,
    city: String(raw.city || '').trim(),
    district: String(raw.district || '').trim(),
    road: String(raw.road || '').trim(),
    rawText,
    summary,
    folderUrl,
    locationSource,
    locationVerified,
    gps: (raw.gps && typeof raw.gps === 'object') ? { lat: Number(raw.gps.lat) || null, lng: Number(raw.gps.lng) || null } : null,
    photos,
    fieldAnalysis: { facts, leads, toVerify, discovery, suggestedActions, analysisStatus, analyzedAt, usedLegacy: usedLegacyAnalysis },
    priceHint: String(raw.priceHint || raw.priceText || raw.price || '').trim(),
    sizeHint: String(raw.sizeHint || raw.sizeText || raw.size || '').trim(),
  };
}

function extractScoutMissionRows(resp) {
  if (!resp || typeof resp !== 'object') return [];
  if (Array.isArray(resp.missions)) return resp.missions;
  if (Array.isArray(resp.items)) return resp.items;
  if (Array.isArray(resp.rows)) return resp.rows;
  if (Array.isArray(resp.data)) return resp.data;
  if (resp.data && Array.isArray(resp.data.missions)) return resp.data.missions;
  if (resp.data && Array.isArray(resp.data.items)) return resp.data.items;
  return [];
}

async function fetchScoutMissions(opts = {}) {
  const { silent = false } = opts;
  if (!isScoutConfigured()) {
    scoutState.status = 'unconfigured';
    scoutState.message = '尚未設定外勤隨手拍連線';
    if (!silent) showToast('請先點「⚙ 連線設定」填入隨手拍 GAS 網址與密鑰');
    return { ok: false, reason: 'unconfigured' };
  }
  if (scoutState.inFlight) return { ok: false, reason: 'busy' };
  scoutState.inFlight = true;
  scoutState.status = 'loading';
  scoutState.message = '同步中...';
  if (typeof render === 'function' && ui.tab === 'dev' && ui.devSub === 'scout') render();

  try {
    let resp;
    try {
      resp = await scoutRequest({ action: 'listMissionsPage', page: 1, pageSize: 200, limit: 200 });
    } catch (firstErr) {
      const msg = String(firstErr?.message || '');
      if (/unknown|unsupported|action|找不到|不支援|未知/i.test(msg)) {
        resp = await scoutRequest({ action: 'listMissions' });
      } else {
        throw firstErr;
      }
    }
    const rawRows = extractScoutMissionRows(resp);
    const normalized = rawRows.map(normalizeScoutMission).filter(Boolean);
    // 預設依日期／時間新到舊排列
    normalized.sort((a, b) => String(b.capturedAt || b.date || b.missionId).localeCompare(String(a.capturedAt || a.date || a.missionId)));
    scoutState.missions = normalized;
    scoutState.status = 'ready';
    scoutState.message = '';
    const stamp = `${todayStr()} ${formatNowTimeShort()}`;
    scoutState.lastLoadedAt = stamp;
    cloudCfg.lastScoutSyncAt = stamp;
    saveCloudCfg();
    if (!silent) showToast(`✓ 已同步隨手拍 ${normalized.length} 筆任務`);
    if (scoutState.pendingSelectMid) {
      const targetMid = scoutState.pendingSelectMid;
      scoutState.pendingSelectMid = '';
      const hit = normalized.find((x) => x.missionId === targetMid || x.id === targetMid);
      if (hit) {
        ui.selectedScoutId = hit.id;
        ui.scoutStatusFilter = '全部';
        ui.scoutTypeFilter = '全部';
        ui.scoutSearch = '';
      }
    }
    return { ok: true, count: normalized.length };
  } catch (err) {
    scoutState.status = 'error';
    scoutState.message = err?.message || '隨手拍同步失敗';
    if (!silent) showToast(`隨手拍同步失敗：${scoutState.message}`);
    return { ok: false, error: scoutState.message };
  } finally {
    // 務必先解除 inFlight 再 render，避免「同步」按鈕永久停留在 disabled / 同步中
    scoutState.inFlight = false;
    if (typeof render === 'function' && ui.tab === 'dev' && ui.devSub === 'scout') render();
  }
}

async function markScoutMissionImported(id, crmRefId) {
  const targetId = String(id || '').trim();
  if (!targetId || !isScoutConfigured()) return { ok: false, skipped: true };
  try {
    await scoutRequest({ action: 'markImported', id: targetId, crmRefId: String(crmRefId || '').trim() });
    // 同步更新記憶體狀態
    const m = scoutState.missions.find((x) => x.id === targetId || x.missionId === targetId);
    if (m) {
      m.status = '已轉CRM';
      m.rawStatus = 'imported_to_crm';
      m.crmRefId = String(crmRefId || '').trim();
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err?.message || String(err) };
  }
}

function openScoutSettingsModal(onBack = null) {
  openModal(`
    <div class="space-y-4">
      <div class="flex items-center justify-between gap-2">
        <div>
          <h3 class="font-bold text-base">⚙ 外勤隨手拍連線設定</h3>
          <div class="text-[11px] text-[var(--muted-foreground)] mt-0.5">與 CRM 雲端完全分離，僅存於此裝置本機</div>
        </div>
        <button type="button" data-close="1" class="px-2.5 py-1 rounded-lg border border-[var(--border)] text-xs">✕</button>
      </div>

      <div class="space-y-2.5 text-xs">
        <label class="block space-y-1">
          <span class="font-semibold">隨手拍 GAS 網址（scoutUrl）</span>
          <input id="sc-url" type="password" autocomplete="off" placeholder="https://script.google.com/macros/s/....../exec" value="${esc(cloudCfg.scoutUrl || '')}" />
        </label>
        <label class="block space-y-1">
          <span class="font-semibold">外勤存取密鑰（scoutToken）</span>
          <input id="sc-token" type="password" autocomplete="off" placeholder="輸入隨手拍 SECRET_TOKEN" value="${esc(cloudCfg.scoutToken || '')}" />
        </label>
        <label class="block space-y-1">
          <span class="font-semibold">隨手拍 PWA 網址（scoutAppUrl，供「今日」一鍵開啟）</span>
          <input id="sc-app-url" type="url" autocomplete="off" placeholder="https://你的帳號.github.io/cclin-field-scout/" value="${esc(cloudCfg.scoutAppUrl || '')}" />
        </label>
      </div>

      <div class="text-[11px] p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)] space-y-0.5">
        <div>• 單向拉取（Pull-only）＋ <code>markImported</code> 回標，不寫回其他狀態。</div>
        <div>• 照片僅存 Google Drive 連結與輕量摘要，絕不將 Base64 寫入 CRM 備份。</div>
        <div>• 上次同步：<b>${esc(cloudCfg.lastScoutSyncAt || '尚未同步')}</b></div>
      </div>

      <div id="sc-test-msg" class="hidden text-xs p-2.5 rounded-xl border"></div>

      <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--card-border)]">
        <div class="flex items-center gap-1.5">
          ${onBack ? `<button type="button" id="btn-sc-back" class="px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--border)] hover:border-[var(--primary)]">← 返回</button>` : ''}
          ${isScoutConfigured() ? `<button type="button" id="btn-sc-clear" class="px-3 py-2 rounded-xl text-xs font-semibold btn-danger-outline">清除設定</button>` : ''}
        </div>
        <div class="flex items-center gap-1.5 ml-auto">
          <button type="button" id="btn-sc-save-test" class="px-4 py-2 rounded-xl text-xs font-bold btn-primary">儲存並測試連線</button>
        </div>
      </div>
    </div>
  `);

  const urlEl = document.getElementById('sc-url');
  const tokEl = document.getElementById('sc-token');
  const appEl = document.getElementById('sc-app-url');
  const msgEl = document.getElementById('sc-test-msg');

  const backBtn = document.getElementById('btn-sc-back');
  if (backBtn && onBack) backBtn.onclick = () => onBack();

  const clearBtn = document.getElementById('btn-sc-clear');
  if (clearBtn) {
    clearBtn.onclick = () => {
      cloudCfg.scoutUrl = '';
      cloudCfg.scoutToken = '';
      cloudCfg.scoutAppUrl = '';
      saveCloudCfg();
      scoutState = { status: 'idle', message: '', inFlight: false, missions: [], lastLoadedAt: '' };
      showToast('已清除隨手拍本機連線設定');
      if (onBack) onBack(); else closeModal();
      if (typeof render === 'function') render();
    };
  }

  document.getElementById('btn-sc-save-test').onclick = async () => {
    cloudCfg.scoutUrl = urlEl.value.trim();
    cloudCfg.scoutToken = tokEl.value.trim();
    cloudCfg.scoutAppUrl = appEl.value.trim();
    saveCloudCfg();

    msgEl.classList.remove('hidden');
    if (!isScoutConfigured()) {
      msgEl.className = 'text-xs p-2.5 rounded-xl tint-warning border border-warning-soft';
      msgEl.textContent = '已儲存（若需拉取任務，請完整填寫 GAS 網址與密鑰）。';
      if (typeof render === 'function') render();
      return;
    }

    msgEl.className = 'text-xs p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)]';
    msgEl.textContent = '正在連線測試外勤隨手拍 API...';
    try {
      const res = await scoutRequest({ action: 'ping' });
      msgEl.className = 'text-xs p-2.5 rounded-xl tint-success border border-primary-soft font-semibold';
      msgEl.textContent = `✓ 連線成功！${res.version ? `版本 ${res.version}` : '外勤隨手拍 API 可正常存取'}`;
      showToast('✓ 隨手拍連線設定已儲存');
      if (typeof render === 'function') render();
      if (ui.tab === 'dev' && ui.devSub === 'scout') {
        fetchScoutMissions({ silent: true });
      }
    } catch (err) {
      msgEl.className = 'text-xs p-2.5 rounded-xl tint-error border border-error-soft';
      msgEl.textContent = `設定已儲存，但測試未通過：${err?.message || '請確認網址、密鑰與部署權限'}`;
    }
  };
}

