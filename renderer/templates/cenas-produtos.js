/*
 * Reels Studio — OS PRODUTOS DA DUPLA por dentro: o robô que acha lojas, a fábrica que testa e publica, e o balcão pronto.
 * Desenhos originais do estúdio, feitos com as peças de cenas-pecas.js. Mesma API de cenas.js.
 * Lojas, pedidos e valores das telas são exemplos inventados; os códigos Pix desenhados não são códigos de verdade.
 */
(function () {
  "use strict";
  (window.RS_CENA_EXTRAS = window.RS_CENA_EXTRAS || []).push(function (K) {
    const { tr, set, op, txt, seg, io, out3, in2, back, arc, squash, wob, f, P, sparkle, clamp } = K;
    const { VB, G, em, rc, cc, pt, ln, tx, te, sombra, rep, ps, pop, lerp, risca, gente, br, ia, poseBr, poseIa, balao, larg, etq, janela, celular, notebook, moeda, loja, robo, lupa, roboLupa, papel, qr, chave, engrenagem, calendario, impressora, estrela, seta, IC, cartao, linha } = window.RS_PECAS(K);
    const brilhos = (k, pts, s = 1.5) => pts.map(([x, y], i) => sparkle(k + i, x, y, s)).join("");
    const pisca3 = (r, k, n, v, t) => { for (let i = 0; i < n; i++) op(P(r, k + i), v * (0.5 + 0.5 * Math.sin(t / 150 + i * 2))); };
    const certo = (r = 24) => `${cc(0, 0, r, "k-green")}${ln(`M${-r * 0.42} 0 L${-r * 0.1} ${r * 0.34} L${r * 0.46} ${-r * 0.32}`, "s-paper", r * 0.26)}`;
    const errado = (r = 24) => `${cc(0, 0, r, "k-red")}${ln(`M${-r * 0.36} ${-r * 0.36} L${r * 0.36} ${r * 0.36} M${r * 0.36} ${-r * 0.36} L${-r * 0.36} ${r * 0.36}`, "s-paper", r * 0.24)}`;
    const balde = `<path d="M-52 -36 H52 L40 40 H-40Z" class="k-steel"/>${ln("M-24 -20 L-19 26 M0 -20 V26 M24 -20 L19 26", "s-dark", 4.5)}${rc(-60, -50, 120, 18, 9, "k-gray")}`;
    const DE = 'style="fill:#103C38"', AM = 'style="fill:#FFC53D"', CR = 'style="fill:#FFF4E0"'; // cores do Store Finder
    const cenas = {};

    /* ================= O ROBÔ QUE ACHA LOJAS ================= */

    /* a missão e a lista pública com o milhão de sites mais visitados: lojas vão para a frente da fila */
    const LISTA = [["jornal-da-cidade", 0], ["loja-de-cafe", 1], ["previsao-do-tempo", 0], ["jogos-de-hoje", 0], ["shop-de-tenis", 1], ["receitas-faceis", 0], ["store-de-cha", 1], ["horoscopo", 0]];
    const NOVA = [3, 0, 4, 5, 1, 6, 2, 7];
    cenas["robo-lista"] = {
      vb: VB, passos: 4, ms: [1400, 1700, 1900, 1900], sons: ["mostrar", "trocar", "numero", "certo"],
      svg: `${sombra(190, 566, 84)}${G("rb", 190, 396, roboLupa("rlista", 1.25))}${G("ms", 190, 86, `${rc(-150, -46, 300, 92, 20, "k-dark")}${tx(0, -10, 24, "missão", "cn-paper", 'opacity=".8"')}${tx(0, 26, 33, "achar lojas", "", 'style="fill:#FFD23F"')}`, 0, 0.001)}
        ${G("nu", 190, 214, `<text data-p="nt" x="0" y="0" text-anchor="middle" class="cn-t cn-ink" font-size="54">0</text>${tx(0, 30, 23, "sites mais visitados")}`, 0, 0.001)}
        <clipPath id="cl-rlista"><rect x="376" y="58" width="372" height="522"/></clipPath>
        <g data-p="pp" clip-path="url(#cl-rlista)"><g data-p="ppi">${rc(384, 62, 356, 512, 12, "k-paper")}${LISTA.map(([n, l], i) => G(`li${i}`, 562, 106 + i * 62, `${rc(-166, -27, 332, 54, 12, "k-light", `data-p="lf${i}"`)}${em(-136, 1, l ? loja("k-red") : `${rc(-15, -19, 30, 38, 4, "k-paper")}${ln("M-7 -8 H7 M-7 1 H7 M-7 10 H2", "s-steel", 3)}`, 0, l ? 0.4 : 1)}${te(-108, 9, 25, n)}`)).join("")}</g></g>
        ${G("rolo", 562, 54, `${rc(-196, -17, 392, 34, 17, "k-brown")}${cc(-196, 0, 21, "k-browndark")}${cc(196, 0, 21, "k-browndark")}`, 0, 0.001)}`,
      act(r, q, t) {
        const [a, b, c, d] = ps(q, 4), des = io(seg(b, 0.1, 1));
        set(P(r, "rb"), tr(190 - 300 * (1 - out3(seg(a, 0, 0.55))), 396 + 5 * Math.sin(t / 330), wob(seg(a, 0.5, 1), 5) + 3 * Math.sin(t / 700)));
        pop(r, "ms", 190, 86, seg(a, 0.35, 0.8)); pop(r, "rolo", 562, 54, seg(b, 0, 0.25));
        set(P(r, "ppi"), tr(0, -530 * (1 - des))); op(P(r, "pp"), b > 0 ? 1 : 0);
        pop(r, "nu", 190, 214, seg(c, 0, 0.2)); txt(P(r, "nt"), Math.round(1e6 * out3(seg(c, 0, 0.85))).toLocaleString("pt-BR"));
        const m = io(seg(d, 0.1, 0.75)), roda = c > 0 && c < 0.85 ? (t / 9) % 63 : 0;
        LISTA.forEach(([, l], i) => {
          const y = lerp(106 + i * 62, 106 + NOVA[i] * 62, m) - (d > 0 ? 0 : roda * 0.35 * Math.sin(c * Math.PI));
          set(P(r, `li${i}`), tr(562 + (l ? -30 : 16) * Math.sin(m * Math.PI), y, 0, l && m >= 1 ? 1 + 0.02 * Math.sin(t / 200 + i) : 1)); op(P(r, `li${i}`), l ? 1 : 1 - 0.55 * m);
          const fu = P(r, `lf${i}`), cl = l && m > 0.4 ? "k-yellow" : "k-light"; if (fu && fu.getAttribute("class") !== cl) fu.setAttribute("class", cl);
        });
      },
    };

    /* a esteira de sites: notícia sai, loja fica, e a etiqueta diz com qual ferramenta a loja foi feita */
    const SITE_N = `${rc(-44, -14, 88, 12, 4, "k-steel")}${ln("M-42 10 H40 M-42 23 H40 M-42 36 H10", "s-gray", 5)}`;
    const SITE_L = `${em(0, 14, loja("k-red"), 0, 0.72)}`;
    cenas["robo-esteira"] = {
      vb: VB, passos: 5, ms: [1500, 1500, 1500, 1500, 1700], sons: ["trocar", "adicionar", "riscar", "certo", "rotulo"],
      svg: `${rep(24, (i) => G(`mi${i}`, 0, 0, `${janela(58, 44, i % 4 ? ln("M-20 -1 H20 M-20 9 H8", "s-gray", 4) : em(0, 6, loja("k-red"), 0, 0.28), "k-steel")}`, 0, 0.001))}
        ${rc(20, 454, 760, 34, 17, "k-dark")}${rep(13, (i) => `<g data-p="ro${i}" transform="${tr(50 + i * 58, 471)}">${cc(0, 0, 12, "k-steel")}${ln("M-7 0 H7", "s-dark", 4)}</g>`)}${rc(90, 488, 22, 78, 6, "k-steel")}${rc(688, 488, 22, 78, 6, "k-steel")}${em(400, 546, balde, 0, 0.72)}
        ${G("s0", 0, 0, janela(136, 118, SITE_N, "k-steel"))}${G("s1", 0, 0, `${janela(136, 118, SITE_L, "k-blue")}<g data-p="et" opacity="0">${em(0, 86, etq("Shopify", "k-greendark", "cn-paper", 26))}</g>`)}${G("s2", 0, 0, `${janela(136, 118, em(0, 14, loja("k-purple"), 0, 0.72), "k-blue")}<g data-p="et2" opacity="0">${em(0, 86, etq("WooCommerce", "k-purple", "cn-paper", 24))}</g>`)}
        <g data-p="feixe"><polygon points="400,250 306,452 494,452" class="k-yellow" opacity=".3" style="stroke:none"/></g>${rc(292, 226, 24, 236, 8, "k-steel")}${rc(484, 226, 24, 236, 8, "k-steel")}${rc(276, 194, 248, 46, 16, "k-dark")}${G("lp", 400, 178, lupa("rest"), 0, 0.9)}
        ${G("vn", 400, 398, errado(34), 0, 0.001)}${G("vs", 400, 398, certo(34), 0, 0.001)}${G("cem", 632, 72, etq("100 ao mesmo tempo", "k-dark", "cn-paper", 22), 0, 0.001)}${G("pg", 170, 72, etq("isso é uma loja?", "k-yellow", "cn-ink", 25), 0, 0.001)}`,
      act(r, q, t) {
        const [a, b, c, d, e] = ps(q, 5), anda = (a > 0 && a < 0.7) || (c > 0 && c < 0.35) || (d > 0 && d < 0.35) || (d > 0.65 && d < 1) ? 1 : 0;
        for (let i = 0; i < 13; i++) set(P(r, `ro${i}`), tr(50 + i * 58, 471, anda ? (t / 2.2) % 360 : 0));
        set(P(r, "lp"), tr(400, 178 + 3 * Math.sin(t / 300), 8 * Math.sin(t / 420) - 4, 0.9 * back(seg(a, 0, 0.5)) + 0.001)); op(P(r, "feixe"), 0.6 + 0.4 * Math.sin(t / 120));
        // s0: notícia. entra, para no leitor, leva X e cai
        const x0 = lerp(-60, 400, io(seg(a, 0.1, 0.8))), q0 = in2(seg(c, 0.45, 0.9));
        set(P(r, "s0"), tr(x0, 392 + 170 * q0, 30 * q0, 1 - 0.55 * q0)); op(P(r, "s0"), q0 >= 1 ? 0 : 1);
        const x1 = lerp(-60, 400, io(seg(d, 0, 0.45))) + 224 * io(seg(d, 0.68, 1)); set(P(r, "s1"), tr(d > 0 ? x1 : -120, lerp(392, 344, seg(e, 0, 0.3)) - 6 * Math.sin(seg(d, 0.68, 1) * Math.PI)));
        const x2 = lerp(-60, 400, io(seg(e, 0.1, 0.6))); set(P(r, "s2"), tr(e > 0 ? x2 - 224 : -340, lerp(392, 344, seg(e, 0.4, 0.6))));
        pop(r, "vn", 400, 398, seg(c, 0.1, 0.3) * (1 - seg(c, 0.6, 0.7))); pop(r, "vs", 400, 398, seg(d, 0.42, 0.6) * (1 - seg(d, 0.85, 0.95)));
        op(P(r, "et"), seg(e, 0.05, 0.3)); op(P(r, "et2"), seg(e, 0.6, 0.85));
        pop(r, "cem", 632, 72, seg(b, 0.2, 0.6)); pop(r, "pg", 170, 72, seg(b, 0.6, 1));
        for (let i = 0; i < 24; i++) { const v = seg(b, i * 0.02, 0.4 + i * 0.02), lado = i % 2, c0 = Math.floor(i / 2) % 4, l0 = Math.floor(i / 8), x = lado ? 560 + c0 * 58 : 66 + c0 * 58; pop(r, `mi${i}`, x, 136 + l0 * 52 + 2 * Math.sin(t / 240 + i), v, 0, 0.92); }
      },
    };

    /* a ficha da loja, preenchida campo por campo, vira uma linha de tabela */
    const CAMPOS = [["país", "Reino Unido"], ["produtos", "248"], ["preço do meio", "£ 14"], ["último produto", "há 6 dias"], ["aplicativos", "3 instalados"]];
    cenas["robo-ficha"] = {
      vb: VB, passos: 7, ms: [1500, 1000, 1000, 1000, 1000, 1000, 2000], sons: ["trocar", "mostrar", "mostrar", "mostrar", "mostrar", "mostrar", "trocar"],
      svg: `${G("jan", 208, 280, `${janela(330, 360, `${rc(-150, -146, 300, 64, 10, "k-brown")}${tx(0, -104, 30, "Café da Serra", "cn-paper")}${[[-78, -20], [78, -20], [-78, 104], [78, 104]].map(([x, y], i) => em(x, y, `${rc(-66, -52, 132, 106, 10, "k-light")}<path d="M-22 -24 H16 V6 q0 14 -19 14 q-19 0 -19 -14Z" class="${["k-red", "k-teal", "k-orange", "k-purple"][i]}"/>${ln("M16 -16 h7 q8 0 8 9 q0 9 -15 9", "s-steel", 4)}${rc(-30, 32, 60, 10, 5, "k-gold")}`)).join("")}`, "k-dark")}`)}
        ${G("lp", 200, 200, lupa("rficha"), 0, 0.8)}
        ${G("fic", 578, 290, `${rc(-170, -236, 340, 472, 22, "k-dark", DE)}${rc(-156, -222, 312, 62, 14, "k-yellow", AM)}${tx(0, -180, 30, "ficha da loja")}
          ${CAMPOS.map(([n, v], i) => em(0, -112 + i * 74, `${rc(-156, -32, 312, 64, 12, "k-light", CR)}${te(-140, -7, 20, n, "cn-ink", 'opacity=".7"')}<g data-p="v${i}" opacity="0">${te(-140, 21, 28, v)}</g><g data-p="c${i}">${certo(15)}</g>`)).join("")}`, 0, 0.001)}
        ${G("tab", 400, 330, `${rc(-352, -196, 704, 392, 18, "k-dark", DE)}${["país", "produtos", "preço", "último", "apps"].map((n, i) => tx(-262 + i * 131, -150, 24, n, "", 'style="fill:#FFC53D"')).join("")}
          ${rep(4, (l) => `<g data-p="tl${l}">${rc(-338, -126 + l * 78, 676, 68, 12, "k-light", l ? CR : AM)}${(l ? [["Canadá", "Brasil", "Itália"][l - 1], ["96", "1.020", "35"][l - 1], ["$ 22", "R$ 89", "€ 40"][l - 1], ["há 2 dias", "há 9 dias", "há 1 mês"][l - 1], ["5", "8", "2"][l - 1]] : ["R. Unido", "248", "£ 14", "há 6 dias", "3"]).map((n, i) => tx(-262 + i * 131, -82 + l * 78, 24, n)).join("")}</g>`)}`, 0, 0.001)}${G("ex", 652, 575, tx(0, 0, 19, "exemplo inventado", "cn-ink", 'opacity=".6"'))}`,
      act(r, q, t) {
        const [z, ...p] = ps(q, 7), en = out3(seg(z, 0, 0.45)), vira = io(seg(p[5], 0, 0.4)), alvo = [[210, 178], [140, 290], [290, 290], [140, 410], [290, 410]];
        set(P(r, "jan"), tr(208 - 400 * (1 - en) - 460 * vira, 280)); op(P(r, "jan"), z > 0 && vira < 1 ? 1 : 0);
        let k = 0; for (let i = 0; i < 5; i++) if (p[i] > 0) k = i;
        const an = alvo[Math.max(0, k - 1)], al = alvo[k], m = io(seg(p[k], 0, 0.4));
        set(P(r, "lp"), tr(lerp(an[0], al[0], m) + 6 * Math.sin(t / 260) - 460 * vira, lerp(an[1], al[1], m) + 6 * Math.cos(t / 300), 4 * Math.sin(t / 400), 0.72 * back(seg(z, 0.3, 0.7)) + 0.001));
        const fs = back(seg(z, 0.5, 0.95)); set(P(r, "fic"), `${tr(lerp(578, 400, vira), lerp(290, 196, vira))} scale(${f(Math.max(0.001, fs * lerp(1, 2, vira)))} ${f(Math.max(0.001, fs * lerp(1, 0.14, vira)))})`); op(P(r, "fic"), z > 0.5 ? 1 - seg(p[5], 0.3, 0.42) : 0);
        for (let i = 0; i < 5; i++) { const v = seg(p[i], 0.35, 0.6); op(P(r, `v${i}`), v); set(P(r, `c${i}`), tr(134, 0, 0, Math.max(0.001, back(seg(p[i], 0.5, 0.8))))); }
        pop(r, "tab", 400, 330, seg(p[5], 0.3, 0.6)); for (let l = 0; l < 4; l++) { const v = out3(seg(p[5], 0.38 + l * 0.12, 0.6 + l * 0.12)); set(P(r, `tl${l}`), tr(60 * (1 - v), 0)); op(P(r, `tl${l}`), v); }
      },
    };

    /* os três filtros do pedido: o que não bate nem chega na mão do cliente */
    const BOLAS = Array.from({ length: 15 }, (_, i) => ({ x: 250 + ((i * 83) % 300), cor: ["k-pink", "k-blue", "k-purple", "k-teal", "k-orange"][i % 5], ate: [0, 1, 0, 2, 1, 3, 0, 1, 2, 0, 3, 1, 0, 2, 3][i] }));
    cenas["robo-filtro"] = {
      vb: VB, passos: 5, ms: [1900, 1300, 1300, 1300, 2300], sons: ["riscar", "adicionar", "adicionar", "adicionar", "certo"],
      svg: `${sombra(400, 572, 200)}<g data-p="fun">${rc(206, 128, 16, 330, 8, "k-steel")}${rc(578, 128, 16, 330, 8, "k-steel")}<path d="M206 118 L150 44 H650 L594 118Z" class="k-gray"/>${rc(196, 108, 408, 22, 10, "k-steel")}</g>
        ${BOLAS.map((b, i) => G(`b${i}`, b.x, 70, b.ate === 3 ? loja("k-gold") : loja(b.cor), 0, 0.5)).join("")}
        ${["só Reino Unido", "só café", "novidade em 30 dias"].map((n, i) => G(`f${i}`, 400, 194 + i * 92, `${rc(-196, -23, 392, 46, 14, ["k-red", "k-brown", "k-greendark"][i])}${rep(9, (j) => cc(-176 + j * 44, 15, 4.5, "k-paper", 'opacity=".55" style="stroke:none"'))}${tx(0, 5, 26, n, "cn-paper")}`)).join("")}
        ${G("bandeja", 400, 530, rc(-190, 14, 380, 22, 11, "k-dark"))}${gente("cl", 690, 446, 1.05, { cor: "k-blue", cabelo: "coque" })}
        ${G("lixo", 0, 0, `${rep(9, (i) => em(-92 + (i % 5) * 44, -62 - Math.floor(i / 5) * 42, [loja("k-pink"), IC.doc, loja("k-steel"), IC.balde, loja("k-orange"), IC.doc, loja("k-blue"), IC.doc, loja("k-purple")][i], [-14, 12, 6, -10, 14, 18, -8, -16, 10][i], [0.5, 1.2, 0.5, 1.1, 0.5, 1.2, 0.5, 1.2, 0.5][i]))}<path d="M-128 -58 H92 V38 H-128Z" class="k-brown"/>${ln("M-92 -34 V18 M-48 -34 V18 M-4 -34 V18 M40 -34 V18", "s-browndark", 6)}<path d="M98 -30 H142 L170 4 V38 H98Z" class="k-red"/>${rc(112, -18, 28, 24, 5, "k-light")}${[-82, 20, 132].map((x) => `${cc(x, 44, 24, "k-dark")}${cc(x, 44, 9, "k-gray")}`).join("")}<g data-p="lx">${errado(46)}</g>`)}${G("ok", 690, 288, certo(30), 0, 0.001)}`,
      act(r, q, t) {
        const [a, b, c, d, e] = ps(q, 5), fil = [b, c, d];
        const re = in2(seg(b, 0, 0.35)); set(P(r, "lixo"), tr(lerp(-260, 330, out3(seg(a, 0, 0.55))) - 640 * re, 470 + 2 * Math.sin(t / 50) * (a < 0.55 || re > 0 ? 1 : 0), 0, 1.35)); op(P(r, "lixo"), re < 1 ? 1 : 0); set(P(r, "lx"), tr(-16, -10, 0, Math.max(0.001, back(seg(a, 0.6, 0.85)))));
        set(P(r, "fun"), tr(0, -480 * (1 - out3(seg(b, 0.05, 0.4))))); op(P(r, "fun"), b > 0 ? 1 : 0);
        fil.forEach((p, i) => { const v = out3(seg(p, 0, 0.45)); set(P(r, `f${i}`), tr(400 + (i % 2 ? 1 : -1) * 520 * (1 - v), 194 + i * 92 + 3 * Math.sin(t / 60) * (e > 0 && e < 0.6 ? 1 : 0))); op(P(r, `f${i}`), p > 0 ? 1 : 0); });
        const nivel = [152, 244, 336, 512];
        BOLAS.forEach((o, i) => {
          const e0 = i * 0.022, cai = seg(e, e0, e0 + 0.5), alvo = nivel[o.ate], repouso = 74 + (i % 3) * 14, y = o.ate === 3 ? lerp(repouso, alvo, in2(cai)) : lerp(repouso, alvo, in2(Math.min(1, cai * 1.4)));
          const fora = o.ate < 3 ? seg(e, e0 + 0.36, e0 + 0.62) : 0, ladoF = i % 2 ? 1 : -1, x = o.ate === 3 ? lerp(o.x, 300 + [5, 10, 14].indexOf(i) * 100, cai) : o.x + ladoF * 420 * in2(fora);
          const dentro = seg(b, 0.3 + i * 0.02, 0.6 + i * 0.02);
          set(P(r, `b${i}`), tr(x, y - 90 * (1 - dentro) + 1.5 * Math.sin(t / 90 + i), fora * 120 * ladoF, o.ate === 3 ? 0.5 + 0.32 * seg(cai, 0.7, 1) : 0.5)); op(P(r, `b${i}`), dentro * (1 - fora));
        });
        const fe = seg(e, 0.6, 0.85); poseBr(r, "cl", 690 + 200 * (1 - out3(seg(a, 0.1, 0.6))), 446, 1.05, t, { olha: [-5, fe > 0 ? 3 : -2], l: 95 * fe, r: -166 * fe, boca: a > 0.55 && b < 0.5 ? "triste" : "sorri" });
        pop(r, "ok", 690, 270, fe); pop(r, "bandeja", 400, 530, seg(d, 0.3, 0.8));
      },
    };

    /* paga só pelo acerto: 4 dólares por mil lojas; o erro e o risco ficam com o robô */
    cenas["robo-risco"] = {
      vb: VB, passos: 4, ms: [1700, 1900, 1400, 2100], sons: ["moedas", "riscar", "certo", "trocar"],
      svg: `${sombra(150, 566, 70)}${sombra(622, 566, 88)}${gente("cl", 150, 446, 1.1, { cor: "k-purple", cabelo: "longo" })}${G("rb", 622, 404, roboLupa("rrisco", 1.15))}
        ${G("pr", 400, 128, `${rc(-196, -84, 392, 168, 26, "k-dark", DE)}${em(-108, -8, moeda("US$", 50))}${tx(-108, 66, 27, "4 dólares", "cn-paper")}${tx(-6, 6, 46, "=", "", 'style="fill:#FFC53D"')}${rep(6, (i) => em(56 + (i % 3) * 52, -44 + Math.floor(i / 3) * 48, loja(["k-red", "k-teal", "k-orange", "k-purple", "k-green", "k-blue"][i]), 0, 0.46))}${tx(108, 66, 27, "mil lojas", "cn-paper")}`, 0, 0.001)}
        ${G("er", 400, 300, `${janela(132, 104, `${ln("M-22 0 L22 34 M22 0 L-22 34", "s-red", 9)}`, "k-red")}`, 0, 0.001)}${G("le", 372, 418, etq("erro não se cobra", "k-red", "cn-paper", 25), 0, 0.001)}
        ${G("co", 398, 330, `<path d="M0 34 C-78 -14 -42 -66 0 -32 C42 -66 78 -14 0 34Z" class="k-red"/>${ln("M-17 -6 L-4 9 L21 -17", "s-paper", 8)}`, 0, 0.001)}${G("lc", 398, 418, etq("confiança", "k-green", "cn-paper", 28), 0, 0.001)}
        ${G("pe", 150, 300, `<path d="M-72 34 L-60 -22 L-18 -46 L40 -38 L70 0 L62 36Z" class="k-steel"/>${ln("M-40 -14 L-22 -26 M34 -18 L48 2", "s-gray", 5)}${tx(0, 14, 32, "risco", "cn-paper")}`)}`,
      act(r, q, t) {
        const [a, b, c, d] = ps(q, 4), en = out3(seg(a, 0, 0.45)), v = io(seg(d, 0.05, 0.6)), leve = seg(d, 0.35, 0.7), x0 = 150 - 220 * (1 - en), x1 = 622 + 240 * (1 - en);
        poseBr(r, "cl", x0, 446 + 10 * (1 - leve), 1.1, t, { sy: lerp(0.93, 1, back(leve)), l: lerp(0, 150, leve), r: lerp(0, -150, leve), boca: leve > 0.4 ? "sorri" : c > 0 ? "reta" : "triste", olha: [leve > 0 ? 4 : 2, leve > 0 ? -3 : 1] });
        const { x: px, y: py } = arc(150, 312, 622, 300, 150, v); set(P(r, "pe"), tr(v > 0 ? px : x0, (v > 0 ? py : 312) + (v <= 0 ? 2 * Math.sin(t / 240) : 0), 200 * v * (1 - v) + wob(seg(d, 0.6, 1), 7), 1));
        const pesa = seg(d, 0.55, 0.65); set(P(r, "rb"), tr(x1, 404 + 14 * pesa * Math.exp(-4 * seg(d, 0.6, 1)) + 4 * Math.sin(t / 340), 3 * Math.sin(t / 600), 1.15, 1.15 * (1 - 0.05 * pesa * (1 - seg(d, 0.65, 0.9)))));
        pop(r, "pr", 400, 128, seg(a, 0.2, 0.65), 1.5 * Math.sin(t / 700));
        const vai = io(seg(b, 0.45, 0.95)), ex = lerp(400, 600, vai), ey = lerp(306, 452, vai); set(P(r, "er"), tr(ex, ey, wob(seg(b, 0.05, 0.45), 12) + 14 * vai, Math.max(0.001, back(seg(b, 0, 0.3)) * (1 - 0.72 * vai)))); op(P(r, "er"), b > 0 && c < 0.3 ? 1 - seg(c, 0, 0.3) : 0);
        pop(r, "le", 372, 418, seg(b, 0.25, 0.55) * (1 - seg(c, 0, 0.18)));
        pop(r, "co", 398, 330, seg(c, 0.12, 0.6), 0, 1 + 0.05 * Math.sin(t / 190)); pop(r, "lc", 398, 418, seg(c, 0.4, 0.8));
      },
    };

    /* quem compra uma lista de lojas: quatro clientes, um de cada vez */
    const QUEM = [
      [215, 158, "quem cria apps", "k-blue", { cor: "k-teal", cabelo: "black", pele: "#A66A3F" }, `${celular(58, 96, `${rep(6, (i) => rc(-16 + (i % 2) * 18, -22 + Math.floor(i / 2) * 20, 14, 14, 4, ["k-red", "k-teal", "k-gold", "k-purple", "k-green", "k-blue"][i]))}`)}`],
      [585, 158, "agências", "k-purple", { cor: "k-red", cabelo: "coque" }, `<path d="M-34 -12 L18 -34 V34 L-34 12Z" class="k-orange"/>${rc(-46, -13, 16, 26, 5, "k-golddark")}${ln("M32 -18 L46 -26 M34 0 H50 M32 18 L46 26", "s-paper", 6)}`],
      [215, 440, "fornecedores", "k-orange", { cor: "k-greendark", cabelo: "reto", pele: "#C98B5E" }, `${rc(-36, -30, 72, 60, 6, "k-brown")}${rc(-8, -30, 16, 60, 0, "k-gold")}${ln("M-26 16 h12 M-20 10 v12", "s-paper", 4)}`],
      [585, 440, "equipes de vendas", "k-greendark", { cor: "k-gold", cabelo: "longo" }, `${rc(-36, -34, 72, 68, 8, "k-paper")}${em(0, 4, IC.grafico, 0, 1.3)}`],
    ];
    cenas["robo-clientes"] = {
      vb: VB, passos: 5, ms: [1300, 1500, 1500, 1500, 1600], sons: ["mostrar", "mostrar", "mostrar", "mostrar", "certo"],
      svg: `${QUEM.map(([x, y], i) => G(`va${i}`, x, y, `<rect x="-168" y="-122" width="336" height="250" rx="22" fill="#fff" fill-opacity=".5" class="s-gray" stroke-width="6" stroke-dasharray="18 16"/>${tx([26, -26, 26, -26][i] * -1.4, 36, 104, "?", "", 'style="fill:#B9B6C9"')}`, 0, 0.001)).join("")}
        ${QUEM.map(([x, y, n, cor, g, ic], i) => G(`c${i}`, x, y, `${rc(-174, -128, 348, 262, 24, cor)}<clipPath id="cl-quem${i}"><rect x="-174" y="-128" width="348" height="206"/></clipPath><g clip-path="url(#cl-quem${i})">${gente(`g${i}`, -84, 20, 1.06, g)}</g>${G(`i${i}`, 88, -32, ic, 0, 0.001)}${rc(-158, 78, 316, 44, 14, "k-paper")}${tx(0, 109, 27, n)}`, 0, 0.001)).join("")}
        ${G("tab", 400, 300, `${rc(-54, -42, 108, 84, 12, "k-dark", DE)}${rc(-44, -32, 88, 16, 4, "k-yellow", AM)}${rep(3, (i) => rc(-44, -11 + i * 15, 88, 11, 3, "k-light", CR))}`, 0, 0.001)}`,
      act(r, q, t) {
        const [z, ...p] = ps(q, 5), D = [[-1, -1], [1, -1], [-1, 1], [1, 1]]; let k = 0; for (let i = 0; i < 4; i++) if (p[i] > 0) k = i;
        QUEM.forEach(([x, y], i) => {
          const v = out3(seg(p[i], 0, 0.4)); set(P(r, `c${i}`), tr(x + D[i][0] * 420 * (1 - v), y, 0, 1)); op(P(r, `c${i}`), p[i] > 0 ? 1 : 0); pop(r, `va${i}`, x, y, seg(z, 0.25 + i * 0.1, 0.6 + i * 0.1) * (v >= 1 ? 0 : 1), 0, 1);
          const rec = seg(p[i], 0.45, 0.8); set(P(r, `i${i}`), tr(88, -32 + 4 * Math.sin(t / 300 + i), wob(seg(p[i], 0.4, 1), 8), Math.max(0.001, back(seg(p[i], 0.3, 0.65)) * 1.15)));
          poseBr(r, `g${i}`, -84, 20 - 12 * Math.abs(Math.sin(rec * Math.PI * 2)), 1.06, t + i * 400, { olha: [D[i][0] < 0 ? 4 : 4, D[i][1] < 0 ? 3 : -3], r: i % 2 ? 0 : -60 * rec, l: i % 2 ? 60 * rec : 0 });
        });
        const vai = Math.sin(seg(p[k], 0.35, 0.95) * Math.PI); pop(r, "tab", 400 + D[k][0] * 34 * vai, 300 + D[k][1] * 26 * vai, seg(z, 0, 0.45), D[k][0] * 7 * vai, lerp(1.7, 1.06, io(seg(p[0], 0, 0.3))));
      },
    };

    /* telefone e e-mail são apagados antes de entregar */
    cenas["robo-apaga"] = {
      vb: VB, passos: 4, ms: [1500, 2000, 1600, 1800], sons: ["mostrar", "riscar", "certo", "riscar"],
      svg: `${G("jan", 300, 296, `${janela(500, 470, `${rc(-226, -196, 452, 74, 12, "k-brown")}${em(-186, -156, loja("k-red"), 0, 0.62)}${te(-146, -148, 32, "Café da Serra", "cn-paper")}
          ${te(-222, -78, 25, "Torramos toda semana.")}${ln("M-220 -52 H190 M-220 -30 H120", "s-gray", 9)}
          ${te(-222, 22, 24, "Telefone:")}<g data-p="h0">${rc(-92, -8, 300, 44, 8, "k-pink")}${te(-80, 23, 26, "(00) 00000-0000")}</g>
          ${te(-222, 88, 24, "E-mail:")}<g data-p="h1">${rc(-120, 58, 328, 44, 8, "k-pink")}${te(-108, 89, 26, "fulano@exemplo")}</g>
          <g data-p="t0">${rc(-92, -8, 300, 44, 8, "k-dark")}${tx(58, 22, 21, "apagado", "cn-paper")}</g><g data-p="t1">${rc(-120, 58, 328, 44, 8, "k-dark")}${tx(44, 88, 21, "apagado", "cn-paper")}</g>
          ${ln("M-220 136 H200 M-220 160 H140 M-220 184 H176", "s-gray", 9)}`, "k-dark")}`, 0, 0.001)}
        ${G("bo", 0, 0, `<g transform="rotate(-24)">${rc(-46, -26, 92, 52, 10, "k-pink")}${rc(-6, -26, 52, 52, 10, "k-blue")}</g>`, 0, 1, 'opacity="0"')}
        ${G("e1", 664, 190, `${cc(0, 0, 84, "k-green")}${em(0, 6, loja("k-red"), 0, 1.05)}`, 0, 0.001)}${G("l1", 664, 298, etq("empresa: sim", "k-greendark", "cn-paper", 21), 0, 0.001)}
        ${G("e2", 664, 420, `${cc(0, 0, 84, "k-red")}<g transform="translate(0 8) scale(.92)">${cc(0, -24, 24, "k-paper")}<path d="M-42 46 q0 -46 42 -46 q42 0 42 46Z" class="k-paper"/></g>${ln("M-58 -58 L58 58", "s-ink", 13)}`, 0, 0.001)}${G("l2", 664, 530, etq("contato: não", "k-red", "cn-paper", 21), 0, 0.001)}`,
      act(r, q, t) {
        const [a, b, c, d] = ps(q, 4), hi = 0.6 + 0.4 * Math.sin(t / 130), v0 = io(seg(b, 0.05, 0.45)), v1 = io(seg(b, 0.5, 0.92));
        pop(r, "jan", 300, 296, seg(a, 0, 0.4), 0, 0.98);
        [0, 1].forEach((i) => { const v = [v0, v1][i]; op(P(r, `h${i}`), v >= 1 ? 0 : 0.45 + (a > 0.4 ? 0.55 * hi : 0.3)); set(P(r, `t${i}`), `translate(${[-92, -120][i]} 0) scale(${f(Math.max(0.001, v))} 1) translate(${[92, 120][i]} 0)`); });
        const x = b < 0.48 ? lerp(208, 508, v0) : lerp(180, 508, v1), y = b < 0.48 ? 308 : 376; set(P(r, "bo"), tr(x, y + 7 * Math.sin(t / 34) * (b > 0 && b < 0.95 ? 1 : 0), 0, 0.92)); op(P(r, "bo"), seg(b, 0, 0.05) * (1 - seg(c, 0, 0.2)));
        pop(r, "e1", 664, 176, seg(c, 0, 0.45), wob(seg(c, 0.3, 1), 7)); pop(r, "l1", 664, 288, seg(c, 0.35, 0.75)); pop(r, "e2", 664, 420, seg(d, 0, 0.45), wob(seg(d, 0.3, 1), 7)); pop(r, "l2", 664, 532, seg(d, 0.35, 0.75));
      },
    };

    /* lista gigante de ontem contra a loja aberta na hora: pão velho e pão quentinho */
    const pao = (cor, corte) => `<path d="M-78 20 Q-84 -30 -30 -36 H34 Q86 -30 78 20 Q74 34 60 34 H-60 Q-74 34 -78 20Z" class="${cor}"/>${[-36, 0, 36].map((x) => ln(`M${x - 11} -20 q8 14 22 20`, corte, 7)).join("")}`;
    const meia = (n) => rep(5, (i) => em(-92 + i * 46, 0, `${estrela(21, "k-light")}${i < n ? estrela(21, "k-gold") : i === n ? `<clipPath id="cl-meia"><rect x="-22" y="-22" width="22" height="44"/></clipPath><g clip-path="url(#cl-meia)">${estrela(21, "k-gold")}</g>` : ""}`));
    cenas["robo-fresco"] = {
      vb: VB, passos: 5, ms: [2200, 1500, 1500, 1600, 1900], sons: ["mostrar", "mostrar", "riscar", "trocar", "certo"],
      svg: `${rc(396, 40, 8, 540, 4, "k-gray", 'opacity=".7" style="stroke:none"')}
        <g data-p="pil">${rep(9, (i) => em(208 + (i % 2 ? 9 : -7) + (i % 3) * 3, 420 - i * 26, `${rc(-128, -13, 256, 26, 6, i % 2 ? "k-paper" : "k-light")}${ln("M-108 0 H-20 M-4 0 H52", "s-gray", 4)}`, (i % 3) - 1))}</g>
        ${G("n1", 208, 92, `${tx(0, 0, 38, "7,9 milhões")}${tx(0, 32, 24, "de lojas na lista")}`, 0, 0.001)}${G("no", 208, 506, `${meia(3)}${tx(0, 54, 25, "nota de 3,0 a 3,9")}`, 0, 0.001)}
        ${G("ve", 208, 306, `${pao("k-steel", "s-gray")}${cc(-44, 6, 9, "k-greendark", 'opacity=".7" style="stroke:none"')}${cc(22, 20, 7, "k-greendark", 'opacity=".7" style="stroke:none"')}${cc(48, -4, 10, "k-greendark", 'opacity=".7" style="stroke:none"')}`, 0, 0.001)}${rep(3, (i) => G(`mo${i}`, 0, 0, `<ellipse cx="0" cy="0" rx="6" ry="4.5" class="k-ink" style="stroke:none"/><ellipse cx="-4" cy="-6" rx="6" ry="3.4" class="k-light"/><ellipse cx="5" cy="-6" rx="6" ry="3.4" class="k-light"/>`, 0, 1.2, 'opacity="0"'))}${G("l1", 208, 388, etq("pão de ontem", "k-steel", "cn-paper", 26), 0, 0.001)}
        ${G("fo", 590, 336, `${rc(-160, -196, 320, 392, 26, "k-dark")}${rc(-136, -128, 272, 170, 18, "k-ink")}<rect data-p="fg" x="-128" y="-120" width="256" height="154" rx="14" class="k-orange" style="stroke:none"/>${rc(-136, 66, 272, 106, 14, "k-steel")}${[-96, -58, -20].map((x) => cc(x, -162, 12, "k-gold")).join("")}${rc(30, -174, 106, 24, 8, "k-teal")}${em(0, 34, ln("M-124 0 H124", "s-steel", 7))}`, 0, 0.001)}
        ${G("si", 590, 294, janela(136, 104, em(0, 13, loja("k-red"), 0, 0.68), "k-blue"), 0, 0.001)}${G("no2", 590, 306, pao("k-gold", "s-golddark"), 0, 0.001)}${rep(3, (i) => ln(`M${552 + i * 38} 246 q-12 -16 0 -32 t0 -32`, "s-gray", 8, `data-p="va${i}" opacity="0"`))}
        ${G("l2", 590, 92, `${tx(0, 0, 38, "aberta na hora")}${tx(0, 32, 24, "quando o cliente pede")}`, 0, 0.001)}${G("l3", 590, 454, etq("saindo do forno", "k-orange", "cn-ink", 27), 0, 0.001)}`,
      act(r, q, t) {
        const [a, b, c, d, e] = ps(q, 5), mu = seg(c, 0.05, 0.45);
        set(P(r, "pil"), `translate(208 434) scale(1 ${f(Math.max(0.001, back(seg(a, 0, 0.6))) * (1 - 0.94 * in2(mu)))}) translate(-208 -434)`); op(P(r, "pil"), a > 0 ? 1 - seg(mu, 0.8, 1) : 0);
        pop(r, "n1", 208, 92, seg(a, 0.35, 0.8)); pop(r, "no", 208, 500, seg(b, 0, 0.5));
        pop(r, "ve", 208, 306, seg(c, 0.35, 0.7), wob(seg(c, 0.6, 1), 5), 1.2); pop(r, "l1", 208, 398, seg(c, 0.55, 0.9));
        for (let i = 0; i < 3; i++) { const w = t / 420 + i * 2.1; set(P(r, `mo${i}`), tr(208 + 84 * Math.cos(w), 240 + 26 * Math.sin(w * 1.7), 20 * Math.sin(w * 3), 1.5)); op(P(r, `mo${i}`), seg(c, 0.7, 0.9)); }
        const ent = out3(seg(d, 0, 0.4)); set(P(r, "fo"), tr(590 + 420 * (1 - ent), 336)); op(P(r, "fo"), d > 0 ? 1 : 0); op(P(r, "fg"), 0.35 + 0.35 * seg(d, 0.4, 0.8) + 0.18 * Math.sin(t / 110));
        pop(r, "l2", 590, 92, seg(d, 0.35, 0.75)); const tro = seg(e, 0.05, 0.35); pop(r, "si", 590, 292, seg(d, 0.45, 0.85) * (1 - tro)); const [sx, sy] = squash(seg(e, 0.3, 0.8)); set(P(r, "no2"), tr(590, 318, 0, 1.24 * Math.max(0.001, back(seg(e, 0.2, 0.55))) * sx, 1.24 * Math.max(0.001, back(seg(e, 0.2, 0.55))) * sy)); op(P(r, "no2"), e > 0.2 ? 1 : 0);
        for (let i = 0; i < 3; i++) { op(P(r, `va${i}`), seg(e, 0.45, 0.7) * (0.55 + 0.45 * Math.sin(t / 260 + i * 2))); set(P(r, `va${i}`), tr(0, -5 * Math.sin(t / 300 + i))); }
        pop(r, "l3", 590, 454, seg(e, 0.5, 0.85));
      },
    };

    /* ================= A FÁBRICA AUTOMÁTICA ================= */

    /* a linha de montagem: três provas e só então a loja */
    const PROVAS = [[178, "testes", IC.codigo], [372, "sites de verdade", IC.globo], [566, "máquina pequena", `${rc(-19, -24, 38, 48, 6, "k-steel")}${rc(-12, -16, 24, 7, 3, "k-dark")}${rc(-12, -4, 24, 7, 3, "k-dark")}${cc(8, 14, 4, "k-green")}`]];
    cenas["fabrica-linha"] = {
      vb: VB, passos: 5, ms: [1500, 1500, 1500, 1500, 2100], sons: ["trocar", "certo", "certo", "certo", "certo"],
      svg: `${G("loja", 700, 196, `${rc(-58, -96, 116, 330, 14, "k-light")}<path d="M-70 -92 L-54 -138 H54 L70 -92Z" class="k-green"/>${rep(4, (i) => `<path d="M${-70 + i * 35} -94 a17.5 15 0 0 0 35 0Z" class="${i % 2 ? "k-paper" : "k-green"}"/>`)}${tx(0, -104, 24, "loja", "cn-paper")}${rc(-58, 60, 116, 12, 4, "k-brown")}`)}
        ${rc(24, 474, 700, 36, 18, "k-dark")}${rep(12, (i) => `<g data-p="ro${i}" transform="${tr(54 + i * 58, 492)}">${cc(0, 0, 12, "k-steel")}${ln("M-7 0 H7", "s-dark", 4)}</g>`)}${[100, 372, 640].map((x) => rc(x - 11, 510, 22, 62, 6, "k-steel")).join("")}
        ${G("rb", 0, 0, roboLupa("flinha", 0.92))}
        ${PROVAS.map(([x, n, ic], i) => G(`p${i}`, x, 300, `${rc(-86, -74, 20, 250, 7, "k-steel")}${rc(66, -74, 20, 250, 7, "k-steel")}${rc(-94, -128, 188, 78, 16, "k-blue")}${em(-58, -90, ic, 0, 1.15)}<g data-p="l${i}0">${cc(52, -90, 21, "k-ink")}</g><g data-p="l${i}1" opacity="0">${certo(23)}</g>`)).join("")}
        ${PROVAS.map(([x, n], i) => G(`e${i}`, x, 142, etq(n, "k-dark", "cn-paper", 17.5), 0, 0.001)).join("")}
        ${G("se", 372, 72, etq("só publica se tudo ficar verde", "k-greendark", "cn-paper", 27), 0, 0.001)}${brilhos("s", [[660, 176], [742, 160], [748, 250], [654, 262]], 1.4)}`,
      act(r, q, t) {
        const [a, b, c, d, e] = ps(q, 5), PX = [178, 372, 566], m1 = io(seg(b, 0, 0.45)), m2 = io(seg(c, 0, 0.45)), m3 = io(seg(d, 0, 0.45)), m4 = io(seg(e, 0.3, 0.8));
        let x = lerp(-80, 60, out3(seg(a, 0.2, 0.9))); x = lerp(x, PX[0], m1); x = lerp(x, PX[1], m2); x = lerp(x, PX[2], m3);
        const y = 368, voo = arc(566, y, 700, 176, 60, m4), prova = [b, c, d].some((v) => v > 0.45 && v < 0.72);
        set(P(r, "rb"), m4 > 0 ? tr(voo.x, voo.y, 0, 1 - 0.36 * m4) : tr(x + (prova ? 2.5 * Math.sin(t / 22) : 0), y + 2 * Math.sin(t / 200), 0, 1));
        const anda = [a, b, c, d].some((v) => v > 0 && v < 0.45) ? 1 : 0; for (let i = 0; i < 12; i++) set(P(r, `ro${i}`), tr(54 + i * 58, 492, anda ? (t / 2.2) % 360 : 0));
        PROVAS.forEach(([px], i) => { const ok = seg([b, c, d][i], 0.7, 0.92); set(P(r, `p${i}`), tr(px, 300 - 420 * (1 - out3(seg(a, i * 0.14, 0.5 + i * 0.14))))); op(P(r, `p${i}`), a > i * 0.14 ? 1 : 0); op(P(r, `l${i}0`), ok > 0 ? 0 : 1); set(P(r, `l${i}1`), tr(52, -90, 0, Math.max(0.001, back(ok)))); op(P(r, `l${i}1`), ok > 0 ? 1 : 0); pop(r, `e${i}`, px, 142, seg([b, c, d][i], 0.1, 0.4)); });
        pop(r, "se", 372, 74, seg(e, 0, 0.35)); set(P(r, "loja"), tr(700 + 160 * (1 - out3(seg(a, 0.3, 0.9))), 196)); pisca3(r, "s", 4, seg(e, 0.75, 1), t);
      },
    };

    /* uma base só, e a cabeça troca: o corpo faz a parte difícil para todos os robôs */
    const MODS = [["abrir o site", IC.globo], ["tentar de novo", `${ln("M15 -8 A17 17 0 1 0 17 5", "s-teal", 6)}<path d="M6 -10 L22 -12 L18 4Z" class="k-teal"/>`], ["salvar", IC.sim], ["cobrar certo", moeda("$", 19)], ["parar no limite", `<path d="M-8 -20 H8 L20 -8 V8 L8 20 H-8 L-20 8 V-8Z" class="k-red"/>${rc(-12, -3.5, 24, 7, 3, "k-paper")}`]];
    const MODP = [[150, 156], [650, 156], [140, 330], [660, 330], [400, 116]];
    const corpo = (cor = "k-teal") => `${rc(-52, -34, 104, 96, 28, cor)}${rc(-28, -14, 56, 34, 12, "k-paper", 'opacity=".55"')}${rc(-20, -48, 40, 18, 8, "k-steel")}${cc(-24, 40, 6, "k-yellow")}${cc(0, 40, 6, "k-yellow")}${cc(24, 40, 6, "k-yellow")}`;
    const velo = `${cc(0, 0, 60, "k-dark", 'style="fill:#4B1FA6"')}${[["M-38 22 A44 44 0 0 1 -22 -38", "s-red"], ["M-14 -42 A44 44 0 0 1 26 -36", "s-gold"], ["M32 -30 A44 44 0 0 1 38 22", "s-green"]].map(([d, c]) => ln(d, c, 13)).join("")}${ln("M0 6 L20 -20", "s-paper", 8)}${cc(0, 6, 9, "k-paper")}`;
    cenas["fabrica-base"] = {
      vb: VB, passos: 5, ms: [1400, 4600, 1500, 1700, 1800], sons: ["mostrar", "adicionar", "trocar", "adicionar", "numero"],
      svg: `${sombra(400, 556, 260)}${rep(5, (i) => ln(`M${MODP[i][0]} ${MODP[i][1]} L400 330`, "s-gold", 7, `data-p="fi${i}" pathLength="100" opacity="0"`))}
        ${[160, 400, 640].map((x, i) => G(`co${i}`, x, 446, corpo(["k-teal", "k-purple", "k-orange"][i]), 0, 1)).join("")}${G("ba", 400, 350, corpo("k-teal"), 0, 0.001)}
        ${G("uma", 400, 470, etq("a parte difícil, feita uma vez", "k-greendark", "cn-paper", 25), 0, 0.001)}
        ${MODS.map(([n, ic], i) => G(`mo${i}`, ...MODP[i], `${rc(-104, -46, 208, 92, 18, "k-paper")}${em(0, -14, ic, 0, 1.1)}${tx(0, 34, 22, n)}`, 0, 0.001)).join("")}
        ${G("h0", 160, 330, lupa("fbase"), 0, 0.001)}${G("h1", 400, 330, velo, 0, 0.001)}${G("h2", 640, 330, `${cc(0, 0, 60, "k-gold")}${tx(0, 25, 72, "?")}`, 0, 0.001)}
        ${G("tr", 400, 0, tx(0, 0, 27, "trabalho para criar cada um"), 0, 1, 'opacity="0"')}${[160, 400, 640].map((x, i) => `<rect data-p="tb${i}" x="${x - 74}" y="86" width="148" height="0" rx="9" class="${["k-red", "k-gold", "k-green"][i]}"/>`).join("")}`,
      act(r, q, t) {
        const [a, b, c, d, e] = ps(q, 5), j = io(seg(c, 0.05, 0.6)), sai = seg(c, 0, 0.35);
        const [sx, sy] = squash(seg(a, 0.4, 1)); set(P(r, "ba"), tr(400, lerp(330, 446, j) + 2 * Math.sin(t / 300), 0, Math.max(0.001, back(seg(a, 0, 0.5)) * lerp(1.55, 1, j)) * sx, Math.max(0.001, back(seg(a, 0, 0.5)) * lerp(1.55, 1, j)) * sy)); op(P(r, "ba"), a > 0 && c < 0.6 ? 1 : 0);
        pop(r, "uma", 400, 492, seg(a, 0.45, 0.9) * (1 - seg(c, 0, 0.12)));
        MODP.forEach(([x, y], i) => { const v = seg(b, i * 0.14, 0.34 + i * 0.14); pop(r, `mo${i}`, lerp(x, 400, io(sai)), lerp(y, 380, io(sai)) + 2 * Math.sin(t / 300 + i), v * (1 - sai)); risca(r, `fi${i}`, seg(b, 0.15 + i * 0.14, 0.4 + i * 0.14)); if (sai > 0) op(P(r, `fi${i}`), 1 - sai * 2); });
        [160, 400, 640].forEach((x, i) => {
          const v = seg(c, 0.3, 1); set(P(r, `co${i}`), tr(lerp(400, x, io(v)), 446 + 2 * Math.sin(t / 300 + i), 0, 1)); op(P(r, `co${i}`), c > 0.3 && (i === 1 ? c >= 0.6 : 1) ? 1 : 0);
          const h = seg(d, i * 0.2, 0.42 + i * 0.2), [hx, hy] = squash(seg(d, 0.4 + i * 0.2, 0.75 + i * 0.2)); set(P(r, `h${i}`), tr(x, lerp(120, 344, in2(h)) + 2 * Math.sin(t / 300 + i), i === 0 ? 0 : 0, hx, hy)); op(P(r, `h${i}`), h > 0 ? 1 : 0);
          const alt = [128, 74, 34][i] * out3(seg(e, 0.1 + i * 0.16, 0.5 + i * 0.16)), el = P(r, `tb${i}`); el.setAttribute("height", f(alt)); el.setAttribute("y", f(212 - alt));
        });
        op(P(r, "tr"), seg(e, 0, 0.3)); set(P(r, "tr"), tr(400, 62));
      },
    };

    /* a primeira publicação travou por um nome trocado: ela corrigiu e pôs um teste novo na linha */
    cenas["fabrica-erro"] = {
      vb: VB, passos: 5, ms: [3400, 1600, 1500, 1500, 1900], sons: ["trocar", "mostrar", "certo", "adicionar", "certo"],
      svg: `${G("cod", 400, 176, `${rc(-316, -122, 632, 236, 22, "k-dark")}${[0, 1, 2].map((i) => `<circle cx="${-288 + i * 22}" cy="-98" r="7" fill="${["#FF5A5F", "#FFD23F", "#2BC48A"][i]}"/>`).join("")}${rc(-286, -66, 210, 12, 6, "k-steel")}${rc(-286, -40, 330, 12, 6, "k-steel")}${rc(-286, 60, 250, 12, 6, "k-steel")}${rc(-286, 84, 150, 12, 6, "k-steel")}
          <g data-p="mau">${rc(-290, -12, 250, 56, 12, "k-red")}${te(-270, 27, 34, "timeout", "cn-paper")}<path data-p="ris" d="M-284 18 H-50" fill="none" class="s-ink" stroke-width="8" stroke-linecap="round" pathLength="100" opacity="0"/></g><g data-p="bom" opacity="0">${rc(-290, -12, 420, 56, 12, "k-green")}${te(-270, 27, 34, "runTimeoutSecs", "cn-paper")}</g>`, 0, 0.001)}
        ${G("la", 116, 356, `${rc(-9, 0, 18, 108, 5, "k-steel")}${rc(-32, -8, 64, 16, 6, "k-dark")}<path data-p="lz" d="M-25 -8 V-22 a25 25 0 0 1 50 0 V-8Z" class="k-red"/>`)}
        ${rc(24, 464, 752, 36, 18, "k-dark")}${rep(13, (i) => `<g data-p="ro${i}" transform="${tr(52 + i * 58, 482)}">${cc(0, 0, 12, "k-steel")}${ln("M-7 0 H7", "s-dark", 4)}</g>`)}${[90, 400, 700].map((x) => rc(x - 11, 500, 22, 70, 6, "k-steel")).join("")}
        ${G("rb", 270, 372, roboLupa("ferro", 0.84))}${G("tn", 440, 372, `${rc(-78, -56, 18, 148, 6, "k-steel")}${rc(60, -56, 18, 148, 6, "k-steel")}${rc(-94, -84, 188, 52, 15, "k-yellow")}${tx(0, -49, 27, "teste novo")}`)}
        ${ia("ia", 696, 380, 0.86)}${G("ex", 604, 290, `${tx(0, 0, 78, "!", "", 'style="fill:#FF5A5F"')}`, 0, 0.001)}${G("ln", 300, 552, etq("uns 10 minutos depois, no ar", "k-greendark", "cn-paper", 25), 0, 0.001)}`,
      act(r, q, t) {
        const [a, b, c, d, e] = ps(q, 5), trav = a > 0.35, anda = (a > 0 && a < 0.35) || e > 0.05, verm = trav && d < 1 && e <= 0.05;
        for (let i = 0; i < 13; i++) set(P(r, `ro${i}`), tr(52 + i * 58 , 482, anda ? (t / 2.2) % 360 : 0));
        const x = lerp(lerp(-90, 270, io(seg(a, 0, 0.38))), 584, io(seg(e, 0.05, 0.75))); set(P(r, "rb"), tr(x + (trav && a < 0.8 ? 5 * Math.sin(t / 20) * (1 - seg(a, 0.38, 0.8)) : 0), 372 + 2 * Math.sin(t / 240), trav && e <= 0 ? -7 : 0));
        const lz = P(r, "lz"), cl = verm ? (Math.sin(t / 110) > 0 ? "k-red" : "k-pink") : "k-green"; if (lz && lz.getAttribute("class") !== cl) lz.setAttribute("class", cl);
        op(P(r, "la"), 1);
        pop(r, "cod", 400, 176, seg(b, 0, 0.4)); risca(r, "ris", seg(c, 0, 0.25)); const tro = seg(c, 0.3, 0.6); op(P(r, "mau"), 1 - tro); op(P(r, "bom"), tro);
        const vt = seg(d, 0, 0.5), [sx, sy] = squash(seg(d, 0.45, 0.95)); set(P(r, "tn"), tr(440, lerp(-120, 372, in2(vt)), 0, sx, sy)); op(P(r, "tn"), vt > 0 ? 1 : 0);
        poseIa(r, "ia", lerp(860, 716, out3(seg(a, 0.45, 0.8))), 396, 0.72, t, { triste: trav && c < 0.5, l: c > 0 ? 120 : trav ? 60 : 0, r: e > 0.4 ? -150 : 0, olha: [-6, c > 0 ? -6 : 0], a: trav && b < 0.5 ? 3 * Math.sin(t / 60) : 0 }); op(P(r, "ia"), a > 0.45 ? 1 : 0);
        pop(r, "ex", 270, 268, seg(a, 0.42, 0.7) * (1 - seg(b, 0, 0.12)), 8 * Math.sin(t / 90));
        pop(r, "ln", 300, 552, seg(e, 0.4, 0.75));
      },
    };

    /* tela por tela: ele manda a foto, ela mostra onde clicar, e a conta fica pronta */
    const campo = (y, w = 260) => `${rc(-w / 2, y, w, 30, 8, "k-light")}${rc(-w / 2 + 12, y + 11, w * 0.42, 8, 4, "k-gray", 'style="stroke:none"')}`;
    cenas["fabrica-tela"] = {
      vb: VB, passos: 5, ms: [1600, 2300, 1800, 1700, 2400], sons: ["mostrar", "riscar", "trocar", "mostrar", "certo"],
      svg: `${sombra(118, 566, 66)}<g data-p="so" opacity="0">${sombra(690, 566, 62)}</g>
        ${G("tl", 400, 222, `${rc(-222, -166, 444, 336, 20, "k-dark")}${rc(-204, -148, 408, 300, 10, "k-paper")}<g data-p="pg">${rc(-204, -148, 408, 46, 10, "k-blue")}<text data-p="pt" x="0" y="-116" text-anchor="middle" class="cn-t cn-paper" font-size="25">criar a conta</text>${campo(-82)}${campo(-38)}${campo(6)}${rc(-88, 62, 176, 52, 26, "k-green", 'data-p="bt"')}${tx(0, 97, 25, "continuar", "cn-paper")}</g><path d="M-60 170 H60 L74 212 H-74Z" class="k-steel"/>`, 0, 0.001)}
        ${G("du", 220, 330, tx(0, 0, 76, "?", "", 'style="fill:#FF5A5F"'), 0, 0.001)}${G("fo", 0, 0, `${rc(-62, -50, 124, 106, 8, "k-paper")}${rc(-52, -40, 104, 74, 4, "k-light")}${rc(-52, -40, 104, 14, 4, "k-blue")}${rc(-36, -18, 72, 9, 4, "k-gray")}${rc(-36, -4, 72, 9, 4, "k-gray")}${rc(-24, 14, 48, 14, 7, "k-green")}`, 0, 0.001)}${rc(30, 20, 740, 580, 0, "k-paper", 'data-p="fl" opacity="0" style="stroke:none"')}
        ${G("li", 400, 250, `<path d="M-128 -170 H118 a14 14 0 0 1 14 14 V178 H-128Z" class="k-light"/>${ln("M-104 156 H126 M-104 166 H126", "s-gray", 4)}${rc(-146, -178, 264, 330, 14, "k-brown")}${rc(-146, -178, 34, 330, 10, "k-browndark")}${tx(4, -66, 50, "manual", "cn-paper")}${tx(4, -18, 27, "900 páginas", "cn-paper")}${ln("M-66 26 H74 M-66 52 H40", "s-gold", 8)}<path data-p="m1" d="M-150 -160 L140 160" fill="none" class="s-red" stroke-width="34" stroke-linecap="round" pathLength="100" opacity="0"/><path data-p="m2" d="M140 -160 L-150 160" fill="none" class="s-red" stroke-width="34" stroke-linecap="round" pathLength="100" opacity="0"/>`, 0, 1, 'opacity="0"')}${br("br", 118, 446, 1.05)}${ia("ia", 690, 474, 1.05)}
        ${balao("bb", 640, 366, 196, ["clique aqui"], "k-dark", "cn-paper", 27, 20)}${G("cu", 0, 0, `<path d="M0 0 L0 46 L12 35 L20 53 L30 48 L22 31 L38 30Z" class="k-ink" style="stroke:#fff;stroke-width:4"/>`, 0, 1, 'opacity="0"')}
        ${rep(5, (i) => G(`ck${i}`, 292 + i * 54, 506, certo(21), 0, 0.001))}${G("pr", 400, 560, etq("uma tela de cada vez", "k-greendark", "cn-paper", 24), 0, 0.001)}`,
      act(r, q, t) {
        const [a, m, b, c, d] = ps(q, 5), junto = seg(d, 0, 0.2), xo = in2(seg(m, 0.72, 1)), [mx, my] = squash(seg(m, 0.14, 0.4)); set(P(r, "li"), tr(410 + 300 * xo, lerp(-300, 268, in2(seg(m, 0, 0.17))) - 620 * xo, 40 * xo, mx, my)); op(P(r, "li"), m > 0 && xo < 1 ? 1 : 0); risca(r, "m1", io(seg(m, 0.36, 0.5))); risca(r, "m2", io(seg(m, 0.48, 0.62)));
        const fl = seg(b, 0.05, 0.12) * (1 - seg(b, 0.12, 0.34)); op(P(r, "fl"), 0.85 * fl);
        pop(r, "tl", 400, 222, seg(a, 0, 0.45)); pop(r, "du", 118, 330, seg(a, 0.45, 0.8) * (1 - seg(m, 0.62, 0.75)), 9 * Math.sin(t / 170));
        const v = io(seg(b, 0.2, 0.85)), o = arc(190, 400, 636, 430, 120, v); set(P(r, "fo"), tr(o.x, o.y, -10 + 20 * v, Math.max(0.001, 0.9 * back(seg(b, 0.12, 0.3)) * (1 - 0.6 * seg(c, 0, 0.2))))); op(P(r, "fo"), b > 0.12 ? 1 - seg(c, 0.05, 0.25) : 0);
        const pag = d > 0.15 ? Math.min(4, Math.floor(seg(d, 0.15, 0.8) * 5)) : 0, fr = d > 0.15 && d < 0.8 ? (seg(d, 0.15, 0.8) * 5) % 1 : 1;
        txt(P(r, "pt"), ["criar a conta", "dados do perfil", "recebimento", "página do robô", "pronto!"][pag]); set(P(r, "pg"), `translate(0 0) scale(${f(Math.max(0.05, Math.min(1, 0.4 + fr * 1.6)))} 1)`);
        pop(r, "bb", 640, 368, seg(c, 0.05, 0.4) * (1 - seg(d, 0.05, 0.2))); const cx = lerp(560, 402, io(seg(c, 0.3, 0.75))), cy = lerp(420, 312, io(seg(c, 0.3, 0.75))), cli = Math.sin(seg(c, 0.78, 0.95) * Math.PI) + (d > 0.15 && d < 0.8 ? Math.max(0, Math.sin(fr * Math.PI * 2)) * 0.7 : 0);
        set(P(r, "cu"), tr(cx, cy + 5 * cli, 0, 1 - 0.14 * cli)); op(P(r, "cu"), c > 0.25 ? 1 : 0); const bt = P(r, "bt"), cb = cli > 0.4 ? "k-greendark" : "k-green"; if (bt && bt.getAttribute("class") !== cb) bt.setAttribute("class", cb);
        for (let i = 0; i < 5; i++) pop(r, `ck${i}`, 292 + i * 54, 500, seg(d, 0.2 + i * 0.13, 0.36 + i * 0.13)); pop(r, "pr", 400, 556, seg(d, 0.55, 0.85));
        const fim = seg(d, 0.8, 0.95); poseBr(r, "br", 118, 446, 1.05, t, { boca: m > 0.1 && m < 0.55 ? "oh" : a > 0.4 && m < 0.6 ? "reta" : "sorri", olha: [5, -4], r: b > 0 && b < 0.4 ? -120 : -40 * junto - 110 * fim, l: 150 * fim, a: 0 });
        poseIa(r, "ia", 690 + 170 * (1 - out3(seg(b, 0.3, 0.7))), 474, 1.05, t, { olha: [-6, -4], l: c > 0 ? 118 : 60 * seg(b, 0.7, 1), r: -150 * fim }); op(P(r, "ia"), b > 0.3 ? 1 : 0); op(P(r, "so"), seg(b, 0.4, 0.7));
      },
    };

    /* de rascunho a produto: ícone, capa e texto trocam a página cinza pela página de verdade */
    const LINHAS_CAPA = [["Reino Unido", "£ 14"], ["Brasil", "R$ 89"], ["Itália", "€ 40"]];
    cenas["fabrica-capa"] = {
      vb: VB, passos: 5, ms: [1300, 1500, 1400, 1700, 2000], sons: ["mostrar", "trocar", "mostrar", "certo", "moedas"],
      svg: `${G("pg", 400, 292, `${janela(640, 500, "", "k-dark")}
          <g data-p="ic0">${rc(-292, -204, 96, 96, 20, "k-gray")}${tx(-244, -140, 46, "?", "cn-paper")}</g><g data-p="ic1">${rc(-292, -204, 96, 96, 20, "k-dark", DE)}${em(-250, -162, lupa("fcapa"), 0, 0.46)}</g>
          ${rc(-172, -190, 300, 20, 8, "k-gray", 'data-p="t0"')}${rc(-172, -154, 200, 14, 7, "k-light", 'data-p="t0b"')}<g data-p="t1" opacity="0">${te(-174, -164, 36, "Store Finder")}${te(-174, -128, 23, "acha lojas virtuais na hora")}</g>
          <g data-p="cp0">${rc(-292, -82, 584, 222, 16, "k-light")}${ln("M-250 100 L-160 10 L-90 70 L-30 26 L60 100", "s-gray", 10)}${cc(150, -20, 24, "k-gray")}</g>
          <g data-p="cp1"><clipPath id="cl-capa"><rect x="-292" y="-82" width="584" height="222" rx="16"/></clipPath><g clip-path="url(#cl-capa)">${rc(-292, -82, 584, 222, 16, "k-dark", DE)}${em(-196, 14, lupa("fcapa2"), 0, 0.98)}${rc(-60, -58, 330, 40, 8, "k-yellow", AM)}${tx(24, -30, 22, "país")}${tx(190, -30, 22, "preço do meio")}${LINHAS_CAPA.map(([p, v], i) => `${rc(-60, -10 + i * 46, 330, 40, 8, "k-light", CR)}${tx(24, 18 + i * 46, 23, p)}${tx(190, 18 + i * 46, 23, v)}`).join("")}</g></g>
          ${[0, 1, 2].map((i) => `<g data-p="b0${i}">${rc(-292, 164 + i * 24, [470, 410, 300][i], 11, 5, "k-gray")}</g>`).join("")}<g data-p="b1" opacity="0">${te(-290, 184, 25, "Lojas abertas na hora do pedido.")}${te(-290, 218, 25, "Só paga pelas entregues.")}</g>
          <g data-p="pre" transform="translate(212 196)">${etq("US$ 4 por mil", "k-green", "cn-paper", 22)}</g>`, 0, 0.001)}
        ${G("am", 400, 300, `<g transform="rotate(-9)">${rc(-190, -50, 380, 100, 18, "k-steel")}${tx(0, 19, 54, "amador", "cn-paper")}</g>`, 0, 0.001)}${G("ca", 604, 90, `<g transform="rotate(9)">${etq("no ar à 1h31", "k-red", "cn-paper", 34)}</g>`, 0, 0.001)}${brilhos("s", [[96, 80], [720, 250], [90, 420], [716, 520], [400, 34]], 1.7)}`,
      act(r, q, t) {
        const [a, b, c, d, e] = ps(q, 5);
        set(P(r, "pg"), tr(400, 304, 0, 1)); op(P(r, "pg"), 1);
        const troca = (k0, k1, v, cx, cy) => { op(P(r, k0), v > 0.5 ? 0 : 1); const s = Math.max(0.001, v < 0.5 ? 1 - v * 2 : back((v - 0.5) * 2)); if (v <= 0.5) set(P(r, k0), `translate(${cx} ${cy}) scale(${f(s)} 1) translate(${-cx} ${-cy})`); set(P(r, k1), `translate(${cx} ${cy}) scale(${f(v > 0.5 ? s : 0.001)} 1) translate(${-cx} ${-cy})`); op(P(r, k1), v > 0.5 ? 1 : 0); };
        troca("ic0", "ic1", seg(a, 0.15, 0.7), -244, -156); troca("cp0", "cp1", seg(b, 0.05, 0.6), 0, 29);
        const v = seg(c, 0.05, 0.4); op(P(r, "t0"), 1 - v); op(P(r, "t0b"), 1 - v); op(P(r, "t1"), v); for (let i = 0; i < 3; i++) op(P(r, `b0${i}`), 1 - seg(c, 0.35, 0.7)); op(P(r, "b1"), seg(c, 0.35, 0.7));
        pop(r, "am", 400, 330, (1 - seg(a, 0, 0.12)) * 1, 0, 1); op(P(r, "am"), a > 0 && a < 0.12 ? 1 : 0);
        pisca3(r, "s", 5, seg(d, 0.1, 0.4), t); set(P(r, "pre"), tr(204, 214, 0, Math.max(0.001, back(seg(e, 0.35, 0.75))))); op(P(r, "pre"), e > 0.35 ? 1 : 0);
        const ca = seg(e, 0, 0.3); set(P(r, "ca"), tr(612, 82, 0, ca > 0 ? 1 + 1.4 * (1 - out3(ca)) : 0.001)); op(P(r, "ca"), ca);
      },
    };

    /* ================= O BALCÃO PRONTO ================= */

    const AZ = 'style="fill:#1F5FD6"';
    const linhaV = (y, a, b, fs = 22, cls = "cn-ink", w = 190) => `${te(-w / 2, y, fs, a, cls)}<text x="${w / 2}" y="${y}" text-anchor="end" class="cn-t ${cls}" font-size="${fs}">${b}</text>`;

    /* a lanchonete no aperto: mensagens, conta na mão, Pix digitado errado e a fila crescendo */
    cenas["balcao-fila"] = {
      vb: VB, passos: 5, ms: [1400, 1500, 1500, 1500, 2000], sons: ["trocar", "mostrar", "mostrar", "riscar", "adicionar"],
      svg: `${G("bal", 0, 0, `${rc(40, 96, 372, 26, 6, "k-browndark")}<path d="M30 112 L62 40 H392 L424 112Z" class="k-red"/>${rep(8, (i) => `<path d="M${30 + i * 49.25} 110 a24.6 20 0 0 0 49.25 0Z" class="${i % 2 ? "k-paper" : "k-red"}"/>`)}${tx(227, 90, 38, "lanchonete", "cn-paper")}${rc(56, 126, 14, 320, 4, "k-brown")}${rc(384, 126, 14, 320, 4, "k-brown")}`)}
        ${gente("at", 212, 330, 1.1, { cor: "k-red", cabelo: "coque", corCabelo: "k-ink" })}
        ${G("bc", 0, 0, `${rc(38, 440, 380, 34, 10, "k-brown")}${rc(52, 474, 352, 104, 6, "k-orange")}${rep(4, (i) => rc(66 + i * 84, 490, 70, 74, 6, "k-gold"))}`)}
        ${G("cel", 330, 352, celular(84, 148, `${rc(-29, -44, 58, 18, 6, "k-green")}${rc(-29, -18, 46, 18, 6, "k-light")}${rc(-29, 8, 54, 18, 6, "k-green")}${rc(-29, 34, 40, 14, 6, "k-light")}`))}${rep(3, (i) => G(`mz${i}`, 0, 0, `<path d="M-30 -20 H30 a8 8 0 0 1 8 8 V10 a8 8 0 0 1 -8 8 H-12 L-26 30 V18 H-30 a8 8 0 0 1 -8 -8 V-12 a8 8 0 0 1 8 -8Z" class="k-green"/>${ln("M-22 -6 H22 M-22 6 H8", "s-paper", 5)}`, 0, 0.001))}
        ${G("nota", 104, 246, `<g transform="rotate(-7)">${rc(-58, -66, 116, 132, 6, "k-paper")}${te(-42, -32, 25, "8+8")}${te(-42, 2, 25, "+9 =")}${tx(4, 46, 38, "?", "", 'style="fill:#FF5A5F"')}</g>`, 0, 0.001)}
        ${G("px", 590, 170, `${rc(-140, -96, 280, 176, 20, "k-dark")}${tx(0, -52, 25, "valor do Pix", "cn-paper")}${rc(-112, -34, 224, 60, 12, "k-paper")}<text data-p="vp" x="0" y="8" text-anchor="middle" class="cn-t cn-ink" font-size="36">R$ 25</text>${G("pxe", 0, 62, tx(0, 0, 23, "valor errado", "", 'style="fill:#FF8A8D"'), 0, 0.001)}`, 0, 0.001)}
        ${[["k-blue", "reto", ""], ["k-purple", "longo", ""], ["k-teal", "black", "#A66A3F"], ["k-greendark", "coque", ""], ["k-orange", "reto", "#C98B5E"]].map(([c, h, p], i) => gente(`f${i}`, 474 + i * 61, 460, 0.98, { cor: c, cabelo: h, pele: p, corCabelo: i % 2 ? "k-ink" : "k-browndark" })).join("")}`,
      act(r, q, t) {
        const [a, b, c, d, e] = ps(q, 5), en = out3(seg(a, 0, 0.6)), suor = Math.max(seg(c, 0.3, 0.6), 0);
        set(P(r, "bal"), tr(0, -160 * (1 - en))); set(P(r, "bc"), tr(0, 180 * (1 - en))); op(P(r, "bal"), a > 0 ? 1 : 0); op(P(r, "bc"), a > 0 ? 1 : 0);
        poseBr(r, "at", 212, 330 + 200 * (1 - en), 1.1, t, { boca: d > 0.4 ? "triste" : c > 0.4 ? "oh" : b > 0.5 ? "reta" : "sorri", olha: [c > 0 && c < 1 ? -5 : 5, c > 0 ? 2 : 0], l: c > 0 ? 130 : 0, r: b > 0 ? -70 : 0, a: 1.5 * Math.sin(t / 90) * suor });
        op(P(r, "at"), a > 0 ? 1 : 0); op(P(r, "cel"), a > 0 ? 1 : 0); set(P(r, "cel"), tr(340, 366 + 200 * (1 - en), b > 0 && b < 0.9 ? 5 * Math.sin(t / 28) : 0, 1));
        for (let i = 0; i < 3; i++) { const v = seg(b, 0.1 + i * 0.22, 0.45 + i * 0.22); pop(r, `mz${i}`, [330, 268, 340][i], [244, 192, 166][i] + 4 * Math.sin(t / 240 + i), v, 0, 0.95); }
        pop(r, "nota", 104, 226, seg(c, 0, 0.45), 2 * Math.sin(t / 160), 0.94); pop(r, "px", 590, 164, seg(d, 0, 0.35), d > 0.5 && d < 0.95 ? 3 * Math.sin(t / 20) : 0);
        txt(P(r, "vp"), d > 0.5 ? "R$ 250" : d > 0.35 ? "R$ 25" : "R$ 2"); const vp = P(r, "vp"); if (vp) vp.style.fill = d > 0.5 ? "#FF5A5F" : ""; pop(r, "pxe", 0, 62, seg(d, 0.55, 0.85));
        for (let i = 0; i < 5; i++) { const v = i < 2 ? seg(a, 0.3 + i * 0.2, 0.8 + i * 0.2) : seg(e, (i - 2) * 0.18, 0.4 + (i - 2) * 0.18), x = lerp(850, 474 + i * 61, out3(v)); poseBr(r, `f${i}`, x, 460 - 6 * Math.abs(Math.sin(v * 9)) * (v < 1 ? 1 : 0), 0.98, t + i * 700, { boca: e > 0.5 ? "triste" : d > 0.3 ? "reta" : "sorri", olha: [-5, 0] }); op(P(r, `f${i}`), v > 0 ? 1 : 0); }
      },
    };

    /* o cupom: digita, soma, calcula o troco e imprime */
    cenas["balcao-cupom"] = {
      vb: VB, passos: 5, ms: [3200, 1700, 1300, 1400, 2300], sons: ["mostrar", "trocar", "numero", "moedas", "trocar"],
      svg: `${[["cupom", em(0, 0, IC.cupom, 0, 1.7)], ["Pix", `<g transform="scale(.8)">${qr(88)}</g>`], ["cardápio", em(0, 0, IC.prato, 0, 1.7)]].map(([n, ic], i) => G(`fe${i}`, 164 + i * 236, 320, `${rc(-106, -134, 212, 268, 24, "k-paper")}<rect data-p="fb${i}" x="-106" y="-134" width="212" height="268" rx="24" fill="none" class="s-orange" stroke-width="13" opacity="0"/>${cc(-74, -102, 21, "k-dark")}${tx(-74, -92, 27, i + 1, "cn-paper")}${em(0, -10, ic, 0, 1.25)}${tx(0, 108, 34, n)}`, 0, 0.001)).join("")}${G("gt", 400, 108, etq("3 ferramentas grátis", "k-greendark", "cn-paper", 40), 0, 0.001)}
        ${G("tl", 222, 280, `${rc(-182, -222, 364, 444, 22, "k-dark")}${rc(-166, -206, 332, 412, 12, "k-paper")}${rc(-166, -206, 332, 54, 12, "k-blue", AZ)}${tx(0, -170, 27, "novo cupom", "cn-paper")}
          ${[["2 pastéis", "16,00"], ["1 caldo", "9,00"]].map(([n, v], i) => `<g data-p="it${i}" opacity="0">${rc(-150, -136 + i * 62, 300, 52, 10, "k-light")}${te(-138, -102 + i * 62, 24, n)}<text x="138" y="${-102 + i * 62}" text-anchor="end" class="cn-t cn-ink" font-size="24">${v}</text></g>`).join("")}
          <g data-p="to">${rc(-150, 0, 300, 70, 14, "k-yellow")}${te(-134, 45, 28, "Total")}<text data-p="tv" x="136" y="46" text-anchor="end" class="cn-t cn-ink" font-size="36">R$ 0</text></g>
          <g data-p="tc" opacity="0">${te(-146, 108, 23, "Recebido")}<text x="146" y="108" text-anchor="end" class="cn-t cn-ink" font-size="23">R$ 50,00</text>${te(-146, 146, 27, "Troco")}<text x="146" y="146" text-anchor="end" class="cn-t" style="fill:#17875A" font-size="30">R$ 25,00</text></g>${rc(-150, 160, 300, 40, 12, "k-red", 'data-p="bi"')}${tx(0, 188, 23, "imprimir", "cn-paper")}`, 0, 0.001)}
        <g data-p="so">${sombra(588, 566, 116)}</g><clipPath id="cl-cupom"><rect x="440" y="20" width="300" height="410"/></clipPath><g clip-path="url(#cl-cupom)">${G("pa", 588, 452, `${rc(-98, 0, 196, 460, 4, "k-paper")}${tx(0, 38, 24, "PASTELARIA")}${tx(0, 66, 24, "MODELO")}${ln("M-82 84 H82", "s-ink", 2.5, 'stroke-dasharray="5 6"')}${linhaV(118, "2 pastéis", "16,00", 21, "cn-ink", 166)}${linhaV(150, "1 caldo", "9,00", 21, "cn-ink", 166)}${ln("M-82 170 H82", "s-ink", 2.5, 'stroke-dasharray="5 6"')}${linhaV(206, "TOTAL", "25,00", 23, "cn-ink", 166)}${linhaV(244, "Recebido", "50,00", 19, "cn-ink", 166)}${linhaV(272, "Troco", "25,00", 19, "cn-ink", 166)}${tx(0, 316, 21, "Volte sempre!")}`)}</g>
        ${G("im", 588, 492, impressora, 0, 1.22)}${G("mm", 588, 64, etq("papel de 80 ou 58 mm", "k-dark", "cn-paper", 21), 0, 0.001)}`,
      act(r, q, t) {
        const [z, a, b, c, d] = ps(q, 5), sai = io(seg(d, 0.18, 0.95)), vao = seg(a, 0, 0.22), um = seg(z, 0.62, 0.8);
        for (let i = 0; i < 3; i++) { pop(r, `fe${i}`, 164 + i * 236, 320 + 4 * Math.sin(t / 320 + i * 1.6) - 12 * (i ? 0 : um), seg(z, 0.04 + i * 0.09, 0.26 + i * 0.09) * (1 - vao), 0, i ? 1 - 0.08 * um : 1 + 0.07 * um); op(P(r, `fe${i}`), z > 0.04 + i * 0.09 && vao < 1 ? (i ? 1 - 0.45 * um : 1) : 0); } op(P(r, "fb0"), um); pop(r, "gt", 400, 108, seg(z, 0.2, 0.4) * (1 - vao)); op(P(r, "so"), a > 0 ? 1 : 0);
        pop(r, "tl", 222, 296, seg(a, 0.1, 0.4)); op(P(r, "im"), a > 0 ? 1 : 0);
        [0, 1].forEach((i) => { const v = out3(seg(a, 0.35 + i * 0.3, 0.6 + i * 0.3)); op(P(r, `it${i}`), v); set(P(r, `it${i}`), tr(-60 * (1 - v), 0)); });
        const n = 25 * out3(seg(b, 0.05, 0.75)); txt(P(r, "tv"), b > 0 ? `R$ ${n.toFixed(2).replace(".", ",")}` : "R$ 0"); const g = 1 + 0.06 * Math.sin(seg(b, 0.5, 1) * Math.PI); set(P(r, "to"), `translate(0 35) scale(${f(g)}) translate(0 -35)`);
        op(P(r, "tc"), seg(c, 0.05, 0.45)); set(P(r, "tc"), tr(0, 14 * (1 - seg(c, 0.05, 0.45)))); const bi = P(r, "bi"), cb = d > 0 && d < 0.18 ? "k-browndark" : "k-red"; if (bi && bi.getAttribute("class") !== cb) bi.setAttribute("class", cb);
        set(P(r, "pa"), tr(588, lerp(452, 100, sai), sai >= 1 ? 0.6 * Math.sin(t / 500) : 0)); op(P(r, "pa"), sai > 0 ? 1 : 0);
        pop(r, "mm", 588, 62, seg(d, 0.72, 1)); set(P(r, "im"), tr(588 + 330 * (1 - out3(seg(a, 0.1, 0.5))) + (sai > 0 && sai < 1 ? 1.6 * Math.sin(t / 16) : 0), 482, 0, 1.22));
      },
    };

    /* o Pix com o preço dentro do código */
    cenas["balcao-pix"] = {
      vb: VB, passos: 4, ms: [3600, 1500, 1500, 1700], sons: ["mostrar", "trocar", "certo", "mostrar"],
      svg: `${G("qr", 236, 262, `${rc(-142, -142, 284, 284, 26, "k-paper")}${qr(212)}<g data-p="mi">${rc(-62, -30, 124, 60, 14, "k-green")}${tx(0, 11, 31, "R$ 25", "cn-paper")}</g>`, 0, 0.001)}${G("eq", 236, 440, etq("o preço mora no código", "k-greendark", "cn-paper", 24), 0, 0.001)}
        ${G("et", 0, 0, `${rc(-62, -30, 124, 60, 14, "k-green")}${tx(0, 11, 31, "R$ 25", "cn-paper")}`, 0, 1, 'opacity="0"')}
        <polygon data-p="fx" points="0,0 0,0 0,0" class="k-teal" opacity="0" style="stroke:none"/>
        ${G("ce", 592, 300, celular(228, 420, `<g data-p="t1">${rc(-105, -190, 210, 384, 8, "k-ink")}${ln("M-62 -70 V-104 H-28 M62 -70 V-104 H28 M-62 42 V76 H-28 M62 42 V76 H28", "s-paper", 7)}${em(0, -14, qr(96))}</g><g data-p="t2" opacity="0">${rc(-105, -190, 210, 384, 8, "k-paper")}${rc(-105, -190, 210, 54, 8, "k-teal")}${tx(0, -154, 25, "pagar com Pix", "cn-paper", 'style="font-size:22px"')}${tx(0, -88, 21, "Pastelaria Modelo")}${rc(-88, -66, 176, 82, 14, "k-light")}${tx(0, -12, 40, "R$ 25")}${tx(0, 48, 20, "já preenchido")}${rc(-84, 96, 168, 54, 27, "k-green")}${tx(0, 131, 26, "pagar", "cn-paper")}</g>`), 0, 0.001)}${G("ok", 700, 118, certo(32), 0, 0.001)}
        ${G("pl", 236, 300, `<path d="M-128 226 L-104 186 H104 L128 226Z" class="k-browndark"/>${rc(-134, -222, 268, 416, 20, "k-teal")}${rc(-120, -208, 240, 388, 14, "k-paper")}${tx(0, -162, 29, "Pague com Pix")}${em(0, -34, qr(176))}${tx(0, 104, 23, "Pastelaria Modelo")}`, 0, 0.001)}`,
      act(r, q, t) {
        const [a, b, c, d] = ps(q, 4), dent = io(seg(a, 0.4, 0.85));
        pop(r, "qr", 236, 262, seg(a, 0, 0.35) * (1 - seg(d, 0, 0.25)), wob(seg(a, 0.8, 1), 3)); set(P(r, "et"), tr(236, lerp(60, 262, dent), 0, lerp(1.35, 1, dent))); op(P(r, "et"), a > 0.25 && dent < 1 ? 1 : 0); op(P(r, "mi"), dent >= 1 ? 1 : 0); pop(r, "eq", 236, 446, seg(a, 0.7, 1) * (1 - seg(d, 0, 0.2)));
        const en = out3(seg(b, 0, 0.45)); set(P(r, "ce"), tr(592 + 300 * (1 - en), 300, 3 * Math.sin(t / 700), 1)); op(P(r, "ce"), b > 0 ? 1 : 0);
        const fx = P(r, "fx"), y = 262 + 100 * Math.sin(t / 260); fx.setAttribute("points", `488,250 372,${f(y - 34)} 372,${f(y + 34)}`); op(fx, b > 0.4 && c < 0.12 ? 0.4 : 0);
        const v = seg(c, 0.05, 0.25); op(P(r, "t2"), v); op(P(r, "t1"), 1 - v); pop(r, "ok", 706, 112, seg(c, 0.4, 0.75));
        const pl = seg(d, 0.12, 0.55), [sx, sy] = squash(seg(d, 0.45, 0.95)); set(P(r, "pl"), tr(236, lerp(-260, 314, in2(pl)), 0, sx, sy)); op(P(r, "pl"), pl > 0 ? 1 : 0);
      },
    };

    /* o cardápio que vira pedido: abre o link, toca, e a mensagem chega somada */
    const PRATOS = [["Pastel", "8,00", `<path d="M-23 12 A23 25 0 0 1 23 12Z" class="k-gold"/>${ln("M-17 7 v4 M-9 7 v4 M0 7 v4 M9 7 v4 M17 7 v4", "s-golddark", 3)}`], ["Caldo", "9,00", `${ln("M4 -14 L12 -27", "s-red", 4)}<path d="M-15 -14 H15 L11 24 H-11Z" class="k-light"/><path d="M-13.5 -2 H13.5 L11 24 H-11Z" class="k-green" style="stroke:none"/>`], ["Coxinha", "7,00", `<path d="M0 -25 Q6 -8 17 4 A19 18 0 1 1 -17 4 Q-6 -8 0 -25Z" class="k-orange"/>${ln("M-7 8 h1 M4 2 h1 M6 13 h1", "s-golddark", 4)}`]];
    cenas["balcao-pedido"] = {
      vb: VB, passos: 5, ms: [1500, 1700, 1700, 1400, 1700], sons: ["mostrar", "adicionar", "trocar", "mostrar", "riscar"],
      svg: `${G("c1", 178, 306, celular(272, 512, `${rc(-127, -236, 254, 60, 8, "k-red")}${tx(0, -198, 27, "cardápio", "cn-paper")}${PRATOS.map(([n, v, c], i) => em(0, -122 + i * 98, `${rc(-116, -42, 232, 86, 14, "k-light")}${em(-76, 0, c, 0, 1.12)}${te(-36, -6, 21, n)}${te(-36, 23, 21, `R$ ${v}`, "cn-ink", 'opacity=".7"')}<g data-p="ad${i}">${cc(92, 18, 19, "k-red")}<text data-p="qt${i}" x="92" y="26" text-anchor="middle" class="cn-t cn-paper" font-size="23">+</text></g>`)).join("")}
          ${rc(-116, 162, 232, 58, 29, "k-green", 'data-p="bt"')}<text data-p="tt" x="0" y="199" text-anchor="middle" class="cn-t cn-paper" font-size="23">pedir</text>`), 0, 0.001)}
        ${G("lk", 178, 306, `${etq("abrir o cardápio", "k-blue", "cn-paper", 26)}`, 0, 0.001)}${G("de", 0, 0, IC.mao, -14, 1.9, 'opacity="0"')}
        ${G("c2", 604, 250, `${rc(-154, -224, 308, 420, 26, "k-dark")}${rc(-142, -204, 284, 384, 10, "k-light")}${rc(-142, -204, 284, 52, 10, "k-green")}${tx(0, -169, 25, "WhatsApp da loja", "cn-paper")}`, 0, 0.001)}
        ${G("ms", 604, 214, `<path d="M-124 -96 H110 a14 14 0 0 1 14 14 V96 a14 14 0 0 1 -14 14 H-110 a14 14 0 0 1 -14 -14Z" class="k-paper"/>${te(-108, -62, 25, "Pedido novo")}${te(-108, -26, 22, "2 pastéis")}${te(-108, 4, 22, "1 caldo")}${te(-108, 40, 27, "Total: R$ 25,00", "", 'style="fill:#17875A"')}<g data-p="en" opacity="0">${te(-108, 78, 21, "Rua das Flores, 10")}</g>`, 0, 0.001)}
        ${G("au", 604, 520, `${rc(-150, -36, 300, 72, 36, "k-paper")}${cc(-112, 0, 24, "k-green")}<path d="M-119 -11 L-101 0 L-119 11Z" class="k-paper"/>${ln(rep(14, (i) => `M${-76 + i * 12} ${-6 - 9 * Math.abs(Math.sin(i * 1.7))} V${6 + 9 * Math.abs(Math.sin(i * 1.7))} `), "s-steel", 5)}${tx(118, 8, 22, "2:00")}`, 0, 0.001)}${G("nx", 604, 520, errado(36), 0, 0.001)}`,
      act(r, q, t) {
        const [a, b, c, d, e] = ps(q, 5);
        pop(r, "lk", 178, 306, seg(a, 0, 0.25) * (1 - seg(a, 0.45, 0.6))); pop(r, "c1", 178, 306, seg(a, 0.45, 0.85));
        const toq = [[0, 0.12], [0, 0.34], [1, 0.62]], q0 = toq.filter(([i, m]) => i === 0 && b > m).length, q1 = toq.filter(([i, m]) => i === 1 && b > m).length; txt(P(r, "qt0"), q0 ? String(q0) : "+"); txt(P(r, "qt1"), q1 ? String(q1) : "+");
        const tot = q0 * 8 + q1 * 9; txt(P(r, "tt"), tot ? `pedir: R$ ${tot},00` : "pedir");
        const alvo = b < 0.48 ? [270, 214] : b < 0.85 ? [270, 312] : [214, 506], ant = b < 0.48 ? [340, 420] : b < 0.85 ? [270, 214] : [270, 312], m = b < 0.48 ? seg(b, 0, 0.12) : b < 0.85 ? seg(b, 0.44, 0.6) : seg(b, 0.85, 1);
        let ap = 0; for (const [, k] of toq) ap = Math.max(ap, Math.sin(seg(b, k - 0.04, k + 0.08) * Math.PI)); ap = Math.max(ap, Math.sin(seg(c, 0, 0.12) * Math.PI));
        set(P(r, "de"), tr(lerp(ant[0], alvo[0], io(m)), lerp(ant[1], alvo[1], io(m)), -14, 1.9 - 0.3 * ap)); op(P(r, "de"), b > 0 && c < 0.3 ? 1 : 0);
        [0, 1].forEach((i) => { const k = Math.max(...toq.filter((x) => x[0] === i).map(([, m2]) => Math.sin(seg(b, m2, m2 + 0.14) * Math.PI))); set(P(r, `ad${i}`), `translate(92 18) scale(${f(1 + 0.4 * k)}) translate(-92 -18)`); });
        pop(r, "c2", 604, 250, seg(c, 0.05, 0.4)); const v = io(seg(c, 0.3, 0.8)), o = arc(178, 480, 604, 214, 90, v); set(P(r, "ms"), tr(o.x, o.y, -10 * (1 - v), Math.max(0.001, lerp(0.25, 1, v)))); op(P(r, "ms"), v > 0 ? 1 : 0);
        op(P(r, "en"), seg(d, 0.05, 0.4)); if (d > 0) set(P(r, "ms"), tr(604, 214, 0, 1 + 0.05 * Math.sin(seg(d, 0, 0.6) * Math.PI)));
        pop(r, "au", 604, 518, seg(e, 0, 0.35)); pop(r, "nx", 604, 518, seg(e, 0.45, 0.8)); if (e > 0.5) op(P(r, "au"), 0.6);
      },
    };

    /* sem cadastro: o que o comerciante digita fica no navegador dele, e o site não recebe nada */
    cenas["balcao-privado"] = {
      vb: VB, passos: 4, ms: [2000, 2400, 2100, 2200], sons: ["riscar", "trocar", "riscar", "certo"],
      svg: `${G("no", 224, 356, `${notebook(`${rc(-82, -60, 164, 26, 5, "k-blue", AZ)}${tx(0, -41, 15, "novo cupom", "cn-paper")}`)}<g data-p="cx">${rc(-52, -16, 104, 50, 9, "k-yellow")}${rc(-58, -26, 116, 16, 6, "k-gold")}${rc(-14, 0, 28, 10, 5, "k-golddark")}</g>`, 0, 1.72, 'opacity="0"')}
        ${["2 pastéis", "R$ 25,00", "Rua das Flores"].map((n, i) => G(`da${i}`, 0, 0, `${rc(-n.length * 8 - 16, -22, n.length * 16 + 32, 44, 12, "k-paper")}${tx(0, 8, 23, n)}`, 0, 1, 'opacity="0"')).join("")}
        ${G("l1", 224, 520, etq("fica no navegador dele", "k-greendark", "cn-paper", 24), 0, 0.001)}
        ${ln("M412 330 H506", "s-gray", 9, 'data-p="fi" stroke-dasharray="3 18" opacity="0"')}
        ${G("si", 626, 318, `<g data-p="s1">${rep(3, (i) => `${rc(-88, -118 + i * 74, 176, 64, 12, "k-steel")}${rc(-72, -102 + i * 74, 78, 10, 5, "k-dark")}${rc(-72, -84 + i * 74, 50, 10, 5, "k-dark")}${cc(62, -86 + i * 74, 8, "k-green")}${cc(38, -86 + i * 74, 8, "k-gray")}`)}</g><g data-p="s0" opacity="0">${rep(3, (i) => `<rect x="-88" y="${-118 + i * 74}" width="176" height="64" rx="12" fill="none" class="s-gray" stroke-width="5" stroke-dasharray="12 10"/>`)}</g>`, 0, 1, 'opacity="0"')}${G("l2", 626, 150, etq("servidor do site", "k-dark", "cn-paper", 23), 0, 0.001)}
        ${G("mu", 459, 330, errado(38), 0, 0.001)}${G("l3", 626, 470, etq("recebe: nada", "k-red", "cn-paper", 25), 0, 0.001)}
        ${G("ct", 626, 318, `<g transform="rotate(-6)">${rc(-112, -92, 224, 184, 14, "k-paper")}${tx(0, -50, 25, "conta do mês")}${ln("M-88 -32 H88", "s-gray", 4)}${tx(0, 30, 60, "R$ 0", "", 'style="fill:#17875A"')}${tx(0, 70, 19, "sem servidor")}</g>`, 0, 0.001)}${G("ok", 724, 232, certo(32), 0, 0.001)}
        ${G("ca", 400, 296, `${rc(-196, -206, 392, 412, 22, "k-paper")}${rc(-196, -206, 392, 62, 22, "k-purple")}${tx(0, -164, 31, "crie sua conta", "cn-paper")}${["nome completo", "e-mail", "senha"].map((n, i) => `${rc(-160, -118 + i * 74, 320, 56, 12, "k-light")}${te(-140, -82 + i * 74, 23, n, "cn-ink", 'opacity=".55"')}`).join("")}${rc(-160, 116, 320, 62, 31, "k-gray")}${tx(0, 157, 28, "cadastrar", "cn-paper")}<path data-p="x1" d="M-150 -150 L150 150" fill="none" class="s-red" stroke-width="36" stroke-linecap="round" pathLength="100" opacity="0"/><path data-p="x2" d="M150 -150 L-150 150" fill="none" class="s-red" stroke-width="36" stroke-linecap="round" pathLength="100" opacity="0"/>`)}`,
      act(r, q, t) {
        const [a, b, c, d] = ps(q, 4), vai = in2(seg(b, 0, 0.22)), en = out3(seg(b, 0.1, 0.42));
        // o cadastro já está na tela; leva um X e vai embora
        set(P(r, "ca"), tr(400 + (a > 0 && a < 0.4 ? 4 * Math.sin(t / 20) : 0), 306 + 620 * vai, 26 * vai + 1.2 * Math.sin(t / 460) * (a > 0 ? 0 : 1))); op(P(r, "ca"), vai < 1 ? 1 : 0); risca(r, "x1", io(seg(a, 0, 0.22))); risca(r, "x2", io(seg(a, 0.18, 0.42)));
        set(P(r, "no"), tr(lerp(-300, 232, en), 322, 0, 1.6)); op(P(r, "no"), b > 0.1 ? 1 : 0);
        ["", "", ""].forEach((_, i) => { const v = seg(b, 0.36 + i * 0.14, 0.7 + i * 0.14), x = lerp([128, 244, 340][i], 232, in2(v)), y = lerp([134, 82, 150][i], 332, in2(v)); set(P(r, `da${i}`), tr(x, y, [-8, 4, 9][i] * (1 - v), v >= 1 ? 0.001 : lerp(1, 0.5, in2(v)) * Math.min(1, seg(b, 0.28 + i * 0.05, 0.42 + i * 0.05) * 1.2 + 0.001))); op(P(r, `da${i}`), b > 0.28 && v < 1 ? 1 : 0); });
        const [sx, sy] = squash(seg(b, 0.8, 1)); set(P(r, "cx"), `translate(0 34) scale(${f(sx)} ${f(sy)}) translate(0 -34)`); pop(r, "l1", 232, 474, seg(b, 0.72, 1));
        const es = out3(seg(c, 0, 0.3)), some0 = seg(d, 0, 0.3); set(P(r, "si"), tr(626 + 320 * (1 - es), 318)); op(P(r, "si"), c > 0 ? 1 : 0); op(P(r, "s1"), 1 - some0); op(P(r, "s0"), some0); pop(r, "l2", 626, 156, seg(c, 0.15, 0.45)); op(P(r, "fi"), seg(c, 0.25, 0.4) * (1 - 0.6 * some0)); P(r, "fi").setAttribute("stroke-dashoffset", f(-(t / 30) % 21));
        pop(r, "mu", 459, 330, seg(c, 0.42, 0.7), wob(seg(c, 0.6, 1), 9)); pop(r, "l3", 626, 474, seg(c, 0.62, 0.92));
        pop(r, "ct", 626, 318, seg(d, 0.15, 0.55), 1.5 * Math.sin(t / 460)); pop(r, "ok", 730, 222, seg(d, 0.55, 0.85));
      },
    };

    /* o preço: doze contas empilhadas de um lado, uma só do outro, e o que sobra para a dupla */
    const MES12 = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
    cenas["balcao-preco"] = {
      vb: VB, passos: 4, ms: [3400, 2000, 1600, 2600], sons: ["moedas", "certo", "mostrar", "moedas"],
      svg: `${rc(48, 524, 704, 14, 6, "k-gray", 'style="stroke:none"')}${MES12.map((m, i) => G(`c${i}`, 202, 506 - i * 33, `${rc(-128, -15, 256, 31, 7, i % 2 ? "k-paper" : "k-pink")}${te(-112, 8, 19, m)}<text x="112" y="8" text-anchor="end" class="cn-t cn-ink" font-size="20">R$ 60</text>`, 0, 1, 'opacity="0"')).join("")}
        ${G("l0", 202, 566, tx(0, 0, 25, "sistemas conhecidos"), 0, 0.001)}${G("an", 202, 84, etq("uns R$ 720 por ano", "k-red", "cn-paper", 25), 0, 0.001)}
        ${G("un", 566, 504, `${rc(-128, -17, 256, 35, 8, "k-green")}${te(-112, 9, 21, "uma vez só", "cn-paper")}<text x="112" y="10" text-anchor="end" class="cn-t cn-paper" font-size="23">R$ 39</text>`, 0, 1, 'opacity="0"')}${G("l1", 566, 566, tx(0, 0, 25, "o kit"), 0, 0.001)}
        ${G("ki", 566, 392, `${rc(-70, -48, 140, 106, 14, "k-blue")}${rc(-15, -48, 30, 106, 0, "k-yellow")}${rc(-78, -66, 156, 32, 10, "k-bluedark")}`, 0, 0.001)}
        ${G("wi", 566, 226, `${rc(-172, -50, 344, 100, 22, "k-dark")}${em(-116, 14, `${ln("M-34 -16 Q0 -46 34 -16 M-20 0 Q0 -17 20 0", "s-steel", 9)}${cc(0, 14, 7, "k-steel")}${ln("M-32 -38 L32 24", "s-red", 9)}`)}${te(-62, -6, 25, "funciona", "cn-paper")}${te(-62, 24, 25, "sem internet", "cn-paper")}`, 0, 0.001)}
        ${G("dv", 566, 160, `${rc(-186, -122, 372, 246, 24, "k-paper")}${tx(0, -84, 24, "de cada venda de R$ 39")}<g data-p="b1">${rc(-168, -62, 262, 62, 12, "k-green")}${tx(-37, -21, 28, "R$ 33 da dupla", "cn-paper")}</g><g data-p="b2">${rc(100, -62, 68, 62, 12, "k-steel")}${tx(134, -23, 24, "R$ 6", "cn-paper")}${tx(134, 26, 20, "taxa")}</g>`, 0, 0.001)}${G("d1", 0, 0, `${br("br", -46, 0, 0.52)}${ia("ia", 40, 6, 0.52)}`, 0, 0.001)}`,
      act(r, q, t) {
        const [a, b, c, d] = ps(q, 4);
        for (let i = 0; i < 12; i++) { const v = seg(a, 0.02 + i * 0.062, 0.2 + i * 0.062); set(P(r, `c${i}`), tr(202 + ((i * 7) % 5) - 2, lerp(506 - i * 33 - 230, 506 - i * 33, in2(v)), ((i * 5) % 3) - 1)); op(P(r, `c${i}`), v > 0 ? 1 : 0); }
        pop(r, "l0", 202, 566, seg(a, 0, 0.15)); pop(r, "an", 202, 86, seg(a, 0.84, 1), wob(seg(a, 0.9, 1), 4));
        const v = in2(seg(b, 0, 0.3)), [sx, sy] = squash(seg(b, 0.26, 0.6)); set(P(r, "un"), tr(566, lerp(250, 505, v), 0, sx, sy)); op(P(r, "un"), b > 0 ? 1 : 0); pop(r, "l1", 566, 566, seg(b, 0.15, 0.4)); pop(r, "ki", 566, 414, seg(b, 0.35, 0.75), wob(seg(b, 0.6, 1), 4));
        pop(r, "wi", 566, lerp(256, 256, 1), seg(c, 0, 0.45) * (1 - seg(d, 0, 0.12)));
        pop(r, "dv", 566, 172, seg(d, 0.1, 0.35)); const k = out3(seg(d, 0.35, 0.65)); set(P(r, "b1"), `translate(-168 0) scale(${f(Math.max(0.001, k))} 1) translate(168 0)`); set(P(r, "b2"), tr(0, 0, 0, 1)); op(P(r, "b2"), seg(d, 0.6, 0.72));
        const du = seg(d, 0.62, 0.92); set(P(r, "d1"), tr(530, 236 - 5 * Math.abs(Math.sin(t / 190)) * du, 0, Math.max(0.001, 1.12 * back(du)))); op(P(r, "d1"), du > 0 ? 1 : 0); poseBr(r, "br", -46, 0, 0.52, t, { r: -145, l: 145 }); poseIa(r, "ia", 40, 6, 0.52, t, { r: -145, l: 145 });
      },
    };

    /* o kit completo: uma tela só, com cupom, Pix, via da cozinha, fiado e fechamento do dia */
    const PROD = [["Pastel", "8,00"], ["Coxinha", "7,00"], ["X-salada", "15,00"], ["Caldo", "9,00"], ["Suco", "6,00"], ["Café", "4,00"]];
    const DIA = [["Dinheiro", 0.62, "k-green"], ["Pix", 0.94, "k-teal"], ["Cartão", 0.78, "k-blue"], ["Fiado", 0.22, "k-orange"]];
    cenas["balcao-kit"] = {
      vb: VB, passos: 6, ms: [1500, 1700, 1700, 1500, 1500, 2000], sons: ["mostrar", "adicionar", "trocar", "trocar", "mostrar", "numero"],
      svg: `${G("tl", 400, 252, `${rc(-352, -222, 704, 444, 22, "k-dark")}${rc(-336, -206, 672, 412, 12, "k-light", CR)}${rc(-336, -206, 672, 50, 12, "k-blue", AZ)}${te(-318, -172, 26, "Pastelaria Modelo", "cn-paper")}${rc(196, -198, 126, 34, 10, "k-paper", 'data-p="ba"')}${tx(259, -174, 20, "fechar o dia")}
          ${PROD.map(([n, v], i) => `<g data-p="pr${i}">${rc(-322 + (i % 2) * 176, -142 + Math.floor(i / 2) * 114, 166, 102, 14, "k-paper")}${te(-308 + (i % 2) * 176, -102 + Math.floor(i / 2) * 114, 25, n)}${te(-308 + (i % 2) * 176, -62 + Math.floor(i / 2) * 114, 24, `R$ ${v}`, "", 'style="fill:#D6452B"')}</g>`).join("")}
          ${rc(42, -142, 280, 334, 14, "k-paper")}${te(58, -108, 25, "Venda")}
          ${[["2 Pastel", "16,00"], ["1 Caldo", "9,00"]].map(([n, v], i) => `<g data-p="v${i}" opacity="0">${te(58, -66 + i * 38, 24, n)}<text x="306" y="${-66 + i * 38}" text-anchor="end" class="cn-t cn-ink" font-size="24">${v}</text></g>`).join("")}
          ${["Dinheiro", "Pix", "Cartão", "Fiado"].map((n, i) => `<g data-p="fp${i}">${rc(56 + (i % 2) * 130, 8 + Math.floor(i / 2) * 46, 122, 38, 10, "k-light", `data-p="fr${i}"`)}${tx(117 + (i % 2) * 130, 34 + Math.floor(i / 2) * 46, 20, n)}</g>`).join("")}
          ${rc(56, 104, 252, 36, 10, "k-yellow")}${te(68, 130, 22, "Total")}<text data-p="tt" x="298" y="131" text-anchor="end" class="cn-t cn-ink" font-size="24">R$ 0</text>${rc(56, 146, 252, 38, 10, "k-red")}${tx(182, 172, 20, "finalizar e imprimir", "cn-paper")}`, 0, 0.001)}
        ${G("din", 400, 300, `${moeda("R$", 120)}${G("dq", 128, -92, tx(0, 0, 110, "?", "", 'style="fill:#FF5A5F"'), 0, 1)}`)}${G("de", 0, 0, IC.mao, -14, 2, 'opacity="0"')}
        ${G("cu", 150, 470, `${papel(176, 206, `${tx(0, 32, 21, "cupom")}${linhaV(58, "TOTAL", "25,00", 20, "cn-ink", 146)}${em(0, 124, qr(92))}`)}`, 0, 0.001)}${G("co", 354, 470, `${papel(176, 172, `${rc(-78, 12, 156, 34, 8, "k-ink")}${tx(0, 36, 22, "COZINHA", "cn-paper")}${tx(0, 82, 25, "2 pastéis")}${tx(0, 114, 25, "1 caldo")}${tx(0, 148, 18, "sem preços", "cn-ink", 'opacity=".65"')}`)}`, 0, 0.001)}
        ${G("fi", 590, 470, `<g transform="rotate(4)">${rc(-104, 0, 208, 168, 10, "k-orange")}${rc(-94, 10, 188, 150, 6, "k-paper")}${tx(0, 42, 25, "fiado")}${ln("M-80 56 H80", "s-gray", 3)}${linhaV(90, "Seu Zé", "25,00", 23, "cn-ink", 160)}${linhaV(126, "Rita", "12,00", 23, "cn-ink", 160)}</g>`, 0, 0.001)}
        ${G("di", 400, 262, `${rc(-250, -186, 500, 372, 24, "k-paper")}${rc(-250, -186, 500, 58, 24, "k-blue", AZ)}${tx(0, -148, 30, "fechamento do dia", "cn-paper")}${DIA.map(([n, , c], i) => `${te(-222, -76 + i * 68, 27, n)}${rc(-70, -102 + i * 68, 290, 36, 10, "k-light")}<rect data-p="db${i}" x="-70" y="${-102 + i * 68}" width="0" height="36" rx="10" class="${c}"/>`).join("")}`, 0, 0.001)}`,
      act(r, q, t) {
        const [a, b, c, d, e, g] = ps(q, 6), some0 = in2(seg(a, 0, 0.2)); set(P(r, "din"), tr(400, 310 - 26 * Math.abs(Math.sin(t / 330)), 0, Math.max(0.001, 1 - some0))); op(P(r, "din"), some0 < 1 ? 1 : 0); set(P(r, "dq"), tr(140, -80, 10 * Math.sin(t / 200)));
        pop(r, "tl", 400, 252, seg(a, 0.1, 0.6));
        const TQ = [[0, 0.12], [0, 0.4], [3, 0.72]], pos = (i) => [170 + (i % 2) * 176, 176 + Math.floor(i / 2) * 114], n0 = TQ.filter(([i, m]) => i === 0 && b > m).length, n1 = b > 0.72 ? 1 : 0;
        op(P(r, "v0"), n0 ? 1 : 0); op(P(r, "v1"), n1); const l0 = P(r, "v0") && P(r, "v0").querySelectorAll("text"); if (l0) { txt(l0[0], `${n0 || 1} Pastel`); txt(l0[1], n0 > 1 ? "16,00" : "8,00"); } txt(P(r, "tt"), n0 + n1 ? `R$ ${n0 * 8 + n1 * 9},00` : "R$ 0");
        PROD.forEach((_, i) => { const k = Math.max(0, ...TQ.filter((x) => x[0] === i).map(([, m]) => Math.sin(seg(b, m, m + 0.18) * Math.PI))); set(P(r, `pr${i}`), tr(0, 4 * k, 0, 1)); op(P(r, `pr${i}`), 1 - 0.35 * k); });
        const fr = P(r, "fr1"), cf = c > 0.12 ? "k-teal" : "k-light"; if (fr && fr.getAttribute("class") !== cf) fr.setAttribute("class", cf); const fz = P(r, "fr3"), cz = e > 0.05 ? "k-orange" : "k-light"; if (fz && fz.getAttribute("class") !== cz) fz.setAttribute("class", cz);
        const PT = [[0, 560, 420], [0.1, ...pos(0)], [0.38, ...pos(0)], [0.7, ...pos(3)], [1, ...pos(3)]]; let px = 0, py = 0; for (let i = 0; i < PT.length - 1; i++) if (b >= PT[i][0]) { const m = io(seg(b, PT[i][0], PT[i + 1][0])); px = lerp(PT[i][1], PT[i + 1][1], m); py = lerp(PT[i][2], PT[i + 1][2], m); }
        if (c > 0) { const m = io(seg(c, 0, 0.12)); px = lerp(pos(3)[0], 652, m); py = lerp(pos(3)[1], 284, m); }
        const ap = Math.max(...TQ.map(([, m]) => Math.sin(seg(b, m - 0.05, m + 0.1) * Math.PI)), Math.sin(seg(c, 0.08, 0.2) * Math.PI)); set(P(r, "de"), tr(px, py + 18, -14, 2 - 0.35 * ap)); op(P(r, "de"), b > 0 && c < 0.3 ? 1 : 0);
        const rec = seg(g, 0, 0.25); [["cu", 150, c, 0.25, -4], ["co", 372, d, 0.05, 3], ["fi", 610, e, 0.1, 0]].forEach(([k, x, v, i0, ro]) => { const s0 = out3(seg(v, i0, i0 + 0.5)); set(P(r, k), tr(x, lerp(640, 392, s0) + 300 * in2(rec), ro + wob(seg(v, i0 + 0.4, 1), 3), 1)); op(P(r, k), v > i0 && rec < 1 ? 1 : 0); });
        const ba = P(r, "ba"), cb = g > 0 ? "k-yellow" : "k-paper"; if (ba && ba.getAttribute("class") !== cb) ba.setAttribute("class", cb);
        pop(r, "di", 400, 276, seg(g, 0.12, 0.45)); DIA.forEach(([, v], i) => { const el = P(r, `db${i}`); if (el) el.setAttribute("width", f(Math.max(0, 290 * v * out3(seg(g, 0.35 + i * 0.1, 0.7 + i * 0.1))))); });
      },
    };

    /* o preço mexido no caminho: o caixa compara com o cadastro, usa o certo e avisa */
    cenas["balcao-alarme"] = {
      vb: VB, passos: 4, ms: [1600, 1600, 1900, 1900], sons: ["mostrar", "riscar", "trocar", "certo"],
      svg: `${G("ce", 160, 268, celular(208, 380, `${rc(-95, -170, 190, 44, 8, "k-green")}${tx(0, -140, 22, "pedido", "cn-paper")}${te(-82, -84, 24, "2 X-salada")}${te(-82, -46, 24, "Total:")}<g data-p="p0">${rc(-84, -28, 168, 62, 12, "k-light")}${tx(0, 15, 36, "R$ 30")}</g><g data-p="p1" opacity="0">${rc(-84, -28, 168, 62, 12, "k-red")}${tx(0, 15, 36, "R$ 3", "cn-paper")}</g>${ln("M-80 66 H60 M-80 90 H20", "s-gray", 8)}`), 0, 0.001)}
        ${G("la", 0, 0, `<path d="M0 0 L8 -26 L78 -96 L98 -76 L28 -6Z" class="k-gold"/><path d="M78 -96 L90 -108 a8 8 0 0 1 12 0 L110 -100 a8 8 0 0 1 0 12 L98 -76Z" class="k-pink"/><path d="M0 0 L8 -26 L28 -6Z" class="k-skin"/>`, 0, 1, 'opacity="0"')}
        ${G("cx", 540, 268, `${rc(-216, -210, 432, 420, 22, "k-dark")}${rc(-200, -194, 400, 388, 12, "k-light", CR)}${rc(-200, -194, 400, 48, 12, "k-blue", AZ)}${tx(0, -161, 26, "caixa da loja", "cn-paper")}
          ${rc(-184, -128, 176, 176, 14, "k-paper")}${tx(-96, -96, 22, "veio no pedido")}<g data-p="v0">${tx(-104, -18, 44, "R$ 3", "", 'style="fill:#FF5A5F"')}</g>${rc(8, -128, 176, 176, 14, "k-paper")}${tx(96, -96, 22, "no cadastro")}${tx(106, -18, 44, "R$ 30")}${tx(96, 26, 20, "2 × R$ 15,00")}<g data-p="ne">${cc(0, -34, 26, "k-yellow")}${tx(0, -22, 38, "≠")}</g>
          <g data-p="fi">${rc(-184, 66, 368, 112, 16, "k-green")}${tx(0, 110, 28, "vale o preço certo:", "cn-paper")}${tx(0, 156, 42, "R$ 30,00", "cn-paper")}</g>`, 0, 0.001)}
        ${G("av", 400, 530, `${rc(-250, -36, 500, 72, 20, "k-yellow")}${em(-206, 0, IC.sino, 0, 1.5)}${tx(26, 11, 29, "Atenção: o preço foi mexido")}`, 0, 0.001)}`,
      act(r, q, t) {
        const [a, b, c, d] = ps(q, 4), troca = seg(b, 0.45, 0.6);
        pop(r, "ce", 160, 268, seg(a, 0, 0.45), b > 0.4 && b < 0.7 ? 2 * Math.sin(t / 24) : 0); op(P(r, "p0"), troca > 0.5 ? 0 : 1); op(P(r, "p1"), troca > 0.5 ? 1 : 0);
        const lx = lerp(420, 176, out3(seg(b, 0.05, 0.4))) + 28 * Math.sin(t / 42) * (b > 0.35 && b < 0.65 ? 1 : 0) + 300 * in2(seg(b, 0.72, 1)); set(P(r, "la"), tr(lx, 276 - 60 * seg(b, 0.72, 1), 0, 1.15)); op(P(r, "la"), b > 0.05 && b < 1 ? 1 : 0);
        const en = out3(seg(c, 0, 0.35)); set(P(r, "cx"), tr(540 + 460 * (1 - en), 268)); op(P(r, "cx"), c > 0 ? 1 : 0);
        const nv = seg(c, 0.4, 0.65); set(P(r, "ne"), tr(0, 0, 0, 1)); op(P(r, "ne"), nv); set(P(r, "ne"), `translate(0 -34) scale(${f(Math.max(0.001, back(nv) * (1 + 0.08 * Math.sin(t / 120))))}) translate(0 34)`);
        const fv = seg(d, 0, 0.35); set(P(r, "fi"), `translate(0 122) scale(${f(Math.max(0.001, back(fv)))}) translate(0 -122)`); op(P(r, "fi"), fv > 0 ? 1 : 0); op(P(r, "v0"), 1 - 0.65 * fv);
        pop(r, "av", 400, 536, seg(d, 0.35, 0.7), wob(seg(d, 0.55, 1), 2.5, 4));
      },
    };

    /* falta um teste que a IA não consegue fazer: ver o papel sair da impressora */
    cenas["balcao-papel"] = {
      vb: VB, passos: 5, ms: [1500, 1700, 1500, 1500, 1700], sons: ["mostrar", "rachar", "mostrar", "riscar", "certo"],
      svg: `${G("kx", 150, 176, `${rc(-92, -70, 184, 150, 14, "k-blue")}${rc(-18, -70, 36, 150, 0, "k-yellow")}${rc(-100, -92, 200, 36, 10, "k-bluedark")}${tx(-52, 26, 30, "kit", "cn-paper")}<g transform="rotate(-10)">${rc(-104, -26, 208, 58, 12, "k-red")}${tx(0, 14, 32, "em breve", "cn-paper")}</g>`, 0, 0.001)}
        ${sombra(570, 566, 170)}${G("te", 208, 420, `${rc(-160, -124, 320, 236, 20, "k-dark")}${rc(-144, -108, 288, 204, 10, "k-blue", 'style="fill:#CFE4FF;stroke:none"')}${rc(-50, 112, 100, 32, 6, "k-steel")}`)}<clipPath id="cl-vidro"><rect x="64" y="312" width="288" height="204"/></clipPath><g clip-path="url(#cl-vidro)">${ia("ia", 190, 466, 1.0)}</g>${G("vi", 208, 420, `${ln("M-120 -60 L-84 -96 M-124 -22 L-46 -100", "s-paper", 7, 'opacity=".8"')}<g data-p="tc" opacity="0">${ln("M134 -8 l16 -10 M136 12 h20 M134 32 l16 10", "s-red", 7)}</g>`)}
        ${G("im", 570, 474, impressora, 0, 1.08)}<clipPath id="cl-ppl"><rect x="440" y="20" width="260" height="408"/></clipPath><g clip-path="url(#cl-ppl)">${G("pa", 570, 428, `${rc(-80, 0, 160, 300, 4, "k-paper")}${tx(0, 34, 22, "TESTE")}${ln("M-60 54 H60 M-60 76 H40 M-60 98 H52", "s-gray", 7)}${tx(0, 150, 60, "?")}`)}</g>
        ${G("re", 512, 122, `${rc(-226, -76, 452, 150, 20, "k-paper")}${em(-176, 0, IC.escudo, 0, 1.7)}${te(-124, -22, 27, "Regra: não cobrar por")}${te(-124, 12, 27, "algo que ninguém")}${te(-124, 46, 27, "viu funcionar.")}`, 0, 0.001)}
        ${br("br", 690, 440, 1.05)}${G("ve", 570, 556, etq("esse teste é dele", "k-greendark", "cn-paper", 25), 0, 0.001)}`,
      act(r, q, t) {
        const [a, b, c, d, e] = ps(q, 5), bate = b > 0.35 && b < 1 ? Math.max(0, Math.sin((b - 0.35) * 22)) : 0;
        pop(r, "kx", 150, 180, seg(a, 0, 0.45), 1.5 * Math.sin(t / 500), 0.96);
        const en = out3(seg(b, 0, 0.35)); set(P(r, "te"), tr(208, 420 + 260 * (1 - en))); set(P(r, "vi"), tr(208, 420 + 260 * (1 - en))); op(P(r, "te"), b > 0 ? 1 : 0); op(P(r, "vi"), b > 0 ? 1 : 0);
        poseIa(r, "ia", 190 + 26 * bate, 466 + 260 * (1 - en), 1, t, { olha: [7, e > 0 ? 1 : 0], r: b > 0.3 && e < 0.3 ? -95 : -150 * seg(e, 0.5, 0.8), triste: b > 0.6 && e < 0.4 }); op(P(r, "ia"), b > 0 ? 1 : 0); op(P(r, "tc"), bate > 0.6 ? 1 : 0);
        const im = out3(seg(c, 0, 0.45)); set(P(r, "im"), tr(570 + 320 * (1 - im), 474, 0, 1.08)); op(P(r, "im"), c > 0 ? 1 : 0); set(P(r, "pa"), tr(570, lerp(430, 372, seg(c, 0.55, 1)) - 10 * Math.abs(Math.sin(t / 500)) * seg(c, 0.9, 1))); op(P(r, "pa"), c > 0.5 ? 1 : 0);
        pop(r, "re", 512, 122, seg(d, 0, 0.45)); const h = out3(seg(e, 0, 0.45)); poseBr(r, "br", 690 + 200 * (1 - h), 440, 1.05, t, { olha: [-5, 3], l: 62 * seg(e, 0.4, 0.7), r: -166 * seg(e, 0.6, 0.85) }); op(P(r, "br"), e > 0 ? 1 : 0); pop(r, "ve", 540, 562, seg(e, 0.5, 0.85));
      },
    };

    return cenas;
  });
})();
