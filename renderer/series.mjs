/* Séries históricas REAIS para o layout "grafico" (resolvidas na hora do render, sem chave).
 *   "serie": "bitcoin" | "ethereum" | "solana" | qualquer id da CoinGecko (preço em US$; "bitcoin:brl" em R$)
 *            "selic" | "ipca" | "cdi" | "dolar" | "euro" | "ibovespa" | "ouro" | "petroleo" | "sp500" | "nasdaq" | "PETR4" (ações da B3) | "AAPL"
 *   "periodo": "7d" | "30d" | "90d" | "6m" | "1a" | "2a" | "5a" | "10a" | "max"
 * Fontes: CoinGecko (cripto até 1 ano), Yahoo Finance (cripto longa, ações, índices, câmbio, commodities), Banco Central (SGS).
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
const DIAS = { "7d": 7, "30d": 30, "1m": 30, "90d": 90, "3m": 90, "6m": 182, "1a": 365, "12m": 365, "2a": 730, "3a": 1095, "5a": 1826, "10a": 3652, max: 99999 };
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

async function yahoo(sym, dias) {
  const range = dias <= 7 ? "7d" : dias <= 31 ? "1mo" : dias <= 92 ? "3mo" : dias <= 183 ? "6mo" : dias <= 366 ? "1y" : dias <= 731 ? "2y" : dias <= 1827 ? "5y" : dias <= 3653 ? "10y" : "max";
  const interval = dias <= 7 ? "1h" : dias <= 366 ? "1d" : dias <= 1827 ? "1wk" : "1mo";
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

/** Busca uma série. Lança erro se não conseguir. */
export async function buscarSerie(serie0, periodo0 = "1a") {
  const dias = DIAS[norm(periodo0)] || 365;
  const raw = String(serie0 || "").trim(), s = norm(raw).replace(/\s+/g, "");
  let pts, nome, prefixo = "", sufixo = "", fonte, unidade = "";
  if (BCB[s]) {
    const [cod, n, p, su] = BCB[s];
    pts = await bcb(cod, Math.max(dias, s === "ipca" || s === "desemprego" ? 400 : dias));
    if (s === "ipca" || s === "desemprego") pts = pts.filter(([t]) => t >= Date.now() - dias * 864e5 - 40 * 864e5);
    nome = n; prefixo = p; sufixo = su; fonte = "Banco Central do Brasil";
  } else if (YAHOO[s]) {
    const [sym, n, p, su] = YAHOO[s];
    pts = (await yahoo(sym, dias)).pts; nome = n; prefixo = p; sufixo = su; fonte = "Yahoo Finance";
  } else if (/^[A-Z]{4}\d{1,2}$/.test(raw.toUpperCase()) && /\d$/.test(raw)) {
    const r = await yahoo(raw.toUpperCase() + ".SA", dias); pts = r.pts; nome = raw.toUpperCase(); prefixo = "R$ "; fonte = "Yahoo Finance";
  } else if (/^[A-Z]{1,5}$/.test(raw)) {
    const r = await yahoo(raw, dias); pts = r.pts; nome = raw; prefixo = r.moeda === "USD" ? "US$ " : ""; fonte = "Yahoo Finance";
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
      pts = (await yahoo(`${simb}-${vs.toUpperCase()}`, dias)).pts; fonte = "Yahoo Finance";
    }
  }
  if (!pts || pts.length < 3) throw new Error(`poucos dados para ${raw}`);
  pts = reduzir(pts);
  const vals = pts.map((p) => p[1]), ini = pts[0], fim = pts.at(-1);
  const max = pts.reduce((a, b) => (b[1] > a[1] ? b : a)), min = pts.reduce((a, b) => (b[1] < a[1] ? b : a));
  const amp = Math.max(...vals) - Math.min(...vals), ref = Math.max(...vals.map(Math.abs));
  const casas = ref >= 1000 ? 0 : ref >= 10 ? (amp < 5 ? 2 : 1) : 2;
  const taxa = !!BCB[s];
  return { pts: pts.map(([t, v]) => [Math.round(t), +v.toFixed(4)]), nome, prefixo, sufixo, unidade, casas, fonte, periodo: norm(periodo0) || "1a", ini, fim, max, min, var_pct: taxa ? null : +(((fim[1] / ini[1]) - 1) * 100).toFixed(2), var_pp: taxa ? +(fim[1] - ini[1]).toFixed(2) : null, gerado: Date.now() };
}

/** Preenche scene.dados de todas as cenas "grafico" do job. Cena sem dados vira título (nunca inventa número). */
export async function resolveSeries(job, { log = console.log } = {}) {
  for (const sc of job.scenes || []) {
    if (sc.layout !== "grafico") continue;
    try { sc.dados = await buscarSerie(sc.serie, sc.periodo); log(`gráfico "${sc.serie}" (${sc.periodo || "1a"}): ${sc.dados.pts.length} pontos de ${sc.dados.fonte}`); }
    catch (e) { log(`gráfico "${sc.serie}": ${e.message} — a cena vira título`); sc.layout = "hook-title"; sc.title = sc.title || sc.serie; delete sc.dados; }
  }
}
