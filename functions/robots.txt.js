// 검색엔진 안내 — 사이트맵 주소는 대표 주소(도메인 연결 뒤 ssople.com, 그 전엔 접속한 주소)로 적는다
import { getSettings } from './_lib/db.js';
import { domainLive } from './_lib/seo.js';
import { siteBase } from './_lib/ssr.js';

const SEARCH_BOTS = ['Yeti', 'Googlebot', 'Bingbot', 'Daumoa', 'OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Applebot'];

/** 다음(카카오) 웹마스터도구 소유 확인 — 다음에서 받은 줄(#DaumWebMasterTool:…)이나 PIN 만 적어 두면 robots.txt 끝에 넣어요 */
function daumLine(st, origin) {
  const v = String(st['seo.daum_pin'] || '').trim().split(/\s+/)[0] || '';
  if (/^#DaumWebMasterTool:[A-Za-z0-9]{8,128}:https?:\/\/[A-Za-z0-9.\-/:]{4,120}$/.test(v)) return [v];
  if (/^[A-Za-z0-9]{8,128}$/.test(v)) return [`#DaumWebMasterTool:${v}:${origin}`];
  return [];
}

export const onRequestGet = async ({ request, env }) => {
  const url = new URL(request.url);
  let st = {};
  try { if (env && env.DB) st = await getSettings(env.DB); } catch { st = {}; }
  const origin = siteBase(url, st, await domainLive(env));
  const body = [
    '# 쏘플파티룸 — 검색엔진과 AI 검색 서비스 모두 지점·글을 읽어 가도 돼요',
    `# AI 검색용 안내: ${origin}/llms.txt`,
    // 같은 규칙을 쓰는 대표 검색·답변 로봇 (네이버·구글·빙·다음·ChatGPT 검색·Claude 검색·Perplexity·Apple)
    ...SEARCH_BOTS.map((b) => `User-agent: ${b}`),
    'User-agent: *',
    // 지점·후기 사진은 /api/img/ 로 나간다 — 사진은 이미지 검색·검색 결과 썸네일에 쓰이도록 열어 두고, 나머지 /api/ 는 막는다
    'Allow: /api/img/',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    'Disallow: /mypage',
    'Disallow: /login',
    'Disallow: /signup',
    'Disallow: /i/',
    // Cloudflare 가 메일 주소를 가리려고 만드는 내부 주소 — 검색 로봇이 따라가면 404 로 잡힌다
    'Disallow: /cdn-cgi/',
    `Sitemap: ${origin}/sitemap.xml`,
    ...daumLine(st, origin),
    '',
  ].join('\n');
  return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
};

export const onRequestHead = onRequestGet;
