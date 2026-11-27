# PlanForge — AI Spec & Kanban Studio

PlanForge adalah studio perencanaan sistem dan eksekusi visual untuk meracik ide aplikasi/website menjadi **PRD (Product Requirements Document)** komprehensif dan **Papan Kanban Monitoring Task** siap eksekusi bersama AI Coding Agent (Cursor, Windsurf, Claude Code, Agy).

## Fitur Utama

1. **Katalog Template Codebase Siap Pakai (Baru)**:
   - Tombol **`📦 Template Codebase`** tepat di atas kotak racik ide.
   - Pilihan starter arsitektur teruji:
     - **SaaS Boilerplate** (`Next.js 15`, `Node.js`, `Prisma`, `PostgreSQL`, `Docker`)
     - **Starter Mobile Monorepo** (`Expo / React Native`, `Express.js`, `PostgreSQL`, `Docker`)
     - **Starter TanStack Start** (`TanStack Start`, `TypeScript`, `Node.js`, `PostgreSQL`, `Docker`)
     - **AI Agent & LLM Wrapper** (`Next.js`, `FastAPI / Python`, `Supabase Vector`, `Tailwind CSS`)
     - **Starter Next.js Fullstack** (`Next.js`, `Node.js`, `PostgreSQL`, `Docker`)
   - Otomatis menyesuaikan arsitektur PRD dan instruksi task coding Fase 1 agar AI coding langsung melanjutkan dari struktur boilerplate tersebut.

2. **Papan Kanban Monitoring Task**:
   - Kolom **To Do (Belum)**, **In Progress (Sedang Dikerjakan)**, dan **Done (Selesai)**.
   - Drag & Drop kartu antar-kolom serta tombol pemindah status cepat untuk mobile.
   - Sinkronisasi persentase progress implementasi secara real-time.

3. **Multi-Proyek & Ekspor JSON**:
   - Kelola banyak proyek draf PRD sekaligus dalam satu dashboard.
   - Beralih antar proyek instan via dropdown header.
   - **Ekspor & Impor JSON**: Format data standar yang siap diintegrasikan ke sistem perencanaan & monitoring kamu selanjutnya.

4. **Integrasi Live AI (BYOK - Bring Your Own Key)**:
   - Dukungan langsung untuk **Google Gemini API** (gratis di Google AI Studio), **OpenAI (GPT-4o-mini)**, dan **Groq Cloud (Llama 3.3)**.
   - Kunci API tersimpan privat di browser pengguna (localStorage).
   - Mode cerdas otomatis: Jika API Key terisi, AI langsung menyusun konten mendalam; jika tanpa API Key, otomatis beralih (*fallback*) ke generator lokal cepat tanpa error.

5. **Dokumen PRD Lengkap**:
   - Visi & Value Proposition, Problem Statement & Persona, Ruang Lingkup MVP, Spesifikasi Fitur, User Flow, Arsitektur, dan Kriteria Penerimaan.

6. **Ekspor & Integrasi Cepat**:
   - Tombol **Salin Markdown** (`.md`), **Unduh .md**, **Export JSON**, dan **Salin Prompt AI Agent**.

## Cara Menjalankan

Buka langsung file [app/index.html](file:///D:/2026/RE/PRD/app/index.html) di browser Anda.
Atau gunakan folder `app/dist/` untuk deploy langsung ke Vercel / Netlify / GitHub Pages.
