/**
 * PlanForge - PRD & Task List Studio
 * Client-side PRD & Task List Generator with Multi-Project, Live AI & Interactive Kanban Board
 */

import { synthesizeContextualPRDAndTasks } from './synthesizer.js';
import { evaluatePRDQuality } from './quality-scorer.js';

const STORAGE_KEY = 'planforge_studio_v2';

const WIZARD_STEPS = [
  {
    id: 'idea',
    kicker: 'Langkah 1 dari 5',
    title: 'Apa ide aplikasi atau website yang mau kamu buat?',
    desc: 'Tulis secara santai dan ringkas. Belum perlu sempurna, ceritakan apa yang ada di pikiranmu.',
    placeholder: 'Contoh: Saya ingin membuat aplikasi kasir dan pencatatan stok sederhana untuk pemilik warkop / kedai kopi, bisa input menu, catat transaksi harian, dan kirim rekap ke WhatsApp.'
  },
  {
    id: 'audience',
    kicker: 'Langkah 2 dari 5',
    title: 'Siapa pengguna utama & masalah terbesar mereka?',
    desc: 'Siapa yang akan memakai produk ini setiap hari dan kendala apa yang mereka alami saat ini?',
    placeholder: 'Contoh: Pemilik kedai kopi mikro (1-2 cabang). Masalah: pencatatan nota kertas sering hilang, tidak tahu sisa biji kopi & susu, dan repot hitung omzet akhir hari.'
  },
  {
    id: 'features',
    kicker: 'Langkah 3 dari 5',
    title: 'Fitur wajib apa yang harus ada di versi pertama (MVP)?',
    desc: 'Tulis satu baris per modul fitur. Bisa tambahkan sub-fitur dengan tanda titik dua (:).',
    placeholder: 'Contoh:\nLayar Kasir: Cari & Pilih Produk, Keranjang Belanja, Pembayaran & Kembalian\nKatalog Produk: Daftar Produk, Tambah Produk, Ubah & Hapus\nRiwayat Transaksi: Daftar Transaksi, Detail Transaksi, Filter\nStok Barang: Stok Masuk, Peringatan Stok Menipis\nLaporan Penjualan: Ringkasan Harian, Produk Terlaris'
  },
  {
    id: 'tech',
    kicker: 'Langkah 4 dari 5',
    title: 'Teknologi atau platform apa yang ingin kamu gunakan?',
    desc: 'Apakah web app responsif, mobile, atau punya preferensi tech stack tertentu?',
    placeholder: 'Contoh: Web responsif mobile-friendly. Tech stack rekomendasi: Next.js + Tailwind CSS + Supabase (atau SQLite lokal jika offline).'
  },
  {
    id: 'constraints',
    kicker: 'Langkah 5 dari 5',
    title: 'Apakah ada batasan waktu, anggaran, atau aturan khusus?',
    desc: 'Misal: target selesai dibangun bareng AI coding dalam 1-2 minggu, atau harus ringan dibuka di HP spek rendah.',
    placeholder: 'Contoh: Harus siap dalam 7 hari kerja bareng AI coding agent (Cursor/Windsurf), navigasi simpel 1 layar tanpa animasi berat.'
  }
];

const TEMPLATES = [
  {
    name: 'Kasir Warkop & Stok',
    idea: 'Aplikasi kasir (POS) mobile-friendly untuk kedai kopi dan warkop dengan pencatatan stok bahan baku dan laporan harian ringkas via WhatsApp.',
    audience: 'Pemilik dan barista kedai kopi kecil yang ingin beralih dari nota kertas manual ke pencatatan digital cepat.',
    features: 'Layar Kasir: Cari & Pilih Produk, Keranjang Belanja, Pembayaran & Kembalian\nKatalog Menu: Daftar Minuman & Makanan, Varian Rasa & Ukuran, Update Harga\nStok Bahan: Pengurangan Stok Otomatis, Peringatan Biji Kopi Menipis, Stok Masuk\nLaporan Harian: Rekap Omzet Shift, Produk Terlaris, Share ke WhatsApp Pemilik',
    tech: 'Web Mobile First (PWA), Next.js / React, Tailwind CSS, Supabase / LocalStorage offline-first.',
    constraints: 'Harus bisa dipakai di HP smartphone layar kecil, proses checkout tidak boleh lebih dari 3 klik.'
  },
  {
    name: 'Freelancer Invoice & CRM',
    idea: 'SaaS micro untuk freelancer mengelola proyek, klien, pembuatan invoice otomatis dalam format PDF, serta pelacak status pembayaran.',
    audience: 'Freelance desainer, developer, dan konsultan yang butuh cara rapi menagih klien tanpa ribet.',
    features: 'Katalog Klien: Daftar Klien & Kontak, Catatan Brief Proyek, Riwayat Tagihan\nGenerator Invoice: Form Tagihan Cepat, Pilihan Logo & Pajak, Unduh File PDF\nPelacak Pembayaran: Status Invoice (Draft, Terkirim, Lunas), Notifikasi Jatuh Tempo\nDashboard Keuangan: Kalkulator Pendapatan Bulanan, Grafik Pembayaran, Rekap Pajak',
    tech: 'Fullstack Next.js App Router, Tailwind CSS, Prisma/PostgreSQL, PDF-lib.',
    constraints: 'Deploy gratisan di Vercel, tampilan bersih minimalis ala modern indie hacker SaaS.'
  },
  {
    name: 'AI Daily Habit Tracker',
    idea: 'Aplikasi habit tracker minimalis dengan gamifikasi poin, streak harian, dan ringkasan insight kebiasaan yang dianalisis oleh AI.',
    audience: 'Profesional muda dan pelajar yang ingin menjaga rutinitas produktif harian tanpa distraksi.',
    features: 'Checklist Harian: Daftar Kebiasaan Pagi/Siang/Malam, Checkmark Instan, Urutan Prioritas\nPelacak Streak: Grafik Konsistensi 30 Hari, Rekor Hari Berturut-turut, Status Streak\nSistem Gamifikasi: Poin Setiap Selesai, Badge Pencapaian, Level Produktivitas\nAI Insight: Evaluasi Rutinitas Mingguan, Saran Motivasi Personal, Rekomendasi Jadwal',
    tech: 'React / Vite, Tailwind CSS, Lucide Icons, LocalStorage sync + OpenAI/Gemini API via Cloudflare Worker.',
    constraints: 'Interaksi cepat instan (optimistic UI), tema gelap (dark mode default), waktu muat di bawah 1 detik.'
  }
];

const STARTER_CODEBASES = [
  {
    id: 'starter-saas',
    name: 'SaaS Boilerplate',
    version: 'v1.2.0',
    badge: 'Gratis',
    desc: 'Template Vibecoding untuk membuat SAAS dilengkapi dengan tech stack modern hingga autentikasi & pembayaran.',
    tags: ['Next.js 15', 'Node.js', 'Prisma', 'PostgreSQL', 'Docker'],
    defaultTech: 'Next.js 15 App Router, Tailwind CSS, Prisma ORM, PostgreSQL, Docker, Auth.js.'
  },
  {
    id: 'starter-mobile',
    name: 'Starter Mobile Monorepo',
    version: 'v1.0.4',
    badge: 'Gratis',
    desc: 'Starter aplikasi HP (Android & iOS) siap dikembangkan dengan AI: Expo + Express API + PostgreSQL dalam satu monorepo, sudah ada login dan test.',
    tags: ['Expo (React Native)', 'Express.js', 'PostgreSQL', 'Docker'],
    defaultTech: 'Expo (React Native), NativeWind, Express.js REST API, PostgreSQL, Docker monorepo.'
  },
  {
    id: 'starter-tanstack',
    name: 'Starter TanStack Start',
    version: 'v0.9.5',
    badge: 'Gratis',
    desc: 'Template Fullstack ultra-cepat dengan typesafe router, server functions, dan arsitektur modular production-ready.',
    tags: ['TanStack Start', 'TypeScript', 'Node.js', 'PostgreSQL', 'Docker'],
    defaultTech: 'TanStack Start, TanStack Router/Query, TypeScript, Node.js runtime, PostgreSQL, Docker.'
  },
  {
    id: 'starter-ai',
    name: 'AI Agent & LLM Wrapper',
    version: 'v1.1.0',
    badge: 'Gratis',
    desc: 'Starter kit aplikasi AI dengan antarmuka streaming chat, tool calling, memory history, dan integrasi vector database.',
    tags: ['Next.js', 'FastAPI / Python', 'Supabase Vector', 'Tailwind CSS'],
    defaultTech: 'Next.js 15, FastAPI, LangChain / Vercel AI SDK, Supabase pgvector, Tailwind CSS.'
  },
  {
    id: 'starter-pos',
    name: 'Starter Next.js Fullstack',
    version: 'v1.0.0',
    badge: 'Gratis',
    desc: 'Template Fullstack application production-ready dengan database relasional dan container Docker.',
    tags: ['Next.js', 'Node.js', 'PostgreSQL', 'Docker'],
    defaultTech: 'Next.js 15, React, Node.js, PostgreSQL, Docker container.'
  }
];

// Helper: Escape HTML
function esc(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function uid() {
  return 'proj_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

// Ensure task has status ('todo' | 'in_progress' | 'done')
function getTaskStatus(t) {
  if (t.status) return t.status;
  return t.completed ? 'done' : 'todo';
}

function normalizeTask(t) {
  const status = getTaskStatus(t);
  return {
    ...t,
    status: status,
    completed: status === 'done'
  };
}

// Default initial state
function createNewProject(name = 'Proyek Baru', idea = '') {
  return {
    id: uid(),
    name: name,
    ideaInput: idea,
    selectedStarter: null,
    answers: {
      idea: idea,
      audience: '',
      features: '',
      tech: '',
      constraints: ''
    },
    prd: null,
    tasks: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

function getDefaultState() {
  const initialProject = createNewProject('Proyek Perdana');
  return {
    view: 'home', // 'home' | 'wizard' | 'workspace'
    modal: null,  // null | 'projects' | 'settings' | 'loading'
    wizardStep: 0,
    activeProjectId: initialProject.id,
    projects: [initialProject],
    activeTab: 'prd', // 'prd' | 'tasks'
    taskView: 'kanban', // 'kanban' | 'list'
    taskFilter: 'all',  // 'all' | 'pending' | 'completed'
    serverStatus: null, // { status: 'ok', serverAI: boolean, provider: string }
    aiConfig: {
      provider: 'gemini', // 'gemini' | 'openai' | 'groq'
      apiKey: '',
      model: 'gemini-3.5-flash-lite'
    }
  };
}

// Load & Save
let state = (() => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw);
    return { ...getDefaultState(), ...parsed };
  } catch (e) {
    return getDefaultState();
  }
})();

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getActiveProject() {
  let proj = state.projects.find(p => p.id === state.activeProjectId);
  if (!proj) {
    if (state.projects.length === 0) {
      proj = createNewProject();
      state.projects.push(proj);
    } else {
      proj = state.projects[0];
    }
    state.activeProjectId = proj.id;
  }
  // Ensure tasks are normalized
  if (Array.isArray(proj.tasks)) {
    proj.tasks = proj.tasks.map(normalizeTask);
  } else {
    proj.tasks = [];
  }
  return proj;
}

// Built-in contextual generator (Deep Domain Synthesis & Custom Feature Parsing)
function generateRuleBasedPRDAndTasks(idea, answers = {}) {
  const customFeat = (answers.features || '').trim();
  if (customFeat && customFeat !== 'Fitur utama aplikasi') {
    return parseCustomFeaturesPRDAndTasks(idea, answers);
  }
  return synthesizeContextualPRDAndTasks(idea, answers);
}

function parseCustomFeaturesPRDAndTasks(idea, answers = {}) {
  const proj = getActiveProject();
  const starter = proj?.selectedStarter;
  const cleanIdea = idea || answers.idea || 'Aplikasi Web Inovatif';
  const audience = answers.audience || 'Pengguna umum dan profesional yang membutuhkan efisiensi.';
  const rawFeatures = answers.features || 'Layar Utama: Dashboard & Menu Navigasi\nFungsionalitas Inti: Pemrosesan Data & Validasi\nLaporan & Rekap: Ringkasan Metrik & Ekspor';
  const tech = answers.tech || (starter ? starter.defaultTech : 'Web Responsif modern (React / Next.js, Tailwind CSS, TypeScript).');

  // Parse feature lines: can be "FeatureName: sub1, sub2, sub3" or simple "FeatureName"
  const rawLines = rawFeatures
    .split(/[\n;]/)
    .map(l => l.replace(/^[-*•\d.]+\s*/, '').trim())
    .filter(Boolean);

  const featureParsed = rawLines.map((line, idx) => {
    let name = line;
    let subs = [];
    if (line.includes(':')) {
      const parts = line.split(':');
      name = parts[0].trim();
      subs = parts[1].split(',').map(s => s.trim()).filter(Boolean);
    }
    if (!subs.length) {
      subs = [
        `Tampilan UI & Komponen ${name}`,
        `Logika Proses & Interaksi Data ${name}`,
        `Validasi & Penyimpanan ${name}`
      ];
    }
    return {
      phaseNum: idx + 1,
      phaseName: `Fase ${idx + 1}: ${name}`,
      name,
      subs
    };
  });

  if (featureParsed.length === 0) {
    featureParsed.push(
      { phaseNum: 1, phaseName: 'Fase 1: Layar & Dashboard Utama', name: 'Layar & Dashboard Utama', subs: ['Komponen Dashboard', 'Navigasi Nav & Shell', 'Form Input Data'] },
      { phaseNum: 2, phaseName: 'Fase 2: Fungsionalitas Inti', name: 'Fungsionalitas Inti', subs: ['Logika Pemrosesan Data', 'Manajemen State & Validasi', 'Filter & Pencarian'] },
      { phaseNum: 3, phaseName: 'Fase 3: Laporan & Ekspor', name: 'Laporan & Ekspor', subs: ['Ringkasan Metrik Harian', 'Ekspor File / Share', 'Pengaturan Profil'] }
    );
  }

  const featureListNames = featureParsed.map(f => f.name);

  const prd = {
    '1. Ringkasan Eksekutif & Value Proposition': 
`**Visi Produk:**
${cleanIdea}

**Value Proposition:**
Menyediakan solusi digital yang cepat, terfokus, dan bebas hambatan bagi ${audience}. Produk ini dirancang khusus untuk memotong proses manual yang rumit menjadi alur kerja yang intuitif dan selesai dalam beberapa sentuhan.

**Target Keberhasilan MVP:**
1. Pengguna dapat menyelesaikan alur kerja utama dari awal hingga akhir tanpa hambatan teknis.
2. Waktu respons aplikasi cepat (< 1.5 detik) dan responsif di seluruh perangkat.
3. Kebutuhan dasar pengguna terselesaikan sepenuhnya pada versi pertama tanpa bergantung pada fitur rumit yang tidak esensial.`,

    '2. Target Pengguna, Persona & Problem Statement':
`**Target Pengguna Utama:**
${audience}

**User Persona:**
- **Peran:** Pengguna operasional / pengambil keputusan harian.
- **Karakteristik:** Membutuhkan solusi praktis tanpa kurva belajar yang tinggi, terbiasa dengan aplikasi smartphone modern, dan mengutamakan kecepatan eksekusi tugas.
- **Tujuan Utama (Goal):** Menyelesaikan pencatatan, pemantauan, dan pelaporan dengan akurat dalam waktu sesingkat mungkin.

**Problem Statement:**
Saat ini pengguna menghadapi kendala proses kerja yang tercecer, lambat, atau masih mengandalkan cara manual yang rawan kesalahan. Solusi yang ada di pasar kerap terlalu mahal, kompleks, atau tidak sesuai dengan kebutuhan spesifik di lapangan.

**Kebutuhan Pokok Pengguna:**
- Antarmuka yang bersih tanpa kurva belajar yang tinggi.
- Kemampuan akses cepat dan andal, baik melalui smartphone maupun komputer kerja.
- Keamanan data dan kejelasan status pada setiap aksi yang dilakukan.`,

    '3. Ruang Lingkup MVP (In-Scope vs Out-of-Scope)':
`**Dalam Cakupan (In-Scope untuk MVP v1.0):**
${featureListNames.map(f => `- [x] Implementasi modul: ${f}`).join('\n')}
- Sistem penyimpanan data andal dan validasi form terpadu.
- Tampilan antarmuka adaptif (mobile-friendly & desktop layout).
- Penanganan error (*error states*) dan tampilan data kosong (*empty states*).
- Ekspor dokumen ke format Word (.doc), cetak PDF, dan Markdown.

**Di Luar Cakupan (Out-of-Scope / Tahap v2.0):**
- Sistem subscription multi-tier dan payment gateway otomatis tingkat lanjut.
- Integrasi pihak ketiga yang belum mendesak.
- Fitur kolaborasi tim multi-pengguna dengan role permission yang kompleks.
- Pengaturan kustomisasi tema yang berlebihan.`,

    '4. Spesifikasi Kebutuhan Fungsional (Functional Requirements - FR)':
featureParsed.map((f, i) => {
  const frId = `FR-${String(i + 1).padStart(3, '0')}`;
  return `### ${frId}: ${f.name}
- **Nama Kebutuhan:** ${f.name}
- **Prioritas:** P0 (Krusial untuk MVP)
- **Aktor:** Pengguna Utama, Sistem
- **Prekondisi:** Pengguna membuka modul ${f.name} dan sistem dalam kondisi siap menerima masukan.
- **Rincian Sub-Fitur:**
${f.subs.map(s => `  * ${s}`).join('\n')}
- **Masukan (Input) & Validasi:**
  * Pengguna memasukkan data melalui formulir interaktif.
  * Validasi wajib: field tidak boleh kosong, sanitasi karakter berbahaya, format tipe data sesuai.
- **Logika & Pemrosesan (Business Logic):**
  1. Sistem memverifikasi validitas data masukan secara reaktif di sisi klien.
  2. Sistem memperbarui state memori dan memicu penyimpanan data persisten.
  3. Sistem memicu kalkulasi atau penyesuaian status data terkait secara otomatis.
- **Keluaran (Output) & Umpan Balik:**
  * Pembaruan antarmuka visual seketika (*optimistic UI*).
  * Menampilkan pesan konfirmasi keberhasilan aksi kepada pengguna.
- **Penanganan Kasus Error (Error Scenarios):**
  * Jika input tidak valid, tampilkan pesan peringatan kontekstual di bawah field terkait.
  * Jika terjadi kendala penyimpanan, sistem menjaga integritas data dan menyediakan tombol coba lagi (*retry*).`;
}).join('\n\n'),

    '5. Kebutuhan Non-Fungsional (Non-Functional Requirements - NFR)':
`**NFR-PERF (Kinerja & Waktu Respons):**
- **NFR-PERF-01:** First Contentful Paint (FCP) berada di bawah 1.5 detik pada koneksi internet standar (4G).
- **NFR-PERF-02:** Responsivitas interaksi tombol, drag & drop, dan input form di bawah 100 milidetik (60 FPS rendering).

**NFR-SEC (Keamanan & Integritas Data):**
- **NFR-SEC-01:** Seluruh data masukan disanitasi terhadap potensi kerentanan Cross-Site Scripting (XSS).
- **NFR-SEC-02:** Kunci API atau kredensial disimpan secara terisolasi pada browser lokal dan tidak dipublikasikan ke server luar.

**NFR-REL (Keandalan & Ketahanan):**
- **NFR-REL-01:** Sistem mendukung auto-save instan sehingga tidak terjadi kehilangan data saat browser ditutup mendadak.
- **NFR-REL-02:** Aplikasi dapat beroperasi secara offline menggunakan data lokal yang tersimpan.

**NFR-UX (Usabilitas & Aksesibilitas):**
- **NFR-UX-01:** Layout adaptif penuh tanpa sideways horizontal scroll pada resolusi Mobile (390px), Tablet (768px), dan Desktop (1440px).
- **NFR-UX-02:** Rasio kontras teks memenuhi standar WCAG 2.1 Level AA untuk kenyamanan mata pengguna.`,

    '6. Model Data & Skema Entitas':
`Berikut adalah skema data pokok untuk entitas inti pada aplikasi:

**1. Entitas: Proyek (Project)**
- \`id\`: String (UUID v4) - Kunci primer unik
- \`name\`: String - Nama produk / proyek
- \`ideaInput\`: Text - Ringkasan ide asli pengguna
- \`answers\`: Object - Kumpulan jawaban parameter spesifikasi produk
- \`prd\`: Object - Seluruh konten dokumen PRD yang terstruktur
- \`tasks\`: Array of Objects - Daftar task implementasi yang terasosiasi
- \`createdAt\`: ISO 8601 String - Waktu pembuatan proyek
- \`updatedAt\`: ISO 8601 String - Waktu pembaruan terakhir

**2. Entitas: Task Item**
- \`id\`: String - ID unik task (format: \`t-[timestamp]\`)
- \`phase\`: String - Modul / Fase pengerjaan (contoh: \`Fase 1: Layar Kasir\`)
- \`title\`: String - Judul spesifik tugas implementasi
- \`desc\`: Text - Rincian instruksi teknis untuk AI / Developer
- \`status\`: Enum (\`'todo'\` | \`'in_progress'\` | \`'done'\`) - Status progres
- \`completed\`: Boolean - Penanda status selesai

**Integritas & Hubungan Data:**
- Relasi One-to-Many antara Proyek dan Task.
- Penghapusan atau pembaruan proyek secara otomatis menjaga konsistensi task list terkait.`,

    '7. Rekomendasi Arsitektur Sistem & Spesifikasi API':
`**Rekomendasi Arsitektur Teknologi:**
${tech}

**Komponen Arsitektur:**
- **Frontend Layer:** Komponen UI modular dengan arsitektur reaktif dan styling utility-first untuk kecepatan load maksimal.
- **State Layer:** Single source of truth dengan sinkronisasi dua arah ke persistent storage.
- **Backend / Data Layer:** REST API atau serverless function terhubung ke database terkelola (PostgreSQL / Supabase / SQLite).

**Spesifikasi Kontrak Endpoint API (Bila Dihubungkan ke Server):**
- \`GET /api/v1/projects\` -> Mengambil daftar seluruh proyek aktif (Status 200 OK).
- \`POST /api/v1/projects\` -> Membuat proyek baru dengan payload JSON tervalidasi (Status 201 Created).
- \`GET /api/v1/projects/:id\` -> Mengambil detail PRD dan Task List proyek tertentu (Status 200 OK).
- \`PUT /api/v1/projects/:id\` -> Memperbarui spesifikasi PRD atau daftar task (Status 200 OK).
- \`DELETE /api/v1/projects/:id\` -> Menghapus proyek dan dependensinya secara aman (Status 204 No Content).`,

    '8. Alur Pengguna (User Flow) & Penanganan Kasus Ekstrem':
`**Alur Pengguna Standar (Happy Path):**
1. **Akses Awal (Entry):** Pengguna membuka aplikasi dan langsung melihat status produk atau ringkasan Peta Fitur.
2. **Eksplorasi & Modifikasi:** Pengguna memeriksa kartu fitur, mencentang task yang selesai, atau menambahkan modul baru.
3. **Penyimpanan Instan:** Setiap perubahan tersimpan otomatis tanpa perlu tombol save manual.
4. **Distribusi & Ekspor:** Pengguna mengunduh dokumen dalam format Word (.doc), cetak PDF, atau menyalin Markdown untuk disinkronkan ke AI Coding Agent.

**Penanganan Kasus Ekstrem (Edge Cases):**
- **Data Kosong (Empty State):** Jika daftar task kosong, sistem menampilkan instruksi panduan yang jelas untuk mulai menambahkan fitur.
- **Karakter Panjang (Overflow Text):** Judul dan deskripsi panjang dipotong rapi (*text-overflow: ellipsis*) dengan tooltip agar layout tidak rusak.
- **Offline / Gangguan Jaringan:** Aplikasi tetap dapat digunakan sepenuhnya secara lokal tanpa ketergantungan koneksi internet.`,

    '9. Kriteria Penerimaan & Checklist Rilis (Definition of Done)':
`- [ ] Seluruh skenario pada FR-001 hingga FR-${String(featureParsed.length).padStart(3, '0')} dapat dieksekusi tanpa error fungsional.
- [ ] Pengujian responsivitas pada resolusi 390px, 768px, dan 1440px terbukti bebas kendala horizontal scrollbar.
- [ ] Fitur checklist pada Peta Fitur dan Papan Kanban tersinkronisasi 100% dua arah.
- [ ] Fitur ekspor Word (.doc) menghasilkan dokumen yang terformat rapi saat dibuka di Microsoft Word / Google Docs.
- [ ] Fitur cetak PDF menghasilkan tata letak bersih tanpa elemen navigasi website yang mengganggu.`
  };

  const tasks = [];
  let taskCounter = 1;

  // Add setup task
  tasks.push({
    id: `t-${taskCounter++}`,
    phase: 'Fase 0: Setup & Scaffold Proyek',
    title: 'Inisialisasi repositori dan konfigurasi dependensi dasar',
    desc: `Setup environment proyek dengan stack: ${tech}.`,
    status: 'todo',
    completed: false
  });

  // For each feature module, add its sub-tasks under its own phase
  featureParsed.forEach(f => {
    f.subs.forEach(sub => {
      tasks.push({
        id: `t-${taskCounter++}`,
        phase: f.phaseName,
        title: sub,
        desc: `Implementasikan antarmuka dan alur kerja untuk "${sub}" pada modul ${f.name}.`,
        status: 'todo',
        completed: false
      });
    });
  });

  // Add finishing phase
  tasks.push({
    id: `t-${taskCounter++}`,
    phase: 'Fase Akhir: UI Polish & Testing',
    title: 'Validasi form, penanganan error & uji responsivitas mobile',
    desc: 'Pastikan seluruh input divalidasi dan tampilan tidak meluber di HP smartphone.',
    status: 'todo',
    completed: false
  });

  return { prd, tasks };
}

// Live AI Caller (Backend Proxy Server / Direct Gemini / OpenAI / Groq)
async function callLiveAI(idea, answers = {}) {
  const proj = getActiveProject();
  const referenceUrl = answers.referenceUrl || proj.referenceUrl || '';

  // 1. Coba panggil Backend Server terlebih dahulu jika tersedia (Zero Client Key needed)
  try {
    const serverRes = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idea, answers, referenceUrl })
    });
    if (serverRes.ok) {
      const data = await serverRes.json();
      if (data && data.success && data.prd && Array.isArray(data.tasks)) {
        data.tasks = data.tasks.map(normalizeTask);
        proj.lastMeta = {
          engine: data.engine || data.model || (data.synthesized ? 'ml-rag-architect' : 'cloud-ai'),
          mlAnalysis: data.mlAnalysis || null,
          analyzedLinks: data.analyzedLinks || []
        };
        if (Array.isArray(data.analyzedLinks)) {
          const okLinks = data.analyzedLinks.filter(l => l.ok);
          if (okLinks.length > 0) {
            showToast(`Berhasil membaca ${okLinks.length} link referensi untuk konteks AI.`);
          }
        }
        return data;
      }
      if (data && !data.success && data.error) {
        console.info('Server AI note:', data.error);
        if (!state.aiConfig.apiKey) {
          showToast(`Server Note: ${data.error}`);
        }
      }
    }
  } catch (err) {
    // Backend offline atau static file:// mode
  }

  // 2. Jika Backend tidak ada/tidak punya key, periksa API Key client-side
  const { provider, apiKey, model } = state.aiConfig;
  if (!apiKey || !apiKey.trim()) {
    return generateRuleBasedPRDAndTasks(idea, answers);
  }

  let linkPromptSection = '';
  const hasUrl = /https?:\/\/[^\s]+/i.test(`${referenceUrl} ${idea} ${answers.idea || ''}`);
  if (hasUrl) {
    try {
      const linkRes = await fetch('/api/fetch-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: referenceUrl, text: `${idea} ${answers.idea || ''}` })
      });
      if (linkRes.ok) {
        const linkData = await linkRes.json();
        const validLinks = (linkData.links || []).filter(l => l.ok);
        if (validLinks.length > 0) {
          linkPromptSection = `\n\nKONTEKS LINK REFERENSI YANG DIBACA OTOMATIS:\n${validLinks.map((l, idx) =>
            `[Link ${idx + 1}] ${l.url}\n- Judul: ${l.title}\n- Deskripsi: ${l.description || '-'}\n- Heading Utama: ${l.headings || '-'}\n- Ringkasan Konten: ${l.excerpt}`
          ).join('\n\n')}`;
        }
      }
    } catch {}
  }

  const prompt = `Anda adalah seorang Senior Product Manager & Software Architect kelas dunia.
Tugas Anda adalah merumuskan PRD (Product Requirements Document) komprehensif dan Task List siap garap untuk AI Coding Agent (Cursor, Windsurf, Claude Code) dalam bahasa Indonesia.

DATA INPUT:
Ide Produk: ${idea || answers.idea}
Target Pengguna: ${answers.audience || 'Pengguna spesifik yang relevan dengan domain produk ini'}
Fitur yang Diinginkan: ${answers.features || 'Rancang 5-7 modul fitur esensial yang wajib ada untuk produk ini'}
Tech Stack: ${answers.tech || 'Modern Web Stack (Next.js/React, Tailwind CSS, Supabase)'}
Batasan: ${answers.constraints || 'MVP selesai dalam 1-2 minggu'}${linkPromptSection}

PANDUAN MUTLAK:
1. SINKRONISASI KONTEKS: Seluruh isi dokumen PRD dan Task List HARUS 100% spesifik dan relevan dengan konteks ide "${idea || answers.idea}" serta konteks link referensi (jika ada). JANGAN PERNAH membuat teks generik atau mencampuradukkan domain yang tidak diminta! Jika ide tentang website pembelajaran/LMS, fokus pada materi, video/modul, kuis, progres, sertifikat — JANGAN memasukkan fitur transaksi, kasir, atau pembayaran kecuali benar-benar diminta oleh pengguna atau ada pada link referensi.
2. MODUL FITUR & TASKS: Wajib membagi sistem ke dalam 5 sampai 7 modul fitur ("Fase 1: ...", "Fase 2: ...", dst.). Setiap modul WAJIB memiliki 3 sampai 4 sub-task spesifik dan konkret yang siap dieksekusi developer.
3. KELENGKAPAN PRD:
   - FR-001 s.d. FR-00N: Rincikan Aktor, Prekondisi, Sub-fitur, Input & Validasi, Logika/Proses, Output/Feedback, dan Error Handling.
   - NFR: Performa, Keamanan, Keandalan, dan UX.
   - Model Data: Entitas utama, tipe data, relasi.
   - API: Endpoint RESTful spesifik (metode, path, fungsi).
   - Edge Cases: Kasus ekstrem dan pemulihannya.
   - DoD: Kriteria verifikasi rilis.

Balas HANYA dalam format JSON murni tanpa markdown triple backticks. Format schema JSON harus tepat seperti ini:
{
  "prd": {
    "1. Ringkasan Eksekutif & Value Proposition": "...",
    "2. Target Pengguna, Persona & Problem Statement": "...",
    "3. Ruang Lingkup MVP (In-Scope vs Out-of-Scope)": "...",
    "4. Spesifikasi Kebutuhan Fungsional (Functional Requirements - FR)": "Rincikan kebutuhan fungsional dengan format FR-001, FR-002, dst. Lengkap dengan Aktor, Prekondisi, Sub-fitur, Input & Validasi, Logika/Proses, Output/Feedback, dan Error Handling.",
    "5. Kebutuhan Non-Fungsional (Non-Functional Requirements - NFR)": "Rincikan NFR-PERF (Kinerja), NFR-SEC (Keamanan & Sanitasi), NFR-REL (Keandalan & Auto-save), dan NFR-UX (Responsivitas Mobile & Aksesibilitas).",
    "6. Model Data & Skema Entitas": "Definisikan entitas utama, tipe data atribut, validasi field, dan relasi data.",
    "7. Rekomendasi Arsitektur Sistem & Spesifikasi API": "Rekomendasi komponen arsitektur frontend, state management, dan kontrak endpoint API (GET, POST, PUT, DELETE).",
    "8. Alur Pengguna (User Flow) & Penanganan Kasus Ekstrem": "Alur standar penyelesaian tugas dan penanganan edge cases (empty state, error network, invalid input).",
    "9. Kriteria Penerimaan & Checklist Rilis (Definition of Done)": "Daftar checklist verifikasi kesiapan rilis MVP."
  },
  "tasks": [
    {
      "id": "t-1",
      "phase": "Fase 1: [Nama Modul Fitur 1]",
      "title": "[Nama Sub-Fitur 1]",
      "desc": "[Instruksi teknis pengerjaan task]",
      "status": "todo",
      "completed": false
    }
  ]
}`;

  try {
    let rawText = '';
    if (provider === 'gemini') {
      const candidateModels = Array.from(new Set([
        model,
        'gemini-3.5-flash-lite',
        'gemini-flash-lite-latest',
        'gemini-3.1-flash-lite'
      ].filter(Boolean)));

      for (const targetModel of candidateModels) {
        try {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:generateContent?key=${apiKey.trim()}`;
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(35000),
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.65,
                maxOutputTokens: 8192,
                responseMimeType: 'application/json'
              }
            })
          });
          if (res.ok) {
            const data = await res.json();
            const parts = data.candidates?.[0]?.content?.parts || [];
            rawText =
              parts.filter(p => typeof p.text === 'string' && !p.thought).map(p => p.text).join('\n') ||
              parts.map(p => p.text || '').join('\n');
            if (rawText && rawText.trim().includes('{')) break;
          }
        } catch {}
      }
    } else {
      const endpoint = provider === 'groq' 
        ? 'https://api.groq.com/openai/v1/chat/completions' 
        : 'https://api.openai.com/v1/chat/completions';
      const targetModel = model || (provider === 'groq' ? 'llama-3.3-70b-versatile' : 'gpt-4o-mini');

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey.trim()}`
        },
        body: JSON.stringify({
          model: targetModel,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7,
          response_format: { type: 'json_object' }
        })
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error?.message || `HTTP ${res.status}`);
      }
      const data = await res.json();
      rawText = data.choices?.[0]?.message?.content || '';
    }

    const cleanJson = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanJson);
    if (parsed.prd && Array.isArray(parsed.tasks)) {
      parsed.tasks = parsed.tasks.map(normalizeTask);
      return parsed;
    }
    throw new Error('Format JSON dari AI tidak sesuai skema.');
  } catch (err) {
    console.warn('Live AI error, switching to rule-based fallback:', err);
    showToast(`AI Notice: ${err.message}. Menggunakan generator lokal.`);
    return generateRuleBasedPRDAndTasks(idea, answers);
  }
}

// Toast notification
function showToast(message) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span>${esc(message)}</span>`;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3200);
}

// Copy helper
function copyText(text, successMsg = 'Teks berhasil disalin!') {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast(successMsg)).catch(() => fallbackCopy(text, successMsg));
  } else {
    fallbackCopy(text, successMsg);
  }
}

function fallbackCopy(text, successMsg) {
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    showToast(successMsg);
  } catch (err) {
    alert('Gagal menyalin teks otomatis.');
  }
  ta.remove();
}

// Generate Markdown
function getFullMarkdown() {
  const proj = getActiveProject();
  const title = (proj.answers.idea || proj.ideaInput || proj.name || 'Spesifikasi Produk').split('\n')[0];
  let md = `# PRD: ${title}\n\n`;
  md += `> Dokumen ini disusun untuk implementasi bersama AI Coding Agent (Cursor, Windsurf, Claude Code, Agy).\n\n`;
  
  if (proj.prd) {
    for (const [section, content] of Object.entries(proj.prd)) {
      md += `## ${section}\n\n${content}\n\n---\n\n`;
    }
  }

  if (Array.isArray(proj.customSections) && proj.customSections.length > 0) {
    for (const cs of proj.customSections) {
      md += `## ${cs.title}\n\n${cs.content}\n\n---\n\n`;
    }
  }

  md += `## 8. Daftar Task Implementasi (Task List untuk AI Agent)\n\n`;
  const grouped = groupTasks(proj.tasks);
  for (const [phase, items] of Object.entries(grouped)) {
    md += `### ${phase}\n`;
    for (const item of items) {
      const isDone = getTaskStatus(item) === 'done';
      const statusLabel = item.status === 'in_progress' ? ' [IN PROGRESS]' : '';
      md += `- [${isDone ? 'x' : ' '}] **${item.title}**${statusLabel}: ${item.desc}\n`;
    }
    md += `\n`;
  }

  return md;
}

// Generate AI Prompt
function getAIAgentPrompt() {
  const proj = getActiveProject();
  const title = (proj.answers.idea || proj.ideaInput || proj.name || 'Proyek Web').split('\n')[0];
  const inProgress = proj.tasks.filter(t => getTaskStatus(t) === 'in_progress');
  const todoTasks = proj.tasks.filter(t => getTaskStatus(t) === 'todo');
  const nextTask = inProgress[0] || todoTasks[0] || proj.tasks[0];

  return `Kamu adalah Senior Fullstack Software Engineer. Kami sedang membangun proyek: "${title}".
Berikut adalah ringkasan PRD dan daftar task pengerjaannya:

TARGET PROYEK:
${proj.prd ? proj.prd['1. Ringkasan Eksekutif & Value Proposition'] : title}

TECH STACK:
${proj.answers.tech || 'Modern Web Stack'}

STATUS IMPLEMENTASI SAAT INI:
- Task Aktif / Selanjutnya: ${nextTask ? `[${nextTask.phase}] ${nextTask.title} (Status: ${getTaskStatus(nextTask).toUpperCase()})` : 'Semua task selesai!'}
  Detail Instruksi: ${nextTask ? nextTask.desc : '-'}

INSTRUKSI PENGERJAAN:
1. Tulis kode yang rapi, modular, dan langsung siap dijalankan (*production-ready*).
2. Fokus selesaikan task aktif di atas secara tuntas sebelum berpindah ke task lain.
3. Hindari boilerplate berlebih. Prioritaskan solusi paling simpel dan efektif.
4. Pastikan antarmuka responsif dan ramah di layar mobile.
5. Jalankan pengecekan error dan berikan instruksi cara menjalankannya secara ringkas.`;
}

function groupTasks(tasks) {
  const groups = {};
  for (const t of tasks) {
    if (!groups[t.phase]) groups[t.phase] = [];
    groups[t.phase].push(t);
  }
  return groups;
}

// Navigation & State changes
function navigate(view) {
  state.view = view;
  saveState();
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function startWizard(step = 0, mode = 'manual') {
  const proj = getActiveProject();
  const quickInput = document.getElementById('quickIdeaInput');
  if (quickInput && quickInput.value.trim()) {
    proj.ideaInput = quickInput.value.trim();
    if (!proj.answers.idea) proj.answers.idea = quickInput.value.trim();
  }
  state.wizardMode = mode;
  state.view = 'wizard';
  state.wizardStep = step;
  saveState();
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function applyTemplate(index) {
  const tpl = TEMPLATES[index];
  if (!tpl) return;
  const proj = getActiveProject();
  proj.name = tpl.name;
  proj.ideaInput = tpl.idea;
  proj.answers = {
    idea: tpl.idea,
    audience: tpl.audience,
    features: tpl.features,
    tech: tpl.tech,
    constraints: tpl.constraints
  };

  showLoading('Menerapkan template & meracik PRD...');
  const { prd, tasks } = await callLiveAI(tpl.idea, proj.answers);
  hideLoading();

  proj.prd = prd;
  proj.tasks = tasks;
  proj.updatedAt = new Date().toISOString();
  state.view = 'workspace';
  state.activeTab = 'map';
  saveState();
  render();
  showToast(`Template "${tpl.name}" berhasil diterapkan!`);
}

async function handleQuickGenerate() {
  const proj = getActiveProject();
  const idea = proj.ideaInput.trim();
  if (!idea) {
    alert('Silakan tuliskan ide produk kamu terlebih dahulu.');
    return;
  }
  proj.answers.idea = idea;
  proj.name = idea.split('\n')[0].substring(0, 32) || 'Proyek PRD';

  const hasAI = Boolean((state.serverStatus && state.serverStatus.serverAI) || state.aiConfig.apiKey);
  showLoading(hasAI ? 'AI sedang menyusun PRD & Task List secara mendalam...' : 'Meracik PRD & Task List...');
  const { prd, tasks } = await callLiveAI(idea, proj.answers);
  hideLoading();

  proj.prd = prd;
  proj.tasks = tasks;
  proj.updatedAt = new Date().toISOString();
  state.view = 'workspace';
  state.activeTab = 'map';
  saveState();
  render();
  showToast('PRD dan Task List berhasil diracik!');
}

// Generate features manually: list of feature names → minimal PRD + tasks → map
function handleManualFeaturesSubmit() {
  const nameEl = document.getElementById('manualProductName');
  const featEl = document.getElementById('manualFeatureList');
  if (!nameEl || !featEl) return;
  const productName = nameEl.value.trim();
  const rawFeatures = featEl.value.trim();
  if (!productName) { alert('Isi nama produk terlebih dahulu.'); return; }
  if (!rawFeatures) { alert('Isi minimal satu fitur.'); return; }

  const featureLines = rawFeatures.split('\n').map(l => l.replace(/^[-*\d.]+\s*/, '').trim()).filter(Boolean);
  const proj = getActiveProject();
  proj.name = productName.substring(0, 32);
  proj.ideaInput = productName;
  proj.answers.idea = productName;

  proj.prd = {
    '1. Ringkasan Eksekutif & Value Proposition': `Produk: ${productName}\n\nDibuat secara manual. Tambahkan deskripsi produk di sini.`,
    '2. Target Pengguna & Pain Point': 'Belum diisi. Tambahkan target pengguna dan masalah utama mereka.',
    '3. Daftar Fitur MVP': featureLines.map((f, i) => `${i + 1}. ${f}`).join('\n'),
    '4. Tech Stack': proj.answers.tech || 'Belum ditentukan.',
    '5. Kriteria Sukses MVP': featureLines.map(f => `- ${f} berfungsi dengan benar`).join('\n'),
  };

  proj.tasks = featureLines.map(f => normalizeTask({
    id: uid(),
    phase: 'Fase 1: Implementasi Fitur',
    title: f,
    desc: `Implementasikan fitur: ${f}`,
    status: 'todo',
    completed: false
  }));

  proj.updatedAt = new Date().toISOString();
  state.modal = null;
  state.view = 'workspace';
  state.activeTab = 'map';
  saveState();
  render();
  showToast(`Peta fitur untuk "${productName}" siap!`);
}

function showLoading(text = 'Sedang memproses...') {
  state.modal = { type: 'loading', text };
  render();
}

function hideLoading() {
  state.modal = null;
  render();
}

// Render Navbar
function renderNavbar() {
  const proj = getActiveProject();
  const hasPRD = !!proj.prd;
  const isAIActive = !!(state.aiConfig.apiKey && state.aiConfig.apiKey.trim());
  const isWorkspace = state.view === 'workspace';

  if (isWorkspace) {
    const totalTasks = proj.tasks.length;
    const doneCount = proj.tasks.filter(t => getTaskStatus(t) === 'done').length;
    return `
      <nav class="navbar fmap-nav-full">
        <div style="display:flex; align-items:center; gap:16px;">
          <div class="brand" onclick="window.__app.navigate('home')">
            <div class="brand-icon">◈</div>
            <span style="font-weight: 700; font-size: 1.05rem; letter-spacing: -0.02em; color: #f8fafc;">PlanForge</span>
          </div>
          <div class="fmap-breadcrumb">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="opacity:0.75;">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
            </svg>
            <span class="crumb-folder" onclick="window.__app.openModal('projects')">${esc(proj.name)}</span>
            <span class="crumb-slash">/</span>
            <span class="crumb-folder" onclick="window.__app.openModal('projects')">${esc(proj.name)}</span>
            <span class="crumb-ext-icon" title="Pilih / Ganti Proyek" onclick="window.__app.openModal('projects')">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                <polyline points="15 3 21 3 21 9"></polyline>
                <line x1="10" y1="14" x2="21" y2="3"></line>
              </svg>
            </span>
          </div>
        </div>

        <div class="fmap-center-tabs">
          <button class="tab-btn ${state.activeTab === 'prd' ? 'active' : ''}" onclick="window.__app.setTab('prd')">
            Dokumen PRD
          </button>
          <button class="tab-btn ${state.activeTab === 'map' ? 'active' : ''}" onclick="window.__app.setTab('map')">
            Peta Fitur
          </button>
          <button class="tab-btn ${state.activeTab === 'tasks' ? 'active' : ''}" onclick="window.__app.setTab('tasks')">
            Kanban (${doneCount}/${totalTasks})
          </button>
        </div>

        <div style="display:flex; align-items:center; gap:8px;">
          <details class="export-dropdown">
            <summary class="btn btn-outline btn-sm" title="Unduh / Ekspor Dokumen">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="7 10 12 15 17 10"></polyline>
                <line x1="12" y1="15" x2="12" y2="3"></line>
              </svg>
              <span>Unduh / Export</span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </summary>
            <div class="export-menu">
              <button class="export-menu-item" onclick="window.__app.downloadMarkdown(); this.closest('details').removeAttribute('open')">
                <span>Markdown</span>
                <span class="export-menu-ext">.md</span>
              </button>
              <button class="export-menu-item" onclick="window.__app.downloadWord(); this.closest('details').removeAttribute('open')">
                <span>Word Document</span>
                <span class="export-menu-ext">.doc</span>
              </button>
              <button class="export-menu-item" onclick="window.__app.printOrExportPDF(); this.closest('details').removeAttribute('open')">
                <span>Cetak / Simpan PDF</span>
                <span class="export-menu-ext">.pdf</span>
              </button>
              <button class="export-menu-item" onclick="window.__app.downloadHTML(); this.closest('details').removeAttribute('open')">
                <span>HTML Standalone</span>
                <span class="export-menu-ext">.html</span>
              </button>
              <button class="export-menu-item" onclick="window.__app.downloadText(); this.closest('details').removeAttribute('open')">
                <span>Plain Text</span>
                <span class="export-menu-ext">.txt</span>
              </button>
              <button class="export-menu-item" onclick="window.__app.exportProjectJSON(); this.closest('details').removeAttribute('open')">
                <span>Data Proyek</span>
                <span class="export-menu-ext">.json</span>
              </button>
              <div class="export-menu-divider"></div>
              <button class="export-menu-item" onclick="window.__app.copyMarkdown(); this.closest('details').removeAttribute('open')">
                <span>Salin Markdown</span>
                <span class="export-menu-ext">Copy</span>
              </button>
              <button class="export-menu-item" onclick="window.__app.copyAIPrompt(); this.closest('details').removeAttribute('open')">
                <span>Salin Prompt AI</span>
                <span class="export-menu-ext">AI</span>
              </button>
            </div>
          </details>
          <button class="btn-blue-task" onclick="window.__app.setTab('map')" title="Bikin Task / Buka Peta Fitur">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="3" width="7" height="7"></rect>
              <rect x="14" y="3" width="7" height="7"></rect>
              <rect x="14" y="14" width="7" height="7"></rect>
              <rect x="3" y="14" width="7" height="7"></rect>
            </svg>
            <span>Bikin Task</span>
          </button>
          <button class="btn-icon-round" onclick="window.__app.openModal('settings')" title="Pengaturan AI & Sistem">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="3"></circle>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
            </svg>
          </button>
        </div>
      </nav>
    `;
  }

  return `
    <nav class="navbar">
      <div class="brand" onclick="window.__app.navigate('home')">
        <div class="brand-icon">◈</div>
        <span>PlanForge</span>
        <span class="brand-badge">Spec & Kanban</span>
      </div>

      <div class="nav-center">
        <button class="project-selector" onclick="window.__app.openModal('projects')">
          <span>Proyek:</span>
          <span>${esc(proj.name || 'Pilih Proyek')}</span>
          <span style="font-size: 0.75rem; color: var(--text-muted);">▾</span>
        </button>
      </div>

      <div class="nav-actions">
        <button class="ai-badge" onclick="window.__app.openModal('settings')">
          <span class="ai-dot" style="${isAIActive ? 'background: var(--green); box-shadow: 0 0 8px var(--green);' : ''}"></span>
          <span>${isAIActive ? `AI: ${state.aiConfig.provider.toUpperCase()}` : 'Setup AI Key'}</span>
        </button>

        ${hasPRD ? `
          <button class="btn btn-secondary btn-sm" onclick="window.__app.navigate('workspace')">
            Lihat PRD & Kanban
          </button>
        ` : ''}

        <button class="btn btn-primary btn-sm" onclick="window.__app.startWizard(0)">
          Bikin Plan Baru
        </button>
      </div>
    </nav>
  `;
}

function renderHome() {
  const proj = getActiveProject();
  return `
    <main class="main-content">
      <section class="hero">
        <div class="hero-pill">◈ AUTONOMOUS PRODUCT SPEC & EXECUTION SUITE</div>
        <h1>Transformasi ide produk jadi <span>PRD & Kanban Board</span> siap garap AI.</h1>
        <p>
          Rancang spesifikasi sistem, petakan batasan MVP, dan pantau eksekusi implementasi
          secara visual yang siap disinkronkan ke Cursor, Windsurf, Claude Code, atau Agy.
        </p>
      </section>

      <section class="quick-box">
        <div class="quick-box-header">
          <span class="quick-box-title">Racik Instan</span>
          <div style="display:flex; align-items:center; gap:8px;">
            <button class="btn btn-secondary btn-sm" onclick="window.__app.openModal('starters')">
              Template Codebase
            </button>
          </div>
        </div>

        ${proj.selectedStarter ? `
          <div class="active-template-bar">
            <div class="active-template-info">
              
              <span>Template Codebase Aktif: <strong>${esc(proj.selectedStarter.name)}</strong> (${esc(proj.selectedStarter.tags.join(', '))})</span>
            </div>
            <button class="btn btn-quiet btn-xs" style="color:#ef4444;" onclick="window.__app.clearStarter()">
              Ganti
            </button>
          </div>
        ` : ''}

        <textarea
          id="quickIdeaInput"
          class="quick-textarea"
          placeholder="Ceritakan ide produk yang mau kamu buat... (Misal: Website pembelajaran interaktif dengan modul video, kuis otomatis, dan pelacakan progres siswa)."
        >${esc(proj.ideaInput)}</textarea>

        <div class="quick-url-wrap">
          <span class="quick-url-icon" title="AI akan membaca isi halaman dari link referensi ini">🔗</span>
          <input
            id="quickRefUrlInput"
            type="url"
            class="quick-url-input"
            placeholder="Link referensi web (opsional, misal: https://contoh.com — AI akan membaca isi link ini)"
            value="${esc(proj.referenceUrl || '')}"
          />
          <button
            type="button"
            class="btn-check-link"
            onclick="window.__app.inspectReferenceLink()"
            ${state.isCheckingLink ? 'disabled' : ''}
          >
            ${state.isCheckingLink ? 'Membaca...' : '🔍 Cek Link'}
          </button>
        </div>

        ${state.linkPreview ? `
          <div class="link-preview-card">
            <div class="link-preview-header">
              <div style="display:flex; align-items:center; gap:8px; min-width:0;">
                <span class="link-preview-badge">${esc((state.linkPreview.source || 'direct').toUpperCase())}</span>
                <strong class="link-preview-title">${esc(state.linkPreview.title || state.linkPreview.url)}</strong>
              </div>
              <button type="button" class="link-preview-close" onclick="window.__app.clearLinkPreview()" title="Tutup pratinjau">×</button>
            </div>
            ${state.linkPreview.description || state.linkPreview.headings ? `
              <p class="link-preview-desc">
                ${esc((state.linkPreview.description || state.linkPreview.headings || '').slice(0, 200))}
              </p>
            ` : ''}
            ${Array.isArray(state.linkPreview.features) && state.linkPreview.features.length > 0 ? `
              <div class="link-preview-tags">
                ${state.linkPreview.features.slice(0, 4).map(f => `<span class="link-preview-tag">${esc(f.slice(0, 48))}</span>`).join('')}
              </div>
            ` : ''}
          </div>
        ` : ''}

        <div class="quick-box-footer">
          <div class="quick-templates">
            <span>Inspirasi Cepat:</span>
            ${TEMPLATES.map((t, idx) => `
              <button class="template-chip" onclick="window.__app.applyTemplate(${idx})">
                ${t.name}
              </button>
            `).join('')}
          </div>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button class="btn btn-secondary" onclick="window.__app.startWizard(0, 'manual')" title="Isi form langkah demi langkah secara manual tanpa AI">
              Isi Manual (Form per Form)
            </button>
            <button class="btn btn-primary" onclick="window.__app.handleQuickGenerate()">
              Generate dengan AI
            </button>
          </div>
        </div>
      </section>

    </main>
  `;
}

function renderWizard() {
  const proj = getActiveProject();
  const step = WIZARD_STEPS[state.wizardStep];
  const total = WIZARD_STEPS.length;
  const progressPercent = Math.round(((state.wizardStep + 1) / total) * 100);
  const currentVal = proj.answers[step.id] || (step.id === 'idea' ? proj.ideaInput : '');
  const isManual = state.wizardMode === 'manual';

  return `
    <main class="main-content">
      <div class="wizard-container">
        <div class="wizard-progress">
          <div class="wizard-progress-bar">
            <div class="wizard-progress-fill" style="width: ${progressPercent}%"></div>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="wizard-step-badge">${step.kicker}</span>
            <span class="badge" style="background:var(--accent-glow); color:var(--accent); font-size:0.75rem; padding:2px 8px; border-radius:12px;">
              Mode Manual (Form per Form)
            </span>
          </div>
        </div>

        <div class="wizard-card">
          <div class="wizard-kicker">${step.id.toUpperCase()}</div>
          <h2 class="wizard-title">${step.title}</h2>
          <p class="wizard-desc">${step.desc}</p>

          <label class="wizard-input-label" for="wizardTextarea">Jawabanmu:</label>
          <textarea
            id="wizardTextarea"
            class="wizard-textarea"
            placeholder="${step.placeholder}"
          >${esc(currentVal)}</textarea>

          <div class="wizard-actions">
            <div>
              ${state.wizardStep > 0 ? `
                <button class="btn btn-quiet" onclick="window.__app.prevWizardStep()">
                  ← Sebelumnya
                </button>
              ` : `
                <button class="btn btn-quiet" onclick="window.__app.navigate('home')">
                  ← Batal
                </button>
              `}
            </div>
            <div style="display: flex; gap: 8px;">
              <button class="btn btn-secondary" onclick="window.__app.skipWizardStep()">
                ${state.wizardStep === total - 1 ? 'Langsung Buat' : 'Lewati'}
              </button>
              <button class="btn btn-primary" onclick="window.__app.nextWizardStep()">
                ${state.wizardStep === total - 1 ? 'Buat Peta Fitur & Tasks' : 'Lanjutkan →'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  `;
}

function formatInlineMarkdown(str) {
  if (!str) return '';
  let out = esc(str);
  out = out.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*(.*?)\*/g, '<em>$1</em>');
  out = out.replace(/`([^`]+)`/g, '<code style="background:rgba(255,255,255,0.06); padding:2px 5px; border-radius:4px; font-size:0.85em; color:#93c5fd;">$1</code>');
  return out;
}

function renderMarkdownContent(text) {
  if (!text) return '';
  const lines = text.split('\n');
  let html = '';
  let inList = false;
  let inCode = false;
  let codeBuffer = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith('```')) {
      if (inCode) {
        html += `<pre class="prd-code-block"><code>${esc(codeBuffer.join('\n'))}</code></pre>`;
        codeBuffer = [];
        inCode = false;
      } else {
        if (inList) { html += '</ul>'; inList = false; }
        inCode = true;
      }
      continue;
    }

    if (inCode) {
      codeBuffer.push(line);
      continue;
    }

    if (!trimmed) {
      if (inList) {
        html += '</ul>';
        inList = false;
      }
      continue;
    }

    if (trimmed.startsWith('###')) {
      if (inList) { html += '</ul>'; inList = false; }
      const headerText = trimmed.replace(/^###\s*/, '');
      html += `<div class="prd-sub-heading">${formatInlineMarkdown(headerText)}</div>`;
      continue;
    }

    const listMatch = trimmed.match(/^([-*•]|\d+\.)\s+(.*)$/);
    if (listMatch) {
      if (!inList) {
        html += '<ul class="prd-bullet-list">';
        inList = true;
      }
      let itemContent = listMatch[2];
      if (itemContent.startsWith('[x] ') || itemContent.startsWith('[X] ')) {
        itemContent = `<span style="color:var(--green); font-weight:bold; margin-right:4px;">[x]</span> ` + itemContent.slice(4);
      } else if (itemContent.startsWith('[ ] ')) {
        itemContent = `<span style="color:var(--text-muted); font-weight:bold; margin-right:4px;">[ ]</span> ` + itemContent.slice(4);
      }
      html += `<li><span class="prd-bullet-dot">•</span><span class="prd-li-text">${formatInlineMarkdown(itemContent)}</span></li>`;
      continue;
    }

    if (trimmed.endsWith(':') && trimmed.length < 60 && !trimmed.includes('http')) {
      if (inList) { html += '</ul>'; inList = false; }
      html += `<div class="prd-sub-heading">${formatInlineMarkdown(trimmed)}</div>`;
      continue;
    }

    if (inList) { html += '</ul>'; inList = false; }
    html += `<p class="prd-paragraph">${formatInlineMarkdown(trimmed)}</p>`;
  }

  if (inList) html += '</ul>';
  if (inCode) html += `<pre class="prd-code-block"><code>${esc(codeBuffer.join('\n'))}</code></pre>`;

  return html;
}

function getNormalizedPRD(proj) {
  const prd = proj.prd || {};
  const tasks = proj.tasks || [];

  const phaseMap = new Map();
  tasks.forEach(t => {
    const pName = t.phase || 'Fase 1: Modul Utama';
    if (!phaseMap.has(pName)) {
      phaseMap.set(pName, []);
    }
    phaseMap.get(pName).push(t);
  });

  const phases = Array.from(phaseMap.entries()).map(([rawName, pTasks], idx) => {
    const cleanName = rawName
      .replace(/^Fase\s*\d+\s*[:-]\s*/i, '')
      .replace(/^Fase\s*\d+\s*/i, '')
      .trim() || `Modul ${idx + 1}`;
    return {
      idx,
      rawName,
      cleanName,
      num: idx + 1,
      tasks: pTasks
    };
  });

  function findSectionContent(patterns) {
    for (const [key, val] of Object.entries(prd)) {
      for (const p of patterns) {
        if (typeof p === 'string' && key.toLowerCase().includes(p.toLowerCase())) {
          return val;
        } else if (p instanceof RegExp && p.test(key)) {
          return val;
        }
      }
    }
    return '';
  }

  // 1. Overview
  let overviewContent = findSectionContent(['1. Overview', 'Overview', 'Ringkasan Eksekutif']);
  const targetUserContent = findSectionContent(['Target Pengguna', 'Persona']);
  if (targetUserContent && !overviewContent.includes(targetUserContent.slice(0, 30))) {
    overviewContent = (overviewContent ? overviewContent + '\n\n' : '') + targetUserContent;
  }
  if (!overviewContent.trim()) {
    overviewContent = `**Visi Produk:**\n${proj.name || 'Aplikasi Solusi Terpadu'}\n\n**Deskripsi Singkat:**\n${proj.ideaInput || proj.answers?.idea || 'Sistem dirancang untuk memberikan efisiensi operasional dan automasi alur kerja.'}`;
  }

  // 2. Requirements
  let reqContent = findSectionContent(['2. Requirements', 'Requirements', 'Kebutuhan']);
  if (!reqContent) {
    const frContent = findSectionContent(['Fungsional', 'Functional Requirements', 'FR']);
    const nfrContent = findSectionContent(['Non-Fungsional', 'Non-Functional', 'NFR']);
    const scopeContent = findSectionContent(['Ruang Lingkup', 'In-Scope', 'Batasan']);

    const parts = [];
    if (frContent) {
      parts.push(`Fungsional:\n` + frContent.split('\n').filter(l => l.trim().startsWith('-') || l.trim().startsWith('*') || l.trim().startsWith('•') || l.trim().startsWith('###')).map(l => l.replace(/^###\s*/, '• ').replace(/^[-*]\s*/, '• ')).join('\n'));
    } else {
      parts.push(`Fungsional:\n${phases.flatMap(ph => ph.tasks.map(t => `• ${t.title}`)).slice(0, 8).join('\n')}`);
    }

    if (nfrContent) {
      parts.push(`Non-fungsional:\n` + nfrContent.split('\n').filter(l => l.trim().startsWith('-') || l.trim().startsWith('*') || l.trim().startsWith('•')).join('\n'));
    } else {
      parts.push(`Non-fungsional:\n• Antarmuka responsif dan cepat diakses dari browser desktop maupun tablet.\n• Perhitungan total dan validasi data akurat.\n• Keamanan data tersimpan dan terlindungi.\n• Waktu muat awal cepat dan lancar.`);
    }

    if (scopeContent) {
      parts.push(`Batasan:\n` + scopeContent.split('\n').filter(l => l.toLowerCase().includes('out-of-scope') || l.toLowerCase().includes('di luar cakupan') || l.trim().startsWith('-')).slice(0, 4).join('\n'));
    } else {
      parts.push(`Batasan:\n• Stack teknologi dikunci (${proj.answers?.tech || 'Next.js, Node.js, PostgreSQL, Docker'}) berbasis starter template modern.\n• Target MVP selesai sesuai rencana bertahap.`);
    }

    reqContent = parts.join('\n\n');
  }

  // 4. User Flow
  let userFlowContent = findSectionContent(['User Flow', 'Alur Pengguna']);
  if (!userFlowContent) {
    userFlowContent = `1. Pengguna membuka aplikasi dan sistem memuat tampilan utama.\n2. Pengguna mengeksekusi alur tugas pokok secara interaktif.\n3. Sistem memvalidasi input dan menyimpan pembaruan secara instan.\n4. Pengguna melihat konfirmasi visual dan perubahan data tersimpan dengan aman.`;
  }

  // 5. Architecture
  let archContent = findSectionContent(['Arsitektur', 'Architecture', 'API']);
  if (!archContent) {
    archContent = `**Arsitektur Sistem:**\n- Frontend: React / Next.js dengan antarmuka modular\n- State Management: Single source of truth dengan sinkronisasi instan\n- Backend / Database: RESTful API terhubung ke database relasional PostgreSQL / Supabase\n\n**Kontrak Endpoint RESTful API:**\n- GET /api/v1/items -> Mengambil daftar data (Status 200 OK)\n- POST /api/v1/items -> Menyimpan data baru (Status 201 Created)\n- PUT /api/v1/items/:id -> Memperbarui entitas data (Status 200 OK)\n- DELETE /api/v1/items/:id -> Menghapus data secara aman (Status 204 No Content)`;
  }

  // 6. Database Schema
  let dbContent = findSectionContent(['Model Data', 'Skema', 'Database', 'Schema']);
  if (!dbContent) {
    dbContent = `**Entitas Pokok:**\n- users (id, name, email, role, created_at)\n- projects (id, name, description, status, created_at, updated_at)\n- tasks (id, project_id, title, status, completed, created_at)\n- logs (id, task_id, action, timestamp)`;
  }

  // 7. Tech Stack
  let techContent = findSectionContent(['Tech Stack', 'Teknologi']);
  if (!techContent) {
    techContent = `**Teknologi Utama:**\n- Framework: ${proj.answers?.tech || 'Modern Web Stack (Next.js / Node.js)'}\n- Styling: Tailwind CSS / High-contrast Modern UI\n- Database: PostgreSQL / Supabase / SQLite\n- Container & Deployment: Docker & Vercel / Railway`;
  }

  const ov = proj.prdOverrides || {};
  return {
    overview: typeof ov.overview === 'string' ? ov.overview : overviewContent,
    requirements: typeof ov.requirements === 'string' ? ov.requirements : reqContent,
    phases,
    userFlow: typeof ov.userFlow === 'string' ? ov.userFlow : userFlowContent,
    architecture: typeof ov.architecture === 'string' ? ov.architecture : archContent,
    database: typeof ov.database === 'string' ? ov.database : dbContent,
    techStack: typeof ov.techStack === 'string' ? ov.techStack : techContent,
    customSections: Array.isArray(proj.customSections) ? proj.customSections : []
  };
}

function bindPRDScrollspy() {
  const reader = document.getElementById('prdReaderPane');
  if (!reader) return;

  const sections = reader.querySelectorAll('.prd-doc-section, .prd-phase-card');
  const links = document.querySelectorAll('.prd-toc-item, .prd-sub-item');

  reader.addEventListener('scroll', () => {
    let currentId = '';
    const readerTop = reader.getBoundingClientRect().top;
    sections.forEach(sec => {
      const rect = sec.getBoundingClientRect();
      if (rect.top - readerTop <= 140) {
        currentId = sec.id;
      }
    });

    if (currentId) {
      links.forEach(link => {
        if (link.getAttribute('data-target') === currentId) {
          link.classList.add('active');
        } else {
          link.classList.remove('active');
        }
      });
    }
  }, { passive: true });
}

function renderWorkspace() {
  const proj = getActiveProject();
  if (!proj.prd) {
    navigate('home');
    return '';
  }

  if (state.activeTab === 'map') {
    return renderFeatureMapTab(proj);
  }

  if (state.activeTab === 'prd') {
    return renderPRDTab(proj);
  }

  const title = (proj.answers.idea || proj.ideaInput || proj.name || 'Spesifikasi Produk').split('\n')[0];
  const totalTasks = proj.tasks.length;
  const doneCount = proj.tasks.filter(t => getTaskStatus(t) === 'done').length;
  const inProgressCount = proj.tasks.filter(t => getTaskStatus(t) === 'in_progress').length;
  const todoCount = proj.tasks.filter(t => getTaskStatus(t) === 'todo').length;
  const taskPercent = totalTasks ? Math.round((doneCount / totalTasks) * 100) : 0;

  return `
    <main class="main-content">
      <div class="workspace-header">
        <div class="workspace-title-box">
          <div class="workspace-badge">
            <span>●</span>
            <span>PROYEK: ${esc(proj.name)}</span>
          </div>
          <h1 class="workspace-title">${esc(title)}</h1>
        </div>
        <div class="workspace-actions">
          <button class="btn btn-primary btn-sm" onclick="window.__app.downloadMarkdown()">
            Unduh .md
          </button>
          <button class="btn btn-outline btn-sm" onclick="window.__app.downloadWord()">
            Unduh .doc
          </button>
          <button class="btn btn-outline btn-sm" onclick="window.__app.printOrExportPDF()">
            Cetak / PDF
          </button>
          <button class="btn btn-outline btn-sm" onclick="window.__app.downloadHTML()">
            Unduh .html
          </button>
          <button class="btn btn-outline btn-sm" onclick="window.__app.downloadText()">
            Unduh .txt
          </button>
          <button class="btn btn-outline btn-sm" onclick="window.__app.exportProjectJSON()">
            Export .json
          </button>
          <button class="btn btn-outline btn-sm" onclick="window.__app.copyMarkdown()">
            Salin Markdown
          </button>
          <button class="btn btn-outline btn-sm" onclick="window.__app.copyAIPrompt()">
            Salin Prompt AI
          </button>
        </div>
      </div>

      <div class="tab-navigation">
        <button
          class="tab-btn ${state.activeTab === 'map' ? 'active' : ''}"
          onclick="window.__app.setTab('map')"
        >
          Peta Fitur
        </button>
        <button
          class="tab-btn ${state.activeTab === 'prd' ? 'active' : ''}"
          onclick="window.__app.setTab('prd')"
        >
          Dokumen PRD
        </button>
        <button
          class="tab-btn ${state.activeTab === 'tasks' ? 'active' : ''}"
          onclick="window.__app.setTab('tasks')"
        >
          Monitoring Task & Kanban
          <span class="tab-count">${doneCount}/${totalTasks}</span>
        </button>
      </div>

      ${renderTasksTab(proj, taskPercent, doneCount, inProgressCount, todoCount, totalTasks)}
    </main>
  `;
}

function renderEditablePrdSection(domId, headingText, editKey, markdownText, isCustom = false) {
  const isEditing = state.editingPrdKey === editKey;
  return `
    <section class="prd-doc-section" id="${domId}">
      <div class="prd-doc-heading-row">
        <h2 class="prd-doc-heading" style="margin-bottom:0;">${esc(headingText)}</h2>
        <div class="prd-doc-heading-actions">
          ${!isEditing ? `
            <button class="btn-prd-edit" onclick="window.__app.startEditPrdSection('${esc(editKey)}')" title="Ubah atau tambah informasi pada bagian ini">
              ✏️ Ubah
            </button>
          ` : ''}
          ${isCustom && !isEditing ? `
            <button class="btn-prd-delete" onclick="window.__app.deleteCustomPrdSection('${esc(editKey)}')" title="Hapus bagian ini">
              Hapus
            </button>
          ` : ''}
        </div>
      </div>
      ${isEditing ? `
        <div class="prd-inline-editor">
          <textarea id="prdEditTextarea" class="prd-edit-textarea" rows="10">${esc(markdownText)}</textarea>
          <div class="prd-edit-actions">
            <span class="prd-edit-hint">Mendukung format Markdown (**tebal**, - daftar, \`kode\`)</span>
            <div style="display:flex; gap:8px;">
              <button class="btn btn-secondary btn-sm" onclick="window.__app.cancelEditPrdSection()">Batal</button>
              <button class="btn btn-primary btn-sm" onclick="window.__app.savePrdSection('${esc(editKey)}', ${isCustom})">Simpan Perubahan</button>
            </div>
          </div>
        </div>
      ` : `
        <div class="prd-doc-body">${renderMarkdownContent(markdownText)}</div>
      `}
    </section>
  `;
}

function renderPRDQualityHud(proj) {
  const quality = evaluatePRDQuality(proj.prd || {}, proj.tasks || [], proj.ideaInput || proj.answers?.idea || proj.name || '');
  const meta = proj.lastMeta || {};
  const ml = meta.mlAnalysis || {};
  const caps = Array.isArray(ml.capabilities) ? ml.capabilities : [];
  const gradeClass = `grade-${quality.grade.toLowerCase()}`;
  const upgradePrompt = quality.suggestions.join('; ');

  return `
    <div class="prd-quality-hud">
      <div class="quality-hud-top">
        <div class="quality-score-group">
          <div class="quality-grade-badge ${gradeClass}">${quality.grade}</div>
          <div>
            <div class="quality-title-row">
              <span class="quality-heading">Skor Kualitas Arsitektur PRD</span>
              <span class="quality-numeric">${quality.overallScore}/100</span>
            </div>
            <div class="quality-meta-pills">
              ${meta.engine ? `<span class="quality-pill engine">Engine: ${esc(meta.engine)}</span>` : ''}
              ${ml.domain ? `<span class="quality-pill">Domain: ${esc(ml.domain)}</span>` : ''}
              ${caps.slice(0, 3).map(c => `<span class="quality-pill cap">+${esc(c)}</span>`).join('')}
            </div>
          </div>
        </div>
        ${quality.suggestions.length > 0 ? `
          <button
            type="button"
            class="btn-auto-upgrade"
            onclick="window.__app.refinePrdWithAI('${esc(upgradePrompt)}')"
            ${state.isRefining ? 'disabled' : ''}
            title="Sempurnakan otomatis bagian yang masih kurang"
          >
            ⚡ Auto-Upgrade ke Skor S
          </button>
        ` : `
          <span class="quality-s-badge">✓ Standar High-End Tercapai</span>
        `}
      </div>
      <div class="quality-metrics-grid">
        ${quality.metrics.map(m => `
          <div class="quality-metric-item">
            <div class="quality-metric-label">
              <span>${esc(m.label)}</span>
              <span>${m.score}/${m.max}</span>
            </div>
            <div class="quality-bar">
              <div class="quality-bar-fill" style="width: ${Math.round((m.score / m.max) * 100)}%"></div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function renderPRDTab(proj) {
  const norm = getNormalizedPRD(proj);

  return `
    <div class="prd-workspace-fullscreen">
      <!-- 1. Left Icon Rail -->
      <aside class="prd-icon-rail">
        <button class="prd-rail-btn active" title="Dokumen PRD" onclick="window.__app.setTab('prd')">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
            <line x1="16" y1="13" x2="8" y2="13"></line>
            <line x1="16" y1="17" x2="8" y2="17"></line>
            <polyline points="10 9 9 9 8 9"></polyline>
          </svg>
        </button>
        <button class="prd-rail-btn" title="Salin Prompt AI" onclick="window.__app.copyAIPrompt()">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
          </svg>
        </button>
        <button class="prd-rail-btn" title="Buka Peta Fitur" onclick="window.__app.setTab('map')">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="7" height="7"></rect>
            <rect x="14" y="3" width="7" height="7"></rect>
            <rect x="14" y="14" width="7" height="7"></rect>
            <rect x="3" y="14" width="7" height="7"></rect>
          </svg>
        </button>
        <button class="prd-rail-btn" title="Monitoring Task Kanban" onclick="window.__app.setTab('tasks')">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="8" y1="6" x2="21" y2="6"></line>
            <line x1="8" y1="12" x2="21" y2="12"></line>
            <line x1="8" y1="18" x2="21" y2="18"></line>
            <line x1="3" y1="6" x2="3.01" y2="6"></line>
            <line x1="3" y1="12" x2="3.01" y2="12"></line>
            <line x1="3" y1="18" x2="3.01" y2="18"></line>
          </svg>
        </button>
      </aside>

      <!-- 2. TOC Sidebar -->
      <aside class="prd-toc-sidebar">
        <div class="prd-sidebar-header">
          <div class="prd-sidebar-title-main">PRD — Project<br>Requirements Document</div>
        </div>
        <nav class="prd-sidebar-menu" id="prdSidebarNav">
          <a href="#prd-sec-1" class="prd-toc-item active" data-target="prd-sec-1" onclick="window.__app.scrollToPRD('prd-sec-1', event)">
            <span>1. Overview</span>
          </a>
          <a href="#prd-sec-2" class="prd-toc-item" data-target="prd-sec-2" onclick="window.__app.scrollToPRD('prd-sec-2', event)">
            <span>2. Requirements</span>
          </a>
          <div class="prd-toc-group">
            <a href="#prd-sec-3" class="prd-toc-item" data-target="prd-sec-3" onclick="window.__app.scrollToPRD('prd-sec-3', event)">
              <span>3. Core Features</span>
            </a>
            <div class="prd-sub-menu">
              ${norm.phases.map(ph => `
                <a href="#prd-phase-${ph.idx}" class="prd-sub-item" data-target="prd-phase-${ph.idx}" onclick="window.__app.scrollToPRD('prd-phase-${ph.idx}', event)">
                  <span class="prd-sub-text">Fase ${ph.num} — ${esc(ph.cleanName)}</span>
                </a>
              `).join('')}
            </div>
          </div>
          <a href="#prd-sec-4" class="prd-toc-item" data-target="prd-sec-4" onclick="window.__app.scrollToPRD('prd-sec-4', event)">
            <span>4. User Flow</span>
          </a>
          <a href="#prd-sec-5" class="prd-toc-item" data-target="prd-sec-5" onclick="window.__app.scrollToPRD('prd-sec-5', event)">
            <span>5. Architecture</span>
          </a>
          <a href="#prd-sec-6" class="prd-toc-item" data-target="prd-sec-6" onclick="window.__app.scrollToPRD('prd-sec-6', event)">
            <span>6. Database Schema</span>
          </a>
          <a href="#prd-sec-7" class="prd-toc-item" data-target="prd-sec-7" onclick="window.__app.scrollToPRD('prd-sec-7', event)">
            <span>7. Tech Stack</span>
          </a>
          ${norm.customSections.map((cs, i) => `
            <a href="#prd-custom-${esc(cs.id)}" class="prd-toc-item" data-target="prd-custom-${esc(cs.id)}" onclick="window.__app.scrollToPRD('prd-custom-${esc(cs.id)}', event)">
              <span>${8 + i}. ${esc(cs.title)}</span>
            </a>
          `).join('')}
          <button class="btn-add-prd-section" onclick="window.__app.openAddPrdSection()">
            + Tambah Bagian PRD
          </button>
        </nav>
      </aside>

      <!-- 3. Reader Pane -->
      <main class="prd-reader-pane" id="prdReaderPane">
        <div class="prd-reader-inner">
          ${renderPRDQualityHud(proj)}
          <div class="prd-ai-refine-bar">
            <div class="prd-refine-row">
              <input
                id="prdRefineInput"
                type="text"
                class="prd-refine-input"
                placeholder="Instruksikan AI untuk menyempurnakan PRD ini... (misal: Tambahkan fitur gamifikasi & leaderboard, atau tempel link referensi baru)"
                onkeydown="if(event.key === 'Enter') window.__app.refinePrdWithAI()"
                ${state.isRefining ? 'disabled' : ''}
              />
              <button
                type="button"
                class="btn btn-primary btn-sm"
                onclick="window.__app.refinePrdWithAI()"
                ${state.isRefining ? 'disabled' : ''}
              >
                ${state.isRefining ? 'Menyempurnakan...' : '✨ Sempurnakan dengan AI'}
              </button>
            </div>
            <div class="prd-refine-chips">
              <button type="button" class="prd-refine-chip" onclick="window.__app.refinePrdWithAI('Perdalam detail arsitektur teknis, skema database relasional, dan spesifikasi endpoint API')">
                + Perdalam Detail Teknis & API
              </button>
              <button type="button" class="prd-refine-chip" onclick="window.__app.refinePrdWithAI('Tambahkan fitur gamifikasi, sistem poin XP, lencana pencapaian, dan leaderboard')">
                + Tambah Fitur Gamifikasi
              </button>
              <button type="button" class="prd-refine-chip" onclick="window.__app.refinePrdWithAI('Perkuat aspek keamanan, validasi input, penanganan error, dan edge cases')">
                + Perkuat Keamanan & Edge Cases
              </button>
            </div>
          </div>

          ${renderEditablePrdSection('prd-sec-1', '1. Overview', 'overview', norm.overview)}
          ${renderEditablePrdSection('prd-sec-2', '2. Requirements', 'requirements', norm.requirements)}

          <!-- Section 3 -->
          <section class="prd-doc-section" id="prd-sec-3">
            <h2 class="prd-doc-heading">3. Core Features</h2>
            <div class="prd-phases-container">
              ${norm.phases.map(ph => `
                <div class="prd-phase-card" id="prd-phase-${ph.idx}">
                  <div class="prd-phase-header">
                    <span>Fase ${ph.num} — ${esc(ph.cleanName)}</span>
                    <span style="font-size: 0.75rem; color: #64748b; font-weight: normal;">${ph.tasks.length} Sub-task</span>
                  </div>
                  <ul class="prd-bullet-list">
                    ${ph.tasks.map(t => `
                      <li>
                        <span class="prd-bullet-dot">•</span>
                        <span class="prd-li-text">
                          <strong style="color: #f1f5f9;">${esc(t.title)}:</strong>
                          ${esc(t.desc)}
                        </span>
                      </li>
                    `).join('')}
                  </ul>
                </div>
              `).join('')}
            </div>
          </section>

          ${renderEditablePrdSection('prd-sec-4', '4. User Flow', 'userFlow', norm.userFlow)}
          ${renderEditablePrdSection('prd-sec-5', '5. Architecture', 'architecture', norm.architecture)}
          ${renderEditablePrdSection('prd-sec-6', '6. Database Schema', 'database', norm.database)}
          ${renderEditablePrdSection('prd-sec-7', '7. Tech Stack', 'techStack', norm.techStack)}

          ${norm.customSections.map((cs, i) =>
            renderEditablePrdSection(`prd-custom-${cs.id}`, `${8 + i}. ${cs.title}`, cs.id, cs.content, true)
          ).join('')}

          <div class="prd-add-section-footer">
            <button class="btn btn-outline" onclick="window.__app.openAddPrdSection()">
              + Tambah Informasi / Bagian PRD Baru
            </button>
          </div>
        </div>
      </main>
    </div>
  `;
}

function renderTasksTab(proj, taskPercent, doneCount, inProgressCount, todoCount, totalTasks) {
  const isKanban = state.taskView === 'kanban';

  return `
    <div>
      <div class="task-header-card">
        <div class="task-progress-box">
          <div class="task-progress-text">
            <span>Progress Implementasi</span>
            <span style="color: var(--green);">
              ${taskPercent}% Selesai (${doneCount}/${totalTasks}) · <span style="color:var(--amber);">${inProgressCount} In Progress</span>
            </span>
          </div>
          <div class="task-progress-bar">
            <div class="task-progress-fill" style="width: ${taskPercent}%"></div>
          </div>
        </div>

        <div class="task-controls">
          <div class="view-switcher">
            <button
              class="view-btn ${isKanban ? 'active' : ''}"
              onclick="window.__app.setTaskView('kanban')"
            >
              Papan Kanban
            </button>
            <button
              class="view-btn ${!isKanban ? 'active' : ''}"
              onclick="window.__app.setTaskView('list')"
            >
              Daftar Fase
            </button>
          </div>

          <button class="btn btn-secondary btn-sm" onclick="window.__app.copyAIPrompt()">
            Salin Task Prompt
          </button>
        </div>
      </div>

      ${isKanban ? renderKanbanBoard(proj, todoCount, inProgressCount, doneCount) : renderTaskListView(proj)}
    </div>
  `;
}

// Kanban Board Renderer
function renderKanbanBoard(proj, todoCount, inProgressCount, doneCount) {
  const todoTasks = proj.tasks.filter(t => getTaskStatus(t) === 'todo');
  const inProgressTasks = proj.tasks.filter(t => getTaskStatus(t) === 'in_progress');
  const doneTasks = proj.tasks.filter(t => getTaskStatus(t) === 'done');

  return `
    <div class="kanban-board">
      <!-- Kolom To Do -->
      <div
        class="kanban-column kanban-col-todo"
        ondragover="window.__app.handleDragOver(event)"
        ondragleave="window.__app.handleDragLeave(event)"
        ondrop="window.__app.handleDrop(event, 'todo')"
      >
        <div class="kanban-col-head">
          <div class="kanban-col-title">
            <span class="kanban-col-indicator">●</span>
            <span>To Do (Belum)</span>
          </div>
          <span class="kanban-col-count">${todoCount}</span>
        </div>
        <div class="kanban-card-list">
          ${todoTasks.length ? todoTasks.map(t => renderKanbanCard(t)).join('') : '<div class="kanban-empty">Tidak ada task pending</div>'}
        </div>
      </div>

      <!-- Kolom In Progress -->
      <div
        class="kanban-column kanban-col-inprogress"
        ondragover="window.__app.handleDragOver(event)"
        ondragleave="window.__app.handleDragLeave(event)"
        ondrop="window.__app.handleDrop(event, 'in_progress')"
      >
        <div class="kanban-col-head">
          <div class="kanban-col-title">
            <span class="kanban-col-indicator">●</span>
            <span>In Progress (Dikerjakan)</span>
          </div>
          <span class="kanban-col-count">${inProgressCount}</span>
        </div>
        <div class="kanban-card-list">
          ${inProgressTasks.length ? inProgressTasks.map(t => renderKanbanCard(t)).join('') : '<div class="kanban-empty">Tarik task ke sini untuk mulai pengerjaan</div>'}
        </div>
      </div>

      <!-- Kolom Done -->
      <div
        class="kanban-column kanban-col-done"
        ondragover="window.__app.handleDragOver(event)"
        ondragleave="window.__app.handleDragLeave(event)"
        ondrop="window.__app.handleDrop(event, 'done')"
      >
        <div class="kanban-col-head">
          <div class="kanban-col-title">
            <span class="kanban-col-indicator">●</span>
            <span>Done (Selesai)</span>
          </div>
          <span class="kanban-col-count">${doneCount}</span>
        </div>
        <div class="kanban-card-list">
          ${doneTasks.length ? doneTasks.map(t => renderKanbanCard(t)).join('') : '<div class="kanban-empty">Belum ada task selesai</div>'}
        </div>
      </div>
    </div>
  `;
}

function renderKanbanCard(t) {
  const status = getTaskStatus(t);
  const phaseShort = t.phase.replace(/^Fase\s*\d+:\s*/, '').substring(0, 20);

  return `
    <div
      class="kanban-card"
      draggable="true"
      ondragstart="window.__app.handleDragStart(event, '${t.id}')"
      ondragend="window.__app.handleDragEnd(event)"
    >
      <div class="kanban-card-header">
        <span class="kanban-phase-tag">${esc(phaseShort)}</span>
      </div>
      <div class="kanban-card-title">${esc(t.title)}</div>
      <div class="kanban-card-desc">${esc(t.desc)}</div>
      <div class="kanban-card-footer">
        <div class="kanban-move-actions">
          ${status !== 'todo' ? `
            <button class="btn btn-quiet btn-xs" title="Pindah ke To Do" onclick="window.__app.moveTask('${t.id}', 'todo')">
              ← To Do
            </button>
          ` : ''}
          ${status !== 'in_progress' ? `
            <button class="btn btn-secondary btn-xs" title="Pindah ke In Progress" onclick="window.__app.moveTask('${t.id}', 'in_progress')">
              Mulai
            </button>
          ` : ''}
          ${status !== 'done' ? `
            <button class="btn btn-primary btn-xs" title="Tandai Selesai" onclick="window.__app.moveTask('${t.id}', 'done')">
              Selesai
            </button>
          ` : ''}
        </div>
      </div>
    </div>
  `;
}

// Hierarchical List View Renderer
function renderTaskListView(proj) {
  const grouped = groupTasks(proj.tasks);

  return `
    <div class="task-groups">
      ${Object.entries(grouped).map(([phase, items]) => {
        return `
          <div class="task-group">
            <h3 class="task-group-title">
              <span>${esc(phase)}</span>
              <span class="task-group-pill">${items.length} task</span>
            </h3>
            <div class="task-items">
              ${items.map(item => {
                const status = getTaskStatus(item);
                const isDone = status === 'done';
                return `
                  <div class="task-item status-${status}">
                    <input
                      type="checkbox"
                      class="task-checkbox"
                      ${isDone ? 'checked' : ''}
                      onclick="window.__app.toggleTask('${item.id}')"
                    />
                    <div class="task-content">
                      <div class="task-text">${esc(item.title)}</div>
                      <div class="task-subtext">${esc(item.desc)}</div>
                    </div>
                    <div style="display:flex; gap:6px; margin-left:auto;">
                      <button
                        class="btn btn-xs ${status === 'in_progress' ? 'btn-primary' : 'btn-quiet'}"
                        onclick="window.__app.moveTask('${item.id}', '${status === 'in_progress' ? 'todo' : 'in_progress'}')"
                      >
                        ${status === 'in_progress' ? 'Sedang Dikerjakan' : 'Kerjakan'}
                      </button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

// Feature Map / Mind Map View
function renderFeatureMapTab(proj) {
  // Extract features from tasks grouped by phase
  const grouped = groupTasks(proj.tasks);
  const phases = Object.entries(grouped);

  if (!phases.length) {
    return `<div class="fmap-empty">Belum ada task. Racik PRD & Task List terlebih dahulu.</div>`;
  }

  const projectName = (proj.answers.idea || proj.ideaInput || proj.name || 'Produk').split('\n')[0].substring(0, 36);

  // Layout constants
  const ROW_H = 150;        // vertical space per phase node
  const COL_ROOT = 100;     // root node center-x
  const COL_FEAT = 380;     // feature node center-x
  const COL_CARDS = 630;    // cards start-x
  const CARD_W = 240;
  const ROOT_Y = (phases.length * ROW_H) / 2;

  const PHASE_COLORS = ['#6366f1','#06b6d4','#8b5cf6','#10b981','#f59e0b','#ec4899','#14b8a6'];

  // Build rows: each phase → y center, tasks (up to 3 shown + "lihat semua N" link)
  const rows = phases.map(([phase, items], i) => {
    const y = ROW_H / 2 + i * ROW_H;
    const color = PHASE_COLORS[i % PHASE_COLORS.length];
    const phaseShort = phase.replace(/^Fase\s*\d+:\s*/i, '').substring(0, 28);
    const phaseNum = phase.match(/\d+/)?.[0] || (i + 1);
    const shown = items.slice(0, 3);
    const extra = items.length - 3;
    const doneCount = items.filter(t => getTaskStatus(t) === 'done').length;
    return { phase, phaseShort, phaseNum, items, shown, extra, y, color, doneCount };
  });

  // Total SVG height
  const svgH = Math.max(phases.length * ROW_H, 480);
  const svgW = COL_CARDS + CARD_W + 80;

  // Build SVG paths: root → feature node (cubic bezier)
  const paths = rows.map(r => {
    const x1 = COL_ROOT + 140; // right edge of root box
    const y1 = ROOT_Y;
    const x2 = COL_FEAT;      // left edge of feature node
    const y2 = r.y;
    const cx = (x1 + x2) / 2;
    return `<path d="M${x1},${y1} C${cx},${y1} ${cx},${y2} ${x2},${y2}" stroke="${r.color}" stroke-opacity="0.45" stroke-width="1.8" fill="none"/>`;
  }).join('');

  // Connector dots: feature node right → card left
  const dots = rows.map(r => {
    const x1 = COL_FEAT + 145;
    const x2 = COL_CARDS;
    return `
      <circle cx="${x1}" cy="${r.y}" r="3.5" fill="${r.color}" opacity="0.8"/>
      <line x1="${x1}" y1="${r.y}" x2="${x2}" y2="${r.y}" stroke="${r.color}" stroke-opacity="0.4" stroke-width="1" stroke-dasharray="4 3"/>
      <circle cx="${x2}" cy="${r.y}" r="3.5" fill="${r.color}" opacity="0.8"/>
    `;
  }).join('');

  // Feature nodes (foreignObject for rich HTML)
  const featureNodes = rows.map(r => `
    <foreignObject x="${COL_FEAT}" y="${r.y - 32}" width="145" height="64">
      <div xmlns="http://www.w3.org/1999/xhtml" class="fmap-node" style="border-color:${r.color}33; --fmap-accent:${r.color}">
        <div class="fmap-node-top">
          <span class="fmap-node-phase" style="background:${r.color}22; color:${r.color}">FASE ${esc(String(r.phaseNum))}</span>
          <button class="fmap-node-edit-btn" onclick="window.__app.promptRenamePhase('${esc(r.phase)}')" title="Ubah nama modul fitur">Edit</button>
        </div>
        <div class="fmap-node-title">${esc(r.phaseShort)}</div>
        <div class="fmap-node-sub">Direncanakan</div>
      </div>
    </foreignObject>`
  ).join('');

  // Build card HTML per row (positioned via foreignObject)
  const cardBlocks = rows.map(r => {
    const cardY = r.y - 20;
    const subItems = r.shown.map(t => {
      const isDone = getTaskStatus(t) === 'done';
      return `
        <div class="fmap-sub-item ${isDone ? 'is-done' : ''}" onclick="window.__app.toggleTask('${t.id}')" title="Klik untuk ubah status task">
          <input type="checkbox" class="fmap-check" ${isDone ? 'checked' : ''} onclick="event.stopPropagation(); window.__app.toggleTask('${t.id}')" />
          <span class="fmap-sub-title">${esc(t.title.substring(0, 28))}</span>
        </div>
      `;
    }).join('');
    const extraLink = r.extra > 0
      ? `<div class="fmap-sub-more" onclick="window.__app.setTab('tasks')">Lihat semua (${r.items.length}) ›</div>`
      : '';
    return `
      <foreignObject x="${COL_CARDS}" y="${cardY}" width="${CARD_W}" height="${ROW_H - 12}">
        <div xmlns="http://www.w3.org/1999/xhtml" class="fmap-card">
          <div class="fmap-card-head">
            <div class="fmap-card-label">SUB FITUR (${r.doneCount}/${r.items.length})</div>
            <button class="fmap-add-btn" onclick="window.__app.promptAddSubTask('${esc(r.phase)}')" title="Tambah Task Baru">+ Task</button>
          </div>
          <div class="fmap-sub-list">
            ${subItems}
          </div>
          ${extraLink}
        </div>
      </foreignObject>`;
  }).join('');

  return `
    <div class="fmap-container fmap-fullscreen-canvas">
      <div class="fmap-scroll-wrap" id="fmapScrollWrap">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="${svgW}"
          height="${svgH}"
          viewBox="0 0 ${svgW} ${svgH}"
          class="fmap-svg"
        >
          <!-- Bezier lines root → feature -->
          ${paths}

          <!-- Dashed lines feature → cards -->
          ${dots}

          <!-- Root node -->
          <foreignObject x="${COL_ROOT}" y="${ROOT_Y - 34}" width="140" height="68">
            <div xmlns="http://www.w3.org/1999/xhtml" class="fmap-root">
              <div class="fmap-root-icon">◈</div>
              <div class="fmap-root-name">${esc(projectName)}</div>
              <div class="fmap-root-sub">Perencanaan</div>
            </div>
          </foreignObject>

          <!-- Feature nodes -->
          ${featureNodes}

          <!-- Sub-feature cards -->
          ${cardBlocks}
        </svg>
      </div>
      <div class="fmap-zoom-controls">
        <button class="fmap-zoom-btn" onclick="window.__app.fmapZoom(0.15)" title="Perbesar (+)">+</button>
        <button class="fmap-zoom-btn" onclick="window.__app.fmapZoom(-0.15)" title="Perkecil (−)">−</button>
        <button class="fmap-zoom-btn" onclick="window.__app.fmapZoom(0)" title="Reset Zoom">⊙</button>
        <button class="fmap-zoom-btn" onclick="window.__app.toggleFullscreen()" title="Layar Penuh (F11)">[ ]</button>
      </div>
    </div>
  `;
}

// Render Modals
function renderModal() {
  if (!state.modal) return '';

  if (state.modal.type === 'loading') {
    return `
      <div class="modal-overlay">
        <div class="modal-card" style="max-width: 440px;">
          <div class="loading-overlay">
            <div class="spinner"></div>
            <div class="loading-text">${esc(state.modal.text || 'Sedang memproses...')}</div>
            <div class="loading-sub">Mohon tunggu sebentar, sistem sedang meracik dokumen terbaik untukmu.</div>
          </div>
        </div>
      </div>
    `;
  }

  if (state.modal === 'projects') {
    return `
      <div class="modal-overlay" onclick="window.__app.closeModal()">
        <div class="modal-card" onclick="event.stopPropagation()">
          <div class="modal-header">
            <h3>Kelola Proyek (${state.projects.length})</h3>
            <button class="modal-close" onclick="window.__app.closeModal()">x</button>
          </div>
          <div class="modal-body">
            <div class="projects-list">
              ${state.projects.map(p => {
                const total = p.tasks.length;
                const done = p.tasks.filter(t => getTaskStatus(t) === 'done').length;
                const pct = total ? Math.round((done / total) * 100) : 0;
                const isActive = p.id === state.activeProjectId;
                return `
                  <div class="project-item ${isActive ? 'active' : ''}" onclick="window.__app.switchProject('${p.id}')">
                    <div class="project-meta">
                      <h4>${esc(p.name)} ${isActive ? '<span style="color:var(--accent); font-size:0.75rem;">(Aktif)</span>' : ''}</h4>
                      <div class="project-sub">
                        <span>${p.prd ? 'PRD Ada' : 'Belum ada PRD'}</span>
                        <span>•</span>
                        <span>${pct}% Selesai (${done}/${total} tasks)</span>
                      </div>
                    </div>
                    <div class="project-actions" onclick="event.stopPropagation()">
                      ${state.projects.length > 1 ? `
                        <button class="btn btn-quiet btn-sm" style="color:#ef4444;" title="Hapus Proyek" onclick="window.__app.deleteProject('${p.id}')">
                          Hapus
                        </button>
                      ` : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
          <div class="modal-footer" style="justify-content: space-between;">
            <div>
              <input type="file" id="importJsonInput" accept=".json" style="display:none;" onchange="window.__app.handleImportJSON(event)">
              <button class="btn btn-secondary btn-sm" onclick="document.getElementById('importJsonInput').click()">
                Impor JSON
              </button>
            </div>
            <div style="display:flex; gap:8px;">
              <button class="btn btn-primary btn-sm" onclick="window.__app.createNewProjectPrompt()">
                + Buat Proyek Baru
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  if (state.modal === 'settings') {
    const { provider, apiKey, model } = state.aiConfig;
    const serverActive = state.serverStatus && state.serverStatus.serverAI;
    return `
      <div class="modal-overlay" onclick="window.__app.closeModal()">
        <div class="modal-card" onclick="event.stopPropagation()">
          <div class="modal-header">
            <h3>Pengaturan Integrasi AI</h3>
            <button class="modal-close" onclick="window.__app.closeModal()">x</button>
          </div>
          <div class="modal-body">
            ${serverActive ? `
              <div style="background:rgba(34,197,94,0.1); border:1px solid rgba(34,197,94,0.3); border-radius:8px; padding:12px 14px; margin-bottom:16px; font-size:0.85rem; color:#86efac; line-height:1.5;">
                <strong>Server AI Aktif (Kunci Terpasang di .env):</strong> Backend server sudah terhubung ke AI (${esc(state.serverStatus.provider.toUpperCase())}). Anda dan pengguna lain dapat langsung meracik PRD tanpa perlu memasukkan API Key pribadi di bawah ini.
              </div>
            ` : `
              <div style="background:rgba(59,130,246,0.1); border:1px solid rgba(59,130,246,0.25); border-radius:8px; padding:12px 14px; margin-bottom:16px; font-size:0.85rem; color:#93c5fd; line-height:1.5;">
                <strong>Sistem Fleksibel:</strong> Anda bisa memasang kunci di file <code>app/.env</code> server agar langsung tertanam otomatis, atau memasukkan API Key pribadi langsung di bawah ini.
              </div>
            `}

            <div class="form-group">
              <label class="form-label" for="aiProvider">Penyedia AI (Provider):</label>
              <select id="aiProvider" class="form-select" onchange="window.__app.updateAIProvider(this.value)">
                <option value="gemini" ${provider === 'gemini' ? 'selected' : ''}>Google Gemini (Sangat Direkomendasikan - Free Tier)</option>
                <option value="openai" ${provider === 'openai' ? 'selected' : ''}>OpenAI (GPT-4o-mini)</option>
                <option value="groq" ${provider === 'groq' ? 'selected' : ''}>Groq Cloud (Llama 3.3 - Super Cepat)</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label" for="aiApiKey">API Key Pribadi:</label>
              <input
                id="aiApiKey"
                type="password"
                class="form-input"
                placeholder="${provider === 'gemini' ? 'AIzaSy...' : 'sk-...'}"
                value="${esc(apiKey)}"
              />
              <p class="form-help">
                ${provider === 'gemini' ? `
                  Kunci gratis bisa didapatkan di <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer">Google AI Studio</a>.
                ` : provider === 'groq' ? `
                  Kunci gratis bisa didapatkan di <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer">Groq Console</a>.
                ` : `
                  Kunci bisa didapatkan di <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer">OpenAI Platform</a>.
                `}
                <br>Kunci API Anda disimpan 100% lokal di browser Anda dan hanya dikirim langsung ke endpoint provider resmi.
              </p>
            </div>

            <div class="form-group">
              <label class="form-label" for="aiModel">Pilihan Model:</label>
              <input
                id="aiModel"
                type="text"
                class="form-input"
                value="${esc(model || (provider === 'gemini' ? 'gemini-3.5-flash-lite' : provider === 'groq' ? 'llama-3.3-70b-versatile' : 'gpt-4o-mini'))}"
              />
            </div>
          </div>
          <div class="modal-footer">
            ${apiKey ? `
              <button class="btn btn-quiet btn-sm" style="color:#ef4444; margin-right:auto;" onclick="window.__app.clearAIKey()">
                Hapus Kunci
              </button>
            ` : ''}
            <button class="btn btn-secondary btn-sm" onclick="window.__app.closeModal()">Batal</button>
            <button class="btn btn-primary btn-sm" onclick="window.__app.saveAISettings()">Simpan Pengaturan</button>
          </div>
        </div>
      </div>
    `;
  }

  if (state.modal === 'starters') {
    const proj = getActiveProject();
    return `
      <div class="modal-overlay" onclick="window.__app.closeModal()">
        <div class="modal-card" style="max-width: 620px;" onclick="event.stopPropagation()">
          <div class="modal-header">
            <div>
              <h3 style="display:flex; align-items:center; gap:8px;">
                
                <span>Template Codebase Siap Pakai</span>
              </h3>
              <p style="font-size:0.8rem; color:var(--text-muted); margin-top:3px;">
                Mulai dari codebase yang sudah optimal untuk aplikasi Anda agar irit token, lebih aman, dan siap untuk production.
              </p>
            </div>
            <button class="modal-close" onclick="window.__app.closeModal()">x</button>
          </div>
          <div class="modal-body" style="max-height: 65vh;">
            <div class="starter-list">
              ${STARTER_CODEBASES.map(s => {
                const isSelected = proj.selectedStarter?.id === s.id;
                return `
                  <div
                    class="starter-card ${isSelected ? 'active-starter' : ''}"
                    onclick="window.__app.selectStarter('${s.id}')"
                  >
                    <div class="starter-card-top">
                      <div class="starter-card-name">
                        <span>${esc(s.name)}</span>
                        ${isSelected ? '<span style="color:var(--cyan); font-size:0.75rem;">(Terpilih)</span>' : ''}
                      </div>
                      <div class="starter-badge-group">
                        <span class="starter-badge-free">${esc(s.badge)}</span>
                        <span class="starter-version">${esc(s.version)}</span>
                      </div>
                    </div>
                    <div class="starter-card-desc">${esc(s.desc)}</div>
                    <div class="starter-tags">
                      ${s.tags.map(tag => `
                        <span class="starter-tag-pill">
                          <span>◆</span>
                          <span>${esc(tag)}</span>
                        </span>
                      `).join('')}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary btn-sm" onclick="window.__app.closeModal()">
              Tutup
            </button>
          </div>
        </div>
      </div>
    `;
  }

  if (state.modal && state.modal.type === 'addPhase') {
    return `
      <div class="modal-overlay" onclick="window.__app.closeModal()">
        <div class="modal-card" style="max-width: 480px;" onclick="event.stopPropagation()">
          <div class="modal-header">
            <h3>Tambah Modul Fitur</h3>
            <button class="modal-close" onclick="window.__app.closeModal()">x</button>
          </div>
          <div class="modal-body">
            <p style="font-size:0.85rem; color:var(--text-muted); margin-bottom:14px;">
              Tambahkan modul fitur utama baru ke dalam peta arsitektur produk Anda.
            </p>
            <div class="form-group">
              <label class="form-label" for="newPhaseName">Nama Modul Fitur:</label>
              <input
                id="newPhaseName"
                type="text"
                class="form-input"
                placeholder="Contoh: Manajemen Inventori, Notifikasi, dll."
                autofocus
                onkeydown="if(event.key === 'Enter') window.__app.submitAddPhase()"
              />
            </div>
            <div class="form-group">
              <label class="form-label" for="newPhaseDesc">Deskripsi Singkat (Opsional):</label>
              <input
                id="newPhaseDesc"
                type="text"
                class="form-input"
                placeholder="Contoh: Alur sinkronisasi stok dan peringatan ambang batas."
                onkeydown="if(event.key === 'Enter') window.__app.submitAddPhase()"
              />
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary btn-sm" onclick="window.__app.closeModal()">Batal</button>
            <button class="btn btn-primary btn-sm" onclick="window.__app.submitAddPhase()">Tambah ke Peta</button>
          </div>
        </div>
      </div>
    `;
  }

  if (state.modal && state.modal.type === 'renamePhase') {
    const oldPhase = state.modal.oldPhase || '';
    const currentShort = oldPhase.replace(/^Fase\s*\d+:\s*/i, '');
    return `
      <div class="modal-overlay" onclick="window.__app.closeModal()">
        <div class="modal-card" style="max-width: 480px;" onclick="event.stopPropagation()">
          <div class="modal-header">
            <h3>Ubah Nama Modul Fitur</h3>
            <button class="modal-close" onclick="window.__app.closeModal()">x</button>
          </div>
          <div class="modal-body">
            <p style="font-size:0.85rem; color:var(--text-muted); margin-bottom:14px;">
              Perbarui penamaan modul fitur ini pada seluruh Peta Fitur dan daftar Task.
            </p>
            <div class="form-group">
              <label class="form-label" for="renamePhaseInput">Nama Fitur Baru:</label>
              <input
                id="renamePhaseInput"
                type="text"
                class="form-input"
                value="${esc(currentShort)}"
                autofocus
                onkeydown="if(event.key === 'Enter') window.__app.submitRenamePhase()"
              />
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary btn-sm" onclick="window.__app.closeModal()">Batal</button>
            <button class="btn btn-primary btn-sm" onclick="window.__app.submitRenamePhase()">Simpan Perubahan</button>
          </div>
        </div>
      </div>
    `;
  }

  if (state.modal && state.modal.type === 'addPrdSection') {
    return `
      <div class="modal-overlay" onclick="window.__app.closeModal()">
        <div class="modal-card" style="max-width: 560px;" onclick="event.stopPropagation()">
          <div class="modal-header">
            <h3>Tambah Informasi / Bagian PRD</h3>
            <button class="modal-close" onclick="window.__app.closeModal()">x</button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label" for="newPrdSectionTitle">Judul Bagian:</label>
              <input
                id="newPrdSectionTitle"
                type="text"
                class="form-input"
                placeholder="Contoh: Aturan Bisnis, Integrasi Pembayaran, atau Catatan Khusus"
                autofocus
              />
            </div>
            <div class="form-group">
              <label class="form-label" for="newPrdSectionContent">Isi / Detail Informasi (Markdown):</label>
              <textarea
                id="newPrdSectionContent"
                class="form-textarea"
                rows="7"
                placeholder="- Poin informasi 1&#10;- Poin informasi 2&#10;&#10;Tambahkan detail spesifikasi sesuai kebutuhan proyek..."
              ></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary btn-sm" onclick="window.__app.closeModal()">Batal</button>
            <button class="btn btn-primary btn-sm" onclick="window.__app.submitAddPrdSection()">Tambahkan ke PRD</button>
          </div>
        </div>
      </div>
    `;
  }

  if (state.modal && state.modal.type === 'addSubTask') {
    const phase = state.modal.phase || '';
    const phaseShort = phase.replace(/^Fase\s*\d+:\s*/i, '');
    return `
      <div class="modal-overlay" onclick="window.__app.closeModal()">
        <div class="modal-card" style="max-width: 500px;" onclick="event.stopPropagation()">
          <div class="modal-header">
            <h3>Tambah Sub-Fitur / Task</h3>
            <button class="modal-close" onclick="window.__app.closeModal()">x</button>
          </div>
          <div class="modal-body">
            <p style="font-size:0.85rem; color:var(--text-muted); margin-bottom:14px;">
              Menambahkan sub-task baru di dalam modul: <strong style="color:var(--text);">${esc(phaseShort)}</strong>
            </p>
            <div class="form-group">
              <label class="form-label" for="newSubTaskTitle">Judul Sub-Fitur / Task:</label>
              <input
                id="newSubTaskTitle"
                type="text"
                class="form-input"
                placeholder="Contoh: Form input barang masuk & validasi"
                autofocus
                onkeydown="if(event.key === 'Enter') window.__app.submitAddSubTask()"
              />
            </div>
            <div class="form-group">
              <label class="form-label" for="newSubTaskDesc">Kriteria Penerimaan / Catatan (Opsional):</label>
              <textarea
                id="newSubTaskDesc"
                class="form-textarea"
                rows="2"
                placeholder="Contoh: Validasi kode unik, update tabel stok secara realtime."
              ></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary btn-sm" onclick="window.__app.closeModal()">Batal</button>
            <button class="btn btn-primary btn-sm" onclick="window.__app.submitAddSubTask()">Tambahkan Task</button>
          </div>
        </div>
      </div>
    `;
  }

  if (state.modal && state.modal.type === 'createProject') {
    const defaultName = 'Proyek ' + (state.projects.length + 1);
    return `
      <div class="modal-overlay" onclick="window.__app.closeModal()">
        <div class="modal-card" style="max-width: 480px;" onclick="event.stopPropagation()">
          <div class="modal-header">
            <h3>Buat Proyek Baru</h3>
            <button class="modal-close" onclick="window.__app.closeModal()">x</button>
          </div>
          <div class="modal-body">
            <p style="font-size:0.85rem; color:var(--text-muted); margin-bottom:14px;">
              Mulai ruang kerja baru untuk merancang PRD dan peta fitur aplikasi Anda.
            </p>
            <div class="form-group">
              <label class="form-label" for="newProjectName">Nama Proyek:</label>
              <input
                id="newProjectName"
                type="text"
                class="form-input"
                value="${esc(defaultName)}"
                autofocus
                onkeydown="if(event.key === 'Enter') window.__app.submitCreateProject()"
              />
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary btn-sm" onclick="window.__app.closeModal()">Batal</button>
            <button class="btn btn-primary btn-sm" onclick="window.__app.submitCreateProject()">Buat Proyek</button>
          </div>
        </div>
      </div>
    `;
  }

  return '';
}

function triggerBlobDownload(content, mimeType, filename, toastMessage) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  if (toastMessage) showToast(toastMessage);
}

function renderFooter() {
  return `
    <footer class="footer">
      <span>PlanForge Studio · Platform Perencanaan Produk & Task Monitoring untuk AI Coding</span>
      <span>•</span>
      <strong>100% Data Tersimpan Aman di Browser Anda</strong>
      <span>•</span>
      <span>Kredit oleh <strong class="footer-credit">hawaryaditya_</strong></span>
    </footer>
  `;
}

function bindMapPanning() {
  const container = document.getElementById('fmapScrollWrap');
  if (!container) return;

  let isDown = false;
  let startX = 0;
  let startY = 0;
  let scrollLeft = 0;
  let scrollTop = 0;

  container.onmousedown = (e) => {
    if (e.button !== 0 || e.target.closest('button, a, input, textarea, select')) return;
    isDown = true;
    container.classList.add('panning');
    startX = e.pageX - container.offsetLeft;
    startY = e.pageY - container.offsetTop;
    scrollLeft = container.scrollLeft;
    scrollTop = container.scrollTop;
  };

  window.onmouseup = () => {
    isDown = false;
    const c = document.getElementById('fmapScrollWrap');
    if (c) c.classList.remove('panning');
  };

  window.onmousemove = (e) => {
    if (!isDown) return;
    e.preventDefault();
    const c = document.getElementById('fmapScrollWrap');
    if (!c) return;
    const x = e.pageX - c.offsetLeft;
    const y = e.pageY - c.offsetTop;
    const walkX = (x - startX) * 1.35;
    const walkY = (y - startY) * 1.35;
    c.scrollLeft = scrollLeft - walkX;
    c.scrollTop = scrollTop - walkY;
  };
}

function render() {
  const root = document.getElementById('app');
  if (!root) return;

  const isMapTab = state.view === 'workspace' && state.activeTab === 'map';
  const isPRDTab = state.view === 'workspace' && state.activeTab === 'prd';
  const isFullscreenWorkspace = isMapTab || isPRDTab;

  let content = '';
  if (state.view === 'wizard') {
    content = renderWizard();
  } else if (state.view === 'workspace') {
    content = renderWorkspace();
  } else {
    content = renderHome();
  }

  root.innerHTML = `
    <div class="app-container ${isFullscreenWorkspace ? 'app-fmap-fullscreen' : ''}">
      ${renderNavbar()}
      ${content}
      ${isFullscreenWorkspace ? '' : renderFooter()}
      ${renderModal()}
    </div>
  `;

  // Bind live inputs
  const quickInput = document.getElementById('quickIdeaInput');
  if (quickInput) {
    quickInput.addEventListener('input', (e) => {
      const proj = getActiveProject();
      proj.ideaInput = e.target.value;
      saveState();
    });
  }

  const quickRefUrlInput = document.getElementById('quickRefUrlInput');
  if (quickRefUrlInput) {
    quickRefUrlInput.addEventListener('input', (e) => {
      const proj = getActiveProject();
      proj.referenceUrl = e.target.value;
      proj.answers = proj.answers || {};
      proj.answers.referenceUrl = e.target.value;
      saveState();
    });
  }

  const wizardInput = document.getElementById('wizardTextarea');
  if (wizardInput) {
    wizardInput.focus();
    wizardInput.addEventListener('input', (e) => {
      const proj = getActiveProject();
      const step = WIZARD_STEPS[state.wizardStep];
      proj.answers[step.id] = e.target.value;
      if (step.id === 'idea') proj.ideaInput = e.target.value;
      saveState();
    });
  }

  if (isMapTab) {
    bindMapPanning();
  }
  if (isPRDTab) {
    bindPRDScrollspy();
  }
}

// Global Application API
window.__app = {
  navigate,
  startWizard,
  applyTemplate,
  handleQuickGenerate,
  handleManualFeaturesSubmit,

  scrollToPRD(targetId, evt) {
    if (evt) evt.preventDefault();
    const reader = document.getElementById('prdReaderPane');
    const target = document.getElementById(targetId);
    if (reader && target) {
      const readerTop = reader.getBoundingClientRect().top;
      const targetTop = target.getBoundingClientRect().top;
      reader.scrollBy({
        top: targetTop - readerTop - 20,
        behavior: 'smooth'
      });
      document.querySelectorAll('.prd-toc-item, .prd-sub-item').forEach(l => l.classList.remove('active'));
      const activeLink = document.querySelector(`[data-target="${targetId}"]`);
      if (activeLink) activeLink.classList.add('active');
    }
  },

  openModal(type) {
    state.modal = type;
    render();
  },

  closeModal() {
    state.modal = null;
    render();
  },

  // Projects Management
  createNewProjectPrompt() {
    state.modal = { type: 'createProject' };
    render();
    setTimeout(() => {
      const el = document.getElementById('newProjectName');
      if (el) { el.focus(); el.select(); }
    }, 50);
  },

  submitCreateProject() {
    const el = document.getElementById('newProjectName');
    const name = el ? el.value.trim() : '';
    if (!name) return;
    const newProj = createNewProject(name);
    state.projects.unshift(newProj);
    state.activeProjectId = newProj.id;
    state.modal = null;
    state.view = 'home';
    saveState();
    render();
    showToast(`Proyek "${newProj.name}" dibuat.`);
  },

  switchProject(projectId) {
    state.activeProjectId = projectId;
    state.modal = null;
    const proj = getActiveProject();
    state.view = proj.prd ? 'workspace' : 'home';
    saveState();
    render();
    showToast(`Beralih ke proyek: ${proj.name}`);
  },

  deleteProject(projectId) {
    if (confirm('Hapus proyek ini secara permanen dari browser?')) {
      state.projects = state.projects.filter(p => p.id !== projectId);
      if (!state.projects.length) {
        state.projects.push(createNewProject('Proyek Perdana'));
      }
      state.activeProjectId = state.projects[0].id;
      saveState();
      render();
      showToast('Proyek berhasil dihapus.');
    }
  },

  exportProjectJSON() {
    const proj = getActiveProject();
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(proj, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute("href", dataStr);
    dlAnchor.setAttribute("download", `${proj.name.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase()}_plan.json`);
    dlAnchor.click();
    showToast('Berkas JSON berhasil diekspor!');
  },

  handleImportJSON(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const imported = JSON.parse(e.target.result);
        if (imported && (imported.prd || imported.tasks || imported.name)) {
          const newProj = {
            id: uid(),
            name: imported.name || 'Proyek Impor',
            ideaInput: imported.ideaInput || '',
            answers: imported.answers || {},
            prd: imported.prd || null,
            tasks: (imported.tasks || []).map(normalizeTask),
            createdAt: imported.createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };
          state.projects.unshift(newProj);
          state.activeProjectId = newProj.id;
          state.modal = null;
          state.view = newProj.prd ? 'workspace' : 'home';
          saveState();
          render();
          showToast(`Proyek "${newProj.name}" berhasil diimpor!`);
        } else {
          alert('Format JSON proyek tidak valid.');
        }
      } catch (err) {
        alert('Gagal membaca file JSON: ' + err.message);
      }
    };
    reader.readAsText(file);
  },

  // AI Configuration Management
  updateAIProvider(provider) {
    state.aiConfig.provider = provider;
    if (provider === 'gemini') {
      state.aiConfig.model = 'gemini-3.5-flash-lite';
    } else if (provider === 'groq') {
      state.aiConfig.model = 'llama-3.3-70b-versatile';
    } else {
      state.aiConfig.model = 'gpt-4o-mini';
    }
    render();
  },

  saveAISettings() {
    const keyInput = document.getElementById('aiApiKey');
    const modelInput = document.getElementById('aiModel');
    if (keyInput) state.aiConfig.apiKey = keyInput.value.trim();
    if (modelInput) state.aiConfig.model = modelInput.value.trim();
    saveState();
    state.modal = null;
    render();
    showToast('Pengaturan AI berhasil disimpan.');
  },

  clearAIKey() {
    state.aiConfig.apiKey = '';
    saveState();
    render();
    showToast('Kunci API dibersihkan.');
  },

  // Codebase Starter Templates
  selectStarter(starterId) {
    const starter = STARTER_CODEBASES.find(s => s.id === starterId);
    if (!starter) return;
    const proj = getActiveProject();
    proj.selectedStarter = starter;
    if (!proj.answers.tech) {
      proj.answers.tech = starter.defaultTech;
    }
    saveState();
    state.modal = null;
    render();
    showToast(`Template "${starter.name}" aktif!`);
  },

  clearStarter() {
    const proj = getActiveProject();
    proj.selectedStarter = null;
    saveState();
    render();
    showToast('Template Codebase dilepas.');
  },

  // Tabs & Views
  setTab(tab) {
    state.activeTab = tab;
    saveState();
    render();
  },

  setTaskView(view) {
    state.taskView = view;
    saveState();
    render();
  },

  // Kanban Drag & Drop and Task Movement
  moveTask(taskId, newStatus) {
    const proj = getActiveProject();
    const task = proj.tasks.find(t => t.id === taskId);
    if (task) {
      task.status = newStatus;
      task.completed = newStatus === 'done';
      proj.updatedAt = new Date().toISOString();
      saveState();
      render();
    }
  },

  toggleTask(taskId) {
    const proj = getActiveProject();
    const task = proj.tasks.find(t => t.id === taskId);
    if (task) {
      const current = getTaskStatus(task);
      const nextStatus = current === 'done' ? 'todo' : 'done';
      task.status = nextStatus;
      task.completed = nextStatus === 'done';
      proj.updatedAt = new Date().toISOString();
      saveState();
      render();
    }
  },

  handleDragStart(e, taskId) {
    e.dataTransfer.setData('text/plain', taskId);
    e.currentTarget.classList.add('is-dragging');
  },

  handleDragEnd(e) {
    e.currentTarget.classList.remove('is-dragging');
    document.querySelectorAll('.kanban-column').forEach(col => col.classList.remove('drag-over'));
  },

  handleDragOver(e) {
    e.preventDefault();
    e.currentTarget.classList.add('drag-over');
  },

  handleDragLeave(e) {
    e.currentTarget.classList.remove('drag-over');
  },

  handleDrop(e, newStatus) {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');
    const taskId = e.dataTransfer.getData('text/plain');
    if (taskId) {
      window.__app.moveTask(taskId, newStatus);
    }
  },

  updateSection(sectionName, newContent) {
    const proj = getActiveProject();
    if (proj.prd) {
      proj.prd[sectionName] = newContent;
      proj.updatedAt = new Date().toISOString();
      saveState();
      showToast('Perubahan PRD tersimpan.');
    }
  },

  async regenerateActiveProject() {
    const proj = getActiveProject();
    const idea = proj.answers.idea || proj.ideaInput;
    if (!idea) return;
    if (!confirm('Racik ulang PRD dan Task List untuk proyek ini? Perubahan teks manual akan ditimpa.')) return;

    showLoading(state.aiConfig.apiKey ? 'AI sedang meracik ulang PRD...' : 'Meracik ulang dokumen...');
    const { prd, tasks } = await callLiveAI(idea, proj.answers);
    hideLoading();

    proj.prd = prd;
    proj.tasks = tasks;
    proj.updatedAt = new Date().toISOString();
    saveState();
    render();
    showToast('PRD dan Task List berhasil diperbarui!');
  },

  // Wizard Navigation
  async nextWizardStep() {
    const proj = getActiveProject();
    const step = WIZARD_STEPS[state.wizardStep];
    const val = (proj.answers[step.id] || '').trim();
    if (step.id === 'idea' && !val && !proj.ideaInput.trim()) {
      alert('Tuliskan ide aplikasi kamu terlebih dahulu.');
      return;
    }
    if (state.wizardStep < WIZARD_STEPS.length - 1) {
      state.wizardStep++;
      saveState();
      render();
    } else {
      const idea = proj.answers.idea || proj.ideaInput;
      proj.name = idea.split('\n')[0].substring(0, 32) || 'Proyek PRD';
      
      const isManual = state.wizardMode === 'manual';
      const hasAI = Boolean((state.serverStatus && state.serverStatus.serverAI) || state.aiConfig.apiKey);
      if (!isManual && hasAI) {
        showLoading('AI sedang menyusun PRD & Peta Fitur...');
      } else {
        showLoading('Menyusun Peta Fitur & Task List dari formulir...');
      }

      let result;
      if (isManual || !hasAI) {
        result = generateRuleBasedPRDAndTasks(idea, proj.answers);
      } else {
        result = await callLiveAI(idea, proj.answers);
      }
      hideLoading();

      proj.prd = result.prd;
      proj.tasks = result.tasks;
      proj.updatedAt = new Date().toISOString();
      state.view = 'workspace';
      state.activeTab = 'map'; // Langsung bawa ke Peta Fitur
      saveState();
      render();
      showToast('Peta Fitur dan Task List berhasil diracik!');
    }
  },

  prevWizardStep() {
    if (state.wizardStep > 0) {
      state.wizardStep--;
      saveState();
      render();
    }
  },

  async skipWizardStep() {
    const proj = getActiveProject();
    if (state.wizardStep < WIZARD_STEPS.length - 1) {
      state.wizardStep++;
      saveState();
      render();
    } else {
      const idea = proj.answers.idea || proj.ideaInput || 'Proyek Perdana';
      proj.name = idea.split('\n')[0].substring(0, 32) || 'Proyek PRD';
      
      const isManual = state.wizardMode === 'manual';
      const hasAI = Boolean((state.serverStatus && state.serverStatus.serverAI) || state.aiConfig.apiKey);
      showLoading(isManual ? 'Menyusun Peta Fitur...' : hasAI ? 'AI sedang meracik PRD & Task List...' : 'Meracik PRD & Task List...');
      let result;
      if (isManual || !hasAI) {
        result = generateRuleBasedPRDAndTasks(idea, proj.answers);
      } else {
        result = await callLiveAI(idea, proj.answers);
      }
      hideLoading();

      proj.prd = result.prd;
      proj.tasks = result.tasks;
      proj.updatedAt = new Date().toISOString();
      state.view = 'workspace';
      state.activeTab = 'map';
      saveState();
      render();
      showToast('Peta Fitur berhasil dibuka!');
    }
  },

  copyMarkdown() {
    copyText(getFullMarkdown(), 'Dokumen PRD & Tasks disalin sebagai Markdown!');
  },

  // Feature Map zoom (mutates CSS transform on the SVG wrapper — no re-render needed)
  fmapZoom(delta) {
    const wrap = document.getElementById('fmapScrollWrap') || document.querySelector('.fmap-scroll-wrap');
    if (!wrap) return;
    const svg = wrap.querySelector('.fmap-svg');
    if (delta === 0) {
      if (svg) svg.style.transform = 'scale(1)';
      wrap.dataset.scale = '1';
      wrap.scrollTo({ left: 0, top: 0, behavior: 'smooth' });
      return;
    }
    const cur = parseFloat(wrap.dataset.scale || '1');
    const next = Math.min(2.2, Math.max(0.4, Number((cur + delta).toFixed(2))));
    if (svg) {
      svg.style.transform = `scale(${next})`;
      svg.style.transformOrigin = 'left center';
      svg.style.transition = 'transform 0.18s ease';
    }
    wrap.dataset.scale = String(next);
  },

  promptAddPhase() {
    state.modal = { type: 'addPhase' };
    render();
    setTimeout(() => {
      const el = document.getElementById('newPhaseName');
      if (el) el.focus();
    }, 50);
  },

  submitAddPhase() {
    const nameEl = document.getElementById('newPhaseName');
    const descEl = document.getElementById('newPhaseDesc');
    const name = nameEl ? nameEl.value.trim() : '';
    if (!name) return;
    const desc = descEl && descEl.value.trim() ? descEl.value.trim() : `Setup dan implementasi antarmuka serta logika aksi untuk ${name}.`;

    const proj = getActiveProject();
    const currentPhases = Object.keys(groupTasks(proj.tasks));
    const nextNum = currentPhases.length + 1;
    const phaseName = `Fase ${nextNum}: ${name}`;
    const newTaskId = `t-${Date.now()}`;
    proj.tasks.push({
      id: newTaskId,
      phase: phaseName,
      title: `Implementasi modul ${name}`,
      desc: desc,
      status: 'todo',
      completed: false
    });
    proj.updatedAt = new Date().toISOString();
    state.modal = null;
    saveState();
    render();
    showToast(`Modul fitur "${name}" berhasil ditambahkan.`);
  },

  promptRenamePhase(oldPhase) {
    state.modal = { type: 'renamePhase', oldPhase };
    render();
    setTimeout(() => {
      const el = document.getElementById('renamePhaseInput');
      if (el) { el.focus(); el.select(); }
    }, 50);
  },

  submitRenamePhase() {
    const el = document.getElementById('renamePhaseInput');
    const newName = el ? el.value.trim() : '';
    if (!newName || !state.modal || !state.modal.oldPhase) return;
    const oldPhase = state.modal.oldPhase;
    const currentShort = oldPhase.replace(/^Fase\s*\d+:\s*/i, '');
    if (newName === currentShort) {
      state.modal = null;
      render();
      return;
    }
    const prefixMatch = oldPhase.match(/^Fase\s*\d+:\s*/i);
    const prefix = prefixMatch ? prefixMatch[0] : '';
    const updatedPhase = prefix + newName;
    const proj = getActiveProject();
    proj.tasks.forEach(t => {
      if (t.phase === oldPhase) {
        t.phase = updatedPhase;
      }
    });
    proj.updatedAt = new Date().toISOString();
    state.modal = null;
    saveState();
    render();
    showToast(`Nama fitur diubah ke "${newName}".`);
  },

  startEditPrdSection(key) {
    state.editingPrdKey = key;
    render();
    const ta = document.getElementById('prdEditTextarea');
    if (ta) ta.focus();
  },

  cancelEditPrdSection() {
    state.editingPrdKey = null;
    render();
  },

  savePrdSection(key, isCustom) {
    const ta = document.getElementById('prdEditTextarea');
    if (!ta) return;
    const newContent = ta.value;
    const proj = getActiveProject();

    if (isCustom) {
      proj.customSections = proj.customSections || [];
      const item = proj.customSections.find(cs => cs.id === key);
      if (item) {
        item.content = newContent;
      }
    } else {
      proj.prdOverrides = proj.prdOverrides || {};
      proj.prdOverrides[key] = newContent;
      const slotMap = {
        overview: { label: '1. Overview', patterns: ['1. Overview', 'Overview', 'Ringkasan Eksekutif'] },
        requirements: { label: '2. Requirements', patterns: ['2. Requirements', 'Requirements', 'Kebutuhan'] },
        userFlow: { label: '4. User Flow', patterns: ['User Flow', 'Alur Pengguna'] },
        architecture: { label: '5. Architecture', patterns: ['Arsitektur', 'Architecture', 'API'] },
        database: { label: '6. Database Schema', patterns: ['Model Data', 'Skema', 'Database', 'Schema'] },
        techStack: { label: '7. Tech Stack', patterns: ['Tech Stack', 'Teknologi'] },
      };
      if (proj.prd && slotMap[key]) {
        const matchedKey = Object.keys(proj.prd).find(k =>
          slotMap[key].patterns.some(p => k.toLowerCase().includes(p.toLowerCase()))
        );
        proj.prd[matchedKey || slotMap[key].label] = newContent;
      }
    }

    proj.updatedAt = new Date().toISOString();
    state.editingPrdKey = null;
    saveState();
    render();
    showToast('Bagian PRD berhasil diperbarui!');
  },

  openAddPrdSection() {
    state.modal = { type: 'addPrdSection' };
    render();
  },

  submitAddPrdSection() {
    const titleEl = document.getElementById('newPrdSectionTitle');
    const contentEl = document.getElementById('newPrdSectionContent');
    const title = titleEl ? titleEl.value.trim() : '';
    const content = contentEl ? contentEl.value.trim() : '';
    if (!title || !content) {
      showToast('Judul dan isi informasi tidak boleh kosong!');
      return;
    }
    const proj = getActiveProject();
    proj.customSections = proj.customSections || [];
    proj.customSections.push({
      id: 'cs_' + Date.now(),
      title,
      content,
    });
    proj.updatedAt = new Date().toISOString();
    state.modal = null;
    saveState();
    render();
    showToast(`Bagian "${title}" ditambahkan ke PRD!`);
  },

  deleteCustomPrdSection(id) {
    const proj = getActiveProject();
    if (!Array.isArray(proj.customSections)) return;
    proj.customSections = proj.customSections.filter(cs => cs.id !== id);
    proj.updatedAt = new Date().toISOString();
    saveState();
    render();
    showToast('Bagian tambahan dihapus dari PRD.');
  },

  promptAddSubTask(phase) {
    state.modal = { type: 'addSubTask', phase };
    render();
    setTimeout(() => {
      const el = document.getElementById('newSubTaskTitle');
      if (el) el.focus();
    }, 50);
  },

  submitAddSubTask() {
    const titleEl = document.getElementById('newSubTaskTitle');
    const descEl = document.getElementById('newSubTaskDesc');
    const title = titleEl ? titleEl.value.trim() : '';
    if (!title || !state.modal || !state.modal.phase) return;
    const phase = state.modal.phase;
    const phaseShort = phase.replace(/^Fase\s*\d+:\s*/i, '');
    const desc = descEl && descEl.value.trim() ? descEl.value.trim() : `Pengerjaan sub-task untuk modul ${phaseShort}.`;
    const proj = getActiveProject();
    const newTaskId = `t-${Date.now()}`;
    proj.tasks.push({
      id: newTaskId,
      phase: phase,
      title: title,
      desc: desc,
      status: 'todo',
      completed: false
    });
    proj.updatedAt = new Date().toISOString();
    state.modal = null;
    saveState();
    render();
    showToast(`Sub-task baru ditambahkan ke ${phaseShort}.`);
  },

  toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  },

  copyAIPrompt() {
    copyText(getAIAgentPrompt(), 'Prompt AI Coding Agent disalin ke clipboard!');
  },

  async inspectReferenceLink() {
    const inputEl = document.getElementById('quickRefUrlInput');
    const url = (inputEl ? inputEl.value : (getActiveProject().referenceUrl || '')).trim();
    if (!url || !/^https?:\/\//i.test(url)) {
      showToast('Masukkan URL valid yang diawali http:// atau https://');
      return;
    }
    state.isCheckingLink = true;
    render();
    try {
      const res = await fetch('/api/fetch-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      if (res.ok) {
        const data = await res.json();
        const found = (data.links || []).find(l => l.ok);
        if (found) {
          state.linkPreview = found;
          showToast(`Link terbaca (${found.source || 'direct'}): ${found.title || found.url}`);
        } else {
          state.linkPreview = null;
          showToast('Link tidak dapat diakses atau diblokir oleh situs tujuan.');
        }
      } else {
        showToast('Gagal menghubungi server pembaca link.');
      }
    } catch {
      showToast('Koneksi ke server pembaca link gagal.');
    } finally {
      state.isCheckingLink = false;
      render();
    }
  },

  clearLinkPreview() {
    state.linkPreview = null;
    render();
  },

  async refinePrdWithAI(presetInstruction) {
    const inputEl = document.getElementById('prdRefineInput');
    const instruction = (presetInstruction || (inputEl ? inputEl.value : '')).trim();
    if (!instruction) {
      showToast('Tulis instruksi penyempurnaan terlebih dahulu.');
      return;
    }
    const proj = getActiveProject();
    state.isRefining = true;
    render();
    try {
      const res = await fetch('/api/refine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idea: proj.ideaInput || proj.answers?.idea || proj.name,
          currentPrd: proj.prd || {},
          currentTasks: proj.tasks || [],
          instruction,
          referenceUrl: proj.referenceUrl || ''
        })
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.success && data.prd) {
          proj.prd = data.prd;
          proj.prdOverrides = {};
          proj.lastMeta = {
            engine: data.refinedBy || proj.lastMeta?.engine || 'ai-refiner',
            mlAnalysis: data.mlAnalysis || proj.lastMeta?.mlAnalysis || null,
            analyzedLinks: data.analyzedLinks || proj.lastMeta?.analyzedLinks || []
          };
          if (Array.isArray(data.tasks) && data.tasks.length > 0) {
            proj.tasks = data.tasks.map(normalizeTask);
          }
          proj.updatedAt = new Date().toISOString();
          saveState();
          showToast('PRD & Task List berhasil disempurnakan!');
        } else {
          showToast(data?.error || 'Gagal menyempurnakan PRD.');
        }
      } else {
        showToast('Server gagal memproses penyempurnaan PRD.');
      }
    } catch {
      showToast('Koneksi ke server AI terputus.');
    } finally {
      state.isRefining = false;
      render();
    }
  },

  downloadMarkdown() {
    const proj = getActiveProject();
    const title = (proj.answers.idea || proj.ideaInput || proj.name || 'prd-produk').replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
    triggerBlobDownload(getFullMarkdown(), 'text/markdown;charset=utf-8', `${title}.md`, 'File Markdown (.md) berhasil diunduh!');
  },

  downloadText() {
    const proj = getActiveProject();
    const title = (proj.answers.idea || proj.ideaInput || proj.name || 'prd-produk').replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
    const plain = getFullMarkdown()
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/`{1,3}([^`]*)`{1,3}/g, '$1');
    triggerBlobDownload(plain, 'text/plain;charset=utf-8', `${title}.txt`, 'File Plain Text (.txt) berhasil diunduh!');
  },

  downloadHTML() {
    const proj = getActiveProject();
    const title = (proj.answers.idea || proj.ideaInput || proj.name || 'prd-produk').replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
    const prdHtml = markdownToHtml(getFullMarkdown());
    const htmlDoc = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(proj.name || 'Dokumen PRD')}</title>
  <style>
    body { font-family: 'Inter', 'Segoe UI', sans-serif; max-width: 880px; margin: 40px auto; padding: 0 24px; line-height: 1.7; color: #0f172a; background: #ffffff; }
    h1 { font-size: 2rem; border-bottom: 2px solid #6366f1; padding-bottom: 8px; }
    h2 { font-size: 1.4rem; margin-top: 2rem; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; }
    h3 { font-size: 1.15rem; margin-top: 1.5rem; color: #334155; }
    code { font-family: Consolas, monospace; background: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-size: 0.9em; }
    pre { background: #0f172a; color: #e2e8f0; padding: 16px; border-radius: 10px; overflow-x: auto; }
    pre code { background: transparent; color: inherit; padding: 0; }
    table { border-collapse: collapse; width: 100%; margin: 16px 0; }
    th, td { border: 1px solid #cbd5e1; padding: 10px 14px; text-align: left; }
    th { background: #f8fafc; }
    blockquote { border-left: 4px solid #6366f1; margin: 16px 0; padding: 4px 16px; color: #475569; background: #f8fafc; }
  </style>
</head>
<body>
${prdHtml}
</body>
</html>`;
    triggerBlobDownload(htmlDoc, 'text/html;charset=utf-8', `${title}.html`, 'File HTML (.html) berhasil diunduh!');
  },

  downloadWord() {
    const proj = getActiveProject();
    const title = (proj.answers.idea || proj.ideaInput || proj.name || 'prd-produk').replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
    const prdHtml = markdownToHtml(getFullMarkdown());
    const wordContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>${esc(proj.name || 'Dokumen PRD')}</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 11pt; line-height: 1.6; color: #1e293b; padding: 24px; }
          h1 { font-size: 20pt; color: #0f172a; border-bottom: 2pt solid #0284c7; padding-bottom: 6px; margin-top: 24px; }
          h2 { font-size: 15pt; color: #1e293b; margin-top: 20px; border-bottom: 1pt solid #cbd5e1; padding-bottom: 4px; }
          h3 { font-size: 12.5pt; color: #334155; margin-top: 16px; }
          p, li { font-size: 11pt; margin-bottom: 6px; }
          table { border-collapse: collapse; width: 100%; margin: 12px 0; }
          th, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left; }
          th { background-color: #f1f5f9; font-weight: bold; }
          code { font-family: Consolas, monospace; background-color: #f1f5f9; padding: 2px 5px; font-size: 10pt; border-radius: 3px; }
          pre { background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 12px; font-family: Consolas, monospace; font-size: 9.5pt; }
          blockquote { border-left: 3px solid #0284c7; margin-left: 0; padding-left: 12px; color: #475569; }
          hr { border: none; border-top: 1px solid #e2e8f0; margin: 24px 0; }
        </style>
      </head>
      <body>
        ${prdHtml}
      </body>
      </html>
    `;
    triggerBlobDownload('\ufeff' + wordContent, 'application/msword', `${title}.doc`, 'File Word (.doc) berhasil diunduh!');
  },

  printOrExportPDF() {
    window.print();
  }
};

// Initial Render
render();

// Check if backend AI is available
async function initServerStatus() {
  try {
    const res = await fetch('/api/status');
    if (res.ok) {
      const data = await res.json();
      if (data && data.status === 'ok') {
        state.serverStatus = data;
        render();
      }
    }
  } catch {}
}
initServerStatus();
