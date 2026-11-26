// 검색엔진·AI 답변용 문장 — 지점·지역 데이터에 적힌 내용만으로 "바로 답이 되는" 문장을 만든다
// (지점 화면·지역 화면·테마 화면의 자주 묻는 질문, 한눈에 보기, 검색 설명, llms.txt 가 같이 써요)
// 데이터에 없는 내용은 지어내지 않아요. 값이 비어 있으면 그 질문은 빼요.
import { minPrice, bookTarget } from './seo.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
export const won = (n) => (n ? (n % 10000 === 0 ? `${n / 10000}만원` : `${(n / 10000).toFixed(1).replace(/\.0$/, '')}만원`) : '');
/** 7만원~9만원 → "7만~9만원" */
export function wonRange(a, b) {
  if (!a) return won(b);
  if (!b || a === b) return won(a);
  const x = won(a), y = won(b);
  return `${x.replace(/원$/, '')}~${y}`;
}
/** 지점 이름에서 끝의 "파티룸"을 뗀 것 */
export const nm = (s) => String(s.name || '').replace(/\s*파티룸$/, '').trim();

/** 받침에 맞는 조사 — josa('캐치볼', '은', '는') → '은' */
export function josa(word, withJong, noJong) {
  // 끝의 괄호 설명은 건너뛰고 앞말에 붙여요 — "신촌 5곳(레스텔, …)" → 곳
  const ch = String(word || '').trim().replace(/\([^()]*\)\s*$/, '').trim().slice(-1);
  const c = ch.charCodeAt(0);
  if (c >= 0xac00 && c <= 0xd7a3) return (c - 0xac00) % 28 ? withJong : noJong;
  if (/[013678]/.test(ch)) return withJong;
  if (/[2459]/.test(ch)) return noJong;
  return noJong;
}
const J = (w, a, b) => `${w}${josa(w, a, b)}`;
/** "…이에요/…예요" */
const eyo = (w) => `${w}${josa(w, '이에요', '예요')}`;

/** 화면에 보여도 되는 주소인지 (확인 중인 주소 표시는 빼요) */
export const addrOk = (s) => !!s.addr && !/확인|미정|\?/.test(s.addr);
/** "서울시 광진구 …" → 광진구, "경기 수원시 팔달구 …" → 수원시 */
export function locality(s) {
  if (!addrOk(s)) return '';
  const t = String(s.addr).split(/\s+/);
  for (let i = 1; i < Math.min(t.length, 4); i++) if (/^[가-힣]{1,6}(시|군|구)$/.test(t[i])) return t[i];
  return '';
}
/** 찾아오는 길 글에서 처음 나오는 역 이름 */
export function station(s) {
  const r = String((s.info || {}).route || '');
  for (const m of r.matchAll(/([가-힣0-9]{1,10}역)/g)) if (!/^(지역|구역|영역|전역|무역|역할)$/.test(m[1])) return m[1];
  return '';
}

/* ---------- 조건 (테마·지역 요약에서 같이 써요) ---------- */
const zone = (s, re) => ((s.feat || {}).zones || []).some((z) => re.test(z));
export const HAS = {
  karaoke: (s) => !!s.feat?.karaoke?.on,
  bbq: (s) => !!s.feat?.bbq?.on,
  pet: (s) => !!s.feat?.pet?.on,
  console: (s) => !!s.feat?.console,
  projector: (s) => !!s.feat?.projector,
  boardgame: (s) => ((s.feat || {}).games || []).length > 0,
  terrace: (s) => zone(s, /테라스|루프탑|베란다|전망대|옥상/),
  duplex: (s) => zone(s, /복층/),
  large: (s) => (s.max || 0) >= 20,
  small: (s) => (s.max || 0) > 0 && (s.max || 0) <= 10,
  sameday: (s) => /^당일 예약 가능/.test(String((s.info || {}).sameday || '')),
  // 건물·전용 주차가 되는 곳 (건물 주차가 안 된다고 적힌 곳, 근처 공영주차장만 안내하는 곳은 빼요)
  parking: (s) => {
    const t = String((s.info || {}).parking || '');
    if (!t || /건물 주차는 안|주차는 안 돼|주차 불가|주차할 수 없/.test(t)) return false;
    if (/^옆 건물/.test(t)) return false;
    return /무료|주차할 수 있어요|건물 (안|뒤편|지하|앞)|^건물 B\d|지상 \d|지정석|\d대/.test(t);
  },
  freeParking: (s) => HAS.parking(s) && /무료/.test(String((s.info || {}).parking || '')),
};

/* ---------- 요금 ---------- */
/** 패키지별 요금 한 줄씩 — "낮(12~17시) 7만~9만원" */
export function priceLines(s) {
  const out = [];
  const h = s.hourly;
  if (h && (h.p || []).some(Boolean)) {
    const ps = h.p.filter(Boolean);
    out.push(`1시간 ${wonRange(Math.min(...ps), Math.max(...ps))}${h.min ? `(최소 ${h.min}시간)` : ''}`);
  }
  for (const p of s.pkgs || []) {
    const ps = (p.p || []).filter(Boolean);
    if (!ps.length) continue;
    out.push(`${p.label}${p.hrs ? `(${p.hrs})` : ''} ${wonRange(Math.min(...ps), Math.max(...ps))}`);
  }
  return out;
}
const bookByHost = (s) => ((s.booking || {}).ways || []).length > 0;

/* ---------- 지점 한 곳 ---------- */
/** 검색 결과 설명 (지점 이름이 들어가서 지점마다 달라요, 155자 안쪽) */
export function roomDesc(s, feats) {
  const n = nm(s);
  const where = [`${s.region} ${locality(s) || s.area}`, station(s) ? `${station(s)} 근처` : ''].filter(Boolean).join(' ');
  const from = minPrice(s);
  const cap = s.base && s.max ? `기준 ${s.base}명·최대 ${s.max}명` : '';
  const head = `${J(n, '은', '는')} ${where}에 있는 파티룸이에요.`;
  const body = [cap, from ? `${won(from)}부터` : ''].filter(Boolean).join(', ');
  const f = (feats || []).slice(0, 4).join('·');
  const tail = bookByHost(s) ? '요금을 보고 호스트가 정한 방법으로 예약하세요.' : '요금을 확인하고 네이버 예약으로 바로 예약하세요.';
  let out = `${head} ${body ? body + '. ' : ''}${f ? f + '. ' : ''}${tail}`;
  if (out.length > 155) out = `${head} ${body ? body + '. ' : ''}${tail}`;
  return out.slice(0, 160);
}

/** 지점 자주 묻는 질문 — 데이터에 있는 내용만 [질문, 답] 으로 */
export function roomFaq(s) {
  const n = nm(s);
  const f = s.feat || {}, i = s.info || {};
  const out = [];
  if (s.base && s.max) out.push([`${J(n, '은', '는')} 몇 명까지 이용할 수 있나요?`, `기준 ${s.base}명, 최대 ${s.max}명까지 이용할 수 있어요.${s.addFeeLabel ? ` 기준 인원을 넘으면 ${J(s.addFeeLabel, '이', '가')} 추가돼요.` : ''}${i.size ? ` 공간은 ${eyo(i.size)}.` : ''}`]);
  const lines = priceLines(s);
  if (lines.length) out.push([`${n} 요금은 얼마예요?`, `기준 ${s.base || '-'}명 요금으로 ${lines.join(', ')}이에요. 월~목·금·토·일 요일마다 금액이 달라요. ${bookByHost(s) ? '최종 금액은 호스트의 예약 안내가 기준이에요.' : '최종 금액은 네이버 예약 화면이 기준이에요.'}`]);
  const bt = bookTarget(s);
  if (bookByHost(s)) out.push(['어떻게 예약하나요?', `이 지점은 호스트가 직접 운영해요. 지점 화면의 「예약하기」에 있는 방법(${((s.booking || {}).ways || []).map((w) => w.label || { naver: '네이버 예약', link: '예약 링크', phone: '전화', kakao: '카카오톡 채널', talk: '네이버 톡톡', insta: '인스타그램 DM', sms: '문자', form: '쏘플 문의' }[w.k] || '').filter(Boolean).join(', ')})으로 예약해요.`]);
  else if (bt) out.push(['어떻게 예약하나요?', '네이버 예약에서 날짜와 패키지를 골라 바로 예약하고 결제해요. 지점 화면의 「날짜 고르고 예약」에서 날짜를 누르면 네이버 예약으로 이어져요.']);
  if (i.parking) out.push(['주차할 수 있나요?', String(i.parking).trim()]);
  if (i.sameday) {
    const t = String(i.sameday);
    const a = /^당일 예약 가능/.test(t) ? '네, 당일 예약도 돼요. 빈 시간은 네이버 예약 화면에서 바로 확인할 수 있어요.'
      : /문의/.test(t) ? '당일 예약은 먼저 문의해 주시면 가능한지 알려 드려요.'
        : /불가/.test(t) ? '당일 예약은 받지 않아요.' : t;
    out.push(['당일 예약도 되나요?', a]);
  }
  if (f.karaoke?.on) {
    const note = String(f.karaoke.note || '노래방').trim();
    out.push(['노래방이 있나요?', `네, ${J(note, '이', '가')} 있어요.${i.noise ? ' ' + i.noise : ''}`]);
  } else if (i.noise) out.push(['소음 안내가 있나요?', i.noise]);
  if (f.bbq?.on) out.push(['바베큐를 할 수 있나요?', `네, 할 수 있어요${f.bbq.note ? `(${String(f.bbq.note).trim()})` : ''}.`]);
  if (f.pet?.on) out.push(['반려견과 함께 갈 수 있나요?', `네, 반려견과 함께 이용할 수 있어요${f.pet.note ? `(${String(f.pet.note).trim()})` : ''}.`]);
  const games = f.games || [];
  if (games.length) out.push(['보드게임이 있나요?', `${games.length}종이 있어요. ${games.slice(0, 8).join(', ')}${games.length > 8 ? ' 등' : ''}.`]);
  if (f.console || f.projector || f.tv) {
    const av = [f.tv ? 'TV' : '', f.console ? '게임기' : '', f.projector ? '빔프로젝터' : ''].filter(Boolean);
    out.push([`${av.join('·')}${josa(av[av.length - 1], '을', '를')} 쓸 수 있나요?`, `네, ${av.join(', ')}${josa(av[av.length - 1], '이', '가')} 있어요.${f.console || f.projector ? ' 파티게임이나 영화, 경기 응원을 큰 화면으로 함께 볼 수 있어요.' : ''}`]);
  }
  if (f.cook) out.push(['음식을 해 먹을 수 있나요?', /불가|안 돼/.test(f.cook) ? `이 지점은 취사가 안 돼요.${f.fridge ? ' 냉장고는 있어요.' : ''}` : `${J(String(f.cook).trim(), '이', '가')} 있어${/인덕션|하이라이트|가스|버너/.test(f.cook) ? ' 간단한 조리를 할 수 있어요.' : '요.'}${f.fridge ? ' 냉장고도 있어요.' : ''}`]);
  if (s.depositLabel) out.push(['보증금이 있나요?', `청소 보증금 ${J(s.depositLabel, '이', '가')} 있고, 퇴실 확인 뒤 돌려드려요.`]);
  if (i.minors) out.push(['미성년자끼리도 이용할 수 있나요?', String(i.minors).trim()]);
  if (i.tour) {
    const t = String(i.tour);
    const a = /가능/.test(t) && /연락/.test(t) ? `네, 사전 답사를 할 수 있어요. 방문 전에 먼저 연락해 주세요.${/수요일 제외/.test(t) ? ' 수요일은 답사가 어려워요.' : ''}` : t;
    out.push(['사전 답사가 되나요?', a]);
  }
  if (addrOk(s)) out.push([`${J(n, '은', '는')} 어디에 있나요?`, `${s.addr}에 있어요.${i.route ? ' ' + String(i.route).trim() : ''}`]);
  return out;
}

/* ---------- 지역·묶음 (지역 화면 · 테마 화면) ---------- */
const nameList = (list, max = 6) => {
  const ns = list.map(nm);
  return ns.length > max ? `${ns.slice(0, max).join(', ')} 등 ${ns.length}곳` : ns.join(', ');
};
const link = (s) => `<a class="link" href="/room/${esc(s.code)}">${esc(nm(s))}</a>`;
const links = (list, max = 8) => list.slice(0, max).map(link).join(', ') + (list.length > max ? ` 외 ${list.length - max}곳` : '');

/** 묶음 숫자 — 인원·요금 범위 */
export function stats(list) {
  const bases = list.map((s) => s.base).filter(Boolean), maxs = list.map((s) => s.max).filter(Boolean);
  const prices = list.map((s) => [s, minPrice(s)]).filter(([, p]) => p);
  prices.sort((a, b) => a[1] - b[1]);
  const big = [...list].sort((a, b) => (b.max || 0) - (a.max || 0))[0];
  return {
    n: list.length,
    baseMin: bases.length ? Math.min(...bases) : 0, maxMax: maxs.length ? Math.max(...maxs) : 0, maxMin: maxs.length ? Math.min(...maxs) : 0,
    from: prices.length ? prices[0][1] : 0, cheapest: prices.length ? prices[0][0] : null, big,
  };
}

/** 지역 이름 + 조사 — 신촌에서 */
const at = (place) => `${place}에서`;

/** 지역·동네 자주 묻는 질문 (지역 안내 글에 같은 주제 질문이 있으면 그 질문은 빼요) */
export function areaFaq(a, guidePairs = []) {
  const list = a.list;
  const A = a.name;
  const t = stats(list);
  const has = (re) => guidePairs.some(([q]) => re.test(q));
  const out = [];
  if (a.kind === 'region') {
    const by = new Map();
    for (const s of list) { if (!by.has(s.area)) by.set(s.area, []); by.get(s.area).push(s); }
    const parts = [...by.entries()].map(([ar, l]) => (ar === A ? nameList(l) : `${ar} ${l.length}곳(${l.map(nm).map((x) => x.replace(new RegExp('^' + ar + '\\s*'), '')).join(', ')})`));
    out.push([`${A} 쏘플파티룸은 몇 곳이에요?`, `${A}에는 쏘플파티룸 ${t.n}곳이 있어요. ${eyo(parts.join(', '))}.`]);
  } else if (t.n === 1) {
    out.push([`${A} 쏘플파티룸은 몇 곳이에요?`, `${A}에는 쏘플파티룸 1곳, ${J(nm(list[0]), '이', '가')} 있어요.${addrOk(list[0]) ? ` 주소는 ${list[0].addr}예요.`.replace(/(\S)예요\.$/, (m, c) => `${c}${josa(c, '이에요', '예요')}.`) : ''}`]);
  } else {
    out.push([`${A} 쏘플파티룸은 몇 곳이에요?`, `${A}에는 쏘플파티룸 ${t.n}곳이 있어요. ${eyo(nameList(list, 8))}.`]);
  }
  const big = list.filter(HAS.large);
  if (t.maxMax && t.n === 1) out.push([`${A} 파티룸은 몇 명까지 모일 수 있나요?`, `${J(nm(list[0]), '은', '는')} 기준 ${list[0].base || '-'}명, 최대 ${list[0].max}명까지 이용할 수 있어요.${list[0].addFeeLabel ? ` 기준 인원을 넘으면 ${J(list[0].addFeeLabel, '이', '가')} 추가돼요.` : ''}`]);
  else if (t.maxMax) out.push([`${A} 파티룸은 몇 명까지 모일 수 있나요?`, `지점마다 달라요. 기준 인원은 ${t.baseMin}명부터이고, 최대 인원은 ${t.maxMin === t.maxMax ? `${t.maxMax}명이에요` : `${t.maxMin}~${t.maxMax}명이에요`}. 가장 많이 받는 곳은 ${eyo(`${nm(t.big)}(최대 ${t.big.max}명)`)}.${big.length > 1 ? ` 20명 넘는 모임은 ${J(big.map((s) => `${nm(s)}(${s.max}명)`).join(', '), '을', '를')} 보세요.` : ''}`]);
  if (t.from) out.push([`${A} 파티룸 요금은 얼마부터예요?`, `기준 인원 요금으로 ${won(t.from)}부터예요(${nm(t.cheapest)}). 패키지와 요일마다 금액이 달라서, 지점 화면의 요금표에서 정확한 금액을 확인해 주세요.`]);
  const kar = list.filter(HAS.karaoke);
  if (kar.length && !has(/노래/)) out.push([`노래방 있는 ${A} 파티룸은 어디예요?`, kar.length === list.length && list.length > 1 ? `${A} 지점 ${list.length}곳 모두 노래방이 있어요.` : `${nameList(kar, 8)}에 노래방이 있어요.`]);
  const bbq = list.filter(HAS.bbq);
  if (bbq.length && !has(/바베큐|바비큐/)) out.push([`${at(A)} 바베큐할 수 있는 파티룸이 있나요?`, `${bbq.map((s) => `${nm(s)}(${String(s.feat.bbq.note || '바베큐').split('·')[0].trim()})`).join(', ')}에서 할 수 있어요.`]);
  const pet = list.filter(HAS.pet);
  if (pet.length && !has(/반려|애견/)) out.push([`${at(A)} 반려견과 함께 갈 수 있는 파티룸은요?`, `${J(nameList(pet, 8), '은', '는')} 반려견 동반이 돼요. 애견 보증금은 지점 화면에서 확인해 주세요.`]);
  const park = list.filter(HAS.parking);
  if (park.length && !has(/주차/)) out.push([`${A} 파티룸 중 주차되는 곳은요?`, `${J(nameList(park, 10), '은', '는')} 건물이나 전용 자리에 주차할 수 있어요. 대수와 무료 시간은 지점마다 달라서 지점 화면 「찾아오는 길」에 적어 뒀어요.`]);
  const same = list.filter(HAS.sameday);
  if (same.length && !has(/당일/)) out.push([`${A} 파티룸 당일 예약도 되나요?`, `${J(nameList(same, 8), '은', '는')} 당일 예약이 돼요. 빈 시간은 네이버 예약 화면에서 바로 확인할 수 있어요.`]);
  return out;
}

/** 한눈에 보기 — 숫자와 지점 이름(링크)만 짧게 */
export function summaryHtml(list, { title = '한눈에 보기', extra = [] } = {}) {
  const t = stats(list);
  const rows = [];
  rows.push(['지점', `${t.n}곳`]);
  if (t.maxMax) rows.push(['인원', `기준 ${t.baseMin}명부터 · 최대 ${t.maxMax}명까지`]);
  if (t.from) rows.push(['요금', `${won(t.from)}부터 <span class="muted">(기준 인원 · ${link(t.cheapest)})</span>`]);
  for (const [k, label] of [['karaoke', '노래방'], ['bbq', '바베큐'], ['pet', '반려견 동반'], ['parking', '주차'], ['sameday', '당일 예약']]) {
    const l = list.filter(HAS[k]);
    if (!l.length) continue;
    rows.push([label, l.length === list.length && list.length > 1 ? '모든 지점' : links(l, 6)]);
  }
  rows.push(...extra);
  return `<section class="qa-sum" aria-label="${esc(title)}"><h2 class="qa-sum-hd">${esc(title)}</h2><dl>${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl></section>`;
}

/** 질문·답 목록 → 접히는 FAQ 화면 조각 */
export function faqHtml(pairs, title) {
  if (!pairs || !pairs.length) return '';
  return `<h2 class="h3" style="margin-top:28px">${esc(title)}</h2><div class="faq card-faq" style="margin-top:10px">${pairs.map(([q, an]) => `<details><summary>${esc(q)}<svg class="ic" aria-hidden="true"><use href="#i-chev-d"/></svg></summary><div class="ans">${esc(an)}</div></details>`).join('')}</div>`;
}
