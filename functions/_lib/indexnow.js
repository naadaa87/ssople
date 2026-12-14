// IndexNow — 바뀐 주소를 네이버·빙 같은 검색엔진에 바로 알려요 (https://www.indexnow.org, 네이버 서치어드바이저도 지원)
//  · 지점을 고치면(관리자·호스트 저장) 그 지점 화면과 지역·테마 화면 주소를 알려요
//  · 새로 배포한 뒤 처음 들어온 손님 요청 때, 사이트맵에 새로 생긴 주소(새 글·새 테마 화면)만 알려요
//  · 관리자 설정의 「검색엔진에 지금 알리기」 버튼은 사이트맵 주소 전체를 다시 알려요
// 대표 주소가 https://ssople.com 일 때만 보내요 (로컬 시험·미리보기 배포에서는 보내지 않아요).
import { ensureSchema, getSettings, getMeta, setMeta } from './db.js';
import { domainLive, PRIMARY_HOST, regionPath, areaPath } from './seo.js';
import { siteBase, sitemapUrls } from './ssr.js';
import { loadSpaces } from './spaces.js';
import { themesFor, themePath } from './themes.js';
import { nowIso } from './util.js';
import { MALL_PAGES_VER } from './mall-pages.js';

/** 주소 확인용 열쇠 — 같은 값이 https://ssople.com/<열쇠>.txt 파일에 들어 있어요 (공개해도 되는 값이에요) */
export const INDEXNOW_KEY = '75d6d64756fa1f2010430fa45eba7270';
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const LIVE_BASE = 'https://' + PRIMARY_HOST;

/** 지금 대표 주소가 ssople.com 이면 그 주소, 아니면 null */
async function liveBase(env, url) {
  if (!env || !env.DB) return null;
  let st = {};
  try { st = await getSettings(env.DB); } catch { return null; }
  const base = siteBase(url, st, await domainLive(env));
  return base === LIVE_BASE ? base : null;
}

/** 실제로 보내기 — 결과는 meta 'indexnow.last' 에 남겨요 (관리자 화면에서 보여요) */
export async function submit(env, base, urls, why) {
  const list = [...new Set(urls)].filter((u) => typeof u === 'string' && u.startsWith(base + '/')).slice(0, 10000);
  if (!list.length) return { ok: true, n: 0, status: 0 };
  let status = 0, error = '';
  try {
    const r = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: new URL(base).host, key: INDEXNOW_KEY, keyLocation: `${base}/${INDEXNOW_KEY}.txt`, urlList: list }),
    });
    status = r.status;
    if (status >= 400) error = (await r.text().catch(() => '')).slice(0, 200);
  } catch (e) { error = String((e && e.message) || e).slice(0, 200); }
  const ok = status === 200 || status === 202;
  try { await setMeta(env.DB, 'indexnow.last', JSON.stringify({ at: nowIso(), n: list.length, status, ok, why, error, sample: list.slice(0, 5) })); } catch { /* 기록 실패는 무시 */ }
  return { ok, n: list.length, status, error };
}

/** 지점을 고친 뒤 — 그 지점 화면, 지역·동네 화면, 테마 화면, 목록 화면 */
export async function pingSpaces(env, url, codes) {
  const base = await liveBase(env, url);
  if (!base || !codes.length) return null;
  const all = await loadSpaces(env.DB, { all: true });
  const urls = [`${base}/rooms`, `${base}/locations`, `${base}/theme`];
  for (const code of codes) {
    const s = all.find((x) => x.code === code);
    if (!s) continue;
    urls.push(`${base}/room/${s.code}`, base + regionPath(s.region), base + areaPath(s.area));
    for (const t of themesFor(s)) urls.push(base + themePath(t));
  }
  return submit(env, base, urls, '지점 저장');
}

/** 새로 배포한 뒤 한 번 — 사이트맵에 새로 생긴 주소만 (처음 한 번은 전체) */
let checked = '';
export function afterDeploy(context) {
  const env = context.env || {};
  const deploy = String(env.CF_PAGES_COMMIT_SHA || '').slice(0, 12);
  if (!deploy || checked === deploy) return;
  checked = deploy;
  const url = new URL(context.request.url);
  if (url.hostname !== PRIMARY_HOST) return;
  const job = (async () => {
    await ensureSchema(env);
    if ((await getMeta(env.DB, 'indexnow.deploy')) === deploy) return;
    await setMeta(env.DB, 'indexnow.deploy', deploy);
    const base = await liveBase(env, url);
    if (!base) return;
    const now = (await sitemapUrls(env, base)).map((u) => u.loc);
    let known = [];
    try { known = JSON.parse((await getMeta(env.DB, 'indexnow.known')) || '[]'); } catch { known = []; }
    const seen = new Set(known);
    const fresh = known.length ? now.filter((u) => !seen.has(u.replace(base, ''))) : now;
    // 쏘플파티몰 준비물 화면의 구성이 바뀐 배포라면(수량표·준비 순서 추가처럼) 이미 알린 주소라도 한 번 더 알려요
    if (known.length && (await getMeta(env.DB, 'indexnow.mallver')) !== MALL_PAGES_VER) for (const u of now) if (u.replace(base, '').startsWith('/mall') && !fresh.includes(u)) fresh.push(u);
    await setMeta(env.DB, 'indexnow.mallver', MALL_PAGES_VER);
    if (fresh.length) await submit(env, base, fresh, known.length ? '새 배포 — 새 주소' : '처음 알리기 — 전체 주소');
    await setMeta(env.DB, 'indexnow.known', JSON.stringify(now.map((u) => u.replace(base, ''))));
  })().catch((e) => console.error('IndexNow 배포 알림 실패', e && e.message));
  try { context.waitUntil(job); } catch { /* 무시 */ }
}

export function registerAdmin(route) {
  route('GET', '/api/admin/seo/indexnow', async (c) => {
    await c.needAdmin('staff');
    let last = null;
    try { last = JSON.parse((await getMeta(c.db, 'indexnow.last')) || 'null'); } catch { last = null; }
    const base = await liveBase(c.env, c.url);
    return { key: INDEXNOW_KEY, keyUrl: `${LIVE_BASE}/${INDEXNOW_KEY}.txt`, live: !!base, last };
  });
  route('POST', '/api/admin/seo/indexnow', async (c) => {
    await c.needAdmin('admin');
    const base = await liveBase(c.env, c.url);
    if (!base) return { ok: false, error: '대표 주소가 ssople.com 으로 연결된 뒤에 보낼 수 있어요.' };
    const urls = (await sitemapUrls(c.env, base)).map((u) => u.loc);
    const r = await submit(c.env, base, urls, '관리자 — 전체 주소');
    return { ...r, ok: r.ok };
  });
}
