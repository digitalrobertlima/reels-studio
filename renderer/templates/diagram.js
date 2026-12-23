/*
 * Reels Studio — DIAGRAMA VIVO (layout "processo").
 * Um único desenho fica na tela e vai sendo construído NA PALAVRA EXATA em que a voz fala
 * (princípios de Mayer: contiguidade temporal, sinalização, coerência e segmentação).
 *
 * Roteiro (JSON da cena):
 *   { "layout": "processo", "text": "narração longa (2 a 5 frases)",
 *     "base": "domo" | "pote" | "barras" | "linha" | "corrente" | <qualquer objeto da biblioteca>,
 *     "valores": [..], "rotulos": [..],            (só para "barras")
 *     "etapas": [ { "quando": "palavra dita", "faz": "rotulo", "texto": "Crosta rígida" }, ... ] }
 *
 * Ações ("faz"): mostrar · titulo · rotulo · setas-dentro · setas-fora · subir · descer · calor · numero ·
 *   rachar · explodir · riscar · certo · destacar · trocar · adicionar · multiplicar · encolher · crescer ·
 *   moedas · encher · esvaziar · endurecer · limpar · acao · zoom
 * Tudo é função pura do tempo da cena (determinístico).
 */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => (b <= a ? (t >= b ? 1 : 0) : clamp((t - a) / (b - a)));
  const out3 = (p) => 1 - Math.pow(1 - p, 3);
  const io = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const back = (p) => { const c1 = 1.6, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
  const f = (n) => (+n).toFixed(2);
  // *palavra* = destaque (HTML: marca; SVG: cor de destaque). Sem isso o asterisco aparecia na tela.
  const rich = (s) => esc(s).replace(/\*([^*]+)\*/g, '<mark class="hl static">$1</mark>');
  const richS = (s) => esc(s).replace(/\*([^*]+)\*/g, '<tspan class="ch-hl">$1</tspan>');
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const D2R = Math.PI / 180;

  const C = { x: 500, y: 560 }, R = 235; // centro e raio do objeto no viewBox 1000×1000
  const ACTIONS = ["mostrar", "titulo", "rotulo", "setas-dentro", "setas-fora", "subir", "descer", "calor", "numero", "rachar", "explodir", "riscar", "certo", "destacar", "trocar", "adicionar", "multiplicar", "encolher", "crescer", "moedas", "encher", "esvaziar", "endurecer", "limpar", "acao", "zoom",
    "enviar", "conectar", "desconectar", "minerar", "validar", "consenso", "criptografar", "adulterar"]; // as 8 últimas: cenas de tecnologia (diagram-tech.js)
  const ALIAS = { seta: "setas-dentro", pressao: "setas-fora", "pressão": "setas-fora", expandir: "setas-fora", aquecer: "calor", label: "rotulo", "rótulo": "rotulo", "título": "titulo", quebrar: "rachar", errado: "riscar", ok: "certo", "número": "numero", valor: "numero", aparecer: "mostrar", sumir: "limpar", "ação": "acao", transformar: "trocar",
    transmitir: "enviar", transferir: "enviar", broadcast: "enviar", propagar: "enviar", "novo-bloco": "adicionar", offline: "desconectar", derrubar: "desconectar", hackear: "adulterar", fraudar: "adulterar",
    alterar: "adulterar", confirmar: "validar", verificar: "validar", proteger: "criptografar", cifrar: "criptografar", criptografia: "criptografar" };
  // ação de tecnologia numa base que não a entende → efeito genérico equivalente
  const FALLBACK = { enviar: "setas-fora", conectar: "mostrar", desconectar: "riscar", minerar: "calor", validar: "certo", consenso: "certo", criptografar: "destacar", adulterar: "rachar" };
  const TRANSIENT = new Set(["setas-dentro", "setas-fora", "subir", "descer", "calor", "rachar", "explodir", "riscar", "certo", "destacar", "multiplicar", "moedas", "rotulo", "numero", "endurecer"]);

  /* ------------------------------------------------ bases ------------------------------------------------ */
  // Cada base devolve { svg, set(state) } — state: { heat, hard, fill, air, t }
  const BASES = {
    domo() { // corte transversal (pastel, pão, pneu, bolha…): casca + espaço de ar + recheio
      return {
        svg: `<line x1="70" y1="822" x2="930" y2="822" class="dg-ground"/>
          <path data-d="shell" class="dg-shell"/><path data-d="air" class="dg-air"/>
          <path d="M295 820 A205 160 0 0 1 705 820 Z" class="dg-core"/>`,
        set(g, s) {
          const ry = 335 - 165 * s.empty, rx = 292 - 77 * s.empty, th = 26 + 16 * s.hard;
          const dome = (rx2, ry2) => `M${f(500 - rx2)} 820 A${f(rx2)} ${f(ry2)} 0 0 1 ${f(500 + rx2)} 820 Z`;
          const sh = g.querySelector('[data-d="shell"]'), air = g.querySelector('[data-d="air"]');
          sh.setAttribute("d", dome(rx, ry));
          air.setAttribute("d", dome(Math.max(205, rx - th), Math.max(160, ry - th)));
          const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
          const c1 = mix([236, 207, 166], [214, 132, 62], s.heat), c2 = mix(c1, [150, 70, 24], s.hard * 0.8);
          sh.style.fill = `rgb(${c2})`;
          air.style.fill = `rgb(${mix([250, 240, 224], [252, 226, 196], s.heat)})`;
          air.style.opacity = f(1 - s.empty);
        },
      };
    },
    pote() { // recipiente com nível (poupança, inflação, reserva)
      return {
        svg: `<g transform="translate(500 560) scale(1.3) translate(-500 -560)"><path d="M330 330 L330 300 Q330 280 350 280 L650 280 Q670 280 670 300 L670 330" class="dg-lid"/>
          <clipPath id="__ID__c"><path d="M340 340 Q320 360 320 400 L320 720 Q320 770 370 770 L630 770 Q680 770 680 720 L680 400 Q680 360 660 340 Z"/></clipPath>
          <path d="M340 340 Q320 360 320 400 L320 720 Q320 770 370 770 L630 770 Q680 770 680 720 L680 400 Q680 360 660 340 Z" class="dg-glass"/>
          <g clip-path="url(#__ID__c)"><rect data-d="liq" x="300" width="400" height="500" class="dg-liq"/><path data-d="wave" class="dg-liq2"/></g>
          <path d="M340 340 Q320 360 320 400 L320 720 Q320 770 370 770 L630 770 Q680 770 680 720 L680 400 Q680 360 660 340 Z" class="dg-glassline"/>
          <path d="M360 420 L360 640" class="dg-shine"/></g>`,
        set(g, s) {
          const lv = clamp(s.fill), y = 770 - 430 * lv;
          g.querySelector('[data-d="liq"]').setAttribute("y", f(y));
          const w = Array.from({ length: 21 }, (_, i) => `${i ? "L" : "M"}${300 + i * 20} ${f(y - 6 + Math.sin(i * 0.9 + s.t / 260) * 6)}`).join(" ");
          g.querySelector('[data-d="wave"]').setAttribute("d", `${w} L700 ${f(y + 14)} L300 ${f(y + 14)} Z`);
        },
      };
    },
    barras(sc) { // 2 a 4 barras comparando valores
      const vals = (sc.valores || [100, 40]).slice(0, 4).map((v) => Math.max(0, Number(v) || 0));
      const labs = (sc.rotulos || []).slice(0, 4).map(String);
      const n = Math.max(1, vals.length), max = Math.max(1, ...vals), bw = Math.min(150, 520 / n), gap = (620 - bw * n) / Math.max(1, n - 1 || 1);
      const xs = vals.map((_, i) => (n === 1 ? 500 - bw / 2 : 190 + i * (bw + gap)));
      return {
        n, svg: `<line x1="150" y1="770" x2="850" y2="770" class="dg-ground"/>${vals.map((v, i) => `<rect data-d="b${i}" x="${f(xs[i])}" width="${f(bw)}" rx="10" class="dg-bar ${i % 2 ? "b2" : ""}"/>
          <text data-d="v${i}" x="${f(xs[i] + bw / 2)}" text-anchor="middle" class="dg-barv"></text>
          <text x="${f(xs[i] + bw / 2)}" y="828" text-anchor="middle" class="dg-barl">${esc(labs[i] || "")}</text>`).join("")}`,
        set(g, s) {
          vals.forEach((v, i) => {
            const p = out3(seg(s.t, s.t0 + i * 260, s.t0 + i * 260 + 900)), hh = 430 * (v / max) * p * (s.hi === i ? 1 : 1);
            const b = g.querySelector(`[data-d="b${i}"]`); b.setAttribute("y", f(770 - hh)); b.setAttribute("height", f(hh));
            b.style.opacity = s.hi >= 0 && s.hi !== i ? ".45" : "1";
            const tx = g.querySelector(`[data-d="v${i}"]`); tx.setAttribute("y", f(752 - hh)); tx.textContent = p > 0.02 ? fmt(v * p, v % 1 ? 1 : 0) + (sc.sufixo || "") : "";
          });
        },
      };
    },
    linha(sc) { // gráfico de linha que se desenha (tendência)
      const tr = /desc|cai|queda/.test(sc.tendencia || "") ? -1 : /osc/.test(sc.tendencia || "") ? 0 : 1;
      const pts = Array.from({ length: 13 }, (_, i) => { const x = 190 + i * 52; const base = 640 - tr * i * 26; return [x, base + Math.sin(i * 1.7) * 34 + (i % 3 === 0 ? 18 : 0)]; });
      const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${f(y)}`).join(" ");
      return {
        svg: `<path d="M170 330 L170 780 L850 780" class="dg-axis"/><path d="${d} L814 780 L190 780 Z" class="dg-area" data-d="area"/><path d="${d}" pathLength="100" class="dg-line" data-d="ln"/><circle data-d="dot" r="16" class="dg-dot"/>`,
        set(g, s) {
          const p = io(seg(s.t, s.t0, s.t0 + 2200)), ln = g.querySelector('[data-d="ln"]');
          ln.setAttribute("stroke-dashoffset", f(100 - 100 * p));
          g.querySelector('[data-d="area"]').style.opacity = f(0.22 * p);
          const L = ln.getTotalLength(), pt = ln.getPointAtLength(L * p), dot = g.querySelector('[data-d="dot"]');
          dot.setAttribute("cx", f(pt.x)); dot.setAttribute("cy", f(pt.y)); dot.style.opacity = p > 0.01 ? "1" : "0";
        },
      };
    },
    corrente() { // blocos encadeados (blockchain)
      const xs = [230, 410, 590, 770];
      return {
        svg: xs.map((x, i) => `${i ? `<line x1="${x - 110}" y1="560" x2="${x - 70}" y2="560" class="dg-link" data-d="k${i}"/>` : ""}<g data-d="c${i}"><rect x="${x - 70}" y="490" width="140" height="140" rx="18" class="dg-block"/><text x="${x}" y="578" text-anchor="middle" class="dg-blockt">#${i + 1}</text></g>`).join(""),
        set(g, s) {
          xs.forEach((_, i) => { const p = back(seg(s.t, s.t0 + i * 220, s.t0 + i * 220 + 600)); g.querySelector(`[data-d="c${i}"]`).setAttribute("transform", `translate(${xs[i]} 560) scale(${f(Math.max(0.001, p))}) translate(${-xs[i]} -560)`); });
          xs.forEach((_, i) => { if (i) g.querySelector(`[data-d="k${i}"]`).style.opacity = f(seg(s.t, s.t0 + i * 220, s.t0 + i * 220 + 300)); });
        },
      };
    },
  };
  const nfmt = {};
  function fmt(v, d) { nfmt[d] = nfmt[d] || new Intl.NumberFormat("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d }); return nfmt[d].format(v); }

  function propSVG(name) {
    const I = window.RS_ILLU;
    return `<g transform="translate(240 300) scale(1.3)">${I ? I.svg(I.has(name) ? name : "lampada") : ""}</g>`;
  }

  /* ------------------------------------------------ peças de efeito ------------------------------------------------ */
  const arrowPath = (x1, y1, x2, y2, head = 26) => {
    const a = Math.atan2(y2 - y1, x2 - x1), h1 = a + 150 * D2R, h2 = a - 150 * D2R;
    return `M${f(x1)} ${f(y1)} L${f(x2)} ${f(y2)} M${f(x2 + Math.cos(h1) * head)} ${f(y2 + Math.sin(h1) * head)} L${f(x2)} ${f(y2)} L${f(x2 + Math.cos(h2) * head)} ${f(y2 + Math.sin(h2) * head)}`;
  };
  const SLOTS = [[-1, -1], [1, -1], [-1, 0.2], [1, 0.2], [-1, 1], [1, 1]];

  function build(sc, opts = {}) {
    const uid = "dg" + Math.random().toString(36).slice(2, 8);
    const etapas = (Array.isArray(sc.etapas) ? sc.etapas : []).slice(0, 10).map((e) => {
      const faz0 = String(e.faz || e.acao || e.action || "mostrar").toLowerCase().trim();
      return { ...e, faz: ACTIONS.includes(faz0) ? faz0 : ALIAS[faz0] || "destacar", quando: String(e.quando || e.palavra || e.on || "") };
    });
    let baseName = String(sc.base || "").toLowerCase().trim().replace(/\s+/g, "-");
    const I = window.RS_ILLU, EX = window.RS_DIAG_EXTRA || {}, BA = window.RS_DIAG_ALIAS || {};
    if (BA[baseName]) baseName = BA[baseName];
    if (!BASES[baseName] && !EX[baseName] && !(I && I.has(baseName))) baseName = I ? I.guess(sc.text).prop : "lampada";
    const B = BASES[baseName] ? BASES[baseName](sc) : EX[baseName] ? EX[baseName](sc) : null;
    const HANDLES = (B && B.handles) || new Set();
    for (const e of etapas) if (!HANDLES.has(e.faz) && FALLBACK[e.faz]) e.faz = FALLBACK[e.faz];
    // contorno do objeto (elipse) e centro de interesse — tudo se posiciona em relação a eles
    const GEO = { domo: { x: 500, y: 822, rx: 292, ry: 335, mx: 500, my: 655, top: 487, up: true }, pote: { x: 500, y: 534, rx: 247, ry: 325, mx: 500, my: 580, top: 196 },
      barras: { x: 500, y: 560, rx: 330, ry: 230, mx: 500, my: 560, top: 330 }, linha: { x: 500, y: 560, rx: 330, ry: 230, mx: 500, my: 560, top: 330 }, corrente: { x: 500, y: 560, rx: 340, ry: 120, mx: 500, my: 560, top: 470 } }[baseName] || (B && B.geo)
      || { x: 500, y: 560, rx: 258, ry: 258, mx: 500, my: 560, top: 300 };
    const C = { x: GEO.mx, y: GEO.my }, R = Math.min(GEO.rx, GEO.ry);
    const onEdge = (deg, k = 1) => [GEO.x + Math.cos(deg * D2R) * GEO.rx * k, GEO.y + Math.sin(deg * D2R) * GEO.ry * k];
    const baseSvg = (B ? B.svg : propSVG(baseName)).replace(/__ID__/g, uid);

    // efeitos pré-desenhados (um grupo por etapa), ligados/desligados pelo tempo
    const usedSlots = new Set();
    const fx = etapas.map((e, i) => {
      const id = `${uid}e${i}`;
      if (HANDLES.has(e.faz) && e.faz !== "rotulo" && e.faz !== "numero" && e.faz !== "titulo") return `<g data-e="${i}"></g>`; // a própria cena anima
      switch (e.faz) {
        case "setas-dentro": {
          const angs = GEO.up ? [-165, -128, -90, -52, -15] : [-150, -110, -70, -30, 10, 170];
          return `<g data-e="${i}" class="dg-fx">${angs.map((a) => { const [x1, y1] = onEdge(a, 1.42), [x2, y2] = onEdge(a, 1.09); return `<path class="dg-arrow in" data-a="${a}" d="${arrowPath(x1, y1, x2, y2)}"/>`; }).join("")}</g>`;
        }
        case "setas-fora": {
          const cy = GEO.up ? 790 : C.y, angs = GEO.up ? [-160, -125, -90, -55, -20] : [-90, -30, 30, 90, 150, 210];
          const rx = GEO.up ? GEO.rx * 0.86 : R * 0.78, ry = GEO.up ? (GEO.y - GEO.top) * 0.84 : R * 0.78;
          return `<g data-e="${i}" class="dg-fx">${angs.map((a) => `<path class="dg-arrow out" d="${arrowPath(C.x + Math.cos(a * D2R) * 50, cy + Math.sin(a * D2R) * 45, C.x + Math.cos(a * D2R) * rx, cy + Math.sin(a * D2R) * ry, 24)}"/>`).join("")}</g>`;
        }
        case "subir": case "descer": {
          const up = e.faz === "subir", x = Math.min(905, GEO.x + GEO.rx + 120), y1 = up ? 760 : 380, y2 = up ? 380 : 760;
          return `<g data-e="${i}" class="dg-fx"><path class="dg-arrow big ${up ? "good" : "bad"}" pathLength="100" d="${arrowPath(x, y1, x, y2, 46)}"/>${e.texto || e.valor != null ? `<text x="${x}" y="${up ? 340 : 820}" text-anchor="middle" class="dg-tag ${up ? "good" : "bad"}">${richS(e.texto || e.valor)}</text>` : ""}</g>`;
        }
        case "calor": return `<g data-e="${i}" class="dg-fx">${[0, 1, 2, 3].map((k) => `<path class="dg-heat" d="M${360 + k * 95} 960 q 22 -30 0 -60 q -22 -30 0 -60 q 22 -30 0 -60" pathLength="100"/>`).join("")}</g>`;
        case "numero": {
          const txt = String(e.texto ?? e.valor ?? "");
          return `<g data-e="${i}" class="dg-fx"><text x="${C.x}" y="${GEO.up ? 700 : Math.max(170, GEO.top - 30)}" text-anchor="middle" class="dg-num" data-num="${esc(String(txt).replace(/\*/g, ""))}"></text></g>`;
        }
        case "rachar": case "explodir": {
          const y = GEO.up ? GEO.top + 2 : C.y - R * 0.55;
          const crack = `M${C.x - 70} ${y + 8} L${C.x - 30} ${y + 52} L${C.x + 4} ${y + 14} L${C.x + 36} ${y + 70} L${C.x + 74} ${y + 26}`;
          const bits = e.faz === "explodir" ? Array.from({ length: 12 }, (_, k) => `<rect class="dg-bit" data-k="${k}" x="-9" y="-9" width="18" height="18" rx="3"/>`).join("") : Array.from({ length: 5 }, (_, k) => `<circle class="dg-bit" data-k="${k}" r="6"/>`).join("");
          return `<g data-e="${i}" class="dg-fx" data-y="${y}"><path class="dg-crack" pathLength="100" d="${crack}"/>${bits}</g>`;
        }
        case "riscar": return `<g data-e="${i}" class="dg-fx"><path class="dg-x" pathLength="100" d="M${C.x - 190} ${C.y - 190} L${C.x + 190} ${C.y + 190}"/><path class="dg-x" pathLength="100" d="M${C.x + 190} ${C.y - 190} L${C.x - 190} ${C.y + 190}"/></g>`;
        case "certo": { const ox = Math.min(900, C.x + GEO.rx * 0.85), oy = Math.max(110, (GEO.up ? GEO.top : C.y - R) - 10); return `<g data-e="${i}" class="dg-fx" data-ox="${f(ox)}" data-oy="${f(oy)}"><circle cx="${f(ox)}" cy="${f(oy)}" r="78" class="dg-okc"/><path class="dg-ok" pathLength="100" d="M${f(ox - 36)} ${f(oy)} L${f(ox - 9)} ${f(oy + 29)} L${f(ox + 40)} ${f(oy - 30)}"/></g>`; }
        case "destacar": if (baseName === "barras" && e.alvo != null) return `<g data-e="${i}"></g>`; return `<g data-e="${i}" class="dg-fx"><ellipse cx="${GEO.x}" cy="${GEO.up ? GEO.y - GEO.ry * 0.45 : GEO.y}" rx="${GEO.rx + 55}" ry="${GEO.up ? GEO.ry * 0.75 + 40 : GEO.ry + 55}" class="dg-ring" pathLength="100"/></g>`;
        case "multiplicar": return `<g data-e="${i}" class="dg-fx">${[[-330, -250], [330, -250], [-360, 60], [360, 60], [-280, 330], [280, 330]].map(([dx, dy], k) => `<g class="dg-copy" data-k="${k}" data-dx="${dx}" data-dy="${dy}"><g transform="translate(${C.x + dx} ${C.y + dy}) scale(.32) translate(${-C.x} ${-C.y})">${propSVG(B ? "moedas" : baseName)}</g></g>`).join("")}</g>`;
        case "moedas": return `<g data-e="${i}" class="dg-fx">${Array.from({ length: 14 }, (_, k) => `<g class="dg-coin" data-k="${k}"><ellipse rx="30" ry="30" class="dg-coinc"/><ellipse rx="19" ry="19" class="dg-coini"/></g>`).join("")}</g>`;
        case "trocar": case "adicionar":
          return `<g data-e="${i}" class="dg-fx dg-obj2" data-kind="${e.faz}">${e.faz === "adicionar" ? `<path class="dg-arrow mid" d="${arrowPath(C.x - 60, C.y, C.x + 60, C.y, 30)}"/>` : ""}<g class="dg-o2">${BASES[String(e.objeto || "").toLowerCase()] ? "" : propSVG(String(e.objeto || "moedas").toLowerCase())}</g>${e.texto && e.faz === "adicionar" ? `<text x="${C.x + 230}" y="${C.y + 250}" text-anchor="middle" class="dg-lab">${richS(e.texto)}</text>` : ""}</g>`;
        case "rotulo": {
          const cand = SLOTS.map((v, k) => k).filter((k) => (!GEO.up || SLOTS[k][1] < 1) && (e.lado === "direita" ? SLOTS[k][0] > 0 : e.lado === "esquerda" ? SLOTS[k][0] < 0 : true));
          const pick = cand.find((k) => !usedSlots.has(k)) ?? cand[0]; usedSlots.add(pick);
          const [sx, sy] = SLOTS[pick];
          const ang = sy < 0 ? (sx < 0 ? -130 : -50) : sy > 0.5 ? (sx < 0 ? 130 : 50) : (sx < 0 ? (GEO.up ? -158 : 180) : (GEO.up ? -22 : 0));
          const [tx, ty] = onEdge(ang, GEO.up ? 0.8 : 0.82);
          const lx = GEO.x + sx * (GEO.rx + 40), ly = sy < 0 ? GEO.top - 85 : sy > 0.5 ? GEO.y + GEO.ry + 90 : (GEO.up ? GEO.top + 40 : GEO.y);
          return `<g data-e="${i}" class="dg-fx dg-callout" data-lx="${f(lx)}" data-ly="${f(ly)}" data-tx="${f(tx)}" data-ty="${f(ty)}"><path class="dg-leader" pathLength="100"/><circle cx="${f(tx)}" cy="${f(ty)}" r="10" class="dg-pin"/><rect class="dg-labbg" rx="12"/><text x="${f(lx)}" y="${f(ly + 16)}" text-anchor="middle" class="dg-lab">${richS(e.texto || e.quando)}</text></g>`;
        }
        default: return `<g data-e="${i}"></g>`;
      }
    });

    const el = document.createElement("section");
    el.className = "scene l-proc";
    el.innerHTML = `<div class="dg-head"><div class="dg-title">${rich(sc.title || "")}</div>${etapas.filter((e) => e.faz === "titulo").map((e, k) => `<div class="dg-title alt" data-t="${k}">${rich(e.texto || e.quando)}</div>`).join("")}</div>
      <svg class="dg-svg" viewBox="${GEO.up ? "0 300 1000 690" : "0 100 1000 880"}" overflow="visible">
        <g class="dg-cam"><g class="dg-back"></g>
          <g class="dg-objw"><g class="dg-obj">${baseSvg}</g></g>
          <g class="dg-fxl">${fx.join("")}</g></g>
      </svg>`;
    const q = (s) => el.querySelector(s);
    const obj = q(".dg-obj"), objw = q(".dg-objw"), cam = q(".dg-cam");
    const fxEls = etapas.map((_, i) => el.querySelector(`[data-e="${i}"]`));
    const titles = [...el.querySelectorAll(".dg-title")];
    let T = [], clearAt = [], showAt = 150, durMs = 8000;

    return {
      el, etapas,
      /** times: ms (relativos à cena) de cada etapa, já calculados pelo motion.js a partir das palavras */
      layout(times, ctx, ends = []) {
        T = times; durMs = (ctx && (ctx.dur || ctx.ae)) || durMs; showAt = Math.max(60, (etapas.findIndex((e) => e.faz === "mostrar") >= 0 ? T[etapas.findIndex((e) => e.faz === "mostrar")] : Math.min(500, ctx.as)) - 60);
        clearAt = etapas.map((e, i) => {
          let c = Infinity;
          if (TRANSIENT.has(e.faz)) for (let j = i + 1; j < etapas.length; j++) if (etapas[j].faz === "limpar" || (e.faz === "numero" && etapas[j].faz === "numero")) { c = T[j]; break; } // número novo toma o lugar do anterior
          return Math.min(c, ends[i] != null ? ends[i] : Infinity);
        });
        // fundo dos rótulos: mede o texto real
        el.querySelectorAll(".dg-callout").forEach((g) => {
          const tx = g.querySelector("text"); let bb = tx.getBBox();
          if (bb.width > 390) { tx.style.fontSize = f(46 * 390 / bb.width) + "px"; bb = tx.getBBox(); }
          // mantém a etiqueta inteira dentro do quadro
          let lx = Number(g.dataset.lx); const half = bb.width / 2 + 26;
          lx = Math.max(half + 4, Math.min(996 - half, lx)); g.dataset.lx = f(lx); tx.setAttribute("x", f(lx)); bb = tx.getBBox();
          const r = g.querySelector(".dg-labbg");
          r.setAttribute("x", f(bb.x - 22)); r.setAttribute("y", f(bb.y - 8)); r.setAttribute("width", f(bb.width + 44)); r.setAttribute("height", f(bb.height + 16));
          const ly = Number(g.dataset.ly), tx2 = Number(g.dataset.tx), ty2 = Number(g.dataset.ty);
          const ex = Math.max(bb.x - 22, Math.min(bb.x + bb.width + 22, tx2)), ey = ty2 > ly ? bb.y + bb.height + 8 : bb.y - 8;
          g.querySelector(".dg-leader").setAttribute("d", `M${f(ex)} ${f(ey)} L${f(tx2)} ${f(ty2)}`);
        });
      },
      cues() { return etapas.map((e, i) => ({ at: T[i], el: e.faz === "rotulo" ? fxEls[i] : obj, faz: e.faz })).filter((c) => ["rotulo", "mostrar", "numero", "rachar", "explodir", "trocar", "adicionar", "destacar"].includes(c.faz)); },
      update(ts) {
        // estado acumulado da base
        const st = { t: ts, t0: showAt, heat: 0, hard: 0, empty: 0, fill: 0.15, hi: -1, dur: durMs, ev: etapas.map((e, i) => ({ faz: e.faz, t: T[i], alvo: e.alvo, end: clearAt[i] })) };
        let scale = 1, dx = 0, zoom = 1, shake = 0, swap = 0, side = 0;
        etapas.forEach((e, i) => {
          const p = out3(seg(ts, T[i], T[i] + 900)), on = ts >= T[i] ? 1 : 0, clr = 1 - seg(ts, clearAt[i], clearAt[i] + 450);
          if (HANDLES.has(e.faz) && !(e.faz === "destacar" && baseName === "barras")) return;
          switch (e.faz) {
            case "calor": st.heat = Math.max(st.heat, p); break;
            case "endurecer": st.hard = Math.max(st.hard, p); break;
            case "esvaziar": st.empty = Math.max(st.empty, io(seg(ts, T[i], T[i] + 1400))); st.fill = st.fill * (1 - io(seg(ts, T[i], T[i] + 1400))); scale *= baseName === "domo" || B ? 1 : 1 - 0.25 * p; break;
            case "encher": { const v = e.valor != null ? clamp(Number(e.valor) / 100) : 0.85; st.fill = st.fill + (v - st.fill) * io(seg(ts, T[i], T[i] + 1600)); break; }
            case "encolher": scale *= 1 - 0.38 * io(seg(ts, T[i], T[i] + 1200)); break;
            case "crescer": scale *= 1 + 0.25 * back(seg(ts, T[i], T[i] + 900)); break;
            case "zoom": zoom = 1 + 0.22 * io(seg(ts, T[i], T[i] + 1100)); break;
            case "rachar": case "explodir": shake += on * Math.sin(ts / 18) * 10 * (1 - seg(ts, T[i], T[i] + 500)) * clr; break;
            case "trocar": swap = io(seg(ts, T[i], T[i] + 900)); break;
            case "adicionar": side = io(seg(ts, T[i], T[i] + 900)); break;
            case "destacar": if (B && BASES.barras && e.alvo != null) st.hi = on ? Number(e.alvo) | 0 : st.hi; break;
          }
        });
        const appear = back(seg(ts, showAt, showAt + 700));
        // objeto principal: entrada, escala, troca (vira de lado), divide a tela com o 2º objeto
        const flipA = swap < 0.5 ? Math.max(0.001, 1 - 2 * swap) : 0.001, ox = -230 * side, os = 1 - 0.36 * side;
        const k = Math.max(0.001, appear * os * scale);
        objw.setAttribute("transform", `translate(${f(ox + shake)} 0) translate(${C.x} ${C.y}) scale(${f(k * flipA)} ${f(k)}) translate(${-C.x} ${-C.y})`);
        objw.style.opacity = swap >= 0.5 ? "0" : f(clamp(appear * 3));
        if (B) B.set(obj, st);
        cam.setAttribute("transform", `translate(${C.x} ${C.y}) scale(${f(zoom)}) translate(${-C.x} ${-C.y})`);

        etapas.forEach((e, i) => {
          const g = fxEls[i]; if (!g || !g.getAttribute) return;
          if (HANDLES.has(e.faz) && !["rotulo", "numero", "titulo"].includes(e.faz)) return;
          const t0 = T[i], p = seg(ts, t0, t0 + 700), clr = 1 - seg(ts, clearAt[i], clearAt[i] + 450);
          const vis = ts >= t0 ? clr : 0;
          g.style.opacity = f(vis);
          if (!vis) return;
          const lt = ts - t0;
          switch (e.faz) {
            case "setas-dentro": g.querySelectorAll(".dg-arrow").forEach((a, k) => { const ang = Number(a.dataset.a) * D2R, push = out3(seg(lt, k * 90, k * 90 + 500)) * 60 + Math.sin(lt / 160 + k) * 10; a.setAttribute("transform", `translate(${f(-Math.cos(ang) * (60 - push))} ${f(-Math.sin(ang) * (60 - push))})`); a.style.opacity = f(seg(lt, k * 90, k * 90 + 250)); }); break;
            case "setas-fora": g.querySelectorAll(".dg-arrow").forEach((a, k) => { const s = out3(seg(lt, k * 70, k * 70 + 600)) * (1 + 0.06 * Math.sin(lt / 140 + k)); const cy = GEO.up ? 790 : C.y; a.setAttribute("transform", `translate(${C.x} ${cy}) scale(${f(Math.max(0.001, s))}) translate(${-C.x} ${-cy})`); }); break;
            case "subir": case "descer": { const a = g.querySelector(".dg-arrow"); a.setAttribute("stroke-dasharray", "100"); a.setAttribute("stroke-dashoffset", f(100 - 100 * out3(seg(lt, 0, 800)))); const tg = g.querySelector(".dg-tag"); if (tg) tg.style.opacity = f(seg(lt, 500, 800)); break; }
            case "calor": g.querySelectorAll(".dg-heat").forEach((h, k) => { h.setAttribute("stroke-dasharray", "40 60"); h.setAttribute("stroke-dashoffset", f(-((lt / 14 + k * 25) % 100))); h.style.opacity = f(seg(lt, k * 120, k * 120 + 400) * 0.85); }); break;
            case "numero": { const t = g.querySelector(".dg-num"), raw = t.dataset.num, m = raw.match(/-?\d+(?:[.,]\d+)?/); if (m) { const v = Number(m[0].replace(",", ".")), d = (m[0].split(/[.,]/)[1] || "").length; t.textContent = raw.replace(m[0], fmt(v * out3(seg(lt, 0, 1100)), d)); } else t.textContent = raw; t.setAttribute("transform", `translate(${C.x} ${t.getAttribute("y")}) scale(${f(back(seg(lt, 0, 500)))}) translate(${-C.x} ${-t.getAttribute("y")})`); break; }
            case "rachar": case "explodir": { g.querySelector(".dg-crack").setAttribute("stroke-dashoffset", f(100 - 100 * out3(seg(lt, 0, 350)))); const y = Number(g.dataset.y); g.querySelectorAll(".dg-bit").forEach((b, k) => { const n = e.faz === "explodir" ? 12 : 5, a = (-90 + (k - (n - 1) / 2) * (e.faz === "explodir" ? 28 : 22)) * D2R, d = out3(seg(lt, 0, 700)) * (e.faz === "explodir" ? 260 : 90); b.setAttribute("transform", `translate(${f(C.x + Math.cos(a) * d)} ${f(y + Math.sin(a) * d + 0.0004 * lt * lt * (e.faz === "explodir" ? 1 : 0.4))}) rotate(${f(lt / 3 + k * 40)})`); b.style.opacity = f(1 - seg(lt, 500, 1100)); }); break; }
            case "riscar": g.querySelectorAll(".dg-x").forEach((x, k) => x.setAttribute("stroke-dashoffset", f(100 - 100 * out3(seg(lt, k * 220, k * 220 + 350))))); break;
            case "certo": { const ox = g.dataset.ox, oy = g.dataset.oy; g.querySelector(".dg-okc").setAttribute("transform", `translate(${ox} ${oy}) scale(${f(Math.max(0.001, back(seg(lt, 0, 450))))}) translate(${-ox} ${-oy})`); } g.querySelector(".dg-ok").setAttribute("stroke-dashoffset", f(100 - 100 * out3(seg(lt, 200, 600)))); break;
            case "destacar": { const r = g.querySelector(".dg-ring"); if (!r) break; const cx0 = 0, cx = Number(r.getAttribute("cx")), cy = Number(r.getAttribute("cy")); r.setAttribute("stroke-dashoffset", f(-lt / 40)); r.setAttribute("transform", `translate(${cx} ${cy}) scale(${f(0.9 + 0.1 * out3(p) + 0.025 * Math.sin(lt / 200))}) translate(${-cx} ${-cy})`); break; }
            case "multiplicar": g.querySelectorAll(".dg-copy").forEach((c, k) => { const s = back(seg(lt, k * 140, k * 140 + 500)); const dx = Number(c.dataset.dx), dy = Number(c.dataset.dy); c.setAttribute("transform", `translate(${C.x + dx} ${C.y + dy}) scale(${f(Math.max(0.001, s))}) translate(${-(C.x + dx)} ${-(C.y + dy)})`); }); break;
            case "moedas": g.querySelectorAll(".dg-coin").forEach((c, k) => { const h1 = ((k * 97) % 100) / 100, h2 = ((k * 57 + 13) % 100) / 100, pp = seg(lt, h1 * 900, h1 * 900 + 1300); const y = 120 + 720 * (pp * pp), x = 230 + h2 * 540; c.setAttribute("transform", `translate(${f(x)} ${f(y)}) scale(${f(Math.abs(Math.cos(lt / 160 + k)) * 0.8 + 0.2)} 1)`); c.style.opacity = pp > 0 && pp < 1 ? "1" : "0"; }); break;
            case "trocar": { const o2 = g.querySelector(".dg-o2"), sw = io(seg(lt, 0, 900)), k = sw < 0.5 ? 0.001 : (2 * sw - 1); o2.setAttribute("transform", `translate(${C.x} ${C.y}) scale(${f(Math.max(0.001, k))} 1) translate(${-C.x} ${-C.y})`); break; }
            case "adicionar": { const o2 = g.querySelector(".dg-o2"), s = back(seg(lt, 250, 900)) * 0.64; o2.setAttribute("transform", `translate(${C.x + 230} ${C.y}) scale(${f(Math.max(0.001, s))}) translate(${-C.x} ${-C.y})`); const a = g.querySelector(".dg-arrow"); a.style.opacity = f(seg(lt, 450, 800)); const tx = g.querySelector("text"); if (tx) tx.style.opacity = f(seg(lt, 700, 1000)); break; }
            case "rotulo": { const ld = g.querySelector(".dg-leader"); ld.setAttribute("stroke-dashoffset", f(100 - 100 * out3(seg(lt, 250, 650)))); const lx = Number(g.dataset.lx), ly = Number(g.dataset.ly), s = back(seg(lt, 150, 600)); for (const n of [g.querySelector(".dg-labbg"), g.querySelector(".dg-lab")]) n.setAttribute("transform", `translate(${lx} ${ly}) scale(${f(Math.max(0.001, s))}) translate(${-lx} ${-ly})`); g.querySelector(".dg-pin").style.opacity = f(seg(lt, 300, 450)); break; }
            case "acao": { const I2 = window.RS_ILLU; if (I2 && !B) I2.act(obj, baseName, e.nome || e.texto || "pulsar", seg(lt, 0, 1800), lt); break; }
          }
        });
        // títulos: o último "titulo" já dito fica; o título inicial some quando outro entra
        const tIdx = etapas.map((e, i) => (e.faz === "titulo" ? i : -1)).filter((i) => i >= 0);
        let cur = -1; tIdx.forEach((i, k) => { if (ts >= T[i]) cur = k; });
        titles.forEach((tn, k) => {
          const isBase = k === 0, kk = k - 1;
          let o;
          if (isBase) o = cur < 0 ? out3(seg(ts, 0, 500)) : 1 - seg(ts, T[tIdx[0]], T[tIdx[0]] + 300);
          else o = kk === cur ? out3(seg(ts, T[tIdx[kk]], T[tIdx[kk]] + 450)) : kk < cur ? 1 - seg(ts, T[tIdx[cur]], T[tIdx[cur]] + 300) : 0;
          tn.style.opacity = f(o); tn.style.transform = `translateY(${f((1 - o) * 18)}px)`;
        });
      },
    };
  }

  window.RS_DIAG = { build, actions: ACTIONS, get bases() { return [...Object.keys(BASES), ...Object.keys(window.RS_DIAG_EXTRA || {})]; } };
})();
