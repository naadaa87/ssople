// 문의함 회신 초안 — 문의 종류와 신청서 항목([지역] [투자 예산] …)을 읽어 바로 보낼 수 있는 답장 초안을 만든다
// · 문자·카카오톡용(짧게)과 이메일용(제목 + 자세히) 두 가지
// · 화면·설정에 이미 적혀 있는 사실(요금, 기간, 연락처)만 쓰고, 정해지지 않은 건 "보내기 전에 확인할 것"으로 따로 알려 준다
// · 관리자가 고친 초안은 inquiry_replies 에 저장되고, 고치지 않았으면 열 때마다 새로 만든다
import { hostPriceTexts } from './db.js';
import { minPrice } from './seo.js';

const EMAIL = 'vfixer@naver.com';
const SITE = 'https://ssople.com';
const won = (n) => (n ? (n % 10000 === 0 ? `${n / 10000}만원` : `${(n / 10000).toFixed(1).replace(/\.0$/, '')}만원`) : '');

/** 받침에 맞는 조사 */
function josa(word, a, b) {
  const ch = String(word || '').trim().replace(/\([^()]*\)\s*$/, '').trim().slice(-1);
  const c = ch.charCodeAt(0);
  if (c >= 0xac00 && c <= 0xd7a3) return (c - 0xac00) % 28 ? a : b;
  if (/[013678]/.test(ch)) return a;
  return b;
}

/** 신청서 본문 → { 항목: 값 }, 자유롭게 쓴 글, 물음표로 끝나는 질문 */
export function parseInquiry(body) {
  const fields = {};
  const free = [];
  for (const raw of String(body || '').split('\n')) {
    const line = raw.trim();
    const m = line.match(/^\[([^\]]{1,20})\]\s*(.*)$/);
    if (m) {
      // [단체 문의] 인원 20명 · 희망일 … · 지역 …
      if (m[1] === '단체 문의') {
        for (const part of m[2].split('·')) {
          const p = part.trim().match(/^(인원|희망일|지역)\s+(.+)$/);
          if (p) fields[p[1]] = p[2].trim();
        }
      } else fields[m[1]] = m[2].trim();
    } else if (line) free.push(line);
  }
  const text = free.join('\n');
  const questions = [];
  for (const s of text.split(/(?<=[?？.!])\s+|\n/)) {
    const t = s.trim();
    if (/[?？]$/.test(t) || /(나요|까요|ㄹ까요|인가요|건가요|되나요|있나요|없나요|얼마|궁금|부탁|요청)/.test(t)) {
      if (t.length >= 6 && questions.length < 8) questions.push(t.length > 120 ? t.slice(0, 118) + '…' : t);
    }
  }
  return { fields, text, questions };
}

const phoneOf = (contact) => { const m = String(contact || '').replace(/[^\d+]/g, ''); return m.length >= 9 ? m : ''; };
const emailOf = (contact) => (String(contact || '').match(/[\w.+-]+@[\w-]+\.[\w.-]+/) || [])[0] || '';
const has = (v) => v && !/^(아직|미정|무관|모르|상담 뒤|정보 탐색|아무 때)/.test(v);

/** 단체 문의 — 인원·지역에 맞는 지점 2~3곳 (날짜가 비어 있는지는 관리자가 확인) */
function venueIdeas(spaces, people, region) {
  const n = Number(String(people || '').replace(/[^\d]/g, '')) || 0;
  const reg = ['서울', '경기', '인천', '대전', '부산'].find((r) => String(region || '').includes(r));
  return (spaces || [])
    .filter((s) => s.visible && (!reg || s.region === reg) && (!n || (s.max || 0) >= n))
    .sort((a, b) => (a.max || 0) - (b.max || 0))
    .slice(0, 3)
    .map((s) => `· ${s.name} (${s.region} ${s.area}, 최대 ${s.max}명${minPrice(s) ? `, ${won(minPrice(s))}부터` : ''}) ${SITE}/room/${s.code}`);
}

/**
 * 회신 초안
 * @returns {{ msg: string, mail: string, subject: string, channel: 'sms'|'mail', checks: string[], questions: string[], fields: object, phone: string, email: string }}
 */
export function draftReply(q, st = {}, spaces = []) {
  const { fields: F, text, questions } = parseInquiry(q.body);
  const name = String(q.name || '').trim() || '고객';
  const nim = `${name}님`;
  const kind = q.kind;
  const partnerKakao = st['kakao.partner_url'] || 'http://pf.kakao.com/_BwNnK/chat';
  const price = hostPriceTexts(st);
  const checks = [];
  const shortP = [];   // 문자·카톡
  const longP = [];    // 이메일
  const both = (p) => { shortP.push(p); longP.push(p); };
  const partnerSide = kind !== 'corporate' && kind !== 'etc';
  const team = partnerSide ? '쏘플파티룸 파트너센터' : '쏘플파티룸';
  let subject = '[쏘플파티룸] 문의 주신 내용 답변드려요';

  const hello = `안녕하세요 ${nim}, ${team}입니다.`;
  const space = F['공간 이름'] || F['공간 이름·지역'] || q.org || '';
  const where = F['지역'] || F['주소·지역'] || '';

  if (kind === 'startup' || (kind === 'host_managed' && /신규창업/.test(F['신청 종류'] || ''))) {
    subject = '[쏘플파티룸] 파티룸 창업 문의 답변드려요';
    const sit = F['지금 상황'] || F['보유 공간'] || '';
    both(`${hello}\n${where ? `${where} ` : ''}파티룸 창업 문의 남겨 주셔서 감사합니다.`);
    if (/공간이 있어요|보유 공간 있음/.test(sit)) {
      both(`공간이 이미 있으시면 그 공간과 상권이 파티룸에 맞는지부터 확인해요. 주소(또는 건물명), 전용 면적, 층수, 내부 사진이나 도면을 보내 주시면 1차 검토 내용을 정리해 드릴게요.`);
    } else if (/공간이 없어요|보유 공간 없음/.test(sit)) {
      both(`아직 공간이 없으시면 희망 지역 상권부터 같이 보고, 층고·소음·화장실 위치처럼 파티룸에 맞는 조건으로 매물을 함께 찾아요. 생각하시는 동네와 대략적인 평수를 알려 주시면 상권 검토부터 시작할게요.`);
    } else if (/운영 중/.test(sit)) {
      both(`운영 중인 공간이라면 지금 공간 사진과 예약 채널 현황을 보고, 필요한 부분만 리뉴얼하거나 구독형·위탁형으로 바로 연결하는 방법을 안내해 드려요. 공간 사진과 네이버 예약(또는 플레이스) 링크를 보내 주세요.`);
    } else if (/건물주|공실/.test(sit)) {
      both(`비어 있는 층이나 공실을 파티룸으로 바꾸는 경우, 건물 위치와 층수, 전용 면적, 엘리베이터·화장실 위치를 먼저 봐요. 건축물대장과 내부 사진을 보내 주시면 활용 방안을 정리해 드릴게요.`);
    } else {
      both(`지금 상황(공간이 있는지, 희망 지역과 평수)을 조금 더 알려 주시면 그에 맞춰 안내해 드릴게요.`);
    }
    longP.push(`참고로 쏘플은 상권 분석, 매물 실사, 공간 기획, 인테리어, 사진 촬영, 오픈 홍보까지 한 팀이 같이 진행하고, 상담부터 오픈까지는 보통 8~12주가 걸려요. 표준 시설비는 평당 일반형 105만원, 고급형 180만원(2026년 8월 기준)이고, 보증금·임대료·권리금은 매물마다 따로 정리해 드려요.`);
    if (has(F['투자 예산'])) longP.push(`말씀하신 예산(${F['투자 예산']})으로 가능한 평수와 구성도 함께 정리해 드릴게요.`);
    if (has(F['희망 시기'])) longP.push(`희망하신 시기(${F['희망 시기']})에 맞추려면 매물이나 공간 검토를 먼저 시작하는 게 좋아요.`);
    const run = F['생각하는 운영 방식'] || '';
    if (/위탁/.test(run)) longP.push(`오픈 뒤 운영은 말씀하신 위탁형으로 예약 관리·고객 응대·홍보까지 쏘플이 맡을 수 있어요(매출의 20%, 결제 수수료 포함, 별도 월 이용료 없음).`);
    else if (/구독/.test(run)) longP.push(`오픈 뒤 운영은 말씀하신 구독형으로 직접 관리하실 수 있어요(${price['host.range'] || '월 10만~15만원'}, 별도 수수료 없음).`);
    else longP.push(`오픈 뒤 운영은 직접 관리하는 구독형(${price['host.range'] || '월 10만~15만원'})과 예약·응대까지 맡기는 위탁형(매출의 20%) 중에 고르실 수 있어요.`);
    const t = has(F['연락 가능 시간']) ? F['연락 가능 시간'].replace(/\s*\((.+)\)/, ' $1') : '';
    both(`${t ? `남겨 주신 시간대(${t})에 ` : '편하신 시간에 '}15분 정도 통화로 자세히 안내해 드리고 싶어요. 통화 가능한 날짜와 시간을 알려 주세요.`);
    longP.push(`창업 과정과 비용은 ${SITE}/startup 에도 정리해 두었어요.`);
    if (F['계산기 조건']) checks.push(`문의자가 계산기에 넣은 조건이 있어요: ${F['계산기 조건']}`);
  } else if (kind === 'host_listing') {
    subject = '[쏘플파티룸] 구독형 등록 신청 안내드려요';
    both(`${hello}\n${space ? `${space} ` : ''}구독형 등록 신청 남겨 주셔서 감사합니다.`);
    both(`구독형은 쏘플 계정으로 로그인한 뒤 호스트센터에서 신청서(공간 정보·사진·요금·예약 방법)를 작성해 주시면, 검수 후 보통 영업일 3일 안에 지점 화면이 열려요.\n신청서 작성: ${SITE}/myspace?new=1`);
    longP.push(`등록되면 쏘플 지점 목록과 지역·동네 화면, 모임별 추천에 함께 소개되고, 손님은 지점 화면에서 호스트님이 정한 예약 방법(네이버 예약·전화·카카오톡 등)으로 바로 연결돼요. 예약 장부, 고객 관리, 성과 보기 같은 호스트센터 기능도 요금 안에서 모두 쓰실 수 있어요.`);
    const plan = F['희망 이용 기간'] || '';
    const pm = plan.match(/(\d+)개월/);
    if (pm && price['host.opt' + pm[1]]) longP.push(`희망하신 기간은 ${price['host.opt' + pm[1]]} 기준이에요. 월 요금 외에 별도 수수료는 없어요.`);
    else longP.push(`요금은 기간에 따라 ${price['host.dayrange'] || '하루 3,300~5,000원'}(${price['host.range'] || '월 10만~15만원'})이고, 월 요금 외에 별도 수수료는 없어요.`);
    both(`지금은 오픈 기념으로 구독형 첫 1개월 등록 요금이 무료예요.`);
    checks.push('오픈 기념 혜택(구독형 첫 1개월 무료)이 아직 진행 중인지 확인');
    if (!F['네이버 예약 주소']) both(`손님이 예약할 링크(네이버 예약 등)가 있으면 신청서에 함께 넣어 주세요.`);
    both(`작성하다 막히는 부분은 이 연락처로 답장 주시거나 카카오톡 쏘플 파트너 채널로 편하게 물어보세요.`);
    longP.push(`호스트센터 이용가이드: ${SITE}/hostguide`);
  } else if (kind === 'host_managed' || kind === 'space') {
    subject = kind === 'space' ? '[쏘플파티룸] 공간 입점 상담 답변드려요' : '[쏘플파티룸] 위탁형 운영 신청 안내드려요';
    both(`${hello}\n${space ? `${space} ` : ''}${kind === 'space' ? '공간 입점 상담' : '위탁형 운영 신청'} 남겨 주셔서 감사합니다.`);
    if (kind === 'host_managed') {
      both(`위탁형은 예약 관리, 고객 응대, 네이버 등 예약 채널 운영과 홍보를 쏘플이 맡고, 호스트님은 공간 관리만 해 주시면 되는 방식이에요. 수수료는 매출의 20%(결제 수수료 포함, 별도 월 이용료 없음)이고 정산서는 매달 드려요.`);
    } else {
      both(`운영 방식은 세 가지예요. 직접 관리하시는 구독형(${price['host.range'] || '월 10만~15만원'}), 예약·응대까지 맡기시는 위탁형(매출의 20%), 그리고 비어 있는 공간을 새로 여는 신규창업이에요. 공간 상황을 듣고 맞는 방식을 안내해 드릴게요.`);
    }
    const state = F['운영 상태'] || '';
    const need = [];
    if (/준비/.test(state)) need.push('오픈 예정일');
    if (/운영 중/.test(state)) need.push('최근 3개월 예약 건수나 매출(대략)');
    if (!F['주소·지역'] && !where) need.push('공간 주소');
    if (!F['크기·인원']) need.push('평수와 수용 인원');
    need.push('공간 사진 5~10장');
    if (!F['네이버 예약 주소']) need.push('네이버 예약(또는 플레이스) 링크');
    both(`검토를 위해 ${need.join(', ')}${josa(need[need.length - 1], '을', '를')} 보내 주시면 운영 조건과 예상 일정을 정리해서 다시 연락드릴게요.`);
    if (F['네이버 예약 주소']) checks.push(`보내 준 네이버 링크 확인: ${F['네이버 예약 주소'].slice(0, 80)}`);
    longP.push(`조건과 요금은 ${SITE}/host 에서도 보실 수 있어요.`);
    both(`편하신 통화 시간을 알려 주시면 한 번 더 자세히 설명드릴게요.`);
  } else if (kind === 'corporate') {
    subject = '[쏘플파티룸] 단체 행사 문의 답변드려요';
    const ppl = F['인원'] || '', date = F['희망일'] || '', reg = F['지역'] || '';
    both(`${hello}\n${q.org ? `${q.org} ` : ''}단체 행사 문의 남겨 주셔서 감사합니다.`);
    const cond = [has(date) ? date : '', has(reg) ? reg : '', has(ppl) ? `${ppl}명`.replace(/명명$/, '명') : ''].filter(Boolean).join(', ');
    both(`${cond ? `말씀하신 조건(${cond})으로 ` : ''}이용 가능한 지점과 패키지를 확인해서 견적을 보내 드릴게요.`);
    const ideas = venueIdeas(spaces, ppl, reg);
    if (ideas.length) {
      longP.push(`조건에 맞을 만한 지점은 아래와 같아요.\n${ideas.join('\n')}`);
      checks.push('추천 지점이 그 날짜에 비어 있는지 네이버 예약에서 확인');
    }
    const need = [];
    if (!has(date)) need.push('희망 날짜');
    if (!has(ppl)) need.push('예상 인원');
    need.push('이용 시간대(낮·밤·종일)', '행사 내용(회의·회식·촬영 등)');
    both(`정확한 안내를 위해 ${need.join(', ')}${josa(need[need.length - 1], '을', '를')} 알려 주세요.`);
    (/세금계산서|영수증|증빙/.test(text) ? both : (p) => longP.push(p))(`세금계산서와 현금영수증도 발행해 드려요. 필요하시면 사업자 정보를 함께 보내 주세요.`);
    if (st['cs.phone']) longP.push(`급하시면 고객센터 ${st['cs.phone']}로 연락 주셔도 돼요.`);
  } else if (kind === 'partner') {
    subject = '[쏘플파티룸] 제휴 제안 답변드려요';
    both(`${hello}\n${q.org ? `${q.org}에서 ` : ''}제휴 제안 주셔서 감사합니다.`);
    both(`검토를 위해 쏘플 고객에게 드릴 혜택(할인율이나 구성), 이용 가능한 지역·지점, 주문·예약 방법, 브랜드 소개 자료(로고·사진)를 보내 주세요. 확인 후 진행 방식과 노출 위치를 안내해 드릴게요.`);
    longP.push(`제휴 혜택은 쏘플 홈페이지 제휴·협업 화면에 소개돼요: ${SITE}/partners`);
  } else if (kind === 'collab') {
    subject = '[쏘플파티룸] 협업·촬영 문의 답변드려요';
    both(`${hello}\n${q.org ? `${q.org} ` : ''}협업·촬영 문의 주셔서 감사합니다.`);
    both(`희망 일정과 시간, 필요한 공간 조건(인원·분위기·지역), 장비 반입 여부, 진행 내용과 예산을 알려 주시면 맞는 지점과 대관 조건을 안내해 드릴게요.`);
    longP.push(`지점 분위기는 공간 갤러리에서 미리 보실 수 있어요: ${SITE}/gallery`);
  } else if (kind === 'academy') {
    subject = '[쏘플파티룸] 공간 아카데미 참여 신청 감사드려요';
    both(`${hello}\n쏘플 공간 아카데미 참여 신청 감사합니다.`);
    both(`${F['관심 주제'] ? `관심 주제(${F['관심 주제']})에 맞는 ` : ''}다음 모임 일정이 정해지면 이 연락처로 먼저 알려 드릴게요. 정기 모임과 온라인 스터디는 무료예요.`);
    longP.push(`열려 있는 모임은 ${SITE}/meetups 에서도 보실 수 있어요.`);
  } else {
    both(`${hello}\n문의 남겨 주셔서 감사합니다.`);
    if (!questions.length) { both('▶ 답변 적기'); checks.push('▶ 표시한 자리에 답변을 적어 주세요'); }
  }

  // 초안이 이미 답한 질문(요금·수수료·세금계산서 등)은 빼고, 남은 질문마다 답을 적을 자리를 만들어 둬요
  const answered = (t) => /세금계산서|영수증|증빙/.test(t) && kind === 'corporate'
    || /(수수료|요금|비용|얼마)/.test(t) && ['host_listing', 'host_managed', 'space'].includes(kind)
    || /(기간|얼마나 걸|언제 오픈)/.test(t) && kind === 'startup';
  const open = questions.filter((x) => !answered(x));
  if (open.length) {
    const ph = open.map((x) => `▶ 「${x.length > 60 ? x.slice(0, 58) + '…' : x}」 답변 적기`).join('\n');
    const at = Math.max(1, shortP.length - 1);
    shortP.splice(at, 0, ph);
    longP.splice(Math.max(1, longP.length - 1), 0, ph);
    checks.unshift(`▶ 표시한 자리에 문의자 질문 ${open.length}개 답을 적어 주세요`);
  }
  if (text && kind !== 'etc' && !questions.length) checks.push('신청서 아래 남긴 글을 한 번 더 읽고 필요한 답을 더해 주세요');

  const contactLine = partnerSide ? `카카오톡 쏘플 파트너 채널: ${partnerKakao}\n메일: ${EMAIL}` : `${st['cs.phone'] ? `고객센터 ${st['cs.phone']}\n` : ''}메일: ${EMAIL}`;
  shortP.push(`감사합니다.\n${team} 드림`);
  longP.push(`감사합니다.\n${team} 드림\n\n${contactLine}`);

  const phone = phoneOf(q.contact), email = emailOf(q.contact);
  return {
    msg: shortP.join('\n\n'),
    mail: longP.join('\n\n'),
    subject,
    channel: email && !phone ? 'mail' : 'sms',
    checks,
    questions,
    fields: F,
    free: text,
    phone,
    email,
  };
}

/** 관리자 화면의 「빠른 문구」 — 누르면 초안 커서 자리에 들어가요 */
export const SNIPPETS = [
  ['통화 제안', '편하신 날짜와 시간을 알려 주시면 15분 정도 통화로 자세히 안내해 드릴게요.'],
  ['방문 미팅', '직접 보면서 이야기 나누면 더 정확해요. 방문 가능한 날짜를 두세 개 알려 주시면 일정 맞춰 찾아뵐게요.'],
  ['자료 요청', '공간 주소, 전용 면적, 층수, 내부 사진(또는 도면)을 보내 주시면 검토가 빨라요.'],
  ['자료 보냄', '말씀하신 자료를 함께 보내 드려요. 보시고 궁금한 점은 편하게 물어보세요.'],
  ['답변 늦음', '답변이 늦어 죄송해요.'],
  ['다시 확인', '지난번에 보내 드린 안내 확인하셨을까요? 궁금한 점이 있으면 편하게 말씀해 주세요.'],
  ['정중한 거절', '검토해 보니 지금은 함께 진행하기 어려울 것 같아요. 다음에 좋은 기회로 다시 이야기 나눌 수 있으면 좋겠어요.'],
  ['구독형 신청 링크', `구독형 신청서: ${SITE}/myspace?new=1`],
  ['구독형 안내', `구독형 안내: ${SITE}/subscription`],
  ['쏘플창업 안내', `창업 과정과 비용 안내: ${SITE}/startup`],
  ['호스트 가이드', `호스트센터 이용가이드: ${SITE}/hostguide`],
  ['카카오톡 채널', '카카오톡 쏘플 파트너 채널: http://pf.kakao.com/_BwNnK/chat'],
];
