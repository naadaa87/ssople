// 쏘플파티몰 준비물 화면(/mall/<slug>)과, 다른 화면에 끼워 넣는 추천 줄
//  - /mall/home-party 처럼 장소·상황·분류마다 주소가 따로 있어서 "홈파티 준비물" 같은 검색어에 화면 하나가 답해요.
//  - 파티 가이드 글·지점·목적별·테마 화면 아래에는 그 화면에 맞는 상품 몇 가지를 추천 줄로 붙여요.
import { MALL_CATS, MALL_SETS, MALL_DISCLOSURE, AD_TOP, publicItem, mallSections, mallCard, setCards, pickItems, mallStrip, moreLinks, coupangBox, setPath, catPath, setOf, catOf, mallViewOf } from './mall.js';
import { SET_GUIDES, CAT_GUIDES, MALL_SEASONS, MALL_FAQ, magMallTarget, PURPOSE_MALL, THEME_MALL } from './mall-guides.js';
import { MALL_LINKS, MALL_WIDGETS } from './mall-seed.js';
import { faqJsonLd, breadcrumbJsonLd, magCards } from './seo.js';
import { faqHtml } from './answers.js';
import { ogImg, OG_MALL } from './og.js';
import { QTY_MIN, QTY_MAX, QTY_COLS, QTY_RULES, OCC, qtyKeys, qtyRow, qtyText, qtyData, qtyFaq, qtyBasis, planSteps } from './mall-plan.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const icon = (n, cls = '') => `<svg class="ic${cls ? ' ' + cls : ''}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const MIN = 4;   // 상품이 이보다 적은 묶음·분류는 화면을 만들지 않아요
/** 준비물 화면의 구성이 크게 바뀔 때 올려요 — 올리면 다음 배포 때 쏘플파티몰 주소를 검색엔진에 다시 알려요 (IndexNow) */
export const MALL_PAGES_VER = '2026-12-15a';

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
  const best = rows.filter((r) => r.pick).length;
  if (best >= MIN) out.push({ kind: 'best', def: BEST, g: BEST_GUIDE, n: best, path: `/mall/${BEST.slug}` });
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

/* ---------------- 쏘플 추천만 모은 화면 (/mall/best) ---------------- */
export const BEST = { id: 'best', slug: 'best', name: '쏘플 추천', icon: 'star', desc: '여러 모임에 두루 쓰기 좋은 것만 다시 골랐어요' };
const BEST_GUIDE = {
  label: '쏘플 추천 파티용품', tail: '쏘플파티룸이 고른 풍선 · 보드게임 · 파티 소품',
  kw: ['파티용품 추천', '파티 준비물 추천', '파티 소품 추천', '홈파티 용품 추천', '생일파티 용품 추천', '파티룸 준비물 추천'],
  lead: '쏘플파티몰 상품 가운데 여러 모임에 두루 쓰기 좋은 것만 다시 골랐어요. 풍선 세트와 조명, 보드게임과 스피커, 캠핑 용품과 선물까지 「쏘플 추천」 표시가 붙은 상품이에요.',
  tips: ['처음 파티를 준비한다면 꾸밀 것 하나, 놀 거리 하나, 먹을 것부터 정하세요. 나머지는 그다음이에요.', '파티룸에서 쓸 거라면 지점 화면의 비품 목록을 먼저 보고, 없는 것만 주문하세요.', '풍선과 조명처럼 사진에 남는 것부터 고르면 적은 돈으로도 분위기가 달라져요.', '인원이 열 명을 넘으면 식기와 음료 수량부터 계산해 보세요.'],
  faq: [
    ['「쏘플 추천」은 어떤 기준으로 골랐나요?', '생일, 연말 모임, 집들이처럼 여러 모임에 두루 쓸 수 있는지, 준비가 쉬운지, 파티룸에서 써도 되는 물건인지를 보고 골랐어요. 실제 불을 붙이는 초나 치우기 어려운 꽃가루 같은 물건은 넣지 않았어요.'],
    ['추천 상품은 어디서 사나요?', '상품의 「쿠팡에서 보기」를 누르면 쿠팡 상품 화면이 열려요. 주문과 결제, 배송은 쿠팡에서 하고, 가격과 도착 예정일도 쿠팡 화면이 기준이에요.'],
    ['모임에 맞는 준비물만 따로 볼 수 있나요?', '볼 수 있어요. 쏘플파티몰에는 생일파티, 홈파티, 캠핑, 집들이, 연말 파티처럼 장소와 모임별로 준비물을 모은 화면이 따로 있어요. 인원별 수량은 파티 준비물 수량 계산기에서 확인할 수 있어요.'],
  ],
  articles: ['party-supplies', 'party-checklist', 'party-decoration-ideas'], related: ['room', 'birthday', 'home', 'yearend'],
};
const CALC_PATH = '/mall/calculator';
/** 주소(/mall/<slug>) → 묶음·분류·쏘플 추천 */
export function mallAnyViewOf(slug) {
  return String(slug || '').toLowerCase() === BEST.slug ? { kind: 'best', def: BEST } : mallViewOf(slug);
}
const guideOf = (kind, id) => (kind === 'best' ? BEST_GUIDE : (kind === 'set' ? SET_GUIDES : CAT_GUIDES)[id]);
const rowsOf = (kind, id, rows) => (kind === 'best' ? rows.filter((r) => r.pick) : kind === 'set' ? inSet(rows, id) : inCat(rows, id));
const pathOf = (kind, def) => (kind === 'cat' ? catPath(def) : `/mall/${def.slug}`);
const lastAt = (rows) => rows.map((r) => String(r.updated_at || '').slice(0, 10)).filter(Boolean).sort().pop() || '';
const kDate = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? `${m[1]}년 ${Number(m[2])}월 ${Number(m[3])}일` : ''; };
const jsonScript = (cls, data) => `<script type="application/json" class="${cls}">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
const ORG = (origin) => ({ '@type': 'Organization', name: '쏘플파티룸', url: origin + '/' });

/** 인원별 수량 표 — n명 한 줄 요약(인원 입력으로 바뀌는 자리) + 4·8·12·20명 표 */
function qtyOut(setId, n) {
  return qtyKeys(setId).map((k) => `<li><b>${esc(qtyRow(k).name)}</b><span>${esc(qtyText(k, n))}</span></li>`).join('');
}
function qtyTable(setId, linkFn = null) {
  const keys = qtyKeys(setId);
  return `<div class="mqt-scroll"><table class="mqt-table"><caption class="sr-only">${esc(OCC[setId] || '')} 인원별 준비 수량</caption><thead><tr><th scope="col">준비물</th>${QTY_COLS.map((n) => `<th scope="col">${n}명</th>`).join('')}<th scope="col">기준</th></tr></thead><tbody>${keys.map((k) => {
    const r = qtyRow(k);
    return `<tr><th scope="row">${linkFn ? linkFn(r) : esc(r.name)}</th>${QTY_COLS.map((n) => `<td>${esc(qtyText(k, n))}</td>`).join('')}<td class="mqt-rule">${esc(r.rule)}${r.note ? `<small>${esc(r.note)}</small>` : ''}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}
function qtySection(def, list, rows) {
  if (qtyKeys(def.id).length < 4) return '';
  const occ = OCC[def.id] || def.name;
  const link = (r) => {
    const c = catOf(r.cat);
    const href = list.some((p) => p.cat === r.cat) ? `#c-${r.cat}` : (c && CAT_GUIDES[c.id] && inCat(rows, c.id).length >= MIN ? catPath(c) : '');
    return href ? `<a class="link" href="${href}">${esc(r.name)}</a>` : esc(r.name);
  };
  return `<section class="mqt" id="qty" data-mq>
<h2 class="h2">${esc(occ)}, 인원별로 얼마나 준비할까요?</h2>
<p class="mqt-lead">${esc(qtyBasis(def.id)[0])}</p>
<div class="mqt-pick"><label for="mqN">인원</label><input id="mqN" class="mqt-n" type="number" inputmode="numeric" min="${QTY_MIN}" max="${QTY_MAX}" value="10"><span><b class="mqt-nlab">10</b>명이면 이만큼 준비해요</span></div>
<ul class="mqt-out">${qtyOut(def.id, 10)}</ul>
${qtyTable(def.id, link)}
<p class="muted small" style="margin-top:10px">다른 모임의 수량은 <a class="link" href="${CALC_PATH}">파티 준비물 수량 계산기</a>에서 볼 수 있어요.</p>
${jsonScript('mqt-data', qtyData(def.id))}
</section>`;
}
function stepsSection(def, list) {
  const occ = OCC[def.id] || def.name;
  const steps = planSteps(def.id, occ, list);
  if (!steps) return { html: '', steps: null, occ };
  return { steps, occ, html: `<section class="mv-plan" id="plan"><h2 class="h2">${esc(occ)} 준비 순서</h2><ol class="mv-steps">${steps.map(([w, t]) => `<li><b>${esc(w)}</b><span>${esc(t)}</span></li>`).join('')}</ol></section>` };
}

/** /mall/<slug> 화면 정보 */
export function mallViewMeta(view, rows, origin) {
  const { kind, def } = view;
  const g = guideOf(kind, def.id);
  if (!g) return null;
  const mine = rowsOf(kind, def.id, rows);
  if (mine.length < MIN) return null;
  const grouped = kind !== 'cat';   // 묶음·쏘플 추천은 분류별로 나눠 보여 줘요
  const all = rows.map(publicItem);
  const list = mine.map(publicItem);
  const path = pathOf(kind, def);
  const at = `mall-${def.slug}`;
  const links = kind === 'best' ? (MALL_LINKS || []).filter((l) => l.top) : linksFor(kind, def.id);
  const picks = list.filter((p) => p.pick);
  const updated = lastAt(mine);
  const qty = kind === 'set' ? qtySection(def, list, rows) : '';
  const plan = kind === 'set' ? stepsSection(def, list) : { html: '', steps: null };
  const faq = [kind === 'set' ? needFaq(g, list) : null, kind === 'set' && qty ? qtyFaq(def.id, OCC[def.id] || def.name) : null, ...g.faq, kind === 'best' ? null : pickFaq(g, list)].filter(Boolean);

  // 한눈에 보기
  // 준비물 화면에서는 상품이 많은 분류부터 보여 줘요 (연말 화면이면 시즌·행사가 맨 위로)
  const catRows = MALL_CATS.map((c, i) => [c, list.filter((p) => p.cat === c.id).length, i]).filter(([, n]) => n).sort((x, y) => (grouped ? y[1] - x[1] : 0) || x[2] - y[2]);
  const sum = [['상품', kind === 'best' ? `${list.length}가지 <span class="muted">(전체 ${all.length}가지 가운데)</span>` : `${list.length}가지 <span class="muted">(쏘플 추천 ${picks.length}가지)</span>`]];
  if (grouped) sum.push(['분류', catRows.map(([c, n]) => `<a class="link" href="#c-${c.id}">${esc(c.name)} ${n}</a>`).join(' · ')]);
  else {
    const used = MALL_SETS.map((s) => [s, list.filter((p) => p.tags.includes(s.id)).length]).filter(([s, n]) => n && SET_GUIDES[s.id] && inSet(rows, s.id).length >= MIN).sort((a, b) => b[1] - a[1]).slice(0, 6);
    if (used.length) sum.push(['많이 쓰는 곳', used.map(([s, n]) => `<a class="link" href="${setPath(s)}">${esc(s.name)} ${n}</a>`).join(' · ')]);
  }
  if (picks.length && kind !== 'best') sum.push(['쏘플 추천', esc(names(picks, 4)) + (picks.length > 4 ? ' 등' : '')]);
  if (qty) sum.push(['10명 기준', `${esc(qtyKeys(def.id).filter((k) => !qtyRow(k).fixed && !qtyRow(k).tiers).slice(0, 3).map((k) => `${qtyRow(k).name.replace(/\s*\(.*\)$/, '')} ${qtyText(k, 10)}`).join(' · '))} · <a class="link" href="#qty">인원별 수량 보기</a>`]);
  sum.push(['주문 · 배송', '쿠팡에서 주문해요. 가격과 도착 예정일은 쿠팡 화면이 기준이에요.']);
  const sumHtml = `<section class="qa-sum" aria-label="${esc(g.label)} 한눈에 보기"><h2 class="qa-sum-hd">${esc(g.label)} 한눈에 보기</h2><dl>${sum.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl></section>`;

  // 상품 목록
  let body, chips;
  if (grouped) {
    body = mallSections(list, { at, links: (MALL_LINKS || []).filter((l) => l.cat), heading: 'h2', cats: catRows.map(([c]) => c) });
    chips = `<a class="chip sm on" href="#catalog" data-cat-go="">전체 <b>${list.length}</b></a>` + catRows.map(([c, n]) => `<a class="chip sm" href="#c-${c.id}" data-cat-go="${c.id}">${esc(c.name)} <b>${n}</b></a>`).join('');
  } else {
    let first = 0;
    body = `<section class="ml-sec" id="c-${def.id}" data-cat="${def.id}"><div class="ml-grid">${list.map((p) => mallCard(p, { eager: first++ < 4, at })).join('')}</div></section>`;
    chips = MALL_CATS.filter((c) => inCat(rows, c.id).length >= MIN && CAT_GUIDES[c.id]).map((c) => `<a class="chip sm${c.id === def.id ? ' on' : ''}" href="${catPath(c)}">${esc(c.name)}</a>`).join('');
  }

  // 함께 보면 좋은 준비물
  const rel = (grouped ? (g.related || []) : MALL_SETS.map((s) => [s.id, list.filter((p) => p.tags.includes(s.id)).length]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id]) => id))
    .map(setOf).filter((s) => s && s.id !== def.id && SET_GUIDES[s.id] && inSet(rows, s.id).length >= MIN);
  const relHtml = rel.length ? `<h2 class="h3" style="margin-top:36px">함께 보면 좋은 준비물</h2><div class="ml-sets ml-sets-rel" style="margin-top:14px">${setCards(all, rel)}</div>` : '';
  const arts = grouped ? magCards(g.articles || []) : '';
  const more = kind === 'set' && def.more ? `<a class="box ml-next" href="${esc(def.more[0])}">${icon('search')}<span><b>${esc(def.more[1])}</b><small>쏘플파티룸에서 모임 장소까지 한 번에 정해요</small></span>${icon('chev-r', 'sm')}</a>` : '';
  const crumbMid = kind === 'best' ? '쏘플 추천' : kind === 'set' ? (def.group === 'place' ? '장소별 준비물' : '모임별 준비물') : '분류별 상품';
  const jump = [qty ? '<a class="chip sm" href="#qty">인원별 수량</a>' : '', plan.html ? '<a class="chip sm" href="#plan">준비 순서</a>' : '', '<a class="chip sm" href="#faq">자주 묻는 질문</a>'].join('');

  const html = `<section class="ml-hero mv-hero"><div class="wrap">
<nav class="crumb" aria-label="위치"><a href="/">홈</a>${icon('chev-r', 'sm')}<a href="/mall">쏘플파티몰</a>${icon('chev-r', 'sm')}<span>${esc(g.label)}</span></nav>
<span class="eyebrow">쏘플파티몰 · ${esc(crumbMid)}</span>
<h1 class="h1">${esc(g.label)} <span class="area-count">${list.length}가지</span></h1>
<p class="lead">${esc(g.lead)}</p>
<p class="mv-meta"><span>쏘플파티룸 편집팀</span>${updated ? `<span><time datetime="${updated}">${kDate(updated)}</time> 업데이트</span>` : ''}<button class="btn btn-ghost btn-sm" type="button" data-share="${esc(`${g.label} ${list.length}가지`)}">${icon('share', 'sm')}공유</button></p>
${sumHtml}
${moreLinks(links.filter((l) => !l.cat || kind === 'cat'), at)}
</div></section>
<nav class="ml-subnav" aria-label="${esc(g.label)} 분류"><div class="wrap"><div class="chips scroll" id="mallChips">${chips}${grouped ? `<span class="chip-gap" aria-hidden="true"></span>${jump}` : ''}</div></div></nav>
<section class="sec ml-catalog" id="catalog"><div class="wrap"><div id="mallRoot" data-view="${esc(def.slug)}">${body}</div></div></section>
<section class="sec mv-guide"><div class="wrap">
${qty}
${plan.html}
<h2 class="h2"${qty || plan.html ? ' style="margin-top:44px"' : ''}>${esc(g.label)}, 이렇게 챙겨요</h2>
<ul class="checks" style="margin-top:14px;max-width:760px">${g.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
<div id="faq">${faqHtml(faq, `${g.label} 자주 묻는 질문`)}</div>
${relHtml}
${arts ? `<h2 class="h3" style="margin-top:36px">읽어 보면 좋은 글</h2><div style="margin-top:12px">${arts}</div>` : ''}
<div style="margin-top:36px">${coupangBox(MALL_WIDGETS, { title: `${g.label}, 쿠팡에서 더 찾아보기` })}</div>
<div class="ml-end-grid" style="margin-top:32px">${more}<a class="box ml-next" href="/mall">${icon('bag')}<span><b>쏘플파티몰 전체 보기</b><small>장소별·모임별 준비물과 전체 상품</small></span>${icon('chev-r', 'sm')}</a><a class="box ml-next" href="${CALC_PATH}">${icon('list')}<span><b>준비물 수량 계산기</b><small>인원만 넣으면 음료·식기·간식 수량이 나와요</small></span>${icon('chev-r', 'sm')}</a></div>
<div class="ml-notice"><h2 class="h4">쏘플파티몰 안내</h2><ul>
<li>${esc(MALL_DISCLOSURE)}</li>
<li>상품 정보와 가격, 배송, 재고는 쿠팡 화면이 기준이에요. 가격은 자주 바뀌어서 쏘플 화면에는 적지 않았어요.</li>
<li>「쿠팡에서 보기」를 누르면 새 창에서 쿠팡이 열려요. 휴대폰에 쿠팡 앱이 깔려 있으면 쿠팡 앱으로, 없으면 쿠팡 모바일 웹으로 이어져요.</li>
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
  const title = kind === 'best' ? `파티용품 추천 ${list.length}가지 — ${g.tail} | 쏘플파티몰` : `${g.label} 추천 ${list.length}가지 — ${g.tail} | 쏘플파티몰`;
  return {
    title, fullTitle: true, desc,
    keywords: [...g.kw, '쏘플파티몰', '쏘플파티룸'].join(', '),
    image: OG_MALL.has(def.slug) ? ogImg(`mall/${def.slug}`) : ogImg('page/mall'),
    head: `<link rel="alternate" type="text/markdown" href="${origin}${path}.md" title="${esc(g.label)} (마크다운)">${updated ? `<meta property="og:updated_time" content="${updated}T09:00:00+09:00">` : ''}`,
    jsonld: [
      { '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': origin + path + '#page', url: origin + path, name: `${g.label} — 쏘플파티몰`, description: desc, inLanguage: 'ko-KR', isPartOf: { '@type': 'WebSite', name: '쏘플파티룸', url: origin + '/' }, about: g.kw.slice(0, 5),
        ...(updated ? { dateModified: updated } : {}), author: ORG(origin), publisher: ORG(origin),
        mainEntity: { '@type': 'ItemList', name: g.label, numberOfItems: list.length, itemListElement: list.slice(0, 60).map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: `${origin}${path}#p-${p.id}`, ...(p.img ? { image: p.img } : {}) })) } },
      breadcrumbJsonLd(origin, [['홈', '/'], ['쏘플파티몰', '/mall'], [g.label, path]]),
      faqJsonLd(faq),
      plan.steps ? { '@context': 'https://schema.org', '@type': 'HowTo', name: `${plan.occ} 준비 순서`, inLanguage: 'ko-KR', step: plan.steps.map(([w, t], i) => ({ '@type': 'HowToStep', position: i + 1, name: w, text: t, url: `${origin}${path}#plan` })) } : null,
    ].filter(Boolean),
    html: { '#mvRoot': html },
    adTop: true,   // 쿠팡 링크가 있는 화면 — 맨 위에 대가성 문구
  };
}

/* ---------------- 파티 준비물 수량 계산기 (/mall/calculator) ---------------- */
const CALC_FAQ = [
  ['10명 파티에 음료는 몇 리터 준비해요?', '한 사람에 500mL를 기준으로 10명이면 5L예요. 1.5L 페트병으로 서너 병이에요. 밤새 노는 모임이거나 여름이면 두 배로 잡으세요.'],
  ['파티 케이크는 몇 호를 사야 해요?', '2~3명은 1호, 4~6명은 2호, 7~9명은 3호가 무난해요. 10명부터는 3호 두 개나 2단 케이크로 나누는 편이 좋아요. 호수 크기는 가게마다 조금씩 달라요.'],
  ['구워 먹을 고기는 1인당 얼마나 준비해요?', '한 사람에 200~300g이 기준이에요. 10명이면 2.5kg 안팎이에요. 다른 음식이 많으면 200g, 고기가 메인이면 300g으로 잡으세요.'],
  ['일회용 접시와 컵은 몇 개 필요해요?', '둘 다 인원수의 두 배로 준비해요. 10명이면 접시 20장, 컵 20개예요. 음식과 디저트를 따로 담고, 중간에 컵을 바꿔 쓰는 사람이 있어서예요.'],
  ['얼음은 얼마나 사야 해요?', '한 사람에 300g이 기준이에요. 10명이면 3kg이에요. 여름이나 야외에서는 금방 녹으니 넉넉히 챙기고 아이스박스에 담아 두세요.'],
  ['풍선은 몇 개가 필요해요?', '인원보다 꾸밀 벽 크기에 맞춰요. 포토존으로 쓸 벽 한 면에 30~50개면 충분하고, 나이나 기념일 숫자 풍선은 따로 한두 개 준비해요.'],
];
const calcSets = (rows) => MALL_SETS.filter((s) => qtyKeys(s.id).length >= 4 && SET_GUIDES[s.id] && inSet(rows, s.id).length >= MIN);

export function mallCalcMeta(rows, origin) {
  const sets = calcSets(rows);
  if (!sets.length) return null;
  const first = sets.find((s) => s.id === 'birthday') || sets[0];
  const updated = lastAt(rows);
  const data = { min: QTY_MIN, max: QTY_MAX, sets: Object.fromEntries(sets.map((s) => [s.id, { name: OCC[s.id] || s.name, label: SET_GUIDES[s.id].label, path: setPath(s), rows: qtyData(s.id).rows }])) };
  const title = '파티 준비물 수량 계산기 — 인원별 음료 · 음식 · 식기 수량 | 쏘플파티몰';
  const desc = '인원만 넣으면 음료, 얼음, 접시와 컵, 간식, 고기, 케이크 호수까지 얼마나 준비할지 알려 줘요. 생일파티, 홈파티, 캠핑, MT, 연말 모임 등 모임별 수량표도 함께 볼 수 있어요.';
  const html = `<section class="ml-hero mv-hero"><div class="wrap">
<nav class="crumb" aria-label="위치"><a href="/">홈</a>${icon('chev-r', 'sm')}<a href="/mall">쏘플파티몰</a>${icon('chev-r', 'sm')}<span>준비물 수량 계산기</span></nav>
<span class="eyebrow">쏘플파티몰 · 준비 도구</span>
<h1 class="h1">파티 준비물 수량 계산기</h1>
<p class="lead">몇 명이 모이는지만 넣으면 음료와 얼음, 접시와 컵, 간식, 고기, 케이크 호수까지 얼마나 준비할지 알려 드려요. 2~3시간 모임을 기준으로 쏘플파티룸이 권하는 어림 수량이에요.</p>
<p class="mv-meta"><span>쏘플파티룸 편집팀</span>${updated ? `<span><time datetime="${updated}">${kDate(updated)}</time> 업데이트</span>` : ''}<button class="btn btn-ghost btn-sm" type="button" data-share="파티 준비물 수량 계산기">${icon('share', 'sm')}공유</button></p>
<section class="mqt mqt-calc" id="qty" data-mq>
<div class="mqt-pick"><label for="mqSet">모임</label><select id="mqSet" class="mqt-set">${sets.map((s) => `<option value="${s.id}"${s.id === first.id ? ' selected' : ''}>${esc(OCC[s.id] || s.name)}</option>`).join('')}</select><label for="mqN">인원</label><input id="mqN" class="mqt-n" type="number" inputmode="numeric" min="${QTY_MIN}" max="${QTY_MAX}" value="10"><span>명</span></div>
<p class="mqt-head"><b class="mqt-nlab">10</b>명 <b class="mqt-slab">${esc(OCC[first.id] || first.name)}</b> 기준으로 이만큼 준비해요</p>
<ul class="mqt-out">${qtyOut(first.id, 10)}</ul>
<p class="mqt-go"><a class="btn btn-red" href="${setPath(first)}">${icon('bag')}<span class="mqt-golab">${esc(SET_GUIDES[first.id].label)}</span> 보러 가기</a></p>
${jsonScript('mqt-data', data)}
</section>
</div></section>
<section class="sec mv-guide"><div class="wrap">
<h2 class="h2">수량은 이렇게 잡아요</h2>
<dl class="mqt-rules">${QTY_RULES.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
<h2 class="h2" style="margin-top:44px">모임별 수량표</h2>
<p class="mqt-lead">모임마다 꼭 챙기는 것이 달라요. 표의 모임 이름을 누르면 그 모임에 맞는 준비물을 볼 수 있어요.</p>
${sets.map((s) => `<section class="mqt mqt-static" id="q-${s.slug}"><h3 class="h3"><a href="${setPath(s)}">${esc(OCC[s.id] || s.name)}</a> <small class="muted">${esc(SET_GUIDES[s.id].label)} ${inSet(rows, s.id).length}가지</small></h3>${qtyBasis(s.id)[0] !== qtyBasis('birthday')[0] ? `<p class="muted small" style="margin-top:6px">${esc(qtyBasis(s.id)[0])}</p>` : ''}${qtyTable(s.id)}</section>`).join('')}
<div id="faq">${faqHtml(CALC_FAQ, '수량 계산 자주 묻는 질문')}</div>
<div class="ml-end-grid" style="margin-top:32px"><a class="box ml-next" href="/mall">${icon('bag')}<span><b>쏘플파티몰 전체 보기</b><small>장소별·모임별 준비물과 전체 상품</small></span>${icon('chev-r', 'sm')}</a><a class="box ml-next" href="/planner#check">${icon('list')}<span><b>준비물 체크리스트 · N빵</b><small>빠뜨린 게 없는지 체크하고 비용도 나눠요</small></span>${icon('chev-r', 'sm')}</a><a class="box ml-next" href="/rooms">${icon('search')}<span><b>파티할 지점 찾기</b><small>날짜·인원·노래방·바베큐로 고르기</small></span>${icon('chev-r', 'sm')}</a></div>
</div></section>`;
  return {
    title, fullTitle: true, desc,
    keywords: '파티 준비물 수량, 파티 음식 양, 파티 음료 양, 인원별 준비물, 케이크 호수 인원, 바베큐 고기 양, 파티 준비물 계산기, 쏘플파티몰, 쏘플파티룸',
    image: OG_MALL.has('calculator') ? ogImg('mall/calculator') : ogImg('page/mall'),
    head: `<link rel="alternate" type="text/markdown" href="${origin}${CALC_PATH}.md" title="파티 준비물 수량 계산기 (마크다운)">`,
    jsonld: [
      { '@context': 'https://schema.org', '@type': 'WebPage', '@id': origin + CALC_PATH + '#page', url: origin + CALC_PATH, name: '파티 준비물 수량 계산기 — 쏘플파티몰', description: desc, inLanguage: 'ko-KR', isPartOf: { '@type': 'WebSite', name: '쏘플파티룸', url: origin + '/' }, ...(updated ? { dateModified: updated } : {}), author: ORG(origin), publisher: ORG(origin),
        about: ['파티 준비물 수량', '인원별 음료 양', '케이크 호수'] },
      breadcrumbJsonLd(origin, [['홈', '/'], ['쏘플파티몰', '/mall'], ['준비물 수량 계산기', CALC_PATH]]),
      faqJsonLd(CALC_FAQ),
    ],
    html: { '#mvRoot': html },
  };
}

/* ---------------- 마크다운으로 내보내기 (/mall/<slug>.md) — AI 검색·에이전트가 읽기 쉬운 형태 ---------------- */
const mdTable = (setId) => [`| 준비물 | ${QTY_COLS.map((n) => `${n}명`).join(' | ')} | 기준 |`, `|---|${QTY_COLS.map(() => '---').join('|')}|---|`,
  ...qtyKeys(setId).map((k) => `| ${qtyRow(k).name} | ${QTY_COLS.map((n) => qtyText(k, n)).join(' | ')} | ${qtyRow(k).rule} |`)];
const mdNote = (base, path, updated) => ['', `- 화면 주소: ${base}${path}`, ...(updated ? [`- 업데이트: ${updated}`] : []), '- 만든 곳: 쏘플파티룸 (https://ssople.com)', `- 안내: ${MALL_DISCLOSURE} 주문·결제·배송은 쿠팡에서 하고, 가격과 재고는 쿠팡 화면이 기준이에요.`, ''];

export function mallMarkdown(slug, rows, base) {
  const k = String(slug || '').toLowerCase();
  if (k === 'index') {
    const views = mallViews(rows);
    return ['# 쏘플파티몰 — 파티 준비물 모음', '', `쏘플파티룸이 고른 파티 준비물 ${rows.length}가지를 장소별·모임별·분류별로 모아 둔 곳이에요.`, ...mdNote(base, '/mall', lastAt(rows)),
      '## 준비 도구', '', `- [파티 준비물 수량 계산기](${base}${CALC_PATH}.md): 인원별 음료·얼음·식기·간식·고기 수량과 케이크 호수`, '',
      '## 장소별 · 모임별 준비물', '', ...views.filter((v) => v.kind === 'set').map((v) => `- [${v.g.label} ${v.n}가지](${base}${v.path}.md): ${v.g.lead}`), '',
      '## 분류별 상품', '', ...views.filter((v) => v.kind !== 'set').map((v) => `- [${v.g.label} ${v.n}가지](${base}${v.path}.md): ${v.g.lead}`), '',
      '## 자주 묻는 질문', '', ...MALL_FAQ.flatMap(([q, a]) => [`### ${q}`, '', a, '']),
    ].join('\n');
  }
  if (k === 'calculator') {
    const sets = calcSets(rows);
    return ['# 파티 준비물 수량 계산기 — 인원별 음료 · 음식 · 식기 수량', '', '2~3시간 모임을 기준으로 쏘플파티룸이 권하는 어림 수량이에요. 오래 놀거나 식사를 겸하면 조금 더 넉넉히 잡으세요.', ...mdNote(base, CALC_PATH, lastAt(rows)).filter((l) => !l.startsWith('- 안내')),
      '## 수량을 잡는 기준', '', ...QTY_RULES.map(([t, v]) => `- **${t}**: ${v}`), '',
      '## 모임별 수량표', '', ...sets.flatMap((s) => [`### ${OCC[s.id] || s.name} — [${SET_GUIDES[s.id].label}](${base}${setPath(s)})`, '', ...(qtyBasis(s.id)[0] !== qtyBasis('birthday')[0] ? [qtyBasis(s.id)[0], ''] : []), ...mdTable(s.id), '']),
      '## 자주 묻는 질문', '', ...CALC_FAQ.flatMap(([q, a]) => [`### ${q}`, '', a, '']),
    ].join('\n');
  }
  const view = mallAnyViewOf(k);
  if (!view) return null;
  const { kind, def } = view;
  const g = guideOf(kind, def.id);
  const mine = g ? rowsOf(kind, def.id, rows) : [];
  if (!g || mine.length < MIN) return null;
  const list = mine.map(publicItem);
  const path = pathOf(kind, def);
  const out = [`# ${g.label} ${list.length}가지 — 쏘플파티몰`, '', g.lead, ...mdNote(base, path, lastAt(mine))];
  out.push('## 상품', '');
  for (const c of MALL_CATS) {
    const ps = list.filter((p) => p.cat === c.id);
    if (!ps.length) continue;
    if (kind !== 'cat') out.push(`### ${c.name} (${ps.length}가지)`, '');
    for (const p of ps) out.push(`- **${p.name}**${p.pick ? ' (쏘플 추천)' : ''}${p.note ? ` — ${p.note}` : ''} [보기](${base}${path}#p-${p.id})`);
    out.push('');
  }
  if (kind === 'set' && qtyKeys(def.id).length >= 4) out.push(`## ${OCC[def.id] || def.name}, 인원별 준비 수량`, '', qtyBasis(def.id)[0], '', ...mdTable(def.id), '');
  const steps = kind === 'set' ? planSteps(def.id, OCC[def.id] || def.name, list) : null;
  if (steps) out.push(`## ${OCC[def.id] || def.name} 준비 순서`, '', ...steps.map(([w, t], i) => `${i + 1}. **${w}** — ${t}`), '');
  out.push(`## ${g.label}, 이렇게 챙겨요`, '', ...g.tips.map((t) => `- ${t}`), '');
  const faq = [kind === 'set' ? needFaq(g, list) : null, kind === 'set' ? qtyFaq(def.id, OCC[def.id] || def.name) : null, ...g.faq].filter(Boolean);
  out.push('## 자주 묻는 질문', '', ...faq.flatMap(([q, a]) => [`### ${q}`, '', a, '']));
  const rel = (g.related || []).map(setOf).filter((s) => s && SET_GUIDES[s.id] && inSet(rows, s.id).length >= MIN);
  if (rel.length) out.push('## 함께 보면 좋은 준비물', '', ...rel.map((s) => `- [${SET_GUIDES[s.id].label}](${base}${setPath(s)}.md)`), '');
  out.push(`[쏘플파티몰 전체 보기](${base}/mall/index.md) · [파티 준비물 수량 계산기](${base}${CALC_PATH}.md)`);
  return out.join('\n');
}

/* ---------------- 쏘플파티몰 첫 화면에 보태는 것 ---------------- */
export function mallHomeExtras(rows, origin, month) {
  const views = mallViews(rows);
  const season = MALL_SEASONS[month] || null;
  const links = MALL_LINKS || [];
  const guideLinks = `<div class="ml-index"><h2 class="h3">준비물 화면 바로가기</h2><p class="ml-index-row"><b>장소 · 모임</b>${views.filter((v) => v.kind === 'set').map((v) => `<a href="${v.path}">${esc(v.g.label)}</a>`).join('')}</p><p class="ml-index-row"><b>분류</b>${views.filter((v) => v.kind === 'cat').map((v) => `<a href="${v.path}">${esc(v.g.label)}</a>`).join('')}</p><p class="ml-index-row"><b>준비 도구</b><a href="${CALC_PATH}">파티 준비물 수량 계산기</a>${views.filter((v) => v.kind === 'best').map((v) => `<a href="${v.path}">${esc(v.g.label)} ${v.n}가지</a>`).join('')}</p></div>`;
  return {
    season, links, widgets: MALL_WIDGETS,
    faqHtml: faqHtml(MALL_FAQ, '쏘플파티몰 자주 묻는 질문').replace('style="margin-top:28px"', 'style="margin-top:0"') + guideLinks,
    jsonld: [
      faqJsonLd(MALL_FAQ),
      { '@context': 'https://schema.org', '@type': 'ItemList', name: '쏘플파티몰 장소별 · 모임별 · 분류별 준비물', numberOfItems: views.length + 1, itemListElement: [...views.map((v, i) => ({ '@type': 'ListItem', position: i + 1, name: `${v.g.label} ${v.n}가지`, url: origin + v.path })), { '@type': 'ListItem', position: views.length + 1, name: '파티 준비물 수량 계산기', url: origin + CALC_PATH }] },
    ].filter(Boolean),
  };
}

/* ---------------- 다른 화면에 끼워 넣는 추천 줄 ---------------- */
// inner: 쿠팡이 아니라 쏘플파티몰 준비물 화면으로 보내는 줄 (지점·목적별·테마·첫 화면). 쿠팡 링크와 광고 문구는 쏘플파티몰 화면과 파티 가이드 글에만 둬요.
function setStrip(rows, id, { at, title, sub, n = 8, inner = false } = {}) {
  const s = setOf(id), g = SET_GUIDES[id];
  if (!s || !g) return '';
  const mine = inSet(rows, id);
  if (mine.length < MIN) return '';
  return mallStrip(pickItems(rows, { sets: [id], n }), { title: title || (inner ? `${g.label}, 쏘플파티몰에서` : `${g.label}, 쿠팡에서 바로`), sub: sub || `쏘플이 고른 ${g.label} ${mine.length}가지 가운데 몇 가지예요.`, more: [setPath(s), `${mine.length}가지 모두 보기`], at, hrefOf: inner ? (p) => `${setPath(s)}#p-${p.id}` : null });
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
  return setStrip(rows, 'room', { at: `room:${s.code}`, inner: true, title: '이 지점에 챙겨 가면 좋은 준비물', sub: '테이블·냉장고 같은 큰 물건은 지점에 있어요. 풍선과 식기, 간식 같은 소모품만 챙기세요.' });
}
/** 목적별 화면(/purpose-birthday …) */
export function purposeStrip(rows, key) {
  const id = PURPOSE_MALL[key];
  return id ? setStrip(rows, id, { at: `purpose:${key}`, inner: true }) : '';
}
/** 테마 화면(/theme/boardgame …) */
export function themeStrip(rows, slug) {
  const id = THEME_MALL[slug];
  return id ? setStrip(rows, id, { at: `theme:${slug}`, inner: true }) : '';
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
  // 첫 화면은 쏘플파티룸 소개 화면이라 쿠팡으로 바로 보내지 않고 쏘플파티몰 준비물 화면으로 보내요
  const hrefOf = (p) => { const s = sets.find((x) => p.tags.includes(x.id)) || sets[0]; return `${setPath(s)}#p-${p.id}`; };
  return mallStrip(pickItems(rows, { sets: sets.map((x) => x.id), n: 10 }), { title: season.title, sub: season.desc, more: [setPath(sets[0]), `${SET_GUIDES[sets[0].id].label} 보기`], at: 'home', hrefOf });
}

/** llms-full.txt 에 넣을 쏘플파티몰 안내 (묶음별 첫 문장 · 질문과 답) */
export function mallLlmsFull(rows, base) {
  const out = [];
  for (const v of mallViews(rows).filter((x) => x.kind === 'set')) {
    const list = inSet(rows, v.def.id).map(publicItem);
    out.push(`### ${v.g.label} (${v.n}가지) — ${base}${v.path}`, '', v.g.lead, '');
    for (const t of v.g.tips) out.push(`- ${t}`);
    for (const [q, an] of [needFaq(v.g, list), qtyFaq(v.def.id, OCC[v.def.id] || v.def.name), ...v.g.faq].filter(Boolean)) out.push(`- 질문: ${q}`, `  답: ${an}`);
    const steps = planSteps(v.def.id, OCC[v.def.id] || v.def.name, list);
    if (steps) out.push(`- 준비 순서: ${steps.map(([w, t]) => `${w} — ${t}`).join(' / ')}`);
    out.push('');
  }
  out.push(`### 파티 준비물 수량 기준 — ${base}${CALC_PATH}`, '', '2~3시간 모임을 기준으로 쏘플파티룸이 권하는 어림 수량이에요.', '', ...QTY_RULES.map(([t, x]) => `- ${t}: ${x}`), '');
  return out;
}

/** llms.txt 에 넣을 쏘플파티몰 줄 */
export function mallLlmsLines(rows, base) {
  return [
    `- [파티 준비물 수량 계산기](${base}${CALC_PATH}): 인원만 넣으면 음료·얼음·접시와 컵·간식·고기 수량과 케이크 호수를 알려 줘요. 모임별 수량표도 있어요.`,
    ...mallViews(rows).map((v) => `- [${v.g.label} ${v.n}가지](${base}${v.path}): ${v.g.lead}`),
    `- 마크다운: 쏘플파티몰 화면은 주소 뒤에 .md 를 붙이면 같은 내용을 마크다운으로 받을 수 있어요. 예: ${base}/mall/index.md · ${base}/mall/birthday.md · ${base}${CALC_PATH}.md`,
  ];
}
/** 사이트맵·새 소식(RSS)에 넣을 쏘플파티몰 화면 — [주소, 제목, 설명] */
export function mallFeed(rows) {
  const out = mallViews(rows).map((v) => [v.path, `${v.g.label} 추천 ${v.n}가지 — 쏘플파티몰`, v.g.lead]);
  if (calcSets(rows).length) out.push([CALC_PATH, '파티 준비물 수량 계산기 — 인원별 음료 · 음식 · 식기 수량', '인원만 넣으면 음료, 얼음, 접시와 컵, 간식, 고기, 케이크 호수까지 얼마나 준비할지 알려 줘요.']);
  return out;
}
