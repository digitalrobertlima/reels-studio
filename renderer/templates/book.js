/*
 * LIVRO DE ORDENS em bonequinhos ("layout": "livro") e REGIÕES DE LIQUIDEZ ("layout": "liquidez"), com dados REAIS.
 * Livro: uma ESCADA de regiões de preço. Acima do preço, a galera segurando ₿ querendo VENDER; abaixo, a galera
 * segurando dinheiro querendo COMPRAR. Cada bonequinho = uma quantidade fixa de BTC (legenda na tela), então a
 * multidão mostra o tamanho real das ordens. A maior multidão de cada lado vira "PAREDÃO": é onde o preço costuma travar.
 * Liquidez: barras por faixa de preço (paredões do livro, ou perfil de volume = onde mais se negociou).
 */
(function () {
  "use strict";
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => (b <= a ? (t >= b ? 1 : 0) : clamp((t - a) / (b - a)));
  const out3 = (p) => 1 - Math.pow(1 - p, 3);
  const back = (p) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
  const f = (n) => (+n).toFixed(1);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const br = (v, c = 0) => Number(v).toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
  const compact = (v) => (Math.abs(v) >= 1e9 ? `${br(v / 1e9, 1)} bi` : Math.abs(v) >= 1e6 ? `${br(v / 1e6, 1)} mi` : Math.abs(v) >= 1e4 ? `${br(v / 1e3, v >= 1e5 ? 0 : 1)} mil` : br(v, 0));
  const btc = (v) => `${br(v, v >= 100 ? 0 : v >= 10 ? 1 : v >= 1 ? 2 : 3)} BTC`;
  const quando = (ms) => { const d = new Date(ms); return d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }); };
  const SKIN = ["#F4B78E", "#E0A27A", "#C98B5F", "#A8704A", "#8A5636", "#F7C9A5"];
  const SHIRT_C = ["#1FA971", "#2BBF84", "#178F5E", "#3CC58F"], SHIRT_V = ["#E5484D", "#F06A5E", "#C9363B", "#F2805A"];

  // bonequinho com os braços para cima segurando o que quer trocar (₿ para vender, nota de dinheiro para comprar)
  function boneco(lado, i, moeda) {
    const sk = SKIN[(i * 7 + (lado === "venda" ? 3 : 0)) % SKIN.length], sh = (lado === "venda" ? SHIRT_V : SHIRT_C)[(i * 5) % 4];
    const item = lado === "venda"
      ? `<circle cx="0" cy="-74" r="14" fill="#F7931A" stroke="#2A1A0A" stroke-width="3"/><text x="0" y="-68.5" text-anchor="middle" class="bk-btc">₿</text>`
      : `<rect x="-19" y="-86" width="38" height="22" rx="3" fill="#2FA36B" stroke="#2A1A0A" stroke-width="3"/><text x="0" y="-70" text-anchor="middle" class="bk-cash">${moeda === "BRL" ? "R$" : "$"}</text>`;
    const braco = `M-11 -42 L-15 ${lado === "venda" ? -66 : -68} M11 -42 L15 ${lado === "venda" ? -66 : -68}`;
    return `<path d="${braco}" stroke="#2A1A0A" stroke-width="10" stroke-linecap="round"/><path d="${braco}" stroke="${sk}" stroke-width="5" stroke-linecap="round"/>
      <rect x="-13" y="-44" width="26" height="40" rx="11" fill="${sh}" stroke="#2A1A0A" stroke-width="3"/>
      <circle cx="0" cy="-50" r="11" fill="${sk}" stroke="#2A1A0A" stroke-width="3"/>
      <circle cx="-3.6" cy="-51" r="1.7" fill="#2A1A0A"/><circle cx="3.6" cy="-51" r="1.7" fill="#2A1A0A"/>
      <path d="M-3.5 -46 Q0 -43.5 3.5 -46" fill="none" stroke="#2A1A0A" stroke-width="1.8" stroke-linecap="round"/>${item}`;
  }

  // pessoa de lado (olhando para a direita): um braço estendido para o aperto de mão, o outro levantado (segura o item)
  function pessoaLado(sk, sh) {
    return `<path d="M-9 -40 L-17 -66" stroke="#2A1A0A" stroke-width="9" stroke-linecap="round"/><path d="M-9 -40 L-17 -66" stroke="${sk}" stroke-width="5" stroke-linecap="round"/>
      <rect x="-13" y="-44" width="26" height="40" rx="11" fill="${sh}" stroke="#2A1A0A" stroke-width="3"/>
      <g class="tr-arm"><path d="M6 -36 L24 -34" stroke="#2A1A0A" stroke-width="9" stroke-linecap="round"/><path d="M6 -36 L24 -34" stroke="${sk}" stroke-width="5" stroke-linecap="round"/><circle cx="25" cy="-34" r="5" fill="${sk}" stroke="#2A1A0A" stroke-width="2.5"/></g>
      <circle cx="0" cy="-50" r="11" fill="${sk}" stroke="#2A1A0A" stroke-width="3"/><circle cx="2" cy="-51" r="1.7" fill="#2A1A0A"/><circle cx="7.2" cy="-51" r="1.7" fill="#2A1A0A"/>
      <path d="M1.5 -46 Q5 -43.5 8.5 -46" fill="none" stroke="#2A1A0A" stroke-width="1.8" stroke-linecap="round"/>`;
  }
  const moedaBTC = `<circle r="14" fill="#F7931A" stroke="#2A1A0A" stroke-width="3"/><text y="5.5" text-anchor="middle" class="bk-btc">₿</text>`;
  const nota = (m) => `<rect x="-19" y="-11" width="38" height="22" rx="3" fill="#2FA36B" stroke="#2A1A0A" stroke-width="3"/><text y="5" text-anchor="middle" class="bk-cash">${m === "BRL" ? "R$" : "$"}</text>`;

  function livro(sc, H) {
    const D = sc.dados, L = D.linhas, pf = D.prefixo;
    const uid = "bk" + Math.random().toString(36).slice(2, 7);
    const Y0 = 142, RH = 66, PRH = 72; // altura das linhas e da faixa do preço
    const rowY = (i) => Y0 + i * RH + (i >= 4 ? PRH : 0);
    const X0 = 318, DX = 33, PS = 0.66; // bonequinhos em 66% (cabem na faixa)
    const totalBtc = D.compra.btc + D.venda.btc || 1, pc = D.compra.btc / totalBtc;
    // ordem de entrada: das regiões mais perto do preço para as mais longe (3,4 → 2,5 → 1,6 → 0,7)
    const ordem = [3, 4, 2, 5, 1, 6, 0, 7];
    const rows = L.map((l, i) => {
      const y = rowY(i), n = Math.min(14, l.bonecos), venda = l.lado === "venda";
      const people = Array.from({ length: n }, (_, k) => `<g class="bk-p" data-r="${i}" data-k="${k}" data-x="${X0 + 16 + k * DX}" data-y="${y + RH - 4}" transform="translate(${X0 + 16 + k * DX} ${y + RH - 4}) scale(${PS})" opacity="0">${boneco(l.lado, i * 13 + k, D.moeda)}</g>`).join("");
      const faixa = `${compact(Math.min(l.p0, l.p1))} – ${compact(Math.max(l.p0, l.p1))}`;
      return `<g class="bk-row ${venda ? "v" : "c"}${l.paredao ? " wall" : ""}" data-r="${i}" opacity="0">
        <rect x="24" y="${y + 3}" width="952" height="${RH - 6}" rx="14" class="bk-band"/>
        ${l.paredao ? `<rect x="24" y="${y + 3}" width="952" height="${RH - 6}" rx="14" class="bk-wallb" fill="url(#${uid}w)"/>` : ""}
        <text x="40" y="${y + 33}" class="bk-px">${esc(pf.trim())} ${esc(faixa)}</text>
        <text x="40" y="${y + 58}" class="bk-side">${venda ? "querem vender" : "querem comprar"}</text>
        ${people}
        ${n === 0 && l.btc > 0 ? `<text x="${X0 + 14}" y="${y + 45}" class="bk-pouco">quase ninguém</text>` : ""}
        <text x="962" y="${y + 33}" text-anchor="end" class="bk-amt">${esc(btc(l.btc))}</text>
        <text x="962" y="${y + 58}" text-anchor="end" class="bk-val">${esc(pf)}${esc(compact(l.valor))}</text>
        ${l.paredao ? `<g class="bk-tag" data-cx="${X0 + 16 + n * DX + 78}" opacity="0"><rect x="${X0 + 16 + n * DX - 4}" y="${y + 15}" width="164" height="36" rx="18" class="bk-tagb"/><text x="${X0 + 16 + n * DX + 78}" y="${y + 40}" text-anchor="middle" class="bk-tagt">🧱 PAREDÃO</text></g>` : ""}
      </g>`;
    }).join("");
    const py = rowY(4) - PRH;
    const svg = `<svg class="dg-svg bk-svg" viewBox="0 0 1000 900">
      <defs><pattern id="${uid}w" width="40" height="20" patternUnits="userSpaceOnUse"><path d="M0 0H40M0 10H40M0 20H40M20 0V10M0 10V20M40 10V20" stroke="currentColor" stroke-width="2" opacity=".18" fill="none"/></pattern></defs>
      <text x="30" y="64" class="bk-title">${H.richSVG(sc.title || "Livro de *ordens*")}</text>
      <text x="30" y="104" class="bk-leg">${esc(D.par.replace("-", "/"))} · ${esc(D.fonte)}</text>
      ${(() => { const t = `= ${br(D.unidade, D.unidade >= 1 ? 0 : D.unidade >= 0.1 ? 2 : 3).replace(/,?0+$/, "")} BTC`, w = t.length * 15.5, ix = 970 - w - 26;
        return `<text x="970" y="${Y0 - 40}" text-anchor="end" class="bk-unit">${esc(t)}</text><g transform="translate(${ix} ${Y0 - 30}) scale(.62)">${boneco("venda", 2, D.moeda)}</g><g transform="translate(${ix - 34} ${Y0 - 30}) scale(.62)">${boneco("compra", 1, D.moeda)}</g><text x="${ix - 60}" y="${Y0 - 40}" text-anchor="end" class="bk-unit">cada</text>`; })()}
      ${rows}
      <g class="bk-price" opacity="0"><rect x="14" y="${py + 6}" width="972" height="${PRH - 12}" rx="${(PRH - 12) / 2}" class="bk-pb"/>
        <text x="44" y="${py + PRH / 2 + 11}" class="bk-pl">▶ PREÇO AGORA</text><text x="956" y="${py + PRH / 2 + 13}" text-anchor="end" class="bk-pv">${esc(pf)}${esc(br(D.preco))}</text></g>
      <g class="bk-trade" opacity="0">
        <g class="tr-b">${pessoaLado("#E0A27A", "#1FA971")}</g>
        <g class="tr-s">${pessoaLado("#F4B78E", "#E5484D")}</g>
        <g class="tr-coin">${moedaBTC}</g><g class="tr-note">${nota(D.moeda)}</g>
        <g class="tr-burst" opacity="0">${[0, 1, 2, 3, 4, 5, 6, 7].map((k) => `<path d="M0 -18 V-34" transform="rotate(${k * 45})" class="tr-ray"/>`).join("")}</g>
        <g class="tr-lab" opacity="0"><rect x="-300" y="-32" width="600" height="60" rx="30" class="bk-tagb ok"/><text y="8" text-anchor="middle" class="bk-tagt">🤝 negócio fechado a ${esc(pf)}${esc(br(D.preco))}</text></g>
      </g>
      <g class="bk-bal" opacity="0">
        <rect x="30" y="${rowY(7) + RH + 14}" width="940" height="30" rx="15" class="bk-balbg"/>
        <rect class="bk-balc" x="30" y="${rowY(7) + RH + 14}" width="0" height="30" rx="15"/>
        <text x="30" y="${rowY(7) + RH + 76}" class="bk-balt c">Compra ${esc(btc(D.compra.btc))} (${br(pc * 100)}%)</text>
        <text x="970" y="${rowY(7) + RH + 76}" text-anchor="end" class="bk-balt v">Venda ${esc(btc(D.venda.btc))} (${br((1 - pc) * 100)}%)</text>
      </g>
      <text x="500" y="${rowY(7) + RH + 112}" text-anchor="middle" class="bk-src">Ordens reais até ${br(D.faixa, 1)}% do preço · ${esc(quando(D.quando))}</text>
    </svg>`;
    const el = H.h(`<section class="scene l-proc l-chart l-book">${svg}</section>`);
    const rowEls = [...el.querySelectorAll(".bk-row")], ppl = [...el.querySelectorAll(".bk-p")], tags = [...el.querySelectorAll(".bk-tag")];
    const price = el.querySelector(".bk-price"), bal = el.querySelector(".bk-bal"), balc = el.querySelector(".bk-balc");
    const tr = { g: el.querySelector(".bk-trade"), b: el.querySelector(".tr-b"), s: el.querySelector(".tr-s"), coin: el.querySelector(".tr-coin"), note: el.querySelector(".tr-note"), burst: el.querySelector(".tr-burst"), lab: el.querySelector(".tr-lab"), arms: [...el.querySelectorAll(".bk-trade .tr-arm")] };
    const FY = py + PRH - 8, SC = 2.3; // pés dos dois sobre a faixa do preço
    let tA = 300, tB = 4000, tT = 300, TD = 2000, rowT = [];
    return {
      el, anims: [],
      layout(ctx) {
        tT = Math.max(200, ctx.as + 100); tB = Math.max(tT + 4200, ctx.as + (ctx.ae - ctx.as) * 0.78);
        TD = clamp((tB - tT) * 0.36, 1500, 2300); // o aperto de mão vem primeiro: ensina o que é "negociar a um preço"
        tA = tT + TD;
        const passo = (tB - tA) / (ordem.length + 0.5);
        rowT = []; ordem.forEach((r, k) => (rowT[r] = tA + passo * (k + 0.4)));
        const walls = L.map((l, i) => (l.paredao ? rowT[i] + passo * 0.9 : null)).filter((x) => x != null);
        this.fx = [{ at: tT + TD * 0.3, faz: "destacar" }, { at: tT + TD * 0.42, faz: "moedas" }, { at: tT + TD * 0.66, faz: "certo" }, ...walls.map((at) => ({ at, faz: "destacar" })), { at: tB + 150, faz: "numero" }];
      },
      update(ts) {
        // NEGÓCIO FECHADO: comprador e vendedor se encontram no preço, apertam as mãos e trocam ₿ por dinheiro
        const u = (ts - tT) / TD, ui = seg(u, 0, 0.22), sh = seg(u, 0.22, 0.4), sw = seg(u, 0.4, 0.66), sai = seg(u, 0.86, 1);
        tr.g.setAttribute("opacity", (u < 0 ? 0 : clamp(u * 12) * (1 - sai)).toFixed(3));
        const bx = 500 - 24 * SC - (1 - out3(ui)) * 260, sx = 500 + 24 * SC + (1 - out3(ui)) * 260, hop = ui < 1 ? -Math.abs(Math.sin(ui * Math.PI * 3)) * 7 : 0;
        const aperto = sh > 0 && sh < 1 ? Math.sin(sh * Math.PI * 4) * 5 : 0;
        tr.b.setAttribute("transform", `translate(${f(bx)} ${f(FY + hop)}) scale(${SC})`);
        tr.s.setAttribute("transform", `translate(${f(sx)} ${f(FY + hop)}) scale(${-SC} ${SC})`);
        tr.arms.forEach((a) => a.setAttribute("transform", `translate(0 ${f(aperto / SC)})`));
        // itens: começam na mão levantada de cada um e trocam de dono num arco
        const hb = [bx - 17 * SC, FY - 70 * SC], hs = [sx + 17 * SC, FY - 70 * SC], e = out3(sw), arc = Math.sin(sw * Math.PI);
        const P = (a, b, alto) => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e - arc * alto];
        const [cx, cy] = P(hs, hb, 90), [nx, ny] = P(hb, hs, 40);
        tr.coin.setAttribute("transform", `translate(${f(cx)} ${f(cy)}) scale(${(SC * (1 + 0.25 * arc)).toFixed(3)}) rotate(${f(sw * 360)})`);
        tr.note.setAttribute("transform", `translate(${f(nx)} ${f(ny)}) scale(${(SC * (1 + 0.2 * arc)).toFixed(3)}) rotate(${f(Math.sin(sw * Math.PI * 2) * 12)})`);
        const bu = seg(u, 0.3, 0.5); tr.burst.setAttribute("opacity", (bu > 0 && bu < 1 ? 1 - bu : 0).toFixed(3)); tr.burst.setAttribute("transform", `translate(500 ${f(FY - 34 * SC)}) scale(${(1 + bu * 1.6).toFixed(3)})`);
        const lb = seg(u, 0.62, 0.78); tr.lab.setAttribute("opacity", clamp(lb * 2).toFixed(3)); tr.lab.setAttribute("transform", `translate(500 ${f(FY - 128 * SC)}) scale(${Math.max(0.001, back(lb)).toFixed(3)})`);
        const pp = seg(ts, tT - 250, tT + 150); price.setAttribute("opacity", pp.toFixed(3)); price.setAttribute("transform", `translate(500 ${f(L.length ? rowY(4) - PRH / 2 : 0)}) scale(${(0.9 + 0.1 * back(pp)).toFixed(3)} 1) translate(-500 ${f(-(rowY(4) - PRH / 2))})`);
        const passo = (tB - tA) / (ordem.length + 0.5);
        rowEls.forEach((r, i) => r.setAttribute("opacity", seg(ts, rowT[i] - 200, rowT[i] + 100).toFixed(3)));
        ppl.forEach((p) => { const r = +p.dataset.r, k = +p.dataset.k, n = Math.min(14, L[r].bonecos) || 1;
          const a = seg(ts, rowT[r] + (k / n) * passo * 0.75, rowT[r] + (k / n) * passo * 0.75 + 260);
          p.setAttribute("opacity", clamp(a * 3).toFixed(3));
          p.setAttribute("transform", `translate(${p.dataset.x} ${p.dataset.y}) scale(${(PS * Math.max(0.001, back(a))).toFixed(3)})`); });
        tags.forEach((t) => { const r = +t.closest(".bk-row").dataset.r, a = seg(ts, rowT[r] + passo * 0.9, rowT[r] + passo * 0.9 + 320), cx = +t.dataset.cx; t.setAttribute("opacity", a.toFixed(3)); t.setAttribute("transform", `translate(${cx} 0) scale(${Math.max(0.001, back(a)).toFixed(3)}) translate(${-cx} 0)`); });
        const bb = seg(ts, tB, tB + 700); bal.setAttribute("opacity", clamp(bb * 3).toFixed(3)); balc.setAttribute("width", f(940 * pc * out3(bb)));
        this.cues = [{ at: tB, el: bal }];
      },
    };
  }

  function liquidez(sc, H) {
    const D = sc.dados, N = D.niveis, pf = D.prefixo, vol = D.modo === "volume";
    const Y0 = 150, Y1 = 790, X0 = 250, X1 = 950;
    const ps = N.map((n) => n.p), pmin = Math.min(...ps), pmax = Math.max(...ps), span = pmax - pmin || 1, rh = (Y1 - Y0) / N.length;
    const Y = (p) => Y1 - ((p - pmin) / span) * (Y1 - Y0 - rh) - rh / 2;
    const tops = vol ? [D.poc] : [...(D.paredoes.venda || []).slice(0, 1).map((x) => x.preco), ...(D.paredoes.compra || []).slice(0, 1).map((x) => x.preco)];
    const near = (p) => tops.some((t) => Math.abs(t - p) <= span / N.length * 0.51);
    const bars = N.map((n, i) => {
      const v = vol ? n.compra : Math.max(n.compra, n.venda), lado = vol ? "vol" : n.venda > n.compra ? "v" : "c", w = (X1 - X0) * v, y = Y(n.p) - rh / 2 + 3;
      return `<g class="lq-bar ${lado}${near(n.p) ? " top" : ""}" data-i="${i}" data-w="${f(w)}"><rect x="${X0}" y="${f(y)}" width="0" height="${f(rh - 6)}" rx="${f(Math.min(8, (rh - 6) / 2))}"/></g>`;
    }).join("");
    const yp0 = clamp(Y(D.preco), Y0, Y1);
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((k) => pmin + span * k).filter((p) => Math.abs(Y(p) - yp0) > 34).map((p) => `<text x="${X0 - 16}" y="${f(Y(p) + 9)}" text-anchor="end" class="lq-tk">${esc(pf.trim())} ${esc(compact(p))}</text>`).join("");
    const labels = vol
      ? `<g class="lq-lab" opacity="0"><text x="${X1}" y="${f(Y(D.poc) - rh / 2 - 12)}" text-anchor="end" class="lq-lt">região onde MAIS se negociou</text></g>`
      : [...(D.paredoes.venda || []).slice(0, 1).map((x) => ({ ...x, l: "paredão de venda" })), ...(D.paredoes.compra || []).slice(0, 1).map((x) => ({ ...x, l: "paredão de compra" }))]
          .map((x) => { const t = `${x.l} · ${btc(x.btc)} em ${pf}${compact(x.preco)}`, ni = N.reduce((m, n, i) => (Math.abs(n.p - x.preco) < Math.abs(N[m].p - x.preco) ? i : m), 0), bw = (X1 - X0) * Math.max(N[ni].compra, N[ni].venda), cabe = X0 + bw + 16 + t.length * 13.5 < 990;
            const acima = x.l.includes("venda"); // venda: rótulo acima da barra; compra: abaixo (não briga com a linha do preço)
            return `<g class="lq-lab" opacity="0"><text x="${cabe ? f(X0 + bw + 14) : X1}" y="${f(cabe ? Y(x.preco) + 9 : acima ? Y(x.preco) - rh / 2 - 10 : Y(x.preco) + rh / 2 + 28)}" text-anchor="${cabe ? "start" : "end"}" class="lq-lt">${esc(t)}</text></g>`; }).join("");
    const yp = clamp(Y(D.preco), Y0, Y1);
    const svg = `<svg class="dg-svg lq-svg" viewBox="0 0 1000 900">
      <text x="30" y="64" class="bk-title">${H.richSVG(sc.title || (vol ? "Regiões de *liquidez*" : "Paredões de *ordens*"))}</text>
      <text x="30" y="106" class="bk-leg">${vol ? `Volume negociado por faixa de preço · ${esc({ "30d": "30 dias", "90d": "3 meses", "6m": "6 meses", "1a": "1 ano", "2a": "2 anos", "5a": "5 anos" }[D.periodo] || D.periodo)}` : `BTC parado em ordens por faixa de preço · ${esc(D.fonte)}`}</text>
      ${ticks}${bars}${labels}
      <g class="lq-now" opacity="0"><line x1="${X0 - 6}" x2="${X1 + 30}" y1="${f(yp)}" y2="${f(yp)}" class="lq-nl"/><rect x="14" y="${f(yp - 24)}" width="${X0 - 20}" height="48" rx="24" class="bk-pb"/><text x="${f(14 + (X0 - 20) / 2)}" y="${f(yp + 9)}" text-anchor="middle" class="lq-nt">agora ${esc(compact(D.preco))}</text></g>
      ${vol ? "" : `<text x="30" y="${Y1 + 52}" class="bk-balt v">▲ acima do preço: ordens de VENDA</text><text x="970" y="${Y1 + 52}" text-anchor="end" class="bk-balt c">▼ abaixo: ordens de COMPRA</text>`}
      <text x="500" y="${Y1 + 98}" text-anchor="middle" class="bk-src">Fonte: ${esc(D.fonte)} · ${esc(quando(D.quando))}</text>
    </svg>`;
    const el = H.h(`<section class="scene l-proc l-chart l-book">${svg}</section>`);
    const bs = [...el.querySelectorAll(".lq-bar")], labs = [...el.querySelectorAll(".lq-lab")], now = el.querySelector(".lq-now");
    // as barras crescem a partir do preço atual para fora (perto primeiro)
    const dist = bs.map((b, i) => Math.abs(N[i].p - D.preco) / span);
    let tA = 300, tB = 4000;
    return {
      el, anims: [],
      layout(ctx) { tA = Math.max(200, ctx.as + 100); tB = Math.max(tA + 1800, ctx.as + (ctx.ae - ctx.as) * 0.65); this.fx = [{ at: tA, faz: "numero" }, { at: tB, faz: "destacar" }]; },
      update(ts) {
        now.setAttribute("opacity", seg(ts, tA - 250, tA + 100).toFixed(3));
        bs.forEach((b, i) => { const a = out3(seg(ts, tA + dist[i] * (tB - tA) * 0.9, tA + dist[i] * (tB - tA) * 0.9 + 450)); b.firstChild.setAttribute("width", f(+b.dataset.w * a)); });
        labs.forEach((l) => { const a = seg(ts, tB, tB + 400); l.setAttribute("opacity", a.toFixed(3)); l.setAttribute("transform", `translate(${f((1 - out3(a)) * 30)} 0)`); });
        this.cues = [{ at: tB, el: labs[0] || now }];
      },
    };
  }

  window.RS_BOOK = { livro, liquidez, boneco, pessoaLado, moedaBTC, nota };
})();
