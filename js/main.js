/* primpn: halaman unduhan. Tanpa pustaka. Semua bagian punya padanan tanpa skrip (konten tetap terbaca). */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = () => matchMedia('(min-width: 901px)').matches;

  /* ---------- 1. gerak masuk, pelan ---------- */
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0, rootMargin: '0px 0px 40% 0px' })
    : null;
  $$('.rv').forEach((el, i) => { el.style.setProperty('--d', `${(i % 4) * 70}ms`); io ? io.observe(el) : el.classList.add('in'); });

  /* ---------- 2. tautan unduh: selalu menunjuk APK rilis terbaru ---------- */
  const meta = $('#meta');
  fetch('https://api.github.com/repos/wsafaat/catatduit-app/releases/latest', { headers: { Accept: 'application/vnd.github+json' } })
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((rel) => {
      const apk = (rel.assets || []).find((a) => /\.apk$/i.test(a.name));
      const parts = [rel.tag_name];
      if (apk) {
        $$('.dl').forEach((a) => { a.href = apk.browser_download_url; });
        parts.push(`${(apk.size / 1e6).toFixed(0)} MB`);
      }
      if (rel.published_at) parts.push(new Date(rel.published_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }));
      parts.push('Android 7.0+');
      if (meta) meta.textContent = parts.join(' · ');
    })
    .catch(() => { /* tetap memakai tautan ke halaman Releases */ });

  /* ---------- 3. telepon demo: adegan mengikuti bagian yang sedang dibaca ---------- */
  const video = $('#demo');
  const phone = $('.phone');
  const buttons = $$('.scenes button');
  const SCENES = [[0, 8.2], [8.2, 14.7], [14.7, 20.4]];   // detik di demo.mp4: struk, suara, ringkasan
  let cur = 0, mode = 'auto', ready = false;

  const mark = (i) => buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
  const seekTo = (i) => { if (ready) video.currentTime = SCENES[i][0] + (reduce ? 0.9 : 0.05); };
  function goto(i, locked) {
    if (i === cur && mode === (locked ? 'scene' : mode)) { if (locked) mode = 'scene'; return; }
    cur = i; if (locked) mode = 'scene';
    mark(i);
    if (reduce || !ready) { seekTo(i); return; }
    phone.classList.add('dip');
    setTimeout(() => { seekTo(i); phone.classList.remove('dip'); video.play().catch(() => {}); }, 260);
  }
  if (video) {
    video.addEventListener('loadedmetadata', () => { ready = true; });
    video.addEventListener('timeupdate', () => {
      const t = video.currentTime;
      if (mode === 'scene') { if (t >= SCENES[cur][1] - 0.05) video.currentTime = SCENES[cur][0] + 0.05; return; }
      const i = SCENES.findIndex(([a, b]) => t >= a && t < b);
      if (i >= 0 && i !== cur) { cur = i; mark(i); }
    });
    buttons.forEach((b) => b.addEventListener('click', () => goto(Number(b.dataset.i), true)));

    // memutar hanya saat terlihat; diam bila gerak dikurangi
    if (reduce) { video.removeAttribute('autoplay'); video.pause(); }
    else if (io) {
      new IntersectionObserver((es) => es.forEach((e) => { e.isIntersecting ? video.play().catch(() => {}) : video.pause(); }), { threshold: 0.2 }).observe(video);
    } else video.play().catch(() => {});

    // di layar lebar, baris yang paling dekat tengah layar menentukan adegan
    const rows = $$('.row');
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (!wide() || !rows.length) return;
        const mid = innerHeight * 0.5;
        const first = rows[0].getBoundingClientRect();
        if (first.top > mid) { if (mode === 'scene') { mode = 'auto'; } return; }   // masih di hero: putar semua adegan
        let best = 0, bd = 1e9;
        rows.forEach((r, i) => { const b = r.getBoundingClientRect(); const d = Math.abs((b.top + b.bottom) / 2 - mid); if (d < bd) { bd = d; best = i; } });
        const sc = Number(rows[best].dataset.scene);
        if (mode !== 'scene' || sc !== cur) { mode = 'scene'; if (sc !== cur) goto(sc, true); }
      });
    };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
  }
})();
