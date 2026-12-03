// 쏘플파티몰 준비물 화면(/mall/<slug>)과, 다른 화면에 끼워 넣는 추천 줄
//  - /mall/home-party 처럼 장소·상황·분류마다 주소가 따로 있어서 "홈파티 준비물" 같은 검색어에 화면 하나가 답해요.
//  - 파티 가이드 글·지점·목적별·테마 화면 아래에는 그 화면에 맞는 상품 몇 가지를 추천 줄로 붙여요.
import { MALL_CATS, MALL_SETS, MALL_DISCLOSURE, publicItem, mallSections, mallCard, setCards, pickItems, mallStrip, moreLinks, coupangBox, setPath, catPath, setOf } from './mall.js';
import { SET_GUIDES, CAT_GUIDES, MALL_SEASONS, MALL_FAQ, magMallTarget, PURPOSE_MALL, THEME_MALL } from './mall-guides.js';
import { MALL_LINKS, MALL_WIDGETS } from './mall-seed.js';
import { faqJsonLd, breadcrumbJsonLd, magCards } from './seo.js';
import { faqHtml } from './answers.js';
import { ogImg } from './og.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const icon = (n, cls = '') => `<svg class="ic${cls ? ' ' + cls : ''}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const MIN = 4;   // 상품이 이보다 적은 묶음·분류는 화면을 만들지 않아요

const linksFor = (kind, id) => (MALL_LINKS || []).filter((l) => (kind === 'set' ? (l.sets || []).includes(id) : l.cat === id));
const inSet = (rows, id) => rows.filter((r) => String(r.tags || '').split(/[\s,]+/).includes(id));
const inCat = (rows, id) => rows.filter((r) => r.cat === id);
const names = (ps, n) => ps.slice(0, n).map((p) => p.name).join(', ');
/** 이름 뒤 조사 (은/는 · 이/가) */
const josa = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b; };

/** 화면이 열리는 묶음·분류 목록 (사이트맵 · llms.txt · 메뉴) */
export function mallViews(rows) {
  const out = [];
  for (const s of MALL_SETS) { const n = inSet(rows, s.id).length; if (n >= MIN && SET_GUIDES[s.id]) out.push({ kind: 'set', def: s, g: SET_GUIDES[s.id], n, path: setPath(s) }); }
  for (const c of MALL_CATS) { const n = inCat(rows, c.id).length; if (n >= MIN && CAT_GUIDES[c.id]) out.push({ kind: 'cat', def: c, g: CAT_GUIDES[c.id], n, path: catPath(c) }); }
  return out;
}

/** "○○ 준비물은 뭐가 필요해요?" — 상품 데이터로 만드는 답 */
function needFaq(g, list) {
  const parts = MALL_CATS.map((c) => [c, list.filter((p) => p.cat === c.id)]).filter(([, l]) => l.length).sort((a, b) => b[1].length - a[1].length).slice(0, 5)
    .map(([c, l]) => `${c.name}(${names([...l.filter((p) => p.pick), ...l.filter((p) => !p.pick)], 2)})`);
  return [`${g.label}${josa(g.label, '은', '는')} 뭐가 필요해요?`, `분류별로 보면 ${parts.join(', ')} 같은 것들이 필요해요. 쏘플파티몰에는 ${g.label} ${list.length}가지를 골라 두었고, 마음에 드는 상품은 쿠팡에서 바로 주문할 수 있어요.`];
}
function pickFaq(g, list) {
  const picks = list.filter((p) => p.pick);
  if (picks.length < 2) return null;
  return [`${g.label} 가운데 쏘플 추천 상품은 뭐예요?`, `「쏘플 추천」 표시가 붙은 상품은 ${names(picks, 5)}${picks.length > 5 ? ' 등' : ''}이에요. 여러 모임에 두루 쓰기 좋은 것을 골랐어요.`];
}

/** /mall/<slug> 화면 정보 */
export function mallViewMeta(view, rows, origin) {
  const { kind, def } = view;
  const g = (kind === 'set' ? SET_GUIDES : CAT_GUIDES)[def.id];
  if (!g) return null;
  const mine = kind === 'set' ? inSet(rows, def.id) : inCat(rows, def.id);
  if (mine.length < MIN) return null;
  const all = rows.map(publicItem);
  const list = mine.map(publicItem);
  const path = kind === 'set' ? setPath(def) : catPath(def);
  const at = `mall-${def.slug}`;
  const links = linksFor(kind, def.id);
  const picks = list.filter((p) => p.pick);
  const faq = [kind === 'set' ? needFaq(g, list) : null, ...g.faq, pickFaq(g, list)].filter(Boolean);

  // 한눈에 보기
  // 준비물 화면에서는 상품이 많은 분류부터 보여 줘요 (연말 화면이면 시즌·행사가 맨 위로)
  const catRows = MALL_CATS.map((c, i) => [c, list.filter((p) => p.cat === c.id).length, i]).filter(([, n]) => n).sort((x, y) => (kind === 'set' ? y[1] - x[1] : 0) || x[2] - y[2]);
  const sum = [['상품', `${list.length}가지 <span class="muted">(쏘플 추천 ${picks.length}가지)</span>`]];
  if (kind === 'set') sum.push(['분류', catRows.map(([c, n]) => `<a class="link" href="#c-${c.id}">${esc(c.name)} ${n}</a>`).join(' · ')]);
  else {
    const used = MALL_SETS.map((s) => [s, list.filter((p) => p.tags.includes(s.id)).length]).filter(([s, n]) => n && SET_GUIDES[s.id] && inSet(rows, s.id).length >= MIN).sort((a, b) => b[1] - a[1]).slice(0, 6);
    if (used.length) sum.push(['많이 쓰는 곳', used.map(([s, n]) => `<a class="link" href="${setPath(s)}">${esc(s.name)} ${n}</a>`).join(' · ')]);
  }
  if (picks.length) sum.push(['쏘플 추천', esc(names(picks, 4)) + (picks.length > 4 ? ' 등' : '')]);
  sum.push(['주문 · 배송', '쿠팡에서 주문해요. 가격과 도착 예정일은 쿠팡 화면이 기준이에요.']);
  const sumHtml = `<section class="qa-sum" aria-label="${esc(g.label)} 한눈에 보기"><h2 class="qa-sum-hd">${esc(g.label)} 한눈에 보기</h2><dl>${sum.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl></section>`;

  // 상품 목록
  let body, chips;
  if (kind === 'set') {
    body = mallSections(list, { at, links: (MALL_LINKS || []).filter((l) => l.cat), heading: 'h2', cats: catRows.map(([c]) => c) });
    chips = `<a class="chip sm on" href="#catalog" data-cat-go="">전체 <b>${list.length}</b></a>` + catRows.map(([c, n]) => `<a class="chip sm" href="#c-${c.id}" data-cat-go="${c.id}">${esc(c.name)} <b>${n}</b></a>`).join('');
  } else {
    let first = 0;
    body = `<section class="ml-sec" id="c-${def.id}" data-cat="${def.id}"><div class="ml-grid">${list.map((p) => mallCard(p, { eager: first++ < 4, at })).join('')}</div></section>`;
    chips = MALL_CATS.filter((c) => inCat(rows, c.id).length >= MIN && CAT_GUIDES[c.id]).map((c) => `<a class="chip sm${c.id === def.id ? ' on' : ''}" href="${catPath(c)}">${esc(c.name)}</a>`).join('');
  }

  // 함께 보면 좋은 준비물
  const rel = (kind === 'set' ? (g.related || []) : MALL_SETS.map((s) => [s.id, list.filter((p) => p.tags.includes(s.id)).length]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id]) => id))
    .map(setOf).filter((s) => s && s.id !== def.id && SET_GUIDES[s.id] && inSet(rows, s.id).length >= MIN);
  const relHtml = rel.length ? `<h2 class="h3" style="margin-top:36px">함께 보면 좋은 준비물</h2><div class="ml-sets ml-sets-rel" style="margin-top:14px">${setCards(all, rel)}</div>` : '';
  const arts = kind === 'set' ? magCards(g.articles || []) : '';
  const more = kind === 'set' && def.more ? `<a class="box ml-next" href="${esc(def.more[0])}">${icon('search')}<span><b>${esc(def.more[1])}</b><small>쏘플파티룸에서 모임 장소까지 한 번에 정해요</small></span>${icon('chev-r', 'sm')}</a>` : '';
  const crumbMid = kind === 'set' ? (def.group === 'place' ? '장소별 준비물' : '모임별 준비물') : '분류별 상품';

  const html = `<section class="ml-hero mv-hero"><div class="wrap">
<nav class="crumb" aria-label="위치"><a href="/">홈</a>${icon('chev-r', 'sm')}<a href="/mall">쏘플파티몰</a>${icon('chev-r', 'sm')}<span>${esc(g.label)}</span></nav>
<span class="eyebrow">쏘플파티몰 · ${esc(crumbMid)}</span>
<h1 class="h1">${esc(g.label)} <span class="area-count">${list.length}가지</span></h1>
<p class="lead">${esc(g.lead)}</p>
<p class="ml-disc">${icon('info', 'sm')}<span>${esc(MALL_DISCLOSURE)}</span></p>
${sumHtml}
${moreLinks(links.filter((l) => !l.cat || kind === 'cat'), at)}
</div></section>
<nav class="ml-subnav" aria-label="${esc(g.label)} 분류"><div class="wrap"><div class="chips scroll" id="mallChips">${chips}</div></div></nav>
<section class="sec ml-catalog" id="catalog"><div class="wrap"><div id="mallRoot" data-view="${esc(def.slug)}">${body}</div></div></section>
<section class="sec mv-guide"><div class="wrap">
<h2 class="h2">${esc(g.label)}, 이렇게 챙겨요</h2>
<ul class="checks" style="margin-top:14px;max-width:760px">${g.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
${faqHtml(faq, `${g.label} 자주 묻는 질문`)}
${relHtml}
${arts ? `<h2 class="h3" style="margin-top:36px">읽어 보면 좋은 글</h2><div style="margin-top:12px">${arts}</div>` : ''}
<div style="margin-top:36px">${coupangBox(MALL_WIDGETS, { title: `${g.label}, 쿠팡에서 더 찾아보기` })}</div>
<div class="ml-end-grid" style="margin-top:32px">${more}<a class="box ml-next" href="/mall">${icon('bag')}<span><b>쏘플파티몰 전체 보기</b><small>장소별·모임별 준비물과 전체 상품</small></span>${icon('chev-r', 'sm')}</a><a class="box ml-next" href="/planner#check">${icon('list')}<span><b>준비물 체크리스트</b><small>빠뜨린 게 없는지 체크해요</small></span>${icon('chev-r', 'sm')}</a></div>
<div class="ml-notice"><h2 class="h4">쏘플파티몰 안내</h2><ul>
<li>${esc(MALL_DISCLOSURE)}</li>
<li>상품 정보와 가격, 배송, 재고는 쿠팡 화면이 기준이에요. 가격은 자주 바뀌어서 쏘플 화면에는 적지 않았어요.</li>
<li>주문과 결제, 배송, 교환, 환불은 쿠팡과 판매자가 맡아요. 상품 문의도 쿠팡에서 해 주세요.</li>
<li>쏘플파티룸에서 데코를 붙이거나 음식을 데우기 전에는 <a class="link" href="/magazine/partyroom-etiquette">파티룸 이용 매너</a>와 지점 화면의 이용 안내를 먼저 확인해 주세요.</li>
</ul></div>
</div></section>`;

  // 검색 설명 — 「○○ N가지.」 + 첫 문장부터 155자 안에 들어가는 만큼 + 주문 안내
  const head = `${g.label} ${list.length}가지. `, tailTx = ' 마음에 드는 상품은 쿠팡에서 바로 주문해요.';
  const sents = g.lead.split(/(?<=\.)\s+/);
  let mid = '';
  for (const x of sents) { if ((head + mid + (mid ? ' ' : '') + x + tailTx).length > 155) break; mid += (mid ? ' ' : '') + x; }
  const desc = mid ? head + mid + tailTx : `${head}${g.tail}. 쏘플이 골라 모았고, 마음에 드는 상품은 쿠팡에서 바로 주문해요.`;
  const title = `${g.label} 추천 ${list.length}가지 — ${g.tail} | 쏘플파티몰`;
  return {
    title, fullTitle: true, desc,
    keywords: [...g.kw, '쏘플파티몰', '쏘플파티룸'].join(', '),
    image: ogImg('page/mall'),
    jsonld: [
      { '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': origin + path + '#page', url: origin + path, name: `${g.label} — 쏘플파티몰`, description: desc, inLanguage: 'ko-KR', isPartOf: { '@type': 'WebSite', name: '쏘플파티룸', url: origin + '/' }, about: g.kw.slice(0, 5),
        mainEntity: { '@type': 'ItemList', name: g.label, numberOfItems: list.length, itemListElement: list.slice(0, 60).map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: `${origin}${path}#p-${p.id}`, ...(p.img ? { image: p.img } : {}) })) } },
      breadcrumbJsonLd(origin, [['홈', '/'], ['쏘플파티몰', '/mall'], [g.label, path]]),
      faqJsonLd(faq),
    ].filter(Boolean),
    html: { '#mvRoot': html },
  };
}

/* ---------------- 쏘플파티몰 첫 화면에 보태는 것 ---------------- */
export function mallHomeExtras(rows, origin, month) {
  const views = mallViews(rows);
  const season = MALL_SEASONS[month] || null;
  const links = MALL_LINKS || [];
  const guideLinks = `<div class="ml-index"><h2 class="h3">준비물 화면 바로가기</h2><p class="ml-index-row"><b>장소 · 모임</b>${views.filter((v) => v.kind === 'set').map((v) => `<a href="${v.path}">${esc(v.g.label)}</a>`).join('')}</p><p class="ml-index-row"><b>분류</b>${views.filter((v) => v.kind === 'cat').map((v) => `<a href="${v.path}">${esc(v.g.label)}</a>`).join('')}</p></div>`;
  return {
    season, links, widgets: MALL_WIDGETS,
    faqHtml: faqHtml(MALL_FAQ, '쏘플파티몰 자주 묻는 질문').replace('style="margin-top:28px"', 'style="margin-top:0"') + guideLinks,
    jsonld: [
      faqJsonLd(MALL_FAQ),
      { '@context': 'https://schema.org', '@type': 'ItemList', name: '쏘플파티몰 장소별 · 모임별 · 분류별 준비물', numberOfItems: views.length, itemListElement: views.map((v, i) => ({ '@type': 'ListItem', position: i + 1, name: `${v.g.label} ${v.n}가지`, url: origin + v.path })) },
    ].filter(Boolean),
  };
}

/* ---------------- 다른 화면에 끼워 넣는 추천 줄 ---------------- */
function setStrip(rows, id, { at, title, sub, n = 8 } = {}) {
  const s = setOf(id), g = SET_GUIDES[id];
  if (!s || !g) return '';
  const mine = inSet(rows, id);
  if (mine.length < MIN) return '';
  return mallStrip(pickItems(rows, { sets: [id], n }), { title: title || `${g.label}, 쿠팡에서 바로`, sub: sub || `쏘플이 고른 ${g.label} ${mine.length}가지 가운데 몇 가지예요.`, more: [setPath(s), `${mine.length}가지 모두 보기`], at });
}

/** 파티 가이드 글 아래 */
export function magStrip(rows, slug) {
  const t = magMallTarget(slug);
  if (!t) return '';
  const at = `mag:${slug}`;
  if (t.cats) {
    const n = rows.filter((r) => t.cats.includes(r.cat)).length;
    return mallStrip(pickItems(rows, { cats: t.cats, n: 8 }), { title: t.title, sub: `쏘플이 고른 ${n}가지 가운데 몇 가지예요.`, more: t.more, at });
  }
  return setStrip(rows, t.set, { at, title: '이 글에 나온 준비물, 쿠팡에서 바로' }) || (t.alt ? setStrip(rows, t.alt, { at, title: '이 글에 나온 준비물, 쿠팡에서 바로' }) : '');
}
/** 지점 화면 아래 — 파티룸에 들고 가면 좋은 소모품 */
export function roomStrip(rows, s) {
  return setStrip(rows, 'room', { at: `room:${s.code}`, title: '이 지점에 챙겨 가면 좋은 준비물', sub: '테이블·냉장고 같은 큰 물건은 지점에 있어요. 풍선과 식기, 간식 같은 소모품만 챙기세요.' });
}
/** 목적별 화면(/purpose-birthday …) */
export function purposeStrip(rows, key) {
  const id = PURPOSE_MALL[key];
  return id ? setStrip(rows, id, { at: `purpose:${key}` }) : '';
}
/** 테마 화면(/theme/boardgame …) */
export function themeStrip(rows, slug) {
  const id = THEME_MALL[slug];
  return id ? setStrip(rows, id, { at: `theme:${slug}` }) : '';
}
/** 준비물 체크리스트(/planner) */
export function plannerStrip(rows) {
  return setStrip(rows, 'room', { at: 'planner', title: '체크리스트에 있는 준비물, 쿠팡에서 바로', n: 10 });
}

/** 첫 화면 — 이번 달에 많이 찾는 준비물 */
export function homeStrip(rows, month) {
  const season = MALL_SEASONS[month];
  if (!season) return '';
  const sets = season.sets.map(setOf).filter((x) => x && SET_GUIDES[x.id] && inSet(rows, x.id).length >= MIN);
  if (!sets.length) return '';
  return mallStrip(pickItems(rows, { sets: sets.map((x) => x.id), n: 10 }), { title: season.title, sub: season.desc, more: [setPath(sets[0]), `${SET_GUIDES[sets[0].id].label} 보기`], at: 'home' });
}

/** llms-full.txt 에 넣을 쏘플파티몰 안내 (묶음별 첫 문장 · 질문과 답) */
export function mallLlmsFull(rows, base) {
  const out = [];
  for (const v of mallViews(rows).filter((x) => x.kind === 'set')) {
    const list = inSet(rows, v.def.id).map(publicItem);
    out.push(`### ${v.g.label} (${v.n}가지) — ${base}${v.path}`, '', v.g.lead, '');
    for (const t of v.g.tips) out.push(`- ${t}`);
    for (const [q, an] of [needFaq(v.g, list), ...v.g.faq]) out.push(`- 질문: ${q}`, `  답: ${an}`);
    out.push('');
  }
  return out;
}

/** llms.txt 에 넣을 쏘플파티몰 줄 */
export function mallLlmsLines(rows, base) {
  return mallViews(rows).map((v) => `- [${v.g.label} ${v.n}가지](${base}${v.path}): ${v.g.lead}`);
}
