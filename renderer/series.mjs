/* Séries históricas REAIS para o layout "grafico" (resolvidas na hora do render, sem chave).
 *   "serie": "bitcoin" | "ethereum" | "solana" | qualquer id da CoinGecko (preço em US$; "bitcoin:brl" em R$)
 *            "selic" | "ipca" | "cdi" | "dolar" | "euro" | "ibovespa" | "ouro" | "petroleo" | "sp500" | "nasdaq" | "PETR4" (ações da B3) | "AAPL"
 *   "periodo": "24h" | "7d" | "30d" | "90d" | "6m" | "ano" (desde 1º de janeiro) | "1a" | "2a" | "5a" | "10a" | "max"
 * Fontes: CoinGecko (cripto até 1 ano), Yahoo Finance (cripto longa, ações, índices, câmbio, commodities), Banco Central (SGS).
 *   "indicador" (opcional): "media200" | "media50" | "medias" (50 e 200, com cruzamentos) | "media200s" (200 semanas) | "mayer" | "queda" (capitulação:
 *            distância da máxima histórica) | "rsi" | "volatilidade" | "log" (preço em escala logarítmica). Calculados com dados DIÁRIOS reais.
 * O resultado vai em scene.dados = { pts: [[ms, valor]...], unidade, prefixo, sufixo, casas, fonte, nome, ini, fim, var_pct, min, max }. */
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getJSON(url, tries = 3) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(20000) });
      if (r.status === 429 || r.status >= 500) { last = new Error("HTTP " + r.status); await sleep(2500 * (i + 1)); continue; }
      if (!r.ok) throw new Error("HTTP " + r.status);
      return await r.json();
    } catch (e) { last = e; await sleep(1200 * (i + 1)); }
  }
  throw last;
}
const diasNoAno = () => { const d = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" })); return Math.max(2, Math.ceil((d - new Date(d.getFullYear(), 0, 1)) / 864e5)); };
// apelidos dos períodos ("24 horas", "hoje", "no ano", "ytd", "desde o início do ano"…)
export function periodoDe(p) {
  const x = String(p || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  if (/^(24 ?h|1d|hoje|24 horas|1 dia|dia)$/.test(x)) return "24h";
  if (/^(ano|ytd|no ano|este ano|desde o inicio do ano|desde janeiro|2026)$/.test(x)) return "ano";
  if (/^(semana|7 dias|1 semana)$/.test(x)) return "7d";
  if (/^(mes|30 dias|1 mes)$/.test(x)) return "30d";
  if (/^(tudo|maximo|historia|toda a historia|max)$/.test(x)) return "max";
  return x || "1a";
}
const DIAS = { "24h": 1, get ano() { return diasNoAno(); }, "7d": 7, "30d": 30, "1m": 30, "90d": 90, "3m": 90, "6m": 182, "1a": 365, "12m": 365, "2a": 730, "3a": 1095, "5a": 1826, "10a": 3652, max: 99999 };
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

const YAHOO = { ibovespa: ["^BVSP", "Ibovespa", "", " pts"], ouro: ["GC=F", "Ouro (onça)", "US$ ", ""], petroleo: ["BZ=F", "Petróleo Brent", "US$ ", ""], prata: ["SI=F", "Prata (onça)", "US$ ", ""],
  sp500: ["^GSPC", "S&P 500", "", " pts"], "s&p500": ["^GSPC", "S&P 500", "", " pts"], nasdaq: ["^IXIC", "Nasdaq", "", " pts"], dowjones: ["^DJI", "Dow Jones", "", " pts"],
  ftse: ["^FTSE", "FTSE 100 (Reino Unido)", "", " pts"], dax: ["^GDAXI", "DAX (Alemanha)", "", " pts"], cac: ["^FCHI", "CAC 40 (França)", "", " pts"], eurostoxx: ["^STOXX50E", "Euro Stoxx 50", "", " pts"],
  nikkei: ["^N225", "Nikkei (Japão)", "", " pts"], hangseng: ["^HSI", "Hang Seng (Hong Kong)", "", " pts"], xangai: ["000001.SS", "Xangai (China)", "", " pts"], kospi: ["^KS11", "Kospi (Coreia)", "", " pts"],
  sensex: ["^BSESN", "Sensex (Índia)", "", " pts"], asx: ["^AXJO", "ASX 200 (Austrália)", "", " pts"], merval: ["^MERV", "Merval (Argentina)", "", " pts"], "ipc-mexico": ["^MXX", "IPC (México)", "", " pts"], tsx: ["^GSPTSE", "TSX (Canadá)", "", " pts"],
  ibex: ["^IBEX", "IBEX 35 (Espanha)", "", " pts"], ftsemib: ["FTSEMIB.MI", "FTSE MIB (Itália)", "", " pts"],
  dolar: ["BRL=X", "Dólar", "R$ ", ""], euro: ["EURBRL=X", "Euro", "R$ ", ""] };
const BCB = { selic: [432, "Selic (meta)", "", "% a.a."], ipca: [13522, "IPCA em 12 meses", "", "%"], cdi: [4389, "CDI", "", "% a.a."], desemprego: [24369, "Desemprego", "", "%"] };

function reduzir(pts, n = 160) {
  if (pts.length <= n) return pts;
  const out = [], passo = (pts.length - 1) / (n - 1);
  for (let i = 0; i < n; i++) out.push(pts[Math.round(i * passo)]);
  // garante máxima e mínima reais na série reduzida
  for (const alvo of [pts.reduce((a, b) => (b[1] > a[1] ? b : a)), pts.reduce((a, b) => (b[1] < a[1] ? b : a))]) if (!out.includes(alvo)) out.push(alvo);
  return out.sort((a, b) => a[0] - b[0]);
}

async function yahoo(sym, dias, per) {
  if (per === "24h" || per === "ano") {
    const d = await getJSON(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=${per === "24h" ? "1d" : "ytd"}&interval=${per === "24h" ? "5m" : "1d"}`);
    const r = d?.chart?.result?.[0]; if (!r) throw new Error("sem dados");
    let pts = (r.timestamp || []).map((t, i) => [t * 1000, r.indicators?.quote?.[0]?.close?.[i]]).filter(([, v]) => Number.isFinite(v));
    if (per === "24h" && pts.length < 10) return yahoo(sym, 2, "");
    if (Number.isFinite(r.meta?.regularMarketPrice) && pts.length) pts.push([Math.max(pts.at(-1)[0] + 1, (r.meta.regularMarketTime || 0) * 1000), r.meta.regularMarketPrice]);
    return { pts, moeda: r.meta?.currency };
  }
  const range = dias <= 2 ? "2d" : dias <= 7 ? "7d" : dias <= 31 ? "1mo" : dias <= 92 ? "3mo" : dias <= 183 ? "6mo" : dias <= 366 ? "1y" : dias <= 731 ? "2y" : dias <= 1827 ? "5y" : dias <= 3653 ? "10y" : "max";
  const interval = dias <= 2 ? "15m" : dias <= 7 ? "1h" : dias <= 366 ? "1d" : dias <= 1827 ? "1wk" : "1mo";
  const d = await getJSON(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=${range}&interval=${interval}`);
  const r = d?.chart?.result?.[0]; if (!r) throw new Error("sem dados");
  const pts = (r.timestamp || []).map((t, i) => [t * 1000, r.indicators?.quote?.[0]?.close?.[i]]).filter(([, v]) => Number.isFinite(v));
  if (Number.isFinite(r.meta?.regularMarketPrice) && pts.length) pts.push([Math.max(pts.at(-1)[0] + 1, (r.meta.regularMarketTime || 0) * 1000), r.meta.regularMarketPrice]);
  return { pts, moeda: r.meta?.currency };
}
async function coingecko(id, vs, dias) {
  const d = await getJSON(`https://api.coingecko.com/api/v3/coins/${encodeURIComponent(id)}/market_chart?vs_currency=${vs}&days=${Math.min(365, dias)}`);
  return (d.prices || []).filter(([, v]) => Number.isFinite(v));
}
async function bcb(cod, dias) {
  const fmt = (t) => new Date(t).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const ini = Date.now() - Math.min(dias, 3650) * 864e5;
  const d = await getJSON(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.${cod}/dados?formato=json&dataInicial=${fmt(ini)}&dataFinal=${fmt(Date.now())}`);
  return d.map((x) => { const [dd, mm, aa] = x.data.split("/"); return [Date.UTC(+aa, +mm - 1, +dd, 12), Number(String(x.valor).replace(",", "."))]; }).filter(([t, v]) => Number.isFinite(v) && t <= Date.now() + 864e5);
}


/* ======================= INDICADORES DE MERCADO (matemática com dados diários reais) ======================= */
const IND = {
  media200: { aq: 230, nome: "média de 200 dias" }, media50: { aq: 60, nome: "média de 50 dias" }, medias: { aq: 230, nome: "médias de 50 e 200 dias" },
  media200s: { aq: 1430, nome: "média de 200 semanas" }, mayer: { aq: 230, nome: "Múltiplo de Mayer" }, queda: { aq: 99999, nome: "distância da máxima histórica" },
  rsi: { aq: 60, nome: "RSI (14 dias)" }, volatilidade: { aq: 60, nome: "volatilidade de 30 dias" }, log: { aq: 0, nome: "escala logarítmica" },
};
const ALIAS_IND = { mm200: "media200", "200d": "media200", ma200: "media200", mm50: "media50", ma50: "media50", "50e200": "medias", cruzamento: "medias", "golden-cross": "medias", "cruz-dourada": "medias",
  "200semanas": "media200s", mm200s: "media200s", "200w": "media200s", "multiplo-de-mayer": "mayer", capitulacao: "queda", drawdown: "queda", "queda-da-maxima": "queda", ifr: "rsi", vol: "volatilidade", logaritmico: "log" };
export const indicadorDe = (x) => { const k = norm(x).replace(/\s+/g, "-"); return IND[k] ? k : ALIAS_IND[k] || ALIAS_IND[k.replace(/-/g, "")] || null; };

function simboloYahoo(raw) {
  const s = norm(raw).replace(/\s+/g, "");
  if (YAHOO[s]) return { sym: YAHOO[s][0], nome: YAHOO[s][1], prefixo: YAHOO[s][2], sufixo: YAHOO[s][3] };
  if (/^[A-Z]{4}\d{1,2}$/i.test(raw) && /\d$/.test(raw)) return { sym: raw.toUpperCase() + ".SA", nome: raw.toUpperCase(), prefixo: "R$ ", sufixo: "" };
  const [id, vs0] = s.split(":"), vs = vs0 === "brl" ? "BRL" : "USD";
  const simb = { bitcoin: "BTC", btc: "BTC", ethereum: "ETH", eth: "ETH", solana: "SOL", ripple: "XRP", xrp: "XRP", cardano: "ADA", dogecoin: "DOGE", binancecoin: "BNB", litecoin: "LTC", tron: "TRX", chainlink: "LINK", polkadot: "DOT", avalanche: "AVAX", "avalanche-2": "AVAX" }[id];
  const nomes = { BTC: "Bitcoin", ETH: "Ethereum", SOL: "Solana", XRP: "XRP", ADA: "Cardano", DOGE: "Dogecoin", BNB: "BNB", LTC: "Litecoin", TRX: "Tron", LINK: "Chainlink", DOT: "Polkadot", AVAX: "Avalanche" };
  if (simb) return { sym: `${simb}-${vs}`, nome: nomes[simb], prefixo: vs === "BRL" ? "R$ " : "US$ ", sufixo: "" };
  if (/^[A-Z]{1,5}$/.test(raw)) return { sym: raw, nome: raw, prefixo: "US$ ", sufixo: "" };
  return null;
}
async function diario(sym, dias) {
  const p2 = Math.floor(Date.now() / 1000), p1 = dias >= 99999 ? 0 : p2 - Math.ceil(dias * 86400);
  const d = await getJSON(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?period1=${p1}&period2=${p2}&interval=1d`);
  const r = d?.chart?.result?.[0]; if (!r) throw new Error("sem dados diários");
  const pts = (r.timestamp || []).map((t, i) => [t * 1000, r.indicators?.quote?.[0]?.close?.[i]]).filter(([, v]) => Number.isFinite(v) && v > 0);
  if (Number.isFinite(r.meta?.regularMarketPrice) && pts.length && (r.meta.regularMarketTime || 0) * 1000 > pts.at(-1)[0] + 3600e3) pts.push([(r.meta.regularMarketTime) * 1000, r.meta.regularMarketPrice]);
  return pts;
}
const sma = (v, n) => { const o = new Array(v.length).fill(null); let s = 0; for (let i = 0; i < v.length; i++) { s += v[i]; if (i >= n) s -= v[i - n]; if (i >= n - 1) o[i] = s / n; } return o; };
function rsi(v, n = 14) { const o = new Array(v.length).fill(null); let g = 0, l = 0; for (let i = 1; i < v.length; i++) { const d = v[i] - v[i - 1], up = Math.max(0, d), dn = Math.max(0, -d); if (i <= n) { g += up / n; l += dn / n; if (i === n) o[i] = 100 - 100 / (1 + g / (l || 1e-9)); } else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; o[i] = 100 - 100 / (1 + g / (l || 1e-9)); } } return o; }
function vol(v, n = 30, anual = 365) { const o = new Array(v.length).fill(null); const r = v.map((x, i) => (i ? Math.log(x / v[i - 1]) : 0)); for (let i = n; i < v.length; i++) { const w = r.slice(i - n + 1, i + 1), m = w.reduce((a, b) => a + b, 0) / n; o[i] = Math.sqrt(w.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1) * anual) * 100; } return o; }
/** índices para reduzir várias séries alinhadas de uma vez (mantém máximo e mínimo da principal) */
function reduzirIdx(vals, n = 170) {
  if (vals.length <= n) return vals.map((_, i) => i);
  const set = new Set(); const passo = (vals.length - 1) / (n - 1); for (let i = 0; i < n; i++) set.add(Math.round(i * passo));
  let iM = 0, im = 0; vals.forEach((x, i) => { if (x > vals[iM]) iM = i; if (x < vals[im]) im = i; }); set.add(iM); set.add(im);
  return [...set].sort((a, b) => a - b);
}
const fmtN = (v, c = 0) => v.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });

export async function buscarIndicador(serie0, periodo0 = "1a", ind) {
  const dias = DIAS[norm(periodo0)] || 365, I = IND[ind];
  const Y = simboloYahoo(String(serie0 || "").trim()); if (!Y) throw new Error(`indicador "${ind}" precisa de cripto, ação, índice ou câmbio (não de taxa do BC)`);
  const all = await diario(Y.sym, Math.min(99999, ind === "queda" ? 99999 : dias + I.aq));
  if (all.length < 40) throw new Error("poucos dados diários");
  const T = all.map((p) => p[0]), C = all.map((p) => p[1]), cripto = /-(USD|BRL)$/.test(Y.sym);
  const corte = dias >= 99999 ? T[0] : Date.now() - dias * 864e5;
  let i0 = T.findIndex((t) => t >= corte); if (i0 < 0) i0 = 0;
  const base = { nome: `${Y.nome} · ${I.nome}`, ativo: Y.nome, fonte: "Yahoo Finance (cálculo diário)", periodo: norm(periodo0) || "1a", indicador: ind, gerado: Date.now() };
  const precoFmt = { prefixo: Y.prefixo, sufixo: Y.sufixo };
  let main, sobre = [], faixas = [], zonas = [], marcos = [], pill = null, fmt = precoFmt, casas = null, log = false;
  const ult = C.length - 1;
  if (["media200", "media50", "medias", "media200s", "log"].includes(ind)) {
    main = C;
    const add = (n, nome, cls) => { const m = sma(C, n); sobre.push({ nome, cls, v: m }); return m; };
    if (ind === "media200" || ind === "medias") add(200, "média 200 dias", "ma200");
    if (ind === "media50" || ind === "medias") add(50, "média 50 dias", "ma50");
    if (ind === "media200s") add(1400, "média 200 semanas", "ma200");
    if (ind === "medias") { // cruzamentos: dourado (50 cruza 200 para cima) e da morte (para baixo)
      const a = sobre.find((o) => o.cls === "ma50").v, b = sobre.find((o) => o.cls === "ma200").v;
      for (let i = Math.max(i0, 1); i <= ult; i++) if (a[i] != null && b[i] != null && a[i - 1] != null && b[i - 1] != null) {
        if (a[i - 1] <= b[i - 1] && a[i] > b[i]) marcos.push({ t: T[i], texto: "cruz dourada", tom: "up" });
        if (a[i - 1] >= b[i - 1] && a[i] < b[i]) marcos.push({ t: T[i], texto: "cruz da morte", tom: "down" });
      }
      marcos = marcos.filter((m, k) => !k || m.t - marcos[k - 1].t > 25 * 864e5).slice(-3);
    }
    const m0 = sobre[0]?.v[ult];
    if (m0) { const dist = (C[ult] / m0 - 1) * 100; pill = { txt: `${dist >= 0 ? "▲" : "▼"} ${fmtN(Math.abs(dist), 1)}% ${dist >= 0 ? "acima" : "abaixo"} da ${sobre[0].nome.replace(" dias", "d").replace(" semanas", "s")}`, tone: dist >= 0 ? "up" : "down" }; }
    log = ind === "log" || (dias >= 1826 && Math.max(...C.slice(i0)) / Math.min(...C.slice(i0)) > 12);
    if (ind === "log") pill = null;
  } else if (ind === "mayer") {
    const m = sma(C, 200); main = C.map((c, i) => (m[i] ? c / m[i] : null));
    fmt = { prefixo: "", sufixo: "x" }; casas = 2;
    faixas = [{ v: 1, txt: "na média (1,0x)" }, ...(cripto ? [{ v: 2.4, txt: "euforia histórica (2,4x)" }, { v: 0.8, txt: "pessimismo (0,8x)" }] : [{ v: 1.2, txt: "esticado (1,2x)" }, { v: 0.85, txt: "barato (0,85x)" }])];
    const x = main[ult]; pill = { txt: `hoje ${fmtN(x, 2)}x · ${x >= 1 ? "acima" : "abaixo"} da média`, tone: x >= 1 ? "up" : "down" };
  } else if (ind === "queda") {
    let mx = 0; main = C.map((c) => { mx = Math.max(mx, c); return (c / mx - 1) * 100; });
    fmt = { prefixo: "", sufixo: "%" }; casas = 0;
    faixas = [{ v: 0, txt: "máxima histórica" }, ...(cripto ? [{ v: -50, txt: "−50%" }, { v: -75, txt: "capitulação (−75%)", lado: "direita" }] : [{ v: -20, txt: "mercado de baixa (−20%)" }])];
    zonas = cripto ? [{ de: -100, ate: -75, cls: "down" }] : [{ de: -100, ate: -20, cls: "down" }];
    // fundos de cada ciclo: menor valor entre uma máxima histórica e a próxima (só os fundos fundos)
    let iniCiclo = i0, fundo = null; const lim = cripto ? -60 : -18;
    for (let i = i0; i <= ult; i++) {
      if (main[i] >= -0.01) { if (fundo && fundo.v <= lim && T[fundo.i] - T[0] > 365 * 864e5) marcos.push({ t: T[fundo.i], texto: `fundo ${fmtN(fundo.v, 0)}%`, tom: "down", v: fundo.v }); fundo = null; iniCiclo = i; continue; }
      if (!fundo || main[i] < fundo.v) fundo = { i, v: main[i] };
    }
    if (fundo && fundo.v <= lim && ult - fundo.i > 20 && T[fundo.i] - T[0] > 365 * 864e5) marcos.push({ t: T[fundo.i], texto: `fundo ${fmtN(fundo.v, 0)}%`, tom: "down", v: fundo.v });
    marcos = marcos.slice(-4); // (fundos no 1º ano da série ficam de fora: a máxima de antes da série não é conhecida)
    const x = main[ult]; pill = { txt: x > -1 ? "na máxima histórica" : `hoje ${fmtN(Math.abs(x), 0)}% abaixo da máxima`, tone: x > -10 ? "up" : "down" };
  } else if (ind === "rsi") {
    main = rsi(C); fmt = { prefixo: "", sufixo: "" }; casas = 0;
    faixas = [{ v: 70, txt: "sobrecomprado (70)" }, { v: 30, txt: "sobrevendido (30)" }]; zonas = [{ de: 70, ate: 100, cls: "up" }, { de: 0, ate: 30, cls: "down" }];
    const x = main[ult]; pill = { txt: `hoje ${fmtN(x, 0)}${x >= 70 ? " · sobrecomprado" : x <= 30 ? " · sobrevendido" : " · neutro"}`, tone: x >= 70 ? "up" : x <= 30 ? "down" : "flat" };
  } else if (ind === "volatilidade") {
    main = vol(C, 30, cripto ? 365 : 252); fmt = { prefixo: "", sufixo: "% a.a." }; casas = 0;
    const x = main[ult], med = main.filter((v, i) => v != null && i >= i0).reduce((a, b, _, arr) => a + b / arr.length, 0);
    pill = { txt: `hoje ${fmtN(x, 0)}% · média ${fmtN(med, 0)}%`, tone: x > med ? "down" : "up" };
  }
  // recorta o período e reduz tudo alinhado
  const idx0 = []; for (let i = i0; i <= ult; i++) if (main[i] != null) idx0.push(i);
  if (idx0.length < 10) throw new Error("período curto demais para este indicador");
  const red = reduzirIdx(idx0.map((i) => main[i])).map((k) => idx0[k]);
  const pts = red.map((i) => [T[i], +main[i].toFixed(4)]);
  const over = sobre.map((o) => ({ nome: o.nome, cls: o.cls, pts: red.filter((i) => o.v[i] != null).map((i) => [T[i], +o.v[i].toFixed(4)]) })).filter((o) => o.pts.length > 3);
  const vals = pts.map((p) => p[1]).concat(...over.map((o) => o.pts.map((p) => p[1])));
  const ref = Math.max(...vals.map(Math.abs)), amp = Math.max(...vals) - Math.min(...vals);
  const max = pts.reduce((a, b) => (b[1] > a[1] ? b : a)), min = pts.reduce((a, b) => (b[1] < a[1] ? b : a));
  const mainPreco = fmt === precoFmt;
  return { ...base, ...fmt, unidade: "", casas: casas ?? (ref >= 1000 ? 0 : ref >= 10 ? (amp < 5 ? 2 : 1) : 2), pts, sobre: over, faixas, zonas, marcosAuto: marcos.filter((m) => m.t >= pts[0][0]),
    ini: pts[0], fim: pts.at(-1), max, min, log, pill, var_pct: mainPreco ? +(((pts.at(-1)[1] / pts[0][1]) - 1) * 100).toFixed(2) : null, var_pp: null, sem_extremos: !mainPreco };
}

/** Busca uma série. Lança erro se não conseguir. */
export async function buscarSerie(serie0, periodo0 = "1a", indicador = null) {
  const ind = indicador ? indicadorDe(indicador) : null;
  if (indicador && !ind) throw new Error(`indicador desconhecido: ${indicador}`);
  periodo0 = periodoDe(periodo0);
  if (ind) return buscarIndicador(serie0, periodo0 === "24h" ? "30d" : periodo0, ind);
  const per = periodo0, dias = DIAS[per] || 365;
  const raw = String(serie0 || "").trim(), s = norm(raw).replace(/\s+/g, "");
  let pts, nome, prefixo = "", sufixo = "", fonte, unidade = "";
  if (BCB[s]) {
    const [cod, n, p, su] = BCB[s];
    pts = await bcb(cod, Math.max(dias, s === "ipca" || s === "desemprego" ? 400 : dias));
    if (s === "ipca" || s === "desemprego") pts = pts.filter(([t]) => t >= Date.now() - dias * 864e5 - 40 * 864e5);
    nome = n; prefixo = p; sufixo = su; fonte = "Banco Central do Brasil";
  } else if (YAHOO[s]) {
    const [sym, n, p, su] = YAHOO[s];
    pts = (await yahoo(sym, dias, per)).pts; nome = n; prefixo = p; sufixo = su; fonte = "Yahoo Finance";
  } else if (/^[A-Z]{4}\d{1,2}$/.test(raw.toUpperCase()) && /\d$/.test(raw)) {
    const r = await yahoo(raw.toUpperCase() + ".SA", dias, per); pts = r.pts; nome = raw.toUpperCase(); prefixo = "R$ "; fonte = "Yahoo Finance";
  } else if (/^[A-Z]{1,5}$/.test(raw)) {
    const r = await yahoo(raw, dias, per); pts = r.pts; nome = raw; prefixo = r.moeda === "USD" ? "US$ " : ""; fonte = "Yahoo Finance";
  } else {
    // cripto: "bitcoin", "bitcoin:brl", "ethereum"…
    const [id, vs0] = s.split(":"), vs = vs0 === "brl" ? "brl" : "usd";
    prefixo = vs === "brl" ? "R$ " : "US$ ";
    const nomes = { bitcoin: "Bitcoin", ethereum: "Ethereum", solana: "Solana", ripple: "XRP", cardano: "Cardano", dogecoin: "Dogecoin", "binancecoin": "BNB" };
    nome = nomes[id] || id.charAt(0).toUpperCase() + id.slice(1);
    const simb = { bitcoin: "BTC", ethereum: "ETH", solana: "SOL", ripple: "XRP", cardano: "ADA", dogecoin: "DOGE", binancecoin: "BNB", litecoin: "LTC", tron: "TRX", chainlink: "LINK", polkadot: "DOT", avalanche: "AVAX", "avalanche-2": "AVAX" }[id];
    if (dias <= 365) { try { pts = await coingecko(id, vs, dias); fonte = "CoinGecko"; } catch {} }
    if (!pts || pts.length < 5) {
      if (!simb) throw new Error(`série desconhecida: ${raw}`);
      pts = (await yahoo(`${simb}-${vs.toUpperCase()}`, dias, per)).pts; fonte = "Yahoo Finance";
    }
  }
  if (!pts || pts.length < 3) throw new Error(`poucos dados para ${raw}`);
  pts = reduzir(pts);
  const vals = pts.map((p) => p[1]), ini = pts[0], fim = pts.at(-1);
  const max = pts.reduce((a, b) => (b[1] > a[1] ? b : a)), min = pts.reduce((a, b) => (b[1] < a[1] ? b : a));
  const amp = Math.max(...vals) - Math.min(...vals), ref = Math.max(...vals.map(Math.abs));
  const casas = ref >= 1000 ? 0 : ref >= 10 ? (amp < 5 ? 2 : 1) : 2;
  const taxa = !!BCB[s];
  return { pts: pts.map(([t, v]) => [Math.round(t), +v.toFixed(4)]), nome, prefixo, sufixo, unidade, casas, fonte, periodo: per || "1a", ini, fim, max, min, var_pct: taxa ? null : +(((fim[1] / ini[1]) - 1) * 100).toFixed(2), var_pp: taxa ? +(fim[1] - ini[1]).toFixed(2) : null, gerado: Date.now() };
}

/** Preenche scene.dados de todas as cenas "grafico" do job. Cena sem dados vira título (nunca inventa número). */
export async function resolveSeries(job, { log = console.log } = {}) {
  for (const sc of job.scenes || []) {
    if (sc.layout !== "grafico") continue;
    try { sc.dados = await buscarSerie(sc.serie, sc.periodo, sc.indicador); log(`gráfico "${sc.serie}"${sc.indicador ? ` [${sc.indicador}]` : ""} (${sc.periodo || "1a"}): ${sc.dados.pts.length} pontos de ${sc.dados.fonte}`); }
    catch (e) { log(`gráfico "${sc.serie}": ${e.message} — a cena vira título`); sc.layout = "hook-title"; sc.title = sc.title || sc.serie; delete sc.dados; }
  }
}
