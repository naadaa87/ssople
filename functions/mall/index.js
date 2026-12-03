// 쏘플파티몰 첫 화면 — /mall
// 예전 주소(/mall?set=camp)는 준비물 화면(/mall/camping)으로 301 이동해요.
import { renderStatic } from '../_lib/ssr.js';
import { MALL_SETS, setPath } from '../_lib/mall.js';

export const onRequest = (context) => {
  if (!['GET', 'HEAD'].includes(context.request.method)) return context.next();
  const url = new URL(context.request.url);
  const set = url.searchParams.get('set');
  if (set) {
    const s = MALL_SETS.find((x) => x.id === set);
    return Response.redirect(new URL(s ? setPath(s) : '/mall', url.origin).toString(), 301);
  }
  return renderStatic(context);
};
