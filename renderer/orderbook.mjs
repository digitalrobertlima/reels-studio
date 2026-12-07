/* LIVRO DE ORDENS e REGIÕES DE LIQUIDEZ com dados REAIS (APIs públicas, sem chave), buscados na hora do render.
 *   buscarLivro({ par: "BTC-BRL" | "BTC-USD", faixa: 2 })  → quem quer comprar × quem quer vender perto do preço
 *   buscarLiquidez({ par, faixa: 8, modo: "livro" | "volume", periodo })
 *       "livro"  = paredões de ordens por faixa de preço (onde o preço tende a "bater e voltar")
 *       "volume" = perfil de volume: faixas de preço onde MAIS se negociou no período (regiões de liquidez histórica)
 * Fontes: Mercado Bitcoin (BTC em reais), Coinbase + Kraken (BTC em dólares; somados), Yahoo Finance (perfil de volume). */
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getJSON(url, tries = 3) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(20000) });
      if (r.status === 429 || r.status >= 500) { last = new Error("HTTP " + r.status); await sleep(2000 * (i + 1)); continue; }
      if (!r.ok) throw new Error("HTTP " + r.status);
      return await r.json();
    } catch (e) { last = e; await sleep(1000 * (i + 1)); }
  }
  throw last;
}
const num = (x) => Number(x);
const lado = (arr) => (arr || []).map((l) => [num(l[0] ?? l.price), num(l[1] ?? l.amount ?? l.size)]).filter(([p, q]) => p > 0 && q > 0);

async function mercadoBitcoin() {
  const d = await getJSON("https://api.mercadobitcoin.net/api/v4/BTC-BRL/orderbook?limit=1000");
  return { bids: lado(d.bids), asks: lado(d.asks), fonte: "Mercado Bitcoin" };
}
async function coinbase() {
  const d = await getJSON("https://api.exchange.coinbase.com/products/BTC-USD/book?level=2");
  return { bids: lado(d.bids), asks: lado(d.asks), fonte: "Coinbase" };
}
async function kraken() {
  const d = await getJSON("https://api.kraken.com/0/public/Depth?pair=XBTUSD&count=500");
  const r = d?.result && Object.values(d.result)[0]; if (!r) throw new Error("Kraken sem livro");
  return { bids: lado(r.bids), asks: lado(r.asks), fonte: "Kraken" };
}
async function dolarReal() {
  const d = await getJSON("https://query1.finance.yahoo.com/v8/finance/chart/BRL%3DX?range=1d&interval=1h");
  const v = d?.chart?.result?.[0]?.meta?.regularMarketPrice; if (!(v > 0)) throw new Error("sem cotação do dólar"); return v;
}

/** Livro consolidado do par. BRL: Mercado Bitcoin (reserva: livro em dólar convertido, avisado na fonte). USD: Coinbase + Kraken somados. */
async function livroDoPar(par) {
  const brl = /BRL/i.test(par);
  if (brl) {
    try { const b = await mercadoBitcoin(); if (b.bids.length && b.asks.length) return { ...b, moeda: "BRL", prefixo: "R$ " }; } catch (e) { console.log("[livro] Mercado Bitcoin:", e.message); }
    const [u, fx] = await Promise.all([livroDoPar("BTC-USD"), dolarReal()]);
    const conv = (a) => a.map(([p, q]) => [p * fx, q]);
    return { bids: conv(u.bids), asks: conv(u.asks), moeda: "BRL", prefixo: "R$ ", fonte: `${u.fonte} (convertido a R$ ${fx.toFixed(2).replace(".", ",")})` };
  }
  const got = (await Promise.allSettled([coinbase(), kraken()])).filter((x) => x.status === "fulfilled").map((x) => x.value).filter((b) => b.bids.length && b.asks.length);
  if (!got.length) throw new Error("nenhuma corretora respondeu");
  return { bids: got.flatMap((b) => b.bids), asks: got.flatMap((b) => b.asks), moeda: "USD", prefixo: "US$ ", fonte: got.map((b) => b.fonte).join(" + ") };
}

function resumo(L, faixa) {
  const bestBid = Math.max(...L.bids.map((x) => x[0])), bestAsk = Math.min(...L.asks.filter((x) => x[0] > bestBid * 0.98).map((x) => x[0]));
  const mid = (bestBid + bestAsk) / 2, lo = mid * (1 - faixa / 100), hi = mid * (1 + faixa / 100);
  const B = L.bids.filter(([p]) => p >= lo && p <= mid), A = L.asks.filter(([p]) => p <= hi && p >= mid);
  const soma = (a) => a.reduce((s, [, q]) => s + q, 0), valor = (a) => a.reduce((s, [p, q]) => s + p * q, 0);
  return { mid, bestBid, bestAsk, lo, hi, B, A, compra: { btc: soma(B), valor: valor(B), ordens: B.length }, venda: { btc: soma(A), valor: valor(A), ordens: A.length } };
}
function baldes(B, A, lo, hi, n) {
  const w = (hi - lo) / n, out = Array.from({ length: n }, (_, i) => ({ p0: lo + i * w, p1: lo + (i + 1) * w, bid: 0, ask: 0 }));
  for (const [p, q] of B) { const i = Math.floor((p - lo) / w); if (out[i]) out[i].bid += q; }
  for (const [p, q] of A) { const i = Math.min(n - 1, Math.floor((p - lo) / w)); if (out[i]) out[i].ask += q; }
  return out;
}
const r4 = (x) => +x.toFixed(4);

export async function buscarLivro({ par = "BTC-BRL", faixa = 2 } = {}) {
  faixa = Math.max(0.3, Math.min(10, Number(faixa) || 2));
  const L = await livroDoPar(par), R = resumo(L, faixa);
  if (!R.B.length || !R.A.length) throw new Error("livro vazio perto do preço");
  const bk = baldes(R.B, R.A, R.lo, R.hi, 20);
  const top = (k) => bk.filter((b) => b[k] > 0).sort((a, b) => b[k] - a[k]).slice(0, 2).map((b) => ({ preco: Math.round((b.p0 + b.p1) / 2), btc: r4(b[k]) }));
  // ESCADA DE PREÇOS: 4 regiões acima (quem quer VENDER) e 4 abaixo (quem quer COMPRAR), cada uma com o BTC real parado ali
  const N = 4, w = (R.hi - R.mid) / N, linhas = [];
  for (let i = N - 1; i >= 0; i--) { const p0 = R.mid + i * w, p1 = p0 + w, a = R.A.filter(([p]) => p >= p0 && p < p1 + (i === N - 1 ? 1e-9 : 0)); linhas.push({ lado: "venda", p0: Math.round(p0), p1: Math.round(p1), btc: r4(a.reduce((x, [, q]) => x + q, 0)), valor: Math.round(a.reduce((x, [p, q]) => x + p * q, 0)), ordens: a.length }); }
  for (let i = 0; i < N; i++) { const p1 = R.mid - i * w, p0 = p1 - w, b = R.B.filter(([p]) => p > p0 - (i === N - 1 ? 1e-9 : 0) && p <= p1); linhas.push({ lado: "compra", p0: Math.round(p0), p1: Math.round(p1), btc: r4(b.reduce((x, [, q]) => x + q, 0)), valor: Math.round(b.reduce((x, [p, q]) => x + p * q, 0)), ordens: b.length }); }
  const maxRow = Math.max(...linhas.map((l) => l.btc));
  const UNIDS = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000];
  const unidade = UNIDS.find((u) => maxRow / u <= 13) || 1000;
  for (const l of linhas) l.bonecos = Math.round(l.btc / unidade);
  const iv = linhas.reduce((m, l, i) => (l.lado === "venda" && l.btc > (linhas[m]?.lado === "venda" ? linhas[m].btc : -1) ? i : m), 0);
  const ic = linhas.reduce((m, l, i) => (l.lado === "compra" && l.btc > (linhas[m]?.lado === "compra" ? linhas[m].btc : -1) ? i : m), N);
  linhas[iv].paredao = true; linhas[ic].paredao = true;
  return { tipo: "livro", linhas, unidade, par: L.moeda === "BRL" ? "BTC-BRL" : "BTC-USD", moeda: L.moeda, prefixo: L.prefixo, fonte: L.fonte, faixa, quando: Date.now(),
    preco: Math.round(R.mid), spread: +(R.bestAsk - R.bestBid).toFixed(2),
    compra: { btc: r4(R.compra.btc), valor: Math.round(R.compra.valor), ordens: R.compra.ordens }, venda: { btc: r4(R.venda.btc), valor: Math.round(R.venda.valor), ordens: R.venda.ordens },
    paredoes: { compra: top("bid"), venda: top("ask") } };
}

async function perfilVolume(par, periodo) {
  const DIAS = { "30d": 30, "90d": 90, "6m": 182, "1a": 365, "2a": 730, "5a": 1826 };
  const dias = DIAS[periodo] || 365, brl = /BRL/i.test(par);
  const p2 = Math.floor(Date.now() / 1000), p1 = p2 - dias * 86400;
  const d = await getJSON(`https://query1.finance.yahoo.com/v8/finance/chart/${brl ? "BTC-BRL" : "BTC-USD"}?period1=${p1}&period2=${p2}&interval=1d`);
  const r = d?.chart?.result?.[0]; if (!r) throw new Error("sem dados de volume");
  const q = r.indicators?.quote?.[0] || {};
  const rows = (r.timestamp || []).map((t, i) => ({ h: q.high?.[i], l: q.low?.[i], c: q.close?.[i], v: q.volume?.[i] })).filter((x) => x.h > 0 && x.l > 0 && x.v > 0);
  if (rows.length < 20) throw new Error("poucos dias com volume");
  const lo = Math.min(...rows.map((x) => x.l)), hi = Math.max(...rows.map((x) => x.h)), n = 28, w = (hi - lo) / n;
  const out = Array.from({ length: n }, (_, i) => ({ p0: lo + i * w, p1: lo + (i + 1) * w, vol: 0 }));
  // o volume de cada dia é espalhado entre a mínima e a máxima do dia
  for (const x of rows) { const a = Math.floor((x.l - lo) / w), b = Math.min(n - 1, Math.floor((x.h - lo) / w)); const k = b - a + 1; for (let i = a; i <= b; i++) out[i].vol += x.v / k; }
  const preco = rows.at(-1).c;
  return { baldes: out, preco, prefixo: brl ? "R$ " : "US$ ", moeda: brl ? "BRL" : "USD", fonte: "Yahoo Finance (volume diário)", periodo, ini: r.timestamp[0] * 1000, fim: Date.now() };
}

export async function buscarLiquidez({ par = "BTC-USD", faixa = 8, modo = "livro", periodo = "1a" } = {}) {
  if (modo === "volume") {
    const P = await perfilVolume(par, periodo);
    const mx = Math.max(...P.baldes.map((b) => b.vol));
    const ord = [...P.baldes].sort((a, b) => b.vol - a.vol);
    const poc = ord[0], regioes = ord.slice(0, 3).map((b) => ({ de: Math.round(b.p0), ate: Math.round(b.p1), forca: +(b.vol / mx).toFixed(3) }));
    return { tipo: "liquidez", modo, ...P, niveis: P.baldes.map((b) => ({ p: Math.round((b.p0 + b.p1) / 2), compra: +(b.vol / mx).toFixed(4), venda: 0 })), preco: Math.round(P.preco), poc: Math.round((poc.p0 + poc.p1) / 2), regioes, quando: Date.now() };
  }
  faixa = Math.max(1, Math.min(15, Number(faixa) || 8));
  const L = await livroDoPar(par), R = resumo(L, faixa);
  const bk = baldes(R.B, R.A, R.lo, R.hi, 26);
  // o livro sempre fica mais grosso colado no preço; os PAREDÕES que interessam são os de mais longe (≥ 1,2% do preço)
  const longe = (b) => Math.abs((b.p0 + b.p1) / 2 / R.mid - 1) >= 0.012;
  const mx = Math.max(...bk.filter(longe).map((b) => Math.max(b.bid, b.ask)), 0) || Math.max(...bk.map((b) => Math.max(b.bid, b.ask))) || 1;
  const paredao = (k) => bk.filter((b) => b[k] > 0 && longe(b)).sort((a, b) => b[k] - a[k]).slice(0, 2).map((b) => ({ preco: Math.round((b.p0 + b.p1) / 2), btc: r4(b[k]) }));
  return { tipo: "liquidez", modo: "livro", par: L.moeda === "BRL" ? "BTC-BRL" : "BTC-USD", moeda: L.moeda, prefixo: L.prefixo, fonte: L.fonte, faixa, quando: Date.now(), preco: Math.round(R.mid),
    niveis: bk.map((b) => ({ p: Math.round((b.p0 + b.p1) / 2), compra: +Math.min(1, b.bid / mx).toFixed(4), venda: +Math.min(1, b.ask / mx).toFixed(4), btc_compra: r4(b.bid), btc_venda: r4(b.ask) })),
    paredoes: { compra: paredao("bid"), venda: paredao("ask") }, compra: { btc: r4(R.compra.btc) }, venda: { btc: r4(R.venda.btc) } };
}

/** Preenche sc.dados das cenas "livro" e "liquidez". Cena sem dados vira título (nunca inventa número). */
export async function resolveLivros(job, { log = console.log } = {}) {
  for (const sc of job.scenes || []) {
    if (sc.layout !== "livro" && sc.layout !== "liquidez") continue;
    try {
      sc.dados = sc.layout === "livro" ? await buscarLivro({ par: sc.par, faixa: sc.faixa }) : await buscarLiquidez({ par: sc.par, faixa: sc.faixa, modo: sc.modo, periodo: sc.periodo });
      log(`${sc.layout} ${sc.dados.par || sc.par || ""} (${sc.dados.fonte}): preço ${sc.dados.preco}`);
    } catch (e) { log(`${sc.layout}: ${e.message} — a cena vira título`); sc.layout = "hook-title"; sc.title = sc.title || "Livro de ordens"; delete sc.dados; }
  }
}
