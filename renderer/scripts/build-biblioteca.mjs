#!/usr/bin/env node
/**
 * Gera a BIBLIOTECA DE ILUSTRAÇÕES (renderer/templates/lib/):
 *   catalogo.json  → [id, pedaço] de cada ilustração (o nome é a busca)
 *   s00.json…sNN.json → desenho de cada ilustração, em pedaços (o render só carrega o que usa)
 *
 * Fontes (todas MIT, sem marcas/logos de empresas):
 *   ph: Phosphor Icons, estilo duotone (cor + traço)  — https://phosphoricons.com
 *   tb: Tabler Icons, contorno                         — https://tabler.io/icons
 *   fc: Flat Color Icons (Icons8), coloridos            — https://github.com/icons8/flat-color-icons
 * Lidas do pacote react-icons (que as embute). Uso:
 *   node renderer/scripts/build-biblioteca.mjs [caminho/do/react-icons]
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "..", "templates", "lib");
const RI = process.argv[2] || "/opt/npm-tools/node_modules/react-icons";

// lê os ícones sem React: troca o GenIcon por uma função que devolve a árvore SVG
function carregar(set) {
  const src = readFileSync(join(RI, set, "index.js"), "utf8");
  const mod = { exports: {} };
  const fn = new Function("module", "exports", "require", src);
  fn(mod, mod.exports, (p) => (/lib$/.test(p) ? { GenIcon: (tree) => () => tree } : createRequire(join(RI, set, "index.js"))(p)));
  const out = {};
  for (const [k, f] of Object.entries(mod.exports)) { try { out[k] = f({}); } catch {} }
  return out;
}
const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/([A-Z])([A-Z][a-z])/g, "$1-$2").replace(/([a-zA-Z])(\d)/g, "$1-$2").toLowerCase();
const ATTR = { strokeWidth: "stroke-width", strokeLinecap: "stroke-linecap", strokeLinejoin: "stroke-linejoin", fillRule: "fill-rule", clipRule: "clip-rule", strokeMiterlimit: "stroke-miterlimit", fillOpacity: "fill-opacity", strokeOpacity: "stroke-opacity", enableBackground: null };
function markup(nodes) {
  return (nodes || []).map((n) => {
    const a = Object.entries(n.attr || {}).filter(([k]) => ATTR[k] !== null).map(([k, v]) => `${ATTR[k] || k}="${String(v).replace(/"/g, "&quot;")}"`).join(" ");
    const kids = markup(n.child);
    return kids ? `<${n.tag} ${a}>${kids}</${n.tag}>` : `<${n.tag} ${a}/>`;
  }).join("").replace(/\s+\/>/g, "/>");
}
// nomes de marcas/logos ficam de fora (uso de marca de terceiros)
const MARCA = /logo|brand|github|google|apple|android|windows|facebook|instagram|twitter|youtube|tiktok|whatsapp|telegram|discord|slack|linkedin|reddit|spotify|amazon|paypal|stripe|visa|mastercard|figma|notion|dribbble|behance|pinterest|snapchat|twitch|xbox|playstation|nintendo|steam|airbnb|uber|netflix|disney|microsoft|meta-|openai|chatgpt|tesla|ubuntu|linux|firefox|chrome|safari|opera|edge-|vimeo|medium|patreon|threads|mastodon|signal-app|wechat|skype|zoom-|dropbox|trello|jira|gitlab|bitbucket|npm|yarn|docker|kubernetes|vercel|netlify|aws|azure|gcp|cloudflare|shopify|wordpress|wix|webflow|vue|react|angular|svelte|nextjs|nuxt|python|javascript|typescript|php|ruby|rust|golang|swift|kotlin|java-|html5|css3|sass|less|tailwind|bootstrap|binance|coinbase|metamask|opensea|ledger-|trezor|kraken|bybit|okx|kucoin|nubank|itau|bradesco|santander/;

const lista = [];   // [id, cor?, dado]
// 1) Phosphor duotone: [fundo (20%), traço]
for (const [k, t] of Object.entries(carregar("pi"))) {
  if (!k.endsWith("Duotone")) continue;
  const name = kebab(k.slice(2, -7));
  if (MARCA.test(name)) continue;
  const bg = [], fg = [];
  for (const c of t.child || []) (c.attr?.opacity === "0.2" ? bg : fg).push(markup([c]));
  lista.push([`ph:${name}`, [bg.join(""), fg.join("")]]);
}
// 2) Tabler: contorno (e as versões "filled" com sufixo -cheio)
for (const [k, t] of Object.entries(carregar("tb"))) {
  let name = kebab(k.slice(2)); const cheio = /-filled$/.test(name);
  if (cheio) name = name.replace(/-filled$/, "-cheio");
  if (MARCA.test(name)) continue;
  const kids = (t.child || []).filter((c) => !(c.tag === "path" && /^M0 0h24v24H0z$/.test(c.attr?.d || "")));
  lista.push([`tb:${name}`, [cheio ? 1 : 0, markup(kids)]]);
}
// 3) Flat Color: desenho colorido pronto (viewBox 48)
for (const [k, t] of Object.entries(carregar("fc"))) {
  const name = kebab(k.slice(2));
  if (MARCA.test(name)) continue;
  lista.push([`fc:${name}`, markup(t.child)]);
}

mkdirSync(OUT, { recursive: true });
for (const f of readdirSync(OUT)) if (/^(s\d+|catalogo)\.json$/.test(f)) rmSync(join(OUT, f));
// pedaços de ~120 KB, agrupados por fonte+ordem alfabética (ícones parecidos ficam juntos)
lista.sort((a, b) => a[0].localeCompare(b[0]));
const pedacos = []; let atual = {}, tam = 0;
const cat = [];
for (const [id, d] of lista) {
  const s = JSON.stringify(d).length + id.length + 6;
  if (tam + s > 120000 && tam) { pedacos.push(atual); atual = {}; tam = 0; }
  atual[id] = d; tam += s; cat.push([id, pedacos.length]);
}
if (tam) pedacos.push(atual);
pedacos.forEach((p, i) => writeFileSync(join(OUT, `s${String(i).padStart(2, "0")}.json`), JSON.stringify(p)));
writeFileSync(join(OUT, "catalogo.json"), JSON.stringify({ v: 1, gerado: new Date().toISOString().slice(0, 10), total: cat.length, itens: cat }));
writeFileSync(join(OUT, "LICENCAS.txt"), `Biblioteca de ilustrações do Reels Studio
- ph: Phosphor Icons — MIT License — Copyright (c) 2020 Phosphor Icons — https://github.com/phosphor-icons/core
- tb: Tabler Icons — MIT License — Copyright (c) 2020-2024 Paweł Kuna — https://github.com/tabler/tabler-icons
- fc: Flat Color Icons — MIT License — Copyright (c) 2017 Icons8 — https://github.com/icons8/flat-color-icons
Logos e marcas de empresas foram retirados de propósito.
`);
const por = (p) => cat.filter(([id]) => id.startsWith(p)).length;
console.log(`biblioteca: ${cat.length} ilustrações (ph ${por("ph:")}, tb ${por("tb:")}, fc ${por("fc:")}) em ${pedacos.length} pedaços`);
