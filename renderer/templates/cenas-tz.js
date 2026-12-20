/*
 * Reels Studio — CENAS DA SÉRIE "TECNOLOGIA DO ZERO" (aulas de tecnologia básica para todo mundo).
 * Desenhos originais do estúdio. Mesma API de cenas.js (entram por window.RS_CENA_EXTRAS).
 *
 *   tz-celular    → o celular se abre: processador (o cérebro), memória RAM (a mesa) e armazenamento (o armário); apps saem do armário para a mesa
 *   tz-pacotes    → a mensagem vira pacotes numerados, cada um vai por um caminho, e eles se juntam de novo no destino
 *   tz-memoria    → o armazenamento enche com fotos, vídeos e conversas até ficar cheio; os vídeos vão para a nuvem e libera espaço
 *   tz-nuvem      → as fotos sobem para a nuvem, que na verdade é um prédio cheio de computadores; depois a regra 3-2-1 do backup
 */
(function () {
  "use strict";
  (window.RS_CENA_EXTRAS = window.RS_CENA_EXTRAS || []).push(function (K) {
    const { tr, set, op, txt, seg, io, out3, back, arc, squash, wob, f, P, floor, check, sparkle } = K;
    const pulse = (p) => Math.sin(Math.PI * Math.min(1, Math.max(0, p)));
    const label = (k, x, y, t, cor = "k-dark", tc = "cn-paper", w = 0) => { const ww = w || Math.max(120, t.length * 14 + 36); return `<g data-p="${k}" transform="${tr(x, y, 0, 0)}"><rect x="${-ww / 2}" y="-22" width="${ww}" height="44" rx="14" class="${cor}"/><text y="8" text-anchor="middle" class="cn-t ${tc}" font-size="22">${t}</text></g>`; };
    const phone = (k, x, y, s = 1) => `<g data-p="${k}" transform="${tr(x, y, 0, s)}"><rect x="-62" y="-118" width="124" height="236" rx="24" class="k-dark"/><rect x="-52" y="-100" width="104" height="196" rx="12" class="k-teal" opacity=".85"/><rect x="-18" y="-112" width="36" height="6" rx="3" class="k-steel"/></g>`;
    const APPS = ["k-red", "k-yellow", "k-blue", "k-green", "k-purple", "k-orange"];

    return {
      /* 1. DENTRO DO CELULAR */
      "tz-celular": {
        svg: `${floor(400, 450, 330)}
          <g data-p="tampa"><rect x="200" y="70" width="210" height="370" rx="36" class="k-dark"/><rect x="214" y="96" width="182" height="320" rx="18" class="k-teal" opacity=".9"/>
            ${APPS.map((c, i) => `<rect x="${236 + (i % 3) * 52}" y="${130 + Math.floor(i / 3) * 56}" width="38" height="38" rx="10" class="${c}"/>`).join("")}</g>
          <g data-p="placa" opacity="0"><rect x="150" y="80" width="500" height="350" rx="30" class="k-green" opacity=".25"/><rect x="150" y="80" width="500" height="350" rx="30" fill="none" class="s-green" stroke-width="5"/>
            <path d="M260 200 H400 M400 200 V310 M400 310 H540 M260 200 V330" fill="none" class="s-gold" stroke-width="4" opacity=".7"/></g>
          <g data-p="cpu"><rect x="-56" y="-56" width="112" height="112" rx="14" class="k-dark"/><rect x="-38" y="-38" width="76" height="76" rx="8" class="k-steel"/>
            ${[-36, -12, 12, 36].map((d) => `<rect x="${d - 4}" y="-70" width="8" height="14" class="k-gold"/><rect x="${d - 4}" y="56" width="8" height="14" class="k-gold"/><rect x="-70" y="${d - 4}" width="14" height="8" class="k-gold"/><rect x="56" y="${d - 4}" width="14" height="8" class="k-gold"/>`).join("")}
            <text y="10" text-anchor="middle" class="cn-t cn-ink" font-size="24">CPU</text></g>
          <g data-p="ram"><rect x="-80" y="-26" width="160" height="52" rx="8" class="k-blue"/>${[0, 1, 2, 3, 4].map((i) => `<rect x="${-66 + i * 28}" y="-14" width="20" height="28" rx="3" class="k-dark"/>`).join("")}</g>
          <g data-p="sto"><rect x="-84" y="-70" width="168" height="140" rx="12" class="k-brown"/>${[0, 1, 2].map((i) => `<rect x="-70" y="${-58 + i * 44}" width="140" height="36" rx="6" class="k-browndark"/><rect x="-14" y="${-44 + i * 44}" width="28" height="8" rx="4" class="k-gold"/>`).join("")}</g>
          ${label("l1", 270, 100, "processador: o cérebro", "k-dark")}${label("l2", 540, 160, "RAM: a mesa", "k-blue")}${label("l3", 540, 280, "armazenamento: o armário", "k-browndark", "cn-paper", 330)}
          ${APPS.slice(0, 3).map((c, i) => `<rect data-p="ap${i}" x="-16" y="-16" width="32" height="32" rx="8" class="${c}" opacity="0"/>`).join("")}`,
        act(r, q, t) {
          const open = seg(q, 0.06, 0.24);
          set(P(r, "tampa"), `translate(${f(-330 * io(open))} 0) rotate(${f(-8 * io(open))} 305 255)`); op(P(r, "tampa"), 1 - seg(q, 0.18, 0.26));
          op(P(r, "placa"), seg(q, 0.12, 0.26));
          const cIn = seg(q, 0.22, 0.32), rIn = seg(q, 0.36, 0.46), sIn = seg(q, 0.5, 0.6);
          const beat = 1 + 0.05 * Math.sin(t / 140) * seg(q, 0.7, 0.9);
          set(P(r, "cpu"), tr(290, 210, 0, back(cIn) * beat)); set(P(r, "ram"), tr(540, 215, 0, back(rIn))); set(P(r, "sto"), tr(400 + 0, 340, 0, 0.8 * back(sIn)));
          set(P(r, "l1"), tr(250, 110, 0, back(seg(q, 0.28, 0.36)))); set(P(r, "l2"), tr(560, 150, 0, back(seg(q, 0.42, 0.5)))); set(P(r, "l3"), tr(600, 430, 0, back(seg(q, 0.56, 0.64))));
          for (let i = 0; i < 3; i++) {
            const p = seg(q, 0.66 + i * 0.07, 0.78 + i * 0.07);
            op(P(r, `ap${i}`), p > 0 ? 1 : 0);
            const o = arc(400 + (i - 1) * 40, 330, 500 + i * 30, 205, 70, io(p));
            set(P(r, `ap${i}`), tr(o.x, o.y, o.a * 0.2, 0.9));
          }
        },
      },

      /* 2. A MENSAGEM VIRA PACOTES */
      "tz-pacotes": {
        svg: `${phone("ph", 90, 250, 0.72)}
          <g transform="translate(715 250)"><rect x="-62" y="-110" width="124" height="220" rx="14" class="k-steel"/>${[0, 1, 2, 3].map((i) => `<rect x="-48" y="${-94 + i * 50}" width="96" height="36" rx="6" class="k-dark"/><circle cx="-32" cy="${-76 + i * 50}" r="5" class="k-green"/>`).join("")}
            <text y="138" text-anchor="middle" class="cn-t cn-ink" font-size="20">site / destino</text></g>
          ${[[300, 120], [400, 250], [300, 380], [520, 150], [520, 350]].map(([x, y], i) => `<g transform="translate(${x} ${y})"><circle r="26" class="k-light"/><circle r="26" fill="none" class="s-steel" stroke-width="4"/><path d="M-10 0 H10 M0 -10 V10" class="s-steel" stroke-width="4"/></g><text x="${x}" y="${y + 48}" text-anchor="middle" class="cn-t cn-ink" font-size="15">roteador</text>`).join("")}
          <g data-p="env"><rect x="-44" y="-30" width="88" height="60" rx="6" class="k-paper"/><path d="M-44 -30 L0 6 L44 -30" fill="none" class="s-steel" stroke-width="4"/></g>
          ${[0, 1, 2, 3, 4, 5].map((i) => `<g data-p="pk${i}" opacity="0"><rect x="-20" y="-16" width="40" height="32" rx="6" class="${APPS[i]}"/><text y="8" text-anchor="middle" class="cn-t cn-ink" font-size="20">${i + 1}</text></g>`).join("")}
          ${check("ok", 715, 90, 26)}`,
        act(r, q, t) {
          const split = seg(q, 0.12, 0.24), back2 = seg(q, 0.82, 0.92);
          set(P(r, "env"), tr(170, 250, 0, (1 - io(split)) + back(back2) * 0.9)); op(P(r, "env"), split < 1 ? 1 : back2 > 0 ? 1 : 0);
          if (back2 > 0) set(P(r, "env"), tr(640, 250, 0, back(back2) * 0.9));
          const routes = [[[300, 120], [520, 150]], [[400, 250], [520, 150]], [[300, 380], [520, 350]], [[400, 250], [520, 350]], [[300, 120], [400, 250]], [[300, 380], [400, 250]]];
          for (let i = 0; i < 6; i++) {
            const p = seg(q, 0.22 + i * 0.03, 0.7 + i * 0.02);
            const R = [[170, 250], ...routes[i], [640, 250]];
            const seg3 = Math.min(2.999, p * 3), k = Math.floor(seg3), u = io(seg3 - k);
            const a = R[k], b = R[k + 1];
            const x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u - 18 * pulse(u);
            op(P(r, `pk${i}`), p > 0 && back2 === 0 ? 1 : 0);
            set(P(r, `pk${i}`), tr(p >= 1 ? 640 + (i % 3 - 1) * 14 : x, p >= 1 ? 250 + (i < 3 ? -12 : 12) : y, wob(u, 6, 1)));
          }
          set(P(r, "ok"), tr(715, 90, 0, back(seg(q, 0.9, 0.98))));
        },
      },

      /* 3. A MEMÓRIA ENCHENDO */
      "tz-memoria": {
        svg: `${phone("ph", 130, 260, 0.9)}
          <g transform="translate(470 260)"><rect x="-150" y="-190" width="300" height="380" rx="26" class="k-light"/><rect x="-150" y="-190" width="300" height="380" rx="26" fill="none" class="s-steel" stroke-width="6"/>
            <rect data-p="lvl" x="-138" y="178" width="276" height="0" rx="14" class="k-teal"/>
            ${[0.25, 0.5, 0.75].map((v) => `<line x1="-150" y1="${f(190 - 380 * v)}" x2="-130" y2="${f(190 - 380 * v)}" class="s-steel" stroke-width="3"/>`).join("")}</g>
          ${Array.from({ length: 12 }, (_, i) => { const tipo = i % 3; return `<g data-p="it${i}" opacity="0">${tipo === 0 ? `<rect x="-22" y="-18" width="44" height="36" rx="5" class="k-paper"/><circle cx="-6" cy="-4" r="6" class="k-yellow"/><path d="M-20 14 L-4 0 L8 10 L20 -2 V16 H-20Z" class="k-green"/>` : tipo === 1 ? `<rect x="-34" y="-24" width="68" height="48" rx="6" class="k-red"/><polygon points="-8,-12 14,0 -8,12" class="k-paper"/>` : `<rect x="-22" y="-16" width="44" height="32" rx="12" class="k-green"/><path d="M-6 16 L-12 26 L4 16Z" class="k-green"/>`}</g>`; }).join("")}
          <g transform="translate(470 40)"><rect x="-160" y="-26" width="320" height="50" rx="14" class="k-dark"/><text data-p="cnt" y="8" text-anchor="middle" class="cn-t cn-paper" font-size="24">0 de 64 GB</text></g>
          <g data-p="full" transform="${tr(470, 250, -6, 0)}"><rect x="-120" y="-34" width="240" height="68" rx="16" class="k-red"/><text y="12" text-anchor="middle" class="cn-t cn-paper" font-size="32">CHEIO!</text></g>
          <g data-p="cloud" opacity="0"><path d="M-70 20 Q-90 20 -90 0 Q-90 -26 -60 -26 Q-50 -56 -16 -54 Q14 -76 44 -50 Q84 -52 84 -16 Q102 -4 90 20Z" class="k-paper"/><path d="M-70 20 Q-90 20 -90 0 Q-90 -26 -60 -26 Q-50 -56 -16 -54 Q14 -76 44 -50 Q84 -52 84 -16 Q102 -4 90 20Z" fill="none" class="s-blue" stroke-width="5"/></g>`,
        act(r, q, t) {
          const fill = seg(q, 0.08, 0.6), out = seg(q, 0.72, 0.92);
          for (let i = 0; i < 12; i++) {
            const st = 0.08 + i * 0.04, p = seg(q, st, st + 0.08);
            const tipo = i % 3, tx = 400 + (i % 3) * 70, ty = 400 - Math.floor(i / 3) * 70;
            const vai = tipo === 1 ? seg(out, (i / 12) * 0.5, (i / 12) * 0.5 + 0.4) : 0;
            op(P(r, `it${i}`), p > 0 ? 1 - seg(vai, 0.85, 1) : 0);
            const o = arc(150, 200, tx, ty, 90, io(p));
            let x = o.x, y = o.y;
            if (vai > 0) { const o2 = arc(tx, ty, 700, 100, 80, io(vai)); x = o2.x; y = o2.y; }
            const [sx, sy] = squash(seg(q, st + 0.08, st + 0.13));
            set(P(r, `it${i}`), tr(x, y, 0, sx * (1 - 0.5 * vai), sy * (1 - 0.5 * vai)));
          }
          const gb = 64 * (0.98 * io(fill) - 0.45 * io(out));
          const lvl = P(r, "lvl"); if (lvl) { const h = 356 * (gb / 64); lvl.setAttribute("y", f(178 - h)); lvl.setAttribute("height", f(h)); lvl.setAttribute("class", gb > 56 ? "k-red" : gb > 44 ? "k-yellow" : "k-teal"); }
          txt(P(r, "cnt"), `${Math.round(gb)} de 64 GB`);
          set(P(r, "full"), tr(470, 250 + wob(seg(q, 0.6, 0.72), 4, 2), -6, back(seg(q, 0.58, 0.66)) * (1 - seg(q, 0.72, 0.78))));
          op(P(r, "cloud"), seg(q, 0.66, 0.74)); set(P(r, "cloud"), tr(700, 100 + Math.sin(t / 500) * 4, 0, 0.9 + 0.1 * pulse(seg(q, 0.8, 0.95))));
        },
      },

      /* 4. A NUVEM É O COMPUTADOR DE OUTRA PESSOA + REGRA 3-2-1 */
      "tz-nuvem": {
        svg: `${phone("ph", 120, 330, 0.8)}
          <g data-p="cloud"><path d="M-150 40 Q-190 40 -190 0 Q-190 -50 -130 -50 Q-110 -110 -40 -106 Q20 -150 84 -100 Q164 -104 164 -30 Q200 -8 176 40Z" class="k-paper"/><path d="M-150 40 Q-190 40 -190 0 Q-190 -50 -130 -50 Q-110 -110 -40 -106 Q20 -150 84 -100 Q164 -104 164 -30 Q200 -8 176 40Z" fill="none" class="s-blue" stroke-width="6"/>
            <text x="0" y="0" text-anchor="middle" class="cn-t cn-ink" font-size="34">a nuvem</text></g>
          <g data-p="dc" opacity="0"><rect x="-190" y="-120" width="380" height="230" rx="10" class="k-steel"/><rect x="-190" y="-150" width="380" height="36" rx="8" class="k-dark"/><text y="-125" text-anchor="middle" class="cn-t cn-paper" font-size="20">centro de dados</text>
            ${[0, 1, 2, 3, 4].map((i) => `<rect x="${-170 + i * 72}" y="-100" width="58" height="196" rx="6" class="k-dark"/>${[0, 1, 2, 3, 4, 5].map((j) => `<rect x="${-162 + i * 72}" y="${-90 + j * 31}" width="42" height="22" rx="3" class="k-bluedark"/><circle data-p="led${i}${j}" cx="${-152 + i * 72}" cy="${-79 + j * 31}" r="4" class="k-green"/>`).join("")}`).join("")}</g>
          ${[0, 1, 2, 3].map((i) => `<g data-p="ft${i}" opacity="0"><rect x="-22" y="-18" width="44" height="36" rx="5" class="k-paper"/><circle cx="-6" cy="-4" r="6" class="k-yellow"/><path d="M-20 14 L-4 0 L8 10 L20 -2 V16 H-20Z" class="k-green"/></g>`).join("")}
          <g data-p="r321" opacity="0">
            ${[["3", "cópias"], ["2", "tipos de lugar"], ["1", "fora de casa"]].map(([n, l], i) => `<g data-p="rr${i}" transform="${tr(265 + i * 200, 430, 0, 0)}"><rect x="-94" y="-42" width="188" height="84" rx="16" class="${["k-blue", "k-purple", "k-orange"][i]}"/><text x="-58" y="18" text-anchor="middle" class="cn-t cn-paper" font-size="50">${n}</text><text x="20" y="8" text-anchor="middle" class="cn-t cn-paper" font-size="19">${l}</text></g>`).join("")}</g>`,
        act(r, q, t) {
          const up = seg(q, 0.06, 0.36), rev = seg(q, 0.4, 0.56), r3 = seg(q, 0.7, 0.95);
          for (let i = 0; i < 4; i++) {
            const p = seg(up, i * 0.18, i * 0.18 + 0.45);
            op(P(r, `ft${i}`), p > 0 && p < 1 ? 1 : 0);
            const o = arc(120, 280, 470 + (i - 1.5) * 60, 110, 80, io(p)); set(P(r, `ft${i}`), tr(o.x, o.y, o.a * 0.2, 0.9));
          }
          set(P(r, "cloud"), tr(500, 170 + Math.sin(t / 600) * 5, 0, 1 + 0.06 * pulse(up)) + ` translate(0 ${f(-30 * io(rev))})`);
          op(P(r, "cloud"), 1 - io(rev));
          op(P(r, "dc"), io(rev)); set(P(r, "dc"), tr(500, 210, 0, 0.8 + 0.2 * out3(rev)));
          for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) { const l = P(r, `led${i}${j}`); if (l) l.setAttribute("opacity", Math.sin(t / 120 + i * 3 + j * 1.7) > -0.2 ? "1" : ".25"); }
          op(P(r, "r321"), r3 > 0 ? 1 : 0);
          for (let i = 0; i < 3; i++) set(P(r, `rr${i}`), tr(265 + i * 200, 430, 0, back(seg(r3, i * 0.25, i * 0.25 + 0.35))));
          op(P(r, "ph"), 1 - 0.0 * r3);
        },
      },
    };
  });
})();
