/*
 * MERCADO AO VIVO — lê o livro de ordens e os negócios DIRETO da corretora, no próprio celular (sem servidor).
 * Monta os dados no formato do layout "aovivo" (templates/live.js), grava trechos e escreve a narração do vídeo por regras
 * (sem IA: os números são os de verdade, do momento da gravação).
 * Testado: Binance (data-api.binance.vision) e Kraken aceitam leitura direto do navegador.
 */
(function () {
  "use strict";
  const BIN = "https://data-api.binance.vision/api/v3";
  const FONTES = {
    "binance-usdt": { nome: "Binance", par: "BTC-USDT", moeda: "USD", prefixo: "US$ ", rotulo: "Dólar · Binance (BTC/USDT)", tipo: "binance", sym: "BTCUSDT", limite: 2500, cada: 3600, perto: { limite: 1000, cada: 1600 }, longe: { limite: 5000, cada: 4000 } },
    "binance-brl": { nome: "Binance", par: "BTC-BRL", moeda: "BRL", prefixo: "R$ ", rotulo: "Reais · Binance (BTC/BRL)", tipo: "binance", sym: "BTCBRL", limite: 1000, cada: 2500 },
    "kraken-usd": { nome: "Kraken", par: "BTC-USD", moeda: "USD", prefixo: "US$ ", rotulo: "Dólar · Kraken (BTC/USD)", tipo: "kraken", cada: 2000 },
  };
  const ZOOM = { perto: 0.0006, medio: 0.0012, longe: 0.003 }; // tamanho de cada faixa da escada (fração do preço)
  const N = 6; // faixas guardadas de cada lado (a escada mostra 5)
  const br = (v, c = 0) => Number(v).toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
  const getJ = async (u) => { const r = await fetch(u, { cache: "no-store" }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); };
  const nice = (x, lista) => lista.reduce((m, v) => (Math.abs(Math.log(v / x)) < Math.abs(Math.log(m / x)) ? v : m), lista[0]);
  const PASSOS = (() => { const a = []; for (let e = -2; e <= 5; e++) for (const m of [1, 2, 2.5, 5]) a.push(m * 10 ** e); return a; })();
  const UNIDS = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 5, 10, 20, 50, 100];

  /* ---------- adaptadores das corretoras ---------- */
  const AD = {
    binance: {
      async livro(F) { const d = await getJ(`${BIN}/depth?symbol=${F.sym}&limit=${F.limite}`); return { bids: d.bids.map((x) => [+x[0], +x[1]]), asks: d.asks.map((x) => [+x[0], +x[1]]) }; },
      async negocios(F, st) {
        const d = await getJ(st.from ? `${BIN}/aggTrades?symbol=${F.sym}&fromId=${st.from}&limit=1000` : `${BIN}/aggTrades?symbol=${F.sym}&limit=300`);
        if (d.length) st.from = d[d.length - 1].a + 1;
        return d.map((x) => [x.T, +x.p, +x.q, x.m ? -1 : 1]); // m = comprador era o "parado" → quem agrediu foi o vendedor
      },
      async hist30(F) { const k = await getJ(`${BIN}/klines?symbol=${F.sym}&interval=1m&limit=31`); return k.map((x) => [x[0], +x[9], +x[5] - +x[9]]); },
    },
    kraken: {
      async livro() { const d = await getJ("https://api.kraken.com/0/public/Depth?pair=XBTUSD&count=500"); const r = Object.values(d.result)[0]; return { bids: r.bids.map((x) => [+x[0], +x[1]]), asks: r.asks.map((x) => [+x[0], +x[1]]) }; },
      async negocios(F, st) {
        const d = await getJ(`https://api.kraken.com/0/public/Trades?pair=XBTUSD${st.since ? `&since=${st.since}` : ""}`);
        const k = Object.keys(d.result).find((x) => x !== "last"); st.since = d.result.last;
        return d.result[k].map((x) => [Math.round(+x[2] * 1000), +x[0], +x[1], x[3] === "b" ? 1 : -1]);
      },
      async hist30() {
        const d = await getJ(`https://api.kraken.com/0/public/Trades?pair=XBTUSD&since=${(Date.now() - 31 * 60000) * 1e6}`);
        const k = Object.keys(d.result).find((x) => x !== "last"), m = new Map();
        for (const x of d.result[k]) { const t = Math.floor(+x[2] * 1000 / 60000) * 60000, c = m.get(t) || [t, 0, 0]; x[3] === "b" ? (c[1] += +x[1]) : (c[2] += +x[1]); m.set(t, c); }
        return [...m.values()].sort((a, b) => a[0] - b[0]);
      },
    },
  };

  /* ---------- sessão ao vivo ---------- */
  class Sessao {
    constructor(fonte, zoom) { this.F = FONTES[fonte] || FONTES["binance-usdt"]; if (this.F[zoom] && typeof this.F[zoom] === "object") this.F = { ...this.F, ...this.F[zoom] }; /* faixas pequenas: livro mais raso, atualiza mais rápido */ this.fonte = fonte; this.zoom = ZOOM[zoom] ? zoom : "medio"; this.on = false; this.erros = 0; this.onerro = null; this.st = {}; }
    async iniciar() {
      const F = this.F, A = AD[F.tipo];
      const L = await A.livro(F);
      const mid = (L.bids[0][0] + L.asks[0][0]) / 2;
      const passo = nice(mid * ZOOM[this.zoom], PASSOS);
      // cada bonequinho vale um "tanto redondo" de BTC: a maior faixa perto do preço fica com ~9 bonequinhos
      // a faixa típica fica com ~5 bonequinhos e a maior com no máximo ~15 (multidão de verdade, sem estourar a linha)
      const tmp = this.quadro(L, passo, 0), vis = [...tmp[3].slice(0, 5), ...tmp[4].slice(0, 5)].filter((v) => v > 0).sort((x, y) => x - y);
      const md = vis[vis.length >> 1] || 0.001, mx = vis[vis.length - 1] || 0.001;
      let ui = UNIDS.findIndex((u) => md / u <= 5.5); if (ui < 0) ui = UNIDS.length - 1;
      while (ui < UNIDS.length - 1 && mx / UNIDS[ui] > 15) ui++;
      const unidade = UNIDS[ui];
      this.t0 = Date.now();
      this.D = { par: F.par, moeda: F.moeda, prefixo: F.prefixo, fonte: F.nome, t0: this.t0, passo, unidade, q: [], n: [], m30: [], live: true };
      this.D.q.push(this.quadro(L, passo, 0));
      try { const h = await A.hist30(F); const agora = Math.floor(this.t0 / 60000) * 60000; this.D.m30 = h.filter((x) => x[0] < agora).slice(-30); this.histFim = agora; } catch { this.histFim = 0; }
      this.on = true;
      this.loopLivro(); this.loopNeg();
      return this.D;
    }
    parar() { this.on = false; clearTimeout(this.tL); clearTimeout(this.tN); }
    quadro(L, passo, dt) {
      const bb = L.bids[0][0], ba = L.asks[0][0], mid = (bb + ba) / 2, c = Math.floor(mid / passo);
      const a = new Array(N).fill(0), b = new Array(N).fill(0), h = [0, 0];
      const topoA = L.asks[L.asks.length - 1][0], fundoB = L.bids[L.bids.length - 1][0];
      for (const [p, q] of L.asks) { const k = Math.floor(p / passo) - c; if (k === 0) h[0] += q; else if (k >= 1 && k <= N) a[k - 1] += q; }
      for (const [p, q] of L.bids) { const k = c - Math.floor(p / passo); if (k === 0) h[1] += q; else if (k >= 1 && k <= N) b[k - 1] += q; }
      // só faixas que o livro cobre por inteiro (senão a última pareceria vazia)
      let na = N; while (na > 0 && topoA < (c + na + 1) * passo) na--;
      let nb = N; while (nb > 0 && fundoB > (c - nb) * passo) nb--;
      const r3 = (v) => Math.round(v * 1000) / 1000;
      return [dt, Math.round(mid * 100) / 100, c, a.slice(0, na).map(r3), b.slice(0, nb).map(r3), h.map(r3)];
    }
    async loopLivro() {
      if (!this.on) return;
      const t = Date.now();
      try { const L = await AD[this.F.tipo].livro(this.F); this.D.q.push(this.quadro(L, this.D.passo, Date.now() - this.t0)); this.erros = 0; }
      catch (e) { if (++this.erros >= 3 && this.onerro) this.onerro(e); }
      if (this.on) this.tL = setTimeout(() => this.loopLivro(), Math.max(400, this.F.cada - (Date.now() - t)));
    }
    async loopNeg() {
      if (!this.on) return;
      try {
        const lst = await AD[this.F.tipo].negocios(this.F, this.st), n = this.D.n, t0 = this.t0;
        const ini = Math.min(this.histFim || t0, t0) ; // negócios desde o fim do histórico de 30 min
        for (const [T, p, q, lado] of lst) {
          if (T < ini || (this.ultT && T < this.ultT - 5000)) continue;
          const dt = T - t0, last = n[n.length - 1];
          // junta negócios do mesmo lado em janelas de 250 ms (leve no celular, igual no vídeo)
          if (last && last[3] === lado && Math.floor(last[0] / 250) === Math.floor(dt / 250)) { const qq = last[2] + q; last[1] = Math.round(((last[1] * last[2] + p * q) / qq) * 100) / 100; last[2] = Math.round(qq * 1e5) / 1e5; }
          else n.push([dt, p, Math.round(q * 1e5) / 1e5, lado]);
        }
        if (lst.length) this.ultT = lst[lst.length - 1][0];
      } catch (e) { /* tenta de novo no próximo ciclo */ }
      if (this.on) this.tN = setTimeout(() => this.loopNeg(), 1500);
    }
  }

  /* ---------- recorte gravado (vira a cena do vídeo) ---------- */
  function recortar(D, ts, te) {
    const q = D.q.filter((x) => x[0] >= ts - 1 && x[0] <= te).map((x) => [x[0] - ts, x[1], x[2], x[3], x[4], x[5]]);
    if (!q.length) { const j = D.q.filter((x) => x[0] <= ts).pop(); if (j) q.push([0, j[1], j[2], j[3], j[4], j[5]]); }
    const t0 = D.t0 + ts, minIni = Math.floor(t0 / 60000) * 60000;
    // histórico dos 30 min ANTES da gravação, por minuto cheio; os negócios do minuto em andamento entram com tempo negativo
    const m = new Map((D.m30 || []).map((x) => [x[0], [x[0], x[1], x[2]]]));
    const hf = (D.m30 || []).reduce((a, x) => Math.max(a, x[0] + 60000), 0);
    for (const x of D.n) { const e = D.t0 + x[0]; if (e >= minIni || e < hf) continue; const k = Math.floor(e / 60000) * 60000, c = m.get(k) || [k, 0, 0]; x[3] > 0 ? (c[1] += x[2]) : (c[2] += x[2]); m.set(k, c); }
    const m30 = [...m.values()].filter((x) => x[0] < minIni && x[0] >= minIni - 30 * 60000).sort((a, b) => a[0] - b[0]).map((x) => [x[0], Math.round(x[1] * 1e4) / 1e4, Math.round(x[2] * 1e4) / 1e4]);
    const n = D.n.filter((x) => D.t0 + x[0] >= minIni && x[0] <= te).map((x) => [x[0] - ts, x[1], x[2], x[3]]);
    return { par: D.par, moeda: D.moeda, prefixo: D.prefixo, fonte: D.fonte, t0, passo: D.passo, unidade: D.unidade, q, n, m30 };
  }

  /* ---------- narração por regras (números de verdade) ---------- */
  const moedaNome = (D) => (D.moeda === "BRL" ? "reais" : "dólares");
  const precoFala = (D, p) => `${br(Math.round(p))} ${moedaNome(D)}`;
  const btcFala = (v) => (Math.abs(v - 0.5) < 1e-9 ? "meio bitcoin" : v >= 1.95 ? `${br(v, v >= 10 || Number.isInteger(v) ? 0 : 1)} bitcoins` : v >= 0.95 ? `${br(v, 1)} bitcoin` : `${br(v, v >= 0.1 ? 2 : 3)} bitcoin`);
  const quandoFala = (ms) => {
    const d = new Date(ms), z = { timeZone: "America/Sao_Paulo" };
    const dia = d.toLocaleString("pt-BR", { ...z, day: "numeric" }), mes = d.toLocaleString("pt-BR", { ...z, month: "long" });
    const h = +d.toLocaleString("pt-BR", { ...z, hour: "2-digit", hour12: false }), mi = +d.toLocaleString("pt-BR", { ...z, minute: "2-digit" });
    return { dia: `${dia} de ${mes}`, hora: mi ? `${h} horas e ${mi}` : `${h} horas`, curta: d.toLocaleString("pt-BR", { ...z, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) };
  };
  function leitura(R) {
    const L = window.RS_LIVE, q = R.q, j = q.length - 1, fr = q[j], w = L.paredoes(R, j);
    const soma = (a) => a.slice(0, 5).reduce((s, x) => s + x, 0), lc = soma(fr[4]), lv = soma(fr[3]), pLivro = lc + lv ? Math.round((lc / (lc + lv)) * 100) : 50;
    const ag = L.agressao(R, q[j][0]), tot = ag.c + ag.v, pAg = tot ? Math.round((ag.c / tot) * 100) : 50;
    const ev = L.eventos(R).filter((e) => e.t >= 0 && e.t <= fr[0] && e.tipo !== "pressao");
    const vies = (pAg >= 55 ? 1 : pAg <= 45 ? -1 : 0) + (pLivro >= 58 ? 1 : pLivro <= 42 ? -1 : 0);
    return { fr, w, pLivro, pAg, ag, ev, vies, p0: q[0][1] };
  }
  function cenasLivro(R, { titulo = "Livro *ao vivo*", abertura = true, curto = false } = {}) {
    const z = leitura(R), Q = quandoFala(R.t0), u = R.unidade, cs = R.passo < 1 ? 2 : 0;
    const wv = z.w.venda && { p: window.RS_LIVE.precoDe(R, z.w.venda.b, "venda"), v: z.w.venda.v };
    const wc = z.w.compra && { p: window.RS_LIVE.precoDe(R, z.w.compra.b, "compra"), v: z.w.compra.v };
    const partes = [];
    partes.push(abertura ? `Hoje, ${Q.dia}, às ${Q.hora}, o Bitcoin está em ${precoFala(R, z.p0)}. Esse é o livro de ordens ao vivo, na ${R.fonte}: cada bonequinho é ${btcFala(u)}. Em cima, quem quer vender; embaixo, quem quer comprar.`
      : `Agora, o livro de ordens ao vivo, gravado às ${Q.hora}, na ${R.fonte}. Cada bonequinho é ${btcFala(u)}: em cima, quem quer vender; embaixo, quem quer comprar.`);
    if (wv) partes.push(`O maior paredão de venda está em ${precoFala(R, wv.p)}, com ${btcFala(wv.v)}: é onde o preço costuma travar.`);
    if (wc) partes.push(`${wv ? "Do lado da compra, o" : "O"} apoio mais forte está em ${precoFala(R, wc.p)}, com ${btcFala(wc.v)}.`);
    if (!wv && !wc) partes.push("Agora não tem nenhum paredão forte perto do preço: o livro está espalhado.");
    partes.push(`Perto do preço, ${z.pLivro >= 50 ? z.pLivro : 100 - z.pLivro} por cento das ordens são de ${z.pLivro >= 50 ? "compra" : "venda"}.`);
    // o que aconteceu durante a gravação (no máximo 2 acontecimentos, sem repetir)
    const PR = { rompeu: 3, sumiu: 3, baleia: 2, parede: 1 }, vistos = new Set();
    const ev = [...z.ev].sort((a, b) => PR[b.tipo] - PR[a.tipo] || b.qtd - a.qtd).filter((e) => { const k = e.tipo + e.b; if (vistos.has(k)) return false; vistos.add(k); return true; }).slice(0, 2);
    const falaEv = (e) => ({
      parede: `apareceu um paredão de ${e.lado} em ${precoFala(R, e.preco)}, com ${btcFala(e.qtd)}`,
      sumiu: `cancelaram ${btcFala(e.qtd)} de ${e.lado} em ${precoFala(R, e.preco)}`,
      rompeu: e.lado === "venda" ? `os compradores atravessaram o paredão de ${precoFala(R, e.preco)}` : `os vendedores romperam o apoio de ${precoFala(R, e.preco)}`,
      baleia: `entrou um negócio grande: ${btcFala(e.qtd)} de uma vez, ${e.lado === "compra" ? "comprador" : "vendedor"} com pressa`,
    }[e.tipo]);
    if (ev.length) partes.push(`Durante a gravação, ${ev.map(falaEv).join(", e ")}.${ev.some((e) => e.tipo === "sumiu") ? " Paredão que some do nada pode ser blefe." : ""}`);
    const cena1 = { layout: "aovivo", title: titulo, text: partes.join(" "), dados: R };
    const domC = z.pAg >= 50, pct = domC ? z.pAg : 100 - z.pAg;
    const cena2 = { layout: "big-stat", value: String(pct), suffix: "%", label: `dos negócios com pressa nos últimos 30 min foram de *${domC ? "compra" : "venda"}*`,
      text: `E nos últimos 30 minutos, quem fechou negócio com pressa foram os ${domC ? "compradores" : "vendedores"}: ${pct} por cento de ${btcFala(z.ag.c + z.ag.v)} negociados${R.fonte ? ` na ${R.fonte}` : ""}.` };
    const teto = wv ? br(wv.p, cs) : null, piso = wc ? br(wc.p, cs) : null;
    const resumo = z.vies >= 2 ? "Compradores com mais pressa e mais ordens de compra no livro: a pressão agora é compradora."
      : z.vies <= -2 ? "Vendedores com mais pressa e mais ordens de venda no livro: a pressão agora é vendedora."
      : "Um lado agride, o outro segura: o mercado está indeciso neste momento.";
    const cena3 = { layout: "hook-title", title: teto && piso ? `Teto *${teto}* · piso ${piso}` : teto ? `Teto em *${teto}*` : piso ? `Piso em *${piso}*` : "Livro *equilibrado*",
      text: `Resumindo: ${teto || piso ? `${teto ? `barreira em cima, em ${precoFala(R, wv.p)}` : "sem barreira forte em cima"}${piso ? `, e apoio embaixo, em ${precoFala(R, wc.p)}` : ", e sem apoio forte embaixo"}` : "sem paredões fortes perto do preço, o caminho está aberto para os dois lados"}. ${resumo} Isso é a foto do momento, não é recomendação. Segue o Guru para ver o livro todo dia.` };
    // no "24 h + macro + livro" o vídeo já é longo: a pressa dos últimos 30 min entra na fala do livro (o painel mostra as barras)
    if (!abertura || curto) { cena1.text += ` Nos últimos 30 minutos, ${pct} por cento dos negócios com pressa foram de ${domC ? "compra" : "venda"}.`; return { cenas: [cena1, cena3], z, Q }; }
    return { cenas: [cena1, cena2, cena3], z, Q };
  }
  function jobLivro(R, base, opts = {}) {
    const { cenas, Q } = cenasLivro(R, opts);
    const preco = br(Math.round(R.q[0][1]));
    return {
      ...base, title: `Livro de ordens do Bitcoin ao vivo · ${Q.curta}`, thumb_text: "O livro do Bitcoin *agora*", intro: false, format: "9:16",
      youtube: { titulo: `Bitcoin a ${R.prefixo.trim()} ${preco}: o livro de ordens AO VIVO (${Q.curta}) #shorts`, descricao: `Livro de ordens do Bitcoin gravado ao vivo em ${Q.curta} (${R.fonte}, ${R.par.replace("-", "/")}). Cada bonequinho = ${br(R.unidade, 3).replace(/,?0+$/, "")} BTC. Paredões de compra e venda, ordens canceladas e negócios fechados em tempo real.\n\nIsso é registro e educação, não recomendação de investimento.\n\n#bitcoin #livrodeordens #cripto` },
      scenes: cenas,
    };
  }

  const instrucoesMacro = (Q, formato) => `Este roteiro é só a PRIMEIRA PARTE do vídeo: o que aconteceu com o Bitcoin nas últimas 24 horas e o contexto macro (dólar, juros, bolsas, notícias que mexeram no preço). Use a data de hoje (${Q.dia}). NÃO faça cena de livro de ordens nem de liquidez: o livro de ordens AO VIVO, gravado às ${Q.hora}, entra sozinho no fim. A última cena deve preparar a passagem, por exemplo: "e agora, olha o livro de ordens ao vivo".${formato === "9:16" ? " Nesta parte use no máximo 35 segundos (até 90 palavras e 6 cenas)." : " Nesta parte use de 2 a 3 minutos (300 a 450 palavras), com 3 ou 4 capítulos."}`;
  window.RS_FEED = { FONTES, ZOOM, Sessao, recortar, cenasLivro, jobLivro, quandoFala, instrucoesMacro };
})();
