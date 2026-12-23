#!/usr/bin/env node
/*
 * Reels Studio — orquestrador da fila.
 *
 * Modo fila (GitHub Actions):
 *   node renderer/run-jobs.mjs --jobs jobs --renders ../renders-branch
 *   → renderiza todo job em jobs/*.json que ainda não está em renders/index.json
 *     (assim, se o GitHub cancelar uma execução pendente, a próxima pega o job).
 *
 * Modo avulso (teste local):
 *   node renderer/run-jobs.mjs --job examples/demo-job.json --out out [--engine silent]
 *
 * Mantém só os últimos KEEP_RENDERS vídeos (padrão 15). Como a branch `renders`
 * é reescrita do zero a cada publicação, vídeo apagado some de verdade do repositório.
 */
import { spawnSync } from "node:child_process";
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolveLive, hasToken } from "./live-data.mjs";
import { resolveSeries } from "./series.mjs";
import { resolveLivros } from "./orderbook.mjs";
import { resolveTempo } from "./weather.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const KEEP = Number(process.env.KEEP_RENDERS || 15);
const KEEP_LONG = Number(process.env.KEEP_LONG || 40);           // vídeos longos (Releases) guardados
const MAX_RENDERS_MB = Number(process.env.MAX_RENDERS_MB || 400); // soma dos arquivos da branch renders
const MAX_PER_RUN = Number(process.env.MAX_JOBS_PER_RUN || 4);
const THEMES = ["guru", "caderno", "crypto-epic", "prism-dream", "brutalist-tech", "editorial-luxury", "cyber-data", "kinetic-impact", "paper-collage", "synthwave", "jornal", "suico"];
const VOICES = ["pt-BR-AntonioNeural", "pt-BR-FranciscaNeural", "pt-BR-ThalitaMultilingualNeural", "en-US-AndrewMultilingualNeural", "en-US-AvaMultilingualNeural", "en-US-BrianMultilingualNeural", "en-US-EmmaMultilingualNeural", "fr-FR-VivienneMultilingualNeural", "fr-FR-RemyMultilingualNeural", "de-DE-SeraphinaMultilingualNeural", "de-DE-FlorianMultilingualNeural", "it-IT-GiuseppeMultilingualNeural", "en-AU-WilliamMultilingualNeural"];
// MARCA Focinhos Amados (pet shop): tudo que é dela só vale com "marca": "focinhos-amados" (sem o campo = Guru, igual a antes)
export const PET = "focinhos-amados";
const PET_LAYOUTS = ["foto"];                       // cenas exclusivas do pet shop
const PET_FOTOS = join(HERE, "assets", "marcas", "focinhos-amados", "fotos");
const CENARIOS = ["casa", "cozinha", "estadio", "investigacao", "oficina"]; // desenhos em templates/cenarios.js
const LAYOUTS = ["mapa-tempo", "satelite", "previsao", "capitais", "aovivo", "livro", "liquidez", "hook-title", "big-stat", "comparison-cards", "step-list", "svg-diagram", "ilustracao", "cena", "timeline", "ranking", "citacao", "quiz", "processo", "grafico"];

function args() {
  const a = {}; const v = process.argv.slice(2);
  for (let i = 0; i < v.length; i++) if (v[i].startsWith("--")) a[v[i].slice(2)] = v[i + 1] && !v[i + 1].startsWith("--") ? v[++i] : "1";
  return a;
}
const log = (...m) => console.log("[jobs]", ...m);

/* Validação defensiva: o JSON vem do celular de quem tem o token, mas não confiamos cegamente. */
export function sanitizeJob(raw, fallbackId) {
  const clip = (s, n) => String(s ?? "").slice(0, n);
  const id = /^job_[A-Za-z0-9_-]{1,60}$/.test(raw.id || "") ? raw.id : fallbackId;
  if (!/^job_[A-Za-z0-9_-]{1,60}$/.test(id)) throw new Error(`id de job inválido: ${id}`);
  const pet = raw.marca === PET;
  const wide = raw.format === "16:9" && !pet; // pet shop: só vertical (o estúdio 16:9 é do Guru)
  const scenes = (Array.isArray(raw.scenes) ? raw.scenes : []).filter((s) => !(pet && s && s.layout === "cartao")).slice(0, wide ? 80 : 14).map((s) => {
    const sc = { ...s };
    sc.text = clip(s.text, s.layout === "processo" || s.layout === "aovivo" ? 900 : 600);
    sc.layout = LAYOUTS.includes(s.layout) || (pet && PET_LAYOUTS.includes(s.layout)) ? s.layout : "hook-title";
    if (pet && sc.layout === "foto") {
      // foto real: só arquivo de renderer/assets/marcas/focinhos-amados/fotos/ (nada de caminho solto ou link de fora)
      const nome = String(s.imagem || "").replace(/^.*fotos\//, "");
      if (/^[A-Za-z0-9][\w.-]{0,80}\.(jpe?g|png|webp)$/i.test(nome) && existsSync(join(PET_FOTOS, nome))) sc.foto = nome;
      else { sc.layout = "hook-title"; sc.title = sc.title || String(s.text || "").split(/(?<=[?.!])\s/)[0].slice(0, 70); }
      delete sc.imagem;
    } else delete sc.foto;
    // números no jeito brasileiro ("3.780,70") ou americano ("3,780.70") viram número de verdade (antes virava 0)
    if (s.value != null && typeof s.value === "string" && !/\{\{/.test(s.value)) { const v = ((v) => { if (typeof v === "number") return v; let s = String(v ?? "").replace(/[^\d.,-]/g, ""); if (!s) return NaN; const c = s.lastIndexOf(","), d = s.lastIndexOf("."); if (c >= 0 && d >= 0) s = c > d ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, ""); else if (c >= 0) s = /^-?\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, "") : s.replace(",", "."); else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ""); return Number(s); })(s.value); if (Number.isFinite(v)) sc.value = v; }
    for (const k of ["title", "badge", "subtitle", "label", "kicker", "prefix", "suffix", "mode", "prop", "action", "prop2", "action2", "cena", "variant", "transition"]) if (k in sc) sc[k] = clip(sc[k], 160);
    if (Array.isArray(sc.steps)) sc.steps = sc.steps.slice(0, 6).map((x) => clip(x, 120));
    if (Array.isArray(sc.nodes)) sc.nodes = sc.nodes.slice(0, 5).map((x) => clip(x, 90));
    for (const side of ["left", "right"]) if (sc[side]) sc[side] = { label: clip(sc[side].label, 40), title: clip(sc[side].title, 160), text: clip(sc[side].text, 220) };
    if (s.sfx === "none") sc.sfx = "none";
    if (Array.isArray(s.items)) sc.items = s.items.slice(0, 5).map((x) => (typeof x === "string" ? clip(x, 120) : { t: clip(x.t ?? x.year, 20), label: clip(x.label ?? x.text, 100), value: Number.isFinite(+x.value) ? +x.value : ((v) => { if (typeof v === "number") return v; let s = String(v ?? "").replace(/[^\d.,-]/g, ""); if (!s) return NaN; const c = s.lastIndexOf(","), d = s.lastIndexOf("."); if (c >= 0 && d >= 0) s = c > d ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, ""); else if (c >= 0) s = /^-?\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, "") : s.replace(",", "."); else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ""); return Number(s); })(x.value) || 0 }));
    if (Array.isArray(s.options)) sc.options = s.options.slice(0, 4).map((x) => clip(x, 80));
    if (s.answer != null) sc.answer = Math.max(0, Math.min(3, Number(s.answer) | 0));
    delete sc.__img; delete sc.__var;
    if (s.imagem && raw.avancado === true) sc.imagem = clip(s.imagem, 400);
    if (Array.isArray(s.etapas)) sc.etapas = s.etapas.slice(0, 10).filter((e) => e && typeof e === "object").map((e) => ({
      faz: clip(e.faz ?? e.acao, 24), quando: clip(e.quando ?? e.palavra, 60), texto: clip(e.texto, 40), ...(e.ate ? { ate: clip(e.ate, 60) } : {}),
      ...(e.valor != null ? { valor: Number(String(e.valor).replace(",", ".")) || 0 } : {}), ...(e.objeto ? { objeto: clip(e.objeto, 30) } : {}),
      ...(e.lado ? { lado: clip(e.lado, 10) } : {}), ...(e.nome ? { nome: clip(e.nome, 20) } : {}), ...(e.em != null ? { em: Math.max(0, Math.min(1, Number(e.em) || 0)) } : {}), ...(e.alvo != null ? { alvo: Number(e.alvo) | 0 } : {}),
    }));
    for (const k of ["base", "tendencia", "sufixo", "quando"]) if (k in sc) sc[k] = clip(sc[k], 60);
    if (Array.isArray(s.passos)) sc.passos = s.passos.slice(0, 8).map((x) => clip(x, 60)); else delete sc.passos;
    if (wide && s.capitulo) sc.capitulo = clip(s.capitulo, 60); else delete sc.capitulo;
    if (Array.isArray(s.valores)) sc.valores = s.valores.slice(0, 4).map((v) => Number(String(v).replace(",", ".")) || 0);
    if (Array.isArray(s.rotulos)) sc.rotulos = s.rotulos.slice(0, 4).map((x) => clip(x, 24));
    if (sc.layout === "grafico") {
      sc.serie = clip(s.serie, 40); sc.periodo = clip(s.periodo || "1a", 8); delete sc.dados;
      if (Array.isArray(s.marcos)) sc.marcos = s.marcos.slice(0, 4).filter((x) => x && x.data).map((x) => ({ data: clip(x.data, 10), texto: clip(x.texto, 30), ...(x.quando ? { quando: clip(x.quando, 60) } : {}) }));
      if (s.destaque) sc.destaque = clip(s.destaque, 12);
      if (s.indicador) sc.indicador = clip(s.indicador, 24);
    }
    if (sc.layout === "livro" || sc.layout === "liquidez") {
      delete sc.dados;
      sc.par = /usd|d[oó]lar/i.test(s.par || "") ? "BTC-USD" : sc.layout === "liquidez" && !s.par ? "BTC-USD" : /brl|real/i.test(s.par || "BTC-BRL") ? "BTC-BRL" : "BTC-USD";
      if (s.faixa != null) sc.faixa = Math.max(0.3, Math.min(15, Number(String(s.faixa).replace(",", ".")) || 2));
      if (sc.layout === "liquidez") { sc.modo = s.modo === "volume" ? "volume" : "livro"; sc.periodo = clip(s.periodo || "1a", 8); }
    }
    if (["processo", "svg-diagram"].includes(sc.layout) && /\b(chuvas?|temporal|temporais|tempestades?|ciclones?|granizo|frente fria|onda de calor|massa de ar|previs[aã]o do tempo|garoa|trovoadas?|vendaval)\b/i.test(`${s.title || ""} ${s.text || ""}`)) {
      const tx = `${s.title || ""} ${s.text || ""}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
      const reg = /\bsul\b|rio grande do sul|santa catarina|parana|porto alegre/.test(tx) ? "sul" : /sudeste|sao paulo|rio de janeiro|minas gerais/.test(tx) ? "sudeste" : /nordeste/.test(tx) ? "nordeste" : /\bnorte\b|amazon/.test(tx) ? "norte" : "brasil";
      sc.layout = /tempestade|temporal|ciclone|granizo|trovoada|vendaval/.test(tx) ? "satelite" : "mapa-tempo";
      s = { ...s, regiao: s.regiao || reg, modo: "tempestade" };
      delete sc.etapas; delete sc.base;
    }
    if (["mapa-tempo", "satelite", "previsao", "capitais"].includes(sc.layout)) {
      // jornal do tempo: os números vêm na hora de gerar (Open-Meteo / satélite da NASA)
      if (s.regiao) sc.regiao = clip(s.regiao, 20);
      if (s.estados) sc.estados = (Array.isArray(s.estados) ? s.estados : String(s.estados).split(/[,\s]+/)).slice(0, 27).map((x) => clip(x, 2).toUpperCase());
      if (s.mostrar) sc.mostrar = clip(s.mostrar, 12);
      if (s.dia) sc.dia = clip(s.dia, 10);
      if (s.modo) sc.modo = clip(s.modo, 12);
      if (s.cidade) sc.cidade = clip(s.cidade, 40);
      if (s.inicio != null) sc.inicio = Math.max(0, Math.min(2, +s.inicio || 0));
      if (Array.isArray(s.cidades)) sc.cidades = s.cidades.slice(0, 10).map((x) => clip(x, 30));
      if (!s.alerta && s.alerta_estados) s.alerta = { estados: s.alerta_estados, texto: s.alerta_texto || "Alerta" };
      if (s.alerta && typeof s.alerta === "object") sc.alerta = { estados: (Array.isArray(s.alerta.estados) ? s.alerta.estados : String(s.alerta.estados || "").split(/[,\s]+/)).slice(0, 27).map((x) => clip(x, 2).toUpperCase()), texto: clip(s.alerta.texto, 40) };
    }
    if (sc.layout === "aovivo") {
      // livro gravado ao vivo no app: só números, com tamanho limitado
      const d = s.dados && typeof s.dados === "object" ? s.dados : null;
      const num = (v) => (Number.isFinite(+v) ? +v : 0), arr = (a, n) => (Array.isArray(a) ? a.slice(0, n).map(num) : []);
      if (!d || !Array.isArray(d.q) || d.q.length < 2 || !(num(d.passo) > 0) || !(num(d.unidade) > 0)) { sc.layout = "hook-title"; sc.title = sc.title || "Livro de ordens"; delete sc.dados; }
      else sc.dados = {
        par: clip(d.par, 12), moeda: d.moeda === "BRL" ? "BRL" : "USD", prefixo: d.moeda === "BRL" ? "R$ " : "US$ ", fonte: clip(d.fonte, 20), t0: num(d.t0), passo: num(d.passo), unidade: num(d.unidade),
        q: d.q.slice(0, 400).filter(Array.isArray).map((x) => [num(x[0]), num(x[1]), num(x[2]) | 0, arr(x[3], 8), arr(x[4], 8), arr(x[5], 2)]),
        n: (Array.isArray(d.n) ? d.n : []).slice(0, 8000).filter(Array.isArray).map((x) => [num(x[0]), num(x[1]), num(x[2]), num(x[3]) > 0 ? 1 : -1]),
        m30: (Array.isArray(d.m30) ? d.m30 : []).slice(-40).filter(Array.isArray).map((x) => [num(x[0]), num(x[1]), num(x[2])]),
      };
    } else delete sc.dados;
    if (s.action_at != null) sc.action_at = Math.max(0, Math.min(1, Number(s.action_at) || 0));
    return sc;
  }).filter((s) => s.text.trim() && s.layout !== "intro");
  if (!scenes.length) throw new Error("job sem cenas com texto");
  // INTRO ÉPICA do canal: vídeo longo liga por padrão e entra DEPOIS do gancho (cold open → marca → conteúdo);
  // Short só com "intro": true (os 2 primeiros segundos decidem se a pessoa fica) e em versão curta, depois do gancho também
  const querIntro = !pet && (raw.intro === true || (raw.intro !== false && wide)); // a vinheta é do Guru
  // pet shop: cartão final (logo, mascote acenando, oferta, WhatsApp, site, endereço) com a fala de chamada
  if (pet) scenes.push({ layout: "cartao", text: clip(raw.cartao_fala, 140) || "Gostou da dica? Chama a gente no WhatsApp. O número tá aqui na tela!" });
  if (querIntro && scenes.length >= 2) scenes.splice(1, 0, { layout: "intro", text: "", hold_ms: wide ? 4200 : 1900 });
  return {
    id,
    title: clip(raw.title || scenes[0].title || scenes[0].text, 120),
    ...(pet ? { marca: PET, oferta: clip(raw.oferta, 48) || undefined, tom: raw.tom === "escuro" ? "escuro" : undefined } : {}),
    theme: pet ? "focinhos" : THEMES.includes(raw.theme) ? raw.theme : "brutalist-tech",
    // pet: cada personagem tem a sua voz padrão (Focinho = Antonio, Lessie = Ava)
    voice: pet && !VOICES.includes(raw.voice) ? (raw.avatar === "lessie" ? "en-US-AvaMultilingualNeural" : "pt-BR-AntonioNeural") : VOICES.includes(raw.voice) || (raw.avancado === true && /^gemini:[A-Z][a-z]{2,20}$/.test(raw.voice || "")) ? raw.voice : "pt-BR-AntonioNeural",
    avancado: raw.avancado === true,
    format: wide ? "16:9" : "9:16",
    intro: querIntro,
    intro_frase: clip(raw.intro_frase, 60) || undefined,
    // atemporal: vídeo sem data (série/aula/calendário) — some "Edição de <data>" da vinheta e o selo "dados de" das cenas ao vivo
    atemporal: raw.atemporal === true || raw.atemporal === "true" ? true : undefined,
    selo: clip(raw.selo, 40) || undefined,
    thumb_text: clip(raw.thumb_text || raw.miniatura, 60) || undefined,
    // miniatura 2.0: assunto (cena ou cenas por variante a/b/c), quadro da história (q/qs), número, rótulo e cor
    thumb: raw.thumb && typeof raw.thumb === "object" ? {
      cena: raw.thumb.cena ? clip(raw.thumb.cena, 30) : undefined,
      cenas: Array.isArray(raw.thumb.cenas) ? raw.thumb.cenas.slice(0, 3).map((x) => clip(x, 30)) : undefined,
      q: Number.isFinite(+raw.thumb.q) ? Math.max(0, Math.min(1, +raw.thumb.q)) : undefined,
      qs: Array.isArray(raw.thumb.qs) ? raw.thumb.qs.slice(0, 3).map((x) => Math.max(0, Math.min(1, +x || 0.9))) : undefined,
      numero: raw.thumb.numero ? clip(raw.thumb.numero, 14) : undefined,
      rotulo: raw.thumb.rotulo ? clip(raw.thumb.rotulo, 40) : undefined,
      cor: ["roxo", "azul", "vermelho", "verde", "teal", "laranja"].includes(raw.thumb.cor) ? raw.thumb.cor : undefined,
      prop: raw.thumb.prop ? clip(raw.thumb.prop, 40) : undefined, // objeto da biblioteca (quando não há cena animada)
      estilo: ["topo", "base", "close", "numero", "objeto"].includes(raw.thumb.estilo) ? raw.thumb.estilo : undefined, // composição da capa do Short
    } : undefined,
    cenario: wide && !pet && CENARIOS.includes(raw.cenario) ? raw.cenario : undefined, // parede atrás do Guru no vídeo longo
    palco: !wide && !pet && ["direita", "caminha"].includes(raw.palco) ? raw.palco : undefined, // lado do Guru 3D no Short
    relacionado: /^job_[\w-]{1,60}$/.test(raw.relacionado || "") ? raw.relacionado : undefined,
    youtube: raw.youtube && typeof raw.youtube === "object" ? { titulo: clip(raw.youtube.titulo, 100), descricao: clip(raw.youtube.descricao, 5000) } : undefined,
    voice_style: clip(raw.voice_style, 300),
    rate: /^[+-]?\d{1,2}%$/.test(raw.rate || "") ? raw.rate : "+0%",
    pause_ms: Math.max(0, Math.min(1500, Number(raw.pause_ms ?? 250) || 0)),
    music: raw.music === "none" ? "none" : clip(raw.music || "auto", 80),
    sfx: ["none", "soft"].includes(raw.sfx) ? raw.sfx : pet ? "soft" : "epic",
    quality: ["fast", "max"].includes(raw.quality) ? raw.quality : "normal",
    avatar: pet ? (["none", "lessie"].includes(raw.avatar) ? raw.avatar : "focinho") : ["nino", "nina", "guru", "guru3d", "auto", "social", "jovem", "jornalista"].includes(raw.avatar) || /^[a-z0-9-]{2,24}$/.test(String(raw.avatar || "")) ? raw.avatar : "none",
    seed: Number.isFinite(Number(raw.seed)) ? Number(raw.seed) | 0 : 0,
    subtitles: raw.subtitles !== false,
    handle: clip(raw.handle, 40) || (pet ? "@petshopfocinhos" : ""),
    _raster: ["gpu", "cpu", "cpu-sw"].includes(raw._raster) ? raw._raster : undefined, // só para testes
    versao: versaoDe(raw),
    created_at: raw.created_at || new Date().toISOString(),
    scenes,
  };
}

function sh(cmd, argv, label) {
  const r = spawnSync(cmd, argv, { stdio: "inherit" });
  if (r.status !== 0) throw new Error(`${label} falhou (código ${r.status})`);
}

/* Ilustração do gancho por IA (opcional). Cloudflare Workers AI (FLUX, cota grátis diária) ou Gemini (precisa de faturamento).
   Sem chave ou com erro: segue com as ilustrações do próprio app — o vídeo nunca trava por causa disso. */
const IMG_STYLE = "Hand-drawn ink and soft watercolor illustration, warm muted palette (cream, terracotta, ochre, sage green), editorial explainer style like a premium educational video, cream paper background, clean composition, one clear subject, generous empty space around it, absolutely no text, no letters, no numbers, no words, no watermark, no logo.";
async function cfImage(prompt, file, seed) {
  const acc = process.env.CF_ACCOUNT_ID, tok = process.env.CF_API_TOKEN;
  if (!acc || !tok) return false;
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${acc}/ai/run/@cf/black-forest-labs/flux-1-schnell`, {
    method: "POST", headers: { Authorization: `Bearer ${tok}`, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, steps: 8, seed }), signal: AbortSignal.timeout(90_000),
  });
  const j = await r.json().catch(() => ({}));
  const b64 = j?.result?.image;
  if (!r.ok || !b64) { log(`imagem (Cloudflare) falhou: HTTP ${r.status} ${JSON.stringify(j?.errors || "").slice(0, 200)}`); return false; }
  writeFileSync(file, Buffer.from(b64, "base64"));
  return true;
}
async function geminiImage(prompt, file) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return false;
  for (const model of ["gemini-2.5-flash-image"]) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST", headers: { "x-goog-api-key": key, "Content-Type": "application/json" }, signal: AbortSignal.timeout(90_000),
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "1:1" } } }),
    });
    const j = await r.json().catch(() => ({}));
    const part = (j?.candidates?.[0]?.content?.parts || []).find((p) => p.inlineData);
    if (r.ok && part) { writeFileSync(file, Buffer.from(part.inlineData.data, "base64")); return true; }
    log(`imagem (Gemini) indisponível: HTTP ${r.status} ${(j?.error?.message || "").slice(0, 160)}`);
  }
  return false;
}
async function genImages(job, outDir) {
  const want = job.scenes.map((sc, i) => [sc, i]).filter(([sc]) => sc.imagem && ["hook-title", "ilustracao"].includes(sc.layout)).slice(0, 3);
  if (!want.length) return 0;
  if (!(process.env.CF_ACCOUNT_ID && process.env.CF_API_TOKEN) && !process.env.GEMINI_API_KEY) { log("imagens: nenhuma chave configurada → usando as ilustrações do app"); return 0; }
  let n = 0;
  for (const [sc, i] of want) {
    const file = join(outDir, `img_${i}.png`), prompt = `${sc.imagem}. ${IMG_STYLE}`;
    try {
      const ok = (await cfImage(prompt, file, 1000 + i + (job.seed || 0))) || (await geminiImage(prompt, file));
      if (ok) { sc.__img = pathToFileURL(file).href; n++; log(`imagem da cena ${i + 1} gerada`); }
    } catch (e) { log(`imagem da cena ${i + 1}: ${e.message}`); }
  }
  return n;
}

export async function renderOne(job, outDir, engine) {
  mkdirSync(outDir, { recursive: true });
  await resolveLive(job, { log });
  await resolveSeries(job, { log }); await resolveLivros(job, { log }); await resolveTempo(job);
  await genImages(job, outDir);
  const jobPath = join(outDir, "job.json");
  writeFileSync(jobPath, JSON.stringify(job, null, 2));
  const py = process.env.PYTHON || "python3";
  const ttsArgs = [join(HERE, "tts_engine.py"), jobPath, outDir];
  if (engine) ttsArgs.push("--engine", engine);
  sh(py, ttsArgs, "narração (TTS)");
  const video = join(outDir, `${job.id}.mp4`);
  const { capture } = await import("./capture.js"); // sob demanda: --plan/--merge não precisam do Playwright
  const cap = await capture({ job: jobPath, timeline: join(outDir, "timeline.json"), audio: join(outDir, "narration.wav"), out: video, music: job.music, sfx: job.sfx, thumbV: join(outDir, `${job.id}_yt.jpg`) });
  const thumb = join(outDir, `${job.id}.jpg`);
  sh("ffmpeg", ["-y", "-v", "error", "-ss", "1.6", "-i", video, "-frames:v", "1", "-vf", "scale=360:-2", "-q:v", "4", thumb], "miniatura");
  const tl = JSON.parse(readFileSync(join(outDir, "timeline.json"), "utf8"));
  const thumbYt = join(outDir, `${job.id}_yt.jpg`);
  return { video, thumb, thumbYt: existsSync(thumbYt) ? thumbYt : null, seconds: cap.seconds, engine: tl.engine, music: cap.music };
}

async function telegram(job, file) {
  const token = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return;
  try {
    const size = statSync(file).size;
    if (size > 49 * 1024 * 1024) { log("Telegram: vídeo > 49 MB, pulando"); return; }
    const fd = new FormData();
    fd.append("chat_id", chat);
    fd.append("caption", `🎬 ${job.title}`.slice(0, 1000));
    fd.append("supports_streaming", "true");
    fd.append("width", "1080"); fd.append("height", "1920");
    fd.append("video", new Blob([readFileSync(file)], { type: "video/mp4" }), basename(file));
    const r = await fetch(`https://api.telegram.org/bot${token}/sendVideo`, { method: "POST", body: fd });
    log(`Telegram: ${r.ok ? "enviado" : "falhou " + r.status}`);
  } catch (e) { log("Telegram: erro", e.message); }
}

function readIndex(dir) {
  const f = join(dir, "index.json");
  if (!existsSync(f)) return { updated_at: null, items: [] };
  try { const j = JSON.parse(readFileSync(f, "utf8")); return { items: [], ...j }; } catch { return { updated_at: null, items: [] }; }
}

function sizeOf(it, dir) {
  return [it.video, it.thumb, it.thumb_yt, it.thumb_yt_b, it.thumb_yt_c].filter(Boolean).reduce((a, f) => { try { return a + statSync(join(dir, basename(f))).size; } catch { return a; } }, 0);
}

/** Limites da galeria. Curtos (9:16): no máximo KEEP. Longos (16:9, mp4 completo nas Releases): no máximo KEEP_LONG.
 *  Branch renders: no máximo MAX_RENDERS_MB. Se passar, apaga primeiro a PRÉVIA leve (_web.mp4) dos longos mais antigos —
 *  o vídeo continua na galeria tocando direto das Releases — e só depois os curtos mais antigos. Nunca apaga um longo por espaço
 *  da branch (antes apagava, e a limpeza das Releases levava junto o mp4 completo). */
export function prune(index, dir) {
  const byNew = (a, b) => (b.rendered_at || "").localeCompare(a.rendered_at || "");
  const done = index.items.filter((i) => i.status === "done").sort(byNew);
  const failed = index.items.filter((i) => i.status === "failed").sort(byNew);
  const drop = new Set();
  done.filter((i) => !i.url).slice(KEEP).forEach((i) => drop.add(i));
  done.filter((i) => i.url).slice(KEEP_LONG).forEach((i) => drop.add(i)); // vídeo longo: o mp4 está nas Releases
  const fileSize = (f) => { try { return statSync(join(dir, basename(f))).size; } catch { return 0; } };
  let total = 0; // tamanho só do que ainda está na branch
  for (const it of done) { if (drop.has(it)) continue; total += sizeOf(it, dir); }
  const old = [...done].reverse(); // do mais antigo ao mais novo
  for (const it of old) { // 1º: tira só a prévia dos longos
    if (total <= MAX_RENDERS_MB * 1048576) break;
    if (drop.has(it) || !it.url || !it.video) continue;
    total -= fileSize(it.video); log(`prévia removida (o vídeo segue nas Releases): ${it.id}`); delete it.video;
  }
  for (const it of old) { // 2º: curtos mais antigos
    if (total <= MAX_RENDERS_MB * 1048576) break;
    if (drop.has(it) || it.url) continue;
    total -= sizeOf(it, dir); drop.add(it);
  }
  for (const it of drop) {
    for (const f of [it.video, it.thumb, it.thumb_yt, it.thumb_yt_b, it.thumb_yt_c]) if (f) rmSync(join(dir, basename(f)), { force: true });
    log(`removido (limite de espaço/quantidade): ${it.id}`);
  }
  const keep = new Set([...done.filter((i) => !drop.has(i)), ...failed.slice(0, 20)]);
  // remove arquivos órfãos
  const valid = new Set([...keep].flatMap((i) => [i.video, i.thumb, i.thumb_yt, i.thumb_yt_b, i.thumb_yt_c].filter(Boolean).map((f) => basename(f))));
  for (const f of readdirSync(dir)) if (/\.(mp4|jpg)$/.test(f) && !valid.has(f)) rmSync(join(dir, f), { force: true });
  index.items = [...keep].sort(byNew);
  writeFileSync(join(dirname(resolve(dir)), "keep-ids.txt"), index.items.map((i) => i.id).join("\n") + "\n"); // usado pela limpeza das Releases
}

/** Versão do roteiro. Para trocar um vídeo já publicado pelo corrigido: devolva o arquivo de jobs/done para jobs/ com "versao" maior. */
const versaoDe = (x) => (Number.isInteger(x?.versao) && x.versao > 1 && x.versao < 1000 ? x.versao : undefined);
const versaoDoArquivo = (f) => { try { return versaoDe(JSON.parse(readFileSync(f, "utf8"))); } catch { return undefined; } };

function pendingJobs(jobsDir, rendersDir) {
  const index = readIndex(rendersDir);
  const known = new Map(index.items.map((i) => [i.id, versaoDe(i) || 1]));
  return readdirSync(jobsDir).filter((f) => /^job_[A-Za-z0-9_-]{1,60}\.json$/.test(f)).sort()
    .map((f) => ({ file: join(jobsDir, f), id: f.replace(/\.json$/, "") })).filter((j) => !known.has(j.id) || (versaoDoArquivo(j.file) || 1) > known.get(j.id));
}

/** Renderiza UM job e grava <out>/<id>.mp4, <id>.jpg e entry.json (sucesso ou falha — nunca lança). */
async function renderToArtifact(p, outDir, a) {
  mkdirSync(outDir, { recursive: true });
  const started = Date.now();
  let job, entry;
  try {
    job = sanitizeJob(JSON.parse(readFileSync(p.file, "utf8")), p.id);
    job.id = p.id; // o nome do arquivo manda
    log(`▶ ${job.id} — "${job.title}" (${job.scenes.length} cenas, ${job.theme})`);
    const r = await renderOne(job, join(resolve(a.work || "/tmp/reels-work"), job.id), a.engine);
    copyFileSync(r.video, join(outDir, basename(r.video)));
    copyFileSync(r.thumb, join(outDir, basename(r.thumb)));
    if (r.thumbYt) copyFileSync(r.thumbYt, join(outDir, basename(r.thumbYt)));
    entry = {
      id: job.id, status: "done", title: job.title, theme: job.theme,
      duration_s: Math.round(r.seconds * 10) / 10, engine: r.engine, music: r.music,
      size_bytes: statSync(r.video).size, video: basename(r.video), thumb: basename(r.thumb), thumb_yt: r.thumbYt ? basename(r.thumbYt) : undefined,
      youtube: job.youtube, relacionado: job.relacionado, versao: job.versao, created_at: job.created_at, rendered_at: new Date().toISOString(), render_seconds: Math.round((Date.now() - started) / 1000),
    };
    await telegram(job, r.video);
  } catch (e) {
    console.error(e);
    entry = { id: p.id, status: "failed", versao: versaoDoArquivo(p.file), title: job?.title || p.id, error: String(e.message || e).slice(0, 400), rendered_at: new Date().toISOString() };
  }
  writeFileSync(join(outDir, "entry.json"), JSON.stringify(entry, null, 2));
  return entry;
}

/** Junta entradas (de vários renders) no índice, copia arquivos, poda e grava. */
function mergeEntries(entries, rendersDir, fileDirOf) {
  mkdirSync(rendersDir, { recursive: true });
  const index = readIndex(rendersDir);
  const summary = [];
  for (const { entry: e, dir } of entries) {
    if (e.status === "done") {
      for (const f of [e.video, e.thumb, e.thumb_yt, e.thumb_yt_b, e.thumb_yt_c]) if (f && existsSync(join(dir, f))) copyFileSync(join(dir, f), join(rendersDir, f));
      summary.push(`| ${e.id} | ✅ | ${e.duration_s}s | ${e.engine} · ${e.render_seconds}s de render |`);
    } else summary.push(`| ${e.id} | ❌ | — | ${String(e.error).slice(0, 80).replace(/\|/g, "/")} |`);
    // a correção falhou: o vídeo que já estava no ar fica (só anota a versão, para a fila não repetir sozinha)
    const antes = index.items.find((i) => i.id === e.id && i.status === "done");
    if (antes && e.status !== "done") { antes.versao = e.versao; continue; }
    index.items = index.items.filter((i) => i.id !== e.id);
    index.items.unshift(e);
  }
  prune(index, rendersDir);
  index.updated_at = new Date().toISOString();
  writeFileSync(join(rendersDir, "index.json"), JSON.stringify(index, null, 2));
  if (process.env.GITHUB_STEP_SUMMARY && summary.length)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Renders\n| job | status | duração | motor/erro |\n|---|---|---|---|\n${summary.join("\n")}\n`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `rendered=${summary.length}\n`);
  return summary.length;
}

// --plan: lista os pendentes para a matriz do GitHub Actions (um job paralelo por vídeo)
// Vídeo longo (16:9): estima a duração pelas palavras e divide em pedaços de ~40 s (cada pedaço = 1 máquina)
export function chunkCount(raw) {
  const words = (raw.scenes || []).reduce((n, s) => n + String(s.text || "").split(/\s+/).filter(Boolean).length, 0);
  const secs = words / 2.6 + (raw.scenes || []).length * 0.3;
  return Math.max(1, Math.min(12, Math.ceil(secs / 40)));
}
function planMode(a) {
  const max = Number(a.max || process.env.MAX_PARALLEL || 20);
  const pend = pendingJobs(resolve(a.jobs || "jobs"), resolve(a.renders)).slice(0, max);
  const shorts = [], longs = [], chunks = [];
  for (const p of pend) {
    let raw = {}; try { raw = JSON.parse(readFileSync(p.file, "utf8")); } catch {}
    if (raw.format === "16:9") { const n = chunkCount(raw); longs.push(p.id); for (let k = 0; k < n; k++) chunks.push({ id: p.id, k, n }); }
    else shorts.push(p.id);
  }
  log(`${shorts.length} Short(s) e ${longs.length} vídeo(s) longo(s) (${chunks.length} pedaços) para renderizar em paralelo`);
  // listas vazias viram um item fictício: o GitHub recusa matriz vazia mesmo em job que não vai rodar (os jobs checam os contadores)
  const or = (arr, dummy) => JSON.stringify(arr.length ? arr : [dummy]);
  const out = `matrix=${or(shorts, "_none")}\ncount=${shorts.length}\nlong=${or(longs, "_none")}\nlong_count=${longs.length}\nchunks=${or(chunks.slice(0, 250), { id: "_none", k: 0, n: 1 })}\ntotal=${shorts.length + longs.length}\n`;
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, out);
  else console.log(out);
}

/* ---------------- vídeo longo: preparar → pedaços em paralelo → montar ---------------- */
const RELEASE_TAG = process.env.RELEASE_TAG || "videos";
function loadJob(a, id) {
  if (!/^job_[A-Za-z0-9_-]{1,60}$/.test(id)) throw new Error(`id inválido: ${id}`);
  const job = sanitizeJob(JSON.parse(readFileSync(join(resolve(a.jobs || "jobs"), `${id}.json`), "utf8")), id);
  job.id = id;
  return job;
}
// --prepare <id>: dados ao vivo, imagens e narração (uma vez só); o resultado vai para todas as máquinas dos pedaços
async function prepMode(a) {
  const id = String(a.prepare), out = resolve(a.out);
  mkdirSync(out, { recursive: true });
  try {
    const job = loadJob(a, id);
    log(`▶ preparando ${id} — "${job.title}" (${job.scenes.length} cenas, 16:9)`);
    await resolveLive(job, { log });
    await resolveSeries(job, { log }); await resolveLivros(job, { log }); await resolveTempo(job);
    await genImages(job, out);
    const jobPath = join(out, "job.json");
    writeFileSync(jobPath, JSON.stringify(job, null, 2));
    const ttsArgs = [join(HERE, "tts_engine.py"), jobPath, out];
    if (a.engine) ttsArgs.push("--engine", a.engine);
    sh(process.env.PYTHON || "python3", ttsArgs, "narração (TTS)");
    const tl = JSON.parse(readFileSync(join(out, "timeline.json"), "utf8"));
    log(`narração pronta: ${(tl.total_ms / 1000).toFixed(1)} s`);
  } catch (e) {
    console.error(e);
    writeFileSync(join(out, "error.txt"), String(e.message || e).slice(0, 400));
  }
}
// --chunk <id> --k K --n N --prep <dir>: renderiza só a imagem do pedaço K (o pedaço 0 também faz a miniatura e os metadados)
async function chunkMode(a) {
  const prep = resolve(a.prep), out = resolve(a.out), k = Number(a.k), n = Number(a.n);
  mkdirSync(out, { recursive: true });
  if (existsSync(join(prep, "error.txt"))) { log("preparo falhou; pedaço não renderizado"); return; }
  const { captureRange } = await import("./capture.js");
  await captureRange({ job: join(prep, "job.json"), timeline: join(prep, "timeline.json"), out: join(out, `seg_${String(k).padStart(2, "0")}.mp4`), k, n,
    meta: k === 0 ? join(out, "meta.json") : null, thumb: k === 0 ? join(out, "thumb_yt.jpg") : null });
}
const hms = (ms) => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? `${h}:${String(m).padStart(2, "0")}` : `${String(m).padStart(2, "0")}`) + `:${String(x).padStart(2, "0")}`; };
/** Capítulos do YouTube: 00:00 primeiro, ao menos 3, cada um com 10 s ou mais. */
export function youtubeChapters(chapters, totalMs, introTitle = "Introdução") {
  const list = [...chapters].sort((x, y) => x.t - y.t).map((c) => ({ t: c.t, title: c.title }));
  if (!list.length) return "";
  if (list[0].t > 2000) list.unshift({ t: 0, title: introTitle }); else list[0].t = 0;
  const ok = list.filter((c, i) => (list[i + 1] ? list[i + 1].t : totalMs) - c.t >= 10000);
  if (ok.length < 3) return "";
  ok[0].t = 0;
  return ok.map((c) => `${hms(c.t)} ${c.title}`).join("\n");
}
// --assemble <id> --prep <dir> --segs <dir>: junta os pedaços, mixa o áudio, escreve a descrição com capítulos
async function assembleMode(a) {
  const id = String(a.assemble), prep = resolve(a.prep), segs = resolve(a.segs), outDir = resolve(a.out);
  mkdirSync(outDir, { recursive: true });
  const started = Date.now();
  let entry, job;
  try {
    if (existsSync(join(prep, "error.txt"))) throw new Error(readFileSync(join(prep, "error.txt"), "utf8"));
    job = JSON.parse(readFileSync(join(prep, "job.json"), "utf8"));
    const files = readdirSync(segs).filter((f) => /^seg_\d+\.mp4$/.test(f)).sort();
    const n = Number(a.n || files.length);
    if (files.length !== n) throw new Error(`faltam pedaços: ${files.length}/${n} chegaram`);
    const { finalize } = await import("./capture.js");
    const video = join(outDir, `${id}.mp4`);
    const meta = join(segs, "meta.json");
    const r = await finalize({ job: join(prep, "job.json"), timeline: join(prep, "timeline.json"), audio: join(prep, "narration.wav"), segments: files.map((f) => join(segs, f)), out: video, meta, music: job.music, sfx: job.sfx, work: join(segs, "_audio") });
    const tl = JSON.parse(readFileSync(join(prep, "timeline.json"), "utf8"));
    // versão LEVE para assistir no app (960x540, servida pelo próprio site): o arquivo das Releases do GitHub vem como
    // "download" e o player do celular não toca. O arquivo completo (1080p) continua nas Releases para baixar e postar.
    const web = join(outDir, `${id}_web.mp4`);
    try { sh("ffmpeg", ["-y", "-v", "error", "-i", video, "-vf", "scale=960:-2", "-c:v", "libx264", "-preset", "veryfast", "-crf", "30", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", web], "versão leve"); }
    catch (e) { log(`versão leve: ${e.message}`); }
    // miniaturas: a do YouTube (1280x720) e a da galeria (pequena)
    const thumb = join(outDir, `${id}.jpg`), thumbYt = join(outDir, `${id}_yt.jpg`);
    const thumbYtB = join(outDir, `${id}_yt_b.jpg`), thumbYtC = join(outDir, `${id}_yt_c.jpg`);
    for (const [src, dst] of [["thumb_yt_b.jpg", thumbYtB], ["thumb_yt_c.jpg", thumbYtC]]) if (existsSync(join(segs, src))) copyFileSync(join(segs, src), dst);
    if (existsSync(join(segs, "thumb_yt.jpg"))) {
      copyFileSync(join(segs, "thumb_yt.jpg"), thumbYt);
      sh("ffmpeg", ["-y", "-v", "error", "-i", thumbYt, "-vf", "scale=480:-2", "-q:v", "4", thumb], "miniatura da galeria");
    } else sh("ffmpeg", ["-y", "-v", "error", "-ss", "3", "-i", video, "-frames:v", "1", "-vf", "scale=480:-2", "-q:v", "4", thumb], "miniatura");
    // descrição com capítulos
    const m = existsSync(meta) ? JSON.parse(readFileSync(meta, "utf8")) : {};
    const caps = youtubeChapters(m.chapters || [], tl.total_ms);
    const yt = job.youtube ? { ...job.youtube } : { titulo: job.title, descricao: "" };
    yt.descricao = String(yt.descricao || "").split("\n").filter((l) => !/^Os capítulos \(com os minutos/.test(l)).join("\n");
    if (caps) {
      const lines = String(yt.descricao || "").split("\n");
      const tagAt = lines.length && /^\s*#/.test(lines[lines.length - 1]) ? lines.length - 1 : lines.length;
      lines.splice(tagAt, 0, ...(tagAt ? [""] : []), "Capítulos:", caps, "");
      yt.descricao = lines.join("\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, 5000);
    }
    const repo = process.env.GITHUB_REPOSITORY || "";
    entry = {
      id, status: "done", title: job.title, theme: job.theme, format: "16:9",
      duration_s: Math.round(r.seconds * 10) / 10, engine: tl.engine, music: r.music,
      size_bytes: statSync(video).size, video_file: basename(video), video: existsSync(web) ? basename(web) : undefined, thumb: basename(thumb), thumb_yt: existsSync(thumbYt) ? basename(thumbYt) : undefined,
      thumb_yt_b: existsSync(thumbYtB) ? basename(thumbYtB) : undefined, thumb_yt_c: existsSync(thumbYtC) ? basename(thumbYtC) : undefined,
      url: repo ? `https://github.com/${repo}/releases/download/${RELEASE_TAG}/${basename(video)}` : undefined,
      youtube: yt, chapters: caps || undefined, versao: job.versao,
      created_at: job.created_at, rendered_at: new Date().toISOString(), render_seconds: Math.round((Date.now() - started) / 1000),
    };
  } catch (e) {
    console.error(e);
    entry = { id, status: "failed", versao: versaoDoArquivo(join(resolve(a.jobs || "jobs"), `${id}.json`)), title: job?.title || id, format: "16:9", error: String(e.message || e).slice(0, 400), rendered_at: new Date().toISOString() };
  }
  writeFileSync(join(outDir, "entry.json"), JSON.stringify(entry, null, 2));
  log(entry.status === "done" ? `✓ ${id} montado (${entry.duration_s}s)` : `✗ ${id}: ${entry.error}`);
}

// --one <id>: renderiza um job da fila para uma pasta-artefato
async function oneMode(a) {
  const id = String(a.one);
  if (!/^job_[A-Za-z0-9_-]{1,60}$/.test(id)) throw new Error(`id inválido: ${id}`);
  const e = await renderToArtifact({ id, file: join(resolve(a.jobs || "jobs"), `${id}.json`) }, resolve(a.out), a);
  log(e.status === "done" ? `✓ ${id} pronto` : `✗ ${id} falhou: ${e.error}`);
}

// --merge <pasta>: junta os artefatos de todos os renders paralelos na branch renders
function mergeMode(a) {
  const root = resolve(a.merge);
  const entries = [];
  for (const d of existsSync(root) ? readdirSync(root) : []) {
    const f = join(root, d, "entry.json");
    if (existsSync(f)) entries.push({ entry: JSON.parse(readFileSync(f, "utf8")), dir: join(root, d) });
  }
  log(`juntando ${entries.length} render(s)`);
  mergeEntries(entries, resolve(a.renders));
}

// modo sequencial (local): renderiza todos os pendentes, um por vez
async function queueMode(a) {
  const rendersDir = resolve(a.renders);
  const pending = pendingJobs(resolve(a.jobs || join(HERE, "..", "jobs")), rendersDir);
  log(`${pending.length} job(s) pendente(s)`, pending.map((p) => p.id).join(", "));
  const tmp = resolve(a.work || "/tmp/reels-work", "_artifacts");
  const entries = [];
  for (const p of pending.slice(0, MAX_PER_RUN)) {
    const dir = join(tmp, p.id);
    entries.push({ entry: await renderToArtifact(p, dir, a), dir });
  }
  mergeEntries(entries, rendersDir);
}

async function singleMode(a) {
  const raw = JSON.parse(readFileSync(a.job, "utf8"));
  const job = sanitizeJob(raw, raw.id || `job_${Date.now()}`);
  const out = resolve(a.out || "out");
  const r = await renderOne(job, out, a.engine);
  log(`pronto: ${r.video} (${r.seconds.toFixed(1)}s, motor ${r.engine})`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = args();
  const run = a.plan ? async () => planMode(a) : a.one ? () => oneMode(a) : a.merge ? async () => mergeMode(a)
    : a.prepare ? () => prepMode(a) : a.chunk ? () => chunkMode(a) : a.assemble ? () => assembleMode(a)
    : a.job ? () => singleMode(a) : a.renders ? () => queueMode(a) : () => Promise.reject(new Error("use --job, --renders, --plan, --one ou --merge"));
  run()
    .catch((e) => { console.error(e); process.exit(1); });
}
