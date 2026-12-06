#!/usr/bin/env node
/* Pesquisa sem chave de API: Google Notícias (RSS), Wikipédia (pt), CoinGecko (sem chave) e Fear & Greed.
 * Uso: node scripts/pesquisa.mjs pesquisas/req_<id>.json  → grava pesquisas/res_<id>.json
 * Cada fonte é independente: se uma falhar, as outras seguem e o motivo vai em `avisos`. */
import { readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const UA = "ReelsStudio/1.0 (pesquisa educativa; github.com/digitalrobertlima/reels-studio)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const avisos = [];

async function getText(url, { tries = 3, timeout = 15000, json = false } = {}) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA, Accept: json ? "application/json" : "*/*" }, signal: AbortSignal.timeout(timeout) });
      if (r.status === 429 || r.status >= 500) { last = new Error("HTTP " + r.status); await sleep(2500 * (i + 1)); continue; }
      if (!r.ok) throw new Error("HTTP " + r.status);
      return json ? await r.json() : await r.text();
    } catch (e) { last = e; await sleep(1200 * (i + 1)); }
  }
  throw last;
}

const decode = (s) => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/<[^>]+>/g, "").trim();
const tag = (x, t) => { const m = x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)); return m ? decode(m[1]) : ""; };

async function noticias(tema, dias) {
  const q = encodeURIComponent(`${tema} when:${dias}d`);
  const xml = await getText(`https://news.google.com/rss/search?q=${q}&hl=pt-BR&gl=BR&ceid=BR:pt-419`);
  const itens = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => {
    const x = m[1], fonte = tag(x, "source"); let titulo = tag(x, "title");
    if (fonte && titulo.endsWith(" - " + fonte)) titulo = titulo.slice(0, -(fonte.length + 3));
    const d = new Date(tag(x, "pubDate"));
    return { titulo, fonte, data: isNaN(d) ? null : d.toISOString().slice(0, 10), link: tag(x, "link") };
  }).filter((n) => n.titulo && !/previs[aã]o de pre[cç]o|price prediction|\b20\d\d\s*[-–]\s*20\d\d\b/i.test(n.titulo)); // SEO de "previsão" não é notícia
  const vistos = new Set();
  return itens.filter((n) => { const k = n.titulo.toLowerCase().slice(0, 60); if (vistos.has(k)) return false; vistos.add(k); return true; })
    .sort((a, b) => String(b.data).localeCompare(String(a.data))).slice(0, 10);
}

async function wikipedia(tema) {
  const s = await getText(`https://pt.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(tema)}&srlimit=3&format=json&origin=*`, { json: true });
  const out = [];
  for (const hit of (s?.query?.search || []).slice(0, 2)) {
    try {
      const d = await getText(`https://pt.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(hit.title.replace(/ /g, "_"))}`, { json: true, tries: 2 });
      if (d?.extract && d.type !== "disambiguation") out.push({ titulo: d.title, texto: d.extract.slice(0, 900), link: d.content_urls?.desktop?.page || "" });
    } catch (e) { avisos.push(`wikipédia (${hit.title}): ${e.message}`); }
  }
  return out;
}

async function mercado(tema) {
  const b = (n) => (n == null ? null : Math.round(n * 100) / 100);
  const norm = (x) => String(x).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  // procura cada palavra do tema (até 4) e só aceita moeda cujo id, nome ou símbolo seja EXATAMENTE essa palavra; fica a de maior ranking
  const palavras = [...new Set(norm(tema).split(/[^a-z0-9]+/).filter((w) => w.length >= 3))].slice(0, 4);
  let coin = null;
  for (const w of palavras) {
    try {
      const s = await getText(`https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(w)}`, { json: true });
      for (const c of s?.coins || []) {
        if ([c.id, c.name, c.symbol].some((x) => norm(x) === w) && c.market_cap_rank && (!coin || c.market_cap_rank < coin.market_cap_rank)) coin = c;
      }
    } catch (e) { avisos.push(`mercado (${w}): ${e.message}`); }
    await sleep(500);
  }
  if (!coin) return null;
  const c = await getText(`https://api.coingecko.com/api/v3/coins/${coin.id}?localization=false&tickers=false&community_data=false&developer_data=false`, { json: true });
  const m = c.market_data || {};
  return {
    id: coin.id, nome: c.name, simbolo: String(c.symbol || "").toUpperCase(), ranking: c.market_cap_rank,
    preco_brl: b(m.current_price?.brl), preco_usd: b(m.current_price?.usd),
    var24h: b(m.price_change_percentage_24h), var7d: b(m.price_change_percentage_7d), var30d: b(m.price_change_percentage_30d), var1a: b(m.price_change_percentage_1y),
    mcap_usd: m.market_cap?.usd ?? null, maxima_historica_usd: b(m.ath?.usd), data_maxima: m.ath_date?.usd?.slice(0, 10) || null,
    fonte: `https://www.coingecko.com/pt/moedas/${coin.id}`,
    conferencia: await conferir(String(c.symbol || "").toUpperCase(), m.current_price?.usd),
  };
}

/* 2ª e 3ª fontes independentes: Coinbase (preço) e CoinPaprika (preço e variações). */
async function conferir(sym, usd) {
  const out = { ok: null };
  try { const cb = await getText(`https://api.coinbase.com/v2/prices/${sym}-USD/spot`, { json: true, tries: 2 }); out.coinbase_usd = Number(cb?.data?.amount) || null; } catch (e) { avisos.push(`coinbase: ${e.message}`); }
  try {
    const list = await getText(`https://api.coinpaprika.com/v1/search?q=${encodeURIComponent(sym)}&c=currencies&limit=5`, { json: true, tries: 2 });
    const cur = (list?.currencies || []).find((x) => String(x.symbol).toUpperCase() === sym && x.rank) || null;
    if (cur) {
      const t = await getText(`https://api.coinpaprika.com/v1/tickers/${cur.id}`, { json: true, tries: 2 });
      const q = t?.quotes?.USD || {};
      Object.assign(out, { paprika_usd: q.price ?? null, paprika_var24h: q.percent_change_24h ?? null, paprika_var7d: q.percent_change_7d ?? null, paprika_var30d: q.percent_change_30d ?? null });
    }
  } catch (e) { avisos.push(`coinpaprika: ${e.message}`); }
  const refs = [out.coinbase_usd, out.paprika_usd].filter((x) => Number.isFinite(x) && x > 0);
  if (refs.length && usd) { out.diferenca_max_pct = Math.round(Math.max(...refs.map((r) => Math.abs(usd - r) / r * 100)) * 100) / 100; out.ok = out.diferenca_max_pct <= 3; }
  return out;
}

async function medo() {
  const d = await getText("https://api.alternative.me/fng/?limit=1", { json: true, tries: 2 });
  const x = d?.data?.[0]; return x ? { valor: Number(x.value), classe: x.value_classification } : null;
}

/** Pesquisa completa de um tema (usada pelo app e pelo roteiro automático). */
export async function pesquisar(tema0, dias0 = 30, id = "") {
  avisos.length = 0;
  const tema = String(tema0 || "").replace(/\s+/g, " ").trim().slice(0, 120);
  const dias = [1, 7, 30, 90, 365].includes(Number(dias0)) ? Number(dias0) : 30;
  if (tema.length < 2) throw new Error("tema vazio");
  const res = { id, tema, dias, gerado_em: new Date().toISOString(), noticias: [], wikipedia: [], mercado: null, sentimento: null, avisos: [...avisos] };
  const tarefas = {
    noticias: async () => (res.noticias = await noticias(tema, dias)),
    wikipedia: async () => (res.wikipedia = await wikipedia(tema)),
    mercado: async () => (res.mercado = await mercado(tema)),
    sentimento: async () => (res.sentimento = res.mercado || /cripto|bitcoin|crypto|ethereum|btc|eth/i.test(tema) ? await medo() : null),
  };
  for (const [nome, fn] of Object.entries(tarefas)) {
    try { await fn(); } catch (e) { avisos.push(`${nome}: ${e.message}`); console.error(nome, e.message); }
    await sleep(600);
  }
  res.avisos = [...avisos];
  res.ok = res.noticias.length > 0 || res.wikipedia.length > 0 || !!res.mercado;
  return res;
}

/** Texto do briefing (o mesmo que o app copia para a IA roteirista). */
export function briefing(r) {
  const n = (v) => (v == null ? "—" : Number(v).toLocaleString("pt-BR", { maximumFractionDigits: Math.abs(v) >= 100 ? 0 : 2 }));
  const L = [`BRIEFING DE PESQUISA — tema: ${r.tema} (gerado em ${r.gerado_em}, notícias dos últimos ${r.dias} dias)`,
    "REGRAS: use SOMENTE estes fatos para números, datas e afirmações sobre o presente; preço e variação SEMPRE por token {{moeda:campo}}; nada de promessa de ganho.", ""];
  const m = r.mercado;
  if (m) {
    const w = [["24 horas", m.var24h], ["7 dias", m.var7d], ["30 dias", m.var30d], ["1 ano", m.var1a]].filter(([, v]) => v != null);
    const big = w.length ? w.reduce((a, b) => (Math.abs(b[1]) > Math.abs(a[1]) ? b : a)) : null;
    L.push(`## Mercado — ${m.nome} (${m.simbolo}), CoinGecko${m.conferencia?.ok ? ", conferido com Coinbase e CoinPaprika" : ""}`,
      `- Preço: R$ ${n(m.preco_brl)} / US$ ${n(m.preco_usd)}`, `- Variação: 24h ${m.var24h}% · 7d ${m.var7d}% · 30d ${m.var30d}% · 1 ano ${m.var1a}%`,
      ...(big ? [`- MOVIMENTO QUE CONTA A HISTÓRIA: ${big[1]}% em ${big[0]} (é este que o vídeo deve mostrar).`] : []),
      `- Máxima histórica: US$ ${n(m.maxima_historica_usd)}${m.data_maxima ? " em " + m.data_maxima : ""}`,
      `- Tokens: {{${m.id}:preco_brl}} {{${m.id}:preco_usd}} {{${m.id}:var24h}} {{${m.id}:var7d}} {{${m.id}:var30d}} {{${m.id}:var1a}} (sufixo _abs = sem sinal)`, "");
  }
  if (r.sentimento) L.push(`## Humor do mercado: Medo e Ganância ${r.sentimento.valor} (${r.sentimento.classe})`, "");
  if (r.noticias?.length) { L.push("## Notícias (data · fonte · manchete)"); r.noticias.forEach((x) => L.push(`- ${x.data} · ${x.fonte} · ${x.titulo}`)); L.push(""); }
  if (r.wikipedia?.length) { L.push("## Contexto (Wikipédia)"); r.wikipedia.forEach((w) => L.push(`- ${w.titulo}: ${w.texto}`)); }
  return L.join("\n");
}

if (process.argv[1] && process.argv[1].endsWith("pesquisa.mjs")) {
  const [reqFile] = process.argv.slice(2);
  if (!reqFile) { console.error("uso: node scripts/pesquisa.mjs pesquisas/req_<id>.json"); process.exit(2); }
  const req = JSON.parse(readFileSync(reqFile, "utf8"));
  const id = String(req.id || basename(reqFile).replace(/^req_|\.json$/g, "")).replace(/[^\w-]/g, "").slice(0, 40);
  const res = await pesquisar(req.tema, req.dias, id);
  writeFileSync(join(dirname(reqFile), `res_${id}.json`), JSON.stringify(res, null, 2));
  console.log(`pesquisa "${res.tema}": ${res.noticias.length} notícias, ${res.wikipedia.length} verbetes, mercado=${!!res.mercado}, avisos=${res.avisos.length}`);
}
