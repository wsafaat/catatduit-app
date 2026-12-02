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
  const SCENES = [[0, 4.9], [4.9, 9.6], [9.6, 13.5], [13.5, 16]];   // detik di demo.mp4: struk, suara, notifikasi, kartu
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

  /* ---------- 4. yang dihasilkan: indeks keluaran ---------- */
  const names = $$('.names button'), objs = $$('.obj');
  names.forEach((n) => n.addEventListener('click', () => {
    const i = Number(n.dataset.i);
    names.forEach((x, k) => x.setAttribute('aria-selected', String(k === i)));
    objs.forEach((o) => o.classList.toggle('on', Number(o.dataset.o) === i));
  }));

  /* ---------- 5. tulis dengan kata-katamu: membaca kalimat berbahasa Indonesia ---------- */
  const ONES = { nol: 0, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10, sebelas: 11 };
  const NUMWORDS = new Set([...Object.keys(ONES), 'belas', 'puluh', 'ratus', 'ribu', 'juta', 'seratus', 'seribu', 'sejuta', 'rp', 'rupiah', 'seharga', 'sebesar', 'untuk', 'dan', 'lebih', 'kurang']);

  function wordsToNumber(tokens) {
    let total = 0, cur = 0, last = 0, seen = false;
    for (const w of tokens) {
      if (w in ONES) { cur += ONES[w]; last = ONES[w] < 10 ? ONES[w] : 0; seen = true; }
      else if (w === 'belas') { cur += 10; last = 0; seen = true; }
      else if (w === 'puluh') { cur = cur - last + (last || 1) * 10; last = 0; seen = true; }
      else if (w === 'seratus') { cur += 100; last = 0; seen = true; }
      else if (w === 'ratus') { cur = cur - last + (last || 1) * 100; last = 0; seen = true; }
      else if (w === 'seribu') { total += 1000; seen = true; }
      else if (w === 'ribu') { total += (cur || 1) * 1000; cur = 0; last = 0; seen = true; }
      else if (w === 'sejuta') { total += 1e6; seen = true; }
      else if (w === 'juta') { total += (cur || 1) * 1e6; cur = 0; last = 0; seen = true; }
    }
    return seen ? total + cur : 0;
  }
  function parseAmount(text) {
    const s = text.toLowerCase();
    let m = s.match(/(\d+(?:[.,]\d+)?)\s*(juta|jt|ribu|rb|k)\b/);
    if (m) return Math.round(parseFloat(m[1].replace(',', '.')) * (/^(juta|jt)$/.test(m[2]) ? 1e6 : 1e3));
    m = s.match(/\d[\d.]*/);
    if (m) { const n = parseInt(m[0].replace(/\./g, ''), 10); if (n > 0) return n; }
    return wordsToNumber(s.replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean));
  }
  function parseStore(text) {
    const words = text.toLowerCase().replace(/rp\.?\s*[\d.,]+\s*(juta|jt|ribu|rb|k)?/g, ' ').replace(/\d[\d.,]*\s*(juta|jt|ribu|rb|k)?/g, ' ').replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((w) => w && !NUMWORDS.has(w));
    if (!words.length) return '';
    const t = words.join(' ');
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  const CAT_KEYS = {
    'Makanan & Minuman': ['kopi', 'makan', 'minum', 'nasi', 'ayam', 'teh', 'roti', 'bakso', 'soto', 'warung', 'jajan', 'sarapan', 'es', 'kue', 'mie', 'sate', 'boba'],
    Transportasi: ['bensin', 'ojek', 'grab', 'gojek', 'parkir', 'tol', 'bus', 'krl', 'kereta', 'angkot', 'taksi', 'bbm'],
    Belanja: ['beli', 'belanja', 'baju', 'sepatu', 'tas', 'toko', 'kaos', 'celana'],
    Tagihan: ['listrik', 'pulsa', 'internet', 'wifi', 'air', 'token', 'tagihan', 'cicilan', 'kos', 'sewa'],
    Hiburan: ['film', 'bioskop', 'game', 'spotify', 'netflix', 'nonton', 'konser', 'wisata'],
    Kesehatan: ['obat', 'dokter', 'apotek', 'vitamin', 'klinik'],
  };
  const guess = (text) => {
    const s = ` ${text.toLowerCase().replace(/[^a-z\s]/g, ' ')} `;
    for (const [name, keys] of Object.entries(CAT_KEYS)) if (keys.some((k) => s.includes(` ${k} `))) return name;
    return 'Lainnya';
  };
  const rupiah = (n) => 'Rp' + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  const input = $('#try');
  if (input) {
    const num = $('#t-num'), store = $('#t-store'), cat = $('#t-cat');
    const run = () => {
      const text = input.value.trim();
      const amount = text ? parseAmount(text) : 0;
      num.textContent = amount ? rupiah(amount) : 'Rp0';
      store.textContent = parseStore(text) || (text ? 'Tanpa nama toko' : 'Tulis pengeluaranmu');
      cat.textContent = amount ? guess(text) : 'Nominal belum terbaca';
    };
    input.addEventListener('input', run);
    run();
  }
})();
