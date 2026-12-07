import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { synthesizeContextualPRDAndTasks } from './src/synthesizer.js';
import { classifyIntentML } from './src/ml-engine.js';
import { retrieveDomainBlueprint } from './src/knowledge-base.js';
import { evaluatePRDQuality } from './src/quality-scorer.js';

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

async function fetchViaJinaReader(url) {
  try {
    const readerUrl = `https://r.jina.ai/${url}`;
    const res = await fetch(readerUrl, {
      method: 'GET',
      signal: AbortSignal.timeout(9000),
      headers: {
        'Accept': 'text/plain, text/markdown;q=0.9',
        'X-No-Cache': 'true'
      }
    });
    if (!res.ok) return null;
    const text = await res.text();
    if (!text || text.trim().length < 80) return null;

    const titleLine = text.match(/^Title:\s*(.+)$/m);
    const title = titleLine ? titleLine[1].trim() : '';
    const headings = Array.from(text.matchAll(/^#{1,3}\s+(.+)$/gm))
      .map(m => m[1].trim())
      .filter(h => h.length > 2 && h.length < 120)
      .slice(0, 15);
    const bullets = Array.from(text.matchAll(/^[-*]\s+(.+)$/gm))
      .map(m => m[1].trim())
      .filter(b => b.length > 6 && b.length < 180)
      .slice(0, 15);

    const cleanedBody = text
      .replace(/^Title:.*$/m, '')
      .replace(/^URL Source:.*$/m, '')
      .replace(/^Markdown Content:.*$/m, '')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 3200);

    return {
      title,
      headings: Array.from(new Set(headings)).join(' | '),
      features: Array.from(new Set(bullets)),
      excerpt: cleanedBody,
      source: 'spa-reader'
    };
  } catch {
    return null;
  }
}

async function fetchGitHubRepoSummary(url) {
  const m = url.match(/^https?:\/\/github\.com\/([^/]+)\/([^/#?]+)/i);
  if (!m) return null;
  const owner = m[1];
  const repo = m[2].replace(/\.git$/i, '');
  try {
    const [repoRes, readmeRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${owner}/${repo}`, {
        signal: AbortSignal.timeout(6000),
        headers: { 'User-Agent': 'PlanForgeBot/1.0', 'Accept': 'application/vnd.github+json' }
      }),
      fetch(`https://raw.githubusercontent.com/${owner}/${repo}/HEAD/README.md`, {
        signal: AbortSignal.timeout(6000),
        headers: { 'User-Agent': 'PlanForgeBot/1.0' }
      })
    ]);
    let title = `${owner}/${repo}`;
    let description = '';
    if (repoRes.ok) {
      const meta = await repoRes.json();
      title = meta.full_name || title;
      description = meta.description || '';
    }
    let readme = '';
    let headings = '';
    let features = [];
    if (readmeRes.ok) {
      const rawMd = await readmeRes.text();
      headings = Array.from(rawMd.matchAll(/^#{1,3}\s+(.+)$/gm)).map(x => x[1].trim()).slice(0, 15).join(' | ');
      features = Array.from(rawMd.matchAll(/^[-*]\s+(.+)$/gm)).map(x => x[1].trim()).filter(x => x.length > 6 && x.length < 180).slice(0, 15);
      readme = rawMd.replace(/```[\s\S]*?```/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 3000);
    }
    if (!description && !readme) return null;
    return {
      url,
      ok: true,
      title,
      description,
      headings,
      features,
      excerpt: readme || description,
      source: 'github'
    };
  } catch {
    return null;
  }
}

async function fetchLinkSummary(url) {
  try {
    if (/^https?:\/\/github\.com\/[^/]+\/[^/]+/i.test(url)) {
      const gh = await fetchGitHubRepoSummary(url);
      if (gh) return gh;
    }

    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(7000),
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8'
      }
    });
    if (!res.ok) {
      const jinaFallback = await fetchViaJinaReader(url);
      if (jinaFallback) {
        return { url, ok: true, description: '', ...jinaFallback };
      }
      return { url, ok: false, error: `HTTP ${res.status}` };
    }
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const raw = await res.text();
    const limited = raw.slice(0, 300000);

    if (!contentType.includes('html') && !limited.trim().startsWith('<')) {
      return {
        url,
        ok: true,
        title: url,
        description: '',
        headings: '',
        features: [],
        excerpt: limited.replace(/\s+/g, ' ').trim().slice(0, 3000),
        source: 'text'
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
      .slice(0, 15);
    const headings = Array.from(new Set(headingMatches)).join(' | ');

    const liMatches = Array.from(limited.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi))
      .map(m => decodeHtmlEntities(m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()))
      .filter(x => x.length >= 8 && x.length <= 160)
      .slice(0, 15);

    const bodyText = decodeHtmlEntities(
      limited
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
        .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    ).slice(0, 3000);

    // If direct HTML has very little readable text (likely a JS SPA like React/Vite/Next client app),
    // automatically render & extract via Jina Reader so we actually read the real page content!
    if (bodyText.length < 350) {
      const spaData = await fetchViaJinaReader(url);
      if (spaData && spaData.excerpt && spaData.excerpt.length > bodyText.length) {
        return {
          url,
          ok: true,
          title: spaData.title || title,
          description,
          headings: spaData.headings || headings,
          features: spaData.features.length > 0 ? spaData.features : liMatches,
          excerpt: spaData.excerpt,
          source: 'spa-reader'
        };
      }
    }

    return {
      url,
      ok: true,
      title,
      description,
      headings,
      features: Array.from(new Set(liMatches)),
      excerpt: bodyText,
      source: 'direct'
    };
  } catch (err) {
    const jinaFallback = await fetchViaJinaReader(url);
    if (jinaFallback) {
      return { url, ok: true, description: '', ...jinaFallback };
    }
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

function extractJsonObject(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;
  const cleaned = rawText.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function callCloudAI(promptText, timeoutMs = 22000) {
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  const groqKey = (process.env.GROQ_API_KEY || '').trim();
  const openAiKey = (process.env.OPENAI_API_KEY || '').trim();

  let lastError = '';
  if (geminiKey) {
    const candidateModels = [
      'gemini-3.5-flash-lite',
      'gemini-flash-lite-latest',
      'gemini-3.1-flash-lite'
    ];
    for (const targetModel of candidateModels) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:generateContent?key=${geminiKey}`;
        const aiRes = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(timeoutMs),
          body: JSON.stringify({
            contents: [{ parts: [{ text: promptText }] }],
            generationConfig: {
              temperature: 0.65,
              maxOutputTokens: 8192,
              responseMimeType: 'application/json'
            }
          })
        });
        if (aiRes.ok) {
          const data = await aiRes.json();
          const parts = data.candidates?.[0]?.content?.parts || [];
          const rawText =
            parts.filter(p => typeof p.text === 'string' && !p.thought).map(p => p.text).join('\n') ||
            parts.map(p => p.text || '').join('\n');
          const parsed = extractJsonObject(rawText);
          if (parsed && parsed.prd && Array.isArray(parsed.tasks) && parsed.tasks.length > 0) {
            return { parsed, model: targetModel };
          }
          lastError = `${targetModel}: invalid JSON output`;
        } else {
          lastError = `${targetModel}: HTTP ${aiRes.status}`;
        }
      } catch (e) {
        lastError = `${targetModel}: ${e.message}`;
        console.warn(`Model ${targetModel} notice:`, e.message);
      }
    }
    if (lastError) console.warn('Cloud Gemini fallback reason:', lastError);
  }

  if (groqKey) {
    try {
      const aiRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${groqKey}`
        },
        signal: AbortSignal.timeout(timeoutMs),
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [{ role: 'user', content: promptText }],
          temperature: 0.65,
          response_format: { type: 'json_object' }
        })
      });
      if (aiRes.ok) {
        const data = await aiRes.json();
        const parsed = extractJsonObject(data.choices?.[0]?.message?.content || '');
        if (parsed && parsed.prd && Array.isArray(parsed.tasks) && parsed.tasks.length > 0) {
          return { parsed, model: 'groq-llama-3.3-70b' };
        }
      }
    } catch {}
  }

  if (openAiKey) {
    try {
      const aiRes = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${openAiKey}`
        },
        signal: AbortSignal.timeout(timeoutMs),
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: promptText }],
          temperature: 0.65,
          response_format: { type: 'json_object' }
        })
      });
      if (aiRes.ok) {
        const data = await aiRes.json();
        const parsed = extractJsonObject(data.choices?.[0]?.message?.content || '');
        if (parsed && parsed.prd && Array.isArray(parsed.tasks) && parsed.tasks.length > 0) {
          return { parsed, model: 'gpt-4o-mini' };
        }
      }
    } catch {}
  }

  return { parsed: null, error: lastError || 'No cloud AI key configured' };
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
      const linkText = validLinks.map(l => `${l.title || ''} ${l.description || ''} ${l.headings || ''} ${(l.features || []).join(' ')} ${l.excerpt || ''}`).join(' ');
      // Weight user's explicit idea 3x higher than incidental link metadata
      const mlAnalysis = classifyIntentML(`${idea} ${idea} ${idea} ${answers.idea || ''} ${answers.features || ''} ${linkText}`);
      const linkPromptSection = validLinks.length > 0
        ? `\n\nKONTEKS LINK REFERENSI YANG SUDAH DIBACA LANGSUNG (${validLinks.length} URL):\n${validLinks.map((l, idx) =>
            `[Link ${idx + 1}] ${l.url} (via ${l.source || 'direct'})\n- Judul: ${l.title}\n- Deskripsi: ${l.description || '-'}\n- Heading Utama: ${l.headings || '-'}\n- Fitur/Poin Terdeteksi: ${(l.features || []).slice(0, 10).join(' | ') || '-'}\n- Konten Halaman: ${l.excerpt}`
          ).join('\n\n')}`
        : '';

      const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
      const groqKey = (process.env.GROQ_API_KEY || '').trim();
      const openAiKey = (process.env.OPENAI_API_KEY || '').trim();

      const systemRolePrompt = `Anda adalah Principal Product Architect & Domain Expert.
Aturan keras:
1. KUASAI MATERI DOMAIN: Jabarkan arsitektur, entitas database, API endpoint, user flow, dan modul fitur secara mendalam sesuai ilmu domain tersebut.
2. DILARANG COPY-PASTE MENTAH: Jangan hanya mengulang atau menyalin mentah kalimat input pengguna. Terjemahkan ide singkat pengguna menjadi spesifikasi teknis yang matang, konkret, dan siap dieksekusi tim engineering.
3. ZERO CROSS-DOMAIN LEAK: Jangan pernah memasukkan istilah transaksi, kasir, pembayaran, atau rekapitulasi keuangan kecuali topik/ide/link pengguna memang tentang perdagangan, POS, e-commerce, atau keuangan.`;

const domainDirective =
  mlAnalysis.domain !== 'general' && mlAnalysis.confidence >= 0.14
    ? retrieveDomainBlueprint(mlAnalysis).promptGuidance
    : `UNIVERSAL CUSTOM-SYSTEM ARCHITECT DIRECTIVE:
- Topik ini adalah sistem kustom/spesifik di luar template standar ("${idea || answers.idea}").
- Rancang arsitektur, entitas database relasional (sertakan blok \`\`\`mermaid\nerDiagram\n...\n\`\`\` di bagian 6. Database Schema), endpoint RESTful API spesifik domain, keamanan, serta 5 sampai 6 fase implementasi yang 100% orisinal dan langsung menjawab kebutuhan spesifik dari ide & link referensi pengguna — JANGAN memaksakan pola dari domain lain.`;

      const prompt = `Tugas Anda adalah merumuskan PRD (Product Requirements Document) komprehensif dan Task List siap garap untuk AI Coding Agent (Cursor, Windsurf, Claude Code) dalam bahasa Indonesia.

DATA INPUT PENGGUNA:
Ide Produk: ${idea || answers.idea}
Target Pengguna: ${answers.audience || 'Pengguna spesifik yang relevan dengan domain produk ini'}
Fitur yang Diinginkan: ${answers.features || 'Rancang 5-6 modul fitur esensial yang wajib ada untuk produk ini'}
Tech Stack: ${answers.tech || 'Modern Web Stack (Next.js/React, Tailwind CSS, Supabase)'}
Batasan: ${answers.constraints || 'MVP selesai dalam 1-2 minggu'}

HASIL KLASIFIKASI SEMANTIK (ML TF-IDF + Cosine Similarity):
- Domain Utama: ${mlAnalysis.domain} (confidence: ${mlAnalysis.confidence})
- Domain Sekunder (Hybrid): ${mlAnalysis.secondaryDomain || 'tidak ada'}
- Kapabilitas Lintas-Fitur Terdeteksi: ${(mlAnalysis.capabilities || []).join(', ') || 'standar'}
- Kata Kunci Inti: ${mlAnalysis.topKeywords.join(', ') || '-'}

${domainDirective}${linkPromptSection}

PANDUAN MUTLAK:
1. SINKRONISASI KONTEKS & PENGUASAAN MATERI: Seluruh isi PRD dan Task List HARUS 100% menguasai domain "${mlAnalysis.domain}" dan konteks spesifik dari ide & link referensi. Contoh: jika domain "lms_education" (website pembelajaran), jabarkan silabus/kurikulum, modul video/artikel, latihan soal/kuis, rubrik evaluasi, pelacakan progres belajar, forum diskusi, dan sertifikat — JANGAN ada kata transaksi, rekapitulasi kas, atau checkout kecuali diminta eksplisit.
2. MODUL FITUR & TASKS: Wajib membagi sistem ke dalam 5 sampai 6 modul fitur ("Fase 1: ...", "Fase 2: ...", dst.). Setiap modul WAJIB memiliki 3 sub-task teknis yang spesifik dan konkret, sehingga array "tasks" WAJIB berisi MINIMAL 15 item! Jangan hanya membuat 1 task per fase.
3. KELENGKAPAN PRD:
   - 1. Overview: Visi produk, masalah yang diselesaikan, persona pengguna spesifik, dan nilai tambah utama.
   - 2. Requirements: Kebutuhan fungsional spesifik domain (FR-001..N), kebutuhan non-fungsional yang relevan dengan domain, dan batasan MVP.
   - 3. Core Features: Ringkasan arsitektur modul fitur pokok.
   - 4. User Flow: Alur end-to-end pengguna utama + penanganan edge cases.
   - 5. Architecture: Arsitektur frontend/backend + daftar endpoint RESTful spesifik domain (jangan pakai /api/v1/items generik!).
   - 6. Database Schema: Tabel/entitas relasional spesifik domain lengkap dengan kolom & tipe data.
   - 7. Tech Stack: Detail teknologi yang dipakai.

Balas HANYA dalam format JSON murni tanpa markdown triple backticks. Format schema JSON harus tepat seperti ini:
{
  "prd": {
    "1. Overview": "...",
    "2. Requirements": "Fungsional:\n• ...\n\nNon-fungsional:\n• ...\n\nBatasan:\n• ...",
    "3. Core Features": "...",
    "4. User Flow": "1. ...\n2. ...",
    "5. Architecture": "...",
    "6. Database Schema": "...",
    "7. Tech Stack": "..."
  },
  "tasks": [
    {
      "id": "t-1",
      "phase": "Fase 1: [Nama Modul Fitur 1]",
      "title": "[Nama Sub-Fitur Konkret]",
      "desc": "[Instruksi teknis pengerjaan task yang spesifik]",
      "status": "todo",
      "completed": false
    }
  ]
}`;

      const aiResult = await callCloudAI(`${systemRolePrompt}\n\n${prompt}`, 24000);
      if (aiResult && aiResult.parsed) {
        const bp = retrieveDomainBlueprint(mlAnalysis);
        if (aiResult.parsed.prd && !/erDiagram/i.test(String(aiResult.parsed.prd['6. Database Schema'] || ''))) {
          aiResult.parsed.prd['6. Database Schema'] = `${aiResult.parsed.prd['6. Database Schema'] || ''}\n\nDiagram ERD (Mermaid):\n\`\`\`mermaid\n${bp.mermaidErd}\n\`\`\``.trim();
        }
        const qualityReport = evaluatePRDQuality(aiResult.parsed.prd, aiResult.parsed.tasks, idea || answers.idea || '');
        return sendJSON(res, 200, {
          success: true,
          prd: aiResult.parsed.prd,
          tasks: aiResult.parsed.tasks,
          engine: aiResult.model,
          model: aiResult.model,
          qualityReport,
          mlAnalysis,
          analyzedLinks: linkSummaries.map(l => ({ url: l.url, title: l.title || l.url, ok: l.ok, source: l.source || 'direct' }))
        });
      }

      // If cloud AI fails or is unavailable, use our ML-powered domain synthesizer
      const synthesized = synthesizeContextualPRDAndTasks(idea, answers, linkSummaries);
      const qualityReport = evaluatePRDQuality(synthesized.prd, synthesized.tasks, idea || answers.idea || '');
      return sendJSON(res, 200, {
        success: true,
        prd: synthesized.prd,
        tasks: synthesized.tasks,
        synthesized: true,
        aiFallbackReason: aiResult?.error || 'unknown',
        engine: 'ml-rag-architect',
        qualityReport,
        mlAnalysis,
        analyzedLinks: linkSummaries.map(l => ({ url: l.url, title: l.title || l.url, ok: l.ok, source: l.source || 'direct' }))
      });
    } catch (err) {
      return sendJSON(res, 200, {
        success: false,
        error: err.message || 'Gagal memproses permintaan AI di server.'
      });
    }
  });
}

async function handleRefine(req, res) {
  let body = '';
  req.on('data', chunk => {
    body += chunk;
    if (body.length > 2e6) req.destroy();
  });
  req.on('end', async () => {
    try {
      const payload = JSON.parse(body || '{}');
      const idea = payload.idea || '';
      const instruction = (payload.instruction || '').trim();
      const currentPrd = payload.currentPrd || {};
      const currentTasks = Array.isArray(payload.currentTasks) ? payload.currentTasks : [];
      const referenceUrl = payload.referenceUrl || '';

      if (!instruction) {
        return sendJSON(res, 200, { success: false, error: 'Instruksi penyempurnaan tidak boleh kosong.' });
      }

      const linkSummaries = await collectAndFetchLinks([referenceUrl, instruction]);
      const validLinks = linkSummaries.filter(l => l.ok);
      const linkText = validLinks.map(l => `${l.title || ''} ${l.description || ''} ${l.headings || ''} ${(l.features || []).join(' ')}`).join(' ');
      const mlAnalysis = classifyIntentML(`${idea} ${instruction} ${instruction} ${linkText}`);

      const linkPromptSection = validLinks.length > 0
        ? `\n\nKONTEKS LINK REFERENSI TAMBAHAN:\n${validLinks.map((l, idx) =>
            `[Link ${idx + 1}] ${l.url}\n- Judul: ${l.title}\n- Deskripsi: ${l.description || '-'}\n- Heading: ${l.headings || '-'}\n- Fitur: ${(l.features || []).slice(0, 8).join(' | ') || '-'}\n- Ringkasan: ${(l.excerpt || '').slice(0, 1400)}`
          ).join('\n\n')}`
        : '';

      const compactPrd = {};
      for (const [k, v] of Object.entries(currentPrd)) {
        compactPrd[k] = String(v || '').slice(0, 1200);
      }
      const compactTasks = currentTasks.slice(0, 30).map(t => ({
        id: t.id,
        phase: t.phase,
        title: t.title,
        desc: String(t.desc || '').slice(0, 180),
        status: t.status || 'todo',
        completed: Boolean(t.completed)
      }));

      const blueprint = retrieveDomainBlueprint(mlAnalysis);
      const refinePrompt = `Anda adalah Principal Product Architect & Domain Expert.
Tugas Anda: SEMPURNAKAN dokumen PRD dan Task List yang sudah ada berdasarkan instruksi terbaru dari pengguna, sambil tetap mempertahankan struktur & konten bagus yang sudah ada.

IDE PROYEK: ${idea || 'Aplikasi Web'}
INSTRUKSI PENYEMPURNAAN PENGGUNA: "${instruction}"
ANALISIS ML: Domain=${mlAnalysis.domain}, Secondary=${mlAnalysis.secondaryDomain || '-'}, Kapabilitas=${(mlAnalysis.capabilities || []).join(', ') || '-'}
${blueprint.promptGuidance}${linkPromptSection}

PRD SAAT INI (JSON):
${JSON.stringify(compactPrd)}

TASKS SAAT INI (JSON):
${JSON.stringify(compactTasks)}

ATURAN KETAT:
1. Integrasikan instruksi pengguna secara mendalam ke bagian PRD yang relevan (1. Overview, 2. Requirements, 3. Core Features, 4. User Flow, 5. Architecture, 6. Database Schema dengan diagram Mermaid erDiagram, 7. Tech Stack) dan perbarui/tambahkan tasks baru bila diperlukan.
2. Jangan menyalin mentah kalimat instruksi; jabarkan menjadi spesifikasi teknis, endpoint API, skema DB, dan task engineering yang konkret.
3. Balas HANYA dalam format JSON murni: { "prd": { "1. Overview": ..., "2. Requirements": ..., "3. Core Features": ..., "4. User Flow": ..., "5. Architecture": ..., "6. Database Schema": ..., "7. Tech Stack": ... }, "tasks": [ ... ] }.`;

      const aiResult = await callCloudAI(refinePrompt, 24000);
      if (aiResult && aiResult.parsed) {
        const qualityReport = evaluatePRDQuality(aiResult.parsed.prd, aiResult.parsed.tasks, `${idea} ${instruction}`);
        return sendJSON(res, 200, {
          success: true,
          prd: aiResult.parsed.prd,
          tasks: aiResult.parsed.tasks,
          refinedBy: aiResult.model,
          qualityReport,
          mlAnalysis,
          analyzedLinks: linkSummaries.map(l => ({ url: l.url, title: l.title || l.url, ok: l.ok }))
        });
      }

      const updatedPrd = { ...currentPrd };
      const extraDetails = validLinks.length > 0
        ? `\n\n**Referensi Tambahan:**\n${validLinks.map(l => `- [${l.title || l.url}](${l.url}): ${(l.features || []).slice(0, 4).join(', ') || l.description || l.headings}`).join('\n')}`
        : '';
      const capNotes = mlAnalysis.capabilities.length > 0
        ? `\n• Kapabilitas Terdeteksi: ${mlAnalysis.capabilities.join(', ')}`
        : '';
      updatedPrd['2. Requirements'] = `${updatedPrd['2. Requirements'] || ''}\n\n**Penyempurnaan Tambahan:**\n• ${instruction}${capNotes}${extraDetails}`.trim();

      const updatedTasks = [...currentTasks];
      const nextIdx = updatedTasks.length + 1;
      const synthExtra = synthesizeContextualPRDAndTasks(`${idea} ${instruction}`, { idea: `${idea} ${instruction}` }, linkSummaries);
      const existingTitles = new Set(updatedTasks.map(t => (t.title || '').toLowerCase()));
      const newTasks = synthExtra.tasks.filter(t => !existingTitles.has((t.title || '').toLowerCase())).slice(0, 4);
      newTasks.forEach((nt, i) => {
        updatedTasks.push({
          ...nt,
          id: `t-${nextIdx + i}`,
          phase: nt.phase || 'Fase Tambahan: Penyempurnaan Fitur'
        });
      });

      return sendJSON(res, 200, {
        success: true,
        prd: updatedPrd,
        tasks: updatedTasks,
        refinedBy: 'ml-local',
        mlAnalysis,
        analyzedLinks: linkSummaries.map(l => ({ url: l.url, title: l.title || l.url, ok: l.ok }))
      });
    } catch (err) {
      return sendJSON(res, 200, {
        success: false,
        error: err.message || 'Gagal menyempurnakan PRD.'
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

  if (req.url === '/api/refine' && req.method === 'POST') {
    return handleRefine(req, res);
  }

  serveStatic(req, res);
});

server.listen(PORT, () => {
  const hasKey = Boolean(process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY);
  console.log(`PlanForge Studio Server berjalan di http://localhost:${PORT}`);
  console.log(`Status Server AI: ${hasKey ? 'Aktif (Kunci terpasang di .env)' : 'Siaga (Menunggu kunci di .env / Mode generator lokal aktif)'}`);
});
