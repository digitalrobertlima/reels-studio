#!/usr/bin/env node
/* Pesquisa de QUALQUER tema, sem chave de API.
 *  1. Notícias: Google Notícias (RSS pt-BR) + Bing Notícias (RSS) → manchetes, filtradas por relevância.
 *  2. Matérias: abre as mais relevantes (link real do Google decodificado ou do Bing), lê o texto
 *     (JSON-LD / parágrafos) e extrai resumo + frases com números (fatos), sempre com fonte e data.
 *  3. Contexto: Wikipédia (pt), só verbetes ligados às palavras do tema.
 *  4. Dados ao vivo/oficiais, quando o tema pede: cripto (CoinGecko, conferido com Coinbase e CoinPaprika),
 *     Medo e Ganância, economia do Brasil (Banco Central: Selic, IPCA, CDI, dólar, desemprego),
 *     câmbio (AwesomeAPI) e ações/índices/commodities (Yahoo Finance).
 * Uso: node scripts/pesquisa.mjs pesquisas/req_<id>.json  → grava pesquisas/res_<id>.json
 * Cada fonte é independente: se uma falhar, as outras seguem e o motivo vai em `avisos`. */
import { readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { buscarIndicador } from "../renderer/series.mjs";
import { buscarLivro, buscarLiquidez } from "../renderer/orderbook.mjs";

const UA = "ReelsStudio/2.0 (pesquisa educativa; github.com/digitalrobertlima/reels-studio)";
const UA_WEB = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let avisos = [];
const aviso = (m) => { avisos.push(m); console.error("aviso:", m); };

/* ---------------- rede ---------------- */
async function getRaw(url, { tries = 3, timeout = 15000, web = false, headers = {}, method = "GET", body } = {}) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, {
        method, body, redirect: "follow", signal: AbortSignal.timeout(timeout),
        headers: { "User-Agent": web ? UA_WEB : UA, "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.6", ...headers },
      });
      if (r.status === 429 || r.status >= 500) { last = new Error("HTTP " + r.status); await sleep(2000 * (i + 1)); continue; }
      if (!r.ok) throw new Error("HTTP " + r.status);
      const buf = Buffer.from(await r.arrayBuffer());
      // respeita o charset (sites antigos em ISO-8859-1)
      let cs = (r.headers.get("content-type") || "").match(/charset=([\w-]+)/i)?.[1];
      if (!cs) cs = buf.subarray(0, 3000).toString("latin1").match(/<meta[^>]+charset=["']?([\w-]+)/i)?.[1];
      let text;
      try { text = new TextDecoder(cs && !/utf-?8/i.test(cs) ? cs : "utf-8").decode(buf); } catch { text = buf.toString("utf8"); }
      return { text, url: r.url, type: r.headers.get("content-type") || "" };
    } catch (e) { last = e; if (/HTTP 4\d\d/.test(e.message)) break; await sleep(1000 * (i + 1)); }
  }
  throw last;
}
const getText = async (url, o) => (await getRaw(url, o)).text;
const getJSON = async (url, o) => JSON.parse(await getText(url, { ...o, headers: { Accept: "application/json", ...(o?.headers || {}) } }));

/* ---------------- texto ---------------- */
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", laquo: "«", raquo: "»", ordm: "º", ordf: "ª", deg: "°", euro: "€", copy: "©", reg: "®", middot: "·", bull: "•",
  aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú", agrave: "à", acirc: "â", ecirc: "ê", ocirc: "ô", atilde: "ã", otilde: "õ", ccedil: "ç", uuml: "ü",
  Aacute: "Á", Eacute: "É", Iacute: "Í", Oacute: "Ó", Uacute: "Ú", Agrave: "À", Acirc: "Â", Ecirc: "Ê", Ocirc: "Ô", Atilde: "Ã", Otilde: "Õ", Ccedil: "Ç" };
export const ent = (s) => String(s || "").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&([a-z]+);/gi, (m, n) => ENT[n] ?? m);
export const limpa = (s) => ent(ent(String(s || "")).replace(/<!\[CDATA\[|\]\]>/g, "").replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const tag = (x, t) => { const m = x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)); return m ? limpa(m[1]) : ""; };
export const norm = (x) => String(x).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const STOP = new Set("a o as os e de da do das dos em no na nos nas um uma uns umas para pra por com sem que se sobre como mais menos ao aos à às é ser foi sao são está esta este essa esse isso isto qual quais quando onde porque por que pelo pela pelos pelas entre ate até hoje agora ja já nao não sim seu sua seus suas ele ela eles elas voce você vai vao vão tem ter the of and to in on for is new noticias notícia notícias ultimas últimas".split(" ").map(norm));
/** Palavras do tema que importam (sem acento, sem palavras vazias). */
export function palavras(tema) { return [...new Set(norm(tema).split(/[^a-z0-9$%]+/).filter((w) => (w.length >= 3 || /\d/.test(w)) && !STOP.has(w)))].slice(0, 8); }
/** Raiz curta (4 letras) para casar "movimentam" com "movidos", "antigas" com "antiga". */
export const raiz = (w) => (w.length >= 6 && !/\d/.test(w) ? w.slice(0, 4) : w);
export function relevancia(texto, raizes) { const t = " " + norm(texto).replace(/[^a-z0-9$%]+/g, " ") + " "; return raizes.filter((r) => t.includes(" " + r)).length; }

/* ---------------- 1. notícias ---------------- */
const GN_LOC = { pt: "hl=pt-BR&gl=BR&ceid=BR:pt-419", en: "hl=en-US&gl=US&ceid=US:en" };
function itensRSS(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => {
    const x = m[1], fonte = tag(x, "source"); let titulo = tag(x, "title");
    if (fonte && titulo.endsWith(" - " + fonte)) titulo = titulo.slice(0, -(fonte.length + 3));
    const d = new Date(tag(x, "pubDate"));
    return { titulo, fonte, data: isNaN(d) ? null : d.toISOString().slice(0, 10), link: tag(x, "link"), via: "google" };
  });
}
/** Manchetes de uma editoria do Google Notícias (WORLD, BUSINESS…). */
async function googleTopico(topico, lang = "pt") { return itensRSS(await getText(`https://news.google.com/rss/headlines/section/topic/${topico}?${GN_LOC[lang]}`)); }
async function googleNews(q, dias, lang = "pt") {
  const xml = await getText(`https://news.google.com/rss/search?q=${encodeURIComponent(`${q} when:${dias}d`)}&${GN_LOC[lang]}`);
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => {
    const x = m[1], fonte = tag(x, "source"); let titulo = tag(x, "title");
    if (fonte && titulo.endsWith(" - " + fonte)) titulo = titulo.slice(0, -(fonte.length + 3));
    const d = new Date(tag(x, "pubDate"));
    return { titulo, fonte, data: isNaN(d) ? null : d.toISOString().slice(0, 10), link: tag(x, "link"), via: "google" };
  });
}
async function bingNews(q, dias) {
  const iv = dias <= 1 ? 7 : dias <= 7 ? 8 : 9; // 7 = 24 h, 8 = 7 dias, 9 = 30 dias
  const xml = await getText(`https://www.bing.com/news/search?q=${encodeURIComponent(q)}&format=rss&setlang=pt-br&cc=BR&mkt=pt-BR&qft=${encodeURIComponent(`interval="${iv}"`)}`, { web: true });
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => {
    const x = m[1]; let link = tag(x, "link");
    try { const u = new URL(link); if (u.searchParams.get("url")) link = u.searchParams.get("url"); } catch {}
    const d = new Date(tag(x, "pubDate"));
    return { titulo: tag(x, "title"), fonte: tag(x, "News:Source") || hostDe(link), data: isNaN(d) ? null : d.toISOString().slice(0, 10), link, url: /^https?:/.test(link) && !/bing\.com/.test(link) ? link : null, resumo: tag(x, "description").slice(0, 400), via: "bing" };
  });
}
const hostDe = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const SEO = /previs[aã]o de pre[cç]o|price prediction|\b20\d\d\s*[-–]\s*20\d\d\b|cota[cç][aã]o hoje ao vivo|hor[oó]scopo/i;

async function noticias(tema, dias, kws) {
  const raizes = kws.map(raiz);
  const lotes = [];
  try { lotes.push(...(await googleNews(tema, dias))); } catch (e) { aviso(`Google Notícias: ${e.message}`); }
  if (kws.length >= 3 && lotes.length < 8) { try { lotes.push(...(await googleNews(kws.slice(0, 4).join(" "), dias))); } catch {} }
  try { lotes.push(...(await bingNews(tema, dias))); } catch (e) { aviso(`Bing Notícias: ${e.message}`); }
  const min = raizes.length >= 3 ? 2 : 1;
  const vistos = new Set();
  const todas = lotes.filter((n) => n.titulo && !SEO.test(n.titulo)).map((n) => ({ ...n, score: relevancia(n.titulo + " " + (n.resumo || ""), raizes) }))
    .filter((n) => { const k = norm(n.titulo).replace(/[^a-z0-9]/g, "").slice(0, 50); if (vistos.has(k)) return false; vistos.add(k); return true; });
  const fortes = todas.filter((n) => n.score >= min), fracas = todas.filter((n) => n.score > 0 && n.score < min);
  const ord = (a, b) => b.score - a.score || String(b.data).localeCompare(String(a.data));
  return [...fortes.sort(ord), ...fracas.sort(ord)].slice(0, 14);
}

/* Link real de uma notícia do Google (o RSS só traz um link codificado do news.google.com). */
async function linkGoogle(link) {
  const id = link.match(/articles\/([^?/]+)/)?.[1]; if (!id) return null;
  // formato antigo: a URL está dentro do base64
  try { const raw = Buffer.from(id.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("latin1"); const m = raw.match(/https?:\/\/[^\s\x00-\x1f"]+/); if (m && !/AU_yqL/.test(id)) return m[0]; } catch {}
  let sg, ts;
  for (const u of [`https://news.google.com/articles/${id}?hl=pt-BR&gl=BR&ceid=BR:pt-419`, `https://news.google.com/rss/articles/${id}?hl=pt-BR&gl=BR&ceid=BR:pt-419`]) {
    try { const html = await getText(u, { web: true, tries: 1, timeout: 10000 }); sg = html.match(/data-n-a-sg="([^"]+)"/)?.[1]; ts = html.match(/data-n-a-ts="([^"]+)"/)?.[1]; if (sg && ts) break; } catch {}
  }
  if (!sg || !ts) return null;
  const req = [[["Fbv4je", `["garturlreq",[["X","X",["X","X"],null,null,1,1,"US:en",null,1,null,null,null,null,null,0,1],"X","X",1,[1,1,1],1,1,null,0,0,null,0],"${id}",${ts},"${sg}"]`, null, "generic"]]];
  const out = await getText("https://news.google.com/_/DotsSplashUi/data/batchexecute", { web: true, tries: 2, timeout: 10000, method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" }, body: "f.req=" + encodeURIComponent(JSON.stringify(req)) });
  const m = out.match(/garturlres\\",\\"(https?:[^"\\]+)/);
  return m ? m[1] : null;
}

/* ---------------- 2. matérias ---------------- */
const LIXO = /cookie|newsletter|assine|assinante|inscreva|todos os direitos|copyright|leia (tamb[eé]m|mais)|clique aqui|publicidade|siga (o|a|nosso|nossa)|whatsapp|telegram|baixe o app|termos de uso|pol[ií]tica de privacidade|cadastre|fa[cç]a login|receba (as|nossas)|compartilhe|este conte[uú]do|reprodu[cç][aã]o/i;
/** Extrai título, data, descrição e texto principal de uma página de notícia (sem bibliotecas). */
export function extrair(html) {
  const meta = (p) => {
    for (const m of html.matchAll(/<meta\b[^>]*>/gi)) {
      const t = m[0], k = t.match(/(?:property|name|itemprop)\s*=\s*["']([^"']+)["']/i)?.[1];
      if (k && k.toLowerCase() === p) return limpa(t.match(/content\s*=\s*"([^"]*)"/i)?.[1] ?? t.match(/content\s*=\s*'([^']*)'/i)?.[1] ?? "");
    }
    return "";
  };
  let corpo = "", data = "", titulo = "", desc = "";
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let j; try { j = JSON.parse(m[1].trim().replace(/[\u0000-\u001f]+/g, " ")); } catch { continue; }
    const fila = [j].flat();
    while (fila.length) {
      const o = fila.shift(); if (!o || typeof o !== "object") continue;
      if (Array.isArray(o["@graph"])) fila.push(...o["@graph"]);
      const t = [o["@type"]].flat().join(" ");
      if (/Article|Posting|Report/i.test(t)) {
        if (o.articleBody && String(o.articleBody).length > corpo.length) corpo = limpa(o.articleBody);
        data = data || String(o.datePublished || o.dateCreated || "").slice(0, 10);
        titulo = titulo || limpa(o.headline || ""); desc = desc || limpa(o.description || "");
      }
    }
  }
  titulo = titulo || meta("og:title") || tag(html, "title");
  desc = desc || meta("og:description") || meta("description");
  data = data || meta("article:published_time").slice(0, 10);
  if (corpo.length < 400) {
    const artigo = html.match(/<article[\s\S]*?<\/article>/i)?.[0] || html;
    const ps = [...artigo.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => limpa(m[1])).filter((p) => p.length >= 60 && !LIXO.test(p));
    const txt = ps.join("\n");
    if (txt.length > corpo.length) corpo = txt;
  }
  return { titulo, data, desc, texto: corpo.slice(0, 6000) };
}
/** Linha de menu/rodapé/crédito de foto (muitas palavras com maiúscula seguidas, outro alfabeto, "Foto:"). */
const repete = (s) => { const w = norm(s).split(/\s+/); const seen = new Set(); for (let i = 0; i + 3 <= w.length; i++) { const k = w.slice(i, i + 3).join(" "); if (seen.has(k)) return true; seen.add(k); } return false; };
const MENU = (s) => repete(s) || /<\/?[a-z][^>]*>|href=/i.test(s) || /\b(foto|cr[eé]dito|imagem|reprodu[cç][aã]o|getty|shutterstock)\s*:/i.test(s) || /[ạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹđ]/i.test(s)
  || /(?:\b[A-ZÀ-Ú][\wÀ-ú]*\s+){6,}/.test(s.slice(0, 120));
/** Frases que carregam fato: têm número/valor e (de preferência) falam do tema. */
export function fatosDe(texto, raizes, max = 4) {
  const frases = String(texto).replace(/\n+/g, " ").replace(/\s+([,.;:!?])/g, "$1").split(/(?<=[.!?][”"]?)\s+(?=[A-ZÀ-Ú"“0-9])/).map((s) => s.trim()).filter((s) => s.length >= 40 && s.length <= 320 && !LIXO.test(s) && !MENU(s));
  return frases.map((s, i) => {
    const num = /\d/.test(s) || /\b(mil|milh|bilh|trilh)/i.test(s);
    let p = num ? 2 : 0; p += Math.min(2, relevancia(s, raizes)); if (/%|R\$|US\$|€|\bBTC\b/.test(s)) p += 1; if (i < 6) p += 1;
    return { s, p, num, i };
  }).filter((x) => x.num && x.p >= 3).sort((a, b) => b.p - a.p || a.i - b.i).slice(0, max).sort((a, b) => a.i - b.i).map((x) => x.s);
}
async function materias(lista, raizes) {
  const escolhidas = [], dominios = new Set();
  for (const n of lista) {
    if (escolhidas.length >= 12) break;
    if (n.score < 1) continue;
    escolhidas.push(n);
  }
  const out = [];
  let i = 0;
  async function worker() {
    while (i < escolhidas.length && out.length < 6) {
      const n = escolhidas[i++];
      try {
        let url = n.url;
        if (!url && n.via === "google") url = await linkGoogle(n.link).catch(() => null);
        if (!url) continue;
        const dom = hostDe(url); if (dominios.has(dom)) continue; dominios.add(dom);
        const pg = await getRaw(url, { web: true, tries: 2, timeout: 12000 });
        if (!/html/i.test(pg.type)) continue;
        const a = extrair(pg.text);
        const texto = a.texto.length >= 200 ? a.texto : "";
        const resumo = (a.desc && a.desc.length > 60 ? a.desc : texto.split(/(?<=[.!?])\s+/).slice(0, 2).join(" ")).slice(0, 420);
        if (!resumo && !texto) continue;
        out.push({ titulo: n.titulo || a.titulo, fonte: n.fonte || dom, data: a.data || n.data, url: pg.url || url, resumo, fatos: fatosDe(texto || resumo, raizes), lido: texto.length > 0, caracteres: texto.length });
      } catch (e) { /* matéria fechada, paywall ou fora do ar: segue com as outras */ }
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  return out.sort((a, b) => String(b.data).localeCompare(String(a.data)));
}

/* ---------------- 3. Wikipédia ---------------- */
async function wikipedia(tema, kws) {
  const raizes = kws.map(raiz);
  // nomes próprios do tema ("Banco Central", "Satoshi Nakamoto", "Bitcoin"), sem a 1ª palavra da frase
  const toks = tema.split(/\s+/), proprios = [];
  for (let i = 0; i < toks.length; i++) {
    const cap = (w) => /^[A-ZÁÉÍÓÚÂÊÔÃÕ0-9]/.test(w) && !STOP.has(norm(w));
    if (!cap(toks[i]) || (i === 0 && toks.length > 1 && !cap(toks[1]))) continue;
    let j = i; while (j + 1 < toks.length && cap(toks[j + 1])) j++;
    proprios.push(toks.slice(i, j + 1).join(" ").replace(/[^\wÀ-ú .&-]/g, "")); i = j;
  }
  const buscas = [...proprios.slice(0, 3), kws.join(" ")].filter(Boolean);
  const titulos = [];
  for (const q of buscas) {
    if (titulos.length >= 3) break;
    try {
      const s = await getJSON(`https://pt.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=4&format=json&origin=*`);
      const rq = palavras(q).filter((w) => !/^\d+$/.test(w)).map(raiz), precisa = Math.min(2, rq.length || 1);
      const hit = (s?.query?.search || []).find((h) => relevancia(h.title, rq) >= precisa && !titulos.includes(h.title));
      if (hit) titulos.push(hit.title);
    } catch (e) { aviso(`Wikipédia (${q}): ${e.message}`); }
  }
  const out = [];
  for (const t of titulos) {
    try {
      const d = await getJSON(`https://pt.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(t.replace(/ /g, "_"))}`, { tries: 2 });
      if (d?.extract && d.type !== "disambiguation") out.push({ titulo: d.title, texto: d.extract.slice(0, 800), link: d.content_urls?.desktop?.page || "" });
    } catch (e) { aviso(`Wikipédia (${t}): ${e.message}`); }
  }
  return out;
}

/* ---------------- 4. dados ---------------- */
const r2 = (n) => (n == null || !Number.isFinite(+n) ? null : Math.round(n * 100) / 100);
const CRIPTO = /cripto|bitcoin|\bbtc\b|ethereum|\beth\b|solana|blockchain|altcoin|stablecoin|satoshi|halving|minera[cç][aã]o|\bdefi\b|\bnft|binance|coinbase|memecoin|token/i;

const MOEDAS = /\b(bitcoin|btc|ethereum|ether|eth|solana|sol|xrp|ripple|dogecoin|doge|cardano|ada|tron|trx|chainlink|avalanche|avax|stellar|xlm|litecoin|ltc|polkadot|toncoin|shiba|pepe|monero|xmr|bnb|usdt|tether|usdc|sui|hedera|uniswap|polygon|matic|aave|arbitrum|optimism|near|aptos|cosmos|atom|kaspa|render|filecoin)\b/i;
async function cripto(tema, kws) {
  if (!CRIPTO.test(tema) && !MOEDAS.test(norm(tema))) return null; // tema que não é de cripto: nem consulta (evita bloqueio da CoinGecko)
  let coin = null;
  for (const w of kws.slice(0, 5)) {
    try {
      const s = await getJSON(`https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(w)}`);
      for (const c of s?.coins || []) {
        // só aceita moeda cujo id, nome ou símbolo seja EXATAMENTE a palavra, e que seja relevante (top 300)
        if ([c.id, c.name, c.symbol].some((x) => norm(x) === w) && c.market_cap_rank && c.market_cap_rank <= (CRIPTO.test(tema) ? 300 : 30) && (!coin || c.market_cap_rank < coin.market_cap_rank)) coin = c;
      }
    } catch (e) { aviso(`CoinGecko (${w}): ${e.message}`); }
    await sleep(400);
  }
  if (!coin && CRIPTO.test(tema)) coin = { id: "bitcoin" }; // assunto cripto sem moeda citada: Bitcoin como referência
  if (!coin) return null;
  const c = await getJSON(`https://api.coingecko.com/api/v3/coins/${coin.id}?localization=false&tickers=false&community_data=false&developer_data=false`);
  const m = c.market_data || {};
  return {
    id: c.id, nome: c.name, simbolo: String(c.symbol || "").toUpperCase(), ranking: c.market_cap_rank,
    preco_brl: r2(m.current_price?.brl), preco_usd: r2(m.current_price?.usd),
    var24h: r2(m.price_change_percentage_24h), var7d: r2(m.price_change_percentage_7d), var30d: r2(m.price_change_percentage_30d), var1a: r2(m.price_change_percentage_1y),
    mcap_usd: m.market_cap?.usd ?? null, maxima_historica_usd: r2(m.ath?.usd), data_maxima: m.ath_date?.usd?.slice(0, 10) || null,
    fonte: `https://www.coingecko.com/pt/moedas/${c.id}`,
    conferencia: await conferir(String(c.symbol || "").toUpperCase(), m.current_price?.usd),
  };
}
/* 2ª e 3ª fontes independentes: Coinbase (preço) e CoinPaprika (preço e variações). */
async function conferir(sym, usd) {
  const out = { ok: null };
  try { const cb = await getJSON(`https://api.coinbase.com/v2/prices/${sym}-USD/spot`, { tries: 2 }); out.coinbase_usd = Number(cb?.data?.amount) || null; } catch (e) { aviso(`Coinbase: ${e.message}`); }
  try {
    const list = await getJSON(`https://api.coinpaprika.com/v1/search?q=${encodeURIComponent(sym)}&c=currencies&limit=5`, { tries: 2 });
    const cur = (list?.currencies || []).find((x) => String(x.symbol).toUpperCase() === sym && x.rank) || null;
    if (cur) {
      const q = (await getJSON(`https://api.coinpaprika.com/v1/tickers/${cur.id}`, { tries: 2 }))?.quotes?.USD || {};
      Object.assign(out, { paprika_usd: q.price ?? null, paprika_var24h: q.percent_change_24h ?? null, paprika_var7d: q.percent_change_7d ?? null, paprika_var30d: q.percent_change_30d ?? null });
    }
  } catch (e) { aviso(`CoinPaprika: ${e.message}`); }
  const refs = [out.coinbase_usd, out.paprika_usd].filter((x) => Number.isFinite(x) && x > 0);
  if (refs.length && usd) { out.diferenca_max_pct = r2(Math.max(...refs.map((r) => Math.abs(usd - r) / r * 100))); out.ok = out.diferenca_max_pct <= 3; }
  return out;
}
async function medo() {
  const x = (await getJSON("https://api.alternative.me/fng/?limit=1", { tries: 2 }))?.data?.[0];
  return x ? { valor: Number(x.value), classe: x.value_classification, fonte: "https://alternative.me/crypto/fear-and-greed-index/" } : null;
}

/* Economia do Brasil — séries oficiais do Banco Central (SGS). */
const ECON = /selic|juros|infla[cç]|ipca|igp|d[oó]lar|c[aâ]mbio|\bcdi\b|poupan|desemprego|pib\b|copom|banco central|tesouro|renda fixa|economia|recess|custo de vida|sal[aá]rio m[ií]nimo|real\b|endividamento|cr[eé]dito|financiamento|im[oó]ve|aluguel|gasolina|combust/i;
const SERIES = [
  ["selic", 432, "Selic (meta, % ao ano)", 1],
  ["ipca_12m", 13522, "IPCA acumulado em 12 meses (%)", 1],
  ["ipca_mes", 433, "IPCA do mês (%)", 1],
  ["cdi", 4389, "CDI (% ao ano)", 1],
  ["dolar_ptax", 1, "Dólar PTAX venda (R$)", 23],
  ["desemprego", 24369, "Taxa de desemprego, PNAD (%)", 1],
];
async function economia() {
  const out = {};
  for (const [k, cod, nome, n] of SERIES) {
    try {
      const fmt = (t) => new Date(t).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
      const url = n > 1 // séries diárias pedem intervalo de datas
        ? `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${cod}/dados?formato=json&dataInicial=${fmt(Date.now() - 35 * 864e5)}&dataFinal=${fmt(Date.now())}`
        : `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${cod}/dados/ultimos/1?formato=json`;
      const d = await getJSON(url, { tries: 2, timeout: 12000 });
      const ult = d.at(-1); if (!ult) continue;
      const [dd, mm, aa] = String(ult.data).split("/"), futuro = new Date(`${aa}-${mm}-${dd}T12:00:00Z`) > new Date();
      const item = { nome, valor: Number(String(ult.valor).replace(",", ".")), data: futuro ? `em vigor hoje (${fmt(Date.now())})` : ult.data, fonte: `https://www3.bcb.gov.br/sgspub (série ${cod})` };
      if (n > 1 && d.length > 1) item.var_30d = r2((item.valor / Number(String(d[0].valor).replace(",", ".")) - 1) * 100);
      out[k] = item;
    } catch (e) { aviso(`Banco Central (${nome}): ${e.message}`); }
  }
  return Object.keys(out).length ? out : null;
}
async function cambio() {
  try {
    const [u, e] = await Promise.all([grafico("BRL=X", "Dólar (R$)"), grafico("EURBRL=X", "Euro (R$)").catch(() => null)]);
    if (u) return { dolar: { valor: u.preco, var_dia: u.var1d, var_30d: u.var30d, quando: u.data }, euro: e && { valor: e.preco, var_dia: e.var1d, quando: e.data }, fonte: "https://finance.yahoo.com/quote/BRL=X" };
  } catch (e) { aviso(`câmbio (Yahoo): ${e.message}`); }
  const d = await getJSON("https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL", { tries: 2 });
  const f = (x) => x && { valor: r2(+x.bid), var_dia: r2(+x.pctChange), quando: x.create_date };
  return { dolar: f(d.USDBRL), euro: f(d.EURBRL), fonte: "https://economia.awesomeapi.com.br" };
}

/* Ações, índices e commodities — Yahoo Finance (gráfico diário de 1 ano). */
const ATIVOS_FIXOS = [
  [/\bouro\b/i, "GC=F", "Ouro (US$ por onça)"], [/petr[oó]leo|\bbrent\b/i, "BZ=F", "Petróleo Brent (US$ por barril)"], [/\bprata\b/i, "SI=F", "Prata (US$ por onça)"],
  [/ibovespa|\bb3\b|bolsa brasileira|bolsa de valores/i, "^BVSP", "Ibovespa (pontos)"], [/s&p|\bsp ?500\b/i, "^GSPC", "S&P 500 (pontos)"], [/nasdaq/i, "^IXIC", "Nasdaq (pontos)"], [/dow jones/i, "^DJI", "Dow Jones (pontos)"],
];
const BOLSA = /a[cç][aã]o|a[cç][oõ]es|bolsa|lucro|preju[ií]zo|balan[cç]o|dividend|empresa|valor de mercado|\bipo\b|investid|papel|pap[eé]is|resultado trimestral|big tech/i;
async function grafico(sym, nome) {
  const d = await getJSON(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1y&interval=1d`, { web: true, tries: 2 });
  const r = d?.chart?.result?.[0]; if (!r) return null;
  const pts = (r.timestamp || []).map((t, i) => [t, r.indicators?.quote?.[0]?.close?.[i]]).filter(([, c]) => Number.isFinite(c));
  if (pts.length < 2) return null;
  const [lt] = pts.at(-1), preco = r.meta.regularMarketPrice ?? pts.at(-1)[1];
  const antes = (dias) => { const alvo = lt - dias * 86400; let c = null; for (const [t, v] of pts) if (t <= alvo) c = v; return c; };
  const v = (c) => (c ? r2((preco / c - 1) * 100) : null);
  const closes = pts.map(([, c]) => c);
  return { simbolo: sym, nome: nome || r.meta.longName || r.meta.shortName || sym, moeda: r.meta.currency, preco: r2(preco), data: new Date(lt * 1000).toISOString().slice(0, 10),
    var1d: v(pts.at(-2)[1]), var7d: v(antes(7)), var30d: v(antes(30)), var1a: v(pts[0][1]), max_52s: r2(Math.max(...closes)), min_52s: r2(Math.min(...closes)),
    fonte: `https://finance.yahoo.com/quote/${encodeURIComponent(sym)}` };
}
async function ativos(tema, kws, temCripto) {
  const alvo = new Map();
  for (const [re, s, n] of ATIVOS_FIXOS) if (re.test(tema)) alvo.set(s, n);
  for (const t of tema.match(/\b[A-Z]{4}(?:3|4|5|6|11)\b/g) || []) alvo.set(t + ".SA", null);
  if (BOLSA.test(tema) || alvo.size) {
    const nomes = [...new Set((tema.match(/\b[A-Z][\wÀ-ú&.-]{2,}/g) || []))].filter((w) => !STOP.has(norm(w)) && !(temCripto && CRIPTO.test(w))).slice(0, 3);
    for (const w of nomes) {
      if (alvo.size >= 4) break;
      try {
        const s = await getJSON(`https://query2.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(w)}&quotesCount=6&newsCount=0&lang=pt-BR&region=BR`, { web: true, tries: 2 });
        const qs = (s?.quotes || []).filter((q) => ["EQUITY", "ETF", "INDEX"].includes(q.quoteType) && norm(`${q.shortname} ${q.longname}`).includes(norm(w)));
        const q = qs.find((x) => x.exchange === "SAO") || qs[0];
        if (q) alvo.set(q.symbol, q.longname || q.shortname);
      } catch (e) { aviso(`Yahoo (${w}): ${e.message}`); }
    }
  }
  const out = [];
  for (const [s, n] of [...alvo].slice(0, 4)) { try { const g = await grafico(s, n); if (g) out.push(g); } catch (e) { aviso(`Yahoo Finance (${s}): ${e.message}`); } }
  return out;
}

/** Junta os fatos das matérias; frase quase igual em outro veículo vira confirmação ("também em"). */
function juntarFatos(materias) {
  const set = (t) => new Set(norm(t).split(/[^a-z0-9]+/).filter((w) => w.length > 3));
  const out = [];
  for (const m of materias) for (const texto of m.fatos) {
    const a = set(texto);
    const igual = out.find((f) => { const b = f._s; let i = 0; for (const w of a) if (b.has(w)) i++; return i / Math.max(1, Math.min(a.size, b.size)) >= 0.6; });
    if (igual) { if (igual.fonte !== m.fonte && !igual.tambem.includes(m.fonte)) igual.tambem.push(m.fonte); continue; }
    out.push({ texto, fonte: m.fonte, data: m.data, url: m.url, tambem: [], _s: a });
  }
  return out.map(({ _s, ...f }) => f).sort((x, y) => y.tambem.length - x.tambem.length);
}


/* Clima — Open-Meteo (gratuito, sem chave): agora + 7 dias, para a cidade citada (ou 4 capitais). */
const CLIMA = /clima|previs[aã]o do tempo|\btempo (hoje|amanh)|chuv|temperatura|calor|frio|onda de|tempestade|enchente|seca|neve|geada|ciclone|el ni[nñ]o|la ni[nñ]a/i;
const WMO = { 0: "céu limpo", 1: "quase limpo", 2: "parcialmente nublado", 3: "nublado", 45: "neblina", 48: "neblina com geada", 51: "garoa fraca", 53: "garoa", 55: "garoa forte", 61: "chuva fraca", 63: "chuva", 65: "chuva forte", 66: "chuva congelante", 67: "chuva congelante forte", 71: "neve fraca", 73: "neve", 75: "neve forte", 80: "pancadas de chuva", 81: "pancadas fortes", 82: "temporal", 95: "trovoadas", 96: "trovoadas com granizo", 99: "trovoadas fortes com granizo" };
async function clima(tema) {
  const m = tema.match(/\b(?:em|no|na|de|do|da|para)\s+((?:[A-ZÁÉÍÓÚÂÊÔÃÕ][\wÀ-ú'-]+)(?:\s+(?:de|do|da|dos|das)?\s*[A-ZÁÉÍÓÚÂÊÔÃÕ][\wÀ-ú'-]+)*)/);
  const nomes = m && !/^(Brasil|País|Pais|Sul|Norte|Nordeste|Sudeste|Centro)/i.test(m[1]) ? [m[1]] : ["São Paulo", "Rio de Janeiro", "Belo Horizonte", "Brasília"];
  const out = [];
  for (const nome of nomes) {
    try {
      const g = (await getJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(nome)}&count=1&language=pt&format=json`, { tries: 2 }))?.results?.[0];
      if (!g) { aviso(`Clima: não achei a cidade "${nome}"`); continue; }
      const f = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${g.latitude}&longitude=${g.longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,weather_code&timezone=America%2FSao_Paulo&forecast_days=7`, { tries: 2 });
      const c = f.current || {}, d = f.daily || {};
      out.push({ cidade: `${g.name}${g.admin1 ? ", " + g.admin1 : ""}`, agora: { hora: c.time, temp: c.temperature_2m, sensacao: c.apparent_temperature, umidade: c.relative_humidity_2m, chuva_mm: c.precipitation, vento_kmh: c.wind_speed_10m, tempo: WMO[c.weather_code] || "" },
        dias: (d.time || []).map((t, i) => ({ data: t, max: d.temperature_2m_max[i], min: d.temperature_2m_min[i], chuva_mm: d.precipitation_sum[i], prob: d.precipitation_probability_max?.[i], tempo: WMO[d.weather_code[i]] || "" })) });
    } catch (e) { aviso(`Clima (${nome}): ${e.message}`); }
  }
  return out.length ? { cidades: out, fonte: "https://open-meteo.com (previsão gratuita)" } : null;
}


/* Bolsas do mundo — índice principal de cada região (Yahoo Finance; cotações podem ter atraso de até ~15 min). */
const MUNDO = /bolsas? (do mundo|mundiai?s|globais|internacionai?s)|mercados? (globais|mundiais|internacionais)|bolsas mundo/i;
const INDICES = [
  ["Américas", "^BVSP", "Brasil", "Ibovespa"], ["Américas", "^GSPC", "EUA", "S&P 500"], ["Américas", "^IXIC", "EUA", "Nasdaq"], ["Américas", "^DJI", "EUA", "Dow Jones"],
  ["Américas", "^GSPTSE", "Canadá", "TSX"], ["Américas", "^MXX", "México", "IPC"], ["Américas", "^MERV", "Argentina", "Merval"],
  ["Europa", "^STOXX50E", "Zona do euro", "Euro Stoxx 50"], ["Europa", "^FTSE", "Reino Unido", "FTSE 100"], ["Europa", "^GDAXI", "Alemanha", "DAX"], ["Europa", "^FCHI", "França", "CAC 40"],
  ["Europa", "FTSEMIB.MI", "Itália", "FTSE MIB"], ["Europa", "^IBEX", "Espanha", "IBEX 35"],
  ["Ásia e Oceania", "^N225", "Japão", "Nikkei 225"], ["Ásia e Oceania", "^HSI", "Hong Kong", "Hang Seng"], ["Ásia e Oceania", "000001.SS", "China", "Xangai"],
  ["Ásia e Oceania", "^KS11", "Coreia do Sul", "Kospi"], ["Ásia e Oceania", "^BSESN", "Índia", "Sensex"], ["Ásia e Oceania", "^AXJO", "Austrália", "ASX 200"],
];
async function bolsasMundo() {
  const out = []; let i = 0;
  async function worker() {
    while (i < INDICES.length) {
      const [reg, sym, pais, nome] = INDICES[i++];
      try {
        const d = await getJSON(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=5d&interval=1d`, { web: true, tries: 2 });
        const m = d?.chart?.result?.[0]?.meta; if (!m || !Number.isFinite(m.regularMarketPrice)) continue;
        const prev = m.chartPreviousClose ?? m.previousClose;
        const closes = (d.chart.result[0].indicators?.quote?.[0]?.close || []).filter(Number.isFinite);
        const ant = closes.length >= 2 ? closes[closes.length - 2] : prev; // fechamento do pregão anterior
        const t = (m.regularMarketTime || 0) * 1000, per = m.currentTradingPeriod?.regular;
        if (Date.now() - t > 5 * 864e5) continue; // cotação velha (fonte parada): melhor não citar
        const aberto = per ? Date.now() / 1000 >= per.start && Date.now() / 1000 <= per.end : null;
        out.push({ regiao: reg, simbolo: sym, pais, nome, pontos: r2(m.regularMarketPrice), var_dia: ant ? r2((m.regularMarketPrice / ant - 1) * 100) : null, moeda: m.currency,
          hora: new Date(t).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }), aberto });
      } catch (e) { aviso(`Bolsa ${nome}: ${e.message}`); }
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()]);
  const ordem = INDICES.map((x) => x[1]);
  out.sort((a, b) => ordem.indexOf(a.simbolo) - ordem.indexOf(b.simbolo));
  return out.length ? { indices: out, fonte: "https://finance.yahoo.com (pode ter atraso de até ~15 min)", em: new Date().toISOString() } : null;
}


/* Por que cada bolsa está como está: manchetes + fatos lidos nas matérias, por região; e o que acontece no mundo. */
const REGIOES = [
  ["Brasil", "Ibovespa hoje", "Ibovespa stocks Brazil"], ["EUA", "Wall Street hoje bolsas de Nova York", "Wall Street stocks today"],
  ["Europa", "bolsas europeias hoje", "European stocks today"], ["Ásia", "bolsas asiáticas hoje Nikkei Hang Seng", "Asian stocks today Nikkei Hang Seng"],
];
async function motivosBolsas(dias) {
  const d = Math.max(1, Math.min(dias, 7)), out = [];
  for (const [regiao, qpt, qen] of REGIOES) {
    try {
      const rz = palavras(qpt).map(raiz);
      let lista = (await googleNews(qpt, d)).map((n) => ({ ...n, score: Math.max(1, relevancia(n.titulo, rz)) }));
      if (lista.length < 3) lista.push(...(await googleNews(qen, d, "en").catch(() => [])).map((n) => ({ ...n, score: 1 })));
      const vistos = new Set(); lista = lista.filter((n) => { const k = norm(n.titulo).slice(0, 40); if (vistos.has(k)) return false; vistos.add(k); return !SEO.test(n.titulo); }).slice(0, 8);
      const lidas = await materias(lista.slice(0, 5), rz).catch(() => []);
      out.push({ regiao, manchetes: lista.slice(0, 5).map(({ titulo, fonte, data }) => ({ titulo, fonte, data })), fatos: lidas.flatMap((m) => m.fatos.slice(0, 2).map((t) => ({ texto: t, fonte: m.fonte, data: m.data, url: m.url }))).slice(0, 4) });
    } catch (e) { aviso(`Motivos (${regiao}): ${e.message}`); }
  }
  let mundo = [];
  for (const [top, rot] of [["WORLD", "mundo"], ["BUSINESS", "economia"]]) {
    try { mundo.push(...(await googleTopico(top)).slice(0, 6).map((n) => ({ ...n, editoria: rot }))); } catch (e) { aviso(`Manchetes do ${rot}: ${e.message}`); }
  }
  return { regioes: out, mundo };
}

/* ---------------- pesquisa completa ---------------- */

/* ---------------- indicadores de mercado (números de hoje, calculados com dados diários reais) ---------------- */
const IND_TEMA = /indicador|m[eé]dia m[oó]vel|m[eé]dia de 200|200 dias|200 semanas|mayer|capitula|rsi|ifr|sobrecompr|sobrevend|volatil|cruz dourada|cruz da morte|golden cross|death cross|an[aá]lise t[eé]cnica|fundo|topo/i;
async function indicadores(alvos) {
  const out = [];
  for (const [serie, nome] of alvos.slice(0, 3)) {
    const L = {}; const pega = async (ind, per) => { try { return await buscarIndicador(serie, per, ind); } catch (e) { return null; } };
    const [m200, may, qd, rs, m200s] = await Promise.all([pega("media200", "1a"), pega("mayer", "1a"), pega("queda", "max"), pega("rsi", "6m"), /bitcoin|ethereum/.test(serie) ? pega("media200s", "max") : null]);
    if (m200) { const ov = m200.sobre[0]?.pts.at(-1)?.[1], pr = m200.pts.at(-1)[1]; if (ov) L.media200 = { preco: pr, media: ov, dist_pct: +((pr / ov - 1) * 100).toFixed(1), prefixo: m200.prefixo }; }
    if (may) L.mayer = +may.pts.at(-1)[1].toFixed(2);
    if (qd) L.queda = { hoje_pct: +qd.pts.at(-1)[1].toFixed(1), fundos: qd.marcosAuto.map((m) => ({ data: new Date(m.t).toISOString().slice(0, 10), pct: +(m.v ?? 0).toFixed(0) })) };
    if (rs) L.rsi = Math.round(rs.pts.at(-1)[1]);
    if (m200s) { const ov = m200s.sobre[0]?.pts.at(-1)?.[1]; if (ov) L.media200s = { media: ov, dist_pct: +((m200s.pts.at(-1)[1] / ov - 1) * 100).toFixed(1) }; }
    if (Object.keys(L).length) out.push({ serie, nome, ...L });
  }
  return out;
}

export async function pesquisar(tema0, dias0 = 30, id = "") {
  avisos = [];
  const tema = String(tema0 || "").replace(/\s+/g, " ").trim().slice(0, 140);
  const dias = [1, 7, 30, 90, 180, 365].includes(Number(dias0)) ? Number(dias0) : 30;
  if (tema.length < 2) throw new Error("tema vazio");
  const kws = palavras(tema), raizes = kws.map(raiz);
  const res = { id, tema, dias, palavras: kws, gerado_em: new Date().toISOString(), noticias: [], materias: [], fatos: [], wikipedia: [], mercado: null, sentimento: null, economia: null, cambio: null, ativos: [], avisos: [] };
  const tenta = async (nome, fn) => { try { return await fn(); } catch (e) { aviso(`${nome}: ${e.message}`); return null; } };

  const [nots, wiki, merc] = await Promise.all([tenta("notícias", () => noticias(tema, dias, kws)), tenta("Wikipédia", () => wikipedia(tema, kws)), tenta("cripto", () => cripto(tema, kws))]);
  res.noticias = (nots || []).map(({ score, via, ...n }) => ({ ...n, relevancia: score }));
  res.wikipedia = wiki || [];
  res.mercado = merc;
  res.materias = (await tenta("matérias", () => materias(nots || [], raizes))) || [];
  res.fatos = juntarFatos(res.materias).slice(0, 14);
  if (res.mercado || CRIPTO.test(tema)) res.sentimento = await tenta("Medo e Ganância", medo);
  if (ECON.test(tema)) { res.economia = await tenta("Banco Central", economia); res.cambio = await tenta("câmbio", cambio); }
  res.ativos = (await tenta("ações e índices", () => ativos(tema, kws, !!res.mercado))) || [];
  { // indicadores: sempre para Bitcoin/Ethereum citados, e para ações/índices quando o tema pede análise técnica
    const alvos = [];
    if (res.mercado && ["bitcoin", "ethereum", "solana"].includes(res.mercado.id)) alvos.push([res.mercado.id, res.mercado.nome]);
    if (IND_TEMA.test(tema)) { const SER = { "^BVSP": "ibovespa", "^GSPC": "sp500", "^IXIC": "nasdaq", "GC=F": "ouro" }; for (const a of res.ativos) { const se = SER[a.simbolo] || (/\.SA$/.test(a.simbolo) ? a.simbolo.replace(/\.SA$/, "") : null); if (se) alvos.push([se, a.nome]); } }
    if (!alvos.length && IND_TEMA.test(tema) && !res.ativos.length) alvos.push(["bitcoin", "Bitcoin"]);
    if (alvos.length) res.indicadores = await tenta("indicadores", () => indicadores(alvos));
  }
  // LIVRO DE ORDENS e LIQUIDEZ agora (Bitcoin): quem quer comprar × vender, paredões e onde mais se negociou
  if ((res.mercado && res.mercado.id === "bitcoin") || /livro de ordens|order ?book|liquidez|pared[aã]o|suporte|resist[eê]ncia/i.test(tema)) {
    const [lb, lu, lq, pv] = await Promise.all([tenta("livro BRL", () => buscarLivro({ par: "BTC-BRL", faixa: 2 })), tenta("livro USD", () => buscarLivro({ par: "BTC-USD", faixa: 2 })),
      tenta("liquidez", () => buscarLiquidez({ par: "BTC-USD", faixa: 8 })), tenta("perfil de volume", () => buscarLiquidez({ par: "BTC-USD", modo: "volume", periodo: "1a" }))]);
    if (lb || lu || lq || pv) res.livro = { brl: lb, usd: lu, liquidez: lq, volume: pv };
  }
  if (CLIMA.test(tema)) res.clima = await tenta("clima", () => clima(tema));
  if (MUNDO.test(tema)) {
    res.bolsas = await tenta("bolsas do mundo", bolsasMundo);
    const mv = await tenta("motivos das bolsas", () => motivosBolsas(dias));
    if (res.bolsas && mv) Object.assign(res.bolsas, mv);
  }

  const fontes = new Set([...res.noticias.map((n) => n.fonte), ...res.materias.map((m) => m.fonte)].filter(Boolean));
  res.cobertura = { manchetes: res.noticias.length, materias_lidas: res.materias.filter((m) => m.lido).length, fatos: res.fatos.length, veiculos: fontes.size };
  if (res.noticias.length && !res.materias.length) aviso("Não deu para abrir nenhuma matéria (sites fechados ou fora do ar). O briefing tem só as manchetes.");
  if (res.noticias.length < 3) aviso(`Poucas notícias sobre "${tema}" nos últimos ${dias} dias. Tente um período maior ou palavras mais simples.`);
  res.avisos = [...avisos];
  res.ok = !!res.clima || !!res.livro || !!res.bolsas || res.noticias.length > 0 || res.wikipedia.length > 0 || !!res.mercado || !!res.economia || res.ativos.length > 0;
  res.briefing = briefing(res);
  return res;
}

/* ---------------- briefing (o texto que vai para a IA roteirista) ---------------- */
const dBR = (iso) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10).split("-").reverse().join("/") : iso || "s/ data");
const nBR = (v, d) => (v == null ? "—" : Number(v).toLocaleString("pt-BR", { maximumFractionDigits: d ?? (Math.abs(v) >= 100 ? 0 : 2) }));
const pBR = (v) => (v == null ? "—" : `${v > 0 ? "+" : ""}${nBR(v, 1)}%`);
export function briefing(r) {
  const quando = new Date(r.gerado_em).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
  const c = r.cobertura || {};
  const L = [`BRIEFING DE PESQUISA`, `Tema: ${r.tema}`, `Gerado em ${quando} (horário de Brasília), notícias dos últimos ${r.dias} dias.`,
    `Cobertura: ${c.manchetes ?? r.noticias?.length ?? 0} manchetes, ${c.materias_lidas ?? 0} matérias lidas, ${c.veiculos ?? 0} veículos diferentes.`, "",
    "REGRAS PARA A IA ROTEIRISTA",
    "- Use SOMENTE os fatos deste briefing para números, datas, nomes e acontecimentos recentes. Não complete com memória.",
    "- REGISTRO HISTÓRICO: o vídeo vai ficar no ar por anos. Todo dado ao vivo (preço, cotação, juros, bolsa, clima) vem com a DATA na narração: use {{hoje}} (vira \"hoje, 7 de dezembro de 2026\"), {{data}}, {{dia_semana}} ou {{hora}}. Ex.: \"{{hoje}}, o Bitcoin vale {{bitcoin:preco_usd|...}} dólares.\"",
    "- Diga quando o fato aconteceu se não for de hoje (\"na última sexta, 5 de dezembro\", \"em novembro de 2026\"); variação sempre com o período (\"em 30 dias\", \"no último ano\").",
    "- Se dois veículos dão números diferentes, use o mais conservador ou diga \"cerca de\". Fato citado por um único veículo vai no campo \"checar\".",
    "- Preço e variação de criptomoeda: só por token {{moeda:campo}} (o número sai atualizado na hora do render).",
    "- Conteúdo educativo: nada de promessa de ganho ou recomendação de compra.", ""];
  let s = 1;
  if (r.fatos?.length) {
    L.push(`## ${s++}. PRINCIPAIS FATOS (frases tiradas das matérias; "também em" = confirmado por mais de um veículo)`);
    r.fatos.forEach((f) => L.push(`- ${f.texto} [${f.fonte}, ${dBR(f.data)}${f.tambem?.length ? `; também em: ${f.tambem.join(", ")}` : ""}]`)); L.push("");
  }
  if (r.materias?.length) {
    L.push(`## ${s++}. O QUE AS MATÉRIAS DIZEM`);
    r.materias.forEach((m) => L.push(`- ${dBR(m.data)} · ${m.fonte} — ${m.titulo}`, `  Resumo: ${m.resumo}`, `  Link: ${m.url}`)); L.push("");
  }
  const lidas = new Set((r.materias || []).map((m) => norm(m.titulo).slice(0, 40)));
  const outras = (r.noticias || []).filter((n) => !lidas.has(norm(n.titulo).slice(0, 40)));
  if (outras.length) { L.push(`## ${s++}. OUTRAS MANCHETES (só o título; confirme antes de usar como fato)`); outras.slice(0, 10).forEach((n) => L.push(`- ${dBR(n.data)} · ${n.fonte} · ${n.titulo}`)); L.push(""); }
  const m = r.mercado;
  if (m || r.sentimento || r.economia || r.cambio || r.ativos?.length) {
    L.push(`## ${s++}. DADOS (ao vivo ou oficiais, com data)`);
    if (m) {
      const w = [["24 horas", m.var24h], ["7 dias", m.var7d], ["30 dias", m.var30d], ["1 ano", m.var1a]].filter(([, v]) => v != null);
      const big = w.length ? w.reduce((a, b) => (Math.abs(b[1]) > Math.abs(a[1]) ? b : a)) : null;
      L.push(`- ${m.nome} (${m.simbolo}), CoinGecko${m.conferencia?.ok ? " conferido com Coinbase e CoinPaprika" : m.conferencia?.ok === false ? " — ATENÇÃO: as fontes discordam, não use o preço" : ""}: R$ ${nBR(m.preco_brl)} / US$ ${nBR(m.preco_usd)}; variação 24h ${pBR(m.var24h)} · 7 dias ${pBR(m.var7d)} · 30 dias ${pBR(m.var30d)} · 1 ano ${pBR(m.var1a)}; máxima histórica US$ ${nBR(m.maxima_historica_usd)}${m.data_maxima ? " em " + dBR(m.data_maxima) : ""}; ranking #${m.ranking ?? "—"}.`);
      if (big) L.push(`  MOVIMENTO QUE CONTA A HISTÓRIA: ${pBR(big[1])} em ${big[0]}. Se for grande, é ele que o vídeo mostra (não só as 24 horas).`);
      const perG = { 1: "7d", 7: "7d", 30: "30d", 90: "90d", 180: "6m", 365: "1a" }[r.dias] || "30d";
      L.push(`  GRÁFICO REAL SUGERIDO (o app busca a série verdadeira e desenha): {"layout": "grafico", "serie": "${m.id}", "periodo": "${perG}", "title": "${m.nome} em *${{ "7d": "7 dias", "30d": "30 dias", "90d": "3 meses", "6m": "6 meses", "1a": "1 ano" }[perG]}*"}`);
      if (["bitcoin", "ethereum", "solana"].includes(m.id)) L.push(`  INDICADORES PRONTOS (matemática com dados diários reais; escolha 1 ou 2 que contem a história): {"layout": "grafico", "serie": "${m.id}", "periodo": "1a", "indicador": "media200", "title": "${m.nome} x *média de 200 dias*"} · {"serie": "${m.id}", "periodo": "max", "indicador": "queda", "title": "Capitulação: *queda da máxima*"} · {"serie": "${m.id}", "periodo": "5a", "indicador": "mayer", "title": "Múltiplo de *Mayer*"} · {"serie": "${m.id}", "periodo": "max", "indicador": "media200s", "title": "${m.nome} x *200 semanas*"} · {"serie": "${m.id}", "periodo": "6m", "indicador": "rsi", "title": "${m.nome}: *RSI*"} · {"serie": "${m.id}", "periodo": "2a", "indicador": "medias", "title": "Cruz dourada ou *da morte*?"}`);
      L.push(`  Tokens: {{${m.id}:preco_brl}} {{${m.id}:preco_usd}} {{${m.id}:var24h}} {{${m.id}:var7d}} {{${m.id}:var30d}} {{${m.id}:var1a}} {{${m.id}:maxima_usd}} (sufixo _abs = sem sinal; reserva: {{${m.id}:preco_brl|${nBR(m.preco_brl)}}}).`);
    }
    if (r.sentimento) L.push(`- Índice de Medo e Ganância (cripto): ${r.sentimento.valor} de 100 (${r.sentimento.classe}), alternative.me.`);
    if (r.economia) Object.values(r.economia).forEach((e) => L.push(`- ${e.nome}: ${nBR(e.valor, 2)} em ${e.data}${e.var_30d != null ? ` (${pBR(e.var_30d)} em 30 dias)` : ""} — Banco Central.`));
    if (r.economia?.dolar_ptax || r.cambio?.dolar) L.push(`  GRÁFICO REAL SUGERIDO: {"layout": "grafico", "serie": "dolar", "periodo": "${{ 1: "7d", 7: "7d", 30: "30d", 90: "90d", 180: "6m", 365: "1a" }[r.dias] || "30d"}", "title": "Dólar em *${{ 1: "7 dias", 7: "7 dias", 30: "30 dias", 90: "3 meses", 180: "6 meses", 365: "1 ano" }[r.dias] || "30 dias"}*"}`);
    if (r.economia?.selic) L.push(`  GRÁFICO REAL SUGERIDO: {"layout": "grafico", "serie": "selic", "periodo": "2a", "title": "Selic em *2 anos*"}`);
    if (r.cambio?.dolar) L.push(`- Câmbio agora: dólar R$ ${nBR(r.cambio.dolar.valor, 2)} (${pBR(r.cambio.dolar.var_dia)} no dia)${r.cambio.euro ? `, euro R$ ${nBR(r.cambio.euro.valor, 2)}` : ""} — ${/yahoo/.test(r.cambio.fonte || "") ? "Yahoo Finance" : "AwesomeAPI"}, ${dBR(r.cambio.dolar.quando)}.`);
    const SERIE = { "^BVSP": "ibovespa", "GC=F": "ouro", "BZ=F": "petroleo", "SI=F": "prata", "^GSPC": "sp500", "^IXIC": "nasdaq", "^DJI": "dowjones" };
    (r.ativos || []).forEach((a) => { const se = SERIE[a.simbolo] || (/\.SA$/.test(a.simbolo) ? a.simbolo.replace(/\.SA$/, "") : null); if (se) L.push(`  GRÁFICO REAL SUGERIDO: {"layout": "grafico", "serie": "${se}", "periodo": "${{ 1: "7d", 7: "30d", 30: "30d", 90: "90d", 180: "6m", 365: "1a" }[r.dias] || "30d"}", "title": "${/\.SA$/.test(a.simbolo) ? se : a.nome.split(" (")[0]}"} · com indicador: "indicador": "media200" (1a), "queda" (max), "rsi" (6m)`); });
    (r.ativos || []).forEach((a) => L.push(`- ${a.nome} (${a.simbolo}): ${a.moeda === "BRL" ? "R$ " : a.moeda === "USD" ? "US$ " : ""}${nBR(a.preco, 2)} em ${dBR(a.data)}; 1 dia ${pBR(a.var1d)} · 7 dias ${pBR(a.var7d)} · 30 dias ${pBR(a.var30d)} · 1 ano ${pBR(a.var1a)}; faixa de 52 semanas ${nBR(a.min_52s, 2)} a ${nBR(a.max_52s, 2)} — Yahoo Finance. Número fixo: diga a data no vídeo.`));
    L.push("");
  }
  if (r.indicadores?.length) {
    L.push(`## ${s++}. INDICADORES DE MERCADO (calculados hoje com preços diários reais do Yahoo Finance)`);
    for (const x of r.indicadores) {
      const pf = x.media200?.prefixo || "";
      const partes = [];
      if (x.media200) partes.push(`média de 200 dias ${pf}${nBR(x.media200.media, 0)} (preço ${nBR(Math.abs(x.media200.dist_pct), 1)}% ${x.media200.dist_pct >= 0 ? "acima" : "abaixo"} dela)`);
      if (x.media200s) partes.push(`média de 200 semanas ${pf}${nBR(x.media200s.media, 0)} (preço ${nBR(Math.abs(x.media200s.dist_pct), 1)}% ${x.media200s.dist_pct >= 0 ? "acima" : "abaixo"} dela)`);
      if (x.mayer != null) partes.push(`Múltiplo de Mayer ${nBR(x.mayer, 2)}x (preço ÷ média de 200 dias; 1,0 = na média${/bitcoin|ethereum|solana/.test(x.serie) ? "; acima de 2,4 foi euforia no passado; abaixo de 0,8, pessimismo" : "; acima de 1,2 = esticado; abaixo de 0,85 = descontado"})`);
      if (x.queda) partes.push(`${x.queda.hoje_pct > -1 ? "na máxima histórica" : `${nBR(Math.abs(x.queda.hoje_pct), 1)}% abaixo da máxima histórica`}${x.queda.fundos.length ? `; fundos de ciclos anteriores: ${x.queda.fundos.map((f) => `${f.pct}% em ${dBR(f.data)}`).join(", ")}` : ""}`);
      if (x.rsi != null) partes.push(`RSI de 14 dias ${x.rsi} (${x.rsi >= 70 ? "sobrecomprado" : x.rsi <= 30 ? "sobrevendido" : "neutro"})`);
      L.push(`- ${x.nome}: ${partes.join(" · ")}.`);
      L.push(`  CENAS PRONTAS: {"layout": "grafico", "serie": "${x.serie}", "periodo": "1a", "indicador": "media200", "title": "${x.nome} x *média de 200 dias*"} · {"layout": "grafico", "serie": "${x.serie}", "periodo": "max", "indicador": "queda", "title": "Capitulação: *queda da máxima*"} · {"layout": "grafico", "serie": "${x.serie}", "periodo": "5a", "indicador": "mayer", "title": "Múltiplo de *Mayer*"}`);
    }
    L.push("  COMO USAR: explique em 1 frase o que o indicador mede, diga a data ({{hoje}}) e leia a linha. Indicador mostra o passado; nada de previsão ou recomendação de compra.", "");
  }
  if (r.livro) {
    const hora = (ms) => new Date(ms).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    L.push(`## ${s++}. LIVRO DE ORDENS E REGIÕES DE LIQUIDEZ (ordens reais nas corretoras, foto do momento; o vídeo busca de novo na hora de gerar)`);
    for (const b of [r.livro.brl, r.livro.usd].filter(Boolean)) {
      const tot = b.compra.btc + b.venda.btc || 1;
      L.push(`- ${b.par.replace("-", "/")} (${b.fonte}, ${hora(b.quando)}): preço ${b.prefixo}${nBR(b.preco, 0)}. Até ${nBR(b.faixa, 1)}% do preço: ${nBR(b.compra.btc, 2)} BTC querendo COMPRAR (${nBR(b.compra.btc / tot * 100, 0)}%) × ${nBR(b.venda.btc, 2)} BTC querendo VENDER (${nBR(b.venda.btc / tot * 100, 0)}%).` +
        ` Paredão de compra: ${b.paredoes.compra.map((x) => `${nBR(x.btc, 2)} BTC perto de ${b.prefixo}${nBR(x.preco, 0)}`).join("; ")}. Paredão de venda: ${b.paredoes.venda.map((x) => `${nBR(x.btc, 2)} BTC perto de ${b.prefixo}${nBR(x.preco, 0)}`).join("; ")}.`);
    }
    if (r.livro.liquidez) L.push(`- Liquidez até ${nBR(r.livro.liquidez.faixa, 0)}% (${r.livro.liquidez.fonte}): maior paredão de venda ${r.livro.liquidez.paredoes.venda.map((x) => `${nBR(x.btc, 1)} BTC em US$ ${nBR(x.preco, 0)}`)[0] || "—"}; maior paredão de compra ${r.livro.liquidez.paredoes.compra.map((x) => `${nBR(x.btc, 1)} BTC em US$ ${nBR(x.preco, 0)}`)[0] || "—"}.`);
    if (r.livro.volume) L.push(`- Perfil de volume (1 ano, Yahoo Finance): faixa onde MAIS se negociou US$ ${nBR(r.livro.volume.regioes[0].de, 0)} a ${nBR(r.livro.volume.regioes[0].ate, 0)}; preço agora US$ ${nBR(r.livro.volume.preco, 0)}.`);
    L.push(`  CENAS PRONTAS: {"layout": "livro", "par": "BTC-BRL", "faixa": 2, "title": "Livro de *ordens*"} (bonequinhos: compradores segurando reais × vendedores segurando ₿, com aperto de mão no preço) · {"layout": "liquidez", "par": "BTC-USD", "faixa": 8, "title": "Paredões de *ordens*"} · {"layout": "liquidez", "modo": "volume", "periodo": "1a", "title": "Onde mais se *negociou*"}`);
    L.push("  COMO EXPLICAR: paredão de VENDA = muita gente querendo vender naquele preço, o preço costuma travar ali (resistência); paredão de COMPRA = muita gente querendo comprar, o preço costuma segurar ali (suporte). Ordens podem ser canceladas a qualquer momento: é uma foto, não uma promessa. Diga a hora ({{hoje}}, {{hora}}).", "");
  }
  if (r.bolsas?.indices?.length) {
    const ix = r.bolsas.indices, comVar = ix.filter((x) => x.var_dia != null);
    L.push(`## ${s++}. BOLSAS DO MUNDO (Yahoo Finance; pode ter atraso de até ~15 min; horário de Brasília)`);
    for (const reg of [...new Set(ix.map((x) => x.regiao))]) {
      L.push(`- ${reg}: ` + ix.filter((x) => x.regiao === reg).map((x) => `${x.nome} (${x.pais}) ${nBR(x.pontos, 0)} pts ${pBR(x.var_dia)}${x.aberto === true ? " [aberta]" : x.aberto === false ? " [fechada]" : ""} às ${x.hora}`).join(" · "));
    }
    if (comVar.length) {
      const top = [...comVar].sort((a, b) => b.var_dia - a.var_dia), sobe = comVar.filter((x) => x.var_dia > 0).length;
      L.push(`  RESUMO: ${sobe} de ${comVar.length} bolsas em alta. Maior alta: ${top[0].nome} (${top[0].pais}) ${pBR(top[0].var_dia)}. Maior queda: ${top.at(-1).nome} (${top.at(-1).pais}) ${pBR(top.at(-1).var_dia)}.`);
      L.push(`  CENA SUGERIDA (ranking com números reais, diga o horário no vídeo): {"layout": "ranking", "title": "Bolsas *hoje*", "suffix": "%", "items": [${top.slice(0, 5).map((x) => `{"label": "${x.nome}", "value": ${x.var_dia}}`).join(", ")}]}`);
      L.push(`  GRÁFICOS REAIS DISPONÍVEIS: "serie": ibovespa, sp500, nasdaq, dowjones, ftse, dax, cac, eurostoxx, nikkei, hangseng, xangai, kospi, sensex, asx, merval, ipc-mexico, tsx.`);
    }
    for (const rg of r.bolsas.regioes || []) {
      L.push(`  POR QUE — ${rg.regiao}:`);
      rg.fatos.forEach((f) => L.push(`    • ${f.texto} [${f.fonte}, ${dBR(f.data)}]`));
      rg.manchetes.slice(0, rg.fatos.length ? 3 : 5).forEach((m) => L.push(`    – manchete: ${m.titulo} (${m.fonte}, ${dBR(m.data)})`));
    }
    if (r.bolsas.mundo?.length) { L.push("  O QUE ESTÁ ACONTECENDO NO MUNDO (manchetes de agora):"); r.bolsas.mundo.forEach((m) => L.push(`    – [${m.editoria}] ${m.titulo} (${m.fonte})`)); }
    L.push("  COMO EXPLICAR: ligue cada movimento ao motivo que as matérias dão (juros, inflação, petróleo, dólar, resultado de empresas, política). Se nenhuma matéria explica uma bolsa, não invente motivo: diga só o número.");
    L.push("");
  }
  if (r.clima?.cidades?.length) {
    L.push(`## ${s++}. CLIMA (Open-Meteo, dados de agora e previsão de 7 dias)`);
    for (const c of r.clima.cidades) {
      const a = c.agora;
      L.push(`- ${c.cidade} agora (${String(a.hora || "").replace("T", " ")}): ${nBR(a.temp, 1)} °C, sensação ${nBR(a.sensacao, 1)} °C, ${a.tempo}, umidade ${a.umidade}%, vento ${nBR(a.vento_kmh, 0)} km/h${a.chuva_mm ? `, chuva ${nBR(a.chuva_mm, 1)} mm` : ""}.`);
      L.push(`  Próximos dias: ${c.dias.map((d) => `${dBR(d.data).slice(0, 5)} ${nBR(d.min, 0)}–${nBR(d.max, 0)} °C ${d.tempo}${d.prob != null ? ` (${d.prob}% de chuva)` : ""}`).join(" · ")}.`);
    }
    L.push("  Clima muda rápido: diga \"segundo a previsão de hoje\" e a hora.", "");
  }
  if (r.clima || CLIMA.test(r.tema || "")) {
    // cenas de JORNAL DO TEMPO: mapa real, satélite real e previsão (os números entram sozinhos na hora do vídeo)
    const t = norm(r.tema || ""), reg = /\bsul\b|rio grande do sul|santa catarina|parana|porto alegre|curitiba|florian/.test(t) ? "sul" : /sudeste|sao paulo|rio de janeiro|minas|belo horizonte|espirito santo/.test(t) ? "sudeste" : /nordeste|bahia|pernambuco|ceara|salvador|recife|fortaleza/.test(t) ? "nordeste" : /\bnorte\b|amazon|manaus|belem|para\b/.test(t) ? "norte" : /centro-oeste|goias|mato grosso|brasilia|cuiaba/.test(t) ? "centro-oeste" : "brasil";
    const cid = r.clima?.cidades?.[0]?.cidade?.split(",")[0] || (reg === "sul" ? "Porto Alegre" : "São Paulo");
    const tempest = /tempest|temporal|ciclone|granizo|chuva forte|vendaval|enchente/.test(t);
    L.push(`## ${s++}. CENAS PRONTAS DO JORNAL DO TEMPO (use estas; NÃO use "processo", "ilustracao" nem "svg-diagram" para explicar clima)`,
      "Mapa real do Brasil pintado pela temperatura/chuva de cada capital, imagem REAL de satélite e previsão dos próximos dias. Os números entram sozinhos na hora do vídeo (não invente números na cena; na fala, use os da seção CLIMA acima).",
      "```json",
      JSON.stringify({ layout: "mapa-tempo", regiao: reg, mostrar: "temperatura", dia: "hoje", title: "Calor no *Brasil* hoje", text: "…" }),
      JSON.stringify({ layout: "capitais", title: "Nas *capitais*", text: "…" }),
      JSON.stringify({ layout: "mapa-tempo", regiao: reg === "brasil" ? "sul" : reg, mostrar: "chuva", dia: "hoje", title: "Chance de *chuva*", text: "…" }),
      JSON.stringify({ layout: "satelite", regiao: reg === "brasil" ? "sul" : reg, modo: tempest ? "tempestade" : "cor", title: "As *nuvens* agora", text: "…", ...(tempest ? { alerta: { estados: ["RS", "SC"], texto: "Temporais" } } : {}) }),
      JSON.stringify({ layout: "previsao", cidade: cid, title: `${cid}: *5 dias*`, text: "…" }),
      "```",
      "- mapa-tempo: regiao = brasil | sul | sudeste | nordeste | norte | centro-oeste (ou \"estados\": [\"RS\",\"SC\"]); mostrar = temperatura | chuva | vento; dia = hoje | amanha | agora; \"alerta\": {\"estados\": [siglas], \"texto\": \"até 4 palavras\"} pinta os estados em alerta de vermelho.",
      "- satelite: imagem real (modo \"tempestade\" = infravermelho com as nuvens de tempestade coloridas, atualiza a cada 10 min; \"cor\" = foto em cor real do dia).",
      "- capitais: quadro com as principais capitais (máxima, mínima, chuva).",
      "- previsao: \"cidade\" = qualquer cidade do Brasil (ex.: Contagem); mostra 5 dias com máxima, mínima e chance de chuva.", "");
  }
  if (r.wikipedia?.length) { L.push(`## ${s++}. CONTEXTO (Wikipédia)`); r.wikipedia.forEach((w) => L.push(`- ${w.titulo}: ${w.texto}`)); L.push(""); }
  const lim = [...(r.avisos || [])];
  if (!r.fatos?.length) lim.push("Nenhuma frase com número foi extraída das matérias: trate os números das manchetes com cuidado e mande-os para \"checar\".");
  if (lim.length) { L.push(`## ${s++}. LIMITES DESTA PESQUISA`); lim.forEach((x) => L.push(`- ${x}`)); L.push(""); }
  L.push("Com base nisso, escreva o roteiro no formato JSON combinado, incluindo o campo \"youtube\".");
  return L.join("\n");
}

if (process.argv[1] && process.argv[1].endsWith("pesquisa.mjs")) {
  const [reqFile] = process.argv.slice(2);
  if (!reqFile) { console.error("uso: node scripts/pesquisa.mjs pesquisas/req_<id>.json"); process.exit(2); }
  const req = JSON.parse(readFileSync(reqFile, "utf8"));
  const id = String(req.id || basename(reqFile).replace(/^req_|\.json$/g, "")).replace(/[^\w-]/g, "").slice(0, 40);
  const res = await pesquisar(req.tema, req.dias, id);
  writeFileSync(join(dirname(reqFile), `res_${id}.json`), JSON.stringify(res, null, 2));
  console.log(`pesquisa "${res.tema}": ${res.noticias.length} manchetes, ${res.materias.length} matérias, ${res.fatos.length} fatos, ${res.wikipedia.length} verbetes, cripto=${!!res.mercado}, economia=${!!res.economia}, ativos=${res.ativos.length}, avisos=${res.avisos.length}`);
}
