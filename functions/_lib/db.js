// 고객 홈페이지 전용 DB(ssople-web) — 표 자동 생성, 기본 지점 데이터, 설정값
import { edgeGetJSON, edgePutJSON, bumpContent } from './edge.js';
import { SEED_SPACES, SEED_VERSION, SEED_PREV } from './seed-spaces.js';
import { MALL_SEED, MALL_SEED_VERSION } from './mall-seed.js';
import { HttpError, lit, nowIso, parseJSON, chunk } from './util.js';

export const SCHEMA_VERSION = 16;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)`,
  `CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT, updated_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS spaces (code TEXT PRIMARY KEY, name TEXT NOT NULL, region TEXT, area TEXT, visible INTEGER NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL DEFAULT '{}', updated_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS occ (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL, d TEXT NOT NULL, slot TEXT, s INTEGER, e INTEGER, src TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'block', ref TEXT, note TEXT, batch TEXT, created_at TEXT)`,
  `CREATE INDEX IF NOT EXISTS idx_occ ON occ(code, d)`,
  `CREATE TABLE IF NOT EXISTS sync_log (id INTEGER PRIMARY KEY AUTOINCREMENT, src TEXT, at TEXT, ok INTEGER, n INTEGER, msg TEXT)`,
  `CREATE TABLE IF NOT EXISTS clicks (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT, kind TEXT, pkg TEXT, d TEXT, at TEXT, ih TEXT)`,
  `CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, pw TEXT NOT NULL, nick TEXT NOT NULL UNIQUE, birth TEXT, region TEXT, intro TEXT, avatar TEXT, role TEXT NOT NULL DEFAULT 'member', status TEXT NOT NULL DEFAULT 'active', marketing INTEGER NOT NULL DEFAULT 0, memo TEXT, host_codes TEXT, created_at TEXT, last_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS sessions (th TEXT PRIMARY KEY, uid INTEGER, admin INTEGER NOT NULL DEFAULT 0, exp INTEGER NOT NULL, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS rl (k TEXT PRIMARY KEY, n INTEGER NOT NULL, reset INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS posts (id INTEGER PRIMARY KEY AUTOINCREMENT, board TEXT NOT NULL, scope INTEGER NOT NULL DEFAULT 0, uid INTEGER NOT NULL, title TEXT, body TEXT NOT NULL, imgs TEXT NOT NULL DEFAULT '[]', code TEXT, rating INTEGER, verified INTEGER NOT NULL DEFAULT 0, likes INTEGER NOT NULL DEFAULT 0, cmts INTEGER NOT NULL DEFAULT 0, views INTEGER NOT NULL DEFAULT 0, reports INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0, pinned INTEGER NOT NULL DEFAULT 0, created_at TEXT, updated_at TEXT, tag TEXT, answered INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS idx_posts ON posts(board, scope, hidden, id)`,
  `CREATE TABLE IF NOT EXISTS comments (id INTEGER PRIMARY KEY AUTOINCREMENT, post_id INTEGER NOT NULL, uid INTEGER NOT NULL, parent_id INTEGER, body TEXT NOT NULL, reports INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0, deleted INTEGER NOT NULL DEFAULT 0, created_at TEXT)`,
  `CREATE INDEX IF NOT EXISTS idx_cmts ON comments(post_id, id)`,
  `CREATE TABLE IF NOT EXISTS reactions (kind TEXT NOT NULL, target INTEGER NOT NULL, uid INTEGER NOT NULL, created_at TEXT, PRIMARY KEY (kind, target, uid))`,
  `CREATE TABLE IF NOT EXISTS reports (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, target INTEGER NOT NULL, uid INTEGER NOT NULL, reason TEXT, status TEXT NOT NULL DEFAULT 'open', created_at TEXT, UNIQUE (kind, target, uid))`,
  `CREATE TABLE IF NOT EXISTS meetups (id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, title TEXT NOT NULL, cat TEXT, region TEXT, intro TEXT, cover TEXT, cap INTEGER NOT NULL DEFAULT 30, join_mode TEXT NOT NULL DEFAULT 'approve', chat_url TEXT, rules TEXT, members INTEGER NOT NULL DEFAULT 1, status TEXT NOT NULL DEFAULT 'active', reports INTEGER NOT NULL DEFAULT 0, created_at TEXT, updated_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS meetup_members (meetup_id INTEGER NOT NULL, uid INTEGER NOT NULL, role TEXT NOT NULL DEFAULT 'member', status TEXT NOT NULL DEFAULT 'joined', msg TEXT, created_at TEXT, PRIMARY KEY (meetup_id, uid))`,
  `CREATE TABLE IF NOT EXISTS meetup_plans (id INTEGER PRIMARY KEY AUTOINCREMENT, meetup_id INTEGER NOT NULL, uid INTEGER, title TEXT NOT NULL, d TEXT NOT NULL, t TEXT, code TEXT, place TEXT, cap INTEGER, memo TEXT, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS plan_rsvps (plan_id INTEGER NOT NULL, uid INTEGER NOT NULL, status TEXT NOT NULL, created_at TEXT, PRIMARY KEY (plan_id, uid))`,
  `CREATE TABLE IF NOT EXISTS crews (id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, title TEXT NOT NULL, body TEXT, d TEXT NOT NULL, t TEXT, code TEXT, region TEXT, need INTEGER NOT NULL DEFAULT 4, cost TEXT, cond TEXT, chat_url TEXT, status TEXT NOT NULL DEFAULT 'open', accepted INTEGER NOT NULL DEFAULT 0, reports INTEGER NOT NULL DEFAULT 0, created_at TEXT, updated_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS crew_apps (crew_id INTEGER NOT NULL, uid INTEGER NOT NULL, msg TEXT, status TEXT NOT NULL DEFAULT 'pending', created_at TEXT, PRIMARY KEY (crew_id, uid))`,
  `CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER, title TEXT NOT NULL, summary TEXT, body TEXT, cover TEXT, cat TEXT, d TEXT, d2 TEXT, t1 TEXT, t2 TEXT, code TEXT, place TEXT, cap INTEGER, price TEXT, mode TEXT NOT NULL DEFAULT 'rsvp', ext_url TEXT, members_only INTEGER NOT NULL DEFAULT 0, adult INTEGER NOT NULL DEFAULT 0, max_n INTEGER NOT NULL DEFAULT 2, status TEXT NOT NULL DEFAULT 'open', going INTEGER NOT NULL DEFAULT 0, created_at TEXT, updated_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS event_rsvps (event_id INTEGER NOT NULL, uid INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 1, msg TEXT, status TEXT NOT NULL, created_at TEXT, PRIMARY KEY (event_id, uid))`,
  `CREATE TABLE IF NOT EXISTS invites (id TEXT PRIMARY KEY, uid INTEGER NOT NULL, title TEXT NOT NULL, host TEXT, d TEXT, t TEXT, code TEXT, place TEXT, msg TEXT, theme TEXT, cover TEXT, show_list INTEGER NOT NULL DEFAULT 1, deadline TEXT, created_at TEXT, updated_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS invite_rsvps (id INTEGER PRIMARY KEY AUTOINCREMENT, invite_id TEXT NOT NULL, name TEXT NOT NULL, status TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 1, msg TEXT, th TEXT, created_at TEXT, updated_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS partners (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, cat TEXT, benefit TEXT, body TEXT, url TEXT, img TEXT, region TEXT, tier TEXT NOT NULL DEFAULT 'all', code TEXT, sort INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS inquiries (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, name TEXT, org TEXT, contact TEXT, body TEXT, status TEXT NOT NULL DEFAULT 'new', memo TEXT, uid INTEGER, ih TEXT, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS visits (id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, code TEXT NOT NULL, d TEXT NOT NULL, ref TEXT, method TEXT, status TEXT NOT NULL DEFAULT 'pending', note TEXT, created_at TEXT, decided_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS badges (uid INTEGER NOT NULL, badge TEXT NOT NULL, created_at TEXT, PRIMARY KEY (uid, badge))`,
  `CREATE TABLE IF NOT EXISTS annivs (id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, title TEXT NOT NULL, md TEXT NOT NULL, noti_year INTEGER, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS notis (id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, kind TEXT, text TEXT NOT NULL, link TEXT, read INTEGER NOT NULL DEFAULT 0, created_at TEXT)`,
  `CREATE INDEX IF NOT EXISTS idx_notis ON notis(uid, id)`,
  // v4: 시즌 준비 — 기본 할 일의 체크·고친 값과 직접 더한 할 일
  `CREATE TABLE IF NOT EXISTS season_tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, skey TEXT NOT NULL, tkey TEXT, title TEXT, cat TEXT, due TEXT, owner TEXT, memo TEXT, done INTEGER NOT NULL DEFAULT 0, done_at TEXT, hidden INTEGER NOT NULL DEFAULT 0, custom INTEGER NOT NULL DEFAULT 0, created_at TEXT, updated_at TEXT, UNIQUE (skey, tkey))`,
  // v5: 시즌 마케팅 기획서 — 주차·월별 할 일, 노출 시작, 일정 확인, 날짜별 등급, 채널 게시 기록 (k = 종류:아이디)
  `CREATE TABLE IF NOT EXISTS season_marks (k TEXT PRIMARY KEY, done INTEGER NOT NULL DEFAULT 0, done_at TEXT, owner TEXT, memo TEXT, val TEXT, updated_at TEXT)`,
  // v6: 온라인 파티룸 — 회원별 내 정보(코인·미션·펫·집, JSON), 미니게임 하루 최고 점수, 개선 요청 게시판
  `CREATE TABLE IF NOT EXISTS live_profiles (uid INTEGER PRIMARY KEY, nick TEXT, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 0, coins INTEGER NOT NULL DEFAULT 0, xp INTEGER NOT NULL DEFAULT 0, lv INTEGER NOT NULL DEFAULT 1, created_at TEXT, updated_at TEXT)`,
  `CREATE INDEX IF NOT EXISTS idx_live_prof_xp ON live_profiles(xp)`,
  `CREATE TABLE IF NOT EXISTS live_scores (uid INTEGER NOT NULL, game TEXT NOT NULL, d TEXT NOT NULL, w TEXT NOT NULL, score INTEGER NOT NULL, at TEXT, PRIMARY KEY (uid, game, d))`,
  `CREATE INDEX IF NOT EXISTS idx_live_scores_d ON live_scores(game, d, score)`,
  `CREATE INDEX IF NOT EXISTS idx_live_scores_w ON live_scores(game, w, score)`,
  `CREATE TABLE IF NOT EXISTS live_requests (id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER, nick TEXT, ih TEXT, cat TEXT, title TEXT NOT NULL, body TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', votes INTEGER NOT NULL DEFAULT 0, cmts INTEGER NOT NULL DEFAULT 0, reply TEXT, reply_at TEXT, hidden INTEGER NOT NULL DEFAULT 0, pinned INTEGER NOT NULL DEFAULT 0, created_at TEXT, updated_at TEXT)`,
  `CREATE INDEX IF NOT EXISTS idx_live_req ON live_requests(hidden, status, id)`,
  `CREATE TABLE IF NOT EXISTS live_req_votes (req_id INTEGER NOT NULL, vk TEXT NOT NULL, created_at TEXT, PRIMARY KEY (req_id, vk))`,
  `CREATE TABLE IF NOT EXISTS live_req_cmts (id INTEGER PRIMARY KEY AUTOINCREMENT, req_id INTEGER NOT NULL, uid INTEGER, nick TEXT, ih TEXT, body TEXT NOT NULL, admin INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0, created_at TEXT)`,
  `CREATE INDEX IF NOT EXISTS idx_live_cmts ON live_req_cmts(req_id, id)`,
  // v7: 호스트센터 — 호스트가 직접 넣는 공간 등록 신청서 (작성 중 → 검수 중 → 승인·반려). data 는 지점 data 와 같은 모양
  `CREATE TABLE IF NOT EXISTS space_apps (id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'draft', step INTEGER NOT NULL DEFAULT 1, name TEXT, region TEXT, area TEXT, data TEXT NOT NULL DEFAULT '{}', contact TEXT, memo TEXT, note TEXT, code TEXT, created_at TEXT, updated_at TEXT, submitted_at TEXT, decided_at TEXT, kind TEXT NOT NULL DEFAULT 'new')`,
  `CREATE INDEX IF NOT EXISTS idx_space_apps ON space_apps(uid, status, id)`,
  // v8: 호스트가 지점 정보를 고친 기록 (운영팀 확인용 — 예약 링크·요금·주소처럼 손님에게 중요한 칸)
  `CREATE TABLE IF NOT EXISTS host_edits (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL, uid INTEGER, nick TEXT, fields TEXT, important INTEGER NOT NULL DEFAULT 0, at TEXT)`,
  `CREATE INDEX IF NOT EXISTS idx_host_edits ON host_edits(id)`,
  // v10: 호스트 등록 요금 — 첫 등록·연장 신청과 입금 확인 (wait: 입금 대기 → paid: 입금 확인 / cancel: 취소)
  `CREATE TABLE IF NOT EXISTS host_bills (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL, uid INTEGER, kind TEXT NOT NULL DEFAULT 'new', plan TEXT, months INTEGER, amount INTEGER, start TEXT, until TEXT, status TEXT NOT NULL DEFAULT 'wait', memo TEXT, at TEXT NOT NULL, paid_at TEXT, decided_at TEXT, app_id INTEGER)`,
  `CREATE INDEX IF NOT EXISTS idx_host_bills_code ON host_bills(code, id)`,
  `CREATE INDEX IF NOT EXISTS idx_host_bills_status ON host_bills(status, id)`,
  // v10: 노출 기간 알림을 보냈는지 (같은 끝 날짜에 같은 알림을 두 번 보내지 않게)
  `CREATE TABLE IF NOT EXISTS host_marks (code TEXT NOT NULL, until TEXT NOT NULL, mark TEXT NOT NULL, at TEXT NOT NULL, PRIMARY KEY (code, until, mark))`,
  // v12: 호스트센터 예약 장부 · 손님 (구독형 공간 — 그 지점 호스트와 쏘플 대표 관리자만 봐요. 이름·연락처는 이용일 1년 뒤 지워요)
  `CREATE TABLE IF NOT EXISTS host_books (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL, d TEXT NOT NULL, s INTEGER NOT NULL, e INTEGER NOT NULL, slot TEXT, slot_label TEXT, src TEXT NOT NULL DEFAULT 'etc', ext_no TEXT, status TEXT NOT NULL DEFAULT 'ok', guest_id INTEGER, name TEXT, phone TEXT, people INTEGER, purpose TEXT, amount INTEGER, paid TEXT, deposit INTEGER, dep_st TEXT, memo TEXT, block INTEGER NOT NULL DEFAULT 1, uid INTEGER, at TEXT NOT NULL, updated_at TEXT, wiped INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS idx_host_books_code_d ON host_books(code, d)`,
  `CREATE INDEX IF NOT EXISTS idx_host_books_guest ON host_books(guest_id)`,
  `CREATE TABLE IF NOT EXISTS host_guests (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL, name TEXT, phone TEXT, phone_key TEXT, memo TEXT, tags TEXT, last_d TEXT, at TEXT NOT NULL, updated_at TEXT)`,
  `CREATE INDEX IF NOT EXISTS idx_host_guests_code ON host_guests(code, phone_key)`,
  `CREATE INDEX IF NOT EXISTS idx_occ_ref ON occ(src, ref)`,
  // v13: 손님 개인정보 열람 기록 — 관리자 화면에서 호스트 예약 장부·손님을 볼 때마다 누가·언제·무엇을 봤는지 (2년 보관)
  `CREATE TABLE IF NOT EXISTS pii_log (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, uid INTEGER, who TEXT, act TEXT NOT NULL, code TEXT, target TEXT, n INTEGER, q TEXT)`,
  `CREATE INDEX IF NOT EXISTS idx_pii_log_at ON pii_log(at)`,
  // v14: 클릭 기록 색인 — 인기 지점 집계(최근 30일)와 조회수 중복 확인이 표 전체를 훑지 않게
  `CREATE INDEX IF NOT EXISTS idx_clicks_at ON clicks(at, code)`,
  `CREATE INDEX IF NOT EXISTS idx_clicks_view ON clicks(code, ih, at)`,
  // v15: 쏘플파티몰 — 쏘플이 고른 파티 준비물 (쿠팡 파트너스 링크). pid: 첫 상품 목록(mall-seed.js)에서 온 상품 표시
  `CREATE TABLE IF NOT EXISTS mall_items (id INTEGER PRIMARY KEY AUTOINCREMENT, pid TEXT, cat TEXT NOT NULL, name TEXT NOT NULL, note TEXT, url TEXT NOT NULL, img TEXT, tags TEXT, pick INTEGER NOT NULL DEFAULT 0, sort INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1, clicks INTEGER NOT NULL DEFAULT 0, created_at TEXT, updated_at TEXT)`,
  `CREATE INDEX IF NOT EXISTS idx_mall_items ON mall_items(active, cat, sort)`,
  // v16: 문의함 회신 — 관리자가 고친 회신 초안(문자·메일)과 보낸 기록 (문의가 지워지면 같이 지움)
  `CREATE TABLE IF NOT EXISTS inquiry_replies (iid INTEGER PRIMARY KEY, msg TEXT, mail TEXT, subject TEXT, via TEXT, sent_at TEXT, sent_text TEXT, updated_at TEXT)`,
];

let ready = null;

/** 첫 요청에서 표를 만들고 지점 기본 데이터(운영지점리스트 기준)를 넣는다. SQL을 직접 실행할 필요가 없다. */
export function ensureSchema(env) {
  if (!env.DB) {
    return Promise.reject(new HttpError(503,
      '전용 데이터베이스(DB)가 아직 연결되지 않았어요. 배포 안내서의 "D1 만들기" 단계를 확인해 주세요.'));
  }
  if (!ready) {
    ready = (async () => {
      // 가장자리에 「이 판까지 준비 끝」 표시가 있으면 DB를 읽지 않아요 (새로 뜬 서버마다 DB를 세 번 오가던 것을 없앰)
      const flag = `schema-ok-${SCHEMA_VERSION}-${SEED_VERSION}-${BIZ_VERSION}-${MALL_SEED_VERSION}`;
      if (await edgeGetJSON(flag)) return;
      let v = 0;
      let mv = {};
      try {
        const rs = (await env.DB.prepare(`SELECT k, v FROM meta WHERE k IN ('schema', 'seed', 'biz_v', 'mall_seed')`).all()).results || [];
        mv = Object.fromEntries(rs.map((r) => [r.k, r.v]));
        v = Number(mv.schema) || 0;
      } catch { v = 0; }
      if (v < SCHEMA_VERSION) {
        if (!v) {
          // 안전장치: DB 연결이 실수로 호스트 예약 DB를 가리키면 표를 만들지 않고 멈춘다
          const foreign = (await env.DB.prepare(
            `SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('reservations', 'settlements', 'branches', 'web_settings') LIMIT 1`,
          ).first()) || null;
          if (foreign) {
            throw new HttpError(503, 'DB 연결이 호스트 예약 DB를 가리키고 있어요. wrangler.toml의 DB(첫 번째 d1_databases)를 ssople-web 데이터베이스 ID로 바꿔 주세요.');
          }
        }
        await env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s)));
        if (v && v < 2) {
          // v2: 회원에 호스트 지점 연결(host_codes) 칸 추가
          try { await env.DB.prepare('ALTER TABLE users ADD COLUMN host_codes TEXT').run(); } catch { /* 이미 있으면 통과 */ }
        }
        if (v && v < 8) {
          // v8: 공간 등록 신청서 종류(new: 새 공간, link: 운영 중인 지점 연결 요청)
          try { await env.DB.prepare(`ALTER TABLE space_apps ADD COLUMN kind TEXT NOT NULL DEFAULT 'new'`).run(); } catch { /* 이미 있으면 통과 */ }
        }
        if (v && v < 9) {
          // v9: 2026-11-02 영업 종료 — 신촌 신촌서강(S-0010) · 미사 디로우(S-0023) · 전주 아모르(S-0045)
          for (const code of ['S-0010', 'S-0023', 'S-0045']) {
            const r = await env.DB.prepare('SELECT data FROM spaces WHERE code = ?').bind(code).first();
            if (!r) continue;
            const d = parseJSON(r.data, {});
            d.closed = d.closed || '2026-11-02';
            d.edited = true;
            await env.DB.prepare('UPDATE spaces SET visible = 0, data = ?, updated_at = ? WHERE code = ?').bind(JSON.stringify(d), nowIso(), code).run();
          }
        }
        if (v && v < 11) {
          // v11: 2026-11-11 영업 종료 — 선유도 루프탑(S-0007)
          for (const code of ['S-0007']) {
            const r = await env.DB.prepare('SELECT data FROM spaces WHERE code = ?').bind(code).first();
            if (!r) continue;
            const d = parseJSON(r.data, {});
            d.closed = d.closed || '2026-11-11';
            d.edited = true;
            await env.DB.prepare('UPDATE spaces SET visible = 0, data = ?, updated_at = ? WHERE code = ?').bind(JSON.stringify(d), nowIso(), code).run();
          }
        }
        if (v && v < 3) {
          // v3: 지점 소식 분류(tag: notice·news·event)와 지점 문의 답변 여부(answered)
          try { await env.DB.prepare('ALTER TABLE posts ADD COLUMN tag TEXT').run(); } catch { /* 이미 있으면 통과 */ }
          try { await env.DB.prepare('ALTER TABLE posts ADD COLUMN answered INTEGER NOT NULL DEFAULT 0').run(); } catch { /* 이미 있으면 통과 */ }
        }
        const c = await env.DB.prepare('SELECT COUNT(*) AS n FROM spaces').first();
        if (!c || !c.n) {
          await seedSpaces(env.DB);
          await setMeta(env.DB, 'seed', SEED_VERSION);
          await setMeta(env.DB, 'seed_at', nowIso());
        }
        await env.DB.prepare(`INSERT INTO meta (k, v) VALUES ('schema', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v`)
          .bind(String(SCHEMA_VERSION)).run();
        await env.DB.prepare(`INSERT INTO meta (k, v) VALUES ('installed_at', ?) ON CONFLICT(k) DO NOTHING`).bind(nowIso()).run();
      }
      // 지점 기본 데이터가 새 판으로 바뀌었으면(예약 링크·운영 지점 목록) 한 번만 맞춘다 (표를 새로 만들었으면 다시 읽어요)
      const fresh = v < SCHEMA_VERSION;
      if ((fresh ? await getMeta(env.DB, 'seed') : mv.seed) !== SEED_VERSION) await applySeedUpdate(env.DB);
      if ((fresh ? await getMeta(env.DB, 'biz_v') : mv.biz_v) !== BIZ_VERSION) await migrateBiz(env.DB);
      if ((fresh ? await getMeta(env.DB, 'mall_seed') : mv.mall_seed) !== MALL_SEED_VERSION) await applyMallSeed(env.DB);
      edgePutJSON(flag, { ok: 1 }, 86400);
    })().catch((e) => { ready = null; throw e; });
  }
  return ready;
}

const rowVals = (s, at) => {
  const data = { ...s };
  delete data.code; delete data.sort; delete data.visible;
  return `(${lit(s.code)}, ${lit(s.name)}, ${lit(s.region)}, ${lit(s.area)}, ${s.visible === false ? 0 : 1}, ${lit(s.sort || 0)}, ${lit(JSON.stringify(data))}, ${lit(at)})`;
};
export function spaceRowSql(list, at = nowIso()) {
  return `INSERT OR IGNORE INTO spaces (code, name, region, area, visible, sort, data, updated_at) VALUES ${list.map((s) => rowVals(s, at)).join(', ')}`;
}
/** 이미 있는 지점을 한 문장으로 고쳐 쓴다 (순서 sort는 그대로 둔다) */
function spaceUpsertSql(list, at) {
  return `INSERT INTO spaces (code, name, region, area, visible, sort, data, updated_at) VALUES ${list.map((s) => rowVals(s, at)).join(', ')}
    ON CONFLICT(code) DO UPDATE SET name = excluded.name, region = excluded.region, area = excluded.area,
      visible = excluded.visible, data = excluded.data, updated_at = excluded.updated_at`;
}

export async function seedSpaces(db, only) {
  const list = only ? SEED_SPACES.filter((s) => only.includes(s.code)) : SEED_SPACES;
  // 문장 길이 제한(100KB)을 넘지 않게 나눠서 넣는다
  const at = nowIso();
  for (const part of chunk(list, 12)) await db.prepare(spaceRowSql(part, at)).run();
}

export const seedOf = (code) => SEED_SPACES.find((s) => s.code === code) || null;

const itemNo = (u) => (String(u || '').match(/items\/(\d+)/) || [])[1] || '';
export const pkgSig = (pkgs) => (pkgs || []).map((p) => `${p.k}:${itemNo(p.url)}`).join(',');

/**
 * 지점 데이터 바로잡기 — 관리자·호스트가 고친 지점에도 한 번 적용한다 (새 판을 올릴 때마다 한 번)
 * 2026-10-23: 바로잡기 없음 — 아임웹 지점 상세(공간 상세·이용 안내·시설 목록·해시태그)를 빈 칸에만 채운다
 * 2026-10-22: 레스텔 게임기(닌텐도 스위치), 구로 어반아일랜드·대전 화양연화 바베큐 금액, 화양연화 '게임대' 문구 삭제
 */
const has원 = (t) => /\d\s*만?\s*원/.test(String(t || ''));
/** 모든 지점 공통 정리 — '게임대대'처럼 잘못 들어간 시설 항목·문장을 뺀다 ("게임 대회" 같은 말은 그대로) */
const BAD_ITEM = /^게임\s*대+$|게임\s*대\s*대/;
const BAD_LINE = /게임\s*대\s*대/;
export function cleanFacility(d) {
  const f = d.feat;
  if (f) for (const k of ['zones', 'games']) if (Array.isArray(f[k])) f[k] = f[k].filter((x) => !BAD_ITEM.test(String(x).trim()));
  if (Array.isArray(d.tags)) d.tags = d.tags.filter((x) => !BAD_ITEM.test(String(x).trim()));
  for (const k of ['intro', 'notice']) if (typeof d[k] === 'string' && BAD_LINE.test(d[k])) d[k] = d[k].split('\n').filter((l) => !BAD_LINE.test(l)).join('\n');
  if (d.info) for (const [k, v] of Object.entries(d.info)) if (typeof v === 'string' && BAD_LINE.test(v)) d.info[k] = v.split('\n').filter((l) => !BAD_LINE.test(l)).join('\n') || null;
  for (const it of ['karaoke', 'bbq', 'pet']) if (f && f[it] && typeof f[it].note === 'string' && BAD_LINE.test(f[it].note)) f[it].note = f[it].note.split('·').map((x) => x.trim()).filter((x) => !BAD_LINE.test(x)).join(' · ');
}

export const SEED_FIXES = {
  'S-0009': (d) => {
    d.feat = { ...(d.feat || {}), console: true };
    d.feat.games = (d.feat.games || []).map((g) => (g === '닌텐도' ? '닌텐도 스위치' : g));
    if (!d.feat.games.some((g) => /닌텐도|스위치/.test(g))) d.feat.games.unshift('닌텐도 스위치');
    if (Array.isArray(d.tags) && !d.tags.includes('게임기')) d.tags.push('게임기');
    d.intro = String(d.intro || '').replace('TJ 노래방과 TV, 이동식 인덕션, 냉장고가 있고 보드게임 11종이 비치돼 있어요.', 'TJ 노래방과 TV가 있고, TV에 연결해 쓰는 닌텐도 스위치(게임 타이틀 6종)와 보드게임 4종이 비치돼 있어요. 이동식 인덕션과 냉장고도 있어요.');
  },
  'S-0003': (d) => {
    const f = (d.feat = { ...(d.feat || {}) });
    if (f.bbq && f.bbq.on && !has원(f.bbq.note)) f.bbq = { on: true, note: '숯 바베큐 3만원 · 숯 추가 1만원 · 당일 추가 가능' };
    d.intro = String(d.intro || '').replace('테라스에서 숯 바베큐를 할 수 있어서', '테라스에서 숯 바베큐(3만원)를 할 수 있어서');
  },
  'S-0042': (d) => {
    const f = (d.feat = { ...(d.feat || {}) });
    if (f.bbq && f.bbq.on && !has원(f.bbq.note)) f.bbq = { on: true, note: '숯 바베큐 3만원(세트) · 당일 추가 가능 · 최대 2세트 · 비 올 땐 6인 이하만' };
    f.zones = (f.zones || []).filter((z) => !/게임\s*대/.test(z));
    f.games = (f.games || []).filter((z) => !/게임\s*대/.test(z));
    d.intro = String(d.intro || '').replace('루프탑에서 숯 바베큐(당일 추가 가능, 비 올 땐 6인 이하만)', '루프탑에서 숯 바베큐(세트 3만원, 당일 추가 가능, 비 올 땐 6인 이하만)')
      .split('\n').filter((l) => !/게임\s*대\s*대/.test(l)).join('\n');
    d.notice = String(d.notice || '').split('\n').filter((l) => !/게임\s*대\s*대/.test(l)).join('\n');
  },
};

/**
 * 지점 기본 데이터 새 판 적용 (2026-10-11: 운영지점리스트 기준 예약 링크 · 운영하지 않는 지점 숨김)
 *  - 관리자가 손대지 않은 지점: 새 데이터로 바꾸고 사진·소개·공지·다른 이름은 그대로 둔다
 *  - 관리자가 고친 지점: 예약 링크만 맞춘다. 이전 판 그대로인 값만 바꾸고, 직접 바꾼 값은 남긴다
 *  - 목록에 없는 지점은 숨긴다 (지우지 않음 — 관리자 화면에서 다시 공개할 수 있다)
 */
export async function applySeedUpdate(db) {
  const at = nowIso();
  const base = (await getMeta(db, 'seed_at')) || (await getMeta(db, 'installed_at'));
  const rows = (await db.prepare('SELECT code, name, region, area, visible, data, updated_at FROM spaces').all()).results || [];
  const have = new Map(rows.map((r) => [r.code, r]));
  const upd = [];
  const add = [];
  for (const seed of SEED_SPACES) {
    const r = have.get(seed.code);
    if (!r) { add.push(seed); continue; }
    const cur = parseJSON(r.data, {});
    const { visible: sv, ...fresh } = seed;
    // 관리자가 고친 지점: 고칠 때 붙는 표시(edited)로 알아보고, 표시가 없던 예전 판은 고친 시각으로 알아본다
    const touched = !!cur.edited || !base || !r.updated_at || Date.parse(r.updated_at) > Date.parse(base) + 10e3;
    let next;
    if (!touched) {
      next = {
        ...fresh,
        photos: (cur.photos && cur.photos.length) ? cur.photos : (fresh.photos || []),
        ...(cur.photoSrc ? { photoSrc: cur.photoSrc } : {}),
        ...(Array.isArray(cur.gallery) ? { gallery: cur.gallery, galleryAt: cur.galleryAt } : {}),
        intro: cur.intro || fresh.intro || '', notice: cur.notice || fresh.notice || '',
        aliases: (cur.aliases && cur.aliases.length) ? cur.aliases : (fresh.aliases || []),
        visible: sv !== false,
      };
    } else {
      const [prevPlace, prevSig] = (SEED_PREV && SEED_PREV[seed.code]) || ['', ''];
      next = { ...cur, code: seed.code, name: r.name, region: r.region, area: r.area, visible: sv === false ? false : !!r.visible, edited: true };
      if (!cur.book && fresh.book) next.book = fresh.book;
      if (!cur.intro && fresh.intro) next.intro = fresh.intro;   // 소개가 비어 있던 지점만 새 소개 글로 채운다
      // 2026-10-23 아임웹 지점 상세: 비어 있는 칸만 채운다 (관리자·호스트가 쓴 내용은 그대로)
      for (const k of ['detail', 'care', 'facs']) if (!cur[k] && fresh[k]) next[k] = fresh[k];
      if (!(cur.kw && cur.kw.length) && fresh.kw && fresh.kw.length) next.kw = fresh.kw;
      if (!(cur.photos && cur.photos.length) && fresh.photos && fresh.photos.length) next.photos = fresh.photos;
      if (fresh.place && (!cur.place || cur.place === prevPlace)) next.place = fresh.place;
      if (pkgSig(cur.pkgs) === prevSig) {
        // 패키지 구성·링크를 손대지 않았으면 새 목록 기준으로 맞추고, 요금·시간은 관리자가 고친 값을 쓴다
        const byK = Object.fromEntries((cur.pkgs || []).map((p) => [p.k, p]));
        next.pkgs = (fresh.pkgs || []).map((p) => (byK[p.k] ? { ...byK[p.k], url: p.url } : p));
      } else {
        const prevNo = Object.fromEntries(String(prevSig).split(',').filter(Boolean).map((x) => x.split(':')));
        next.pkgs = (cur.pkgs || []).map((p) => {
          const f = (fresh.pkgs || []).find((x) => x.k === p.k);
          if (!f || !f.url) return p;
          return !p.url || itemNo(p.url) === (prevNo[p.k] || '') ? { ...p, url: f.url } : p;
        });
      }
    }
    // 이번 판에서 바로잡는 내용(바베큐 요금·게임기 등) — 고친 지점이든 아니든 해당 문장·항목만 맞춘다
    if (SEED_FIXES[seed.code]) SEED_FIXES[seed.code](next);
    cleanFacility(next);
    upd.push({ ...next, code: seed.code });
  }
  for (const part of chunk(upd, 12)) await db.prepare(spaceUpsertSql(part, at)).run();
  for (const part of chunk(add, 12)) await db.prepare(spaceRowSql(part, at)).run();
  await setMeta(db, 'seed', SEED_VERSION);
  await setMeta(db, 'seed_at', at);
  return { updated: upd.length, added: add.length };
}

/* ---------------- 사업자 정보 판 올림 ----------------
 * 관리자 화면에서 설정을 한 번이라도 저장했다면 예전 기본값((주)소셜패밀리)이 DB에 남아 있다.
 * 예전 기본값 그대로인 칸만 지워서 새 기본값(브이픽서(주))이 보이게 하고, 직접 고친 값은 그대로 둔다. */
export const BIZ_VERSION = '2026-10-22';
const OLD_BIZ = { 'biz.name': ['(주)소셜패밀리', '㈜소셜패밀리', '주식회사 소셜패밀리'], 'biz.email': ['contact@socialfamily.co.kr', 'ceo@socialfamily.co.kr'] };
export async function migrateBiz(db) {
  const rows = (await db.prepare(`SELECT k, v FROM settings WHERE k LIKE 'biz.%'`).all()).results || [];
  const cur = Object.fromEntries(rows.map((r) => [r.k, r.v ?? '']));
  const drop = [];
  const oldName = !('biz.name' in cur) || OLD_BIZ['biz.name'].includes(String(cur['biz.name']).trim());
  if ('biz.name' in cur && oldName) drop.push('biz.name');
  if ('biz.email' in cur && OLD_BIZ['biz.email'].includes(String(cur['biz.email']).trim())) drop.push('biz.email');
  if (oldName) {
    // 상호가 예전 회사 그대로였다면 대표자·사업자번호도 예전 값이므로 새 기본값으로
    if ('biz.ceo' in cur && String(cur['biz.ceo']).trim() === '최시준') drop.push('biz.ceo');
    if ('biz.no' in cur && !String(cur['biz.no']).trim()) drop.push('biz.no');
  }
  if (drop.length) await db.batch(drop.map((k) => db.prepare('DELETE FROM settings WHERE k = ?').bind(k)));
  setCache = null;
  if (drop.length) bumpContent();
  await setMeta(db, 'biz_v', BIZ_VERSION);
  return drop;
}

/* ---------------- 설정 ---------------- */
export const CLUB_BENEFITS = {
  welcome: ['클럽 회원 전용 행사 신청', '파티 초대장 · 놀이터 · 파티 준비 도구', '기념일 30일 전 알림'],
  silver: ['웰컴 혜택 전부', '제휴처 실버 혜택', '공식 행사 우선 신청'],
  gold: ['실버 혜택 전부', '제휴처 골드 혜택', '신규 지점 오픈 행사 초대'],
};

export const DEFAULTS = {
  'site.notice': '',
  'site.notice_link': '',
  'hero.title': '',
  'hero.sub': '',
  'cs.phone': '1544-3523',
  'cs.hours': '월~목 10:00~19:00 · 금~일 10:00~22:00',
  'kakao.url': 'http://pf.kakao.com/_mufLd/chat',
  'kakao.partner_url': 'http://pf.kakao.com/_BwNnK/chat',   // 쏘플 파트너 채널 — 창업·입점·호스트센터·제휴 문의
  'sns.instagram': 'https://www.instagram.com/ssople_partyroom',
  'sns.blog': '',
  'sns.youtube': '',
  'link.play': '',
  'link.live': '',
  // 온라인 파티룸 — 실시간 서버(Workers) 주소, 로비 공지, 개선 요청 게시판 머리말
  'live.server': '',
  'live.notice': '',
  'live.board_notice': '',
  'link.chatbot': '',
  'link.host': '',
  // 사업자 정보 — 바닥글·회사 정보·이용약관·개인정보처리방침에 들어간다 (2026.10.22 기존 홈페이지 기준)
  'biz.name': '브이픽서(주)',
  'biz.role': '쏘플파티룸 브랜드 플랫폼',          // 바닥글·회사 정보에 상호 옆에 붙는 한 줄 설명
  'biz.ceo': '김동준',
  'biz.no': '895-88-03679',
  'biz.mailorder': '',
  'biz.addr': '',
  'biz.email': 'vfixer@naver.com',
  'biz.privacy_officer': '최시준',
  // 함께 표시하는 회사 (이름을 비우면 숨김)
  'biz2.name': '제이에스시스템즈(주)',
  'biz2.role': '고객관리 및 예약시스템 운영전문기업',
  'biz2.ceo': '임동은',
  'biz2.no': '716-86-04411',
  'biz2.addr': '경기도 화성시 병점구 효행로 1069, 601호-H201',
  'biz2.email': 'jssystems0@naver.com',
  'club.silver': '2',
  'club.gold': '4',
  'club.benefits': JSON.stringify(CLUB_BENEFITS),
  'club.coupon_note': '',
  'avail.sync_min': '10',
  'avail.mode': 'auto',          // auto: 호스트 동기화가 살아 있을 때만 '예약 가능' 표시 / on: 항상 / off: 숨김
  'community.banned': '',
  'community.hide_at': '3',
  'signup.open': '1',
  'home.featured': '',
  'seo.naver_verify': '',
  'seo.google_verify': '',
  'seo.bing_verify': '',
  'seo.daum_pin': '',            // 다음(카카오) 웹마스터도구 확인용 — robots.txt 에 한 줄로 들어가요
  'seo.ga4_id': '',              // 구글 애널리틱스(GA4) 측정 ID (G-로 시작). 비우면 GA를 넣지 않는다
  'seo.canonical_host': '',      // 비우면 자동 — ssople.com 이 이 홈페이지에 연결되면 그 주소가 대표 주소. 값을 적으면 그 값이 우선 (되돌리기: ssople.pages.dev)
  // 공간 등록 요금 — 이용 기간별 월 요금(원). 하루 요금은 월 요금 ÷ 30을 100원 단위로 내려 보여 준다 (월 10만원 → 하루 3,300원)
  'host.price1': '150000',
  'host.price3': '135000',
  'host.price6': '120000',
  'host.price12': '100000',
  'host.managed_fee': '20',
  // 호스트센터(/hostcenter) 공용 로그인 — 아직 쏘플 계정이 없는 호스트·점주에게 안내 화면을 보여 줄 때 쓴다 (안내만 볼 수 있고 지점은 못 고친다)
  'hc.open': '0',
  'hc.id': '1234',
  'hc.pw': '1234',
  // 호스트센터 — 공간 등록 신청 받기(1=받기, 0=잠시 멈춤), 승인된 호스트에게만 보이는 결제·연장 안내 문구
  'host.apply_open': '1',
  'host.pay_note': '',
  // 정식 운영 — 입금 확인 전에도 손님 화면에 보이기(1) / 입금 확인 뒤에 보이기(0),
  // 노출 기간이 끝나고 유예일이 지나면 손님 화면에서 자동으로 내리기(1) / 알림만(0), 사업자 정보 필수(1) / 선택(0)
  'host.live_before_pay': '1',
  'host.expire_hide': '0',
  'host.expire_grace': '7',
  'host.biz_required': '0',
};
const PRIVATE_KEYS = new Set(['community.banned', 'hc.id', 'hc.pw', 'host.pay_note']);

let setCache = null;
let setCacheAt = 0;
export async function getSettings(db) {
  if (setCache && Date.now() - setCacheAt < 30000) return setCache;
  const rows = (await db.prepare('SELECT k, v FROM settings').all()).results || [];
  const s = { ...DEFAULTS };
  for (const r of rows) if (r.k in DEFAULTS) s[r.k] = r.v ?? '';
  setCache = s; setCacheAt = Date.now();
  return s;
}
export function publicSettings(s) {
  const out = {};
  for (const k of Object.keys(s)) if (!PRIVATE_KEYS.has(k)) out[k] = s[k];
  out['club.benefits'] = parseJSON(s['club.benefits'], CLUB_BENEFITS);
  Object.assign(out, hostPriceTexts(s));
  return out;
}

/* ---------------- 공간 등록 요금 — 화면에 그대로 넣는 문구 (data-set="host.day1" 처럼 쓴다) ---------------- */
export const HOST_TERMS = [1, 3, 6, 12];
const comma = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const manNum = (n) => { const m = n / 10000; return Number.isInteger(m) ? String(m) : String(Math.round(m * 10) / 10); };
export const hostDayPrice = (month) => Math.floor(month / 30 / 100) * 100;
export function hostPrices(s) {
  return HOST_TERMS.map((t) => {
    const v = Number(s['host.price' + t]);
    const month = Number.isFinite(v) && v > 0 ? v : Number(DEFAULTS['host.price' + t]);
    return { t, month, day: hostDayPrice(month) };
  });
}
export function hostPriceTexts(s) {
  const ps = hostPrices(s);
  const out = {};
  for (const p of ps) {
    out['host.day' + p.t] = comma(p.day) + '원';
    out['host.mon' + p.t] = '월 ' + manNum(p.month) + '만원';
    out['host.opt' + p.t] = `${p.t}개월 (하루 ${comma(p.day)}원 · 월 ${manNum(p.month)}만원)`;
    out['host.total' + p.t] = comma(p.month * p.t) + '원';
  }
  const days = ps.map((p) => p.day), months = ps.map((p) => p.month);
  out['host.from'] = '하루 ' + comma(Math.min(...days)) + '원';
  out['host.range'] = `월 ${manNum(Math.min(...months))}만~${manNum(Math.max(...months))}만원`;
  out['host.dayrange'] = `하루 ${comma(Math.min(...days))}~${comma(Math.max(...days))}원`;
  return out;
}
export async function saveSettings(db, patch) {
  const at = nowIso();
  const stmts = [];
  for (const [k, v] of Object.entries(patch)) {
    if (!(k in DEFAULTS)) continue;
    stmts.push(db.prepare('INSERT INTO settings (k, v, updated_at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at')
      .bind(k, String(v ?? ''), at));
  }
  if (stmts.length) await db.batch(stmts);
  setCache = null;
  // 설정이 바뀌면 가장자리에 둔 공개 화면·데이터도 새로 (edge.js)
  bumpContent();
}

/* ---------------- 쏘플파티몰 첫 상품 ---------------- */
/** 판이 바뀌면 아직 없는 상품을 더하고, 관리자가 한 번도 고치지 않은 첫 상품은 새 판의 분류·이름·소개·상황을 따라가요.
 *  관리자가 고친 상품(updated_at ≠ created_at)과 직접 넣은 상품은 그대로 둬요. */
export async function applyMallSeed(db) {
  const rows = (await db.prepare('SELECT pid, created_at, updated_at FROM mall_items WHERE pid IS NOT NULL').all()).results || [];
  const have = new Map(rows.map((r) => [r.pid, r]));
  const at = nowIso();
  const add = MALL_SEED.filter((p) => !have.has(p.pid));
  const upd = MALL_SEED.filter((p) => { const r = have.get(p.pid); return r && r.updated_at === r.created_at; });
  const tags = (p) => (p.tags || []).join(' ') || null;
  const stmts = [
    ...add.map((p) => db.prepare('INSERT INTO mall_items (pid, cat, name, note, url, img, tags, pick, sort, active, clicks, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?)')
      .bind(p.pid, p.cat, p.name, p.note || null, p.url, p.img || null, tags(p), p.pick ? 1 : 0, p.sort || 0, at, at)),
    ...upd.map((p) => db.prepare('UPDATE mall_items SET cat = ?, name = ?, note = ?, url = ?, img = ?, tags = ?, pick = ?, sort = ?, created_at = ?, updated_at = ? WHERE pid = ?')
      .bind(p.cat, p.name, p.note || null, p.url, p.img || null, tags(p), p.pick ? 1 : 0, p.sort || 0, at, at, p.pid)),
  ];
  for (const part of chunk(stmts, 20)) await db.batch(part);
  await setMeta(db, 'mall_seed', MALL_SEED_VERSION);
  if (stmts.length) bumpContent();
  return { added: add.length, updated: upd.length };
}

/* ---------------- meta ---------------- */
export async function getMeta(db, k, def = null) {
  const r = await db.prepare('SELECT v FROM meta WHERE k = ?').bind(k).first();
  return r ? r.v : def;
}
/** meta 여러 개를 한 번에 — { 키: 값 } (없는 키는 null) */
export async function getMetas(db, keys) {
  const rs = (await db.prepare(`SELECT k, v FROM meta WHERE k IN (${keys.map(() => '?').join(',')})`).bind(...keys).all()).results || [];
  const out = Object.fromEntries(keys.map((k) => [k, null]));
  for (const r of rs) out[r.k] = r.v;
  return out;
}
export async function setMeta(db, k, v) {
  await db.prepare('INSERT INTO meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v').bind(k, String(v)).run();
}

/* ---------------- 보관 기간 정리 (개인정보처리방침과 맞춤) ----------------
   하루 한 번만 돈다. 클릭 기록 400일, 문의 1년, 초대장·응답은 파티 날짜(없으면 만든 날)로부터 1년,
   알림 1년, 방문 인증의 예약번호 메모는 확인 끝나고 90일 뒤 지운다. */
export async function housekeep(db) {
  const last = await getMeta(db, 'housekeep_at');
  if (last && Date.now() - Date.parse(last) < 86400e3) return false;
  await setMeta(db, 'housekeep_at', nowIso());
  const ago = (days) => new Date(Date.now() - days * 864e5).toISOString();
  const y1 = ago(365).slice(0, 10);
  await db.batch([
    db.prepare('DELETE FROM clicks WHERE at < ?').bind(ago(400)),
    db.prepare('DELETE FROM inquiries WHERE created_at < ?').bind(ago(365)),
    db.prepare('DELETE FROM inquiry_replies WHERE iid NOT IN (SELECT id FROM inquiries)'),
    db.prepare(`UPDATE visits SET note = NULL WHERE note LIKE '예약번호 %' AND decided_at IS NOT NULL AND decided_at < ?`).bind(ago(90)),
    db.prepare('DELETE FROM invite_rsvps WHERE invite_id IN (SELECT id FROM invites WHERE COALESCE(d, substr(created_at, 1, 10)) < ?)').bind(y1),
    db.prepare('DELETE FROM invites WHERE COALESCE(d, substr(created_at, 1, 10)) < ?').bind(y1),
    db.prepare('DELETE FROM notis WHERE created_at < ?').bind(ago(365)),
    db.prepare('DELETE FROM sync_log WHERE at < ?').bind(ago(90)),
    db.prepare(`DELETE FROM space_apps WHERE status = 'draft' AND updated_at < ?`).bind(ago(180)),
    db.prepare(`UPDATE space_apps SET contact = NULL WHERE status IN ('approved', 'rejected') AND decided_at < ?`).bind(ago(180)),
    db.prepare('DELETE FROM host_edits WHERE at < ?').bind(ago(365)),
    db.prepare('DELETE FROM host_marks WHERE at < ?').bind(ago(400)),
    db.prepare(`DELETE FROM host_bills WHERE at < ?`).bind(ago(365 * 5 + 2)),
    db.prepare('DELETE FROM live_scores WHERE d < ?').bind(ago(60).slice(0, 10)),
    // 호스트 예약 장부 — 이용일 1년 지난 예약의 이름·연락처, 1년 넘게 오지 않은 손님, 3년 지난 예약 (hostdesk.js 와 같은 기준)
    db.prepare('UPDATE host_books SET name = NULL, phone = NULL, wiped = 1 WHERE d < ? AND wiped = 0').bind(y1),
    db.prepare(`DELETE FROM host_guests WHERE COALESCE(last_d, substr(at, 1, 10)) < ?`).bind(y1),
    db.prepare('UPDATE host_books SET guest_id = NULL WHERE guest_id IS NOT NULL AND guest_id NOT IN (SELECT id FROM host_guests)'),
    db.prepare('DELETE FROM host_books WHERE d < ?').bind(ago(365 * 3).slice(0, 10)),
    db.prepare(`DELETE FROM occ WHERE src = 'hbook' AND d < ?`).bind(ago(40).slice(0, 10)),
    db.prepare('DELETE FROM pii_log WHERE at < ?').bind(ago(365 * 2 + 1)),
  ]);
  return true;
}

/* ---------------- 알림 ---------------- */
export function notiStmt(db, uid, kind, text, link) {
  return db.prepare('INSERT INTO notis (uid, kind, text, link, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(uid, kind, String(text).slice(0, 200), link || null, nowIso());
}
/** 여러 명에게 같은 알림 — 문장 하나로 넣는다 (D1 요청 수 절약) */
export function notiManyStmt(db, uids, kind, text, link) {
  const at = nowIso();
  const t = String(text).slice(0, 200);
  const vals = [...new Set(uids)].filter((u) => Number.isInteger(u) && u > 0).slice(0, 1000)
    .map((u) => `(${u}, ${lit(kind)}, ${lit(t)}, ${lit(link || null)}, ${lit(at)})`);
  if (!vals.length) return null;
  return db.prepare(`INSERT INTO notis (uid, kind, text, link, created_at) VALUES ${vals.join(', ')}`);
}
export async function notify(db, uid, kind, text, link) {
  if (!uid) return;
  await notiStmt(db, uid, kind, text, link).run();
}

/* ---------------- 배지 ---------------- */
export const BADGES = {
  first_visit: { name: '첫 방문', desc: '방문 인증을 처음 받았어요' },
  regular: { name: '단골', desc: '1년 안에 4번 방문했어요' },
  reviewer: { name: '후기 작가', desc: '이용후기를 남겼어요' },
  meetup_host: { name: '모임장', desc: '모임을 열었어요' },
  crew_host: { name: '파티팀 리더', desc: '파티팀을 모았어요' },
  event_goer: { name: '행사 참여', desc: '쏘플 행사에 참가했어요' },
  inviter: { name: '초대장 호스트', desc: '초대장으로 5명 이상 모았어요' },
  writer: { name: '첫 글', desc: '커뮤니티에 처음 글을 썼어요' },
};
export function badgeStmt(db, uid, badge) {
  return db.prepare('INSERT OR IGNORE INTO badges (uid, badge, created_at) VALUES (?, ?, ?)').bind(uid, badge, nowIso());
}
