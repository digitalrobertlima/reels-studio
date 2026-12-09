/*
 * LIVRO AO VIVO ("layout": "aovivo") — o mercado acontecendo na frente de quem assiste.
 *  · Escada de regiões de preço: acima do preço, a galera segurando ₿ para VENDER; abaixo, segurando dinheiro para COMPRAR.
 *    Cada bonequinho = uma quantidade fixa de BTC. Quando entra ordem nova, chega gente andando; quando cancelam, vão embora.
 *  · Faixa do preço: cada negócio fechado vira um aperto de mão com troca de ₿ por dinheiro (verde = comprador com pressa,
 *    vermelho = vendedor com pressa).
 *  · Paredões, paredões que SOMEM (blefe), paredões ROMPIDOS e negócios de BALEIA viram carimbos na escada.
 *  · Rodapé: quem agrediu mais nos últimos 30 minutos.
 * É uma função pura de (dados gravados, tempo): o MESMO desenho serve para a aba "Ao vivo" do app (os dados vão chegando)
 * e para o vídeo (os dados gravados são reproduzidos). No ao vivo, o Guru comenta em balões.
 *
 * sc.dados = { par, moeda, prefixo, fonte, t0 (epoch ms), passo (tamanho da faixa), unidade (BTC por boneco),
 *   q: [[dt, preco, c, [vendas c+1..], [compras c-1..], [vende_aqui, compra_aqui]], ...]   (c = floor(preco/passo))
 *   n: [[dt, preco, qtd, lado(1 = comprador agressivo, -1 = vendedor)], ...]
 *   m30: [[minuto_epoch, compra, venda], ...]   (agressão por minuto antes/ durante a gravação)
 *   live: true (só no app) }
 */
(function () {
  "use strict";
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const out3 = (p) => 1 - Math.pow(1 - p, 3);
  const back = (p) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
  const f = (n) => (+n).toFixed(1);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const br = (v, c = 0) => Number(v).toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
  const compact = (v) => (Math.abs(v) >= 1e9 ? `${br(v / 1e9, 1)} bi` : Math.abs(v) >= 1e6 ? `${br(v / 1e6, 1)} mi` : Math.abs(v) >= 1e4 ? `${br(v / 1e3, v >= 1e5 ? 0 : 1)} mil` : br(v, 0));
  const btc = (v) => `${br(v, v >= 100 ? 0 : v >= 10 ? 1 : v >= 1 ? 2 : 3)} BTC`;
  const hora = (ms) => new Date(ms).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  const casas = (passo) => (passo < 1 ? 2 : 0);
  const SVGNS = "http://www.w3.org/2000/svg";

  // geometria (viewBox 1000 x 1010)
  const RH = 54, PRH = 92, MID = 520, X0 = 300, DX = 30, PS = 0.56, SLOTS = 11, NR = 5;
  const yc = (d) => MID - d * RH - clamp(d, -1, 1) * (PRH - RH) / 2; // centro da linha a "d" faixas do preço (contínuo: a escada desliza)
  const HSX = [405, 540, 675]; // vagas de aperto de mão na faixa do preço

  /* ---------- leitura dos dados ---------- */
  function idxAt(q, t) { let lo = 0, hi = q.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (q[m][0] <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r; }
  function amt(fr, b) {
    const d = b - fr[2];
    if (d >= 1 && d <= fr[3].length) return { lado: "venda", v: fr[3][d - 1] };
    if (d <= -1 && -d <= fr[4].length) return { lado: "compra", v: fr[4][-d - 1] };
    if (d === 0) return { lado: "meio", v: 0 };
    return null;
  }
  const pessoas = (v, u) => (v > 0 ? Math.round(v / u) : 0);
  function median(a) { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; }
  function paredoes(D, j) {
    const fr = D.q[j]; if (!fr) return {};
    if (fr.__w) return fr.__w;
    const w = {};
    for (const [lado, arr, sinal] of [["venda", fr[3], 1], ["compra", fr[4], -1]]) {
      const vis = arr.slice(0, NR); if (!vis.length) continue;
      const mx = Math.max(...vis), k = vis.indexOf(mx), md = median(vis);
      // a maior multidão de cada lado vira PAREDÃO quando se destaca (≥ 1,5× a faixa típica); "forte" quando ≥ 2,2×
      if (mx >= Math.max(1.5 * md, 2 * D.unidade)) w[lado] = { b: fr[2] + sinal * (k + 1), v: mx, forte: mx >= 2.2 * md };
    }
    return (fr.__w = w);
  }
  const precoDe = (D, b, lado) => (lado === "venda" ? b * D.passo : (b + 1) * D.passo); // borda da faixa mais perto do preço

  /* ---------- eventos (o que o Guru comenta e os carimbos na escada) ---------- */
  function eventos(D) {
    const ev = (D.__ev = D.__ev || []), q = D.q, u = D.unidade, pf = D.prefixo, cs = casas(D.passo);
    D.__evJ = D.__evJ ?? 1;
    for (let j = D.__evJ; j < q.length; j++) {
      const fr = q[j], t = fr[0], w = paredoes(D, j), w1 = paredoes(D, j - 1), w2 = j >= 2 ? paredoes(D, j - 2) : {};
      for (const lado of ["venda", "compra"]) {
        // paredão novo
        if (w[lado] && w[lado].forte && j >= 2 && !(w1[lado] && w1[lado].b === w[lado].b) && !(w2[lado] && w2[lado].b === w[lado].b)) {
          const p = precoDe(D, w[lado].b, lado);
          ev.push({ t, tipo: "parede", lado, b: w[lado].b, qtd: w[lado].v, preco: p, curto: "🧱 NOVO PAREDÃO",
            texto: lado === "venda" ? `Apareceu um paredão de venda em ${pf}${br(p, cs)}: ${btc(w[lado].v)} esperando. O preço costuma travar aí.` : `Paredão de compra em ${pf}${br(p, cs)}: ${btc(w[lado].v)}. É um apoio: os vendedores costumam parar aí.` });
        }
        // paredão que estava lá: sumiu (cancelaram) ou foi rompido (o preço passou por ele)
        const antes = w1[lado]; if (!antes) continue;
        const firme = w2[lado] && w2[lado].b === antes.b;
        const a = amt(fr, antes.b), p = precoDe(D, antes.b, lado);
        const passou = lado === "venda" ? fr[2] >= antes.b : fr[2] <= antes.b;
        if (passou) ev.push({ t, tipo: "rompeu", lado, b: antes.b, qtd: antes.v, preco: p, curto: "💥 ROMPEU",
          texto: lado === "venda" ? `Os compradores atravessaram o paredão de ${pf}${br(p, cs)}! Quem queria vender ali foi engolido.` : `Os vendedores romperam o apoio de ${pf}${br(p, cs)}. A pressão agora é de venda.` });
        else if (firme && a && a.lado === lado && a.v <= antes.v * 0.4 && antes.v - a.v >= 3 * u) ev.push({ t, tipo: "sumiu", lado, b: antes.b, qtd: antes.v - a.v, preco: p, curto: "💨 SUMIU",
          texto: `Sumiu! Cancelaram ${btc(antes.v - a.v)} de ${lado} em ${pf}${br(p, cs)}. Paredão que some do nada pode ser blefe.` });
      }
    }
    D.__evJ = Math.max(D.__evJ, q.length);
    // negócios grandes e pressão de um lado só (a partir dos negócios)
    const n = D.n || [];
    D.__evN = D.__evN ?? 0;
    const grande = Math.max(8 * u, D.baleia || 0);
    for (let i = D.__evN; i < n.length; i++) {
      const [t, p, qq, lado] = n[i];
      if (qq >= grande) ev.push({ t, tipo: "baleia", lado: lado > 0 ? "compra" : "venda", b: Math.floor(p / D.passo), qtd: qq, preco: p, curto: "🐋 BALEIA",
        texto: `Negócio grande: ${btc(qq)} de uma vez a ${pf}${br(p, cs)}, ${lado > 0 ? "comprador" : "vendedor"} com pressa.` });
    }
    D.__evN = n.length;
    const tEnd = n.length ? n[n.length - 1][0] : 0;
    D.__pressT = D.__pressT ?? 20000;
    while (tEnd >= D.__pressT) {
      let c = 0, v = 0; for (const x of n) if (x[0] > D.__pressT - 60000 && x[0] <= D.__pressT) (x[3] > 0 ? (c += x[2]) : (v += x[2]));
      const tot = c + v, pc = tot ? c / tot : 0.5;
      if (tot >= 4 * u && (pc >= 0.68 || pc <= 0.32)) ev.push({ t: D.__pressT, tipo: "pressao", lado: pc >= 0.5 ? "compra" : "venda", qtd: tot, pct: Math.round(Math.max(pc, 1 - pc) * 100), curto: "",
        texto: `No último minuto, ${Math.round(Math.max(pc, 1 - pc) * 100)}% dos negócios foram de ${pc >= 0.5 ? "compradores" : "vendedores"} com pressa.` });
      D.__pressT += 30000;
    }
    ev.sort((x, y) => x.t - y.t);
    return ev;
  }

  /* ---------- apertos de mão: 1 por segundo de negócios (o lado que mais agrediu naquele segundo) ---------- */
  function apertos(D) {
    const hs = (D.__hs = D.__hs || []), n = D.n || [];
    D.__hsI = D.__hsI ?? 0;
    const fim = n.length ? Math.floor(n[n.length - 1][0] / 1000) : -1; // o segundo atual ainda está aberto
    while (D.__hsI < n.length) {
      const s = Math.floor(n[D.__hsI][0] / 1000); if (s >= fim && !D.__fechado) break;
      let c = 0, v = 0, pv = 0, qt = 0, i = D.__hsI;
      for (; i < n.length && Math.floor(n[i][0] / 1000) === s; i++) { const x = n[i]; (x[3] > 0 ? (c += x[2]) : (v += x[2])); pv += x[1] * x[2]; qt += x[2]; }
      D.__hsI = i;
      if (qt > 0) hs.push({ t: s * 1000 + 80, q: qt, lado: c >= v ? 1 : -1, p: pv / qt, slot: hs.length % HSX.length });
    }
    return hs;
  }

  /* ---------- agressão dos últimos 30 minutos (por minuto) ---------- */
  function agressao(D, t) {
    const kk = Math.floor(t / 1000) + ":" + (D.n || []).length;
    if (D.__agK === kk) return D.__ag;
    D.__agK = kk;
    return (D.__ag = agressao0(D, t));
  }
  function agressao0(D, t) {
    const fimEpoch = D.t0 + t, ini = fimEpoch - 30 * 60000;
    const mins = new Map();
    for (const [m, c, v] of D.m30 || []) if (m >= ini - 60000 && m <= fimEpoch) mins.set(m, [c, v]);
    const ultimo = (D.m30 || []).reduce((a, x) => Math.max(a, x[0] + 60000), 0); // negócios gravados depois do histórico
    for (const x of D.n || []) {
      const e = D.t0 + x[0]; if (x[0] > t || e < ultimo) continue;
      const m = Math.floor(e / 60000) * 60000, cur = mins.get(m) || [0, 0];
      x[3] > 0 ? (cur[0] += x[2]) : (cur[1] += x[2]); mins.set(m, cur);
    }
    const arr = [], m0 = Math.floor(fimEpoch / 60000) * 60000;
    for (let k = 29; k >= 0; k--) arr.push(mins.get(m0 - k * 60000) || [0, 0]);
    const c = arr.reduce((s, x) => s + x[0], 0), v = arr.reduce((s, x) => s + x[1], 0);
    return { arr, c, v, temHist: (D.m30 || []).length > 0 };
  }

  /* ---------- desenho ---------- */
  function aovivo(sc, H) {
    const D = sc.dados, B = window.RS_BOOK, pf = D.prefixo, u = D.unidade, cs = casas(D.passo);
    const uid = "lv" + Math.random().toString(36).slice(2, 7);
    const uTxt = br(u, u >= 1 ? 0 : u >= 0.1 ? 2 : 3).replace(/,?0+$/, "");
    const svg = `<svg class="dg-svg bk-svg lv-svg" viewBox="0 0 1000 1010">
      <defs><linearGradient id="${uid}g" x1="0" x2="1"><stop offset="0" stop-color="#F2C40F"/><stop offset=".5" stop-color="#FFE27A"/><stop offset="1" stop-color="#F2C40F"/></linearGradient>
        <clipPath id="${uid}c"><rect x="0" y="${yc(NR) - RH / 2 - 4}" width="1000" height="${yc(-NR) - yc(NR) + RH + 8}"/></clipPath></defs>
      <text x="30" y="58" class="bk-title">${H.richSVG(sc.title || "Livro *ao vivo*")}</text>
      <g class="lv-on"><rect x="372" y="22" width="168" height="44" rx="22" class="lv-onb"/><circle cx="396" cy="44" r="10" class="lv-dot"/><text x="414" y="54" class="lv-ont">AO VIVO</text></g>
      <text x="30" y="96" class="bk-leg">${esc(String(D.par).replace("-", "/"))} · ${esc(D.fonte)} · <tspan class="lv-clock"></tspan></text>
      <g transform="translate(964 86)"><text x="0" y="0" text-anchor="end" class="bk-unit lv-u">= ${esc(uTxt)} BTC</text></g>
      <g class="lv-ux"></g>
      <text x="30" y="168" class="lv-price"></text><text x="30" y="198" class="lv-var"></text>
      <path class="lv-spark" d=""/>
      <g class="lv-rows" clip-path="url(#${uid}c)"></g>
      <g class="lv-strip"><rect x="14" y="${MID - PRH / 2 + 6}" width="972" height="${PRH - 12}" rx="${(PRH - 12) / 2}" class="bk-pb lv-pb" fill="url(#${uid}g)"/>
        <text x="44" y="${MID - 4}" class="bk-pl lv-pl">▶ PREÇO AGORA</text><text x="44" y="${MID + 30}" class="bk-pv lv-pv"></text>
        <text x="962" y="${MID - 6}" text-anchor="end" class="lv-here"></text><text x="962" y="${MID + 24}" text-anchor="end" class="lv-here2"></text>
        <g class="lv-hs"></g></g>
      <g class="lv-agr"><text x="30" y="${yc(-NR) + RH / 2 + 34}" class="lv-agt">Últimos 30 min · quem fechou negócio com pressa</text>
        <g class="lv-bars"></g><line x1="30" x2="970" y1="${yc(-NR) + RH / 2 + 88}" y2="${yc(-NR) + RH / 2 + 88}" class="lv-base"/>
        <text x="30" y="${yc(-NR) + RH / 2 + 146}" class="bk-balt c lv-tc"></text><text x="970" y="${yc(-NR) + RH / 2 + 146}" text-anchor="end" class="bk-balt v lv-tv"></text></g>
      <text x="500" y="1004" text-anchor="middle" class="bk-src lv-src"></text>
    </svg>`;
    const el = H.h(`<section class="scene l-proc l-chart l-book l-live">${svg}</section>`);
    const $ = (s) => el.querySelector(s);
    const rowsG = $(".lv-rows"), hsG = $(".lv-hs"), barsG = $(".lv-bars");
    $(".lv-ux").innerHTML = `<g transform="translate(${964 - (uTxt.length + 6) * 16.5 - 22} 96) scale(.5)">${B.boneco("venda", 2, D.moeda)}</g><g transform="translate(${964 - (uTxt.length + 6) * 16.5 - 50} 96) scale(.5)">${B.boneco("compra", 1, D.moeda)}</g>`;
    const mk = (tag, attrs, parent) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };

    // linhas da escada, criadas sob demanda por faixa ABSOLUTA de preço (a escada desliza quando o preço muda de faixa)
    const rows = new Map();
    function row(b) {
      let r = rows.get(b); if (r) return r;
      const g = mk("g", { class: "lv-row" }, rowsG);
      g.innerHTML = `<rect x="24" y="${-RH / 2 + 3}" width="952" height="${RH - 6}" rx="14" class="bk-band"/><rect x="24" y="${-RH / 2 + 3}" width="952" height="${RH - 6}" rx="14" class="lv-wallb"/>
        <text x="40" y="-2" class="bk-px lv-px">${esc(br(b * D.passo, cs))} – ${esc(br((b + 1) * D.passo, cs))}</text><text x="40" y="20" class="bk-side lv-side"></text>
        <g class="lv-ppl"></g><text class="lv-more" y="4"></text>
        <text x="962" y="-2" text-anchor="end" class="bk-amt lv-amt"></text><text x="962" y="20" text-anchor="end" class="bk-val lv-val"></text>
        <text x="962" y="20" text-anchor="end" class="lv-delta"></text>
        <g class="lv-tag"><rect x="-82" y="-18" width="164" height="36" rx="18" class="bk-tagb"/><text y="7" text-anchor="middle" class="bk-tagt">🧱 PAREDÃO</text></g>
        <g class="lv-stamp"><rect x="-120" y="-24" width="240" height="48" rx="12" class="lv-stb"/><text y="9" text-anchor="middle" class="lv-stt"></text></g>`;
      r = { g, b, lado: null, ppl: [], tag: g.querySelector(".lv-tag"), amt: g.querySelector(".lv-amt"), val: g.querySelector(".lv-val"), side: g.querySelector(".lv-side"),
        more: g.querySelector(".lv-more"), delta: g.querySelector(".lv-delta"), stamp: g.querySelector(".lv-stamp"), stt: g.querySelector(".lv-stt"), pplG: g.querySelector(".lv-ppl"), cls: "" };
      rows.set(b, r); return r;
    }
    function setLado(r, lado) {
      if (r.lado === lado || lado === "meio") return;
      r.lado = lado;
      r.pplG.innerHTML = Array.from({ length: SLOTS }, (_, k) => `<g opacity="0">${B.boneco(lado, r.b * 13 + k, D.moeda)}</g>`).join("");
      r.ppl = [...r.pplG.children];
      r.side.textContent = lado === "venda" ? "querem vender" : "querem comprar";
      r.g.setAttribute("class", `lv-row bk-row ${lado === "venda" ? "v" : "c"}`);
    }
    // apertos de mão (3 vagas)
    const hsEls = HSX.map((x) => {
      const g = mk("g", { class: "lv-h", opacity: "0" }, hsG);
      g.innerHTML = `<g class="tr-b">${B.pessoaLado("#E0A27A", "#1FA971")}</g><g class="tr-s">${B.pessoaLado("#F4B78E", "#E5484D")}</g><g class="tr-coin">${B.moedaBTC}</g><g class="tr-note">${B.nota(D.moeda)}</g>
        <g class="tr-burst">${[0, 1, 2, 3, 4, 5, 6, 7].map((k) => `<path d="M0 -14 V-26" transform="rotate(${k * 45})" class="tr-ray"/>`).join("")}</g><text class="lv-hq" text-anchor="middle"></text>`;
      return { g, x, b: g.querySelector(".tr-b"), s: g.querySelector(".tr-s"), coin: g.querySelector(".tr-coin"), note: g.querySelector(".tr-note"), burst: g.querySelector(".tr-burst"), lab: g.querySelector(".lv-hq"), arms: [...g.querySelectorAll(".tr-arm")] };
    });
    // barras dos 30 minutos
    const BY = yc(-NR) + RH / 2 + 88, BW = 940 / 30;
    const bars = Array.from({ length: 30 }, (_, k) => mk("rect", { x: f(30 + k * BW + 3), width: f(BW - 6), y: f(BY), height: "0", rx: "4", class: "lv-bar" }, barsG));

    const priceEl = $(".lv-price"), varEl = $(".lv-var"), spark = $(".lv-spark"), pv = $(".lv-pv"), here = $(".lv-here"), here2 = $(".lv-here2"), clock = $(".lv-clock"), src = $(".lv-src"), tc = $(".lv-tc"), tv = $(".lv-tv"), dot = $(".lv-dot");
    let k = 1, T0 = 250, Dd = 0;
    const api = {
      el, anims: [], live: true,
      layout(ctx) {
        Dd = D.q.length ? D.q[D.q.length - 1][0] : 0;
        if (!D.live) { D.__fechado = true; k = clamp(Dd / Math.max(1000, ctx.dur - 900), 0.6, 2.5); }
        const ev = eventos(D).filter((e) => e.tipo !== "pressao");
        this.fx = ev.slice(0, 6).map((e) => ({ at: T0 + e.t / k, faz: e.tipo === "baleia" || e.tipo === "rompeu" ? "numero" : "destacar" }));
        this.__ev = ev;
      },
      update(ts) {
        const t = D.live ? ts : clamp((ts - T0) * k, 0, Math.max(Dd, 0)); // tempo dos DADOS
        const q = D.q, j = idxAt(q, t);
        const intro = clamp((D.live ? ts : ts) / 900);
        if (j < 0) { priceEl.textContent = D.live ? "conectando…" : ""; return; }
        const fr = q[j], prev = j > 0 ? q[j - 1] : fr;
        // centro da escada (desliza 550 ms quando o preço muda de faixa)
        let cD = fr[2];
        if (prev[2] !== fr[2]) cD = prev[2] + (fr[2] - prev[2]) * out3(clamp((t - fr[0]) / 550));
        const w = paredoes(D, j), ev = eventos(D);
        const usados = new Set();
        for (let b = Math.round(cD) - NR - 1; b <= Math.round(cD) + NR + 1; b++) {
          const d = b - cD, ad = Math.abs(d);
          const a = amt(fr, b);
          if (!a || ad < 0.35 || ad > NR + 0.6) continue;
          const r = row(b); usados.add(b);
          setLado(r, a.lado === "meio" ? (d > 0 ? "venda" : "compra") : a.lado);
          const reveal = clamp((intro * (NR + 1) - (ad - 1)) * 1.4);
          r.g.style.display = "";
          r.g.setAttribute("opacity", (reveal * clamp((NR + 0.6 - ad) / 0.5) * clamp((ad - 0.35) / 0.3)).toFixed(3));
          r.g.setAttribute("transform", `translate(0 ${f(yc(d))})`);
          const n = a.lado === "meio" ? 0 : pessoas(a.v, u);
          // bonequinhos: chegam andando pela direita; quando a ordem é cancelada, vão embora
          r.ppl.forEach((p, s) => {
            const on = n > s;
            let i = j, lim = Math.max(0, j - 4);
            const st = (fx) => { const aa = amt(fx, b); return aa && aa.lado !== "meio" && pessoas(aa.v, u) > s; };
            while (i > lim && st(q[i - 1]) === on) i--;
            const tt = i === lim && i > 0 && st(q[i - 1]) === on ? -1e9 : i === 0 ? -1e9 : q[i][0];
            const x0 = X0 + 16 + s * DX, yb = RH / 2 - 4;
            if (on) {
              const e = clamp((t - tt) / 650), hop = e < 1 ? -Math.abs(Math.sin(e * Math.PI * 3)) * 7 : 0, br2 = 1 + 0.025 * Math.sin(ts * 0.004 + s * 1.7 + b);
              p.setAttribute("opacity", clamp(e * 3).toFixed(3));
              p.setAttribute("transform", `translate(${f(x0 + (1 - out3(e)) * 170)} ${f(yb + hop)}) scale(${PS} ${(PS * br2).toFixed(4)})`);
            } else {
              const e = clamp((t - tt) / 520);
              if (e >= 1) { p.setAttribute("opacity", "0"); return; }
              p.setAttribute("opacity", (1 - e).toFixed(3));
              p.setAttribute("transform", `translate(${f(x0 + out3(e) * 140)} ${f(yb - Math.abs(Math.sin(e * Math.PI * 2)) * 6)}) scale(${PS})`);
            }
          });
          const extra = n - SLOTS;
          r.more.textContent = extra > 0 ? `+${extra}` : n === 0 && a.v > 0 ? "quase ninguém" : "";
          r.more.setAttribute("x", extra > 0 ? X0 + 16 + SLOTS * DX - 10 : X0 + 6);
          r.more.setAttribute("class", extra > 0 ? "lv-more big" : "lv-more");
          r.amt.textContent = a.lado === "meio" ? "" : btc(a.v);
          r.val.textContent = a.lado === "meio" ? "" : `${pf}${compact(a.v * fr[1])}`;
          // quanto mudou agora há pouco (+1,2 / −0,8) sobe e some
          const ap = prev && amt(prev, b), dv = ap && a.lado === ap.lado ? a.v - ap.v : 0, age = t - fr[0];
          if (Math.abs(dv) >= u && age < 1100) {
            r.delta.textContent = `${dv > 0 ? "+" : "−"}${br(Math.abs(dv), Math.abs(dv) >= 10 ? 0 : 2)}`;
            r.delta.setAttribute("class", `lv-delta ${dv > 0 ? "up" : "down"}`);
            const dop = 1 - clamp((age - 700) / 400);
            r.delta.setAttribute("opacity", dop.toFixed(3)); r.val.setAttribute("opacity", (1 - Math.min(1, dop * 3)).toFixed(3));
            r.delta.setAttribute("transform", `translate(0 ${f(-out3(clamp(age / 1100)) * 6)})`);
          } else { r.delta.setAttribute("opacity", "0"); r.val.setAttribute("opacity", "1"); }
          // paredão
          const isW = w[r.lado] && w[r.lado].b === b;
          const tagX = X0 + 16 + Math.min(n, SLOTS) * DX + 66 + (extra > 0 ? 44 : 0);
          r.tag.setAttribute("opacity", isW ? "1" : "0");
          r.tag.setAttribute("transform", `translate(${f(Math.min(tagX, 768))} 2) scale(.86)`);
          r.g.classList.toggle("wall", !!isW);
          // carimbo de evento (sumiu / rompeu / baleia / novo paredão) por 2,6 s
          const e0 = [...ev].reverse().find((e) => e.b === b && e.curto && e.t <= t && t - e.t < 2600);
          if (e0) {
            const ea = clamp((t - e0.t) / 260), ez = clamp((t - e0.t - 2200) / 400);
            r.stt.textContent = e0.curto;
            r.stamp.setAttribute("class", `lv-stamp ${e0.tipo}`);
            r.stamp.setAttribute("opacity", (clamp(ea * 2) * (1 - ez)).toFixed(3));
            r.stamp.setAttribute("transform", `translate(170 0) rotate(-4) scale(${(Math.max(0.001, back(ea)) * (1 + 0.6 * (1 - ea))).toFixed(3)})`);
          } else r.stamp.setAttribute("opacity", "0");
        }
        rows.forEach((r, b) => { if (!usados.has(b)) r.g.style.display = "none"; });

        // preço, variação e minigráfico
        const p = fr[1], p0 = q[0][1], vr = (p / p0 - 1) * 100;
        priceEl.textContent = `${pf}${br(p, 2)}`;
        const flash = prev !== fr && t - fr[0] < 700 ? (fr[1] > prev[1] ? "up" : fr[1] < prev[1] ? "down" : "") : "";
        priceEl.setAttribute("class", `lv-price ${flash}`);
        varEl.textContent = `${vr >= 0 ? "▲" : "▼"} ${br(Math.abs(vr), 2)}% ${D.live ? "desde que você abriu" : "durante a gravação"}`;
        varEl.setAttribute("class", `lv-var ${vr > 0 ? "up" : vr < 0 ? "down" : ""}`);
        const win = q.slice(Math.max(0, j - 90), j + 1), lo = Math.min(...win.map((x) => x[1])), hi = Math.max(...win.map((x) => x[1])), sp = hi - lo || 1;
        spark.setAttribute("d", win.map((x, i2) => `${i2 ? "L" : "M"}${f(560 + (i2 / Math.max(1, win.length - 1)) * 400)} ${f(190 - ((x[1] - lo) / sp) * 60)}`).join(" "));
        spark.setAttribute("class", `lv-spark ${vr >= 0 ? "up" : "down"}`);
        pv.textContent = `${pf}${br(p, 2)}`;
        const h = fr[5] || [0, 0];
        here.textContent = `vende aqui ${br(h[0], h[0] >= 10 ? 1 : 2)}`;
        here2.textContent = `compra aqui ${br(h[1], h[1] >= 10 ? 1 : 2)}`;
        clock.textContent = hora(D.t0 + t);
        dot.setAttribute("opacity", (0.45 + 0.55 * Math.abs(Math.sin(ts * 0.0035))).toFixed(3));

        // apertos de mão: cada segundo de negócios vira um encontro na faixa do preço
        const hs = apertos(D);
        hsEls.forEach((H2, s) => {
          let m = null; for (let i = hs.length - 1; i >= 0 && t - hs[i].t < 1700; i--) if (hs[i].slot === s && hs[i].t <= t) { m = hs[i]; break; }
          if (!m) { H2.g.setAttribute("opacity", "0"); return; }
          const uu = (t - m.t) / 1500, ui = clamp(uu / 0.25), sh = clamp((uu - 0.25) / 0.2), sw = clamp((uu - 0.42) / 0.3), sai = clamp((uu - 0.85) / 0.15);
          const SC = 0.92 + Math.min(0.42, Math.log10(1 + m.q / u) * 0.28), FY = MID + PRH / 2 - 10;
          H2.g.setAttribute("opacity", (clamp(uu * 10) * (1 - sai)).toFixed(3));
          const bx = H2.x - 22 * SC - (1 - out3(ui)) * 70, sx = H2.x + 22 * SC + (1 - out3(ui)) * 70, aperto = sh > 0 && sh < 1 ? Math.sin(sh * Math.PI * 4) * 4 : 0;
          H2.b.setAttribute("transform", `translate(${f(bx)} ${f(FY)}) scale(${(SC * 0.9).toFixed(3)})`);
          H2.s.setAttribute("transform", `translate(${f(sx)} ${f(FY)}) scale(${(-SC * 0.9).toFixed(3)} ${(SC * 0.9).toFixed(3)})`);
          H2.arms.forEach((a2) => a2.setAttribute("transform", `translate(0 ${f(aperto)})`));
          const e = out3(sw), arc = Math.sin(sw * Math.PI), hb = [bx - 15 * SC, FY - 62 * SC], hsP = [sx + 15 * SC, FY - 62 * SC];
          const P = (a2, b2, alto) => [a2[0] + (b2[0] - a2[0]) * e, a2[1] + (b2[1] - a2[1]) * e - arc * alto];
          const [cx, cy] = P(hsP, hb, 34), [nx, ny] = P(hb, hsP, 16);
          H2.coin.setAttribute("transform", `translate(${f(cx)} ${f(cy)}) scale(${(SC * 0.85).toFixed(3)}) rotate(${f(sw * 360)})`);
          H2.note.setAttribute("transform", `translate(${f(nx)} ${f(ny)}) scale(${(SC * 0.8).toFixed(3)})`);
          const bu = clamp((uu - 0.3) / 0.25);
          H2.burst.setAttribute("opacity", (bu > 0 && bu < 1 ? 1 - bu : 0).toFixed(3));
          H2.burst.setAttribute("transform", `translate(${H2.x} ${f(FY - 30 * SC)}) scale(${(1 + bu * 1.4).toFixed(3)})`);
          H2.burst.setAttribute("class", `tr-burst ${m.lado > 0 ? "c" : "v"}`);
          const lb = clamp((uu - 0.45) / 0.2);
          H2.lab.textContent = `${m.lado > 0 ? "▲" : "▼"} ${br(m.q, m.q >= 10 ? 1 : m.q >= 1 ? 2 : 3)}`;
          H2.lab.setAttribute("class", `lv-hq ${m.lado > 0 ? "c" : "v"}`);
          H2.lab.setAttribute("opacity", clamp(lb * 2).toFixed(3));
          H2.lab.setAttribute("transform", `translate(${H2.x} ${f(MID - PRH / 2 - 8 - out3(lb) * 16)})`);
        });

        // agressão dos últimos 30 min
        const ag = agressao(D, t), mx = Math.max(1e-9, ...ag.arr.map((x) => Math.abs(x[0] - x[1])));
        ag.arr.forEach((x, i) => {
          const net = x[0] - x[1], hh = (Math.abs(net) / mx) * 50 * clamp(intro * 1.6 - i / 60);
          bars[i].setAttribute("y", f(net >= 0 ? BY - hh : BY)); bars[i].setAttribute("height", f(Math.max(hh, x[0] + x[1] > 0 ? 2 : 0)));
          bars[i].setAttribute("class", `lv-bar ${net >= 0 ? "c" : "v"}${i === 29 ? " now" : ""}`);
        });
        const tot = ag.c + ag.v || 1;
        tc.textContent = `Compra com pressa ${btc(ag.c)} (${br((ag.c / tot) * 100)}%)`;
        tv.textContent = `Venda com pressa ${btc(ag.v)} (${br((ag.v / tot) * 100)}%)`;
        src.textContent = D.live ? `Ordens e negócios reais · ${D.fonte} · atraso de poucos segundos` : `Gravado ao vivo em ${hora(D.t0)} · ${D.fonte}`;

        // o Guru aponta para o último acontecimento (paredão que sumiu, rompido, baleia)
        const ult = [...ev].reverse().find((e) => e.t <= t && t - e.t < 2500 && e.b != null && rows.get(e.b));
        this.cues = ult ? [{ at: D.live ? ts - (t - ult.t) : T0 + ult.t / k, el: rows.get(ult.b).stamp }] : [];
        if (D.live) balao(D, t, ts);
      },
      // no ao vivo, a boca do Guru mexe enquanto há balão (o app pode ler em voz alta)
      voz(ts) { if (!D.live) return null; const b = D.__balao; return b && ts >= b.t0 && ts < b.t0 + b.dur ? 1 : 0; },
    };
    return api;
  }

  /* ---------- balões do Guru (só no ao vivo) ---------- */
  const PRI = { rompeu: 5, sumiu: 5, baleia: 4, parede: 3, pressao: 2, dica: 1 };
  function balao(D, t, ts) {
    const st = (D.__bs = D.__bs || { fim: 1500, visto: -1, dicaT: 0, n: 0 });
    let b = D.__balao;
    if (!b || ts > b.t0 + b.dur + 900) {
      if (b && ts > b.t0 + b.dur + 900) { D.__balao = b = null; }
      if (ts >= st.fim) {
        const cand = eventos(D).filter((e) => e.t > st.visto && e.t <= t && t - e.t < 9000).sort((x, y) => PRI[y.tipo] - PRI[x.tipo] || y.t - x.t)[0];
        let texto = null;
        if (cand) { texto = cand.texto; st.visto = cand.t; }
        else if (st.n === 0) texto = `Esse é o livro de ordens ao vivo. Em cima, quem quer vender; embaixo, quem quer comprar. Cada bonequinho é ${br(D.unidade, D.unidade >= 1 ? 0 : 3).replace(/,?0+$/, "")} bitcoin.`;
        else if (ts - st.dicaT > 26000) {
          const fr = D.q[idxAt(D.q, t)], w = fr ? paredoes(D, idxAt(D.q, t)) : {};
          const cs = casas(D.passo);
          const dicas = [
            w.venda ? `O maior paredão de venda agora está em ${D.prefixo}${br(precoDe(D, w.venda.b, "venda"), cs)}, com ${btc(w.venda.v)}.` : null,
            w.compra ? `Embaixo, o apoio mais forte está em ${D.prefixo}${br(precoDe(D, w.compra.b, "compra"), cs)}, com ${btc(w.compra.v)}.` : null,
            "Quando um paredão some sem o preço chegar nele, alguém cancelou a ordem. Pode ser blefe.",
            "Aperto de mão verde: comprador com pressa. Vermelho: vendedor com pressa.",
          ].filter(Boolean);
          texto = dicas[st.n % dicas.length]; st.dicaT = ts;
        }
        if (texto) {
          b = D.__balao = { id: ++st.n, t0: ts, texto, dur: Math.max(3200, texto.split(/\s+/).length * 330) };
          st.fim = ts + b.dur + 4500; st.dicaT = Math.max(st.dicaT, ts);
        }
      }
    }
    let el = document.querySelector("#stage .lv-balao");
    if (!el) { document.getElementById("stage").insertAdjacentHTML("beforeend", `<div class="lv-balao"><span></span></div>`); el = document.querySelector("#stage .lv-balao"); }
    if (!b) { el.style.opacity = "0"; return; }
    const a = clamp((ts - b.t0) / 280), z = clamp((ts - b.t0 - b.dur) / 500);
    if (el.dataset.id !== String(b.id)) { el.dataset.id = b.id; el.firstChild.textContent = b.texto; }
    el.style.opacity = (a * (1 - z)).toFixed(3);
    el.style.transform = `translateY(${f((1 - out3(a)) * 30)}px) scale(${(0.9 + 0.1 * back(a)).toFixed(3)})`;
  }

  window.RS_LIVE = { aovivo, eventos, paredoes, agressao, idxAt, amt, precoDe, balao: (D) => D && D.__balao };
})();
