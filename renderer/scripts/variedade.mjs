#!/usr/bin/env node
/*
 * VERIFICADOR DE VARIEDADE: compara os Shorts de um lote, dois a dois, e avisa quando ficaram parecidos demais.
 *
 *   node renderer/scripts/variedade.mjs jobs/job_short_*.json
 *   node renderer/scripts/variedade.mjs --recentes 12 jobs/job_short_*.json   → compara também com os últimos Shorts já feitos
 *
 * Os arquivos entram na ordem de publicação. Sai com erro se algum par passar do limite. O que é a marca do canal
 * (o Guru, a voz, o @) não conta: só entra na conta o que deve mudar de um Short para o outro.
 */
import { readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const LIMITE = 0.5, LIMITE_VIZINHOS = 0.4; // vizinhos = publicados um depois do outro
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ").trim();

function ficha(job) {
  const c = job.scenes || [], p = c[0] || {}, t = job.thumb || {};
  return {
    id: job.id, estilo: job.theme, formato: norm(job.formato_historia),
    abertura: `${p.layout}/${p.variant || ""}`, comeco: norm(p.text).split(/\s+/).slice(0, 2).join(" "),
    ordem: c.map((s) => s.layout),
    desenhos: new Set(c.flatMap((s) => [s.prop, s.prop2, s.cena, s.layout === "processo" ? s.base : null]).filter(Boolean)),
    palco: job.palco || "esquerda", capa: t.estilo || "padrao", cor: t.cor || "", ritmo: `${job.rate || ""}/${job.sfx || ""}`,
  };
}
/** Quanto da ordem das cenas é igual (maior subsequência comum ÷ o Short mais longo). */
function ordemIgual(a, b) {
  const m = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = a[i - 1] === b[j - 1] ? m[i - 1][j - 1] + 1 : Math.max(m[i - 1][j], m[i][j - 1]);
  return m[a.length][b.length] / Math.max(1, a.length, b.length);
}
const igual = (a, b) => (a && a === b ? 1 : 0);
const PESOS = [
  ["estilo", 2, (a, b) => igual(a.estilo, b.estilo)],
  ["formato da história", 1.5, (a, b) => igual(a.formato, b.formato)],
  ["ordem das cenas", 2, (a, b) => ordemIgual(a.ordem, b.ordem)],
  ["abertura", 1.5, (a, b) => igual(a.abertura, b.abertura)],
  ["primeiras palavras", 1, (a, b) => igual(a.comeco, b.comeco)],
  ["desenhos", 1.5, (a, b) => [...a.desenhos].filter((x) => b.desenhos.has(x)).length / Math.max(1, Math.min(a.desenhos.size, b.desenhos.size))],
  ["composição da capa", 1, (a, b) => igual(a.capa, b.capa)],
  ["cor da capa", 1, (a, b) => igual(a.cor, b.cor)],
  ["lado do Guru", 0.5, (a, b) => igual(a.palco, b.palco)],
  ["ritmo e som", 0.5, (a, b) => igual(a.ritmo, b.ritmo)],
];
const SOMA = PESOS.reduce((s, p) => s + p[1], 0);
export function semelhanca(a, b) {
  const partes = PESOS.map(([nome, peso, f]) => [nome, peso * f(a, b)]);
  return { nota: partes.reduce((s, p) => s + p[1], 0) / SOMA, motivos: partes.filter((p) => p[1] >= 0.75).map((p) => p[0]) };
}

const args = process.argv.slice(2), k = args.indexOf("--recentes");
const recentes = k >= 0 ? Number(args.splice(k, 2)[1]) || 12 : 0;
if (!args.length) { console.error("uso: variedade.mjs [--recentes N] job1.json job2.json …"); process.exit(2); }
const lote = args.map((f) => ficha({ id: basename(f, ".json"), ...JSON.parse(readFileSync(f, "utf8")) }));
let antigos = [];
if (recentes) {
  const dir = join(ROOT, "jobs", "done");
  antigos = readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => { try { return { id: basename(f, ".json"), ...JSON.parse(readFileSync(join(dir, f), "utf8")) }; } catch { return null; } })
    .filter((j) => j && !j.marca && j.format !== "16:9" && j.created_at && !lote.some((x) => x.id === j.id))
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, recentes).map(ficha);
}
let ruins = 0, pior = { nota: -1 };
const pares = [];
lote.forEach((a, i) => { lote.slice(i + 1).forEach((b, d) => pares.push([a, b, d === 0])); antigos.forEach((b) => pares.push([a, b, false])); });
for (const [a, b, vizinhos] of pares) {
  const { nota, motivos } = semelhanca(a, b), lim = vizinhos ? LIMITE_VIZINHOS : LIMITE;
  if (nota > pior.nota) pior = { nota, par: `${a.id} × ${b.id}`, motivos };
  const capaRepetida = a.cor && a.capa === b.capa && a.cor === b.cor;
  if (nota > lim || capaRepetida) { ruins++; console.error(`✗ ${a.id} × ${b.id}: ${(nota * 100).toFixed(0)}% iguais${vizinhos ? " (vizinhos)" : ""}${capaRepetida ? ", mesma capa" : ""}. Repetem: ${motivos.join(", ")}`); }
}
if (pares.length) console.log(`Par mais parecido: ${pior.par}, ${(pior.nota * 100).toFixed(0)}% (${pior.motivos.join(", ") || "nada forte"})`);
if (ruins) { console.error(`\n${ruins} par(es) parecidos demais. Mude o que se repete antes de renderizar.`); process.exit(1); }
console.log(`✓ ${lote.length} Shorts, ${pares.length} pares comparados: nenhum parecido demais.`);
