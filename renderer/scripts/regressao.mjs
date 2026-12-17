#!/usr/bin/env node
/*
 * TESTE DE REGRESSÃO DO GURU: tira quadros fixos de jobs do Guru e guarda o "carimbo" (SHA-256) de cada um.
 *
 *   node renderer/scripts/regressao.mjs gravar  [arquivo.json]   → grava os carimbos (rode ANTES de mexer)
 *   node renderer/scripts/regressao.mjs conferir [arquivo.json]  → compara com os gravados; sai com erro se algo mudou
 *   RS_SO_NOVOS=1 … gravar  → grava só o que ainda não tinha carimbo (mantém o gabarito antigo)
 *
 * Usa narração "silent" (sem rede, sempre igual) e os mesmos flags de rasterização do render de verdade.
 * Se um quadro mudar um único pixel, o carimbo muda e o teste falha.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readdirSync } from "node:fs";
import { chromium } from "playwright";
import { sanitizeJob } from "../run-jobs.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "..", "..");
const [modo = "conferir", arq = join(ROOT, "renderer", "regressao-guru.json")] = process.argv.slice(2);
const JOBS = [
  { nome: "demo-job", arquivo: "examples/demo-job.json", quality: "fast" },
  { nome: "guru-2d", arquivo: "jobs/done/job_guru_teste1.json", quality: "fast" },
  { nome: "guru-3d", arquivo: "jobs/done/job_1796743821327_01.json", quality: "normal", avatar: "guru3d" },
];
const FLAGS = ["--font-render-hinting=none", "--disable-lcd-text", "--force-color-profile=srgb", "--hide-scrollbars", "--disable-gpu-vsync", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist",
  "--disable-gpu-rasterization", "--disable-partial-raster", "--disable-checker-imaging", "--run-all-compositor-stages-before-draw", "--disable-threaded-animation", "--disable-zero-copy", "--disable-gpu-compositing"];

const tmp = join(ROOT, ".regressao-tmp"); mkdirSync(tmp, { recursive: true });
const carimbos = {};
// 1) VALIDADOR: todos os jobs já feitos (Guru) têm que sair do sanitizeJob exatamente iguais
const hash = (x) => createHash("sha256").update(x).digest("hex").slice(0, 24);
const todos = ["examples/demo-job.json", ...readdirSync(join(ROOT, "jobs", "done")).filter((f) => f.endsWith(".json")).map((f) => `jobs/done/${f}`)];
for (const f of todos) {
  let raw; try { raw = JSON.parse(readFileSync(join(ROOT, f), "utf8")); } catch (_) { continue; }
  if (raw.marca) continue; // só jobs do Guru (sem marca)
  let out; try { const j = sanitizeJob(raw, raw.id || "job_x"); delete j.created_at; out = JSON.stringify(j); } catch (e) { out = "ERRO " + e.message; }
  carimbos[`validador:${f}`] = hash(out);
}
console.log(`✓ validador: ${Object.keys(carimbos).length} jobs do Guru`);
// 2) QUADROS: fotos de momentos fixos dos vídeos
const browser = await chromium.launch({ args: FLAGS });
async function quadros(J) {
  const res = {};
  const job = JSON.parse(readFileSync(join(ROOT, J.arquivo), "utf8"));
  job.quality = J.quality; if (J.avatar) job.avatar = J.avatar; delete job.marca;
  const out = join(tmp, J.nome); mkdirSync(out, { recursive: true });
  const jp = join(out, "job.json"); writeFileSync(jp, JSON.stringify(job));
  execFileSync("python3", [join(ROOT, "renderer", "tts_engine.py"), jp, out, "--engine", "silent"], { stdio: "ignore" });
  const tl = JSON.parse(readFileSync(join(out, "timeline.json"), "utf8"));
  const W = job.format === "16:9" ? 1920 : 1080, H = job.format === "16:9" ? 1080 : 1920;
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: job.quality === "fast" ? 0.5 : 1 });
  page.on("pageerror", (e) => console.error(`[${J.nome}]`, e.message));
  await page.goto(pathToFileURL(join(ROOT, "renderer", "templates", "master.html")).href, { waitUntil: "load" });
  await page.evaluate(async ([j, t]) => { await window.__load(j, t); }, [job, tl]);
  const cdp = await page.context().newCDPSession(page);
  const pontos = [0.12, 0.3, 0.5, 0.7, 0.9].map((f) => Math.round(tl.total_ms * f));
  for (const ms of pontos) {
    await page.evaluate((m) => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = m; } window.__seekTo(m); }, ms);
    const shot = await cdp.send("Page.captureScreenshot", { format: "png", optimizeForSpeed: false });
    const buf = Buffer.from(shot.data, "base64");
    res[`${J.nome}@${ms}`] = hash(buf);
    if (process.env.RS_SALVAR_PNG) writeFileSync(join(tmp, `${J.nome}_${ms}.png`), buf);
  }
  await page.close();
  return res;
}
let ref0 = {}; try { ref0 = JSON.parse(readFileSync(arq, "utf8")); } catch (_) {}
const instaveis = [];
for (const J of JOBS) {
  if (process.env.RS_SO && !process.env.RS_SO.split(",").includes(J.nome)) continue;
  let r = await quadros(J);
  // O Guru 2D tem um quadro que às vezes sai diferente JÁ NO CÓDIGO ANTIGO (carregamento assíncrono).
  // Para não acusar à toa: se algo diferir, desenha o vídeo de novo (até 3 vezes) e aceita o quadro que bater em alguma.
  if (modo !== "gravar") for (let k = 0; k < 3; k++) {
    const ruins = Object.keys(r).filter((x) => ref0[x] && ref0[x] !== r[x]);
    if (!ruins.length) break;
    const r2 = await quadros(J);
    for (const x of ruins) if (r2[x] === ref0[x]) { r[x] = r2[x]; instaveis.push(x); }
  }
  Object.assign(carimbos, r);
  console.log(`✓ ${J.nome}: ${Object.keys(r).length} quadros`);
}
await browser.close();

if (modo === "gravar") { let ant = {}; try { ant = JSON.parse(readFileSync(arq, "utf8")); } catch (_) {} if (process.env.RS_SO_NOVOS) for (const k of Object.keys(ant)) carimbos[k] = ant[k]; writeFileSync(arq, JSON.stringify(carimbos, null, 1)); console.log(`Carimbos gravados em ${arq}`); process.exit(0); }
const ref = JSON.parse(readFileSync(arq, "utf8"));
let difere = 0;
for (const k of Object.keys(ref)) if (!(k in carimbos) && (k.startsWith("validador:") || process.env.RS_SO)) continue; // job apagado da pasta / filtro
else if (ref[k] !== carimbos[k]) { difere++; console.error(`✗ MUDOU: ${k}`); }
if (difere) { console.error(`\nREGRESSÃO: ${difere} quadro(s) do Guru mudaram.`); process.exit(1); }
if (instaveis.length) console.log(`(quadro instável, igual ao gabarito na repetição: ${[...new Set(instaveis)].join(", ")})`);
console.log(`\n✓ Guru idêntico: ${Object.keys(ref).length} quadros conferidos, nenhum pixel mudou.`);
