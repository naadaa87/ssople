/* 쏘플파티몰 — 상품 찾기, 분류 칩 표시
 * 상품 카드는 서버가 미리 그려 둬요. 서버 화면이 비어 있을 때만 /api/mall 로 다시 그려요.
 * 「쿠팡에서 보기」 누른 수 기록은 app.js 가 모든 화면에서 함께 맡아요. */
(function () {
  const { $, $$, esc, icon } = SP;
  const root = $('#mallRoot');
  if (!root) return;

  /* ---------- 서버 화면이 비어 있을 때 그리기 (쏘플파티몰 첫 화면만 · 서버 mall.js 와 같은 모양) ---------- */
  function card(p, eager) {
    const a = `href="${esc(p.url)}" target="_blank" rel="sponsored nofollow noopener" referrerpolicy="unsafe-url" data-mall="${p.id}" data-mall-at="mall"`;
    return `<article class="ml-card" id="p-${p.id}" data-cat="${esc(p.cat)}" data-tags="${esc(p.tags.join(' '))}">
      <a class="ml-img" ${a} tabindex="-1" aria-hidden="true">${p.img ? `<img src="${esc(p.img)}" alt="${esc(p.name)}" width="492" height="492" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">` : `<span class="ml-noimg">${icon('image')}</span>`}</a>
      <div class="ml-body">${p.pick ? '<span class="ml-pick">쏘플 추천</span>' : ''}<h3 class="ml-name"><a ${a}>${esc(p.name)}</a></h3>${p.note ? `<p class="ml-note">${esc(p.note)}</p>` : ''}
      <a class="ml-go" ${a}>쿠팡에서 보기${icon('ext', 'sm')}</a></div></article>`;
  }
  function render(d) {
    const list = d.items || [];
    if (!list.length) { root.innerHTML = '<p class="muted" style="padding:40px 0;text-align:center">준비 중이에요. 곧 상품을 채워 둘게요.</p>'; return; }
    let first = 0;
    root.innerHTML = d.cats.map((c) => {
      const ps = list.filter((p) => p.cat === c.id);
      if (!ps.length) return '';
      return `<section class="ml-sec" id="c-${c.id}" data-cat="${c.id}"><div class="ml-sec-hd"><span class="ml-sec-ic">${icon(c.icon)}</span><div><h2 class="h3"><a href="/mall/${esc(c.slug)}">${esc(c.name)}</a></h2><p>${esc(c.desc)}</p></div><span class="ml-sec-n">${ps.length}가지</span></div>
        <div class="ml-grid">${ps.map((p) => card(p, first++ < 4)).join('')}</div></section>`;
    }).join('');
    const setCard = (s) => {
      const all = list.filter((p) => p.tags.includes(s.id));
      if (!all.length) return '';
      const pics = [...all.filter((p) => p.pick && p.img), ...all.filter((p) => !p.pick && p.img)].slice(0, 4);
      return `<a class="ml-set" href="/mall/${esc(s.slug)}" data-set="${s.id}"><span class="ml-set-pics">${pics.map((p) => `<img src="${esc(p.img)}" alt="" width="492" height="492" loading="lazy" decoding="async">`).join('')}</span>
        <span class="ml-set-tx"><b>${icon(s.icon, 'sm')}${esc(s.name)}</b><small>${esc(s.desc)}</small><span class="ml-set-n">준비물 ${all.length}가지 보기${icon('chev-r', 'sm')}</span></span></a>`;
    };
    const sets = $('#mallSets');
    if (sets) sets.innerHTML = (d.groups || []).map((g) => {
      const cards = d.sets.filter((s) => s.group === g.id).map(setCard).join('');
      return cards ? `<div class="ml-group" data-group="${g.id}"><div class="ml-group-hd"><h3 class="h3">${esc(g.title)}</h3><p>${esc(g.desc)}</p></div><div class="ml-sets ml-sets-${g.id}">${cards}</div></div>` : '';
    }).join('');
    const chips = $('#mallChips');
    if (chips) chips.innerHTML = `<a class="chip sm on" href="#catalog" data-cat-go="">전체 <b>${list.length}</b></a>` + d.cats.filter((c) => list.some((p) => p.cat === c.id)).map((c) => `<a class="chip sm" href="#c-${c.id}" data-cat-go="${c.id}">${esc(c.name)}</a>`).join('');
    const t = $('#mallTotal'); if (t) t.textContent = list.length;
    const cn = $('#mallCatN'); if (cn) cn.textContent = d.cats.filter((c) => list.some((p) => p.cat === c.id)).length;
  }
  async function ensure() {
    if (root.querySelector('.ml-card') || root.dataset.view) return;
    try { render(await SP.get('/api/mall')); }
    catch { root.innerHTML = '<p class="muted" style="padding:40px 0;text-align:center">상품을 불러오지 못했어요. 잠시 뒤에 다시 열어 주세요.</p>'; }
  }

  /* ---------- 상품 찾기 (이름·소개 글에서) ---------- */
  function find(q) {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let n = 0;
    $$('.ml-card', root).forEach((c) => {
      const tx = c.dataset.tx || (c.dataset.tx = (($('.ml-name', c) || {}).textContent + ' ' + (($('.ml-note', c) || {}).textContent || '')).toLowerCase());
      const on = words.every((w) => tx.includes(w));
      c.hidden = !on; if (on) n++;
    });
    $$('.ml-sec', root).forEach((s) => {
      const vis = $$('.ml-card', s).filter((c) => !c.hidden).length;
      s.hidden = !vis;
      const lab = $('.ml-sec-n', s); if (lab) lab.textContent = `${vis}가지`;
      const chip = $(`[data-cat-go="${s.dataset.cat}"]`); if (chip) chip.hidden = !vis;
    });
    const all = $('[data-cat-go=""]'); if (all) all.innerHTML = `전체 <b>${n}</b>`;
    const lab = $('#mallFindN'); if (lab) lab.textContent = words.length ? `${n}가지를 찾았어요` : '';
    const none = $('#mallFindNone'); if (none) none.hidden = !!n;
    return n;
  }
  const input = $('#mallFind');
  if (input) {
    let timer = 0;
    input.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => { const q = input.value; const n = find(q); if (q.trim().length > 1) SP.ga('mall_search', { search_term: q.trim().slice(0, 40), results: n }); }, 180);
    });
    const form = input.closest('form'); if (form) form.addEventListener('submit', (e) => { e.preventDefault(); find(input.value); input.blur(); });
  }

  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-cat-go]');
    if (g) $$('[data-cat-go]').forEach((x) => x.classList.toggle('on', x === g));
    const s = e.target.closest('.ml-set');
    if (s) SP.ga('mall_set', { set: s.dataset.set });
  });

  // 스크롤하면 지금 보고 있는 분류 칩에 표시
  function spy() {
    if (!('IntersectionObserver' in window) || !$('[data-cat-go]')) return;
    const io = new IntersectionObserver((ents) => {
      ents.forEach((en) => {
        if (!en.isIntersecting) return;
        const id = en.target.dataset.cat;
        $$('[data-cat-go]').forEach((x) => x.classList.toggle('on', x.dataset.catGo === id));
        const on = $(`[data-cat-go="${id}"]`);
        if (on && on.parentElement) { const p = on.parentElement; const l = on.offsetLeft - 16; if (l < p.scrollLeft || l + on.offsetWidth > p.scrollLeft + p.clientWidth) p.scrollTo({ left: l, behavior: 'smooth' }); }
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    $$('.ml-sec', root).forEach((s) => io.observe(s));
  }

  // 쿠팡 다이나믹 배너(680px)를 좁은 화면 너비에 맞춰 줄여 보여 줘요
  function fitBanner() {
    $$('.ml-cp-banner').forEach((b) => {
      const w = Number(b.dataset.w) || 680, f = $('iframe', b);
      if (f) f.style.transform = `scale(${Math.min(1, b.clientWidth / w)})`;
    });
  }
  fitBanner();
  window.addEventListener('resize', fitBanner);

  ensure().then(() => {
    // 주소에 ?q=풍선 처럼 찾는 말이 있으면 바로 걸러 보여 줘요
    const q = new URLSearchParams(location.search).get('q');
    if (q && input) { input.value = q; find(q); }
    spy();
  });
})();
