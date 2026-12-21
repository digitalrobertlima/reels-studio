#!/usr/bin/env node
/**
 * Limpeza das Releases (vídeos longos 16:9): apaga os arquivos que não estão mais
 * na galeria (keep-ids.txt) e, se ainda passar de MAX_RELEASE_MB, os mais antigos.
 * Uso: node scripts/limpar-releases.mjs <keep-ids.txt> <tag> [MAX_RELEASE_MB]
 * Precisa do gh (GH_TOKEN) e de GITHUB_REPOSITORY.
 */
import { readFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";

const [idsFile, tag = "videos", max = "3000"] = process.argv.slice(2);
const repo = process.env.GITHUB_REPOSITORY;
if (!repo || !idsFile || !existsSync(idsFile)) { console.log("limpeza das Releases: nada a fazer"); process.exit(0); }
const keep = new Set(readFileSync(idsFile, "utf8").split("\n").map((s) => s.trim()).filter(Boolean));
const gh = (...a) => spawnSync("gh", a, { encoding: "utf8" });

const rel = gh("api", `repos/${repo}/releases/tags/${tag}`);
if (rel.status !== 0) { console.log("sem release de vídeos ainda"); process.exit(0); }
const assets = JSON.parse(rel.stdout).assets || [];
const idOf = (n) => n.replace(/_yt(_[bc])?\.jpg$/, "").replace(/\.(mp4|jpg)$/, ""); // _yt_b/_yt_c = variantes A/B da miniatura
const del = (a, why) => { const r = gh("api", "-X", "DELETE", `repos/${repo}/releases/assets/${a.id}`); console.log(`${r.status === 0 ? "apagado" : "falhou"} (${why}): ${a.name}`); return r.status === 0; };

let left = [];
for (const a of assets) { if (keep.has(idOf(a.name))) left.push(a); else del(a, "fora da galeria"); }
let total = left.reduce((s, a) => s + a.size, 0);
left.sort((a, b) => a.created_at.localeCompare(b.created_at)); // mais antigos primeiro
for (const a of left) { if (total <= Number(max) * 1048576) break; if (del(a, "limite de espaço")) total -= a.size; }
console.log(`Releases: ${(total / 1048576).toFixed(0)} MB (limite ${max} MB)`);
