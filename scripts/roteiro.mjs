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
import http from "node:http";
import https from "node:https";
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
/* POST para a "IA própria" (modelo pequeno em CPU, que pode levar muitos minutos para começar a responder).
 * O fetch do Node desiste sozinho aos 300 s sem resposta (UND_ERR_HEADERS_TIMEOUT), mesmo com AbortSignal maior,
 * por isso aqui usamos http/https direto, só com o prazo total de LLM_TIMEOUT_S. */
function postJSONLongo(url, headers, body, nome) {
  const limite = Number(env("LLM_TIMEOUT_S") || 1200) * 1000;
  return new Promise((resolve, reject) => {
    const u = new URL(url), lib = u.protocol === "https:" ? https : http, dados = Buffer.from(JSON.stringify(body));
    const req = lib.request(u, { method: "POST", headers: { "Content-Type": "application/json", "Content-Length": dados.length, ...headers } }, (res) => {
      const partes = [];
      res.on("data", (c) => partes.push(c));
      res.on("end", () => {
        clearTimeout(prazo);
        let j = {}; try { j = JSON.parse(Buffer.concat(partes).toString("utf8")); } catch { /* corpo não era JSON */ }
        if (res.statusCode < 200 || res.statusCode >= 300) return reject(new Error(`${nome}: HTTP ${res.statusCode} ${j?.error?.message || j?.error || ""}`.trim()));
        resolve(j);
      });
      res.on("error", (e) => { clearTimeout(prazo); reject(new Error(`${nome}: ${e.message}`)); });
    });
    const prazo = setTimeout(() => req.destroy(new Error(`sem resposta em ${Math.round(limite / 1000)} s`)), limite);
    req.on("error", (e) => { clearTimeout(prazo); reject(new Error(`${nome}: ${e.message}`)); });
    req.end(dados);
  });
}
const PROVEDORES = {
  propria: {
    ativo: () => !!env("LLM_BASE_URL"),
    async gerar(system, user) {
      const base = env("LLM_BASE_URL").replace(/\/+$/, ""), model = env("LLM_MODEL") || "qwen2.5:7b";
      const j = await postJSONLongo(`${base}/chat/completions`, env("LLM_API_KEY") ? { Authorization: `Bearer ${env("LLM_API_KEY")}` } : {},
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

/* 24 h + macro SEM IA (quando nenhuma IA está conectada ou todas falharam): roteiro curto montado por regras
 * com os números reais da pesquisa. O livro ao vivo gravado no app entra depois (req.anexo). */
const n1 = (v, c = 1) => Number(v).toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
const pct = (v) => `${n1(Math.abs(v))} por cento`;
export function macroPorRegras(p, req) {
  const longo = req.formato === "16:9";
  const d = new Date(p.gerado_em || Date.now()), dia = `${d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "numeric" })} de ${d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", month: "long" })}`;
  const m = p.mercado, cenas = [];
  if (m && m.preco_usd) {
    const sobe = m.var24h >= 0;
    cenas.push({ layout: "hook-title", title: `Bitcoin ${sobe ? "*sobe*" : "*cai*"} ${n1(Math.abs(m.var24h))}% em 24 h`, ...(longo ? { capitulo: "As últimas 24 horas" } : {}),
      text: `Hoje, ${dia}: o Bitcoin ${sobe ? "subiu" : "caiu"} ${pct(m.var24h)} nas últimas 24 horas e está em ${Math.round(m.preco_usd).toLocaleString("pt-BR")} dólares${m.preco_brl ? `, ou ${Math.round(m.preco_brl).toLocaleString("pt-BR")} reais` : ""}.` });
    const ind = (p.indicadores || []).find((x) => x.serie === "bitcoin"), q = ind?.queda?.hoje_pct;
    cenas.push({ layout: "grafico", serie: "bitcoin", periodo: "30d", title: "Bitcoin em *30 dias*",
      text: `Em 7 dias, a variação é de ${m.var7d >= 0 ? "mais" : "menos"} ${pct(m.var7d)}${m.var30d != null ? `, e em 30 dias, ${m.var30d >= 0 ? "mais" : "menos"} ${pct(m.var30d)}` : ""}.${q != null ? ` Ele está ${pct(q)} abaixo do recorde.` : ""}${p.sentimento ? ` O índice de medo e ganância marca ${p.sentimento.valor}: ${p.sentimento.valor <= 25 ? "medo extremo" : p.sentimento.valor <= 45 ? "medo" : p.sentimento.valor <= 55 ? "neutro" : p.sentimento.valor <= 75 ? "ganância" : "ganância extrema"}.` : ""}` });
  }
  const dol = p.cambio?.dolar, selic = p.economia?.selic?.valor;
  if (dol || selic) cenas.push({ layout: "hook-title", title: [dol ? `Dólar *R$ ${n1(dol.valor, 2)}*` : null, selic ? `Selic ${n1(selic, 2)}%` : null].filter(Boolean).join(" · "), ...(longo ? { capitulo: "O cenário macro" } : {}),
    text: `No macro: ${dol ? `o dólar está em ${n1(dol.valor, 2)} reais, ${dol.var_dia >= 0 ? "alta" : "queda"} de ${pct(dol.var_dia)} no dia` : ""}${dol && selic ? ", e " : ""}${selic ? `a Selic está em ${n1(selic, 2)} por cento ao ano` : ""}.` });
  const ix = (p.bolsas?.indices || []).filter((x) => x.var_dia != null);
  if (ix.length) {
    const sp = ix.find((x) => /S&P/.test(x.nome)), bv = ix.find((x) => /Ibovespa/i.test(x.nome)), up = ix.filter((x) => x.var_dia > 0).length;
    cenas.push({ layout: "hook-title", title: `Bolsas: *${up} de ${ix.length}* em alta`,
      text: `Nas bolsas do mundo, ${up} de ${ix.length} sobem hoje.${sp ? ` O S&P 500 ${sp.var_dia >= 0 ? "sobe" : "cai"} ${pct(sp.var_dia)}` : ""}${bv ? `${sp ? " e o" : " O"} Ibovespa ${bv.var_dia >= 0 ? "sobe" : "cai"} ${pct(bv.var_dia)}` : ""}${sp || bv ? "." : ""}` });
  }
  const nt = (p.noticias || [])[0];
  if (nt && longo) cenas.push({ layout: "hook-title", title: "A *notícia* do dia", text: `A notícia que mais apareceu: ${String(nt.titulo).replace(/\s+-\s+[^-]+$/, "").slice(0, 160)}.` });
  if (!cenas.length) cenas.push({ layout: "hook-title", title: "Bitcoin *hoje*", text: `Hoje, ${dia}, vamos direto ao que importa.` });
  cenas[cenas.length - 1].text += " E agora, olha o livro de ordens ao vivo.";
  return { title: `Bitcoin hoje (${d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" })}): 24 h, macro e o livro AO VIVO`, theme: "guru", scenes: cenas,
    thumb_text: "Bitcoin *24 h* + livro ao vivo", youtube: { titulo: `Bitcoin hoje: 24 horas, macro e o livro de ordens AO VIVO${longo ? "" : " #shorts"}`, descricao: `Resumo das últimas 24 horas do Bitcoin, o cenário macro (dólar, juros e bolsas) e o livro de ordens gravado ao vivo. Dados de ${dia}.\n\nIsso é registro e educação, não recomendação de investimento.\n\n#bitcoin #cripto #livrodeordens` } };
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
  let raw, escritoPor = "ia";
  try { raw = parseJSON(await ia(system, pedido)); }
  catch (e) {
    if (!Array.isArray(req.anexo) || !req.anexo.length) throw e;
    console.log(`[roteiro] sem IA (${e.message.slice(0, 80)}): montando o 24 h + macro por regras`);
    raw = macroPorRegras(pesq, req); escritoPor = "regras";
  }
  let job = sanitizeJob({ ...raw, format: longo ? "16:9" : "9:16" }, "job_rascunho");
  // vídeo longo curto demais → pede para expandir uma vez
  if (longo && escritoPor === "ia" && !req.anexo && words(job) < 380) {
    console.log(`[roteiro] ficou curto (${words(job)} palavras) — pedindo para expandir`);
    const mais = `${pedido}\n\nATENÇÃO: a versão anterior ficou com só ${words(job)} palavras. Reescreva COMPLETO com 450 a 750 palavras, 30 a 55 cenas e 4 a 6 capítulos.`;
    raw = parseJSON(await ia(system, mais));
    job = sanitizeJob({ ...raw, format: "16:9" }, "job_rascunho");
  }
  const capitulos = job.scenes.filter((s) => s.capitulo).map((s) => s.capitulo);
  return { raw, job, pesq, capitulos, escritoPor };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const reqFile = process.argv[2];
  const req = JSON.parse(readFileSync(reqFile, "utf8"));
  const id = String(req.id || basename(reqFile).replace(/^req_|\.json$/g, "")).replace(/[^\w-]/g, "").slice(0, 40);
  const resFile = join(dirname(reqFile), `res_${id}.json`);
  try {
    const { raw, job, capitulos, escritoPor } = await escrever({ ...req, id });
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
    const res = { id, ok: true, job_id: jobId, cortes: cortes.map((c) => c.id), titulo: final.title, formato: final.format, cenas: final.scenes.length, palavras: words(job), capitulos, youtube: final.youtube || null, escrito_por: escritoPor, gerado_em: new Date().toISOString() };
    writeFileSync(resFile, JSON.stringify(res, null, 2));
    console.log(`[roteiro] ✓ ${jobId}: "${final.title}" · ${res.cenas} cenas · ${res.palavras} palavras · ${capitulos.length} capítulos`);
  } catch (e) {
    console.error(e);
    writeFileSync(resFile, JSON.stringify({ id, ok: false, erro: String(e.message || e).slice(0, 500), gerado_em: new Date().toISOString() }, null, 2));
  }
}
