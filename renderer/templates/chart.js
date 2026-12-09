/*
 * Reels Studio — GRÁFICO COM DADOS REAIS ("layout": "grafico").
 * A série vem pronta em sc.dados (renderer/series.mjs busca na hora do render: CoinGecko, Yahoo Finance, Banco Central).
 * A linha é DESENHADA enquanto a voz fala, com uma pena dourada na ponta (princípio do desenho dinâmico, Fiorella & Mayer 2016);
 * máxima, mínima e marcos com data surgem quando a linha passa por eles; valor, variação e fonte ficam na tela.
 */
(function () {
  "use strict";
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => (b <= a ? (t >= b ? 1 : 0) : clamp((t - a) / (b - a)));
  const out3 = (p) => 1 - Math.pow(1 - p, 3);
  const back = (p) => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
  const f = (n) => (+n).toFixed(1);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const dt = (ms, spanDias) => { const d = new Date(ms); if (spanDias <= 2.5) return new Date(ms).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).replace(":00", "h").replace(/^0/, ""); return spanDias <= 95 ? `${String(d.getUTCDate()).padStart(2, "0")} ${MES[d.getUTCMonth()]}` : spanDias <= 800 ? `${MES[d.getUTCMonth()]}/${String(d.getUTCFullYear()).slice(2)}` : String(d.getUTCFullYear()); };
  const dtLong = (ms) => { const d = new Date(ms); return `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`; };
  const PER = { "24h": "24 horas", ano: "no ano", "7d": "7 dias", "30d": "30 dias", "1m": "1 mês", "90d": "3 meses", "3m": "3 meses", "6m": "6 meses", "1a": "1 ano", "12m": "1 ano", "2a": "2 anos", "3a": "3 anos", "5a": "5 anos", "10a": "10 anos", max: "toda a história" };

  function num(v, D, compact) {
    let x = v, suf = "";
    if (compact && Math.abs(v) >= 1e6) { x = v / 1e6; suf = " mi"; }
    else if (compact && Math.abs(v) >= 1e4 && D.prefixo.trim()) { x = v / 1e3; suf = " mil"; }
    const casas = suf ? (Math.abs(x) >= 100 || Number.isInteger(+x.toFixed(1)) ? 0 : 1) : D.casas;
    return `${D.prefixo}${x.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas })}${suf}${D.sufixo}`;
  }
  // linha "bonita" de escala (1, 2, 2,5, 5 × 10^n)
  function ticks(lo, hi, n = 4) {
    const raw = (hi - lo) / n, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p, step = (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
    const a = Math.floor(lo / step) * step, out = []; for (let v = a; v <= hi + step * 0.5; v += step) out.push(+v.toFixed(10)); return out;
  }

  function build(sc, H) {
    H.richSVG = (t) => esc(t).replace(/\*([^*]+)\*/g, '<tspan class="ch-hl">$1</tspan>');
    const D = sc.dados;
    const X0 = 200, X1 = 945, Y0 = (sc.dados.sobre || []).length ? 352 : 330, Y1 = 740;
    const pts = D.pts, t0 = pts[0][0], t1 = pts.at(-1)[0], spanD = (t1 - t0) / 864e5;
    const SOB = D.sobre || [], IND = D.indicador || "";
    const vals = pts.map((p) => p[1]).concat(...SOB.map((o) => o.pts.map((p) => p[1])));
    let lo = Math.min(...vals), hi = Math.max(...vals);
    // faixas de referência (ex.: Mayer 1,0x / 2,4x; RSI 30/70; −75% capitulação) só entram se estiverem perto dos dados
    const ampV = hi - lo || 1;
    const FX = (D.faixas || []).filter((b) => b.v >= lo - ampV * 0.45 && b.v <= hi + ampV * 0.45);
    for (const b of FX) { lo = Math.min(lo, b.v); hi = Math.max(hi, b.v); }
    const LOG = !!D.log && lo > 0;
    let Y, tk;
    if (IND === "rsi") { lo = 0; hi = 100; tk = [0, 30, 50, 70, 100]; }
    if (LOG) {
      const l0 = Math.log10(lo) - 0.06, l1 = Math.log10(hi) + 0.06;
      tk = []; for (let e = Math.floor(l0); e <= Math.ceil(l1); e++) for (const m of [1, 2, 5]) { const v = m * 10 ** e; if (Math.log10(v) >= l0 && Math.log10(v) <= l1) tk.push(v); }
      if (tk.length > 7) tk = tk.filter((v) => /^1/.test(String(v)) || /^1e/.test(v.toExponential()));
      Y = (v) => Y1 - (Math.log10(Math.max(v, 1e-9)) - l0) / (l1 - l0) * (Y1 - Y0);
    } else {
      if (IND !== "rsi") { const pad = (hi - lo) * 0.12 || Math.abs(hi) * 0.05 || 1; lo -= pad; hi += IND === "queda" ? Math.max(pad * 0.3, 2) : pad; tk = ticks(lo, hi); lo = Math.min(lo, tk[0]); hi = Math.max(hi, tk.at(-1)); }
      Y = (v) => Y1 - (v - lo) / (hi - lo) * (Y1 - Y0);
    }
    const X = (t) => X0 + (t - t0) / Math.max(1, t1 - t0) * (X1 - X0);
    const P = pts.map(([t, v]) => [X(t), Y(v)]);
    const d = "M" + P.map(([x, y]) => `${f(x)} ${f(y)}`).join(" L");
    const yBase = IND === "queda" ? Y(0) : Y1;
    const area = `${d} L${f(P.at(-1)[0])} ${f(yBase)} L${f(P[0][0])} ${f(yBase)} Z`;
    const taxa = D.var_pct == null, vv = (taxa ? D.var_pp : D.var_pct) ?? 0, sobe = vv >= 0;
    const tone = D.pill ? D.pill.tone : Math.abs(vv) < (taxa ? 0.05 : 0.5) ? "flat" : sobe ? "up" : "down";
    const per = PER[D.periodo] || D.periodo;
    const varTxt = D.pill ? D.pill.txt : D.indicador ? "" : taxa ? `${vv > 0 ? "+" : ""}${vv.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} p.p. ${/^no /.test(per) ? per : "em " + per}` : `${sobe ? "▲" : "▼"} ${Math.abs(vv).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% ${/^no /.test(per) ? per : "em " + per}`;
    const pathOf = (arr) => "M" + arr.map(([t, v]) => `${f(X(t))} ${f(Y(v))}`).join(" L");
    // camadas de indicador: zonas (faixa colorida), linhas de referência, médias sobrepostas, legenda
    const zonasSVG = (D.zonas || []).map((z) => { const ya = Y(Math.min(Math.max(z.ate, lo), hi)), yb = Y(Math.min(Math.max(z.de, lo), hi)); return Math.abs(yb - ya) < 2 ? "" : `<rect class="ch-zone ${z.cls}" x="${X0}" y="${f(Math.min(ya, yb))}" width="${X1 - X0}" height="${f(Math.abs(yb - ya))}"/>`; }).join("");
    // rótulos das faixas: à esquerda (a ponta da linha fica à direita); se dois ficarem colados, o seguinte vai para a direita
    const usados = [];
    const faixasSVG = FX.slice().sort((a, b) => b.v - a.v).map((b) => { const y = Y(b.v); const perto = b.lado === "direita" || usados.some((u) => Math.abs(u - y) < 40); usados.push(y);
      return `<g class="ch-band"><line x1="${X0}" x2="${X1}" y1="${f(y)}" y2="${f(y)}"/><text x="${perto ? X1 - 70 : X0 + 8}" y="${f(y - 10)}" text-anchor="${perto ? "end" : "start"}">${esc(b.txt)}</text></g>`; }).join("");
    const sobreSVG = SOB.map((o) => `<path d="${pathOf(o.pts)}" class="ch-ov ${o.cls}"/>`).join("");
    const leg = SOB.length ? [{ nome: D.ativo || "preço", cls: "main " + tone }, ...SOB].map((o, i) => `<g transform="translate(${40 + i * 300} 292)"><line x1="0" x2="40" y1="-9" y2="-9" class="ch-lg ${o.cls}"/><text x="52" y="0" class="ch-lgt">${esc(o.nome)}</text></g>`).join("") : "";
    const uid = "ch" + Math.random().toString(36).slice(2, 8);
    // máxima e mínima (só se não forem as pontas), marcos do roteiro
    const notas = [];
    const ext = (p, tipo) => { const i = pts.findIndex((q) => q[0] === p[0]); if (i > pts.length * 0.04 && i < pts.length * 0.96) notas.push({ tipo, t: p[0], v: p[1], txt: `${tipo === "max" ? "máxima" : "mínima"} ${num(p[1], D, true)}`, sub: dt(p[0], spanD < 95 ? 0 : 400) }); };
    if (!D.sem_extremos) { ext(D.max, "max"); ext(D.min, "min"); }
    for (const m of D.marcosAuto || []) notas.push({ tipo: "auto", t: m.t, txt: m.texto, tom: m.tom });
    for (const m of sc.marcos || []) { const tm = Date.parse(m.data); if (Number.isFinite(tm) && tm >= t0 && tm <= t1) notas.push({ tipo: "marco", t: tm, txt: m.texto || "", quando: m.quando }); }
    notas.sort((a, b) => a.t - b.t);
    const valAt = (t) => { for (let i = 1; i < pts.length; i++) if (pts[i][0] >= t) { const a = pts[i - 1], b = pts[i], k = (t - a[0]) / Math.max(1, b[0] - a[0]); return a[1] + (b[1] - a[1]) * k; } return pts.at(-1)[1]; };
    const pen = `<g class="ch-pen"><path d="M0 0 L-10 -38 L-4 -78 L4 -78 L10 -38 Z" class="ch-nib"/><path d="M0 -6 V-40" class="ch-slit"/><circle cy="-44" r="4.5" class="ch-hole"/><rect x="-11" y="-150" width="22" height="74" rx="6" class="ch-barrel"/></g>`;
    // região de destaque (queda desde a máxima / alta desde a mínima), só quando o movimento é forte
    const dest = String(sc.destaque || "auto"); let reg = "";
    const big = !taxa && Math.abs(vv) >= 12;
    if (dest === "queda" || (dest === "auto" && big && !sobe && notas.find((n) => n.tipo === "max"))) reg = `<rect class="ch-reg down" x="${f(X(D.max[0]))}" y="${Y0 - 20}" width="${f(X1 - X(D.max[0]))}" height="${Y1 - Y0 + 20}" opacity="0"/>`;
    if (dest === "alta" || (dest === "auto" && big && sobe && notas.find((n) => n.tipo === "min"))) reg = `<rect class="ch-reg up" x="${f(X(D.min[0]))}" y="${Y0 - 20}" width="${f(X1 - X(D.min[0]))}" height="${Y1 - Y0 + 20}" opacity="0"/>`;
    const xt = [0, 1 / 3, 2 / 3, 1].map((k) => t0 + (t1 - t0) * k);
    const svg = `<svg class="dg-svg ch-svg" viewBox="0 0 1000 900" data-tone="${tone}">
      <defs><linearGradient id="${uid}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="ch-g0"/><stop offset="1" class="ch-g1"/></linearGradient>
        <clipPath id="${uid}c"><rect class="ch-clip" x="0" y="0" width="0" height="900"/></clipPath></defs>
      <text x="40" y="78" class="ch-name">${sc.title ? H.richSVG(sc.title) : esc(D.nome)}</text>
      <text x="40" y="178" class="ch-val">${esc(num(pts.at(-1)[1], D))}</text>
      <text x="40" y="226" class="ch-when"></text>
      ${varTxt ? "" : "<!--"}<g class="ch-pill" opacity="0"><rect x="${960 - (varTxt.length * 19 + 50)}" y="196" width="${varTxt.length * 19 + 50}" height="62" rx="31" class="ch-pillb ${tone}"/><text x="${960 - (varTxt.length * 19 + 50) / 2}" y="238" text-anchor="middle" class="ch-pillt">${esc(varTxt)}</text></g>${varTxt ? "" : "-->"}
      <g class="ch-grid">${tk.map((v) => `<line x1="${X0}" x2="${X1}" y1="${f(Y(v))}" y2="${f(Y(v))}"/><text x="${X0 - 14}" y="${f(Y(v) + 8)}" text-anchor="end">${esc(num(v, D, true))}</text>`).join("")}
        ${xt.map((t, i) => `<text x="${f(X(t))}" y="${Y1 + 52}" text-anchor="${i === 0 ? "start" : i === 3 ? "end" : "middle"}">${esc(dt(t, spanD))}</text>`).join("")}</g>
      ${zonasSVG}${faixasSVG}${leg}
      ${reg}
      <g clip-path="url(#${uid}c)"><path d="${area}" fill="url(#${uid}g)" class="ch-area"/>${sobreSVG}<path d="${d}" class="ch-line ${tone}"/></g>
      <g class="ch-notes">${notas.map((n, i) => {
        const x = X(n.t), y = n.tipo === "marco" || n.tipo === "auto" ? Y(valAt(n.t)) : Y(n.v), up = n.tipo === "auto" ? (n.tom !== "down" || y > Y1 - 70) : n.tipo !== "min";
        let ly = n.tipo === "marco" ? Y1 - 18 : up ? y - (n.tipo === "auto" ? 34 : 70) : y + (n.tipo === "auto" ? 52 : 82), anchor = n.tipo === "marco" ? (x > 700 ? "end" : "start") : x > 760 ? "end" : x < 260 ? "start" : "middle";
        let lx = n.tipo === "marco" ? x + (anchor === "end" ? -12 : 12) : x;
        if (up && n.tipo !== "marco" && ly - 34 < Y0 - (SOB.length ? 6 : 60)) { ly = y + 12; anchor = x > 500 ? "end" : "start"; lx = x + (anchor === "end" ? -26 : 26); } // sem espaço em cima: rótulo ao lado
        return `<g class="ch-note ${n.tipo}" data-i="${i}" opacity="0">${n.tipo === "marco" ? `<line x1="${f(x)}" x2="${f(x)}" y1="${Y0 - 20}" y2="${Y1}" class="ch-mline"/>` : ""}<circle cx="${f(x)}" cy="${f(y)}" r="11" class="ch-dot ${n.tipo} ${n.tom || ""}"/>
          <text x="${f(lx)}" y="${f(ly)}" text-anchor="${anchor}" class="ch-nt">${esc(n.txt)}</text>${n.sub ? `<text x="${f(lx)}" y="${f(ly + 30)}" text-anchor="${anchor}" class="ch-ns">${esc(n.sub)}</text>` : ""}</g>`;
      }).join("")}</g>
      <g class="ch-head" opacity="0"><circle r="26" class="ch-halo"/><circle r="12" class="ch-hd ${tone}"/></g>
      ${pen}
      <text x="40" y="${Y1 + 120}" class="ch-src">${esc(D.nome)} · ${esc(per)}${LOG ? " · escala log" : ""} · Fonte: ${esc(D.fonte)} · ${dtLong(t0)} a ${dtLong(t1)}</text>
    </svg>`;
    const el = H.h(`<section class="scene l-proc l-chart">${svg}</section>`);
    const q = (s) => el.querySelector(s);
    const clip = q(".ch-clip"), head = q(".ch-head"), penEl = q(".ch-pen"), val = q(".ch-val"), when = q(".ch-when"), pill = q(".ch-pill") || document.createElementNS("http://www.w3.org/2000/svg", "g"), regEl = q(".ch-reg");
    const noteEls = [...el.querySelectorAll(".ch-note")];
    let tA = 300, tB = 4000, noteT = [];
    return {
      el, anims: [],
      layout(ctx) {
        // a linha começa com a fala e termina em ~75% dela (sobra tempo para a conclusão)
        tA = Math.max(250, ctx.as + 150); tB = Math.max(tA + 1800, ctx.as + (ctx.ae - ctx.as) * 0.75);
        noteT = notas.map((n) => { const w = n.quando ? ctx.wordAt(n.quando) : null; const byLine = tA + (tB - tA) * (n.t - t0) / Math.max(1, t1 - t0); return w != null ? Math.max(byLine, w - 80) : byLine + 120; });
        this.fx = [...noteT.map((at) => ({ at, faz: "destacar" })), { at: tB, faz: "numero" }];
      },
      update(ts) {
        const p = seg(ts, tA, tB), pe = p < 1 ? p * (0.92 + 0.08 * p) : 1; // leve aceleração final
        const tt = t0 + (t1 - t0) * pe, hx = X(tt), hy = Y(valAt(tt));
        clip.setAttribute("width", f(hx + 2));
        const drawing = ts >= tA && p < 1;
        head.setAttribute("opacity", ts >= tA ? "1" : "0"); head.setAttribute("transform", `translate(${f(hx)} ${f(hy)})`);
        const hal = head.querySelector(".ch-halo"); hal.setAttribute("r", f(22 + (p >= 1 ? 10 * Math.abs(Math.sin(ts / 260)) : 0)));
        const penIn = seg(ts, tA - 250, tA + 50), penOut = 1 - seg(ts, tB + 100, tB + 600);
        penEl.setAttribute("opacity", (penIn * penOut).toFixed(3));
        penEl.setAttribute("transform", `translate(${f(hx)} ${f(hy)}) rotate(${f(28 + Math.sin(ts / 95) * (drawing ? 3 : 0))}) translate(0 ${f(drawing ? -2 * Math.abs(Math.sin(ts / 70)) : -18 * (1 - penOut))})`);
        // valor que acompanha a ponta (o número "conta" junto com a linha) e a data
        if (ts >= tA) { val.textContent = num(valAt(tt), D); when.textContent = p < 1 ? dt(tt, Math.min(spanD, 400)) + (spanD > 95 ? "" : "") : `hoje · ${dtLong(t1)}`; }
        else { val.textContent = num(pts[0][1], D); when.textContent = dtLong(t0); }
        const pp = seg(ts, tB + 100, tB + 600); pill.setAttribute("opacity", pp.toFixed(3)); pill.setAttribute("transform", `translate(${f((1 - out3(pp)) * 30)} 0)`);
        noteEls.forEach((n, i) => { const a = seg(ts, noteT[i], noteT[i] + 450); n.setAttribute("opacity", a.toFixed(3)); const x = X(notas[i].t); n.setAttribute("transform", `translate(${f(x)} 0) scale(${Math.max(0.001, back(a)).toFixed(3)} 1) translate(${f(-x)} 0)`); });
        if (regEl) regEl.setAttribute("opacity", (0.22 * seg(ts, tB + 300, tB + 900)).toFixed(3));
        this.cues = [{ at: tB, el: head }];
      },
    };
  }
  window.RS_CHART = { build };
})();
