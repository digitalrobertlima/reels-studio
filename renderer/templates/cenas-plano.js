/*
 * Reels Studio — O PLANO DA DUPLA: as histórias que explicam como um brasileiro e uma IA montam um negócio do zero.
 * (quem faz o quê, como escolher o que construir, medir antes, a estratégia, os riscos e a rotina)
 * Desenhos originais do estúdio, feitos com as peças de cenas-pecas.js. Mesma API de cenas.js.
 *
 * Cada cena declara "passos" (quantas ações tem). No roteiro, "passos": ["palavra", ...] prende cada ação à palavra da voz;
 * sem isso, a história corre sozinha durante a fala.
 */
(function () {
  "use strict";
  (window.RS_CENA_EXTRAS = window.RS_CENA_EXTRAS || []).push(function (K) {
    const { tr, set, op, txt, seg, io, out3, in2, back, arc, squash, wob, shake, f, P, PA, sparkle, clamp } = K;
    const { VB, G, em, rc, cc, pt, ln, tx, te, sombra, rep, ps, pop, some, lerp, risca, gente, br, ia, poseBr, poseIa, balao, etq, janela, celular, notebook, moeda, loja, robo, lupa, roboLupa, papel, qr, cofre, chave, engrenagem, calendario, impressora, estrela, seta, IC, cartao, linha } = window.RS_PECAS(K);
    const brilhos = (k, pts, s = 1.5) => pts.map(([x, y], i) => sparkle(k + i, x, y, s)).join("");
    const pisca3 = (r, k, n, v, t) => { for (let i = 0; i < n; i++) op(P(r, k + i), v * (0.5 + 0.5 * Math.sin(t / 150 + i * 2))); };
    /** marca de certo ou errado que estala na tela */
    const marca = (k, ok, r = 24) => G(k, 0, 0, `${cc(0, 0, r, ok ? "k-green" : "k-red")}${ok ? ln(`M${-r * 0.42} 0 L${-r * 0.1} ${r * 0.34} L${r * 0.46} ${-r * 0.32}`, "s-paper", r * 0.26) : ln(`M${-r * 0.36} ${-r * 0.36} L${r * 0.36} ${r * 0.36} M${r * 0.36} ${-r * 0.36} L${-r * 0.36} ${r * 0.36}`, "s-paper", r * 0.24)}`, 0, 0.001, 'opacity="0"');
    const PASTA = `<path d="M-95 -46 a10 10 0 0 1 10 -10 h52 l18 18 h100 a10 10 0 0 1 10 10 v88 h-190Z" class="k-golddark"/>`;
    const PASTA_FRENTE = rc(-95, -30, 190, 104, 10, "k-gold");
    const cenas = {};

    /* ================= A DUPLA ================= */

    /* 22h57: a pasta vazia, o pedido e, duas horas e meia depois, o site e o primeiro robô */
    cenas["plano-pasta"] = {
      vb: VB, passos: 4, ms: [900, 1100, 1500, 2200], sons: ["mostrar", "mostrar", "trocar", "certo"],
      svg: `${sombra(165, 566, 74)}${sombra(635, 566, 70)}${sombra(400, 566, 120)}
        ${G("lua", 118, 120, `<path d="M22 -34 A40 40 0 1 0 36 22 A32 32 0 1 1 22 -34Z" class="k-yellow"/>`)}${brilhos("e", [[205, 78], [70, 215], [600, 72], [712, 118], [668, 208]], 0.9)}
        ${G("rel", 400, 122, `${rc(-150, -66, 300, 132, 26, "k-dark")}${rc(-134, -50, 268, 100, 14, "k-ink", 'style="stroke:none"')}<text data-p="hora" x="0" y="31" text-anchor="middle" class="cn-t" style="fill:#FFD23F;letter-spacing:.02em" font-size="88">22:57</text>`)}
        ${br("br", 165, 438, 1.15)}${ia("ia", 635, 470, 1.15)}
        <g data-p="pas">${PASTA}<g data-p="site">${janela(128, 92, `${rc(-50, -12, 60, 9, 4, "k-gold")}${rc(-50, 4, 44, 7, 3, "k-gray")}${rc(-50, 18, 52, 14, 5, "k-green")}${rc(20, -12, 30, 46, 4, "k-light")}`, "k-blue")}</g><g data-p="rob">${roboLupa("pasta", 0.62)}</g><g data-p="fr">${PASTA_FRENTE}<g data-p="vaz">${tx(0, 32, 26, "vazia")}</g></g></g>
        ${balao("b1", 232, 338, 306, ["Várias formas de", "ganhar dinheiro?"], "k-paper", "cn-ink", 28, 72)}${brilhos("s", [[290, 250], [520, 262], [400, 236]])}`,
      act(r, q, t) {
        const [a, b, c, d] = ps(q, 4), ent = io(seg(c, 0.35, 1)), sai = seg(d, 0.25, 0.7);
        pisca3(r, "e", 5, seg(a, 0.2, 1), t);
        set(P(r, "lua"), tr(118, 120 + 4 * Math.sin(t / 900), 0, Math.max(0.001, back(seg(a, 0, 0.7)))));
        set(P(r, "rel"), tr(400, 122, wob(d, 2.5), Math.max(0.001, back(seg(a, 0, 0.6)))));
        // o relógio corre das 22:57 até a 1:31
        const min = Math.round(22 * 60 + 57 + 154 * io(seg(d, 0, 0.7))) % 1440, pt2 = Math.floor(t / 500) % 2 && d <= 0 ? " " : ":";
        txt(P(r, "hora"), `${String(Math.floor(min / 60)).padStart(2, "0")}${pt2}${String(min % 60).padStart(2, "0")}`);
        const px = lerp(400, 452, ent), [sx, sy] = squash(seg(b, 0.5, 1));
        set(P(r, "pas"), `${tr(px, 498 - 230 * (1 - out3(seg(b, 0, 0.5))), -3 * ent)} scale(${f(sx * 1.1)} ${f(sy * 1.1)})`); op(P(r, "pas"), b > 0 ? 1 : 0);
        const abre = io(seg(b, 0.55, 1));
        set(P(r, "fr"), `translate(0 74) scale(1 ${f(1 - 0.22 * abre)}) skewX(${f(-7 * abre)}) translate(0 -74)`);
        some(r, "vaz", 1 - seg(d, 0, 0.2));
        set(P(r, "b1"), tr(232, 338, wob(seg(c, 0.3, 1), 3), Math.max(0.001, back(seg(c, 0, 0.35)) * (1 - seg(d, 0, 0.15)))));
        const s1 = back(seg(sai, 0, 0.8)), s2 = back(seg(sai, 0.2, 1));
        set(P(r, "site"), tr(-92 * s1, 10 - 190 * s1 + 4 * Math.sin(t / 420), -8 * s1, 0.3 + 0.85 * s1)); some(r, "site", sai > 0 ? 1 : 0);
        set(P(r, "rob"), tr(62 * s2, 10 - 214 * s2 + 4 * Math.sin(t / 380 + 1), 6 * s2, 0.3 + 0.75 * s2)); some(r, "rob", sai > 0.2 ? 1 : 0);
        pisca3(r, "s", 3, seg(d, 0.6, 0.9), t);
        poseBr(r, "br", 165 - 220 * (1 - out3(seg(a, 0, 0.8))), 438, 1.15, t, { r: -70 * ent * (1 - seg(d, 0, 0.2)) - 140 * seg(d, 0.55, 0.8), l: 140 * seg(d, 0.55, 0.8), fala: c > 0.1 && c < 1, olha: [4, d > 0 ? -5 : 2] });
        poseIa(r, "ia", 635 + 220 * (1 - out3(seg(a, 0.2, 1))), 470, 1.15, t, { l: 62 * ent + 70 * seg(d, 0.55, 0.8), r: -130 * seg(d, 0.55, 0.8), olha: [-5, d > 0 ? -5 : 2] });
      },
    };

    /* antes do resultado: nada de dinheiro fácil, placar em zero e a estrada que some na neblina */
    const ESTRADA = "M-10 572 C170 572 230 494 390 484 C550 474 610 440 810 410";
    cenas["plano-antes"] = {
      vb: VB, passos: 4, ms: [1100, 1300, 1700, 2900], sons: ["mostrar", "riscar", "trocar", "adicionar"],
      svg: `${G("es", 0, 0, `${ln(ESTRADA, "s-dark", 78)}${ln(ESTRADA, "s-yellow", 6, 'stroke-dasharray="26 24"')}`, 0, 1, 'opacity="0"')}
        ${G("s2", 646, 330, `${rc(-7, 20, 14, 112, 4, "k-browndark")}${rc(-104, -40, 208, 66, 12, "k-brown")}${tx(0, 5, 30, "resultado", "cn-paper")}${tx(0, -58, 74, "?", "", 'style="fill:#FF5A5F"')}`, 0, 0.001)}
        ${rep(6, (i) => `<ellipse data-p="ne${i}" cx="0" cy="0" rx="${[120, 96, 134, 88, 110, 76][i]}" ry="${[36, 30, 40, 28, 34, 26][i]}" class="k-paper" style="stroke:none" opacity="0"/>`)}
        ${G("s1", 372, 366, `${rc(-7, 20, 14, 116, 4, "k-browndark")}${rc(-108, -36, 216, 66, 12, "k-green")}${tx(0, 9, 31, "estratégia", "cn-paper")}`, 0, 0.001)}
        ${br("br", 118, 470, 0.86)}${ia("ia", 226, 478, 0.86)}
        ${G("pi", 172, 336, `${balao("pb", 0, 0, 236, ["você está aqui"], "k-red", "cn-paper", 27)}`, 0, 1)}
        <clipPath id="cl-placar"><rect x="30" y="26" width="740" height="574"/></clipPath><g data-p="tri" opacity="0">${rc(214, 20, 372, 14, 7, "k-steel")}</g><g clip-path="url(#cl-placar)">${G("pl", 400, 250, `${ln("M-170 -118 V-420 M170 -118 V-420", "s-steel", 9)}${rc(-240, -130, 480, 260, 28, "k-dark")}${rc(-218, -56, 436, 124, 16, "k-ink", 'style="stroke:none"')}${tx(0, -78, 34, "vendas", "cn-paper")}<text data-p="ze" x="0" y="52" text-anchor="middle" class="cn-t" style="fill:#FFD23F" font-size="132">0</text>${tx(0, 108, 27, "até 23 de dezembro", "cn-paper")}`, 0, 1, 'opacity="0"')}</g>
        ${G("th", 400, 300, `${rc(-306, -186, 612, 372, 28, "k-dark")}<clipPath id="cl-antes"><rect x="-290" y="-170" width="580" height="340" rx="16"/></clipPath><g clip-path="url(#cl-antes)">${rc(-290, -170, 580, 340, 0, "k-yellow", 'style="stroke:none"')}
          <g data-p="ra">${rep(12, (i) => `<path d="M0 0 L${f(620 * Math.cos((i * Math.PI) / 6))} ${f(620 * Math.sin((i * Math.PI) / 6))} L${f(620 * Math.cos(((i + 0.5) * Math.PI) / 6))} ${f(620 * Math.sin(((i + 0.5) * Math.PI) / 6))}Z" class="k-gold" style="stroke:none"/>`)}</g>
          ${gente("tg", 176, 58, 1.72, { cor: "k-red", cabelo: "reto" })}
          ${rep(9, (i) => `<g data-p="no${i}">${rc(-34, -18, 68, 36, 5, "k-green")}${cc(0, 0, 11, "k-paper")}${tx(0, 6, 16, "$")}</g>`)}
          <g transform="rotate(-5)">${rc(-276, -108, 330, 92, 14, "k-red")}${tx(-111, -40, 58, "dinheiro", "cn-paper")}${rc(-276, 0, 260, 106, 14, "k-dark")}${tx(-146, 77, 78, "fácil!", "", 'style="fill:#FFD23F"')}</g></g>
          <g data-p="cz" opacity="0">${rc(-290, -170, 580, 340, 16, "k-gray", 'opacity=".6" style="stroke:none"')}</g>${`<path data-p="x1" d="M-190 -124 L190 124" fill="none" class="s-red" stroke-width="42" stroke-linecap="round" pathLength="100" opacity="0"/><path data-p="x2" d="M190 -124 L-190 124" fill="none" class="s-red" stroke-width="42" stroke-linecap="round" pathLength="100" opacity="0"/>`}`, 0, 0.001)}`,
      act(r, q, t) {
        const [a, b, c, d] = ps(q, 4), cai = in2(seg(c, 0, 0.35)), ent = back(seg(c, 0.2, 0.75)), sobe = io(seg(d, 0, 0.3));
        // a capa sensacionalista: estala na tela, leva um X e cai
        const treme = b > 0.55 && b < 1 ? 5 * Math.sin(t / 22) * (1 - seg(b, 0.55, 1)) : 0;
        set(P(r, "th"), tr(400 + treme, 300 + 640 * cai, -3 + 30 * cai + 1.2 * Math.sin(t / 420), Math.max(0.001, back(seg(a, 0, 0.55))))); op(P(r, "th"), a > 0 && cai < 1 ? 1 : 0);
        set(P(r, "ra"), `rotate(${f((t / 60) % 360)})`);
        for (let i = 0; i < 9; i++) { const w = (t / 2100 + i * 0.37) % 1, x = -262 + i * 66; set(P(r, `no${i}`), tr(x + 14 * Math.sin(t / 260 + i), -210 + 420 * w, 24 * Math.sin(t / 300 + i * 2), 0.9)); }
        poseBr(r, "tg", 176, 58, 1.72, t, { boca: "oh", l: 158, r: -158, cab: 4 * Math.sin(t / 120) });
        risca(r, "x1", io(seg(b, 0.05, 0.4))); risca(r, "x2", io(seg(b, 0.35, 0.7))); op(P(r, "cz"), seg(b, 0.4, 0.8));
        // o placar desce e depois abre espaço para a estrada
        set(P(r, "pl"), tr(lerp(400, 400, sobe), lerp(lerp(-220, 290, ent), 132, sobe), 1.4 * Math.sin(t / 620) * (c > 0.7 ? 1 : 0), lerp(1.16, 0.72, sobe))); op(P(r, "pl"), c > 0.18 ? 1 : 0); op(P(r, "tri"), seg(c, 0.1, 0.3));
        const z = P(r, "ze"); if (z) z.style.opacity = c > 0.75 && c < 1 ? f(0.55 + 0.45 * Math.sin(t / 60)) : 1;
        // a estrada: a dupla na placa da estratégia, e o resultado escondido na neblina
        op(P(r, "es"), seg(d, 0.12, 0.35));
        const an = out3(seg(d, 0.18, 0.5)), pula = (k) => -7 * Math.abs(Math.sin(t / 130 + k)) * (an > 0 && an < 1 ? 1 : 0);
        poseBr(r, "br", lerp(-90, 118, an), 470 + pula(0), 0.86, t, { olha: [5, -2], r: -70 * seg(d, 0.6, 0.8) }); poseIa(r, "ia", lerp(-200, 226, an), 478 + pula(1), 0.86, t, { olha: [6, -2] }); op(P(r, "br"), d > 0.15 ? 1 : 0); op(P(r, "ia"), d > 0.15 ? 1 : 0);
        pop(r, "s1", 372, 366, seg(d, 0.3, 0.55)); pop(r, "s2", 646, 332, seg(d, 0.6, 0.85));
        for (let i = 0; i < 6; i++) { const [x, y] = [[640, 392], [560, 352], [700, 330], [612, 300], [736, 384], [690, 280]][i]; set(P(r, `ne${i}`), tr(x + 26 * Math.sin(t / 1300 + i * 1.9), y + 6 * Math.sin(t / 700 + i))); op(P(r, `ne${i}`), 0.78 * seg(d, 0.45 + i * 0.03, 0.75 + i * 0.03)); }
        set(P(r, "pb"), tr(0, -10 * Math.abs(Math.sin(t / 330)), 0, Math.max(0.001, back(seg(d, 0.42, 0.66)))));
      },
    };

    /* a máquina do negócio, com quatro portas: cada uma abre no assunto que o vídeo vai mostrar */
    const PORTAS = [[232, 218, "quem faz o quê"], [568, 218, "o que construir"], [232, 446, "produto por dentro"], [568, 446, "o que pode dar errado"]];
    const LAMPADA = (cor) => `<path d="M0 -34 a27 27 0 0 1 15 50 v10 h-30 v-10 a27 27 0 0 1 15 -50Z" class="${cor}"/>${rc(-12, 29, 24, 9, 4, "k-steel")}`;
    cenas["plano-mapa"] = {
      vb: VB, passos: 5, ms: [1500, 1500, 1500, 1600, 1900], sons: ["mostrar", "adicionar", "adicionar", "adicionar", "riscar"],
      svg: `${sombra(400, 584, 330)}${rep(3, (i) => `<circle data-p="va${i}" r="20" class="k-gray" style="stroke:none" opacity="0"/>`)}
        ${G("mq", 400, 330, `${rc(-268, 236, 60, 26, 6, "k-ink")}${rc(208, 236, 60, 26, 6, "k-ink")}${rc(-250, -266, 56, 62, 8, "k-steel")}${rc(-258, -278, 72, 18, 7, "k-ink")}
          <g transform="translate(222 -232)"><g data-p="al">${ln("M0 0 V-46", "s-steel", 11)}${cc(0, -50, 15, "k-red")}</g>${rc(-26, -14, 52, 22, 9, "k-steel")}</g>
          ${rc(-346, -232, 692, 476, 34, "k-dark")}${rc(-104, -264, 208, 46, 18, "k-dark")}${rep(5, (i) => `<circle data-p="lz${i}" cx="${-64 + i * 32}" cy="-240" r="9" class="${["k-red", "k-yellow", "k-green", "k-yellow", "k-red"][i]}"/>`)}`, 0, 0.001)}
        ${PORTAS.map(([x, y, n], i) => G(`po${i}`, x, y, `${rc(-154, -104, 308, 208, 18, "k-ink")}<g data-p="lu${i}">${rc(-148, -98, 296, 196, 14, "k-paper", 'style="stroke:none"')}</g>
          ${G(`in${i}`, 0, -20, [`${br("mb", -62, -4, 0.62)}${ia("mi", 62, 8, 0.62)}`,
            `${[-88, 0, 88].map((dx, k) => `<g data-p="id${k}" transform="translate(${dx} 0)">${LAMPADA(k === 1 ? "k-yellow" : "k-gray")}${em(24, 24, k === 1 ? IC.sim : IC.nao, 0, 0.95)}</g>`).join("")}`,
            `${em(-66, -14, roboLupa("fmapa", 0.62))}<g data-p="e1" transform="translate(50 -6)">${engrenagem(44, 9, "k-gold")}${cc(0, 0, 15, "k-paper")}</g><g data-p="e2" transform="translate(108 40)">${engrenagem(30, 7, "k-teal")}${cc(0, 0, 10, "k-paper")}</g>`,
            `<g data-p="al3"><path d="M0 -62 L70 56 H-70Z" class="k-yellow" style="stroke-width:9;stroke-linejoin:round"/>${ln("M0 -18 V16", "s-ink", 13)}${cc(0, 38, 8, "k-ink")}</g>`][i], 0, 0.001)}
          ${G(`le${i}`, 0, 76, tx(0, 8, i === 3 ? 24 : 26, n), 0, 0.001)}
          <g data-p="pt${i}">${rc(i % 2 ? -302 : 0, -101, 302, 202, 16, "k-steel")}${rc(i % 2 ? -284 : 18, -83, 266, 166, 10, "k-gray")}${tx(i % 2 ? -151 : 151, 34, 104, String(i + 1), "cn-paper")}${rc(i % 2 ? -272 : 252, -24, 14, 48, 7, "k-ink")}</g>`, 0, 0.001)).join("")}`,
      act(r, q, t) {
        const [z, ...p] = ps(q, 5), ent = out3(seg(z, 0, 0.42)), treme = z >= 0.62 && p[0] <= 0 ? 2.4 * Math.sin(t / 30) * (0.5 + 0.5 * Math.sin(t / 260)) : 0, abre = p.filter((v) => v > 0).length;
        const [sx, sy] = squash(seg(z, 0.4, 0.75)); set(P(r, "mq"), tr(400 + treme, 330, 0, Math.max(0.001, ent * sx), Math.max(0.001, ent * sy)));
        set(P(r, "al"), `rotate(${f(-34 + 68 * Math.sin(seg(p[Math.max(0, abre - 1)], 0, 0.5) * Math.PI))})`);
        for (let i = 0; i < 5; i++) op(P(r, `lz${i}`), z > 0.5 ? 0.35 + 0.65 * (Math.sin(t / 170 - i * 1.1) > 0 ? 1 : 0) : 0.3);
        for (let i = 0; i < 3; i++) { const v = ((t / 2300 + i / 3) % 1), e = P(r, `va${i}`); set(e, tr(178 + 26 * Math.sin(v * 5 + i), 44 - 74 * v, 0, 0.5 + 1.1 * v)); op(e, z > 0.6 ? 0.55 * (1 - v) : 0); }
        PORTAS.forEach(([x, y], i) => {
          const v = p[i], lado = i % 2 ? 1 : -1, a = out3(seg(v, 0.06, 0.5)), ant = v > 0 && v < 0.1 ? 3 * Math.sin(t / 18) : 0;
          set(P(r, `po${i}`), tr(x + treme + ant, y, 0, Math.max(0.001, back(seg(z, 0.12 + i * 0.05, 0.6 + i * 0.05)))));
          set(P(r, `pt${i}`), `translate(${151 * lado} 0) skewY(${f(lado * -9 * Math.sin(a * Math.PI * 0.5))}) scale(${f(Math.max(0.045, 1 - a))} 1)`);
          op(P(r, `lu${i}`), 0.12 + 0.88 * a); pop(r, `in${i}`, 0, -20, seg(v, 0.26, 0.62), 0, 1); pop(r, `le${i}`, 0, 76, seg(v, 0.4, 0.75));
        });
        poseBr(r, "mb", -62, -4, 0.62, t, { olha: [4, 0], r: -50 * seg(p[0], 0.5, 0.9) }); poseIa(r, "mi", 62, 8, 0.62, t, { olha: [-5, 0], l: 50 * seg(p[0], 0.5, 0.9) });
        for (let k = 0; k < 3; k++) set(P(r, `id${k}`), tr([-88, 0, 88][k], k === 1 ? -5 * Math.abs(Math.sin(t / 330)) : 0, 0, k === 1 ? 1.12 : 0.94));
        const gi = (t / 26) * (p[2] > 0.3 ? 1 : 0); set(P(r, "e1"), tr(50, -6, gi)); set(P(r, "e2"), tr(108, 40, -gi * 1.28 + 14));
        set(P(r, "al3"), tr(0, 0, p[3] > 0.55 ? 5 * Math.sin(t / 60) * (0.35 + 0.65 * Math.max(0, Math.sin(t / 420))) : 0));
      },
    };

    /* os crachás: o que cada um já traz e o que falta na outra ponta */
    const cracha = (k, x, fundo, nome, miolo) => G(k, x, 310, `${rc(-36, -290, 72, 40, 12, "k-steel")}${rc(-172, -268, 344, 540, 28, "k-paper")}${rc(-150, -246, 300, 196, 18, fundo)}<clipPath id="cp-cr-${k}"><rect x="-150" y="-246" width="300" height="196" rx="18"/></clipPath><g clip-path="url(#cp-cr-${k})">${miolo}</g>${em(0, -34, etq(nome, "k-dark", "cn-paper", 25))}`);
    const ficha = (k, x, y, icone, nome) => G(k, x, y, `${rc(-49, -49, 98, 98, 14, "k-light")}${em(0, -11, icone, 0, 1.05)}${tx(0, 39, 16.5, nome)}`, 0, 0.001, 'opacity="0"');
    cenas["dupla-crachas"] = {
      vb: VB, passos: 6, ms: [1000, 700, 700, 700, 1500, 1800], sons: ["trocar", "mostrar", "mostrar", "mostrar", "trocar", "riscar"],
      svg: `${cracha("c1", 214, "k-greendark", "o brasileiro", br("br", 0, -98, 1.15))}${cracha("c2", 586, "k-bluedark", "a IA", ia("ia", 0, -92, 1.15))}
        ${ficha("f0", 110, 374, IC.cupom, "cupom")}${ficha("f1", 214, 374, em(0, 0, qr(34)), "Pix")}${ficha("f2", 318, 374, IC.prato, "restaurante")}
        ${ficha("g0", 482, 374, IC.livro, "lê")}${ficha("g1", 586, 374, IC.lente, "pesquisa")}${ficha("g2", 690, 374, IC.codigo, "programa")}
        ${[0, 1, 2].map((i) => ficha(`h${i}`, 110 + i * 104, 492, [IC.mao, IC.doc, IC.banco][i], ["mão", "documento", "conta"][i]) + ficha(`n${i}`, 482 + i * 104, 492, [IC.mao, IC.doc, IC.banco][i], ["mão", "documento", "conta"][i]) + marca(`v${i}`, true, 17) + marca(`x${i}`, false, 17)).join("")}`,
      act(r, q, t) {
        const p = ps(q, 6);
        const vira = (k, x, v) => { set(P(r, k), `translate(${x} ${f(310 - 420 * (1 - out3(seg(v, 0, 0.7))))}) rotate(${f(wob(seg(v, 0.5, 1), 4, 2))} 0 -290)`); op(P(r, k), v > 0 ? 1 : 0); };
        vira("c1", 214, p[0]); vira("c2", 586, seg(p[4], 0, 0.55));
        pop(r, "f0", 110, 374, p[1]); pop(r, "f1", 214, 374, p[2]); pop(r, "f2", 318, 374, p[3]);
        for (let i = 0; i < 3; i++) {
          pop(r, `g${i}`, 482 + i * 104, 374, seg(p[4], 0.45 + i * 0.15, 0.7 + i * 0.15));
          pop(r, `n${i}`, 482 + i * 104, 492, seg(p[5], i * 0.1, 0.22 + i * 0.1)); pop(r, `x${i}`, 519 + i * 104, 452, seg(p[5], 0.2 + i * 0.1, 0.42 + i * 0.1));
          pop(r, `h${i}`, 110 + i * 104, 492, seg(p[5], 0.45 + i * 0.1, 0.65 + i * 0.1)); pop(r, `v${i}`, 147 + i * 104, 452, seg(p[5], 0.62 + i * 0.1, 0.8 + i * 0.1));
        }
        poseBr(r, "br", 0, -98, 1.15, t, { olha: [p[4] > 0 ? 5 : 0, 0], r: -118 * io(seg(p[0], 0.6, 1)) * (1 - seg(p[1], 0, 0.6)) + 8 * Math.sin(t / 90) * seg(p[0], 0.6, 1) * (1 - seg(p[1], 0, 0.6)) });
        poseIa(r, "ia", 0, -92, 1.15, t, { olha: [p[5] > 0 ? -6 : 0, 0], triste: p[5] > 0 && p[5] < 0.5, cab: -5 * seg(p[5], 0, 0.3) });
      },
    };

    /* a pilha de tarefas se divide sozinha: assinatura de um lado, horas de trabalho do outro */
    const TAREFAS = [["assinar contrato", IC.caneta], ["abrir conta", IC.banco], ["dizer sim ou não", IC.sim], ["pesquisar", IC.lente], ["escrever o código", IC.codigo], ["testar e corrigir", IC.ferramenta]];
    cenas["dupla-divide"] = {
      vb: VB, passos: 6, ms: [1100, 1000, 1000, 1100, 1000, 1000], sons: ["trocar", "mostrar", "mostrar", "trocar", "mostrar", "mostrar"],
      svg: `${ln("M400 300 V586", "s-gray", 4, 'stroke-dasharray="4 16"')}${sombra(205, 290, 66)}${sombra(595, 290, 62)}${br("br", 205, 178, 0.98)}${ia("ia", 595, 200, 1.02)}
        ${rep(6, (i) => G(`pi${i}`, 400 + (i % 3) * 3 - 3, 248 - i * 13, rc(-58, -30, 116, 60, 9, i % 2 ? "k-light" : "k-paper") + ln("M-38 -10 H30 M-38 4 H12", "s-gray", 5), (i % 3) * 4 - 4))}
        ${TAREFAS.map(([n, ic], i) => G(`t${i}`, 400, 180, linha(318, 70, ic, n, 25, i < 3 ? "k-yellow" : "k-orange"), 0, 0.001, 'opacity="0"')).join("")}`,
      act(r, q, t) {
        const p = ps(q, 6);
        let olho = 0, ativo = -1;
        for (let i = 0; i < 6; i++) {
          const v = p[i], esq = i < 3, x1 = esq ? 205 : 595, y1 = 352 + (i % 3) * 82, k = io(seg(v, 0, 0.75)), o = arc(400, 180, x1, y1, 60, k);
          const [sx, sy] = squash(seg(v, 0.72, 1));
          set(P(r, `t${i}`), `${tr(o.x, o.y, (esq ? -9 : 9) * Math.sin(k * Math.PI), 0.35 + 0.65 * k)} scale(${f(sx)} ${f(sy)})`); op(P(r, `t${i}`), v > 0 ? 1 : 0);
          op(P(r, `pi${5 - i}`), v > 0 ? 0 : 1);
          if (v > 0) { ativo = i; olho = v < 1 ? 1 : olho; }
        }
        const eBr = ativo >= 0 && ativo < 3, eIa = ativo >= 3;
        poseBr(r, "br", 205, 178, 0.98, t, { olha: eBr ? [2, 6] : [5, 0], l: eBr ? 28 * Math.abs(Math.sin(t / 260)) : 0, r: eBr ? -30 : 0, boca: "sorri" });
        poseIa(r, "ia", 595, 200, 1.02, t, { olha: eIa ? [0, 6] : [-6, 0], l: eIa ? 40 + 22 * Math.sin(t / 60) : 0, r: eIa ? -40 + 22 * Math.sin(t / 60 + 1.5) : 0 });
      },
    };

    /* a soma: a velocidade dela e o olho dele se encaixam, e sai um produto de verdade */
    const PECA_E = "M-134 -160 a18 18 0 0 1 18 -18 H116 a18 18 0 0 1 18 18 V-36 a46 46 0 1 1 0 72 V160 a18 18 0 0 1 -18 18 H-116 a18 18 0 0 1 -18 -18Z";
    const PECA_D = "M-134 -160 a18 18 0 0 1 18 -18 H116 a18 18 0 0 1 18 18 V160 a18 18 0 0 1 -18 18 H-116 a18 18 0 0 1 -18 -18 V36 a46 46 0 1 0 0 -72Z";
    cenas["dupla-soma"] = {
      vb: VB, passos: 4, ms: [2600, 2600, 2200, 1600], sons: ["trocar", "mostrar", "certo", "mostrar"],
      svg: `${[[176, PECA_E], [624, PECA_D]].map(([x, d], i) => `<g data-p="va${i}" transform="translate(${x} 348)"><path d="${d}" fill="#fff" fill-opacity=".5" class="s-gray" stroke-width="6" stroke-dasharray="18 16"/>${tx(0, 42, 124, "?", "", 'style="fill:#B9B6C9"')}</g>`).join("")}
        ${G("pr", 400, 104, `${janela(430, 142, `${rc(-196, -34, 78, 78, 16, "k-dark", 'style="fill:#103C38"')}${em(-162, 0, lupa("soma"), 0, 0.37)}${te(-100, 4, 31, "produto")}${te(-100, 38, 31, "de verdade")}`, "k-greendark")}${rep(3, (i) => em(122 + i * 32, -8 + Math.abs(i - 1) * 6, estrela(17, "k-gold")))}`, 0, 0.001)}
        ${G("p1", 176, 348, `<path d="${PECA_E}" class="k-bluedark"/>${rep(4, (i) => `<g data-p="ra${i}">${ln("M0 0 H-58", "s-teal", 9)}</g>`)}${ia("ia", 0, 0, 1.18)}${em(0, 144, etq("velocidade", "k-orange", "cn-ink", 30))}`, 0, 1, 'opacity="0"')}
        ${rep(3, (i) => G(`fo${i}`, 0, 0, `${rc(-40, -50, 80, 100, 8, "k-light")}${rc(-28, -38, 24, 24, 5, "k-gray")}${ln("M8 -32 H28 M8 -20 H22 M-26 4 H26 M-26 20 H18 M-26 36 H24", "s-gray", 6)}`, 0, 1, 'opacity="0"'))}
        ${G("p2", 624, 348, `<path d="${PECA_D}" class="k-greendark"/>${br("br", 0, -18, 1.16)}${G("lu", 0, 0, `${ln("M24 26 L52 60", "s-dark", 13)}<circle r="33" class="k-light" opacity=".5"/><circle r="33" fill="none" class="s-gold" stroke-width="10"/>`, 0, 1)}${em(0, 144, etq("olho", "k-yellow", "cn-ink", 30))}`, 0, 1, 'opacity="0"')}
        ${G("f1", 176, 560, etq("sozinha: versão feia", "k-steel", "cn-paper", 21), 0, 0.001)}${G("f2", 624, 560, etq("sozinho: não dá tempo", "k-steel", "cn-paper", 21), 0, 0.001)}
        ${brilhos("s", [[150, 74], [652, 70], [400, 214], [120, 160], [690, 170]], 1.7)}${G("bal", 400, 568, `${etq("próxima parada: o balcão", "k-red", "cn-paper", 29)}`, 0, 0.001)}`,
      act(r, q, t) {
        const [a, b, c, d] = ps(q, 4), j = back(seg(c, 0.05, 0.4)), bate = Math.sin(seg(c, 0.3, 0.55) * Math.PI);
        [a, b].forEach((v, i) => op(P(r, `va${i}`), 1 - seg(v, 0.08, 0.26)));
        const e1 = out3(seg(a, 0, 0.3)), e2 = out3(seg(b, 0, 0.3)), sob = 14 * seg(c, 0.05, 0.4);
        set(P(r, "p1"), tr(lerp(lerp(-240, 176, e1), 266, j), 348 + sob, 0, 1 + 0.03 * bate)); op(P(r, "p1"), a > 0 ? 1 : 0);
        set(P(r, "p2"), tr(lerp(lerp(1040, 624, e2), 534, j), 348 + sob, 0, 1 + 0.03 * bate)); op(P(r, "p2"), b > 0 ? 1 : 0);
        poseIa(r, "ia", 0, 0, 1.18, t, { l: c > 0.4 ? 142 : a < 1 && a > 0.25 ? 40 + 34 * Math.sin(t / 45) : 18, r: c > 0.4 ? -100 : a < 1 && a > 0.25 ? -58 + 34 * Math.sin(t / 45 + 1.6) : -18, olha: [b > 0 ? 6 : 0, 0] });
        for (let i = 0; i < 4; i++) { const w = (t / 420 + i * 0.27) % 1; set(P(r, `ra${i}`), tr(lerp(-46, -76, w), -92 + i * 46)); op(P(r, `ra${i}`), a > 0.2 && b < 0.1 ? 1 - w : 0.35 * (1 - w)); }
        // as páginas saem rápidas, mas sem capricho
        for (let i = 0; i < 3; i++) { const v = seg(a, 0.28 + i * 0.13, 0.62 + i * 0.13), o = arc(230, 330, 372 + i * 62, 214 + (i % 2) * 30, 70, out3(v)); set(P(r, `fo${i}`), tr(o.x, o.y + 3 * Math.sin(t / 260 + i), -14 + i * 13 + 40 * (1 - v), 0.95 * Math.max(0.001, v) * (1 - seg(b, 0.02 + i * 0.05, 0.3)))); op(P(r, `fo${i}`), v > 0 && b < 0.3 ? 1 : 0); }
        pop(r, "f1", 196, 562, seg(a, 0.62, 0.9) * (1 - seg(c, 0, 0.12))); pop(r, "f2", 604, 562, seg(b, 0.62, 0.9) * (1 - seg(c, 0, 0.12)));
        poseBr(r, "br", 0, -18, 1.16, t, { olha: [b > 0 && c < 0.1 ? -5 : c > 0.4 ? -5 : 0, b > 0 ? 1 : 0], r: c > 0.4 ? -142 : -150 * seg(b, 0.3, 0.5), l: c > 0.4 ? 100 : 0 });
        const lv = seg(b, 0.28, 0.5); set(P(r, "lu"), tr(c > 0.4 ? 88 : lerp(80, 18, io(lv)), c > 0.4 ? -84 : lerp(30, -74, io(lv)) + 2 * Math.sin(t / 240), 0, Math.max(0.001, back(lv)))); op(P(r, "lu"), lv > 0 ? 1 - seg(c, 0.3, 0.4) : 0);
        pop(r, "pr", 400, 106, seg(c, 0.42, 0.8), 0.8 * Math.sin(t / 520)); pisca3(r, "s", 5, seg(c, 0.6, 0.85), t); pop(r, "bal", 400, 570, seg(d, 0.05, 0.5), wob(seg(d, 0.4, 1), 2.5));
      },
    };

    /* uma IA, três frentes de trabalho ao mesmo tempo e um caderno em comum */
    const mesa = (x) => `${rc(x - 98, 412, 196, 18, 7, "k-brown")}${rc(x - 84, 430, 14, 46, 3, "k-browndark")}${rc(x + 70, 430, 14, 46, 3, "k-browndark")}`;
    const FR_X = [150, 400, 650], FR_COR = ["k-teal", "k-pink", "k-purple"];
    cenas["dupla-frentes"] = {
      vb: VB, passos: 5, ms: [1700, 1000, 1000, 1000, 1900], sons: ["trocar", "mostrar", "mostrar", "mostrar", "certo"],
      svg: `${FR_X.map((x, i) => ln(`M400 190 Q${(400 + x) / 2} ${i === 1 ? 230 : 190} ${x} 268`, "s-gray", 5, `data-p="fio${i}" pathLength="100"`)).join("")}
        ${FR_X.map((x, i) => ia(`m${i}`, x - 50, 356, 0.74, FR_COR[i])).join("")}${FR_X.map((x, i) => G(`ds${i}`, 0, 0, mesa(x))).join("")}
        ${G("o0", 196, 370, `${janela(112, 84, `${rc(-42, 14, 14, 18, 2, "k-gray")}${rc(-20, 2, 14, 30, 2, "k-gray")}${rc(2, -10, 14, 42, 2, "k-orange")}`, "k-dark")}${em(36, 18, IC.lente, 0, 1.15)}`, 0, 0.001)}
        ${G("o1", 446, 384, robo("k-yellow"), 0, 0.001)}${G("o2", 694, 370, janela(118, 84, `${rc(-50, -12, 50, 10, 4, "k-gold")}${rc(-50, 4, 64, 7, 3, "k-gray")}${rc(-50, 18, 40, 13, 5, "k-green")}${rc(24, -12, 28, 44, 4, "k-pink")}`, "k-blue"), 0, 0.001)}
        ${["pesquisa", "robôs", "site"].map((n, i) => G(`n${i}`, FR_X[i], 452, etq(n, "k-dark", "cn-paper", 21), 0, 0.001)).join("")}
        ${ia("ia", 400, 142, 1.02)}
        ${G("cad", 400, 546, `<path d="M0 -30 Q-46 -46 -104 -34 V34 Q-46 22 0 38 Q46 22 104 34 V-34 Q46 -46 0 -30Z" class="k-paper"/>${ln("M0 -29 V37", "s-gray", 3)}${ln("M-84 -14 Q-50 -22 -18 -12 M-84 4 Q-50 -4 -18 6 M84 -14 Q50 -22 18 -12 M84 4 Q50 -4 18 6", "s-steel", 4)}${em(0, -46, etq("caderno comum", "k-green", "cn-paper", 19))}`, 0, 0.001)}
        ${rep(6, (i) => G(`bi${i}`, 0, 0, rc(-17, -13, 34, 26, 4, ["k-teal", "k-pink", "k-purple"][i % 3]) + ln("M-9 -3 H9 M-9 5 H3", "s-paper", 3), 0, 1, 'opacity="0"'))}`,
      act(r, q, t) {
        const [a, b, c, d, e] = ps(q, 5), oc = [b, c, d], sep = seg(a, 0.25, 1);
        for (let i = 0; i < 3; i++) {
          const x = FR_X[i], k = io(seg(sep, i * 0.1, 0.8 + i * 0.1)), o = arc(400, 190, x - 50, 356, 30, k);
          risca(r, `fio${i}`, seg(sep, 0.1, 0.9)); some(r, `ds${i}`, seg(sep, 0.7, 1));
          poseIa(r, `m${i}`, o.x, o.y, 0.3 + 0.44 * k, t, { olha: oc[i] > 0 ? [6, 4] : [0, 4], r: oc[i] > 0 ? -62 + 22 * Math.sin(t / 70 + 2 + i) : 0 }); op(P(r, `m${i}`), k > 0.02 ? 1 : 0);
          pop(r, `o${i}`, x + 45, i === 1 ? 383 : 370, seg(oc[i], 0, 0.6), wob(seg(oc[i], 0.4, 1), 4)); pop(r, `n${i}`, x, 452, seg(oc[i], 0.3, 0.9));
        }
        pop(r, "cad", 400, 546, seg(e, 0, 0.35));
        for (let i = 0; i < 6; i++) { // os recados voam das mesas para o caderno, em ondas
          const w = ((t / 2300 + i / 6) % 1), k = e >= 1 ? w : seg(e, 0.3 + i * 0.07, 0.6 + i * 0.07), o = arc(FR_X[i % 3], 400, 400 + (i - 2.5) * 16, 530, 70, io(k));
          set(P(r, `bi${i}`), tr(o.x, o.y, 40 * (1 - k) * (i % 2 ? 1 : -1), 1 - 0.35 * k)); op(P(r, `bi${i}`), e > 0 && k > 0.02 && k < 0.97 ? 1 : 0);
        }
        poseIa(r, "ia", 400 + shake(seg(a, 0, 0.35), 8), 142, 1.02, t, { olha: [0, 5], l: 60 * io(seg(a, 0.2, 0.5)) * (1 - 0.5 * seg(a, 0.7, 1)), r: -60 * io(seg(a, 0.2, 0.5)) * (1 - 0.5 * seg(a, 0.7, 1)) });
      },
    };

    /* as 3 regras: chave no cofre, nada sem o sim, número sem maquiagem */
    const regra = (k, x, l1, l2, miolo) => G(k, x, 232, `${rc(-112, -190, 224, 366, 24, "k-paper")}${miolo}${tx(0, 122, 24, l1)}${tx(0, 151, 24, l2)}`, 0, 0.001);
    cenas["dupla-regras"] = {
      vb: VB, passos: 4, ms: [1700, 1500, 1500, 1500], sons: ["mostrar", "riscar", "mostrar", "trocar"],
      svg: `${[150, 400, 650].map((x, i) => `<g data-p="va${i}"><rect x="${x - 108}" y="60" width="216" height="344" rx="22" fill="#fff" fill-opacity=".55" class="s-gray" stroke-width="6" stroke-dasharray="18 16"/>${tx(x, 268, 118, i + 1, "", 'style="fill:#B9B6C9"')}</g>`).join("")}
        ${regra("r0", 150, "senha e chave", "só no cofre", `${em(0, -36, cofre("cf"), 0, 1.06)}${G("ch", 0, -36, chave(), 0, 0.9)}`)}
        ${regra("r1", 400, "nada a público", "sem o sim dele", `${rc(-66, -146, 132, 190, 10, "k-light")}${ln("M-44 -116 H44 M-44 -92 H30 M-44 -68 H40", "s-gray", 8)}${G("ca", 0, 0, `${rc(-58, -28, 116, 56, 12, "k-paper", 'style="stroke:#2BC48A;stroke-width:7"')}<text y="14" text-anchor="middle" class="cn-t" style="fill:#17895E" font-size="42">SIM</text>`, 0, 0.001)}${G("cb", 0, 0, `${rc(-16, -78, 32, 60, 12, "k-brown")}${rc(-40, -26, 80, 26, 8, "k-browndark")}`)}`)}
        ${regra("r2", 650, "número ruim", "se conta na hora", `${rc(-84, -146, 168, 190, 14, "k-dark")}${ln("M-62 -112 L-28 -84 L4 -92 L58 -36", "s-red", 8, 'data-p="qd" pathLength="100"')}<text data-p="zr" x="0" y="24" text-anchor="middle" class="cn-t cn-paper" font-size="25">zero vendas</text>`)}
        ${G("pl", 400, 512, `${rc(-226, -58, 452, 116, 16, "k-bluedark")}${ln("M-200 -30 H200 M-200 0 H200 M-200 30 H200 M-150 -48 V48 M-75 -48 V48 M0 -48 V48 M75 -48 V48 M150 -48 V48", "s-paper", 2, 'opacity=".22"')}${tx(0, 16, 45, "Construir o quê?", "cn-paper")}`, 0, 0.001)}
        ${br("br", 100, 488, 0.8)}${ia("ia", 700, 506, 0.82)}`,
      act(r, q, t) {
        const [a, b, c, d] = ps(q, 4);
        pop(r, "r0", 150, 232, seg(a, 0, 0.35)); pop(r, "r1", 400, 232, seg(b, 0, 0.35)); pop(r, "r2", 650, 232, seg(c, 0, 0.35)); [a, b, c].forEach((v, i) => op(P(r, `va${i}`), 1 - seg(v, 0.05, 0.25)));
        // a chave entra no cofre e a roda gira
        const ent = io(seg(a, 0.4, 0.72));
        set(P(r, "ch"), tr(0, lerp(-150, -36, ent), 90 * ent, 0.95 * (1 - 0.55 * seg(ent, 0.7, 1)))); op(P(r, "ch"), a > 0.35 && ent < 1 ? 1 : 0);
        set(P(r, "cf-d"), `translate(-60 0) scale(${f(0.25 + 0.75 * Math.max(1 - seg(a, 0.3, 0.42), seg(a, 0.72, 0.84)))} 1) translate(60 0)`);
        set(P(r, "cf-v"), `rotate(${f(270 * io(seg(a, 0.84, 1)))})`);
        // o carimbo do sim
        const des = seg(b, 0.45, 0.62), sobe = seg(b, 0.72, 0.95);
        set(P(r, "cb"), tr(0, 10 - 120 * (1 - in2(des)) - 150 * out3(sobe), 0, 0.9)); op(P(r, "cb"), b > 0.35 && sobe < 1 ? 1 : 0);
        set(P(r, "ca"), tr(0, 2, -9 + wob(seg(b, 0.62, 1), 4), b >= 0.62 ? 1 : 0.001));
        risca(r, "qd", seg(c, 0.35, 0.8)); some(r, "zr", seg(c, 0.75, 0.95));
        pop(r, "pl", 400, 512, seg(d, 0, 0.6), wob(seg(d, 0.4, 1), 2));
        const e1 = out3(seg(a, 0, 0.5));
        poseBr(r, "br", 100 - 160 * (1 - e1), 488, 0.8, t, { olha: d > 0 ? [5, 0] : [3, -5], r: -120 * io(seg(b, 0.3, 0.5)) * (1 - io(seg(b, 0.75, 1))) - 95 * io(seg(d, 0.2, 0.6)), boca: d > 0 ? "oh" : "sorri" });
        poseIa(r, "ia", 700 + 160 * (1 - e1), 506, 0.82, t, { olha: d > 0 ? [-6, 0] : [-3, -5], l: 95 * io(seg(d, 0.3, 0.7)) });
      },
    };

    /* ================= O QUE CONSTRUIR ================= */

    /* a peneira: três ideias caem no lixo, duas ficam */
    const IDEIAS = [
      [`${rc(-20, -20, 40, 40, 9, "k-red")}${cc(-9, -9, 4.5, "k-paper")}${cc(9, 9, 4.5, "k-paper")}${cc(0, 0, 4.5, "k-paper")}`, 236],
      [`${rc(-16, -22, 34, 42, 5, "k-light")}${rc(-20, -17, 34, 42, 5, "k-paper")}${ln("M-13 -7 H7 M-13 2 H7 M-13 11 H-1", "s-steel", 3.5)}`, 318],
      [em(0, 0, robo("k-teal"), 0, 0.62), 400],
      [`${rc(-23, -12, 46, 32, 7, "k-brown")}${ln("M-9 -13 V-19 H9 V-13", "s-browndark", 5)}${rc(-5, -1, 10, 9, 2, "k-gold")}`, 482],
      [em(0, 2, loja("k-red"), 0, 0.5), 564],
    ];
    const CAI = [[0, 2], [1, 3], [3, 4]]; // [ideia, passo em que cai]
    cenas["plano-peneira"] = {
      vb: VB, passos: 5, ms: [1500, 1700, 1500, 1500, 2300], sons: ["mostrar", "trocar", "riscar", "riscar", "riscar"],
      svg: `${sombra(100, 566, 60)}${sombra(700, 566, 58)}${sombra(400, 578, 84)}
        ${G("amor", 400, 200, `<path d="M-46 -8 a46 46 0 1 1 92 0 q0 24 -20 40 v18 h-52 v-18 q-20 -16 -20 -40Z" class="k-yellow"/>${rc(-24, 54, 48, 12, 6, "k-steel")}${rc(-18, 69, 36, 10, 5, "k-steel")}${ln("M-14 -2 L0 12 L14 -2", "s-golddark", 5)}${[[-92, -20, 0.8], [94, -34, 1], [-66, -72, 0.6], [70, 40, 0.7]].map(([x, y, s], i) => G(`co${i}`, x, y, `<path d="M0 16 C-34 -6 -18 -30 0 -14 C18 -30 34 -6 0 16Z" class="k-red"/>`, 0, s)).join("")}`, 0, 0.001)}
        ${G("bal", 400, 536, `<path d="M-62 -48 H62 L48 42 H-48Z" class="k-steel"/>${ln("M-30 -30 L-24 26 M0 -30 V26 M30 -30 L24 26", "s-dark", 5)}${rc(-72, -62, 144, 20, 10, "k-gray")}`, 0, 0.001)}
        ${br("br", 100, 450, 0.95)}${ia("ia", 700, 474, 0.98)}
        <g data-p="pen">${rep(5, (i) => G(`id${i}`, IDEIAS[i][1], 262, `${rc(-37, -37, 74, 74, 14, "k-paper", `data-p="fd${i}"`)}${IDEIAS[i][0]}`, 0, 0.001))}
          <path d="M196 318 H604 Q590 402 400 408 Q210 402 196 318Z" class="k-light" opacity=".85"/>${ln("M232 326 L262 384 M280 326 L306 398 M328 326 L346 404 M376 326 L384 407 M424 326 L416 407 M472 326 L454 404 M520 326 L494 398 M568 326 L538 384 M214 350 H586 M238 376 H562", "s-gray", 3)}${rc(176, 300, 448, 24, 12, "k-brown")}</g>
        ${["fora: pode perder o dinheiro", "fora: o Google trata como abuso", "fora: 12 dias e zero ganho", "sobraram duas"].map((n, i) => G(`ve${i}`, 400, 96, etq(n, i < 3 ? "k-red" : "k-green", "cn-paper", 27), 0, 0.001)).join("")}${brilhos("s", [[360, 200], [612, 196], [440, 176], [530, 190]], 1.3)}`,
      act(r, q, t) {
        const p = ps(q, 5), fim = seg(p[4], 0.55, 0.8);
        const am = seg(p[0], 0, 0.6) * (1 - seg(p[1], 0, 0.2));
        set(P(r, "amor"), tr(400, 200 + 5 * Math.sin(t / 300), 5 * Math.sin(t / 420), Math.max(0.001, back(am)))); op(P(r, "amor"), am > 0 ? 1 : 0);
        for (let i = 0; i < 4; i++) { const w = (t / 1500 + i * 0.27) % 1; set(P(r, `co${i}`), tr([-92, 94, -66, 70][i], [-20, -34, -72, 40][i] - 30 * w, 0, [0.8, 1, 0.6, 0.7][i])); op(P(r, `co${i}`), Math.sin(w * Math.PI)); }
        const en = out3(seg(p[1], 0.05, 0.45)), agita = p.slice(2).some((v) => v > 0 && v < 0.45) ? 1 : 0;
        set(P(r, "pen"), tr(7 * agita * Math.sin(t / 26), -430 * (1 - en) + 3 * Math.sin(t / 500))); op(P(r, "pen"), p[1] > 0 ? 1 : 0);
        pop(r, "bal", 400, 536, seg(p[1], 0.3, 0.7));
        for (let i = 0; i < 5; i++) {
          const c = CAI.find((x) => x[0] === i), x = IDEIAS[i][1], v = c ? p[c[1]] : 0, e = seg(p[1], 0.45 + i * 0.08, 0.65 + i * 0.08), q1 = in2(seg(v, 0.2, i === 3 ? 0.42 : 0.62));
          if (v <= 0.2) { const [sx, sy] = squash(seg(p[1], 0.62 + i * 0.08, 0.85 + i * 0.08)); set(P(r, `id${i}`), `${tr(x, 262 - 180 * (1 - in2(e)) - (c ? 0 : 10 * fim * Math.abs(Math.sin(t / 260 + i))))} scale(${f(sx * (1 + (c ? 0 : 0.12 * fim)))} ${f(sy * (1 + (c ? 0 : 0.12 * fim)))})`); op(P(r, `id${i}`), e > 0 ? 1 : 0); }
          else { set(P(r, `id${i}`), tr(lerp(x, 400, q1), 262 + 236 * q1, 200 * q1 * (i % 2 ? 1 : -1), 1 - 0.55 * q1)); op(P(r, `id${i}`), q1 >= 1 ? 0 : 1); }
          const fd = P(r, `fd${i}`); if (fd) fd.setAttribute("class", !c && fim > 0 ? "k-yellow" : "k-paper");
        }
        const tampa = Math.max(...CAI.map(([i, k]) => seg(p[k], i === 3 ? 0.42 : 0.62, 1) * (p[k] < 1 ? 1 : 0)));
        set(P(r, "bal"), tr(400, 536, wob(tampa, 5), Math.max(0.001, back(seg(p[1], 0.3, 0.7)))));
        for (let i = 0; i < 4; i++) { const v = i < 3 ? seg(p[2 + i], 0.15, 0.4) * (1 - (i < 2 ? seg(p[3 + i], 0, 0.12) : seg(p[4], 0.5, 0.56))) : seg(p[4], 0.56, 0.75); pop(r, `ve${i}`, 400, 96, v); }
        pisca3(r, "s", 4, fim, t);
        poseBr(r, "br", 100 - 170 * (1 - out3(seg(p[0], 0, 0.5))), 450, 0.95, t, { olha: [5, p[1] > 0 ? -2 : -4], r: -150 * io(seg(p[1], 0, 0.4)) + agita * 5 * Math.sin(t / 26), boca: fim > 0 ? "sorri" : agita ? "oh" : "sorri" });
        poseIa(r, "ia", 700 + 170 * (1 - out3(seg(p[0], 0, 0.5))), 474, 0.98, t, { olha: [-6, -2], l: 150 * io(seg(p[1], 0, 0.4)) + agita * 5 * Math.sin(t / 26) });
      },
    };

    /* as duas apostas: robôs em dólar para o mundo, kit em real para a esquina */
    const PINOS = [[-58, -34], [-20, -58], [26, -40], [58, -4], [-40, 22], [8, 8], [34, 44]];
    cenas["plano-apostas"] = {
      vb: VB, passos: 4, ms: [1500, 1800, 1500, 1600], sons: ["trocar", "mostrar", "trocar", "mostrar"],
      svg: `${G("l", 0, 0, `<rect x="42" y="36" width="346" height="548" rx="30" class="k-dark" style="fill:#103C38"/>
          ${G("gl", 215, 300, `${cc(0, 0, 92, "k-blue")}${pt("M-70 -40 q26 -34 54 -26 q8 20 -14 30 q4 22 -22 26 q-18 -6 -18 -30Z M10 -62 q40 0 58 34 q-8 22 -34 16 q-26 -10 -24 -50Z M-26 18 q30 -10 44 14 q-4 34 -22 42 q-24 -16 -22 -56Z", "k-green", 'style="stroke:none"')}${PINOS.map(([x, y], i) => G(`pi${i}`, x, y, `<path d="M0 0 C-14 -16 -9 -30 0 -30 C9 -30 14 -16 0 0Z" class="k-red"/>${cc(0, -20, 4, "k-paper", 'style="stroke:none"')}`, 0, 0.001)).join("")}`)}
          ${G("ro", 130, 474, robo("k-yellow"), 0, 1.25)}${G("us", 300, 470, moeda("US$", 48))}${tx(215, 88, 34, "Aposta 1", "cn-paper")}${tx(215, 124, 25, "robôs de dados", "cn-paper", 'opacity=".85"')}`)}
        ${G("d", 0, 0, `<rect x="412" y="36" width="346" height="548" rx="30" class="k-gold"/>${rc(430, 392, 310, 14, 7, "k-golddark", 'style="stroke:none"')}
          ${[["k-red", 482, "lanche"], ["k-green", 585, "marmita"], ["k-purple", 688, "pet shop"]].map(([c, x, n], i) => G(`lo${i}`, x, 356, loja(c) + em(0, 74, etq(n, "k-dark", "cn-paper", 17)), 0, 0.001)).join("")}
          ${G("ki", 500, 486, `${rc(-46, -34, 92, 72, 10, "k-blue")}${rc(-10, -34, 20, 72, 0, "k-yellow")}${rc(-50, -46, 100, 20, 7, "k-bluedark")}`)}${G("rs", 660, 482, moeda("R$", 48))}${tx(585, 88, 34, "Aposta 2")}${tx(585, 124, 25, "kit do balcão")}`)}`,
      act(r, q, t) {
        const [a, b, c, d] = ps(q, 4);
        set(P(r, "l"), tr(-420 * (1 - out3(seg(a, 0, 0.55))), 0)); op(P(r, "l"), a > 0 ? 1 : 0);
        set(P(r, "d"), tr(420 * (1 - out3(seg(c, 0, 0.55))), 0)); op(P(r, "d"), c > 0 ? 1 : 0);
        set(P(r, "us"), tr(300, 470 - 14 * Math.abs(Math.sin(t / 420)), 0, 1 * back(seg(a, 0.4, 0.9)) + 0.001, back(seg(a, 0.4, 0.9)) + 0.001));
        set(P(r, "ro"), tr(130, 474 + 3 * Math.sin(t / 300), 4 * Math.sin(t / 500), 1.25 * back(seg(a, 0.3, 0.8)) + 0.001));
        set(P(r, "gl"), tr(215, 288, 3 * Math.sin(t / 1400), back(seg(b, 0, 0.4)) + 0.001)); op(P(r, "gl"), b > 0 ? 1 : 0);
        PINOS.forEach(([x, y], i) => { const v = seg(b, 0.35 + i * 0.07, 0.52 + i * 0.07); set(P(r, `pi${i}`), tr(x, y - 30 * (1 - v) - (b >= 1 ? 4 * Math.abs(Math.sin(t / 300 + i)) : 0), 0, v > 0 ? 0.9 : 0.001)); });
        set(P(r, "rs"), tr(660, 482 - 14 * Math.abs(Math.sin(t / 420 + 1)), 0, back(seg(c, 0.4, 0.9)) + 0.001));
        set(P(r, "ki"), tr(500, 486, wob(seg(c, 0.6, 1), 5), back(seg(c, 0.3, 0.8)) + 0.001));
        for (let i = 0; i < 3; i++) pop(r, `lo${i}`, [482, 585, 688][i], 320, seg(d, i * 0.2, 0.4 + i * 0.2), 0, 0.92);
      },
    };

    /* o balanço preso por duas cordas: uma arrebenta, a outra segura */
    const corda = (k, x) => `<g data-p="${k}">${ln(`M${x} 62 V428`, "s-golddark", 13)}${ln(`M${x} 62 V428`, "s-gold", 5, 'stroke-dasharray="7 13"')}</g>`;
    cenas["plano-cordas"] = {
      vb: VB, passos: 5, ms: [1300, 1500, 1500, 1500, 1600], sons: ["mostrar", "mostrar", "mostrar", "rachar", "certo"],
      svg: `${rc(110, 34, 580, 30, 12, "k-brown")}${rc(140, 64, 22, 26, 4, "k-browndark")}${rc(638, 64, 22, 26, 4, "k-browndark")}
        ${corda("ce", 212)}<g data-p="toco">${ln("M212 62 V176", "s-golddark", 13)}${ln("M206 176 L200 196 M212 176 V202 M218 176 L225 194", "s-golddark", 5)}</g>
        ${G("bal", 0, 0, `${corda("cd", 588)}<g data-p="pr">${br("br", 320, 292, 1.05)}${ia("ia", 476, 330, 1.05)}${rc(176, 424, 448, 28, 12, "k-brown")}${cc(212, 438, 9, "k-browndark")}${cc(588, 438, 9, "k-browndark")}</g>`)}
        ${G("te", 212, 126, etq("robôs, em US$", "k-greendark", "cn-paper", 22), 0, 0.001)}${G("td", 588, 126, etq("kit, em R$", "k-bluedark", "cn-paper", 22), 0, 0.001)}
        ${rep(4, (i) => G(`cn${i}`, 0, 0, robo(["k-pink", "k-purple", "k-teal", "k-red"][i]), 0, 0.7, 'opacity="0"'))}${G("pe", 178, 512, etq("milhares de rivais", "k-red", "cn-paper", 21), 0, 0.001)}
        ${G("tg", 662, 246, `${ln("M0 -46 V46 M-46 0 H46 M-32 -32 L32 32 M32 -32 L-32 32", "s-gray", 3)}${ln("M0 -18 L13 -13 L18 0 L13 13 L0 18 L-13 13 L-18 0 L-13 -13Z M0 -36 L25 -25 L36 0 L25 25 L0 36 L-25 25 L-36 0 L-25 -25Z", "s-gray", 3)}${cc(20, 24, 7, "k-dark")}${ln("M12 18 L4 12 M12 26 L3 28 M28 18 L36 12 M28 28 L37 32", "s-dark", 3)}`, 0, 0.001)}${G("pd", 648, 512, etq("zero visitas", "k-red", "cn-paper", 21), 0, 0.001)}${brilhos("s", [[540, 250], [640, 330], [520, 380]], 1.4)}`,
      act(r, q, t) {
        const [a, b, c, d, e] = ps(q, 5), en = out3(seg(a, 0, 0.6)), queda = seg(d, 0.35, 0.8), ang = -20 * back(queda) + wob(seg(d, 0.8, 1), 5, 2) * (1 - e) + (queda > 0 ? 1.6 * Math.sin(t / 420) : 0.9 * Math.sin(t / 700));
        op(P(r, "ce"), queda > 0 ? 0 : 1); op(P(r, "toco"), queda > 0 ? 1 : 0);
        set(P(r, "bal"), `translate(0 ${f(-520 * (1 - en))}) rotate(${f(queda > 0 ? 0.5 * Math.sin(t / 420) : 0.7 * Math.sin(t / 700))} 588 62)`);
        set(P(r, "pr"), `rotate(${f(queda > 0 ? ang : 0)} 588 438)`);
        set(P(r, "ce"), `translate(${f(b > 0.3 && queda <= 0 ? 1.6 * Math.sin(t / 45) : 0)} ${f(-520 * (1 - en))})`);
        pop(r, "te", 212, 126, seg(b, 0, 0.35) * (1 - seg(d, 0.35, 0.4))); pop(r, "td", 588, 126, seg(c, 0, 0.35));
        for (let i = 0; i < 4; i++) { const v = seg(b, 0.25 + i * 0.1, 0.6 + i * 0.1), y = lerp(620, 236 + i * 58, out3(v)); set(P(r, `cn${i}`), tr(i % 2 ? 176 : 246, y + 3 * Math.sin(t / 130 + i) + 420 * in2(seg(d, 0.35, 0.9)), (i % 2 ? 12 : -12) + 160 * seg(d, 0.35, 0.9), 0.62)); op(P(r, `cn${i}`), v > 0 && d < 0.9 ? 1 : 0); }
        pop(r, "pe", 178, 512, seg(b, 0.5, 0.9) * (1 - seg(d, 0, 0.15)));
        pop(r, "tg", 662, 246, seg(c, 0.25, 0.7) * (1 - seg(d, 0, 0.15))); pop(r, "pd", 648, 512, seg(c, 0.5, 0.9) * (1 - seg(d, 0, 0.15)));
        const susto = queda > 0 && e < 0.4;
        poseBr(r, "br", 320 + 70 * io(seg(d, 0.5, 1)), 292, 1.05, t, { boca: susto ? "oh" : "sorri", r: queda > 0 ? -118 : 0, l: queda > 0 ? 60 : 0, olha: queda > 0 ? [5, -3] : [0, 0] });
        poseIa(r, "ia", 476 + 34 * io(seg(d, 0.5, 1)), 330, 1.05, t, { triste: susto, r: queda > 0 ? -112 : 0, olha: queda > 0 ? [5, -3] : [0, 0], olho: susto ? 1.2 : 1 });
        pisca3(r, "s", 3, seg(e, 0.2, 0.6), t);
      },
    };

    /* o exemplo real: 24 robôs, 2 carregam quase tudo e 12 não ganham nada */
    const OURO = [10, 13], DORME = [0, 2, 3, 5, 7, 9, 12, 15, 16, 19, 21, 23], EX = (i) => [84 + (i % 8) * 90.3, 252 + Math.floor(i / 8) * 108];
    cenas["plano-exemplo"] = {
      vb: VB, passos: 5, ms: [1100, 1500, 1700, 1700, 1700], sons: ["mostrar", "moedas", "mostrar", "certo", "riscar"],
      svg: `${G("pl", 400, 104, `${rc(-210, -66, 420, 132, 26, "k-dark")}<text data-p="usd" x="0" y="16" text-anchor="middle" class="cn-t" style="fill:#FFD23F" font-size="70">US$ 0</text>${tx(0, 50, 23, "de lucro em 12 semanas", "cn-paper")}`, 0, 0.001)}
        ${rep(24, (i) => G(`r${i}`, ...EX(i), `<g data-p="ac${i}">${robo(["k-teal", "k-blue", "k-pink", "k-purple", "k-orange", "k-green"][(i * 5) % 6])}</g>${DORME.includes(i) ? `<g data-p="do${i}" opacity="0">${robo("k-gray", true)}</g>` : ""}${OURO.includes(i) ? `<g data-p="ou${i}" opacity="0">${robo("k-gold")}<path d="M-20 -46 L-23 -64 L-10 -55 L0 -67 L10 -55 L23 -64 L20 -46Z" class="k-yellow"/></g>` : ""}`, 0, 0.001))}
        ${rep(10, (i) => G(`m${i}`, 0, 0, moeda("$", 13), 0, 1, 'opacity="0"'))}${G("e1", 400, 356, etq("2 robôs = 91% do lucro", "k-green", "cn-paper", 25), 0, 0.001)}${G("e2", 400, 560, etq("12 robôs = zero", "k-red", "cn-paper", 25), 0, 0.001)}`,
      act(r, q, t) {
        const [z, a, b, c, d] = ps(q, 5);
        const grande = 1 - io(seg(a, 0, 0.35)); set(P(r, "pl"), tr(400, lerp(104, 290, grande), 1.2 * Math.sin(t / 500) * grande, Math.max(0.001, back(seg(z, 0, 0.6)) * lerp(1, 1.45, grande)))); op(P(r, "pl"), z > 0 ? 1 : 0); txt(P(r, "usd"), a > 0 ? `US$ ${Math.round(622 * io(seg(a, 0.1, 1)))}` : "US$ ?");
        for (let i = 0; i < 24; i++) {
          const [x, y] = EX(i), v = seg(b, (i / 24) * 0.7, (i / 24) * 0.7 + 0.25), o = OURO.includes(i), s = DORME.includes(i), g = o ? back(seg(c, 0.05, 0.5)) : 0, dz = s ? seg(d, DORME.indexOf(i) * 0.045, DORME.indexOf(i) * 0.045 + 0.2) : 0;
          pop(r, `r${i}`, x, y + 14 * dz - 4 * g + (s && dz > 0 ? 0 : 2.5 * Math.sin(t / 260 + i)), v, dz * (i % 2 ? 10 : -10), 1 + 0.2 * g);
          if (o) { op(P(r, `ou${i}`), seg(c, 0.05, 0.25)); } if (s) { op(P(r, `do${i}`), dz); op(P(r, `ac${i}`), 1 - dz); }
        }
        for (let i = 0; i < 10; i++) { const [x, y] = EX(OURO[i % 2]), k = seg(c, 0.2 + i * 0.05, 0.5 + i * 0.05), w = Math.floor(i / 2); set(P(r, `m${i}`), tr(x + (i % 2 ? 1 : -1) * (46 + (w % 2) * 20), lerp(y - 150, y + 24 - Math.floor(w / 2) * 15, in2(k)), 0, 1)); op(P(r, `m${i}`), k > 0 ? 1 : 0); }
        pop(r, "e1", lerp(400, 226, io(seg(d, 0, 0.3))), 566, seg(c, 0.5, 0.85)); pop(r, "e2", 594, 566, seg(d, 0.55, 0.9));
      },
    };

    /* um navio caro ou vários barquinhos? */
    const barco = (cor) => `<path d="M-40 0 H40 L26 24 H-26Z" class="${cor}"/><path d="M-3 -4 V-50 L-34 -4Z" class="k-paper"/><path d="M4 -4 V-42 L30 -4Z" class="k-light"/>`;
    const onda = (y, cor, k, o = 1) => `<g data-p="${k}"><path d="M-160 ${y} ${rep(14, () => "q20 -18 40 0 t40 0 ")} V640 H-160Z" class="${cor}" style="stroke:none" opacity="${o}"/></g>`;
    const BQ = [[150, 0], [290, 0], [420, 1], [545, 0], [660, 0]];
    cenas["plano-barquinhos"] = {
      vb: VB, passos: 5, ms: [1500, 1700, 2000, 1800, 1500], sons: ["mostrar", "trocar", "certo", "riscar", "mostrar"],
      svg: `${cc(660, 108, 44, "k-yellow")}<g data-p="ilha"><path d="M590 432 q30 -62 84 -62 q62 0 92 62Z" class="k-gold"/>${ln("M690 372 q6 -46 -8 -80", "s-browndark", 11)}<path d="M682 292 q-40 -14 -54 14 q28 -10 54 -14 q36 -26 62 4 q-30 -8 -62 -4 q-2 -32 -34 -30 q24 8 34 30Z" class="k-green"/></g>${onda(430, "k-teal", "w1", 0.75)}
        ${G("boi", 330, 424, `${rc(-6, -152, 12, 120, 4, "k-browndark")}${rc(-206, -218, 412, 82, 18, "k-paper")}${tx(0, -165, 36, "qual vai funcionar?")}<path d="M-46 44 L-24 -44 H24 L46 44Z" class="k-red"/><path d="M-37.500 10 L-31 -16 H31 L37.500 10Z" class="k-paper"/>`)}
        ${G("nav", 300, 420, `<path d="M-190 -20 H190 L150 66 H-150Z" class="k-dark"/>${rc(-110, -82, 200, 62, 8, "k-paper")}${rc(-60, -136, 110, 54, 8, "k-light")}${rc(-30, -190, 34, 54, 5, "k-red")}${[-80, -36, 8, 52].map((x) => cc(x, -50, 12, "k-blue")).join("")}${em(116, -96, etq("caro", "k-red", "cn-paper", 26), 10)}`, 0, 0.001)}
        ${BQ.map(([x, ouro], i) => G(`b${i}`, x, 440, barco(ouro ? "k-orange" : ["k-pink", "k-purple", "", "k-blue", "k-red"][i]) + (ouro ? `<g data-p="ban"><path d="M0 -52 V-84 L30 -74 L0 -64" class="k-yellow"/></g>` : ""), 0, 0.001)).join("")}
        ${onda(470, "k-blue", "w2", 0.9)}${rep(6, (i) => `<circle data-p="bo${i}" r="7" class="k-paper" opacity="0"/>`)}${onda(520, "k-bluedark", "w3")}
        ${G("mapa", 330, 186, `<path d="M-190 -100 L-64 -118 L64 -100 L190 -118 V96 L64 114 L-64 96 L-190 114Z" class="k-paper"/>${ln("M-64 -116 V96 M64 -100 V112", "s-gray", 3)}<path d="M-150 60 Q-110 -30 -50 20 T60 -10 T138 -56" fill="none" class="s-ink" stroke-width="7" stroke-dasharray="3 15" stroke-linecap="round" data-p="rota"/>${ln("M122 -72 L154 -40 M154 -72 L122 -40", "s-red", 10)}${cc(-150, 62, 10, "k-green")}${tx(-14, -58, 27, "o mapa: medir")}`, 0, 0.001)}`,
      act(r, q, t) {
        const [a, b, c, d, e] = ps(q, 5);
        [["w1", 26, 900], ["w2", 32, 700], ["w3", 24, 560]].forEach(([k, am, v], i) => set(P(r, k), tr(((t / 34) * (i + 1) * 0.6) % 80 - 40 + 0 * am, 5 * Math.sin(t / v))));
        const af = in2(seg(b, 0, 0.45)), bal = 2.2 * Math.sin(t / 600), foge = in2(seg(a, 0, 0.45)); set(P(r, "boi"), tr(330 + 620 * foge, 424 + 9 * Math.sin(t / 480), 5 * Math.sin(t / 620))); op(P(r, "boi"), foge < 1 ? 1 : 0);
        set(P(r, "nav"), tr(300 - 420 * (1 - out3(seg(a, 0, 0.7))), 416 + 260 * af, bal + 24 * af)); op(P(r, "nav"), a > 0 && af < 1 ? 1 : 0);
        BQ.forEach(([x, ouro], i) => {
          const v = seg(b, 0.35 + i * 0.09, 0.62 + i * 0.09), y0 = 446 + 7 * Math.sin(t / 420 + i * 1.7), rot = 6 * Math.sin(t / 520 + i * 2.1);
          const su = !ouro && i !== 3 ? seg(d, (i % 3) * 0.12, 0.6 + (i % 3) * 0.12) : 0, vai = ouro ? io(seg(c, 0.1, 1)) : 0;
          set(P(r, `b${i}`), tr(x + (ouro ? 176 * vai : 0) + (i === 3 ? -20 * vai : 0) + (i === 4 ? 40 * 0 : 0), y0 + 170 * in2(su) - (1 - out3(v)) * 200 - 26 * vai, rot + 55 * su, v > 0 ? (ouro ? 1.15 + 0.25 * vai : 1.15) : 0.001)); op(P(r, `b${i}`), v > 0 && su < 1 ? 1 : 0);
        });
        set(P(r, "ban"), `translate(0 -52) scale(${f(Math.max(0.001, seg(c, 0, 0.3)))} 1) translate(0 52)`);
        for (let i = 0; i < 6; i++) { const w = (t / 900 + i / 6) % 1; set(P(r, `bo${i}`), tr([150, 170, 290, 306, 660, 640][i], 520 - 60 * w, 0, 0.6 + 0.6 * w)); op(P(r, `bo${i}`), d > 0.15 ? (1 - w) * 0.8 : 0); }
        some(r, "ilha", 1);
        const m = seg(e, 0, 0.5); set(P(r, "mapa"), `${tr(330, 186, -2)} scale(${f(Math.max(0.001, back(m)))} 1)`); op(P(r, "mapa"), m > 0 ? 1 : 0);
        const ro = P(r, "rota"); if (ro) ro.setAttribute("stroke-dashoffset", f(-(t / 40) % 18));
      },
    };

    /* ================= MEDIR ANTES ================= */

    /* a loja mundial de robôs: 141.714 na prateleira e a IA lendo a lista inteira */
    const PR = (i) => [118 + (i % 8) * 80.5, 244 + Math.floor(i / 8) * 104];
    cenas["medir-loja"] = {
      vb: VB, passos: 4, ms: [1300, 1700, 2000, 2400], sons: ["mostrar", "mostrar", "numero", "certo"],
      svg: `<g data-p="fach">${rc(52, 116, 696, 468, 22, "k-light")}${rc(66, 130, 668, 356, 14, "k-paper")}${[0, 1, 2].map((i) => rc(66, 276 + i * 104, 668, 14, 5, "k-brown")).join("")}
          <path d="M40 124 L78 40 H722 L760 124Z" class="k-orange"/>${rep(8, (i) => `<path d="M${40 + i * 90} 122 a45 26 0 0 0 90 0Z" class="${i % 2 ? "k-paper" : "k-orange"}"/>`)}${tx(400, 98, 46, "loja de robôs")}</g>
        ${rep(24, (i) => G(`r${i}`, ...PR(i), robo(["k-teal", "k-pink", "k-blue", "k-purple", "k-green", "k-red", "k-yellow"][(i * 3 + Math.floor(i / 8)) % 7]), 0, 0.001))}
        <clipPath id="cp-mloja"><rect x="66" y="152" width="668" height="334"/></clipPath><g clip-path="url(#cp-mloja)"><g data-p="feixe" opacity="0"><polygon points="0,0 -92,-760 92,-760" class="k-teal" opacity=".34" style="stroke:none"/></g></g>
        ${G("num", 424, 534, `${rc(-196, -44, 392, 88, 22, "k-dark")}<text data-p="nt" x="0" y="15" text-anchor="middle" class="cn-t" style="fill:#FFD23F" font-size="50">0</text><text x="0" y="36" text-anchor="middle" class="cn-t cn-paper" font-size="16">robôs públicos</text>`, 0, 0.001)}${ia("ia", 100, 530, 0.8)}${marca("ok", true, 30)}`,
      act(r, q, t) {
        const [a, b, c, d] = ps(q, 4), e = out3(seg(a, 0, 0.6));
        set(P(r, "fach"), tr(0, -600 * (1 - e))); op(P(r, "fach"), a > 0 ? 1 : 0);
        const ang = lerp(-6, 82, io(seg(d, 0.2, 0.85)));
        for (let i = 0; i < 24; i++) { const [x, y] = PR(i), v = seg(b, (i / 24) * 0.65, (i / 24) * 0.65 + 0.3), lido = d > 0.2 && ang > (Math.atan2(x - 118, 508 - y) * 180) / Math.PI ? 1 : 0; pop(r, `r${i}`, x, y, v, 0, 0.86 + 0.08 * lido * Math.abs(Math.sin(t / 200 + i))); }
        const n = Math.round(141714 * (c >= 1 ? 1 : out3(c)));
        pop(r, "num", 424, 536, seg(c, 0, 0.25)); txt(P(r, "nt"), n.toLocaleString("pt-BR"));
        const en = out3(seg(d, 0, 0.2)), fim = seg(d, 0.85, 1);
        op(P(r, "feixe"), d > 0.18 && fim < 1 ? 1 : 0); set(P(r, "feixe"), tr(118, 508, ang));
        poseIa(r, "ia", lerp(-80, 118, en), 526, 0.86, t, { olha: [6 * io(seg(d, 0.2, 0.85)), -7], r: -lerp(150, 80, io(seg(d, 0.2, 0.85))) * en }); op(P(r, "ia"), d > 0 ? 1 : 0);
        pop(r, "ok", 672, 534, fim);
      },
    };

    /* se a loja tivesse 100 robôs: 4 ou 5 com gente, 37 sem ninguém */
    const C100 = (i) => [68 + (i % 10) * 49, 66 + Math.floor(i / 10) * 53.5];
    const OURO100 = [23, 47, 64, 81, 36], VAZIO100 = Array.from({ length: 100 }, (_, i) => (i * 37 + 11) % 100).filter((i) => !OURO100.includes(i)).slice(0, 37);
    cenas["medir-cem"] = {
      vb: VB, passos: 3, ms: [1900, 1500, 2000], sons: ["mostrar", "certo", "riscar"],
      svg: `${rep(100, (i) => { const [x, y] = C100(i), ou = OURO100.includes(i), va = VAZIO100.includes(i); return G(`c${i}`, x, y, `${rc(-19, -19, 38, 38, 11, "k-teal", `data-p="q${i}"`)}${va ? `<g data-p="ol${i}">${cc(-7, -2, 4.6, "k-paper", 'style="stroke:none"')}${cc(7, -2, 4.6, "k-paper", 'style="stroke:none"')}</g><g data-p="zz${i}" opacity="0">${ln("M-11 -1 h7 M4 -1 h7", "s-paper", 3.4)}</g>` : `${cc(-7, -2, 4.6, "k-paper", 'style="stroke:none"')}${cc(7, -2, 4.6, "k-paper", 'style="stroke:none"')}`}${ou ? `<g data-p="cr${i}" opacity="0">${estrela(12, "k-red")}</g>` : ""}`, 0, 0.001); })}
        ${G("l1", 660, 150, `${rc(-100, -92, 200, 184, 22, "k-gold")}${tx(0, -14, 56, "4 ou 5")}${tx(0, 26, 22, "com 10 usuários")}${tx(0, 54, 22, "ou mais")}`, 0, 0.001)}
        ${G("l2", 660, 400, `${rc(-100, -100, 200, 200, 22, "k-dark")}${tx(0, -8, 82, "37", "cn-paper")}${tx(0, 34, 23, "sem nenhum", "cn-paper")}${tx(0, 62, 23, "usuário", "cn-paper")}`, 0, 0.001)}`,
      act(r, q, t) {
        const [a, b, c] = ps(q, 3);
        for (let i = 0; i < 100; i++) {
          const [x, y] = C100(i), lin = Math.floor(i / 10), v = seg(a, ((i % 10) + lin) / 26, ((i % 10) + lin) / 26 + 0.24), go = OURO100.indexOf(i), va = VAZIO100.indexOf(i);
          const g = go >= 0 ? seg(b, go * 0.12, go * 0.12 + 0.3) : 0, z = va >= 0 ? seg(c, va / 60, va / 60 + 0.2) : 0, meio = go === 4;
          pop(r, `c${i}`, x, y + 4 * z, v, g > 0 ? 5 * Math.sin(t / 240 + i) : z * (i % 2 ? 8 : -8), 1 + 0.34 * back(g) * (g > 0 ? 1 : 0) * (meio ? 0.7 : 1) - 0.1 * z);
          const e = P(r, `q${i}`), cls = g > 0.3 ? (meio && Math.sin(t / 260) > 0.2 ? "k-teal" : "k-gold") : z > 0.4 ? "k-dark" : "k-teal"; if (e && e.getAttribute("class") !== cls) e.setAttribute("class", cls);
          if (go >= 0) { op(P(r, `cr${i}`), g > 0.5 && !meio ? 1 : 0); set(P(r, `cr${i}`), tr(15, -17, 0, 1)); }
          if (va >= 0) { op(P(r, `ol${i}`), 1 - z); op(P(r, `zz${i}`), z); }
        }
        pop(r, "l1", 660, 158, seg(b, 0.35, 0.75)); pop(r, "l2", 660, 400, seg(c, 0.45, 0.85));
      },
    };

    /* o lago cheio de peixe, com 2.020 pescadores novos na beira */
    const peixe = (cor) => `<path d="M-24 0 Q-4 -18 20 0 Q-4 18 -24 0Z" class="${cor}"/><path d="M-20 0 L-38 -12 V12Z" class="${cor}"/>${cc(8, -3, 3, "k-ink", 'style="stroke:none"')}`;
    const PX = [[210, 440, 1], [330, 500, -1], [440, 430, 1], [560, 490, -1], [620, 430, 1], [270, 545, 1], [500, 548, -1], [390, 470, 1]];
    const MINI = (cor) => `${rc(-13, -26, 26, 22, 7, cor)}${rc(-10, -2, 20, 16, 5, cor)}${cc(-5, -16, 3, "k-paper", 'style="stroke:none"')}${cc(5, -16, 3, "k-paper", 'style="stroke:none"')}`;
    const PES = Array.from({ length: 45 }, (_, i) => { const l = Math.floor(i / 15), c = i % 15; return [62 + c * 48.4 + (l % 2) * 20, 176 + l * 44 + 10 * Math.sin(c * 0.45)]; }), SORTE = [31, 36, 42, 39, 34];
    cenas["medir-lago"] = {
      vb: VB, passos: 4, ms: [1400, 1500, 2100, 1600], sons: ["mostrar", "encher", "mostrar", "riscar"],
      svg: `<path d="M30 300 Q400 250 770 300 V600 H30Z" class="k-green" style="stroke:none"/><g data-p="lago"><ellipse cx="400" cy="478" rx="352" ry="112" class="k-blue"/><ellipse cx="400" cy="470" rx="318" ry="92" class="k-teal" opacity=".45" style="stroke:none"/></g>
        ${PX.map((p, i) => G(`px${i}`, p[0], p[1], peixe(["k-orange", "k-yellow", "k-pink"][i % 3]), 0, 0.001)).join("")}
        ${PES.map(([x, y], i) => G(`p${i}`, x, y, `${MINI(["k-pink", "k-purple", "k-red", "k-steel", "k-orange"][(i * 3) % 5])}${i >= 30 ? `<path d="M8 -4 L26 -44 Q30 20 26 ${f(92 + (i % 4) * 14)}" fill="none" class="s-browndark" stroke-width="2.6"/>` : ""}${SORTE.includes(i) ? `<g data-p="s${i}" opacity="0">${em(0, -48, peixe("k-gold"), -90, 0.72)}</g>` : ""}`, 0, 0.001)).join("")}
        ${G("e1", 400, 78, etq("vagas de emprego: 6.189 usuários", "k-bluedark", "cn-paper", 27), 0, 0.001)}${G("e2", 400, 78, etq("2.020 pescadores novos", "k-red", "cn-paper", 31), 0, 0.001)}${G("e3", 400, 560, etq("só 12 chegaram a 10 usuários", "k-dark", "cn-paper", 28), 0, 0.001)}`,
      act(r, q, t) {
        const [a, b, c, d] = ps(q, 4);
        set(P(r, "lago"), `translate(400 478) scale(${f(0.001 + back(seg(a, 0, 0.6)))}) translate(-400 -478)`);
        PX.forEach(([x, y, s], i) => { const v = seg(b, i * 0.07, 0.4 + i * 0.07), nx = x + 34 * Math.sin(t / 900 + i * 1.3) * s, dir = Math.cos(t / 900 + i * 1.3) * s > 0 ? 1 : -1; set(P(r, `px${i}`), `${tr(nx, y + 5 * Math.sin(t / 400 + i))} scale(${f(dir * Math.max(0.001, back(v)))} ${f(Math.max(0.001, back(v)))})`); });
        PES.forEach(([x, y], i) => { const v = seg(c, (i / 45) * 0.7, (i / 45) * 0.7 + 0.25), k = SORTE.includes(i) ? seg(d, 0.1, 0.4) : 0; pop(r, `p${i}`, x + (i % 2 ? 1 : -1) * 1.5 * Math.sin(t / 160 + i), y - 14 * k * Math.abs(Math.sin(t / 200 + i)), v, 0, 1.12); if (SORTE.includes(i)) op(P(r, `s${i}`), k); });
        pop(r, "e1", 400, 78, seg(a, 0.4, 0.9) * (1 - seg(c, 0.1, 0.25))); pop(r, "e2", 400, 78, seg(c, 0.3, 0.6)); pop(r, "e3", 400, 562, seg(d, 0.2, 0.6));
      },
    };

    /* o tema das vagas contra o das lojas: menos peixe, mas quase sem anzol */
    cenas["medir-chance"] = {
      vb: VB, passos: 5, ms: [1500, 1500, 1600, 1300, 1500], sons: ["mostrar", "mostrar", "numero", "mostrar", "certo"],
      svg: `${[0, 1].map((l) => { const X = l ? 588 : 212, n = l ? 3 : 15; return G(`g${l}`, X, 176, `<ellipse cx="0" cy="34" rx="170" ry="92" class="k-green" style="stroke:none"/><ellipse cx="0" cy="58" rx="${l ? 112 : 146}" ry="${l ? 46 : 58}" class="k-blue"/>${rep(l ? 3 : 7, (i) => G(`f${l}${i}`, 0, 0, peixe(["k-orange", "k-yellow", "k-pink"][i % 3]), 0, 0.6))}${rep(n, (i) => em(l ? -70 + i * 70 : -146 + (i % 8) * 41.5 + (i > 7 ? 18 : 0), l ? -14 : i > 7 ? -52 : -20, `${MINI(["k-pink", "k-purple", "k-red", "k-steel", "k-orange"][(i * 3) % 5])}<path d="M7 -4 L18 -30 Q21 4 18 ${l ? 58 : 50}" fill="none" class="s-browndark" stroke-width="2.4"/>`, 0, 1.05))}${em(0, -112, etq(l ? "lojas virtuais" : "vagas de emprego", l ? "k-greendark" : "k-red", "cn-paper", 24))}`, 0, 0.001); }).join("")}
        ${rc(60, 566, 680, 8, 4, "k-gray", 'style="stroke:none"')}${tx(400, 352, 23, "chance de um robô novo chegar a 10 usuários")}
        ${[0, 1].map((l) => `<rect data-p="ba${l}" x="${l ? 520 : 144}" y="560" width="136" height="0" rx="12" class="${l ? "k-green" : "k-red"}"/><g data-p="va${l}" opacity="0">${tx(0, 0, 42, l ? "4,2%" : "0,6%")}</g>`).join("")}
        ${G("x7", 400, 470, `${estrela(82, "k-yellow", 'transform="scale(1.02)"')}${tx(0, 14, 46, "7×")}`, 0, 0.001)}${G("az", 588, 176, `<path d="M0 -44 V8 a22 22 0 1 0 -26 20" fill="none" class="s-steel" stroke-width="10" stroke-linecap="round"/>${cc(0, -52, 9, "k-steel")}${marca("azx", false, 26)}`, 0, 0.001)}`,
      act(r, q, t) {
        const [a, b, c, d, e] = ps(q, 5);
        pop(r, "g0", 212, 176, seg(a, 0, 0.3)); pop(r, "g1", 588, 176, seg(a, 0.35, 0.75));
        [0, 1].forEach((l) => { for (let i = 0; i < (l ? 3 : 7); i++) { const w = t / 800 + i * 1.7; set(P(r, `f${l}${i}`), `${tr((l ? 62 : 104) * Math.sin(w) * (0.5 + 0.5 * ((i % 3) / 2)), 58 + (i % 3 - 1) * (l ? 14 : 20))} scale(${f((Math.cos(w) > 0 ? 1 : -1) * 0.6)} 0.6)`); } });
        [0, 1].forEach((l) => { const h = (l ? 133 : 19) * out3(seg(b, l * 0.3, 0.6 + l * 0.3)), el = P(r, `ba${l}`); el.setAttribute("height", f(h)); el.setAttribute("y", f(566 - h)); op(P(r, `va${l}`), seg(b, 0.3 + l * 0.3, 0.6 + l * 0.3)); set(P(r, `va${l}`), tr(l ? 588 : 212, 552 - h)); });
        pop(r, "x7", 400, 462, seg(c, 0, 0.5), 8 * Math.sin(t / 380) + wob(seg(c, 0.4, 1), 10));
        const bate = d > 0 && d < 1 ? 1 + 0.06 * Math.sin(d * Math.PI) : 1; if (d > 0) set(P(r, "g0"), tr(212, 176, 0, bate));
        pop(r, "az", 588, 150, seg(e, 0, 0.4), wob(seg(e, 0.3, 0.9), 14)); set(P(r, "azx"), tr(18, 30, 0, Math.max(0.001, back(seg(e, 0.4, 0.8))))); op(P(r, "azx"), e > 0.4 ? 1 : 0);
      },
    };

    /* ================= A ESTRATÉGIA ================= */

    /* o funil: muita gente usa de graça, parte volta, e uma parte menor paga o kit */
    const mini = (cor, cab) => `${rc(-13, -2, 26, 34, 12, cor)}${cc(0, -16, 13, "k-skin")}<path d="M-13 -18 a13 13 0 0 1 26 0 Q0 -24 -13 -18Z" class="${cab}"/>`;
    const FP = Array.from({ length: 16 }, (_, i) => ({ x0: 128 + (i % 8) * 78, y0: 206 + Math.floor(i / 8) * 0, i })), DESCE = [1, 4, 6, 9, 11, 14], PAGA = [4, 11];
    const NF = [[400, 212, 640], [400, 324, 470], [400, 436, 300]];
    cenas["plano-funil"] = {
      vb: VB, passos: 6, ms: [1500, 1300, 1600, 1500, 1500, 1800], sons: ["mostrar", "mostrar", "adicionar", "trocar", "trocar", "moedas"],
      svg: `${[["M52 156 H748 L700 262 H100Z", "k-teal"], ["M104 272 H696 L648 378 H152Z", "k-blue"], ["M156 388 H644 L596 494 H204Z", "k-purple"]].map(([d, c], i) => `<g data-p="n${i}"><path d="${d}" class="${c}"/></g>`).join("")}
        ${["usa de graça", "gosta e volta", "paga o kit"].map((n, i) => G(`l${i}`, 400, 170 + i * 116, tx(0, 10, 24, n, "cn-paper"), 0, 1, 'opacity="0"')).join("")}
        ${G("gr", 400, 88, `${rc(-250, -50, 500, 96, 24, "k-yellow")}${em(-204, 0, IC.cupom, -6, 1.5)}${em(204, 0, `<g transform="scale(.62)">${qr(80)}</g>`, 6)}${tx(0, 4, 36, "grátis")}${tx(0, 32, 21, "é o vendedor")}`, 0, 0.001)}
        ${FP.map(({ i }) => G(`g${i}`, 0, 0, mini(["k-red", "k-orange", "k-yellow", "k-pink", "k-green", "k-paper"][i % 6], ["k-browndark", "k-ink", "k-golddark"][i % 3]), 0, 1, 'opacity="0"')).join("")}
        ${G("ki", 330, 548, `${rc(-46, -36, 92, 74, 10, "k-blue")}${rc(-10, -36, 20, 74, 0, "k-yellow")}${rc(-50, -48, 100, 20, 7, "k-bluedark")}`, 0, 0.001)}${G("mo", 470, 546, moeda("R$", 40), 0, 0.001)}${brilhos("s", [[262, 520], [400, 520], [538, 526]], 1.3)}`,
      act(r, q, t) {
        const [z, a, b, c, d, e] = ps(q, 6);
        pop(r, "gr", 400, 88, seg(a, 0, 0.6), wob(seg(a, 0.5, 1), 3)); [0, 1, 2].forEach((i) => { const v = out3(seg(z, i * 0.22, 0.5 + i * 0.22)); set(P(r, `n${i}`), `translate(400 ${200 + i * 116}) scale(${f(Math.max(0.001, v))} 1) translate(-400 ${-(200 + i * 116)})`); op(P(r, `l${i}`), seg([b, c, d][i], 0, 0.3)); });
        FP.forEach(({ i }) => {
          const x0 = 128 + (i % 8) * 74 + (i > 7 ? 30 : 0), v = seg(b, i * 0.035, 0.42 + i * 0.035), k = DESCE.indexOf(i), g = PAGA.indexOf(i);
          let x = lerp(x0 + (x0 < 400 ? -420 : 420), x0, out3(v)), y = 228 + (i > 7 ? 6 : 0) - 10 * Math.abs(Math.sin(v * 8)) * (v < 1 ? 1 : 0);
          if (k >= 0) { const w = io(seg(c, 0.1 + k * 0.06, 0.6 + k * 0.06)); x = lerp(x, 210 + k * 76, w); y = lerp(y, 346, w) - 34 * Math.sin(w * Math.PI); }
          if (g >= 0) { const w = io(seg(d, 0.1 + g * 0.15, 0.65 + g * 0.15)); x = lerp(x, 340 + g * 120, w); y = lerp(y, 462, w) - 34 * Math.sin(w * Math.PI); }
          set(P(r, `g${i}`), tr(x, y + 1.5 * Math.sin(t / 200 + i), 0, 0.94 + (g >= 0 && e > 0 ? 0.1 * Math.abs(Math.sin(t / 220)) : 0))); op(P(r, `g${i}`), v > 0 ? 1 : 0);
        });
        pop(r, "ki", 330, 550, seg(e, 0, 0.4)); pop(r, "mo", 470, 548, seg(e, 0.25, 0.65), 0, 1); pisca3(r, "s", 3, seg(e, 0.6, 0.9), t);
      },
    };

    /* vitrine aberta, estoque trancado */
    cenas["plano-vitrine"] = {
      vb: VB, passos: 4, ms: [1700, 1600, 1500, 2100], sons: ["mostrar", "riscar", "certo", "rachar"],
      svg: `${rc(30, 548, 740, 10, 4, "k-gray", 'style="stroke:none"')}
        ${G("vt", 218, 300, `${rc(-178, -170, 356, 418, 14, "k-brown")}${rc(-160, -96, 320, 236, 10, "k-light", 'style="fill:#E3F1FF"')}<path d="M-190 -164 L-164 -224 H164 L190 -164Z" class="k-teal"/>${rep(7, (i) => `<path d="M${-190 + i * 54.3} -166 a27 20 0 0 0 54.3 0Z" class="${i % 2 ? "k-paper" : "k-teal"}"/>`)}${tx(0, -180, 29, "ferramentas grátis", "cn-paper")}
          ${[["cupom", em(0, 0, IC.cupom, 0, 1.7)], ["Pix", `<g transform="scale(.74)">${qr(88)}</g>`], ["cardápio", em(0, 0, IC.prato, 0, 1.5)]].map(([n, ic], i) => em(-104 + i * 104, 0, `${rc(-44, 58, 88, 14, 5, "k-golddark")}${ic}${tx(0, 108, 19, n)}`)).join("")}${ln("M-142 -40 L-104 -82 M-140 -4 L-66 -86", "s-paper", 8, 'opacity=".75"')}${rc(-160, 158, 320, 74, 8, "k-browndark")}${em(-106, 195, IC.codigo, 0, 1.15)}${te(-66, 205, 26, "código aberto", "cn-paper")}`)}
        ${G("co", 592, 300, `${rc(-158, -224, 316, 472, 16, "k-steel")}${rc(-134, -200, 268, 424, 10, "k-ink")}${G("kit", 0, 60, `${rc(-66, -50, 132, 104, 12, "k-blue")}${rc(-14, -50, 28, 104, 0, "k-yellow")}${rc(-72, -66, 144, 28, 9, "k-bluedark")}`)}<g data-p="po">${rc(-134, -200, 268, 424, 10, "k-gray")}${rc(-112, -178, 224, 380, 8, "k-light")}${tx(0, -122, 32, "estoque")}${tx(0, -88, 21, "versão paga")}</g><g data-p="cd" opacity="0"><path d="M-26 -8 V-36 a26 26 0 0 1 52 0 V-8" fill="none" class="s-dark" stroke-width="13"/>${rc(-46, -12, 92, 76, 14, "k-gold")}${cc(0, 20, 10, "k-ink")}${rc(-4, 22, 8, 22, 3, "k-ink")}</g>`)}
        ${G("e0", 218, 582, etq("vitrine aberta", "k-greendark", "cn-paper", 24), 0, 0.001)}${G("e1", 592, 582, etq("estoque trancado", "k-red", "cn-paper", 24), 0, 0.001)}
        ${gente("la", 400, 452, 0.92, { cor: "k-ink", cabelo: "reto", corCabelo: "k-ink", peito: `${rc(-42, 8, 84, 14, 0, "k-gray")}${rc(-42, 38, 84, 14, 0, "k-gray")}` })}`,
      act(r, q, t) {
        const [a, b, c, d] = ps(q, 4), en = out3(seg(a, 0, 0.5)), fe = io(seg(b, 0.15, 0.55)), puxa = d > 0.35 && d < 0.8 ? Math.sin((d - 0.35) * 60) : 0;
        set(P(r, "vt"), tr(218 - 420 * (1 - en), 300)); set(P(r, "co"), tr(592 + 420 * (1 - out3(seg(b, 0, 0.3))) + 2.5 * puxa, 300)); op(P(r, "co"), b > 0 ? 1 : 0);
        set(P(r, "po"), `translate(134 0) scale(${f(Math.max(0.03, fe))} 1) translate(-134 0)`); set(P(r, "cd"), tr(0, 20 + 3 * puxa, 5 * puxa, Math.max(0.001, back(seg(b, 0.6, 0.9)) * 1.12))); op(P(r, "cd"), b > 0.6 ? 1 : 0);
        pop(r, "e0", 218, 572, seg(c, 0, 0.4)); pop(r, "e1", 592, 572, seg(c, 0.45, 0.85));
        const v = out3(seg(d, 0.02, 0.35)), sai = in2(seg(d, 0.84, 1)); poseBr(r, "la", lerp(330, 428, v) - 20 * sai, 460 + 220 * (1 - v), 0.92, t, { olha: [5, -2], r: -88, l: 0, a: -3 * puxa, boca: d > 0.8 ? "triste" : d > 0.35 ? "reta" : "sorri" }); op(P(r, "la"), d > 0.02 ? 1 : 0);
      },
    };

    /* os vasos: a planta que não pega é cortada; a que dá fruto ganha uma irmã */
    const vaso = (cor) => `<path d="M-52 0 H52 L40 76 H-40Z" class="${cor}"/>${rc(-60, -14, 120, 24, 8, cor)}`;
    const planta = (h, viva = true) => { const c = viva ? "s-greendark" : "s-golddark", k = viva ? "k-green" : "k-gold"; return `${ln(`M0 0 Q${viva ? -8 : 14} ${-h * 0.5} ${viva ? 0 : 26} ${-h}`, c, 9)}${[0.32, 0.55, 0.78].map((p, i) => em((viva ? -5 : 16 * p) + 0, -h * p, `<path d="M0 0 q${i % 2 ? 34 : -34} -30 ${i % 2 ? 54 : -54} -4 q${i % 2 ? -22 : 22} 24 ${i % 2 ? -54 : 54} 4Z" class="${k}"/>`, viva ? 0 : i % 2 ? 38 : -34)).join("")}${viva ? em(0, -h, `<path d="M0 6 q-28 -12 -16 -36 q10 6 16 16 q6 -10 16 -16 q12 24 -16 36Z" class="k-green"/>`) : ""}`; };
    cenas["plano-canteiro"] = {
      vb: VB, passos: 5, ms: [1500, 1500, 1700, 1500, 1500], sons: ["mostrar", "riscar", "moedas", "adicionar", "certo"],
      svg: `${rc(40, 496, 720, 26, 10, "k-brown")}${rc(92, 522, 22, 60, 5, "k-browndark")}${rc(686, 522, 22, 60, 5, "k-browndark")}
        ${G("p0", 170, 420, `<g data-p="f0">${planta(120, false)}</g><g data-p="b0" opacity="0">${ln("M0 0 Q-4 -20 0 -40", "s-greendark", 8)}<path d="M0 -38 q-34 -8 -34 -34 q30 0 34 34 q4 -34 34 -34 q0 26 -34 34Z" class="k-green"/></g>${vaso("k-steel")}`)}
        ${G("ca", 170, 160, `${calendario("60 dias", `${tx(0, 20, 25, "nenhum")}${tx(0, 50, 25, "cliente")}`, "k-red", 156, 150)}`, 0, 0.001)}
        <g data-p="te" opacity="0"><g data-p="t0">${ln("M0 0 L-92 -26", "s-steel", 13)}<circle cx="38" cy="16" r="20" fill="none" class="s-red" stroke-width="11"/></g><g data-p="t1">${ln("M0 0 L-92 26", "s-steel", 13)}<circle cx="38" cy="-16" r="20" fill="none" class="s-red" stroke-width="11"/></g>${cc(0, 0, 8, "k-dark")}</g>
        ${G("p1", 420, 420, `<g data-p="f1">${planta(210)}${[[-46, -84], [48, -128], [-44, -176], [34, -60], [0, -226]].map(([x, y], i) => G(`m${i}`, x, y, moeda("US$", 25), 0, 0.001)).join("")}</g>${vaso("k-orange")}`)}${G("l1", 420, 92, etq("mais de US$ 10 por mês", "k-greendark", "cn-paper", 24), 0, 0.001)}
        ${G("p2", 640, 420, `<g data-p="f2">${planta(130)}</g>${vaso("k-gold")}`, 0, 0.001)}${G("l2", 640, 222, etq("um irmão", "k-green", "cn-paper", 25), 0, 0.001)}${G("l0", 170, 258, etq("outra no lugar", "k-green", "cn-paper", 22), 0, 0.001)}
        ${G("re", 0, 0, `<path d="M-40 -26 H34 L28 40 H-34Z" class="k-teal"/><path d="M34 -10 L84 -34 L90 -24 L32 16Z" class="k-teal"/><path d="M-38 -16 q-34 6 -26 34 q8 18 34 12" fill="none" class="s-teal" stroke-width="10"/>${rep(3, (i) => cc(94 + i * 3, -8 + i * 18, 5, "k-blue", `data-p="go${i}" style="stroke:none"`))}`, 0, 1, 'opacity="0"')}`,
      act(r, q, t) {
        const [a, b, c, d, e] = ps(q, 5), corte = seg(b, 0.45, 0.6), cai = in2(seg(b, 0.55, 1));
        pop(r, "ca", 170, 156, seg(a, 0.15, 0.6) * (1 - seg(b, 0.75, 1)));
        set(P(r, "f0"), tr(110 * cai * 0.6 - 90 * cai, 190 * cai * cai - 6 * Math.sin(cai * Math.PI), -100 * cai + 2 * Math.sin(t / 500), 1)); op(P(r, "f0"), cai >= 1 ? 0 : 1);
        const tx0 = lerp(420, 246, out3(seg(b, 0, 0.35))) + 220 * in2(seg(b, 0.72, 1)), ab = 22 * (1 - corte) + (b < 0.45 ? 8 * Math.sin(t / 80) : 0); set(P(r, "te"), tr(tx0, 392, 4)); set(P(r, "t0"), `rotate(${f(ab)})`); set(P(r, "t1"), `rotate(${f(-ab)})`); op(P(r, "te"), b > 0 && b < 1 ? 1 : 0);
        const cr = back(seg(c, 0, 0.5)); set(P(r, "f1"), `rotate(${f(1.6 * Math.sin(t / 600))}) scale(${f(0.5 + 0.5 * cr)})`); for (let i = 0; i < 5; i++) { const [x, y] = [[-46, -84], [48, -128], [-44, -176], [34, -60], [0, -226]][i]; pop(r, `m${i}`, x, y, seg(c, 0.35 + i * 0.1, 0.6 + i * 0.1)); } pop(r, "l1", 420, 92, seg(c, 0.5, 0.85));
        pop(r, "p2", 640, 420, seg(d, 0.05, 0.45)); set(P(r, "f2"), `rotate(${f(2 * Math.sin(t / 520))}) scale(${f(Math.max(0.001, back(seg(d, 0.35, 0.8))))})`); pop(r, "l2", 640, 234, seg(d, 0.5, 0.9));
        const br0 = back(seg(e, 0.05, 0.5)); set(P(r, "b0"), `rotate(${f(3 * Math.sin(t / 420))}) scale(${f(Math.max(0.001, br0 * 1.35))})`); op(P(r, "b0"), e > 0.05 ? 1 : 0); pop(r, "l0", 170, 270, seg(e, 0.35, 0.75));
        const rg = c > 0 && c < 0.45; set(P(r, "re"), tr(262, 316 + 5 * Math.sin(t / 200), 22 * seg(c, 0, 0.12), 1.1)); op(P(r, "re"), rg ? Math.sin(seg(c, 0, 0.45) * Math.PI) * 1.6 : 0); for (let i = 0; i < 3; i++) { const el = P(r, `go${i}`); if (el) el.setAttribute("cy", f(-20 + ((t / 5 + i * 22) % 66))); }
      },
    };

    /* tudo se empurra: medição, robô, base, página inicial e kit */
    const GR = [[142, 214, "k-blue", "medição", IC.grafico, 1.9], [280, 344, "k-orange", "robô", "", 1], [418, 214, "k-teal", "base", IC.ferramenta, 1.9], [556, 344, "k-purple", "página", "", 1], [670, 196, "k-green", "kit", "", 1]];
    cenas["plano-engrenagens"] = {
      vb: VB, passos: 5, ms: [1300, 1400, 1400, 1400, 2000], sons: ["mostrar", "mostrar", "mostrar", "mostrar", "certo"],
      svg: `${GR.map(([x, y], i) => `<circle data-p="va${i}" cx="${x}" cy="${y}" r="92" fill="#fff" fill-opacity=".5" class="s-gray" stroke-width="6" stroke-dasharray="16 15"/>`).join("")}
        ${GR.map(([x, y, c], i) => G(`g${i}`, x, y, engrenagem(i === 4 ? 100 : 104, 12, c) + cc(0, 0, 64, "k-paper"), 0, 0.001)).join("")}
        ${GR.map(([x, y, , n, ic, s], i) => G(`i${i}`, x, y, `${i === 1 ? em(0, 8, robo("k-orange"), 0, 1.05) : i === 3 ? em(0, 0, janela(88, 68, `${rc(-34, -8, 30, 30, 5, "k-orange")}${rc(4, -8, 30, 30, 5, "k-green")}`, "k-purple")) : i === 4 ? em(0, 4, `${rc(-34, -26, 68, 56, 8, "k-blue")}${rc(-8, -26, 16, 56, 0, "k-yellow")}${rc(-38, -36, 76, 16, 6, "k-bluedark")}`) : em(0, 0, ic, 0, s)}`, 0, 0.001)).join("")}
        ${GR.map(([x, y, , n], i) => G(`t${i}`, x, i % 2 ? y + 140 : y - 138, etq(n, "k-dark", "cn-paper", 26), 0, 0.001)).join("")}${G("fi", 400, 560, etq("nada trabalha sozinho", "k-greendark", "cn-paper", 29), 0, 0.001)}`,
      act(r, q, t) {
        const p = ps(q, 5); let n = 0; for (let i = 0; i < 5; i++) if (p[i] > 0) n = i;
        GR.forEach(([x, y], i) => { const v = seg(p[i], 0, 0.4), dir = i % 2 ? -1 : 1; op(P(r, `va${i}`), 1 - seg(v, 0.2, 0.7)); const giro = dir * (t / 34) + (i % 2 ? 15 : 0); set(P(r, `g${i}`), tr(x, y, giro, Math.max(0.001, back(v)))); op(P(r, `g${i}`), v > 0 ? 1 : 0); pop(r, `i${i}`, x, y, seg(p[i], 0.15, 0.55), 3 * Math.sin(t / 300 + i)); pop(r, `t${i}`, x, i % 2 ? y + 136 : y - 138, seg(p[i], 0.3, 0.7)); });
        pop(r, "fi", 400, 562, seg(p[4], 0.55, 0.85));
      },
    };

    /* o dinheiro devagar: a venda de janeiro só cai no fim de fevereiro */
    const DIAS = Array.from({ length: 28 }, (_, i) => [-126 + (i % 7) * 42, -52 + Math.floor(i / 7) * 44]);
    cenas["plano-calendario"] = {
      vb: VB, passos: 5, ms: [1500, 1700, 1400, 1500, 2600], sons: ["mostrar", "mostrar", "mostrar", "moedas", "certo"],
      svg: `${G("fe", 562, 222, `${rc(-176, -168, 352, 330, 20, "k-paper")}<path d="M-176 -102 V-148 a20 20 0 0 1 20 -20 H156 a20 20 0 0 1 20 20 V-102Z" class="k-green"/><text data-p="mf" x="0" y="-122" text-anchor="middle" class="cn-t cn-paper" font-size="31">mês seguinte</text>${rc(-100, -182, 14, 32, 7, "k-dark")}${rc(86, -182, 14, 32, 7, "k-dark")}
          ${DIAS.map(([x, y], i) => `${i >= 20 && i <= 24 ? `<g data-p="d${i}">${cc(x, y - 7, 20, "k-gold")}</g>` : ""}${tx(x, y, 21, i + 1)}`).join("")}${tx(0, 134, 22, "paga entre os dias 21 e 25")}`, 0, 0.001)}
        ${G("mi", 562, 428, etq("só a partir de US$ 20", "k-dark", "cn-paper", 24), 0, 0.001)}
        ${G("ja", 188, 222, `${rc(-130, -138, 260, 276, 20, "k-paper")}<path d="M-130 -76 V-118 a20 20 0 0 1 20 -20 H110 a20 20 0 0 1 20 20 V-76Z" class="k-blue"/>${tx(0, -96, 29, "janeiro", "cn-paper")}${rc(-76, -152, 14, 32, 7, "k-dark")}${rc(62, -152, 14, 32, 7, "k-dark")}${tx(0, 102, 27, "uma venda")}<g data-p="mj">${em(0, 6, moeda("US$", 50))}</g>`, 0, 0.001)}
        ${ln("M70 548 H730", "s-gray", 9, 'stroke-dasharray="4 20"')}
        ${G("ca", 0, 0, `<path d="M-74 26 Q-60 30 -40 26 H66 q22 0 22 -26 V-14 a13 13 0 0 1 26 0 V8 q0 34 -40 34 H-60 Q-86 42 -74 26Z" class="k-gold"/>${ln("M96 -26 L90 -48 M108 -26 L114 -48", "s-golddark", 5)}${cc(89, -52, 6, "k-ink")}${cc(115, -52, 6, "k-ink")}${cc(4, -14, 48, "k-brown")}<path d="M4 -14 m0 0 a10 10 0 0 1 20 0 a22 22 0 0 1 -44 0 a32 32 0 0 1 58 -14" fill="none" class="s-browndark" stroke-width="7" stroke-linecap="round"/><g data-p="mc">${em(4, -86, moeda("US$", 32))}</g>`, 0, 1, 'opacity="0"')}
        ${G("ba", 706, 510, em(0, 0, IC.banco, 0, 2.2), 0, 0.001)}${G("ok", 562, 428, etq("caiu na conta", "k-greendark", "cn-paper", 26), 0, 0.001)}`,
      act(r, q, t) {
        const [z, a, b, c, d] = ps(q, 5);
        pop(r, "fe", 562, 222, seg(a, 0, 0.4)); for (let i = 20; i < 25; i++) { const el = P(r, `d${i}`), [x, y] = DIAS[i], v = seg(a, 0.45 + (i - 20) * 0.09, 0.62 + (i - 20) * 0.09); set(el, `translate(${x} ${y - 7}) scale(${f(Math.max(0.001, back(v) * (1 + (d > 0.85 ? 0.12 * Math.sin(t / 110 + i) : 0))))}) translate(${-x} ${-(y - 7)})`); }
        txt(P(r, "mf"), c > 0 ? "fevereiro" : "mês seguinte"); pop(r, "mi", 562, 414, seg(b, 0, 0.45) * (1 - seg(d, 0.8, 0.86)));
        pop(r, "ja", 188, 222, seg(c, 0, 0.4)); const pul = d > 0 ? 0 : 1; set(P(r, "mj"), tr(0, -8 * Math.abs(Math.sin(t / 260)) * pul)); op(P(r, "mj"), d > 0.08 ? 0.25 : 1);
        const v = seg(d, 0.05, 0.86), x = lerp(lerp(-120, 140, out3(seg(z, 0, 0.9))), 560, v) + 5 * Math.sin(t / 110), es = 1 + 0.05 * Math.sin(t / 110); set(P(r, "ca"), tr(x, 506, 0, es, 2 - es)); op(P(r, "ca"), z > 0 ? 1 : 0); op(P(r, "mc"), d > 0.04 && d < 0.88 ? 1 : 0);
        pop(r, "ba", 706, 508, seg(z, 0.3, 0.8), 0, 1 + 0.1 * Math.sin(seg(d, 0.86, 1) * Math.PI)); pop(r, "ok", 562, 414, seg(d, 0.86, 1));
      },
    };

    /* ================= O QUE PODE DAR ERRADO ================= */

    /* o holofote na plateia escura: de 100 novatos, só uns 4 aparecem */
    const LUZ = [[2, 4], [4, 1], [5, 8], [7, 5]];
    const PL = Array.from({ length: 100 }, (_, i) => { const l = Math.floor(i / 10), c = i % 10, e = 0.56 + l * 0.05; return { l, c, e, x: 400 + (c - 4.5) * (50 + l * 2.6) + (l % 2 ? 12 : -12), y: 214 + l * 35 }; });
    cenas["risco-multidao"] = {
      vb: VB, passos: 3, ms: [1900, 3600, 2000], sons: ["encher", "trocar", "riscar"],
      svg: `${rc(30, 20, 740, 580, 0, "k-ink", 'style="stroke:none"')}<path d="M30 150 H770 V600 H30Z" class="k-dark" style="stroke:none"/>
        <polygon data-p="fx" points="0,0" class="k-yellow" opacity="0" style="stroke:none"/>
        ${PL.map((p, i) => { const s = LUZ.findIndex(([l, c]) => l === p.l && c === p.c); return G(`c${i}`, p.x, p.y, `${rc(-20, -22, 40, 34, 11, "k-steel", `data-p="k${i}"`)}${cc(-8, -7, 4.4, "k-ink", 'style="stroke:none"')}${cc(8, -7, 4.4, "k-ink", 'style="stroke:none"')}${s >= 0 ? `<g data-p="b${s}" opacity="0">${cc(-8, -7, 6, "k-paper", 'style="stroke:none"')}${cc(8, -7, 6, "k-paper", 'style="stroke:none"')}${cc(-7, -6, 3, "k-ink", 'style="stroke:none"')}${cc(9, -6, 3, "k-ink", 'style="stroke:none"')}</g>` : ""}`, 0, 0.001); }).join("")}
        ${G("la", 400, 62, `${rc(-40, -30, 80, 50, 14, "k-steel")}<path d="M-34 18 H34 L48 44 H-48Z" class="k-gray"/>${rc(-7, -52, 14, 26, 4, "k-gray")}`)}
        ${G("n", 400, 548, `${rc(-262, -46, 524, 92, 22, "k-red")}${tx(-172, 23, 66, "96", "cn-paper")}${te(-100, -4, 25, "de cada 100 novatos não", "cn-paper")}${te(-100, 26, 25, "chegaram a 10 usuários", "cn-paper")}`, 0, 0.001)}`,
      act(r, q, t) {
        const [a, b, c] = ps(q, 3), alvo = LUZ.map(([l, k]) => PL[l * 10 + k]);
        PL.forEach((p, i) => { const v = seg(a, (p.l / 10) * 0.6 + (p.c % 3) * 0.05, (p.l / 10) * 0.6 + 0.3 + (p.c % 3) * 0.05); pop(r, `c${i}`, p.x, p.y + 1.6 * Math.sin(t / 260 + i), v, 0, p.e * 1.45); });
        const z = seg(b, 0.02, 0.98) * 4, k = Math.min(3, Math.floor(z)), m = io(Math.min(1, (z - k) * 1.8)), an = k ? alvo[k - 1] : { x: 120, y: 420 }, x = c > 0 ? 400 : lerp(an.x, alvo[k].x, m), y = c > 0 ? 400 : lerp(an.y, alvo[k].y, m);
        const fx = P(r, "fx"), dx = x - 400, dy = y - 92, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, w = 44; fx.setAttribute("points", `${f(400 - 14 * nx)},${f(92 - 14 * ny)} ${f(400 + 14 * nx)},${f(92 + 14 * ny)} ${f(x + w * nx + dx * 0.08)},${f(y + w * ny + dy * 0.08)} ${f(x - w * nx + dx * 0.08)},${f(y - w * ny + dy * 0.08)}`); op(fx, b > 0 && c < 0.1 ? 0.42 : 0);
        set(P(r, "la"), tr(400, 62, b > 0 && c <= 0 ? (-Math.atan2(dx, dy) * 180) / Math.PI : 0));
        LUZ.forEach(([l, cc0], s) => { const on = b > 0 && z > s + 0.45 ? 1 : 0, i = l * 10 + cc0, el = P(r, `k${i}`), cl = on ? "k-yellow" : "k-steel"; if (el && el.getAttribute("class") !== cl) el.setAttribute("class", cl); op(P(r, `b${s}`), on); if (on) pop(r, `c${i}`, PL[i].x, PL[i].y - 6 * Math.abs(Math.sin(t / 230 + s)), 1, 0, PL[i].e * 1.75); });
        pop(r, "n", 400, 552, seg(c, 0, 0.4));
      },
    };

    /* ovos em cestas diferentes: uma cai, o café da manhã continua */
    const ovo = (cor = "k-paper") => `<path d="M0 -24 C14 -24 20 -4 20 6 A20 19 0 0 1 -20 6 C-20 -4 -14 -24 0 -24Z" class="${cor}"/>`;
    const cesta = (cor) => `${em(-34, -4, ovo(), -12, 1)}${em(34, -4, ovo("k-light"), 12, 1)}${em(0, -12, ovo(), 0, 1.06)}<path d="M-78 4 H78 L58 74 H-58Z" class="${cor}"/>${ln("M-62 26 H62 M-56 50 H56", "s-browndark", 5, 'opacity=".55"')}${rc(-86, -6, 172, 20, 10, cor)}`;
    const CX = [150, 400, 650];
    cenas["risco-cestas"] = {
      vb: VB, passos: 4, ms: [1700, 1700, 1700, 2000], sons: ["riscar", "adicionar", "rachar", "certo"],
      svg: `${G("lo", 400, 300, `${em(0, 0, loja("k-orange"), 0, 3.2)}${G("pl", 0, 30, `<g transform="rotate(-5)">${rc(-150, -44, 300, 88, 14, "k-red")}${tx(0, -4, 30, "regra nova", "cn-paper")}${tx(0, 28, 22, "a partir de hoje", "cn-paper")}</g>`, 0, 0.001)}`, 0, 0.001)}
        ${G("va", 400, 132, `${rc(-350, -10, 700, 20, 8, "k-brown")}${rc(-300, -80, 16, 72, 4, "k-browndark")}${rc(284, -80, 16, 72, 4, "k-browndark")}`, 0, 1, 'opacity="0"')}
        ${CX.map((x, i) => G(`c${i}`, x, 290, `${ln("M-60 -10 L0 -148 L60 -10", "s-browndark", 7)}${cesta(["k-gold", "k-orange", "k-brown"][i])}${em(0, 112, etq(["loja em US$", "site próprio", "kit em R$"][i], ["k-greendark", "k-purple", "k-bluedark"][i], "cn-paper", 23))}`, 0, 1, 'opacity="0"')).join("")}
        ${G("qu", 150, 548, `${rep(3, (i) => em(-44 + i * 44, 0, `<path d="M-26 6 q-6 -14 10 -14 q6 -10 20 -4 q18 -2 18 10 q4 12 -14 12 h-20 q-14 0 -14 -4Z" class="k-paper"/>${cc(2, 2, 8, "k-gold")}`))}${rep(4, (i) => `<path d="M${-60 + i * 40} -18 l10 -9 l8 11Z" class="k-light"/>`)}`, 0, 0.001)}
        ${G("me", 520, 518, `${rc(-210, 28, 420, 20, 8, "k-brown")}${cc(-70, 14, 46, "k-paper")}<path d="M-104 14 q-4 -20 16 -22 q12 -16 30 -6 q24 0 22 20 q0 18 -24 18 h-24 q-18 0 -20 -10Z" class="k-light"/>${cc(-72, 8, 13, "k-gold")}${rc(38, -26, 70, 54, 12, "k-red")}${ln("M108 -14 h10 q14 0 14 14 q0 14 -24 14", "s-red", 8)}${[0, 1, 2].map((i) => ln(`M${54 + i * 20} -40 q-8 -10 0 -20 t0 -18`, "s-gray", 6, `data-p="v${i}"`)).join("")}`, 0, 0.001)}`,
      act(r, q, t) {
        const [a, b, c, d] = ps(q, 4), sai = in2(seg(b, 0, 0.3));
        pop(r, "lo", 400, 330, seg(a, 0, 0.45)); if (sai > 0) { set(P(r, "lo"), tr(400, 330, 0, Math.max(0.001, 1 - sai))); op(P(r, "lo"), sai < 1 ? 1 : 0); } pop(r, "pl", 0, 34, seg(a, 0.5, 0.8), wob(seg(a, 0.7, 1), 6));
        op(P(r, "va"), seg(b, 0.15, 0.35));
        CX.forEach((x, i) => { const v = out3(seg(b, 0.22 + i * 0.16, 0.6 + i * 0.16)), q0 = i === 0 ? in2(seg(c, 0.2, 0.6)) : 0, bal = 2.4 * Math.sin(t / 520 + i * 1.4); set(P(r, `c${i}`), `translate(${x} ${f(lerp(-160, 142, v) + 420 * q0)}) rotate(${f(bal + (i === 0 ? 34 * q0 + 5 * Math.sin(t / 30) * (c > 0 && c < 0.2 ? 1 : 0) : 0))}) translate(0 148)`); op(P(r, `c${i}`), v > 0 && q0 < 0.92 ? 1 : 0); });
        const [sx, sy] = squash(seg(c, 0.55, 1)); set(P(r, "qu"), tr(150, 552, 0, sx * 1.3, sy * 1.3)); op(P(r, "qu"), c > 0.55 ? 1 : 0);
        pop(r, "me", 524, 520, seg(d, 0, 0.45)); for (let i = 0; i < 3; i++) op(P(r, `v${i}`), seg(d, 0.4, 0.7) * (0.55 + 0.45 * Math.sin(t / 240 + i * 2)));
      },
    };

    /* a corda bamba e as duas redes: o teste automático e o olho dele */
    const rede = (w, cor) => `${ln(`M${-w} 0 Q0 74 ${w} 0`, cor, 8)}${ln(rep(9, (i) => { const x = -w + ((i + 0.5) * 2 * w) / 9; return `M${f(x)} ${f(37 * (1 - (x / w) ** 2))} l${f(w / 9)} 22 M${f(x + w / 9)} ${f(37 * (1 - ((x + w / 9) / w) ** 2))} l${f(-w / 9)} 22 `; }), cor, 3.5)}${ln(`M${-w * 0.9} 22 Q0 96 ${w * 0.9} 22`, cor, 4)}`;
    cenas["risco-rede"] = {
      vb: VB, passos: 3, ms: [2100, 2000, 2200], sons: ["trocar", "adicionar", "certo"],
      svg: `${rc(62, 180, 20, 400, 6, "k-brown")}${rc(718, 180, 20, 400, 6, "k-brown")}${rc(36, 166, 90, 18, 7, "k-browndark")}${rc(674, 166, 90, 18, 7, "k-browndark")}<path data-p="co" d="M82 186 Q400 202 718 186" fill="none" class="s-steel" stroke-width="7"/>
        ${G("r1", 400, 330, `${rede(300, "s-green")}`, 0, 1, 'opacity="0"')}${G("e1", 400, 456, etq("rede 1: teste automático", "k-greendark", "cn-paper", 25), 0, 0.001)}
        ${G("vara", 0, 0, `${ln("M-118 6 Q0 -8 118 6", "s-browndark", 8)}${cc(-118, 6, 10, "k-red")}${cc(118, 6, 10, "k-red")}`)}${ia("ia", 160, 80, 0.8)}
        ${G("e2", 400, 566, etq("rede 2: o olho dele", "k-bluedark", "cn-paper", 25), 0, 0.001)}${gente("br2", 156, 518, 0.72, { cor: "k-yellow", peito: rc(-42, 34, 84, 16, 0, "k-green") })}
        ${G("lu", 0, 0, `${ln("M26 26 L58 58", "s-dark", 14)}<circle r="34" class="k-light" opacity=".55"/><circle r="34" fill="none" class="s-dark" stroke-width="10"/>`, 0, 0.001)}${G("bt", 632, 498, `${rc(-86, -34, 172, 68, 34, "k-green")}${tx(0, 11, 30, "publicar", "cn-paper")}`, 0, 0.001)}${G("ex", 0, 0, tx(0, 0, 70, "!", "", 'style="fill:#FF5A5F"'), 0, 0.001)}`,
      act(r, q, t) {
        const [a, b, c] = ps(q, 3), anda = io(seg(a, 0, 0.6)), x0 = lerp(130, 400, anda), tre = seg(a, 0.55, 1), cai = seg(b, 0.18, 0.5);
        const base = 129 + 8 * (1 - ((x0 - 400) / 318) ** 2); let x = x0, y = base, ro = 4 * Math.sin(t / 170) + 20 * tre * Math.sin(t / 95) * (b > 0.18 ? 0 : 1);
        if (cai > 0) { const u = cai < 1 ? in2(cai) : 1; y = lerp(base, 356, u); ro = lerp(20, 0, cai); if (cai >= 1) { const v = seg(b, 0.5, 0.95); y = 356 - 70 * Math.sin(v * Math.PI) * (1 - 0.3 * v); if (v >= 1) y = 356 + 3 * Math.sin(t / 300); } }
        poseIa(r, "ia", x, y, 0.8, t, { a: ro, triste: tre > 0.3 && b < 0.6, l: cai > 0 ? 130 : 78, r: cai > 0 ? -130 : -78, olha: [cai > 0 ? 0 : 3, cai > 0 && b < 0.5 ? 5 : 0], olho: tre > 0.5 && b < 0.5 ? 1.25 : 1 });
        set(P(r, "vara"), cai > 0 ? tr(x + 150 * cai, base + 10 + 420 * in2(cai), 200 * cai) : tr(x, y + 12, ro * 1.3)); op(P(r, "vara"), cai < 1 ? 1 : 0);
        P(r, "co").setAttribute("d", `M82 186 Q400 ${f(202 + (cai > 0 ? 18 * Math.exp(-3 * seg(b, 0.18, 1)) * Math.sin(t / 26) : 8))} 718 186`);
        pop(r, "ex", x + 74, base - 18, tre > 0.3 && b < 0.2 ? seg(tre, 0.3, 0.6) : 0, 8 * Math.sin(t / 70));
        const rv = out3(seg(b, 0, 0.16)), afu = cai >= 1 ? 0.35 * Math.exp(-4 * seg(b, 0.5, 1)) * Math.cos(seg(b, 0.5, 1) * 18) : 0; set(P(r, "r1"), tr(400, 372, 0, Math.max(0.001, rv), Math.max(0.001, rv * (1 + afu)))); op(P(r, "r1"), b > 0 ? 1 : 0); pop(r, "e1", 400, 458, seg(b, 0.55, 0.85));
        const en = out3(seg(c, 0, 0.35)), px = lerp(-80, 150, en), va = io(seg(c, 0.35, 0.65)); poseBr(r, "br2", px, 516, 0.72, t, { olha: [5, c > 0.35 ? 0 : -5], r: -92 * en }); op(P(r, "br2"), c > 0 ? 1 : 0);
        const ol = seg(c, 0.2, 0.4); set(P(r, "lu"), tr(px + 84 + 292 * va, 520 + 5 * Math.sin(t / 240), 0, Math.max(0.001, back(ol) * 0.94))); op(P(r, "lu"), ol > 0 ? 1 : 0); set(P(r, "br2-r"), tr(34, 14, -92 * en));
        pop(r, "bt", 624, 516, seg(c, 0.15, 0.45), 0, c > 0.85 ? 1.06 + 0.03 * Math.sin(t / 90) : 1); pop(r, "e2", 330, 574, seg(c, 0.5, 0.85));
      },
    };

    /* ================= O PRÓXIMO PASSO ================= */

    /* o segundo robô na bancada: mede a velocidade e diz o que consertar primeiro */
    const velo = `${cc(0, 0, 60, "k-dark", 'style="fill:#4B1FA6"')}${[["M-38 22 A44 44 0 0 1 -22 -38", "s-red"], ["M-14 -42 A44 44 0 0 1 26 -36", "s-gold"], ["M32 -30 A44 44 0 0 1 38 22", "s-green"]].map(([d, c]) => ln(d, c, 13)).join("")}<g data-p="pon">${ln("M0 6 L0 -28", "s-paper", 8)}</g>${cc(0, 6, 9, "k-paper")}`;
    const PG = [["início", 48, "k-red", "s-red"], ["produto", 86, "k-gold", "s-gold"], ["contato", 97, "k-green", "s-green"]];
    cenas["futuro-velocidade"] = {
      vb: VB, passos: 5, ms: [1500, 2000, 1500, 1700, 1900], sons: ["mostrar", "numero", "mostrar", "riscar", "certo"],
      svg: `${rc(40, 512, 720, 26, 10, "k-brown")}${rc(88, 538, 24, 50, 5, "k-browndark")}${rc(688, 538, 24, 50, 5, "k-browndark")}
        ${G("rb", 156, 396, `${rc(-44, 52, 88, 66, 24, "k-purple")}${rc(-24, 66, 48, 24, 9, "k-paper", 'opacity=".5"')}${velo}`, 0, 0.001)}${ln("M224 506 l22 -38 M252 506 h34", "s-steel", 11)}
        ${PG.map(([n, v, c, sc], i) => G(`p${i}`, 354 + i * 158, 150, `${janela(142, 196, `${rc(-54, 56, 108, 10, 5, "k-gray")}${rc(-54, 74, 70, 10, 5, "k-gray")}<circle cx="0" cy="-14" r="42" fill="none" class="s-light" stroke-width="11"/><circle data-p="a${i}" cx="0" cy="-14" r="42" fill="none" class="${sc}" stroke-width="11" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90 0 -14)" stroke-linecap="round"/><text data-p="n${i}" x="0" y="0" text-anchor="middle" class="cn-t cn-ink" font-size="38">0</text>`, "k-purple")}${tx(0, 126, 21, n)}`, 0, 0.001)).join("")}
        ${G("se", 512, 402, `${rc(-226, -84, 452, 168, 18, "k-paper")}${tx(0, -46, 26, "consertar primeiro")}${[["fotos pesadas", "k-red"], ["letras pequenas", "k-gold"]].map(([n, c], i) => `${rc(-204, -28 + i * 50, 408, 42, 12, "k-light")}${cc(-180, -7 + i * 50, 13, c)}${tx(-180, 0 + i * 50, 18, i + 1, "cn-paper")}${te(-154, 1 + i * 50, 23, n)}`).join("")}`, 0, 0.001)}
        ${G("ch", 512, 392, `${rc(-226, -84, 452, 168, 18, "k-dark")}${em(-150, 0, chave("k-gold"), -20, 1.5)}${te(-70, -10, 27, "chave do Google", "cn-paper")}${te(-70, 26, 23, "proibido revender", "", 'style="fill:#FF8A8D"')}${G("cx", -150, 0, `${cc(0, 0, 46, "k-red", 'opacity=".92"')}${ln("M-18 -18 L18 18 M18 -18 L-18 18", "s-paper", 11)}`, 0, 0.001)}`, 0, 0.001)}
        ${G("no", 512, 392, `${rc(-226, -84, 452, 168, 18, "k-green")}${te(-190, -16, 31, "plano novo:", "cn-paper")}${te(-190, 26, 25, "medidor próprio, sem", "cn-paper")}${te(-190, 58, 25, "chave de ninguém", "cn-paper")}`, 0, 0.001)}`,
      act(r, q, t) {
        const [a, b, c, d, e] = ps(q, 5), med = b > 0 && b < 0.9 ? 1 : 0;
        pop(r, "rb", 156, 394 + 2 * Math.sin(t / 300), seg(a, 0, 0.5), 2.5 * Math.sin(t / 600), 1.05); set(P(r, "pon"), `rotate(${f(med ? -60 + 130 * (0.5 + 0.5 * Math.sin(t / 170)) : 40 + 4 * Math.sin(t / 300))} 0 6)`);
        PG.forEach(([, v], i) => { pop(r, `p${i}`, 354 + i * 158, 150, seg(a, 0.35 + i * 0.12, 0.7 + i * 0.12)); const u = out3(seg(b, 0.05 + i * 0.22, 0.45 + i * 0.22)), el = P(r, `a${i}`); if (el) el.setAttribute("stroke-dasharray", `${f(v * u)} 100`); txt(P(r, `n${i}`), String(Math.round(v * u))); });
        pop(r, "se", 512, 398, seg(c, 0, 0.45) * (1 - seg(d, 0, 0.15))); pop(r, "ch", 512, 398, seg(d, 0.12, 0.45) * (1 - seg(e, 0, 0.15))); pop(r, "cx", -148, 2, seg(d, 0.55, 0.85)); pop(r, "no", 512, 398, seg(e, 0.12, 0.5));
      },
    };

    /* a rotina da semana: cinco paradas em volta de um jardim */
    const ROT = [["ler as vendas", IC.grafico, "k-blue"], ["ler os erros", `<path d="M0 -20 L22 18 H-22Z" class="k-red"/>${ln("M0 -5 V5 M0 11 V11.5", "s-paper", 5)}`, "k-pink"], ["responder", `<path d="M-22 -18 H22 a6 6 0 0 1 6 6 V8 a6 6 0 0 1 -6 6 H-6 L-18 24 V14 H-22 a6 6 0 0 1 -6 -6 V-12 a6 6 0 0 1 6 -6Z" class="k-green"/>${ln("M-14 -5 H14 M-14 5 H4", "s-paper", 4)}`, "k-teal"], ["consertar", IC.ferramenta, "k-orange"], ["próxima aposta", `<path d="M-16 -4 a16 16 0 1 1 32 0 q0 8 -7 14 v6 h-18 v-6 q-7 -6 -7 -14Z" class="k-yellow"/>${rc(-8, 18, 16, 6, 3, "k-steel")}`, "k-purple"]];
    const RP = ROT.map((_, i) => { const w = -Math.PI / 2 + (i * Math.PI * 2) / 5; return [400 + 262 * Math.cos(w), 316 + 212 * Math.sin(w)]; });
    cenas["futuro-semana"] = {
      vb: VB, passos: 5, ms: [1200, 1200, 1200, 1200, 2000], sons: ["mostrar", "mostrar", "mostrar", "mostrar", "certo"],
      svg: `<ellipse cx="400" cy="316" rx="262" ry="212" fill="none" class="s-gray" stroke-width="10" stroke-dasharray="4 22" stroke-linecap="round"/><path data-p="arc" d="M400 104 A262 212 0 1 1 399.9 104" fill="none" class="s-gold" stroke-width="12" stroke-linecap="round" pathLength="100"/>
        ${G("ja", 400, 350, `<ellipse cx="0" cy="66" rx="124" ry="26" class="k-green"/>${[[-62, 40, "k-red"], [0, 26, "k-gold"], [62, 42, "k-pink"]].map(([x, y, c], i) => `<g data-p="fl${i}" transform="translate(${x} ${y + 18})">${ln(`M0 0 Q-4 -34 0 -72`, "s-greendark", 8)}<path d="M0 -26 q26 -20 38 -2 q-18 16 -38 2Z" class="k-green"/>${rep(6, (j) => em(12 * Math.cos((j * Math.PI) / 3), -82 + 12 * Math.sin((j * Math.PI) / 3), cc(0, 0, 11, c)))}${cc(0, -82, 9, "k-yellow")}</g>`).join("")}`)}${G("ti", 400, 224, etq("toda semana", "k-dark", "cn-paper", 25), 0, 0.001)}
        ${ROT.map(([n, ic, c], i) => G(`p${i}`, ...RP[i], `${cc(0, 0, 54, "k-paper", `data-p="ci${i}"`)}${em(0, 0, ic, 0, 1.35)}${em(0, 74, etq(n, "k-dark", "cn-paper", 21))}`, 0, 0.001)).join("")}`,
      act(r, q, t) {
        const p = ps(q, 5); let n = 0; for (let i = 0; i < 5; i++) if (p[i] > 0) n = i;
        risca(r, "arc", clamp((n + io(seg(p[n], 0, 0.4)) - 1 + (n === 4 ? seg(p[4], 0.45, 0.9) : 0)) / 5));
        ROT.forEach((_, i) => { const v = seg(p[i], 0.1, 0.55); pop(r, `p${i}`, RP[i][0], RP[i][1], v, 0, i === n ? 1.06 + 0.03 * Math.sin(t / 160) : 1); const el = P(r, `ci${i}`), cl = i === n ? "k-yellow" : "k-paper"; if (el && el.getAttribute("class") !== cl) el.setAttribute("class", cl); });
        for (let i = 0; i < 3; i++) { const g = back(seg(q, 0.12 + i * 0.2, 0.5 + i * 0.2)); set(P(r, `fl${i}`), `translate(${[-62, 0, 62][i]} ${[58, 44, 60][i]}) rotate(${f(3 * Math.sin(t / 420 + i))}) scale(${f(Math.max(0.12, g) * 1.05)})`); }
        pop(r, "ti", 400, 258, seg(p[0], 0.4, 0.9));
      },
    };

    /* o que dá para levar: quatro lições entram na mochila de quem está assistindo */
    const LICOES = [[122, "k-teal", ["meça antes", "de construir"]], [307, "k-gold", ["cobre só", "pelo acerto"]], [493, "k-pink", ["deixe o grátis", "vender"]], [678, "k-green", ["corte cedo,", "sem apego"]]];
    const LICAO = [
      `<g transform="rotate(-24)">${rc(-62, -17, 124, 34, 5, "k-yellow")}${ln(rep(9, (i) => `M${-50 + i * 12.5} -15 v${i % 2 ? 9 : 16} `), "s-ink", 3.4)}</g>`,
      `${em(-10, -4, moeda("US$", 40))}${em(30, 28, IC.sim, 0, 1.15)}`,
      `${rc(-40, -12, 80, 56, 6, "k-red")}${rc(-46, -26, 92, 20, 5, "k-orange")}${rc(-8, -26, 16, 70, 2, "k-yellow", 'style="stroke:none"')}<path d="M0 -26 q-34 -34 -38 -8 q2 12 38 8 q36 4 38 -8 q-4 -26 -38 8Z" class="k-yellow"/>`,
      `<path d="M-22 50 V-4" class="s-greendark" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-22 12 q-30 -2 -32 -26 q30 0 32 26 M-22 -4 q2 -36 34 -40 q0 36 -34 40" class="k-green"/><g data-p="tes" transform="translate(22 28) scale(-.86 .86)"><g data-p="t1">${ln("M0 0 L48 -30", "s-steel", 8)}${ln("M0 0 L-26 16", "s-red", 8)}<circle cx="-34" cy="22" r="11" fill="none" class="s-red" stroke-width="7"/></g><g data-p="t2">${ln("M0 0 L48 30", "s-steel", 8)}${ln("M0 0 L-26 -16", "s-red", 8)}<circle cx="-34" cy="-22" r="11" fill="none" class="s-red" stroke-width="7"/></g></g>`,
    ];
    cenas["plano-licoes"] = {
      vb: VB, passos: 5, ms: [1500, 1700, 1700, 1700, 2100], sons: ["mostrar", "adicionar", "adicionar", "adicionar", "certo"],
      svg: `${sombra(400, 578, 116)}${sombra(158, 578, 62)}${sombra(642, 578, 60)}${brilhos("s", [[300, 372], [508, 380], [400, 330], [92, 330], [716, 336]], 1.1)}
        ${br("br", 158, 474, 0.94)}${ia("ia", 642, 490, 0.98)}
        ${G("mo", 400, 486, `${ln("M-26 -118 q26 -36 52 0", "s-dark", 11)}<path d="M-86 -62 Q-86 -122 0 -122 Q86 -122 86 -62Z" class="k-blue"/><ellipse cx="0" cy="-62" rx="86" ry="19" class="k-ink"/>`, 0, 0.001)}
        ${LICOES.map((_, i) => G(`mi${i}`, 0, 0, em(0, 0, LICAO[i].replace(/data-p="[^"]*"/g, ""), 0, 0.62), 0, 1, 'opacity="0"')).join("")}
        ${G("mf", 400, 486, `<path d="M-90 -62 Q0 -34 90 -62 V56 a34 34 0 0 1 -34 34 H-56 a34 34 0 0 1 -34 -34Z" class="k-blue"/>${rc(-76, 4, 152, 60, 16, "k-teal")}${tx(0, 42, 24, "seu projeto")}${rc(-104, -36, 22, 92, 11, "k-dark")}${rc(82, -36, 22, 92, 11, "k-dark")}`, 0, 0.001)}
        ${LICOES.map(([x, cor, l], i) => `${G(`va${i}`, x, 128, `<circle r="80" fill="#fff" fill-opacity=".5" class="s-gray" stroke-width="6" stroke-dasharray="15 13"/>${tx(0, 26, 72, String(i + 1), "", 'style="fill:#B9B6C9"')}`, 0, 0.001)}${G(`me${i}`, x, 128, `${cc(0, 0, 86, cor)}${cc(0, 0, 70, "k-paper")}${em(0, 0, LICAO[i], 0, 1)}`, 0, 0.001)}${G(`tx${i}`, x, 250, `${tx(0, 0, 25, l[0])}${tx(0, 30, 25, l[1])}`, 0, 0.001)}`).join("")}`,
      act(r, q, t) {
        const [z, ...p] = ps(q, 5); let k = -1; for (let i = 0; i < 4; i++) if (p[i] > 0) k = i;
        let bx = 1, by = 1; const ent = back(seg(z, 0, 0.45)), cx = k < 0 ? 400 : LICOES[k][0], fim = seg(p[3], 0.75, 1);
        LICOES.forEach(([x], i) => {
          const v = p[i]; pop(r, `va${i}`, x, 128, seg(z, 0.3 + i * 0.1, 0.65 + i * 0.1) * (v > 0.2 ? 0 : 1)); pop(r, `me${i}`, x, 128 - 7 * Math.abs(Math.sin(fim * Math.PI * 2 + i * 0.7)) * (fim < 1 ? 1 : 0), seg(v, 0, 0.35), wob(seg(v, 0.15, 0.7), 9)); pop(r, `tx${i}`, x, 250, seg(v, 0.12, 0.42));
          // uma cópia pequena cai dentro da mochila
          const c = seg(v, 0.36, 0.72), o = arc(x, 150, 400, 452, 90, in2(c), 16); set(P(r, `mi${i}`), tr(o.x, o.y, o.a + (i - 1.5) * 40 * c, lerp(1.1, 0.8, c))); op(P(r, `mi${i}`), c > 0 && c < 1 ? 1 : 0);
          const [sx, sy] = squash(seg(v, 0.7, 1)); if (v > 0.7) { bx = sx; by = sy; }
        });
        for (const n of ["mo", "mf"]) set(P(r, n), tr(400, 486 + 90 * (1 - by), 0, Math.max(0.001, ent * bx), Math.max(0.001, ent * by)));
        const ab = 13 + 13 * Math.sin(t / 130); set(P(r, "t1"), `rotate(${f(ab * -0.6)})`); set(P(r, "t2"), `rotate(${f(ab * 0.6)})`);
        pisca3(r, "s", 5, seg(p[3], 0.7, 0.9), t);
        const olha = clamp((cx - 400) / 60, -5, 5), sobe = k < 0 ? seg(z, 0.6, 1) * 0.3 : Math.sin(seg(p[k], 0, 0.8) * Math.PI);
        poseBr(r, "br", 158, 474 - 14 * Math.abs(Math.sin(fim * Math.PI * 3)), 0.94, t, { olha: [olha + 2, k < 0 ? 2 : -5], cab: olha * 0.8, r: -40 - 95 * sobe, l: fim > 0 ? 150 : 0, boca: "sorri" });
        poseIa(r, "ia", 642, 490 - 12 * Math.abs(Math.sin(fim * Math.PI * 3 + 0.6)), 0.98, t, { olha: [olha - 2, k < 0 ? 2 : -6], l: 40 + 95 * sobe, r: fim > 0 ? -150 : 0 });
      },
    };

    /* a obra: robô, site, kit e a próxima peça, que ainda está sendo feita */
    cenas["dupla-obra"] = {
      vb: VB, passos: 5, ms: [2000, 1500, 1400, 1500, 2300], sons: ["adicionar", "certo", "trocar", "mostrar", "trocar"],
      svg: `${rc(-500, 556, 1800, 200, 0, "k-green", 'style="stroke:none"')}${brilhos("e", [[92, 96], [700, 92], [250, 60]], 0.9)}
        ${G("gr", 0, 0, `${rc(640, 72, 24, 488, 5, "k-gold")}${ln(rep(11, (i) => `M642 ${96 + i * 42} L662 ${124 + i * 42} `), "s-golddark", 4)}${rc(330, 58, 390, 22, 6, "k-gold")}${rc(676, 78, 44, 40, 6, "k-steel")}${rc(630, 550, 46, 14, 4, "k-golddark")}`)}<g data-p="cabo">${ln("M400 80 V0", "s-dark", 5, 'data-p="fio"')}</g>
        ${[["k-teal", "robô"], ["k-purple", "site"], ["k-blue", "kit"]].map(([c, n], i) => G(`b${i}`, 400, 510 - i * 98, `${rc(-104, -46, 208, 92, 14, c)}${em(-58, 2, [`<g transform="scale(.56)">${lupa("fobra")}</g>`, janela(66, 50, `${rc(-24, -4, 22, 20, 4, "k-orange")}${rc(4, -4, 22, 20, 4, "k-green")}`), `${rc(-30, -20, 60, 44, 7, "k-red")}${rc(-7, -20, 14, 44, 0, "k-yellow")}${rc(-34, -30, 68, 14, 5, "k-yellow")}`][i])}${te(-8, 13, 38, n, "cn-paper")}`, 0, 1, 'opacity="0"')).join("")}
        ${G("bq", 400, 150, `${ln("M-96 -44 L0 -84 L96 -44", "s-dark", 5)}<rect x="-104" y="-46" width="208" height="92" rx="14" class="k-paper" style="stroke:var(--p-ink);stroke-width:5;stroke-dasharray:14 9"/>${tx(0, 25, 68, "?")}`, 0, 1, 'opacity="0"')}
        ${br("br", 176, 446, 1.05)}${ia("ia", 566, 474, 1.0)}${G("e1", 160, 292, etq("o olho", "k-greendark", "cn-paper", 27), 0, 0.001)}${G("e0", 566, 344, etq("a velocidade", "k-orange", "cn-ink", 25), 0, 0.001)}${G("co", 400, 232, `<path d="M0 30 C-68 -12 -36 -58 0 -28 C36 -58 68 -12 0 30Z" class="k-red"/>`, 0, 0.001)}`,
      act(r, q, t) {
        const [a, b, c, d, e] = ps(q, 5); pisca3(r, "e", 3, 1, t);
        for (let i = 0; i < 3; i++) { const v = seg(a, i * 0.26, 0.3 + i * 0.26), [sx, sy] = squash(seg(a, 0.28 + i * 0.26, 0.6 + i * 0.26)); set(P(r, `b${i}`), tr(400, lerp(-80, 510 - i * 98, in2(v)), 0, sx, sy)); op(P(r, `b${i}`), v > 0 ? 1 : 0); }
        pop(r, "co", 400, 226, seg(b, 0.1, 0.55) * (1 - seg(e, 0, 0.1)), 0, 1 + 0.06 * Math.sin(t / 170)); pop(r, "e0", 566, 344, seg(c, 0, 0.45)); pop(r, "e1", 176, 318, seg(d, 0, 0.45));
        const de = out3(seg(e, 0.05, 0.75)), by = lerp(-60, 194, de), ba = 4 * Math.sin(t / 420) * (1 - 0.4 * de); set(P(r, "bq"), `rotate(${f(ba)} 400 80) translate(400 ${f(by)})`); op(P(r, "bq"), e > 0 ? 1 : 0); const fio = P(r, "fio"); if (fio) fio.setAttribute("d", `M400 80 V${f(Math.max(82, by - 84))}`); set(P(r, "cabo"), `rotate(${f(ba)} 400 80)`);
        poseBr(r, "br", 176, 446, 1.05, t, { olha: [5, e > 0 ? -6 : -3], r: b > 0 ? -140 : a > 0 ? -60 : 0, l: e > 0.6 ? 150 : 0, boca: "sorri" }); poseIa(r, "ia", 584, 474, 1.0, t, { olha: [-6, e > 0 ? -6 : -3], l: b > 0 ? 140 : a > 0 ? 60 : 0, r: e > 0.6 ? -150 : 0 });
      },
    };

    return cenas;
  });
})();
