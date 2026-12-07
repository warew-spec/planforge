// Automated PRD Quality Scorer
// Evaluates completeness, technical depth, domain alignment, task actionability, and security/NFRs.
import { classifyIntentML } from './ml-engine.js';

export function evaluatePRDQuality(prd = {}, tasks = [], ideaText = '') {
  const entries = Object.entries(prd || {});
  const fullText = entries.map(([k, v]) => `${k}\n${v}`).join('\n');
  const taskList = Array.isArray(tasks) ? tasks : [];

  // 1. Completeness (0-20): 7 core sections present & substantial (>= 100 chars)
  const coreKeys = ['1.', '2.', '3.', '4.', '5.', '6.', '7.'];
  let coveredCount = 0;
  for (const prefix of coreKeys) {
    const match = entries.find(([k, v]) => k.trim().startsWith(prefix) && String(v || '').trim().length >= 90);
    if (match) coveredCount++;
  }
  const completeness = Math.round((coveredCount / 7) * 20);

  // 2. Technical Depth (0-20): REST APIs, DB schema types/ERD, edge cases
  let techScore = 0;
  if (/(GET|POST|PUT|PATCH|DELETE)\s+\/api\//i.test(fullText)) techScore += 7;
  if (/(UUID|VARCHAR|TIMESTAMPTZ|JSONB|INT|NUMERIC|BOOLEAN|PK|FK|erDiagram)/i.test(fullText)) techScore += 7;
  if (/erDiagram|mermaid/i.test(fullText)) techScore += 3;
  if (/edge\s*case|kasus\s*ekstrem|error\s*handling|rollback|fallback/i.test(fullText)) techScore += 3;
  const technicalDepth = Math.min(20, techScore);

  // 3. Domain Alignment (0-20): ML semantic match between ideaText and generated PRD + no off-topic drift
  const ideaMl = classifyIntentML(ideaText || '');
  const prdMl = classifyIntentML(fullText.slice(0, 4000));
  let domainScore = 16;
  if (ideaMl.domain !== 'general') {
    if (prdMl.domain === ideaMl.domain || prdMl.secondaryDomain === ideaMl.domain) {
      domainScore = 20;
    } else if (prdMl.confidence > 0.05) {
      domainScore = 10;
    }
  }
  const isCommerceIdea = ['retail_pos', 'ecommerce', 'finance'].includes(ideaMl.domain) ||
    (ideaMl.capabilities || []).includes('payment');
  if (!isCommerceIdea && /\b(kasir|struk thermal|laci kas)\b/i.test(fullText)) {
    domainScore = Math.max(6, domainScore - 8);
  }
  const domainAlignment = Math.min(20, domainScore);

  // 4. Task Actionability (0-20): >= 4 distinct phases & >= 12 concrete tasks with desc >= 30 chars
  const distinctPhases = new Set(taskList.map(t => t.phase).filter(Boolean)).size;
  const detailedTasks = taskList.filter(t => String(t.desc || '').trim().length >= 30).length;
  let taskScore = 0;
  taskScore += Math.min(8, Math.round((distinctPhases / 4) * 8));
  taskScore += Math.min(12, Math.round((detailedTasks / 12) * 12));
  const taskActionability = Math.min(20, taskScore);

  // 5. Security & NFR (0-20): validation/sanitization, performance/latency, auth/RBAC, offline/recovery
  let secScore = 0;
  if (/sanitasi|xss|validasi|enkripsi|csrf|rate-limit/i.test(fullText)) secScore += 6;
  if (/rbac|hak akses|otorisasi|jwt|session|role/i.test(fullText)) secScore += 5;
  if (/milidetik|ms|fcp|detik|performa|indeks|cache/i.test(fullText)) secScore += 5;
  if (/offline|auto-save|indexeddb|localstorage|pemulihan|retry/i.test(fullText)) secScore += 4;
  const securityAndNfr = Math.min(20, secScore);

  const overallScore = completeness + technicalDepth + domainAlignment + taskActionability + securityAndNfr;
  const grade = overallScore >= 90 ? 'S' : overallScore >= 80 ? 'A' : overallScore >= 70 ? 'B' : 'C';

  const suggestions = [];
  if (completeness < 18) suggestions.push('Lengkapi seluruh 7 bagian PRD dengan penjelasan arsitektur dan alur pengguna yang lebih detail');
  if (technicalDepth < 17) suggestions.push('Perdalam spesifikasi endpoint RESTful API, tipe data skema database, dan diagram ERD Mermaid');
  if (taskActionability < 17) suggestions.push('Tambahkan rincian fase implementasi dan sub-task teknis yang lebih konkret');
  if (securityAndNfr < 16) suggestions.push('Perkuat aspek keamanan (sanitasi XSS, RBAC, rate-limiting), target performa, dan penanganan offline/edge cases');
  if (domainAlignment < 18) suggestions.push('Selaraskan seluruh istilah dan modul fitur agar 100% fokus pada topik utama produk');

  return {
    overallScore,
    grade,
    metrics: [
      { key: 'completeness', label: 'Kelengkapan', score: completeness, max: 20 },
      { key: 'technicalDepth', label: 'Kedalaman Teknis', score: technicalDepth, max: 20 },
      { key: 'domainAlignment', label: 'Sinkronisasi Domain', score: domainAlignment, max: 20 },
      { key: 'taskActionability', label: 'Kesiapan Task', score: taskActionability, max: 20 },
      { key: 'securityAndNfr', label: 'Keamanan & NFR', score: securityAndNfr, max: 20 }
    ],
    suggestions
  };
}
