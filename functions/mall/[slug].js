// 쏘플파티몰 준비물 화면 — /mall/home-party, /mall/camping, /mall/board-games …
// 장소·모임(묶음)과 분류마다 주소가 하나씩 있어요. 대문자·끝 슬래시는 정식 주소로 301, 없는 주소나 상품이 없는 묶음은 쏘플파티몰 첫 화면으로 보내요.
import { renderPage, edgePage } from '../_lib/ssr.js';
import { ensureSchema } from '../_lib/db.js';
import { loadMall, mallViewOf } from '../_lib/mall.js';
import { mallViewMeta } from '../_lib/mall-pages.js';

const TEMPLATE = '/mall/view';
const meta = async (env, params, url, base) => {
  const v = mallViewOf(params.slug);
  return v ? mallViewMeta(v, await loadMall(env.DB), base) : null;
};

async function build(context) {
  const { request, params, env } = context;
  const url = new URL(request.url);
  const v = mallViewOf(params.slug);
  const home = () => Response.redirect(new URL('/mall', url.origin).toString(), 302);
  if (!v) return home();
  const want = `/mall/${v.def.slug}`;
  if (url.pathname !== want) { url.pathname = want; return Response.redirect(url.toString(), 301); }
  try {
    if (env.DB) { await ensureSchema(env); if (!(await meta(env, params, url, url.origin))) return home(); }
  } catch { /* DB 를 못 읽으면 그대로 그린다 */ }
  return renderPage(context, TEMPLATE, meta);
}

export const onRequestGet = (context) => edgePage(context, TEMPLATE, () => build(context));
export const onRequestHead = (context) => build(context);
