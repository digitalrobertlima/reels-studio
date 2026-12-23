/*
 * Reels Studio — CENAS ANIMADAS ("layout": "cena").
 * Mini-histórias com vários personagens que ACONTECEM na tela enquanto o Guru explica:
 * a impressora cospe notas e o preço sobe, a nota voa de um celular para o outro no Pix,
 * o banco tranca o dinheiro, a tesoura da taxa corta um pedaço da nota...
 *
 * Feito com os 12 princípios de animação de Thomas e Johnston ("The Illusion of Life", 1981):
 *   antecipação (recua antes de ir), comprimir e esticar (peso no impacto), arcos (nada voa em
 *   linha reta), continuação (o que para ainda balança), entrada e saída suaves, ação secundária
 *   (brilhos, poeira, rastros), exagero nos momentos-chave e encenação (uma ação por vez).
 * Nenhum personagem de terceiros: tudo desenhado aqui, no estilo "papel recortado" do estúdio.
 *
 * API: RS_CENA.svg(nome) → <g> (viewBox 0 0 800 500)
 *      RS_CENA.act(raiz, nome, q, t)  q = progresso da história [0..1], t = ms da cena (balanço contínuo)
 *      RS_CENA.has(nome), RS_CENA.names(), RS_CENA.guess(texto)
 * Tudo é determinístico (só depende de q e t): o mesmo quadro sai igual em qualquer máquina.
 */
(function () {
  "use strict";
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (q, a, b) => clamp((q - a) / (b - a));
  const io = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const out3 = (p) => 1 - Math.pow(1 - p, 3);
  const in2 = (p) => p * p;
  const back = (p) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
  const f = (n) => (+n).toFixed(2);
  const P = (r, k) => r.querySelector(`[data-p="${k}"]`);
  const PA = (r, k) => r.querySelectorAll(`[data-p="${k}"]`);
  const set = (el, tr) => { if (el) el.setAttribute("transform", tr); };
  const op = (el, v) => { if (el) el.setAttribute("opacity", f(clamp(v))); };
  const txt = (el, s) => { if (el && el.textContent !== s) el.textContent = s; };
  // arco (curva de Bézier quadrática): o ponto e o ângulo da tangente — nada voa em linha reta
  const arc = (x0, y0, x1, y1, h, p) => {
    const cx = (x0 + x1) / 2, cy = Math.min(y0, y1) - h, u = 1 - p;
    const x = u * u * x0 + 2 * u * p * cx + p * p * x1, y = u * u * y0 + 2 * u * p * cy + p * p * y1;
    const dx = 2 * u * (cx - x0) + 2 * p * (x1 - cx), dy = 2 * u * (cy - y0) + 2 * p * (y1 - cy);
    return { x, y, a: Math.atan2(dy, dx) * 180 / Math.PI };
  };
  // comprimir e esticar: impacto (p 0→1 depois do contato) — volume constante
  const squash = (p) => { if (p <= 0 || p >= 1) return [1, 1]; const k = Math.sin(p * Math.PI) * Math.exp(-3 * p) * 0.55; return [1 + k, 1 - k]; };
  // continuação: balanço que morre (depois que algo para)
  const wob = (p, amp, n = 3) => (p <= 0 || p >= 1 ? 0 : amp * Math.sin(p * Math.PI * 2 * n) * (1 - p));
  // antecipação: recua um pouco antes de partir (valor negativo no começo)
  const anti = (p, k = 0.25) => (p < k ? -0.12 * Math.sin((p / k) * Math.PI) : io((p - k) / (1 - k)));
  // impacto na cena inteira (tremor curto)
  const shake = (p, amp) => (p <= 0 || p >= 1 ? 0 : amp * Math.sin(p * 70) * (1 - p));
  const tr = (x, y, a = 0, sx = 1, sy = sx) => `translate(${f(x)} ${f(y)}) rotate(${f(a)}) scale(${f(sx)} ${f(sy)})`;

  /* ---------------- peças de desenho (originais) ---------------- */
  const floor = (cx, cy, rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${Math.round(rx * 0.11)}" class="k-floor"/>`;
  // cédula genérica (não reproduz nenhuma nota real): centro em 0,0, 120 × 62
  const NOTE = `<rect x="-60" y="-31" width="120" height="62" rx="8" class="k-green"/><rect x="-50" y="-22" width="100" height="44" rx="5" class="k-greendark" opacity=".35"/>
    <circle cx="0" cy="0" r="15" class="k-paper" opacity=".85"/><text x="0" y="6" text-anchor="middle" class="cn-t cn-ink" font-size="17">R$</text>
    <rect x="-52" y="-25" width="10" height="10" rx="2" class="k-paper" opacity=".5"/><rect x="42" y="15" width="10" height="10" rx="2" class="k-paper" opacity=".5"/>`;
  const NOTE_USD = `<rect x="-60" y="-31" width="120" height="62" rx="8" class="k-steel"/><rect x="-50" y="-22" width="100" height="44" rx="5" class="k-gray" opacity=".5"/>
    <circle cx="0" cy="0" r="15" class="k-paper" opacity=".85"/><text x="0" y="6" text-anchor="middle" class="cn-t cn-ink" font-size="15">US$</text>`;
  const TITULO = `<rect x="-60" y="-34" width="120" height="68" rx="6" class="k-paper"/><rect x="-60" y="-34" width="120" height="14" rx="6" class="k-gold"/><rect x="-44" y="-6" width="88" height="6" rx="3" class="k-gray"/><rect x="-44" y="8" width="60" height="6" rx="3" class="k-gray"/>`;
  const note = (k, extra = "") => `<g data-p="${k}" ${extra}>${NOTE}</g>`;
  const COIN = `<circle r="26" class="k-gold"/><circle r="18" class="k-golddark" opacity=".45"/><text y="8" text-anchor="middle" class="cn-t cn-ink" font-size="22">$</text>`;
  const phone = (k, screen = "") => `<g data-p="${k}"><rect x="-70" y="-130" width="140" height="260" rx="24" class="k-dark"/><rect x="-58" y="-106" width="116" height="214" rx="12" class="k-paper"/>
    <rect x="-20" y="-121" width="40" height="7" rx="3.5" class="k-ink"/>${screen}</g>`;
  const person = (k, cor, x, y, s = 1) => `<g data-p="${k}" transform="${tr(x, y, 0, s)}"><g data-p="${k}-b">
    <rect x="-42" y="-10" width="84" height="120" rx="38" class="${cor}"/><circle cx="0" cy="-48" r="38" class="k-skin"/>
    <circle cx="-13" cy="-50" r="5" class="k-ink"/><circle cx="13" cy="-50" r="5" class="k-ink"/><path d="M-12 -32 Q0 -24 12 -32" fill="none" class="s-ink" stroke-width="4" stroke-linecap="round"/>
    <rect x="-36" y="-92" width="72" height="22" rx="11" class="k-browndark"/></g></g>`;
  const bank = (k, x, y, s = 1) => `<g data-p="${k}" transform="${tr(x, y, 0, s)}">
    <rect x="-150" y="110" width="300" height="22" rx="4" class="k-gray"/><rect x="-132" y="92" width="264" height="20" rx="4" class="k-light"/>
    ${[-108, -52, 22, 78].map((cx) => `<rect x="${cx}" y="-30" width="30" height="122" class="k-paper"/>`).join("")}
    <rect x="-122" y="-52" width="244" height="24" rx="3" class="k-paper"/><polygon points="-140,-50 0,-130 140,-50" class="k-red"/>
    <circle cx="0" cy="-82" r="18" class="k-gold"/><text x="0" y="-74" text-anchor="middle" class="cn-t cn-ink" font-size="22">$</text>
    <rect data-p="${k}-door" x="-22" y="20" width="44" height="72" rx="4" class="k-browndark"/></g>`;
  const sparkle = (k, x, y, s = 1) => `<g data-p="${k}" transform="${tr(x, y, 0, s)}" opacity="0"><path d="M0 -18 L5 -5 L18 0 L5 5 L0 18 L-5 5 L-18 0 L-5 -5Z" class="k-yellow"/></g>`;
  const check = (k, x, y, r = 34) => `<g data-p="${k}" transform="${tr(x, y, 0, 0)}"><circle r="${r}" class="k-green"/><path d="M${-r * .45} 0 L${-r * .1} ${r * .35} L${r * .5} ${-r * .35}" fill="none" class="s-paper" stroke-width="${Math.round(r * .26)}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const cross = (k, x, y, r = 34) => `<g data-p="${k}" transform="${tr(x, y, 0, 0)}"><circle r="${r}" class="k-red"/><path d="M${-r * .4} ${-r * .4} L${r * .4} ${r * .4} M${r * .4} ${-r * .4} L${-r * .4} ${r * .4}" fill="none" class="s-paper" stroke-width="${Math.round(r * .24)}" stroke-linecap="round"/></g>`;
  const lock = (k, x, y, s = 1) => `<g data-p="${k}" transform="${tr(x, y, 0, s)}"><path data-p="${k}-sh" d="M-26 0 V-26 Q-26 -56 0 -56 Q26 -56 26 -26 V0" fill="none" class="s-steel" stroke-width="13" stroke-linecap="round"/>
    <rect x="-40" y="-6" width="80" height="64" rx="12" class="k-gold"/><circle cx="0" cy="20" r="8" class="k-ink"/><rect x="-4" y="22" width="8" height="18" rx="3" class="k-ink"/></g>`;
  const paperLines = (k, x, y, n, w = 170) => `<g data-p="${k}" transform="${tr(x, y)}"><rect x="${-w / 2}" y="-118" width="${w}" height="236" rx="8" class="k-paper"/>
    ${Array.from({ length: n }, (_, i) => { const col = i % 2, row = Math.floor(i / 2), xx = -w / 2 + 14 + col * (w / 2), yy = -96 + row * (200 / Math.ceil(n / 2)); return `<text x="${xx}" y="${yy + 6}" class="cn-t cn-ink" font-size="13">${i + 1}.</text><rect x="${xx + 22}" y="${yy}" width="${w / 2 - 44}" height="4" rx="2" class="k-gray"/>`; }).join("")}</g>`;
  const shop = (k, x, y, cor, icon) => `<g data-p="${k}" transform="${tr(x, y, 0, 1.4)}"><g data-p="${k}-b">
    <rect x="-62" y="-30" width="124" height="88" rx="8" class="k-paper"/><path d="M-72 -30 L-60 -66 L60 -66 L72 -30Z" class="${cor}"/>
    ${[-48, -24, 0, 24, 48].map((cx, i) => `<path d="M${cx - 12} -30 Q${cx} -14 ${cx + 12} -30" class="${i % 2 ? "k-paper" : cor}"/>`).join("")}
    <rect x="-18" y="12" width="36" height="46" rx="4" class="k-browndark"/><g transform="translate(0 -6)">${icon}</g></g></g>`;
  const ICON_PATA = `<circle cx="0" cy="4" r="9" class="k-browndark"/><circle cx="-11" cy="-7" r="4.5" class="k-browndark"/><circle cx="-4" cy="-13" r="4.5" class="k-browndark"/><circle cx="4" cy="-13" r="4.5" class="k-browndark"/><circle cx="11" cy="-7" r="4.5" class="k-browndark"/>`;
  const ICON_SORVETE = `<path d="M-9 0 L0 20 L9 0Z" class="k-gold"/><circle cx="0" cy="-5" r="10" class="k-pink"/>`;
  const ICON_CAIXA = `<rect x="-12" y="-10" width="24" height="20" rx="2" class="k-brown"/><rect x="-12" y="-10" width="24" height="5" class="k-browndark"/>`;

  // loja pequena (rede de comércios): centro em 0,0 na base; ícone por cima do toldo
  const loja = (cor, icon) => `<rect x="-40" y="-26" width="80" height="50" rx="6" class="k-paper"/><path d="M-46 -26 L-38 -50 L38 -50 L46 -26Z" class="${cor}"/>
    <rect x="-11" y="2" width="22" height="22" rx="3" class="k-browndark"/><g transform="translate(0 -14) scale(.8)">${icon}</g>`;
  const ICON_PAO = `<path d="M-12 4 Q-14 -10 0 -11 Q14 -10 12 4Z" class="k-gold"/>`;
  const ICON_CAFE = `<rect x="-9" y="-8" width="16" height="16" rx="3" class="k-brown"/><path d="M7 -4 Q14 -2 7 4" fill="none" class="s-brown" stroke-width="3"/>`;
  const ICON_TESOURA = `<circle cx="-6" cy="6" r="5" fill="none" class="s-red" stroke-width="3"/><circle cx="6" cy="6" r="5" fill="none" class="s-red" stroke-width="3"/><path d="M-4 2 L8 -12 M4 2 L-8 -12" class="s-steel" stroke-width="3"/>`;
  const ICON_GALAO = `<rect x="-8" y="-10" width="16" height="20" rx="5" class="k-blue"/><rect x="-4" y="-14" width="8" height="5" rx="2" class="k-bluedark"/>`;
  const ICON_REMEDIO = `<rect x="-11" y="-4" width="22" height="9" rx="4.5" class="k-red"/><rect x="0" y="-4" width="11" height="9" rx="4.5" class="k-paper"/>`;
  const ICON_MOTO = `<circle cx="-8" cy="6" r="5" class="k-dark"/><circle cx="8" cy="6" r="5" class="k-dark"/><path d="M-8 6 L0 -4 L8 6" fill="none" class="s-orange" stroke-width="4"/>`;
  // nós do Bitcoin espalhados pelo globo (posições fixas, sorteio feito uma vez)
  const BTC_NOS = Array.from({ length: 46 }, (_, i) => { const a = i * 2.399963, rr = 140 * Math.sqrt((i + 0.5) / 46); return [Math.round(400 + rr * Math.cos(a)), Math.round(250 + rr * Math.sin(a))]; });
  const RODA_LOJAS = [[400, 280, "k-teal", ICON_PATA], [270, 220, "k-pink", ICON_SORVETE], [530, 220, "k-orange", ICON_CAIXA], [400, 150, "k-gold", ICON_PAO],
    [250, 340, "k-red", ICON_REMEDIO], [550, 340, "k-blue", ICON_GALAO], [130, 270, "k-brown", ICON_CAFE], [670, 270, "k-purple", ICON_TESOURA],
    [300, 430, "k-green", ICON_MOTO], [500, 430, "k-yellow", ICON_PAO], [140, 150, "k-pink", ICON_CAFE], [660, 150, "k-teal", ICON_GALAO]];
  const RODA_ENTRA = [0, 0, 0, 0.16, 0.24, 0.3, 0.38, 0.44, 0.5, 0.55, 0.6, 0.64];
  const RODA_ARESTAS = [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [0, 4], [1, 4], [0, 5], [2, 5], [1, 6], [4, 6], [2, 7], [5, 7], [4, 8], [8, 9], [5, 9], [6, 10], [3, 10], [7, 11], [3, 11]];
  const RODA_ROTAS = [[0, 1, 2], [3, 1, 4, 0, 5, 2], [6, 4, 8, 9, 5, 7, 2, 3], [10, 3, 11, 7, 5, 0, 1, 6], [8, 4, 0, 2, 7, 11, 3, 1, 6, 10]];
  const REDE_A = [[130, 200, "k-teal", ICON_PATA], [290, 200, "k-pink", ICON_SORVETE], [110, 330, "k-gold", ICON_PAO], [212, 280, "k-orange", ICON_CAIXA], [310, 345, "k-blue", ICON_GALAO]];
  const REDE_A_ARESTAS = [[0, 1], [0, 3], [1, 3], [2, 3], [3, 4], [0, 2], [1, 4]];
  const REDE_A_ROTAS = [[0, 1, 3], [2, 3, 4, 1, 0], [4, 3, 0, 2]];
  const REDE_B = [[480, 190, "k-teal", ICON_PATA], [700, 190, "k-pink", ICON_SORVETE], [470, 360, "k-gold", ICON_PAO], [706, 360, "k-orange", ICON_CAIXA]];
  const REDE_B_ROTAS = [[0, 1, 3], [2, 3, 0]];
  const BANK_ART = `<rect x="-150" y="110" width="300" height="22" rx="4" class="k-gray"/><rect x="-132" y="92" width="264" height="20" rx="4" class="k-light"/>
    ${[-108, -52, 22, 78].map((cx) => `<rect x="${cx}" y="-30" width="30" height="122" class="k-paper"/>`).join("")}
    <rect x="-122" y="-52" width="244" height="24" rx="3" class="k-paper"/><polygon points="-140,-50 0,-130 140,-50" class="k-red"/>
    <circle cx="0" cy="-82" r="18" class="k-gold"/><text x="0" y="-74" text-anchor="middle" class="cn-t cn-ink" font-size="22">$</text><text x="0" y="168" text-anchor="middle" class="cn-t cn-ink" font-size="44">bancos</text>`;

  /* ---------------- as cenas ---------------- */
  const CENAS = {
    /* 1. INFLAÇÃO — 10 pães, 10 notas: cada pão custa 1. Entram mais 10 notas: cada pão passa a custar 2.
       (Modelo simplificado de propósito: a mesma quantidade de pães e o dobro de dinheiro.) */
    inflacao: {
      svg: `${floor(560, 452, 230)}
        <g data-p="shelf"><rect x="330" y="214" width="460" height="16" rx="6" class="k-browndark"/><rect x="330" y="346" width="460" height="16" rx="6" class="k-browndark"/><rect x="336" y="360" width="16" height="84" class="k-brown"/><rect x="768" y="360" width="16" height="84" class="k-brown"/></g>
        ${Array.from({ length: 10 }, (_, i) => { const c = i % 5, l = Math.floor(i / 5), x = 380 + c * 90, y = l ? 330 : 198; return `<g data-p="pao${i}" transform="translate(${x} ${y})" opacity="0">
          <path d="M-34 0 Q-38 -34 0 -36 Q38 -34 34 0Z" class="k-gold"/><path d="M-18 -26 L-10 -10 M0 -30 L4 -12 M16 -26 L10 -10" class="s-golddark" stroke-width="4" stroke-linecap="round" fill="none"/>
          <g data-p="tg${i}" transform="translate(0 -62)"><rect x="-24" y="-17" width="48" height="30" rx="7" class="k-paper"/><rect x="-18" y="-10" width="18" height="12" rx="2" class="k-green"/><text data-p="pv${i}" x="13" y="6" text-anchor="middle" class="cn-t cn-ink" font-size="17">1</text></g></g>`; }).join("")}
        <g data-p="pile" transform="translate(190 420)">${Array.from({ length: 20 }, (_, i) => { const col = i % 4, row = Math.floor(i / 4); return `<g data-p="pn${i}" transform="${tr(-66 + col * 44, -row * 16, (i % 3) - 1, 0.42)}" opacity="0">${NOTE}</g>`; }).join("")}</g>
        <g transform="translate(190 290)"><rect x="-74" y="-30" width="148" height="56" rx="14" class="k-paper"/><text data-p="cnt" x="0" y="10" text-anchor="middle" class="cn-t cn-ink" font-size="30">10 notas</text></g>
        <g data-p="pr" transform="translate(150 140)"><g data-p="pr-b"><rect x="-88" y="-50" width="176" height="104" rx="18" class="k-gray"/><rect x="-66" y="-74" width="132" height="32" rx="8" class="k-steel"/>
          <rect x="-64" y="20" width="128" height="12" rx="6" class="k-dark"/><circle cx="62" cy="-20" r="9" class="k-red"/><text x="-6" y="-8" text-anchor="middle" class="cn-t cn-ink" font-size="18">dinheiro novo</text></g></g>
        ${Array.from({ length: 10 }, (_, i) => note(`fn${i}`, 'opacity="0"')).join("")}
        <g data-p="eq" opacity="0" transform="translate(560 462)"><rect x="-200" y="-34" width="400" height="64" rx="18" class="k-dark"/><text x="0" y="10" text-anchor="middle" class="cn-t cn-paper" font-size="26">10 pães · 20 notas = 2 cada</text></g>`,
      act(r, q, t) {
        // 1) os pães chegam na prateleira, cada um com a etiqueta "1 nota"; as 10 notas já estão no bolso da cidade
        for (let i = 0; i < 10; i++) { const p = seg(q, 0.02 + i * 0.012, 0.1 + i * 0.012); op(P(r, `pao${i}`), p > 0 ? 1 : 0); const [sx, sy] = squash(seg(q, 0.1 + i * 0.012, 0.2 + i * 0.012)); const c = i % 5, l = Math.floor(i / 5); set(P(r, `pao${i}`), tr(380 + c * 90, (l ? 330 : 198) - 60 * (1 - out3(p)), 0, sx, sy)); }
        for (let i = 0; i < 10; i++) op(P(r, `pn${i}`), q > 0.04 + i * 0.01 ? 1 : 0);
        // 2) a máquina de dinheiro novo (antecipação: afunda) e cospe mais 10 notas em arco até a pilha
        const a = seg(q, 0.24, 0.3), pr = seg(q, 0.3, 0.64);
        const sy = a < 1 ? 1 - 0.12 * Math.sin(a * Math.PI) : 1 + 0.035 * Math.sin(t / 40) * (pr > 0 && pr < 1 ? 1 : 0);
        set(P(r, "pr-b"), `translate(0 54) scale(${f(2 - sy)} ${f(sy)}) translate(0 -54)`);
        let chegou = 0;
        for (let i = 0; i < 10; i++) {
          const p = seg(pr, i * 0.07, i * 0.07 + 0.3), n = P(r, `fn${i}`), k = 10 + i, col = k % 4, row = Math.floor(k / 4);
          const tx = 190 - 66 + col * 44, ty = 420 - row * 16;
          if (p <= 0 || p >= 1) op(n, 0); else { const o = arc(150, 170, tx, ty, 120, io(p)); op(n, 1); set(n, tr(o.x, o.y, o.a * 0.5 + 300 * p, 0.55)); }
          const landed = pr >= i * 0.07 + 0.3; if (landed) chegou++;
          op(P(r, `pn${k}`), landed ? 1 : 0);
          const [sx2, sy2] = squash(seg(pr, i * 0.07 + 0.3, i * 0.07 + 0.42));
          set(P(r, `pn${k}`), tr(-66 + col * 44, -row * 16, (k % 3) - 1, 0.42 * sx2, 0.42 * sy2));
        }
        txt(P(r, "cnt"), `${10 + chegou} notas`);
        // 3) as etiquetas viram, uma por uma: agora cada pão custa 2 notas
        for (let i = 0; i < 10; i++) {
          const p = seg(q, 0.68 + i * 0.016, 0.74 + i * 0.016), flip = Math.abs(Math.cos(p * Math.PI));
          txt(P(r, `pv${i}`), p >= 0.5 ? "2" : "1");
          set(P(r, `tg${i}`), `translate(0 -62) scale(${f(1 + 0.2 * Math.sin(p * Math.PI))} ${f(p > 0 && p < 1 ? flip : 1)})`);
          const tag = P(r, `tg${i}`).firstElementChild; tag.setAttribute("class", p >= 0.5 ? "k-yellow" : "k-paper");
        }
        const e = seg(q, 0.88, 0.96); op(P(r, "eq"), e > 0 ? 1 : 0); set(P(r, "eq"), tr(560, 462, 0, 0.9 * back(e)));
      },
    },

    /* 2. PIX / TRANSFERÊNCIA — a nota voa de um celular para o outro */
    pix: {
      svg: `${floor(180, 440, 110)}${floor(620, 440, 110)}
        <g transform="translate(180 300)">${phone("pa", `<rect x="-44" y="-84" width="88" height="22" rx="8" class="k-blue"/><text data-p="sa" x="0" y="-6" text-anchor="middle" class="cn-t cn-ink" font-size="30">R$ 50</text><rect x="-40" y="22" width="80" height="10" rx="5" class="k-light"/>`)}</g>
        <g transform="translate(620 300)">${phone("pb", `<rect x="-44" y="-84" width="88" height="22" rx="8" class="k-teal"/><text data-p="sb" x="0" y="-6" text-anchor="middle" class="cn-t cn-ink" font-size="30">R$ 0</text><rect x="-40" y="22" width="80" height="10" rx="5" class="k-light"/>`)}</g>
        ${[0, 1, 2].map((i) => `<g data-p="gh${i}" opacity="0">${NOTE}</g>`).join("")}
        ${note("n")}${check("ok", 620, 360, 30)}${sparkle("sp0", 580, 150)}${sparkle("sp1", 690, 190, .7)}`,
      act(r, q, t) {
        const a = seg(q, 0.05, 0.2), fly = seg(q, 0.2, 0.62), land = seg(q, 0.62, 0.78);
        let x = 180, y = 330, ang = 0, s = 0.8;
        if (fly <= 0) { y = 330 + 14 * Math.sin(a * Math.PI); s = 0.8 * (1 + 0.08 * Math.sin(a * Math.PI)); set(P(r, "pa"), `scale(1 ${f(1 - 0.05 * Math.sin(a * Math.PI))})`); }
        else if (fly < 1) { const o = arc(180, 330, 620, 330, 260, io(fly)); x = o.x; y = o.y; ang = o.a * 0.7; s = 0.8 + 0.25 * Math.sin(fly * Math.PI); }
        else { x = 620; y = 330; s = 0.8; }
        const [sx, sy] = squash(land);
        op(P(r, "n"), q > 0.8 ? 1 - seg(q, 0.8, 0.86) : 1);
        set(P(r, "n"), tr(x, y, ang, s * sx, s * sy));
        for (let i = 0; i < 3; i++) { const d = (i + 1) * 0.06, p = fly - d; const g = P(r, `gh${i}`); if (fly <= 0 || fly >= 1 || p <= 0) { op(g, 0); continue; } const o = arc(180, 330, 620, 330, 260, io(p)); op(g, 0.28 - i * 0.08); set(g, tr(o.x, o.y, o.a * 0.7, 0.7)); }
        set(P(r, "pb"), `scale(${f(sx)} ${f(sy)})`);
        const m = seg(q, 0.62, 0.8);
        txt(P(r, "sa"), `R$ ${Math.round(50 - 20 * seg(q, 0.2, 0.4))}`);
        txt(P(r, "sb"), `R$ ${Math.round(20 * m)}`);
        const c = seg(q, 0.78, 0.9); set(P(r, "ok"), tr(620, 360 + 40, 0, back(c)));
        [0, 1].forEach((i) => op(P(r, `sp${i}`), Math.sin(seg(q, 0.8 + i * 0.04, 1) * Math.PI)));
      },
    },

    /* 3. BANCO TRAVA — o dinheiro entra e o banco fecha com grade, corrente e cadeado */
    banco: {
      svg: `${floor(400, 440, 210)}${bank("bk", 400, 300, 1.15)}
        ${[0, 1, 2].map((i) => note(`in${i}`, 'opacity="0"')).join("")}
        <g data-p="bars" opacity="0">${[-90, -60, -30, 0, 30, 60, 90].map((x) => `<rect x="${400 + x - 6}" y="250" width="12" height="160" rx="5" class="k-steel"/>`).join("")}<rect x="296" y="246" width="208" height="14" rx="6" class="k-dark"/></g>
        <g data-p="chain" opacity="0">${Array.from({ length: 9 }, (_, i) => `<ellipse cx="${300 + i * 25}" cy="330" rx="15" ry="9" fill="none" class="s-gray" stroke-width="7"/>`).join("")}</g>
        ${lock("lk", 400, 330, 1)}
        <g data-p="stamp" opacity="0"><rect x="-150" y="-36" width="300" height="72" rx="10" fill="none" class="s-red" stroke-width="9"/><text x="0" y="17" text-anchor="middle" class="cn-t cn-red" font-size="48">BLOQUEADO</text></g>
        ${[0, 1, 2, 3, 4].map((i) => `<circle data-p="pf${i}" r="16" class="k-light" opacity="0"/>`).join("")}`,
      act(r, q, t) {
        for (let i = 0; i < 3; i++) { const p = seg(q, i * 0.09, i * 0.09 + 0.2), n = P(r, `in${i}`); if (p <= 0 || p >= 1) { op(n, 0); continue; } const o = arc(80 + i * 30, 160, 400, 370, 90, io(p)); op(n, 1); set(n, tr(o.x, o.y, o.a * 0.5, 0.7 * (1 - 0.6 * in2(p)))); }
        const an = seg(q, 0.36, 0.44); // antecipação: o banco "respira" antes de fechar
        const bars = seg(q, 0.44, 0.56), ch = seg(q, 0.56, 0.7), lk = seg(q, 0.68, 0.78), st = seg(q, 0.82, 0.9);
        set(P(r, "bk"), tr(400 + shake(seg(q, 0.9, 1), 7), 300, 0, 1.15 * (1 + 0.03 * Math.sin(an * Math.PI)), 1.15 * (1 - 0.03 * Math.sin(an * Math.PI))));
        op(P(r, "bars"), bars > 0 ? 1 : 0); set(P(r, "bars"), `translate(0 ${f(-170 * (1 - out3(bars)) + wob(seg(q, 0.56, 0.66), 8, 2))})`);
        op(P(r, "chain"), ch > 0 ? 1 : 0); set(P(r, "chain"), `translate(400 330) rotate(${f(-38 * (1 - out3(ch)) + wob(seg(q, 0.7, 0.82), 6, 2))}) scale(${f(0.3 + 0.7 * out3(ch))} 1) translate(-400 -330)`);
        const [sx, sy] = squash(seg(q, 0.78, 0.86));
        set(P(r, "lk"), tr(400, 330 - 260 * (1 - in2(lk)), 0, (lk > 0 ? 1 : 0) * sx, (lk > 0 ? 1 : 0) * sy));
        op(P(r, "stamp"), st > 0 ? 1 : 0);
        set(P(r, "stamp"), tr(400, 150, -8 + wob(seg(q, 0.9, 1), 4, 2), 2.2 - 1.2 * out3(st)));
        for (let i = 0; i < 5; i++) { const p = seg(q, 0.88, 1), a = (i / 5) * Math.PI * 2; op(P(r, `pf${i}`), (1 - p) * (p > 0 ? 0.8 : 0)); set(P(r, `pf${i}`), tr(400 + Math.cos(a) * (150 + 70 * p), 150 + Math.sin(a) * (40 + 40 * p), 0, 0.6 + p)); }
      },
    },

    /* 4. AUTOCUSTÓDIA — a chave sai do banco e vai para o cofre no seu celular */
    chave: {
      svg: `${floor(200, 440, 150)}${floor(620, 440, 100)}${bank("bk", 200, 300, 0.95)}
        <g data-p="dome"><path d="M140 200 Q140 120 200 120 Q260 120 260 200Z" class="k-light" opacity=".55"/><rect x="132" y="196" width="136" height="12" rx="6" class="k-steel"/></g>
        <g transform="translate(620 300)">${phone("ph", `<g data-p="vault"><rect x="-38" y="-46" width="76" height="76" rx="10" class="k-gray"/><circle data-p="wheel" cx="0" cy="-8" r="20" class="k-dark"/><rect x="-3" y="-24" width="6" height="32" rx="3" class="k-paper"/></g><text x="0" y="66" text-anchor="middle" class="cn-t cn-ink" font-size="20">você</text>`)}</g>
        <g data-p="key"><circle cx="-26" cy="0" r="20" fill="none" class="s-gold" stroke-width="11"/><rect x="-8" y="-5" width="66" height="11" rx="5" class="k-gold"/><rect x="38" y="4" width="10" height="16" rx="3" class="k-gold"/><rect x="50" y="4" width="8" height="12" rx="3" class="k-gold"/></g>
        ${[0, 1, 2, 3].map((i) => sparkle(`sp${i}`, 560 + (i % 2) * 120, 150 + Math.floor(i / 2) * 120, 0.8)).join("")}
        <circle data-p="halo" cx="620" cy="292" r="120" fill="none" class="s-green" stroke-width="10" opacity="0"/>`,
      act(r, q, t) {
        const j = seg(q, 0, 0.18), lift = seg(q, 0.18, 0.3), fly = seg(q, 0.3, 0.66), land = seg(q, 0.66, 0.8);
        set(P(r, "dome"), `translate(0 ${f(-90 * out3(lift))})`); op(P(r, "dome"), 1 - seg(q, 0.24, 0.34));
        let x = 200, y = 170, a = Math.sin(t / 90) * 4 * (j > 0 ? 1 : 0) + wob(j, 14, 3), s = 1;
        if (fly > 0 && fly < 1) { const k = anti(fly, 0.2); const o = arc(200, 170, 620, 290, 200, clamp(k)); x = o.x; y = o.y + (k < 0 ? -k * 120 : 0); a = 720 * io(fly); s = 1 + 0.25 * Math.sin(fly * Math.PI); }
        else if (fly >= 1) { x = 620; y = 290; a = 0; s = 0.7; }
        const [sx, sy] = squash(land);
        set(P(r, "key"), tr(x, y, a, s * sx, s * sy)); op(P(r, "key"), 1 - seg(q, 0.74, 0.8));
        set(P(r, "ph"), `scale(${f(sx)} ${f(sy)})`);
        set(P(r, "wheel"), `rotate(${f(270 * io(seg(q, 0.78, 0.9)))} 0 -8)`);
        const g = seg(q, 0.82, 1); op(P(r, "halo"), (1 - g) * (g > 0 ? 1 : 0)); set(P(r, "halo"), `translate(620 292) scale(${f(0.7 + 0.5 * g)}) translate(-620 -292)`);
        for (let i = 0; i < 4; i++) { const p = seg(q, 0.84 + i * 0.03, 1); op(P(r, `sp${i}`), Math.sin(p * Math.PI)); set(P(r, `sp${i}`), tr(560 + (i % 2) * 120, 150 + Math.floor(i / 2) * 120, p * 90, 0.5 + 0.6 * Math.sin(p * Math.PI))); }
      },
    },

    /* 5. GOLPE — o anzol desce pedindo as palavras e o escudo bloqueia */
    golpe: {
      svg: `${floor(400, 445, 160)}
        <path data-p="line" d="M400 -10 V200" class="s-ink" stroke-width="4" fill="none"/>
        <g data-p="hook"><path d="M0 0 V40 Q0 70 -26 70 Q-50 70 -50 46" fill="none" class="s-steel" stroke-width="10" stroke-linecap="round"/><polygon points="-50,46 -60,58 -40,58" class="k-steel"/>
          <g transform="translate(40 -30)"><rect x="0" y="-34" width="230" height="58" rx="18" class="k-paper"/><polygon points="6,10 -14,30 24,18" class="k-paper"/><text x="115" y="2" text-anchor="middle" class="cn-t cn-ink" font-size="21">Me passa suas</text><text x="115" y="22" text-anchor="middle" class="cn-t cn-ink" font-size="21">12 palavras?</text></g></g>
        ${paperLines("paper", 400, 330, 12)}
        <g data-p="shield" opacity="0"><path d="M0 -110 L90 -76 V-6 Q90 70 0 110 Q-90 70 -90 -6 V-76Z" class="k-blue"/><path d="M0 -86 L68 -60 V-6 Q68 52 0 84" class="k-bluedark" opacity=".35"/>
          <path d="M-36 -36 L36 36 M36 -36 L-36 36" class="s-paper" stroke-width="16" stroke-linecap="round"/></g>
        ${check("ok", 520, 400, 26)}`,
      act(r, q, t) {
        const down = seg(q, 0, 0.42), sway = Math.sin(t / 380) * 26 * (1 - seg(q, 0.42, 0.5));
        let hy = -60 + 230 * out3(down), hx = 400 + sway;
        const yank = seg(q, 0.66, 0.82);
        if (yank > 0) { hy = 170 - 420 * in2(yank); hx = 400; }
        set(P(r, "hook"), tr(hx, hy, sway * 0.3, 1, 1 + 0.35 * Math.sin(yank * Math.PI)));
        P(r, "line").setAttribute("d", `M400 -10 L${f(hx)} ${f(hy)}`);
        if (q > 0.74) { const some = 1 - seg(q, 0.74, 0.82); op(P(r, "hook"), some); op(P(r, "line"), some); } else { op(P(r, "hook"), 1); op(P(r, "line"), 1); } // no vertical o anzol ficava parado, cortado, no topo da tela
        const tremble = seg(q, 0.42, 0.55);
        set(P(r, "paper"), tr(400 + shake(tremble, 4), 330, wob(seg(q, 0.82, 1), 3, 2), 1.2));
        const sh = seg(q, 0.53, 0.64); op(P(r, "shield"), sh > 0 ? 1 : 0);
        const [sx, sy] = squash(seg(q, 0.64, 0.76));
        set(P(r, "shield"), tr(400, 230, 0, back(sh) * 0.85 * sx, back(sh) * 0.85 * sy));
        set(P(r, "ok"), tr(520, 400, 0, back(seg(q, 0.86, 0.96))));
      },
    },

    /* 6. TAXA — a nota passa pelo pedágio e a tesoura corta um pedaço */
    taxa: {
      svg: `${floor(400, 446, 300)}<rect x="60" y="380" width="680" height="26" rx="13" class="k-dark"/>${Array.from({ length: 12 }, (_, i) => `<circle data-p="rl${i}" cx="${84 + i * 57}" cy="393" r="9" class="k-gray"/>`).join("")}
        <g transform="translate(400 250)"><rect x="-80" y="-40" width="24" height="130" class="k-red"/><rect x="56" y="-40" width="24" height="130" class="k-red"/><rect x="-96" y="-70" width="192" height="40" rx="8" class="k-yellow"/><text x="0" y="-42" text-anchor="middle" class="cn-t cn-ink" font-size="26">TAXA</text></g>
        <g data-p="note"><g data-p="body"><polygon points="-60,-31 30,-31 60,-1 60,31 -60,31" class="k-green"/><circle cx="-6" cy="0" r="15" class="k-paper" opacity=".85"/><text x="-6" y="6" text-anchor="middle" class="cn-t cn-ink" font-size="17">R$</text></g>
          <g data-p="corner"><polygon points="30,-31 60,-31 60,-1" class="k-green"/></g></g>
        <g data-p="scis" transform="translate(400 170)"><g data-p="b1"><ellipse cx="-30" cy="-34" rx="16" ry="12" fill="none" class="s-red" stroke-width="7"/><rect x="-24" y="-30" width="66" height="10" rx="5" class="k-steel" transform="rotate(30)"/></g>
          <g data-p="b2"><ellipse cx="30" cy="-34" rx="16" ry="12" fill="none" class="s-red" stroke-width="7"/><rect x="-42" y="-30" width="66" height="10" rx="5" class="k-steel" transform="rotate(-30)"/></g><circle r="6" class="k-ink"/></g>
        <g data-p="val" transform="translate(640 120)"><rect x="-70" y="-30" width="140" height="56" rx="12" class="k-paper"/><text data-p="vt" x="0" y="11" text-anchor="middle" class="cn-t cn-ink" font-size="32">R$ 20</text></g>`,
      act(r, q, t) {
        const move = seg(q, 0, 0.42), stop = seg(q, 0.42, 0.62), go = seg(q, 0.62, 1);
        const x = 130 + 290 * io(move) + 230 * io(go), y = 352;
        for (let i = 0; i < 12; i++) set(P(r, `rl${i}`), `rotate(${f((move + go) * 720)} ${84 + i * 57} 393)`);
        const op1 = seg(q, 0.42, 0.5), snip = seg(q, 0.5, 0.54);
        const ang = 22 * out3(op1) * (1 - io(snip)) - 4 * Math.sin(snip * Math.PI);
        set(P(r, "b1"), `rotate(${f(-ang)})`); set(P(r, "b2"), `rotate(${f(ang)})`);
        set(P(r, "scis"), tr(400, 170 + 120 * io(seg(q, 0.38, 0.5)) - 120 * io(seg(q, 0.58, 0.7)), 90));
        set(P(r, "note"), tr(x + shake(snip, 3), y - 8, 0, 1.35));
        const fall = seg(q, 0.54, 0.86);
        if (fall > 0) { const fx = 420 + 40 * fall - x, fy = in2(fall) * 70 - 20 * Math.sin(fall * Math.PI); const bnc = fall > 0.8 ? wob(seg(fall, 0.8, 1), 6, 2) : 0; set(P(r, "corner"), `translate(${f(fx + 12)} ${f(fy + bnc)}) rotate(${f(200 * out3(fall))} 50 -20)`); }
        else set(P(r, "corner"), "");
        const v = q < 0.54 ? 20 : 20 - 2 * seg(q, 0.54, 0.64); txt(P(r, "vt"), `R$ ${v.toFixed(0)}`);
        set(P(r, "val"), tr(640, 120, 0, 1 + 0.25 * Math.sin(seg(q, 0.54, 0.66) * Math.PI)));
        P(r, "vt").setAttribute("class", q > 0.56 ? "cn-t cn-red" : "cn-t cn-ink");
      },
    },

    /* 7. GARANTIA — o dinheiro fica travado no meio e só sai com o código */
    garantia: {
      svg: `${floor(130, 440, 80)}${floor(670, 440, 80)}${floor(400, 440, 110)}
        ${person("cl", "k-blue", 130, 340, 1)}${person("tb", "k-orange", 670, 340, 1)}
        <text x="130" y="470" text-anchor="middle" class="cn-t cn-ink" font-size="22">cliente</text><text x="670" y="470" text-anchor="middle" class="cn-t cn-ink" font-size="22">quem trabalha</text>
        <g data-p="box"><rect x="310" y="290" width="180" height="140" rx="14" class="k-light" opacity=".7"/><rect x="310" y="290" width="180" height="22" rx="10" class="k-steel"/></g>
        ${lock("lk", 400, 270, 0.9)}${note("n")}
        <g data-p="qr" opacity="0"><rect x="-38" y="-38" width="76" height="76" rx="8" class="k-paper"/>${[[-26, -26], [10, -26], [-26, 10]].map(([x, y]) => `<rect x="${x}" y="${y}" width="16" height="16" class="k-ink"/>`).join("")}<rect x="10" y="10" width="7" height="7" class="k-ink"/><rect x="19" y="19" width="7" height="7" class="k-ink"/><rect x="-4" y="-4" width="8" height="8" class="k-ink"/></g>
        ${check("ok", 670, 200, 30)}`,
      act(r, q, t) {
        const to = seg(q, 0.04, 0.3), shut = seg(q, 0.3, 0.38), code = seg(q, 0.44, 0.56), cf = seg(q, 0.56, 0.68), open = seg(q, 0.68, 0.76), out = seg(q, 0.76, 0.94);
        let x = 130, y = 300, a = 0, s = 0.7;
        if (to > 0 && to < 1) { const o = arc(130, 300, 400, 370, 140, io(to)); x = o.x; y = o.y; a = o.a * 0.5; }
        else if (to >= 1 && out <= 0) { x = 400; y = 370 + Math.sin(t / 500) * 3; }
        if (out > 0) { const o = arc(400, 370, 670, 300, 150, io(out)); x = o.x; y = o.y; a = o.a * 0.5; }
        op(P(r, "n"), q > 0.95 ? 1 - seg(q, 0.95, 1) : 1); set(P(r, "n"), tr(x, y, a, s));
        set(P(r, "cl-b"), `rotate(${f(wob(seg(q, 0, 0.12), 6, 2))})`);
        const [sx, sy] = squash(shut);
        set(P(r, "lk"), tr(400, 270, 0, 0.9 * sx, 0.9 * sy));
        set(P(r, "lk-sh"), `translate(0 ${f(-26 * (1 - io(shut)) - 26 * io(open))})`);
        op(P(r, "qr"), code > 0 && cf < 1 ? 1 : 0);
        if (cf > 0) { const o = arc(670, 210, 400, 250, 120, io(cf)); set(P(r, "qr"), tr(o.x, o.y, 0, 0.8 - 0.4 * cf)); } else set(P(r, "qr"), tr(670, 210, 0, back(code) * 0.8));
        set(P(r, "tb-b"), `translate(0 ${f(-14 * Math.sin(seg(q, 0.94, 1) * Math.PI))})`);
        set(P(r, "ok"), tr(670, 200, 0, back(seg(q, 0.9, 1))));
      },
    },

    /* 8. RODA DO DINHEIRO — uma rede de comércios que cresce, e o dinheiro passando de mão em mão */
    roda: {
      svg: (() => {
        const L = RODA_LOJAS;
        let s = `<g data-p="edges">${RODA_ARESTAS.map(([a, b], i) => `<path data-p="e${i}" d="M${L[a][0]} ${L[a][1]} L${L[b][0]} ${L[b][1]}" class="s-gray" stroke-width="5" stroke-dasharray="6 10" fill="none" opacity="0"/>`).join("")}</g>`;
        s += L.map(([x, y, cor, ic], i) => `<g data-p="lj${i}" transform="translate(${x} ${y})" opacity="0"><g data-p="lj${i}-b">${loja(cor, ic)}</g></g>`).join("");
        s += Array.from({ length: 5 }, (_, i) => `<g data-p="c${i}" opacity="0">${COIN}</g>`).join("");
        s += `<g transform="translate(400 470)"><rect x="-150" y="-28" width="300" height="52" rx="14" class="k-dark"/><text data-p="cnt" x="0" y="9" text-anchor="middle" class="cn-t cn-paper" font-size="24">0 vezes de mão em mão</text></g>`;
        return s;
      })(),
      act(r, q, t) {
        const L = RODA_LOJAS, E = RODA_ARESTAS;
        // a rede cresce: cada loja entra com um pulinho, e a ligação aparece junto
        for (let i = 0; i < L.length; i++) { const p = seg(q, RODA_ENTRA[i], RODA_ENTRA[i] + 0.06); op(P(r, `lj${i}`), p > 0 ? 1 : 0); const [sx, sy] = squash(seg(q, RODA_ENTRA[i] + 0.06, RODA_ENTRA[i] + 0.14)); set(P(r, `lj${i}`), tr(L[i][0], L[i][1] - 40 * (1 - out3(p)), 0, (0.6 + 0.4 * out3(p)) * sx, (0.6 + 0.4 * out3(p)) * sy)); }
        E.forEach(([a, b], i) => op(P(r, `e${i}`), seg(q, Math.max(RODA_ENTRA[a], RODA_ENTRA[b]) + 0.04, Math.max(RODA_ENTRA[a], RODA_ENTRA[b]) + 0.1) * 0.8));
        let total = 0;
        const hitAt = new Array(L.length).fill(0);
        for (let k = 0; k < 5; k++) {
          const c = P(r, `c${k}`), rota = RODA_ROTAS[k], ini = 0.06 + k * 0.15, vel = 9 + k * 2;
          const u = Math.max(0, q - ini) * vel; // quantos saltos já deu
          if (q < ini) { op(c, 0); continue; }
          const n = Math.floor(u), p = u - n, a = rota[n % rota.length], b = rota[(n + 1) % rota.length];
          if (!(q > Math.max(RODA_ENTRA[a], RODA_ENTRA[b]))) { op(c, 0); continue; }
          const o = arc(L[a][0], L[a][1] - 30, L[b][0], L[b][1] - 30, 46, io(p));
          const [sx, sy] = p > 0.85 ? squash((p - 0.85) / 0.15) : [1, 1];
          op(c, 1); set(c, tr(o.x, o.y, 0, 0.62 * sx, 0.62 * sy));
          total += n; if (p > 0.85) hitAt[b] = Math.max(hitAt[b], (p - 0.85) / 0.15);
        }
        txt(P(r, "cnt"), `${total} ${total === 1 ? "vez" : "vezes"} de mão em mão`);
        for (let i = 0; i < L.length; i++) { const [sx, sy] = squash(hitAt[i]); set(P(r, `lj${i}-b`), `translate(0 24) scale(${f(sx)} ${f(sy)}) translate(0 -24)`); }
      },
    },

    /* 10. REDE — na rede BRLS o dinheiro vai de carteira para carteira; no Pix, cada pagamento passa pelos bancos */
    rede: {
      svg: (() => {
        const A = REDE_A, B = REDE_B;
        let s = `<rect x="34" y="90" width="356" height="350" rx="24" class="k-light" opacity=".45"/><rect x="410" y="90" width="356" height="350" rx="24" class="k-light" opacity=".45"/>
          <text x="212" y="126" text-anchor="middle" class="cn-t cn-ink" font-size="22">rede BRLS</text><text x="588" y="126" text-anchor="middle" class="cn-t cn-ink" font-size="22">Pix</text>
          <text x="212" y="428" text-anchor="middle" class="cn-t cn-ink" font-size="16">de carteira para carteira</text><text x="588" y="428" text-anchor="middle" class="cn-t cn-ink" font-size="16">passa pelos bancos</text>`;
        s += REDE_A_ARESTAS.map(([a, b]) => `<path d="M${A[a][0]} ${A[a][1]} L${A[b][0]} ${A[b][1]}" class="s-green" stroke-width="5" stroke-dasharray="6 9" fill="none" opacity=".55"/>`).join("");
        s += B.map(([x, y]) => `<path d="M${x} ${y} L588 270" class="s-gray" stroke-width="5" stroke-dasharray="6 9" fill="none" opacity=".7"/>`).join("");
        s += `<g data-p="hub" transform="translate(588 270)"><g data-p="hub-b" transform="scale(.42)">${BANK_ART}</g></g>`;
        s += A.map(([x, y, cor, ic], i) => `<g data-p="a${i}" transform="translate(${x} ${y}) scale(.62)"><g data-p="a${i}-b">${loja(cor, ic)}</g></g>`).join("");
        s += B.map(([x, y, cor, ic], i) => `<g data-p="b${i}" transform="translate(${x} ${y}) scale(.62)"><g data-p="b${i}-b">${loja(cor, ic)}</g></g>`).join("");
        s += Array.from({ length: 3 }, (_, i) => `<g data-p="ca${i}" opacity="0"><circle r="16" class="k-green"/><text y="6" text-anchor="middle" class="cn-t cn-paper" font-size="13">BRLS</text></g>`).join("");
        s += Array.from({ length: 2 }, (_, i) => `<g data-p="cb${i}" opacity="0"><circle r="16" class="k-teal"/><text y="6" text-anchor="middle" class="cn-t cn-paper" font-size="15">Pix</text></g>`).join("");
        // a ponte entre as duas redes (emissora + Reserva): reais de um lado, BRLS do outro
        s += `<g data-p="ponte" opacity="0"><path d="M344 330 Q400 262 456 330" fill="none" class="s-browndark" stroke-width="10"/><path d="M344 330 H456" class="s-brown" stroke-width="8"/>
          ${[364, 382, 400, 418, 436].map((x) => `<path d="M${x} 330 V${330 - 62 * (1 - Math.pow((x - 400) / 56, 2)) + 3}" class="s-browndark" stroke-width="4"/>`).join("")}
          <rect x="354" y="226" width="92" height="30" rx="10" class="k-dark"/><text x="400" y="247" text-anchor="middle" class="cn-t cn-paper" font-size="17">ponte</text></g>
          <g data-p="cx" opacity="0"><circle data-p="cx-pix" r="17" class="k-teal"/><circle data-p="cx-brl" r="17" class="k-green" opacity="0"/><text data-p="cx-t" y="6" text-anchor="middle" class="cn-t cn-paper" font-size="13">Pix</text></g>`;
        return s;
      })(),
      act(r, q, t) {
        const A = REDE_A, B = REDE_B;
        // esquerda: as moedas pulam direto de uma loja para a vizinha
        const hitA = new Array(A.length).fill(0);
        for (let k = 0; k < 3; k++) {
          const c = P(r, `ca${k}`), rota = REDE_A_ROTAS[k], ini = 0.05 + k * 0.1, u = Math.max(0, q - ini) * 7;
          if (q < ini) { op(c, 0); continue; }
          const n = Math.floor(u), p = u - n, a = rota[n % rota.length], b = rota[(n + 1) % rota.length];
          const o = arc(A[a][0], A[a][1] - 22, A[b][0], A[b][1] - 22, 34, io(p));
          op(c, 1); set(c, tr(o.x, o.y)); if (p > 0.85) hitA[b] = Math.max(hitA[b], (p - 0.85) / 0.15);
        }
        A.forEach((_, i) => { const [sx, sy] = squash(hitA[i]); set(P(r, `a${i}-b`), `translate(0 24) scale(${f(sx)} ${f(sy)}) translate(0 -24)`); });
        // direita: cada Pix vai até os bancos no meio e só depois chega na outra loja
        let pulse = 0;
        const hitB = new Array(B.length).fill(0);
        for (let k = 0; k < 2; k++) {
          const c = P(r, `cb${k}`), rota = REDE_B_ROTAS[k], ini = 0.08 + k * 0.17, u = Math.max(0, q - ini) * 3.6;
          if (q < ini) { op(c, 0); continue; }
          const n = Math.floor(u), p = u - n, a = rota[n % rota.length], b = rota[(n + 1) % rota.length];
          let x, y;
          if (p < 0.5) { const s1 = io(p / 0.5); x = B[a][0] + (588 - B[a][0]) * s1; y = B[a][1] - 22 + (270 - B[a][1] + 22) * s1; if (p > 0.42) pulse = Math.max(pulse, (p - 0.42) / 0.16); }
          else { const s2 = io((p - 0.5) / 0.5); x = 588 + (B[b][0] - 588) * s2; y = 270 + (B[b][1] - 22 - 270) * s2; if (p < 0.58) pulse = Math.max(pulse, 1 - (p - 0.5) / 0.16); }
          op(c, 1); set(c, tr(x, y)); if (p > 0.9) hitB[b] = Math.max(hitB[b], (p - 0.9) / 0.1);
        }
        set(P(r, "hub-b"), `scale(${f(0.42 * (1 + 0.12 * pulse))})`);
        // a ponte aparece, e um Pix atravessa: entra como real e sai do outro lado como BRLS
        const pb = seg(q, 0.62, 0.7); op(P(r, "ponte"), pb); set(P(r, "ponte"), `translate(400 330) scale(${f(back(pb))}) translate(-400 -330)`);
        const x1 = seg(q, 0.72, 0.82), x2 = seg(q, 0.82, 0.86), x3 = seg(q, 0.86, 0.96), cx = P(r, "cx");
        if (x1 > 0 && x3 < 1) {
          let x, y;
          if (x1 < 1) { const o = arc(B[2][0], B[2][1] - 22, 400, 268, 40, io(x1)); x = o.x; y = o.y; }
          else if (x2 < 1) { x = 400; y = 268 - 8 * Math.sin(x2 * Math.PI); }
          else { const o = arc(400, 268, A[4][0], A[4][1] - 22, 40, io(x3)); x = o.x; y = o.y; }
          op(cx, 1); set(cx, tr(x, y, 0, 1 + 0.35 * Math.sin(x2 * Math.PI)));
          op(P(r, "cx-pix"), 1 - x2); op(P(r, "cx-brl"), x2); txt(P(r, "cx-t"), x2 >= 0.5 ? "BRLS" : "Pix");
        } else op(cx, 0);
        B.forEach((_, i) => { const [sx, sy] = squash(hitB[i]); set(P(r, `b${i}-b`), `translate(0 24) scale(${f(sx)} ${f(sy)}) translate(0 -24)`); });
      },
    },

    /* 11. CASA DE CÂMBIO — o brasileiro troca reais por dólares; a casa ganha na diferença (spread) */
    cambio: {
      svg: `${floor(130, 440, 80)}${floor(670, 440, 80)}${floor(400, 440, 130)}
        ${person("br", "k-green", 120, 340, 1)}${person("us", "k-blue", 680, 340, 1)}
        <text x="120" y="468" text-anchor="middle" class="cn-t cn-ink" font-size="20">tem reais</text><text x="680" y="468" text-anchor="middle" class="cn-t cn-ink" font-size="20">tem dólares</text>
        <g data-p="booth"><rect x="300" y="250" width="200" height="180" rx="12" class="k-paper"/><path d="M286 250 L300 200 L500 200 L514 250Z" class="k-orange"/>
          <text x="400" y="234" text-anchor="middle" class="cn-t cn-paper" font-size="22">CÂMBIO</text>
          <rect x="318" y="268" width="164" height="70" rx="8" class="k-dark"/>
          <text x="340" y="296" class="cn-t cn-paper" font-size="15">compra</text><rect data-p="bc" x="408" y="284" width="56" height="12" rx="4" class="k-green"/>
          <text x="340" y="324" class="cn-t cn-paper" font-size="15">venda</text><rect data-p="bv" x="408" y="312" width="66" height="12" rx="4" class="k-red"/>
          <g transform="translate(400 392)"><ellipse rx="40" ry="26" class="k-pink"/><rect x="-14" y="-28" width="28" height="6" rx="3" class="k-ink"/><text data-p="spt" y="7" text-anchor="middle" class="cn-t cn-ink" font-size="14">spread</text></g></g>
        <g data-p="n1">${NOTE}</g><g data-p="n2" opacity="0">${NOTE_USD}</g><g data-p="n3">${NOTE_USD}</g><g data-p="n4" opacity="0">${NOTE}</g>
        ${[0, 1].map((i) => `<g data-p="sp${i}" opacity="0"><circle r="12" class="k-gold"/></g>`).join("")}
        ${check("ok1", 120, 230, 24)}${check("ok2", 680, 230, 24)}`,
      act(r, q, t) {
        // ida e volta do brasileiro, depois a do americano; a cada troca, uma moedinha cai no cofrinho do spread
        const leg = (k, x0, y0, x1, y1, a, b) => { const p = seg(q, a, b), n = P(r, k); if (p <= 0) return; op(n, p < 1 ? 1 : 0); const o = arc(x0, y0, x1, y1, 110, io(p)); set(n, tr(o.x, o.y, o.a * 0.4, 0.62)); };
        set(P(r, "n1"), tr(150, 330, 0, 0.62)); set(P(r, "n3"), tr(650, 330, 0, 0.62));
        leg("n1", 150, 330, 400, 300, 0.06, 0.24); leg("n2", 400, 300, 150, 330, 0.3, 0.46);
        op(P(r, "n2"), seg(q, 0.3, 0.31) - seg(q, 0.5, 0.56)); if (q > 0.46) set(P(r, "n2"), tr(150, 330, 0, 0.62));
        leg("n3", 650, 330, 400, 300, 0.52, 0.68); leg("n4", 400, 300, 650, 330, 0.72, 0.88);
        op(P(r, "n4"), seg(q, 0.72, 0.73)); if (q > 0.88) set(P(r, "n4"), tr(650, 330, 0, 0.62));
        [0, 1].forEach((i) => { const p = seg(q, i ? 0.7 : 0.26, i ? 0.8 : 0.36), c = P(r, `sp${i}`); op(c, p > 0 && p < 1 ? 1 : 0); set(c, tr(400, 300 + 80 * in2(p))); });
        const bump = Math.max(...[0.36, 0.8].map((a) => Math.sin(seg(q, a, a + 0.06) * Math.PI)));
        set(P(r, "spt"), `scale(${f(1 + 0.4 * bump)})`);
        set(P(r, "booth"), `translate(400 430) scale(${f(1 + 0.02 * bump)} ${f(1 - 0.02 * bump)}) translate(-400 -430)`);
        set(P(r, "bv"), `translate(${f(-6 * bump)} 0)`);
        set(P(r, "ok1"), tr(120, 230, 0, back(seg(q, 0.46, 0.54)))); set(P(r, "ok2"), tr(680, 230, 0, back(seg(q, 0.88, 0.96))));
        set(P(r, "br-b"), `translate(0 ${f(-12 * Math.sin(seg(q, 0.46, 0.56) * Math.PI))})`); set(P(r, "us-b"), `translate(0 ${f(-12 * Math.sin(seg(q, 0.88, 0.98) * Math.PI))})`);
      },
    },

    /* 12. JEITOS DE TROCAR — de pessoa para pessoa, pelo banco, pela corretora e numa piscina descentralizada */
    trocas: {
      svg: (() => {
        const Q = [[40, 80, "pessoa para pessoa"], [405, 80, "pelo banco"], [40, 283, "pela corretora"], [405, 283, "descentralizado"]];
        let s = Q.map(([x, y, lab], i) => `<g data-p="q${i}"><rect x="${x}" y="${y}" width="355" height="193" rx="18" class="k-light" opacity=".5"/><text x="${x + 177}" y="${y + 182}" text-anchor="middle" class="cn-t cn-ink" font-size="18">${lab}</text></g>`).join("");
        // 0: duas pessoas e um cadeado no meio (troca com garantia)
        s += `<g transform="translate(110 200) scale(.62)"><g data-p="p0a">${person("pa", "k-green", 0, 0, 1)}</g></g><g transform="translate(325 200) scale(.62)"><g data-p="p0b">${person("pb", "k-blue", 0, 0, 1)}</g></g>${lock("lk0", 217, 160, 0.5)}`;
        // 1: banco no meio
        s += `<g transform="translate(585 205) scale(.42)">${BANK_ART.replace('font-size="44">bancos', 'font-size="44">banco')}</g><circle cx="455" cy="200" r="22" class="k-green"/><circle cx="715" cy="200" r="22" class="k-blue"/>`;
        // 2: corretora com o livro de ofertas (barras de compra e venda)
        s += `<g transform="translate(217 380)"><rect x="-70" y="-74" width="140" height="120" rx="10" class="k-paper"/><rect x="-70" y="-74" width="140" height="26" rx="10" class="k-purple"/><text y="-55" text-anchor="middle" class="cn-t cn-paper" font-size="15">corretora</text>
          ${[0, 1, 2].map((i) => `<rect data-p="ob${i}" x="-56" y="${-38 + i * 18}" width="${40 + i * 12}" height="12" rx="3" class="k-green"/><rect data-p="os${i}" x="${56 - (52 - i * 10)}" y="${-38 + i * 18}" width="${52 - i * 10}" height="12" rx="3" class="k-red"/>`).join("")}</g>
          <circle cx="90" cy="380" r="20" class="k-green"/><circle cx="345" cy="380" r="20" class="k-blue"/>`;
        // 3: piscina com dois tanques (reais e dólares) que se equilibram
        s += `<g transform="translate(582 395)"><rect x="-92" y="-92" width="76" height="110" rx="10" class="k-paper"/><rect data-p="tA" x="-88" y="-40" width="68" height="54" rx="6" class="k-green"/>
          <rect x="16" y="-92" width="76" height="110" rx="10" class="k-paper"/><rect data-p="tB" x="20" y="-40" width="68" height="54" rx="6" class="k-blue"/>
          <text x="-54" y="-70" text-anchor="middle" class="cn-t cn-ink" font-size="15">R$</text><text x="54" y="-70" text-anchor="middle" class="cn-t cn-ink" font-size="15">US$</text>
          <path d="M-16 -20 H16" class="s-ink" stroke-width="4"/></g>`;
        s += Array.from({ length: 4 }, (_, i) => `<g data-p="m${i}" opacity="0"><circle r="14" class="k-green"/></g><g data-p="u${i}" opacity="0"><circle r="14" class="k-blue"/></g>`).join("");
        return s;
      })(),
      act(r, q, t) {
        // um quadro por vez (encenação): o ativo acende, os outros ficam calmos
        for (let i = 0; i < 4; i++) { const on = q >= i * 0.25 && q < (i + 1) * 0.25 + (i === 3 ? 1 : 0); op(P(r, `q${i}`), on ? 1 : 0.35); }
        const mv = (i, a, b, h, p, cor) => { const c = P(r, `${cor}${i}`); if (p <= 0 || p >= 1) { op(c, 0); return; } const o = arc(a[0], a[1], b[0], b[1], h, io(p)); op(c, 1); set(c, tr(o.x, o.y)); };
        // 0: as duas moedas param no cadeado e só então seguem
        const p0 = seg(q, 0.02, 0.24);
        mv(0, [110, 170], [217, 170], 40, seg(p0, 0, 0.4), "m"); mv(0, [325, 170], [217, 170], 40, seg(p0, 0, 0.4), "u");
        const lk = seg(p0, 0.4, 0.55); set(P(r, "lk0-sh"), `translate(0 ${f(-20 * io(lk))})`);
        mv(1, [217, 170], [325, 170], 40, seg(p0, 0.55, 0.95), "m"); mv(1, [217, 170], [110, 170], 40, seg(p0, 0.55, 0.95), "u");
        // 1: as moedas vão até o banco e voltam trocadas
        const p1 = seg(q, 0.27, 0.49);
        mv(2, [455, 200], [585, 175], 50, seg(p1, 0, 0.45), "m"); mv(2, [585, 175], [715, 200], 50, seg(p1, 0.55, 1), "m");
        mv(2, [715, 200], [585, 175], 50, seg(p1, 0, 0.45), "u"); mv(3, [585, 175], [455, 200], 50, seg(p1, 0.55, 1), "u");
        // 2: as ordens se encontram no livro e as barras se cruzam
        const p2 = seg(q, 0.52, 0.74);
        for (let i = 0; i < 3; i++) { const k = Math.sin(seg(p2, 0.2 + i * 0.15, 0.5 + i * 0.15) * Math.PI); set(P(r, `ob${i}`), `translate(${f(10 * k)} 0)`); set(P(r, `os${i}`), `translate(${f(-10 * k)} 0)`); }
        mv(3, [90, 380], [217, 360], 40, seg(p2, 0, 0.35), "m"); mv(1, [345, 380], [217, 360], 40, seg(p2, 0, 0.35), "u");
        // 3: entra real numa ponta, sai dólar da outra; os níveis dos tanques se mexem
        const p3 = seg(q, 0.77, 0.99), flow = io(seg(p3, 0.2, 0.7));
        set(P(r, "tA"), `translate(0 ${f(-16 * flow)}) scale(1 ${f(1 + 0.3 * flow)})`); set(P(r, "tB"), `translate(0 ${f(14 * flow)}) scale(1 ${f(1 - 0.26 * flow)})`);
        mv(0, [450, 395], [528, 340], 50, seg(p3, 0, 0.3), "m");
        if (p3 > 0.65) { const c = P(r, "u0"); const p = seg(p3, 0.65, 0.95); if (p < 1) { const o = arc(636, 340, 740, 395, 50, io(p)); op(c, 1); set(c, tr(o.x, o.y)); } else op(c, 0); }
      },
    },

    /* 13. DÓLAR DIGITAL (USDT, USDC) — a empresa guarda dólares e cria fichas na blockchain; e pode congelar */
    stablecoin: {
      svg: (v) => `${floor(400, 446, 300)}
        ${person("cli", "k-teal", 100, 330, 0.9)}<text x="100" y="452" text-anchor="middle" class="cn-t cn-ink" font-size="18">cliente</text>
        <g transform="translate(400 300)"><rect x="-120" y="-110" width="240" height="210" rx="14" class="k-paper"/><rect x="-120" y="-110" width="240" height="44" rx="14" class="${v.cor}"/>
          <text y="-80" text-anchor="middle" class="cn-t cn-paper" font-size="26">${v.emissor}</text>
          <rect x="-96" y="-50" width="110" height="130" rx="10" class="k-gray"/><text x="-41" y="-30" text-anchor="middle" class="cn-t cn-ink" font-size="14">reservas</text>
          <g data-p="res">${Array.from({ length: 6 }, (_, i) => `<g data-p="rs${i}" opacity="0" transform="translate(-41 ${68 - i * 18}) scale(.38)">${i % 2 ? NOTE_USD : TITULO}</g>`).join("")}</g>
          <g data-p="mint"><rect x="30" y="-30" width="70" height="90" rx="10" class="k-steel"/><rect x="40" y="40" width="50" height="10" rx="5" class="k-dark"/><text x="65" y="0" text-anchor="middle" class="cn-t cn-paper" font-size="13">cria</text></g></g>
        <g transform="translate(690 230)"><rect x="-60" y="-44" width="120" height="88" rx="18" class="k-brown"/><text y="-52" text-anchor="middle" class="cn-t cn-ink" font-size="16">carteira</text><text data-p="sal" y="8" text-anchor="middle" class="cn-t cn-paper" font-size="22">0 ${v.token}</text></g>
        <g transform="translate(690 390)"><g data-p="w2"><rect x="-60" y="-40" width="120" height="80" rx="18" class="k-brown"/><text y="6" text-anchor="middle" class="cn-t cn-paper" font-size="18">outra carteira</text></g>
          <g data-p="ice" opacity="0"><rect x="-74" y="-54" width="148" height="108" rx="16" class="k-light" opacity=".85"/><path d="M0 -36 V36 M-31 -18 L31 18 M31 -18 L-31 18" class="s-blue" stroke-width="7" stroke-linecap="round"/><text y="74" text-anchor="middle" class="cn-t cn-red" font-size="18">congelada</text></g></g>
        <g data-p="usd">${NOTE_USD}</g>
        ${Array.from({ length: 3 }, (_, i) => `<g data-p="tk${i}" opacity="0"><circle r="24" class="${v.cor}"/><text y="7" text-anchor="middle" class="cn-t cn-paper" font-size="14">${v.token}</text></g>`).join("")}
        <g data-p="eq" opacity="0" transform="translate(400 120)"><rect x="-190" y="-26" width="380" height="50" rx="14" class="k-dark"/><text y="8" text-anchor="middle" class="cn-t cn-paper" font-size="21">1 ${v.token} = 1 dólar guardado</text></g>`,
      act(r, q, t, v) {
        // 1) os dólares do cliente vão para as reservas da empresa
        const d = seg(q, 0.04, 0.24); if (d < 1) { const o = arc(130, 300, 359, 280, 120, io(d)); op(P(r, "usd"), 1); set(P(r, "usd"), tr(o.x, o.y, o.a * 0.4, 0.6)); } else op(P(r, "usd"), 0);
        for (let i = 0; i < 6; i++) { const p = seg(q, 0.2 + i * 0.03, 0.26 + i * 0.03); op(P(r, `rs${i}`), p > 0 ? 1 : 0); const [sx, sy] = squash(seg(q, 0.26 + i * 0.03, 0.34 + i * 0.03)); set(P(r, `rs${i}`), `translate(-41 ${f(68 - i * 18 - 30 * (1 - out3(p)))}) scale(${f(0.38 * sx)} ${f(0.38 * sy)})`); }
        // 2) a máquina dá um tranco (antecipação) e as fichas saem voando para a carteira
        const a = seg(q, 0.36, 0.42); set(P(r, "mint"), `translate(65 60) scale(${f(1 + 0.06 * Math.sin(a * Math.PI))} ${f(1 - 0.1 * Math.sin(a * Math.PI))}) translate(-65 -60)`);
        let n = 0;
        for (let i = 0; i < 3; i++) { const p = seg(q, 0.42 + i * 0.05, 0.56 + i * 0.05), c = P(r, `tk${i}`); if (p >= 1) n++; if (p <= 0 || p >= 1) { op(c, 0); continue; } const o = arc(465, 300, 690, 230, 90, io(p)); op(c, 1); set(c, tr(o.x, o.y, 0, 0.8 + 0.3 * Math.sin(p * Math.PI))); }
        txt(P(r, "sal"), `${n * 100} ${v.token}`);
        // 3) a empresa pode congelar um endereço: o gelo cai com peso
        const ic = seg(q, 0.7, 0.78); op(P(r, "ice"), ic > 0 ? 1 : 0); const [sx, sy] = squash(seg(q, 0.78, 0.88));
        set(P(r, "ice"), `translate(0 ${f(-160 * (1 - in2(ic)))}) scale(${f(sx)} ${f(sy)})`);
        set(P(r, "w2"), `translate(${f(shake(seg(q, 0.78, 0.9), 4))} 0)`);
        const e = seg(q, 0.88, 0.96); op(P(r, "eq"), e > 0 ? 1 : 0); set(P(r, "eq"), tr(400, 120, 0, back(e)));
      },
    },

    /* 14. PONTE — a moeda fica trancada de um lado e uma cópia nasce do outro (trancar e criar).
       Variante "ponte-hack": o cofre da ponte é arrombado e as cópias ficam sem lastro (Ronin, Wormhole, 2022). */
    ponte: {
      svg: (v) => `<path d="M30 400 Q200 360 330 400 L330 480 L30 480Z" class="k-green" opacity=".55"/><path d="M470 400 Q600 360 770 400 L770 480 L470 480Z" class="k-teal" opacity=".55"/>
        <rect x="30" y="430" width="740" height="50" class="k-blue" opacity=".25"/>
        <text x="180" y="460" text-anchor="middle" class="cn-t cn-ink" font-size="22">${v.a}</text><text x="620" y="460" text-anchor="middle" class="cn-t cn-ink" font-size="22">${v.b}</text>
        <path d="M300 392 Q400 300 500 392" fill="none" class="s-browndark" stroke-width="14"/><path d="M300 392 H500" class="s-brown" stroke-width="10"/>
        ${[330, 360, 400, 440, 470].map((x) => `<path d="M${x} 392 V${392 - 90 * (1 - Math.pow((x - 400) / 100, 2)) + 2}" class="s-browndark" stroke-width="5"/>`).join("")}
        <g data-p="vault" transform="translate(190 330)"><g data-p="vb"><rect x="-56" y="-52" width="112" height="100" rx="12" class="k-gray"/><circle data-p="vw" cy="-2" r="26" class="k-dark"/><rect x="-3" y="-24" width="6" height="44" rx="3" class="k-paper"/></g>
          <g data-p="crack" opacity="0"><path d="M-30 -52 L-8 -10 L-26 18 L-4 48" fill="none" class="s-ink" stroke-width="6"/></g><text y="76" text-anchor="middle" class="cn-t cn-ink" font-size="15">cofre da ponte</text></g>
        <g data-p="orig"><circle r="26" class="k-gold"/><text y="7" text-anchor="middle" class="cn-t cn-ink" font-size="15">${v.m}</text></g>
        <g data-p="copy" opacity="0"><circle r="26" class="k-gold"/><circle r="26" fill="none" class="s-orange" stroke-width="5" stroke-dasharray="6 5"/><text y="7" text-anchor="middle" class="cn-t cn-ink" font-size="15">${v.w}</text></g>
        <g data-p="thief" opacity="0" transform="translate(80 300)"><circle r="26" class="k-dark"/><rect x="-22" y="-8" width="44" height="10" rx="5" class="k-ink"/><circle cx="-8" cy="-4" r="3" class="k-paper"/><circle cx="8" cy="-4" r="3" class="k-paper"/></g>
        <g data-p="msg" opacity="0" transform="translate(400 150)"><rect x="-230" y="-28" width="460" height="54" rx="14" class="${v.risco ? "k-red" : "k-dark"}"/><text y="8" text-anchor="middle" class="cn-t cn-paper" font-size="20">${v.risco ? "o cofre esvaziou: a cópia ficou sem lastro" : "o original fica trancado, a cópia vive do outro lado"}</text></g>`,
      act(r, q, t, v) {
        // 1) a moeda original entra no cofre e é trancada
        const go = seg(q, 0.04, 0.24), spin = seg(q, 0.24, 0.34);
        if (go < 1) { const o = arc(80, 360, 190, 328, 90, io(anti(go, 0.2) > 0 ? io(go) : 0)); set(P(r, "orig"), tr(o.x, o.y, 0, 1 - 0.4 * in2(go))); op(P(r, "orig"), 1); } else op(P(r, "orig"), v.risco && q > 0.7 ? 0 : 0);
        set(P(r, "vw"), `rotate(${f(270 * io(spin))})`);
        const [sx, sy] = squash(seg(q, 0.24, 0.32)); set(P(r, "vb"), `scale(${f(sx)} ${f(sy)})`);
        // 2) a mensagem atravessa a ponte e a cópia nasce do outro lado (com contorno tracejado: é uma cópia)
        const cr = seg(q, 0.36, 0.6), c = P(r, "copy");
        if (cr > 0) { const o = arc(300, 380, 620, 360, 120, io(cr)); op(c, 1); const [s2x, s2y] = squash(seg(q, 0.6, 0.7)); set(c, tr(cr < 1 ? o.x : 620, cr < 1 ? o.y : 360, 0, (0.4 + 0.6 * out3(cr)) * s2x, (0.4 + 0.6 * out3(cr)) * s2y)); } else op(c, 0);
        if (v.risco) {
          // 3) o ladrão arromba o cofre: a original some e a cópia perde a cor
          const th = seg(q, 0.66, 0.76), br = seg(q, 0.76, 0.84);
          op(P(r, "thief"), th > 0 && q < 0.96 ? 1 : 0); set(P(r, "thief"), tr(80 + 60 * io(th) - 120 * io(seg(q, 0.86, 0.96)), 300 - 40 * Math.sin(th * Math.PI)));
          op(P(r, "crack"), br > 0 ? 1 : 0); set(P(r, "vault"), tr(190 + shake(br, 6), 330));
          c.style.opacity = q > 0.84 ? f(1 - 0.6 * seg(q, 0.84, 0.92)) : "";
          set(c, tr(620, 360 + 18 * io(seg(q, 0.84, 0.92)), wob(seg(q, 0.84, 1), 8, 2)));
        }
        const m = seg(q, 0.88, 0.96); op(P(r, "msg"), m > 0 ? 1 : 0); set(P(r, "msg"), tr(400, 150, 0, back(m)));
      },
    },

    /* 15. BITCOIN — milhares de computadores conferem tudo; os mineradores disputam, o vencedor prende o bloco na corrente */
    bitcoin: {
      svg: (() => {
        let s = `<circle cx="400" cy="250" r="150" class="k-light" opacity=".55"/><path d="M290 190 Q330 150 380 175 T470 160 Q520 200 500 250 T430 330 Q370 340 330 300 T290 190Z" class="k-green" opacity=".35"/>`;
        s += BTC_NOS.map(([x, y], i) => `<circle data-p="nd${i}" cx="${x}" cy="${y}" r="7" class="k-dark"/>`).join("");
        s += [[140, 150], [660, 150], [140, 350], [660, 350]].map(([x, y], i) => `<g data-p="mn${i}" transform="translate(${x} ${y})"><rect x="-44" y="-34" width="88" height="62" rx="8" class="k-gray"/><rect x="-34" y="-24" width="68" height="34" rx="4" class="k-dark"/><text data-p="hs${i}" y="0" text-anchor="middle" class="cn-t cn-paper" font-size="13">a3f9</text><rect x="-20" y="30" width="40" height="8" rx="3" class="k-steel"/></g>`).join("");
        s += `<g data-p="blk" opacity="0"><rect x="-34" y="-26" width="68" height="52" rx="8" class="k-orange"/><text y="7" text-anchor="middle" class="cn-t cn-paper" font-size="15">bloco</text></g>`;
        s += `<g transform="translate(400 448)">${Array.from({ length: 6 }, (_, i) => `<g data-p="ch${i}" opacity="${i < 4 ? 1 : 0}" transform="translate(${-250 + i * 100} 0)"><rect x="-34" y="-22" width="68" height="44" rx="8" class="k-orange"/><text y="6" text-anchor="middle" class="cn-t cn-paper" font-size="13">#${936 + i}</text>${i ? `<rect x="-66" y="-4" width="32" height="8" rx="4" class="k-steel"/>` : ""}</g>`).join("")}</g>`;
        s += `<circle data-p="wave" cx="400" cy="250" r="20" fill="none" class="s-orange" stroke-width="6" opacity="0"/>`;
        s += `<g transform="translate(400 92)"><rect x="-176" y="-24" width="352" height="46" rx="14" class="k-dark"/><text x="16" y="7" text-anchor="middle" class="cn-t cn-paper" font-size="19">milhares de nós conferindo</text><circle cx="-150" r="17" class="k-orange"/><text x="-150" y="6" text-anchor="middle" class="cn-t cn-paper" font-size="17">B</text></g>`;
        return s;
      })(),
      act(r, q, t) {
        // os mineradores "chutam" números até um acertar (o número muda a cada quadro); o vencedor pula
        const HEX = "0123456789abcdef";
        for (let k = 0; k < 2; k++) {
          const a = k * 0.46, race = seg(q, a, a + 0.22), win = k === 0 ? 1 : 2;
          for (let i = 0; i < 4; i++) {
            const n = Math.floor(t / 70 + i * 7);
            if (race > 0 && race < 1) txt(P(r, `hs${i}`), HEX[n % 16] + HEX[(n * 3) % 16] + HEX[(n * 7) % 16] + HEX[(n * 11) % 16]);
            if (race >= 1 && i === win && q < a + 0.46) txt(P(r, `hs${i}`), "0000");
            const jump = i === win ? Math.sin(seg(q, a + 0.22, a + 0.28) * Math.PI) : 0;
            set(P(r, `mn${i}`), tr([140, 660, 140, 660][i], [150, 150, 350, 350][i] - 20 * jump, shake(race, 1.5)));
          }
          // o bloco sai do vencedor e vai para a corrente (arco), a corrente ganha um elo
          const fly = seg(q, a + 0.28, a + 0.4), wx = [140, 660, 140, 660][win], wy = [150, 150, 350, 350][win];
          if (fly > 0 && fly < 1) { const o = arc(wx, wy, -250 + (4 + k) * 100 + 400, 448, 140, io(fly)); op(P(r, "blk"), 1); set(P(r, "blk"), tr(o.x, o.y, wob(fly, 10, 2))); }
          else if (k === 0 || q < 0.46) op(P(r, "blk"), 0);
          const land = seg(q, a + 0.4, a + 0.48); if (q >= a + 0.4) { op(P(r, `ch${4 + k}`), 1); const [sx, sy] = squash(land); set(P(r, `ch${4 + k}`), `translate(${-250 + (4 + k) * 100} 0) scale(${f(sx)} ${f(sy)})`); }
          // a novidade se espalha: os nós acendem em onda
          const w = seg(q, a + 0.4, a + 0.56);
          if (w > 0 && w < 1) { op(P(r, "wave"), 1 - w); P(r, "wave").setAttribute("r", f(20 + 160 * w)); }
          BTC_NOS.forEach(([x, y], i) => { const d = Math.hypot(x - 400, y - 250) / 160; if (w > d * 0.9 && w < d * 0.9 + 0.25) P(r, `nd${i}`).setAttribute("class", "k-orange"); else if (w >= 1 || w <= 0) P(r, `nd${i}`).setAttribute("class", "k-dark"); });
        }
        if (q > 0.96) op(P(r, "wave"), 0);
      },
    },

    /* 16. ETHEREUM — um computador do mundo: muitos validadores rodam os contratos juntos */
    ethereum: {
      svg: (() => {
        let s = `<rect x="150" y="96" width="500" height="300" rx="26" class="k-dark"/><rect x="174" y="120" width="452" height="230" rx="12" class="k-bluedark" opacity=".55"/>
          <rect x="350" y="396" width="100" height="34" class="k-dark"/><rect x="290" y="426" width="220" height="18" rx="9" class="k-dark"/>`;
        s += Array.from({ length: 160 }, (_, i) => { const c = i % 20, l = Math.floor(i / 20); return `<circle data-p="v${i}" cx="${190 + c * 22.4}" cy="${138 + l * 26.5}" r="5" class="k-gray" opacity=".6"/>`; }).join("");
        s += [["contrato", 260, 205, "k-teal"], ["token", 400, 260, "k-gold"], ["troca", 540, 205, "k-pink"]].map(([n, x, y, c], i) => `<g data-p="ap${i}" opacity="0" transform="translate(${x} ${y})"><rect x="-62" y="-30" width="124" height="60" rx="10" class="k-paper"/><rect x="-62" y="-30" width="124" height="16" rx="8" class="${c}"/><text y="18" text-anchor="middle" class="cn-t cn-ink" font-size="18">${n}</text></g>`).join("");
        s += `<g data-p="stk" transform="translate(705 300)"><rect x="-40" y="-30" width="80" height="70" rx="10" class="k-gray"/>${lock("sl", 0, -30, 0.45)}<g data-p="eth"><circle r="16" class="k-blue"/><text y="5" text-anchor="middle" class="cn-t cn-paper" font-size="12">ETH</text></g><text y="60" text-anchor="middle" class="cn-t cn-ink" font-size="15">garantia</text></g>`;
        s += `<g transform="translate(400 470)"><rect x="-190" y="-22" width="380" height="42" rx="12" class="k-paper"/><text y="6" text-anchor="middle" class="cn-t cn-ink" font-size="17">cada pontinho: um validador</text></g>`;
        return s;
      })(),
      act(r, q, t) {
        // a tela liga (os validadores acendem como ruído de TV que vira ordem)
        for (let i = 0; i < 160; i++) { const on = seg(q, 0.02 + (i % 20) * 0.006 + Math.floor(i / 20) * 0.004, 0.12 + (i % 20) * 0.006); const blink = ((i * 37 + Math.floor(t / 120)) % 23 === 0) ? 1 : 0; const v = P(r, `v${i}`); v.setAttribute("class", blink && q > 0.3 ? "k-yellow" : on > 0 ? "k-green" : "k-gray"); op(v, 0.4 + 0.6 * on); }
        // os programas (contratos) abrem como janelas, com pulinho
        for (let i = 0; i < 3; i++) { const p = seg(q, 0.3 + i * 0.08, 0.38 + i * 0.08); op(P(r, `ap${i}`), p > 0 ? 1 : 0); const [x, y] = [[260, 205], [400, 260], [540, 205]][i]; set(P(r, `ap${i}`), tr(x, y + 30 * (1 - out3(p)), 0, back(p))); }
        // quem valida deixa ETH de garantia trancado (se trapacear, perde)
        const e = seg(q, 0.62, 0.74); set(P(r, "eth"), tr(0, -80 * (1 - io(e)) + 6, 0, 1));
        set(P(r, "sl-sh"), `translate(0 ${f(-18 * (1 - io(seg(q, 0.74, 0.8))))})`);
        const [sx, sy] = squash(seg(q, 0.74, 0.84)); set(P(r, "stk"), `translate(705 300) scale(${f(sx)} ${f(sy)})`);
      },
    },

    /* 17. CAMADAS — de perto, a moeda BRLS; a câmera abre e mostra a Polygon por baixo; abre mais e aparece o
       supercomputador Ethereum embaixo de tudo. Proporção honesta: ~860 mil validadores × ~100 × uma moedinha. */
    camadas: {
      svg: `<g data-p="cam">
        <g><rect x="70" y="300" width="660" height="150" rx="18" class="k-dark"/>
          ${Array.from({ length: 6 }, (_, p) => `<g transform="translate(${92 + p * 106} 314)"><rect width="94" height="96" rx="8" class="k-bluedark" opacity=".7"/>
            ${Array.from({ length: 24 }, (_, i) => `<circle data-p="el${p * 24 + i}" cx="${12 + (i % 6) * 14}" cy="${12 + Math.floor(i / 6) * 14}" r="4" class="k-blue"/>`).join("")}
            <rect x="10" y="70" width="74" height="5" rx="2" class="k-dark"/><rect x="10" y="80" width="74" height="5" rx="2" class="k-dark"/></g>`).join("")}
          <rect x="110" y="450" width="60" height="18" rx="4" class="k-dark"/><rect x="630" y="450" width="60" height="18" rx="4" class="k-dark"/>
          <rect x="190" y="420" width="420" height="26" rx="8" class="k-paper"/><text x="400" y="439" text-anchor="middle" class="cn-t cn-ink" font-size="17">Ethereum · cerca de 860 mil validadores</text></g>
        <path d="M290 296 V306 M350 296 V306 M450 296 V306 M510 296 V306" class="s-gray" stroke-width="8"/>
        <g><rect x="236" y="212" width="328" height="86" rx="14" class="k-purple"/>
          ${Array.from({ length: 28 }, (_, i) => `<circle data-p="pl${i}" cx="${256 + (i % 14) * 22}" cy="${230 + Math.floor(i / 14) * 18}" r="4" class="k-paper"/>`).join("")}
          <text x="400" y="288" text-anchor="middle" class="cn-t cn-paper" font-size="16">Polygon · cerca de 100 validadores</text></g>
        <g data-p="brl" transform="translate(400 198)"><circle r="14" class="k-green"/><circle r="10" class="k-greendark" opacity=".4"/><text y="3" text-anchor="middle" class="cn-t cn-paper" font-size="8">BRLS</text></g>
        <g data-p="ckp" opacity="0"><rect x="-30" y="-19" width="60" height="38" rx="5" class="k-gold"/><path d="M-30 -19 L0 6 L30 -19" fill="none" class="s-orange" stroke-width="4"/></g>
      </g>
      <g data-p="seta" opacity="0" transform="translate(400 150)"><rect x="-74" y="-22" width="148" height="38" rx="12" class="k-yellow"/><text y="5" text-anchor="middle" class="cn-t cn-ink" font-size="17">nossa moeda</text><path d="M-10 16 L0 34 L10 16Z" class="k-yellow"/></g>
      <g data-p="nota" opacity="0" transform="translate(400 96)"><rect x="-290" y="-24" width="580" height="46" rx="14" class="k-paper"/><text y="7" text-anchor="middle" class="cn-t cn-ink" font-size="17">a Polygon grava um resumo no Ethereum de tempos em tempos</text></g>`,
      act(r, q, t) {
        // câmera: começa colada na moeda (7×) e abre em duas etapas (a escala anda em logaritmo: o zoom parece constante)
        const z = 0.55 * io(seg(q, 0.08, 0.34)) + 0.45 * io(seg(q, 0.42, 0.68)), s = Math.pow(7, 1 - z), fy = 198 + 77 * z;
        set(P(r, "cam"), `translate(400 275) scale(${f(s)}) translate(-400 ${f(-fy)})`);
        set(P(r, "brl"), tr(400, 198 - 1.5 * Math.sin(t / 260), 0, 1 + 0.08 * Math.sin(seg(q, 0, 0.08) * Math.PI)));
        // luzinhas: cada validador pisca no seu ritmo (o supercomputador está "vivo")
        for (let i = 0; i < 144; i++) P(r, `el${i}`).setAttribute("opacity", (i * 53 + Math.floor(t / 140)) % 9 === 0 ? ".25" : "1");
        for (let i = 0; i < 28; i++) P(r, `pl${i}`).setAttribute("opacity", (i * 31 + Math.floor(t / 180)) % 7 === 0 ? ".3" : ".95");
        // a seta acha a moedinha no meio de tudo
        const a = seg(q, 0.66, 0.74); op(P(r, "seta"), a > 0 ? 1 : 0); set(P(r, "seta"), tr(400, 150 + 4 * Math.sin(t / 200), 0, back(a)));
        // de tempos em tempos, um envelope (o resumo) desce da Polygon para o Ethereum
        const e = P(r, "ckp"); let vis = 0;
        for (const [a0, a1] of [[0.74, 0.84], [0.86, 0.96]]) { const c = seg(q, a0, a1); if (c > 0 && c < 1) { vis = 1; set(e, tr(470, 290 + 70 * io(c), wob(c, 8, 2))); } }
        op(e, vis);
        const n = seg(q, 0.76, 0.84); op(P(r, "nota"), n > 0 ? 1 : 0); set(P(r, "nota"), tr(400, 96, 0, back(n)));
      },
    },

    /* 19. PROPORÇÃO — área de cada círculo = número de quem confere. Ethereum enorme, Bitcoin médio,
       Polygon um pontinho (a lupa mostra os ~100). No fim: número não é tudo, importa quantos donos. */
    proporcao: {
      svg: (() => {
        const R = 170, rb = R * Math.sqrt(20000 / 860000), rp = R * Math.sqrt(100 / 860000);
        let s = `<g data-p="ge" transform="translate(245 255)"><circle r="${R}" class="k-blue"/>`;
        for (let i = 0; i < 420; i++) { const a = i * 2.399963, rr = (R - 8) * Math.sqrt((i + 0.5) / 420); s += `<circle cx="${f(rr * Math.cos(a))}" cy="${f(rr * Math.sin(a))}" r="2.6" class="k-paper" opacity=".55"/>`; }
        // o maior grupo (~22% do ETH em stake): uma fatia escura que aparece no fim
        const a1 = -Math.PI / 2, a2 = a1 + 2 * Math.PI * 0.22;
        s += `<path data-p="fatia" opacity="0" d="M0 0 L${f(R * Math.cos(a1))} ${f(R * Math.sin(a1))} A${R} ${R} 0 0 1 ${f(R * Math.cos(a2))} ${f(R * Math.sin(a2))}Z" class="k-bluedark"/>`;
        s += `<text data-p="ft" opacity="0" x="62" y="-70" text-anchor="middle" class="cn-t cn-paper" font-size="16">maior grupo</text><text data-p="ft2" opacity="0" x="62" y="-50" text-anchor="middle" class="cn-t cn-paper" font-size="16">~1/5</text></g>`;
        s += `<text x="245" y="458" text-anchor="middle" class="cn-t cn-ink" font-size="18">Ethereum · ~860 mil validadores</text>`;
        s += `<g data-p="gb" transform="translate(530 255)"><circle r="${f(rb)}" class="k-orange"/><text y="6" text-anchor="middle" class="cn-t cn-paper" font-size="16">B</text></g>`;
        s += `<text x="530" y="316" text-anchor="middle" class="cn-t cn-ink" font-size="17">Bitcoin</text><text x="530" y="338" text-anchor="middle" class="cn-t cn-ink" font-size="15">~20 mil nós públicos</text>`;
        s += `<g data-p="gp" transform="translate(700 255)"><circle r="${f(Math.max(rp, 2))}" class="k-purple"/></g>`;
        s += `<text x="700" y="316" text-anchor="middle" class="cn-t cn-ink" font-size="17">Polygon</text><text x="700" y="338" text-anchor="middle" class="cn-t cn-ink" font-size="15">~100 validadores</text>`;
        s += `<g data-p="lupa" opacity="0"><path d="M700 252 L700 214" class="s-gray" stroke-width="3" stroke-dasharray="4 4"/><g transform="translate(700 160)"><circle r="54" class="k-paper"/><circle r="46" class="k-purple"/>
          ${Array.from({ length: 100 }, (_, i) => `<circle cx="${-31.5 + (i % 10) * 7}" cy="${-31.5 + Math.floor(i / 10) * 7}" r="2.4" class="k-paper"/>`).join("")}
          <circle r="54" fill="none" class="s-steel" stroke-width="8"/><path d="M38 38 L62 62" class="s-steel" stroke-width="12" stroke-linecap="round"/></g></g>`;
        s += `<g data-p="cap" opacity="0" transform="translate(590 422)"><rect x="-170" y="-34" width="340" height="66" rx="14" class="k-paper"/><text y="-8" text-anchor="middle" class="cn-t cn-ink" font-size="17">número não é tudo:</text><text y="18" text-anchor="middle" class="cn-t cn-red" font-size="17">importa quantos donos</text></g>`;
        return s;
      })(),
      act(r, q, t) {
        // os círculos crescem um de cada vez (com pulinho), o maior primeiro
        [["ge", 245, 0.04], ["gb", 530, 0.24], ["gp", 700, 0.4]].forEach(([k, x, a]) => { const p = seg(q, a, a + 0.14); set(P(r, k), tr(x, 255, 0, p > 0 ? back(p) : 0.001)); });
        // a lupa chega em arco e mostra os ~100 validadores da Polygon
        const l = seg(q, 0.52, 0.62); op(P(r, "lupa"), l > 0 ? 1 : 0); set(P(r, "lupa"), `translate(700 214) scale(${f(l > 0 ? back(l) : 0.001)}) translate(-700 -214)`);
        // concentração: a fatia do maior grupo escurece dentro do Ethereum
        const c = seg(q, 0.7, 0.8); op(P(r, "fatia"), c); op(P(r, "ft"), c); op(P(r, "ft2"), c);
        const k = seg(q, 0.82, 0.9); op(P(r, "cap"), k > 0 ? 1 : 0); set(P(r, "cap"), tr(590, 422, 0, back(k)));
      },
    },

    /* 18. CONTRATO INTELIGENTE — uma máquina de vender transparente: SE pagou, ENTÃO entrega; SENÃO, devolve */
    contrato: {
      svg: `${floor(400, 450, 220)}${person("pe", "k-teal", 120, 340, 1)}
        <g transform="translate(420 270)"><rect x="-130" y="-170" width="260" height="330" rx="22" class="k-red"/><rect x="-110" y="-150" width="140" height="200" rx="10" class="k-light" opacity=".85"/><rect x="-110" y="70" width="140" height="62" rx="10" class="k-dark"/>
          ${[0, 1, 2].map((i) => `<g transform="translate(-40 ${-110 + i * 62})"><rect x="-56" y="12" width="112" height="6" rx="3" class="k-steel"/><g data-p="it${i}"><rect x="-18" y="-22" width="36" height="34" rx="6" class="${["k-gold", "k-pink", "k-teal"][i]}"/></g></g>`).join("")}
          <rect x="44" y="-150" width="70" height="44" rx="8" class="k-dark"/><text data-p="pv" x="79" y="-121" text-anchor="middle" class="cn-t cn-paper" font-size="16">10</text>
          <rect x="62" y="-90" width="34" height="56" rx="6" class="k-dark"/><rect x="74" y="-80" width="10" height="36" rx="5" class="k-ink"/>
          <text x="79" y="12" text-anchor="middle" class="cn-t cn-paper" font-size="13">troco</text><rect x="54" y="20" width="50" height="34" rx="6" class="k-dark"/></g>
        <g transform="translate(680 170)"><rect x="-110" y="-70" width="220" height="150" rx="12" class="k-dark"/><text x="-96" y="-44" class="cn-t cn-paper" font-size="14" opacity=".6">regras (código)</text>
          <text data-p="l0" x="-96" y="-16" class="cn-t cn-paper" font-size="18">SE pagou 10</text><text data-p="l1" x="-96" y="16" class="cn-t cn-paper" font-size="18">  ENTÃO entrega</text><text data-p="l2" x="-96" y="48" class="cn-t cn-paper" font-size="18">SENÃO devolve</text>
          ${lock("lkc", 96, -48, 0.4)}</g>
        ${["10", "5"].map((v, i) => `<g data-p="cn${i}" opacity="0">${COIN}<rect x="-30" y="-72" width="60" height="36" rx="10" class="k-paper"/><text y="-45" text-anchor="middle" class="cn-t cn-ink" font-size="26">${v}</text></g>`).join("")}
        <g data-p="eq" opacity="0" transform="translate(420 70)"><rect x="-250" y="-24" width="500" height="46" rx="14" class="k-paper"/><text y="7" text-anchor="middle" class="cn-t cn-ink" font-size="18">ninguém muda as regras no meio do caminho</text></g>`,
      act(r, q, t) {
        const lines = ["l0", "l1", "l2"], hi = (k, on, ok) => { const el = P(r, k); el.style.fill = on ? (ok ? "var(--p-yellow)" : "var(--p-orange)") : ""; el.style.fontWeight = on ? 900 : ""; };
        // 1ª vez: paga 10 → a regra acende e a máquina entrega (o item cai com peso)
        const c0 = seg(q, 0.06, 0.2);
        if (c0 > 0 && c0 < 1) { const o = arc(150, 300, 494, 210, 120, io(c0)); op(P(r, "cn0"), 1); set(P(r, "cn0"), tr(o.x, o.y, 0, 0.6)); } else op(P(r, "cn0"), 0);
        const ok = seg(q, 0.2, 0.42);
        lines.forEach((k, i) => hi(k, ok > 0 && ok < 1 && i < 2, true));
        if (ok > 0) { const it = P(r, "it1"), fall = seg(q, 0.26, 0.38); const [sx, sy] = squash(seg(q, 0.38, 0.46)); set(it, `translate(0 ${f(150 * in2(fall))}) scale(${f(sx)} ${f(sy)})`); }
        set(P(r, "pe-b"), `translate(0 ${f(-14 * Math.sin(seg(q, 0.42, 0.5) * Math.PI))})`);
        // 2ª vez: paga 5 → a regra do SENÃO acende e a moeda volta
        const c1 = seg(q, 0.52, 0.64);
        if (c1 > 0 && c1 < 1) { const o = arc(150, 300, 494, 210, 120, io(c1)); op(P(r, "cn1"), 1); set(P(r, "cn1"), tr(o.x, o.y, 0, 0.45)); }
        const back1 = seg(q, 0.7, 0.8);
        if (back1 > 0 && back1 < 1) { op(P(r, "cn1"), 1); const o = arc(500, 307, 150, 300, 80, io(back1)); set(P(r, "cn1"), tr(o.x, o.y, 0, 0.45)); } else if (c1 >= 1 && back1 <= 0) { op(P(r, "cn1"), 1); set(P(r, "cn1"), tr(500 + shake(seg(q, 0.64, 0.7), 4), 307, 0, 0.45)); } else if (back1 >= 1) op(P(r, "cn1"), 0);
        if (q > 0.64 && q < 0.82) hi("l2", true, false);
        // as regras ficam trancadas: ninguém muda no meio do caminho
        set(P(r, "lkc-sh"), `translate(0 ${f(-14 * (1 - io(seg(q, 0.84, 0.9))))})`);
        const e = seg(q, 0.88, 0.96); op(P(r, "eq"), e > 0 ? 1 : 0); set(P(r, "eq"), tr(420, 70, 0, back(e)));
      },
    },

    /* 9. BACKUP — palavras e senha extra em papéis separados; juntos, abrem a carteira */
    backup: {
      svg: `${floor(400, 446, 260)}
        ${paperLines("pa", 170, 260, 12)}
        <g data-p="pb" transform="translate(630 260)"><rect x="-85" y="-60" width="170" height="120" rx="8" class="k-paper"/><text x="0" y="-24" text-anchor="middle" class="cn-t cn-ink" font-size="18">senha extra</text><rect x="-60" y="4" width="120" height="6" rx="3" class="k-gray"/><rect x="-44" y="24" width="88" height="6" rx="3" class="k-gray"/></g>
        ${lock("lk", 400, 250, 1.1)}
        <g data-p="addr" opacity="0"><rect x="-150" y="-26" width="300" height="52" rx="14" class="k-dark"/><text data-p="at" x="-30" y="9" text-anchor="middle" class="cn-t cn-paper" font-size="24">0x7A3C…91bE</text></g>
        ${check("ok", 540, 120, 26)}
        <g data-p="d0" opacity="0"><rect x="-90" y="-30" width="180" height="60" rx="8" class="k-brown"/><rect x="-24" y="-6" width="48" height="10" rx="5" class="k-browndark"/></g>
        <g data-p="d1" opacity="0"><rect x="-90" y="-30" width="180" height="60" rx="8" class="k-browndark"/><rect x="-24" y="-6" width="48" height="10" rx="5" class="k-brown"/></g>`,
      act(r, q, t) {
        const come = seg(q, 0.02, 0.3), meet = seg(q, 0.3, 0.38), open = seg(q, 0.38, 0.5), ad = seg(q, 0.5, 0.66), sep = seg(q, 0.72, 0.96);
        const ca = anti(come, 0.3);
        let xa = 170 + 150 * ca, xb = 630 - 150 * ca;
        if (sep > 0) { xa = 320 - 160 * io(sep); xb = 480 + 160 * io(sep); }
        const ya = 260 + (sep > 0 ? 60 * io(sep) : 0), s = 1 - 0.35 * io(sep);
        const [sx, sy] = squash(meet);
        set(P(r, "pa"), tr(xa, ya, -4 * Math.sin(come * Math.PI), s * sx, s * sy));
        set(P(r, "pb"), tr(xb, ya, 4 * Math.sin(come * Math.PI), s * sx, s * sy));
        const lk = seg(q, 0.3, 0.4); op(P(r, "lk"), lk > 0 && sep < 0.3 ? 1 - seg(sep, 0, 0.3) : 0);
        set(P(r, "lk"), tr(400, 250, 0, 1.1 * back(lk)));
        set(P(r, "lk-sh"), `translate(0 ${f(-30 * io(open))})`);
        op(P(r, "addr"), ad > 0 ? 1 : 0); set(P(r, "addr"), tr(400, 120, 0, back(ad)));
        set(P(r, "ok"), tr(540, 120, 0, back(seg(q, 0.62, 0.72))));
        [0, 1].forEach((i) => { const d = P(r, `d${i}`); op(d, sep > 0.6 ? 1 : 0); set(d, tr(i ? 640 : 160, 410, 0, back(seg(sep, 0.6, 1)))); });
      },
    },
  };
  // histórias extras em arquivos separados (ex.: cenas-ia.js) — entram com as mesmas ferramentas de desenho
  { const K = { tr, set, op, txt, seg, io, out3, in2, back, arc, squash, wob, shake, f, P, PA, floor, check, cross, person, sparkle, clamp };
    for (const fn of [window.RS_CENA_EXTRA, ...(window.RS_CENA_EXTRAS || [])]) if (typeof fn === "function") Object.assign(CENAS, fn(K)); }

  const ALIAS = { "inflação": "inflacao", impressora: "inflacao", transferencia: "pix", "transferência": "pix", pagamento: "pix", bloqueio: "banco", "banco-trava": "banco",
    autocustodia: "chave", btc: "bitcoin", eth: "ethereum", "computador-mundial": "ethereum", layers: "camadas", polygon: "camadas", "smart-contract": "contrato", "contrato-inteligente": "contrato", "maquina-de-vender": "contrato", descentralizacao: "proporcao", tamanho: "proporcao", "casa-de-cambio": "cambio", "câmbio": "cambio", "dolar-digital": "stablecoin", tether: "usdt", circle: "usdc", bridge: "ponte", "ponte-hackeada": "ponte-hack", "formas-de-trocar": "trocas", p2p: "trocas", dex: "trocas", "autocustódia": "chave", phishing: "golpe", fraude: "golpe", tarifa: "taxa", escrow: "garantia", "economia-circular": "roda", circular: "roda", "rede-brls": "rede", "pix-vs-brls": "rede", "seed": "backup", palavras: "backup" };
  const GUESS = [
    [/contrato inteligente|smart contract/i, "contrato"], [/quantos validadores|propor[cç][aã]o entre|tamanho de cada rede|descentraliza[cç][aã]o (de cada|total|das redes)/i, "proporcao"], [/camada|em cima d[ao] (ethereum|polygon)|rodando em cima/i, "camadas"], [/minera|minerador|bloco.*corrente|rede do bitcoin|nós do bitcoin/i, "bitcoin"],
    [/casa de câmbio|câmbio|trocar reais por dólar/i, "cambio"], [/\busdt\b|tether/i, "usdt"], [/\busdc\b|circle/i, "usdc"], [/stablecoin|dólar digital/i, "stablecoin"],
    [/ponte.*(hack|roub|invad)/i, "ponte-hack"], [/\bponte\b|bridge/i, "ponte"], [/peer-to-peer|p2p|corretora|descentraliz/i, "trocas"],
    [/infla|impress|imprim|preço sub|poder de compra|pães|pão/i, "inflacao"], [/\bpix\b|transfer|mandou o dinheiro|enviar dinheiro/i, "pix"],
    [/bloque|congel|confisc|trav(a|ou) (a|sua) conta/i, "banco"], [/autocust|sua chave|tirar do banco|na sua mão/i, "chave"],
    [/golp|phishing|isca|fisg/i, "golpe"], [/taxa|tarifa|pedágio|juros do cart/i, "taxa"], [/garantia|escrow|travad[oa] no contrato|código de entrega/i, "garantia"],
    [/passa pelos bancos|rede separada|sem passar pelo banco|de carteira para carteira/i, "rede"], [/mão em mão|economia circular|passa(r)? de mão|roda do dinheiro/i, "roda"], [/backup|senha extra|12 palavras|24 palavras|frase/i, "backup"],
    [/computador mundial|ethereum|validador/i, "ethereum"],
  ];
  // variantes: a mesma história com outros nomes
  const VAR = {
    usdt: ["stablecoin", { emissor: "Tether", token: "USDT", cor: "k-teal" }], usdc: ["stablecoin", { emissor: "Circle", token: "USDC", cor: "k-blue" }],
    stablecoin: ["stablecoin", { emissor: "Emissora", token: "USD", cor: "k-teal" }],
    ponte: ["ponte", { a: "rede A", b: "rede B", m: "ETH", w: "wETH", risco: false }], "ponte-hack": ["ponte", { a: "rede A", b: "rede B", m: "ETH", w: "wETH", risco: true }],
  };
  const base = (n) => { n = ALIAS[n] || n; if (VAR[n]) return VAR[n]; return CENAS[n] ? [n, {}] : null; };
  window.RS_CENA = {
    names() { return [...Object.keys(CENAS).filter((n) => !["stablecoin", "ponte"].includes(n)), ...Object.keys(VAR)]; },
    has(n) { return !!base(n); },
    resolve(n) { n = ALIAS[n] || n; return base(n) ? n : null; },
    guess(text) { for (const [re, n] of GUESS) if (re.test(text || "")) return n; return null; },
    /** como a cena quer ser mostrada: vb = moldura do desenho; passos = quantas ações; ms e sons = duração e som de cada ação */
    info(n) { const b = base(n), c = b ? CENAS[b[0]] : {}; return { vb: c.vb || "30 70 740 410", capa: c.vb || "0 0 800 500", alta: !!c.vb, passos: c.passos || 0, ms: c.ms || [], sons: c.sons || [] }; },
    svg(n) { const b = base(n); if (!b) return ""; const c = CENAS[b[0]]; return `<g class="illu-prop cena cena-${b[0]}">${typeof c.svg === "function" ? c.svg(b[1]) : c.svg}</g>`; },
    act(root, n, q, t) { const b = base(n); if (!b) return; const g = root.querySelector(".cena") || root; CENAS[b[0]].act(g, clamp(q), t || 0, b[1]); },
  };
})();
