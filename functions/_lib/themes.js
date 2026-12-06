// 테마별 파티룸 — /theme/karaoke 같은 주소로 "노래방 파티룸", "바베큐 파티룸"처럼 조건으로 모아 보는 화면
// 지점 데이터로 목록·숫자·자주 묻는 질문을 만들고, 고르는 요령 글은 여기 적어 둔 문장을 써요.
// 지점 조건(HAS)은 answers.js 와 같이 써서 지역 화면·지점 화면과 숫자가 어긋나지 않게 해요.
import { HAS, nm, won, josa, stats, summaryHtml, faqHtml } from './answers.js';
import { minPrice, featList, faqJsonLd, breadcrumbJsonLd, magCards, regionPath, areaThumb } from './seo.js';
import { groupByRegion } from './ssr-lists.js';
import { ogImg } from './og.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const zonesOf = (s) => ((s.feat || {}).zones || []).join(' · ');

/** 테마 목록 — slug(주소), label(검색어 모양 이름), chip(짧은 이름), lead(첫 문장), intro(고르는 요령), tips, faq(일반 안내), articles(파티 가이드 글) */
export const THEMES = [
  {
    slug: 'karaoke', has: 'karaoke', label: '노래방 파티룸', chip: '노래방',
    kw: ['노래방 파티룸', '노래방 있는 파티룸', '노래방 파티룸 추천', '생일파티 노래방 파티룸', '노래방 파티룸 대여'],
    lead: '노래방이 있는 쏘플파티룸만 모았어요. 생일파티, 송년회, 동창회처럼 다 같이 노래하는 모임에 잘 맞아요.',
    intro: ['파티룸 노래방은 크게 두 가지예요. TJ·금영 같은 노래방 기계는 반주와 점수가 노래방과 거의 같아서 익숙하게 쓸 수 있고, 유튜브 노래방은 TV에 노래방 영상을 띄워 부르는 방식이라 원하는 곡을 찾기 쉬워요. 블루투스 마이크나 스피커를 두는 지점도 있어요. 지점마다 어떤 방식인지 아래 목록에 적어 뒀어요.',
      '노래를 오래 부를 생각이라면 소음 안내를 먼저 보세요. 지하에 있거나 방음 시설이 있는 곳은 소리 걱정이 적고, 밤 시간에는 소음에 신경 써 달라고 안내하는 지점도 있어요. 지점별 안내는 지점 화면 「이용 전에 확인해 주세요」에 있어요.'],
    tips: ['생일 축하 노래는 곡 번호를 미리 찾아 두면 케이크가 들어올 때 바로 틀 수 있어요.', '인원이 많으면 순서표를 만들거나 팀 대결로 돌려 보세요. 마이크가 한쪽에 몰리지 않아요.', '노래 사이사이 쉬어 갈 놀이는 「파티게임」 메뉴에서 TV에 바로 띄울 수 있어요.'],
    faq: [['노래방 기계와 유튜브 노래방은 뭐가 달라요?', 'TJ·금영 같은 노래방 기계는 노래방처럼 번호로 곡을 찾고 점수가 나와요. 유튜브 노래방은 TV에 노래방 영상을 틀어 부르는 방식이라 곡을 검색해서 고르기 쉬워요. 어느 쪽이 있는지는 아래 목록과 지점 화면 「편의시설」에서 볼 수 있어요.']],
    articles: ['karaoke-party-tips', 'birthday-party-guide', 'noise-manners-guide'],
    note: (s) => String(s.feat?.karaoke?.note || '노래방'),
  },
  {
    slug: 'bbq', has: 'bbq', label: '바베큐 파티룸', chip: '바베큐',
    kw: ['바베큐 파티룸', '바비큐 파티룸', '바베큐 되는 파티룸', '테라스 바베큐 파티룸', '실내 바베큐 파티룸'],
    lead: '바베큐를 할 수 있는 쏘플파티룸이에요. 테라스에서 숯불에 굽는 곳도 있고, 실내 전기그릴이라 날씨와 상관없는 곳도 있어요.',
    intro: ['숯 바베큐는 테라스나 루프탑 같은 바깥 공간에서 해요. 불 맛은 좋지만 비가 많이 오면 이용이 어려운 지점이 있어요. 실내 전기그릴은 연기와 날씨 걱정이 적어서 겨울이나 장마철에도 계획을 세우기 편해요.',
      '바베큐는 지점마다 요금과 당일 추가 가능 여부가 달라요. 아래 목록에 지점별 안내를 그대로 옮겨 뒀어요. 바베큐 요금에 무엇이 들어 있는지(숯, 그릴, 집게 같은 도구)도 지점마다 다르니 지점 화면이나 문의로 확인하고 장을 보세요.'],
    tips: ['숯 바베큐는 해 지기 전에 불을 붙여 두면 굽는 사람이 덜 힘들어요.', '비 예보가 있으면 비가 와도 되는 곳이나 실내 전기그릴 지점을 고르세요.', '집게, 가위, 호일처럼 자주 빠뜨리는 준비물은 쏘플파티몰에서 한 번에 챙길 수 있어요.'],
    faq: [['숯 바베큐와 전기그릴은 뭐가 달라요?', '숯 바베큐는 테라스·루프탑 같은 바깥에서 숯불로 굽고, 전기그릴은 실내에서 전기로 굽는 방식이에요. 불 맛은 숯이 좋고, 날씨와 연기 걱정은 전기그릴이 적어요.']],
    articles: ['rooftop-terrace-partyrooms', 'party-food-guide', 'year-end-party-guide'],
    note: (s) => String(s.feat?.bbq?.note || '바베큐'),
  },
  {
    slug: 'pet', has: 'pet', label: '애견동반 파티룸', chip: '애견동반',
    kw: ['애견동반 파티룸', '반려견 동반 파티룸', '강아지 생일파티 장소', '애견 파티룸', '반려동물 동반 공간대여'],
    lead: '반려견과 함께 들어갈 수 있는 쏘플파티룸이에요. 강아지 생일파티, 견주 모임, 반려견과 함께하는 가족 모임에 맞아요.',
    intro: ['애견 동반 지점은 대부분 애견 보증금이 따로 있어요. 금액은 지점마다 달라서 아래 목록에 함께 적어 뒀어요. 보증금을 돌려받는 기준과 지켜야 할 점은 지점 화면 「이용 전에 확인해 주세요」에서 확인해 주세요.',
      '바닥이 넓거나 테라스가 있는 곳은 강아지가 돌아다니기 편하고, 사람이 많은 모임이면 켄넬이나 울타리를 챙겨 가면 서로 편해요. 처음 가는 공간이라면 사전 답사로 바닥과 계단을 미리 봐 두는 것도 좋아요.'],
    tips: ['배변 패드, 물그릇, 털 정리용 테이프 클리너를 챙기세요.', '여러 집 반려견이 함께 오는 모임이면 미리 서로 성향을 물어보세요.', '강아지 케이크는 사람 케이크와 따로 냉장고에 넣어 두세요.'],
    faq: [['반려견은 몇 마리까지 갈 수 있나요?', '지점마다 달라요. 지점 화면 「문의하기」로 마릿수와 크기를 먼저 알려 주시면 확인해 드려요.']],
    articles: ['pet-friendly-partyroom', 'kids-family-party', 'party-checklist'],
    note: (s) => String(s.feat?.pet?.note || '반려견 동반'),
  },
  {
    slug: 'console', has: 'console', label: '게임기 파티룸', chip: '게임기',
    kw: ['게임기 파티룸', '게임 파티룸', '닌텐도 파티룸', '플스 파티룸', '게임 파티룸 대여'],
    lead: 'TV 게임기가 있는 쏘플파티룸이에요. 친구들과 대전 게임, 파티 게임을 큰 화면으로 즐기기 좋아요.',
    intro: ['게임기 파티룸은 친구 몇 명이 모여 밤새 노는 모임에 많이 써요. 대부분 노래방과 보드게임도 함께 있어서 게임이 지루해지면 바로 다른 놀이로 넘어갈 수 있어요.',
      '어떤 게임 타이틀이 있는지, 컨트롤러가 몇 개인지는 지점마다 달라요. 꼭 하고 싶은 게임이 있다면 예약 전에 지점 화면 「지점에 물어보기」로 남겨 주세요.'],
    tips: ['팀을 나눠 토너먼트로 돌리면 기다리는 사람도 같이 응원하게 돼요.', '쏘플 파티게임을 TV에 띄우면 퀴즈나 라이어 게임을 다 같이 할 수 있어요.'],
    faq: [['어떤 게임기가 있나요?', '지점마다 달라요. 지점 화면 「편의시설」과 「공간 상세」에서 확인하고, 꼭 필요한 타이틀은 「지점에 물어보기」로 남겨 주세요.']],
    articles: ['tv-party-games', 'game-party-guide', 'party-games-50'],
    note: (s) => featList(s).filter((f) => ['게임기', '노래방', '빔프로젝터', '보드게임'].includes(f)).join(' · '),
  },
  {
    slug: 'boardgame', has: 'boardgame', label: '보드게임 파티룸', chip: '보드게임',
    kw: ['보드게임 파티룸', '보드게임 있는 파티룸', '보드게임 모임 장소', '보드게임 카페 대관', '보드게임 파티'],
    lead: '보드게임이 있는 쏘플파티룸이에요. 지점마다 갖춘 게임 수와 이름을 같이 보여 드려요.',
    intro: ['보드게임은 인원에 맞는 게 따로 있어요. 몇 명이 모일 때는 할리갈리·도블 같은 순발력 게임이, 여럿이 모일 때는 달무티·뱅처럼 역할이 나뉘는 게임이 잘 돌아가요. 아래 목록에서 지점별 게임 수를 비교해 보세요.',
      '지점마다 있는 게임 이름은 지점 화면 「편의시설」에 적혀 있어요. 인원별 추천 게임은 파티 가이드 「인원별 보드게임」 글에 모아 뒀어요.'],
    tips: ['처음 보는 사람이 많으면 규칙이 짧은 게임부터 시작하세요.', '점수 내기를 할 거라면 작은 상품을 하나 준비하면 분위기가 살아요.'],
    faq: [['인원이 많으면 어떤 보드게임이 좋아요?', '여섯 명이 넘으면 팀을 나눠 하는 게임이나 역할이 나뉘는 게임이 잘 맞아요. 인원별 추천은 파티 가이드 「인원별 보드게임」에 정리해 뒀어요.']],
    articles: ['board-games-by-headcount', 'party-games-50', 'icebreaking-games'],
    note: (s) => { const g = (s.feat || {}).games || []; return `보드게임 ${g.length}종${g.length ? ' · ' + g.slice(0, 4).join(', ') : ''}`; },
  },
  {
    slug: 'projector', has: 'projector', label: '빔프로젝터 파티룸', chip: '빔프로젝터',
    kw: ['빔프로젝터 파티룸', '빔 있는 파티룸', '영화 보는 파티룸', '워크숍 장소 빔프로젝터', '경기 응원 파티룸'],
    lead: '빔프로젝터가 있는 쏘플파티룸이에요. 영화 보는 모임, 경기 응원, 발표가 있는 워크숍에 잘 맞아요.',
    intro: ['빔프로젝터가 있으면 큰 화면으로 영화를 보거나 스포츠 경기를 함께 응원할 수 있고, 생일파티에서는 추억 사진 슬라이드를 띄우기 좋아요. 회사 워크숍이나 스터디처럼 발표가 있는 모임에도 써요.',
      '노트북 연결 방식(유선·무선)은 지점마다 달라요. 발표 자료나 영상을 띄울 계획이면 HDMI 젠더를 챙기고, 미리 지점에 물어보면 당일에 헤매지 않아요.'],
    tips: ['영화 모임이면 시작 전에 소리와 자막을 한 번 틀어 보세요.', '발표가 있으면 파일을 노트북과 USB 두 군데에 담아 가세요.'],
    faq: [['노트북을 연결할 수 있나요?', '연결 방식은 지점마다 달라요. 발표나 영상 상영이 있다면 「지점에 물어보기」로 미리 확인하고, HDMI 젠더를 챙겨 가면 편해요.']],
    articles: ['movie-night-partyroom', 'workshop-venue-guide', 'study-club-partyroom'],
    note: (s) => featList(s).filter((f) => ['빔프로젝터', 'TV', '노래방', '게임기'].includes(f)).join(' · '),
  },
  {
    slug: 'large', has: 'large', label: '단체 파티룸', chip: '20명 이상', h1: '20명 넘는 단체 파티룸',
    kw: ['단체 파티룸', '대형 파티룸', '20명 파티룸', '30명 파티룸', '단체 모임 장소', '송년회 장소 대관'],
    lead: '최대 인원이 20명 넘는 쏘플파티룸이에요. 송년회, 동창회, 동호회, 회사 행사처럼 사람이 많은 모임에 맞아요.',
    intro: ['단체 모임은 최대 인원과 함께 기준 인원과 인원 추가 요금을 꼭 같이 보세요. 요금표는 기준 인원 금액이고, 그보다 많이 오면 한 사람마다 추가 요금이 붙어요. 총 인원으로 미리 계산해 두면 회비 걷기가 쉬워요.',
      '서른 명 가까이 모이면 앉을 자리, 화장실, 음식 놓을 테이블이 충분한지도 중요해요. 지점 사진과 「공간 상세」에서 테이블 배치를 보고, 필요하면 사전 답사를 잡아 보세요. 더 큰 회사 행사는 「기업·단체 행사」 메뉴에서 따로 상담해요.'],
    tips: ['총 인원과 인원 추가 요금을 더해 1인당 회비를 정하세요. 「준비물 · N빵」에서 바로 계산할 수 있어요.', '사회자와 진행 순서를 정해 두면 인원이 많아도 흐름이 끊기지 않아요.'],
    faq: [],
    articles: ['large-group-partyrooms', 'year-end-party-guide', 'reunion-party-guide'],
    note: (s) => `기준 ${s.base || '-'}명 · 최대 ${s.max || '-'}명${(s.info || {}).size ? ' · ' + s.info.size : ''}`,
  },
  {
    slug: 'small', has: 'small', label: '소규모 파티룸', chip: '10명 이하', h1: '10명 이하 소규모 파티룸',
    kw: ['소규모 파티룸', '작은 파티룸', '4인 파티룸', '커플 파티룸', '소규모 생일파티 장소'],
    lead: '최대 10명까지 받는 아담한 쏘플파티룸이에요. 4~8명 생일파티, 커플 기념일, 소규모 친구 모임에 알맞아요.',
    intro: ['작은 모임은 큰 방보다 아담한 방이 더 아늑하고 요금 부담도 적어요. 기준 인원이 4명인 곳이 많아서 네 명이 모이면 인원 추가 요금 없이 쓸 수 있어요.',
      '둘이서 쓰는 기념일이나 프러포즈라면 사진이 잘 나오는 벽과 조명이 있는지 지점 사진을 먼저 보세요. 꾸미기 소품은 쏘플파티몰에서 챙길 수 있어요.'],
    tips: ['인원이 적을수록 낮 패키지가 요금 부담이 적어요.', '케이크와 꽃은 입실 시간에 맞춰 받으면 동선이 편해요.'],
    faq: [],
    articles: ['couple-anniversary-partyroom', 'birthday-party-guide', 'introvert-party-tips'],
    note: (s) => `기준 ${s.base || '-'}명 · 최대 ${s.max || '-'}명${(s.info || {}).size ? ' · ' + s.info.size : ''}`,
  },
  {
    slug: 'terrace', has: 'terrace', label: '테라스·루프탑 파티룸', chip: '테라스·루프탑',
    kw: ['테라스 파티룸', '루프탑 파티룸', '야외 파티룸', '루프탑 대여', '테라스 있는 파티룸'],
    lead: '테라스, 루프탑, 베란다처럼 바깥 공간이 있는 쏘플파티룸이에요. 바람 쐬며 사진 찍고, 바베큐까지 할 수 있는 곳도 있어요.',
    intro: ['바깥 공간이 있으면 실내에서만 놀 때보다 모임이 덜 답답하고, 해 질 녘 사진이 잘 나와요. 혜화 낙산파라도르처럼 루프탑 전망대에서 서울 야경이 보이는 지점도 있어요.',
      '바깥 공간은 계절과 날씨를 타요. 밤에는 바깥과 실내 모두 소음에 신경 써 달라고 안내하는 지점이 있으니, 지점 화면 「이용 전에 확인해 주세요」를 먼저 보세요.'],
    tips: ['사진은 해 지기 30분 전쯤이 가장 예뻐요.', '쌀쌀한 계절에는 담요나 겉옷을 하나씩 챙기세요.'],
    faq: [],
    articles: ['rooftop-terrace-partyrooms', 'bridal-shower-guide', 'filming-rental-guide'],
    note: (s) => [zonesOf(s), s.feat?.bbq?.on ? '바베큐' : ''].filter(Boolean).join(' · '),
  },
  {
    slug: 'parking', has: 'parking', label: '주차 되는 파티룸', chip: '주차 가능',
    kw: ['주차 되는 파티룸', '주차 가능 파티룸', '무료주차 파티룸', '주차장 있는 파티룸', '차로 가기 좋은 파티룸'],
    lead: '건물이나 전용 자리에 차를 댈 수 있는 쏘플파티룸이에요. 짐이 많은 생일파티, 아이와 함께 오는 가족 모임, 차로 오는 모임에 편해요.',
    intro: ['파티룸 주차는 지점마다 조건이 많이 달라요. 무료 대수가 정해진 곳, 몇 시간까지만 무료인 곳, 차량번호를 미리 알려 줘야 하는 곳이 있어요. 아래 목록에 지점별 주차 안내를 그대로 옮겨 뒀어요.',
      '무료 자리는 먼저 온 차량부터 쓰는 곳이 있으니, 차가 여러 대라면 근처 공영주차장도 같이 알아 두세요. 건물 주차가 안 되는 지점도 지점 화면 「찾아오는 길」에 가까운 주차장을 적어 뒀어요.'],
    tips: ['차량번호 등록이 필요한 곳은 예약 뒤 바로 지점에 보내 두세요.', '짐이 많으면 한 사람이 먼저 내려 짐을 올리고 주차하는 순서가 편해요.'],
    faq: [],
    articles: ['partyroom-with-parking', 'kids-family-party', 'gyeonggi-partyroom-guide'],
    note: (s) => String((s.info || {}).parking || ''),
  },
  {
    slug: 'sameday', has: 'sameday', label: '당일예약 파티룸', chip: '당일 예약',
    kw: ['당일예약 파티룸', '당일 파티룸', '오늘 파티룸 예약', '급하게 파티룸', '번개 모임 장소'],
    lead: '오늘 바로 예약할 수 있는 쏘플파티룸이에요. 갑자기 잡힌 모임, 퇴근길 번개, 깜짝 생일파티에 맞아요.',
    intro: ['당일 예약이 되는 지점은 네이버 예약에서 오늘 날짜의 빈 시간을 보고 바로 예약할 수 있어요. 앞 팀 퇴실과 청소 시간이 있으니, 오늘 밤에 쓸 거라면 낮에 미리 잡아 두는 게 마음 편해요.',
      '먼저 문의하면 당일 예약을 받아 주는 지점도 있어요. 목록에 없는 지점이라도 지점 화면 「문의하기」로 물어보면 가능한지 알려 드려요.'],
    tips: ['급할수록 인원과 시간부터 정하고 지점을 고르세요.', '케이크나 음식은 배달 앱으로 입실 시간에 맞춰 시키면 편해요.'],
    faq: [['당일 예약은 몇 시까지 할 수 있나요?', '지점과 패키지마다 달라요. 네이버 예약 화면에 오늘 날짜의 시간이 열려 있으면 그 시간은 예약할 수 있어요.']],
    articles: ['how-to-book', 'before-booking-checklist', 'surprise-party-howto'],
    note: (s) => [String((s.info || {}).sameday || ''), (s.pkgs || []).map((p) => p.label).join('·')].filter(Boolean).join(' · '),
  },
  {
    slug: 'duplex', has: 'duplex', label: '복층 파티룸', chip: '복층',
    kw: ['복층 파티룸', '복층 공간대여', '복층 파티룸 추천', '복층 숙소 대신 파티룸'],
    lead: '위아래 층이 나뉜 복층 구조의 쏘플파티룸이에요. 노는 공간과 쉬는 공간이 자연스럽게 나뉘어요.',
    intro: ['복층 파티룸은 한쪽에서 게임이나 노래를 하고 다른 층에서는 쉬거나 이야기를 나눌 수 있어서, 밤새 노는 모임에 잘 맞아요. 위층에서 내려다보는 구도로 사진을 찍을 수도 있어요.',
      '계단이 있으니 아이와 함께 오거나 모임이 길어질 때는 오르내릴 때 조심해 주세요. 위층 높이와 계단 모양은 지점 사진으로 미리 확인하세요.'],
    tips: ['위층은 짐과 겉옷을 두는 자리로 정해 두면 아래층이 넓어져요.'],
    faq: [],
    articles: ['game-party-guide', 'birthday-party-guide', 'party-games-50'],
    note: (s) => featList(s).slice(0, 4).join(' · '),
  },
];
export const themeOf = (slug) => THEMES.find((t) => t.slug === String(slug || '').toLowerCase());
export const themePath = (t) => `/theme/${t.slug}`;
export const themeList = (t, spaces) => spaces.filter(HAS[t.has]);
/** 이 지점이 들어가는 테마 */
export const themesFor = (s) => THEMES.filter((t) => HAS[t.has](s));
const h1Of = (t) => t.h1 || t.label;

/** 지역별 몇 곳 — "서울 13곳(건대·구로·…), 경기 12곳" */
function spread(list, { withAreas = true } = {}) {
  return groupByRegion(list).map(([r, areas]) => {
    const n = [...areas.values()].reduce((a, l) => a + l.length, 0);
    const names = [...areas.keys()].filter((a) => a !== r);
    return `${r} ${n}곳${withAreas && names.length ? `(${names.join('·')})` : ''}`;
  });
}

/** 테마 자주 묻는 질문 — 지점 데이터로 만든 답 + 일반 안내 */
export function themeFaq(t, list) {
  const st = stats(list);
  const L = t.label;
  const out = [];
  out.push([`${L}${josa(L, '은', '는')} 어디에 있나요?`, `쏘플파티룸 중 ${L}${josa(L, '은', '는')} ${st.n}곳이에요. ${spread(list).join(', ')}에 있어요.`]);
  if (st.from) out.push([`${L} 요금은 얼마부터예요?`, `기준 인원 요금으로 ${won(st.from)}부터예요(${nm(st.cheapest)}). 패키지와 요일마다 금액이 달라서, 지점 화면의 요금표에서 정확한 금액을 확인해 주세요.`]);
  if (st.maxMax) out.push([`${L}${josa(L, '은', '는')} 몇 명까지 모일 수 있나요?`, `지점마다 달라요. 최대 인원이 가장 많은 곳은 ${nm(st.big)}(최대 ${st.big.max}명)이고, 가장 아담한 곳은 최대 ${st.maxMin}명이에요.`]);
  if (t.slug === 'karaoke') {
    const mach = list.filter((s) => /TJ|금영/i.test(String(s.feat.karaoke.note || '')));
    const yt = list.filter((s) => /유튜브|앱|블루투스/.test(String(s.feat.karaoke.note || '')));
    if (mach.length) out.push(['TJ·금영 노래방 기계가 있는 곳은요?', `${mach.map(nm).join(', ')}에 TJ나 금영 노래방 기계가 있어요.${yt.length ? ` ${yt.map(nm).join(', ')}${josa(nm(yt[yt.length - 1]), '은', '는')} 유튜브 노래방이나 블루투스 마이크로 불러요.` : ''}`]);
    const quiet = list.filter((s) => /방음|지하라|단독/.test(String((s.info || {}).noise || '')));
    if (quiet.length) out.push(['소리 걱정이 적은 노래방 파티룸은요?', `${quiet.map(nm).join(', ')}${josa(nm(quiet[quiet.length - 1]), '은', '는')} 방음 시설이 있거나 지하·단독 층이라 소음 걱정이 적다고 안내하고 있어요.`]);
  }
  if (t.slug === 'bbq') {
    const inside = list.filter((s) => /실내|전기그릴/.test(String(s.feat.bbq.note || '')));
    const rainOk = list.filter((s) => /비 와도/.test(String(s.feat.bbq.note || '')));
    const rainNo = list.filter((s) => /비.*(어려|안 돼|불가)/.test(String(s.feat.bbq.note || '')));
    const parts = [];
    if (inside.length) parts.push(`${inside.map(nm).join(', ')}${josa(nm(inside[inside.length - 1]), '은', '는')} 실내 전기그릴이라 날씨와 상관없어요.`);
    if (rainOk.length) parts.push(`${rainOk.map(nm).join(', ')}${josa(nm(rainOk[rainOk.length - 1]), '은', '는')} 비가 와도 숯 바베큐를 할 수 있다고 안내해요.`);
    if (rainNo.length) parts.push(`${rainNo.map(nm).join(', ')}${josa(nm(rainNo[rainNo.length - 1]), '은', '는')} 비가 오면 이용이 어려울 수 있어요.`);
    if (parts.length) out.push(['비 오는 날에도 바베큐를 할 수 있나요?', parts.join(' ')]);
  }
  if (t.slug === 'pet') {
    const fees = [...new Set(list.map((s) => (String(s.feat.pet.note || '').match(/\d+만원/) || [])[0]).filter(Boolean))];
    if (fees.length) out.push(['애견 보증금은 얼마예요?', `지점마다 ${fees.join(' 또는 ')}이에요. 지점별 금액은 아래 목록과 지점 화면 「이용 전에 확인해 주세요」에 적어 뒀어요.`]);
  }
  if (t.slug === 'large') {
    const labels = [...new Set(list.map((s) => s.addFeeLabel).filter(Boolean))];
    if (labels.length) out.push(['기준 인원을 넘으면 요금이 어떻게 돼요?', `요금표는 기준 인원 금액이고, 기준 인원을 넘는 사람마다 인원 추가 요금이 붙어요. ${labels.length === 1 ? `지금은 모든 단체 지점이 ${labels[0]}이에요.` : `지점마다 ${labels.join(', ')}이에요.`} 지점 화면 「패키지와 요금」 아래에도 적혀 있어요.`]);
  }
  if (t.slug === 'parking') {
    const free = list.filter(HAS.freeParking);
    if (free.length) out.push(['무료 주차가 되는 곳은요?', `${free.map(nm).join(', ')}${josa(nm(free[free.length - 1]), '은', '는')} 무료 주차 자리가 있어요. 대수와 시간 조건은 아래 목록에 지점별로 적어 뒀어요.`]);
  }
  return [...out, ...t.faq];
}

/** 지점 카드 (지역 화면과 같은 모양 + 테마 한 줄) */
function cardHtml(t, s) {
  const from = minPrice(s);
  const note = t.note(s);
  return `<a class="area-card" href="/room/${esc(s.code)}">${areaThumb(s)}<div class="area-body"><h3>${esc(s.name)}</h3><p class="area-addr">${esc(`${s.region} ${s.area}`)}${s.info?.size ? ` · ${esc(s.info.size)}` : ''} · 기준 ${esc(s.base || '-')}명 · 최대 ${esc(s.max || '-')}명</p>${note ? `<p class="area-note">${esc(note)}</p>` : ''}</div><div class="area-price">${from ? `<b>${esc(won(from))}</b><span>부터</span>` : '<span>요금 문의</span>'}</div></a>`;
}

/** 다른 테마 칩 */
export function themeChipsHtml(spaces, cur) {
  return THEMES.map((t) => { const n = themeList(t, spaces).length; return n ? `<a class="chip${cur && cur.slug === t.slug ? ' on' : ''}" href="${themePath(t)}">${esc(t.chip)} <span class="n">${n}</span></a>` : ''; }).join('');
}

/** /theme/<slug> 화면 정보 */
export function themeMeta(t, spaces, origin) {
  const list = themeList(t, spaces);
  if (!list.length) return null;
  const st = stats(list);
  const regions = spread(list, { withAreas: false }).join(', ');
  const faq = themeFaq(t, list);
  const groups = groupByRegion(list).map(([r, areas]) => {
    const l = [...areas.values()].flat();
    return `<section class="th-group"><h2 class="h3">${esc(r)} ${esc(t.label)} <span class="muted small">${l.length}곳</span></h2><div class="area-cards">${l.map((s) => cardHtml(t, s)).join('')}</div><p class="small muted" style="margin-top:10px"><a class="link" href="${esc(regionPath(r))}">${esc(r)} 파티룸 전체 보기</a></p></section>`;
  }).join('');
  const arts = magCards(t.articles);
  const html = `<nav class="crumb" aria-label="현재 위치"><a href="/">홈</a><span>›</span><a href="/theme">테마별 파티룸</a><span>›</span><b>${esc(t.label)}</b></nav>
<h1 class="h1">${esc(h1Of(t))} <span class="area-count">${list.length}곳</span></h1>
<p class="lead">${esc(t.lead)}</p>
${summaryHtml(list, { title: `${t.label} 한눈에 보기`, extra: [['지역', esc(regions)]] })}
${groups}
<section class="area-guide" style="margin-top:40px"><h2 class="h2">${esc(t.label)}, 이렇게 골라요</h2><div class="prose" style="margin-top:12px;max-width:760px">${t.intro.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
${t.tips.length ? `<h3 class="h3" style="margin-top:22px">알아 두면 좋아요</h3><ul class="checks" style="margin-top:10px">${t.tips.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
${faqHtml(faq, `${t.label} 자주 묻는 질문`)}
${arts ? `<h3 class="h3" style="margin-top:28px">읽어 보면 좋은 글</h3><div style="margin-top:12px">${arts}</div>` : ''}</section>`;
  const descBase = `${t.lead.split('.')[0]}. ${regions}, 모두 ${list.length}곳의 요금·인원·시설을 비교하고 바로 예약하세요.`;
  return {
    title: `${h1Of(t)} ${list.length}곳 — 지역별 요금·인원 비교 | 쏘플파티룸`, fullTitle: true,
    desc: descBase.length > 155 ? `${t.label} ${list.length}곳 — ${regions}. 요금·인원·시설을 비교하고 바로 예약하세요.` : descBase,
    keywords: [...t.kw, '쏘플파티룸'].join(', '),
    image: ogImg('page/area'),
    data: { area: { kind: 'theme', name: t.label, region: '', codes: list.map((s) => s.code) } },
    jsonld: [
      { '@context': 'https://schema.org', '@type': 'ItemList', name: `${t.label} — 쏘플파티룸`, numberOfItems: list.length, itemListElement: list.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: `쏘플파티룸 ${s.name}`, url: `${origin}/room/${s.code}` })) },
      breadcrumbJsonLd(origin, [['홈', '/'], ['테마별 파티룸', '/theme'], [t.label, themePath(t)]]),
      faqJsonLd(faq),
    ].filter(Boolean),
    html: { '#themeRoot': html, '#themeChips': themeChipsHtml(spaces, t) },
    stats: st,
  };
}

/** /theme 화면 정보 — 테마 모아 보기 */
export function themeIndexMeta(spaces, origin) {
  const rows = THEMES.map((t) => [t, themeList(t, spaces)]).filter(([, l]) => l.length);
  const cards = rows.map(([t, l]) => { const st = stats(l); return `<a class="area-card" href="${themePath(t)}"><div><h2>${esc(t.label)}</h2><p class="area-addr">${esc(t.lead.split('.')[0])}.</p><p class="area-note">${esc(spread(l, { withAreas: false }).join(' · '))}</p></div><div class="area-price"><b>${l.length}곳</b><span>${st.from ? esc(won(st.from)) + '부터' : ''}</span></div></a>`; }).join('');
  const html = `<nav class="crumb" aria-label="현재 위치"><a href="/">홈</a><span>›</span><a href="/rooms">지점 찾기</a><span>›</span><b>테마별 파티룸</b></nav>
<h1 class="h1">테마별 파티룸 <span class="area-count">${rows.length}가지</span></h1>
<p class="lead">노래방, 바베큐, 애견동반, 루프탑처럼 꼭 필요한 조건으로 쏘플파티룸을 모아 봤어요. 조건을 누르면 그 조건에 맞는 지점과 고르는 요령이 나와요.</p>
<div class="area-cards">${cards}</div>
<p class="muted small" style="margin-top:18px">지역으로 찾으려면 <a class="link" href="/locations">지역별 지점</a>, 날짜와 인원으로 찾으려면 <a class="link" href="/rooms">지점 찾기</a>를 이용하세요.</p>`;
  return {
    title: '테마별 파티룸 — 노래방·바베큐·애견동반·루프탑 파티룸 찾기 | 쏘플파티룸', fullTitle: true,
    desc: `노래방, 바베큐, 애견동반, 게임기, 빔프로젝터, 테라스·루프탑, 주차, 당일예약, 단체·소규모까지 조건별로 쏘플파티룸 지점을 모아 요금과 인원을 비교해요.`,
    keywords: ['테마별 파티룸', ...rows.map(([t]) => t.label), '쏘플파티룸'].join(', '),
    image: ogImg('page/area'),
    data: { area: { kind: 'theme', name: '', region: '', codes: [] } },
    jsonld: [
      { '@context': 'https://schema.org', '@type': 'ItemList', name: '테마별 파티룸 — 쏘플파티룸', numberOfItems: rows.length, itemListElement: rows.map(([t], i) => ({ '@type': 'ListItem', position: i + 1, name: t.label, url: origin + themePath(t) })) },
      breadcrumbJsonLd(origin, [['홈', '/'], ['지점 찾기', '/rooms'], ['테마별 파티룸', '/theme']]),
    ],
    html: { '#themeRoot': html, '#themeChips': themeChipsHtml(spaces, null) },
  };
}

/** 지점 화면 아래 "이 조건으로 더 찾기" 링크 */
export function roomThemeLinks(s) {
  const ts = themesFor(s);
  if (!ts.length) return '';
  return `<p class="muted small" style="margin-top:10px">비슷한 조건의 지점: ${ts.map((t) => `<a class="link" href="${themePath(t)}">${esc(t.label)}</a>`).join(' · ')}</p>`;
}
