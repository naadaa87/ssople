// 쏘플파티몰 준비물 화면 — /mall/home-party, /mall/camping, /mall/board-games …
// 장소·모임(묶음)과 분류마다 주소가 하나씩 있어요. 대문자·끝 슬래시는 정식 주소로 301, 없는 주소나 상품이 없는 묶음은 쏘플파티몰 첫 화면으로 보내요.
//  · /mall/best        쏘플 추천만 모은 화면
//  · /mall/calculator  파티 준비물 수량 계산기
//  · /mall/<slug>.md   같은 내용을 마크다운으로 (AI 검색·에이전트용. 검색 결과에는 화면 주소만 나오도록 noindex + canonical)
import { renderPage, edgePage, siteBase } from '../_lib/ssr.js';
import { ensureSchema, getSettings } from '../_lib/db.js';
import { domainLive } from '../_lib/seo.js';
import { loadMall } from '../_lib/mall.js';
import { mallViewMeta, mallAnyViewOf, mallCalcMeta, mallMarkdown } from '../_lib/mall-pages.js';

const TEMPLATE = '/mall/view';
const CALC = 'calculator';
const meta = async (env, params, url, base) => {
  const k = String(params.slug || '').toLowerCase();
  if (k === CALC) return mallCalcMeta(await loadMall(env.DB), base);
  const v = mallAnyViewOf(k);
  return v ? mallViewMeta(v, await loadMall(env.DB), base) : null;
};

async function markdown(context, slug) {
  const { request, env } = context;
  const url = new URL(request.url);
  const home = () => Response.redirect(new URL('/mall', url.origin).toString(), 302);
  if (!env.DB) return home();
  try {
    await ensureSchema(env);
    const st = await getSettings(env.DB).catch(() => ({}));
    const base = siteBase(url, st, await domainLive(env));
    const body = mallMarkdown(slug, await loadMall(env.DB), base);
    if (!body) return home();
    const page = slug === 'index' ? '/mall' : `/mall/${slug}`;
    return new Response(request.method === 'HEAD' ? null : body + '\n', { headers: {
      'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=600',
      'x-robots-tag': 'noindex', link: `<${base}${page}>; rel="canonical"`,
    } });
  } catch { return home(); }
}

async function build(context) {
  const { request, params, env } = context;
  const url = new URL(request.url);
  const raw = String(params.slug || '');
  const k = raw.toLowerCase();
  if (k.endsWith('.md')) return markdown(context, k.slice(0, -3));
  const v = k === CALC ? { def: { slug: CALC } } : mallAnyViewOf(k);
  const home = () => Response.redirect(new URL('/mall', url.origin).toString(), 302);
  if (!v) return home();
  const want = `/mall/${v.def.slug}`;
  if (url.pathname !== want) { url.pathname = want; return Response.redirect(url.toString(), 301); }
  try {
    if (env.DB) { await ensureSchema(env); if (!(await meta(env, params, url, url.origin))) return home(); }
  } catch { /* DB 를 못 읽으면 그대로 그린다 */ }
  return renderPage(context, TEMPLATE, meta);
}

export const onRequestGet = (context) => (String(context.params.slug || '').toLowerCase().endsWith('.md') ? build(context) : edgePage(context, TEMPLATE, () => build(context)));
export const onRequestHead = (context) => build(context);
