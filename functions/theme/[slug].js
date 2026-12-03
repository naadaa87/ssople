// 테마별 파티룸 — /theme/karaoke, /theme/bbq …
// 대문자·끝 슬래시는 정식 주소로 301, 없는 테마는 테마 모아 보기(/theme)로 보내요
import { renderPage, edgePage } from '../_lib/ssr.js';
import { loadSpaces } from '../_lib/spaces.js';
import { ensureSchema } from '../_lib/db.js';
import { themeOf, themeMeta } from '../_lib/themes.js';
import { loadMall } from '../_lib/mall.js';
import { themeStrip } from '../_lib/mall-pages.js';

const meta = async (env, params, url, base) => {
  const t = themeOf(params.slug);
  const m = t ? themeMeta(t, await loadSpaces(env.DB), base) : null;
  // 테마에 어울리는 쏘플파티몰 준비물 (보드게임 → 보드게임 나이트, 빔프로젝터 → 무비 나이트 …)
  if (m) { try { const h = themeStrip(await loadMall(env.DB), t.slug); if (h) m.after = { '#themeRoot': `<div class="wrap">${h}</div>` }; } catch { /* 추천 줄 없이 그린다 */ } }
  return m;
};

async function build(context) {
  const { request, params, env } = context;
  const url = new URL(request.url);
  const raw = String(params.slug || '');
  const t = themeOf(raw);
  if (!t) return Response.redirect(new URL('/theme', url.origin).toString(), 302);
  if (url.pathname !== `/theme/${t.slug}`) { url.pathname = `/theme/${t.slug}`; return Response.redirect(url.toString(), 301); }
  // 조건에 맞는 지점이 하나도 없으면(지점이 바뀐 경우) 테마 모아 보기로
  try {
    if (env.DB) { await ensureSchema(env); if (!(await meta(env, params, url, url.origin))) return Response.redirect(new URL('/theme', url.origin).toString(), 302); }
  } catch { /* DB 를 못 읽으면 그대로 그린다 */ }
  return renderPage(context, '/theme', meta);
}

export const onRequestGet = (context) => edgePage(context, '/theme', () => build(context));
export const onRequestHead = (context) => build(context);
