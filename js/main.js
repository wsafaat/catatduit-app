/* primpn: halaman unduhan. Tanpa pustaka. Semua bagian punya padanan tanpa skrip (konten tetap terbaca). */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. gerak masuk: judul, teks, lalu gambar, bertahap ---------- */
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0, rootMargin: '0px 0px 45% 0px' })
    : null;
  $$('.rv').forEach((el) => (io ? io.observe(el) : el.classList.add('in')));
  // baris struk: masuk satu per satu
  $$('.slip li').forEach((li, i) => { li.classList.add('rv'); li.style.setProperty('--d', `${180 + i * 90}ms`); io && io.observe(li); });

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

  /* ---------- 3. kartu bulanan ---------- */
  const CARDS = [
    { src: 'assets/cards/sisaTabung.webp', alt: 'Kartu bulanan: Sisa bisa ditabung. 41% budget terpakai.', note: 'Budget masih lega, Pitik menyisihkan koin.' },
    { src: 'assets/cards/rekor.webp', alt: 'Kartu bulanan: Pencatat andalan. 64 transaksi tercatat.', note: 'Banyak yang dicatat, Pitik membawa piala.' },
    { src: 'assets/cards/hati.webp', alt: 'Kartu bulanan: Timbang sebelum belanja. 91% budget terpakai.', note: 'Sisa budget menipis, Pitik menimbang dengan tenang.' },
    { src: 'assets/cards/lewatBanyak.webp', alt: 'Kartu bulanan: Hujan sebentar, berteduh. 138% budget terpakai.', note: 'Budget terlewat, Pitik menemanimu berteduh. Tanpa menyalahkan.' },
  ];
  const img = $('#plate-img'), note = $('#plate-note'), tabs = $$('.tabs [role=tab]');
  let cur = 0, busy = false;
  CARDS.forEach((c) => { const i = new Image(); i.src = c.src; });
  function show(i) {
    i = (i + CARDS.length) % CARDS.length;
    if (!img || i === cur || busy) return;
    busy = true; cur = i;
    tabs.forEach((t, k) => t.setAttribute('aria-selected', String(k === i)));
    const swap = () => { img.src = CARDS[i].src; img.alt = CARDS[i].alt; if (note) note.textContent = CARDS[i].note; img.classList.remove('swap'); busy = false; };
    if (reduce) swap(); else { img.classList.add('swap'); setTimeout(swap, 220); }
  }
  tabs.forEach((t) => t.addEventListener('click', () => show(Number(t.dataset.i))));
  $('#prev') && $('#prev').addEventListener('click', () => show(cur - 1));
  $('#next') && $('#next').addEventListener('click', () => show(cur + 1));

  /* ---------- 4. coba mencatat: membaca kalimat berbahasa Indonesia ---------- */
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
    // angka dengan satuan: "12rb", "1,5 juta", "35 ribu", "12k"
    let m = s.match(/(\d+(?:[.,]\d+)?)\s*(juta|jt|ribu|rb|k)\b/);
    if (m) {
      const n = parseFloat(m[1].replace(',', '.'));
      return Math.round(n * (/^(juta|jt)$/.test(m[2]) ? 1e6 : 1e3));
    }
    // angka biasa: "12.000", "48500"
    m = s.match(/\d[\d.]*/);
    if (m) {
      const n = parseInt(m[0].replace(/\./g, ''), 10);
      if (n > 0) return n;
    }
    return wordsToNumber(s.replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean));
  }

  function parseStore(text) {
    const words = text.toLowerCase().replace(/rp\.?\s*[\d.,]+\s*(juta|jt|ribu|rb|k)?/g, ' ').replace(/\d[\d.,]*\s*(juta|jt|ribu|rb|k)?/g, ' ').replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((w) => w && !NUMWORDS.has(w));
    if (!words.length) return '';
    const t = words.join(' ');
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  const CAT_KEYS = {
    'food-drink': ['kopi', 'makan', 'minum', 'nasi', 'ayam', 'teh', 'roti', 'bakso', 'soto', 'warung', 'jajan', 'sarapan', 'es', 'kue', 'mie', 'sate', 'boba'],
    transport: ['bensin', 'ojek', 'grab', 'gojek', 'parkir', 'tol', 'bus', 'krl', 'kereta', 'angkot', 'taksi', 'bbm'],
    shopping: ['beli', 'belanja', 'baju', 'sepatu', 'tas', 'toko', 'kaos', 'celana'],
    bills: ['listrik', 'pulsa', 'internet', 'wifi', 'air', 'token', 'tagihan', 'cicilan', 'kos', 'sewa'],
    entertainment: ['film', 'bioskop', 'game', 'spotify', 'netflix', 'nonton', 'konser', 'wisata'],
    health: ['obat', 'dokter', 'apotek', 'vitamin', 'klinik', 'rumah sakit'],
  };
  const CAT_NAME = { 'food-drink': 'Makanan & Minuman', transport: 'Transportasi', shopping: 'Belanja', bills: 'Tagihan', entertainment: 'Hiburan', health: 'Kesehatan' };
  const guess = (text) => {
    const s = ` ${text.toLowerCase().replace(/[^a-z\s]/g, ' ')} `;
    for (const [id, keys] of Object.entries(CAT_KEYS)) if (keys.some((k) => s.includes(` ${k} `))) return id;
    return null;
  };
  const rupiah = (n) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  const input = $('#try');
  if (input) {
    const num = $('#t-num'), store = $('#t-store'), msg = $('#t-msg'), cats = $$('#t-cats .cat');
    const run = () => {
      const text = input.value.trim();
      const amount = text ? parseAmount(text) : 0;
      const cat = guess(text);
      num.textContent = amount ? rupiah(amount) : '0';
      store.textContent = parseStore(text) || 'Nama toko';
      store.style.color = parseStore(text) ? '#1B1D1F' : '#5C6064';
      cats.forEach((c) => c.classList.toggle('on', c.dataset.id === cat));
      msg.textContent = !text ? 'Tulis pengeluaranmu, misalnya “kopi dua belas ribu”.'
        : !amount ? 'Nominalnya belum terbaca. Coba “dua belas ribu” atau “12rb”.'
        : `Pitik mencatat Rp${rupiah(amount)} sebagai ${cat ? CAT_NAME[cat] : 'Lainnya'}.`;
    };
    input.addEventListener('input', run);
    run();
  }

  /* ---------- 5. video demo: hanya berputar saat terlihat; diam bila gerak dikurangi ---------- */
  const video = $('.demo video');
  if (video) {
    if (reduce) { video.removeAttribute('autoplay'); video.pause(); video.controls = true; }
    else if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => es.forEach((e) => { e.isIntersecting ? video.play().catch(() => {}) : video.pause(); }), { threshold: 0.25 }).observe(video);
    }
  }
})();
