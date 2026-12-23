#!/usr/bin/env node
/*
 * Reels Studio — captura quadro a quadro determinística + mixagem final.
 *
 *   node renderer/capture.js --job job.json --timeline out/timeline.json \
 *        --audio out/narration.wav --out out/video.mp4 [--music auto|none|arquivo.mp3]
 *        [--fps 30] [--format jpeg|png] [--preview 0]
 *
 * Para cada quadro i (t = i * 1000 / fps):
 *   1. pausa e posiciona TODAS as animações CSS/WAAPI em t (document.getAnimations)
 *   2. chama window.__seekTo(t) — variáveis CSS, contadores, traçados SVG, legendas
 *   3. tira o screenshot via CDP e manda os bytes direto pro stdin do FFmpeg (sem PNGs em disco)
 * O FFmpeg codifica H.264 e, no mesmo passe, mixa narração + trilha com auto-ducking
 * (sidechaincompress: a música abaixa sozinha enquanto há voz e volta nas pausas).
 */
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { buildLibrary, mixSfx, planSfx, sfxLevel } from "./sfx.mjs";
import { synthMusic } from "./music-synth.mjs";
import { composeScore } from "./score.mjs";
import { compoePet } from "./marcas/focinhos/trilha-pet.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));

function args() {
  const a = {}; const v = process.argv.slice(2);
  for (let i = 0; i < v.length; i++) if (v[i].startsWith("--")) a[v[i].slice(2)] = v[i + 1] && !v[i + 1].startsWith("--") ? v[++i] : "1";
  return a;
}

const THEME_MOOD = { "brutalist-tech": "tech", "editorial-luxury": "luxury", "cyber-data": "data", "kinetic-impact": "impact", "guru": "guru", "crypto-epic": "crypto", "prism-dream": "dream", "paper-collage": "dream", "synthwave": "data", "jornal": "tech", "suico": "tech", "caderno": "luxury" };

export function pickMusic(choice, theme, seed = "") {
  if (!choice || choice === "none") return null;
  const dir = join(HERE, "assets", "music");
  const mood0 = THEME_MOOD[theme] || "crypto";
  // sem nenhuma trilha do clima do tema? compõe uma original (sem direitos autorais, sem rede)
  if (choice === "auto" && (!existsSync(dir) || !readdirSync(dir).some((f) => f.startsWith(mood0 + "-")))) {
    try { synthMusic(mood0, join(dir, `${mood0}-synth.wav`)); } catch (e) { console.warn("[music] trilha sintetizada falhou:", e.message); }
  }
  if (!existsSync(dir)) return null;
  const files = readdirSync(dir).filter((f) => /\.(mp3|m4a|aac|wav|ogg|opus|flac)$/i.test(f)).sort();
  if (!files.length) return null;
  if (choice !== "auto") {
    const wanted = basename(String(choice)); // impede ../
    if (files.includes(wanted)) return join(dir, wanted);
  }
  // auto: prefere trilhas do "clima" do tema; escolha estável pelo id do job
  const mood = THEME_MOOD[theme];
  const pool = (mood && files.filter((f) => f.startsWith(mood + "-"))) || [];
  const list = pool.length ? pool : files;
  let h = 0;
  for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return join(dir, list[h % list.length]);
}

export function audioGraph(totalS, hasMusic, sfxIdx, musVol = 0.32) {
  // voz de estúdio: corta ronco (<80 Hz), limpa "lama" (300 Hz), dá presença (3 kHz) e brilho, compressão leve, loudness do YouTube (-14 LUFS)
  const voice = "[1:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,highpass=f=80,equalizer=f=300:t=q:w=1.2:g=-2,equalizer=f=3200:t=q:w=1:g=2.5,equalizer=f=9000:t=q:w=1.5:g=1.5,acompressor=threshold=0.1:ratio=3:attack=6:release=140:makeup=1.4,loudnorm=I=-14:TP=-1.5:LRA=8,aresample=48000";
  const sfx = sfxIdx != null ? `[${sfxIdx}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo[sfx]` : null;
  if (!hasMusic) return sfx ? `${voice}[v];${sfx};[v][sfx]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[aout]` : `${voice}[aout]`;
  const fadeOut = Math.max(0, totalS - 1.6).toFixed(3);
  return [
    `${voice},asplit=2[voice][key]`,
    `[2:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=0:${totalS.toFixed(3)},asetpts=N/SR/TB,` +
      `volume=${musVol},afade=t=in:st=0:d=0.3,afade=t=out:st=${fadeOut}:d=1.6[bgm]`,
    // auto-ducking real: a voz é a "chave" que comprime a música (desce ~10 dB na fala e volta "respirando" nas pausas)
    `[bgm][key]sidechaincompress=threshold=0.02:ratio=6:attack=15:release=650:makeup=1[ducked]`,
    sfx
      ? `${sfx};[voice][ducked][sfx]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.95[aout]`
      : `[voice][ducked]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[aout]`,
  ].join(";");
}

const QUALITY = { fast: { dsf: 0.5, jpeg: 85, preset: "veryfast", crf: 22 }, normal: { dsf: 1, jpeg: 95, preset: "medium", crf: 20 }, max: { dsf: 1, jpeg: 97, preset: "slow", crf: 17 } };
export const dims = (job) => (job.format === "16:9" ? { W: 1920, H: 1080 } : { W: 1080, H: 1920 });
export function frameInfo(job, timeline, opt = {}) {
  const fps = Number(opt.fps || (job.quality === "fast" ? 24 : timeline.fps || 30));
  const totalFrames = Math.ceil((timeline.total_ms / 1000) * fps);
  return { fps, totalFrames, totalS: totalFrames / fps };
}
function has3d(job) {
  if (job.format === "16:9") return job.quality !== "fast" && ["auto", "guru", "guru3d", undefined, ""].includes(job.avatar);
  return job.quality === "max" && (job.avatar === "guru3d" || (job.avatar === "auto" && job.theme === "guru"));
}

// Modo de rasterização. "gpu" era o antigo: com SwiftShader, o Chromium às vezes reaproveitava ladrilhos (tiles) de
// textura velhos entre um screenshot e outro → pedaços de um elemento (o Guru) apareciam em outro lugar.
// "cpu": rasteriza no processador, sem raster parcial/assíncrono e roda todo o pipeline antes de desenhar.
const BASE_FLAGS = ["--font-render-hinting=none", "--disable-lcd-text", "--force-color-profile=srgb", "--hide-scrollbars", "--disable-gpu-vsync", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--allow-file-access-from-files"];
const CPU = ["--disable-gpu-rasterization", "--disable-partial-raster", "--disable-checker-imaging", "--run-all-compositor-stages-before-draw", "--disable-threaded-animation", "--disable-zero-copy"];
const FLAG_SETS = { gpu: [], cpu: CPU, "cpu-sw": [...CPU, "--disable-gpu-compositing"] };

/** Abre o navegador com o job carregado. */
async function openPage(job, timeline, dsf) {
  // padrão: tudo no processador (sem ladrilhos de GPU para reaproveitar errado). Com Guru 3D (WebGL), mantém a composição na GPU.
  const raster = String(job._raster || process.env.RS_RASTER || (has3d(job) ? "cpu" : "cpu-sw"));
  const mode = FLAG_SETS[raster] ? raster : "cpu-sw";
  console.log(`[capture] rasterização: ${mode}`);
  const { W, H } = dims(job);
  const browser = await chromium.launch({ args: [...BASE_FLAGS, ...FLAG_SETS[mode]] });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dsf });
  page.on("pageerror", (e) => console.error("[página]", e.message));
  await page.goto(pathToFileURL(join(HERE, "templates", "master.html")).href, { waitUntil: "load" });
  await page.evaluate(async ([j, t]) => { await window.__load(j, t); }, [job, timeline]);
  const missing = await page.evaluate(() => [...document.fonts].filter((f) => f.status === "error").map((f) => f.family + " " + f.weight));
  if (missing.length) console.warn("[capture] fontes não carregadas (usando fallback):", [...new Set(missing)].join(", "));
  const cdp = await page.context().newCDPSession(page);
  return { browser, page, cdp };
}

/** Desenha os quadros [f0, f1) e manda para o stdin do FFmpeg. */
async function pumpFrames({ page, cdp, ff, fps, f0, f1, format, jpeg }) {
  const t0 = Date.now(), n = f1 - f0;
  for (let i = f0; i < f1; i++) {
    const t = (i * 1000) / fps;
    await page.evaluate((ms) => {
      for (const a of document.getAnimations()) { a.pause(); a.currentTime = ms; }
      window.__seekTo(ms);
    }, t);
    const shot = await cdp.send("Page.captureScreenshot", { format, quality: format === "jpeg" ? jpeg : undefined, optimizeForSpeed: true, captureBeyondViewport: false });
    if (!ff.stdin.write(Buffer.from(shot.data, "base64"))) await once(ff.stdin, "drain");
    const k = i - f0 + 1;
    if (k % (fps * 2) === 1 || i === f1 - 1) {
      const el = (Date.now() - t0) / 1000, rate = k / Math.max(el, 0.001);
      console.log(`[capture] quadro ${k}/${n} · ${rate.toFixed(1)} q/s · faltam ~${Math.round((n - k) / rate)}s`);
    }
  }
}

function encArgs(job, Q, opt, fps) {
  const { W, H } = dims(job);
  return [
    ...(Q.dsf < 1 ? ["-vf", `scale=${W}:${H}:flags=lanczos`] : []),
    "-c:v", "libx264", "-preset", opt.preset || Q.preset, "-crf", String(opt.crf || Q.crf), "-pix_fmt", "yuv420p",
    "-r", String(fps), "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
  ];
}

function spawnFF(args) {
  const ff = spawn("ffmpeg", args, { stdio: ["pipe", "inherit", "inherit"] });
  const done = new Promise((res, rej) => ff.on("close", (c) => (c === 0 ? res() : rej(new Error(`ffmpeg saiu com código ${c}`)))));
  ff.stdin.on("error", () => {});
  return { ff, done };
}

/** Prepara trilha + efeitos sonoros; devolve as entradas extras do FFmpeg e o grafo de áudio. */
function audioInputs(job, timeline, opt, totalS, outDir0, base) {
  const outDir = opt.work || outDir0; // arquivos temporários de áudio fora da pasta do artefato
  // "auto"/"cinema": trilha de cinema composta para ESTE vídeo, seguindo a história (gancho, capítulos, revelações, final)
  const escolha = opt.music ?? job.music ?? "auto";
  let music = null;
  const pet = job.marca === "focinhos-amados"; // pet shop: trilha alegre própria (nunca a épica do Guru)
  if (pet && escolha !== "none") {
    try { const r = compoePet({ job, timeline, out: join(outDir, "trilha_pet.wav") }); music = r.out; console.log(`[trilha] pet shop · ${r.bpm} bpm`); }
    catch (e) { console.warn("[trilha] trilha do pet falhou, vídeo sai sem música:", e.message); }
  }
  else if (escolha === "auto" || escolha === "cinema") {
    try { const t0 = Date.now(); const r = composeScore({ job, timeline, meta: opt.meta || null, out: join(outDir, "trilha_cinema.wav") }); music = r.out; console.log(`[trilha] composta em ${((Date.now() - t0) / 1000).toFixed(1)}s · ${r.bpm} bpm · ${r.eventos} momentos da história`); }
    catch (e) { console.warn("[trilha] composição falhou, usando a biblioteca:", e.message); }
  }
  if (!music && !pet) music = pickMusic(escolha === "cinema" ? "auto" : escolha, job.theme, job.id);
  const extra = [];
  if (music) extra.push("-stream_loop", "-1", "-i", music);
  let sfxPath = null, sfxCount = 0;
  const level0 = sfxLevel(opt.sfx ?? job.sfx ?? "epic");
  const level = pet && level0 !== "none" ? "pet" : level0; // pet: sons fofos (pop, sininho), sem estrondo
  if (level !== "none") {
    const lib = buildLibrary(join(outDir, "sfx"));
    const events = planSfx(job, timeline, level, opt.meta || null, { trilha: /trilha_cinema/.test(music || "") });
    sfxCount = events.length;
    sfxPath = mixSfx(events, lib, totalS, join(outDir, "sfx_bus.wav"));
    if (sfxPath) extra.push("-i", sfxPath);
  }
  const sfxIdx = sfxPath ? base + (music ? 1 : 0) : null;
  console.log(`[capture] música: ${music ? basename(music) : "nenhuma"} · efeitos sonoros: ${level}${sfxPath ? ` (${sfxCount} eventos)` : ""}`);
  return { extra, graph: audioGraph(totalS, !!music, sfxIdx, /trilha_cinema/.test(music || "") ? 0.85 : 0.32), music };
}

/** Shorts (e qualquer vídeo de uma máquina só): quadros + narração + trilha + efeitos num passe. */
export async function capture(opt) {
  const job = JSON.parse(readFileSync(opt.job, "utf8"));
  const timeline = JSON.parse(readFileSync(opt.timeline, "utf8"));
  const Q = QUALITY[job.quality] || QUALITY.normal;
  const { fps, totalFrames, totalS } = frameInfo(job, timeline, opt);
  const format = opt.format === "png" ? "png" : "jpeg";
  const out = resolve(opt.out);
  console.log(`[capture] ${job.id || "job"} · ${totalFrames} quadros @ ${fps}fps (${totalS.toFixed(2)}s) · tema ${job.theme} · ${job.format || "9:16"} · qualidade ${job.quality || "normal"}`);
  const A = audioInputs(job, timeline, opt, totalS, dirname(out), 2);
  const { ff, done } = spawnFF([
    "-y", "-v", "error", "-stats_period", "5",
    "-f", "image2pipe", "-framerate", String(fps), "-c:v", format === "png" ? "png" : "mjpeg", "-i", "-",
    "-i", resolve(opt.audio), ...A.extra,
    "-filter_complex", A.graph, "-map", "0:v", "-map", "[aout]",
    ...encArgs(job, Q, opt, fps),
    "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", totalS.toFixed(3), "-movflags", "+faststart", out,
  ]);
  const { browser, page, cdp } = await openPage(job, timeline, Q.dsf);
  try {
    await pumpFrames({ page, cdp, ff, fps, f0: 0, f1: totalFrames, format, jpeg: Q.jpeg });
    if (opt.thumbV) { try { await thumbnailV({ page, job, out: opt.thumbV }); } catch (e) { console.log("[capa] não foi possível: " + e.message); } }
  } finally { ff.stdin.end(); await browser.close(); }
  await done;
  console.log(`[capture] ok → ${out}`);
  return { frames: totalFrames, seconds: totalS, music: A.music ? basename(A.music) : null };
}

/** Vídeo longo: um PEDAÇO [k/n] só de imagem (cada pedaço roda numa máquina diferente). k=0 também grava meta.json. */
export async function captureRange(opt) {
  const job = JSON.parse(readFileSync(opt.job, "utf8"));
  const timeline = JSON.parse(readFileSync(opt.timeline, "utf8"));
  const Q = QUALITY[job.quality] || QUALITY.normal;
  const { fps, totalFrames } = frameInfo(job, timeline, opt);
  const k = Number(opt.k || 0), n = Math.max(1, Number(opt.n || 1));
  const f0 = Math.floor((k * totalFrames) / n), f1 = Math.floor(((k + 1) * totalFrames) / n);
  const out = resolve(opt.out);
  console.log(`[capture] pedaço ${k + 1}/${n}: quadros ${f0}–${f1 - 1} de ${totalFrames} @ ${fps}fps`);
  const { ff, done } = spawnFF([
    "-y", "-v", "error", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "mjpeg", "-i", "-",
    ...encArgs(job, Q, opt, fps), "-an", out,
  ]);
  const { browser, page, cdp } = await openPage(job, timeline, Q.dsf);
  try {
    if (opt.meta) writeFileSync(opt.meta, JSON.stringify(await page.evaluate(() => (window.__meta ? window.__meta() : {})), null, 1));
    await pumpFrames({ page, cdp, ff, fps, f0, f1, format: "jpeg", jpeg: Q.jpeg });
    if (opt.thumb) await thumbnail({ page, job, out: opt.thumb });
  } finally { ff.stdin.end(); await browser.close(); }
  await done;
  return { frames: f1 - f0 };
}

/** Junta os pedaços (sem recodificar a imagem) e mixa narração + trilha + efeitos. */
export async function finalize(opt) {
  const job = JSON.parse(readFileSync(opt.job, "utf8"));
  const timeline = JSON.parse(readFileSync(opt.timeline, "utf8"));
  const { totalS } = frameInfo(job, timeline, opt);
  const out = resolve(opt.out);
  mkdirSync(opt.work || dirname(out), { recursive: true });
  const list = join(opt.work || dirname(out), "segments.txt");
  writeFileSync(list, opt.segments.map((f) => `file '${resolve(f).replace(/'/g, "'\\''")}'`).join("\n") + "\n");
  const meta = opt.meta && existsSync(opt.meta) ? JSON.parse(readFileSync(opt.meta, "utf8")) : null;
  const A = audioInputs(job, timeline, { ...opt, meta }, totalS, dirname(out), 2);
  const { ff, done } = spawnFF([
    "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", list, "-i", resolve(opt.audio), ...A.extra,
    "-filter_complex", A.graph, "-map", "0:v", "-map", "[aout]",
    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", totalS.toFixed(3), "-movflags", "+faststart", out,
  ]);
  ff.stdin.end();
  await done;
  console.log(`[capture] montado → ${out}`);
  return { seconds: totalS, music: A.music ? basename(A.music) : null };
}

/** Miniatura do YouTube (1280x720) 2.0: três variantes para o teste A/B do YouTube — out (a), out_b.jpg (b), out_c.jpg (c). */
export async function thumbnail({ page, job, out }) {
  let any = false;
  for (const v of ["a", "b", "c"]) {
    const dest = v === "a" ? out : out.replace(/\.jpg$/i, `_${v}.jpg`);
    try {
      const ok = await page.evaluate(async (j) => (window.__thumb ? await window.__thumb(j) : false), { title: job.thumb_text || job.title, theme: job.theme, thumb: job.thumb, variante: v });
      if (!ok) continue;
      const tmp = dest + ".full.jpg";
      writeFileSync(tmp, await page.screenshot({ type: "jpeg", quality: 95 }));
      const p = spawn("ffmpeg", ["-y", "-v", "error", "-i", tmp, "-vf", "scale=1280:720:flags=lanczos", "-q:v", "2", dest], { stdio: "inherit" });
      await new Promise((r) => p.on("close", r));
      try { rmSync(tmp, { force: true }); } catch (_) {}
      if (existsSync(dest)) any = true;
    } catch (e) { console.log(`[miniatura ${v}] não foi possível: ${e.message}`); }
  }
  return any;
}

/** Capa do Short (1080x1920): título gigante e Guru apontando. */
export async function thumbnailV({ page, job, out }) {
  const ok = await page.evaluate(async (j) => (window.__thumbV ? await window.__thumbV(j) : false), { title: job.thumb_text || job.title, thumb: job.thumb });
  if (!ok) return false;
  const tmp = out + ".full.jpg";
  writeFileSync(tmp, await page.screenshot({ type: "jpeg", quality: 95 }));
  const p = spawn("ffmpeg", ["-y", "-v", "error", "-i", tmp, "-vf", "scale=1080:1920:flags=lanczos", "-q:v", "2", out], { stdio: "inherit" });
  await new Promise((r) => p.on("close", r));
  return existsSync(out);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = args();
  for (const k of ["job", "timeline", "audio", "out"]) if (!a[k]) { console.error(`faltou --${k}`); process.exit(2); }
  (a.k != null ? captureRange(a) : capture(a)).catch((e) => { console.error(e); process.exit(1); });
}
