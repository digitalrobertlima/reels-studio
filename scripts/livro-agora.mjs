#!/usr/bin/env node
/*
 * LIVRO AGORA pelo GitHub (sem celular): grava N segundos do livro de ordens de verdade e cria o job do vídeo narrado.
 *   node scripts/livro-agora.mjs [fonte=binance-usdt] [segundos=60] [zoom=medio]
 * Usa exatamente o mesmo código do app (pwa/livefeed.js + templates/live.js).
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
globalThis.window = globalThis;
await import(join(ROOT, "renderer/templates/live.js"));
await import(join(ROOT, "pwa/livefeed.js"));
const [fonte = "binance-usdt", seg = "60", zoom = "medio"] = process.argv.slice(2);
const s = new window.RS_FEED.Sessao(fonte, zoom);
await s.iniciar();
console.log(`[livro] gravando ${seg} s de ${s.F.rotulo} · faixas de ${s.D.passo} · cada boneco = ${s.D.unidade} BTC`);
const ini = Date.now() - s.t0;
await new Promise((r) => setTimeout(r, (+seg) * 1000 + 2600));
s.parar();
const R = window.RS_FEED.recortar(s.D, ini, ini + (+seg) * 1000);
const id = `job_${Date.now()}_livro`;
const job = { ...window.RS_FEED.jobLivro(R, { theme: "guru", voice: "pt-BR-AntonioNeural", quality: "normal", avatar: "auto", music: "auto", sfx: "epic", seed: Math.floor(Math.random() * 9999) }), id, created_at: new Date().toISOString() };
mkdirSync(join(ROOT, "jobs"), { recursive: true });
writeFileSync(join(ROOT, "jobs", `${id}.json`), JSON.stringify(job));
console.log(`[livro] ${R.q.length} fotos do livro, ${R.n.length} negócios → jobs/${id}.json`);
job.scenes.forEach((x) => console.log(`  [${x.layout}] ${x.text}`));
