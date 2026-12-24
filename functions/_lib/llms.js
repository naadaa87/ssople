// /llms.txt · /llms-full.txt — ChatGPT·Perplexity·Claude 같은 AI 검색이 쏘플파티룸을 정확하게 소개하도록 돕는 안내 파일 (llmstxt.org 형식)
// 지점·지역·테마 데이터와 파티 가이드 목록으로 매번 새로 만들어요. 고객 개인정보·호스트 연락처·내부 설정은 넣지 않아요.
import { ensureSchema, getSettings } from './db.js';
import { loadSpaces } from './spaces.js';
import { domainLive, areaPaths, featList, bookTarget, BRAND_FACTS } from './seo.js';
import { siteBase } from './ssr.js';
import { AREA_GUIDES } from './area-guides.js';
import { MAGAZINE, SEARCH_GUIDES } from './magazine-index.js';
import { GAMES } from './games-index.js';
import { THEMES, themeList, themePath } from './themes.js';
import { nm, won, addrOk, locality, station, stats, areaFaq } from './answers.js';
import { edgeServe, contentVersion, setEdge } from './edge.js';
import { loadMall } from './mall.js';
import { mallLlmsLines, mallLlmsFull } from './mall-pages.js';

const COLS = ['월~목', '금', '토', '일'];
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

function roomLine(base, s) {
  const st = station(s);
  const where = [addrOk(s) ? `${s.region} ${locality(s) || s.area}` : `${s.region} ${s.area}`, st ? `${st} 근처` : ''].filter(Boolean).join(' · ');
  const from = Math.min(...(s.pkgs || []).flatMap((p) => (p.p || []).filter(Boolean)), Infinity);
  return `- [${s.name}](${base}/room/${s.code}): ${where} · 기준 ${s.base || '-'}명·최대 ${s.max || '-'}명${Number.isFinite(from) ? ` · ${won(from)}부터` : ''}${featList(s).length ? ` · ${featList(s).slice(0, 6).join(', ')}` : ''}`;
}

/** 대부분 지점에 같은 안내가 있으면 그 문장 (미성년자 이용 기준처럼) */
function common(list, get) {
  const c = new Map();
  for (const s of list) { const v = clean(get(s)); if (v) c.set(v, (c.get(v) || 0) + 1); }
  const top = [...c.entries()].sort((a, b) => b[1] - a[1])[0];
  return top && top[1] >= list.length / 2 ? top[0] : '';
}

function head(base, st, spaces) {
  const t = stats(spaces);
  const regions = [...new Set(spaces.map((s) => s.region))];
  const minors = common(spaces, (s) => (s.info || {}).minors);
  const lines = [
    '# 쏘플파티룸 (SSOPLE Party Room)',
    '',
    `> 쏘플파티룸은 ${BRAND_FACTS.foundingYear}년 홍대 소셜팩토리에서 시작한 파티룸 브랜드예요. 생일파티, 브라이덜 샤워, 송년회, 워크숍, 동창회, 촬영 대관을 위한 프라이빗 파티룸을 몇 시간 단위로 빌려 주고, 예약과 결제는 지점마다 안내된 방법(대부분 네이버 예약)으로 해요.`,
    '',
    `- 공식 홈페이지: ${base}/`,
    `- 홈페이지에서 바로 예약할 수 있는 지점: ${t.n}곳 (${regions.join(', ')})`,
    t.from ? `- 요금: 기준 인원 요금 ${won(t.from)}부터. 지점마다 낮·밤·올데이 같은 패키지가 있고 요일(${COLS.join('·')})마다 금액이 달라요. 기준 인원을 넘으면 인원 추가 요금이 붙고, 청소 보증금은 퇴실 확인 뒤 돌려줘요.` : null,
    t.maxMax ? `- 인원: 지점마다 기준 ${t.baseMin}명부터, 최대 ${t.maxMax}명까지 받는 곳이 있어요.` : null,
    '- 예약 방법: 지점 화면에서 날짜와 패키지를 고르면 네이버 예약으로 이어져 바로 예약·결제해요. 호스트가 직접 운영하는 지점은 호스트가 정한 방법으로 예약해요.',
    '- 숙박 목적으로는 이용할 수 없어요.',
    minors ? `- 미성년자 이용: 지점마다 달라요. 대부분 지점은 "${minors}"` : null,
    '- 제휴·협업·창업 문의 이메일: vfixer@naver.com',
    st['cs.phone'] ? `- 고객센터: ${st['cs.phone']}${st['cs.hours'] ? ` (${st['cs.hours']})` : ''}` : null,
    `- 창업자: 최시준 — ${BRAND_FACTS.founderDesc}`,
    '',
  ];
  return lines.filter((l) => l !== null);
}

export function llmsText(base, st, spaces, mall = []) {
  const out = head(base, st, spaces);
  out.push('', '## 지점 찾기', '',
    `- [지점 찾기](${base}/rooms): 지역, 날짜, 인원, 노래방·바베큐·반려견 동반 같은 조건으로 지점을 골라 요금과 시설을 비교해요.`,
    `- [지역별 지점](${base}/locations): 전국 지점 주소와 네이버 지도 링크를 지역별로 모아 봐요.`,
    `- [테마별 파티룸](${base}/theme): 노래방, 바베큐, 애견동반, 게임기, 테라스·루프탑, 주차, 당일예약, 단체·소규모 조건으로 모아 봐요.`,
    `- [이용 안내](${base}/guide): 예약, 무인 입장, 보증금과 환불, 인원 추가, 미성년자 이용 기준을 정리했어요.`,
    `- [공간 갤러리](${base}/gallery): 지점별 실제 공간 사진이에요.`);
  out.push('', '## 지역별 파티룸', '');
  for (const a of areaPaths(spaces)) {
    const list = spaces.filter((s) => (a.kind === 'region' ? s.region : s.area) === a.name);
    out.push(`- [${a.name} 파티룸 ${list.length}곳](${base}${a.path}): ${list.map(nm).join(', ')}`);
  }
  out.push('', '## 테마별 파티룸', '');
  for (const t of THEMES) { const l = themeList(t, spaces); if (l.length) out.push(`- [${t.label} ${l.length}곳](${base}${themePath(t)}): ${t.lead}`); }
  out.push('', '## 지점', '');
  for (const s of spaces) out.push(roomLine(base, s));
  out.push('', '## 파티 가이드', '');
  for (const m of MAGAZINE) out.push(`- [${m.title}](${base}/magazine/${m.slug}): ${clean(m.desc)}`);
  out.push('', '## 50명 넘는 행사 (쏘플파티룸 지점이 아닌 별도 행사장)', '');
  for (const m of SEARCH_GUIDES) out.push(`- [${m.title}](${base}/magazine/${m.slug}): ${clean(m.desc)}`);
  if (mall.length) {
    out.push('', '## 쏘플파티몰 (파티 준비물)', '',
      `쏘플파티룸이 고른 파티 준비물 ${mall.length}가지를 장소·모임·분류별로 모아 둔 곳이에요. 주문·결제·배송은 쿠팡에서 하고, 쏘플파티몰은 쿠팡 파트너스 활동으로 수수료를 받아요.`, '',
      `- [쏘플파티몰](${base}/mall): 전체 상품과 장소별·모임별 준비물`);
    out.push(...mallLlmsLines(mall, base));
  }
  out.push('', '## 쏘플창업 · 호스트', '',
    `- [쏘플창업](${base}/startup): 비어 있는 공간을 파티룸으로 여는 창업 안내와 창업 문의예요.`,
    `- [호스트 입점](${base}/host): 운영 중인 파티룸을 쏘플에 등록하는 구독형·위탁형 안내예요.`,
    `- [공실 활용 제안](${base}/partners): 건물주·제휴 파트너를 위한 안내예요.`,
    `- [브랜드 이야기](${base}/about) · [창업자 이야기](${base}/ceo)`);
  out.push('', '## Optional', '',
    `- [자세한 지점 정보 (llms-full.txt)](${base}/llms-full.txt): 지점별 주소, 패키지별 요금, 시설, 주차, 이용 기준을 모두 적은 파일이에요.`,
    `- [파티게임 센터](${base}/games): ${GAMES.length}가지 파티게임을 TV와 폰으로 함께해요.`,
    `- [온라인 파티룸](${base}/live): 링크 하나로 모여 노는 온라인 파티 공간이에요.`,
    `- [사이트맵](${base}/sitemap.xml)`);
  return out.join('\n') + '\n';
}

function roomBlock(base, s) {
  const f = s.feat || {}, i = s.info || {};
  const b = bookTarget(s);
  const L = [`### ${s.name}`, '', `- 지점 화면: ${base}/room/${s.code}`];
  if (addrOk(s)) L.push(`- 주소: ${s.addr}`);
  L.push(`- 지역: ${s.region} ${s.area}${station(s) ? ` (${station(s)} 근처)` : ''}`);
  if (i.route) L.push(`- 찾아오는 길: ${clean(i.route)}`);
  L.push(`- 인원: 기준 ${s.base || '-'}명, 최대 ${s.max || '-'}명${s.addFeeLabel ? ` (기준 인원을 넘으면 ${s.addFeeLabel})` : ''}`);
  if (i.size || f.floor) L.push(`- 공간: ${[i.size, f.floor, (f.zones || []).join('·')].filter(Boolean).join(', ')}`);
  const pk = (s.pkgs || []).filter((p) => (p.p || []).some(Boolean));
  if (pk.length || s.hourly) {
    L.push(`- 요금 (기준 ${s.base || '-'}명, ${COLS.join(' / ')}):`);
    if (s.hourly && (s.hourly.p || []).some(Boolean)) L.push(`  - 시간제 1시간: ${s.hourly.p.map((v) => (v ? won(v) : '-')).join(' / ')}${s.hourly.min ? ` (최소 ${s.hourly.min}시간)` : ''}`);
    for (const p of pk) L.push(`  - ${p.label}${p.hrs ? ` (${p.hrs})` : ''}: ${[0, 1, 2, 3].map((k) => ((p.p || [])[k] ? won(p.p[k]) : '-')).join(' / ')}`);
  }
  if (s.depositLabel) L.push(`- 청소 보증금: ${s.depositLabel} (퇴실 확인 뒤 돌려줘요)`);
  const fac = [];
  if (f.karaoke?.on) fac.push(`노래방(${clean(f.karaoke.note) || '있음'})`);
  if (f.bbq?.on) fac.push(`바베큐(${clean(f.bbq.note) || '가능'})`);
  if (f.pet?.on) fac.push(`반려견 동반(${clean(f.pet.note) || '가능'})`);
  if ((f.games || []).length) fac.push(`보드게임 ${f.games.length}종(${f.games.join(', ')})`);
  for (const [k, n] of [['tv', 'TV'], ['console', '게임기'], ['projector', '빔프로젝터'], ['fridge', '냉장고']]) if (f[k]) fac.push(n);
  if (f.cook) fac.push(`조리: ${clean(f.cook)}`);
  if (f.toilet) fac.push(`화장실: ${clean(f.toilet)}`);
  if (f.elevator === true) fac.push('엘리베이터 있음'); else if (f.elevator === false) fac.push('엘리베이터 없음');
  if (fac.length) L.push(`- 시설: ${fac.join(', ')}`);
  if (i.parking) L.push(`- 주차: ${clean(i.parking)}`);
  if (i.sameday) L.push(`- 당일 예약: ${clean(i.sameday)}`);
  if (i.tour) L.push(`- 사전 답사: ${clean(i.tour)}`);
  if (i.minors) L.push(`- 미성년자: ${clean(i.minors)}`);
  if (i.noise) L.push(`- 소음: ${clean(i.noise)}`);
  if (b) L.push(`- 예약: ${b.name} ${b.url}`);
  if (s.place) L.push(`- 네이버 플레이스: ${s.place}`);
  if (s.intro) L.push('', clean(s.intro).slice(0, 600));
  return L.join('\n');
}

export function llmsFullText(base, st, spaces, mall = []) {
  const out = head(base, st, spaces);
  out.push('', '## 지점별 정보', '', '요금은 기준 인원 금액이고 최종 금액과 빈 시간은 예약 화면(대부분 네이버 예약)이 기준이에요.', '');
  for (const s of spaces) out.push(roomBlock(base, s), '');
  out.push('## 지역별 안내', '');
  for (const a of areaPaths(spaces)) {
    const list = spaces.filter((s) => (a.kind === 'region' ? s.region : s.area) === a.name);
    const g = AREA_GUIDES[a.name] || {};
    const pairs = [...(g.faq || []), ...areaFaq({ ...a, list }, g.faq || [])];
    out.push(`### ${a.name} 파티룸 (${list.length}곳) — ${base}${a.path}`, '');
    for (const p of g.intro || []) out.push(clean(p), '');
    for (const [q, an] of pairs) out.push(`- 질문: ${q}`, `  답: ${an}`);
    out.push('');
  }
  out.push('## 테마별 파티룸', '');
  for (const t of THEMES) {
    const l = themeList(t, spaces);
    if (!l.length) continue;
    out.push(`### ${t.label} (${l.length}곳) — ${base}${themePath(t)}`, '', t.lead, ...t.intro.map(clean), `- 지점: ${l.map(nm).join(', ')}`, '');
  }
  if (mall.length) {
    out.push('## 쏘플파티몰 준비물 안내', '', `쏘플파티룸이 고른 파티 준비물 ${mall.length}가지예요. 주문·결제·배송은 쿠팡에서 하고, 가격은 쿠팡 화면이 기준이에요. 쏘플파티몰은 쿠팡 파트너스 활동으로 수수료를 받아요.`, '');
    out.push(...mallLlmsFull(mall, base));
  }
  return out.join('\n') + '\n';
}

/** /llms.txt, /llms-full.txt 응답 — 지점을 고치면 내용 버전이 올라가 바로 새로 만들어요 */
export async function llmsResponse(context, full) {
  const { env, request } = context;
  const url = new URL(request.url);
  setEdge(url, env);
  const cv = await contentVersion();
  const build = async () => {
    let st = {}, spaces = [], mall = [];
    try { if (env.DB) { await ensureSchema(env); st = await getSettings(env.DB); spaces = await loadSpaces(env.DB); mall = await loadMall(env.DB); } } catch { /* 기본 안내만 */ }
    const base = siteBase(url, st, await domainLive(env));
    const body = full ? llmsFullText(base, st, spaces, mall) : llmsText(base, st, spaces, mall);
    return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=600', 'x-robots-tag': 'noindex' } });
  };
  return edgeServe(context, `txt/${full ? 'llms-full' : 'llms'}#${cv}`, build, { ttl: 300, swr: 3600 });
}
