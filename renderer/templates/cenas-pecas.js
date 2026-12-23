/*
 * Reels Studio — PEÇAS DE DESENHO das histórias da dupla (cenas-plano.js e cenas-produtos.js).
 * Personagens com pose (o brasileiro, a IA, clientes), telas, papel, moedas, loja, cofre, engrenagem...
 * Tudo original, desenhado com as cores do estúdio. Use assim, dentro de uma cena extra:
 *
 *   window.RS_CENA_EXTRAS.push(function (K) {
 *     const { br, ia, poseBr, poseIa, ps } = window.RS_PECAS(K);
 *     return { "minha-cena": { vb: VB, passos: 3, svg: `...`, act(r, q, t) { const [a, b, c] = ps(q, 3); ... } } };
 *   });
 *
 * Quadro alto: VB mostra x de 30 a 770 e y de 20 a 600 (enche o telão do vídeo longo). O chão fica em y = 560.
 * passos: quantas ações a história tem. No roteiro, "passos": ["palavra", ...] diz em que palavra cada ação acontece.
 */
(function () {
  "use strict";
  window.RS_PECAS = function (K) {
    const { tr, set, op, seg, f, P, clamp } = K;
    const VB = "30 20 740 580";

    /* ---- atalhos de SVG ---- */
    const G = (k, x, y, miolo, a = 0, s = 1, extra = "") => `<g data-p="${k}" transform="${tr(x, y, a, s)}" ${extra}>${miolo}</g>`;
    const em = (x, y, miolo, a = 0, s = 1) => `<g transform="${tr(x, y, a, s)}">${miolo}</g>`;
    const rc = (x, y, w, h, r, c, e = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="${c}" ${e}/>`;
    const cc = (x, y, r, c, e = "") => `<circle cx="${x}" cy="${y}" r="${r}" class="${c}" ${e}/>`;
    const pt = (d, c, e = "") => `<path d="${d}" class="${c}" ${e}/>`;
    const ln = (d, c, w = 6, e = "") => `<path d="${d}" fill="none" class="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`;
    const tx = (x, y, s, t, c = "cn-ink", e = "") => `<text x="${x}" y="${y}" text-anchor="middle" class="cn-t ${c}" font-size="${s}" ${e}>${t}</text>`;
    const te = (x, y, s, t, c = "cn-ink", e = "") => `<text x="${x}" y="${y}" class="cn-t ${c}" font-size="${s}" ${e}>${t}</text>`;
    const sombra = (x, y, rx) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${Math.max(5, Math.round(rx * 0.12))}" class="k-floor"/>`;
    const rep = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");

    /** progresso de cada ação: q (0..1 da história inteira) → n valores de 0 a 1, um por ação */
    const ps = (q, n) => Array.from({ length: n }, (_, i) => clamp(q * n - i));
    /** aparece: escala com um pulinho */
    const pop = (r, k, x, y, p, a = 0, s = 1) => { const e = P(r, k); set(e, tr(x, y, a, Math.max(0.001, K.back(p) * s))); op(e, p > 0 ? 1 : 0); };
    /** mostra ou esconde com transparência */
    const some = (r, k, v) => op(P(r, k), v);
    const lerp = (a, b, p) => a + (b - a) * p;
    /** traço que se desenha (pathLength = 100 no elemento) */
    const risca = (r, k, p) => { const e = P(r, k); if (e) { e.setAttribute("stroke-dasharray", "100 100"); e.setAttribute("stroke-dashoffset", f(100 * (1 - p))); e.setAttribute("opacity", p > 0 ? 1 : 0); } };

    /* ---- personagens ---- */
    const braco = (k, x, y, manga, mao, len) => `<g data-p="${k}" transform="${tr(x, y)}">${rc(-10.5, -8, 21, len, 10.5, manga)}${cc(0, len - 3, 12, mao)}</g>`;
    const CABELO = {
      reto: ["", (c) => rc(-36, -92, 72, 22, 11, c)],
      coque: [(c) => cc(0, -98, 15, c), (c) => rc(-37, -90, 74, 21, 10, c)],
      longo: [(c) => rc(-45, -86, 90, 82, 36, c), (c) => pt("M-37 -58 Q-34 -90 0 -90 Q34 -90 37 -58 Q10 -66 0 -78 Q-10 -66 -37 -58Z", c)],
      black: [(c) => cc(0, -64, 47, c), () => ""],
    };
    const pele = (h) => (h ? `style="fill:${h}"` : "");
    /** gente: ombros em (±34, 14), pés em y = 110 */
    const gente = (k, x, y, s, o = {}) => {
      const cor = o.cor || "k-blue", cab = CABELO[o.cabelo || "reto"], cc0 = o.corCabelo || "k-browndark";
      const mao = (l) => `<g data-p="${k}-${l}" transform="${tr(l === "l" ? -34 : 34, 14)}">${rc(-10.5, -8, 21, 62, 10.5, cor)}${cc(0, 59, 12, "k-skin", pele(o.pele))}</g>`;
      return `<g data-p="${k}" transform="${tr(x, y, 0, s)}">${mao("l")}${rc(-42, -10, 84, 120, 38, cor)}${o.peito || ""}
        <g data-p="${k}-h">${cab[0] ? cab[0](cc0) : ""}${cc(0, -48, 38, "k-skin", pele(o.pele))}${cab[1](cc0)}
          <g data-p="${k}-e" transform="translate(0 -50)">${cc(-13, 0, 5, "k-ink")}${cc(13, 0, 5, "k-ink")}</g>
          <path data-p="${k}-m" d="${BOCA.sorri}" fill="none" class="s-ink" stroke-width="4" stroke-linecap="round"/></g>${mao("r")}</g>`;
    };
    const BOCA = { sorri: "M-12 -32 Q0 -24 12 -32", reta: "M-10 -29 H10", triste: "M-11 -25 Q0 -33 11 -25", oh: "M-6 -28 a6 7 0 1 0 12 0 a6 7 0 1 0 -12 0" };
    /** o brasileiro: camisa amarela com faixa verde */
    const br = (k, x, y, s = 1.2) => gente(k, x, y, s, { cor: "k-yellow", peito: rc(-42, 34, 84, 16, 0, "k-green") });
    /** a IA: robozinho laranja com rosto de tela */
    const ia = (k, x, y, s = 1.2, cor = "k-orange") => `<g data-p="${k}" transform="${tr(x, y, 0, s)}">
      <path d="M0 -92 V-74" class="s-steel" stroke-width="6" stroke-linecap="round"/>${cc(0, -98, 9, "k-yellow", `data-p="${k}-a"`)}
      ${braco(k + "-l", -33, 14, cor, cor, 54)}${rc(-38, 0, 76, 62, 24, cor)}${rc(-22, 16, 44, 26, 10, "k-paper", 'opacity=".5"')}
      <g data-p="${k}-h">${rc(-56, -78, 112, 84, 32, cor)}${rc(-44, -66, 88, 60, 24, "k-dark")}
        <g data-p="${k}-e" transform="translate(0 -38)"><ellipse cx="-17" rx="10" ry="13" class="k-teal"/><ellipse cx="17" rx="10" ry="13" class="k-teal"/>${cc(-13, -5, 4, "k-paper")}${cc(21, -5, 4, "k-paper")}</g>
        <path data-p="${k}-m" d="M-8 -18 Q0 -12 8 -18" fill="none" class="s-teal" stroke-width="3.5" stroke-linecap="round"/></g>
      ${braco(k + "-r", 33, 14, cor, cor, 54)}</g>`;
    const pisca = (t, fase = 0) => { const ph = ((t + fase) % 3100) / 3100; return ph > 0.95 ? 1 - Math.sin(((ph - 0.95) / 0.05) * Math.PI) * 0.9 : 1; };
    /* Pose de um quadro. o = { l, r: ângulo dos braços (0 = para baixo, + abre para a esquerda, - para a direita), a: inclinação,
       cab: inclinação da cabeça, olha: [x, y], boca, fala: true mexe a boca, sx, sy: comprimir e esticar } */
    const poseBr = (r, k, x, y, s, t, o = {}) => {
      const b = 1 + 0.012 * Math.sin(t / 420 + x), [ox, oy] = o.olha || [0, 0];
      set(P(r, k), tr(x, y, o.a || 0, s * (o.sx || 1), s * b * (o.sy || 1)));
      set(P(r, k + "-l"), tr(-34, 14, o.l || 0)); set(P(r, k + "-r"), tr(34, 14, o.r || 0));
      set(P(r, k + "-h"), `rotate(${f(o.cab || 0)} 0 -12)`);
      set(P(r, k + "-e"), `translate(${f(ox)} ${f(-50 + oy)}) scale(1 ${f(pisca(t, x * 7))})`);
      const m = P(r, k + "-m"), boca = o.fala ? (Math.sin(t / 70) > 0 ? "oh" : "sorri") : o.boca || "sorri";
      if (m && m.dataset.b !== boca) { m.dataset.b = boca; m.setAttribute("d", BOCA[boca]); }
    };
    const poseIa = (r, k, x, y, s, t, o = {}) => {
      const [ox, oy] = o.olha || [0, 0];
      set(P(r, k), tr(x, y + 4 * s * Math.sin(t / 380 + x), o.a || 0, s * (o.sx || 1), s * (o.sy || 1)));
      set(P(r, k + "-l"), tr(-33, 14, o.l || 0)); set(P(r, k + "-r"), tr(33, 14, o.r || 0));
      set(P(r, k + "-h"), `rotate(${f(o.cab || 0)} 0 -6)`);
      set(P(r, k + "-e"), `translate(${f(ox)} ${f(-38 + oy)}) scale(1 ${f(pisca(t, x * 5 + 900) * (o.olho || 1))})`);
      op(P(r, k + "-a"), 0.88 + 0.12 * Math.sin(t / 240));
      const m = P(r, k + "-m"), boca = o.triste ? "M-8 -14 Q0 -21 8 -14" : o.fala && Math.sin(t / 70) > 0 ? "M-6 -16 a6 5 0 1 0 12 0 a6 5 0 1 0 -12 0" : "M-8 -18 Q0 -12 8 -18";
      if (m && m.getAttribute("d") !== boca) m.setAttribute("d", boca);
    };

    /* ---- coisas ---- */
    /** balão de fala: (x, y) é a ponta */
    const balao = (k, x, y, w, linhas, cor = "k-paper", tc = "cn-ink", fs = 28, lado = 0) => {
      const alt = 26 + linhas.length * (fs + 6);
      return `<g data-p="${k}" transform="${tr(x, y, 0, 0.001)}"><rect x="${-w / 2 + lado}" y="${-alt - 18}" width="${w}" height="${alt}" rx="20" class="${cor}"/><polygon points="-14,-21 0,0 14,-21" class="${cor}"/><rect x="-13" y="-26" width="26" height="8" class="${cor}" style="stroke:none"/>
        ${linhas.map((l, i) => tx(lado, -alt - 5 + fs * 0.88 + i * (fs + 6), fs, l, tc)).join("")}</g>`;
    };
    /** etiqueta: pílula com texto, centro em (0, 0) */
    const larg = (t, fs) => t.length * fs * 0.6 + fs * 1.3;
    const etq = (t, cor = "k-dark", tc = "cn-paper", fs = 24, w = larg(t, fs)) => `${rc(-w / 2, -fs * 0.85, w, fs * 1.7, fs * 0.85, cor)}${tx(0, fs * 0.36, fs, t, tc)}`;
    /** janela de navegador, centro em (0, 0) */
    const janela = (w, h, miolo = "", cor = "k-dark") => `${rc(-w / 2, -h / 2, w, h, 12, "k-paper")}<path d="M${-w / 2} ${-h / 2 + 24} V${-h / 2 + 12} a12 12 0 0 1 12 -12 H${w / 2 - 12} a12 12 0 0 1 12 12 V${-h / 2 + 24}Z" class="${cor}"/>
      ${[0, 1, 2].map((i) => `<circle cx="${-w / 2 + 15 + i * 13}" cy="${-h / 2 + 12}" r="4" fill="${["#FF5A5F", "#FFD23F", "#2BC48A"][i]}"/>`).join("")}${miolo}`;
    /** celular, centro em (0, 0); a tela vai de (-w/2+9, -h/2+22) a (w/2-9, h/2-16) */
    const celular = (w, h, miolo = "") => `${rc(-w / 2, -h / 2, w, h, 20, "k-dark")}${rc(-w / 2 + 9, -h / 2 + 20, w - 18, h - 36, 8, "k-paper", 'style="stroke:none"')}${rc(-16, -h / 2 + 8, 32, 6, 3, "k-ink", 'style="stroke:none"')}${miolo}`;
    /** notebook aberto: tela de 164 × 100, centro da tela em (0, -10) */
    const notebook = (miolo = "") => `${rc(-92, -70, 184, 122, 12, "k-dark")}${rc(-82, -60, 164, 100, 6, "k-ink", 'style="stroke:none"')}${miolo}<path d="M-112 52 H112 L104 68 H-104Z" class="k-steel"/>`;
    const moeda = (t = "US$", r = 26, cor = "k-gold") => `${cc(0, 0, r, cor)}${cc(0, 0, r * 0.74, "k-golddark", 'opacity=".4" style="stroke:none"')}${tx(0, r * 0.3, r * (t.length > 2 ? 0.66 : 0.82), t)}`;
    /** lojinha: centro em (0, 0), 104 × 92 */
    const loja = (cor = "k-red") => `${rc(-44, -18, 88, 62, 6, "k-paper")}${rc(-34, -4, 34, 25, 4, "k-teal", 'opacity=".55"')}${rc(9, -4, 25, 48, 4, "k-browndark")}<path d="M-54 -18 L-43 -50 H43 L54 -18Z" class="${cor}"/>
      ${[-43, -21.5, 0, 21.5, 43].map((x, i) => `<path d="M${x - 10.8} -19 a10.8 11 0 0 0 21.6 0Z" class="${i % 2 ? "k-paper" : cor}"/>`).join("")}`;
    /** robozinho à venda na loja: centro em (0, 0), 56 × 84; dorme = olhos fechados */
    const robo = (cor = "k-teal", dorme = false) => `<path d="M0 -44 V-56" class="s-steel" stroke-width="5" stroke-linecap="round"/>${cc(0, -59, 6, dorme ? "k-gray" : "k-yellow")}${rc(-28, -44, 56, 40, 13, cor)}${rc(-20, 0, 40, 28, 9, cor)}
      ${dorme ? ln("M-16 -24 h10 M6 -24 h10", "s-ink", 3.5) : `${cc(-11, -25, 7.5, "k-paper")}${cc(11, -25, 7.5, "k-paper")}${cc(-10, -24, 3.6, "k-ink", 'style="stroke:none"')}${cc(12, -24, 3.6, "k-ink", 'style="stroke:none"')}`}${ln("M-6 -11 Q0 -7 6 -11", "s-ink", 2.6)}`;
    /** a lupa do Store Finder (o ícone de verdade): aro de raio 60, centro em (0, 0) */
    const lupa = (id) => `<path d="M46 46 L96 96" stroke="#FFC53D" stroke-width="32" stroke-linecap="round"/><clipPath id="cp-${id}"><circle r="55"/></clipPath><circle r="60" fill="#FFF4E0"/>
      <g clip-path="url(#cp-${id})">${[0, 1, 2, 3, 4].map((i) => `<path d="M${-65 + i * 26} -70 h26 v64 a13 13 0 0 1 -26 0Z" fill="${i % 2 ? "#FFFFFF" : "#F04E2E"}"/>`).join("")}<rect x="-39" y="17" width="38" height="24" rx="3" fill="#103C38"/><rect x="12" y="17" width="26" height="50" fill="#103C38"/></g>
      <circle r="60" fill="none" stroke="#FFC53D" stroke-width="13"/>`;
    /** o robô 1 de corpo inteiro: a lupa no lugar da cabeça */
    const roboLupa = (id, s = 1) => em(0, 0, `${rc(-34, 60, 68, 60, 20, "k-teal")}${rc(-16, 74, 32, 20, 8, "k-paper", 'opacity=".55"')}${em(0, 0, lupa(id), 0, 0.92)}`, 0, s);
    /** cupom de papel: topo em (0, 0), largura w, altura h, pé picotado */
    const papel = (w, h, miolo = "") => { const n = Math.round(w / 14), d = w / n; return `<path d="M${-w / 2} 0 H${w / 2} V${h} ${rep(n, (i) => `l${f(-d / 2)} ${i % 1 ? 0 : -8} l${f(-d / 2)} 8 `)}Z" class="k-paper"/>${miolo}`; };
    /** desenho que lembra um QR Code (não é um código de verdade: tem 13 × 13 pontos), centro em (0, 0) */
    const qr = (lado) => {
      const n = 13, c = lado / n, o = -lado / 2; let s = `<rect x="${o - c}" y="${o - c}" width="${lado + 2 * c}" height="${lado + 2 * c}" rx="${c}" fill="#fff"/>`;
      const canto = (i, j) => (i < 5 && j < 5) || (i < 5 && j > 7) || (i > 7 && j < 5);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (!canto(i, j) && ((i * 7 + j * 13 + i * j * 3) % 5 < 2)) s += `<rect x="${f(o + j * c)}" y="${f(o + i * c)}" width="${f(c + 0.3)}" height="${f(c + 0.3)}" fill="#1E1B2E"/>`;
      for (const [i, j] of [[0, 0], [0, 9], [9, 0]]) s += `<rect x="${f(o + j * c)}" y="${f(o + i * c)}" width="${f(4 * c)}" height="${f(4 * c)}" fill="#1E1B2E"/><rect x="${f(o + (j + 0.75) * c)}" y="${f(o + (i + 0.75) * c)}" width="${f(2.5 * c)}" height="${f(2.5 * c)}" fill="#fff"/><rect x="${f(o + (j + 1.35) * c)}" y="${f(o + (i + 1.35) * c)}" width="${f(1.3 * c)}" height="${f(1.3 * c)}" fill="#1E1B2E"/>`;
      return s;
    };
    /** cofre: centro em (0, 0), 150 × 150; a roda é k-v e a porta é k-d */
    const cofre = (k) => `${rc(-62, 66, 24, 18, 4, "k-dark")}${rc(38, 66, 24, 18, 4, "k-dark")}${rc(-75, -75, 150, 150, 20, "k-steel")}${rc(-60, -60, 120, 120, 12, "k-ink")}
      <g data-p="${k}-d">${rc(-60, -60, 120, 120, 12, "k-gray")}${rc(-46, -46, 92, 92, 8, "k-light")}<g data-p="${k}-v">${ln("M-26 0 H26 M0 -26 V26", "s-dark", 7)}${cc(0, 0, 14, "k-gold")}</g></g>`;
    const chave = (cor = "k-gold") => `${cc(-20, 0, 17, cor)}${cc(-22, 0, 6.5, "k-dark", 'style="stroke:none"')}${rc(-6, -5.5, 48, 11, 4, cor)}${rc(24, 2, 9, 14, 3, cor)}${rc(35, 2, 8, 11, 3, cor)}`;
    /** engrenagem de raio R com n dentes */
    const engrenagem = (R, n, cor) => { let d = ""; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, w = Math.PI / n; for (const [k, rr] of [[-0.62, R * 0.82], [-0.38, R], [0.38, R], [0.62, R * 0.82]]) { const b = a + k * w; d += `${d ? "L" : "M"}${f(Math.cos(b) * rr)} ${f(Math.sin(b) * rr)}`; } } return `<path d="${d}Z" class="${cor}"/>`; };
    /** folha de calendário: 150 × 160, centro em (0, 0) */
    const calendario = (mes, miolo = "", cor = "k-red", w = 150, h = 160) => `${rc(-w / 2, -h / 2, w, h, 14, "k-paper")}<path d="M${-w / 2} ${-h / 2 + 42} V${-h / 2 + 14} a14 14 0 0 1 14 -14 H${w / 2 - 14} a14 14 0 0 1 14 14 V${-h / 2 + 42}Z" class="${cor}"/>${tx(0, -h / 2 + 30, 23, mes, "cn-paper")}
      ${[-1, 1].map((i) => rc(i * w * 0.26 - 5, -h / 2 - 9, 10, 20, 5, "k-dark")).join("")}${miolo}`;
    /** impressora térmica: a fenda do papel fica em (0, -44) */
    const impressora = `${rc(-108, -36, 216, 112, 22, "k-dark")}${rc(-84, -48, 168, 20, 10, "k-ink")}${rc(-88, 34, 60, 14, 7, "k-steel")}${cc(74, 41, 9, "k-green")}${cc(48, 41, 6, "k-steel")}`;
    const estrela = (r, cls, e = "") => `<path d="${rep(10, (i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; return `${i ? "L" : "M"}${f(Math.cos(a) * q)} ${f(Math.sin(a) * q)}`; })}Z" class="${cls}" ${e}/>`;
    /** seta reta de (x0, y0) a (x1, y1) */
    const seta = (x0, y0, x1, y1, c = "s-ink", w = 7, k = "") => { const a = Math.atan2(y1 - y0, x1 - x0), h = w * 2.4, p = (o) => `${f(x1 - Math.cos(a + o) * h)} ${f(y1 - Math.sin(a + o) * h)}`; return `<g ${k ? `data-p="${k}"` : ""}>${ln(`M${f(x0)} ${f(y0)} L${f(x1)} ${f(y1)} M${p(0.55)} L${f(x1)} ${f(y1)} L${p(-0.55)}`, c, w)}</g>`; };
    /** ícones simples, centro em (0, 0), perto de 40 × 40 */
    const IC = {
      cupom: em(0, -21, papel(32, 42, ln("M-8 9 H8 M-8 18 H8 M-8 27 H3", "s-steel", 3))),
      prato: `${cc(0, 0, 17, "k-paper")}${cc(0, 0, 10, "k-light", 'style="stroke:none"')}${ln("M-25 -14 V16 M25 -14 V16 M-29 -14 v8 q4 5 8 0 v-8", "s-steel", 3.5)}`,
      livro: `<path d="M0 -12 Q-12 -20 -24 -14 V14 Q-12 8 0 16 Q12 8 24 14 V-14 Q12 -20 0 -12Z" class="k-blue"/>${ln("M0 -12 V15", "s-paper", 3)}`,
      lente: `${ln("M8 8 L20 20", "s-dark", 8)}<circle cx="-3" cy="-3" r="14" class="k-paper" style="stroke:var(--p-dark);stroke-width:6"/>`,
      codigo: `${rc(-24, -18, 48, 36, 7, "k-dark")}${ln("M-9 -7 L-16 0 L-9 7 M9 -7 L16 0 L9 7 M3 -9 L-3 9", "s-teal", 3.5)}`,
      mao: `<path d="M-10 18 V-8 a4 4 0 0 1 8 0 V-16 a4 4 0 0 1 8 0 V-12 a4 4 0 0 1 8 0 V6 q0 14 -12 14Z" class="k-skin"/>`,
      doc: `${rc(-24, -16, 48, 32, 6, "k-paper")}${cc(-11, -3, 6, "k-skin")}${ln("M2 -6 H16 M2 2 H12 M-18 10 H-4", "s-steel", 3)}`,
      banco: `<path d="M-23 -6 L0 -20 L23 -6Z" class="k-red"/>${rc(-19, -5, 7, 18, 1, "k-gray")}${rc(-3.5, -5, 7, 18, 1, "k-gray")}${rc(12, -5, 7, 18, 1, "k-gray")}${rc(-23, 13, 46, 7, 2, "k-steel")}`,
      caneta: `<path d="M-18 18 L-12 4 L10 -18 L18 -10 L-4 12Z" class="k-gold"/>${ln("M-18 18 L-8 14", "s-ink", 4)}`,
      sim: `${cc(0, 0, 18, "k-green")}${ln("M-8 0 L-2 7 L9 -7", "s-paper", 5)}`,
      nao: `${cc(0, 0, 18, "k-red")}${ln("M-7 -7 L7 7 M7 -7 L-7 7", "s-paper", 5)}`,
      grafico: `${rc(-20, 2, 10, 16, 2, "k-teal")}${rc(-5, -8, 10, 26, 2, "k-orange")}${rc(10, -18, 10, 36, 2, "k-green")}`,
      ferramenta: `${ln("M-14 16 L6 -4", "s-steel", 9)}<path d="M2 -14 a13 13 0 0 1 17 -5 l-8 8 5 5 8 -8 a13 13 0 0 1 -17 14Z" class="k-steel"/>`,
      globo: `${cc(0, 0, 20, "k-blue")}${ln("M-20 0 H20 M0 -20 Q-14 0 0 20 M0 -20 Q14 0 0 20", "s-paper", 2.5)}`,
      escudo: `<path d="M0 -22 L20 -14 V2 Q18 16 0 24 Q-18 16 -20 2 V-14Z" class="k-green"/>${ln("M-8 1 L-2 7 L9 -6", "s-paper", 4.5)}`,
      balde: `<path d="M-18 -14 H18 L13 18 H-13Z" class="k-steel"/>${rc(-21, -19, 42, 8, 4, "k-gray")}`,
      sino: `<path d="M-16 10 Q-12 6 -12 -6 a12 12 0 0 1 24 0 Q12 6 16 10Z" class="k-gold"/>${cc(0, 14, 5, "k-golddark")}`,
    };
    /** cartão com ícone em cima e texto embaixo: w × h, centro em (0, 0) */
    const cartao = (w, h, icone, texto, fs = 22, cor = "k-paper", tc = "cn-ink") => `${rc(-w / 2, -h / 2, w, h, 16, cor)}${em(0, -h * 0.14, icone, 0, 1.25)}${tx(0, h / 2 - fs * 0.62, fs, texto, tc)}`;
    /** linha de lista: ícone à esquerda e texto */
    const linha = (w, h, icone, texto, fs = 24, cor = "k-paper", tc = "cn-ink") => `${rc(-w / 2, -h / 2, w, h, 14, cor)}${em(-w / 2 + h * 0.52, 0, icone, 0, h / 62)}${te(-w / 2 + h * 1.02, fs * 0.36, fs, texto, tc)}`;

    return { VB, G, em, rc, cc, pt, ln, tx, te, sombra, rep, ps, pop, some, lerp, risca, braco, gente, br, ia, poseBr, poseIa, pisca, balao, larg, etq, janela, celular, notebook, moeda, loja, robo, lupa, roboLupa, papel, qr, cofre, chave, engrenagem, calendario, impressora, estrela, seta, IC, cartao, linha, seg };
  };
})();
