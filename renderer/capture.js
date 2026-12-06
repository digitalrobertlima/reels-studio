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
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { buildLibrary, mixSfx, planSfx, sfxLevel } from "./sfx.mjs";
import { synthMusic } from "./music-synth.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const W = 1080, H = 1920;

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

function audioGraph(totalS, hasMusic, sfxIdx) {
  const voice = "[1:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,loudnorm=I=-15:TP=-1.5:LRA=9,aresample=48000";
  const sfx = sfxIdx != null ? `[${sfxIdx}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo[sfx]` : null;
  if (!hasMusic) return sfx ? `${voice}[v];${sfx};[v][sfx]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[aout]` : `${voice}[aout]`;
  const fadeOut = Math.max(0, totalS - 1.6).toFixed(3);
  return [
    `${voice},asplit=2[voice][key]`,
    `[2:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=0:${totalS.toFixed(3)},asetpts=N/SR/TB,` +
      `volume=0.32,afade=t=in:st=0:d=0.8,afade=t=out:st=${fadeOut}:d=1.6[bgm]`,
    // auto-ducking real: a voz é a "chave" que comprime a música
    `[bgm][key]sidechaincompress=threshold=0.02:ratio=12:attack=12:release=480:makeup=1[ducked]`,
    sfx
      ? `${sfx};[voice][ducked][sfx]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.95[aout]`
      : `[voice][ducked]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[aout]`,
  ].join(";");
}

export async function capture(opt) {
  const job = JSON.parse(readFileSync(opt.job, "utf8"));
  const timeline = JSON.parse(readFileSync(opt.timeline, "utf8"));
  // padrão: tudo no processador (sem ladrilhos de GPU para reaproveitar errado). Com Guru 3D (WebGL), mantém a composição na GPU.
  const has3d = job.quality === "max" && (job.avatar === "guru3d" || (job.avatar === "auto" && job.theme === "guru"));
  const raster = String(job._raster || process.env.RS_RASTER || (has3d ? "cpu" : "cpu-sw"));
  const fps = Number(opt.fps || (job.quality === "fast" ? 24 : timeline.fps || 30));
  const format = opt.format === "png" ? "png" : "jpeg";
  const totalMs = timeline.total_ms;
  // perfis de render: ⚡ rápido (meia resolução, 2D, codificação veloz) · padrão · 💎 máxima (3D cheio, codificação caprichada)
  const QUALITY = { fast: { dsf: 0.5, jpeg: 85, preset: "veryfast", crf: 22 }, normal: { dsf: 1, jpeg: 95, preset: "medium", crf: 20 }, max: { dsf: 1, jpeg: 97, preset: "slow", crf: 17 } };
  const Q = QUALITY[job.quality] || QUALITY.normal;
  console.log(`[capture] qualidade: ${job.quality || "normal"}`);
  const totalFrames = Math.ceil((totalMs / 1000) * fps);
  const totalS = totalFrames / fps;
  const music = pickMusic(opt.music ?? job.music ?? "auto", job.theme, job.id);
  const out = resolve(opt.out);

  console.log(`[capture] ${job.id || "job"} · ${totalFrames} quadros @ ${fps}fps (${totalS.toFixed(2)}s) · tema ${job.theme} · música: ${music ? basename(music) : "nenhuma"}`);

  const ffArgs = [
    "-y", "-v", "error", "-stats_period", "5",
    "-f", "image2pipe", "-framerate", String(fps), "-c:v", format === "png" ? "png" : "mjpeg", "-i", "-",
    "-i", resolve(opt.audio),
  ];
  if (music) ffArgs.push("-stream_loop", "-1", "-i", music);
  // efeitos sonoros: faixa única pré-mixada (sfx.mjs) como última entrada
  let sfxPath = null, sfxCount = 0;
  const level = sfxLevel(opt.sfx ?? job.sfx ?? "epic");
  if (level !== "none") {
    const lib = buildLibrary(join(dirname(out), "sfx"));
    const events = planSfx(job, timeline, level);
    sfxCount = events.length;
    sfxPath = mixSfx(events, lib, totalS, join(dirname(out), "sfx_bus.wav"));
    if (sfxPath) ffArgs.push("-i", sfxPath);
  }
  const sfxIdx = sfxPath ? (music ? 3 : 2) : null;
  console.log(`[capture] efeitos sonoros: ${level}${sfxPath ? ` (${sfxCount} eventos)` : ""}`);
  ffArgs.push(
    "-filter_complex", audioGraph(totalS, !!music, sfxIdx),
    "-map", "0:v", "-map", "[aout]",
    ...(Q.dsf < 1 ? ["-vf", `scale=${W}:${H}:flags=lanczos`] : []),
    "-c:v", "libx264", "-preset", opt.preset || Q.preset, "-crf", String(opt.crf || Q.crf), "-pix_fmt", "yuv420p",
    "-r", String(fps), "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
    "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
    "-t", totalS.toFixed(3), "-movflags", "+faststart",
    out,
  );
  const ff = spawn("ffmpeg", ffArgs, { stdio: ["pipe", "inherit", "inherit"] });
  const ffDone = new Promise((res, rej) => ff.on("close", (c) => (c === 0 ? res() : rej(new Error(`ffmpeg saiu com código ${c}`)))));
  ff.stdin.on("error", () => {}); // erro real aparece no ffDone

  // Modo de rasterização. "gpu" era o antigo: com SwiftShader, o Chromium às vezes reaproveitava ladrilhos (tiles) de
  // textura velhos entre um screenshot e outro → pedaços de um elemento (o Guru) apareciam em outro lugar.
  // "cpu": rasteriza no processador, sem raster parcial/assíncrono e roda todo o pipeline antes de desenhar.
  const BASE_FLAGS = ["--font-render-hinting=none", "--disable-lcd-text", "--force-color-profile=srgb", "--hide-scrollbars", "--disable-gpu-vsync", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--allow-file-access-from-files"];
  const CPU = ["--disable-gpu-rasterization", "--disable-partial-raster", "--disable-checker-imaging", "--run-all-compositor-stages-before-draw", "--disable-threaded-animation", "--disable-zero-copy"];
  const FLAG_SETS = { gpu: [], cpu: CPU, "cpu-sw": [...CPU, "--disable-gpu-compositing"] };
  const mode = FLAG_SETS[raster] ? raster : "cpu-sw";
  console.log(`[capture] rasterização: ${mode}`);
  const browser = await chromium.launch({
    args: [...BASE_FLAGS, ...(FLAG_SETS[mode] || [])],
  });
  try {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: Q.dsf });
    page.on("pageerror", (e) => console.error("[página]", e.message));
    await page.goto(pathToFileURL(join(HERE, "templates", "master.html")).href, { waitUntil: "load" });
    await page.evaluate(async ([j, t]) => { await window.__load(j, t); }, [job, timeline]);
    const missing = await page.evaluate(() => [...document.fonts].filter((f) => f.status === "error").map((f) => f.family + " " + f.weight));
    if (missing.length) console.warn("[capture] fontes não carregadas (usando fallback):", [...new Set(missing)].join(", "));

    const cdp = await page.context().newCDPSession(page);
    const t0 = Date.now();
    for (let i = 0; i < totalFrames; i++) {
      const t = (i * 1000) / fps;
      await page.evaluate((ms) => {
        for (const a of document.getAnimations()) { a.pause(); a.currentTime = ms; }
        window.__seekTo(ms);
      }, t);
      const shot = await cdp.send("Page.captureScreenshot", {
        format, quality: format === "jpeg" ? Q.jpeg : undefined, optimizeForSpeed: true, captureBeyondViewport: false,
      });
      if (!ff.stdin.write(Buffer.from(shot.data, "base64"))) await once(ff.stdin, "drain");
      if (i % (fps * 2) === 0 || i === totalFrames - 1) {
        const el = (Date.now() - t0) / 1000, rate = (i + 1) / el;
        console.log(`[capture] quadro ${i + 1}/${totalFrames} · ${rate.toFixed(1)} q/s · faltam ~${Math.round((totalFrames - i - 1) / rate)}s`);
      }
    }
  } finally {
    ff.stdin.end();
    await browser.close();
  }
  await ffDone;
  console.log(`[capture] ok → ${out}`);
  return { frames: totalFrames, seconds: totalS, music: music ? basename(music) : null };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = args();
  for (const k of ["job", "timeline", "audio", "out"]) if (!a[k]) { console.error(`faltou --${k}`); process.exit(2); }
  capture(a).catch((e) => { console.error(e); process.exit(1); });
}
