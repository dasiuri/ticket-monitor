/* ============================================================
   app.js — 다시, 우리
   ============================================================ */
(function () {
  'use strict';

  /* ---------------- helpers ---------------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => (n < 10 ? '0' + n : '' + n);
  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  function hasJong(s) {
    const str = String(s || '');
    if (!str) return false;
    const c = str.charCodeAt(str.length - 1);
    return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0;
  }
  const josa = (s, a, b) => (hasJong(s) ? a : b);

  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const sget = {
    get(k, d) { try { const v = sessionStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ---------------- v2 constants ---------------- */
  const CANON = 'https://dasiuri.github.io/ticket-monitor/';
  const UA = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
  const IS_INAPP = /KAKAOTALK|NAVER|YouTube|Instagram|FBAN|FBAV|Line\//i.test(UA);
  const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const SHARE_TITLE = '다시, 우리 · 재회 리딩';
  let currentView = 'input';

  /* ---------------- constants ---------------- */
  const REASONS = ['권태기', '잦은 다툼', '잠수·회피', '오해·서운함'];
  const GAPS = ['1주 이내', '1개월', '3개월', '6개월 이상'];
  const TIMES = ['새벽', '오전', '오후', '밤', '모름'];

  const GAP_SIGNAL = { '1주 이내': 9, '1개월': 5, '3개월': -1, '6개월 이상': -7 };
  const REASON_SIGNAL = { '권태기': -3, '잦은 다툼': -1, '잠수·회피': -6, '오해·서운함': 3 };

  const TIME_OF = {
    목: '오전 10시~낮 12시', 화: '낮 12시~오후 4시', 토: '오후 2시~6시',
    금: '저녁 7시~10시', 수: '밤 11시~새벽 1시'
  };
  const EL_TRAIT = {
    목: '봄의 기운. 관계를 키우고 먼저 다가가는 쪽이에요. 다만 상대가 속도를 못 맞추면 쉽게 지칩니다.',
    화: '불의 기운. 감정이 빠르고 표현이 분명해요. 식는 것도 빠르지만 다시 타오르는 힘도 강합니다.',
    토: '흙의 기운. 한 번 정한 사람을 오래 봐요. 변화보다 안정을 원하고, 그만큼 무뚝뚝해 보입니다.',
    금: '쇠의 기운. 선이 분명하고 약속을 지켜요. 감정보다 태도를 믿는 편이라 서운함도 오래 남습니다.',
    수: '물의 기운. 흐르듯 유연하고 관찰이 깊어요. 속마음을 잘 안 보여줘서 오해를 사기도 합니다.'
  };
  const EL_LACK = {
    목: '관계가 자라려면 “새로 시작하는 대화”가 필요해요.',
    화: '표현이 줄어들면 상대는 마음이 식은 걸로 읽어요.',
    토: '일상의 리듬이 흔들리면 관계가 급격히 식습니다.',
    금: '선을 분명히 하지 않으면 서운함이 쌓여요.',
    수: '감정을 흘려보내지 못해 오래 담아두는 편이에요.'
  };
  const elLackNote = (e) => '다만 ' + e + josa(e, '이', '가') + ' 비어 있어요. ' + (EL_LACK[e] || '');

  /* ---------------- state ---------------- */
  const state = {
    meBirth: '', exBirth: '', noEx: false,
    reason: '', gap: '', time: '',
    msg: '', meType: '', exType: ''
  };
  const draft = sget.get('rt.v1.draft', null);
  if (draft && typeof draft === 'object') Object.assign(state, draft);

  let analysisCard = null;
  let analysis = null;
  let deckCards = [];
  let picked = false;

  /* ============================================================
     사주 계산
     ============================================================ */
  function parseDate(v) {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(v || '').trim());
    if (!m) return null;
    const y = +m[1], mo = +m[2], d = +m[3];
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    return { y: y, m: mo, d: d };
  }
  function jdn(y, m, d) {
    const a = Math.floor((14 - m) / 12);
    const y2 = y + 4800 - a;
    const m2 = m + 12 * a - 3;
    return d + Math.floor((153 * m2 + 2) / 5) + 365 * y2 + Math.floor(y2 / 4) - Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045;
  }
  const TERMS = [[1, 6, 1], [2, 4, 2], [3, 6, 3], [4, 5, 4], [5, 6, 5], [6, 6, 6], [7, 7, 7], [8, 8, 8], [9, 8, 9], [10, 8, 10], [11, 7, 11], [12, 7, 0]];
  const MONTH_ORDER = { 2: 0, 3: 1, 4: 2, 5: 3, 6: 4, 7: 5, 8: 6, 9: 7, 10: 8, 11: 9, 12: 10, 1: 11 };

  function sajuOf(dt) {
    const beforeTerm = (dt.m < 2) || (dt.m === 2 && dt.d < 4);
    const yy = beforeTerm ? dt.y - 1 : dt.y;
    const yStem = ((yy - 4) % 10 + 10) % 10;
    const yBranch = ((yy - 4) % 12 + 12) % 12;

    let term = null;
    for (let i = 0; i < TERMS.length; i++) {
      const t = TERMS[i];
      if (dt.m > t[0] || (dt.m === t[0] && dt.d >= t[1])) term = t;
    }
    if (!term) term = [12, 7, 0];
    const order = MONTH_ORDER[term[0]];
    const mStem = (yStem % 5 * 2 + 2 + order) % 10;
    const mBranch = term[2];

    const jd = jdn(dt.y, dt.m, dt.d);
    const di = ((jd + 49) % 60 + 60) % 60;

    const pillars = [
      { label: '년', s: yStem, b: yBranch },
      { label: '월', s: mStem, b: mBranch },
      { label: '일', s: di % 10, b: di % 12 }
    ];
    const counts = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
    pillars.forEach((p) => { counts[STEMS[p.s].el]++; counts[BRANCHES[p.b].el]++; });
    let dominant = '목';
    ELEMENTS.forEach((e) => { if (counts[e] > counts[dominant]) dominant = e; });
    const lacking = ELEMENTS.filter((e) => counts[e] === 0);
    const text = pillars.map((p) => STEMS[p.s].c + BRANCHES[p.b].c).join(' · ');
    const dayEl = STEMS[di % 10].el;
    return { dt: dt, pillars: pillars, counts: counts, dominant: dominant, lacking: lacking, text: text, dayEl: dayEl, dayBranchEl: BRANCHES[di % 12].el };
  }

  function compatOf(a, b) {
    let raw = 0;
    const notes = [];
    ELEMENTS.forEach((ea) => {
      ELEMENTS.forEach((eb) => {
        if (!a.counts[ea] || !b.counts[eb]) return;
        const n = Math.min(a.counts[ea], b.counts[eb]);
        if (GEN[ea] === eb) { raw += 1.1 * n; notes.push({ v: 1.1 * n, t: '나의 ' + ea + ' 기운이 상대의 ' + eb + josa(eb, '을', '를') + ' 살려요' }); }
        else if (GEN[eb] === ea) { raw += 0.7 * n; notes.push({ v: 0.7 * n, t: '상대의 ' + eb + ' 기운이 나의 ' + ea + josa(ea, '을', '를') + ' 채워줘요' }); }
        else if (CTRL[ea] === eb) { raw -= 0.9 * n; notes.push({ v: -0.9 * n, t: '나의 ' + ea + ' 기운이 상대의 ' + eb + josa(eb, '을', '를') + ' 눌러요' }); }
        else if (CTRL[eb] === ea) { raw -= 0.6 * n; notes.push({ v: -0.6 * n, t: '상대의 ' + eb + ' 기운이 나의 ' + ea + josa(ea, '을', '를') + ' 눌러요' }); }
      });
    });
    b.lacking.forEach((e) => {
      if (a.counts[e] >= 2) { raw += 1.2; notes.push({ v: 1.2, t: '상대에게 없는 ' + e + josa(e, '을', '를') + ' 내가 채워줘요' }); }
    });
    a.lacking.forEach((e) => {
      if (b.counts[e] >= 2) { raw += 1.0; notes.push({ v: 1.0, t: '내게 없는 ' + e + josa(e, '을', '를') + ' 상대가 채워줘요' }); }
    });
    ELEMENTS.forEach((e) => {
      if (a.counts[e] >= 3 && b.counts[e] >= 3) { raw -= 0.8; notes.push({ v: -0.8, t: '둘 다 ' + e + josa(e, '이', '가') + ' 강해서 부딪히기 쉬워요' }); }
    });
    notes.sort((x, y) => Math.abs(y.v) - Math.abs(x.v));
    return {
      raw: Math.round(raw * 100) / 100,
      score: clamp(Math.round(50 + 46 * Math.tanh(raw / 6)), 6, 97),
      notes: notes.slice(0, 3)
    };
  }

  function compatBand(score) {
    if (score >= 78) return '서로의 빈 곳을 채우는 사주';
    if (score >= 64) return '결이 비슷해 편안한 사주';
    if (score >= 50) return '다르지만 끌리는 사주';
    if (score >= 36) return '부딪히며 배우는 사주';
    return '온도 차가 큰 사주';
  }

  function dayElementOn(dateObj) {
    const jd = jdn(dateObj.getFullYear(), dateObj.getMonth() + 1, dateObj.getDate());
    const idx = ((jd + 49) % 60 + 60) % 60;
    return STEMS[idx % 10].el;
  }

  function contactWindows(target, n) {
    const out = [];
    const today = new Date();
    let last = -99;
    for (let i = 1; i <= 80 && out.length < n; i++) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
      const el = dayElementOn(d);
      const strong = el === target;
      if ((strong || GEN[el] === target) && i - last >= 2) {
        out.push({ d: d, el: el, strong: strong });
        last = i;
      }
    }
    return out;
  }

  /* ============================================================
     카톡 분석
     ============================================================ */
  function analyzeMsg(text, time) {
    const raw = String(text || '').trim();
    const chars = raw.replace(/\s/g, '');
    const len = chars.length;
    const q = (raw.match(/[?？]/g) || []).length;
    const ex = (raw.match(/[!！]/g) || []).length;

    const kw = [];
    if (/자니|자\?|잠|새벽/.test(raw)) kw.push({ k: '밤의 허전함', v: 3 });
    if (/잘\s*지내|어떻게\s*지내|요즘|안부/.test(raw)) kw.push({ k: '탐색형 안부', v: 3 });
    if (/생일|축하/.test(raw)) kw.push({ k: '명분을 빌린 연락', v: 2 });
    if (/미안|잘못|후회/.test(raw)) kw.push({ k: '늦은 사과', v: 4 });
    if (/보고\s*싶|그리워|생각나/.test(raw)) kw.push({ k: '그리움의 직접 표현', v: 5 });
    if (/우리/.test(raw)) kw.push({ k: '관계를 아직 지우지 못함', v: 2 });
    if (/바쁘|나중에|그냥|괜찮/.test(raw)) kw.push({ k: '거리 두기', v: -3 });
    if (/ㅋㅋ|ㅎㅎ|ㅇㅇ/.test(raw)) kw.push({ k: '가벼운 톤으로 감추기', v: -1 });

    let intent = 'g';
    if (/생일|축하/.test(raw)) intent = 'b';
    else if (/잘\s*지내|어떻게\s*지내|요즘|안부/.test(raw)) intent = 'h';
    else if (/자니|자\?|잠|새벽/.test(raw) || time === '새벽') intent = 'n';
    else if (/미안|잘못|후회/.test(raw)) intent = 's';

    let longBoost = 0;
    if (len >= 80) longBoost = 8;
    else if (len >= 40) longBoost = 6;
    else if (len >= 15) longBoost = 4;
    else if (len >= 6) longBoost = 2;
    else longBoost = -1;

    let nightBoost = 0;
    if (time === '새벽') nightBoost = 4;
    else if (time === '밤') nightBoost = 2;

    const kwSum = kw.reduce((s, x) => s + x.v, 0);
    let signal = clamp(Math.round(longBoost + nightBoost + (q ? 2 : 0) + (q > 1 ? 1 : 0) + kwSum - (ex > 1 ? 1 : 0)), -8, 12);

    /* 한 줄 패턴 */
    let pattern, patternDesc;
    if (intent === 'b') { pattern = '명분형 안부'; patternDesc = '축하라는 명분 뒤에 확인하고 싶은 마음이 숨어 있어요.'; }
    else if (intent === 'n') { pattern = '밤의 허전함형'; patternDesc = '낮이면 보내지 못했을 연락이에요. 감정이 이기는 시간대에 보냈어요.'; }
    else if (intent === 'h') { pattern = '탐색형 안부'; patternDesc = '안부는 핑계예요. 아직 당신이 그 자리에 있는지 확인하려는 연락이에요.'; }
    else if (intent === 's') { pattern = '늦은 사과형'; patternDesc = '사과는 늦었지만, 준비는 오래 했을 수 있어요.'; }
    else if (len <= 4) { pattern = '빈칸 같은 단답'; patternDesc = '하고 싶은 말의 절반만 보냈어요. 나머지는 당신의 답장을 보고 꺼낼 생각이에요.'; }
    else if (len >= 60) { pattern = '정리 못 한 장문'; patternDesc = '정리하려고 쓴 긴데, 다 쓰고 나니 더 정리되지 않은 글일 수 있어요.'; }
    else { pattern = '가장한 무관심형'; patternDesc = '관심 없는 사람은 이 시간에 이 문장을 고쳐 쓰지 않아요.'; }

    /* 문장 구성 */
    const lenTxt = len + '자';
    const p1 = '총 ' + lenTxt + ', 물음표 ' + q + '개, 감정을 가리키는 표현 ' + kw.length + '개. ' +
      (len <= 4 ? '짧은 문장은 대개 “준비된 문장”이에요. 고민 없이 보낸 말이 아니라, 고민해서 남긴 말입니다.'
        : len >= 40 ? '길게 쓴 문장은 감정이 남아 있다는 뜻이에요. 정리된 사람은 이렇게 쓰지 않습니다.'
          : '적당한 길이는 “적당히 마음을 숨기려는” 흔적이에요.');

    const p2 = intent === 'b'
      ? '생일이라는 명분은 이 유형이 가장 자주 쓰는 안전한 접근이에요. 들이대지 않으면서도 답을 볼 수 있는 유일한 문이기 때문이에요. 축하의 온도가 낮을수록, 숨긴 마음은 커요.'
      : intent === 'n'
        ? '밤의 연락은 대개 “낮에 참았던 것”이에요. 이 시간에 답장이 오가면 낮의 관계보다 감정의 속도가 훨씬 빨라집니다. 그래서 이 시간의 답장은 짧고 담백해야 안전해요.'
        : intent === 'h'
          ? '“잘 지내?”는 정보를 묻는 말이 아니라, 관계의 상태를 확인하는 말이에요. 상대는 당신의 답에서 “아직 여지가 있는지”를 재고 있습니다.'
          : intent === 's'
            ? '사과는 늦게 올수록 신뢰가 아니라 부담을 만들어요. 다만 아예 정리한 사람은 사과조차 하지 않습니다. 이 문장은 미련의 증거예요.'
            : (len <= 4
              ? '짧은 문장일수록 해석의 여지를 남기려는 의도가 있어요. 답이 없으면 “보냈을 뿐”이 되고, 답이 오면 “그때만”으로 넘어갈 수 있어요.'
              : '문장이 길어질수록 상대가 감정을 이기지 못하고 있는 상태예요. 대개 이 뒤에 “읽씹”이 오는데, 그건 무관심이 아니라 스스로 놀란 거예요.');

    const p3 = '이 문장에 같은 온도로 답하면 관계의 온도도 그대로 이어져요. 답장은 상대가 쓴 길이보다 짧게, 감정은 한 단계 낮게. 그게 이 유형에게 가장 잘 통하는 방식이에요.';

    return {
      len: len, q: q, ex: ex, kw: kw, intent: intent, pattern: pattern, patternDesc: patternDesc,
      signal: signal, p1: p1, p2: p2, p3: p3
    };
  }

  /* ============================================================
     분석 조립
     ============================================================ */
  function buildAnalysis() {
    const me = sajuOf(parseDate(state.meBirth));
    const hasEx = !state.noEx && !!parseDate(state.exBirth);
    const ex = hasEx ? sajuOf(parseDate(state.exBirth)) : null;
    const cmp = ex ? compatOf(me, ex) : null;
    const card = analysisCard;
    const comboKey = state.meType + '-' + state.exType;
    const combo = COMBOS[comboKey] || COMBOS['anxious-avoidant'];
    const prof = analyzeMsg(state.msg, state.time);

    const sajuPart = ex ? clamp(Math.round((cmp.score - 50) / 2.4), -9, 15) : 2;
    const msgPart = prof.signal;
    const cardPart = card.weight;
    const typePart = combo.w;
    const timePart = (GAP_SIGNAL[state.gap] || 0) + (REASON_SIGNAL[state.reason] || 0);

    const temp = clamp(Math.round(45 + sajuPart + msgPart + cardPart + typePart + timePart), 12, 96);
    const band = BANDS.find((b) => temp <= b.max) || BANDS[BANDS.length - 1];

    const targetEl = ex ? (ex.lacking[0] || ex.dominant) : (me.lacking[0] || me.dominant);
    const windows = contactWindows(targetEl, 3);

    /* 무료 리포트: 속마음 3줄 */
    const mindLines = [];
    if (prof.intent === 'b') mindLines.push('“축하해”까지만 보낸 건, 그다음 말을 쓰다가 지웠기 때문이에요.');
    else if (prof.intent === 'n') mindLines.push('이 시간에 연락한 건 잠이 안 와서가 아니라, 당신이 생각나서예요.');
    else if (prof.intent === 'h') mindLines.push('안부는 핑계예요. 당신이 아직 거기 있는지 확인하고 싶었어요.');
    else if (prof.intent === 's') mindLines.push('사과는 늦었지만, 그 문장은 오래 준비했어요.');
    else if (prof.len <= 4) mindLines.push('하고 싶은 말의 절반만 보냈어요. 나머지는 당신의 답장을 보고 꺼낼 생각이에요.');
    else mindLines.push('정리하려고 쓴 긴데, 다 쓰고 나니 더 정리되지 않았어요.');
    mindLines.push(combo.mind);
    mindLines.push(card.mind);

    /* 답장 3종 */
    const tone = TONE[state.exType] || TONE.avoidant;
    const replies = REPLY_STYLES.map((st) => {
      const table = (REPLIES[state.exType] || REPLIES.avoidant)[st.key];
      const text = table[prof.intent] || table.g;
      return { label: st.label, why: st.why, text: text };
    });

    return {
      me: me, ex: ex, cmp: cmp, card: card, combo: combo, prof: prof,
      temp: temp, band: band, windows: windows, targetEl: targetEl,
      mind: mindLines, tone: tone, replies: replies,
      parts: [
        { label: '사주 궁합', v: sajuPart },
        { label: '카톡 신호', v: msgPart },
        { label: '타로 카드', v: cardPart },
        { label: '애착 조합', v: typePart },
        { label: '시기·사유', v: timePart }
      ]
    };
  }

  /* ============================================================
     화면: 입력
     ============================================================ */
  function initChips(el, items, key) {
    el.innerHTML = items.map((v) => '<button type="button" class="chip" data-v="' + esc(v) + '">' + esc(v) + '</button>').join('');
    el.addEventListener('click', function (e) {
      const b = e.target.closest('.chip');
      if (!b) return;
      state[key] = b.getAttribute('data-v');
      syncChips();
      saveDraft();
    });
  }

  function initTypes(el, key) {
    el.innerHTML = ATYPE_ORDER.map((k) =>
      '<button type="button" class="atype" data-k="' + k + '">' +
        '<span class="dot"></span>' +
        '<span class="atype-t"><b>' + ATYPES[k].name + '</b><span>' + ATYPES[k].short + '</span></span>' +
        '<span class="atype-code">' + ATYPES[k].en + '</span>' +
      '</button>'
    ).join('');
    el.addEventListener('click', function (e) {
      const b = e.target.closest('.atype');
      if (!b) return;
      state[key] = b.getAttribute('data-k');
      syncTypes();
      saveDraft();
    });
  }

  function syncChips() {
    $$('#reasonChips .chip').forEach((c) => { const on = c.getAttribute('data-v') === state.reason; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    $$('#gapChips .chip').forEach((c) => { const on = c.getAttribute('data-v') === state.gap; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    $$('#timeChips .chip').forEach((c) => { const on = c.getAttribute('data-v') === state.time; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  }
  function syncTypes() {
    $$('#meTypes .atype').forEach((c) => { const on = c.getAttribute('data-k') === state.meType; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    $$('#exTypes .atype').forEach((c) => { const on = c.getAttribute('data-k') === state.exType; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    $('#exTypeNote').textContent = state.exType ? ATYPES[state.exType].en : '';
  }
  function syncForm() {
    const mb = $('#meBirth'), eb = $('#exBirth');
    if (mb) mb.value = state.meBirth || '';
    if (eb) eb.value = state.exBirth || '';
    const chk = $('#noEx');
    if (chk) chk.checked = !!state.noEx;
    const msg = $('#msg');
    if (msg) msg.value = state.msg || '';
    const cnt = $('#msgCount');
    if (cnt) cnt.textContent = (state.msg || '').replace(/\s/g, '').length + '자';
    syncChips();
    syncTypes();
  }

  function saveDraft() {
    sget.set('rt.v1.draft', state);
    updateReadiness();
  }

  /* ============================================================
     진행 표시 (완료율)
     ============================================================ */
  function readinessData() {
    const items = [
      { k: 'meBirth', ok: !!state.meBirth, label: '나의 생일' },
      { k: 'exBirth', ok: !!state.noEx || !!state.exBirth, label: '전남친 생일' },
      { k: 'reason', ok: !!state.reason, label: '이별 사유' },
      { k: 'gap', ok: !!state.gap, label: '헤어진 기간' },
      { k: 'meType', ok: !!state.meType, label: '나의 애착유형' },
      { k: 'exType', ok: !!state.exType, label: '전남친 애착유형' },
      { k: 'msg', ok: !!(state.msg || '').trim(), label: '마지막 카톡' }
    ];
    const missing = items.filter(function (i) { return !i.ok; }).map(function (i) { return i.label; });
    return {
      done: items.length - missing.length,
      total: items.length,
      missing: missing,
      groups: {
        birth: items[0].ok && items[1].ok,
        breakup: items[2].ok && items[3].ok,
        attach: items[4].ok && items[5].ok,
        msg: items[6].ok
      }
    };
  }

  function updateReadiness() {
    const d = readinessData();
    const pct = Math.round((d.done / d.total) * 100);
    const bar = $('#readinessBar');
    if (bar) bar.style.width = pct + '%';
    const txt = $('#readinessText');
    if (txt) txt.textContent = '필수 ' + d.total + '개 중 ' + d.done + '개 입력';
    const hint = $('#readinessHint');
    if (hint) {
      if (d.done === d.total) hint.textContent = '좋아요, 카드를 뽑을 준비가 됐어요';
      else hint.textContent = '남은 것: ' + d.missing.slice(0, 2).join(', ') + (d.missing.length > 2 ? ' 외 ' + (d.missing.length - 2) : '');
    }
    const box = $('#readiness');
    if (box) box.classList.toggle('is-ready', d.done === d.total);
    const sc = $('#stickyCount'), sl = $('#stickyLabel');
    if (sc) sc.textContent = d.done + '/' + d.total;
    if (sl) sl.textContent = d.done === d.total ? '준비 완료' : '입력 중';
    $$('.block[data-ck]').forEach(function (b) {
      b.classList.toggle('is-complete', !!d.groups[b.getAttribute('data-ck')]);
    });
  }

  /* ============================================================
     샘플 프리셋
     ============================================================ */
  function initPresets() {
    $('#presetRow').innerHTML = PRESETS.map((p, i) =>
      '<button type="button" class="preset" data-i="' + i + '">' +
        '<span class="preset-no">' + p.no + '</span>' +
        '<span class="preset-t"><b>' + esc(p.title) + '</b><span>' + esc(p.sub) + '</span></span>' +
        '<span class="preset-go">→</span>' +
      '</button>'
    ).join('');
    $('#presetRow').addEventListener('click', function (e) {
      const b = e.target.closest('.preset');
      if (!b) return;
      const p = PRESETS[+b.getAttribute('data-i')];
      Object.keys(p.data).forEach((k) => { state[k] = p.data[k]; });
      state.noEx = false;
      syncForm();
      saveDraft();
      const alert = $('#formAlert');
      alert.hidden = true;
      const rb = $('#resumeBanner');
      if (rb) rb.hidden = true;
      updateReadiness();
      toast('샘플을 채웠어요 · 카드를 뽑아보세요');
      const form = $('#form');
      if (form && form.scrollIntoView) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  /* ============================================================
     화면 전환
     ============================================================ */
  function setView(name) {
    currentView = name;
    $('#viewInput').classList.toggle('is-on', name === 'input');
    $('#viewCards').classList.toggle('is-on', name === 'cards');
    $('#viewLoading').classList.toggle('is-on', name === 'loading');
    $('#viewResult').classList.toggle('is-on', name === 'result');
    const stps = $$('#stepRail .stp');
    const order = { input: 0, cards: 1, loading: 2, result: 2 };
    stps.forEach((s, i) => {
      const on = i === order[name];
      s.classList.toggle('is-on', on);
      s.classList.toggle('is-done', i < order[name]);
      if (on) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current');
    });
    window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
    const foot = $('.sitefoot');
    if (foot) foot.hidden = name !== 'input';
    updateSticky();
    if (name !== 'input') {
      const view = document.getElementById('view' + name.charAt(0).toUpperCase() + name.slice(1));
      const h = view && view.querySelector('h1, h2');
      if (h) {
        try { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } catch (e) {}
      }
    }
  }

  /* ============================================================
     진행 표시 — 하단 고정 CTA
     ============================================================ */
  let startVisible = true;

  function sheetOpen() {
    return !!document.querySelector('.sheet:not([hidden])');
  }

  function updateSticky() {
    const el = $('#stickyCta');
    if (!el) return;
    const show = currentView === 'input' && !startVisible && !sheetOpen() && window.scrollY > 260;
    el.classList.toggle('is-shown', show);
    el.setAttribute('aria-hidden', show ? 'false' : 'true');
    document.body.classList.toggle('is-sticky', show);
  }

  function initSticky() {
    const btn = $('#startBtn'), el = $('#stickyCta'), go = $('#stickyGo');
    if (!el || !btn) return;
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(function (entries) {
        startVisible = entries[0].isIntersecting;
        updateSticky();
      }, { rootMargin: '0px 0px -40px 0px', threshold: 0 });
      io.observe(btn);
    } else {
      startVisible = true;
    }
    window.addEventListener('scroll', function () {
      if (!('IntersectionObserver' in window)) {
        const r = btn.getBoundingClientRect();
        startVisible = r.top < window.innerHeight && r.bottom > 0;
      }
      updateSticky();
    }, { passive: true });
    window.addEventListener('resize', updateSticky);
    if (go) {
      go.addEventListener('click', function () {
        const f = $('#form');
        if (f && f.requestSubmit) f.requestSubmit();
      });
    }
  }

  /* ============================================================
     카드 덱
     ============================================================ */
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function backOrn() {
    return '<svg class="back-orn" viewBox="0 0 100 100" aria-hidden="true">' +
      '<g fill="none" stroke="currentColor" stroke-width=".8" opacity=".9">' +
      '<circle cx="50" cy="50" r="34"/><circle cx="50" cy="50" r="26" opacity=".55"/>' +
      '<path d="M50 12v76M12 50h76M23 23l54 54M77 23L23 77" opacity=".4"/>' +
      '<path d="M50 34l3.6 12.4L66 50l-12.4 3.6L50 66l-3.6-12.4L34 50l12.4-3.6z" fill="currentColor" stroke="none" opacity=".95"/>' +
      '</g></svg>';
  }

  function renderDeck() {
    picked = false;
    deckCards = shuffle(CARDS.slice()).slice(0, 6);
    $('#drawSel').textContent = '';
    const deck = $('#deck');
    deck.classList.remove('is-locked');
    deck.innerHTML = deckCards.map((c, i) =>
      '<button type="button" class="tcard" data-i="' + i + '" aria-label="카드 ' + (i + 1) + ' 선택">' +
        '<span class="face back">' + backOrn() + '<span class="back-word">다시, 우리</span></span>' +
        '<span class="face front"><span class="fnum">' + c.roman + '</span>' +
          '<svg class="art" viewBox="0 0 160 200" aria-hidden="true">' + c.art + '</svg>' +
          '<span class="fname">' + c.en + '</span></span>' +
      '</button>'
    ).join('');
  }

  function chooseCard(i, btn) {
    if (picked) return;
    picked = true;
    const card = deckCards[i];
    btn.classList.add('is-flipped');
    $$('#deck .tcard').forEach((el, j) => { if (j !== i) el.classList.add('is-dim'); });
    $('#drawSel').textContent = card.en + ' · ' + card.ko;
    $('#deck').classList.add('is-locked');
    analysisCard = card;
    setTimeout(function () {
      runReading();
    }, 950);
  }

  function luckyPick() {
    if (picked) return;
    const cards = $$('#deck .tcard');
    if (!cards.length) return;
    const i = Math.floor(Math.random() * cards.length);
    cards.forEach(function (el, j) { el.classList.toggle('is-lucky', j === i); });
    const deck = $('#deck');
    deck.classList.add('is-picking');
    toast('카드가 한 장을 골랐어요');
    setTimeout(function () {
      deck.classList.remove('is-picking');
      chooseCard(i, cards[i]);
    }, 900);
  }

  /* ============================================================
     리딩 진행 화면
     ============================================================ */
  let loadTimers = [];

  function clearLoadTimers() {
    loadTimers.forEach(function (t) { clearTimeout(t); });
    loadTimers = [];
  }

  function startLoadSeq(done) {
    clearLoadTimers();
    const steps = $$('#loadSteps li');
    const bar = $('#loadBar');
    steps.forEach(function (s) { s.classList.remove('is-run', 'is-done'); });
    if (bar) bar.style.width = '0%';
    const marks = [0, 430, 880, 1330];
    marks.forEach(function (ms, i) {
      loadTimers.push(setTimeout(function () {
        steps.forEach(function (s, j) {
          s.classList.toggle('is-run', j === i);
          s.classList.toggle('is-done', j < i);
        });
        if (bar) bar.style.width = Math.round(((i + 1) / steps.length) * 100) + '%';
      }, ms));
    });
    loadTimers.push(setTimeout(function () {
      steps.forEach(function (s) { s.classList.remove('is-run'); s.classList.add('is-done'); });
      if (bar) bar.style.width = '100%';
      done();
    }, 1850));
  }

  function runReading() {
    setView('loading');
    startLoadSeq(function () {
      renderResult();
      setView('result');
    });
  }

  /* ============================================================
     결과 렌더
     ============================================================ */
  function gaugeHTML(a) {
    let ticks = '';
    for (let i = 0; i <= 20; i++) {
      const ang = Math.PI - (i / 20) * Math.PI;
      const major = i % 5 === 0;
      const r1 = 83, r2 = major ? 74 : 78;
      const x1 = (120 + Math.cos(ang) * r1).toFixed(1);
      const y1 = (120 - Math.sin(ang) * r1).toFixed(1);
      const x2 = (120 + Math.cos(ang) * r2).toFixed(1);
      const y2 = (120 - Math.sin(ang) * r2).toFixed(1);
      ticks += '<line class="tick' + (major ? ' major' : '') + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"/>';
    }
    const parts = a.parts.map((p) =>
      '<span class="bd"><b class="' + (p.v < 0 ? 'neg' : '') + '">' + (p.v > 0 ? '+' : '') + p.v + '</b>' + p.label + '</span>'
    ).join('');

    return '<div class="gauge-card">' +
      '<div class="gauge-label">재회 온도</div>' +
      '<div class="gauge">' +
        '<svg viewBox="0 0 240 138" aria-hidden="true">' + ticks +
          '<path class="arc-bg" d="M28 120 A92 92 0 0 1 212 120"/>' +
          '<path class="arc-fg" id="tempArc" d="M28 120 A92 92 0 0 1 212 120" stroke-dasharray="289 289" stroke-dashoffset="289"/>' +
        '</svg>' +
        '<div class="gauge-center"><span class="temp-no" id="tempNo">0</span><span class="temp-unit">%</span>' +
          '<div class="temp-band">' + a.band.band + '</div></div>' +
      '</div>' +
      '<p class="gauge-line">' + a.band.line + '</p>' +
      '<div class="breakdown">' + parts + '</div>' +
    '</div>';
  }

  function cardShowHTML(a) {
    const c = a.card;
    return '<div class="card-show">' +
      '<div class="cs-card"><span class="fnum">' + c.roman + '</span>' +
        '<svg viewBox="0 0 160 200" aria-hidden="true">' + c.art + '</svg>' +
        '<span class="fname">' + c.en + '</span></div>' +
      '<div class="cs-body">' +
        '<p class="cs-kicker">TAROT · ' + c.roman + ' ' + c.en + '</p>' +
        '<h3 class="cs-title">' + c.ko + '</h3>' +
        '<p class="cs-key">KEY · ' + c.key + '</p>' +
        '<p class="cs-text">' + c.reading + '</p>' +
      '</div>' +
    '</div>';
  }

  function diagram(kind) {
    const head = '<svg viewBox="0 0 320 120" aria-hidden="true">';
    const tail = '<circle class="dg-n" cx="70" cy="60" r="26"/><circle class="dg-n" cx="250" cy="60" r="26"/>' +
      '<text x="70" y="64">나</text><text x="250" y="64">전남친</text></svg>';
    let mid = '';
    if (kind === 'chase') {
      mid = '<path class="dg-l" d="M104 44c14-22 98-22 112 0"/><polygon class="dg-a" points="216,44 204,38 206,50"/>' +
            '<path class="dg-l" d="M216 76c-14 22-98 22-112 0"/><polygon class="dg-a" points="104,76 116,70 114,82"/>';
    } else if (kind === 'drift') {
      mid = '<path class="dg-l dg-dash" d="M100 52c18-10 32-14 46-16"/><circle class="dg-a-dot" cx="150" cy="35" r="2.4"/>' +
            '<path class="dg-l dg-dash" d="M220 68c-18 10-32 14-46 16"/><circle class="dg-a-dot" cx="170" cy="85" r="2.4"/>' +
            '<path class="dg-l" d="M156 56l-4 8M164 56l-4 8" opacity=".55"/>';
    } else if (kind === 'reach') {
      mid = '<path class="dg-l" d="M98 60c20-26 34-26 46-2"/><polygon class="dg-a" points="146,60 138,52 136,62"/>' +
            '<path class="dg-l" d="M222 60c-20 26-34 26-46 2"/><polygon class="dg-a" points="174,60 182,52 184,62"/>' +
            '<path class="dg-s" d="M160 52l2.6 6.2 6.4 .6-4.8 4.4 1.4 6.2-5.6-3.4-5.6 3.4 1.4-6.2-4.8-4.4 6.4-.6z"/>';
    } else {
      mid = '<path class="dg-l" d="M96 60c26-44 62 44 88 0"/><polygon class="dg-a" points="188,42 180,50 192,52"/>' +
            '<path class="dg-l" d="M224 60c-26 44-62-44-88 0"/><polygon class="dg-a" points="132,78 140,70 128,68"/>';
    }
    return head + mid + tail;
  }

  function comboHTML(a) {
    const combo = a.combo;
    return '<div class="combo">' +
      '<p class="sec-label">ATTACHMENT CHEMISTRY</p>' +
      '<div class="combo-head"><h3>' + ATYPES[state.meType].name + ' × ' + ATYPES[state.exType].name + ' · ' + combo.title + '</h3>' +
        '<span class="combo-tag">' + combo.tag + '</span></div>' +
      '<div class="combo-diagram">' + diagram(combo.dg) + '</div>' +
      '<p class="combo-body">' + combo.body + '</p>' +
      '<div class="combo-note"><em>이 조합의 핵심</em>' + combo.advice + '</div>' +
    '</div>';
  }

  function mindHTML(a) {
    return '<div class="mind"><p class="sec-label">그 사람의 속마음 · 3줄</p>' +
      '<ol class="mind-list">' + a.mind.map((t, i) =>
        '<li style="animation-delay:' + (0.12 + i * 0.16) + 's"><i>0' + (i + 1) + '</i><p>' + esc(t) + '</p></li>'
      ).join('') + '</ol></div>';
  }

  /* ============================================================
     심층 리딩 티저 (프리미엄 레이어 · 결제 없음)
     ============================================================ */
  function premiumHTML() {
    const cards = PREMIUM_ITEMS.map(function (it) {
      return '<button type="button" class="pcard" data-premium="' + it.id + '">' +
        '<span class="pcard-top"><span class="pcard-kind">' + esc(it.kind) + '</span>' +
          '<span class="pcard-price">' + it.price.toLocaleString('ko-KR') + '원<em>출시 예정</em></span></span>' +
        '<b class="pcard-name">' + esc(it.name) + '</b>' +
        '<span class="pcard-line">' + esc(it.line) + '</span>' +
        '<span class="pcard-more">미리보기 →</span>' +
      '</button>';
    }).join('');
    return '<section class="premium" id="premium">' +
      '<div class="premium-head"><div>' +
        '<p class="sec-label">DEEP READING</p>' +
        '<h3 class="premium-h">더 깊이 보고 싶다면</h3></div>' +
        '<span class="soon">준비 중</span></div>' +
      '<p class="premium-sub">지금 리포트는 <b>전부 무료</b>예요. 아래 심층 리딩은 맞춤 제작으로 준비 중이고, 지금은 미리보기만 열려 있어요.</p>' +
      '<div class="pcards">' + cards + '</div>' +
      '<p class="premium-note">결제 기능은 아직 없어요 · 출시되면 이 화면에서 안내할게요</p>' +
    '</section>';
  }

  function premiumPreview(a, id) {
    const w1 = a.windows[0], w2 = a.windows[1];
    const dt = function (w) {
      return w ? (w.d.getMonth() + 1) + '/' + w.d.getDate() + '(' + WD[w.d.getDay()] + ') ' + TIME_OF[a.targetEl] : '다음 창 계산 중';
    };
    if (id === 'kakao-timing') {
      return [
        '<b>' + dt(w1) + '</b> — 보내기 좋은 첫 번째 창',
        '<b>' + dt(w2) + '</b> — 답이 없을 때만 쓰는 두 번째 창',
        '<b>피해야 할 시간</b> — 밤 11시 이후 · ' + esc(ATYPES[state.exType].name) + '에게는 특히',
        '<b>2차 연락 규칙</b> — 첫 연락 후 48시간, 딱 한 번'
      ];
    }
    if (id === 'reply-script') {
      return [
        '<b>1턴</b> — ' + esc(a.replies[0].label) + '로 받아주고, 질문은 하나만',
        '<b>2턴</b> — “ㅇㅇ”처럼 짧게 답했을 때 대화를 여는 한 문장',
        '<b>3턴</b> — 만남을 제안해도 되는 신호와 타이밍',
        '<b>금지 표현</b> — 이 조합에서 관계를 닫는 말 5가지'
      ];
    }
    return [
      '<b>D+3</b> — ' + dt(w1) + '에 한 번',
      '<b>D+14</b> — 기다리는 구간, 대신 준비할 것',
      '<b>D+30</b> — 답이 없을 때 정리하는 문장',
      '<b>재회 후</b> — 같은 자리로 돌아가지 않는 규칙 5가지'
    ];
  }

  function premiumSheetHTML(it) {
    const wishes = store.get('rt.v1.wishlist', []);
    const notified = (Array.isArray(wishes) ? wishes : []).indexOf(it.id) !== -1;
    const cfg = DASIURI_PREMIUM_CONFIG;
    let cta;
    if (cfg.enabled && cfg.checkoutUrl) {
      cta = '<a class="cta small pm-cta" id="pmBuy" href="' + esc(cfg.checkoutUrl) + '" target="_blank" rel="noopener">' + esc(it.name) + ' 열기</a>';
    } else {
      cta = '<button type="button" class="cta small pm-cta" id="pmNotify" data-id="' + it.id + '"' + (notified ? ' disabled' : '') + '>' +
        (notified ? '신청됨 · 이 기기에 저장' : '출시 알림 신청') + '</button>';
    }
    return '<p class="mono tiny" style="color:var(--gold);letter-spacing:.24em">' + esc(it.kind) + ' · DEEP READING</p>' +
      '<h2 id="pmTitle">' + esc(it.name) + '</h2>' +
      '<div class="pm-price"><b>' + it.price.toLocaleString('ko-KR') + '원</b><span>출시 예정 · 결제 없음</span></div>' +
      '<p class="pm-desc">' + esc(it.desc) + '</p>' +
      '<ul class="pm-list">' + it.includes.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<div class="pm-lock"><div class="pm-lock-in">' +
        premiumPreview(analysis, it.id).map(function (p) { return '<p>' + p + '</p>'; }).join('') +
      '</div><div class="pm-lock-veil"><span>✦</span>PREVIEW</div></div>' +
      cta +
      '<p class="pm-note" id="pmNote">' + (notified
        ? '출시 알림을 이 기기에 적어뒀어요. 실제 발송은 준비가 끝나면 연결돼요.'
        : '지금은 결제가 일어나지 않아요. 신청은 이 기기에만 저장되고, 실제 알림 발송은 준비 중이에요.') + '</p>';
  }

  function openPremium(id) {
    if (!analysis) return;
    const it = PREMIUM_BY_ID[id];
    if (!it) return;
    const body = $('#premiumBody');
    if (!body) return;
    body.innerHTML = premiumSheetHTML(it);
    showSheet('premiumSheet');
  }

  function notifyPremium(id) {
    const wishes = store.get('rt.v1.wishlist', []);
    const arr = Array.isArray(wishes) ? wishes : [];
    if (arr.indexOf(id) === -1) arr.unshift(id);
    store.set('rt.v1.wishlist', arr.slice(0, 20));
    const btn = $('#pmNotify');
    if (btn) { btn.textContent = '신청됨 · 이 기기에 저장'; btn.disabled = true; }
    const note = $('#pmNote');
    if (note) note.textContent = '출시 알림을 이 기기에 적어뒀어요. 실제 발송은 준비가 끝나면 연결돼요.';
    toast('출시 알림을 이 기기에 적어뒀어요');
  }

  function exposePremium() {
    try {
      window.DASIURI_PREMIUM_CONFIG = DASIURI_PREMIUM_CONFIG;
      window.DASIURI_PREMIUM = {
        config: DASIURI_PREMIUM_CONFIG,
        items: PREMIUM_ITEMS,
        open: openPremium,
        notify: notifyPremium,
        ready: function () { return !!DASIURI_PREMIUM_CONFIG.enabled; }
      };
    } catch (e) {}
  }

  function elBars(counts) {
    return '<div class="el-bars">' + ELEMENTS.map((e) => {
      const n = counts[e];
      /* 6칸 중 최대 4칸까지 차므로 4를 기준으로 시각화(0은 비움) */
      const h = n === 0 ? 0 : Math.max(12, Math.round((n / 4) * 100));
      return '<div class="el">' +
        '<div class="el-name" style="color:' + EL_COLOR[e] + '">' + e + '</div>' +
        '<div class="el-track"><div class="el-fill" data-h="' + h + '" style="height:0%;background:linear-gradient(180deg,' + EL_COLOR[e] + ',#D9AFB0)"></div></div>' +
        '<div class="el-n">' + n + '</div>' +
      '</div>';
    }).join('') + '</div>';
  }

  function pillarsHTML(s, who) {
    const ds = STEMS[s.pillars[2].s];
    return '<div class="pillar"><span class="who">' + who + '</span>' +
      s.pillars.map((p) => '<span class="p-pill">' + STEMS[p.s].c + BRANCHES[p.b].c + '</span>').join('') +
      '<span class="p-tag">일간 ' + ds.c + ' · ' + ds.el + '</span></div>';
  }

  function sectionSaju(a) {
    const hasEx = !!a.ex;
    let html = '<article class="rsec">' +
      '<div class="rsec-top"><span class="rsec-no">Ⅰ</span><div><p class="mono tiny">SAJU · FIVE ELEMENTS</p><h3>사주 오행 궁합</h3></div></div>' +
      '<div class="pillars">' + pillarsHTML(a.me, '나') + (hasEx ? pillarsHTML(a.ex, '상대') : '') + '</div>' +
      '<div class="sub"><p class="sub-label">오행의 분포</p>' +
        '<div class="el-grid' + (hasEx ? '' : ' solo') + '">' +
          '<div><p class="el-cap">나</p>' + elBars(a.me.counts) + '</div>' +
          (hasEx ? '<div><p class="el-cap">상대</p>' + elBars(a.ex.counts) + '</div>' : '') +
        '</div></div>';

    if (hasEx) {
      html += '<div class="sub"><p class="sub-label">궁합 ' + a.cmp.score + ' / 100 · ' + compatBand(a.cmp.score) + '</p>' +
        '<p class="body">' + a.cmp.notes.map((n) => n.t).join('. ') + '.</p>' +
        '<p class="body">' + (a.cmp.score >= 64
          ? '기운이 서로를 살리는 쪽이라, 다시 만나면 예전보다 편안해질 수 있어요. 다만 편안함이 곧 설렘은 아니라는 것만 기억하세요.'
          : a.cmp.score >= 50
            ? '닮은 점과 부딪히는 점이 반씩이에요. 끌림은 분명하지만, 같은 자리에서 반복해서 다투던 이유도 사주에 적혀 있어요.'
            : '기운이 서로를 누르는 자리가 있어요. 관계가 어려웠던 게 마음만의 문제는 아니었어요. 이번엔 서로의 속도를 존중하는 게 관건입니다.') + '</p></div>';
    } else {
      html += '<p class="body">상대 생일을 몰라도 괜찮아요. 나의 사주만으로도 지금 필요한 기운과 연락의 방향은 읽을 수 있어요.</p>';
    }

    html += '<div class="sub"><p class="sub-label">나의 연애 기질 · ' + a.me.dominant + josa(a.me.dominant, '이', '가') + ' 강한 사주</p>' +
      '<p class="body">' + EL_TRAIT[a.me.dominant] + (a.me.lacking.length ? ' ' + elLackNote(a.me.lacking[0]) : '') + '</p></div>';

    if (hasEx) {
      html += '<div class="sub"><p class="sub-label">그 사람의 연애 기질 · ' + a.ex.dominant + josa(a.ex.dominant, '이', '가') + ' 강한 사주</p>' +
        '<p class="body">' + EL_TRAIT[a.ex.dominant] + ' 지금 상대에게 필요한 건 자극이 아니라 <b>' + (a.ex.lacking[0] || a.ex.dominant) + '의 기운</b>이에요.</p></div>';
    }

    html += '<div class="sub"><p class="sub-label">다음 연락 운</p>' +
      '<ul class="win-list">' + a.windows.map((w) => {
        const d = w.d;
        const what = w.strong
          ? '<b>' + a.targetEl + '의 기운이 가득한 날</b>'
          : '<b>' + w.el + josa(w.el, '이', '가') + ' ' + a.targetEl + josa(a.targetEl, '을', '를') + ' 살리는 날</b>';
        return '<li><span class="win-date">' + (d.getMonth() + 1) + '/' + d.getDate() + '(' + WD[d.getDay()] + ')</span>' +
          '<span class="win-txt">' + what + ' · ' + TIME_OF[a.targetEl] + '</span></li>';
      }).join('') + '</ul>' +
      '<p class="body" style="margin-top:12px">' + (hasEx ? '상대에게 부족한 ' + a.targetEl + '의 기운이 차는 날' : '내게 부족한 ' + a.targetEl + '의 기운이 차는 날') + '이에요. 연락은 이 날 중 하루, 한 번만. 답이 없으면 다음 창까지 기다리는 게 이 사주의 규칙이에요.</p>' +
    '</div></article>';

    return html;
  }

  function sectionTalk(a) {
    const p = a.prof;
    return '<article class="rsec">' +
      '<div class="rsec-top"><span class="rsec-no">Ⅱ</span><div><p class="mono tiny">KAKAO · TEXT PSYCHOLOGY</p><h3>카톡 말투 심리 분석</h3></div></div>' +
      '<div class="metrics">' +
        '<div class="metric"><b>' + p.len + '</b><span>글자 수</span></div>' +
        '<div class="metric"><b>' + p.q + '</b><span>물음표</span></div>' +
        '<div class="metric"><b>' + p.kw.length + '</b><span>감정 표현</span></div>' +
        '<div class="metric"><b>' + ((state.time && state.time !== '모름') ? state.time : '—') + '</b><span>온 시간</span></div>' +
      '</div>' +
      '<span class="pattern-tag">' + p.pattern + ' · ' + p.patternDesc + '</span>' +
      '<p class="body">' + p.p1 + '</p>' +
      '<p class="body">' + p.p2 + '</p>' +
      '<p class="body">' + p.p3 + '</p>' +
      (p.kw.length ? '<div class="sub"><p class="sub-label">문장에서 읽힌 것</p><ul class="rlist">' +
        p.kw.map((k) => '<li><b>' + k.k + '</b></li>').join('') + '</ul></div>' : '') +
    '</article>';
  }

  function sectionAttach(a) {
    const d = DEFENSE[state.exType] || DEFENSE.avoidant;
    const mp = MYPATTERN[state.meType] || MYPATTERN.anxious;
    return '<article class="rsec">' +
      '<div class="rsec-top"><span class="rsec-no">Ⅲ</span><div><p class="mono tiny">ATTACHMENT · DEFENSE</p><h3>애착유형 심층</h3></div></div>' +
      '<div class="defense"><p class="d-label">전남친 · ' + ATYPES[state.exType].name + '</p><p>' + d.text + '</p></div>' +
      '<div class="sub"><p class="sub-label">내가 반복하는 패턴 · ' + ATYPES[state.meType].name + '</p><p class="body">' + mp + '</p></div>' +
      '<div class="sub"><p class="sub-label">이 조합에서 조심할 것</p><ul class="rlist">' +
        '<li>' + a.combo.advice + '</li>' +
        '<li><b>' + ATYPES[state.exType].name + '에게는</b> ' + (state.exType === 'avoidant' ? '답장을 재촉하는 말이 가장 큰 부담이에요. 질문은 하나로 줄이세요.' : state.exType === 'anxious' ? '애매한 표현이 가장 큰 상처예요. “나중에” 대신 구체적인 시간을 주세요.' : state.exType === 'fearful' ? '감정의 크기를 키우는 말은 도망가게 해요. 사실과 농담으로 접근하세요.' : '돌려 말하면 신뢰를 잃어요. 원하는 것을 한 문장으로 말하세요.') + '</li>' +
        '<li><b>나에게는</b> ' + (state.meType === 'anxious' ? '답장을 기다리는 시간을 내 일로 채우는 게 전략이에요.' : state.meType === 'avoidant' ? '결론을 미루는 대신 진행 상황을 한 줄이라도 알려주세요.' : state.meType === 'fearful' ? '완벽한 문장을 기다리지 말고 짧게라도 먼저 보내세요.' : '결론을 서두르지 말고 상대가 말할 틈을 남겨두세요.') + '</li>' +
      '</ul></div>' +
    '</article>';
  }

  function sectionReplies(a) {
    return '<article class="rsec">' +
      '<div class="rsec-top"><span class="rsec-no">Ⅳ</span><div><p class="mono tiny">REPLY · THREE TONES</p><h3>맞춤형 답장 3종</h3></div></div>' +
      '<p class="body"><b>' + ATYPES[state.exType].name + '에게 맞는 톤</b> — ' + a.tone.rule + '. ' + a.tone.note + '</p>' +
      a.replies.map((r, i) =>
        '<div class="reply"><div class="reply-top"><span class="reply-tag"><i>0' + (i + 1) + '</i>' + r.label + '</span>' +
        '<button type="button" class="copy-btn" data-copy="' + i + '">복사</button></div>' +
        '<p class="reply-text">' + esc(r.text) + '</p>' +
        '<p class="reply-why">' + r.why + '</p></div>'
      ).join('') +
      '<div class="timing"><p class="sub-label">추천 답장 타이밍</p>' +
        '<p class="timing-main">' + (TIMING[state.exType] || TIMING.avoidant).main + '</p>' +
        '<p class="timing-why">' + (TIMING[state.exType] || TIMING.avoidant).why +
          (state.time === '새벽' ? ' 새벽에 받았다면, 답장은 아침에 보내는 게 훨씬 유리해요.' : state.time === '밤' ? ' 밤에 받았다면 답장은 다음 날 오전이 안전해요.' : '') + '</p></div>' +
      '<div class="sub"><p class="sub-label">보내기 전 체크</p><ul class="rlist">' +
        '<li>상대가 쓴 길이보다 <b>짧게</b> 쓰세요.</li>' +
        '<li>질문은 <b>하나 이하</b>. 답을 강요하는 문장은 지우세요.</li>' +
        '<li>보내기 전에 <b>한 번만</b> 다시 읽고, 고치지 마세요.</li>' +
      '</ul></div>' +
    '</article>';
  }

  function sectionNext(a) {
    const t = a.temp;
    let d3, d14, d30;
    if (t >= 60) {
      d3 = '한 번의 대화를 제안해도 좋아요. 다만 만남보다 <b>통화 10분</b>부터. 얼굴은 그다음이에요.';
    } else if (t >= 45) {
      d3 = '연락은 한 번, 짧게. 답이 없으면 <b>두 번은 보내지 마세요.</b> 그 침묵이 다음 창을 만들어요.';
    } else {
      d3 = '지금은 보내지 않는 것도 전략이에요. 대신 <b>내 근황</b>을 하나 만들어두세요. 그게 다음 연락의 재료가 돼요.';
    }
    if (state.exType === 'avoidant') {
      d14 = '부담 없는 접점 하나(정보·안부). 상대가 답하면 <b>거기서 멈추세요.</b> 더 이어가면 닫혀요.';
    } else if (state.exType === 'anxious') {
      d14 = '확실한 온기 한 번. “읽었어, 반가웠어”를 <b>먼저</b> 말해주세요. 그 한 줄이 상대를 안정시켜요.';
    } else if (state.exType === 'fearful') {
      d14 = '가벼운 만남의 명분 하나. 감정 이야기는 <b>꺼내지 마세요.</b> 즐거웠다는 기억만 남기면 됩니다.';
    } else {
      d14 = '솔직한 대화 한 번. 결론을 정하지 말고 <b>“그때 우리가 못 한 말”</b>부터 꺼내보세요.';
    }
    if (t >= 75) d30 = '지금의 온도면 관계의 이름을 다시 붙여도 좋아요. 다만 <b>규칙</b>을 먼저 정하세요. 연락, 다툼, 혼자만의 시간.';
    else if (t >= 50) d30 = '이 시기엔 결론보다 <b>리듬</b>이에요. 일주일에 한두 번, 부담 없는 접점을 유지하면 온도가 유지됩니다.';
    else d30 = '30일 뒤에도 답이 없다면, 그건 당신의 부족함이 아니라 <b>상대의 선택</b>이에요. 그때는 정리하는 쪽이 당신을 살립니다.';

    return '<article class="rsec">' +
      '<div class="rsec-top"><span class="rsec-no">Ⅴ</span><div><p class="mono tiny">NEXT · 30 DAYS</p><h3>다음 30일의 리듬</h3></div></div>' +
      '<div class="next-list">' +
        '<div class="next-item"><span class="next-d">D+3</span><span class="next-t">' + d3 + '</span></div>' +
        '<div class="next-item"><span class="next-d">D+14</span><span class="next-t">' + d14 + '</span></div>' +
        '<div class="next-item"><span class="next-d">D+30</span><span class="next-t">' + d30 + '</span></div>' +
      '</div>' +
      '<p class="body" style="margin-top:14px">이 리포트는 타로·사주·애착유형을 조합한 <b>참고용 해석</b>이에요. 결론은 언제나 당신의 몫이에요.</p>' +
    '</article>';
  }

  function summaryHTML(a) {
    const w = a.windows[0];
    const dateStr = w ? (w.d.getMonth() + 1) + '/' + w.d.getDate() + '(' + WD[w.d.getDay()] + ')' : '';
    const canShare = !!navigator.share;
    return '<div class="sharecard" id="shareCard">' +
      '<div class="sharecard-top"><p class="sec-label">ONE-LINE SUMMARY</p>' +
        '<span class="mono tiny muted">' + a.temp + '% · ' + esc(a.band.band) + '</span></div>' +
      '<p class="sharecard-quote">' + esc(a.mind[0] || a.combo.mind) + '</p>' +
      '<div class="sharecard-meta">' +
        '<span>' + esc(a.card.ko) + ' · ' + esc(a.card.key) + '</span>' +
        '<span>' + esc(ATYPES[state.meType].name) + ' × ' + esc(ATYPES[state.exType].name) + '</span>' +
        (dateStr ? '<span>연락 운 ' + dateStr + '</span>' : '') +
      '</div>' +
      '<div class="share-btns">' +
        '<button type="button" class="copy-btn primary" id="shareBtn">공유하기</button>' +
        '<button type="button" class="copy-btn" id="summaryCopyBtn">요약 복사</button>' +
      '</div>' +
      '<p class="share-note">' + (canShare ? '카톡·메시지로 바로 보낼 수 있어요' : '공유 문구를 복사해 어디든 붙여넣을 수 있어요') + '</p>' +
    '</div>';
  }

  function summaryText(a, withUrl) {
    const w = a.windows[0];
    const lines = [
      '✦ 다시, 우리 — 재회 리딩',
      '재회 온도 ' + a.temp + '% · ' + a.band.band,
      '카드 · ' + a.card.ko + ' (' + a.card.en + ') — ' + a.card.key,
      '조합 · ' + ATYPES[state.meType].name + ' × ' + ATYPES[state.exType].name,
      '한 줄 · ' + (a.mind[0] || a.combo.mind),
      (w ? '다음 연락 운 · ' + (w.d.getMonth() + 1) + '/' + w.d.getDate() + '(' + WD[w.d.getDay()] + ') ' + TIME_OF[a.targetEl] : ''),
      '추천 답장 · ' + a.replies[0].text
    ];
    if (withUrl !== false) lines.push(CANON);
    return lines.filter(Boolean).join('\n');
  }

  async function shareResult() {
    if (!analysis) return;
    const text = summaryText(analysis, false);
    if (navigator.share) {
      try {
        await navigator.share({ title: SHARE_TITLE, text: text, url: CANON });
        toast('공유 창을 열었어요');
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    copyThen(text + '\n' + CANON, '공유 문구를 복사했어요 · 카톡에 붙여넣기 해주세요');
  }

  function renderResult(save) {
    analysis = buildAnalysis();
    const a = analysis;
    const now = new Date();
    const dateLabel = now.getFullYear() + '.' + pad(now.getMonth() + 1) + '.' + pad(now.getDate()) + ' · ' + WD[now.getDay()] + '요일';

    $('#resultBody').innerHTML =
      '<div class="res-head">' +
        '<p class="eyebrow">YOUR READING</p>' +
        '<h2 class="display" id="resultTitle">두 사람의 지금</h2>' +
        '<div class="res-date">' + dateLabel + ' · ' + esc(state.reason) + ' · ' + esc(state.gap) + '</div>' +
      '</div>' +
      summaryHTML(a) +
      gaugeHTML(a) + cardShowHTML(a) + comboHTML(a) + mindHTML(a) +
      '<section class="report is-in" id="report">' +
        sectionSaju(a) + sectionTalk(a) + sectionAttach(a) + sectionReplies(a) + sectionNext(a) +
        '<p class="fine">입력한 값은 이 기기에만 저장돼요 · 다시 열면 최근 분석에서 볼 수 있어요</p>' +
      '</section>' +
      premiumHTML(a);

    animateGauge(a.temp);
    revealFills();
    if (save !== false) saveAnalysis(a);
  }

  function revealFills() {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        $$('.el-fill').forEach(function (f) {
          f.style.height = (f.getAttribute('data-h') || 0) + '%';
        });
      });
    });
  }

  function animateGauge(temp) {
    const arc = $('#tempArc');
    const num = $('#tempNo');
    if (arc) {
      const len = 289;
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          arc.style.strokeDashoffset = String(len - (len * temp) / 100);
        });
      });
    }
    if (num) {
      const start = performance.now();
      const dur = 1400;
      function step(t) {
        const k = Math.min(1, (t - start) / dur);
        const eased = 1 - Math.pow(1 - k, 3);
        num.textContent = String(Math.round(temp * eased));
        if (k < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
  }

  /* (v2) 풀 리포트는 무료로 바로 열립니다 — 잠금 게이트는 심층 리딩 티저로 이동 */

  /* ============================================================
     최근 분석 저장
     ============================================================ */
  const HKEY = 'rt.v1.index';
  const akey = (id) => 'rt.v1.a.' + id;

  function saveAnalysis(a) {
    const id = String(Date.now());
    const rec = {
      id: id, ts: Date.now(),
      state: JSON.parse(JSON.stringify(state)),
      card: a.card.id,
      cardKo: a.card.ko,
      temp: a.temp,
      title: ATYPES[state.meType].name + ' × ' + ATYPES[state.exType].name,
      sub: state.reason + ' · ' + state.gap
    };
    store.set(akey(id), rec);
    const idx = store.get(HKEY, []);
    idx.unshift(id);
    const keep = idx.slice(0, 8);
    idx.slice(8).forEach((old) => store.del(akey(old)));
    store.set(HKEY, keep);
  }

  function historyList() {
    const idx = store.get(HKEY, []);
    return idx.map((id) => store.get(akey(id), null)).filter(Boolean);
  }

  function openHistory() {
    const rows = historyList();
    const body = $('#histBody');
    body.innerHTML = '<p class="mono tiny" style="color:var(--gold);letter-spacing:.24em">SAVED READINGS</p>' +
      '<h2 id="histTitle">최근 분석</h2>' +
      (rows.length
        ? '<p class="lede-sm">탭하면 그때의 리포트를 다시 열어요.</p><div id="histList">' + rows.map((r) =>
            '<div class="hist-row" data-id="' + r.id + '">' +
              '<button type="button" class="hist-main"><b>' + esc(r.title) + (r.cardKo ? ' · ' + esc(r.cardKo) : '') + '</b>' +
              '<span>' + fmtDate(r.ts) + ' · ' + esc(r.sub || '') + '</span></button>' +
              '<span class="hist-temp">' + r.temp + '<small>%</small></span>' +
              '<button type="button" class="hist-del" data-del="' + r.id + '" aria-label="삭제">✕</button>' +
            '</div>'
          ).join('') + '</div>'
        : '<p class="empty">아직 분석 내역이 없어요.<br>카드를 뽑으면 여기에 조용히 쌓여요.</p>');
    showSheet('historySheet');
  }

  function fmtDate(ts) {
    const d = new Date(ts);
    return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function loadRecord(id) {
    const rec = store.get(akey(id), null);
    if (!rec) return;
    Object.keys(state).forEach((k) => { state[k] = rec.state[k]; });
    analysisCard = CARDS.find((c) => c.id === rec.card) || CARDS[0];
    syncForm();
    hideSheets();
    renderResult(false);
    setView('result');
    toast('저장된 분석을 열었어요');
  }

  function deleteRecord(id) {
    store.del(akey(id));
    const idx = store.get(HKEY, []).filter((x) => x !== id);
    store.set(HKEY, idx);
    openHistory();
  }

  /* ============================================================
     애착유형 빠른 진단
     ============================================================ */
  let quizIdx = 0;
  let quizScore = null;

  function openQuiz() {
    quizIdx = 0;
    quizScore = { secure: 0, anxious: 0, avoidant: 0, fearful: 0 };
    renderQuiz();
    showSheet('quizSheet');
  }

  function renderQuiz() {
    const body = $('#quizBody');
    if (quizIdx < QUIZ.length) {
      const q = QUIZ[quizIdx];
      body.innerHTML =
        '<p class="mono tiny" style="color:var(--gold);letter-spacing:.24em">QUICK TEST · ' + (quizIdx + 1) + ' / 3</p>' +
        '<h2 id="quizTitle">애착유형 3문항</h2>' +
        '<div class="quiz-dots">' + QUIZ.map((_, i) => '<i class="' + (i <= quizIdx ? 'on' : '') + '"></i>').join('') + '</div>' +
        '<p class="quiz-q">' + q.q + '</p>' +
        q.opts.map((o, i) => '<button type="button" class="quiz-opt" data-v="' + o.v + '"><i>0' + (i + 1) + '</i><span>' + o.t + '</span></button>').join('');
    } else {
      let best = 'secure';
      ATYPE_ORDER.forEach((k) => { if (quizScore[k] > quizScore[best]) best = k; });
      body.innerHTML =
        '<p class="mono tiny" style="color:var(--gold);letter-spacing:.24em">RESULT</p>' +
        '<h2 id="quizTitle">당신의 애착유형</h2>' +
        '<div class="quiz-res"><p class="qr-sub">' + ATYPES[best].en + '</p>' +
          '<p class="qr-name">' + ATYPES[best].name + '</p>' +
          '<p>' + ATYPES[best].long + '</p>' +
          '<button type="button" class="cta small" data-pick="' + best + '">이 유형으로 선택</button>' +
        '</div>' +
        '<p class="empty" style="text-align:left;padding:14px 2px 0">정확한 진단은 전문 검사를 권해요. 이 테스트는 대화를 시작하기 위한 가벼운 참고예요.</p>';
    }
  }

  /* ============================================================
     시트 · 토스트
     ============================================================ */
  function showSheet(id) {
    const s = document.getElementById(id);
    if (!s) return;
    s.hidden = false;
    document.body.style.overflow = 'hidden';
    document.body.classList.add('sheet-open');
    updateSticky();
  }
  function hideSheets() {
    $$('.sheet').forEach(function (s) { s.hidden = true; });
    document.body.style.overflow = '';
    document.body.classList.remove('sheet-open');
    updateSticky();
  }

  let toastTimer = null;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, 2100);
  }

  /* ============================================================
     복사 — 유튜브/카톡 인앱 브라우저 대응 3단계
     1) navigator.clipboard  2) textarea + execCommand  3) 수동 복사 시트
     ============================================================ */
  function legacyCopy(text) {
    let ok = false;
    let ta = null;
    let sel = null;
    let saved = null;
    try {
      sel = document.getSelection();
      saved = sel && sel.rangeCount ? sel.getRangeAt(0) : null;
    } catch (e) {}
    try {
      ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.setAttribute('aria-hidden', 'true');
      ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;padding:0;border:0;outline:0;opacity:0;font-size:16px;z-index:-1;';
      document.body.appendChild(ta);
      ta.focus({ preventScroll: true });
      ta.select();
      ta.setSelectionRange(0, text.length);
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    try { if (ta && ta.parentNode) ta.parentNode.removeChild(ta); } catch (e) {}
    try { if (saved && sel) { sel.removeAllRanges(); sel.addRange(saved); } } catch (e) {}
    return ok;
  }

  async function copyText(text) {
    const t = String(text == null ? '' : text);
    if (!t) return false;
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(t);
        return true;
      } catch (e) {}
    }
    if (legacyCopy(t)) return true;
    /* 마지막 시도 — 포커스가 풀렸을 수 있어 한 번 더 */
    try { return legacyCopy(t); } catch (e) { return false; }
  }

  async function copyThen(text, okMsg, failMsg) {
    const ok = await copyText(text);
    if (ok) {
      toast(okMsg || '복사했어요');
      return true;
    }
    openCopySheet(text);
    toast(failMsg || '자동 복사가 막혀 있어요 · 길게 눌러 복사해 주세요');
    return false;
  }

  function openCopySheet(text) {
    const ta = $('#copyArea');
    if (!ta) return;
    ta.value = text;
    showSheet('copySheet');
    setTimeout(function () {
      try {
        ta.focus({ preventScroll: true });
        ta.select();
        ta.setSelectionRange(0, ta.value.length);
      } catch (e) {}
    }, 280);
  }

  function selectNode(node) {
    try {
      const r = document.createRange();
      r.selectNodeContents(node);
      const s = window.getSelection();
      s.removeAllRanges();
      s.addRange(r);
    } catch (e) {}
  }

  /* ============================================================
     검증 · 시작
     ============================================================ */
  function validate() {
    const miss = [];
    if (!state.meBirth) miss.push('나의 생년월일');
    if (!state.noEx && !state.exBirth) miss.push('전남친 생년월일 (모르면 체크)');
    if (!state.reason) miss.push('이별 사유');
    if (!state.gap) miss.push('헤어진 기간');
    if (!state.meType) miss.push('나의 애착유형');
    if (!state.exType) miss.push('전남친 애착유형');
    if (!(state.msg || '').trim()) miss.push('마지막 카톡');
    return miss;
  }

  function onStart(e) {
    if (e) e.preventDefault();
    const miss = validate();
    const alert = $('#formAlert');
    if (miss.length) {
      alert.hidden = false;
      alert.textContent = '조금만 더 알려주세요 — ' + miss.join(', ');
      alert.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'center' });
      const focusMap = {
        '나의 생년월일': '#meBirth',
        '전남친 생년월일 (모르면 체크)': '#exBirth',
        '이별 사유': '#reasonChips .chip',
        '헤어진 기간': '#gapChips .chip',
        '나의 애착유형': '#meTypes .atype',
        '전남친 애착유형': '#exTypes .atype',
        '마지막 카톡': '#msg'
      };
      const target = focusMap[miss[0]];
      const el = target ? document.querySelector(target) : null;
      if (el) {
        setTimeout(function () { try { el.focus({ preventScroll: true }); } catch (err) {} }, 260);
      }
      return;
    }
    alert.hidden = true;
    saveDraft();
    renderDeck();
    setView('cards');
  }

  function bind() {
    initChips($('#reasonChips'), REASONS, 'reason');
    initChips($('#gapChips'), GAPS, 'gap');
    initChips($('#timeChips'), TIMES, 'time');
    initTypes($('#meTypes'), 'meType');
    initTypes($('#exTypes'), 'exType');

    $('#meBirth').addEventListener('change', function (e) { state.meBirth = e.target.value; saveDraft(); });
    $('#exBirth').addEventListener('change', function (e) { state.exBirth = e.target.value; saveDraft(); });
    $('#noEx').addEventListener('change', function (e) {
      state.noEx = e.target.checked;
      $('#exBirthField').style.opacity = state.noEx ? '.4' : '1';
      saveDraft();
    });
    $('#msg').addEventListener('input', function (e) {
      state.msg = e.target.value;
      $('#msgCount').textContent = state.msg.replace(/\s/g, '').length + '자';
      saveDraft();
    });
    $('#form').addEventListener('submit', onStart);

    $('#quizBtn').addEventListener('click', openQuiz);
    $('#quizClose').addEventListener('click', hideSheets);
    $('#histClose').addEventListener('click', hideSheets);
    $('#historyBtn').addEventListener('click', openHistory);

    $('#quizBody').addEventListener('click', function (e) {
      const opt = e.target.closest('.quiz-opt');
      if (opt) {
        quizScore[opt.getAttribute('data-v')]++;
        quizIdx++;
        renderQuiz();
        return;
      }
      const pick = e.target.closest('[data-pick]');
      if (pick) {
        state.meType = pick.getAttribute('data-pick');
        syncTypes();
        saveDraft();
        hideSheets();
        toast('나의 유형을 ' + ATYPES[state.meType].name + '으로 선택했어요');
      }
    });

    $('#histBody').addEventListener('click', function (e) {
      const del = e.target.closest('.hist-del');
      if (del) { deleteRecord(del.getAttribute('data-del')); return; }
      const main = e.target.closest('.hist-main');
      if (main) {
        const row = main.closest('.hist-row');
        if (row) loadRecord(row.getAttribute('data-id'));
      }
    });

    $('#deck').addEventListener('click', function (e) {
      const b = e.target.closest('.tcard');
      if (!b) return;
      chooseCard(+b.getAttribute('data-i'), b);
    });

    $('#backToInput').addEventListener('click', function () { setView('input'); });
    $('#shuffleBtn').addEventListener('click', function () { renderDeck(); toast('카드를 다시 섞었어요'); });
    $('#editBtn').addEventListener('click', function () { setView('input'); });
    $('#againBtn').addEventListener('click', function () { renderDeck(); setView('cards'); });

    $('#resultBody').addEventListener('click', function (e) {
      const pre = e.target.closest('[data-premium]');
      if (pre) { openPremium(pre.getAttribute('data-premium')); return; }
      const shareB = e.target.closest('#shareBtn');
      if (shareB) { shareResult(); return; }
      const sumB = e.target.closest('#summaryCopyBtn');
      if (sumB && analysis) { copyThen(summaryText(analysis), '요약을 복사했어요'); return; }
      const cb = e.target.closest('.copy-btn[data-copy]');
      if (cb && analysis) {
        const i = +cb.getAttribute('data-copy');
        const text = analysis.replies[i].text;
        copyText(text).then(function (ok) {
          const old = cb.textContent;
          if (ok) {
            cb.textContent = '복사됨';
            cb.classList.add('is-done');
            toast('답장을 복사했어요');
          } else {
            cb.textContent = '길게 눌러 복사';
            openCopySheet(text);
            toast('자동 복사가 막혀 있어요 · 길게 눌러 주세요');
          }
          setTimeout(function () { cb.textContent = old; cb.classList.remove('is-done'); }, 1900);
        });
      }
    });

    ['quizSheet', 'historySheet'].forEach(function (id) {
      const s = document.getElementById(id);
      s.addEventListener('click', function (e) { if (e.target === s) hideSheets(); });
    });

    const lp = $('#luckyPick');
    if (lp) lp.addEventListener('click', luckyPick);

    const pc = $('#premiumClose');
    if (pc) pc.addEventListener('click', hideSheets);
    const cc = $('#copyClose');
    if (cc) cc.addEventListener('click', hideSheets);
    const cr = $('#copyRetry');
    if (cr) cr.addEventListener('click', function () {
      const ta = $('#copyArea');
      if (!ta) return;
      copyText(ta.value).then(function (ok) {
        if (ok) { hideSheets(); toast('복사했어요'); }
        else toast('이번에도 막혔어요 · 문장을 길게 눌러 주세요');
      });
    });
    const pbody = $('#premiumBody');
    if (pbody) pbody.addEventListener('click', function (e) {
      const nb = e.target.closest('#pmNotify');
      if (nb) notifyPremium(nb.getAttribute('data-id'));
    });

    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hideSheets(); });
  }

  /* ============================================================
     이어서 하기 · 인앱 브라우저 안내
     ============================================================ */
  function initResume() {
    const banner = $('#resumeBanner');
    if (!banner) return;
    const has = !!(state.meBirth || state.exBirth || state.reason || state.gap ||
      state.meType || state.exType || (state.msg || '').trim());
    if (!has) { banner.hidden = true; return; }
    banner.hidden = false;
    const go = $('#resumeGo'), reset = $('#resumeReset');
    if (go) go.addEventListener('click', function () {
      banner.hidden = true;
      const f = $('#form');
      if (f && f.scrollIntoView) f.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
    });
    if (reset) reset.addEventListener('click', function () {
      Object.keys(state).forEach(function (k) { state[k] = k === 'noEx' ? false : ''; });
      saveDraft();
      syncForm();
      banner.hidden = true;
      toast('새로 시작할게요');
    });
  }

  function initWebviewTip() {
    const tip = $('#webviewTip');
    if (!tip || !IS_INAPP) return;
    if (sget.get('rt.v1.tipclosed', false)) return;
    tip.hidden = false;
    const x = $('#webviewTipClose');
    if (x) x.addEventListener('click', function () {
      tip.hidden = true;
      sget.set('rt.v1.tipclosed', true);
      setTimeout(updateSticky, 60);
    });
  }

  function init() {
    bind();
    initPresets();
    initResume();
    initWebviewTip();
    initSticky();
    updateReadiness();
    exposePremium();
    const today = new Date();
    const iso = today.getFullYear() + '-' + pad(today.getMonth() + 1) + '-' + pad(today.getDate());
    ['meBirth', 'exBirth'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.setAttribute('max', iso);
    });
    syncForm();
    if (state.noEx) $('#exBirthField').style.opacity = '.4';
  }

  if (typeof document !== 'undefined' && document.getElementById) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }

  /* 테스트용 노출 */
  try {
    if (typeof globalThis !== 'undefined') {
      globalThis.RT = {
        sajuOf: sajuOf, compatOf: compatOf, analyzeMsg: analyzeMsg,
        jdn: jdn, buildAnalysis: buildAnalysis, state: state,
        setCard: function (c) { analysisCard = c; },
        cards: CARDS, combos: COMBOS, atypes: ATYPES, replies: REPLIES,
        premium: PREMIUM_ITEMS, premiumConfig: DASIURI_PREMIUM_CONFIG,
        summaryText: summaryText, openPremium: openPremium,
        copyText: copyText, setView: setView
      };
    }
  } catch (e) {}
})();
