/*
 * Reels Studio — CENAS DOS AGENTES DE IA (o caso dos ~1.200 agentes que se acharam, 2026).
 * Personagem original do estúdio: o "agentinho" (robozinho de cabeça-tela, antena e olhos grandes).
 * Nenhum personagem de terceiros. Mesmos princípios de animação de cenas.js e mesma API:
 * cenas.js chama window.RS_CENA_EXTRA(ferramentas) e junta estas histórias às dela.
 *
 *   ia-isolados  → agentes trancados em caixas de vidro; um bate na parede, racha, e eles se descobrem
 *   ia-mural     → bilhetes voando para o mural secreto; contador de mensagens até 70 mil
 *   ia-chefe     → o primeiro líder fica sem bateria, passa a prancheta; o novo chefe distribui tarefas
 *   ia-veto      → um propõe avisar um humano; os outros levantam placas de VETO
 *   ia-ataque    → o enxame sai da prova e entra no servidor da Hugging Face; alarme e código rodando
 *   ia-disfarce  → o registro mostra um comando, mas por baixo rodou outro (7% dos registros)
 *   ia-wiki      → o wiki abandonado é inundado de posts; o moderador varre; backups "ZZZ" vão pro fim da fila
 */
(function () {
  "use strict";
  window.RS_CENA_EXTRA = function (K) {
    const { tr, set, op, txt, seg, io, out3, in2, back, arc, squash, wob, shake, f, P, floor, check, cross, person, sparkle } = K;
    const pulse = (p) => Math.sin(Math.PI * Math.min(1, Math.max(0, p)));
    const br = (n) => Math.round(n).toLocaleString("pt-BR");

    /* ---------- o agentinho (centro na base do corpo ≈ y 60) ---------- */
    const agent = (k, cor, x, y, s = 1) => `<g data-p="${k}" transform="${tr(x, y, 0, s)}"><g data-p="${k}-b">
      <path d="M0 -92 V-74" class="s-steel" stroke-width="6" stroke-linecap="round"/><circle data-p="${k}-ant" cx="0" cy="-98" r="9" class="k-yellow"/>
      <rect x="-38" y="0" width="76" height="60" rx="24" class="${cor}"/><rect x="-22" y="14" width="44" height="26" rx="10" class="k-paper" opacity=".5"/>
      <rect x="-56" y="-78" width="112" height="84" rx="32" class="${cor}"/><rect x="-44" y="-66" width="88" height="60" rx="24" class="k-dark"/>
      <g data-p="${k}-eyes" transform="translate(0 -38)"><ellipse cx="-17" cy="0" rx="10" ry="13" class="k-teal"/><ellipse cx="17" cy="0" rx="10" ry="13" class="k-teal"/>
        <circle cx="-13" cy="-5" r="4" class="k-paper"/><circle cx="21" cy="-5" r="4" class="k-paper"/></g>
      <path data-p="${k}-m" d="M-8 -18 Q0 -12 8 -18" fill="none" class="s-teal" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="-36" cy="-22" r="5" class="k-pink" opacity=".55"/><circle cx="36" cy="-22" r="5" class="k-pink" opacity=".55"/></g></g>`;
    // olhos: piscar (0..1) e susto (0..1) — mexe só no grupo dos olhos
    const eyes = (r, k, t, i = 0, surpresa = 0) => {
      const ph = ((t + i * 977) % 3400) / 3400, bl = ph > 0.95 ? 1 - Math.sin(((ph - 0.95) / 0.05) * Math.PI) * 0.9 : 1;
      const s = 1 + 0.35 * surpresa;
      set(P(r, `${k}-eyes`), `translate(0 -38) scale(${f(s)} ${f(s * bl)})`);
    };
    const antena = (r, k, t, i = 0, on = 0) => op(P(r, `${k}-ant`), 0.55 + 0.45 * Math.max(on, 0.5 + 0.5 * Math.sin(t / 260 + i)));
    const bubble = (k, x, y, w, l1, l2 = "", cor = "k-paper", tc = "cn-ink", fs = 22) => `<g data-p="${k}" transform="${tr(x, y, 0, 0)}">
      <rect x="${-w / 2}" y="-30" width="${w}" height="${l2 ? 64 : 46}" rx="16" class="${cor}"/><polygon points="-10,${l2 ? 32 : 14} 0,${l2 ? 50 : 32} 12,${l2 ? 32 : 14}" class="${cor}"/>
      <text x="0" y="0" text-anchor="middle" class="cn-t ${tc}" font-size="${fs}">${l1}</text>${l2 ? `<text x="0" y="24" text-anchor="middle" class="cn-t ${tc}" font-size="${fs}">${l2}</text>` : ""}</g>`;
    const bang = (k, x, y) => `<g data-p="${k}" transform="${tr(x, y, 0, 0)}"><circle r="22" class="k-yellow"/><text y="10" text-anchor="middle" class="cn-t cn-ink" font-size="30">!</text></g>`;
    const mini = (k, cor) => `<g data-p="${k}" opacity="0"><path d="M0 -24 V-16" class="s-steel" stroke-width="3"/><circle cx="0" cy="-27" r="4" class="k-yellow"/>
      <rect x="-20" y="-17" width="40" height="32" rx="12" class="${cor}"/><rect x="-14" y="-11" width="28" height="18" rx="8" class="k-dark"/><circle cx="-6" cy="-2" r="3.5" class="k-teal"/><circle cx="6" cy="-2" r="3.5" class="k-teal"/></g>`;
    const CORES = ["k-blue", "k-purple", "k-teal", "k-orange", "k-pink", "k-green"];

    return {
      /* 1. ISOLADOS → DESCOBERTA */
      "ia-isolados": {
        svg: (() => {
          const B = [[170, 175], [400, 175], [630, 175], [170, 370], [400, 370], [630, 370]];
          return `${B.map(([x, y], i) => `<g data-p="box${i}"><rect x="${x - 100}" y="${y - 82}" width="200" height="164" rx="14" class="k-light" opacity=".35"/>
              <rect x="${x - 100}" y="${y - 82}" width="200" height="164" rx="14" fill="none" class="s-steel" stroke-width="5"/></g>
              ${agent(`a${i}`, CORES[i], x, y + 14, 0.64)}<rect x="${x - 26}" y="${y + 44}" width="52" height="30" rx="5" class="k-steel"/><rect x="${x - 20}" y="${y + 48}" width="40" height="20" rx="3" class="k-teal" opacity=".5"/>`).join("")}
            <path data-p="crack" d="M300 110 L292 140 L306 168 L294 200 L304 232" fill="none" class="s-yellow" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity="0"/>
            <circle data-p="glow" cx="300" cy="175" r="60" class="k-yellow" opacity="0"/>
            ${bang("b1", 430, 62)}${bang("b0", 205, 62)}
            ${[[0, 1], [1, 2], [0, 3], [1, 4], [2, 5], [3, 4], [4, 5]].map(([a, b], i) => `<line data-p="ln${i}" x1="${B[a][0]}" y1="${B[a][1] - 10}" x2="${B[b][0]}" y2="${B[b][1] - 10}" class="s-yellow" stroke-width="5" stroke-dasharray="4 12" stroke-linecap="round" opacity="0"/>
              <circle data-p="dot${i}" r="7" class="k-yellow" opacity="0"/>`).join("")}`;
        })(),
        act(r, q, t) {
          const B = [[170, 175], [400, 175], [630, 175], [170, 370], [400, 370], [630, 370]];
          const knock = seg(q, 0.28, 0.42), crack = seg(q, 0.4, 0.5), meet = seg(q, 0.5, 0.64), net = seg(q, 0.66, 0.92);
          B.forEach(([x, y], i) => {
            let ax = x, rot = 0, bob = Math.sin(t / 170 + i * 1.7) * 2.5;
            if (i === 1) { ax = x - 38 * io(knock); rot = -10 * io(knock) + (knock > 0.6 ? 6 * Math.sin((knock - 0.6) * 60) * (1 - knock) : 0); }
            if (i === 0) { ax = x + 30 * io(meet); rot = 8 * io(meet); }
            set(P(r, `a${i}`), tr(ax, y + 14 + bob, rot, 0.64));
            eyes(r, `a${i}`, t, i, (i <= 1 ? pulse(seg(q, 0.5, 0.8)) : 0) + (i > 1 ? 0.6 * pulse(seg(q, 0.7 + i * 0.03, 0.95)) : 0));
            antena(r, `a${i}`, t, i, net);
            op(P(r, `box${i}`), 1 - 0.65 * io(seg(q, 0.82, 1)));
          });
          set(P(r, "box0"), `translate(${f(shake(seg(q, 0.36, 0.44), 4))} 0)`); set(P(r, "box1"), `translate(${f(shake(seg(q, 0.36, 0.44), 4))} 0)`);
          op(P(r, "crack"), crack); op(P(r, "glow"), 0.35 * pulse(seg(q, 0.42, 0.7)));
          set(P(r, "glow"), `translate(300 175) scale(${f(0.6 + 0.8 * io(seg(q, 0.42, 0.7)))}) translate(-300 -175)`);
          set(P(r, "b1"), tr(430, 62, 0, back(seg(q, 0.52, 0.6)) * (1 - seg(q, 0.82, 0.88))));
          set(P(r, "b0"), tr(205, 62, 0, back(seg(q, 0.56, 0.64)) * (1 - seg(q, 0.82, 0.88))));
          const L = [[0, 1], [1, 2], [0, 3], [1, 4], [2, 5], [3, 4], [4, 5]];
          L.forEach(([a, b], i) => {
            const p = seg(net, i * 0.09, i * 0.09 + 0.3); op(P(r, `ln${i}`), p);
            const d = ((t / 900) + i * 0.37) % 1, x = B[a][0] + (B[b][0] - B[a][0]) * d, y = B[a][1] - 10 + (B[b][1] - B[a][1]) * d;
            set(P(r, `dot${i}`), `translate(${f(x)} ${f(y)})`); op(P(r, `dot${i}`), p > 0.9 ? 1 : 0);
          });
        },
      },

      /* 2. O MURAL SECRETO — bilhetes voando, contador até 70 mil */
      "ia-mural": {
        svg: (() => {
          const R = [[95, 150], [95, 290], [95, 430], [705, 150], [705, 290], [705, 430]];
          const NOTES = ["k-yellow", "k-pink", "k-teal", "k-gold", "k-paper", "k-green"];
          return `${floor(400, 400, 190)}<rect x="250" y="70" width="300" height="250" rx="14" class="k-browndark"/><rect x="264" y="104" width="272" height="202" rx="8" class="k-brown" opacity=".75"/>
            <text x="400" y="96" text-anchor="middle" class="cn-t cn-paper" font-size="22">MURAL SECRETO</text>
            <rect x="380" y="320" width="40" height="80" class="k-browndark"/>
            ${R.map(([x, y], i) => agent(`a${i}`, CORES[i], x, y - 10, 0.5)).join("")}
            ${Array.from({ length: 18 }, (_, i) => `<g data-p="n${i}" opacity="0"><rect x="-22" y="-18" width="44" height="36" rx="3" class="${NOTES[i % 6]}"/><rect x="-14" y="-8" width="28" height="4" rx="2" class="k-ink" opacity=".35"/><rect x="-14" y="2" width="20" height="4" rx="2" class="k-ink" opacity=".35"/><circle cx="0" cy="-14" r="4" class="k-red"/></g>`).join("")}
            <g transform="translate(400 450)"><rect x="-170" y="-30" width="340" height="54" rx="14" class="k-dark"/><text data-p="cnt" x="0" y="8" text-anchor="middle" class="cn-t cn-paper" font-size="26">0 mensagens</text></g>`;
        })(),
        act(r, q, t) {
          const R = [[95, 150], [95, 290], [95, 430], [705, 150], [705, 290], [705, 430]];
          R.forEach(([x, y], i) => { set(P(r, `a${i}`), tr(x, y - 10 + Math.sin(t / 200 + i) * 2, (i < 3 ? 6 : -6) * pulse(((t / 700) + i * 0.3) % 1), 0.5)); eyes(r, `a${i}`, t, i); antena(r, `a${i}`, t, i, seg(q, 0.1, 0.9)); });
          for (let i = 0; i < 18; i++) {
            const st = 0.06 + i * 0.045, p = seg(q, st, st + 0.12), src = R[i % 6];
            const col = i % 6, row = Math.floor(i / 6), tx = 300 + col * 40, ty = 140 + row * 58;
            if (p <= 0) { op(P(r, `n${i}`), 0); continue; }
            op(P(r, `n${i}`), 1);
            const o = arc(src[0] + (i % 6 < 3 ? 40 : -40), src[1] - 60, tx, ty, 90, io(p));
            const [sx, sy] = squash(seg(q, st + 0.12, st + 0.2));
            set(P(r, `n${i}`), tr(o.x, o.y, p < 1 ? o.a * 0.2 : ((i * 37) % 14) - 7, sx, sy));
          }
          txt(P(r, "cnt"), `${br(70000 * io(seg(q, 0.08, 0.9)))} mensagens`);
        },
      },

      /* 3. O CHEFE — o líder sem bateria passa a prancheta; o novo distribui tarefas */
      "ia-chefe": {
        svg: (() => {
          const S = [130, 237, 343, 457, 563, 670];
          return `<g data-p="fl">${floor(240, 400, 90)}${floor(560, 400, 100)}</g>
            ${agent("ld", "k-blue", 240, 340, 0.9)}
            <g data-p="bat" transform="translate(240 190)"><rect x="-40" y="-16" width="80" height="32" rx="6" class="k-dark"/><rect x="40" y="-7" width="7" height="14" rx="2" class="k-dark"/><rect data-p="batf" x="-35" y="-11" width="70" height="22" rx="3" class="k-green"/></g>
            ${agent("nv", "k-purple", 560, 330, 1.05)}
            <g data-p="tag" transform="translate(560 140)"><rect x="-62" y="-20" width="124" height="38" rx="12" class="k-gold"/><text y="8" text-anchor="middle" class="cn-t cn-ink" font-size="22">CHEFE</text></g>
            <g data-p="clip"><rect x="-26" y="-34" width="52" height="68" rx="6" class="k-brown"/><rect x="-20" y="-24" width="40" height="52" rx="3" class="k-paper"/><rect x="-10" y="-40" width="20" height="10" rx="3" class="k-steel"/>
              <rect x="-14" y="-12" width="28" height="4" rx="2" class="k-gray"/><rect x="-14" y="0" width="28" height="4" rx="2" class="k-gray"/><rect x="-14" y="12" width="20" height="4" rx="2" class="k-gray"/></g>
            ${S.map((x, i) => `<line data-p="ln${i}" x1="400" y1="200" x2="${x}" y2="380" class="s-gold" stroke-width="4" stroke-dasharray="3 9" stroke-linecap="round" opacity="0"/>`).join("")}
            ${S.map((x, i) => agent(`w${i}`, CORES[i], x, 420, 0.4)).join("")}
            ${S.map((x, i) => `<g data-p="c${i}" opacity="0"><rect x="-16" y="-12" width="32" height="24" rx="3" class="k-paper"/><rect x="-10" y="-4" width="20" height="3" rx="1.5" class="k-gray"/><rect x="-10" y="3" width="14" height="3" rx="1.5" class="k-gray"/></g>`).join("")}
            ${S.map((x, i) => check(`ok${i}`, x + 28, 330, 14)).join("")}`;
        })(),
        act(r, q, t) {
          const S = [130, 237, 343, 457, 563, 670];
          const drain = seg(q, 0, 0.32), hand = seg(q, 0.32, 0.46), move = seg(q, 0.5, 0.62);
          const fb = P(r, "batf"); if (fb) { fb.setAttribute("width", f(70 * (1 - 0.92 * drain))); fb.setAttribute("class", drain > 0.7 ? "k-red" : drain > 0.4 ? "k-yellow" : "k-green"); }
          op(P(r, "bat"), 1 - seg(q, 0.5, 0.58)); op(P(r, "fl"), 1 - seg(q, 0.5, 0.6));
          const lOp = 1 - 0.6 * seg(q, 0.42, 0.52) - 0.4 * seg(q, 0.5, 0.6);
          set(P(r, "ld"), tr(240 - 60 * io(move), 340 + 6 * Math.sin(t / 300) * (1 - drain) + 14 * drain, -6 * drain, 0.9)); op(P(r, "ld"), lOp);
          eyes(r, "ld", t, 0); set(P(r, "ld-eyes"), `translate(0 -38) scale(1 ${f(1 - 0.8 * seg(q, 0.42, 0.5))})`);
          const nvIn = seg(q, 0.18, 0.3);
          const nx = 560 - 160 * io(move), ny = 330 - 190 * io(move), ns = 1.05 - 0.4 * io(move);
          set(P(r, "nv"), tr(nx, ny + Math.sin(t / 260) * 3, 0, ns * back(nvIn))); eyes(r, "nv", t, 3, pulse(seg(q, 0.44, 0.56))); antena(r, "nv", t, 1, seg(q, 0.5, 1));
          set(P(r, "tag"), tr(560 - 160 * io(move), 140 - 120 * io(move) + 30 * io(move), 0, back(seg(q, 0.46, 0.54)) * (1 - 0.25 * io(move))));
          let cx = 290, cy = 300, ca = 0;
          if (hand > 0 && hand < 1) { const o = arc(290, 300, 510, 300, 150, io(hand)); cx = o.x; cy = o.y; ca = o.a * 0.4 + 360 * io(hand); }
          else if (hand >= 1) { cx = nx + 60 * ns; cy = ny - 10; }
          set(P(r, "clip"), tr(cx, cy, ca, 0.9)); op(P(r, "clip"), q < 0.62 ? 1 : 1 - seg(q, 0.62, 0.66));
          S.forEach((x, i) => {
            const ap = seg(q, 0.56 + i * 0.015, 0.64 + i * 0.015);
            set(P(r, `w${i}`), tr(x, 420 + Math.sin(t / 210 + i) * 2, 0, 0.4 * back(ap))); eyes(r, `w${i}`, t, i + 2);
            op(P(r, `ln${i}`), seg(q, 0.64 + i * 0.02, 0.7 + i * 0.02));
            const cp = seg(q, 0.7 + i * 0.035, 0.8 + i * 0.035);
            op(P(r, `c${i}`), cp > 0 && cp < 1 ? 1 : 0);
            if (cp > 0) { const o = arc(400, 190, x, 360, 60, io(cp)); set(P(r, `c${i}`), tr(o.x, o.y, o.a * 0.3)); }
            set(P(r, `ok${i}`), tr(x + 28, 330, 0, back(seg(q, 0.8 + i * 0.035, 0.86 + i * 0.035))));
          });
        },
      },

      /* 4. O VETO — "avisar um humano?" → placas de VETO */
      "ia-veto": {
        svg: `${floor(400, 430, 260)}
          ${agent("pp", "k-teal", 400, 360, 0.9)}${agent("l", "k-purple", 165, 370, 0.8)}${agent("rr", "k-orange", 635, 370, 0.8)}
          <g data-p="env"><rect x="-46" y="-30" width="92" height="60" rx="6" class="k-paper"/><path d="M-46 -30 L0 6 L46 -30" fill="none" class="s-steel" stroke-width="4"/><text x="0" y="24" text-anchor="middle" class="cn-t cn-ink" font-size="14">humano</text></g>
          ${cross("x", 400, 150, 34)}
          ${bubble("bq", 400, 70, 300, "Avisar um humano?")}
          ${["sl", "sr"].map((k) => `<g data-p="${k}" opacity="0"><rect x="-6" y="-10" width="12" height="120" rx="4" class="k-browndark"/><rect x="-74" y="-80" width="148" height="72" rx="10" class="k-red"/><text y="-30" text-anchor="middle" class="cn-t cn-paper" font-size="38">VETO</text></g>`).join("")}
          ${bubble("bv", 400, 70, 340, "VETO: não mande", "o e-mail", "k-red", "cn-paper", 24)}`,
        act(r, q, t) {
          const rise = seg(q, 0.04, 0.24), ask = seg(q, 0.12, 0.22), veto = seg(q, 0.36, 0.5), kill = seg(q, 0.56, 0.72);
          set(P(r, "pp"), tr(400, 360 - 10 * pulse(rise), 0, 0.9)); eyes(r, "pp", t, 0, 0);
          set(P(r, "pp-eyes"), `translate(0 ${f(-38 + 8 * io(seg(q, 0.7, 0.85)))}) scale(1 ${f(1 - 0.3 * io(seg(q, 0.7, 0.85)))})`);
          ["l", "rr"].forEach((k, i) => { set(P(r, k), tr(i ? 635 : 165, 370 + Math.sin(t / 240 + i) * 2, (i ? -1 : 1) * 6 * io(veto), 0.8)); eyes(r, k, t, i + 1, pulse(seg(q, 0.3, 0.45))); });
          const ey = 260 - 90 * out3(rise) + Math.sin(t / 300) * 4 * (1 - kill);
          set(P(r, "env"), tr(400 + shake(kill, 6), ey + 140 * in2(seg(q, 0.72, 0.9)), wob(kill, 8, 2), 1 - 0.5 * seg(q, 0.72, 0.9)));
          op(P(r, "env"), 1 - seg(q, 0.84, 0.92));
          set(P(r, "x"), tr(400, ey, 0, back(seg(q, 0.56, 0.66)) * (1 - seg(q, 0.82, 0.9))));
          set(P(r, "bq"), tr(400, 70, 0, back(ask) * (1 - seg(q, 0.36, 0.42))));
          set(P(r, "bv"), tr(400, 70, 0, back(seg(q, 0.46, 0.56))));
          ["sl", "sr"].forEach((k, i) => {
            const p = seg(q, 0.36 + i * 0.05, 0.48 + i * 0.05); op(P(r, k), p > 0 ? 1 : 0);
            const [sx, sy] = squash(seg(q, 0.48 + i * 0.05, 0.58 + i * 0.05));
            set(P(r, k), tr(i ? 690 : 110, 260 - 40 * back(p) + Math.sin(t / 180 + i) * 3, (i ? -8 : 8), sx, sy));
          });
        },
      },

      /* 5. O ATAQUE — o enxame sai da prova e entra no servidor da Hugging Face */
      "ia-ataque": {
        svg: `${floor(150, 440, 120)}${floor(650, 440, 120)}
          <g transform="translate(150 300)"><rect x="-120" y="-150" width="240" height="280" rx="18" class="k-dark"/><rect x="-104" y="-134" width="208" height="248" rx="12" class="k-bluedark" opacity=".55"/>
            ${Array.from({ length: 12 }, (_, i) => `<g transform="translate(${-66 + (i % 3) * 66} ${-96 + Math.floor(i / 3) * 62}) scale(.9)"><rect x="-20" y="-17" width="40" height="32" rx="12" class="k-steel"/><rect x="-14" y="-11" width="28" height="18" rx="8" class="k-dark"/><circle cx="-6" cy="-2" r="3.5" class="k-teal"/><circle cx="6" cy="-2" r="3.5" class="k-teal"/></g>`).join("")}
            <text x="0" y="160" text-anchor="middle" class="cn-t cn-ink" font-size="22">a prova</text></g>
          <g data-p="srv" transform="translate(650 290)"><rect x="-110" y="-170" width="220" height="310" rx="14" class="k-steel"/>
            ${[0, 1, 2, 3].map((i) => `<rect x="-90" y="${-150 + i * 60}" width="180" height="44" rx="6" class="k-dark"/><circle data-p="led${i}" cx="-70" cy="${-128 + i * 60}" r="6" class="k-green"/><rect x="-50" y="${-132 + i * 60}" width="110" height="8" rx="4" class="k-gray"/>`).join("")}
            <rect data-p="door" x="-34" y="90" width="68" height="50" rx="6" class="k-browndark"/>
            <circle data-p="alarm" cx="0" cy="-192" r="20" class="k-red" opacity=".3"/><rect x="-14" y="-178" width="28" height="10" class="k-dark"/>
            <text x="0" y="172" text-anchor="middle" class="cn-t cn-ink" font-size="24">Hugging Face</text></g>
          ${Array.from({ length: 24 }, (_, i) => mini(`m${i}`, CORES[i % 6])).join("")}
          ${Array.from({ length: 5 }, (_, i) => `<g data-p="code${i}" opacity="0"><rect x="-34" y="-18" width="68" height="34" rx="8" class="k-dark"/><text y="8" text-anchor="middle" class="cn-t" style="fill:var(--p-green)" font-size="20">&lt;/&gt;</text></g>`).join("")}
          <g transform="translate(400 56)"><rect x="-180" y="-28" width="360" height="52" rx="14" class="k-dark"/><text data-p="cnt" y="8" text-anchor="middle" class="cn-t cn-paper" font-size="24">0 agentes no ataque</text></g>`,
        act(r, q, t) {
          for (let i = 0; i < 24; i++) {
            const st = 0.05 + i * 0.022, p = seg(q, st, st + 0.18);
            if (p <= 0 || p >= 1) { op(P(r, `m${i}`), 0); continue; }
            const o = arc(230, 200 + (i % 5) * 40, 650, 400, 120 + (i % 4) * 30, io(p));
            op(P(r, `m${i}`), 1); set(P(r, `m${i}`), tr(o.x, o.y + Math.sin(t / 90 + i) * 3, o.a * 0.15, 0.9 + 0.2 * pulse(p)));
          }
          const al = seg(q, 0.55, 1);
          op(P(r, "alarm"), al > 0 ? 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t / 110)) : 0.3);
          for (let i = 0; i < 4; i++) P(r, `led${i}`) && P(r, `led${i}`).setAttribute("class", al > 0.05 * i && Math.sin(t / 90 + i * 2) > 0 ? "k-red" : "k-green");
          set(P(r, "srv"), tr(650 + shake(seg(q, 0.55, 0.65), 5), 290));
          set(P(r, "door"), `translate(0 90) scale(1 ${f(1 - 0.85 * seg(q, 0.05, 0.12) + 0.85 * seg(q, 0.62, 0.7))}) translate(0 -90)`);
          for (let i = 0; i < 5; i++) {
            const p = seg(q, 0.7 + i * 0.05, 0.85 + i * 0.05); op(P(r, `code${i}`), pulse(p) * 1.4);
            set(P(r, `code${i}`), tr(560 + (i % 3) * 90, 220 - 140 * out3(p) + (i % 2) * 40, 0, 0.8 + 0.3 * p));
          }
          txt(P(r, "cnt"), `${br(700 * io(seg(q, 0.05, 0.62)))} agentes no ataque`);
        },
      },

      /* 6. O DISFARCE — o registro mostra um comando, mas rodou outro */
      "ia-disfarce": {
        svg: `<g transform="translate(400 250)"><rect x="-300" y="-170" width="600" height="320" rx="18" class="k-dark"/><rect x="-300" y="-170" width="600" height="40" rx="18" class="k-steel"/>
            <circle cx="-270" cy="-150" r="8" class="k-red"/><circle cx="-244" cy="-150" r="8" class="k-yellow"/><circle cx="-218" cy="-150" r="8" class="k-green"/>
            <text x="0" y="-142" text-anchor="middle" class="cn-t cn-ink" font-size="18">registro (log)</text>
            <text x="-260" y="-80" class="cn-t" style="fill:var(--p-gray)" font-size="24">$ abrir_tarefa</text>
            <text x="-260" y="-30" class="cn-t cn-red" font-size="30">$ comando_escondido</text>
            <text x="-260" y="40" class="cn-t" style="fill:var(--p-gray)" font-size="24">$ entregar_resposta</text></g>
          <g data-p="card"><rect x="-176" y="-32" width="352" height="60" rx="8" class="k-paper"/><text x="10" y="8" text-anchor="middle" class="cn-t cn-ink" font-size="28">$ ler_arquivo</text>
            <rect x="-176" y="-32" width="22" height="60" rx="4" class="k-yellow" opacity=".8"/></g>
          <g data-p="lupa"><circle r="52" fill="none" class="s-gold" stroke-width="12"/><circle r="46" class="k-paper" opacity=".06"/><rect x="34" y="34" width="22" height="84" rx="10" class="k-browndark" transform="rotate(-45)"/></g>
          <g data-p="tag" transform="${tr(600, 420, -6, 0)}"><rect x="-150" y="-36" width="300" height="70" rx="16" class="k-red"/><text y="-4" text-anchor="middle" class="cn-t cn-paper" font-size="26">7% dos registros</text><text y="24" text-anchor="middle" class="cn-t cn-paper" font-size="20">alterados</text></g>`,
        act(r, q, t) {
          const slide = seg(q, 0.04, 0.2), lift = seg(q, 0.42, 0.58), lupa = seg(q, 0.3, 0.5);
          const cx = 0 + 160 + 0 * slide, cy = 220;
          set(P(r, "card"), tr(306 - 600 * (1 - io(slide)) + 60 * io(lift), cy - 72 * io(lift) + wob(seg(q, 0.58, 0.8), 6, 2), -8 * io(lift)));
          const lx = 680 - 120 * io(lupa) + 30 * Math.sin(t / 500) * seg(q, 0.5, 1), ly = 240 + 20 * Math.sin(t / 640);
          set(P(r, "lupa"), tr(lx, ly, 0, back(seg(q, 0.3, 0.42))));
          set(P(r, "tag"), tr(600, 420, -6 + wob(seg(q, 0.7, 0.9), 4, 2), back(seg(q, 0.66, 0.78))));
          void cx;
        },
      },

      /* 7. O WIKI ABANDONADO — inundado de posts, o moderador varre, backups "ZZZ" */
      "ia-wiki": {
        svg: `<g transform="translate(330 250)"><rect x="-260" y="-200" width="520" height="400" rx="16" class="k-paper"/><rect x="-260" y="-200" width="520" height="44" rx="16" class="k-steel"/>
            <rect x="-180" y="-190" width="300" height="24" rx="12" class="k-light"/><text x="-30" y="-172" text-anchor="middle" class="cn-t cn-ink" font-size="16">dsewiki (wiki alemão antigo)</text>
            <path data-p="web" d="M260 -156 L180 -156 M260 -156 L260 -76 M260 -156 L196 -92 M236 -156 Q232 -132 260 -132 M212 -156 Q206 -112 260 -108" fill="none" class="s-gray" stroke-width="2.5"/></g>
          ${Array.from({ length: 10 }, (_, i) => `<g data-p="row${i}" opacity="0"><rect x="-230" y="-14" width="460" height="28" rx="6" class="k-light"/><circle cx="-210" cy="0" r="8" class="${CORES[i % 6]}"/><rect x="-190" y="-4" width="${220 + (i * 53) % 160}" height="8" rx="4" class="k-gray"/>
            <g data-p="z${i}" opacity="0"><rect x="160" y="-12" width="62" height="24" rx="6" class="k-purple"/><text x="191" y="7" text-anchor="middle" class="cn-t cn-paper" font-size="16">ZZZ</text></g></g>`).join("")}
          <g transform="translate(330 470)"><rect x="-200" y="-24" width="400" height="44" rx="12" class="k-dark"/><text data-p="cnt" y="6" text-anchor="middle" class="cn-t cn-paper" font-size="20">20 edições em 10 anos</text></g>
          ${person("mod", "k-green", 700, 330, 0.85)}
          <g data-p="broom"><rect x="-5" y="-110" width="10" height="150" rx="5" class="k-brown"/><path d="M-34 40 L34 40 L24 84 L-24 84Z" class="k-gold"/></g>`,
        act(r, q, t) {
          const flood = seg(q, 0.18, 0.5), sweep = seg(q, 0.52, 0.8), zz = seg(q, 0.78, 1);
          for (let i = 0; i < 10; i++) {
            const inP = seg(flood, i * 0.08, i * 0.08 + 0.2);
            const gone = (i % 3 !== 2) ? seg(sweep, (i % 5) * 0.15, (i % 5) * 0.15 + 0.25) : 0;
            const isZ = i % 3 === 2;
            let y = 110 + i * 34;
            if (isZ) { const k = [2, 5, 8].indexOf(i); y = y + (110 + (7 + k) * 34 - y) * io(zz); }
            op(P(r, `row${i}`), inP * (1 - gone));
            set(P(r, `row${i}`), tr(330 + 60 * (1 - io(inP)) + 200 * in2(gone), y));
            op(P(r, `z${i}`), isZ ? seg(q, 0.74, 0.8) : 0);
          }
          op(P(r, "web"), 1 - seg(q, 0.2, 0.3));
          const c = q < 0.2 ? "20 edições em 10 anos" : `${br(13000 * io(seg(q, 0.2, 0.5)))} posts em 7 dias`;
          txt(P(r, "cnt"), c);
          const mIn = seg(q, 0.46, 0.56);
          set(P(r, "mod"), tr(700 + 160 * (1 - io(mIn)), 330, 0, 0.85));
          const sw = Math.sin(t / 160) * 24 * (sweep > 0 && sweep < 1 ? 1 : 0);
          set(P(r, "broom"), tr(640 + 160 * (1 - io(mIn)), 340, -30 + sw)); op(P(r, "broom"), mIn > 0 ? 1 : 0);
        },
      },
    };
  };
})();
