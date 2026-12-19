// 쏘플파티몰 — 쏘플이 고른 파티 준비물을 쿠팡 파트너스 링크로 모아 보여 줘요
//  - 결제·배송·교환은 모두 쿠팡에서 해요. 쏘플은 상품을 고르고 링크만 걸어요.
//  - 쿠팡 파트너스 활동이라 대가성 문구(MALL_DISCLOSURE)를 화면에 꼭 보여 줘요.
//  - 가격은 쿠팡에서 수시로 바뀌어서 쏘플 화면에는 적지 않아요.
import { HttpError, str, int, nowIso } from './util.js';
import { bumpContent } from './edge.js';

export const MALL_DISCLOSURE = '이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.';
/** 쿠팡 링크가 있는 화면의 맨 위(머리 메뉴 바로 아래, 제목보다 먼저)에 붙이는 대가성 문구.
 *  쿠팡 파트너스 최종 승인 기준: 「대가성 문구는 활동 게시물 최상단 혹은 제목에」 — 본문과 다른 색·굵기로 보여 줘요. */
export const AD_TOP = `<div class="ad-top" role="note"><div class="wrap"><p><b>[광고]</b> ${MALL_DISCLOSURE}</p></div></div>`;

// 분류 순서 = 화면에 보이는 순서예요. 쏘플파티몰이라 파티 소품(데코·생일·시즌·게임·놀이·포토·식기·선물)을 먼저, 먹을 것과 야외·뒷정리 용품을 뒤에 둬요.
export const MALL_CATS = [
  { id: 'deco', slug: 'balloons-decor', name: '파티 데코', icon: 'sparkle', desc: '풍선·가랜드·커튼·조명으로 벽 한 면을 포토존으로' },
  { id: 'bday', slug: 'birthday-props', name: '생일 · 기념일', icon: 'cake', desc: '케이크 토퍼와 LED 초, 주인공을 위한 소품' },
  { id: 'season', slug: 'seasonal-party', name: '시즌 · 행사', icon: 'star', desc: '크리스마스·브라이덜 샤워·돌잔치·졸업 파티 소품' },
  { id: 'games', slug: 'board-games', name: '보드게임', icon: 'dice', desc: '처음 만난 사이도 금방 친해지는 파티 보드게임' },
  { id: 'play', slug: 'speakers-party-games', name: '음향 · 놀이', icon: 'mic', desc: '스피커·노래방 마이크·빔프로젝터, 벌칙 게임' },
  { id: 'photo', slug: 'photo-memories', name: '포토 · 추억', icon: 'camera', desc: '즉석카메라, 셀카봉, 포토 프린터' },
  { id: 'table', slug: 'party-tableware', name: '식기 · 테이블', icon: 'grid', desc: '접시·잔·커틀러리부터 테이블 러너와 플레이팅 보드까지' },
  { id: 'gift', slug: 'party-favors-gifts', name: '답례 · 선물', icon: 'gift', desc: '구디백·포장·롤링페이퍼·현수막, 집들이·부모님 선물' },
  { id: 'drink', slug: 'drinks-ice', name: '음료 · 얼음', icon: 'snow', desc: '건배 음료와 커피, 컵얼음과 아이스박스' },
  { id: 'food', slug: 'party-snacks', name: '음식 · 간식', icon: 'pot', desc: '나눠 먹는 과자와 데워 먹는 간식, 야외용 먹거리' },
  { id: 'cook', slug: 'bbq-cooking', name: '조리 · 바베큐', icon: 'flame', desc: '화로대·버너·전기그릴, 굽고 데우는 도구' },
  { id: 'outdoor', slug: 'camping-picnic-gear', name: '캠핑 · 피크닉', icon: 'umbrella', desc: '테이블·의자·돗자리·그늘막·랜턴·쿨러백' },
  { id: 'weather', slug: 'weather-ready', name: '날씨 대비', icon: 'heat', desc: '핫팩·담요·보온병, 야외에서 춥지 않게' },
  { id: 'pet', slug: 'pet-party-supplies', name: '반려견 파티', icon: 'paw', desc: '강아지 생일 케이크와 소품, 간식과 외출 용품' },
  { id: 'clean', slug: 'cleanup', name: '뒷정리', icon: 'trash', desc: '물티슈·위생장갑·지퍼백·대용량 봉투' },
];

// 장소별·상황별 준비물 — 상품의 tags 로 묶어요 (한 상품이 여러 곳에 들어갈 수 있어요)
// slug: /mall/<slug> 로 열리는 준비물 화면 주소. 상품이 하나도 없는 묶음은 화면에 나오지 않아요.
export const MALL_SETS = [
  { id: 'room', slug: 'partyroom', group: 'place', name: '파티룸', icon: 'door', desc: '쏘플파티룸에 들고 가면 좋은 것. 지점 비품에 없는 것만 챙겨요', more: ['/rooms', '파티할 지점 찾기'] },
  { id: 'home', slug: 'home-party', group: 'place', name: '홈파티', icon: 'home', desc: '집들이·생일·연말 모임을 집에서 열 때', more: ['/magazine/home-party-to-partyroom', '집이 좁다면, 홈파티 대신 파티룸'] },
  { id: 'camp', slug: 'camping', group: 'place', name: '캠핑 파티', icon: 'flame', desc: '캠핑장·글램핑에서 굽고 놀고 밤까지', more: ['/theme/bbq', '바베큐 되는 파티룸'] },
  { id: 'picnic', slug: 'picnic', group: 'place', name: '한강 · 공원 피크닉', icon: 'sun', desc: '돗자리 펴고 즐기는 야외 파티', more: ['/theme/sameday', '비 오는 날엔, 당일 예약 되는 파티룸'] },
  { id: 'office', slug: 'office-party', group: 'place', name: '회사 · 사무실 파티', icon: 'building', desc: '송년회·생일 축하·환송회를 사무실에서', more: ['/purpose-workshop', '워크숍·회식 하기 좋은 지점'] },
  { id: 'birthday', slug: 'birthday', group: 'occasion', name: '생일파티', icon: 'cake', desc: '풍선과 토퍼, LED 초, 주인공 소품까지', more: ['/purpose-birthday', '생일파티 하기 좋은 지점'] },
  { id: 'yearend', slug: 'christmas-year-end', group: 'occasion', name: '연말 · 크리스마스', icon: 'star', desc: '트리와 앵두전구, 넉넉한 식기와 음료', more: ['/purpose-yearend', '송년회·신년회 하기 좋은 지점'] },
  { id: 'housewarming', slug: 'housewarming', group: 'occasion', name: '집들이', icon: 'key', desc: '손님상 차림과 들고 가기 좋은 집들이 선물', more: ['/magazine/housewarming-alternative', '집들이를 파티룸에서 하는 방법'] },
  { id: 'kids', slug: 'kids-birthday', group: 'occasion', name: '키즈 생일파티', icon: 'smile', desc: '아이 친구들을 초대하는 생일 파티와 답례품', more: ['/magazine/kids-family-party', '아이와 함께하는 파티룸 가이드'] },
  { id: 'bridal', slug: 'bridal-shower', group: 'occasion', name: '브라이덜 샤워', icon: 'heart', desc: '풍선 구름과 신부 소품, 건배 음료', more: ['/purpose-bridal', '브라이덜 샤워 하기 좋은 지점'] },
  { id: 'baby', slug: 'baby-shower', group: 'occasion', name: '베이비샤워 · 돌잔치', icon: 'crown', desc: '베이비샤워와 백일, 셀프 돌잔치 소품과 답례품', more: ['/magazine/dol-party-partyroom', '파티룸에서 여는 셀프 돌잔치'] },
  { id: 'couple', slug: 'anniversary', group: 'occasion', name: '프러포즈 · 기념일', icon: 'sparkle', desc: '하트 풍선과 조명, 둘만의 이벤트 준비', more: ['/magazine/couple-anniversary-partyroom', '커플 기념일 파티룸 가이드'] },
  { id: 'parents', slug: 'parents-birthday', group: 'occasion', name: '부모님 생신 · 환갑', icon: 'users', desc: '현수막과 용돈 이벤트, 가족 모임 준비물', more: ['/theme/parking', '주차 되는 파티룸'] },
  { id: 'mt', slug: 'mt-workshop', group: 'occasion', name: 'MT · 워크숍', icon: 'flag', desc: '단체 게임과 대용량 간식, 인원수만큼 필요한 것', more: ['/theme/large', '20명 넘는 단체 파티룸'] },
  { id: 'gamenight', slug: 'board-game-night', group: 'occasion', name: '보드게임 나이트', icon: 'dice', desc: '보드게임과 벌칙 게임, 같이 먹을 간식', more: ['/games', '쏘플 파티게임 8종'] },
  { id: 'movie', slug: 'movie-night', group: 'occasion', name: '무비 나이트', icon: 'projector', desc: '빔프로젝터와 스크린, 팝콘으로 만드는 작은 영화관', more: ['/theme/projector', '빔프로젝터 있는 파티룸'] },
  { id: 'wine', slug: 'home-bar', group: 'occasion', name: '홈술 · 와인 파티', icon: 'moon', desc: '와인잔과 홈바 용품, 곁들이는 안주', more: ['/magazine/party-food-guide', '파티 음식 가이드'] },
  { id: 'exam', slug: 'graduation', group: 'occasion', name: '수능 끝 · 졸업 파티', icon: 'badge', desc: '학사모 풍선과 나눠 먹는 간식', more: ['/guide', '미성년자 이용 기준 보기'] },
  { id: 'pet', slug: 'pet-party', group: 'occasion', name: '강아지 생일파티', icon: 'paw', desc: '반려견 생일 케이크와 소품, 견주 모임 준비물', more: ['/theme/pet', '애견동반 파티룸'] },
];
export const MALL_GROUPS = [
  { id: 'occasion', title: '어떤 파티예요?', desc: '생일파티, 연말 파티, 브라이덜 샤워처럼 모임에 맞춰 함께 챙기면 좋은 준비물을 묶었어요.' },
  { id: 'place', title: '어디서 파티해요?', desc: '파티룸, 집, 캠핑장, 한강공원, 사무실. 장소마다 챙길 게 달라요.' },
];
export const setPath = (s) => `/mall/${s.slug}`;
export const catPath = (c) => `/mall/${c.slug}`;
export const setOf = (id) => MALL_SETS.find((s) => s.id === id) || null;
export const catOf = (id) => MALL_CATS.find((c) => c.id === id) || null;
/** 주소(/mall/<slug>) → 묶음이나 분류 */
export function mallViewOf(slug) {
  const k = String(slug || '').toLowerCase();
  const s = MALL_SETS.find((x) => x.slug === k);
  if (s) return { kind: 'set', def: s };
  const c = MALL_CATS.find((x) => x.slug === k);
  return c ? { kind: 'cat', def: c } : null;
}

const CAT_IDS = new Set(MALL_CATS.map((c) => c.id));
const SET_IDS = new Set(MALL_SETS.map((s) => s.id));
const LINK_RE = /^https:\/\/(link\.coupang\.com\/a\/[A-Za-z0-9_-]{4,40}|coupa\.ng\/[A-Za-z0-9_-]{4,40})$/;
const IMG_RE = /^(https:\/\/[a-z0-9.-]+\.coupangcdn\.com\/[^\s"'<>]{4,400}|\/api\/img\/u\/\d{6}\/[A-Za-z0-9]{8,24}\.(jpg|png|webp|gif)|\/assets\/[^\s"'<>]{4,200})$/;

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const tagsOf = (s) => String(s || '').split(/[\s,]+/).filter((t) => SET_IDS.has(t));

/** 공개 화면에 보여 줄 칸만 */
export const publicItem = (r) => ({ id: r.id, cat: r.cat, name: r.name, note: r.note || '', url: r.url, img: r.img || '', tags: tagsOf(r.tags), pick: r.pick ? 1 : 0 });

export async function loadMall(db, { all = false } = {}) {
  const rows = (await db.prepare(
    `SELECT id, pid, cat, name, note, url, img, tags, pick, sort, active, clicks, updated_at FROM mall_items ${all ? '' : 'WHERE active = 1'} ORDER BY sort, id`,
  ).all()).results || [];
  const pos = Object.fromEntries(MALL_CATS.map((c, i) => [c.id, i]));
  return rows.sort((a, b) => (pos[a.cat] ?? 99) - (pos[b.cat] ?? 99) || a.sort - b.sort || a.id - b.id);
}

/** 관리자가 넣은 값 다듬기 */
export function cleanMallItem(b, prev = {}) {
  const out = { ...prev };
  const has = (k) => Object.prototype.hasOwnProperty.call(b, k);
  if (has('cat') || !prev.cat) {
    if (!CAT_IDS.has(b.cat)) throw new HttpError(400, '분류를 골라 주세요.');
    out.cat = b.cat;
  }
  if (has('name') || !prev.name) out.name = str(b.name, { max: 40, required: true, name: '상품 이름' });
  if (has('note')) out.note = str(b.note, { max: 80, name: '한 줄 소개' }) || null;
  if (has('url') || !prev.url) {
    const u = String(b.url || '').trim();
    if (!LINK_RE.test(u)) throw new HttpError(400, '쿠팡 파트너스에서 만든 단축 주소(https://link.coupang.com/a/…)를 그대로 붙여 넣어 주세요.');
    out.url = u;
  }
  if (has('img')) {
    const i = String(b.img || '').trim();
    if (i && !IMG_RE.test(i)) throw new HttpError(400, '사진 주소는 쿠팡 상품 사진 주소(https://…coupangcdn.com/…)나 직접 올린 사진만 쓸 수 있어요.');
    out.img = i || null;
  }
  if (has('tags')) out.tags = (Array.isArray(b.tags) ? b.tags : tagsOf(b.tags)).filter((t) => SET_IDS.has(t)).join(' ') || null;
  if (has('pick')) out.pick = b.pick ? 1 : 0;
  if (has('sort')) out.sort = int(b.sort, { min: 0, max: 9999, def: 0 });
  if (has('active')) out.active = b.active ? 1 : 0;
  return out;
}

/* ---------------- 화면 그리기 (서버 · 검색 로봇용, 손님 화면도 그대로 써요) ---------------- */
const icon = (n, cls = '') => `<svg class="ic${cls ? ' ' + cls : ''}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
/** 쿠팡으로 나가는 링크 속성 — at: 어느 화면·자리에서 눌렀는지 (GA 이벤트용) */
const out = (p, at) => `href="${esc(p.url)}" target="_blank" rel="sponsored nofollow noopener" referrerpolicy="unsafe-url" data-mall="${p.id}"${at ? ` data-mall-at="${esc(at)}"` : ''}`;
const pic = (p, eager) => (p.img ? `<img src="${esc(p.img)}" alt="${esc(p.name)}" width="492" height="492" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">` : `<span class="ml-noimg">${icon('image')}</span>`);

export function mallCard(p, { eager = false, at = '' } = {}) {
  const a = out(p, at);
  return `<article class="ml-card" id="p-${p.id}" data-cat="${esc(p.cat)}" data-tags="${esc(p.tags.join(' '))}">
<a class="ml-img" ${a} tabindex="-1" aria-hidden="true">${pic(p, eager)}</a>
<div class="ml-body">${p.pick ? '<span class="ml-pick">쏘플 추천</span>' : ''}<h3 class="ml-name"><a ${a}>${esc(p.name)}</a></h3>${p.note ? `<p class="ml-note">${esc(p.note)}</p>` : ''}
<a class="ml-go" ${a}>쿠팡에서 보기${icon('ext', 'sm')}</a></div></article>`;
}
/** 작은 상품 카드 — 가이드 글·지점 화면에 끼워 넣는 추천 줄에 써요 */
export function mallMini(p, at = '') {
  return `<a class="ml-mini" ${out(p, at)}><span class="ml-mini-img">${pic(p, false)}</span><b>${esc(p.name)}</b><span class="ml-mini-go">쿠팡에서 보기${icon('ext', 'sm')}</span></a>`;
}

/** 추천 줄에 올릴 상품 고르기 — 쏘플 추천 먼저, 그다음 많이 눌린 순. 한 분류에 몰리지 않게 분류를 돌아가며 뽑아요 */
export function pickItems(rows, { sets = [], cats = [], n = 8 } = {}) {
  const hit = (rows || []).filter((r) => {
    const tags = tagsOf(r.tags);
    return (!sets.length && !cats.length) || sets.some((t) => tags.includes(t)) || cats.includes(r.cat);
  }).sort((a, b) => (b.pick ? 1 : 0) - (a.pick ? 1 : 0) || (b.clicks || 0) - (a.clicks || 0) || a.sort - b.sort || a.id - b.id);
  // 분류를 돌아가며 한 개씩 — 파티 소품 분류(MALL_CATS 앞쪽)부터 돌아요
  const rank = Object.fromEntries(MALL_CATS.map((c, i) => [c.id, i]));
  const by = new Map();
  for (const r of [...hit].sort((a, b) => (rank[a.cat] ?? 99) - (rank[b.cat] ?? 99))) { if (!by.has(r.cat)) by.set(r.cat, []); by.get(r.cat).push(r); }
  const res = [];
  while (res.length < n && by.size) {
    for (const [c, l] of [...by]) { res.push(l.shift()); if (!l.length) by.delete(c); if (res.length >= n) break; }
  }
  return res.map(publicItem);
}

/**
 * 추천 줄 — 가이드 글·지점·목적별 화면에 끼워 넣어요. 쿠팡 파트너스 링크가 있는 곳이라 대가성 문구를 함께 보여 줘요.
 * more: [주소, 글자] · at: 자리 이름(GA) · 상품이 3개보다 적으면 그리지 않아요
 */
export function mallStrip(list, { title, sub = '', more = null, at = '', hrefOf = null } = {}) {
  if (!list || list.length < 3) return '';
  // hrefOf 가 있으면 쿠팡이 아니라 쏘플파티몰 화면으로 보내는 줄이에요 (지점·첫 화면처럼 광고 화면이 아닌 곳). 쿠팡 링크가 없으니 대가성 문구도 넣지 않아요.
  if (hrefOf) return `<section class="ml-strip ml-strip-in" aria-label="${esc(title)}"><div class="ml-strip-hd"><div><h2 class="h3">${icon('bag')}${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div>${more ? `<a class="ml-strip-more" href="${esc(more[0])}">${esc(more[1])}${icon('chev-r', 'sm')}</a>` : ''}</div>
<div class="ml-strip-row">${list.map((p) => `<a class="ml-mini" href="${esc(hrefOf(p))}"${at ? ` data-mall-at="${esc(at)}"` : ''}><span class="ml-mini-img">${pic(p, false)}</span><b>${esc(p.name)}</b><span class="ml-mini-go">쏘플파티몰에서 보기${icon('chev-r', 'sm')}</span></a>`).join('')}</div></section>`;
  // 대가성 문구는 상품보다 위에 둬요 (쿠팡 파트너스 「경제적 이해관계 표시 가이드」 — 광고 배너·링크·이미지 아래에 적는 것은 가이드 위반)
  return `<section class="ml-strip" aria-label="${esc(title)}"><p class="ml-ad">${esc(MALL_DISCLOSURE)}</p><div class="ml-strip-hd"><div><h2 class="h3">${icon('bag')}${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div>${more ? `<a class="ml-strip-more" href="${esc(more[0])}">${esc(more[1])}${icon('chev-r', 'sm')}</a>` : ''}</div>
<div class="ml-strip-row">${list.map((p) => mallMini(p, at)).join('')}</div></section>`;
}

/** 쿠팡에서 더 찾아보기 링크 (쿠팡 검색·기획전으로 가는 파트너스 링크) */
export function moreLinks(links, at = '') {
  if (!links || !links.length) return '';
  return `<div class="ml-more">${links.map((l) => `<a class="ml-more-a" href="${esc(l.url)}" target="_blank" rel="sponsored nofollow noopener" referrerpolicy="unsafe-url" data-mall-link="${esc(l.id)}"${at ? ` data-mall-at="${esc(at)}"` : ''}>${icon('search', 'sm')}<span>${esc(l.label)}</span>${icon('ext', 'sm')}</a>`).join('')}</div>`;
}

/** 쿠팡이 제공하는 검색 위젯·다이나믹 배너 — 화면 아래쪽에서 보일 때만 불러와요 (loading="lazy" · 첫 화면 속도에 영향 없음) */
export function coupangBox(w, { title = '찾는 물건이 없다면, 쿠팡에서 바로 찾아보세요' } = {}) {
  if (!w || (!w.search && !w.carousel)) return '';
  const c = w.carousel;
  // 쿠팡이 준 태그 그대로 넣어요 (크기·모양을 바꾸지 않아요). 배너는 680px 고정이라 좁은 화면에서는 보여 주지 않아요.
  const search = w.search ? `<iframe class="ml-cp-search" src="${esc(w.search)}" title="쿠팡 검색" width="100%" height="75" loading="lazy" frameborder="0" scrolling="no" referrerpolicy="unsafe-url"></iframe>` : '';
  const banner = c ? `<div class="ml-cp-banner"><iframe src="https://ads-partners.coupang.com/widgets.html?id=${c.id}&amp;template=carousel&amp;trackingCode=${esc(c.trackingCode)}&amp;subId=&amp;width=${c.width}&amp;height=${c.height}&amp;tsource=" title="쿠팡 추천 상품" width="${c.width}" height="${c.height}" loading="lazy" frameborder="0" scrolling="no" referrerpolicy="unsafe-url"></iframe></div>` : '';
  return `<div class="ml-cp"><p class="ml-ad">${esc(MALL_DISCLOSURE)}</p><h2 class="h3">${esc(title)}</h2><p class="ml-cp-sub">아래 검색창과 추천 상품은 쿠팡이 제공하는 화면이에요. 검색하면 쿠팡으로 이동해요.</p>${search}${banner}</div>`;
}

/** 분류별 상품 구역 — links: 분류마다 붙일 「쿠팡에서 더 찾아보기」 */
export function mallSections(list, { at = '', links = [], heading = 'h2', linkCats = true, cats = MALL_CATS } = {}) {
  let first = 0;
  return cats.map((c) => {
    const ps = list.filter((p) => p.cat === c.id);
    if (!ps.length) return '';
    const name = linkCats ? `<a href="${catPath(c)}">${esc(c.name)}</a>` : esc(c.name);
    return `<section class="ml-sec" id="c-${c.id}" data-cat="${c.id}"><div class="ml-sec-hd"><span class="ml-sec-ic">${icon(c.icon)}</span><div><${heading} class="h3">${name}</${heading}><p>${esc(c.desc)}</p></div><span class="ml-sec-n">${ps.length}가지</span></div>
<div class="ml-grid">${ps.map((p) => mallCard(p, { eager: first++ < 4, at })).join('')}</div>${moreLinks(links.filter((l) => l.cat === c.id), at)}</section>`;
  }).join('');
}

/** 장소·상황 카드 (쏘플파티몰 첫 화면, 준비물 화면 아래 「함께 보면 좋은 준비물」) */
export function setCards(list, sets, { cur = '' } = {}) {
  return sets.map((s) => {
    const all = list.filter((p) => p.tags.includes(s.id));
    if (!all.length) return '';
    const pics = [...all.filter((p) => p.pick && p.img), ...all.filter((p) => !p.pick && p.img)].slice(0, 4);
    return `<a class="ml-set${cur === s.id ? ' on' : ''}" href="${setPath(s)}" data-set="${s.id}"><span class="ml-set-pics">${pics.map((p) => `<img src="${esc(p.img)}" alt="" width="492" height="492" loading="lazy" decoding="async">`).join('')}</span>
<span class="ml-set-tx"><b>${icon(s.icon, 'sm')}${esc(s.name)}</b><small>${esc(s.desc)}</small><span class="ml-set-n">준비물 ${all.length}가지 보기${icon('chev-r', 'sm')}</span></span></a>`;
  }).join('');
}

/** 파티 필수템 — 파티 소품 분류의 쏘플 추천을 분류마다 돌아가며 (첫 화면 위쪽) */
export const PARTY_CATS = ['deco', 'bday', 'season', 'games', 'play', 'photo', 'table', 'gift'];
function partyRow(items, skip = []) {
  // 바로 위 이번 달 준비물 줄에 나온 상품은 빼요 (같은 상품이 두 번 보이지 않게)
  const seen = new Set(skip.map((p) => p.id));
  const picks = pickItems((items || []).filter((r) => r.pick && !seen.has(r.id)), { cats: PARTY_CATS, n: 10 });
  if (picks.length < 4) return '';
  return `<div class="ml-party"><div class="ml-strip-hd"><div><h3 class="h3">${icon('sparkle')}파티 필수템, 쏘플 추천</h3><p>풍선과 조명, 케이크 토퍼, 파티게임처럼 어느 파티에나 잘 어울리는 것만 골랐어요.</p></div><a class="ml-strip-more" href="/mall/best">쏘플 추천 모두 보기${icon('chev-r', 'sm')}</a></div><div class="ml-strip-row">${picks.map((p) => mallMini(p, 'mall-party')).join('')}</div></div>`;
}

/** 쏘플파티몰 첫 화면 — 장소·상황 카드, 이번 달 준비물, 분류별 상품, 자주 묻는 질문 */
export function mallBlocks(items, { season = null, faqHtml = '', links = [], widgets = null } = {}) {
  const list = items.map(publicItem);
  if (!list.length) return null;
  const secs = mallSections(list, { at: 'mall', links });
  const sets = MALL_GROUPS.map((g) => {
    const cards = setCards(list, MALL_SETS.filter((s) => s.group === g.id));
    return cards ? `<div class="ml-group" data-group="${g.id}"><div class="ml-group-hd"><h3 class="h3">${esc(g.title)}</h3><p>${esc(g.desc)}</p></div><div class="ml-sets ml-sets-${g.id}">${cards}</div></div>` : '';
  }).join('');
  const chips = `<a class="chip sm on" href="#catalog" data-cat-go="">전체 <b>${list.length}</b></a>` + MALL_CATS.filter((c) => list.some((p) => p.cat === c.id)).map((c) => `<a class="chip sm" href="#c-${c.id}" data-cat-go="${c.id}">${esc(c.name)}</a>`).join('');
  const catN = MALL_CATS.filter((c) => list.some((p) => p.cat === c.id)).length;
  // 이번 달에 많이 찾는 준비물 — 달마다 묶음이 바뀌어요 (mall-guides.js MALL_SEASONS)
  let seasonHtml = '';
  if (season) {
    const ss = season.sets.map(setOf).filter((s) => s && list.some((p) => p.tags.includes(s.id)));
    const picks = pickItems(items, { sets: ss.map((s) => s.id), n: 10 });
    if (ss.length && picks.length >= 4) {
      seasonHtml = `<div class="ml-season"><div class="ml-season-hd"><div><span class="eyebrow">지금 많이 찾아요</span><h2 class="h2">${esc(season.title)}</h2><p>${esc(season.desc)}</p></div>
<div class="chips">${ss.map((s) => `<a class="chip" href="${setPath(s)}">${icon(s.icon, 'sm')}${esc(s.name)} <span class="n">${list.filter((p) => p.tags.includes(s.id)).length}</span></a>`).join('')}</div></div>
<p class="ml-ad">${esc(MALL_DISCLOSURE)}</p><div class="ml-strip-row">${picks.map((p) => mallMini(p, 'mall-season')).join('')}</div>${moreLinks(links.filter((l) => l.top), 'mall-season')}${partyRow(items, picks)}</div>`;
    }
  }
  if (!seasonHtml) { const row = partyRow(items); if (row) seasonHtml = `<div class="ml-season"><p class="ml-ad">${esc(MALL_DISCLOSURE)}</p>${row}</div>`; }
  return { '#mallRoot': secs, '#mallSets': sets, '#mallChips': chips, '#mallTotal': String(list.length), '#mallCatN': String(catN), '#mallSeason': seasonHtml, '#mallFaq': faqHtml, '#mallCoupang': coupangBox(widgets) };
}

/* ---------------- API ---------------- */
export function register(route) {
  // 공개 — 가장자리 캐시(router EDGE_API)로 나눠 써요
  route('GET', '/api/mall', async (c) => {
    const items = (await loadMall(c.db)).map(publicItem);
    return { cats: MALL_CATS, sets: MALL_SETS, groups: MALL_GROUPS, items, disclosure: MALL_DISCLOSURE };
  });
  // 「쿠팡에서 보기」를 누른 수 — 어떤 상품을 많이 보는지 관리자 화면에서 봐요 (개인정보 없이 숫자만)
  route('POST', '/api/mall/click', async (c) => {
    let b = {};
    try { b = JSON.parse(await c.req.text() || '{}'); } catch { b = {}; }
    const id = int(b.id, { min: 1, max: 1e9, def: 0 });
    if (!id) return { ok: true };
    try { await c.limit('mc:' + (await c.ih()), 60, 600); } catch { return { ok: true }; }
    await c.db.prepare('UPDATE mall_items SET clicks = clicks + 1 WHERE id = ? AND active = 1').bind(id).run();
    return { ok: true };
  });
}

export function registerAdmin(route) {
  route('GET', '/api/admin/mall', async (c) => {
    await c.needAdmin();
    const rows = await loadMall(c.db, { all: true });
    return { items: rows.map((r) => ({ ...publicItem(r), sort: r.sort, active: r.active, clicks: r.clicks || 0, seed: !!r.pid, updatedAt: r.updated_at })), cats: MALL_CATS, sets: MALL_SETS, groups: MALL_GROUPS };
  });
  route('POST', '/api/admin/mall', async (c) => {
    await c.needAdmin();
    const f = cleanMallItem(await c.body(), { sort: 0, active: 1, pick: 0 });
    const at = nowIso();
    const r = await c.db.prepare('INSERT INTO mall_items (cat, name, note, url, img, tags, pick, sort, active, clicks, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?) RETURNING id')
      .bind(f.cat, f.name, f.note || null, f.url, f.img || null, f.tags || null, f.pick || 0, f.sort || 0, f.active ? 1 : 0, at, at).first();
    bumpContent();
    return { ok: true, id: r.id };
  });
  route('PUT', '/api/admin/mall/:id', async (c) => {
    await c.needAdmin();
    const id = int(c.params.id, { min: 1 });
    const prev = await c.db.prepare('SELECT * FROM mall_items WHERE id = ?').bind(id).first();
    if (!prev) throw new HttpError(404, '상품을 찾을 수 없어요.');
    const f = cleanMallItem(await c.body(), prev);
    await c.db.prepare('UPDATE mall_items SET cat = ?, name = ?, note = ?, url = ?, img = ?, tags = ?, pick = ?, sort = ?, active = ?, updated_at = ? WHERE id = ?')
      .bind(f.cat, f.name, f.note || null, f.url, f.img || null, f.tags || null, f.pick ? 1 : 0, f.sort || 0, f.active ? 1 : 0, nowIso(), id).run();
    bumpContent();
    return { ok: true };
  });
  route('DELETE', '/api/admin/mall/:id', async (c) => {
    await c.needAdmin();
    await c.db.prepare('DELETE FROM mall_items WHERE id = ?').bind(int(c.params.id, { min: 1 })).run();
    bumpContent();
    return { ok: true };
  });
}
