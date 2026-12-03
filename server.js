import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { synthesizeContextualPRDAndTasks } from './src/synthesizer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  if (typeof process.loadEnvFile === 'function') {
    try {
      process.loadEnvFile(envPath);
    } catch {}
  } else {
    try {
      const raw = fs.readFileSync(envPath, 'utf8');
      for (const line of raw.split('\n')) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx !== -1) {
          const key = trimmed.slice(0, eqIdx).trim();
          const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
          if (!process.env[key]) process.env[key] = val;
        }
      }
    } catch {}
  }
}

const PORT = parseInt(process.env.PORT || '3000', 10);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

function sendJSON(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(data));
}

function isSafePublicUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function extractUrlsFromText(text) {
  if (!text || typeof text !== 'string') return [];
  const matches = text.match(/https?:\/\/[^\s<>"'`)\]]+/gi) || [];
  const cleaned = matches.map(u => u.replace(/[.,;:!?]+$/, ''));
  return Array.from(new Set(cleaned)).filter(isSafePublicUrl).slice(0, 3);
}

function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&nbsp;/gi, ' ');
}

async function fetchLinkSummary(url) {
  try {
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(8000),
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; PlanForgeBot/1.0)',
        'Accept': 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8'
      }
    });
    if (!res.ok) {
      return { url, ok: false, error: `HTTP ${res.status}` };
    }
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const raw = await res.text();
    const limited = raw.slice(0, 250000);

    if (!contentType.includes('html') && !limited.trim().startsWith('<')) {
      return {
        url,
        ok: true,
        title: url,
        description: '',
        headings: '',
        excerpt: limited.replace(/\s+/g, ' ').trim().slice(0, 2200)
      };
    }

    const titleMatch = limited.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? decodeHtmlEntities(titleMatch[1].replace(/\s+/g, ' ').trim()) : url;

    const descMatch =
      limited.match(/<meta[^>]+name=["']description["'][^>]+content=["']([\s\S]*?)["'][^>]*>/i) ||
      limited.match(/<meta[^>]+content=["']([\s\S]*?)["'][^>]+name=["']description["'][^>]*>/i) ||
      limited.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([\s\S]*?)["'][^>]*>/i);
    const description = descMatch ? decodeHtmlEntities(descMatch[1].replace(/\s+/g, ' ').trim()) : '';

    const headingMatches = Array.from(limited.matchAll(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi))
      .map(m => decodeHtmlEntities(m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()))
      .filter(Boolean)
      .slice(0, 12);
    const headings = Array.from(new Set(headingMatches)).join(' | ');

    const bodyText = decodeHtmlEntities(
      limited
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
        .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    ).slice(0, 2200);

    return { url, ok: true, title, description, headings, excerpt: bodyText };
  } catch (err) {
    return { url, ok: false, error: err.message || 'Gagal membaca link' };
  }
}

async function collectAndFetchLinks(texts) {
  const combined = texts.filter(Boolean).join('\n');
  const urls = extractUrlsFromText(combined);
  if (urls.length === 0) return [];
  const results = await Promise.all(urls.map(u => fetchLinkSummary(u)));
  return results;
}

async function handleFetchLink(req, res) {
  let body = '';
  req.on('data', chunk => {
    body += chunk;
    if (body.length > 2e5) req.destroy();
  });
  req.on('end', async () => {
    try {
      const payload = JSON.parse(body || '{}');
      const links = await collectAndFetchLinks([payload.url || '', payload.text || '']);
      return sendJSON(res, 200, { success: true, links });
    } catch (err) {
      return sendJSON(res, 200, { success: false, links: [], error: err.message });
    }
  });
}

async function handleGenerate(req, res) {
  let body = '';
  req.on('data', chunk => {
    body += chunk;
    if (body.length > 1e6) {
      req.destroy();
    }
  });

  req.on('end', async () => {
    try {
      const payload = JSON.parse(body || '{}');
      const idea = payload.idea || '';
      const answers = payload.answers || {};
      const referenceUrl = payload.referenceUrl || answers.referenceUrl || '';

      const linkSummaries = await collectAndFetchLinks([referenceUrl, idea, answers.idea, answers.features]);
      const validLinks = linkSummaries.filter(l => l.ok);
      const linkPromptSection = validLinks.length > 0
        ? `\n\nKONTEKS LINK REFERENSI YANG DIBACA OTOMATIS:\n${validLinks.map((l, idx) =>
            `[Link ${idx + 1}] ${l.url}\n- Judul: ${l.title}\n- Deskripsi: ${l.description || '-'}\n- Heading Utama: ${l.headings || '-'}\n- Ringkasan Konten: ${l.excerpt}`
          ).join('\n\n')}`
        : '';

      const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
      const groqKey = (process.env.GROQ_API_KEY || '').trim();
      const openAiKey = (process.env.OPENAI_API_KEY || '').trim();

      const prompt = `Anda adalah seorang Senior Product Manager & Software Architect kelas dunia.
Tugas Anda adalah merumuskan PRD (Product Requirements Document) komprehensif dan Task List siap garap untuk AI Coding Agent (Cursor, Windsurf, Claude Code) dalam bahasa Indonesia.

DATA INPUT:
Ide Produk: ${idea || answers.idea}
Target Pengguna: ${answers.audience || 'Pengguna spesifik yang relevan dengan domain produk ini'}
Fitur yang Diinginkan: ${answers.features || 'Rancang 5-7 modul fitur esensial yang wajib ada untuk produk ini'}
Tech Stack: ${answers.tech || 'Modern Web Stack (Next.js/React, Tailwind CSS, Supabase)'}
Batasan: ${answers.constraints || 'MVP selesai dalam 1-2 minggu'}${linkPromptSection}

PANDUAN MUTLAK:
1. SINKRONISASI KONTEKS: Seluruh isi dokumen PRD dan Task List HARUS 100% spesifik dan relevan dengan konteks ide "${idea || answers.idea}" serta konteks link referensi (jika ada). JANGAN PERNAH membuat teks generik atau mencampuradukkan domain yang tidak diminta! Contohnya: jika ide tentang website pembelajaran/LMS, fokus pada katalog materi, video/modul belajar, kuis, progres belajar, sertifikat — JANGAN memasukkan fitur transaksi, kasir, atau pembayaran kecuali benar-benar diminta oleh pengguna atau ada pada link referensi.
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
    "1. Overview": "Ringkasan eksekutif produk, target pengguna, persona, dan problem statement spesifik.",
    "2. Requirements": "Fungsional:\n• [Poin kebutuhan fungsional 1]\n• [Poin kebutuhan fungsional 2]\n• [Poin kebutuhan fungsional 3 s.d 8]\n\nNon-fungsional:\n• Antarmuka responsif dan cepat diakses dari browser desktop maupun tablet.\n• Validasi data input dan konsistensi state akurat di setiap alur sistem.\n• Seluruh data pengguna dan entitas sistem tersimpan aman dan terenkripsi.\n• Waktu respons aksi antarmuka di bawah 200 milidetik.\n\nBatasan:\n• Stack teknologi dikunci (${answers.tech || 'Next.js, Node.js, PostgreSQL, Docker'}) berbasis starter template modern.\n• Target MVP diselesaikan dalam 1-2 minggu.",
    "3. Core Features": "Ringkasan pembagian modul fitur pokok sistem.",
    "4. User Flow": "1. Langkah awal pengguna membuka sistem...\n2. Langkah input dan eksekusi tugas...\n3. Pemrosesan logika dan validasi data...\n4. Konfirmasi visual dan penyimpanan permanen.\n\nPenanganan Kasus Ekstrem:\n• Gangguan Jaringan: Aplikasi mempertahankan status dan sinkronisasi otomatis.\n• Error Validasi: Menampilkan feedback jelas di kolom terkait.",
    "5. Architecture": "Arsitektur frontend, state management, dan spesifikasi kontrak RESTful API:\n• GET /api/v1/items -> Mengambil data (Status 200 OK)\n• POST /api/v1/items -> Menyimpan data baru (Status 201 Created)\n• PUT /api/v1/items/:id -> Memperbarui data (Status 200 OK)\n• DELETE /api/v1/items/:id -> Menghapus data (Status 204 No Content)",
    "6. Database Schema": "Model data entitas pokok, atribut, tipe data, dan relasi data.",
    "7. Tech Stack": "Detail spesifikasi tech stack yang digunakan dan runtime environment."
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

      let rawText = '';

      if (geminiKey) {
        const candidateModels = [
          'gemini-flash-lite-latest',
          'gemini-pro-latest'
        ];
        for (const targetModel of candidateModels) {
          try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:generateContent?key=${geminiKey}`;
            const aiRes = await fetch(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: AbortSignal.timeout(35000),
              body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                  temperature: 0.7,
                  responseMimeType: 'application/json'
                }
              })
            });

            if (aiRes.ok) {
              const data = await aiRes.json();
              rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
              if (rawText && rawText.trim().startsWith('{')) {
                break;
              }
            }
          } catch (e) {
            console.warn(`Model ${targetModel} notice:`, e.message);
          }
        }
      } else if (groqKey) {
        const aiRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${groqKey}`
          },
          body: JSON.stringify({
            model: 'llama-3.3-70b-versatile',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.7,
            response_format: { type: 'json_object' }
          })
        });
        if (aiRes.ok) {
          const data = await aiRes.json();
          rawText = data.choices?.[0]?.message?.content || '';
        }
      } else if (openAiKey) {
        const aiRes = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${openAiKey}`
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.7,
            response_format: { type: 'json_object' }
          })
        });
        if (aiRes.ok) {
          const data = await aiRes.json();
          rawText = data.choices?.[0]?.message?.content || '';
        }
      }

      if (rawText) {
        try {
          const cleanJson = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
          const parsed = JSON.parse(cleanJson);
          if (parsed.prd && Array.isArray(parsed.tasks) && parsed.tasks.length > 0) {
            return sendJSON(res, 200, {
              success: true,
              prd: parsed.prd,
              tasks: parsed.tasks,
              analyzedLinks: linkSummaries.map(l => ({ url: l.url, title: l.title || l.url, ok: l.ok }))
            });
          }
        } catch {}
      }

      // If cloud AI fails or is unavailable, use our domain synthesizer
      const synthesized = synthesizeContextualPRDAndTasks(idea, answers, linkSummaries);
      return sendJSON(res, 200, {
        success: true,
        prd: synthesized.prd,
        tasks: synthesized.tasks,
        synthesized: true,
        analyzedLinks: linkSummaries.map(l => ({ url: l.url, title: l.title || l.url, ok: l.ok }))
      });
    } catch (err) {
      return sendJSON(res, 200, {
        success: false,
        error: err.message || 'Gagal memproses permintaan AI di server.'
      });
    }
  });
}

function serveStatic(req, res) {
  let reqPath = req.url.split('?')[0];
  if (reqPath === '/') reqPath = '/index.html';

  const distDir = path.join(__dirname, 'dist');
  const baseDir = fs.existsSync(distDir) ? distDir : __dirname;
  let filePath = path.join(baseDir, reqPath);

  // Fallback to root files if not found in dist
  if (!fs.existsSync(filePath)) {
    filePath = path.join(__dirname, reqPath);
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 File Not Found');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME_TYPES[ext] || 'application/octet-stream';

  res.writeHead(200, {
    'Content-Type': mime,
    'Cache-Control': 'no-cache'
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return;
  }

  if (req.url === '/api/status' && req.method === 'GET') {
    const hasKey = Boolean(process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY);
    const provider = process.env.GEMINI_API_KEY ? 'gemini' : process.env.GROQ_API_KEY ? 'groq' : 'openai';
    return sendJSON(res, 200, {
      status: 'ok',
      serverAI: hasKey,
      provider: provider
    });
  }

  if (req.url === '/api/fetch-link' && req.method === 'POST') {
    return handleFetchLink(req, res);
  }

  if (req.url === '/api/generate' && req.method === 'POST') {
    return handleGenerate(req, res);
  }

  serveStatic(req, res);
});

server.listen(PORT, () => {
  const hasKey = Boolean(process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY);
  console.log(`PlanForge Studio Server berjalan di http://localhost:${PORT}`);
  console.log(`Status Server AI: ${hasKey ? 'Aktif (Kunci terpasang di .env)' : 'Siaga (Menunggu kunci di .env / Mode generator lokal aktif)'}`);
});
