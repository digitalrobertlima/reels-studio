// AUDITORIA DO TELÃO (16:9): em cada cena, perto do fim, procura elementos que saem do telão (ficam cortados no vídeo).
// uso: node renderer/scripts/auditoria-telao.mjs jobs/done/job_x.json [prefixo_de_prints]   (caminho do job a partir da raiz do repositório; SHOTS=3,8 tira print dessas cenas)
import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const R = new URL("../..", import.meta.url).pathname.replace(/\/$/, "");
const { sanitizeJob } = await import(`${R}/renderer/run-jobs.mjs`);
const raw = JSON.parse(readFileSync(`${R}/${process.argv[2]}`, "utf8"));
const shots = process.argv[3];
const job = sanitizeJob(raw, raw.id || "job_x"); job.id = raw.id || "job_x"; job.__agora = { data: "20 de dezembro de 2026", data_curta: "20/12", hora: "19:00" };
job.avatar = "none"; // o 3D não importa para o corte e deixa lento
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--allow-file-access-from-files"] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
p.on("pageerror", (e) => console.log("pageerror", e.message));
await p.goto(pathToFileURL(`${R}/renderer/templates/master.html`).href, { waitUntil: "load" });
const tl = await p.evaluate((j) => window.__estimateTimeline(j), job);
await p.evaluate(async ([j, t]) => { await window.__load(j, t); }, [job, tl]);
const scs = tl.scenes.filter((s) => s.layout !== "intro" && s.layout !== "outro");
let bad = 0;
for (let i = 0; i < scs.length; i++) {
  const s = scs[i];
  await p.evaluate(async (t) => { await window.__seekTo(t); }, s.start_ms + (s.end_ms - s.start_ms) * 0.93);
  const r = await p.evaluate(() => {
    const tel = document.querySelector(".telao"); if (!tel) return { err: "sem telão" };
    const T = tel.getBoundingClientRect();
    const vis = [...document.querySelectorAll("#scenes .scene")].filter((e) => e.getClientRects().length > 0 && parseFloat(getComputedStyle(e).opacity) > 0.5 && getComputedStyle(e).visibility !== "hidden");
    const out = [];
    for (const sc of vis) for (const el of sc.querySelectorAll("*")) {
      const st = getComputedStyle(el); if (st.display === "none" || st.visibility === "hidden" || parseFloat(st.opacity) < 0.05) continue;
      if (el.closest("svg") && el.tagName.toLowerCase() !== "svg") continue;
      const q = el.getBoundingClientRect(); if (q.width < 4 || q.height < 4) continue;
      const over = Math.max(T.top - q.top, q.bottom - T.bottom, T.left - q.left, q.right - T.right);
      if (over > 6) out.push({ cls: (el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className) || el.tagName, over: Math.round(over), txt: (el.textContent || "").trim().slice(0, 30) });
    }
    return { layout: vis.map((v) => v.dataset.layout || v.className).join(","), zoom: vis.map((v) => v.dataset.zoom).filter(Boolean).join(","), out: out.sort((a, b) => b.over - a.over).slice(0, 4) };
  });
  if (r.err) { console.log(r.err); break; }
  if (process.env.SHOTS && process.env.SHOTS.split(",").includes(String(i))) writeFileSync(`${shots}_s${i}.jpg`, await p.screenshot({ type: "jpeg", quality: 70 }));
  if (r.zoom) console.log(`  zoom cena ${i} [${r.layout}] ${r.zoom}`);
  if (process.env.SHOTALL && shots && r.zoom) writeFileSync(`${shots}_z${i}.jpg`, await p.screenshot({ type: "jpeg", quality: 70 }));
  if (r.out.length) { bad++; console.log(`✗ cena ${i} [${s.layout}] ${JSON.stringify(r.out)}`); if (shots) writeFileSync(`${shots}_${i}.jpg`, await p.screenshot({ type: "jpeg", quality: 70 })); }
}
console.log(`${raw.id || process.argv[2]}: ${scs.length} cenas, ${bad} com corte`);
await b.close();
