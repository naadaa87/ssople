# 쏘플파티룸 고객 홈페이지

전국 쏘플파티룸 지점 정보와 요금을 보여 주고, 예약은 **네이버 예약**으로 연결하는 고객용 홈페이지예요.
커뮤니티, 모임, 파티팀 모집, 행사, 놀이터(파티 도구), 초대장, 쏘플 클럽(멤버십), 제휴·협업, 호스트 센터(공간 등록·위탁운영), 창업안내, 공간 아카데미, 파티 가이드(글 83편), 파티게임 센터, 온라인 파티룸, 브랜드·창업자 이야기까지 한 사이트에 담았어요.

- 예약·결제·취소: 네이버 예약에서 해요. 이 홈페이지는 결제를 받지 않아요.
- 예약 버튼: 패키지별 네이버 예약 상품 → 지점 네이버 예약 페이지 → 네이버 지도 순서로 연결해요. (운영지점리스트 2026.10.11 기준)
- 예약 가능 표시: 네이버 예약과 자동 연동이 없어서, 관리자 화면에서 네이버 예약 엑셀을 올리거나 직접 방막기로 채웠을 때만 보여요.
- 호스트 프로그램: 호스트가 공간을 등록(플러스존·프리미엄존)하거나 위탁운영을 신청하면 관리자가 지점을 만들고 회원에게 호스트 권한을 줘요. 호스트는 `/myspace`에서 지점 정보·사진·소식을 직접 관리해요.
- 운영: `/admin` 관리 화면에서 방막기, 엑셀 올리기, 지점·행사·커뮤니티·회원·호스트·설정 관리를 해요.

## 배포

배포 안내서와 운영 안내서는 전달한 ZIP의 `docs` 폴더에 따로 들어 있어요. 내부 운영 내용이라 저장소(=공개 홈페이지)에는 올리지 않아요. 요약하면:

1. Cloudflare D1 `ssople-web`과 Pages Secret `ADMIN_PASSWORD`는 이미 준비돼 있고, `wrangler.toml`에 Database ID도 들어 있어요
2. GitHub 웹 업로드는 한 번에 100개까지라 네 번에 나눠 올려요: ① `assets`·`magazine`을 뺀 전부(화면·설정 파일·`functions`) ② `magazine` 폴더 ③ `assets` 폴더 안에서 `img`·`media` ④ `assets` 폴더 안에서 `js`·`app.css`·`admin.css`·`app.js`
3. `/api/health`, `/magazine`, `/host`, `/academy`, `/startup`, `/area/sinchon`, `/sitemap.xml`, `/admin`에서 확인
4. 네이버 서치어드바이저·구글 서치 콘솔·다음 검색등록 (`docs/SEO-GUIDE.md`)

## 온라인 파티룸 (/live)

링크 하나로 모여 아바타로 노는 온라인 파티룸이에요. 화면은 이 홈페이지(`/live/...`)에서 열리고, 여러 사람이 실시간으로 함께 노는 부분만 따로 올린 **실시간 서버(Cloudflare Workers `ssople-live`)**가 맡아요.

| 주소 | 화면 |
|---|---|
| `/live` | 소개 화면 (검색 노출용, 공개 파티룸 목록·랭킹·최근 요청) |
| `/live/play` | 로비 — 출석, 미션, 내 캐릭터, 바로가기, 공개 파티룸 목록 |
| `/live/home` · `/live/studio` | 내 집 꾸미기(펫과 함께) · 내 파티룸 꾸미기 |
| `/live/arcade` | 오락실 — 미니게임 8종과 랭킹 |
| `/live/r/방코드` · `/live/tv/방코드` | 파티룸 입장 · TV 화면 |
| `/live/square` · `/live/demo` | 쏘플 스퀘어 · 가상 친구와 체험 방 |
| `/live/requests` | 개선 요청 게시판 (관리자 → 온라인 파티룸에서 답변·상태 변경) |

- 코인·미션·펫·꾸민 집 같은 내 정보는 로그인한 회원이면 이 홈페이지 DB(`live_profiles`)에, 손님이면 그 브라우저에 저장돼요. 규칙은 `live/shared/progress.js` 하나를 화면과 서버가 같이 써요. 코인은 게임 안에서만 쓰는 포인트예요.
- 실시간 서버가 없으면(관리자 설정의 주소가 비어 있으면) 내 집·펫·오락실·체험 방만 열리고, 친구 초대와 공개 파티룸은 닫혀요.

### 실시간 서버 올리기 (처음 한 번)

1. Cloudflare → Workers & Pages → 만들기 → Workers → **Git 저장소 가져오기**에서 이 저장소를 고르고, **루트 디렉터리**를 `live-server` 로 적어요. 이름은 `ssople-live`. 빌드 명령은 비워 두고, 배포 명령은 `npx wrangler deploy` 예요.
2. 배포된 Worker → 설정 → 변수 및 비밀:
   - `ADMIN_PASSWORD` (비밀) — 실시간 서버 관리 화면(`/admin`) 비밀번호
   - `ANTHROPIC_API_KEY` (비밀, 선택) — 넣으면 AI MC가 진행 멘트를 만들어요. 없으면 기본 멘트로 진행해요
   - `HOME_URL` (선택) — 기본값 `https://ssople.com`
   - `ALLOWED_ORIGINS` (선택) — 홈페이지 말고 다른 주소에서도 부를 때만. 기본으로 `ssople.com`, `www.ssople.com`, `ssople.pages.dev`(미리 보기 포함)를 허용해요
3. 홈페이지 관리자 → **온라인 파티룸** → 「실시간 서버 주소」에 `https://ssople-live.계정이름.workers.dev` 를 넣고 저장 → 「서버 연결 확인」.
4. 카카오톡 공유 버튼을 쓰려면 Worker 변수 `KAKAO_JS_KEY` 를 넣고, 카카오 개발자 콘솔의 사이트 도메인에 `https://ssople.com` 을 등록해요.

`live-server` 폴더를 고치면 Worker가, 나머지를 고치면 홈페이지가 다시 올라가요. 테스트는 `live-server` 폴더에서 `npm test`(규칙)와 `npm run test:server`(실시간 서버)예요.

## 도메인 (ssople.com)

대표 주소는 `ssople.com` 이에요. 도메인 연결(호스팅케이알·Cloudflare DNS, Pages 사용자 지정 도메인)만 하면 저장소에서 따로 바꿀 건 없어요.

- `ssople.com` 으로 첫 요청이 들어오면 서버가 "도메인 연결됨"을 기록하고, 그때부터 `ssople.pages.dev`·`www.ssople.com`·`http://` 접속을 `https://ssople.com` 으로 301 이동해요. (`functions/_lib/seo.js`)
- 정식 주소(canonical)·공유 주소·사이트맵·RSS·robots.txt 도 ssople.com 기준으로 바뀌어요. 연결 전에는 접속한 주소(ssople.pages.dev) 그대로예요.
- 아임웹 시절 옛 주소는 새 화면으로 301 이동해요. 서버 기능을 거치는 주소는 `functions/_lib/legacy.js`, 그 밖의 주소(/140·/corp·/ansan·/94·/126·/99·/video)는 `_redirects` 에 있어요. `_routes.json` 은 Cloudflare 한도(규칙 100개)에 가까워서 새 옛 주소는 `_redirects` 에 한 줄씩 더해요.
- **www.ssople.com 도 Pages 사용자 지정 도메인으로 따로 등록해야 해요.** Cloudflare → Workers & Pages → `ssople` → 사용자 설정 도메인 → `www.ssople.com` 추가(기존 www DNS 레코드는 교체). 등록하지 않으면 www 요청이 이 홈페이지까지 오지 못해 오류가 나고, 아래 301 이동도 작동하지 않아요.
- 되돌리기: 관리자 → 설정 → 검색 등록 → 대표 주소에 `ssople.pages.dev` 를 적고 저장.
- 상태 확인: `/api/health` 의 `domain.since` (연결된 시각)

## 검색 노출 (2026.10.26 보강)

- **서버가 미리 채우는 목록**: 첫 화면(인기 지점·권역·동네), 지점 찾기(전체 지점 카드), 지역별 지점(권역·동네 링크와 지점), 지점 상세(예약 링크·요금표·찾아오는 길·근처 지점), 지역 화면(다른 지역 칩). 검색 로봇이 스크립트를 돌리지 않아도 지점 이름·주소·요금·링크를 읽어요. (`functions/_lib/ssr-lists.js`) 손님 화면은 화면 스크립트가 같은 자리를 다시 그려요.
- **정식 주소**: 지역은 `/area/seoul`·`/area/gundae` 처럼 영문 주소 하나로. 한글·대문자·끝 슬래시 주소는 301 이동. 지점은 `/room/S-0001` 로 (소문자는 301). 지역·동네 주소표는 `functions/_lib/slugs.js`.
- **사진 수집 허용**: robots.txt 에 `Allow: /api/img/` — 지점 사진이 이미지 검색·썸네일에 쓰이게.
- **브랜드 기본 사실**: 2015년 소셜팩토리에서 시작, 전국 120여 개 파티룸, 국내 No.1 파티룸 브랜드, 340여 개 공간. 구조화 데이터(`functions/_lib/seo.js` BRAND_FACTS·orgJsonLd)와 홈·브랜드 이야기·창업자 이야기·파티 가이드 글이 같은 내용을 말해요.
- **회사 설명**: 관리자 → 설정 → 사업자 정보의 「회사 설명」(`biz.role`, `biz2.role`)이 바닥글·회사 정보에 상호 옆 한 줄로 붙어요.
- **구글 애널리틱스(선택)**: 관리자 → 설정 → 검색 등록 → 「GA4 측정 ID」에 G-로 시작하는 값을 넣으면 모든 화면에 GA4가 들어가고, 네이버 예약·네이버 지도·카카오톡·전화 버튼 클릭이 `click_naver_booking`·`click_naver_map`·`click_kakao`·`click_call` 이벤트로 쌓여요. 개인정보처리방침 쿠키 안내도 자동으로 GA 사용 문구로 바뀌어요. 비워 두면 GA는 들어가지 않아요. (홈페이지 자체의 예약 버튼 클릭 기록 `/api/click` 은 GA와 상관없이 계속 남아요.)

## 쏘플파티몰 (/mall · 2026.12.03 확장 · 12.15 검색 노출 보강)

쏘플이 고른 파티 준비물을 쿠팡 파트너스 링크로 모아 보여 줘요. 주문·결제·배송은 쿠팡에서 하고, 쏘플 화면에는 가격을 적지 않아요. 쿠팡 파트너스 링크가 있는 자리에는 대가성 문구를 함께 보여 줘요.

- **첫 화면 `/mall`**: 이번 달 준비물(달마다 묶음이 바뀜), 장소·모임 카드, 분류별 전체 상품, 상품 찾기, 쿠팡 검색 위젯·다이나믹 배너, 자주 묻는 질문.
- **준비물 화면 `/mall/<주소>`**: 장소·모임 19가지(`/mall/partyroom`·`/mall/home-party`·`/mall/christmas-year-end`·`/mall/housewarming` …)와 분류 15가지(`/mall/board-games`·`/mall/party-tableware` …)마다 주소가 따로 있어요. 화면마다 제목·설명·한눈에 보기·준비 요령·자주 묻는 질문·구조화 데이터(CollectionPage·ItemList·FAQPage)가 달라요. 예전 주소 `/mall?set=camp` 는 `/mall/camping` 으로 301 이동해요. 상품이 4개보다 적은 묶음·분류는 화면이 열리지 않아요.
- **파티용품 먼저 (2026.12.17)**: 분류 순서(`MALL_CATS`)를 파티 데코 → 생일·기념일 → 시즌·행사 → 보드게임 → 음향·놀이 → 포토 → 식기 → 답례·선물 → 음료 → 음식 → 조리 → 캠핑 → 날씨 → 반려견 → 뒷정리로 바꿨어요. 모임 카드는 「어떤 파티예요?」가 먼저, 추천 줄(`pickItems`)도 파티 소품 분류부터 돌아가며 뽑아요. 첫 화면 이번 달 준비물 아래에 「파티 필수템, 쏘플 추천」 줄(파티 소품 분류의 쏘플 추천)이 있어요. 쏘플 추천은 59가지(파티 소품 위주)로 다시 골랐어요(시드 판 2026-12-17a).
- **쿠팡 링크 (2026.12.17 확인)**: 모든 상품 링크는 쿠팡 파트너스 단축 주소(`https://link.coupang.com/a/…`)이고 `target="_blank" rel="sponsored nofollow noopener" referrerpolicy="unsafe-url"`을 붙여요. `noreferrer`는 넣지 않아요(쿠팡이 들어온 사이트를 확인해요). PC는 쿠팡 웹으로, 휴대폰은 쿠팡의 「이동중」 화면을 거쳐 앱(없으면 모바일 웹)으로 가요. 어느 쪽이든 주소에 파트너스 ID(lptag)가 그대로 들어가요.
- **인원별 수량 · 준비 순서 (2026.12.15)**: 장소·모임 화면 17곳에 「인원별로 얼마나 준비할까요?」 표(4·8·12·20명 + 인원 직접 입력)와 「준비 순서」 네 단계가 들어가요. 기준은 `functions/_lib/mall-plan.js` 한 곳에만 적어요(`ROWS` 1인당 양, `SET_QTY` 모임별 줄, `PLACE` 준비 순서). 서버가 2~40명 수량을 미리 계산해 내려 주고, 손님 화면(`assets/js/mall.js`)은 칸만 골라 보여 줘요.
- **수량 계산기 `/mall/calculator`**: 모임과 인원을 고르면 수량이 나오는 화면. 쿠팡 링크가 없어서 대가성 문구도 없어요.
- **쏘플 추천 `/mall/best`**: 「쏘플 추천」 표시가 붙은 상품만 모은 화면.
- **마크다운 `/mall/<주소>.md`**: 준비물 화면·계산기·첫 화면(`/mall/index.md`)을 마크다운으로 내보내요(AI 검색·에이전트용). `noindex` + canonical 머리말이 붙고, 쿠팡 링크 대신 쏘플 화면 주소를 적어요.
- **링크 미리보기 카드**: `/assets/img/og/mall/<주소>.jpg` (36장). 준비물 화면을 새로 만들면 카드를 만들고 `functions/_lib/og.js` 의 `OG_MALL` 에 주소를 더해요.
- **검색엔진 알림**: 준비물 화면 구성이 크게 바뀌면 `mall-pages.js` 의 `MALL_PAGES_VER` 를 올려요. 다음 배포 때 쏘플파티몰 주소 전체를 IndexNow 로 다시 알려요.
- **다음(카카오) 웹마스터도구**: 관리자 › 설정 › 검색 등록에 PIN 을 적으면 `robots.txt` 끝에 `#DaumWebMasterTool:…` 줄이 들어가요.
- **추천 줄**: 첫 화면, 파티 가이드 글, 지점 화면, 목적별 화면, 테마 화면, 준비물 체크리스트 아래에 그 화면에 맞는 상품 몇 가지를 붙여요. 어떤 글에 어떤 준비물을 붙일지는 `functions/_lib/mall-guides.js` 의 `MAG_RULES`·`PURPOSE_MALL`·`THEME_MALL` 에 있어요.
- **파일**: 상품·쿠팡 링크 `functions/_lib/mall-seed.js`(상품 `MALL_SEED`, 쿠팡 검색 링크 `MALL_LINKS`, 검색 위젯·배너 `MALL_WIDGETS`), 분류·묶음·카드 `functions/_lib/mall.js`, 화면에 쓰는 글 `functions/_lib/mall-guides.js`, 준비물 화면·추천 줄 `functions/_lib/mall-pages.js`, 화면 틀 `mall.html`·`mall/view.html`.
- **상품 관리**: 관리자 → 쏘플파티몰에서 추가·수정·숨기기. 상품에 「장소·모임」을 체크하면 그 준비물 화면에 들어가요. `MALL_SEED_VERSION` 이 바뀌면 새 상품은 더하고, 관리자가 고치지 않은 상품만 새 내용을 따라가요.
- **누른 수**: 어느 화면에서든 「쿠팡에서 보기」를 누르면 상품별 누른 수가 쌓이고(관리자 화면), GA4를 켰다면 `click_mall` 이벤트의 `placement` 로 어느 자리에서 눌렸는지 볼 수 있어요.
- **쿠팡 파트너스 요청 속도**: 링크를 만들 때는 분당 35회 이하(기준 50회의 70%)로만 요청해요.

## 폴더 구성

| 경로 | 내용 |
|---|---|
| `*.html` | 화면 (홈, 지점 찾기, 지점 상세, 지역별, 호스트 센터, 창업안내, 공간 아카데미, 행사, 모임, 파티팀, 커뮤니티, 놀이터, 초대장, 쏘플 클럽, 마이, 내 공간 관리, 관리자, 약관 등) |
| `magazine/` | 파티 가이드 글 83편 (정적 HTML, 글마다 Article·Breadcrumb·FAQ 구조화 데이터) · 목록은 `magazine.html` |
| `live.html` · `live/` | 온라인 파티룸 소개 화면 · 앱 화면(`live/app.html`, `js`, `css`)과 화면·서버가 같이 쓰는 규칙(`live/shared`) |
| `live-server/` | 온라인 파티룸 실시간 서버 (Cloudflare Workers + Durable Objects, 별도 배포) |
| `assets/` | 공통 스타일·스크립트, 화면별 스크립트(`js/`), 로고·아이콘·사진(`img/`), 영상(`media/`) |
| `functions/` | 서버 기능 (Cloudflare Pages Functions) — API, 지점·지역 화면 서버 렌더링, 공유 미리보기, 사이트맵, RSS, 검색 노출 설정(`_lib/seo.js`), 대표 주소 이동(`_middleware.js`) |
| `functions/_lib/seed-spaces.js` | 지점 공개 정보·소개 글과 네이버 예약 링크 (내부 정보 제외) |
| `functions/_lib/area-guides.js` | 지역·동네 화면 안내 글·FAQ (서버 렌더링) |
| `functions/_lib/magazine-index.js` | 파티 가이드 글 목록 (사이트맵·RSS·지역·지점 화면 연결용) |
| `functions/_lib/live.js` | 온라인 파티룸 API — 내 정보, 미니게임 랭킹, 개선 요청 게시판, 관리자 |
| `wrangler.toml` | DB·사진 저장소 연결 설정 |
| `_routes.json` | 서버 기능을 거치는 주소 목록 |
| `_redirects` | 설정 파일(README, wrangler.toml 등)이 홈페이지 주소로 열리지 않게 막기, 예전 주소 옮기기 |

## 연결

| 이름 | 종류 | 용도 |
|---|---|---|
| `DB` | D1 `ssople-web` | 회원, 커뮤니티, 모임, 행사, 방막기, 설정, 온라인 파티룸 내 정보·랭킹·개선 요청 (처음 접속할 때 자동 설치) |
| `PHOTOS` | R2 `ssople-photos` | 사진 |
| `ADMIN_PASSWORD` | Secret | 관리자 로그인 |
| `HOSTDB` | D1 (지금은 끔) | 나중에 예전 호스트 센터 DB를 다시 쓸 때 예약 읽기 전용 |
| `SYNC_TOKEN` | Secret (나중에) | 호스트 예약 자동 업데이트·외부 예약 수신 |

버전 2026.12.03 (v7.6 — 쏘플파티몰 확장: 상품 339가지, 준비물 화면 34개, 추천 줄, 쿠팡 검색 링크·위젯·배너) · 이전 2026.10.26 (v7.1 — 검색 노출 보강: 서버 렌더링 목록·정식 지역 주소·사진 수집 허용·옛 주소 이동·브랜드 사실 정리·회사 설명·GA4 선택 설정) · 이전 2026.10.25 (v7 — 온라인 파티룸 /live: 로비·출석·미션·업적, 내 집 꾸미기·집들이, 펫, 미니게임 8종·랭킹, 공개 파티룸 목록, 개선 요청 게시판, 파티 가이드 6편 추가)
