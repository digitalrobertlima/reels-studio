/* Dados ao vivo no momento do render (CoinGecko, sem chave).
 * No roteiro: {{bitcoin:preco_brl}}  {{ethereum:var24h}}  {{bitcoin:var7d_abs|3,1}}  (o que vem depois de | é o reserva se a busca falhar).
 * Campos: preco_brl, preco_usd, var24h, var7d, var30d, var1a, mcap_bi (bilhões de US$), maxima_usd. Sufixo _abs = sem sinal.
 * Em cena big-stat, "value": "{{bitcoin:preco_usd}}" vira o número ao vivo. */
const TOKEN = /\{\{\s*([a-z0-9-]+)\s*:\s*([a-z0-9_]+)\s*(?:\|([^}]*))?\}\}/gi;
const CAMPOS = ["preco_brl", "preco_usd", "var24h", "var7d", "var30d", "var1a", "mcap_bi", "maxima_usd"];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const hasToken = (s) => typeof s === "string" && /\{\{[^}]+\}\}/.test(s);

async function getJson(url, tries = 4) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": "ReelsStudio/1.0", Accept: "application/json" }, signal: AbortSignal.timeout(15000) });
      if (r.status === 429 || r.status >= 500) { last = new Error("HTTP " + r.status); await sleep(3000 * (i + 1)); continue; }
      if (!r.ok) throw new Error("HTTP " + r.status);
      return await r.json();
    } catch (e) { last = e; await sleep(1500 * (i + 1)); }
  }
  throw last;
}

export async function fetchCoins(ids) {
  const list = [...ids].join(",");
  const q = (cur) => `https://api.coingecko.com/api/v3/coins/markets?vs_currency=${cur}&ids=${encodeURIComponent(list)}&price_change_percentage=24h,7d,30d,1y`;
  const [usd, brl] = [await getJson(q("usd")), await getJson(q("brl"))];
  const out = {};
  for (const c of usd) {
    const b = brl.find((x) => x.id === c.id);
    out[c.id] = {
      simbolo: String(c.symbol || "").toUpperCase(),
      preco_usd: c.current_price, preco_brl: b?.current_price ?? null,
      var24h: c.price_change_percentage_24h_in_currency ?? c.price_change_percentage_24h,
      var7d: c.price_change_percentage_7d_in_currency, var30d: c.price_change_percentage_30d_in_currency, var1a: c.price_change_percentage_1y_in_currency,
      mcap_bi: c.market_cap != null ? c.market_cap / 1e9 : null, maxima_usd: c.ath,
    };
  }
  // Conferência: o preço precisa bater com uma 2ª fonte independente (Coinbase). Diferença > 3% = dado suspeito, não usa.
  for (const [id, d] of Object.entries(out)) {
    try {
      const cb = await getJson(`https://api.coinbase.com/v2/prices/${d.simbolo}-USD/spot`, 2);
      const ref = Number(cb?.data?.amount);
      if (Number.isFinite(ref) && ref > 0) {
        const dif = Math.abs(d.preco_usd - ref) / ref * 100;
        d.conferido = dif <= 3;
        console.log(`[dados] ${id}: CoinGecko US$ ${d.preco_usd} × Coinbase US$ ${ref} (diferença ${dif.toFixed(2)}%) · 24h ${d.var24h?.toFixed?.(2)}% · 7d ${d.var7d?.toFixed?.(2)}% · 30d ${d.var30d?.toFixed?.(2)}%`);
        if (!d.conferido) { console.log(`[dados] ${id}: fontes discordam — dado descartado`); delete out[id]; }
      }
    } catch (e) { console.log(`[dados] ${id}: Coinbase sem resposta (${e.message}); seguindo só com CoinGecko`); }
  }
  return out;
}

function raw(data, coin, campo) {
  const abs = campo.endsWith("_abs"), k = abs ? campo.slice(0, -4) : campo;
  if (!CAMPOS.includes(k)) throw new Error(`campo desconhecido "${campo}" (use: ${CAMPOS.join(", ")})`);
  const v = data?.[coin]?.[k];
  if (v == null || !Number.isFinite(Number(v))) return null;
  return abs ? Math.abs(Number(v)) : Number(v);
}

export function fmt(campo, n) {
  const k = campo.replace(/_abs$/, "");
  const pct = k.startsWith("var");
  const dec = pct ? 1 : Math.abs(n) >= 100 ? 0 : Math.abs(n) >= 1 ? 2 : 4;
  return n.toLocaleString("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
}

/** Troca os tokens do job (título, narração e todos os textos). Lança erro claro se faltar dado e não houver reserva. */
/* DATAS (registro histórico): {{hoje}} → "hoje, 7 de dezembro de 2026" · {{data}} → "7 de dezembro de 2026" · {{data_curta}} → "07/12/2026"
 * {{dia_semana}} → "segunda-feira" · {{hora}} → "16h" · {{mes}} → "dezembro" · {{ano}} → "2026" (horário de Brasília, na hora do render). */
const DATA_TOKEN = /\{\{\s*(hoje|data|data_curta|dia_semana|hora|mes|ano)\s*\}\}/gi;
export function datas(now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", hourCycle: "h23" }).formatToParts(now).map((x) => [x.type, x.value]));
  const dd = String(p.day).padStart(2, "0"), mm = String(new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", month: "2-digit" }).format(now));
  const data = `${p.day} de ${p.month} de ${p.year}`;
  return { hoje: `hoje, ${data}`, data, data_curta: `${dd}/${mm}/${p.year}`, dia_semana: p.weekday, hora: `${Number(p.hour)}h`, mes: p.month, ano: p.year };
}
const temData = (s) => typeof s === "string" && /\{\{\s*(hoje|data|data_curta|dia_semana|hora|mes|ano)\s*\}\}/i.test(s);

export async function resolveLive(job, { fetcher = fetchCoins, log = console.log } = {}) {
  // registro histórico: marca as cenas que usam dado ao vivo (ganham um selo com a data na tela) e troca as datas
  const D = datas();
  job.__agora = { data_curta: D.data_curta, hora: D.hora, data: D.data };
  for (const sc of job.scenes || []) if (["grafico", "livro", "liquidez", "aovivo"].includes(sc.layout) || [sc.text, sc.title, sc.label, String(sc.value ?? "")].some((x) => typeof x === "string" && /\{\{\s*[a-z0-9-]+\s*:\s*[a-z0-9_]+/i.test(x))) sc.__live = true; // só dado ao vivo (data sozinha não ganha selo)
  const walkD = (o) => { for (const k of Object.keys(o || {})) { if (k === "__agora") continue; if (typeof o[k] === "string" && temData(o[k])) o[k] = o[k].replace(DATA_TOKEN, (_, n, at, str) => { const v = D[n.toLowerCase()]; return at === 0 || /[.!?]\s*$/.test(str.slice(0, at)) ? v.charAt(0).toUpperCase() + v.slice(1) : v; }); else if (o[k] && typeof o[k] === "object") walkD(o[k]); } };
  walkD(job);
  const found = [];
  const walk = (o, fn) => { for (const k of Object.keys(o || {})) { if (typeof o[k] === "string") fn(o, k); else if (o[k] && typeof o[k] === "object") walk(o[k], fn); } };
  walk(job, (o, k) => { if (hasToken(o[k])) for (const m of o[k].matchAll(TOKEN)) found.push(m[1].toLowerCase()); });
  const tokensValue = (job.scenes || []).filter((s) => hasToken(s.value));
  for (const s of tokensValue) for (const m of s.value.matchAll(TOKEN)) found.push(m[1].toLowerCase());
  if (!found.length) return 0;
  const ids = new Set(found);
  let data = null, erro = null;
  try { data = await fetcher(ids); } catch (e) { erro = e.message; log(`dados ao vivo indisponíveis: ${e.message}`); }
  let n = 0;
  const sub = (s) => s.replace(TOKEN, (all, coin, campo, reserva) => {
    coin = coin.toLowerCase(); campo = campo.toLowerCase();
    const v = raw(data, coin, campo);
    if (v != null) { n++; return fmt(campo, v); }
    if (reserva != null && reserva.trim() !== "") { log(`reserva usada em ${coin}:${campo}`); return reserva.trim(); }
    throw new Error(`dado ao vivo "${coin}:${campo}" indisponível${erro ? " (" + erro + ")" : ""} e sem reserva — use {{${coin}:${campo}|valor}} no roteiro`);
  });
  const isVal = new Set(tokensValue);
  walk(job, (o, k) => { if (hasToken(o[k]) && !(k === "value" && isVal.has(o))) o[k] = sub(o[k]); });
  for (const s of tokensValue) {
    const m = [...s.value.matchAll(TOKEN)][0];
    const v = raw(data, m[1].toLowerCase(), m[2].toLowerCase());
    if (v != null) { s.value = v; n++; }
    else if (m[3] != null && Number.isFinite(Number(String(m[3]).replace(",", ".")))) s.value = Number(String(m[3]).replace(",", "."));
    else throw new Error(`dado ao vivo "${m[1]}:${m[2]}" indisponível e sem reserva`);
  }
  log(`dados ao vivo: ${n} valor(es) preenchidos (${[...ids].join(", ")})`);
  return n;
}
