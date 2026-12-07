// Dynamic Domain RAG & Few-Shot Architectural Knowledge Base
// Provides senior-level domain patterns, security rules, canonical entities, and Mermaid ERD diagrams.

const DOMAIN_BLUEPRINTS = {
  lms_education: {
    architecturalPatterns: [
      'Mastery-gated curriculum tree: Course -> Module -> Lesson dengan prerequisite unlock berurutan',
      'Adaptive quiz engine: timer tervalidasi server, acak opsi jawaban, penilaian instan + pembahasan',
      'Resumable media & reading progress checkpoints dengan penyimpanan idempoten per lesson',
      'Verifiable certificate generator dengan kode verifikasi unik (UUID/hash) saat 100% syarat lulus terpenuhi'
    ],
    securityAndEdgeCases: [
      'Validasi batas waktu & percobaan kuis di sisi server (anti-cheat submit ulang)',
      'RBAC ketat memisahkan hak akses Peserta, Pengajar/Mentor, dan Admin Kurikulum',
      'Idempotent progress tracking agar klik ganda tombol selesai tidak menggandakan XP/progres',
      'Fallback offline/auto-save jawaban kuis sementara di browser saat koneksi terputus'
    ],
    recommendedEntities: [
      'courses(id, title, slug, level, instructor_id, is_published)',
      'lessons(id, course_id, title, content_type, media_url, body_md, sort_order)',
      'enrollments(id, user_id, course_id, progress_pct, completed_at)',
      'quiz_attempts(id, user_id, lesson_id, score, passed, answers_json, submitted_at)',
      'certificates(id, user_id, course_id, verify_code, issued_at)'
    ],
    mermaidErd: `erDiagram
  COURSES ||--o{ LESSONS : contains
  COURSES ||--o{ ENROLLMENTS : has
  LESSONS ||--o{ QUIZ_ATTEMPTS : evaluates
  ENROLLMENTS ||--o| CERTIFICATES : earns
  COURSES {
    uuid id PK
    string title
    string level
    uuid instructor_id
  }
  LESSONS {
    uuid id PK
    uuid course_id FK
    string title
    string content_type
    int sort_order
  }
  ENROLLMENTS {
    uuid id PK
    uuid user_id
    uuid course_id FK
    int progress_pct
  }
  QUIZ_ATTEMPTS {
    uuid id PK
    uuid user_id
    uuid lesson_id FK
    int score
    boolean passed
  }`
  },

  retail_pos: {
    architecturalPatterns: [
      'Atomic checkout transaction: pengurangan stok, pencatatan item, dan rekap shift dalam satu transaksi DB',
      'Offline-first IndexedDB queue dengan sinkronisasi otomatis saat kasir kembali online',
      'Shift reconciliation state machine (Opening Float -> Active Sales -> Blind Cash Count -> Closed)',
      'Fast barcode/SKU lookup index untuk respons keranjang < 50ms'
    ],
    securityAndEdgeCases: [
      'Otorisasi PIN Supervisor wajib untuk aksi void item, diskon manual, dan refund',
      'Optimistic/pessimistic stock locking untuk mencegah overselling pada kasir paralel',
      'Audit trail immutable untuk setiap pembukaan laci kas dan selisih kas shift'
    ],
    recommendedEntities: [
      'products(id, sku, barcode, name, price, stock_qty, min_stock)',
      'shifts(id, cashier_id, opening_float, expected_cash, actual_cash, status)',
      'transactions(id, shift_id, total_amount, payment_method, cash_received, change_amount)',
      'transaction_items(id, transaction_id, product_id, qty, unit_price, subtotal)'
    ],
    mermaidErd: `erDiagram
  SHIFTS ||--o{ TRANSACTIONS : records
  TRANSACTIONS ||--o{ TRANSACTION_ITEMS : contains
  PRODUCTS ||--o{ TRANSACTION_ITEMS : referenced_in
  SHIFTS {
    uuid id PK
    uuid cashier_id
    numeric opening_float
    string status
  }
  TRANSACTIONS {
    uuid id PK
    uuid shift_id FK
    numeric total_amount
    string payment_method
  }
  PRODUCTS {
    uuid id PK
    string barcode
    string name
    numeric price
    int stock_qty
  }`
  },

  ecommerce: {
    architecturalPatterns: [
      'Event-driven order lifecycle (Pending -> Paid -> Packed -> Shipped -> Completed/Refunded)',
      'Idempotent payment webhook handler dengan verifikasi signature provider (Midtrans/Stripe/Xendit)',
      'Cart & inventory reservation TTL agar stok tidak terkunci selamanya oleh keranjang terbengkalai'
    ],
    securityAndEdgeCases: [
      'Kalkulasi harga, diskon, dan ongkos kirim WAJIB dihitung ulang di sisi server (anti-price tampering)',
      'Verifikasi signature webhook pembayaran sebelum mengubah status order ke Paid',
      'Rate-limiting pada endpoint checkout & klaim voucher promo'
    ],
    recommendedEntities: [
      'products(id, slug, name, base_price, stock_qty, category_id)',
      'orders(id, user_id, status, subtotal, shipping_cost, total_amount, tracking_no)',
      'order_items(id, order_id, product_id, variant_id, qty, price_snapshot)'
    ],
    mermaidErd: `erDiagram
  PRODUCTS ||--o{ ORDER_ITEMS : ordered_as
  ORDERS ||--o{ ORDER_ITEMS : contains
  ORDERS {
    uuid id PK
    uuid user_id
    string status
    numeric total_amount
    string tracking_no
  }
  PRODUCTS {
    uuid id PK
    string name
    numeric base_price
    int stock_qty
  }`
  },

  clinic: {
    architecturalPatterns: [
      'Real-time queue state machine per poli (Waiting -> In-Consultation -> Pharmacy -> Done)',
      'Structured SOAP (Subjective, Objective, Assessment, Plan) medical record versioning',
      'Automated drug-allergy cross-check sebelum e-resep dikirim ke antrean farmasi'
    ],
    securityAndEdgeCases: [
      'Enkripsi data rekam medis sensitif & audit log setiap akses data pasien (privasi medis)',
      'RBAC ketat memisahkan akses Resepsionis, Dokter, dan Apoteker',
      'Peringatan keras (blocking alert) jika obat resep berbenturan dengan riwayat alergi pasien'
    ],
    recommendedEntities: [
      'patients(id, mr_number, full_name, birth_date, allergies)',
      'visits(id, patient_id, doctor_id, poly_name, queue_no, status)',
      'medical_records(id, visit_id, soap_json, diagnosis_code, prescription_json)'
    ],
    mermaidErd: `erDiagram
  PATIENTS ||--o{ VISITS : books
  VISITS ||--o| MEDICAL_RECORDS : produces
  PATIENTS {
    uuid id PK
    string mr_number
    string full_name
    text allergies
  }
  VISITS {
    uuid id PK
    uuid patient_id FK
    int queue_no
    string status
  }
  MEDICAL_RECORDS {
    uuid id PK
    uuid visit_id FK
    text diagnosis_code
    jsonb prescription_json
  }`
  },

  booking_facility: {
    architecturalPatterns: [
      'Interval overlap exclusion constraint pada database untuk mencegah double-booking slot waktu',
      'Dynamic pricing engine berdasarkan jam reguler, prime time, dan akhir pekan',
      'Temporary slot hold (5–10 menit) saat pengguna mengisi konfirmasi booking'
    ],
    securityAndEdgeCases: [
      'Pencegahan race-condition saat dua pengguna memilih slot jam yang sama bersamaan',
      'Kebijakan pembatalan/reschedule otomatis berdasarkan batas waktu sebelum jadwal mulai'
    ],
    recommendedEntities: [
      'facilities(id, name, category, hourly_rate, is_active)',
      'bookings(id, facility_id, user_id, start_time, end_time, status, total_price)'
    ],
    mermaidErd: `erDiagram
  FACILITIES ||--o{ BOOKINGS : scheduled_for
  FACILITIES {
    uuid id PK
    string name
    numeric hourly_rate
  }
  BOOKINGS {
    uuid id PK
    uuid facility_id FK
    timestamptz start_time
    timestamptz end_time
    string status
  }`
  },

  workflow_automation: {
    architecturalPatterns: [
      'Directed Acyclic Graph (DAG) workflow runner dengan retry & dead-letter handling per node',
      'Single source of truth sinkronisasi dua arah antara Peta Fitur, Kanban Board, dan Dokumen',
      'Webhook & cron trigger dispatcher dengan idempotency key'
    ],
    securityAndEdgeCases: [
      'Deteksi circular dependency sebelum menyimpan graf workflow',
      'Sandboxed execution & timeout per step agar satu node macet tidak mematikan worker'
    ],
    recommendedEntities: [
      'workflows(id, name, trigger_type, graph_json, is_active)',
      'workflow_runs(id, workflow_id, status, started_at, finished_at)',
      'tasks(id, project_id, phase, title, status, assignee_id)'
    ],
    mermaidErd: `erDiagram
  WORKFLOWS ||--o{ WORKFLOW_RUNS : executes
  WORKFLOWS {
    uuid id PK
    string name
    string trigger_type
    boolean is_active
  }
  WORKFLOW_RUNS {
    uuid id PK
    uuid workflow_id FK
    string status
    timestamptz started_at
  }`
  },

  finance: {
    architecturalPatterns: [
      'Immutable double-entry / ledger log untuk menjaga keakuratan saldo tanpa selisih pembulatan',
      'Budget threshold monitor dengan peringatan otomatis saat pengeluaran mendekati batas kategori',
      'OCR/receipt parsing pipeline (opsional) dengan konfirmasi pengguna sebelum disimpan'
    ],
    securityAndEdgeCases: [
      'Gunakan tipe data NUMERIC/DECIMAL presisi tetap (bukan float) untuk nominal uang',
      'Validasi kepemilikan akun/dompet pada setiap query agar data antar pengguna terisolasi'
    ],
    recommendedEntities: [
      'wallets(id, user_id, name, currency, balance)',
      'ledger_entries(id, wallet_id, type, category, amount, occurred_at)',
      'budgets(id, user_id, category, monthly_limit, period_month)'
    ],
    mermaidErd: `erDiagram
  WALLETS ||--o{ LEDGER_ENTRIES : tracks
  WALLETS {
    uuid id PK
    uuid user_id
    string name
    numeric balance
  }
  LEDGER_ENTRIES {
    uuid id PK
    uuid wallet_id FK
    string type
    numeric amount
  }`
  },

  fnb_resto: {
    architecturalPatterns: [
      'Kitchen Display System (KDS) queue real-time memisahkan status pesanan per stasiun (Dapur/Bar)',
      'Table & QR self-order state machine (Open Table -> Ordering -> Served -> Settled)',
      'Recipe/BOM deduction otomatis mengurangi stok bahan baku saat pesanan masuk dapur'
    ],
    securityAndEdgeCases: [
      'Validasi ketersediaan menu habis (86-item) seketika sebelum pesanan dikirim ke dapur',
      'Penanganan split bill & penggabungan meja tanpa merusak nomor antrean dapur'
    ],
    recommendedEntities: [
      'menu_items(id, name, category, price, is_available)',
      'kitchen_orders(id, table_no, status, notes, created_at)',
      'order_lines(id, order_id, menu_item_id, qty, modifiers_json)'
    ],
    mermaidErd: `erDiagram
  KITCHEN_ORDERS ||--o{ ORDER_LINES : contains
  MENU_ITEMS ||--o{ ORDER_LINES : ordered_as
  KITCHEN_ORDERS {
    uuid id PK
    string table_no
    string status
  }
  MENU_ITEMS {
    uuid id PK
    string name
    numeric price
    boolean is_available
  }`
  },

  rental: {
    architecturalPatterns: [
      'Asset availability calendar & conflict prevention per unit armada/barang',
      'Checklist inspeksi kondisi (serah-terima vs pengembalian) dengan foto bukti',
      'Automated late-fee & overtime calculator berdasarkan durasi sewa aktual'
    ],
    securityAndEdgeCases: [
      'Pencegahan double-booking unit yang sama pada rentang tanggal tumpang tindih',
      'Penyimpanan aman dokumen identitas jaminan dengan akses terbatas admin'
    ],
    recommendedEntities: [
      'fleet_units(id, name, plate_or_serial, daily_rate, status)',
      'rentals(id, unit_id, customer_name, start_at, due_at, returned_at, late_fee)'
    ],
    mermaidErd: `erDiagram
  FLEET_UNITS ||--o{ RENTALS : leased_in
  FLEET_UNITS {
    uuid id PK
    string name
    numeric daily_rate
    string status
  }
  RENTALS {
    uuid id PK
    uuid unit_id FK
    timestamptz start_at
    timestamptz due_at
  }`
  },

  laundry: {
    architecturalPatterns: [
      'Order tracking pipeline (Diterima -> Dicuci -> Dikeringkan -> Disetrika -> Siap Ambil)',
      'Scale/weight & service-tier calculator (Kiloan vs Satuan, Reguler vs Ekspres)',
      'Notifikasi status otomatis ke WhatsApp pelanggan saat cucian siap diambil'
    ],
    securityAndEdgeCases: [
      'Penandaan rak penyimpanan & QR tag nota agar pakaian antar pelanggan tidak tertukar',
      'Pencatatan klaim/catatan kondisi awal (luntur/robek) saat penerimaan'
    ],
    recommendedEntities: [
      'laundry_orders(id, ticket_no, customer_phone, weight_kg, service_type, stage, rack_code)'
    ],
    mermaidErd: `erDiagram
  LAUNDRY_ORDERS {
    uuid id PK
    string ticket_no
    string customer_phone
    numeric weight_kg
    string stage
  }`
  },

  kos_properti: {
    architecturalPatterns: [
      'Unit occupancy matrix (Kosong, Terisi, Perbaikan) dengan riwayat penghuni',
      'Automated monthly billing scheduler & reminder jatuh tempo sewa kamar',
      'Tenant maintenance ticket tracker dari pengajuan komplain hingga selesai perbaikan'
    ],
    securityAndEdgeCases: [
      'Pencegahan dua kontrak aktif pada nomor kamar yang sama secara bersamaan',
      'Enkripsi/pembatasan akses data KTP penghuni'
    ],
    recommendedEntities: [
      'rooms(id, room_no, floor, monthly_rate, status)',
      'tenancies(id, room_id, tenant_name, phone, start_date, due_day, is_active)',
      'maintenance_tickets(id, room_id, issue_desc, status)'
    ],
    mermaidErd: `erDiagram
  ROOMS ||--o{ TENANCIES : occupied_by
  ROOMS ||--o{ MAINTENANCE_TICKETS : has
  ROOMS {
    uuid id PK
    string room_no
    numeric monthly_rate
    string status
  }
  TENANCIES {
    uuid id PK
    uuid room_id FK
    string tenant_name
    boolean is_active
  }`
  },

  community_social: {
    architecturalPatterns: [
      'Cursor-based paginated feed dengan filter tag/topik dan pencarian full-text',
      'Threaded comment tree + optimistic UI reactions (upvote/bookmark)',
      'Event RSVP capacity guard & moderation queue untuk konten komunitas'
    ],
    securityAndEdgeCases: [
      'Sanitasi ketat HTML/Markdown (anti-XSS) pada setiap postingan & komentar pengguna',
      'Rate-limiting posting & pelaporan spam/penyalahgunaan konten'
    ],
    recommendedEntities: [
      'posts(id, author_id, title, body_md, tags_json, created_at)',
      'comments(id, post_id, author_id, parent_id, content)',
      'events(id, title, event_date, capacity, rsvp_count)'
    ],
    mermaidErd: `erDiagram
  POSTS ||--o{ COMMENTS : receives
  POSTS {
    uuid id PK
    uuid author_id
    string title
    jsonb tags_json
  }
  COMMENTS {
    uuid id PK
    uuid post_id FK
    text content
  }
  EVENTS {
    uuid id PK
    string title
    int capacity
    int rsvp_count
  }`
  },

  general: {
    architecturalPatterns: [
      'Modular layered architecture memisahkan UI components, domain logic, dan data repository',
      'Optimistic state synchronization dengan validasi skema input di client & server',
      'Structured activity audit log untuk melacak setiap perubahan entitas penting'
    ],
    securityAndEdgeCases: [
      'Sanitasi seluruh input pengguna terhadap XSS & validasi schema ketat sebelum penyimpanan',
      'Penanganan empty state, error jaringan, dan auto-save draft lokal agar data tidak hilang'
    ],
    recommendedEntities: [
      'records(id, title, category, status, payload_json, created_at, updated_at)',
      'activity_logs(id, record_id, action_name, actor_id, created_at)'
    ],
    mermaidErd: `erDiagram
  RECORDS ||--o{ ACTIVITY_LOGS : generates
  RECORDS {
    uuid id PK
    string title
    string status
    jsonb payload_json
  }
  ACTIVITY_LOGS {
    uuid id PK
    uuid record_id FK
    string action_name
    timestamptz created_at
  }`
  }
};

const CAPABILITY_ADDONS = {
  gamification: 'Gamifikasi: Tambahkan tabel user_points/badges, aturan perolehan XP idempoten, dan leaderboard mingguan.',
  payment: 'Pembayaran: Gunakan kalkulasi harga sisi server, webhook terverifikasi signature, dan status pembayaran idempoten.',
  ai_assistant: 'Asisten AI: Sediakan endpoint proxy AI di server (tanpa membocorkan API key ke client), rate-limiting, dan fallback deterministik.',
  realtime: 'Real-Time: Gunakan WebSocket/SSE dengan reconnect backoff dan sinkronisasi state inkremental.',
  auth: 'Autentikasi & RBAC: Terapkan JWT/session HTTP-only cookie, hashing password kuat, dan guard peran per endpoint.',
  analytics: 'Analitik: Sediakan agregasi metrik efisien (indeks waktu) dan filter rentang tanggal.',
  file_upload: 'Unggah Berkas: Validasi tipe MIME, batas ukuran file, dan gunakan signed URL object storage.',
  notification: 'Notifikasi: Antrekan pengiriman email/WhatsApp/push secara asinkron dengan retry otomatis.',
  offline_pwa: 'Offline/PWA: Simpan perubahan lokal di IndexedDB/LocalStorage dengan antrean sinkronisasi saat online kembali.'
};

export function retrieveDomainBlueprint(mlAnalysis = {}) {
  const domain = mlAnalysis.domain && DOMAIN_BLUEPRINTS[mlAnalysis.domain] ? mlAnalysis.domain : 'general';
  const primary = DOMAIN_BLUEPRINTS[domain];
  const secondary =
    mlAnalysis.secondaryDomain && DOMAIN_BLUEPRINTS[mlAnalysis.secondaryDomain]
      ? DOMAIN_BLUEPRINTS[mlAnalysis.secondaryDomain]
      : null;

  const patterns = [
    ...primary.architecturalPatterns,
    ...(secondary ? secondary.architecturalPatterns.slice(0, 2) : [])
  ];
  const securityChecklist = [
    ...primary.securityAndEdgeCases,
    ...(secondary ? secondary.securityAndEdgeCases.slice(0, 1) : [])
  ];
  const capabilities = Array.isArray(mlAnalysis.capabilities) ? mlAnalysis.capabilities : [];
  const capNotes = capabilities.map(c => CAPABILITY_ADDONS[c]).filter(Boolean);

  const promptGuidance = [
    `BLUEPRINT ARSITEKTUR DOMAIN (${domain.toUpperCase()}):`,
    `- Pola Arsitektur Utama:\n  * ${patterns.join('\n  * ')}`,
    `- Keamanan & Edge Cases Wajib:\n  * ${securityChecklist.join('\n  * ')}`,
    `- Entitas Relasional Rekomendasi: ${primary.recommendedEntities.join(', ')}`,
    capNotes.length > 0 ? `- Kapabilitas Tambahan Terdeteksi:\n  * ${capNotes.join('\n  * ')}` : '',
    `- Diagram ERD Mermaid (wajib sertakan blok \`\`\`mermaid ... \`\`\` di bagian 6. Database Schema):\n${primary.mermaidErd}`
  ]
    .filter(Boolean)
    .join('\n');

  return {
    domain,
    patterns,
    securityChecklist,
    recommendedEntities: primary.recommendedEntities,
    mermaidErd: primary.mermaidErd,
    capabilityNotes: capNotes,
    promptGuidance
  };
}
