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

/* ============ CONEXÕES DE IA (todas opcionais; a 1ª que responder escreve o roteiro) ============
 * Ordem padrão: propria → ollama → claude → openai → gemini (mude com o segredo AI_ORDER, ex.: "claude,gemini").
 *  propria: qualquer servidor compatível com a API da OpenAI (seu VPS com Ollama, LM Studio, vLLM, OpenRouter, Groq, DeepSeek…)
 *           LLM_BASE_URL (ex.: https://seu-ip.sslip.io/v1) · LLM_MODEL · LLM_API_KEY (opcional)
 *  ollama:  Ollama Cloud (servidores do Ollama, com limite de uso) · OLLAMA_API_KEY · OLLAMA_MODEL (padrão gpt-oss:120b)
 *  claude:  Anthropic · ANTHROPIC_API_KEY · ANTHROPIC_MODEL (padrão claude-sonnet-5-5)
 *  openai:  OpenAI (ChatGPT) · OPENAI_API_KEY · OPENAI_MODEL (padrão gpt-5.5)
 *  gemini:  Google · GEMINI_API_KEY (grátis) */
const env = (k) => String(process.env[k] || "").trim();
async function postJSON(url, headers, body, nome) {
  const r = await fetch(url, { method: "POST", signal: AbortSignal.timeout(Number(env("LLM_TIMEOUT_S") || 1200) * 1000), headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${nome}: HTTP ${r.status} ${j?.error?.message || j?.error || ""}`.trim());
  return j;
}
const PROVEDORES = {
  propria: {
    ativo: () => !!env("LLM_BASE_URL"),
    async gerar(system, user) {
      const base = env("LLM_BASE_URL").replace(/\/+$/, ""), model = env("LLM_MODEL") || "qwen2.5:7b";
      const j = await postJSON(`${base}/chat/completions`, env("LLM_API_KEY") ? { Authorization: `Bearer ${env("LLM_API_KEY")}` } : {},
        { model, temperature: 0.8, response_format: { type: "json_object" }, messages: [{ role: "system", content: system }, { role: "user", content: user }] }, "IA própria");
      return [j.choices?.[0]?.message?.content, `IA própria (${model})`];
    },
  },
  ollama: {
    ativo: () => !!env("OLLAMA_API_KEY"),
    async gerar(system, user) {
      const model = env("OLLAMA_MODEL") || "gpt-oss:120b";
      const j = await postJSON("https://ollama.com/api/chat", { Authorization: `Bearer ${env("OLLAMA_API_KEY")}` },
        { model, stream: false, format: "json", options: { temperature: 0.8 }, messages: [{ role: "system", content: system }, { role: "user", content: user }] }, "Ollama Cloud");
      return [j.message?.content, `Ollama Cloud (${model})`];
    },
  },
  claude: {
    ativo: () => !!env("ANTHROPIC_API_KEY"),
    async gerar(system, user) {
      const model = env("ANTHROPIC_MODEL") || "claude-sonnet-5-5";
      const j = await postJSON("https://api.anthropic.com/v1/messages", { "x-api-key": env("ANTHROPIC_API_KEY"), "anthropic-version": "2023-06-01" },
        { model, max_tokens: 16000, system, messages: [{ role: "user", content: user }] }, "Claude");
      return [(j.content || []).map((c) => c.text || "").join(""), `Claude (${model})`];
    },
  },
  openai: {
    ativo: () => !!env("OPENAI_API_KEY"),
    async gerar(system, user) {
      const model = env("OPENAI_MODEL") || "gpt-5.5";
      const j = await postJSON("https://api.openai.com/v1/chat/completions", { Authorization: `Bearer ${env("OPENAI_API_KEY")}` },
        { model, messages: [{ role: "system", content: system }, { role: "user", content: user }] }, "OpenAI");
      return [j.choices?.[0]?.message?.content, `OpenAI (${model})`];
    },
  },
  gemini: { ativo: () => !!env("GEMINI_API_KEY"), async gerar(system, user) { return [await gemini(system, user), "Gemini"]; } },
};
export const iasAtivas = () => (env("AI_ORDER") || "propria,ollama,claude,openai,gemini").split(",").map((x) => x.trim().toLowerCase()).filter((x) => PROVEDORES[x] && PROVEDORES[x].ativo());
/** Tenta cada IA conectada, na ordem; se uma falhar (limite, fora do ar), passa para a próxima. */
async function ia(system, user) {
  const fila = iasAtivas();
  if (!fila.length) throw new Error("Nenhuma IA conectada. Cadastre no GitHub (Settings → Secrets → Actions) pelo menos uma: GEMINI_API_KEY (grátis), OLLAMA_API_KEY, ANTHROPIC_API_KEY, OPENAI_API_KEY ou LLM_BASE_URL + LLM_MODEL (seu servidor). Passo a passo: docs/IA-PROPRIA.md");
  let last;
  for (const nome of fila) {
    try {
      const [text, rotulo] = await PROVEDORES[nome].gerar(system, user);
      if (!String(text || "").trim()) throw new Error(`${nome}: resposta vazia`);
      console.log(`[roteiro] escrito por ${rotulo}`);
      return text;
    } catch (e) { last = e; console.log(`[roteiro] ${e.message} — tentando a próxima IA`); }
  }
  throw last;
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
    // cenas prontas gravadas no app (ex.: livro de ordens ao vivo) entram no FIM, depois da parte escrita pela IA
    const anexo = Array.isArray(req.anexo) ? req.anexo.filter((x) => x && typeof x === "object" && x.text).slice(0, 4) : [];
    if (anexo.length) {
      const max = (job.format === "16:9" ? 80 : 14) - anexo.length;
      job.scenes = [...job.scenes.filter((x) => !["livro", "liquidez", "aovivo"].includes(x.layout)).slice(0, max), ...anexo];
    }
    const final = {
      ...raw, format: job.format, id: jobId, created_at: new Date().toISOString(), avancado: true,
      theme: req.tema_visual || raw.theme || "guru", voice: req.voz || raw.voice || "pt-BR-AntonioNeural",
      quality: req.qualidade || "normal", avatar: "auto", handle: req.handle || raw.handle || "", seed: Math.floor(Math.random() * 9999),
      scenes: job.scenes, title: job.title, youtube: raw.youtube || job.youtube, thumb_text: job.thumb_text,
    };
    mkdirSync(join(ROOT, "jobs"), { recursive: true });
    writeFileSync(join(ROOT, "jobs", `${jobId}.json`), JSON.stringify(final, null, 2));
    // vídeo longo com "5 Shorts" ligado: recorta os capítulos em Shorts (sem gastar IA) e manda tudo junto
    let cortes = [];
    if (req.cortes && final.format === "16:9") {
      try {
        await import(join(ROOT, "pwa", "cortes.js"));
        cortes = globalThis.RS_CORTES.derivar(final, 5);
        for (const c of cortes) writeFileSync(join(ROOT, "jobs", `${c.id}.json`), JSON.stringify({ ...c, created_at: final.created_at }, null, 2));
        console.log(`[roteiro] ✂️ ${cortes.length} Shorts recortados do vídeo longo`);
      } catch (e) { console.log(`[roteiro] cortes: ${e.message}`); }
    }
    const res = { id, ok: true, job_id: jobId, cortes: cortes.map((c) => c.id), titulo: final.title, formato: final.format, cenas: final.scenes.length, palavras: words(job), capitulos, youtube: final.youtube || null, gerado_em: new Date().toISOString() };
    writeFileSync(resFile, JSON.stringify(res, null, 2));
    console.log(`[roteiro] ✓ ${jobId}: "${final.title}" · ${res.cenas} cenas · ${res.palavras} palavras · ${capitulos.length} capítulos`);
  } catch (e) {
    console.error(e);
    writeFileSync(resFile, JSON.stringify({ id, ok: false, erro: String(e.message || e).slice(0, 500), gerado_em: new Date().toISOString() }, null, 2));
  }
}
