// Lightweight Machine Learning Semantic Engine (TF-IDF + Cosine Similarity + Keyword Extraction)
// Zero external dependencies; runs in both Node.js (server.js) and Browser (synthesizer.js / main.js).

const STOPWORDS = new Set([
  'yang', 'dan', 'di', 'ke', 'dari', 'untuk', 'dengan', 'pada', 'adalah', 'itu', 'ini',
  'atau', 'juga', 'akan', 'bisa', 'dapat', 'ada', 'tidak', 'ya', 'saya', 'aku', 'kamu',
  'kita', 'kami', 'mereka', 'nya', 'sebagai', 'dalam', 'oleh', 'agar', 'supaya', 'karena',
  'seperti', 'misal', 'contoh', 'buat', 'bikin', 'membuat', 'website', 'web', 'aplikasi',
  'sistem', 'platform', 'app', 'fitur', 'secara', 'lebih', 'sangat', 'the', 'and', 'for',
  'with', 'that', 'this', 'from', 'into', 'your', 'about', 'mau', 'ingin', 'punya'
]);

const DOMAIN_CORPUS = {
  lms_education:
    'pembelajaran belajar kursus edukasi pendidikan sekolah kuliah kampus mahasiswa siswa murid guru dosen pengajar mentor tutor kelas materi modul kurikulum silabus video pembelajaran artikel kuis ujian soal evaluasi nilai rapor sertifikat progres belajar streak forum diskusi tugas pengumpulan latihan bootcamp elearning e-learning lms academy',
  retail_pos:
    'kasir pos point of sale toko warung kedai minimarket supermarket retail grosir sembako barcode scanner keranjang belanja struk thermal kembalian tunai qris shift kasir laci kas modal awal void stok barang penjualan harian omzet',
  ecommerce:
    'ecommerce e-commerce marketplace toko online olshop katalog produk varian ukuran warna keranjang checkout ongkir ongkos kirim kurir ekspedisi resi ulasan rating pembeli penjual promo voucher diskon wishlist',
  clinic:
    'klinik dokter pasien perawat apotek apoteker puskesmas rumah sakit rekam medis rme soap diagnosa keluhan gejala tanda vital resep e-resep obat dosis alergi poli antrean kunjungan jadwal praktik kesehatan medis',
  booking_facility:
    'booking reservasi pemesanan jadwal slot waktu kalender lapangan futsal badminton gor olahraga studio foto barbershop salon spa pijat terapi meeting room antrian kedatangan dp konfirmasi',
  workflow_automation:
    'workflow otomasi automation pipeline alur kerja task manager manajemen proyek kanban board sprint backlog tiket issue tim kolaborasi notifikasi webhook trigger scheduler trello jira notion asana',
  finance:
    'keuangan finansial uang anggaran budget pengeluaran pemasukan dompet tabungan rekening arus kas cashflow investasi tagihan hutang piutang pajak akuntansi jurnal neraca laba rugi',
  fnb_resto:
    'restoran kafe cafe kedai kopi warkop rumah makan kuliner makanan minuman menu dapur kitchen display meja dine in takeaway pesan antar pelayan barista bahan baku resep porsi',
  rental:
    'rental sewa persewaan mobil motor kendaraan armada alat berat kamera tenda durasi sewa harian mingguan pengembalian keterlambatan denda ktp jaminan inspeksi kondisi',
  laundry:
    'laundry cuci setrika kiloan satuan cucian detergen pewangi rak penyimpanan antar jemput nota berat kg estimasi selesai',
  kos_properti:
    'kos kost kontrakan apartemen sewa kamar properti hunian penghuni penyewa tagihan bulanan listrik air jatuh tempo fasilitas komplain perbaikan unit lantai',
  community_social:
    'komunitas forum diskusi postingan artikel blog berita komentar like berbagi event acara relawan donasi galang dana anggota member direktori profil sosial media'
};

function stemToken(token) {
  let t = token.toLowerCase().trim();
  if (t.length <= 3) return t;
  // Light Indonesian & English morphological normalization
  t = t
    .replace(/^(mem|men|meng|meny|pem|pen|peng|peny|ber|ter|per|di|ke|se)/, '')
    .replace(/(kan|an|i|nya|lah|kah|ing|ed|s)$/, '');
  return t.length >= 2 ? t : token;
}

export function tokenize(text, includeBigrams = true) {
  const cleaned = (text || '')
    .toLowerCase()
    .replace(/https?:\/\/[^\s]+/g, ' ')
    .replace(/[^a-z0-9\s-]/g, ' ');
  const rawWords = cleaned.split(/\s+/).filter(w => w.length >= 2 && !STOPWORDS.has(w));
  const stems = rawWords.map(stemToken).filter(w => w.length >= 2);
  const tokens = [...rawWords, ...stems];

  if (includeBigrams && rawWords.length > 1) {
    for (let i = 0; i < rawWords.length - 1; i++) {
      tokens.push(`${rawWords[i]}_${rawWords[i + 1]}`);
    }
  }
  return tokens;
}

// Precompute IDF across the domain corpus
const corpusEntries = Object.entries(DOMAIN_CORPUS).map(([domain, doc]) => ({
  domain,
  tokens: tokenize(doc, true)
}));

const dfMap = new Map();
for (const { tokens } of corpusEntries) {
  const unique = new Set(tokens);
  for (const tok of unique) {
    dfMap.set(tok, (dfMap.get(tok) || 0) + 1);
  }
}

const NUM_DOCS = corpusEntries.length;
function getIdf(term) {
  const df = dfMap.get(term) || 0;
  return Math.log((NUM_DOCS + 1) / (df + 1)) + 1;
}

function buildTfIdfVector(tokens) {
  const tf = new Map();
  for (const tok of tokens) {
    tf.set(tok, (tf.get(tok) || 0) + 1);
  }
  const vec = new Map();
  let normSq = 0;
  const total = tokens.length || 1;
  for (const [tok, count] of tf.entries()) {
    const weight = (count / total) * getIdf(tok);
    vec.set(tok, weight);
    normSq += weight * weight;
  }
  return { vec, norm: Math.sqrt(normSq) || 1 };
}

const domainVectors = corpusEntries.map(({ domain, tokens }) => ({
  domain,
  ...buildTfIdfVector(tokens)
}));

function cosineSimilarity(a, b) {
  let dot = 0;
  for (const [term, weightA] of a.vec.entries()) {
    const weightB = b.vec.get(term);
    if (weightB) dot += weightA * weightB;
  }
  return dot / (a.norm * b.norm);
}

export function extractTopKeywords(text, limit = 6) {
  const cleaned = (text || '')
    .toLowerCase()
    .replace(/https?:\/\/[^\s]+/g, ' ')
    .replace(/[^a-z0-9\s-]/g, ' ');
  const words = cleaned.split(/\s+/).filter(w => w.length >= 3 && !STOPWORDS.has(w));
  const scores = new Map();
  for (const w of words) {
    const idf = getIdf(w);
    scores.set(w, (scores.get(w) || 0) + idf);
  }
  return Array.from(scores.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([word]) => word);
}

const CAPABILITY_PATTERNS = {
  auth: /\b(login|register|daftar akun|akun|oauth|sso|role|hak akses|rbac)\b/i,
  realtime: /\b(realtime|real-time|live|websocket|chat|notifikasi langsung)\b/i,
  payment: /\b(bayar|pembayaran|langganan|subscription|qris|midtrans|stripe|checkout|invoice|harga)\b/i,
  ai_assistant: /\b(ai|kecerdasan buatan|chatbot|llm|rekomendasi|otomatis|generate|analisis cerdas)\b/i,
  gamification: /\b(gamifikasi|poin|badge|lencana|leaderboard|peringkat|streak|level|xp)\b/i,
  file_upload: /\b(upload|unggah|pdf|video|gambar|dokumen|lampiran|media|streaming)\b/i,
  analytics: /\b(analitik|grafik|statistik|chart|metrik|dashboard|laporan|kpi)\b/i,
  notification: /\b(notifikasi|pengingat|reminder|whatsapp|email|push notification|alert)\b/i,
  offline_pwa: /\b(offline|pwa|mobile|android|ios|sinkronisasi)\b/i
};

export function detectCapabilities(text) {
  const input = text || '';
  const matched = [];
  for (const [cap, regex] of Object.entries(CAPABILITY_PATTERNS)) {
    if (regex.test(input)) {
      matched.push(cap);
    }
  }
  return matched;
}

export function classifyIntentML(text) {
  const tokens = tokenize(text, true);
  const capabilities = detectCapabilities(text);
  if (tokens.length === 0) {
    return { domain: 'general', secondaryDomain: null, confidence: 0, scores: {}, topKeywords: [], capabilities };
  }

  const inputVec = buildTfIdfVector(tokens);
  const scores = {};
  const ranked = [];

  for (const dv of domainVectors) {
    const sim = cosineSimilarity(inputVec, dv);
    scores[dv.domain] = Number(sim.toFixed(4));
    ranked.push({ domain: dv.domain, score: sim });
  }

  ranked.sort((a, b) => b.score - a.score);
  const top = ranked[0] || { domain: 'general', score: 0 };
  const second = ranked[1] || { domain: 'general', score: 0 };

  let bestDomain = top.score >= 0.045 ? top.domain : 'general';
  let secondaryDomain =
    bestDomain !== 'general' &&
    second.score >= 0.045 &&
    second.score >= 0.45 * top.score
      ? second.domain
      : null;

  return {
    domain: bestDomain,
    secondaryDomain,
    confidence: Number(top.score.toFixed(4)),
    scores,
    topKeywords: extractTopKeywords(text, 6),
    capabilities
  };
}
