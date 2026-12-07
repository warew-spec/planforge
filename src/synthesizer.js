// Domain-Aware Context Synthesizer for PlanForge Studio
// Powered by TF-IDF + Cosine Similarity ML Semantic Engine
import { classifyIntentML } from './ml-engine.js';
import { retrieveDomainBlueprint } from './knowledge-base.js';

export function detectDomain(text) {
  const ml = classifyIntentML(text);
  if (ml.domain !== 'general') {
    return ml.domain;
  }
  const t = (text || '').toLowerCase();
  if (/kasir|pos|point of sale|minimarket|supermarket|toko|warung|kedai|sembako|retail|penjualan barang|belanja/i.test(t)) return 'retail_pos';
  if (/workflow|otomasi|automation|alur kerja|pipeline|task manager|project manager|kanban|trello|jira|notion|diagram alur/i.test(t)) return 'workflow_automation';
  if (/rental|sewa|persewaan|mobil|motor|kendaraan|armada|alat berat/i.test(t)) return 'rental';
  if (/booking|reservasi|futsal|badminton|lapangan|gor|olahraga|salon|barber|spa/i.test(t)) return 'booking_facility';
  if (/laundry|cuci|setrika|kiloan|cucian/i.test(t)) return 'laundry';
  if (/kos|kost|kontrakan|sewa kamar|apartemen|properti|penghuni/i.test(t)) return 'kos_properti';
  if (/restoran|cafe|kafe|rumah makan|makanan|minuman|kuliner|food|menu makanan/i.test(t)) return 'fnb_resto';
  if (/e-commerce|ecommerce|toko online|marketplace|jual beli online|olshop/i.test(t)) return 'ecommerce';
  if (/keuangan|uang|anggaran|budget|pengeluaran|pemasukan|catat uang|finansial|dompet/i.test(t)) return 'finance';
  if (/kursus|belajar|pembelajaran|e-learning|elearning|lms|sekolah|edukasi|pelatihan|materi|kelas online|kuis|ujian|siswa|mahasiswa|guru|dosen|akademik/i.test(t)) return 'lms_education';
  if (/klinik|dokter|pasien|rekam medis|obat|apotek|kesehatan|rumah sakit|puskesmas/i.test(t)) return 'clinic';
  if (/komunitas|forum|diskusi|artikel|blog|event|donasi|relawan/i.test(t)) return 'community_social';
  return 'general';
}

export function synthesizeContextualPRDAndTasks(idea, answers = {}, linkSummaries = []) {
  const cleanIdea = (idea || answers.idea || 'Aplikasi Web Inovatif').trim();
  const validLinks = Array.isArray(linkSummaries) ? linkSummaries.filter(l => l && l.ok) : [];
  const linkTextForDetection = validLinks.map(l => `${l.title || ''} ${l.description || ''} ${l.headings || ''} ${(l.features || []).join(' ')}`).join(' ');
  const combinedInput = `${cleanIdea} ${cleanIdea} ${cleanIdea} ${answers.features || ''} ${linkTextForDetection}`;
  const mlResult = classifyIntentML(combinedInput);
  const domain = mlResult.domain !== 'general' ? mlResult.domain : detectDomain(combinedInput);
  const blueprint = retrieveDomainBlueprint({ ...mlResult, domain });
  const tech = answers.tech || 'Next.js 14 (App Router), TypeScript, Tailwind CSS, Supabase / PostgreSQL';

  let config;

  if (domain === 'retail_pos') {
    config = {
      title: `Sistem POS & Kasir Terintegrasi (${cleanIdea})`,
      targetUser: 'Kasir operasional, staf gudang, dan pemilik usaha toko/minimarket.',
      problem: 'Proses checkout lambat saat jam sibuk, kesalahan penghitungan kembalian, stok barang sering selisih tanpa jejak, dan sulit melihat omzet riil harian.',
      phases: [
        {
          name: 'Layar Kasir & Barcode Scanner',
          tasks: [
            { title: 'Pindai Barcode & Pencarian Cepat Produk', desc: 'Implementasi input barcode scanner (USB/Bluetooth) dengan latensi deteksi < 100ms dan pencarian fallback nama produk.' },
            { title: 'Keranjang Belanja & Kalkulasi Subtotal', desc: 'Manajemen state keranjang kasir, update kuantitas seketika, dan perhitungan subtotal otomatis tanpa lag.' },
            { title: 'Perhitungan Diskon, Pajak & Kembalian', desc: 'Penerapan diskon per item/total belanja, kalkulasi PPN otomatis, dan kalkulator nominal uang tunai serta kembalian.' },
            { title: 'Fitur Tahan / Pending Transaksi (Hold Bill)', desc: 'Fitur menahan sementara keranjang pelanggan yang sedang mengantre untuk melayani pelanggan berikutnya.' }
          ]
        },
        {
          name: 'Manajemen Produk & Stok Inventori',
          tasks: [
            { title: 'Katalog Produk & Kategori Barang', desc: 'Daftar master produk dengan kode SKU unik, barcode, kategori, harga beli, dan harga jual.' },
            { title: 'Form Tambah & Edit Varian Barang', desc: 'Modal antarmuka penambahan barang baru dengan validasi field wajib dan penentuan level stok minimum.' },
            { title: 'Pencatatan Stok Masuk (Stock In) & Opname', desc: 'Alur input barang masuk dari supplier dan fitur penyesuaian selisih stok fisik vs sistem.' },
            { title: 'Peringatan Otomatis Ambang Batas Stok Menipis', desc: 'Badge peringatan visual dan filter instan untuk seluruh barang dengan stok di bawah batas aman.' }
          ]
        },
        {
          name: 'Multi-Metode Pembayaran & Transaksi',
          tasks: [
            { title: 'Alur Pembayaran Tunai & Validasi Kembalian', desc: 'Input nominal uang terima dengan tombol pecahan cepat (10rb, 20rb, 50rb, 100rb, Uang Pas).' },
            { title: 'Integrasi Pembayaran Non-Tunai (QRIS & Kartu)', desc: 'Tampilan antarmuka QRIS dinamis/statis dan konfirmasi nomor referensi EDC debit/kredit.' },
            { title: 'Penerbitan Struk Digital & Cetak Thermal', desc: 'Format layout struk belanja standar 58mm/80mm untuk printer thermal ESC/POS serta opsi kirim WhatsApp.' },
            { title: 'Fitur Pembatalan (Void) & Otorisasi Supervisor', desc: 'Alur pembatalan item atau transaksi dengan validasi PIN khusus manajer/supervisor.' }
          ]
        },
        {
          name: 'Buka & Tutup Shift Kasir',
          tasks: [
            { title: 'Input Modal Kas Awal (Opening Float)', desc: 'Form pencatatan saldo uang kas awal di laci kasir saat pergantian shift dimulai.' },
            { title: 'Rekapitulasi Kas Fisik vs Total Sistem (Closing)', desc: 'Pencatatan penghitungan uang fisik akhir shift dan komparasi dengan akumulasi transaksi sistem.' },
            { title: 'Cetak Laporan Ringkasan Shift Kasir', desc: 'Pencetakan nota rekap shift berisi total penjualan tunai, QRIS, void, dan selisih kas.' }
          ]
        },
        {
          name: 'Laporan Penjualan & Rekap Laba',
          tasks: [
            { title: 'Dashboard Ringkasan Omzet & Laba Bersih Harian', desc: 'Visualisasi metrik KPI: total omzet kotor, estimasi laba kotor, jumlah transaksi, dan rata-rata belanja.' },
            { title: 'Laporan Daftar Produk Terlaris (Fast Moving)', desc: 'Tabel peringkat barang paling laku berdasarkan volume penjualan dan kontribusi profit.' },
            { title: 'Ekspor Rekapitulasi Transaksi ke Excel & PDF', desc: 'Fitur unduh laporan transaksi lengkap dengan rentang tanggal fleksibel dalam format spreadsheet.' }
          ]
        },
        {
          name: 'Pengaturan Toko & Manajemen Akun',
          tasks: [
            { title: 'Konfigurasi Profil Usaha & Format Struk', desc: 'Pengaturan nama toko, alamat, nomor telepon, logo, dan pesan footer pada struk kasir.' },
            { title: 'Manajemen Peran Pengguna (Kasir vs Pemilik)', desc: 'Pembatasan hak akses kasir agar tidak bisa mengubah harga master atau melihat laba bersih.' },
            { title: 'Penyimpanan Lokal & Sinkronisasi Data', desc: 'Mekanisme penyimpanan transaksi lokal (IndexedDB) agar kasir tetap bisa beroperasi saat koneksi terputus.' }
          ]
        }
      ],
      fr: [
        {
          id: 'FR-001',
          name: 'Pencarian & Pemindaian Barcode Produk',
          actor: 'Kasir',
          pre: 'Sistem berada di halaman layar kasir aktif dan shift telah dibuka.',
          in: 'Scan kode barcode melalui alat scanner barcode atau ketik nama/SKU produk.',
          proc: 'Sistem mencocokkan input dengan master data produk. Jika ditemukan, produk langsung ditambahkan ke keranjang belanja dengan kuantitas default 1. Jika produk sudah ada di keranjang, kuantitas bertambah 1.',
          out: 'Item muncul di daftar keranjang kasir beserta harga dan subtotal terupdate.',
          err: 'Jika barcode tidak terdaftar, bunyikan nada peringatan dan tampilkan notifikasi "Produk tidak ditemukan".'
        },
        {
          id: 'FR-002',
          name: 'Manajemen Keranjang Belanja Kasir',
          actor: 'Kasir',
          pre: 'Terdapat minimal satu item di dalam keranjang belanja.',
          in: 'Klik tombol tambah/kurang kuantitas, input kuantitas langsung, atau klik tombol hapus baris.',
          proc: 'Sistem memvalidasi ketersediaan stok fisik barang. Kuantitas tidak boleh melebihi sisa stok riil. Subtotal item dan total belanja dihitung ulang seketika.',
          out: 'Tampilan tabel keranjang diperbarui dan total tagihan disesuaikan.',
          err: 'Peringatan muncul jika kuantitas yang diminta melebihi sisa stok di inventori.'
        },
        {
          id: 'FR-003',
          name: 'Penyelesaian Transaksi Pembayaran Tunai & QRIS',
          actor: 'Kasir',
          pre: 'Total belanja > 0 dan pelanggan memilih metode bayar.',
          in: 'Pilihan metode pembayaran (Tunai / QRIS), nominal uang yang diserahkan pelanggan.',
          proc: 'Sistem memverifikasi nominal bayar >= total tagihan. Sistem menghitung uang kembalian = uang terima - total tagihan. Sesi transaksi disimpan permanen ke database dan stok berkurang secara atomik.',
          out: 'Dialog kembalian muncul, laci kasir terbuka, dan opsi cetak struk aktif.',
          err: 'Tombol bayar dinonaktifkan jika nominal tunai kurang dari total belanja.'
        },
        {
          id: 'FR-004',
          name: 'Manajemen Stok Masuk & Penyesuaian Inventori',
          actor: 'Staf Gudang / Pemilik',
          pre: 'Pengguna memiliki hak akses pengelola stok.',
          in: 'Pilih produk, input jumlah barang masuk, harga beli satuan, dan nama supplier.',
          proc: 'Sistem memperbarui kolom stok produk (+ jumlah masuk), mencatat log mutasi stok masuk di tabel stock_movements, dan menghitung ulang rata-rata harga beli.',
          out: 'Stok produk bertambah dan riwayat mutasi tercatat lengkap dengan timestamp.',
          err: 'Penolakan input jika angka kuantitas barang masuk <= 0.'
        },
        {
          id: 'FR-005',
          name: 'Rekapitulasi Buka dan Tutup Shift Kasir',
          actor: 'Kasir',
          pre: 'Kasir telah login ke aplikasi.',
          in: 'Input nominal uang modal awal saat buka shift, dan input uang fisik saat tutup shift.',
          proc: 'Sistem mengunci shift sebelumnya, mencatat waktu buka/tutup, mengakumulasi seluruh transaksi tunai selama shift berlangsung, dan menghitung selisih kas fisik vs pencatatan sistem.',
          out: 'Laporan ringkasan shift ditampilkan dan status kasir berganti ke closed.',
          err: 'Kasir tidak dapat memproses transaksi penjualan sebelum membuka shift kasir.'
        }
      ],
      dataModel: `
- **products**: \`id\` (UUID, PK), \`sku\` (VARCHAR, UNIQUE), \`barcode\` (VARCHAR, INDEX), \`name\` (VARCHAR), \`category_id\` (FK), \`cost_price\` (NUMERIC), \`sell_price\` (NUMERIC), \`stock_qty\` (INT), \`min_stock\` (INT), \`unit\` (VARCHAR), \`is_active\` (BOOL)
- **categories**: \`id\` (UUID, PK), \`name\` (VARCHAR), \`slug\` (VARCHAR)
- **transactions**: \`id\` (UUID, PK), \`invoice_no\` (VARCHAR, UNIQUE), \`cashier_id\` (UUID, FK), \`shift_id\` (UUID, FK), \`subtotal\` (NUMERIC), \`discount_amount\` (NUMERIC), \`tax_amount\` (NUMERIC), \`total_amount\` (NUMERIC), \`payment_method\` (ENUM: cash, qris, debit, transfer), \`paid_amount\` (NUMERIC), \`change_amount\` (NUMERIC), \`created_at\` (TIMESTAMPTZ)
- **transaction_items**: \`id\` (UUID, PK), \`transaction_id\` (UUID, FK), \`product_id\` (UUID, FK), \`qty\` (INT), \`price\` (NUMERIC), \`subtotal\` (NUMERIC)
- **shifts**: \`id\` (UUID, PK), \`cashier_id\` (UUID, FK), \`opening_cash\` (NUMERIC), \`closing_cash\` (NUMERIC), \`expected_cash\` (NUMERIC), \`opened_at\` (TIMESTAMPTZ), \`closed_at\` (TIMESTAMPTZ)
- **stock_movements**: \`id\` (UUID, PK), \`product_id\` (UUID, FK), \`type\` (ENUM: in, out, adjustment, return), \`qty\` (INT), \`notes\` (TEXT), \`created_at\` (TIMESTAMPTZ)
`,
      apis: `
- \`POST /api/pos/checkout\` - Menyimpan transaksi penjualan kasir dan mengurangi stok secara atomik.
- \`GET /api/pos/products/search?q=\` - Pencarian cepat produk berdasarkan barcode atau nama barang.
- \`POST /api/pos/shifts/open\` - Membuka shift kerja kasir baru dengan input modal uang laci.
- \`POST /api/pos/shifts/close\` - Menutup shift kasir dan mencocokkan uang fisik dengan sistem.
- \`GET /api/inventory/items\` - Mengambil daftar inventori barang beserta status stok minimum.
- \`POST /api/inventory/stock-in\` - Menambahkan stok barang masuk dari supplier.
- \`GET /api/reports/sales-summary?start=&end=\` - Rekap omzet, laba kotor, dan jumlah transaksi.
`
    };
  } else if (domain === 'rental') {
    config = {
      title: `Platform Rental & Manajemen Sewa Armada (${cleanIdea})`,
      targetUser: 'Pelanggan penyewa kendaraan/alat, staf administrasi rental, dan pemilik bisnis.',
      problem: 'Jadwal armada tumpang tindih (double booking), dokumen KTP/SIM tercecer, keterlambatan pengembalian tanpa denda jelas, dan biaya servis armada tidak terpantau.',
      phases: [
        {
          name: 'Katalog Armada & Kalender Ketersediaan',
          tasks: [
            { title: 'Katalog Unit & Detail Spesifikasi', desc: 'Daftar armada/unit sewa dengan foto, nomor plat, tipe transmisi, kapasitas, dan tarif harian/mingguan.' },
            { title: 'Kalender Ketersediaan Real-Time', desc: 'Tampilan kalender interaktif yang menandai status unit: Tersedia, Dipesan, Sedang Disewa, atau Servis.' },
            { title: 'Filter Unit Berdasarkan Tanggal & Kategori', desc: 'Fitur pencarian armada yang tersedia pada rentang tanggal sewa yang dipilih penyewa.' }
          ]
        },
        {
          name: 'Booking & Verifikasi Identitas Penyewa',
          tasks: [
            { title: 'Formulir Pemesanan & Alur Data Penyewa', desc: 'Input identitas penyewa, nomor telepon, alamat, tanggal mulai, dan tanggal selesai sewa.' },
            { title: 'Upload & Validasi Dokumen (KTP / SIM)', desc: 'Fitur unggah foto KTP dan SIM penyewa dengan preview dan validasi kejelasan dokumen.' },
            { title: 'Persetujuan (Approval) Pemesanan oleh Admin', desc: 'Dashboard review dokumen penyewa untuk menyetujui atau menolak reservasi.' }
          ]
        },
        {
          name: 'Kontrak Sewa Digital & Pembayaran DP',
          tasks: [
            { title: 'Generate Surat Perjanjian Sewa Digital', desc: 'Pembuatan dokumen kontrak otomatis berisi klausul tanggung jawab, batas kilometer, dan denda.' },
            { title: 'Pembayaran Uang Muka (DP) & Pelunasan', desc: 'Integrasi bukti transfer / payment gateway untuk konfirmasi uang muka booking.' },
            { title: 'Penerbitan Invoice & Kwitansi Sewa', desc: 'Pembuatan invoice resmi dengan nomor unik dan rincian biaya sewa serta jaminan.' }
          ]
        },
        {
          name: 'Serah Terima Unit (Check-in & Check-out)',
          tasks: [
            { title: 'Checklist Kondisi Fisik Unit Saat Diambil', desc: 'Pencatatan kilometer awal, level bahan bakar, dan dokumentasi foto lecet/kondisi awal armada.' },
            { title: 'Tanda Tangan Digital Berita Acara Serah Terima', desc: 'Form tanda tangan touchscreen oleh penyewa dan petugas rental saat penyerahan kunci.' },
            { title: 'Inspeksi Kondisi Saat Pengembalian', desc: 'Pengecekan kilometer akhir, sisa bahan bakar, kebersihan, dan verifikasi kerusakan baru.' }
          ]
        },
        {
          name: 'Monitoring Pengembalian & Laporan Armada',
          tasks: [
            { title: 'Kalkulasi Denda Keterlambatan & Kerusakan', desc: 'Penghitungan denda otomatis jika pengembalian melewati jam toleransi sewa.' },
            { title: 'Pencatatan Servis Berkala & Ganti Oli', desc: 'Log pemeliharaan armada dengan alarm otomatis berdasarkan penambahan kilometer.' },
            { title: 'Laporan Pendapatan & Utilitas Armada', desc: 'Metrik rasio sewa per armada, total pendapatan bulanan, dan laba bersih operasional.' }
          ]
        }
      ],
      fr: [
        { id: 'FR-001', name: 'Pengecekan Ketersediaan Armada', actor: 'Penyewa / Admin', pre: 'Pengguna memasukkan tanggal sewa.', in: 'Tanggal mulai sewa, tanggal pengembalian, jenis armada.', proc: 'Sistem menyaring armada yang tidak memiliki jadwal bentrok pada rentang tanggal tersebut.', out: 'Daftar armada yang berstatus tersedia.', err: 'Pemberitahuan bahwa seluruh unit pada kategori tersebut sedang disewa.' },
        { id: 'FR-002', name: 'Unggah & Verifikasi Dokumen KTP/SIM', actor: 'Penyewa', pre: 'Penyewa mengisi form data diri booking.', in: 'Foto KTP dan SIM asli.', proc: 'Sistem memvalidasi format file (JPG/PNG/PDF, maks 5MB) dan menyimpan ke storage secure.', out: 'Dokumen terlampir dengan status "Menunggu Verifikasi".', err: 'Gagal unggah jika ukuran melebihi batas atau format tidak valid.' },
        { id: 'FR-003', name: 'Inspeksi Digital & Check-out Armada', actor: 'Staf Rental', pre: 'Pelanggan hadir untuk mengambil unit sewa.', in: 'Foto kondisi fisik 4 sisi, angka odometer, level bensin.', proc: 'Sistem membuat dokumen serah terima digital yang mengunci kondisi awal armada sebelum dipakai.', out: 'Berita acara serah terima terbit dan status armada berubah menjadi "In Use".', err: 'Pencegahan serah terima jika pembayaran DP/jaminan belum lunas.' }
      ],
      dataModel: `
- **vehicles**: \`id\` (UUID, PK), \`plate_no\` (VARCHAR, UNIQUE), \`name\` (VARCHAR), \`brand\` (VARCHAR), \`transmission\` (VARCHAR), \`daily_rate\` (NUMERIC), \`current_km\` (INT), \`status\` (ENUM: available, booked, rented, maintenance)
- **customers**: \`id\` (UUID, PK), \`full_name\` (VARCHAR), \`phone\` (VARCHAR), \`id_card_no\` (VARCHAR), \`id_card_image\` (VARCHAR), \`driver_license_image\` (VARCHAR)
- **rentals**: \`id\` (UUID, PK), \`rental_code\` (VARCHAR, UNIQUE), \`customer_id\` (UUID, FK), \`vehicle_id\` (UUID, FK), \`start_date\` (DATE), \`end_date\` (DATE), \`total_price\` (NUMERIC), \`deposit_amount\` (NUMERIC), \`status\` (ENUM: pending, confirmed, active, completed, cancelled)
- **inspections**: \`id\` (UUID, PK), \`rental_id\` (UUID, FK), \`type\` (ENUM: departure, return), \`odometer\` (INT), \`fuel_level\` (VARCHAR), \`notes\` (TEXT), \`photos\` (JSONB), \`inspected_at\` (TIMESTAMPTZ)
`,
      apis: `
- \`GET /api/rentals/available-vehicles?start=&end=\` - Cek armada yang siap disewa pada tanggal tertentu.
- \`POST /api/rentals/book\` - Membuat pemesanan sewa baru beserta unggahan dokumen.
- \`POST /api/rentals/inspection/handover\` - Mencatat kondisi awal saat unit diserahkan ke pelanggan.
- \`POST /api/rentals/inspection/return\` - Mencatat pengembalian unit dan menghitung denda bila ada.
- \`GET /api/rentals/calendar\` - Kalender jadwal penggunaan seluruh armada.
`
    };
  } else if (domain === 'booking_facility') {
    config = {
      title: `Sistem Reservasi & Booking Jadwal (${cleanIdea})`,
      targetUser: 'Pelanggan pemesan jadwal, resepsionis/kasir, dan pemilik fasilitas.',
      problem: 'Booking tumpang tindih akibat pencatatan manual via WhatsApp, uang muka tidak terverifikasi, dan pelanggan sering lupa jadwal tanpa adanya pengingat.',
      phases: [
        {
          name: 'Jadwal Interaktif & Ketersediaan Slot',
          tasks: [
            { title: 'Matriks Slot Waktu Harian & Mingguan', desc: 'Tampilan grid jam operasional per fasilitas/lapangan dengan penanda slot: Kosong, Terisi, atau Ditutup.' },
            { title: 'Manajemen Tarif Khusus (Reguler vs Prime Time)', desc: 'Pengaturan perbedaan harga untuk jam kerja reguler, malam hari, dan akhir pekan.' },
            { title: 'Pemilihan Tanggal & Durasi Booking', desc: 'Pemilih tanggal interaktif dengan kalkulasi instan total jam dan biaya sewa.' }
          ]
        },
        {
          name: 'Formulir Pemesanan & Alur Data Pelanggan',
          tasks: [
            { title: 'Input Identitas Pemesan & Nomor WhatsApp', desc: 'Form cepat tanpa registrasi rumit: nama tim/pemesan dan nomor WhatsApp aktif untuk notifikasi.' },
            { title: 'Kunci Slot Sementara (Anti Double-Booking)', desc: 'Fitur mengunci slot selama 10 menit saat pelanggan berada di halaman pembayaran.' },
            { title: 'Pilihan Tambahan Layanan / Sewa Alat', desc: 'Opsi add-on seperti sewa sepatu, bola, raket, atau instruktur/wasit.' }
          ]
        },
        {
          name: 'Pembayaran Uang Muka (DP) & Konfirmasi',
          tasks: [
            { title: 'Integrasi Pembayaran QRIS & Virtual Account', desc: 'Instan generate QRIS dan VA untuk pembayaran DP minimal 50% dari total booking.' },
            { title: 'Webhook Konfirmasi Pembayaran Otomatis', desc: 'Update status booking otomatis menjadi "Confirmed" begitu dana berhasil masuk.' },
            { title: 'Penerbitan Kode Booking & Tiket Masuk Digital', desc: 'Tampilan e-tiket dengan QR Code untuk diverifikasi petugas saat kedatangan.' }
          ]
        },
        {
          name: 'Notifikasi Pengingat & Manajemen Kedatangan',
          tasks: [
            { title: 'Pengingat Otomatis via WhatsApp (H-3 Jam)', desc: 'Kirim pesan pengingat jadwal otomatis ke nomor pemesan lengkap dengan lokasi & kode booking.' },
            { title: 'Fitur Check-in Pelanggan di Lokasi', desc: 'Pemindaian QR e-tiket oleh petugas kasir untuk mencatat kedatangan dan pelunasan sisa tagihan.' },
            { title: 'Manajemen Kebijakan Reschedule & Pembatalan', desc: 'Aturan perubahan jadwal maksimal H-1 dengan proteksi slot yang sudah dibayar.' }
          ]
        },
        {
          name: 'Laporan Okupansi & Pendapatan Fasilitas',
          tasks: [
            { title: 'Tingkat Okupansi Fasilitas (% Terpakai)', desc: 'Analisis persentase jam terisi vs kapasitas total untuk mengevaluasi jam sepi.' },
            { title: 'Laporan Rekapitulasi Pendapatan Harian & Bulanan', desc: 'Tabel total penerimaan DP, pelunasan di lokasi, dan pendapatan dari add-on.' }
          ]
        }
      ],
      fr: [
        { id: 'FR-001', name: 'Pemilihan Slot Waktu Real-Time', actor: 'Pelanggan', pre: 'Pelanggan membuka jadwal fasilitas.', in: 'Pilih fasilitas, tanggal, dan rentang jam.', proc: 'Sistem mengunci slot terpilih selama 10 menit untuk mencegah bentrok pemesanan antar pengguna.', out: 'Slot berubah status menjadi "Reserved Pending Payment".', err: 'Slot tidak bisa dipilih jika sudah terpesan oleh pihak lain.' },
        { id: 'FR-002', name: 'Verifikasi Pembayaran & Penerbitan E-Tiket', actor: 'Sistem', pre: 'Pelanggan melakukan pembayaran DP.', in: 'Notifikasi pembayaran dari gateway payment.', proc: 'Sistem memvalidasi nominal dan mengubah status menjadi "Confirmed", lalu meng-generate QR Code unik.', out: 'E-tiket terbit dan dikirimkan ke WhatsApp pemesan.', err: 'Jika batas waktu 10 menit habis tanpa pembayaran, slot otomatis dilepas kembali.' }
      ],
      dataModel: `
- **facilities**: \`id\` (UUID, PK), \`name\` (VARCHAR), \`type\` (VARCHAR), \`hourly_rate\` (NUMERIC), \`prime_rate\` (NUMERIC)
- **bookings**: \`id\` (UUID, PK), \`booking_code\` (VARCHAR, UNIQUE), \`facility_id\` (UUID, FK), \`customer_name\` (VARCHAR), \`customer_phone\` (VARCHAR), \`booking_date\` (DATE), \`start_time\` (TIME), \`end_time\` (TIME), \`total_amount\` (NUMERIC), \`paid_amount\` (NUMERIC), \`status\` (ENUM: pending, confirmed, checked_in, cancelled)
- **booking_slots**: \`id\` (UUID, PK), \`facility_id\` (UUID, FK), \`slot_date\` (DATE), \`slot_time\` (TIME), \`is_locked\` (BOOL), \`locked_until\` (TIMESTAMPTZ)
`,
      apis: `
- \`GET /api/booking/slots?facility_id=&date=\` - Mengambil status slot waktu pada tanggal tertentu.
- \`POST /api/booking/create\` - Mengunci slot dan membuat invoice pembayaran DP.
- \`POST /api/booking/checkin\` - Memvalidasi kedatangan pelanggan melalui scan QR Code booking.
`
    };
  } else if (domain === 'workflow_automation') {
    config = {
      title: `Platform Workflow Builder & Otomasi Alur Kerja (${cleanIdea})`,
      targetUser: 'Developer, operations team, dan manajer proyek yang membutuhkan orkestrasi alur kerja otomatis.',
      problem: 'Proses manual antar sistem terpisah memakan banyak waktu, rawan gagal di tengah jalan tanpa retry otomatis, dan sulit memantau status eksekusi secara visual.',
      phases: [
        {
          name: 'Visual Canvas & Node Editor',
          tasks: [
            { title: 'Kanvas Interaktif Drag-and-Drop', desc: 'Implementasi kanvas diagram alur kerja interaktif dengan fitur zoom, pan, dan penataan grid.' },
            { title: 'Katalog Node (Triggers, Actions & Logic)', desc: 'Komponen node visual dengan port input/output data dan form konfigurasi parameter.' },
            { title: 'Koneksi Garis (Edge Routing) & Validasi Relasi', desc: 'Penghubung antar node dengan kalkulasi kurva bezier dan validasi kompatibilitas tipe data.' }
          ]
        },
        {
          name: 'Sistem Trigger & Webhook Dispatcher',
          tasks: [
            { title: 'Penerima Webhook Masuk (Inbound Webhook)', desc: 'Endpoint khusus per workflow dengan otentikasi secret token untuk menerima payload data eksternal.' },
            { title: 'Penjadwalan Otomatis (Cron Job Trigger)', desc: 'Mekanisme pemicu alur kerja berkala berdasarkan interval waktu fleksibel (menit, jam, harian).' },
            { title: 'Antrean Event & Worker Queue', desc: 'Sistem antrean pemrosesan event asinkron untuk menjamin keandalan saat trafik webhook melonjak.' }
          ]
        },
        {
          name: 'Mesin Eksekusi & Pemrosesan Data',
          tasks: [
            { title: 'Mesin Percabangan Kondisional (If/Else Branching)', desc: 'Evaluasi ekspresi kondisi dinamis untuk merutekan alur eksekusi berdasarkan nilai data.' },
            { title: 'Transformasi Data & JSON Mapping', desc: 'Fasilitas memanipulasi struktur data output dari langkah sebelumnya ke parameter langkah selanjutnya.' },
            { title: 'Mekanisme Retry Otomatis & Penanganan Error', desc: 'Percobaan ulang otomatis (exponential backoff) saat service target mengalami kegagalan sementara.' }
          ]
        },
        {
          name: 'Credential Vault & Integrasi Layanan',
          tasks: [
            { title: 'Penyimpanan Kunci API Terenkripsi (Vault)', desc: 'Sistem penyimpanan rahasia (AES-256) untuk menyimpan token, password, dan API Key integrasi luar.' },
            { title: 'Konektor Universal HTTP Request & Webhook', desc: 'Node serbaguna untuk mengirim HTTP Request (GET, POST, PUT, DELETE) dengan custom headers.' },
            { title: 'Uji Coba Langkah Mandiri (Test Step & Dry Run)', desc: 'Fitur eksekusi uji coba per langkah node sebelum alur kerja diaktifkan secara live.' }
          ]
        },
        {
          name: 'Monitoring, Log Eksekusi & Riwayat Run',
          tasks: [
            { title: 'Daftar Riwayat Eksekusi (Run History)', desc: 'Tabel riwayat run workflow lengkap dengan indikator status Sukses, Gagal, durasi, dan waktu eksekusi.' },
            { title: 'Pemeriksa Payload Langkah (Step Inspector)', desc: 'Modal tinjauan mendalam input/output data mentah per node pada sesi eksekusi tertentu.' },
            { title: 'Notifikasi Alarm Error Alur Kerja (Alerting)', desc: 'Pengiriman pesan notifikasi otomatis saat workflow mengalami kegagalan kritis.' }
          ]
        }
      ],
      fr: [
        { id: 'FR-001', name: 'Desain Alur Kerja Visual pada Kanvas', actor: 'Pengguna', pre: 'Pengguna membuka editor kanvas.', in: 'Tarik node dari katalog dan hubungkan antar port port-out ke port-in.', proc: 'Sistem memvalidasi siklus tertutup (DAG validation) dan menyimpan struktur graf.', out: 'Graf alur kerja tersimpan dan siap dipublikasikan.', err: 'Peringatan muncul jika terjadi circular dependency tak terhingga.' },
        { id: 'FR-002', name: 'Eksekusi Otomatis Alur Kerja Melalui Pemicu', actor: 'Sistem / Webhook', pre: 'Alur kerja berstatus aktif.', in: 'Payload event eksternal atau pemicu jadwal waktu.', proc: 'Sistem memicu run baru, mengeksekusi langkah demi langkah secara berurutan, dan mencatat log hasil.', out: 'Status run tercatat dan aksi selesai dijalankan.', err: 'Jika satu langkah gagal, jalankan retry atau alihkan ke node penanganan error.' }
      ],
      dataModel: `
- **workflows**: \`id\` (UUID, PK), \`name\` (VARCHAR), \`description\` (TEXT), \`graph_data\` (JSONB), \`is_active\` (BOOL), \`created_at\` (TIMESTAMPTZ)
- **workflow_runs**: \`id\` (UUID, PK), \`workflow_id\` (UUID, FK), \`status\` (ENUM: running, success, failed), \`started_at\` (TIMESTAMPTZ), \`completed_at\` (TIMESTAMPTZ), \`duration_ms\` (INT)
- **step_executions**: \`id\` (UUID, PK), \`run_id\` (UUID, FK), \`node_id\` (VARCHAR), \`input_data\` (JSONB), \`output_data\` (JSONB), \`status\` (VARCHAR), \`error_message\` (TEXT)
- **credentials**: \`id\` (UUID, PK), \`name\` (VARCHAR), \`type\` (VARCHAR), \`encrypted_payload\` (TEXT), \`created_at\` (TIMESTAMPTZ)
`,
      apis: `
- \`POST /api/workflows\` - Membuat atau memperbarui definisi graf alur kerja.
- \`POST /api/workflows/:id/trigger\` - Memicu eksekusi alur kerja secara manual atau via webhook.
- \`GET /api/workflows/:id/runs\` - Mengambil daftar riwayat eksekusi alur kerja.
- \`GET /api/workflows/runs/:runId\` - Mengambil detail log eksekusi per node.
`
    };
  } else if (domain === 'lms_education') {
    config = {
      title: `Platform Pembelajaran Interaktif & LMS (${cleanIdea})`,
      targetUser: answers.audience || 'Siswa/mahasiswa, peserta pelatihan, pengajar/mentor, dan administrator akademik.',
      problem: 'Materi pembelajaran sering tersebar di banyak platform, progres belajar sulit dipantau secara terstruktur, dan evaluasi kuis belum terotomatisasi.',
      phases: [
        {
          name: 'Katalog Kursus & Kurikulum Terstruktur',
          tasks: [
            { title: 'Halaman Katalog Kelas & Pencarian Materi', desc: 'Tampilan daftar kelas/modul dengan filter kategori, tingkat kesulitan, dan pencarian instan.' },
            { title: 'Struktur Bab, Sub-Materi & Silabus', desc: 'Hierarki kurikulum berbasis modul dan pelajaran yang mudah dinavigasi peserta.' },
            { title: 'Pendaftaran Kelas & Akses Materi (Enrollment)', desc: 'Alur bergabung ke kelas serta penyimpanan daftar kelas aktif milik peserta.' }
          ]
        },
        {
          name: 'Ruang Belajar & Pemutar Konten Interaktif',
          tasks: [
            { title: 'Pemutar Video & Pembaca Artikel/Markdown', desc: 'Antarmuka belajar fokus (distraction-free) untuk video pembelajaran, teks materi, dan lampiran PDF.' },
            { title: 'Catatan Belajar & Bookmark Materi', desc: 'Fitur mencatat poin penting per materi dan menandai bagian yang ingin diulang.' },
            { title: 'Tandai Materi Selesai & Navigasi Lanjut', desc: 'Tombol "Tandai Selesai" untuk memperbarui progres belajar dan langsung lanjut ke materi berikutnya.' }
          ]
        },
        {
          name: 'Kuis Interaktif, Tugas & Evaluasi Otomatis',
          tasks: [
            { title: 'Mesin Kuis Pilihan Ganda & Isian', desc: 'Pengerjaan kuis dengan timer opsional, navigasi soal, dan penyimpanan jawaban sementara.' },
            { title: 'Penilaian Otomatis & Pembahasan Jawaban', desc: 'Kalkulasi skor instan setelah submit beserta kunci jawaban dan penjelasan setiap soal.' },
            { title: 'Pengumpulan Tugas & Umpan Balik Pengajar', desc: 'Form unggah tugas/tautan proyek serta kolom review dan nilai dari pengajar.' }
          ]
        },
        {
          name: 'Pelacakan Progres Belajar & Sertifikat',
          tasks: [
            { title: 'Dashboard Progres & Streak Belajar Peserta', desc: 'Visualisasi persentase kelulusan tiap modul, riwayat kuis, dan target belajar mingguan.' },
            { title: 'Generator Sertifikat Kelulusan Otomatis', desc: 'Penerbitan sertifikat digital (PDF/gambar) otomatis ketika peserta menuntaskan 100% syarat kelulusan.' }
          ]
        },
        {
          name: 'Dashboard Pengajar, Diskusi & Manajemen Konten',
          tasks: [
            { title: 'CMS Pembuat Materi & Bank Soal Pengajar', desc: 'Editor untuk menambah/mengubah modul, unggah materi, dan menyusun bank soal kuis.' },
            { title: 'Forum Tanya Jawab & Komentar per Materi', desc: 'Ruang diskusi kontekstual di bawah setiap pelajaran agar peserta bisa bertanya langsung.' },
            { title: 'Manajemen Peran (Peserta vs Pengajar vs Admin)', desc: 'Pembatasan hak akses pengelolaan kurikulum dan analitik keaktifan peserta.' }
          ]
        }
      ],
      fr: [
        { id: 'FR-001', name: 'Pencarian & Pendaftaran Kelas Pembelajaran', actor: 'Peserta Belajar', pre: 'Peserta membuka halaman katalog kelas.', in: 'Kata kunci pencarian, filter kategori, dan klik daftar kelas.', proc: 'Sistem memfilter kurikulum yang sesuai dan mencatat status enrollment peserta.', out: 'Kelas masuk ke dashboard "Belajar Saya" dan materi pertama siap dibuka.', err: 'Tampilkan pesan informatif jika kata kunci tidak ditemukan atau kelas sudah terdaftar.' },
        { id: 'FR-002', name: 'Penyelesaian Materi & Perhitungan Progres', actor: 'Peserta Belajar', pre: 'Peserta berada di ruang belajar suatu modul.', in: 'Klik tombol "Tandai Materi Selesai".', proc: 'Sistem mencatat completion timestamp pada lesson terkait dan menghitung ulang persentase progres modul.', out: 'Progress bar bertambah secara real-time dan materi berikutnya terbuka.', err: 'Simpan status secara lokal sementara jika koneksi terputus lalu sinkronkan ulang.' },
        { id: 'FR-003', name: 'Pengerjaan & Penilaian Kuis Otomatis', actor: 'Peserta Belajar', pre: 'Peserta memulai sesi kuis pada suatu bab.', in: 'Pilihan jawaban soal kuis dan klik "Kumpulkan".', proc: 'Sistem mencocokkan jawaban dengan kunci soal, menghitung skor akhir, dan menentukan status lulus/mengulang.', out: 'Skor akhir, status kelulusan, dan pembahasan jawaban langsung tampil.', err: 'Konfirmasi jika masih ada soal yang belum terjawab sebelum submit.' }
      ],
      dataModel: `
- **courses**: \`id\` (UUID, PK), \`title\` (VARCHAR), \`description\` (TEXT), \`level\` (VARCHAR), \`instructor_id\` (UUID), \`is_published\` (BOOLEAN)
- **lessons**: \`id\` (UUID, PK), \`course_id\` (UUID, FK), \`title\` (VARCHAR), \`content_type\` (VARCHAR), \`body_md\` (TEXT), \`sort_order\` (INT)
- **enrollments**: \`id\` (UUID, PK), \`user_id\` (UUID), \`course_id\` (UUID, FK), \`progress_pct\` (INT), \`completed_at\` (TIMESTAMPTZ)
- **quiz_attempts**: \`id\` (UUID, PK), \`user_id\` (UUID), \`lesson_id\` (UUID, FK), \`score\` (INT), \`passed\` (BOOLEAN), \`submitted_at\` (TIMESTAMPTZ)
`,
      apis: `
- \`GET /api/courses?q=&level=\` - Mengambil katalog kelas dan kurikulum pembelajaran.
- \`POST /api/courses/:id/enroll\` - Mendaftarkan peserta ke dalam kelas tertentu.
- \`POST /api/lessons/:id/complete\` - Menandai materi selesai dan memperbarui persentase progres belajar.
- \`POST /api/quizzes/:id/submit\` - Mengirim jawaban kuis dan menerima skor serta pembahasan otomatis.
`
    };
  } else if (domain === 'clinic') {
    config = {
      title: `Sistem Informasi Klinik & Rekam Medis (${cleanIdea})`,
      targetUser: answers.audience || 'Pasien, dokter/tenaga medis, petugas resepsionis, dan apoteker klinik.',
      problem: 'Pencatatan antrean pasien, riwayat rekam medis, dan penebusan resep masih manual sehingga waktu tunggu lama dan rawan salah baca.',
      phases: [
        {
          name: 'Pendaftaran Pasien & Manajemen Antrean',
          tasks: [
            { title: 'Registrasi Pasien Baru & Pencarian Data Pasien', desc: 'Form input identitas pasien lengkap beserta pencarian cepat berdasarkan nama atau nomor rekam medis.' },
            { title: 'Antrean Poli Real-Time & Pemanggilan Nomor', desc: 'Daftar antrean per poli/dokter dengan status Menunggu, Diperiksa, dan Selesai.' }
          ]
        },
        {
          name: 'Rekam Medis Elektronik (RME) & Konsultasi',
          tasks: [
            { title: 'Form Pemeriksaan SOAP & Tanda Vital', desc: 'Input keluhan, tekanan darah, suhu tubuh, diagnosa dokter, dan catatan tindakan medis.' },
            { title: 'Riwayat Kunjungan & Alergi Pasien', desc: 'Tampilan kronologis riwayat pemeriksaan sebelumnya serta peringatan alergi obat.' }
          ]
        },
        {
          name: 'Resep Obat, Farmasi & Jadwal Praktik',
          tasks: [
            { title: 'Pembuatan E-Resep & Stok Obat Apotek', desc: 'Input daftar obat, dosis, aturan pakai, dan pengurangan stok obat otomatis saat diserahkan.' },
            { title: 'Manajemen Jadwal Dokter & Laporan Kunjungan', desc: 'Pengaturan jadwal praktik dokter dan rekapitulasi jumlah kunjungan pasien harian/bulanan.' }
          ]
        }
      ],
      fr: [
        { id: 'FR-001', name: 'Pendaftaran & Antrean Pasien', actor: 'Resepsionis', pre: 'Pasien datang mendaftar ke klinik.', in: 'Data pasien dan pilihan poli tujuan.', proc: 'Sistem membuat nomor antrean baru dan menautkan ke jadwal dokter aktif.', out: 'Nomor antrean tampil di daftar tunggu poli.', err: 'Validasi duplikasi NIK/nomor rekam medis.' },
        { id: 'FR-002', name: 'Pencatatan Rekam Medis & E-Resep', actor: 'Dokter', pre: 'Pasien berstatus "Diperiksa".', in: 'Catatan SOAP, diagnosa, dan daftar obat resep.', proc: 'Sistem menyimpan rekam medis terenkripsi dan mengirim e-resep ke antrean farmasi.', out: 'Status kunjungan selesai dan apotek menerima resep.', err: 'Peringatan otomatis jika pasien memiliki alergi terhadap obat yang dipilih.' }
      ],
      dataModel: `
- **patients**: \`id\` (UUID, PK), \`mr_number\` (VARCHAR, UNIQUE), \`full_name\` (VARCHAR), \`birth_date\` (DATE), \`allergies\` (TEXT)
- **visits**: \`id\` (UUID, PK), \`patient_id\` (UUID, FK), \`doctor_name\` (VARCHAR), \`queue_no\` (INT), \`status\` (VARCHAR), \`visited_at\` (TIMESTAMPTZ)
- **medical_records**: \`id\` (UUID, PK), \`visit_id\` (UUID, FK), \`diagnosis\` (TEXT), \`notes\` (TEXT), \`prescription_json\` (JSONB)
`,
      apis: `
- \`GET /api/patients?q=\` - Mencari data pasien dan nomor rekam medis.
- \`POST /api/visits\` - Mendaftarkan kunjungan baru dan menghasilkan nomor antrean.
- \`POST /api/visits/:id/record\` - Menyimpan hasil pemeriksaan dokter dan e-resep.
`
    };
  } else if (domain === 'community_social') {
    const topicKw = mlResult.topKeywords.slice(0, 3).join(', ') || 'Komunitas';
    config = {
      title: `Platform Komunitas, Diskusi & Konten (${topicKw})`,
      targetUser: answers.audience || 'Anggota komunitas, kontributor konten, moderator, dan penyelenggara acara.',
      problem: 'Diskusi dan informasi komunitas tersebar di banyak grup chat sehingga sulit dicari, diarsipkan, dan dikelola secara terstruktur.',
      phases: [
        {
          name: 'Feed Konten, Artikel & Kategori Topik',
          tasks: [
            { title: 'Beranda Feed & Filter Kategori Topik', desc: 'Tampilan postingan terbaru dan terpopuler dengan filter topik serta pencarian instan.' },
            { title: 'Editor Postingan & Unggah Media', desc: 'Form pembuatan artikel/diskusi dengan dukungan Markdown, tag topik, dan lampiran gambar.' }
          ]
        },
        {
          name: 'Interaksi Diskusi, Komentar & Reaksi',
          tasks: [
            { title: 'Komentar Bertingkat (Thread) & Balasan', desc: 'Sistem diskusi terstruktur per postingan dengan notifikasi balasan.' },
            { title: 'Bookmark, Upvote & Moderasi Konten', desc: 'Fitur simpan konten favorit dan pelaporan/moderasi konten oleh admin.' }
          ]
        },
        {
          name: 'Direktori Anggota & Agenda Kegiatan',
          tasks: [
            { title: 'Profil Anggota & Lencana Kontribusi', desc: 'Halaman profil anggota lengkap dengan riwayat postingan dan peran komunitas.' },
            { title: 'Kalender Event & RSVP Peserta', desc: 'Publikasi jadwal acara komunitas beserta tombol konfirmasi kehadiran peserta.' }
          ]
        }
      ],
      fr: [
        { id: 'FR-001', name: 'Publikasi & Pencarian Konten Komunitas', actor: 'Anggota', pre: 'Anggota telah masuk ke platform.', in: 'Judul, tag topik, dan isi konten.', proc: 'Validasi konten, sanitasi HTML/Markdown, dan simpan ke feed publik.', out: 'Postingan tampil di beranda sesuai kategori.', err: 'Peringatan jika judul atau isi masih kosong.' },
        { id: 'FR-002', name: 'Diskusi & RSVP Agenda Acara', actor: 'Anggota', pre: 'Anggota membuka detail postingan atau acara.', in: 'Teks komentar atau klik tombol RSVP.', proc: 'Sistem menyimpan komentar/kehadiran dan memperbarui jumlah peserta.', out: 'Komentar tampil real-time dan status RSVP tercatat.', err: 'Cegah duplikasi RSVP pada acara yang sama.' }
      ],
      dataModel: `
- **posts**: \`id\` (UUID, PK), \`author_id\` (UUID), \`title\` (VARCHAR), \`body_md\` (TEXT), \`tags\` (JSONB), \`created_at\` (TIMESTAMPTZ)
- **comments**: \`id\` (UUID, PK), \`post_id\` (UUID, FK), \`author_id\` (UUID), \`content\` (TEXT), \`created_at\` (TIMESTAMPTZ)
- **events**: \`id\` (UUID, PK), \`title\` (VARCHAR), \`event_date\` (TIMESTAMPTZ), \`location\` (VARCHAR), \`rsvp_count\` (INT)
`,
      apis: `
- \`GET /api/posts?tag=&q=\` - Mengambil daftar postingan komunitas.
- \`POST /api/posts\` - Membuat postingan atau diskusi baru.
- \`POST /api/posts/:id/comments\` - Menambahkan komentar pada postingan.
`
    };
  } else {
    // General Domain: Dynamically customized via ML-extracted keywords (zero transaction/rekapitulasi leaks)
    const keywords = mlResult.topKeywords;
    const mainSubject = keywords.slice(0, 3).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') || 'Sistem Terpadu';
    const actionSubject = keywords[0] ? (keywords[0].charAt(0).toUpperCase() + keywords[0].slice(1)) : 'Operasional';

    config = {
      title: `Sistem ${mainSubject} Terstruktur`,
      targetUser: answers.audience || `Pengguna utama dan pengelola sistem ${mainSubject}.`,
      problem: `Pengelolaan aktivitas ${mainSubject} saat ini masih tersebar, minim struktur data yang konsisten, dan belum memiliki alur kerja terpusat yang mudah dipantau.`,
      phases: [
        {
          name: `Ruang Kerja Utama & Navigasi ${mainSubject}`,
          tasks: [
            { title: `Tampilan Utama & Ringkasan Status ${mainSubject}`, desc: `Penyusunan antarmuka utama dengan navigasi terstruktur, kartu ringkasan status, dan akses cepat ke modul inti.` },
            { title: `Form Input & Validasi Data ${actionSubject}`, desc: `Pembuatan form interaktif dengan validasi field wajib, sanitasi input, dan umpan balik error yang jelas.` },
            { title: 'Sinkronisasi State & Pembaruan Instan', desc: `Penerapan state management reaktif agar setiap perubahan data langsung tercermin di antarmuka.` }
          ]
        },
        {
          name: `Pengolahan Data & Logika Inti ${actionSubject}`,
          tasks: [
            { title: `Mesin Logika Spesifik ${actionSubject}`, desc: `Implementasi aturan bisnis dan pemrosesan data yang disesuaikan penuh dengan kebutuhan ${mainSubject}.` },
            { title: 'Filter Bertingkat & Pencarian Cepat', desc: 'Pencarian data instan dengan filter kategori, status, dan pengurutan yang responsif.' },
            { title: 'Pembaruan Status & Notifikasi Aksi', desc: 'Konfirmasi visual dan notifikasi status setiap kali proses berhasil atau perlu ditinjau.' }
          ]
        },
        {
          name: 'Manajemen Riwayat, Detail & Arsip',
          tasks: [
            { title: 'Tabel Riwayat Aktivitas & Log Perubahan', desc: 'Pencatatan rekam jejak setiap aksi pengguna lengkap dengan penanda waktu (timestamp) dan status.' },
            { title: 'Tampilan Detail & Panel Penyuntingan', desc: 'Antarmuka modal/drawer untuk memeriksa detail item secara lengkap dan melakukan pembaruan data.' },
            { title: 'Pemberitahuan & Notifikasi Aksi Selesai', desc: 'Sistem toast dan alert status untuk memberitahu keberhasilan atau kegagalan aksi pengguna.' }
          ]
        },
        {
          name: 'Analitik Progres & Ekspor Dokumentasi',
          tasks: [
            { title: 'Dashboard Visualisasi Tren & Statistik', desc: 'Visualisasi grafik perkembangan data harian dan mingguan untuk mempermudah evaluasi.' },
            { title: 'Fitur Ekspor Dokumen (Markdown / PDF / Word)', desc: 'Ekspor ringkasan data dan laporan ke format berkas yang rapi dan siap dibagikan.' }
          ]
        },
        {
          name: 'Pengaturan Sistem, Keamanan & Akun',
          tasks: [
            { title: 'Manajemen Profil & Preferensi Pengguna', desc: 'Pengaturan data akun pengguna, tema antarmuka, dan konfigurasi operasional.' },
            { title: 'Penyimpanan Offline & Auto-Save Recovery', desc: 'Proteksi kehilangan data dengan penyimpanan cadangan otomatis di penyimpanan lokal browser.' }
          ]
        }
      ],
      fr: [
        { id: 'FR-001', name: `Input & Registrasi Data ${mainSubject}`, actor: 'Pengguna', pre: 'Sistem siap menerima input baru.', in: 'Field formulir sesuai spesifikasi domain.', proc: 'Validasi kelengkapan data, sanitasi input terhadap XSS, dan simpan permanen ke database.', out: 'Data baru tersimpan dan muncul di daftar utama.', err: 'Tampilkan pesan validasi spesifik di bawah field yang bermasalah.' },
        { id: 'FR-002', name: 'Pemrosesan Logika dan Perubahan Status', actor: 'Pengguna / Sistem', pre: 'Terdapat data aktif dalam sistem.', in: 'Aksi pemicu perubahan (update, submit, proses).', proc: 'Sistem menjalankan kalkulasi logika bisnis dan memperbarui status siklus hidup data.', out: 'Status data terupdate dan notifikasi berhasil muncul.', err: 'Rollback status jika proses gagal di tengah jalan.' }
      ],
      dataModel: `
- **main_records**: \`id\` (UUID, PK), \`title\` (VARCHAR), \`category\` (VARCHAR), \`status\` (VARCHAR), \`payload\` (JSONB), \`created_at\` (TIMESTAMPTZ)
- **activity_logs**: \`id\` (UUID, PK), \`record_id\` (UUID, FK), \`action_name\` (VARCHAR), \`performed_by\` (VARCHAR), \`created_at\` (TIMESTAMPTZ)
`,
      apis: `
- \`GET /api/records?q=&status=\` - Mengambil daftar data dengan parameter pencarian dan filter status.
- \`POST /api/records\` - Membuat entri data baru dengan validasi schema payload.
- \`PUT /api/records/:id\` - Memperbarui status atau isi data yang sudah ada.
`
    };
  }

  // Append ML-detected cross-cutting capability phases if not already covered
  const caps = Array.isArray(mlResult.capabilities) ? mlResult.capabilities : [];
  const existingPhaseText = config.phases.map(p => `${p.name} ${p.tasks.map(t => t.title).join(' ')}`).join(' ').toLowerCase();

  if (caps.includes('gamification') && !/gamifikasi|leaderboard/i.test(existingPhaseText)) {
    config.phases.push({
      name: 'Gamifikasi, Poin & Leaderboard',
      tasks: [
        { title: 'Sistem Poin XP & Lencana Pencapaian', desc: 'Pemberian poin otomatis dan badge pencapaian saat pengguna menyelesaikan target atau aktivitas utama.' },
        { title: 'Papan Peringkat (Leaderboard) & Streak Harian', desc: 'Visualisasi peringkat pengguna teratas dan pelacak konsistensi aktivitas harian.' }
      ]
    });
  }

  if (caps.includes('ai_assistant') && !/asisten ai|rekomendasi cerdas|chatbot|llm/i.test(existingPhaseText)) {
    config.phases.push({
      name: 'Asisten AI & Rekomendasi Cerdas',
      tasks: [
        { title: 'Panel Asisten AI Kontekstual', desc: 'Integrasi endpoint AI untuk menjawab pertanyaan, merangkum konten, atau memberi saran adaptif.' },
        { title: 'Mesin Rekomendasi Personalisasi', desc: 'Penyaringan dan rekomendasi item/materi berikutnya berdasarkan riwayat aktivitas pengguna.' }
      ]
    });
  }

  if (caps.includes('realtime') && !/real-time|realtime|websocket|kolaborasi/i.test(existingPhaseText)) {
    config.phases.push({
      name: 'Kolaborasi & Sinkronisasi Real-Time',
      tasks: [
        { title: 'Kanal Update Live (WebSocket / SSE)', desc: 'Pembaruan status dan data secara langsung tanpa perlu muat ulang halaman.' },
        { title: 'Notifikasi Instan & Indikator Aktivitas', desc: 'Tampilan badge notifikasi langsung saat ada pembaruan atau interaksi pengguna lain.' }
      ]
    });
  }

  // If reference links provided concrete headings/features, add a dedicated Reference-Inspired Module
  if (validLinks.length > 0) {
    const linkPoints = validLinks
      .flatMap(l => [
        ...(Array.isArray(l.features) ? l.features : []),
        ...(l.headings ? l.headings.split('|').map(s => s.trim()) : [])
      ])
      .filter(p => p && p.length > 4 && p.length < 100)
      .slice(0, 4);
    if (linkPoints.length > 0) {
      config.phases.push({
        name: `Adaptasi Fitur dari Referensi (${validLinks[0].title ? validLinks[0].title.slice(0, 32) : 'Web Referensi'})`,
        tasks: linkPoints.map(pt => ({
          title: `Implementasi: ${pt.slice(0, 70)}`,
          desc: `Mengadaptasi konsep/bagian "${pt}" yang terbaca dari link referensi (${validLinks[0].url}) agar selaras dengan ${config.title}.`
        }))
      });
    }
  }

  // Construct tasks
  let taskCounter = 1;
  const tasks = [];
  config.phases.forEach((phase, phaseIdx) => {
    const phaseName = `Fase ${phaseIdx + 1}: ${phase.name}`;
    phase.tasks.forEach(task => {
      tasks.push({
        id: `t-${taskCounter++}`,
        phase: phaseName,
        title: task.title,
        desc: task.desc,
        status: 'todo',
        completed: false
      });
    });
  });

  const isRetail = domain === 'retail_pos';

  const linkContextBlock = validLinks.length > 0
    ? `\n\n**Referensi Link yang Dianalisis (${validLinks.length} URL):**\n${validLinks.map(l => {
        const meta = l.description || (l.headings ? `Topik terbaca: ${l.headings.slice(0, 180)}` : '');
        return `- [${l.title || l.url}](${l.url})${meta ? ` — ${meta}` : ''}`;
      }).join('\n')}`
    : '';

  // Construct 7-section PRD (PlanForge standard)
  const prd = {
    '1. Overview':
`**Visi Produk:**
${config.title}

**Latar Belakang & Masalah Utama:**
${config.problem}

**Target Pengguna Utama:**
${config.targetUser}${linkContextBlock}

**User Persona:**
- **Peran:** Pengguna operasional harian, tim teknis, dan pengambil keputusan.
- **Karakteristik:** Mengutamakan kecepatan eksekusi, membutuhkan antarmuka yang bersih dan bebas clutter, terbiasa dengan aplikasi web/mobile modern.
- **Tujuan Utama (Goal):** Menyelesaikan tugas harian dengan cepat, data tercatat akurat, dan laporan siap setiap saat.`,

    '2. Requirements':
`Fungsional:
${config.phases.flatMap(p => p.tasks.map(t => `• ${t.title}: ${t.desc}`)).join('\n')}

Non-fungsional:
• Antarmuka responsif dan cepat diakses dari browser desktop maupun tablet.
• Validasi data input dan konsistensi state akurat di setiap alur sistem.
• Seluruh input pengguna disanitasi ketat dari potensi injeksi data (XSS/SQLi).
• Seluruh data pengguna dan entitas sistem tersimpan aman dan terenkripsi.
• Waktu respons aksi operasional utama di bawah 200 milidetik (FCP < 1.2 detik).
${blueprint.securityChecklist.map(s => `• ${s}`).join('\n')}

Batasan:
• Stack teknologi dikunci (${tech}) berbasis template starter modern.
• MVP selesai dalam 1-2 minggu dengan pengujian alur operasional utama.`,

    '3. Core Features':
`Sistem dibagi ke dalam ${config.phases.length} modul fitur utama:
${config.phases.map((p, idx) => `Fase ${idx + 1} — ${p.name.replace(/^Fase\s*\d+\s*[:-]\s*/i, '')}: ${p.tasks.map(t => t.title).join(', ')}.`).join('\n')}`,

    '4. User Flow':
`Alur Pengguna Standar (Happy Path):
${isRetail ? `1. Pengguna membuka aplikasi dan sistem memuat layar kasir aktif.
2. Pengguna menginput item barang melalui scanner barcode atau pencarian cepat.
3. Sistem menghitung subtotal, diskon, dan pajak secara otomatis.
4. Pengguna memilih metode pembayaran dan menyelesaikan transaksi.
5. Sistem menerbitkan struk thermal dan memperbarui stok barang seketika.` : `1. Pengguna membuka aplikasi dan sistem memuat dashboard ikhtisar alur kerja utama.
2. Pengguna membuat atau mengonfigurasi alur proses melalui antarmuka visual.
3. Sistem memvalidasi parameter data dan menjalankan pemrosesan logika secara berurutan.
4. Pengguna memantau status eksekusi atau meninjau hasil pemrosesan melalui panel monitoring.
5. Hasil proses tersimpan permanen dan siap diekspor atau didistribusikan.`}

Penanganan Kasus Ekstrem (Edge Cases & Recovery):
• Koneksi Jaringan Terputus: Aplikasi mempertahankan status perubahan di local storage dan melakukan rekonsiliasi otomatis saat jaringan pulih.
• Data Tidak Valid / Error Eksekusi: Sistem menampilkan notifikasi peringatan spesifik dan menandai titik masalah agar pengguna dapat memperbaikinya.
• Tab Browser Tidak Sengaja Tertutup: Sesi aktif disimpan otomatis sehingga saat browser dibuka kembali, pekerjaan yang sedang berjalan dapat dilanjutkan.`,

    '5. Architecture':
`Komponen & Pola Arsitektur:
• Frontend: Antarmuka reaktif berbasis modul komponen dengan rendering optimal.
• State Management: Single source of truth dengan sinkronisasi instan ke storage lokal.
• Backend & Database: RESTful API terhubung ke database relasional (PostgreSQL / Supabase / SQLite).
${blueprint.patterns.map(p => `• ${p}`).join('\n')}

Spesifikasi Kontrak Endpoint RESTful API:
${config.apis}`,

    '6. Database Schema':
`Berikut adalah skema relasi entitas basis data untuk mendukung arsitektur produk:
${config.dataModel}

Diagram ERD (Mermaid):
\`\`\`mermaid
${blueprint.mermaidErd}
\`\`\``,

    '7. Tech Stack':
`Rekomendasi Stack Arsitektur:
• Frontend Framework: ${tech}
• State Management: Reaktif lokal store dengan optimasi render minimal.
• Penyimpanan & Basis Data: Database relasional (PostgreSQL / Supabase) dengan caching sisi klien.
• Runtime & Kontainer: Node.js & Docker siap deploy.`
  };

  return { prd, tasks };
}
