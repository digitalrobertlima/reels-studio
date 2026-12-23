/*
 * Reels Studio — CENAS DA DUPLA (um brasileiro e uma inteligência artificial trabalhando juntos).
 * Desenhos originais do estúdio. Mesma API de cenas.js (entram por window.RS_CENA_EXTRAS).
 *
 *   dupla-bora   → o brasileiro pede ajuda, a IA responde "Bora!" e os dois batem as mãos
 *   dupla-papeis → ele confere e aprova o documento, ela digita o código
 *   dupla-refaz  → o primeiro robô sai torto, o brasileiro reprova, e a segunda versão sai caprichada
 *   dupla-zero   → o pote das vendas ainda vazio, com a primeira moeda só na imaginação
 */
(function () {
  "use strict";
  (window.RS_CENA_EXTRAS = window.RS_CENA_EXTRAS || []).push(function (K) {
    const { tr, set, op, seg, io, out3, in2, back, squash, wob, shake, f, P, floor, check, person, sparkle } = K;

    // braço: retângulo arredondado que gira no ombro (ângulo 0 = para baixo, negativo = para a direita)
    const arm = (k, x, y, cor, mao, len = 74) => `<g data-p="${k}" transform="${tr(x, y)}"><rect x="-11" y="-8" width="22" height="${len}" rx="11" class="${cor}"/><circle cx="0" cy="${len - 4}" r="13" class="${mao}"/></g>`;
    const giraBraco = (r, k, x, y, a) => set(P(r, k), tr(x, y, a));

    const BR = [185, 325, 1.25], IA = [615, 385, 1.25];
    const brasileiro = `<g data-p="brg">${person("br", "k-yellow", ...BR)}
      <g data-p="faixa" transform="${tr(BR[0], BR[1], 0, BR[2])}"><rect x="-42" y="34" width="84" height="16" class="k-green"/></g>
      ${arm("brm", BR[0] + 44, BR[1] + 22, "k-yellow", "k-skin", 82)}</g>`;
    const agente = `<g data-p="iag"><g data-p="ia" transform="${tr(...IA.slice(0, 2), 0, IA[2])}">
      <path d="M0 -92 V-74" class="s-steel" stroke-width="6" stroke-linecap="round"/><circle data-p="ia-ant" cx="0" cy="-98" r="9" class="k-yellow"/>
      <rect x="-38" y="0" width="76" height="62" rx="24" class="k-orange"/><rect x="-22" y="16" width="44" height="26" rx="10" class="k-paper" opacity=".5"/>
      <rect x="-56" y="-78" width="112" height="84" rx="32" class="k-orange"/><rect x="-44" y="-66" width="88" height="60" rx="24" class="k-dark"/>
      <g data-p="ia-eyes" transform="translate(0 -38)"><ellipse cx="-17" rx="10" ry="13" class="k-teal"/><ellipse cx="17" rx="10" ry="13" class="k-teal"/><circle cx="-13" cy="-5" r="4" class="k-paper"/><circle cx="21" cy="-5" r="4" class="k-paper"/></g>
      <path d="M-8 -18 Q0 -12 8 -18" fill="none" class="s-teal" stroke-width="3.5" stroke-linecap="round"/></g>
      ${arm("iam", IA[0] - 42, IA[1] + 16, "k-orange", "k-orange", 66)}</g>`;

    // balão de fala: (x, y) é a ponta do balão, que cresce a partir da boca
    const balao = (k, x, y, w, linhas, cor = "k-paper", tc = "cn-ink") => {
      const alt = 30 + linhas.length * 34;
      return `<g data-p="${k}" transform="${tr(x, y, 0, 0)}"><rect x="${-w / 2}" y="${-alt - 18}" width="${w}" height="${alt}" rx="20" class="${cor}"/><polygon points="-14,-20 0,0 14,-20" class="${cor}"/>
        ${linhas.map((l, i) => `<text x="0" y="${-alt + 18 + i * 34}" text-anchor="middle" class="cn-t ${tc}" font-size="28">${l}</text>`).join("")}</g>`;
    };
    // vida contínua: respiração dos dois, piscada e antena da IA
    const vida = (r, t) => {
      const b = 1 + 0.012 * Math.sin(t / 420), ph = (t % 3100) / 3100, pisca = ph > 0.95 ? 1 - Math.sin(((ph - 0.95) / 0.05) * Math.PI) * 0.9 : 1;
      set(P(r, "br"), tr(BR[0], BR[1], 0, BR[2], BR[2] * b));
      set(P(r, "ia"), tr(IA[0], IA[1] + 4 * Math.sin(t / 380), 0, IA[2]));
      set(P(r, "ia-eyes"), `translate(0 -38) scale(1 ${f(pisca)})`);
      op(P(r, "ia-ant"), 0.7 + 0.3 * Math.sin(t / 240));
    };
    const robo = (k, cor, extra) => `<g data-p="${k}" opacity="0"><rect x="-44" y="-20" width="88" height="72" rx="14" class="${cor}"/><rect x="-34" y="-84" width="68" height="56" rx="14" class="${cor}"/>
      <circle cx="-14" cy="-56" r="8" class="k-paper"/><circle cx="14" cy="-56" r="8" class="k-paper"/><circle cx="-14" cy="-56" r="4" class="k-ink"/><circle cx="14" cy="-56" r="4" class="k-ink"/>${extra}</g>`;

    return {
      "dupla-bora": {
        svg: `${floor(400, 468, 330)}${brasileiro}${agente}
          ${balao("b1", 235, 205, 330, ["Me ajuda a", "ganhar dinheiro?"])}${balao("b2", 600, 240, 170, ["Bora!"], "k-green", "cn-paper")}
          ${[0, 1, 2, 3, 4].map((i) => sparkle(`s${i}`, 400, 330)).join("")}`,
        act(r, q, t) {
          vida(r, t);
          const a = out3(seg(q, 0, 0.12)), b = seg(q, 0.3, 0.44), toque = io(seg(q, 0.66, 0.78)), hit = seg(q, 0.78, 1);
          set(P(r, "brg"), tr(-260 * (1 - a) + 74 * toque, 0));
          const [sx, sy] = squash(seg(q, 0.42, 0.58));
          set(P(r, "iag"), `${tr(280 * (1 - out3(b)) - 84 * toque, -50 * Math.abs(Math.sin(b * Math.PI * 2)))} translate(615 460) scale(${f(sx)} ${f(sy)}) translate(-615 -460)`);
          set(P(r, "b1"), tr(235, 205, wob(seg(q, 0.2, 0.4), 3), back(seg(q, 0.1, 0.2)) * (1 - seg(q, 0.62, 0.68))));
          set(P(r, "b2"), tr(600, 240, wob(seg(q, 0.58, 0.72), 4), back(seg(q, 0.5, 0.58))* (1 - seg(q, 0.7, 0.76))));
          giraBraco(r, "brm", BR[0] + 44, BR[1] + 22, -100 * toque + wob(hit, 7));
          giraBraco(r, "iam", IA[0] - 42, IA[1] + 16, 92 * toque + wob(hit, 7));
          for (let i = 0; i < 5; i++) {
            const an = -Math.PI * (0.1 + 0.2 * i), d = 100 * out3(hit);
            set(P(r, `s${i}`), tr(400 + Math.cos(an) * d, 330 + Math.sin(an) * d, 90 * hit, 1.7)); op(P(r, `s${i}`), hit > 0 ? 1 - in2(hit) : 0);
          }
        },
      },
      "dupla-papeis": {
        svg: `${floor(400, 468, 330)}${brasileiro}${agente}
          <g data-p="doc"><rect x="-52" y="-66" width="104" height="132" rx="10" class="k-paper"/>${[0, 1, 2].map((i) => `<rect x="-36" y="${-46 + i * 20}" width="${72 - i * 14}" height="8" rx="4" class="k-gray"/>`).join("")}</g>${check("ok", 330, 270, 32)}
          <g data-p="tela"><rect x="-76" y="-58" width="152" height="104" rx="12" class="k-dark"/><rect x="-92" y="46" width="184" height="14" rx="7" class="k-steel"/>
            ${[0, 1, 2, 3].map((i) => `<rect data-p="l${i}" x="${-60 + (i % 3) * 14}" y="${-42 + i * 20}" width="0" height="9" rx="4" class="${["k-teal", "k-yellow", "k-green", "k-orange"][i]}"/>`).join("")}</g>`,
        act(r, q, t) {
          vida(r, t);
          const d = seg(q, 0.02, 0.14), ap = io(seg(q, 0.36, 0.48)), c = seg(q, 0.48, 0.58), n = seg(q, 0.56, 0.68), dig = seg(q, 0.68, 0.76);
          set(P(r, "doc"), tr(330, 300, -4 + 1.5 * Math.sin(t / 600), 1.1 * back(d)));
          giraBraco(r, "brm", BR[0] + 44, BR[1] + 22, -92 * ap);
          set(P(r, "ok"), tr(330, 325, 0, back(c)));
          set(P(r, "tela"), tr(492, 398, 0, back(n)));
          giraBraco(r, "iam", IA[0] - 42, IA[1] + 16, dig * (58 + 14 * Math.sin(t / 55)));
          for (let i = 0; i < 4; i++) { const b = P(r, `l${i}`); if (b) b.setAttribute("width", f([92, 66, 58, 104][i] * seg(q, 0.7 + i * 0.07, 0.77 + i * 0.07))); }
        },
      },
      "dupla-refaz": {
        svg: `${floor(400, 468, 330)}<rect x="310" y="410" width="180" height="56" rx="10" class="k-browndark"/><rect x="298" y="398" width="204" height="20" rx="8" class="k-brown"/>
          ${robo("v1", "k-gray", `<rect x="-22" y="2" width="44" height="9" rx="4" class="k-steel"/><path d="M-44 36 L-8 24" class="s-ink" stroke-width="5"/><rect x="8" y="-92" width="34" height="13" rx="3" class="k-paper" transform="rotate(24 25 -86)"/>`)}
          ${robo("v2", "k-teal", `<path d="M0 -84 V-104" class="s-steel" stroke-width="6"/><circle cx="0" cy="-108" r="9" class="k-yellow"/><path d="M-22 4 L-17 -9 L17 -9 L22 4Z" class="k-orange"/><rect x="-18" y="4" width="36" height="30" rx="3" class="k-paper"/><rect x="-6" y="14" width="12" height="20" rx="2" class="k-browndark"/>`)}
          ${brasileiro}${agente}
          ${balao("b1", 215, 205, 250, ["Tá amador!"])}${balao("b2", 600, 240, 250, ["Refazendo..."], "k-dark", "cn-paper")}
          ${[0, 1, 2, 3].map((i) => `<circle data-p="p${i}" r="24" class="k-light" opacity="0"/>`).join("")}
          ${check("ok", 505, 215, 34)}${[0, 1, 2].map((i) => sparkle(`s${i}`, [310, 490, 400][i], [270, 330, 175][i], 1.7)).join("")}`,
        act(r, q, t) {
          vida(r, t);
          // o robô torto fica em cena enquanto a voz o apresenta; a bronca e a reforma caem em "amador" e "refez"
          const de = [0, 0.15, 0.52, 0.7, 0.8, 0.92, 1], para = [0, 0.15, 0.2, 0.46, 0.64, 0.86, 1];
          const i0 = Math.max(0, de.findIndex((v, i) => i > 0 && q <= v) - 1);
          q = para[i0] + (para[i0 + 1] - para[i0]) * seg(q, de[i0], de[i0 + 1]);
          const e = seg(q, 0.02, 0.12), sai = seg(q, 0.46, 0.54), n = seg(q, 0.62, 0.72);
          set(P(r, "v1"), tr(400, 346, -9 + 3 * Math.sin(t / 130), back(e) * (1 - sai)*1.1)); op(P(r, "v1"), e > 0 && sai < 1 ? 1 : 0);
          set(P(r, "v2"), tr(400, 340 - 5 * Math.abs(Math.sin(t / 260)) * seg(q, 0.74, 0.8), wob(seg(q, 0.72, 0.9), 5), 1.2 * back(n))); op(P(r, "v2"), n > 0 ? 1 : 0);
          set(P(r, "b1"), tr(215, 205, wob(seg(q, 0.28, 0.42), 4), back(seg(q, 0.2, 0.28)) * (1 - seg(q, 0.48, 0.53))));
          set(P(r, "b2"), tr(600, 240, 0, back(seg(q, 0.44, 0.52)) * (1 - seg(q, 0.7, 0.75))));
          giraBraco(r, "brm", BR[0] + 44, BR[1] + 22, -95 * io(seg(q, 0.2, 0.28)) * (1 - io(seg(q, 0.5, 0.58))) - 150 * io(seg(q, 0.76, 0.84)));
          const obra = seg(q, 0.46, 0.52) * (1 - seg(q, 0.68, 0.74));
          giraBraco(r, "iam", IA[0] - 42, IA[1] + 16, obra * (100 + 28 * Math.sin(t / 60)));
          for (let i = 0; i < 4; i++) {
            const c = seg(q, 0.46 + i * 0.03, 0.68 + i * 0.02), an = i * 1.7 + 0.4;
            set(P(r, `p${i}`), tr(400 + Math.cos(an) * 74 * out3(c), 330 - Math.abs(Math.sin(an)) * 70 * out3(c), 0, 0.8 + 1.3 * c)); op(P(r, `p${i}`), c > 0 ? 0.85 * (1 - c) : 0);
          }
          set(P(r, "ok"), tr(505, 215, 0, back(seg(q, 0.78, 0.86))));
          for (let i = 0; i < 3; i++) op(P(r, `s${i}`), seg(q, 0.74, 0.8) * (0.5 + 0.5 * Math.sin(t / 150 + i * 2)));
        },
      },
      "dupla-zero": {
        svg: `${floor(400, 468, 330)}${brasileiro}${agente}
          <g data-p="pote"><rect x="318" y="262" width="164" height="200" rx="28" class="k-paper" opacity=".55"/><rect x="318" y="262" width="164" height="200" rx="28" fill="none" class="s-steel" stroke-width="7"/>
            <rect x="308" y="246" width="184" height="24" rx="10" class="k-steel"/><rect x="340" y="336" width="120" height="70" rx="10" class="k-dark"/><text x="400" y="385" text-anchor="middle" class="cn-t cn-paper" font-size="38">US$ 0</text></g>
          <g data-p="sonho" opacity="0"><circle r="40" class="k-gold"/><circle r="29" class="k-golddark" opacity=".45"/><text y="13" text-anchor="middle" class="cn-t cn-ink" font-size="38">?</text></g>`,
        act(r, q, t) {
          vida(r, t);
          const e = seg(q, 0, 0.16), s = seg(q, 0.45, 0.6);
          set(P(r, "pote"), `translate(${f(shake(seg(q, 0.14, 0.3), 5))} 0) translate(400 462) scale(${f(Math.max(0.001, back(e)))}) translate(-400 -462)`);
          set(P(r, "sonho"), tr(400, 165 + 10 * Math.sin(t / 330), 10 * Math.sin(t / 500), 0.6 + 0.4 * back(s))); op(P(r, "sonho"), s * (0.55 + 0.2 * Math.sin(t / 300)));
          giraBraco(r, "brm", BR[0] + 44, BR[1] + 22, -125 * io(seg(q, 0.55, 0.7)));
          giraBraco(r, "iam", IA[0] - 42, IA[1] + 16, 130 * io(seg(q, 0.6, 0.75)));
        },
      },
    };
  });
})();
