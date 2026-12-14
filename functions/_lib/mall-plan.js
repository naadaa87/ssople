// 쏘플파티몰 — 인원별 준비 수량과 준비 순서
//  - "10명 생일파티에 음료는 얼마나?" 같은 질문에 화면이 바로 답하도록, 모임마다 수량 기준을 적어 둬요.
//  - 숫자는 쏘플이 권하는 어림 기준이에요 (2~3시간 모임 기준). 화면에도 그렇게 적어요.
//  - 수량은 서버가 2~40명까지 미리 계산해서 내려 줘요. 손님 화면은 인원에 맞는 칸만 골라 보여 줘요 (계산식을 두 군데에 두지 않아요).

export const QTY_MIN = 2, QTY_MAX = 40;
export const QTY_COLS = [4, 8, 12, 20];   // 표에 바로 보여 주는 인원

/** 준비물 한 줄의 계산 기준
 *  per: 1인당 양 · step: 올림 단위 · min: 최소 · unit: 단위 / fixed: 인원과 상관없는 양 / tiers: 인원 구간별 문구 */
const ROWS = {
  drink:   { name: '음료 (주스 · 탄산 · 차)', cat: 'drink', per: 0.5, step: 0.5, min: 1.5, unit: 'L', rule: '1인 500mL', note: '밤새 노는 모임이면 두 배로 잡아요.' },
  water:   { name: '생수 (500mL)', cat: 'drink', per: 1, step: 1, min: 2, unit: '병', rule: '1인 1병' },
  ice:     { name: '얼음', cat: 'drink', per: 0.3, step: 0.5, min: 1, unit: 'kg', rule: '1인 300g', note: '여름이나 야외에서는 넉넉히 챙겨요.' },
  plate:   { name: '일회용 접시', cat: 'table', per: 2, step: 1, min: 4, unit: '장', rule: '1인 2장', note: '음식용 한 장, 케이크나 디저트용 한 장이에요.' },
  cup:     { name: '컵', cat: 'table', per: 2, step: 1, min: 4, unit: '개', rule: '1인 2개', note: '중간에 바꿔 쓰는 사람이 있어서 두 배로 잡아요.' },
  cutlery: { name: '수저 · 포크', cat: 'table', per: 1.5, step: 1, min: 4, unit: '벌', rule: '1인 1.5벌' },
  snack:   { name: '과자 · 간식 (큰 봉지)', cat: 'food', per: 0.4, step: 1, min: 2, unit: '봉', rule: '3명에 1봉 남짓', note: '식사를 따로 한다면 절반으로 줄여요.' },
  meat:    { name: '고기 (구이용)', cat: 'cook', per: 0.25, step: 0.5, min: 0.5, unit: 'kg', rule: '1인 200~300g' },
  wipes:   { name: '물티슈', cat: 'clean', per: 0.1, step: 1, min: 1, unit: '팩', rule: '10명에 1팩' },
  trash:   { name: '쓰레기봉투 (큰 것)', cat: 'clean', per: 0.15, step: 1, min: 2, unit: '장', rule: '10명에 2장 안팎', note: '재활용과 일반 쓰레기를 나눠 담아요.' },
  games:   { name: '보드게임', cat: 'games', per: 0.2, step: 1, min: 2, unit: '가지', rule: '5명에 1가지', note: '인원이 많으면 팀을 나눠 동시에 돌려요.' },
  hotpack: { name: '핫팩', cat: 'weather', per: 1, step: 1, min: 2, unit: '개', rule: '1인 1개', note: '늦가을부터 초봄까지, 밤에는 계절과 상관없이 챙겨요.' },
  mat:     { name: '돗자리 (2~3인용)', cat: 'outdoor', per: 0.4, step: 1, min: 1, unit: '개', rule: '2~3명에 1개' },
  popcorn: { name: '팝콘', cat: 'food', per: 0.35, step: 1, min: 2, unit: '봉', rule: '3명에 1봉' },
  blanket: { name: '담요', cat: 'weather', per: 0.5, step: 1, min: 2, unit: '장', rule: '2명에 1장' },
  wine:    { name: '와인 (750mL)', cat: 'drink', per: 0.4, step: 1, min: 1, unit: '병', rule: '2~3명에 1병', note: '한 병에 다섯 잔쯤 나와요.' },
  glass:   { name: '와인잔', cat: 'table', per: 1, step: 1, min: 2, unit: '개', rule: '1인 1개', note: '깨질 때를 생각해 한두 개 더 준비해요.' },
  platter: { name: '치즈 · 크래커 안주', cat: 'food', per: 0.25, step: 1, min: 1, unit: '접시', rule: '4명에 1접시' },
  favor:   { name: '답례품 · 구디백', cat: 'gift', per: 1, step: 1, min: 2, unit: '개', rule: '1인 1개', note: '못 온 사람 몫으로 두세 개 더 준비하면 좋아요.' },
  prize:   { name: '경품 · 선물', cat: 'gift', per: 0.3, step: 1, min: 3, unit: '개', rule: '3명에 1개', note: '큰 것 하나보다 작은 것 여러 개가 반응이 좋아요.' },
  swap:    { name: '선물 교환용 선물', cat: 'gift', per: 1, step: 1, min: 2, unit: '개', rule: '1인 1개', note: '금액 상한을 미리 정해 두면 고르기 쉬워요.' },
  cake:    { name: '케이크', cat: 'bday', rule: '인원에 맞는 호수', note: '호수 크기는 가게마다 조금씩 달라요.',
    tiers: [[3, '1호 (지름 15cm 안팎)'], [6, '2호 (18cm 안팎)'], [9, '3호 (21cm 안팎)'], [15, '3호 2개 또는 2단'], [99, '3호 2개 + 컵케이크']] },
  balloon: { name: '풍선 (포토존 한 면)', cat: 'deco', fixed: '30~50개', rule: '벽 한 면 기준', note: '인원보다 꾸밀 벽 크기에 맞춰요. 숫자 풍선은 따로 1~2개.' },
  candle:  { name: 'LED 초', cat: 'bday', fixed: '1세트', rule: '케이크 1개에 1세트', note: '쏘플파티룸은 실제 불을 붙이는 초를 쓸 수 없어요.' },
  banner:  { name: '현수막 · 가랜드', cat: 'gift', fixed: '1개', rule: '행사에 1개', note: '문구를 넣는 상품은 제작 기간을 확인해요.' },
  sash:    { name: '주인공 소품 (어깨띠 · 왕관)', cat: 'bday', fixed: '1세트', rule: '주인공 1명 기준' },
};

/** 모임별로 보여 줄 줄 (키: MALL_SETS 의 id). 두 사람·반려견 모임은 인원 계산이 맞지 않아 넣지 않았어요. */
export const SET_QTY = {
  room: ['balloon', 'cake', 'candle', 'plate', 'cup', 'cutlery', 'drink', 'ice', 'snack', 'wipes', 'trash'],
  home: ['plate', 'cup', 'cutlery', 'drink', 'ice', 'meat', 'snack', 'wipes'],
  camp: ['meat', 'drink', 'water', 'ice', 'plate', 'cup', 'snack', 'hotpack', 'trash'],
  picnic: ['mat', 'drink', 'water', 'ice', 'plate', 'cup', 'snack', 'wipes', 'trash'],
  office: ['snack', 'drink', 'plate', 'cup', 'prize', 'wipes', 'trash'],
  birthday: ['balloon', 'cake', 'candle', 'sash', 'plate', 'cup', 'drink', 'snack', 'wipes'],
  yearend: ['drink', 'ice', 'plate', 'cup', 'snack', 'games', 'swap', 'trash'],
  housewarming: ['plate', 'cup', 'cutlery', 'drink', 'ice', 'snack'],
  kids: ['balloon', 'cake', 'candle', 'plate', 'cup', 'drink', 'snack', 'favor'],
  bridal: ['balloon', 'cake', 'sash', 'plate', 'cup', 'drink', 'snack'],
  baby: ['balloon', 'cake', 'banner', 'plate', 'cup', 'drink', 'favor'],
  parents: ['cake', 'banner', 'plate', 'cup', 'cutlery', 'drink', 'snack'],
  mt: ['meat', 'snack', 'drink', 'water', 'ice', 'plate', 'cup', 'cutlery', 'games', 'trash'],
  gamenight: ['games', 'snack', 'drink', 'ice', 'cup', 'wipes'],
  movie: ['popcorn', 'drink', 'ice', 'cup', 'blanket'],
  wine: ['wine', 'glass', 'water', 'platter', 'ice'],
  exam: ['balloon', 'cake', 'plate', 'cup', 'drink', 'snack'],
};

const num = (q) => (Number.isInteger(q) ? String(q) : q.toFixed(1));
/** n명일 때 한 줄의 수량 문구 */
export function qtyText(key, n) {
  const r = ROWS[key];
  if (!r) return '';
  if (r.fixed) return r.fixed;
  if (r.tiers) return (r.tiers.find(([max]) => n <= max) || r.tiers[r.tiers.length - 1])[1];
  const q = Math.max(r.min || 0, Math.ceil((n * r.per) / r.step - 1e-9) * r.step);
  return num(q) + r.unit;
}
export const qtyRow = (key) => ROWS[key] || null;
export const qtyKeys = (setId) => (SET_QTY[setId] || []).filter((k) => ROWS[k]);

/** 손님 화면이 쓰는 자료 — 인원 2~40명의 수량을 미리 계산해 둔 것 */
export function qtyData(setId) {
  const keys = qtyKeys(setId);
  if (!keys.length) return null;
  return { min: QTY_MIN, max: QTY_MAX, rows: keys.map((k) => { const r = ROWS[k], v = []; for (let n = QTY_MIN; n <= QTY_MAX; n++) v.push(qtyText(k, n)); return [r.name, r.fixed ? [r.fixed] : v]; }) };
}

/** "10명 생일파티에는 얼마나 준비해요?" — 수량 기준으로 만드는 질문과 답 */
export function qtyFaq(setId, name, n = 10) {
  const keys = qtyKeys(setId);
  if (keys.length < 4) return null;
  const parts = keys.filter((k) => !ROWS[k].fixed).slice(0, 6).map((k) => `${ROWS[k].name.replace(/\s*\(.*\)$/, '')} ${qtyText(k, n)}`);
  return [`${n}명 ${name}에는 얼마나 준비해요?`, `${n}명이면 ${parts.join(', ')} 정도가 기준이에요. ${qtyBasis(setId)[1]}`];
}

/** 수량의 기준 — [표 위에 적는 말, 질문의 답 끝에 붙이는 말]. 하룻밤 묵는 모임은 한 끼 기준이에요. */
const OVERNIGHT = new Set(['camp', 'mt']);
export const qtyBasis = (setId) => (OVERNIGHT.has(setId)
  ? ['한 끼, 한나절을 기준으로 쏘플이 권하는 어림 수량이에요. 하룻밤 묵는다면 끼니 수만큼 더 잡으세요.', '한 끼를 기준으로 한 어림값이라, 하룻밤 묵는다면 끼니 수만큼 더 잡으세요.']
  : ['2~3시간 모임을 기준으로 쏘플이 권하는 어림 수량이에요. 오래 놀거나 식사를 겸하면 조금 더 넉넉히 잡으세요.', '2~3시간 모임을 기준으로 한 어림값이라, 오래 놀거나 식사를 겸하면 조금 더 넉넉히 잡으세요.']);

/** 수량을 잡는 기준 (계산기 화면 · llms-full.txt) */
export const QTY_RULES = [
  ['음료', '한 사람에 500mL가 기준이에요. 10명이면 5L, 20명이면 10L예요. 밤새 노는 모임이면 두 배로 잡아요.'],
  ['얼음', '한 사람에 300g이 기준이에요. 10명이면 3kg이에요. 여름이나 야외에서는 넉넉히 챙겨요.'],
  ['접시와 컵', '접시는 인원수의 두 배(음식용, 디저트용), 컵도 두 배로 준비해요. 10명이면 접시 20장, 컵 20개예요.'],
  ['수저와 포크', '인원수의 1.5배예요. 떨어뜨리거나 음식마다 바꿔 쓰는 몫이에요.'],
  ['케이크', '2~3명은 1호, 4~6명은 2호, 7~9명은 3호가 무난해요. 10명부터는 3호 두 개나 2단 케이크로 나눠요. 호수 크기는 가게마다 조금씩 달라요.'],
  ['고기', '구워 먹는 모임은 한 사람에 200~300g이에요. 10명이면 2.5kg 안팎이에요.'],
  ['과자와 간식', '큰 봉지 기준으로 세 명에 한 봉지 남짓이에요. 식사를 따로 한다면 절반으로 줄여요.'],
  ['풍선', '인원보다 꾸밀 벽 크기에 맞춰요. 포토존 한 면에 30~50개면 충분해요.'],
  ['보드게임', '다섯 명에 한 가지꼴로 준비하고, 인원이 많으면 팀을 나눠 동시에 돌려요.'],
  ['뒷정리', '물티슈는 10명에 한 팩, 큰 쓰레기봉투는 10명에 두 장 안팎이에요. 재활용과 일반 쓰레기를 나눠 담아요.'],
];

/* ---------------- 준비 순서 ---------------- */
// 묶음마다 장소를 정하는 말만 따로 적고, 주문할 물건 이름은 그 묶음의 상품에서 가져와요.
const PLACE = {
  room: '쏘플파티룸 지점을 예약하고, 지점 화면에서 비품 목록을 확인해요. 있는 물건을 알아 두면 살 것이 줄어요.',
  home: '초대할 사람에게 날짜를 알리고, 테이블과 의자가 모자라지 않는지 미리 봐요.',
  camp: '캠핑장이나 글램핑장을 예약하고 불 사용 규칙을 확인해요.',
  picnic: '갈 공원을 고르고, 그늘막을 칠 수 있는 구역과 시간을 확인해요.',
  office: '회의실이나 탕비실처럼 모일 자리를 잡고 참석 인원을 받아요.',
  birthday: '장소를 골라요. 집이 좁거나 늦게까지 놀 계획이면 파티룸을 예약해요.',
  yearend: '장소를 가장 먼저 잡아요. 연말은 금·토 저녁부터 예약이 차요.',
  housewarming: '초대할 사람에게 날짜를 알리고 메인 음식을 골라요.',
  kids: '아이 친구 보호자에게 초대장을 보내고 참석 여부를 받아요.',
  bridal: '장소를 예약해요. 신부 몰래 준비한다면 연락 창구를 한 사람으로 모아요.',
  baby: '장소를 고르고, 돌상이나 백일상을 빌릴지도 함께 정해요.',
  parents: '가족 일정을 맞추고 장소를 예약해요. 어르신이 계시면 주차와 계단을 확인해요.',
  mt: '숙소나 파티룸을 예약하고 회비를 걷어요.',
  gamenight: '인원에 맞는 테이블이 있는지 확인해요. 여섯 명이 넘으면 팀을 나눌 계획도 세워요.',
  movie: '볼 영화와 장소를 골라요. 빔프로젝터가 없다면 있는 파티룸을 빌리는 방법도 있어요.',
  wine: '초대할 사람에게 날짜를 알리고, 와인을 누가 몇 병 가져올지 나눠요.',
  exam: '친구들 일정을 맞추고 장소를 골라요. 미성년자만 모인다면 이용 기준을 확인해요.',
};
const SLOW = ['deco', 'bday', 'season', 'gift', 'photo', 'play', 'games', 'outdoor', 'cook', 'weather', 'pet'];   // 미리 주문해도 되는 것
const FRESH = ['food', 'drink', 'table', 'clean'];                                                               // 임박해서 주문하는 것
const pickNames = (list, cats, n) => {
  // 쏘플 추천 먼저, 분류가 겹치지 않게 하나씩 — 모자라면 남은 것으로 채워요
  const mine = list.filter((p) => cats.includes(p.cat));
  const order = [...mine.filter((x) => x.pick), ...mine.filter((x) => !x.pick)];
  const seen = new Set(), out = [];
  for (const p of order) { if (out.length >= n) break; if (seen.has(p.cat)) continue; seen.add(p.cat); out.push(p.name); }
  for (const p of order) { if (out.length >= n) break; if (!out.includes(p.name)) out.push(p.name); }
  return out;
};

/** 준비 순서 네 단계 — [언제, 할 일] */
export function planSteps(setId, name, list) {
  const place = PLACE[setId];
  if (!place) return null;
  const slow = pickNames(list, SLOW, 3), fresh = pickNames(list, FRESH, 3);
  if (!slow.length && !fresh.length) return null;
  const custom = slow.some((x) => /현수막|토퍼|롤링페이퍼|문구|이니셜/.test(x));
  const hasDeco = (SET_QTY[setId] || []).includes('balloon') || setId === 'yearend';   // 벽을 꾸미는 모임만
  const out = [['2~3주 전', `${name} 날짜와 인원부터 정해요. ${place}`]];
  if (slow.length) out.push(['1주 전', `받는 데 며칠 걸리는 것부터 주문해요. ${slow.join(', ')} 같은 것들이에요.${custom ? ' 문구를 넣는 상품은 제작 기간이 따로 있으니 가장 먼저 주문해요.' : ''}`]);
  if (fresh.length) out.push(['2~3일 전', `먹을 것과 소모품을 주문해요. ${fresh.join(', ')} 같은 것들이에요. 도착 예정일은 쿠팡 화면에서 확인해요.`]);
  out.push(['당일', `${hasDeco ? '시작 한 시간 전에 데코부터 붙이고, ' : ''}음료는 미리 차게 해 둬요. 끝나면 쓰레기를 나눠 담고 자리를 처음처럼 돌려놓아요.`]);
  return out;
}

/** 문장에 넣는 모임 이름 — "10명 생일파티", "연말 파티 준비 순서" */
export const OCC = {
  room: '파티룸 파티', home: '홈파티', camp: '캠핑 파티', picnic: '한강 피크닉', office: '사무실 파티', birthday: '생일파티', yearend: '연말 파티',
  housewarming: '집들이', kids: '키즈 생일파티', bridal: '브라이덜 샤워', baby: '돌잔치', couple: '기념일 이벤트', parents: '부모님 생신 모임', mt: 'MT',
  gamenight: '보드게임 모임', movie: '무비 나이트', wine: '와인 파티', exam: '졸업 파티', pet: '강아지 생일파티',
};
