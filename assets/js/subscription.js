/* 구독형 호스트 안내 (/subscription)
   - 「구독형 신청하기」: 로그인 전이면 가입 화면을 거쳐 신청서(/myspace?new=1)로 바로 이어져요.
   - 주소에 ?utm_source=instagram 처럼 붙여 보내면 app.js 가 30일 기억해 두었다가 신청서의 「경로」에 남겨요. */
(function () {
  const { $, $$ } = SP;
  const APPLY = '/myspace?new=1';

  SP.me().then((m) => {
    if (m && m.user) return;
    $$('[data-sub-cta]').forEach((a) => { a.href = '/signup?next=' + encodeURIComponent(APPLY); });
  }).catch(() => {});

  document.addEventListener('click', (e) => {
    const c = e.target.closest('[data-sub-cta]');
    if (c) { SP.ga && SP.ga('host_sub_apply', { pos: c.dataset.subCta }); return; }
    const k = e.target.closest('[data-sub-kakao]');
    if (k) { SP.ga && SP.ga('host_sub_kakao', { pos: k.dataset.subKakao }); return; }
    if (e.target.closest('#sbShare')) {
      SP.share({ title: '쏘플파티룸 구독형 호스트 안내', text: '쏘플 호스트센터 오픈 기념, 구독형 첫 1개월 무료! 결제 수수료 0원, 손님 결제는 100% 호스트에게.', url: location.origin + '/subscription' });
      SP.ga && SP.ga('host_sub_share', {});
    }
  });

  /* 실제 지점 카드 — 보통 서버가 미리 그려 두고, 비어 있을 때만 여기서 채워요 */
  const rb = $('#sbRooms');
  if (rb && rb.querySelector('.skel')) {
    SP.api('/api/spaces', { loginRedirect: false }).then((d) => {
      const list = (d.spaces || []).filter((x) => x.thumb || (x.photos && x.photos.length));
      for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
      if (list.length) rb.innerHTML = list.slice(0, 4).map((x) => SP.roomCard(x, {})).join('');
      else rb.closest('.sb-live').hidden = true;
    }).catch(() => { rb.closest('.sb-live').hidden = true; });
  }

  /* ---------- 내 공간 숫자로 계산해 보기 ---------- */
  const won = (n) => `${Math.round(n).toLocaleString('ko-KR')}원`;
  /** 요금 카드의 「월 10만원」 같은 글자를 숫자로 (관리자 설정 값이 바뀌면 함께 따라가요) */
  const monthFee = (m) => {
    const el = $(`[data-set="host.mon${m}"]`);
    const t = el ? el.textContent.replace(/[,\s]/g, '') : '';
    const mm = t.match(/([\d.]+)만/); if (mm) return Math.round(parseFloat(mm[1]) * 10000);
    const nn = t.match(/(\d{4,})/); if (nn) return Number(nn[1]);
    return { 1: 150000, 3: 135000, 6: 120000, 12: 100000 }[m];
  };
  const calc = { m: 12, r: 10 };
  function runCalc() {
    const price = Math.max(0, Number(($('#cPrice') || {}).value) || 0);
    const cnt = Math.max(0, Math.min(62, Number(($('#cCount') || {}).value) || 0));
    if (!$('#oSales')) return;
    const sales = price * cnt;
    const fee = monthFee(calc.m);
    $('#oSales').textContent = won(sales);
    $('#oSub').textContent = won(fee);
    $('#oSubPct').textContent = sales > 0 ? `매출의 ${(fee / sales * 100).toFixed(1)}%` : '예약 건수와 상관없이 같아요';
    $('#oRateL').textContent = `${calc.r}%`;
    $('#oFee').textContent = won(sales * calc.r / 100);
    $('#oEven').innerHTML = price > 0 ? `한 달에 예약 <b>${Math.max(1, Math.ceil(fee / price))}건</b>이면 월 요금이 채워져요.` : '1회 이용료를 넣으면 몇 건이면 되는지 알려 드려요.';
  }
  ['#cPrice', '#cCount'].forEach((id) => { const el = $(id); if (el) el.addEventListener('input', runCalc); });
  const seg = (id, key, attr) => { const g = $(id); if (!g) return; g.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $$(id + ' button').forEach((x) => x.classList.toggle('on', x === b)); calc[key] = Number(b.dataset[attr]); runCalc(); }); };
  seg('#cPlan', 'm', 'm'); seg('#cRate', 'r', 'r');
  runCalc();
  setTimeout(runCalc, 1500); // 관리자 요금 설정이 늦게 채워지는 경우

  /* ---------- 연락처만 남기기 ---------- */
  const qf = $('#sbQuick');
  if (qf) qf.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = SP.formData(qf);
    const err = $('#sbQErr');
    err.hidden = true;
    const bad = (m) => { err.textContent = m; err.hidden = false; };
    if (!f.name || !f.contact) return bad('이름과 연락처를 적어 주세요.');
    if (!f.space) return bad('공간 이름이나 지역을 적어 주세요.');
    if (!f.agree) return bad('개인정보 수집·이용에 동의해 주세요.');
    const src = SP.ref ? SP.ref() : '';
    const lines = ['[신청 종류] 01 구독형 (구독형 호스트 안내 화면 · 연락처만 남김)', `[공간 이름·지역] ${f.space}`];
    if (src) lines.push(`[알게 된 경로] ${String(src).slice(0, 60)}`);
    if (f.body) lines.push('', f.body);
    const btn = qf.querySelector('button[type=submit]');
    SP.busy(btn, true, '보내는 중');
    try {
      await SP.post('/api/contact', { kind: 'host_listing', name: f.name, contact: f.contact, org: f.space, body: lines.join('\n'), agree: true });
      qf.classList.add('done');
      qf.querySelector('.sb-quick-hd').innerHTML = '<h3>상담 요청을 받았어요</h3><p>영업일 1~2일 안에 남겨 주신 연락처로 연락드릴게요. 바로 시작하고 싶으면 위의 「구독형 신청하기」를 눌러 주세요.</p>';
      SP.toast('상담 요청을 받았어요.');
      SP.ga && SP.ga('host_sub_quick', {});
    } catch (er) { bad(er.message); }
    SP.busy(btn, false);
  });

  if (!('IntersectionObserver' in window)) { const b = $('#sbBar'); if (b) b.classList.remove('off'); return; }

  /* 휴대폰 아래 신청 띠 — 첫 화면 버튼과 마지막 신청 칸이 보일 때는 숨겨요 */
  const bar = $('#sbBar');
  const seen = new Set();
  const io = new IntersectionObserver((ents) => {
    ents.forEach((en) => { if (en.isIntersecting) seen.add(en.target); else seen.delete(en.target); });
    if (bar) bar.classList.toggle('off', seen.size > 0);
  }, { threshold: 0.2 });
  [$('.sb-hero .sb-cta-row'), $('.sb-event-l'), $('.sb-final-in')].filter(Boolean).forEach((el) => io.observe(el));

  /* 차례 띠 — 지금 보고 있는 칸 표시 */
  const links = $$('.sb-nav [data-sec]');
  const spy = new IntersectionObserver((ents) => {
    ents.forEach((en) => {
      if (!en.isIntersecting) return;
      links.forEach((a) => a.classList.toggle('on', a.dataset.sec === en.target.id));
      const on = links.find((a) => a.classList.contains('on'));
      if (on && on.parentElement.scrollWidth > on.parentElement.clientWidth) on.parentElement.scrollTo({ left: on.offsetLeft - 24, behavior: 'smooth' });
    });
  }, { rootMargin: '-40% 0px -55% 0px' });
  $$('.sb-sec[id]').forEach((s) => spy.observe(s));
})();
