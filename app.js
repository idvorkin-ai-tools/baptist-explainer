(() => {
  const $ = (id) => document.getElementById(id), $$ = (q) => [...document.querySelectorAll(q)];
  const params = new URLSearchParams(location.search);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || params.get('reducedMotion') === '1';
  const shot = params.get('screenshot') === '1';
  if (still) document.documentElement.classList.add('still');
  if (shot) document.documentElement.style.scrollBehavior = 'auto';

  /* Pictures and the bar: a function of scroll only */
  const scenes = $$('.scene').map((el) => ({ el, layers: [...el.querySelectorAll('[data-speed]')] }));
  const bar = $('top-bar');
  function draw() {
    const h = innerHeight;
    if (!still) for (const { el, layers } of scenes) {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > h) continue;
      for (const l of layers) l.style.transform = `translate3d(0,${((-r.top / h) * l.dataset.speed * h).toFixed(1)}px,0)`;
    }
    const on = scrollY > h * 0.5;
    bar.classList.toggle('on', on); bar.inert = !on;
  }
  let queued = false;
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; draw(); }); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);

  for (const b of $$('[data-open]')) b.onclick = () => $(b.dataset.open).showModal();
  for (const d of $$('dialog')) d.onclick = (e) => { if (e.target === d) d.close(); };

  for (const l of $$('dialog nav a')) l.onclick = () => l.closest('dialog').close();

  /* Outside Advent, open on the ordinary Sunday */
  const now = new Date();
  if (!(now.getMonth() === 11 && now.getDate() < 25)) document.querySelector('[name=day][value=sunday]').checked = true;

  /* Radio groups that show one panel: <input name=x value=y> shows [data-x=y] */
  for (const set of $$('[data-switch]')) {
    const name = set.dataset.switch;
    const show = () => { const v = set.querySelector(':checked').value; for (const p of $$(`[data-${name}]`)) p.hidden = p.dataset[name] !== v; };
    set.onchange = show; show();
  }

  /* The room: a dot lights up its line below */
  for (const b of $$('.room button')) b.onclick = () => {
    for (const o of $$('.room button')) o.setAttribute('aria-pressed', o === b);
    for (const li of $$('.things li')) li.classList.toggle('on', li.id === b.dataset.for);
    $(b.dataset.for).scrollIntoView({ block: 'nearest' });
  };
  /* Twelve churches, one question, three ways to decide it */
  const votes = [1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0]; // 1 = this church said yes
  const SAY = {
    each: 'Twelve votes, twelve answers. This is how Baptist churches work. Tap a church to change its vote.',
    convention: 'A convention can\'t change a church\'s vote or fire its pastor. It can only say "you are no longer one of us". The churches that said yes stay open and keep their pastors, outside the convention.',
    bishop: 'In a church run from above, such as the Catholic Church, one answer comes down to every congregation. A vote by one local church doesn\'t change it.',
  };
  const town = $('churches');
  town.innerHTML = votes.map((_, i) => `<button type="button" data-i="${i}"><svg viewBox="0 0 60 78" aria-hidden="true"><path d="M30 2l7 18 0 10 17 14v32H6V44l17-14V20z"/><rect x="24" y="56" width="12" height="20" rx="1"/></svg></button>`).join('');
  function decide() {
    const who = document.querySelector('[name=who]:checked').value;
    for (const b of town.children) {
      const yes = who === 'bishop' ? 0 : votes[b.dataset.i], gone = who === 'convention' && yes;
      b.className = `${yes ? 'said-yes' : 'said-no'}${gone ? ' gone' : ''}`; b.disabled = who !== 'each';
      b.setAttribute('aria-label', `Church ${+b.dataset.i + 1}: ${yes ? 'yes' : 'no'}${gone ? ', out of the convention' : ''}`);
    }
    $('who-say').textContent = SAY[who];
  }
  for (const b of town.children) b.onclick = () => { votes[b.dataset.i] ^= 1; decide(); };
  $('who').onchange = decide; decide();

  /* One dot per hundred Black adults */
  $('hundred').innerHTML = [['b', 33], ['p', 9], ['n', 7], ['m', 4], ['o', 47]].map(([c, n]) => `<i class="${c}"></i>`.repeat(n)).join('');
  draw();

  /* Hooks for the picture checks: ?p=0..1 and ?screenshot=1 */
  if (params.has('p') || shot) {
    const seen = [...document.images].map((i) => { i.loading = 'eager'; return i.complete ? 0 : new Promise((ok) => { i.onload = i.onerror = ok; }); });
    Promise.all([document.fonts.ready, ...seen]).then(() => {
      scrollTo(0, (+params.get('p') || 0) * (document.documentElement.scrollHeight - innerHeight)); draw();
      requestAnimationFrame(() => requestAnimationFrame(() => { document.body.id = 'screenshot-ready'; }));
    });
  }
})();
