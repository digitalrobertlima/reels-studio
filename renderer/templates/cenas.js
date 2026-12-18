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

  /* ---------------- as cenas ---------------- */
  const CENAS = {
    /* 1. INFLAÇÃO — a impressora cospe notas e o preço no carrinho sobe */
    inflacao: {
      svg: `${floor(190, 410, 150)}${floor(610, 410, 140)}
        <g data-p="pile">${[0, 1, 2, 3, 4, 5].map((i) => `<g data-p="pl${i}" opacity="0" transform="${tr(400 + (i % 3) * 14 - 14, 392 - i * 11, (i % 2 ? 6 : -5))}">${NOTE}</g>`).join("")}</g>
        <g data-p="pr"><g data-p="pr-b">
          <rect x="70" y="210" width="240" height="160" rx="22" class="k-gray"/><rect x="92" y="180" width="196" height="40" rx="10" class="k-steel"/>
          <rect x="96" y="250" width="188" height="16" rx="8" class="k-dark"/><circle cx="270" cy="320" r="12" class="k-red"/><circle cx="236" cy="320" r="12" class="k-yellow"/>
          <rect x="104" y="296" width="96" height="10" rx="5" class="k-light"/><rect x="104" y="316" width="70" height="10" rx="5" class="k-light"/></g></g>
        ${[0, 1, 2, 3, 4, 5].map((i) => note(`fn${i}`, 'opacity="0"')).join("")}
        <g data-p="cart" transform="translate(610 330)">
          <path d="M-120 -70 L-96 -70 L-70 40 L90 40 L110 -40 L-84 -40" fill="none" class="s-ink" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
          <rect x="-66" y="-36" width="164" height="66" rx="6" class="k-light" opacity=".6"/><rect x="-50" y="-64" width="40" height="40" rx="6" class="k-red"/><rect x="0" y="-74" width="34" height="50" rx="6" class="k-blue"/><circle cx="62" cy="-48" r="22" class="k-orange"/>
          <circle cx="-50" cy="64" r="15" class="k-dark"/><circle cx="70" cy="64" r="15" class="k-dark"/></g>
        <g data-p="tag" transform="translate(640 150)"><g data-p="tag-b"><path d="M-70 -34 H52 L80 0 L52 34 H-70Z" class="k-yellow"/><circle cx="54" cy="0" r="8" class="k-paper"/>
          <text data-p="price" x="-8" y="14" text-anchor="middle" class="cn-t cn-ink" font-size="40">R$ 10</text></g></g>
        <path d="M610 184 V250" class="s-ink" stroke-width="4" stroke-dasharray="6 6" opacity=".5"/>
        ${sparkle("sp0", 520, 110)}${sparkle("sp1", 750, 200, .8)}`,
      act(r, q, t) {
        // impressora: antecipação (afunda) e depois sacode enquanto imprime (ação secundária)
        const a = seg(q, 0, 0.08), pr = seg(q, 0.08, 0.68);
        const sy = a < 1 ? 1 - 0.1 * Math.sin(a * Math.PI) : 1 + 0.03 * Math.sin(t / 45) * (pr > 0 && pr < 1 ? 1 : 0);
        set(P(r, "pr-b"), `translate(190 370) scale(${f(2 - sy)} ${f(sy)}) translate(-190 -370)`);
        for (let i = 0; i < 6; i++) {
          const p = seg(pr, i * 0.14, i * 0.14 + 0.3), n = P(r, `fn${i}`);
          if (p <= 0 || p >= 1) op(n, 0);
          else { const o = arc(190, 250, 400 + (i % 3) * 14 - 14, 392 - i * 11, 170, io(p)); op(n, 1); set(n, tr(o.x, o.y, o.a * 0.6 + 360 * p, 0.9)); }
          const land = seg(pr, i * 0.14 + 0.3, i * 0.14 + 0.42), pl = P(r, `pl${i}`);
          op(pl, pr >= i * 0.14 + 0.3 ? 1 : 0);
          const [sx, sy2] = squash(land);
          set(pl, tr(400 + (i % 3) * 14 - 14, 392 - i * 11, (i % 2 ? 6 : -5), sx * 0.9, sy2 * 0.9));
        }
        // preço sobe em degraus, cada degrau com um pulinho (comprimir e esticar)
        const s = seg(q, 0.22, 0.86), v = 10 + 10 * s, frac = v - Math.floor(v);
        txt(P(r, "price"), `R$ ${Math.floor(v)}`);
        const bump = s > 0 && s < 1 ? 1 - out3(clamp(frac * 3)) : 0, end = seg(q, 0.86, 0.96);
        const big = 1 + 0.14 * bump + 0.22 * Math.sin(end * Math.PI);
        set(P(r, "tag-b"), `scale(${f(big)}) rotate(${f(wob(end, 8, 2))})`);
        P(r, "tag-b").firstElementChild.setAttribute("class", q > 0.86 ? "k-red" : "k-yellow");
        set(P(r, "cart"), tr(610 + wob(seg(q, 0.86, 1), 6, 3), 330));
        [0, 1].forEach((i) => { const p = seg(q, 0.88 + i * 0.03, 1); op(P(r, `sp${i}`), Math.sin(p * Math.PI)); });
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

    /* 8. RODA DO DINHEIRO — a moeda passa de mão em mão pelo bairro */
    roda: {
      svg: `<circle cx="400" cy="270" r="170" fill="none" class="s-gray" stroke-width="6" stroke-dasharray="4 16" opacity=".6"/>
        ${shop("s0", 230, 170, "k-teal", ICON_PATA)}${shop("s1", 570, 170, "k-pink", ICON_SORVETE)}${shop("s2", 400, 420, "k-orange", ICON_CAIXA)}
        <g transform="translate(400 280)"><rect x="-66" y="-30" width="132" height="60" rx="14" class="k-paper"/><text x="0" y="-6" text-anchor="middle" class="cn-t cn-ink" font-size="16">passou por</text><text data-p="cnt" x="0" y="22" text-anchor="middle" class="cn-t cn-ink" font-size="28">0 mãos</text></g>
        ${[0, 1, 2].map((i) => `<g data-p="c${i}" opacity="0">${COIN}</g>`).join("")}`,
      act(r, q, t) {
        const pts = [[230, 140], [570, 140], [400, 395]];
        const pos = (u) => { const L = ((u % 3) + 3) % 3, i = Math.floor(L), p = L - i, A = pts[i], B = pts[(i + 1) % 3]; const o = arc(A[0], A[1], B[0], B[1], 70, io(p)); return { ...o, i, p }; };
        const laps = 6 * seg(q, 0.05, 0.92);
        let hands = 0;
        for (let k = 0; k < 3; k++) {
          const start = k === 0 ? 0 : 1.5 + k * 1.1, u = laps - start, c = P(r, `c${k}`);
          if (u <= 0) { op(c, 0); continue; }
          const o = pos(u); op(c, 1);
          const [sx, sy] = o.p < 0.15 ? squash(o.p / 0.15) : [1, 1];
          set(c, tr(o.x, o.y, o.a * 0.3, sx, sy));
          hands += Math.floor(u);
        }
        txt(P(r, "cnt"), `${hands} ${hands === 1 ? "mão" : "mãos"}`);
        for (let s = 0; s < 3; s++) {
          let hit = 0; for (let k = 0; k < 3; k++) { const start = k === 0 ? 0 : 1.5 + k * 1.1, u = laps - start; if (u <= 0) continue; const L = u % 3, arrive = (s + 2) % 3; const d = L - arrive; if (d >= 0 && d < 0.25 && u >= 1) hit = Math.max(hit, 1 - d / 0.25); }
          const [sx, sy] = squash(hit > 0 ? 1 - hit : 0);
          set(P(r, `s${s}-b`), `translate(0 50) scale(${f(sx)} ${f(sy)}) translate(0 -50)`);
        }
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

  const ALIAS = { "inflação": "inflacao", impressora: "inflacao", transferencia: "pix", "transferência": "pix", pagamento: "pix", bloqueio: "banco", "banco-trava": "banco",
    autocustodia: "chave", "autocustódia": "chave", phishing: "golpe", fraude: "golpe", tarifa: "taxa", escrow: "garantia", "economia-circular": "roda", circular: "roda", "seed": "backup", palavras: "backup" };
  const GUESS = [
    [/infla|impress|imprim|preço sub|poder de compra/i, "inflacao"], [/\bpix\b|transfer|mandou o dinheiro|enviar dinheiro/i, "pix"],
    [/bloque|congel|confisc|trav(a|ou) (a|sua) conta/i, "banco"], [/autocust|sua chave|tirar do banco|na sua mão/i, "chave"],
    [/golp|phishing|isca|fisg/i, "golpe"], [/taxa|tarifa|pedágio|juros do cart/i, "taxa"], [/garantia|escrow|travad[oa] no contrato|código de entrega/i, "garantia"],
    [/mão em mão|economia circular|passa(r)? de mão|roda do dinheiro/i, "roda"], [/backup|senha extra|12 palavras|24 palavras|frase/i, "backup"],
  ];
  window.RS_CENA = {
    names() { return Object.keys(CENAS); },
    has(n) { n = ALIAS[n] || n; return !!CENAS[n]; },
    resolve(n) { n = ALIAS[n] || n; return CENAS[n] ? n : null; },
    guess(text) { for (const [re, n] of GUESS) if (re.test(text || "")) return n; return null; },
    svg(n) { n = ALIAS[n] || n; return `<g class="illu-prop cena cena-${n}">${CENAS[n] ? CENAS[n].svg : ""}</g>`; },
    act(root, n, q, t) { n = ALIAS[n] || n; const c = CENAS[n]; const g = root.querySelector(".cena") || root; if (c) c.act(g, clamp(q), t || 0); },
  };
})();
