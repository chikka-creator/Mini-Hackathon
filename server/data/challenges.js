export const CHALLENGES = [
  {
    id: 'html-kartu-profil',
    order: 1,
    title: 'Kartu Profil Developer Pertama',
    category: 'HTML',
    difficulty: 'Pemula',
    points: 100,
    estimatedMinutes: 10,
    summary: 'Bangun struktur HTML semantik untuk kartu profil developer pemula.',
    instructions: [
      'Di dalam elemen <main class="card">, tambahkan judul <h1> berisi nama atau julukan kamu.',
      'Tambahkan paragraf <p> berisi bio singkat tentang ketertarikanmu di dunia web.',
      'Buat daftar <ul class="skills"> yang berisi minimal 3 item <li> (contoh: HTML, CSS, JavaScript).',
      'Tambahkan tautan <a href="https://github.com" target="_blank" rel="noopener noreferrer"> untuk tombol portofolio/GitHub (pastikan atribut href tidak kosong dan bukan "#").',
    ],
    hints: [
      'Gunakan tag pembuka dan penutup yang rapi: <h1>Nama Kamu</h1> dan <p>Bio singkat...</p>.',
      'Untuk daftar skill: <ul class="skills"><li>HTML</li><li>CSS</li><li>JavaScript</li></ul>.',
      'Pastikan tautan memiliki alamat URL lengkap seperti https://github.com/username.',
    ],
    starterCode: {
      html: `<main class="card">\n  <!-- Tulis struktur kartu profil kamu di sini -->\n  \n</main>`,
      css: `body {\n  font-family: system-ui, sans-serif;\n  background: #0f172a;\n  color: #e2e8f0;\n  display: grid;\n  place-items: center;\n  min-height: 100vh;\n  margin: 0;\n}\n\n.card {\n  background: #1e293b;\n  padding: 24px;\n  border-radius: 14px;\n  max-width: 360px;\n  width: 90%;\n}\n\na {\n  color: #38bdf8;\n}`,
      js: `// Soal ini fokus pada HTML semantik.\n// Tidak perlu mengubah JavaScript.`,
    },
    tests: [
      {
        id: 'has-main-card',
        label: 'Terdapat elemen <main class="card">',
        checkFnSource: `const ok = Boolean(document.querySelector('main.card')); return ok ? { passed: true } : { passed: false, error: 'Tambahkan elemen <main class="card">...</main>.' };`,
      },
      {
        id: 'has-h1',
        label: 'Terdapat judul <h1> yang tidak kosong',
        checkFnSource: `const h1 = document.querySelector('main.card h1'); const ok = Boolean(h1 && h1.textContent.trim().length >= 2); return ok ? { passed: true } : { passed: false, error: 'Tambahkan <h1>Nama Kamu</h1> (minimal 2 huruf) di dalam <main class="card">.' };`,
      },
      {
        id: 'has-bio',
        label: 'Terdapat paragraf bio <p> di dalam kartu',
        checkFnSource: `const p = document.querySelector('main.card p'); const ok = Boolean(p && p.textContent.trim().length >= 5); return ok ? { passed: true } : { passed: false, error: 'Tambahkan <p>...</p> berisi bio singkat (minimal 5 karakter).' };`,
      },
      {
        id: 'has-skills-list',
        label: 'Daftar <ul class="skills"> memiliki minimal 3 item <li>',
        checkFnSource: `const ul = document.querySelector('main.card ul.skills'); if (!ul) return { passed: false, error: 'Belum ada <ul class="skills"> di dalam kartu.' }; const items = Array.from(ul.querySelectorAll('li')).filter(li => li.textContent.trim().length > 0); return items.length >= 3 ? { passed: true } : { passed: false, error: 'Baru ditemukan ' + items.length + ' item <li> terisi (minimal 3).' };`,
      },
      {
        id: 'has-valid-link',
        label: 'Terdapat tautan <a href="..."> dengan URL valid (bukan #)',
        checkFnSource: `const a = document.querySelector('main.card a[href]'); if (!a) return { passed: false, error: 'Tambahkan tag <a href="https://...">...</a> di dalam kartu.' }; const href = a.getAttribute('href').trim(); if (!/^https?:\\/\\//i.test(href)) return { passed: false, error: 'Atribut href harus URL lengkap diawali http:// atau https://.' }; return { passed: true };`,
      },
    ],
    validateServerStructure(html) {
      const lower = html.toLowerCase();
      if (!lower.includes('<main') || !lower.includes('card')) {
        return 'Elemen <main class="card"> belum ditemukan pada kode HTML.';
      }
      if (!/<h1[\s>]/.test(lower) || !/<p[\s>]/.test(lower)) {
        return 'Pastikan terdapat elemen <h1> dan <p> di dalam kartu.';
      }
      const liMatches = lower.match(/<li[\s>]/g) || [];
      if (liMatches.length < 3) {
        return 'Minimal harus terdapat 3 elemen <li> di dalam daftar skill.';
      }
      if (!/<a[^>]+href\s*=\s*["']https?:\/\//i.test(html)) {
        return 'Tautan <a href="https://..."> yang valid belum ditemukan.';
      }
      return null;
    },
  },
  {
    id: 'css-styling-neon',
    order: 2,
    title: 'Percantik Kartu dengan CSS Modern',
    category: 'CSS',
    difficulty: 'Pemula',
    points: 150,
    estimatedMinutes: 12,
    summary: 'Berikan gaya modern pada kartu profil menggunakan warna gelap, sudut melengkung, padding, dan tombol.',
    instructions: [
      'Buka tab style.css dan atur selector .card agar memiliki background-color gelap (contoh: #1e293b).',
      'Tambahkan border-radius minimal 12px dan padding minimal 16px pada .card.',
      'Atur tombol .btn agar memiliki display: inline-block (atau inline-flex), padding, border-radius, background-color kontras (contoh: #06b6d4), dan text-decoration: none.',
      'Opsional: tambahkan box-shadow dan efek :hover agar kartu terlihat makin keren.',
    ],
    hints: [
      'Contoh styling .card: .card { background-color: #1e293b; border-radius: 16px; padding: 24px; }',
      'Untuk tombol link: .btn { display: inline-block; padding: 10px 18px; border-radius: 8px; background-color: #06b6d4; color: #0f172a; text-decoration: none; font-weight: 600; }',
    ],
    starterCode: {
      html: `<main class="card">\n  <h1>Raka Pratama</h1>\n  <p>Calon Frontend Developer yang suka bereksperimen dengan CSS.</p>\n  <a class="btn" href="https://github.com" target="_blank" rel="noopener noreferrer">Lihat GitHub</a>\n</main>`,
      css: `body {\n  font-family: system-ui, sans-serif;\n  background-color: #090d16;\n  color: #f8fafc;\n  display: grid;\n  place-items: center;\n  min-height: 100vh;\n  margin: 0;\n}\n\n.card {\n  max-width: 360px;\n  /* Lengkapi gaya .card di sini */\n}\n\n.btn {\n  /* Lengkapi gaya tombol .btn di sini */\n}`,
      js: `// Fokus soal ini adalah CSS.`,
    },
    tests: [
      {
        id: 'card-bg',
        label: '.card memiliki background berwarna (bukan transparan/putih polos)',
        checkFnSource: `const card = document.querySelector('.card'); if (!card) return { passed: false, error: 'Elemen .card tidak ditemukan.' }; const s = getComputedStyle(card); const hasBg = (s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== 'transparent' && s.backgroundColor !== 'rgb(255, 255, 255)') || s.backgroundImage !== 'none'; return hasBg ? { passed: true } : { passed: false, error: 'Beri background-color (misal #1e293b) pada selector .card di style.css.' };`,
      },
      {
        id: 'card-radius',
        label: '.card memiliki border-radius minimal 12px',
        checkFnSource: `const card = document.querySelector('.card'); if (!card) return { passed: false, error: 'Elemen .card tidak ditemukan.' }; const r = parseFloat(getComputedStyle(card).borderTopLeftRadius); return r >= 12 ? { passed: true } : { passed: false, error: 'border-radius .card saat ini ' + r + 'px (minimal 12px).' };`,
      },
      {
        id: 'card-padding',
        label: '.card memiliki padding minimal 16px',
        checkFnSource: `const card = document.querySelector('.card'); if (!card) return { passed: false, error: 'Elemen .card tidak ditemukan.' }; const s = getComputedStyle(card); const pt = parseFloat(s.paddingTop); const pl = parseFloat(s.paddingLeft); return (pt >= 16 && pl >= 16) ? { passed: true } : { passed: false, error: 'Padding .card saat ini atas ' + pt + 'px, kiri ' + pl + 'px (minimal 16px).' };`,
      },
      {
        id: 'btn-style',
        label: '.btn tampil sebagai tombol (padding >= 8px, border-radius > 0, background berwarna)',
        checkFnSource: `const btn = document.querySelector('.btn'); if (!btn) return { passed: false, error: 'Elemen .btn tidak ditemukan.' }; const s = getComputedStyle(btn); const pl = parseFloat(s.paddingLeft); const br = parseFloat(s.borderTopLeftRadius); const hasBg = s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.backgroundImage !== 'none'; if (pl < 8) return { passed: false, error: 'Tambahkan padding kiri/kanan minimal 8px pada .btn.' }; if (br <= 0) return { passed: false, error: 'Tambahkan border-radius > 0 pada .btn.' }; if (!hasBg) return { passed: false, error: 'Tambahkan background-color berwarna pada .btn.' }; return { passed: true };`,
      },
    ],
    validateServerStructure(_html, css) {
      const lower = css.toLowerCase();
      if (!lower.includes('.card') || !lower.includes('.btn')) {
        return 'Selector .card dan .btn harus didefinisikan di style.css.';
      }
      if (!lower.includes('border-radius') || !lower.includes('padding')) {
        return 'Pastikan properti border-radius dan padding tertulis di style.css.';
      }
      return null;
    },
  },
  {
    id: 'css-flexbox-navbar',
    order: 3,
    title: 'Navbar Responsif dengan Flexbox',
    category: 'CSS',
    difficulty: 'Pemula',
    points: 200,
    estimatedMinutes: 15,
    summary: 'Susun logo dan menu navigasi secara sejajar horizontal menggunakan CSS Flexbox.',
    instructions: [
      'Atur .navbar di style.css agar menggunakan display: flex.',
      'Gunakan justify-content: space-between dan align-items: center pada .navbar agar logo berada di kiri dan menu di kanan.',
      'Atur .nav-links agar menggunakan display: flex, gap (misal 16px), dan list-style: none untuk menghilangkan titik daftar.',
      'Pastikan seluruh tautan menu terlihat rapi dalam satu baris horizontal.',
    ],
    hints: [
      '.navbar { display: flex; justify-content: space-between; align-items: center; padding: 16px 24px; background: #1e293b; }',
      '.nav-links { display: flex; gap: 20px; list-style: none; margin: 0; padding: 0; }',
    ],
    starterCode: {
      html: `<header>\n  <nav class="navbar">\n    <div class="logo">WebHack</div>\n    <ul class="nav-links">\n      <li><a href="#soal">Soal</a></li>\n      <li><a href="#rank">Leaderboard</a></li>\n      <li><a href="#panduan">Panduan</a></li>\n    </ul>\n  </nav>\n</header>`,
      css: `body {\n  font-family: system-ui, sans-serif;\n  background: #0f172a;\n  color: #f8fafc;\n  margin: 0;\n}\n\n.navbar {\n  background: #1e293b;\n  padding: 16px 24px;\n  /* Tambahkan Flexbox di sini */\n}\n\n.logo {\n  font-weight: 700;\n  font-size: 1.2rem;\n  color: #22d3ee;\n}\n\n.nav-links {\n  margin: 0;\n  padding: 0;\n  /* Ubah list menjadi menu horizontal */\n}\n\n.nav-links a {\n  color: #e2e8f0;\n  text-decoration: none;\n}`,
      js: `// Fokus soal ini adalah CSS Flexbox.`,
    },
    tests: [
      {
        id: 'navbar-flex',
        label: '.navbar menggunakan display: flex',
        checkFnSource: `const nav = document.querySelector('.navbar'); if (!nav) return { passed: false, error: 'Elemen .navbar tidak ditemukan.' }; const d = getComputedStyle(nav).display; return d === 'flex' ? { passed: true } : { passed: false, error: 'display .navbar saat ini "' + d + '", ubah menjadi flex.' };`,
      },
      {
        id: 'navbar-align',
        label: '.navbar menggunakan justify-content: space-between dan align-items: center',
        checkFnSource: `const nav = document.querySelector('.navbar'); if (!nav) return { passed: false, error: 'Elemen .navbar tidak ditemukan.' }; const s = getComputedStyle(nav); if (s.justifyContent !== 'space-between') return { passed: false, error: 'justify-content .navbar saat ini "' + s.justifyContent + '", ubah menjadi space-between.' }; if (s.alignItems !== 'center') return { passed: false, error: 'align-items .navbar saat ini "' + s.alignItems + '", ubah menjadi center.' }; return { passed: true };`,
      },
      {
        id: 'links-flex',
        label: '.nav-links menggunakan display: flex dan tanpa bullet (list-style: none)',
        checkFnSource: `const ul = document.querySelector('.nav-links'); if (!ul) return { passed: false, error: 'Elemen .nav-links tidak ditemukan.' }; const s = getComputedStyle(ul); if (s.display !== 'flex') return { passed: false, error: 'Atur display: flex pada .nav-links.' }; if (s.listStyleType !== 'none') return { passed: false, error: 'Tambahkan list-style: none pada .nav-links.' }; return { passed: true };`,
      },
      {
        id: 'links-horizontal',
        label: 'Semua item menu tersusun horizontal dalam satu baris',
        checkFnSource: `const items = Array.from(document.querySelectorAll('.nav-links li')); if (items.length < 3) return { passed: false, error: 'Minimal 3 item menu di dalam .nav-links.' }; const firstTop = items[0].getBoundingClientRect().top; const inline = items.every(el => Math.abs(el.getBoundingClientRect().top - firstTop) < 5); return inline ? { passed: true } : { passed: false, error: 'Item menu masih bertumpuk vertikal; pastikan .nav-links memakai display: flex.' };`,
      },
    ],
    validateServerStructure(_html, css) {
      const lower = css.toLowerCase();
      if (!lower.includes('flex') || !lower.includes('space-between')) {
        return 'Pastikan display: flex dan justify-content: space-between digunakan di style.css.';
      }
      return null;
    },
  },
  {
    id: 'js-counter-skor',
    order: 4,
    title: 'Penghitung Skor Interaktif',
    category: 'JavaScript',
    difficulty: 'Pemula',
    points: 250,
    estimatedMinutes: 15,
    summary: 'Gunakan DOM manipulation dan event listener JavaScript untuk membuat tombol tambah skor dan reset.',
    instructions: [
      'Buka tab script.js dan ambil elemen #skor, #btn-tambah, serta #btn-reset menggunakan document.querySelector atau document.getElementById.',
      'Buat variabel let skor = 0;.',
      'Saat tombol #btn-tambah diklik, tambahkan nilai skor sebesar 1 dan perbarui teks pada #skor.',
      'Saat tombol #btn-reset diklik, kembalikan nilai skor menjadi 0 dan perbarui teks pada #skor.',
    ],
    hints: [
      'Gunakan addEventListener("click", () => { ... }) pada masing-masing tombol.',
      'Untuk memperbarui angka di halaman: skorEl.textContent = String(skor);.',
    ],
    starterCode: {
      html: `<main class="counter-box">\n  <h2>Skor Hackathon Tim</h2>\n  <p id="skor">0</p>\n  <div class="actions">\n    <button id="btn-tambah" type="button">+1 Poin</button>\n    <button id="btn-reset" type="button">Reset</button>\n  </div>\n</main>`,
      css: `body {\n  font-family: system-ui, sans-serif;\n  background: #0f172a;\n  color: #f8fafc;\n  display: grid;\n  place-items: center;\n  min-height: 100vh;\n  margin: 0;\n}\n\n.counter-box {\n  background: #1e293b;\n  padding: 28px;\n  border-radius: 16px;\n  text-align: center;\n  min-width: 260px;\n}\n\n#skor {\n  font-size: 3rem;\n  font-weight: 800;\n  color: #34d399;\n  margin: 16px 0;\n}\n\n.actions {\n  display: flex;\n  gap: 12px;\n  justify-content: center;\n}\n\nbutton {\n  padding: 10px 18px;\n  border: none;\n  border-radius: 8px;\n  font-weight: 600;\n  cursor: pointer;\n}\n\n#btn-tambah {\n  background: #10b981;\n  color: #052e16;\n}\n\n#btn-reset {\n  background: #334155;\n  color: #f8fafc;\n}`,
      js: `const skorEl = document.getElementById('skor');\nconst btnTambah = document.getElementById('btn-tambah');\nconst btnReset = document.getElementById('btn-reset');\n\nlet skor = 0;\n\n// Tambahkan event listener klik untuk #btn-tambah dan #btn-reset di bawah ini:\n`,
    },
    tests: [
      {
        id: 'elements-exist',
        label: 'Elemen #skor, #btn-tambah, dan #btn-reset tersedia',
        checkFnSource: `const ok = Boolean(document.getElementById('skor') && document.getElementById('btn-tambah') && document.getElementById('btn-reset')); return ok ? { passed: true } : { passed: false, error: 'Pastikan elemen #skor, #btn-tambah, dan #btn-reset ada di index.html.' };`,
      },
      {
        id: 'initial-zero',
        label: 'Nilai awal #skor adalah 0',
        checkFnSource: `const val = document.getElementById('skor')?.textContent.trim(); return val === '0' ? { passed: true } : { passed: false, error: 'Nilai awal #skor adalah "' + val + '" (seharusnya "0").' };`,
      },
      {
        id: 'increment-works',
        label: 'Klik #btn-tambah 2x mengubah #skor menjadi 2',
        checkFnSource: `const btn = document.getElementById('btn-tambah'); const skor = document.getElementById('skor'); if (!btn || !skor) return { passed: false, error: 'Tombol #btn-tambah tidak ditemukan.' }; btn.click(); btn.click(); const after = skor.textContent.trim(); return after === '2' ? { passed: true } : { passed: false, error: 'Setelah klik #btn-tambah 2x, #skor bernilai "' + after + '" (seharusnya "2").' };`,
      },
      {
        id: 'reset-works',
        label: 'Klik #btn-reset mengembalikan #skor menjadi 0',
        checkFnSource: `const btnR = document.getElementById('btn-reset'); const skor = document.getElementById('skor'); if (!btnR || !skor) return { passed: false, error: 'Tombol #btn-reset tidak ditemukan.' }; btnR.click(); const after = skor.textContent.trim(); return after === '0' ? { passed: true } : { passed: false, error: 'Setelah klik #btn-reset, #skor bernilai "' + after + '" (seharusnya "0").' };`,
      },
    ],
    validateServerStructure(html, _css, js) {
      if (!html.includes('btn-tambah') || !html.includes('btn-reset') || !html.includes('skor')) {
        return 'Elemen #skor, #btn-tambah, dan #btn-reset harus tetap ada di HTML.';
      }
      if (!js.includes('addEventListener') && !js.includes('onclick') && !html.includes('onclick')) {
        return 'Tambahkan event listener klik di script.js untuk menangani tombol.';
      }
      return null;
    },
  },
  {
    id: 'js-validasi-form',
    order: 5,
    title: 'Form Pendaftaran Peserta Hackathon',
    category: 'JavaScript',
    difficulty: 'Menengah',
    points: 300,
    estimatedMinutes: 20,
    summary: 'Tangani submit form dengan preventDefault(), validasi input nama & email, dan tampilkan status di halaman.',
    instructions: [
      'Tambahkan event listener "submit" pada form #form-daftar dan panggil event.preventDefault() agar halaman tidak reload.',
      'Ambil nilai #nama dan #email (gunakan .trim()).',
      'Jika nama kosong atau email tidak mengandung karakter "@", tampilkan pesan error yang jelas pada #pesan-status (tanpa alert()).',
      'Jika valid, tampilkan pesan sukses pada #pesan-status yang mengandung kata "berhasil", "sukses", "terdaftar", atau "diterima".',
    ],
    hints: [
      'form.addEventListener("submit", (event) => { event.preventDefault(); ... });',
      'Cek validitas sederhana: if (!nama || !email.includes("@")) { pesanEl.textContent = "Harap isi nama dan email yang valid."; return; }',
      'Jika lolos validasi: pesanEl.textContent = `Pendaftaran berhasil untuk ${nama}!`;',
    ],
    starterCode: {
      html: `<main class="form-card">\n  <h2>Daftar Mini Hackathon</h2>\n  <form id="form-daftar" novalidate>\n    <label for="nama">Nama Peserta</label>\n    <input id="nama" type="text" placeholder="Contoh: Dika" />\n\n    <label for="email">Email</label>\n    <input id="email" type="email" placeholder="dika@contoh.id" />\n\n    <button type="submit">Kirim Pendaftaran</button>\n  </form>\n  <p id="pesan-status" aria-live="polite"></p>\n</main>`,
      css: `body {\n  font-family: system-ui, sans-serif;\n  background: #0f172a;\n  color: #f8fafc;\n  display: grid;\n  place-items: center;\n  min-height: 100vh;\n  margin: 0;\n}\n\n.form-card {\n  background: #1e293b;\n  padding: 24px;\n  border-radius: 16px;\n  width: 320px;\n}\n\nform {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n\ninput {\n  padding: 10px;\n  border-radius: 8px;\n  border: 1px solid #334155;\n  background: #0f172a;\n  color: #f8fafc;\n}\n\nbutton {\n  margin-top: 8px;\n  padding: 10px;\n  border: none;\n  border-radius: 8px;\n  background: #22d3ee;\n  color: #082f49;\n  font-weight: 700;\n  cursor: pointer;\n}\n\n#pesan-status {\n  margin-top: 12px;\n  min-height: 20px;\n  font-size: 0.92rem;\n}`,
      js: `const form = document.getElementById('form-daftar');\nconst namaInput = document.getElementById('nama');\nconst emailInput = document.getElementById('email');\nconst pesanStatus = document.getElementById('pesan-status');\n\n// Tulis handler submit dan validasi di bawah ini:\n`,
    },
    tests: [
      {
        id: 'form-elements',
        label: 'Form #form-daftar, #nama, #email, dan #pesan-status tersedia',
        checkFnSource: `const ok = Boolean(document.getElementById('form-daftar') && document.getElementById('nama') && document.getElementById('email') && document.getElementById('pesan-status')); return ok ? { passed: true } : { passed: false, error: 'Pastikan elemen form dan #pesan-status tersedia di HTML.' };`,
      },
      {
        id: 'reject-empty',
        label: 'Input kosong menampilkan pesan error di #pesan-status tanpa reload',
        checkFnSource: `const form = document.getElementById('form-daftar'); const nama = document.getElementById('nama'); const email = document.getElementById('email'); const pesan = document.getElementById('pesan-status'); if (!form || !nama || !email || !pesan) return { passed: false, error: 'Elemen form tidak lengkap.' }; nama.value = ''; email.value = 'bukan-email'; const evt = new Event('submit', { cancelable: true, bubbles: true }); form.dispatchEvent(evt); if (!evt.defaultPrevented) return { passed: false, error: 'Panggil event.preventDefault() pada listener submit.' }; if (pesan.textContent.trim().length === 0) return { passed: false, error: 'Isi pesan error pada #pesan-status saat input tidak valid.' }; return { passed: true };`,
      },
      {
        id: 'accept-valid',
        label: 'Input valid menampilkan pesan sukses ("berhasil"/"sukses"/"terdaftar"/"diterima")',
        checkFnSource: `const form = document.getElementById('form-daftar'); const nama = document.getElementById('nama'); const email = document.getElementById('email'); const pesan = document.getElementById('pesan-status'); if (!form || !nama || !email || !pesan) return { passed: false, error: 'Elemen form tidak lengkap.' }; nama.value = ''; email.value = ''; form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); const errText = pesan.textContent.trim(); nama.value = 'Siti'; email.value = 'siti@webhack.id'; form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); const okText = pesan.textContent.trim().toLowerCase(); if (okText === errText.toLowerCase()) return { passed: false, error: 'Pesan sukses tidak berubah dibanding pesan error.' }; return /(berhasil|sukses|terdaftar|diterima)/.test(okText) ? { passed: true } : { passed: false, error: 'Pesan sukses "' + pesan.textContent.trim() + '" belum memuat kata berhasil/sukses/terdaftar.' };`,
      },
    ],
    validateServerStructure(html, _css, js) {
      if (!html.includes('form-daftar') || !html.includes('pesan-status')) {
        return 'Pastikan elemen #form-daftar dan #pesan-status tersedia pada HTML.';
      }
      if (!js.includes('preventDefault')) {
        return 'Gunakan event.preventDefault() pada handler submit di script.js.';
      }
      return null;
    },
  },
  {
    id: 'mini-project-acara',
    order: 6,
    title: 'Landing Page & FAQ Accordion Acara',
    category: 'Mini Project',
    difficulty: 'Menengah',
    points: 400,
    estimatedMinutes: 25,
    summary: 'Proyek akhir pemula: gabungkan HTML, CSS, dan JavaScript untuk membuat halaman acara dan FAQ interaktif.',
    instructions: [
      'Style bagian .hero pada style.css agar memiliki warna latar menonjol dan teks rata tengah (text-align: center).',
      'Atur jawaban .faq-answer agar secara default tersembunyi (display: none), dan tampil saat memiliki kelas .open (misal .faq-item.open .faq-answer { display: block; }).',
      'Di script.js, tambahkan event listener klik pada setiap tombol .faq-question sehingga saat diklik dapat membuka/menutup jawaban .faq-answer pada item tersebut.',
      'Pastikan klik pertama membuka jawaban dan klik kedua menutupnya kembali.',
    ],
    hints: [
      'Di CSS: .faq-answer { display: none; } dan .faq-item.open .faq-answer { display: block; }.',
      'Di JS: document.querySelectorAll(".faq-item").forEach((item) => { const btn = item.querySelector(".faq-question"); btn.addEventListener("click", () => item.classList.toggle("open")); });',
    ],
    starterCode: {
      html: `<main class="event-page">\n  <section class="hero">\n    <h1>WebHack Pemula 2026</h1>\n    <p>Belajar membangun website modern bersama mentor dan komunitas.</p>\n  </section>\n\n  <section class="faq">\n    <h2>Pertanyaan Umum (FAQ)</h2>\n    <div class="faq-item">\n      <button class="faq-question" type="button">Apakah pemula boleh ikut?</button>\n      <div class="faq-answer">Tentu! Semua tantangan disiapkan khusus untuk pemula.</div>\n    </div>\n    <div class="faq-item">\n      <button class="faq-question" type="button">Apakah perlu instal aplikasi berat?</button>\n      <div class="faq-answer">Tidak perlu, cukup browser dan koneksi internet.</div>\n    </div>\n  </section>\n</main>`,
      css: `body {\n  font-family: system-ui, sans-serif;\n  background: #090d16;\n  color: #f8fafc;\n  margin: 0;\n  padding: 24px;\n}\n\n.event-page {\n  max-width: 640px;\n  margin: 0 auto;\n}\n\n.hero {\n  padding: 32px 20px;\n  border-radius: 16px;\n  margin-bottom: 24px;\n  /* Beri warna background dan text-align center pada .hero */\n}\n\n.faq-item {\n  background: #1e293b;\n  border-radius: 12px;\n  margin-bottom: 12px;\n  overflow: hidden;\n}\n\n.faq-question {\n  width: 100%;\n  text-align: left;\n  background: transparent;\n  color: #f8fafc;\n  border: none;\n  padding: 16px;\n  font-weight: 600;\n  cursor: pointer;\n}\n\n.faq-answer {\n  padding: 0 16px 16px;\n  color: #cbd5e1;\n  /* Sembunyikan jawaban secara default & tampilkan saat dibuka */\n}`,
      js: `// Buat FAQ accordion interaktif: klik .faq-question untuk membuka/menutup .faq-answer\n`,
    },
    tests: [
      {
        id: 'hero-styled',
        label: '.hero memiliki background berwarna dan text-align: center',
        checkFnSource: `const hero = document.querySelector('.hero'); if (!hero) return { passed: false, error: 'Elemen .hero tidak ditemukan.' }; const s = getComputedStyle(hero); const hasBg = s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.backgroundImage !== 'none'; if (!hasBg) return { passed: false, error: 'Tambahkan background berwarna pada .hero.' }; if (s.textAlign !== 'center') return { passed: false, error: 'Atur text-align: center pada .hero.' }; return { passed: true };`,
      },
      {
        id: 'faq-count',
        label: 'Terdapat minimal 2 item .faq-item lengkap dengan pertanyaan dan jawaban',
        checkFnSource: `const items = document.querySelectorAll('.faq-item'); const ok = items.length >= 2 && Array.from(items).every(i => i.querySelector('.faq-question') && i.querySelector('.faq-answer')); return ok ? { passed: true } : { passed: false, error: 'Pastikan minimal ada 2 .faq-item berisi .faq-question dan .faq-answer.' };`,
      },
      {
        id: 'faq-initially-hidden',
        label: 'Jawaban .faq-answer tersembunyi sebelum diklik',
        checkFnSource: `const answers = document.querySelectorAll('.faq-answer'); if (answers.length < 2) return { passed: false, error: 'Elemen .faq-answer kurang dari 2.' }; const hiddenAll = Array.from(answers).every(a => getComputedStyle(a).display === 'none' || a.hidden || parseFloat(getComputedStyle(a).height) === 0); return hiddenAll ? { passed: true } : { passed: false, error: 'Tambahkan display: none pada .faq-answer di style.css.' };`,
      },
      {
        id: 'faq-toggle',
        label: 'Klik .faq-question membuka jawaban dan klik ulang menutupnya',
        checkFnSource: `const item = document.querySelector('.faq-item'); const btn = item?.querySelector('.faq-question'); const ans = item?.querySelector('.faq-answer'); if (!btn || !ans) return { passed: false, error: 'Tombol .faq-question atau .faq-answer tidak ditemukan.' }; const isOpen = () => getComputedStyle(ans).display !== 'none' && !ans.hidden; btn.click(); const opened = isOpen(); btn.click(); const closed = !isOpen(); if (!opened) return { passed: false, error: 'Klik pertama pada .faq-question belum menampilkan .faq-answer.' }; if (!closed) return { passed: false, error: 'Klik kedua pada .faq-question belum menutup .faq-answer kembali.' }; return { passed: true };`,
      },
    ],
    validateServerStructure(html, css, js) {
      if (!html.includes('faq-item') || !html.includes('faq-question') || !html.includes('faq-answer')) {
        return 'Elemen .faq-item, .faq-question, dan .faq-answer harus tersedia di HTML.';
      }
      if (!css.toLowerCase().includes('.hero')) {
        return 'Pastikan selector .hero diberi gaya pada style.css.';
      }
      if (!js.includes('addEventListener') && !js.includes('onclick')) {
        return 'Tambahkan logika klik di script.js untuk membuka/menutup FAQ.';
      }
      return null;
    },
  },
];

export function getChallengeById(id) {
  return CHALLENGES.find((c) => c.id === id) ?? null;
}

export function serializeChallengeSummary(challenge, submission) {
  return {
    id: challenge.id,
    order: challenge.order,
    title: challenge.title,
    category: challenge.category,
    difficulty: challenge.difficulty,
    points: challenge.points,
    estimatedMinutes: challenge.estimatedMinutes,
    summary: challenge.summary,
    status: submission?.status ?? 'unstarted',
    earnedScore: submission?.status === 'solved' ? submission.score : 0,
    totalTests: challenge.tests.length,
    passedTests: submission?.passed_tests ?? 0,
  };
}

export function serializeChallengeDetail(challenge, submission) {
  return {
    id: challenge.id,
    order: challenge.order,
    title: challenge.title,
    category: challenge.category,
    difficulty: challenge.difficulty,
    points: challenge.points,
    estimatedMinutes: challenge.estimatedMinutes,
    summary: challenge.summary,
    instructions: challenge.instructions,
    hints: challenge.hints,
    starterCode: challenge.starterCode,
    tests: challenge.tests.map(({ id, label, checkFnSource }) => ({
      id,
      label,
      checkFnSource,
    })),
    submission: submission
      ? {
          status: submission.status,
          htmlCode: submission.html_code,
          cssCode: submission.css_code,
          jsCode: submission.js_code,
          passedTests: submission.passed_tests,
          totalTests: submission.total_tests,
          score: submission.score,
          updatedAt: submission.updated_at,
          solvedAt: submission.solved_at,
        }
      : null,
  };
}
