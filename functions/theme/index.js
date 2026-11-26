// 테마별 파티룸 모아 보기 — /theme
import { renderPage, edgePage } from '../_lib/ssr.js';
import { loadSpaces } from '../_lib/spaces.js';
import { themeIndexMeta } from '../_lib/themes.js';

const meta = async (env, params, url, base) => themeIndexMeta(await loadSpaces(env.DB), base);
export const onRequestGet = (context) => edgePage(context, '/theme', () => renderPage(context, '/theme', meta));
export const onRequestHead = (context) => renderPage(context, '/theme', meta);
