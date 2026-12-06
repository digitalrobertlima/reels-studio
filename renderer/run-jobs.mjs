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

const HERE = dirname(fileURLToPath(import.meta.url));
const KEEP = Number(process.env.KEEP_RENDERS || 15);
const MAX_PER_RUN = Number(process.env.MAX_JOBS_PER_RUN || 4);
const THEMES = ["guru", "caderno", "crypto-epic", "prism-dream", "brutalist-tech", "editorial-luxury", "cyber-data", "kinetic-impact", "paper-collage", "synthwave", "jornal", "suico"];
const VOICES = ["pt-BR-AntonioNeural", "pt-BR-FranciscaNeural", "pt-BR-ThalitaMultilingualNeural", "en-US-AndrewMultilingualNeural", "en-US-AvaMultilingualNeural", "en-US-BrianMultilingualNeural", "en-US-EmmaMultilingualNeural", "fr-FR-VivienneMultilingualNeural", "fr-FR-RemyMultilingualNeural", "de-DE-SeraphinaMultilingualNeural", "de-DE-FlorianMultilingualNeural", "it-IT-GiuseppeMultilingualNeural", "en-AU-WilliamMultilingualNeural"];
const LAYOUTS = ["hook-title", "big-stat", "comparison-cards", "step-list", "svg-diagram", "ilustracao", "timeline", "ranking", "citacao", "quiz", "processo"];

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
  const scenes = (Array.isArray(raw.scenes) ? raw.scenes : []).slice(0, 14).map((s) => {
    const sc = { ...s };
    sc.text = clip(s.text, s.layout === "processo" ? 900 : 600);
    sc.layout = LAYOUTS.includes(s.layout) ? s.layout : "hook-title";
    for (const k of ["title", "badge", "subtitle", "label", "kicker", "prefix", "suffix", "mode", "prop", "action", "prop2", "action2", "variant", "transition"]) if (k in sc) sc[k] = clip(sc[k], 160);
    if (Array.isArray(sc.steps)) sc.steps = sc.steps.slice(0, 6).map((x) => clip(x, 120));
    if (Array.isArray(sc.nodes)) sc.nodes = sc.nodes.slice(0, 5).map((x) => clip(x, 90));
    for (const side of ["left", "right"]) if (sc[side]) sc[side] = { label: clip(sc[side].label, 40), title: clip(sc[side].title, 160), text: clip(sc[side].text, 220) };
    if (s.sfx === "none") sc.sfx = "none";
    if (Array.isArray(s.items)) sc.items = s.items.slice(0, 5).map((x) => (typeof x === "string" ? clip(x, 120) : { t: clip(x.t ?? x.year, 20), label: clip(x.label ?? x.text, 100), value: Number(x.value) || 0 }));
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
    if (Array.isArray(s.valores)) sc.valores = s.valores.slice(0, 4).map((v) => Number(String(v).replace(",", ".")) || 0);
    if (Array.isArray(s.rotulos)) sc.rotulos = s.rotulos.slice(0, 4).map((x) => clip(x, 24));
    if (s.action_at != null) sc.action_at = Math.max(0, Math.min(1, Number(s.action_at) || 0));
    return sc;
  }).filter((s) => s.text.trim());
  if (!scenes.length) throw new Error("job sem cenas com texto");
  return {
    id,
    title: clip(raw.title || scenes[0].title || scenes[0].text, 120),
    theme: THEMES.includes(raw.theme) ? raw.theme : "brutalist-tech",
    voice: VOICES.includes(raw.voice) || (raw.avancado === true && /^gemini:[A-Z][a-z]{2,20}$/.test(raw.voice || "")) ? raw.voice : "pt-BR-AntonioNeural",
    avancado: raw.avancado === true,
    youtube: raw.youtube && typeof raw.youtube === "object" ? { titulo: clip(raw.youtube.titulo, 100), descricao: clip(raw.youtube.descricao, 5000) } : undefined,
    voice_style: clip(raw.voice_style, 300),
    rate: /^[+-]?\d{1,2}%$/.test(raw.rate || "") ? raw.rate : "+0%",
    pause_ms: Math.max(0, Math.min(1500, Number(raw.pause_ms ?? 250) || 0)),
    music: raw.music === "none" ? "none" : clip(raw.music || "auto", 80),
    sfx: ["none", "soft"].includes(raw.sfx) ? raw.sfx : "epic",
    quality: ["fast", "max"].includes(raw.quality) ? raw.quality : "normal",
    avatar: ["nino", "nina", "guru", "guru3d", "auto"].includes(raw.avatar) ? raw.avatar : "none",
    seed: Number.isFinite(Number(raw.seed)) ? Number(raw.seed) | 0 : 0,
    subtitles: raw.subtitles !== false,
    handle: clip(raw.handle, 40),
    _raster: ["gpu", "cpu", "cpu-sw"].includes(raw._raster) ? raw._raster : undefined, // só para testes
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
  await genImages(job, outDir);
  const jobPath = join(outDir, "job.json");
  writeFileSync(jobPath, JSON.stringify(job, null, 2));
  const py = process.env.PYTHON || "python3";
  const ttsArgs = [join(HERE, "tts_engine.py"), jobPath, outDir];
  if (engine) ttsArgs.push("--engine", engine);
  sh(py, ttsArgs, "narração (TTS)");
  const video = join(outDir, `${job.id}.mp4`);
  const { capture } = await import("./capture.js"); // sob demanda: --plan/--merge não precisam do Playwright
  const cap = await capture({ job: jobPath, timeline: join(outDir, "timeline.json"), audio: join(outDir, "narration.wav"), out: video, music: job.music, sfx: job.sfx });
  const thumb = join(outDir, `${job.id}.jpg`);
  sh("ffmpeg", ["-y", "-v", "error", "-ss", "1.6", "-i", video, "-frames:v", "1", "-vf", "scale=360:-2", "-q:v", "4", thumb], "miniatura");
  const tl = JSON.parse(readFileSync(join(outDir, "timeline.json"), "utf8"));
  return { video, thumb, seconds: cap.seconds, engine: tl.engine, music: cap.music };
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

function prune(index, dir) {
  const done = index.items.filter((i) => i.status === "done").sort((a, b) => (b.rendered_at || "").localeCompare(a.rendered_at || ""));
  const failed = index.items.filter((i) => i.status === "failed").sort((a, b) => (b.rendered_at || "").localeCompare(a.rendered_at || ""));
  const keep = new Set([...done.slice(0, KEEP), ...failed.slice(0, 20)]);
  for (const it of done.slice(KEEP)) {
    for (const f of [it.video, it.thumb]) if (f) rmSync(join(dir, basename(f)), { force: true });
    log(`removido (limite ${KEEP}): ${it.id}`);
  }
  // remove arquivos órfãos
  const valid = new Set([...keep].flatMap((i) => [i.video, i.thumb].filter(Boolean).map((f) => basename(f))));
  for (const f of readdirSync(dir)) if (/\.(mp4|jpg)$/.test(f) && !valid.has(f)) rmSync(join(dir, f), { force: true });
  index.items = [...keep].sort((a, b) => (b.rendered_at || "").localeCompare(a.rendered_at || ""));
}

function pendingJobs(jobsDir, rendersDir) {
  const index = readIndex(rendersDir);
  const known = new Set(index.items.map((i) => i.id));
  return readdirSync(jobsDir).filter((f) => /^job_[A-Za-z0-9_-]{1,60}\.json$/.test(f)).sort()
    .map((f) => ({ file: join(jobsDir, f), id: f.replace(/\.json$/, "") })).filter((j) => !known.has(j.id));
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
    entry = {
      id: job.id, status: "done", title: job.title, theme: job.theme,
      duration_s: Math.round(r.seconds * 10) / 10, engine: r.engine, music: r.music,
      size_bytes: statSync(r.video).size, video: basename(r.video), thumb: basename(r.thumb),
      youtube: job.youtube, created_at: job.created_at, rendered_at: new Date().toISOString(), render_seconds: Math.round((Date.now() - started) / 1000),
    };
    await telegram(job, r.video);
  } catch (e) {
    console.error(e);
    entry = { id: p.id, status: "failed", title: job?.title || p.id, error: String(e.message || e).slice(0, 400), rendered_at: new Date().toISOString() };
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
      for (const f of [e.video, e.thumb]) copyFileSync(join(dir, f), join(rendersDir, f));
      summary.push(`| ${e.id} | ✅ | ${e.duration_s}s | ${e.engine} · ${e.render_seconds}s de render |`);
    } else summary.push(`| ${e.id} | ❌ | — | ${String(e.error).slice(0, 80).replace(/\|/g, "/")} |`);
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
function planMode(a) {
  const max = Number(a.max || process.env.MAX_PARALLEL || 20);
  const ids = pendingJobs(resolve(a.jobs || "jobs"), resolve(a.renders)).slice(0, max).map((p) => p.id);
  log(`${ids.length} job(s) para renderizar em paralelo:`, ids.join(", "));
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `matrix=${JSON.stringify(ids)}\ncount=${ids.length}\n`);
  else console.log(JSON.stringify(ids));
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
    : a.job ? () => singleMode(a) : a.renders ? () => queueMode(a) : () => Promise.reject(new Error("use --job, --renders, --plan, --one ou --merge"));
  run()
    .catch((e) => { console.error(e); process.exit(1); });
}
