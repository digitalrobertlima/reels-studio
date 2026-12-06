/*
 * Reels Studio — biblioteca de ilustrações estilo "papel recortado / colagem".
 * 17 objetos principais desenhados à mão (com ações próprias) + 115 ícones (Phosphor, MIT)
 * + 24 moedas (cryptocurrency-icons, CC0). Tudo é SVG: leve, nítido e rápido de renderizar.
 *
 * API: RS_ILLU.svg(nome) → <g> (viewBox 0 0 400 400)
 *      RS_ILLU.act(raiz, nome, ação, q, t)   q = progresso da ação [0..1], t = ms da cena
 * Ações de qualquer objeto: pulsar, tremer, girar, crescer, cair, subir, chover, brilhar.
 */
(function () {
  "use strict";
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (q, a, b) => clamp((q - a) / (b - a));
  const io = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const out3 = (p) => 1 - Math.pow(1 - p, 3);
  const back = (p) => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
  const f = (n) => (+n).toFixed(2);
  const P = (r, k) => r.querySelector(`[data-p="${k}"]`);
  const set = (el, tr) => { if (el) el.setAttribute("transform", tr); };
  const op = (el, v) => { if (el) el.setAttribute("opacity", f(clamp(v))); };
  const dash = (el, v) => { if (el) el.setAttribute("stroke-dashoffset", f(100 * (1 - clamp(v)))); };
  const B_PATH = "M10 16H64C84 16 95 27 95 43C95 54 89 62 80 66C92 70 100 80 100 95C100 113 87 124 66 124H10ZM32 34V61H61C70 61 74 56 74 48C74 40 70 34 61 34ZM32 78V106H64C74 106 79 100 79 92C79 83 74 78 64 78Z";
  const btcMark = (cx, cy, s, cls) => `<g transform="translate(${cx} ${cy}) rotate(14) scale(${s}) translate(-57 -70)" class="${cls}"><rect x="26" y="0" width="11" height="20"/><rect x="48" y="0" width="11" height="20"/><rect x="26" y="120" width="11" height="20"/><rect x="48" y="120" width="11" height="20"/><path fill-rule="evenodd" d="${B_PATH}"/></g>`;
  const coin = (x, y, w = 90) => `<rect x="${x - w / 2}" y="${y}" width="${w}" height="14" class="k-golddark"/><ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="12" class="k-gold"/><ellipse cx="${x}" cy="${y}" rx="${w / 2 - 12}" ry="6" class="k-golddark" opacity=".35"/>`;
  const line = (d, cls, w, extra = "") => `<path d="${d}" fill="none" class="${cls}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" pathLength="100" stroke-dasharray="100" ${extra}/>`;

  /* ---------------- objetos principais ---------------- */
  const HERO = {
    cofre: {
      acts: ["abrir", "trancar"],
      svg: `<rect x="64" y="92" width="272" height="252" rx="22" class="k-gray"/><rect x="84" y="336" width="40" height="20" rx="5" class="k-dark"/><rect x="276" y="336" width="40" height="20" rx="5" class="k-dark"/>
        <g data-p="inside"><rect x="92" y="120" width="216" height="196" rx="12" class="k-dark"/>${coin(150, 286, 70)}${coin(150, 270, 70)}${coin(150, 254, 70)}
        <rect x="200" y="262" width="80" height="34" rx="4" class="k-gold"/><rect x="214" y="232" width="56" height="30" rx="4" class="k-golddark"/>${btcMark(240, 180, .32, "k-gold")}
        <circle data-p="glow" cx="200" cy="220" r="96" class="k-yellow" opacity="0"/></g>
        <g data-p="door"><rect x="92" y="120" width="216" height="196" rx="12" class="k-steel"/><circle cx="200" cy="218" r="60" class="k-gray"/>
        <g data-p="wheel"><circle cx="200" cy="218" r="42" class="k-dark"/><rect x="196" y="168" width="8" height="100" rx="4" class="k-paper"/><rect x="150" y="214" width="100" height="8" rx="4" class="k-paper"/><circle cx="200" cy="218" r="13" class="k-gold"/></g>
        <rect x="280" y="194" width="14" height="48" rx="6" class="k-dark"/></g>`,
      act(r, a, q) {
        const k = a === "trancar" ? 1 - q : q;
        set(P(r, "wheel"), `rotate(${f(270 * io(seg(k, 0, .45)))} 200 218)`);
        const s = 1 - 1.3 * io(seg(k, .4, 1));
        set(P(r, "door"), `translate(92 0) scale(${f(s)} 1) translate(-92 0)`);
        op(P(r, "glow"), .4 * seg(k, .6, 1));
      },
    },
    banco: {
      acts: ["rachar", "tremer", "cair"],
      svg: `<rect x="44" y="330" width="312" height="24" rx="4" class="k-gray"/><rect x="62" y="310" width="276" height="22" rx="4" class="k-light"/>
        ${[92, 152, 212, 272].map((x) => `<rect x="${x}" y="176" width="36" height="134" class="k-paper"/><rect x="${x - 4}" y="170" width="44" height="10" class="k-light"/>`).join("")}
        <rect x="66" y="148" width="268" height="26" rx="3" class="k-paper"/><polygon points="54,150 200,72 346,150" class="k-red"/>
        <circle cx="200" cy="122" r="20" class="k-gold"/><text x="200" y="130" text-anchor="middle" class="k-ink t-ico">$</text>
        ${line("M200 76 L186 120 L214 162 L188 214 L216 262 L196 330", "s-ink", 7, 'data-p="crack" stroke-dashoffset="100"')}`,
      act(r, a, q) {
        if (a === "rachar") { dash(P(r, "crack"), seg(q, .1, .7)); set(r, `translate(${f(Math.sin(q * 60) * 8 * seg(q, .05, .7) * (1 - seg(q, .7, 1)))} 0)`); }
        else GEN.act(r, a, q);
      },
    },
    gerente: { acts: ["acenar", "apontar", "negar"], svg: person("k-dark", true), act: personAct },
    pessoa: { acts: ["acenar", "apontar", "negar"], svg: person("k-teal", false), act: personAct },
    carteira: {
      acts: ["abrir", "esvaziar"],
      svg: `<g data-p="bills"><rect x="112" y="122" width="170" height="70" rx="6" class="k-green"/><circle cx="197" cy="157" r="18" class="k-greendark"/><rect x="128" y="112" width="160" height="66" rx="6" class="k-greendark" opacity=".7"/></g>
        <rect x="78" y="150" width="244" height="176" rx="28" class="k-brown"/><rect x="94" y="166" width="212" height="144" rx="18" fill="none" class="s-paper" stroke-width="3" stroke-dasharray="8 8" opacity=".6"/>
        <g data-p="flap"><path d="M78 178 Q78 150 106 150 L294 150 Q322 150 322 178 L322 238 L78 238Z" class="k-browndark"/><circle cx="296" cy="208" r="14" class="k-gold"/></g>`,
      act(r, a, q) {
        const k = a === "esvaziar" ? 1 : q;
        set(P(r, "flap"), `translate(0 150) scale(1 ${f(1 - 1.6 * io(seg(k, 0, .5)))}) translate(0 -150)`);
        set(P(r, "bills"), `translate(0 ${f(-40 * io(seg(k, .3, .8)))})`);
        if (a === "esvaziar") fxCoins(r, q, "up");
      },
    },
    cofrinho: {
      acts: ["encher", "quebrar"],
      svg: `<rect x="120" y="300" width="34" height="50" rx="10" class="k-pinkdark"/><rect x="246" y="300" width="34" height="50" rx="10" class="k-pinkdark"/>
        <g data-p="body"><ellipse cx="200" cy="238" rx="136" ry="104" class="k-pink"/><polygon points="132,160 150,112 182,150" class="k-pinkdark"/>
        <ellipse cx="330" cy="240" rx="30" ry="36" class="k-pinkdark"/><circle cx="322" cy="232" r="5" class="k-ink"/><circle cx="338" cy="248" r="5" class="k-ink"/>
        <circle cx="270" cy="200" r="8" class="k-ink"/><rect x="168" y="138" width="66" height="12" rx="6" class="k-ink"/>
        ${line("M66 232 Q44 214 58 196 Q74 186 70 206", "s-pinkdark", 8, 'stroke-dashoffset="0"')}</g>
        ${[0, 1, 2, 3, 4].map((i) => `<g data-p="c${i}" opacity="0"><ellipse cx="201" cy="0" rx="28" ry="28" class="k-gold"/><ellipse cx="201" cy="0" rx="17" ry="17" class="k-golddark" opacity=".5"/></g>`).join("")}`,
      act(r, a, q) {
        if (a === "quebrar") { GEN.act(r, "tremer", seg(q, 0, .5)); if (q > .5) fxCoins(r, seg(q, .5, 1), "burst"); return; }
        let bump = 0;
        for (let i = 0; i < 5; i++) {
          const p = seg(q, i * .17, i * .17 + .22);
          const c = P(r, `c${i}`);
          op(c, p > 0 && p < 1 ? 1 : 0);
          set(c, `translate(0 ${f(-60 + 205 * p * p)})`);
          if (p >= 1) bump = Math.max(bump, 1 - seg(q, i * .17 + .22, i * .17 + .32));
        }
        set(P(r, "body"), `translate(200 238) scale(${f(1 + .04 * bump)} ${f(1 - .03 * bump)}) translate(-200 -238)`);
      },
    },
    cadeado: {
      acts: ["destrancar", "trancar"],
      svg: `<path data-p="shackle" d="M138 206 V142 Q138 80 200 80 Q262 80 262 142 V206" fill="none" class="s-steel" stroke-width="30" stroke-linecap="round"/>
        <rect x="104" y="190" width="192" height="156" rx="26" class="k-gold"/><rect x="104" y="190" width="192" height="30" rx="14" class="k-yellow" opacity=".5"/>
        <circle cx="200" cy="254" r="20" class="k-ink"/><rect x="191" y="262" width="18" height="44" rx="6" class="k-ink"/>
        <circle data-p="ring" cx="200" cy="230" r="150" fill="none" class="s-green" stroke-width="10" opacity="0"/>`,
      act(r, a, q) {
        const k = a === "trancar" ? 1 - q : q;
        const up = io(seg(k, 0, .5)), turn = io(seg(k, .45, 1));
        set(P(r, "shackle"), `translate(0 ${f(-44 * up)}) rotate(${f(-28 * turn)} 138 206)`);
        if (a === "trancar") { const g = seg(q, .7, 1); op(P(r, "ring"), (1 - g) * (g > 0 ? 1 : 0)); set(P(r, "ring"), `translate(200 230) scale(${f(.6 + .5 * g)}) translate(-200 -230)`); }
      },
    },
    celular: {
      acts: ["notificar", "pagar"],
      svg: `<rect x="118" y="36" width="164" height="328" rx="30" class="k-dark"/><rect x="130" y="62" width="140" height="276" rx="16" class="k-paper"/>
        <rect x="130" y="62" width="140" height="44" rx="16" class="k-blue"/><rect x="146" y="124" width="74" height="12" rx="6" class="k-gray"/><rect x="146" y="146" width="108" height="24" rx="8" class="k-ink"/>
        <rect x="146" y="186" width="108" height="10" rx="5" class="k-light"/><rect x="146" y="204" width="80" height="10" rx="5" class="k-light"/><rect x="176" y="46" width="48" height="8" rx="4" class="k-ink"/>
        <g data-p="notif" opacity="0"><rect x="96" y="92" width="208" height="62" rx="18" class="k-green"/><circle cx="128" cy="123" r="16" class="k-paper"/>${line("M120 123 L127 130 L138 116", "s-green", 5, 'stroke-dashoffset="0"')}<rect x="154" y="112" width="120" height="10" rx="5" class="k-paper"/><rect x="154" y="128" width="84" height="8" rx="4" class="k-paper" opacity=".7"/></g>
        <g data-p="pay" opacity="0"><circle cx="200" cy="262" r="50" class="k-green"/>${line("M176 262 L194 280 L226 244", "s-paper", 12, 'data-p="tick" stroke-dashoffset="100"')}</g>`,
      act(r, a, q) {
        if (a === "pagar") {
          const p = seg(q, 0, .4); op(P(r, "pay"), p > 0 ? 1 : 0); set(P(r, "pay"), `translate(200 262) scale(${f(back(p))}) translate(-200 -262)`);
          dash(P(r, "tick"), seg(q, .35, .75));
        } else {
          const p = seg(q, 0, .45); op(P(r, "notif"), p > 0 ? 1 : 0);
          set(P(r, "notif"), `translate(0 ${f(-50 * (1 - out3(p)))}) translate(200 123) scale(${f(back(p))}) translate(-200 -123)`);
          set(r, `rotate(${f(Math.sin(q * 70) * 4 * (1 - seg(q, 0, .5)) * (q < .5 ? 1 : 0))} 200 200)`);
        }
      },
    },
    grafico: {
      acts: ["subir", "cair", "velas"],
      svg: `<rect x="34" y="54" width="332" height="296" rx="22" class="k-paper"/>${[110, 170, 230, 290].map((y) => `<rect x="62" y="${y}" width="276" height="3" class="k-light"/>`).join("")}
        <rect x="60" y="80" width="5" height="250" class="k-gray"/><rect x="60" y="326" width="284" height="5" class="k-gray"/>
        ${line("M76 300 L130 254 L178 274 L236 196 L286 160 L330 104", "s-green", 13, 'data-p="up" stroke-dashoffset="100"')}<polygon data-p="uphead" points="316,94 344,90 336,118" class="k-green" opacity="0"/>
        ${line("M76 106 L130 150 L178 126 L236 222 L286 250 L330 304", "s-red", 13, 'data-p="down" stroke-dashoffset="100"')}<polygon data-p="downhead" points="316,314 344,318 336,290" class="k-red" opacity="0"/>
        ${[0, 1, 2, 3, 4, 5].map((i) => { const x = 86 + i * 44, up = [1, 0, 1, 1, 0, 1][i], hgt = [60, 40, 80, 110, 70, 150][i], y = 300 - [40, 70, 80, 120, 150, 170][i]; return `<g data-p="v${i}" opacity="0"><rect x="${x + 13}" y="${y - 16}" width="4" height="${hgt + 32}" class="${up ? "k-greendark" : "k-reddark"}"/><rect x="${x}" y="${y}" width="30" height="${hgt}" rx="3" class="${up ? "k-green" : "k-red"}"/></g>`; }).join("")}`,
      act(r, a, q) {
        if (a === "velas") { for (let i = 0; i < 6; i++) { const p = seg(q, i * .12, i * .12 + .2); op(P(r, `v${i}`), p > 0 ? 1 : 0); set(P(r, `v${i}`), `translate(0 300) scale(1 ${f(out3(p))}) translate(0 -300)`); } return; }
        const k = a === "cair" ? "down" : "up";
        dash(P(r, k), io(seg(q, 0, .8))); op(P(r, k + "head"), seg(q, .78, .9));
      },
    },
    moedas: {
      acts: ["crescer", "chover"],
      svg: (() => { let s = "", i = 0; [[120, 5], [200, 7], [280, 4]].forEach(([x, n]) => { for (let k = 0; k < n; k++) s += `<g data-p="m${i++}">${coin(x, 316 - k * 18, 76)}</g>`; }); return s; })(),
      act(r, a, q) {
        if (a === "chover") { fxCoins(r, q, "rain"); return; }
        for (let i = 0; i < 16; i++) { const p = seg(q, i * .05, i * .05 + .16); const el = P(r, `m${i}`); op(el, p > 0 ? 1 : 0); set(el, `translate(0 ${f(-160 * (1 - out3(p)))})`); }
      },
    },
    casa: {
      acts: ["construir", "comprar"],
      svg: `<g data-p="walls"><rect x="96" y="190" width="208" height="160" class="k-yellow"/><rect x="178" y="268" width="46" height="82" rx="4" class="k-brown"/><rect x="118" y="218" width="46" height="42" rx="4" class="k-blue"/><rect x="236" y="218" width="46" height="42" rx="4" class="k-blue"/></g>
        <g data-p="roof"><rect x="252" y="112" width="28" height="60" class="k-reddark"/><polygon points="74,200 200,92 326,200" class="k-red"/></g>
        <g data-p="tag" opacity="0"><rect x="226" y="262" width="118" height="44" rx="8" class="k-green"/><text x="285" y="292" text-anchor="middle" class="k-paper t-tag">VENDIDA</text></g>`,
      act(r, a, q) {
        if (a === "comprar") { const p = seg(q, .1, .6); op(P(r, "tag"), p > 0 ? 1 : 0); set(P(r, "tag"), `rotate(${f(-30 * (1 - back(p)) + Math.sin(q * 9) * 4 * (1 - q))} 230 262)`); return; }
        set(P(r, "walls"), `translate(0 350) scale(1 ${f(out3(seg(q, 0, .5)))}) translate(0 -350)`);
        const p = seg(q, .45, .85); op(P(r, "roof"), p > 0 ? 1 : 0); set(P(r, "roof"), `translate(0 ${f(-140 * (1 - out3(p)))})`);
      },
    },
    documento: {
      acts: ["carimbar", "assinar"],
      svg: `<path d="M110 46 H252 L292 86 V328 H110Z" class="k-paper"/><path d="M252 46 V86 H292Z" class="k-light"/>
        ${[110, 136, 162, 188].map((y, i) => `<rect x="132" y="${y}" width="${[136, 116, 136, 90][i]}" height="10" rx="5" class="k-light"/>`).join("")}
        ${line("M134 290 Q150 256 164 288 Q176 312 192 276 Q204 254 214 286", "s-blue", 6, 'data-p="sign" stroke-dashoffset="100"')}
        <g data-p="mark" opacity="0"><circle cx="232" cy="236" r="46" fill="none" class="s-red" stroke-width="7"/><text x="232" y="246" text-anchor="middle" class="k-red t-stamp">OK</text></g>
        <g data-p="stamp"><rect x="208" y="84" width="48" height="70" rx="12" class="k-brown"/><rect x="186" y="150" width="92" height="30" rx="8" class="k-red"/></g>`,
      act(r, a, q) {
        if (a === "assinar") { dash(P(r, "sign"), io(q)); op(P(r, "stamp"), 0); return; }
        const down = seg(q, 0, .35), upk = seg(q, .5, .9);
        set(P(r, "stamp"), `translate(0 ${f(-150 + 150 * down * down - 160 * out3(upk))})`);
        const m = seg(q, .35, .55); op(P(r, "mark"), m > 0 ? 1 : 0); set(P(r, "mark"), `translate(232 236) scale(${f(1.25 - .25 * out3(m))}) translate(-232 -236)`);
      },
    },
    foguete: {
      acts: ["decolar"],
      svg: `<g data-p="smoke">${[0, 1, 2, 3].map((i) => `<circle data-p="s${i}" cx="${150 + i * 34}" cy="360" r="0" class="k-light"/>`).join("")}</g>
        <g data-p="ship"><g data-p="flame"><path d="M172 286 Q200 380 228 286Z" class="k-orange"/><path d="M186 286 Q200 340 214 286Z" class="k-yellow"/></g>
        <polygon points="150,230 112,290 154,276" class="k-red"/><polygon points="250,230 288,290 246,276" class="k-red"/>
        <path d="M200 52 Q256 116 252 228 L250 280 L150 280 L148 228 Q144 116 200 52Z" class="k-paper"/><path d="M200 52 Q232 88 244 126 L156 126 Q168 88 200 52Z" class="k-red"/>
        <circle cx="200" cy="178" r="26" class="k-gray"/><circle cx="200" cy="178" r="17" class="k-blue"/><rect x="164" y="276" width="72" height="16" rx="4" class="k-gray"/></g>`,
      act(r, a, q, t) {
        const fl = 1 + .15 * Math.sin(t * .05);
        set(P(r, "flame"), `translate(200 286) scale(${f(fl * (.6 + .6 * seg(q, 0, .2)))}) translate(-200 -286)`);
        set(P(r, "ship"), `translate(0 ${f(-480 * Math.pow(seg(q, .2, 1), 2.2))}) translate(${f(Math.sin(t * .09) * 2 * seg(q, 0, .3))} 0)`);
        for (let i = 0; i < 4; i++) { const c = P(r, `s${i}`); const p = seg(q, .1 + i * .05, .7 + i * .05); if (c) { c.setAttribute("r", f(54 * out3(p))); c.setAttribute("opacity", f(.9 * (1 - seg(q, .7, 1)))); } }
      },
    },
    bitcoin: {
      acts: ["girar", "brilhar"],
      svg: `<g data-p="coin"><circle cx="200" cy="200" r="150" class="k-golddark"/><circle cx="200" cy="192" r="150" class="k-gold"/><circle cx="200" cy="192" r="120" fill="none" class="s-golddark" stroke-width="6"/>${btcMark(200, 192, 1.45, "k-paper")}</g>`,
      act(r, a, q) {
        if (a === "brilhar") { GEN.act(r, "brilhar", q); return; }
        const sx = Math.cos(io(q) * Math.PI * 4);
        set(P(r, "coin"), `translate(200 0) scale(${f(Math.abs(sx) < .04 ? .04 : sx)} 1) translate(-200 0)`);
      },
    },
    lampada: {
      acts: ["acender"],
      svg: `<g data-p="rays" opacity="0">${[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = (-150 + i * 20) * Math.PI / 180; return `<rect x="196" y="-6" width="8" height="40" rx="4" class="k-yellow" transform="translate(${f(200 + Math.cos(a) * 140)} ${f(170 + Math.sin(a) * 140)}) rotate(${f(-60 + i * 20)} 0 0) translate(-200 0)"/>`; }).join("")}</g>
        <circle cx="200" cy="170" r="96" class="k-light"/><circle data-p="lit" cx="200" cy="170" r="96" class="k-yellow" opacity="0"/>
        ${line("M176 220 L176 176 Q200 150 224 176 L224 220", "s-orange", 6, 'stroke-dashoffset="0"')}
        <rect x="160" y="250" width="80" height="24" rx="6" class="k-gray"/><rect x="164" y="276" width="72" height="20" rx="6" class="k-steel"/><rect x="176" y="298" width="48" height="18" rx="8" class="k-dark"/>`,
      act(r, a, q) { const on = q > .25 ? (q < .4 ? (Math.sin(q * 140) > 0 ? 1 : .3) : 1) : 0; op(P(r, "lit"), on); op(P(r, "rays"), seg(q, .4, .7)); },
    },
    relogio: {
      acts: ["passar"],
      svg: `<circle cx="200" cy="200" r="156" class="k-red"/><circle cx="200" cy="200" r="136" class="k-paper"/>
        ${Array.from({ length: 12 }, (_, i) => `<rect x="196" y="74" width="8" height="${i % 3 ? 14 : 26}" rx="4" class="k-ink" transform="rotate(${i * 30} 200 200)"/>`).join("")}
        <rect data-p="hh" x="194" y="124" width="12" height="84" rx="6" class="k-ink"/><rect data-p="mm" x="197" y="88" width="7" height="120" rx="4" class="k-red"/><circle cx="200" cy="200" r="12" class="k-ink"/>`,
      act(r, a, q) { set(P(r, "mm"), `rotate(${f(1080 * io(q))} 200 200)`); set(P(r, "hh"), `rotate(${f(90 * io(q))} 200 200)`); },
    },
    escudo: {
      acts: ["proteger"],
      svg: `<circle data-p="ring" cx="200" cy="200" r="150" fill="none" class="s-blue" stroke-width="10" opacity="0"/>
        <path d="M200 46 L326 92 V196 Q326 300 200 356 Q74 300 74 196 V92Z" class="k-blue"/><path d="M200 74 L300 110 V196 Q300 280 200 326Z" class="k-bluedark" opacity=".45"/>
        ${line("M142 198 L184 240 L262 156", "s-paper", 22, 'data-p="check" stroke-dashoffset="100"')}`,
      act(r, a, q) { dash(P(r, "check"), io(seg(q, 0, .5))); const g = seg(q, .45, 1); op(P(r, "ring"), (1 - g) * (g > 0 ? 1 : 0)); set(P(r, "ring"), `translate(200 200) scale(${f(.7 + .6 * g)}) translate(-200 -200)`); },
    },
    impressora: {
      acts: ["imprimir"],
      svg: `${[0, 1, 2, 3, 4].map((i) => `<g data-p="b${i}" opacity="0"><rect x="124" y="248" width="152" height="70" rx="6" class="k-green"/><circle cx="200" cy="283" r="20" class="k-greendark"/><text x="200" y="291" text-anchor="middle" class="k-paper t-ico">$</text></g>`).join("")}
        <rect x="112" y="96" width="176" height="80" rx="10" class="k-dark"/><rect x="128" y="76" width="144" height="40" rx="6" class="k-paper"/>
        <rect x="72" y="160" width="256" height="112" rx="18" class="k-gray"/><rect x="100" y="250" width="200" height="14" rx="7" class="k-ink"/>
        <circle data-p="led" cx="296" cy="196" r="10" class="k-green"/><rect x="92" y="186" width="90" height="12" rx="6" class="k-light"/>`,
      act(r, a, q, t) {
        op(P(r, "led"), Math.sin(t * .03) > 0 ? 1 : .3);
        for (let i = 0; i < 5; i++) {
          const p = seg(q, i * .16, i * .16 + .4); const b = P(r, `b${i}`); op(b, p > 0 && p < 1 ? 1 : 0);
          const dy = 90 * seg(p, 0, .4), fly = seg(p, .4, 1);
          set(b, `translate(${f((i % 2 ? 1 : -1) * 180 * fly)} ${f(dy + 120 * fly * fly)}) rotate(${f((i % 2 ? 1 : -1) * 40 * fly)} 200 283)`);
        }
      },
    },
  };

  function person(suit, tie) {
    return `<path d="M104 362 L126 252 Q200 226 274 252 L296 362Z" class="${suit}"/><path d="M174 240 L200 304 L226 240Z" class="k-paper"/>
      ${tie ? `<path d="M193 248 L207 248 L213 302 L200 320 L187 302Z" class="k-red"/><rect x="236" y="282" width="30" height="14" rx="3" class="k-gold"/>` : `<rect x="186" y="246" width="28" height="40" rx="6" class="k-yellow"/>`}
      <rect x="186" y="214" width="28" height="32" class="k-skin"/>
      <g data-p="head"><circle cx="200" cy="176" r="58" class="k-skin"/><path d="M142 172 Q138 112 200 110 Q262 112 258 172 Q242 140 200 142 Q158 140 142 172Z" class="${tie ? "k-ink" : "k-brown"}"/>
      <circle cx="180" cy="184" r="6" class="k-ink"/><circle cx="220" cy="184" r="6" class="k-ink"/><path d="M180 206 Q200 222 220 206" fill="none" class="s-ink" stroke-width="5" stroke-linecap="round"/></g>
      <g data-p="arm"><path d="M258 256 L296 248 L322 330 L292 342Z" class="${suit}"/><circle cx="308" cy="342" r="17" class="k-skin"/></g>`;
  }
  function personAct(r, a, q) {
    const arm = P(r, "arm"), head = P(r, "head");
    if (a === "negar") { set(head, `rotate(${f(Math.sin(q * 30) * 9 * (1 - seg(q, .8, 1)))} 200 230)`); return; }
    const up = io(seg(q, 0, .3));
    if (a === "apontar") { set(arm, `rotate(${f(-112 * up)} 276 254)`); set(head, `rotate(${f(6 * up)} 200 230)`); return; }
    set(arm, `rotate(${f(-150 * up + Math.sin(q * 26) * 14 * seg(q, .3, .5) * (1 - seg(q, .85, 1)))} 276 254)`);
  }

  /* ---------------- efeitos genéricos ---------------- */
  function fxCoins(r, q, mode) {
    let fx = P(r, "fx");
    if (!fx) {
      fx = document.createElementNS("http://www.w3.org/2000/svg", "g"); fx.setAttribute("data-p", "fx");
      fx.innerHTML = Array.from({ length: 14 }, (_, i) => `<g data-p="f${i}" opacity="0"><circle r="16" class="k-gold"/><circle r="9" class="k-golddark" opacity=".5"/></g>`).join("");
      r.appendChild(fx);
    }
    for (let i = 0; i < 14; i++) {
      const el = P(fx, `f${i}`); const h1 = ((i * 97) % 100) / 100, h2 = ((i * 57 + 13) % 100) / 100;
      let x, y, o;
      if (mode === "rain") { const p = seg(q, h1 * .6, h1 * .6 + .45); x = 30 + h2 * 340; y = -30 + 440 * p; o = p > 0 && p < 1 ? 1 : 0; }
      else { const p = seg(q, h1 * .3, h1 * .3 + .6); const ang = (mode === "up" ? -Math.PI / 2 : 0) + (h2 - .5) * (mode === "up" ? 1.6 : 6.2); const d = 60 + 190 * out3(p); x = 200 + Math.cos(ang) * d; y = (mode === "up" ? 160 : 230) + Math.sin(ang) * d + 180 * p * p; o = p > 0 && p < 1 ? 1 - p * .5 : 0; }
      set(el, `translate(${f(x)} ${f(y)}) rotate(${f(h2 * 360 + q * 400)})`); op(el, o);
    }
  }
  const GEN = {
    acts: ["pulsar", "tremer", "girar", "crescer", "cair", "subir", "chover", "brilhar"],
    act(r, a, q) {
      const body = P(r, "body0") || r;
      switch (a) {
        case "pulsar": set(body, `translate(200 200) scale(${f(1 + .1 * Math.abs(Math.sin(q * Math.PI * 3)) * (1 - q * .5))}) translate(-200 -200)`); break;
        case "tremer": set(body, `translate(${f(Math.sin(q * 70) * 12 * (1 - q))} 0) rotate(${f(Math.sin(q * 50) * 3 * (1 - q))} 200 200)`); break;
        case "girar": { const s = Math.cos(io(q) * Math.PI * 2); set(body, `translate(200 0) scale(${f(Math.abs(s) < .04 ? .04 : s)} 1) translate(-200 0)`); break; }
        case "crescer": set(body, `translate(200 360) scale(${f(.55 + .55 * back(q))}) translate(-200 -360)`); break;
        case "cair": set(body, `translate(0 ${f(260 * q * q)}) rotate(${f(40 * q * q)} 200 200)`); op(body, 1 - seg(q, .7, 1)); break;
        case "subir": set(body, `translate(0 ${f(-70 * back(q))})`); break;
        case "chover": fxCoins(r, q, "rain"); break;
        case "brilhar": {
          let g = P(r, "shine");
          if (!g) { g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.setAttribute("data-p", "shine"); g.innerHTML = Array.from({ length: 12 }, (_, i) => `<rect x="196" y="6" width="8" height="34" rx="4" class="k-yellow" transform="rotate(${i * 30} 200 200)"/>`).join(""); r.insertBefore(g, r.firstChild); }
          op(g, Math.sin(Math.PI * clamp(q * 1.2))); set(g, `rotate(${f(q * 60)} 200 200) translate(200 200) scale(${f(.85 + .2 * q)}) translate(-200 -200)`); break;
        }
      }
    },
  };

  function iconSVG(name) {
    const ic = window.RS_ICONS && window.RS_ICONS[name];
    if (ic) return `<g data-p="body0"><circle cx="200" cy="192" r="156" class="k-paper"/><g transform="translate(76 68) scale(.97)"><path d="${ic[1]}" class="k-${ic[0]}"/><path d="${ic[2]}" class="k-ink"/></g></g>`;
    const c = window.RS_COINS && window.RS_COINS[name];
    if (c) return `<g data-p="body0"><g transform="translate(64 56) scale(8.5)">${c}</g></g>`;
    return null;
  }

  let UID = 0;
  // Se o roteiro não disser o objeto, deduz a metáfora visual pelo texto da narração.
  const GUESS = [
    [/bitcoin|satoshi/i, "bitcoin", "girar"], [/impress|imprim|inflaç/i, "impressora", "imprimir"], [/cofre|guardav|reserva/i, "cofre", "abrir"],
    [/golp|phishing|fraude|isca/i, "peixe", "tremer"], [/senha|chave privada|seed|palavras secretas/i, "chave", "pulsar"],
    [/carteira|wallet|autocust/i, "carteira", "abrir"], [/poupan|economiz|guardar um pouco|cofrinho/i, "cofrinho", "encher"],
    [/ethereum|\beth\b/i, "eth", "girar"], [/solana/i, "sol", "girar"],
    [/perde valor|desvaloriz|caiu|queda|despenc/i, "grafico", "cair"], [/subiu|valoriz|alta|cresceu/i, "grafico", "subir"],
    [/ouro|lastro/i, "moedas", "crescer"], [/banco central|governo/i, "martelo-juiz", "pulsar"], [/banco/i, "banco", "tremer"],
    [/gerente/i, "gerente", "apontar"], [/pix|pagar|pagamento|celular/i, "celular", "pagar"], [/casa|imóvel|aluguel/i, "casa", "construir"],
    [/contrato|documento|assin/i, "documento", "carimbar"], [/miner/i, "martelo", "tremer"], [/blockchain|bloco/i, "bloco", "girar"],
    [/segur|proteg/i, "escudo", "proteger"], [/lua|foguete|decol/i, "foguete", "decolar"], [/tempo|anos|década|1971|19\d\d|20\d\d/i, "relogio", "passar"],
    [/dólar|dolar/i, "dolar", "pulsar"], [/dinheiro|papel|nota/i, "dinheiro-voando", "subir"], [/internet|rede|digital/i, "rede", "pulsar"],
  ];
  const ALIAS = { vault: "cofre", banco_central: "banco", wallet: "carteira", porquinho: "cofrinho", grafico_alta: "grafico", btc_moeda: "bitcoin" };
  window.RS_ILLU = {
    guess(text) { for (const [re, p, a] of GUESS) if (re.test(text || "")) return { prop: p, action: a }; return { prop: "lampada", action: "acender" }; },
    names() { return [...Object.keys(HERO), ...Object.keys(window.RS_ICONS || {}), ...Object.keys(window.RS_COINS || {})]; },
    hasHouse(n) { n = ALIAS[n] || n; return !!(HERO[n] || (window.RS_ICONS || {})[n] || (window.RS_COINS || {})[n]); },
    has(n) { return this.hasHouse(n) || !!(window.RS_BIB && window.RS_BIB.has(n)); },
    actions(n) { n = ALIAS[n] || n; return [...(HERO[n]?.acts || []), ...GEN.acts]; },
    svg(n) {
      n = ALIAS[n] || n;
      const inner = HERO[n] ? HERO[n].svg : iconSVG(n) || (window.RS_BIB && window.RS_BIB.svg(n)) || HERO.lampada.svg;
      // adesivo de papel SEM filtro (rápido): 2 cópias vivas (<use>) — sombra deslocada + borda branca grossa
      // 3 cópias REAIS (sombra, borda, cor) — sem <use>/id. No Chromium do render, <use> às vezes desenhava o
      // conteúdo de OUTRO elemento (aparecia o Guru dentro do quadro). A ação é aplicada nas 3 cópias.
      UID++;
      return `<g class="illu-prop"><ellipse cx="200" cy="376" rx="130" ry="13" class="k-floor"/><g class="shd" transform="translate(0 10)"><g data-p="root">${inner}</g></g><g class="stk"><g data-p="root">${inner}</g></g><g data-p="root">${inner}</g></g>`;
    },
    act(root, n, a, q, t) {
      n = ALIAS[n] || n;
      if (!a) return;
      const prop = root.matches && root.matches(".illu-prop") ? root : root.querySelector(".illu-prop");
      if (!prop) return;
      const roots = [...prop.querySelectorAll('[data-p="root"]')].filter((x) => !x.parentElement.closest('[data-p="root"]'));
      const h = HERO[n];
      for (const r of roots.slice(0, 3)) {
        if (h && h.acts.includes(a)) h.act(r, a, clamp(q), t || 0);
        else GEN.act(r, GEN.acts.includes(a) ? a : "pulsar", clamp(q));
      }
    },
    defs: `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
      <filter id="rs-paper" x="-20%" y="-20%" width="140%" height="150%" color-interpolation-filters="sRGB">
        <feMorphology in="SourceAlpha" operator="dilate" radius="6" result="d"/>
        <feFlood flood-color="#FFF8EC" result="w"/><feComposite in="w" in2="d" operator="in" result="border"/>
        <feMerge result="m"><feMergeNode in="border"/><feMergeNode in="SourceGraphic"/></feMerge>
<feDropShadow in="m" dx="0" dy="9" stdDeviation="0" flood-color="#160d1f" flood-opacity=".28"/>
      </filter></defs></svg>`,
  };
})();
