// 공유 미리보기(카카오톡·검색)용 — 정적 화면에 제목·설명·대표 이미지를 채워 보낸다
import { ensureSchema } from './db.js';
import { loadSpaces, publicSpace, photoUrl } from './spaces.js';
import { parseJSON, todayKST, shuffle } from './util.js';
import { imgUrl } from './community.js';
import { getSettings } from './db.js';
import { REGION_SLUGS, AREA_SLUGS, regionPath, areaPath, domainLive, canonicalHostOf, verifyTags, orgJsonLd, websiteJsonLd, roomJsonLd, breadcrumbJsonLd, areaJsonLd, areaHtml, areaPaths, findArea, jsonLdTag, minPrice, featList, faqJsonLd, areaGuidePairs, areaGuideDesc, BRAND_FACTS } from './seo.js';
import { roomFaq, roomDesc, areaFaq, summaryHtml, faqHtml, addrOk, nm, stats, won as wonA } from './answers.js';
import { THEMES, themesFor, themePath, themeList, themeChipsHtml, roomThemeLinks } from './themes.js';
import { MAGAZINE, SEARCH_GUIDES } from './magazine-index.js';
import { GAMES } from './games-index.js';
import { OG_ROOMS, OG_AREAS, ogImg } from './og.js';
import { publicGallery, photoKeys, galleryAt, isReal, galleryRaw } from './gallery.js';
import { homeBlocks, roomsBlocks, locationsBlocks, areaChipsHtml, roomPriceHtml, roomBookHtml, nearRoomsHtml, galleryBlocks, roomCardHtml } from './ssr-lists.js';
import { edgeServe, contentVersion, setEdge, normQuery, assetTag } from './edge.js';
import { loadMall, mallBlocks, AD_TOP } from './mall.js';
import { mallHomeExtras, magStrip, roomStrip, purposeStrip, plannerStrip, homeStrip, mallFeed } from './mall-pages.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const LS = new RegExp(String.fromCharCode(0x2028), 'g');
const PS = new RegExp(String.fromCharCode(0x2029), 'g');
const safeJson = (v) => JSON.stringify(v).replace(/</g, '\\u003c').replace(LS, '\\u2028').replace(PS, '\\u2029');
/** 구글 애널리틱스(GA4) — 관리자 설정 seo.ga4_id(G-로 시작)가 있을 때만 넣는다. 비어 있으면 아무것도 넣지 않는다 */
const GA_RE = /^G-[A-Z0-9]{4,16}$/;
export function gaTag(st) {
  const id = String((st && st['seo.ga4_id']) || '').trim().toUpperCase();
  if (!GA_RE.test(id)) return '';
  return `<script async src="https://www.googletagmanager.com/gtag/js?id=${id}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${id}');</script>`;
}

const won = (n) => (n ? (n % 10000 === 0 ? `${n / 10000}만원` : `${(n / 10000).toFixed(1)}만원`) : '');

export async function renderPage(context, template, metaFn) {
  const { request, env } = context;
  const url = new URL(request.url);
  const tpl = await env.ASSETS.fetch(new Request(new URL(template, url.origin), { headers: { accept: 'text/html' } }));
  if (!tpl.ok) return tpl;
  let meta = null;
  let base = url.origin;
  let st = {};
  try {
    if (env.DB) {
      await ensureSchema(env);
      st = await getSettings(env.DB).catch(() => ({}));
      base = siteBase(url, st, await domainLive(env));
      meta = await metaFn(env, context.params, url, base);   // base: 절대 주소(구조화 데이터)용 대표 주소
    }
  } catch (e) { meta = null; }
  const abs = (u) => (!u ? '' : /^https?:\/\//.test(u) ? u : base + u);
  const title = meta?.title ? (meta.fullTitle ? meta.title : `${meta.title} | 쏘플파티룸`) : null;
  const verify = (await verifyTags(env)) + gaTag(st);
  const injected = meta?.html || {};
  const rw = new HTMLRewriter()
    .on('title', { element(el) { if (title) el.setInnerContent(title); } })
    .on('meta[name="description"]', { element(el) { if (meta?.desc) el.setAttribute('content', meta.desc); } })
    .on('meta[name="keywords"]', { element(el) { if (meta?.keywords) el.setAttribute('content', meta.keywords); } })
    .on('meta[property="og:title"]', { element(el) { if (title) el.setAttribute('content', title); } })
    .on('meta[property="og:description"]', { element(el) { if (meta?.desc) el.setAttribute('content', meta.desc); } })
    // 트위터 카드 제목·설명도 og 와 같게 (화면 틀에 적힌 "지점 상세"·"지역별 파티룸" 같은 기본 문구가 남지 않게)
    .on('meta[name="twitter:title"]', { element(el) { if (title) el.setAttribute('content', title); } })
    .on('meta[name="twitter:description"]', { element(el) { if (meta?.desc) el.setAttribute('content', meta.desc); } })
    .on('meta[property="og:image"]', { element(el) { el.setAttribute('content', abs(meta?.image || el.getAttribute('content'))); } })
    .on('meta[name="twitter:image"]', { element(el) { el.setAttribute('content', abs(meta?.image || el.getAttribute('content'))); } })
    .on('meta[property="og:image:alt"]', { element(el) { if (title) el.setAttribute('content', title); } })
    .on('meta[property="og:url"]', { element(el) { el.setAttribute('content', base + url.pathname); } })
    .on('link[rel="canonical"]', { element(el) { el.setAttribute('href', base + url.pathname); } })
    .on('head', {
      element(el) {
        if (verify) el.append(verify, { html: true });
        if (meta?.data) el.append(`<script>window.__SSR__=${safeJson(meta.data)}</script>`, { html: true });
        // 지점 화면의 첫 사진 — 스크립트가 그리기 전에 미리 받기 시작해요 (화면에서 가장 큰 그림)
        const first = meta?.data?.space?.photos?.[0];
        if (typeof first === 'string' && /^(\/(api\/img|assets)\/|https:\/\/)/.test(first)) el.append(`<link rel="preload" as="image" href="${esc(first)}" fetchpriority="high">`, { html: true });
        if (meta?.noindex) el.append('<meta name="robots" content="noindex">', { html: true });
        if (meta?.head) el.append(meta.head, { html: true });   // 화면마다 따로 넣는 머리말 (마크다운 주소 · 고친 날짜)
        for (const j of meta?.jsonld || []) el.append(jsonLdTag(j), { html: true });
      },
    });
  // 쿠팡 링크가 있는 화면 — 본문 맨 위(제목보다 먼저)에 대가성 문구
  if (meta?.adTop) rw.on('main', { element(el) { el.prepend(AD_TOP, { html: true }); } });
  for (const [sel, htmlStr] of Object.entries(injected)) rw.on(sel, { element(el) { el.setInnerContent(htmlStr, { html: true }); } });
  // 화면 틀의 자리 뒤에 덧붙이는 조각 (쏘플파티몰 추천 줄처럼, 화면 스크립트가 다시 그리지 않는 자리)
  for (const [sel, htmlStr] of Object.entries(meta?.after || {})) if (htmlStr) rw.on(sel, { element(el) { el.after(htmlStr, { html: true }); } });
  const out = rw.transform(tpl);
  const headers = new Headers(out.headers);
  headers.set('cache-control', 'public, max-age=60');
  headers.set('content-type', 'text/html; charset=utf-8');
  return new Response(out.body, { status: meta ? 200 : 404, headers });
}

/** 빌드 때 화면 파일에 넣어 둔 기본 주소 — 서버가 실제 주소로 바꿔 끼운다 (build.py SITE와 같아야 한다) */
export const BUILD_SITE = 'https://ssople.com';   // 화면 파일에 적힌 기본 주소 — 실제 대표 주소(연결 전엔 ssople.pages.dev)로 바꿔 끼운다

/** 이 화면의 대표 주소: 설정에 대표 주소(seo.canonical_host)가 있으면 그것, 없으면 지금 접속한 주소 */
export function siteBase(url, st, isLive = false) {
  const host = canonicalHostOf(url, st, isLive);
  if (host) return 'https://' + host;
  // 미리보기 배포(브랜치.ssople.pages.dev)는 정식 주소를 기본 주소로 가리킨다
  if (/^[^.]+\.ssople\.pages\.dev$/.test(url.hostname)) return BUILD_SITE;
  return url.origin;
}

/** 가장자리 캐시 시간 — 공개 화면은 60초 동안 그대로 나눠 쓰고, 10분 안에는 저장본을 먼저 보여 주며 뒤에서 새로 만들어요.
 *  지점·설정을 고치면 내용 버전이 올라가서 바로 새로 만들어요 (edge.js) */
export const HTML_EDGE = { ttl: 60, swr: 600 };

/** 목적별 화면에 어울리는 지점 (assets/js/purpose.js 의 RULE 과 같은 조건) */
const pzone = (s, re) => (s.feat?.zones || []).some((z) => re.test(z));
const psize = (s) => Number(String(s.info?.size || '').replace(/\D/g, '')) || 0;
const PURPOSE_RULE = {
  birthday: { label: '생일파티', f: (s) => s.feat?.karaoke?.on },
  bridal: { label: '브라이덜 샤워', f: (s) => pzone(s, /테라스|루프탑|베란다|파우더/) || ((s.max || 0) <= 15 && (s.base || 9) <= 6) },
  yearend: { label: '송년회', f: (s) => (s.max || 0) >= 20 },
  workshop: { label: '워크숍', f: (s) => s.feat?.projector },
  filming: { label: '촬영 대관', f: (s) => psize(s) >= 25 || pzone(s, /테라스|루프탑/) },
  reunion: { label: '동창회·모임', f: (s) => (s.feat?.games || []).length >= 5 || s.feat?.console },
};

/** 공개 화면 하나를 가장자리 캐시로 — 키: 주소 + 화면 틀 ETag + 내용 버전 */
export async function edgeHtml(context, tag, build, { query = true } = {}) {
  const url = new URL(context.request.url);
  setEdge(url, context.env);
  const cv = await contentVersion();
  const q = query ? normQuery(url.toString()) : '';
  return edgeServe(context, `html${url.pathname}?${q}#${tag}.${cv}`, build, HTML_EDGE);
}
/** 화면 틀 파일로 그리는 화면(지점 상세·지역별) — 틀 ETag를 붙여 가장자리 캐시로 */
export async function edgePage(context, template, build) {
  const url = new URL(context.request.url);
  return edgeHtml(context, await assetTag(context.env, url.origin, template), build);
}

/** 고정 화면(홈·지점 찾기·파티 가이드 등) — 정식 주소·공유 주소·빵부스러기를 실제 대표 주소로 채운다 */
export async function renderStatic(context) {
  const res = await context.next();
  const ct = res.headers.get('content-type') || '';
  if (!res.ok || !ct.includes('text/html')) return res;
  // 이 화면들은 주소(경로)만으로 내용이 정해져요 — 쿼리는 캐시 키에서 빼요
  const tag = (res.headers.get('etag') || '').replace(/[^\w-]/g, '').slice(0, 40);
  return edgeHtml(context, tag, () => buildStatic(context, res), { query: false });
}

async function buildStatic(context, tpl) {
  let res = tpl;
  const url = new URL(context.request.url);
  let st = {};
  let extra = '';
  try {
    if (context.env.DB) {
      await ensureSchema(context.env);
      st = await getSettings(context.env.DB);
      extra += await verifyTags(context.env);
    }
  } catch { /* DB 연결 전이면 기본 화면만 */ }
  extra += gaTag(st);
  // 첫 화면·지점 찾기·지역별 지점 — 지점 목록을 서버가 미리 채워서, 검색 로봇이 스크립트 없이도 지점 이름·주소·요금·링크를 읽게 한다
  let blocks = null;
  let lists = null;   // 지점 목록 구조화 데이터 (지점 찾기·지역별 지점·목적별 화면)
  const page = url.pathname.replace(/\/+$/, '') || '/';
  try {
    if (context.env.DB && ['/', '/index', '/rooms', '/locations', '/gallery'].includes(page)) {
      const spaces = await loadSpaces(context.env.DB);
      if (spaces.length) blocks = page === '/rooms' ? roomsBlocks(spaces) : page === '/locations' ? locationsBlocks(spaces) : page === '/gallery' ? galleryBlocks(spaces) : homeBlocks(spaces, st);
      if (spaces.length && (page === '/rooms' || page === '/locations')) {
        lists = { name: page === '/rooms' ? '쏘플파티룸 지점 목록' : '쏘플파티룸 지역별 지점', list: spaces };
        blocks = { ...(blocks || {}), '#themeLinks': themeChipsHtml(spaces, null) };
      }
    }
    // 목적별 화면(생일파티·브라이덜 샤워 …) — 맞는 지점 카드를 서버가 먼저 그려 둬요 (손님 화면은 purpose.js 가 같은 자리를 다시 그려요)
    const pk = PURPOSE_RULE[page.replace(/^\/purpose-/, '')];
    if (context.env.DB && page.startsWith('/purpose-') && pk) {
      const match = (await loadSpaces(context.env.DB)).filter(pk.f);
      if (match.length) {
        blocks = { '#pRooms': shuffle(match).slice(0, 6).map((s) => roomCardHtml(s)).join('') };
        lists = { name: `${pk.label}에 잘 맞는 쏘플파티룸`, list: match };
      }
    }
    // 구독형 호스트 안내 — 지금 손님을 맞고 있는 실제 지점 카드 4곳(사진 있는 곳에서 무작위)
    if (context.env.DB && page === '/subscription') {
      const withPhoto = (await loadSpaces(context.env.DB)).filter((s) => photoKeys(s).length);
      if (withPhoto.length) blocks = { '#sbRooms': shuffle(withPhoto).slice(0, 4).map((s) => roomCardHtml(s)).join('') };
    }
    // 쏘플파티몰 — 상품 카드·이번 달 준비물·자주 묻는 질문을 서버가 미리 그려요 (손님 화면은 mall.js 가 찾기·기록만 해요)
    if (context.env.DB && page === '/mall') {
      const rows = await loadMall(context.env.DB);
      const ex = mallHomeExtras(rows, siteBase(url, st, await domainLive(context.env)), Number(todayKST().slice(5, 7)));
      blocks = mallBlocks(rows, ex);
      if (blocks) for (const j of ex.jsonld) extra += jsonLdTag(j);
    }
  } catch { blocks = null; }
  // 쏘플파티몰 추천 줄 — 파티 가이드 글·목적별 화면·준비물 체크리스트 아래에 그 화면에 맞는 상품 몇 가지를 붙여요
  let strip = '', stripAt = '';
  try {
    if (context.env.DB) {
      const mag = page.match(/^\/magazine\/([a-z0-9-]+)$/);
      if (mag) { strip = magStrip(await loadMall(context.env.DB), mag[1]); stripAt = 'mag'; }
      else if (page.startsWith('/purpose-')) { strip = purposeStrip(await loadMall(context.env.DB), page.slice(9)); stripAt = '#pRooms'; }
      else if (page === '/planner') { strip = plannerStrip(await loadMall(context.env.DB)); stripAt = '#check'; }
      else if (page === '/' || page === '/index') { strip = homeStrip(await loadMall(context.env.DB), Number(todayKST().slice(5, 7))); stripAt = '.ml-home'; }
    }
  } catch { strip = ''; }
  const base = siteBase(url, st, await domainLive(context.env));
  if (lists) extra += jsonLdTag({ '@context': 'https://schema.org', '@type': 'ItemList', name: lists.name, numberOfItems: lists.list.length, itemListElement: lists.list.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: `쏘플파티룸 ${s.name}`, url: `${base}/room/${s.code}` })) });
  // 브랜드 이야기 — 이 화면이 쏘플파티룸 회사 소개라는 걸 검색엔진에 알려요
  if (page === '/about') extra += jsonLdTag({ '@context': 'https://schema.org', '@type': 'AboutPage', '@id': base + '/about#page', url: base + '/about', name: '쏘플파티룸 브랜드 이야기', inLanguage: 'ko-KR', about: { '@id': base + '/#org' }, mainEntity: orgJsonLd(base, st) });
  const abs = (u) => (!u ? u : /^https?:\/\//.test(u) ? u : base + (u.startsWith('/') ? u : '/' + u));
  const here = base + (url.pathname === '/index' ? '/' : url.pathname);
  if (here === base + '/') extra += jsonLdTag(orgJsonLd(base, st)) + jsonLdTag(websiteJsonLd(base));
  if (base !== BUILD_SITE) {
    // 화면 파일 안의 기본 주소(정식 주소·빵부스러기·글 구조화 데이터)를 대표 주소로
    const body = (await res.text()).split(BUILD_SITE).join(base);
    const h = new Headers(res.headers); h.delete('content-length'); h.delete('etag');
    res = new Response(body, { status: res.status, headers: h });
  }
  const rw = new HTMLRewriter()
    .on('meta[property="og:image"]', { element(el) { el.setAttribute('content', abs(el.getAttribute('content'))); } })
    .on('meta[name="twitter:image"]', { element(el) { el.setAttribute('content', abs(el.getAttribute('content'))); } })
    .on('meta[property="og:url"]', { element(el) { if (!el.getAttribute('content')) el.setAttribute('content', here); } })
    .on('link[rel="canonical"]', { element(el) { if (!el.getAttribute('href')) el.setAttribute('href', here); } })
    .on('head', { element(el) { if (extra) el.append(extra, { html: true }); } });
  for (const [sel, htmlStr] of Object.entries(blocks || {})) rw.on(sel, { element(el) { el.setInnerContent(htmlStr, { html: true }); } });
  if (strip && stripAt === 'mag') {
    // 글 본문 끝, 자주 묻는 질문 앞에 (질문이 없는 글은 본문 맨 끝에)
    let done = false;
    rw.on('.mag-body', { element(el) { el.onEndTag((end) => { if (!done) end.before(strip, { html: true }); }); } })
      .on('.mag-body .mag-faq', { element(el) { if (!done) { done = true; el.before(strip, { html: true }); } } });
  } else if (strip) rw.on(stripAt, { element(el) { el.after(strip, { html: true }); } });
  // 쿠팡 링크가 들어간 화면(쏘플파티몰 · 쿠팡 추천 줄이 붙은 파티 가이드 글 · 준비물 체크리스트)은 본문 맨 위, 제목보다 먼저 대가성 문구를 보여 줘요
  // (쿠팡 파트너스 최종 승인 기준 「활동 게시물 최상단 혹은 제목」). 지점·첫 화면·목적별·테마 화면의 추천 줄은 쏘플파티몰로 보내는 링크라 해당 없어요.
  if ((page === '/mall' && blocks) || /link\.coupang\.com|coupa\.ng/.test(strip)) rw.on('main', { element(el) { el.prepend(AD_TOP, { html: true }); } });
  // 개인정보처리방침 — GA4를 켰으면 서버에서부터 GA 사용 안내를 보이게 (스크립트를 안 읽는 로봇·화면에도 맞는 문구가 나가게)
  // 설정에 따라 보이는 문단 (data-if="키=값") — 호스트 이용 안내의 노출 기간 문구처럼
  rw.on('[data-if]', { element(el) { const [k, v] = String(el.getAttribute('data-if') || '').split('='); if (String(st[k] ?? '') === v) el.removeAttribute('hidden'); else el.setAttribute('hidden', ''); } });
  if (gaTag(st)) rw.on('[data-noga]', { element(el) { el.setAttribute('hidden', ''); } }).on('[data-ga]', { element(el) { el.removeAttribute('hidden'); } });
  return rw.transform(res);
}

/* ---------------- 화면별 정보 ---------------- */
/** 지점 시설에 맞는 파티 가이드 글 링크 (검색 로봇용 — 고객 화면은 room.js가 카드로 다시 그린다) */
function roomGuideLinks(s) {
  const f = s.feat || {}, out = [];
  if ((s.max || 0) >= 20) out.push('year-end-party-guide', 'large-group-partyrooms');
  if (f.bbq && f.bbq.on) out.push('rooftop-terrace-partyrooms');
  if (f.pet && f.pet.on) out.push('pet-friendly-partyroom');
  if (f.console) out.push('tv-party-games');
  if (f.karaoke && f.karaoke.on) out.push('karaoke-party-tips');
  out.push('birthday-party-guide', 'party-checklist', 'party-games-50');
  const arts = [...new Set(out)].slice(0, 3).map((x) => MAGAZINE.find((m) => m.slug === x)).filter(Boolean);
  if (!arts.length) return '';
  return `<p class="muted small" style="margin-top:14px">파티 준비 가이드: ${arts.map((a) => `<a class="link" href="/magazine/${esc(a.slug)}">${esc(a.title)}</a>`).join(' · ')} · <a class="link" href="/magazine">전체 보기</a></p>`;
}

/** 공간 상세(아임웹 지점 안내)를 검색 로봇이 읽을 글로 — 고객 화면은 room.js가 카드로 다시 그린다 */
function detailSsr(s) {
  const src = String(s.detail || '').trim();
  if (!src) return '';
  const out = [];
  let list = [];
  const flush = () => { if (list.length) { out.push(`<ul>${list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`); list = []; } };
  for (const raw of src.split('\n')) {
    const l = raw.trim();
    if (!l) continue;
    if (l.startsWith('## ')) { flush(); out.push(`<h3>${esc(l.slice(3).trim())}</h3>`); continue; }
    if (l.startsWith('> ### ')) { flush(); out.push(`<h3>${esc(l.slice(6).trim())}</h3>`); continue; }
    const t = l.replace(/^>\s?(###\s)?/, '').replace(/^[-·•]\s/, '').trim();
    if (!t) continue;
    if (/^[-·•]\s/.test(l) || l.startsWith('>')) { list.push(t); continue; }
    flush(); out.push(`<p>${esc(t)}</p>`);
  }
  flush();
  const kw = (s.kw || []).filter(Boolean);
  return `<section class="prose" style="margin-top:18px"><h2 class="h3">${esc(s.name)} 공간 상세</h2>${out.join('')}${kw.length ? `<p class="muted small">${kw.map((k) => '#' + esc(k)).join(' ')}</p>` : ''}</section>`;
}

/** 지점 갤러리 — 검색 로봇이 읽는 사진 목록 (손님 화면은 room.js 가 같은 자리를 다시 그려요) */
function gallerySsr(s) {
  const g = publicGallery(s).filter((x) => x.c !== 'poster').slice(0, 12);
  if (!g.length) return '';
  const name = String(s.name).replace(/\s*파티룸$/, '');
  return `<section class="room-sec"><h2>${esc(name)} 사진 갤러리</h2><div class="rp-grid">${g.map((x) => `<figure class="rp-cell"><img src="${esc(x.s)}" alt="${esc(`${name} 파티룸 ${x.t}${x.ai ? ' (AI 연출 이미지)' : ''}`)}" loading="lazy" decoding="async"${x.w ? ` width="${x.w}" height="${x.h}"` : ''}><figcaption class="small muted">${esc(x.t)}${x.ai ? ' · AI 연출' : ''}</figcaption></figure>`).join('')}</div></section>`;
}

/** 지점 화면 제목 — "건대 캐치볼 파티룸 — 건대 노래방 파티룸 · 최대 30명" (지점마다 가장 눈에 띄는 시설 하나) */
export function roomTitle(s) {
  const f = s.feat || {};
  const zone = (f.zones || []).find((z) => /루프탑|테라스/.test(z));
  const top = f.bbq?.on ? '바베큐' : f.pet?.on ? '애견동반' : zone || (f.console ? '게임기' : f.karaoke?.on ? '노래방' : f.projector ? '빔프로젝터' : '');
  return `${nm(s)} 파티룸 — ${s.area} ${top ? top + ' ' : ''}파티룸${s.max ? ` · 최대 ${s.max}명` : ''}`;
}

/** 지역 화면 검색 설명 — 155자 안쪽으로, 지점 이름은 들어가는 만큼만 */
function areaDesc(a, feats) {
  const t = stats(a.list);
  const head = `${a.name} 파티룸 ${a.list.length}곳`;
  const facts = [t.from ? `${wonA(t.from)}부터` : '', t.maxMax ? `최대 ${t.maxMax}명` : '', feats.slice(0, 3).join('·')].filter(Boolean).join(', ');
  const tail = '요금·인원·시설을 비교하고 네이버 예약으로 바로 예약하세요.';
  const names = a.list.map(nm);
  for (let k = Math.min(names.length, 6); k >= 0; k--) {
    const list = k ? ` — ${names.slice(0, k).join(', ')}${names.length > k ? ' 등' : ''}` : '';
    const out = `${head}${list}. ${facts ? facts + '. ' : ''}${tail}`;
    if (out.length <= 155) return out;
  }
  return `${head}. ${tail}`;
}

/** 지점 화면 아래 쏘플파티몰 추천 줄 (화면 스크립트가 다시 그리는 #roomRoot 바깥에 둬요) */
async function roomMallHtml(env, s) {
  try { const h = roomStrip(await loadMall(env.DB), s); return h ? `<div class="wrap room-mall">${h}</div>` : ''; } catch { return ''; }
}

export async function roomMeta(env, params, url, base = "") {
  const code = String(params.code || '').toUpperCase();
  const s = (await loadSpaces(env.DB)).find((x) => x.code === code);
  if (!s) return null;
  const from = minPrice(s);
  const feats = [];
  if (s.feat?.karaoke?.on) feats.push('노래방');
  if (s.feat?.bbq?.on) feats.push('바베큐');
  if (s.feat?.pet?.on) feats.push('애견 동반');
  if ((s.feat?.zones || []).length) feats.push(...s.feat.zones.slice(0, 2));
  if (s.feat?.console) feats.push('게임기');
  if (s.feat?.projector) feats.push('빔프로젝터');
  // 검색 설명 — 지점 이름과 동네·가까운 역이 들어가서 지점마다 달라요
  const desc = roomDesc(s, feats);
  const faq = roomFaq(s);
  const themes = themesFor(s);
  let st = {};
  try { st = await getSettings(env.DB); } catch { st = {}; }
  const origin = base || '';
  const all = featList(s);
  const near = nearRoomsHtml(s, (await loadSpaces(env.DB)).filter((x) => x.visible));
  const rp = regionPath(s.region), ap = areaPath(s.area);
  const sameName = s.area === s.region;
  const summary = `<nav class="crumb" aria-label="현재 위치" style="padding-top:22px"><a href="/">홈</a><span>›</span><a href="/locations">지역별 지점</a><span>›</span><a href="${esc(rp)}">${esc(s.region)}</a>${sameName ? '' : `<span>›</span><a href="${esc(ap)}">${esc(s.area)}</a>`}<span>›</span><b>${esc(s.name)}</b></nav>
<h1 class="h1" style="margin-top:10px">${esc(s.name)} <span class="muted" style="font-size:.55em;font-weight:600">${esc(s.region)} ${esc(s.area)} 파티룸</span></h1>
<p class="lead">${esc(addrOk(s) ? s.addr : `${s.region} ${s.area}`)}${s.base && s.max ? ` · 기준 ${esc(s.base)}명, 최대 ${esc(s.max)}명` : ''}${s.info?.size ? ` · ${esc(s.info.size)}` : ''}${from ? ` · ${esc(won(from))}부터` : ''}</p>
<p>${esc(desc)}</p>
${all.length ? `<p class="muted">${all.map((f) => esc(f)).join(' · ')}</p>` : ''}
${s.intro ? String(s.intro).split(/\n\s*\n/).map((pg) => `<p style="margin-top:12px">${esc(pg.trim())}</p>`).join('') : ''}
<section class="room-sec"><h2>예약하기</h2>${roomBookHtml(s)}</section>
<section class="room-sec"><h2>${s.hourly && !(s.pkgs || []).length ? '시간제 요금' : '패키지와 요금'}</h2>${roomPriceHtml(s)}</section>
${gallerySsr(s)}
${detailSsr(s)}
${s.info?.route || s.info?.parking ? `<section class="room-sec"><h2>찾아오는 길</h2>${s.info.route ? `<p>${esc(s.info.route)}</p>` : ''}${s.info.parking ? `<p>${esc(s.info.parking)}</p>` : ''}</section>` : ''}
${faq.length ? `<section class="room-sec" id="r-faq">${faqHtml(faq, `${nm(s)} 자주 묻는 질문`).replace('<h2 class="h3" style="margin-top:28px">', '<h2>')}</section>` : ''}
${roomGuideLinks(s)}
${roomThemeLinks(s)}
${near ? `<p class="muted small" style="margin-top:10px">근처 다른 지점: ${near} · <a class="link" href="${esc(sameName ? rp : ap)}">${esc(s.area)} 파티룸 전체</a></p>` : ''}`;
  return {
    title: roomTitle(s), desc, image: OG_ROOMS.has(s.code) ? ogImg(`room/${s.code}`) : photoKeys(s)[0] ? photoUrl(photoKeys(s)[0]) : '/assets/img/og.jpg',
    // 화면 스크립트도 같은 질문·테마를 그려요 (서버가 그린 글과 화면이 어긋나지 않게)
    data: { space: publicSpace(s), faq, themes: themes.map((t) => ({ slug: t.slug, label: t.label, href: themePath(t) })), title: `${roomTitle(s)} | 쏘플파티룸` },
    keywords: [...new Set([`${s.area} 파티룸`, `${s.region} 파티룸`, `${s.area} 파티룸 대여`, `${s.name}`, `${nm(s)} 파티룸`, '쏘플파티룸', ...all.slice(0, 4).map((f) => `${s.area} ${f} 파티룸`), ...(s.kw || []).slice(0, 8)])].join(', '),
    jsonld: [roomJsonLd(origin, s, st, desc), breadcrumbJsonLd(origin, [['홈', '/'], ['지역별 지점', '/locations'], [s.region, rp], ...(sameName ? [] : [[s.area, ap]]), [s.name, `/room/${s.code}`]]), faqJsonLd(faq)].filter(Boolean),
    html: { '#roomRoot': summary },
    after: { '#roomRoot': await roomMallHtml(env, s) },
  };
}

/** 지역·동네 미리보기 카드 — 만들어 둔 카드가 없으면(새 동네) '지역별 파티룸' 공통 카드 */
function areaOg(a) {
  const slug = (a.kind === 'region' ? REGION_SLUGS : AREA_SLUGS)[a.name];
  if (slug && OG_AREAS.has(slug)) return ogImg(`area/${slug}`);
  // 미리 만든 지역 이미지가 없는 새 동네(예: 논현)는 그 동네 지점의 대표 사진으로 — 검색·공유 미리보기에 사진이 보이게
  const s = (a.list || []).find((x) => photoKeys(x).length);
  return s ? photoUrl(photoKeys(s)[0]) : ogImg('page/area');
}

export async function areaMeta(env, params, url, base = "") {
  const spaces = (await loadSpaces(env.DB)).filter((s) => s.visible);
  const a = findArea(params.slug, spaces);
  if (!a) return null;
  const origin = base || '';
  const feats = [...new Set(a.list.flatMap((s) => featList(s)))].slice(0, 5);
  // 화면에 보이는 지점 카드는 랜덤 순서 (검색 설명·구조화 데이터는 늘 같은 순서로 둬요)
  const mixed = { ...a, list: shuffle(a.list) };
  // 자주 묻는 질문 = 지역 안내 글의 질문 + 지점 데이터로 만든 질문 (같은 주제는 안내 글 쪽만)
  const guide = areaGuidePairs(a);
  const faq = [...guide, ...areaFaq(a, guide)];
  // 이 지역에 있는 테마 (노래방 파티룸 · 바베큐 파티룸 …)
  const ths = THEMES.filter((t) => themeList(t, a.list).length);
  const themes = ths.length ? `<p class="muted small" style="margin-top:14px">${esc(a.name)}에서 조건으로 찾기: ${ths.map((t) => `<a class="link" href="${themePath(t)}">${esc(t.label)} ${themeList(t, a.list).length}곳</a>`).join(' · ')}</p>` : '';
  return {
    title: `${a.name} 파티룸 ${a.list.length}곳 — 요금·인원 비교 | 쏘플파티룸`, fullTitle: true,
    desc: areaDesc(a, feats),
    keywords: [`${a.name} 파티룸`, `${a.name} 파티룸 대여`, `${a.name} 파티룸 추천`, `${a.name} 생일파티 장소`, `${a.name} 모임 장소`, ...ths.slice(0, 4).map((t) => `${a.name} ${t.label}`), a.kind === 'area' ? `${a.region} 파티룸` : '', '쏘플파티룸'].filter(Boolean).join(', '),
    image: areaOg(a),
    data: { area: { kind: a.kind, name: a.name, region: a.region, codes: mixed.list.map((s) => s.code) } },
    jsonld: [areaJsonLd(origin, a), breadcrumbJsonLd(origin, a.kind === 'area' ? [['홈', '/'], ['지역별 지점', '/locations'], [a.region, regionPath(a.region)], [a.name, areaPath(a.name)]] : [['홈', '/'], ['지역별 지점', '/locations'], [a.name, regionPath(a.name)]]), faqJsonLd(faq)].filter(Boolean),
    html: { '#areaRoot': areaHtml(origin, mixed, { faq, summary: summaryHtml(a.list, { title: `${a.name} 파티룸 한눈에 보기` }), themes }), '#areaChips': areaChipsHtml(spaces, a) },
  };
}

export async function postMeta(env, params) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) return null;
  const p = await env.DB.prepare('SELECT id, board, title, body, imgs, hidden FROM posts WHERE id = ?').bind(id).first();
  if (!p) return null;
  if (p.hidden || p.board === 'mb') return { title: '커뮤니티', desc: '쏘플파티룸 커뮤니티', noindex: true };
  const imgs = parseJSON(p.imgs, []);
  // 제목(h1)·본문을 서버가 먼저 그려 둔다 — 스크립트를 읽지 않는 검색 로봇도 글을 읽고, 화면에는 post.js 가 같은 자리를 다시 그린다
  const title = p.title || '커뮤니티 글';
  const html = { '#postRoot': `<article class="article"><h1>${esc(title)}</h1><div class="body" style="white-space:pre-wrap">${esc(String(p.body || '').slice(0, 4000))}</div></article>` };
  return { title, desc: String(p.body).replace(/\s+/g, ' ').slice(0, 110), image: imgs[0] ? imgUrl(imgs[0]) : null, html };
}

export async function meetupMeta(env, params) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) return null;
  const m = await env.DB.prepare('SELECT id, title, intro, cover, cat, region, members, status FROM meetups WHERE id = ?').bind(id).first();
  if (!m || m.status === 'deleted') return null;
  if (m.status === 'hidden') return { title: '모임', desc: '쏘플파티룸 모임', noindex: true };
  return { title: `${m.title} · ${m.cat} 모임`, desc: `${m.region} · 멤버 ${m.members}명 — ${String(m.intro || '').replace(/\s+/g, ' ').slice(0, 90)}`, image: m.cover ? imgUrl(m.cover) : null };
}

export async function crewMeta(env, params) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) return null;
  const c = await env.DB.prepare('SELECT id, title, body, d, t, need, accepted, status FROM crews WHERE id = ?').bind(id).first();
  if (!c || c.status === 'deleted') return null;
  if (c.status === 'hidden') return { title: '파티팀 모집', desc: '쏘플파티룸 파티팀 모집', noindex: true };
  const md = c.d ? `${Number(c.d.slice(5, 7))}월 ${Number(c.d.slice(8))}일` : '';
  return { title: c.title, desc: `${md} ${c.t || ''} · ${c.accepted}/${c.need}명 — ${String(c.body || '').replace(/\s+/g, ' ').slice(0, 80)}`, image: null };
}

export async function eventMeta(env, params) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) return null;
  const e = await env.DB.prepare('SELECT id, title, summary, cover, d, status FROM events WHERE id = ?').bind(id).first();
  if (!e || !['open', 'closed', 'done'].includes(e.status)) return null;
  const md = e.d ? `${Number(e.d.slice(5, 7))}월 ${Number(e.d.slice(8))}일` : '';
  return { title: e.title, desc: `${md} · ${e.summary || '쏘플파티룸 행사'}`, image: e.cover ? imgUrl(e.cover) : null };
}

export async function inviteMeta(env, params) {
  const id = String(params.id || '');
  if (!/^[A-Za-z0-9]{6,12}$/.test(id)) return null;
  const i = await env.DB.prepare('SELECT i.id, i.title, i.host, i.d, i.t, i.cover, u.nick FROM invites i LEFT JOIN users u ON u.id = i.uid WHERE i.id = ?').bind(id).first();
  if (!i) return null;
  const md = i.d ? `${Number(i.d.slice(5, 7))}월 ${Number(i.d.slice(8))}일 ${i.t || ''}` : '';
  return { title: `${i.title} 초대장`, desc: `${i.host || i.nick}님이 초대했어요. ${md}`.trim() + ' — 참석 여부를 알려 주세요.', image: i.cover ? imgUrl(i.cover) : '/assets/img/og-invite.png', noindex: true };
}

/** 사이트맵·RSS 주소의 기준 — 대표 주소가 정해져 있으면 그 주소 */
async function baseOf(env, url) {
  let st = {};
  try { if (env.DB) { await ensureSchema(env); st = await getSettings(env.DB); } } catch { st = {}; }
  return siteBase(url, st, await domainLive(env));
}

export async function sitemap(context) {
  const { env, request } = context;
  const origin = await baseOf(env, new URL(request.url));
  const urls = await sitemapUrls(env, origin);
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n'
    + urls.map((u) => `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${esc(u.lastmod)}</lastmod>` : ''}${(u.imgs || []).map((i) => `<image:image><image:loc>${esc(i)}</image:loc></image:image>`).join('')}</url>`).join('\n')
    + '\n</urlset>\n';
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}

/** 사이트맵에 넣는 주소 목록 [{ loc, lastmod, imgs }] — IndexNow(검색엔진에 바로 알리기)도 같이 써요 */
export async function sitemapUrls(env, origin) {
  const pages = ['/', '/rooms', '/locations', '/gallery', '/startup', '/host', '/subscription', '/academy', '/event', '/meetups', '/crew', '/community', '/play', '/live', '/live/requests', '/planner', '/mall', '/invite', '/membership', '/partners', '/corporate', '/guide', '/about', '/ceo',
    '/purpose-birthday', '/purpose-bridal', '/purpose-yearend', '/purpose-workshop', '/purpose-filming', '/purpose-reunion', '/terms', '/privacy', '/policy', '/host-terms'];
  const urls = pages.map((p) => ({ loc: origin + p }));
  urls.push({ loc: origin + '/magazine' });
  for (const m of [...MAGAZINE, ...SEARCH_GUIDES]) urls.push({ loc: `${origin}/magazine/${m.slug}`, lastmod: m.date });
  urls.push({ loc: origin + '/games' });
  for (const g of GAMES) urls.push({ loc: `${origin}/games/${g.slug}` });
  try {
    if (env.DB) {
      await ensureSchema(env);
      const spaces = await loadSpaces(env.DB);
      // 지역·동네 화면의 갱신일 = 그 안 지점 정보가 마지막으로 바뀐 날
      const lastOf = (list) => list.map((s) => String(s.updated_at || '').slice(0, 10)).filter(Boolean).sort().pop() || '';
      for (const a of areaPaths(spaces)) urls.push({ loc: origin + a.path, lastmod: lastOf(spaces.filter((s) => (a.kind === 'region' ? s.region : s.area) === a.name)) });
      // 테마별 파티룸 (노래방 · 바베큐 · 애견동반 …)
      urls.push({ loc: origin + '/theme', lastmod: lastOf(spaces) });
      for (const t of THEMES) { const l = themeList(t, spaces); if (l.length) urls.push({ loc: origin + themePath(t), lastmod: lastOf(l) }); }
      // 쏘플파티몰 준비물 화면 (/mall/home-party · /mall/board-games …)
      const mallRows = await loadMall(env.DB);
      const mallAt = mallRows.map((r) => String(r.updated_at || '').slice(0, 10)).filter(Boolean).sort().pop() || '';
      for (const [path] of mallFeed(mallRows)) urls.push({ loc: origin + path, lastmod: mallAt });
      for (const s of spaces) {
        const up = (s.updated_at || '').slice(0, 10), ga = galleryAt(s);
        // 지점 사진(보정한 실제 공간 사진)도 이미지 검색에 함께 알려요
        const imgs = galleryRaw(s).filter((it) => it && it.k && isReal(it)).slice(0, 20).map((it) => (it.k.startsWith('/') ? origin + it.k : origin + photoUrl(it.k)));
        urls.push({ loc: `${origin}/room/${s.code}`, lastmod: ga > up ? ga : up, imgs });
      }
      const ev = (await env.DB.prepare(`SELECT id, updated_at FROM events WHERE status IN ('open','closed') AND COALESCE(d2, d) >= ?`).bind(todayKST()).all()).results || [];
      for (const e of ev) urls.push({ loc: `${origin}/e/${e.id}`, lastmod: (e.updated_at || '').slice(0, 10) });
      const ps = (await env.DB.prepare(`SELECT id, updated_at FROM posts WHERE hidden = 0 AND board IN ('review','tip','qna','free','notice','host') ORDER BY id DESC LIMIT 300`).all()).results || [];
      for (const p of ps) urls.push({ loc: `${origin}/c/${p.id}`, lastmod: (p.updated_at || '').slice(0, 10) });
      const ms = (await env.DB.prepare(`SELECT id FROM meetups WHERE status = 'active' ORDER BY id DESC LIMIT 200`).all()).results || [];
      for (const m of ms) urls.push({ loc: `${origin}/m/${m.id}` });
    }
  } catch { /* DB 연결 전이면 기본 페이지만 */ }
  return urls;
}

/** RSS — 네이버 서치어드바이저 "RSS 제출"용. 행사·공지·팁·후기 글을 최근 순으로 */
export async function rss(context) {
  const { env, request } = context;
  const origin = await baseOf(env, new URL(request.url));
  const items = [];
  const rfc = (iso) => { const d = iso ? new Date(iso) : new Date(); return Number.isNaN(d.getTime()) ? new Date().toUTCString() : d.toUTCString(); };
  const cut = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
  try {
    if (env.DB) {
      await ensureSchema(env);
      const ev = (await env.DB.prepare(`SELECT id, title, summary, d, created_at, updated_at FROM events WHERE status IN ('open','closed','done') ORDER BY id DESC LIMIT 30`).all()).results || [];
      for (const e of ev) items.push({ title: e.title, link: `${origin}/e/${e.id}`, desc: e.summary || `${e.d || ''} 쏘플파티룸 행사`, at: e.updated_at || e.created_at, cat: '행사' });
      const ps = (await env.DB.prepare(`SELECT id, board, title, body, created_at, updated_at FROM posts WHERE hidden = 0 AND board IN ('notice','tip','review','qna','free','host') ORDER BY id DESC LIMIT 60`).all()).results || [];
      const BOARD = { notice: '공지', tip: '팁', review: '후기', qna: '질문', free: '자유', host: '지점 소식' };
      for (const p of ps) items.push({ title: p.title || cut(p.body, 40), link: `${origin}/c/${p.id}`, desc: cut(p.body, 200), at: p.updated_at || p.created_at, cat: BOARD[p.board] || '커뮤니티' });
      const sp = await loadSpaces(env.DB);
      // 쏘플파티몰 준비물 화면 — 상품을 고친 날을 글 날짜로 써요
      const mallRows = await loadMall(env.DB);
      const mallAt = mallRows.map((r) => String(r.updated_at || '')).filter(Boolean).sort().pop() || '';
      for (const [path, title, desc] of mallFeed(mallRows)) items.push({ title, link: origin + path, desc, at: mallAt, cat: '쏘플파티몰' });
      for (const s of sp.slice(0, 40)) items.push({ title: `${String(s.name).replace(/\s*파티룸$/, '')} 파티룸 — ${s.region} ${s.area}`, link: `${origin}/room/${s.code}`, desc: `${s.addr || ''} 기준 ${s.base || '-'}명 · 최대 ${s.max || '-'}명. 요금 확인 후 네이버 예약.`, at: s.updated_at, cat: '지점' });
    }
  } catch { /* DB 연결 전이면 고정 글만 */ }
  const fixed = [
    { title: '파티룸은 쏘플, 우리 쏘플에서 만나요', link: origin + '/', desc: '전국 쏘플파티룸 지점의 낮·밤 요금과 시설을 확인하고 네이버 예약으로 바로 잡으세요.', cat: '안내' },
    { title: '쏘플창업 — 파티룸 창업 안내와 창업 문의', link: origin + '/startup', desc: '비어 있는 공간을 파티룸으로. 340곳 넘게 열어 본 데이터로 상권 분석, 매물, 기획, 인테리어, 촬영, 오픈 홍보까지 한 번에. 무료 창업 문의도 받아요.', cat: '창업' },
    { title: '호스트 모집 — 구독형 · 위탁형 입점', link: origin + '/host', desc: '운영 중인 파티룸을 쏘플에 등록하면 쏘플 손님에게 노출되고 예약은 네이버 예약으로 이어져요. 공간 등록은 하루 3,300원부터, 월 요금 외 별도 수수료 없음. 위탁형은 매출의 20%.', cat: '호스트' },
    { title: '쏘플 공간 아카데미 — 공간 운영·창업 커뮤니티', link: origin + '/academy', desc: '파티룸과 공간대여 사업에 관심 있는 분들이 모이는 정기 모임, 현장 투어, 온라인 스터디.', cat: '아카데미' },
    { title: '쏘플 온라인 파티룸 — 링크 하나로 모여 노는 온라인 파티', link: origin + '/live', desc: '초대 링크를 누르면 아바타로 들어와 파티게임 8가지와 미니게임 8종을 함께해요. 내 집 꾸미기, 펫 키우기, 출석·미션 보상까지. 설치 없이 무료.', cat: '온라인 파티룸' },
    { title: '이용 안내 — 예약부터 입장까지', link: origin + '/guide', desc: '예약, 입장, 보증금, 미성년자 이용까지 자주 묻는 내용을 모았어요.', cat: '안내' },
  ];
  for (const m of MAGAZINE) items.push({ title: m.title, link: `${origin}/magazine/${m.slug}`, desc: m.desc, at: m.date + 'T09:00:00+09:00', cat: '파티 가이드 · ' + m.catLabel });
  items.sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
  const all = [...items.slice(0, 150), ...fixed];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>쏘플파티룸</title>
<link>${esc(origin)}/</link>
<description>전국 파티룸 예약 · 생일파티, 브라이덜 샤워, 워크숍, 모임 공간 — 쏘플파티룸 소식</description>
<language>ko</language>
<lastBuildDate>${rfc(all[0]?.at)}</lastBuildDate>
<atom:link href="${esc(origin)}/rss.xml" rel="self" type="application/rss+xml"/>
${all.map((i) => `<item><title>${esc(i.title)}</title><link>${esc(i.link)}</link><guid isPermaLink="true">${esc(i.link)}</guid><description>${esc(i.desc)}</description><category>${esc(i.cat)}</category><pubDate>${rfc(i.at)}</pubDate></item>`).join('\n')}
</channel>
</rss>
`;
  return new Response(xml, { headers: { 'content-type': 'application/rss+xml; charset=utf-8', 'cache-control': 'public, max-age=1800' } });
}
