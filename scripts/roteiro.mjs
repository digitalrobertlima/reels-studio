#!/usr/bin/env node
/*
 * ROTEIRO AUTOMÁTICO (recurso avançado: IA própria via LLM_BASE_URL/LLM_MODEL/LLM_API_KEY e/ou Gemini via GEMINI_API_KEY).
 *   node scripts/roteiro.mjs ideias/req_<id>.json
 * Tema → pesquisa (notícias, Wikipédia, preços conferidos) → roteiro em JSON escrito pela IA com as regras do
 * docs/prompt-shorts.md ou docs/prompt-video-longo.md → validação → jobs/job_<id>.json (o workflow manda renderizar em seguida).
 * Escreve ideias/res_<id>.json com o resultado (o app acompanha por ele).
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { pesquisar, briefing } from "./pesquisa.mjs";
import { sanitizeJob } from "../renderer/run-jobs.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const MODELS = (process.env.GEMINI_TEXT_MODELS || "gemini-2.5-flash,gemini-2.5-flash-lite").split(",").map((s) => s.trim()).filter(Boolean);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const words = (job) => job.scenes.reduce((n, s) => n + String(s.text || "").split(/\s+/).filter(Boolean).length, 0);

async function gemini(system, user) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("Falta o segredo GEMINI_API_KEY. Crie a chave grátis em aistudio.google.com/apikey e salve em GitHub → Settings → Secrets → Actions.");
  let last;
  for (const model of MODELS) {
    for (let i = 0; i < 3; i++) {
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, signal: AbortSignal.timeout(240000),
          body: JSON.stringify({
            system_instruction: { parts: [{ text: system }] },
            contents: [{ role: "user", parts: [{ text: user }] }],
            generationConfig: { responseMimeType: "application/json", temperature: 0.85, maxOutputTokens: 32768 },
          }),
        });
        const j = await r.json().catch(() => ({}));
        if (r.status === 429 || r.status >= 500) { last = new Error(`${model}: HTTP ${r.status} ${j?.error?.message || ""}`); await sleep(8000 * (i + 1)); continue; }
        if (!r.ok) { last = new Error(`${model}: HTTP ${r.status} ${j?.error?.message || ""}`); break; }
        const text = (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
        if (!text.trim()) { last = new Error(`${model}: resposta vazia (${j.candidates?.[0]?.finishReason || "?"})`); break; }
        console.log(`[roteiro] modelo ${model}`);
        return text;
      } catch (e) { last = e; await sleep(4000); }
    }
  }
  throw last || new Error("IA indisponível");
}

/* IA PRÓPRIA (qualquer servidor compatível com a API da OpenAI: Ollama, llama.cpp, vLLM, LM Studio, OpenRouter…).
 * Segredos: LLM_BASE_URL (ex.: https://meu-servidor.sslip.io/v1), LLM_MODEL (ex.: qwen2.5:7b), LLM_API_KEY (opcional). */
async function iaPropria(system, user) {
  const base = String(process.env.LLM_BASE_URL || "").replace(/\/+$/, ""), model = process.env.LLM_MODEL || "qwen2.5:7b";
  const r = await fetch(`${base}/chat/completions`, {
    method: "POST", signal: AbortSignal.timeout(Number(process.env.LLM_TIMEOUT_S || 1200) * 1000),
    headers: { "Content-Type": "application/json", ...(process.env.LLM_API_KEY ? { Authorization: `Bearer ${process.env.LLM_API_KEY}` } : {}) },
    body: JSON.stringify({ model, temperature: 0.8, response_format: { type: "json_object" }, messages: [{ role: "system", content: system }, { role: "user", content: user }] }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`IA própria: HTTP ${r.status} ${j?.error?.message || ""}`);
  const text = j.choices?.[0]?.message?.content || "";
  if (!text.trim()) throw new Error("IA própria: resposta vazia");
  console.log(`[roteiro] IA própria: ${model}`);
  return text;
}
/** Usa a IA própria (se configurada) e, se falhar, o Gemini (se houver chave). */
async function ia(system, user) {
  if (process.env.LLM_BASE_URL) {
    try { return await iaPropria(system, user); }
    catch (e) { console.log(`[roteiro] ${e.message}`); if (!process.env.GEMINI_API_KEY) throw e; console.log("[roteiro] usando o Gemini como reserva"); }
  }
  if (!process.env.GEMINI_API_KEY) throw new Error("Nenhuma IA configurada. Use o segredo GEMINI_API_KEY (grátis) ou conecte a sua IA própria com LLM_BASE_URL e LLM_MODEL (veja docs/IA-PROPRIA.md).");
  return gemini(system, user);
}

function parseJSON(text) {
  const a = text.indexOf("{"), b = text.lastIndexOf("}");
  if (a < 0 || b < a) throw new Error("a IA não devolveu JSON");
  return JSON.parse(text.slice(a, b + 1).replace(/,\s*([}\]])/g, "$1"));
}

export async function escrever(req) {
  const longo = req.formato === "16:9";
  const pesq = await pesquisar(req.tema, req.dias || 30, req.id || "");
  const system = readFileSync(join(ROOT, "docs", longo ? "prompt-video-longo.md" : "prompt-shorts.md"), "utf8"); // um especialista por formato
  const pedido = [
    briefing(pesq), "",
    `PEDIDO: escreva o roteiro sobre "${req.tema}".`,
    longo ? "FORMATO: VÍDEO LONGO 16:9 para o YouTube, 3 a 5 minutos (450 a 750 palavras), 4 a 6 capítulos marcados com \"capitulo\", \"format\": \"16:9\" e \"thumb_text\"." : "FORMATO: Short vertical de 30 a 60 segundos.",
    req.instrucoes ? `Instruções extras do criador: ${String(req.instrucoes).slice(0, 600)}` : "",
    "Responda APENAS com o objeto JSON do roteiro (sem texto fora dele).",
  ].filter(Boolean).join("\n");
  let raw = parseJSON(await ia(system, pedido));
  let job = sanitizeJob({ ...raw, format: longo ? "16:9" : "9:16" }, "job_rascunho");
  // vídeo longo curto demais → pede para expandir uma vez
  if (longo && words(job) < 380) {
    console.log(`[roteiro] ficou curto (${words(job)} palavras) — pedindo para expandir`);
    const mais = `${pedido}\n\nATENÇÃO: a versão anterior ficou com só ${words(job)} palavras. Reescreva COMPLETO com 450 a 750 palavras, 30 a 55 cenas e 4 a 6 capítulos.`;
    raw = parseJSON(await ia(system, mais));
    job = sanitizeJob({ ...raw, format: "16:9" }, "job_rascunho");
  }
  const capitulos = job.scenes.filter((s) => s.capitulo).map((s) => s.capitulo);
  return { raw, job, pesq, capitulos };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const reqFile = process.argv[2];
  const req = JSON.parse(readFileSync(reqFile, "utf8"));
  const id = String(req.id || basename(reqFile).replace(/^req_|\.json$/g, "")).replace(/[^\w-]/g, "").slice(0, 40);
  const resFile = join(dirname(reqFile), `res_${id}.json`);
  try {
    const { raw, job, capitulos } = await escrever({ ...req, id });
    const jobId = `job_${Date.now()}_ia`;
    const final = {
      ...raw, format: job.format, id: jobId, created_at: new Date().toISOString(), avancado: true,
      theme: req.tema_visual || raw.theme || "guru", voice: req.voz || raw.voice || "pt-BR-AntonioNeural",
      quality: req.qualidade || "normal", avatar: "auto", handle: req.handle || raw.handle || "", seed: Math.floor(Math.random() * 9999),
      scenes: job.scenes, title: job.title, youtube: raw.youtube || job.youtube, thumb_text: job.thumb_text,
    };
    mkdirSync(join(ROOT, "jobs"), { recursive: true });
    writeFileSync(join(ROOT, "jobs", `${jobId}.json`), JSON.stringify(final, null, 2));
    const res = { id, ok: true, job_id: jobId, titulo: final.title, formato: final.format, cenas: final.scenes.length, palavras: words(job), capitulos, youtube: final.youtube || null, gerado_em: new Date().toISOString() };
    writeFileSync(resFile, JSON.stringify(res, null, 2));
    console.log(`[roteiro] ✓ ${jobId}: "${final.title}" · ${res.cenas} cenas · ${res.palavras} palavras · ${capitulos.length} capítulos`);
  } catch (e) {
    console.error(e);
    writeFileSync(resFile, JSON.stringify({ id, ok: false, erro: String(e.message || e).slice(0, 500), gerado_em: new Date().toISOString() }, null, 2));
  }
}
