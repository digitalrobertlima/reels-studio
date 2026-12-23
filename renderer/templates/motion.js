/*
 * Reels Studio — motor de movimento determinístico.
 *
 * Regra de ouro: NADA aqui usa relógio próprio (rAF, setTimeout, Date.now).
 * Todo estado visual é calculado a partir de um único número: o tempo em ms.
 *   window.__load(job, timeline)  → monta as cenas (assíncrono: espera fontes)
 *   window.__seekTo(ms)           → posiciona o quadro exatamente naquele instante
 *   window.__estimateTimeline(job)→ timeline aproximada (usada no preview do PWA)
 *
 * O capture.js chama __seekTo para cada quadro (30 fps) e tira o screenshot.
 * O preview do PWA chama __seekTo a 60 fps com o relógio do celular.
 */
(function () {
  "use strict";

  const W = 1080;
  const CONTENT_W = W - 72 * 2; // safe zone lateral
  const EXIT_MS = 320;

  /* ---------------- utilidades ---------------- */
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => (b <= a ? (t >= b ? 1 : 0) : clamp((t - a) / (b - a)));
  const lerp = (a, b, p) => a + (b - a) * p;
  const E = {
    linear: (p) => p,
    out3: (p) => 1 - Math.pow(1 - p, 3),
    out5: (p) => 1 - Math.pow(1 - p, 5),
    inout: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
    expo: (p) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p)),
    back: (p) => { const c1 = 1.55, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); },
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const h = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };

  // "Texto com *destaque*" → palavras separadas (para entrada escalonada) + <mark> animável
  function wordsHTML(text) {
    const parts = String(text ?? "").split(/(\*[^*]+\*)/g).filter(Boolean);
    const word = (w) => `<span class="w"><span class="wi">${esc(w)}</span></span>`;
    const chunks = [];
    parts.forEach((part, i) => {
      const hl = /^\*[^*]+\*$/.test(part);
      const ws = (hl ? part.slice(1, -1) : part).split(/\s+/).filter(Boolean);
      if (!ws.length) return;
      // "*estoura*?" → a pontuação fica grudada (sem quebra de linha entre elas)
      const glued = i > 0 && chunks.length && !/\s$/.test(parts[i - 1]) && !/^\s/.test(part);
      if (hl) {
        const html = `<mark class="hl">${ws.map(word).join(" ")}</mark>`;
        if (glued) chunks[chunks.length - 1] = `<span class="nb">${chunks[chunks.length - 1]}${html}</span>`;
        else chunks.push(html);
      } else {
        const list = ws.map(word);
        if (glued) chunks[chunks.length - 1] = `<span class="nb">${chunks[chunks.length - 1]}${list.shift()}</span>`;
        chunks.push(...list);
      }
    });
    return chunks.join(" ");
  }
  const plain = (text) => String(text ?? "").replace(/\*/g, "");
  // palavra normalizada (sem acento/pontuação) para casar o roteiro com a fala
  const normW = (w) => String(w ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9%$]+/g, "");
  /** Palavras da cena em ms relativos à cena. Usa os tempos reais do TTS; sem eles, estima pelo tamanho. */
  function sceneWords(text, tlScene, as, ae) {
    const raw = tlScene && Array.isArray(tlScene.words) && tlScene.words.length ? tlScene.words : null;
    if (raw) return raw.flatMap((w) => {
      const s = as + Number(w.s), e = as + Number(w.e), partes = String(w.w ?? "").split(/\s+/).filter(normW);
      if (partes.length < 2) return [{ n: normW(w.w), s, e }];
      // a voz do canal junta o número com a palavra seguinte ("39 reais", "22 de dezembro"): reparte o tempo entre elas, e número por extenso é mais comprido
      const peso = partes.map((p) => (/\d/.test(p) ? 2 + 4 * p.replace(/\D/g, "").length : 1 + normW(p).length)), soma = peso.reduce((x, y) => x + y, 0);
      let ac = 0;
      return partes.map((p, i) => { const a = ac / soma; ac += peso[i]; return { n: normW(p), s: s + a * (e - s), e: s + (ac / soma) * (e - s) }; });
    }).filter((w) => w.n);
    const toks = plain(text).split(/\s+/).filter(Boolean);
    const wts = toks.map((t) => normW(t).length + 1 + (/[.!?]$/.test(t) ? 5 : /[,;:]$/.test(t) ? 2 : 0));
    const sum = wts.reduce((a, b) => a + b, 0) || 1, span = Math.max(400, ae - as);
    let acc = 0;
    return toks.map((t, i) => { const a = acc / sum; acc += wts[i]; return { n: normW(t), s: as + a * span, e: as + (acc / sum) * span }; }).filter((w) => w.n);
  }
  /** Momento (ms da cena) em que a voz começa a dizer `query` (uma ou mais palavras), depois de `after`. */
  function wordAt(words, query, after = -Infinity) {
    const q = plain(query).split(/\s+/).map(normW).filter(Boolean);
    if (!q.length || !words.length) return null;
    const eq = (a, b) => a === b || (b.length >= 4 && a.startsWith(b)) || (a.length >= 4 && b.startsWith(a));
    for (const pass of [0, 1]) {
      for (let i = 0; i < words.length; i++) {
        if (words[i].s < after - 1) continue;
        if (pass === 0 ? q.every((qq, k) => words[i + k] && eq(words[i + k].n, qq)) : eq(words[i].n, q[0])) return words[i].s;
      }
    }
    return after > -Infinity ? wordAt(words, query) : null;
  }
  /** "passos" numa lista: o item i entra quando a voz diz a palavra dele (sem isso, vale o tempo de costume). */
  function naPalavra(sc, ctx, at) {
    if (!Array.isArray(sc.passos)) return at;
    let prev = -Infinity;
    return at.map((a, i) => {
      const x = sc.passos[i] ? ctx.wordAt(sc.passos[i], prev === -Infinity ? prev : prev + 121) : null;
      return (prev = Math.max(x == null ? a : x - 120, prev === -Infinity ? 300 : prev + 250));
    });
  }
  const comSom = (sc, at, faz = "mostrar") => (Array.isArray(sc.passos) ? at.map((x) => ({ at: x, faz })) : null);
  /** Tempo de início de cada token do texto (para legendas exatas). */
  function tokenTimes(text, words) {
    const toks = plain(text).split(/\s+/).filter(Boolean), out = new Array(toks.length).fill(null);
    let j = 0;
    toks.forEach((t, i) => { const n = normW(t); if (!n) return; for (let k = j; k < Math.min(words.length, j + 5); k++) if (words[k].n === n || (n.length >= 3 && (words[k].n.startsWith(n) || n.startsWith(words[k].n)))) { out[i] = words[k].s; j = k + 1; return; } });
    for (let i = 0; i < out.length; i++) if (out[i] == null) { let a = i - 1, b = i + 1; while (b < out.length && out[b] == null) b++; const ta = a >= 0 ? out[a] : (words[0] ? words[0].s : 0), tb = b < out.length ? out[b] : (words.length ? words[words.length - 1].e : ta); out[i] = ta + (tb - ta) * ((i - a) / (b - a)); }
    return out;
  }
  const richHTML = (text) => esc(text).replace(/\*([^*]+)\*/g, '<mark class="hl static">$1</mark>');

  const nf = {};
  function fmtNumber(v, decimals) {
    const key = decimals | 0;
    nf[key] = nf[key] || new Intl.NumberFormat("pt-BR", { minimumFractionDigits: key, maximumFractionDigits: key });
    return nf[key].format(v);
  }

  // Ajusta a fonte para caber (busca binária). Rodado uma vez no __load.
  /* 16:9: garante que a cena cabe no telão (952 x 952 px). Vários layouts foram desenhados para a área do vertical (1190 px de
   * altura): lista com 4+ itens compridos, timeline e ranking com números enormes passavam da borda e saíam cortados.
   * Mede a altura real do conteúdo (soma dos filhos, sem transformações de animação) e a largura que transborda; se não
   * couber, reduz os filhos com zoom (o flex recentra). Não mexe no vertical. */
  function fitTelao(el) {
    const H = el.clientHeight, W = el.clientWidth;
    if (!H || !W) return;
    const kids = [...el.children].filter((c) => { const st = getComputedStyle(c); return st.display !== "none" && st.position !== "absolute" && st.position !== "fixed"; });
    if (!kids.length) return;
    const est = getComputedStyle(el), gap = parseFloat(est.rowGap) || 0;
    const k = el.getBoundingClientRect().height / H || 1; // o #scenes do 16:9 é escalado (0,81)
    const hOf = (c) => (typeof c.offsetHeight === "number" ? c.offsetHeight : c.getBoundingClientRect().height / k); // <svg> não tem offsetHeight
    const needH = kids.reduce((a, c) => { const st = getComputedStyle(c); return a + hOf(c) + (parseFloat(st.marginTop) || 0) + (parseFloat(st.marginBottom) || 0); }, 0) + gap * (kids.length - 1);
    const needW = Math.max(W, el.scrollWidth);
    if (!isFinite(needH) || !isFinite(needW) || (needH <= H + 2 && needW <= W + 2)) return;
    const z = Math.max(0.55, Math.min(1, (H - 8) / needH, (W - 4) / needW));
    for (const c of kids) c.style.zoom = String(z);
    const ew = el.getBoundingClientRect().width;
    for (const c of kids) if (c.getBoundingClientRect().width < ew * 0.97) c.style.alignSelf = "center"; // bloco de largura fixa: centraliza
    el.dataset.zoom = z.toFixed(3);
  }
  function fit(el, max, min, maxH) {
    const scn = el.closest(".scene");
    if (scn && scn.clientHeight) maxH = Math.min(maxH, scn.clientHeight * 0.78);
    if (document.getElementById("stage").classList.contains("has-avatar")) { max = Math.round(max * 0.82); min = Math.round(min * 0.85); }
    let lo = min, hi = max;
    el.style.fontSize = max + "px";
    if (el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= maxH) return max;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      el.style.fontSize = mid + "px";
      if (el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= maxH) lo = mid; else hi = mid;
    }
    el.style.fontSize = lo + "px";
    return lo;
  }

  /* ---------------- personalidade de movimento por tema ---------------- */
  const THEME_MOTION = {
    "brutalist-tech":   { word: "word",  card: "wipe",  item: "slide-l", stagger: 70,  dur: 620, zoom: 0.025 },
    "editorial-luxury": { word: "blur",  card: "rise",  item: "rise",    stagger: 95,  dur: 900, zoom: 0.018 },
    "cyber-data":       { word: "word",  card: "scale", item: "slide-l", stagger: 55,  dur: 560, zoom: 0.02 },
    "kinetic-impact":   { word: "pop",   card: "pop",   item: "pop",     stagger: 60,  dur: 480, zoom: 0.05 },
    "crypto-epic":      { word: "blur",  card: "scale", item: "slide-l", stagger: 65,  dur: 620, zoom: 0.04 },
    "paper-collage":    { word: "pop",   card: "pop",   item: "pop",     stagger: 75,  dur: 560, zoom: 0.03 },
    "synthwave":        { word: "blur",  card: "scale", item: "slide-l", stagger: 60,  dur: 620, zoom: 0.035 },
    "jornal":           { word: "word",  card: "rise",  item: "rise",    stagger: 60,  dur: 700, zoom: 0.015 },
    "suico":            { word: "word",  card: "wipe",  item: "slide-l", stagger: 55,  dur: 560, zoom: 0.02 },
    "guru":             { word: "pop",   card: "pop",   item: "slide-l", stagger: 70,  dur: 600, zoom: 0.03 },
    "prism-dream":      { word: "blur",  card: "rise",  item: "rise",    stagger: 85,  dur: 820, zoom: 0.03 },
    "caderno":          { word: "rise-sm", card: "rise", item: "rise",   stagger: 80,  dur: 700, zoom: 0.012 },
    "focinhos":         { word: "rise-sm", card: "rise", item: "pop",    stagger: 75,  dur: 680, zoom: 0.012 }, // pet shop: leve, nunca agressivo
  };

  // Aplica uma entrada a um elemento, dado q∈[0,1] (já com easing) e p bruto.
  function applyIn(el, kind, p) {
    const q = kind === "pop" ? E.back(p) : E.out5(p);
    const o = clamp(p * 1.6);
    const st = el.style;
    switch (kind) {
      case "word": { const inner = el.firstElementChild || el; inner.style.transform = `translateY(${(1 - E.out5(p)) * 115}%)`; return; }
      case "rise": st.opacity = o; st.transform = `translateY(${(1 - q) * 70}px)`; return;
      case "rise-sm": st.opacity = o; st.transform = `translateY(${(1 - q) * 28}px)`; return;
      case "fade": st.opacity = E.inout(p); return;
      case "scale": st.opacity = o; st.transform = `scale(${lerp(0.86, 1, q)})`; return;
      case "pop": st.opacity = o; st.transform = `scale(${lerp(0.5, 1, q)})`; return;
      case "slide-l": st.opacity = o; st.transform = `translateX(${(1 - q) * -120}px)`; return;
      case "slide-r": st.opacity = o; st.transform = `translateX(${(1 - q) * 120}px)`; return;
      case "wipe": st.opacity = p > 0 ? 1 : 0; st.clipPath = `inset(0 ${(1 - E.out5(p)) * 100}% 0 0)`; return;
      case "blur": st.opacity = E.out3(p); st.filter = p >= 1 ? "none" : `blur(${(1 - E.out3(p)) * 18}px)`; st.transform = `translateY(${(1 - q) * 24}px)`; return;
      default: st.opacity = o;
    }
  }


  /* ---------------- motor de variação (vídeos únicos) ---------------- */
  // Semente = id do job (+ seed opcional): o mesmo vídeo renderiza igual; vídeos diferentes saem diferentes.
  function rngFrom(str) {
    let h = 2166136261 >>> 0;
    for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
    return () => { h = (h + 0x6D2B79F5) >>> 0; let x = h; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  }
  const BG2D = {
    "crypto-epic": ["base", "circuit", "clean", "dots"], "prism-dream": ["base"],
    "brutalist-tech": ["base", "dots", "diag", "rings", "bars"], "editorial-luxury": ["base", "frame", "arch", "lines"],
    "cyber-data": ["base", "radar", "scan", "dots"], "kinetic-impact": ["base", "rays", "checker", "diag"],
    "paper-collage": ["base", "b", "c"], "guru": ["base"], "caderno": ["base"], "synthwave": ["base", "night"], "focinhos": ["base"], "jornal": ["base", "cols", "stamp"], "suico": ["base", "square", "stripes", "left"],
  };
  const TRANS = ["fade-up", "push", "zoom", "wipe", "tilt", "drop"];
  const COMP = {
    "hook-title": ["left", "center", "bottom", "boxed", "giant"],
    "big-stat": ["center", "left"],
    ilustracao: ["top", "bottom", "tilt"],
    cena: ["top", "bottom"],
    "comparison-cards": ["stack", "stagger"],
    "step-list": ["plain", "cards"],
    timeline: ["plain"], ranking: ["plain"], citacao: ["center", "left"], quiz: ["plain"], "svg-diagram": ["plain"],
  };
  // Variações de destaque SEMPRE dentro da família de cores do Guru (amarelo, laranja, laranja queimado, ouro).
  const ACCENTS = {
    "brutalist-tech": [["#F2C40F", "#F08A1C"], ["#F08A1C", "#F2C40F"]],
    "editorial-luxury": [["#B8860B", "#E2620B"], ["#E2620B", "#B8860B"]],
    "cyber-data": [["#F2C40F", "#F08A1C"], ["#FFB000", "#E2620B"]],
    "kinetic-impact": [["#F2C40F", "#E2620B"], ["#FFB000", "#F08A1C"]],
    "paper-collage": [["#E2620B", "#F2C40F"], ["#F08A1C", "#E2620B"]],
    "synthwave": [["#F08A1C", "#F2C40F"], ["#FFB000", "#E2620B"]],
    "jornal": [["#E2620B", "#111111"]],
    "suico": [["#E2620B", "#0A0A0A"], ["#F08A1C", "#0A0A0A"]],
    "guru": [["#F2C40F", "#F08A1C"]],
    "caderno": [["#D9620E", "#7A9A5B"]],
    "crypto-epic": [["#F7931A", "#F2C40F"]],
    "prism-dream": [["#E2620B", "#F2C40F"], ["#F08A1C", "#E2620B"]],
  };

  function enterFx(type, pe, st) {
    const q = E.out3(pe), r = 1 - q;
    switch (type) {
      case "push": return { tr: `translateX(${(r * 1080).toFixed(1)}px)`, op: 1 };
      case "zoom": return { tr: `scale(${(1 + 0.28 * r).toFixed(4)})`, op: pe };
      case "wipe": st.clipPath = pe < 1 ? `inset(0 ${(r * 100).toFixed(2)}% 0 0)` : ""; return { tr: "", op: 1 };
      case "tilt": return { tr: `translateY(${(r * 90).toFixed(1)}px) rotate(${(-5 * r).toFixed(2)}deg)`, op: pe };
      case "drop": return { tr: `translateY(${((1 - E.back(pe)) * -220).toFixed(1)}px)`, op: clamp(pe * 2) };
      default: return { tr: `translateY(${(r * 50).toFixed(1)}px)`, op: pe };
    }
  }
  function exitFx(type, xq, st) {
    switch (type) {
      case "push": return { tr: `translateX(${(-1080 * E.inout(xq)).toFixed(1)}px)`, op: 1 };
      case "zoom": return { tr: `scale(${(1 + 0.45 * xq).toFixed(4)})`, op: 1 - xq };
      case "wipe": st.clipPath = xq > 0 ? `inset(0 0 0 ${(xq * 100).toFixed(2)}%)` : ""; return { tr: "", op: 1 };
      case "tilt": return { tr: `translateY(${(-90 * xq).toFixed(1)}px) rotate(${(4 * xq).toFixed(2)}deg)`, op: 1 - xq };
      case "drop": return { tr: `translateY(${(260 * xq * xq).toFixed(1)}px)`, op: 1 - xq };
      default: return { tr: `translateY(${(-40 * xq).toFixed(1)}px)`, op: 1 - xq };
    }
  }

  /* ---------------- construtores de cena ---------------- */
  // Cada construtor devolve { el, anims:[{el,kind,at,dur}], update(ts, ctx) }
  // ctx: { dur, as, ae, motion } — as/ae = início/fim da fala relativos à cena

  // pena de escrever (desenho original): ponta da pena na origem (0,0)
  const QUILL_SVG = `<svg class="quill" viewBox="-20 -300 300 320" width="300" height="320" aria-hidden="true"><g stroke="#141414" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M0 0 L26 -40 L40 -30 Z" fill="#2A2A2A"/>
    <path d="M30 -36 C70 -130 150 -230 262 -292 C238 -190 170 -96 44 -26 Z" fill="#FFF6DC"/>
    <path d="M36 -30 C110 -110 180 -200 252 -282" fill="none"/>
    <path d="M90 -90 L60 -120 M120 -128 L92 -162 M150 -166 L128 -204 M182 -202 L168 -240 M110 -96 L150 -92 M142 -134 L184 -128 M176 -174 L214 -168" stroke-width="3" opacity=".55"/>
    <path d="M200 -232 C214 -250 236 -272 262 -292 C252 -262 236 -240 216 -220 Z" fill="#F2C40F"/></g></svg>`;

  function titleWords(container, m, startAt) {
    const anims = [];
    container.querySelectorAll(".w").forEach((w, i) => anims.push({ el: w, kind: m.word, at: startAt + i * m.stagger, dur: m.dur }));
    const marks = [...container.querySelectorAll("mark.hl")];
    const lastAt = startAt + Math.max(0, anims.length - 1) * m.stagger + m.dur * 0.6;
    return { anims, marks, markAt: lastAt };
  }

  function updateMarks(marks, ts, at) {
    marks.forEach((mk, i) => mk.style.setProperty("--hl", E.out3(seg(ts, at + i * 160, at + i * 160 + 520)).toFixed(4)));
  }

  const BUILDERS = {


    timeline(sc, m) {
      const items = (sc.items || []).slice(0, 5).map((x) => typeof x === "string" ? { t: x.split("|")[0].trim(), label: (x.split("|")[1] || "").trim() } : { t: String(x.t ?? x.year ?? ""), label: String(x.label ?? x.text ?? "") });
      const el = h(`<section class="scene l-tl">
        ${sc.title ? `<h2 class="sec-title">${richHTML(sc.title)}</h2>` : ""}
        <div class="tl"><div class="tl-line"><i></i></div>${items.map((x) => `<div class="tl-it"><span class="tl-dot"></span><b class="tl-t">${esc(x.t)}</b><span class="tl-l">${richHTML(x.label)}</span></div>`).join("")}</div>
      </section>`);
      const its = [...el.querySelectorAll(".tl-it")], bar = el.querySelector(".tl-line i"), t = el.querySelector(".sec-title");
      const anims = t ? [{ el: t, kind: "rise-sm", at: 0, dur: 520 }] : [];
      let at = [];
      return {
        el, anims,
        layout(ctx) { const span = Math.max(800, ctx.ae - ctx.as); at = naPalavra(sc, ctx, its.map((_, i) => Math.max(300, ctx.as + span * (i / its.length) * 0.9))); this.fx = comSom(sc, at); its.forEach((it, i) => anims.push({ el: it, kind: m.item, at: at[i], dur: m.dur })); },
        update(ts) { this.cues = its.map((x, i) => ({ at: at[i], el: x })); bar.style.transform = `scaleY(${E.out3(seg(ts, 200, (at[at.length - 1] || 800) + 500)).toFixed(4)})`; its.forEach((it, i) => it.classList.toggle("on", ts >= at[i] && (i === its.length - 1 || ts < at[i + 1]))); },
      };
    },

    ranking(sc, m) {
      const items = (sc.items || []).slice(0, 5).map((x) => typeof x === "string" ? { label: x.split("|")[0].trim(), value: Number(String(x.split("|")[1] || "0").replace(",", ".")) || 0 } : { label: String(x.label ?? ""), value: Number(String(x.value ?? 0).replace(",", ".")) || 0 });
      const max = Math.max(1, ...items.map((x) => x.value));
      // diferença de mil vezes ou mais (bytes, KB, MB...): na escala proporcional só a 1ª barra aparece.
      // Aí as barras viram degraus (escala logarítmica, a menor com 25%).
      const min = Math.min(...items.map((x) => x.value).filter((v) => v > 0));
      const frac = (v) => max / min < 1000 || v <= 0 ? v / max : 0.25 + 0.75 * Math.log(v / min) / Math.log(max / min);
      const el = h(`<section class="scene l-rank">
        ${sc.title ? `<h2 class="sec-title">${richHTML(sc.title)}</h2>` : ""}
        <div class="rank">${items.map((x, i) => `<div class="rk"><div class="rk-top"><span class="rk-n">${i + 1}</span><span class="rk-l">${esc(x.label)}</span><b class="rk-v">0</b></div><div class="rk-bar"><i></i></div></div>`).join("")}</div>
      </section>`);
      const rows = [...el.querySelectorAll(".rk")], t = el.querySelector(".sec-title");
      const anims = t ? [{ el: t, kind: "rise-sm", at: 0, dur: 520 }] : [];
      let at = [];
      const dec = sc.decimals != null ? +sc.decimals : items.some((x) => !Number.isInteger(x.value)) ? 1 : 0;
      return {
        el, anims,
        layout(ctx) {
          const span = Math.max(800, ctx.ae - ctx.as); at = rows.map((_, i) => Math.max(250, ctx.as + span * (i / rows.length) * 0.8)); rows.forEach((r, i) => anims.push({ el: r, kind: m.item, at: at[i], dur: m.dur }));
          // 16:9: mede com o valor FINAL (o número conta de 0 até ele) para o ajuste ao telão enxergar "1.000.000.000.000 bytes"
          if (S.wide) rows.forEach((r, i) => { r.querySelector(".rk-v").textContent = `${esc(sc.prefix || "")}${fmtNumber(items[i].value, dec)}${sc.suffix || ""}`; });
        },
        update(ts) { this.cues = rows.map((x, i) => ({ at: at[i], el: x })); rows.forEach((r, i) => { const p = E.out3(seg(ts, at[i] + 150, at[i] + 1100)); r.querySelector(".rk-bar i").style.transform = `scaleX(${(p * frac(items[i].value)).toFixed(4)})`; r.querySelector(".rk-v").textContent = `${esc(sc.prefix || "")}${fmtNumber(items[i].value * p, dec)}${sc.suffix || ""}`; }); },
      };
    },

    citacao(sc, m) {
      const el = h(`<section class="scene l-quote" data-var="${sc.__var || "center"}">
        <div class="q-mark">“</div>
        <blockquote class="q-text fit">${wordsHTML(sc.title || sc.text)}</blockquote>
        ${sc.label ? `<p class="q-by">— ${esc(sc.label)}</p>` : ""}
      </section>`);
      const tw = titleWords(el.querySelector(".q-text"), m, 260);
      const anims = [{ el: el.querySelector(".q-mark"), kind: "pop", at: 0, dur: 600 }, ...tw.anims];
      const by = el.querySelector(".q-by"); if (by) anims.push({ el: by, kind: "rise-sm", at: tw.markAt + 200, dur: 600 });
      return { el, anims, layout() { fit(el.querySelector(".q-text"), 104, 48, 820); }, update(ts) { updateMarks(tw.marks, ts, tw.markAt); } };
    },

    quiz(sc, m) {
      const opts = (sc.options || []).slice(0, 4).map(String);
      const ans = Math.max(0, Math.min(opts.length - 1, Number(sc.answer ?? 0) | 0));
      const el = h(`<section class="scene l-quiz">
        <div class="badge"><span class="dot"></span>${esc(sc.badge || "Responda rápido")}</div>
        <h2 class="quiz-q fit">${wordsHTML(sc.title || "")}</h2>
        <div class="quiz-o">${opts.map((o, i) => `<div class="qo"><b>${"ABCD"[i]}</b><span>${richHTML(o)}</span></div>`).join("")}</div>
      </section>`);
      const os = [...el.querySelectorAll(".qo")];
      const tw = titleWords(el.querySelector(".quiz-q"), m, 160);
      const anims = [{ el: el.querySelector(".badge"), kind: "rise-sm", at: 0, dur: 500 }, ...tw.anims];
      let reveal = 0;
      return {
        el, anims,
        layout(ctx) { const span = Math.max(800, ctx.ae - ctx.as); os.forEach((o, i) => anims.push({ el: o, kind: m.item, at: tw.markAt + 150 + i * 220, dur: m.dur })); reveal = Math.max(tw.markAt + 900, naPalavra(sc, ctx, [ctx.as + span * clamp(sc.action_at ?? 0.72)])[0]); this.fx = comSom(sc, [reveal], "certo"); fit(el.querySelector(".quiz-q"), 96, 46, 420); },
        update(ts) { this.cues = [{ at: reveal, el: os[ans] }]; const p = E.out3(seg(ts, reveal, reveal + 500)); os.forEach((o, i) => { o.style.setProperty("--ok", i === ans ? p.toFixed(3) : "0"); o.style.setProperty("--no", i === ans ? "0" : p.toFixed(3)); }); },
      };
    },
    cena(sc, m) {
      // CENA ANIMADA: mini-história com vários personagens (RS_CENA). Sem cena conhecida, vira ilustração.
      const C = window.RS_CENA;
      const nome = C ? (C.resolve(sc.cena) || C.guess(sc.text)) : null;
      if (!nome) return BUILDERS.ilustracao({ ...sc, layout: "ilustracao" }, m);
      const info = C.info(nome);
      const el = h(`<section class="scene l-illu l-cena">
        ${sc.kicker ? `<div class="kicker">${esc(sc.kicker)}</div>` : ""}
        ${sc.title ? `<h2 class="ill-title fit">${wordsHTML(sc.title)}</h2>` : ""}
        <div class="ill-stage"><svg class="cena-svg a" viewBox="${info.vb}"${info.alta ? ` style="aspect-ratio:${info.vb.split(" ").slice(2).join("/")}"` : ""}>${C.svg(nome)}</svg></div>
        ${sc.label ? `<p class="label">${richHTML(sc.label)}</p>` : ""}
      </section>`);
      const anims = [];
      const k = el.querySelector(".kicker"); if (k) anims.push({ el: k, kind: "rise-sm", at: 0, dur: 500 });
      const t = el.querySelector(".ill-title");
      const tw = t ? titleWords(t, m, 80) : { anims: [], marks: [], markAt: 0 };
      anims.push(...tw.anims);
      const A = el.querySelector(".cena-svg");
      anims.push({ el: A, kind: "pop", at: 120, dur: 700 });
      const lab = el.querySelector(".label"); if (lab) anims.push({ el: lab, kind: "rise-sm", at: 900, dur: 600 });
      // "passos": cada ação da história acontece quando a voz diz a palavra dela (a cena declara quantas ações tem)
      const nP = info.passos, quer = nP && Array.isArray(sc.passos) ? sc.passos : null;
      let tp = null;
      return {
        el, anims,
        layout(ctx) {
          if (t) fit(t, 110, 50, 220);
          if (!quer) return;
          const span = Math.max(800, ctx.ae - ctx.as);
          let prev = -Infinity;
          tp = Array.from({ length: nP }, (_, i) => {
            let x = quer[i] ? ctx.wordAt(quer[i], prev === -Infinity ? -Infinity : prev + 1) : null;
            if (x == null) x = ctx.as + (span * i) / nP;
            return (prev = Math.max(x - 120, prev === -Infinity ? 350 : prev + 250));
          });
          this.fx = tp.map((at, i) => ({ at, faz: info.sons[i] || "mostrar" })); // som e empurrão de câmera em cada ação
        },
        update(ts, ctx) {
          updateMarks(tw.marks, ts, tw.markAt);
          if (tp) {
            let q = 0;
            for (let i = 0; i < nP; i++) q += seg(ts, tp[i], Math.min(tp[i] + (info.ms[i] || 1300), i < nP - 1 ? tp[i + 1] : ctx.dur)) / nP;
            this.cues = [{ at: tp[0], el: A }];
            C.act(A, nome, q, ts);
            return;
          }
          const qa = sc.quando ? ctx.wordAt(sc.quando) : null;
          const at = qa != null ? Math.max(400, qa - 250) : Math.max(500, ctx.as + 0.12 * Math.max(600, ctx.ae - ctx.as));
          const dur = clamp((ctx.ae - at) * 0.92, 3200, 9000) || 4000; // a história ocupa a fala (sem correr nem arrastar)
          this.cues = [{ at, el: A }];
          C.act(A, nome, seg(ts, at, at + dur), ts);
        },
      };
    },
    ilustracao(sc, m) {
      const I = window.RS_ILLU;
      if (I && (!sc.prop || !I.has(sc.prop))) { const g = I.guess(sc.text); sc = { ...sc, prop: g.prop, action: sc.action || g.action }; }
      const prop = sc.prop || "lampada", two = !!(sc.prop2 && I && I.has(sc.prop2));
      const el = h(`<section class="scene l-illu">
        ${sc.kicker ? `<div class="kicker">${esc(sc.kicker)}</div>` : ""}
        ${sc.title ? `<h2 class="ill-title fit">${wordsHTML(sc.title)}</h2>` : ""}
        <div class="ill-stage ${two ? "two" : ""}">
          ${sc.__img ? `<figure class="ill-img a"><img src="${esc(sc.__img)}" alt=""></figure>` : `<svg class="ill-svg a" viewBox="0 0 400 400">${I ? I.svg(prop) : ""}</svg>`}
          ${two ? `<svg class="ill-arrow" viewBox="0 0 110 80"><path d="M8 40 H96 M74 16 L98 40 L74 64" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/></svg><svg class="ill-svg b" viewBox="0 0 400 400">${I.svg(sc.prop2)}</svg>` : ""}
        </div>
        ${sc.label ? `<p class="label">${richHTML(sc.label)}</p>` : ""}
      </section>`);
      const anims = [];
      const k = el.querySelector(".kicker"); if (k) anims.push({ el: k, kind: "rise-sm", at: 0, dur: 500 });
      const t = el.querySelector(".ill-title");
      const tw = t ? titleWords(t, m, 80) : { anims: [], marks: [], markAt: 0 };
      anims.push(...tw.anims);
      const A = el.querySelector(".ill-svg.a") || el.querySelector(".ill-img.a"), B = el.querySelector(".ill-svg.b"), arrow = el.querySelector(".ill-arrow path");
      anims.push({ el: A, kind: "pop", at: 140, dur: 700 });
      if (B) anims.push({ el: B, kind: "pop", at: 420, dur: 700 });
      const lab = el.querySelector(".label"); if (lab) anims.push({ el: lab, kind: "rise-sm", at: 900, dur: 600 });
      const LONG = ["chover", "imprimir", "encher", "crescer", "velas", "decolar", "passar", "construir", "esvaziar"];
      const stage = el.querySelector(".ill-stage");
      return {
        el, anims,
        layout() { if (t) fit(t, 124, 54, 280); },
        update(ts, ctx) {
          updateMarks(tw.marks, ts, tw.markAt);
          const span = Math.max(600, ctx.ae - ctx.as);
          const qa = sc.quando ? ctx.wordAt(sc.quando) : null;
          const at = qa != null ? Math.max(500, qa - 90) : Math.max(700, ctx.as + clamp(sc.action_at ?? 0.25) * span);
          const dur = LONG.includes(sc.action) ? 2600 : 1600;
          const q = seg(ts, at, at + dur);
          this.cues = [{ at, el: A }].concat(B ? [{ at: at + 700, el: B }] : []);
          if (I && !sc.__img) I.act(A, prop, sc.action || "pulsar", q, ts);
          if (sc.__img) A.firstElementChild.style.transform = `scale(${(1.03 + ts * 0.000014).toFixed(4)})`;
          if (B && I) I.act(B, sc.prop2, sc.action2 || "pulsar", seg(ts, at + 700, at + 700 + dur), ts);
          if (arrow) arrow.setAttribute("stroke-dashoffset", (100 * (1 - E.out3(seg(ts, at - 300, at + 400)))).toFixed(2));
          const bob = Math.sin(ts / 520) * 8;
          // câmera de sinalização: aproxima o objeto durante a ação (princípio de sinalização)
          stage.style.transform = `translateY(${bob.toFixed(2)}px) scale(${(1 + 0.06 * E.inout(seg(ts, at - 200, at + 500)) - 0.03 * E.inout(seg(ts, at + dur, at + dur + 800))).toFixed(4)})`;
        },
      };
    },
    "hook-title"(sc, m) {
      const el = h(`<section class="scene l-hook${sc.__img ? " has-img" : ""}">
        ${sc.__img ? `<figure class="hk-img"><img src="${esc(sc.__img)}" alt=""></figure>` : ""}
        ${sc.badge ? `<div class="badge"><span class="dot"></span>${esc(sc.badge)}</div>` : ""}
        <h1 class="title fit">${wordsHTML(sc.title || sc.text)}</h1>
        ${sc.subtitle ? `<p class="lede">${richHTML(sc.subtitle)}</p>` : ""}
        <div class="rule"></div>
      </section>`);
      const anims = [];
      const img = el.querySelector(".hk-img");
      const badge = el.querySelector(".badge");
      if (badge) anims.push({ el: badge, kind: "rise-sm", at: 0, dur: 520 });
      const pena = sc.__var === "pena";
      const tw = titleWords(el.querySelector(".title"), m, badge ? 140 : 60);
      let quill = null, words = [], wEnd = 0;
      if (pena) {
        // PENA ESCREVENDO: o título surge letra a letra com uma pena caligráfica traçando
        el.querySelector(".title").classList.add("pena");
        el.insertAdjacentHTML("beforeend", QUILL_SVG);
        quill = el.querySelector(".quill");
        words = [...el.querySelectorAll(".title .w")];
        let acc = 0; const t0 = badge ? 300 : 150;
        words = words.map((w) => { const n = w.textContent.length + 1, a = acc; acc += n; return { w, a, b: acc }; });
        const per = Math.min(70, 2400 / Math.max(1, acc));
        words.forEach((o) => { o.at = t0 + o.a * per; o.bt = t0 + o.b * per; });
        wEnd = words.length ? words[words.length - 1].bt : 0;
        tw.markAt = wEnd + 100;
      } else anims.push(...tw.anims);
      const lede = el.querySelector(".lede");
      if (lede) anims.push({ el: lede, kind: "rise-sm", at: tw.markAt, dur: 600 });
      const rule = el.querySelector(".rule");
      const penaUpdate = (ts) => {
        if (!pena) return;
        let cur = null;
        for (const o of words) {
          const p = seg(ts, o.at, o.bt);
          o.w.style.clipPath = p >= 1 ? "" : `inset(-30% ${((1 - p) * 100).toFixed(2)}% -40% -8%)`;
          o.w.style.opacity = p > 0 ? "1" : "0";
          if (p > 0 && p < 1) cur = { o, p };
        }
        if (!quill) return;
        const sr = el.getBoundingClientRect(), k = sr.width / el.offsetWidth || 1;
        let x, y, op = 1;
        const last = words[words.length - 1];
        const ref = cur || (ts < (words[0]?.at || 0) ? { o: words[0], p: 0 } : { o: last, p: 1 });
        if (!ref.o) return;
        const r = ref.o.w.getBoundingClientRect();
        x = (r.left - sr.left) / k + (r.width / k) * ref.p; y = (r.top - sr.top) / k + (r.height / k) * 0.78;
        const away = seg(ts, wEnd + 100, wEnd + 900);
        x += away * 380; y -= away * 520; op = 1 - away;
        const wob = Math.sin(ts / 45) * 6 * (cur ? 1 : 0);
        quill.style.transform = `translate(${x.toFixed(1)}px, ${(y + wob).toFixed(1)}px) rotate(${(-8 + Math.sin(ts / 90) * 4).toFixed(2)}deg)`;
        quill.style.opacity = (seg(ts, 0, 250) * op).toFixed(3);
      };
      return {
        el, anims,
        layout() { fit(el.querySelector(".title"), (m === THEME_MOTION["kinetic-impact"] ? 210 : m === THEME_MOTION["crypto-epic"] ? 186 : 168) * (sc.__var === "giant" ? 1.22 : 1) * (sc.__img ? 0.62 : 1), 54, sc.__img ? 360 : sc.__var === "boxed" ? 760 : 900); },
        update(ts) { if (img) { const p = E.out3(seg(ts, 0, 700)); img.style.opacity = p.toFixed(3); img.style.transform = `translateY(${((1 - p) * 40).toFixed(1)}px) rotate(-1.2deg)`; img.firstElementChild.style.transform = `scale(${(1.04 + ts * 0.000012).toFixed(4)})`; } penaUpdate(ts); updateMarks(tw.marks, ts, tw.markAt); rule.style.transform = `scaleX(${E.out5(seg(ts, pena ? wEnd : 200, (pena ? wEnd : 200) + 1200))})`; },
      };
    },

    "big-stat"(sc, m) {
      const numBR = (v) => { if (typeof v === "number") return v; let s = String(v ?? "").replace(/[^\d.,-]/g, ""); if (!s) return NaN; const c = s.lastIndexOf(","), d = s.lastIndexOf("."); if (c >= 0 && d >= 0) s = c > d ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, ""); else if (c >= 0) s = /^-?\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, "") : s.replace(",", "."); else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ""); return Number(s); };
      const value = numBR(sc.value ?? 0) || 0;
      const decimals = sc.decimals != null ? +sc.decimals : (Number.isInteger(value) || Math.abs(value) >= 1000 ? 0 : 1); // preço grande não precisa de casa decimal
      const pct = /%/.test(sc.suffix || "") && value >= 0 && value <= 100;
      const el = h(`<section class="scene l-stat">
        ${sc.kicker ? `<div class="kicker">${esc(sc.kicker)}</div>` : ""}
        <div class="stat-wrap">
          ${pct ? `<svg class="ring" viewBox="0 0 600 600"><circle class="ring-bg" cx="300" cy="300" r="270"/><circle class="ring-fg" cx="300" cy="300" r="270" pathLength="1000"/></svg>` : `<svg class="meter" viewBox="0 0 936 40"><line class="meter-bg" x1="0" y1="20" x2="936" y2="20"/><line class="meter-fg" x1="0" y1="20" x2="936" y2="20" pathLength="1000"/></svg>`}
          <div class="stat fit"><span class="pre">${esc(sc.prefix || "")}</span><span class="num">0</span><span class="suf">${esc(sc.suffix || "")}</span></div>
        </div>
        <p class="label">${richHTML(sc.label || "")}</p>
      </section>`);
      const num = el.querySelector(".num");
      const ringFg = el.querySelector(".ring-fg");
      const meterFg = el.querySelector(".meter-fg");
      const anims = [{ el: el.querySelector(".stat"), kind: m.card === "wipe" ? "rise" : m.card, at: 80, dur: 700 }];
      const kicker = el.querySelector(".kicker");
      if (kicker) anims.push({ el: kicker, kind: "rise-sm", at: 0, dur: 500 });
      anims.push({ el: el.querySelector(".label"), kind: "rise-sm", at: 650, dur: 700 });
      return {
        el, anims,
        layout() {
          num.textContent = fmtNumber(value, decimals); // mede com o valor final (não com "0")
          const st = el.querySelector(".stat"); const fs = fit(st, 300, 110, 420);
          if (String(fmtNumber(value, decimals)).length > 5) st.style.fontSize = Math.floor(fs * 0.92) + "px"; // folga para o itálico (o desenho passa da caixa medida)
          // trava final: mede o desenho de verdade (prefixo+número+sufixo) e encolhe até caber com folga no cartão/telão
          const scn = el.closest(".scene") || el; const sw = scn.getBoundingClientRect().width || 1;
          const used = () => { let a = 1e9, b = -1e9; for (const k of st.children) { const r = k.getBoundingClientRect(); if (r.width) { a = Math.min(a, r.left); b = Math.max(b, r.right); } } return (b - a) / sw; };
          for (let i = 0; i < 25 && used() > 0.86; i++) st.style.fontSize = Math.max(40, Math.floor(parseFloat(st.style.fontSize) * 0.95)) + "px";
          num.textContent = fmtNumber(0, decimals);
        },
        update(ts, ctx) {
          const countEnd = Math.min(Math.max(1400, (ctx.ae - ctx.as) * 0.55), 2600);
          this.cues = [{ at: 300, el: el.querySelector(".stat") }];
          const p = E.expo(seg(ts, 150, 150 + countEnd));
          num.textContent = fmtNumber(value * p, decimals);
          if (ringFg) ringFg.style.strokeDashoffset = String(1000 - 1000 * (value / 100) * p);
          if (meterFg) meterFg.style.strokeDashoffset = String(1000 - 1000 * p);
        },
      };
    },

    "comparison-cards"(sc, m) {
      const mode = sc.mode || "mito-fato";
      const def = mode === "antes-depois" ? ["Antes", "Depois"] : mode === "vs" || mode === "lado-a-lado" ? ["Opção A", "Opção B"] : ["Mito", "Fato"];
      const L = sc.left || {}, R = sc.right || {};
      const icon = (good) => good
        ? `<svg class="ico" viewBox="0 0 48 48"><path pathLength="100" d="M10 25 L20 35 L39 14"/></svg>`
        : `<svg class="ico" viewBox="0 0 48 48"><path pathLength="100" d="M13 13 L35 35 M35 13 L13 35"/></svg>`;
      const neutro = mode === "lado-a-lado"; // duas opções sem certo nem errado: nada de ✗ e ✓, e a primeira não apaga
      const card = (side, d, label, good) => `<div class="card ${side} ${neutro || good ? "good" : "bad"}">
          <div class="card-head">${neutro ? "" : icon(good)}<span class="card-label">${esc(d.label || label)}</span></div>
          <div class="card-title">${richHTML(d.title || "")}</div>
          ${d.text ? `<div class="card-text">${richHTML(d.text)}</div>` : ""}
        </div>`;
      const el = h(`<section class="scene l-compare">
        ${sc.title ? `<h2 class="sec-title">${richHTML(sc.title)}</h2>` : ""}
        ${card("a", L, def[0], false)}
        <div class="vs"><span>${mode === "antes-depois" ? "→" : neutro ? "E" : "VS"}</span></div>
        ${card("b", R, def[1], true)}
      </section>`);
      const [ca, cb] = el.querySelectorAll(".card");
      const vs = el.querySelector(".vs");
      const t = el.querySelector(".sec-title");
      const anims = [];
      if (t) anims.push({ el: t, kind: "rise-sm", at: 0, dur: 520 });
      let bAt = 0;
      return {
        el, anims,
        layout(ctx) {
          bAt = Math.max(900, naPalavra(sc, ctx, [ctx.as + (ctx.ae - ctx.as) * 0.45])[0]);
          this.fx = comSom(sc, [bAt], "certo");
          anims.push({ el: ca, kind: m.card, at: 150, dur: m.dur + 100 });
          anims.push({ el: vs, kind: "pop", at: bAt - 260, dur: 420 });
          anims.push({ el: cb, kind: m.card, at: bAt, dur: m.dur + 100 });
          el.querySelectorAll(".card-title").forEach((ct) => fit(ct, 64, 38, 260));
        },
        update(ts) {
          this.cues = [{ at: bAt, el: cb }];
          const pa = ca.querySelector(".ico path"), pb = cb.querySelector(".ico path");
          if (neutro) return;
          pa.style.strokeDashoffset = String(100 - 100 * E.out3(seg(ts, 450, 900)));
          pb.style.strokeDashoffset = String(100 - 100 * E.out3(seg(ts, bAt + 300, bAt + 750)));
          // depois que o "fato" entra, o "mito" recua levemente
          const dim = E.inout(seg(ts, bAt + 200, bAt + 800));
          ca.style.setProperty("--dim", dim.toFixed(4));
          cb.style.setProperty("--glow", dim.toFixed(4));
        },
      };
    },

    "step-list"(sc, m) {
      const steps = (sc.steps || []).filter(Boolean).slice(0, 6);
      const el = h(`<section class="scene l-steps">
        ${sc.title ? `<h2 class="sec-title">${richHTML(sc.title)}</h2>` : ""}
        <ol class="steps">${steps.map((s, i) => `<li class="step">
            <span class="step-n"><svg viewBox="0 0 48 48"><circle class="c" cx="24" cy="24" r="21" pathLength="100"/><path class="k" pathLength="100" d="M14 25 L21 32 L35 17"/></svg><b>${i + 1}</b></span>
            <span class="step-t">${richHTML(s)}</span>
          </li>`).join("")}</ol>
      </section>`);
      const items = [...el.querySelectorAll(".step")];
      const t = el.querySelector(".sec-title");
      const anims = [];
      if (t) anims.push({ el: t, kind: "rise-sm", at: 0, dur: 520 });
      let at = [];
      return {
        el, anims,
        layout(ctx) {
          const span = Math.max(600, ctx.ae - ctx.as);
          at = naPalavra(sc, ctx, items.map((_, i) => Math.max(t ? 300 : 100, ctx.as + span * (i / items.length) * 0.92)));
          this.fx = comSom(sc, at);
          items.forEach((it, i) => anims.push({ el: it, kind: m.item, at: at[i], dur: m.dur }));
          const ol = el.querySelector(".steps");
          const size = items.length <= 3 ? 74 : items.length <= 4 ? 64 : 54;
          ol.style.setProperty("--step-size", size + "px");
          const budget = el.clientHeight - (t ? t.offsetHeight + 44 : 0);
          let guard = 0;
          while (ol.offsetHeight > budget && guard++ < 24) ol.style.setProperty("--step-size", (size - guard * 2) + "px");
        },
        update(ts) {
          this.cues = items.map((x, i) => ({ at: at[i], el: x }));
          items.forEach((it, i) => {
            const next = at[i + 1] ?? Infinity;
            const on = E.out3(seg(ts, at[i], at[i] + 380)) * (1 - E.out3(seg(ts, next, next + 380)));
            it.style.setProperty("--on", on.toFixed(4));
            it.classList.toggle("done", ts >= next);
            const c = it.querySelector(".c"), k = it.querySelector(".k");
            c.style.strokeDashoffset = String(100 - 100 * E.out3(seg(ts, at[i], at[i] + 700)));
            k.style.strokeDashoffset = String(100 - 100 * E.out3(seg(ts, next, next + 400)));
          });
        },
      };
    },

    "svg-diagram"(sc, m) {
      const nodes = (sc.nodes || []).filter(Boolean).slice(0, 5);
      const n = Math.max(1, nodes.length);
      const titleH = sc.title ? 170 : 0;
      // 16:9: o telão tem 952 px de altura (no vertical são 1190) → nós mais baixos e área menor, senão o 4º e o 5º nó saem cortados
      const areaH = (S.wide ? 952 - 40 : 1160) - titleH;
      const nodeW = 600, nodeH = S.wide ? (n >= 5 ? 130 : 150) : 170;
      const step = n > 1 ? Math.min(300, (areaH - nodeH) / (n - 1)) : 0;
      const pos = nodes.map((_, i) => ({ x: i % 2 === 0 ? 0 : CONTENT_W - nodeW, y: i * step }));
      const paths = pos.slice(1).map((p, i) => {
        const a = pos[i], ax = a.x + nodeW / 2, ay = a.y + nodeH, bx = p.x + nodeW / 2, by = p.y;
        const my = (ay + by) / 2;
        return `M${ax} ${ay} C ${ax} ${my + 30}, ${bx} ${my - 30}, ${bx} ${by}`;
      });
      const totalH = (n - 1) * step + nodeH + 20;
      const el = h(`<section class="scene l-diagram">
        ${sc.title ? `<h2 class="sec-title">${richHTML(sc.title)}</h2>` : ""}
        <div class="diagram" style="height:${totalH}px">
          <svg class="wires" viewBox="0 0 ${CONTENT_W} ${totalH}" width="${CONTENT_W}" height="${totalH}">
            ${paths.map((d) => `<path class="wire-bg" d="${d}"/><path class="wire" pathLength="1000" d="${d}"/>`).join("")}
            ${paths.map(() => `<circle class="pulse" r="9"/>`).join("")}
          </svg>
          ${nodes.map((t, i) => `<div class="node" style="left:${pos[i].x}px;top:${pos[i].y}px;width:${nodeW}px;height:${nodeH}px">
              <span class="node-i">${String(i + 1).padStart(2, "0")}</span><span class="node-t">${richHTML(t)}</span></div>`).join("")}
        </div>
      </section>`);
      const nodeEls = [...el.querySelectorAll(".node")];
      const wires = [...el.querySelectorAll(".wire")];
      const pulses = [...el.querySelectorAll(".pulse")];
      const t = el.querySelector(".sec-title");
      const anims = [];
      if (t) anims.push({ el: t, kind: "rise-sm", at: 0, dur: 520 });
      let at = [];
      return {
        el, anims,
        layout(ctx) {
          const span = Math.max(600, ctx.ae - ctx.as);
          at = naPalavra(sc, ctx, nodeEls.map((_, i) => Math.max(t ? 300 : 100, ctx.as + span * (i / n) * 0.92)));
          this.fx = comSom(sc, at);
          nodeEls.forEach((ne, i) => anims.push({ el: ne, kind: i % 2 ? "slide-r" : "slide-l", at: at[i], dur: m.dur }));
          nodeEls.forEach((ne) => fit(ne.querySelector(".node-t"), 54, 30, S.wide ? nodeH - 30 : 140));
        },
        update(ts) {
          let active = -1;
          at.forEach((a, i) => { if (ts >= a) active = i; });
          nodeEls.forEach((ne, i) => ne.classList.toggle("on", i === active));
          wires.forEach((w, i) => {
            const a = at[i + 1] - 520, b = at[i + 1] + 60;
            const p = E.inout(seg(ts, a, b));
            w.style.strokeDashoffset = String(1000 - 1000 * p);
            // partícula percorre o fio — getPointAtLength é determinístico
            const c = pulses[i];
            if (p > 0 && p < 1) {
              const pt = w.getPointAtLength(w.getTotalLength() * p);
              c.setAttribute("cx", pt.x); c.setAttribute("cy", pt.y); c.style.opacity = 1;
            } else c.style.opacity = 0;
          });
        },
      };
    },
  };
  // DIAGRAMA VIVO: um desenho que se constrói na palavra exata (diagram.js)
  BUILDERS.processo = function (sc) {
    if (!window.RS_DIAG) return BUILDERS["hook-title"](sc, THEME_MOTION["brutalist-tech"]);
    const d = window.RS_DIAG.build(sc);
    let cues = [];
    return {
      el: d.el, anims: [],
      layout(ctx) {
        const n = d.etapas.length, span = Math.max(800, ctx.ae - ctx.as);
        let prev = -Infinity;
        const times = d.etapas.map((e, i) => {
          let t = e.quando ? ctx.wordAt(e.quando, prev === -Infinity ? -Infinity : prev + 1) : null;
          if (t == null) t = ctx.as + span * (e.em != null ? clamp(Number(e.em)) : (i + 0.5) / Math.max(1, n));
          t = Math.max(t - 90, prev === -Infinity ? 0 : prev + 200); // aparece no instante em que a palavra começa
          prev = t; return t;
        });
        const ends = d.etapas.map((e, i) => { if (!e.ate) return null; const t = ctx.wordAt(e.ate, times[i] + 1); return t == null ? null : Math.max(times[i] + 500, t - 90); });
        d.layout(times, ctx, ends);
        cues = d.cues();
        this.fx = d.etapas.map((e, i) => ({ at: times[i], faz: e.faz })); // instantes das ações (para os efeitos sonoros)
      },
      update(ts) { this.cues = cues; d.update(ts); },
    };
  };
  BUILDERS.grafico = function (sc) {
    if (!window.RS_CHART || !sc.dados || !sc.dados.pts || sc.dados.pts.length < 3) return BUILDERS["hook-title"]({ ...sc, layout: "hook-title" }, THEME_MOTION["brutalist-tech"]);
    return window.RS_CHART.build(sc, { h, richHTML });
  };
  const semLivro = (sc) => BUILDERS["hook-title"]({ ...sc, layout: "hook-title", title: sc.title || "Livro de ordens" }, THEME_MOTION["brutalist-tech"]);
  BUILDERS.livro = function (sc) { return window.RS_BOOK && sc.dados && sc.dados.linhas ? window.RS_BOOK.livro(sc, { h, richHTML, richSVG: (t) => esc(t).replace(/\*([^*]+)\*/g, '<tspan class="ch-hl">$1</tspan>') }) : semLivro(sc); };
  BUILDERS.liquidez = function (sc) { return window.RS_BOOK && sc.dados && sc.dados.niveis ? window.RS_BOOK.liquidez(sc, { h, richHTML, richSVG: (t) => esc(t).replace(/\*([^*]+)\*/g, '<tspan class="ch-hl">$1</tspan>') }) : semLivro(sc); };
  BUILDERS.aovivo = function (sc) { return window.RS_LIVE && sc.dados && Array.isArray(sc.dados.q) ? window.RS_LIVE.aovivo(sc, { h, richHTML, richSVG: (t) => esc(t).replace(/\*([^*]+)\*/g, '<tspan class="ch-hl">$1</tspan>') }) : semLivro(sc); };
  const semTempo = (sc) => BUILDERS["hook-title"]({ ...sc, layout: "hook-title", title: sc.title || "Previsão do *tempo*" });
  const Hwx = () => ({ h, richHTML, richSVG: (t) => esc(t).replace(/\*([^*]+)\*/g, '<tspan class="ch-hl">$1</tspan>') });
  BUILDERS["mapa-tempo"] = function (sc) { return window.RS_TEMPO && window.RS_GEO && sc.dados && sc.dados.cidades ? window.RS_TEMPO.mapa(sc, Hwx()) : semTempo(sc); };
  BUILDERS.satelite = function (sc) { return window.RS_TEMPO && window.RS_GEO && sc.dados && sc.dados.imagem ? window.RS_TEMPO.satelite(sc, Hwx()) : semTempo(sc); };
  BUILDERS.capitais = function (sc) { return window.RS_TEMPO && sc.dados && Array.isArray(sc.dados.cidades) && sc.dados.cidades.length ? window.RS_TEMPO.capitais(sc, Hwx()) : semTempo(sc); };
  BUILDERS.previsao = function (sc) { return window.RS_TEMPO && sc.dados && Array.isArray(sc.dados.dias) && sc.dados.dias.length ? window.RS_TEMPO.previsao(sc, Hwx()) : semTempo(sc); };
  BUILDERS.intro = function () { return { el: h(`<section class="scene l-intro"></section>`), anims: [] }; }; // a vinheta é desenhada pelo RS_INTRO por cima de tudo
  BUILDERS["default"] = BUILDERS["hook-title"];

  /* ---------------- legendas ---------------- */
  function chunkText(text, ctx) {
    const words = plain(text).split(/\s+/).filter(Boolean);
    const chunks = [];
    let cur = [], idx = [], first = 0;
    words.forEach((w, i) => {
      if (!cur.length) first = i;
      cur.push(w);
      const len = cur.join(" ").length;
      if (cur.length >= 4 || len >= 22 || /[.!?;:]$/.test(w)) { chunks.push(cur.join(" ")); idx.push(first); cur = []; }
    });
    if (cur.length) { chunks.push(cur.join(" ")); idx.push(first); }
    // com os tempos das palavras: cada pedaço entra exatamente quando a voz começa a dizê-lo
    if (ctx && ctx.words && ctx.words.length) {
      const tt = tokenTimes(text, ctx.words), span = Math.max(1, ctx.ae - ctx.as);
      return chunks.map((c, i) => ({ text: c, a: (tt[idx[i]] - ctx.as) / span, b: i + 1 < chunks.length ? (tt[idx[i + 1]] - ctx.as) / span : 1 }));
    }
    // sem tempos: proporcional ao nº de caracteres (+ peso para pontuação)
    const weights = chunks.map((c) => c.length + (/[.!?]$/.test(c) ? 6 : /[,;:]$/.test(c) ? 3 : 0));
    const sum = weights.reduce((a, b) => a + b, 0) || 1;
    let acc = 0;
    return chunks.map((c, i) => { const a = acc / sum; acc += weights[i]; return { text: c, a, b: acc / sum }; });
  }

  /* ---------------- estado global ---------------- */
  const S = { job: null, tl: null, scenes: [], stage: null, subs: null, lastSub: null, ready: false };

  function estimateTimeline(job) {
    const rate = parseFloat(String(job.rate || "0").replace("%", "")) || 0;
    const pause = job.pause_ms ?? 250;
    const lead = 350, tail = 900;
    let t = lead;
    const scenes = (job.scenes || []).map((sc, i) => {
      const words = plain(sc.text).split(/\s+/).filter(Boolean).length;
      const audio = sc.layout === "intro" ? (sc.hold_ms || 4200) : Math.max(1200, Math.round((words / 2.6) * 1000 / (1 + rate / 100)) + 250);
      const s = { index: i, start_ms: t, audio_ms: audio, end_ms: t + audio, duration_ms: audio };
      t += audio + pause;
      return s;
    });
    const total = (scenes.length ? scenes[scenes.length - 1].end_ms : 0) + tail;
    return { fps: 30, estimated: true, pause_ms: pause, lead_in_ms: lead, tail_ms: tail, total_ms: total, scenes };
  }

  // janela visual de cada cena: do início da fala até o início da próxima fala
  function windows(tl) {
    return tl.scenes.map((s, i) => {
      const vs = i === 0 ? 0 : s.start_ms - Math.min(120, tl.pause_ms ?? 120);
      const next = tl.scenes[i + 1];
      const ve = next ? next.start_ms - Math.min(120, tl.pause_ms ?? 120) : tl.total_ms;
      return { vs, ve, as: s.start_ms - vs, ae: s.end_ms - vs };
    });
  }

  async function load(job, timeline) {
    S.ready = false;
    S.job = job;
    S.tl = timeline || estimateTimeline(job);
    const stage = (S.stage = document.getElementById("stage"));
    const theme = THEME_MOTION[job.theme] ? job.theme : "brutalist-tech";
    stage.dataset.theme = theme;
    // MARCA Focinhos Amados (pet shop): módulo próprio em marcas/focinhos/. Sem "marca" no job = Guru, exatamente como antes.
    const PET = (S.pet = job.marca === "focinhos-amados" && window.RS_FOCINHOS ? window.RS_FOCINHOS : null);
    if (PET) { stage.dataset.marca = job.marca; PET.prepare({ h, esc, richHTML, wordsHTML, fit, titleWords, updateMarks, E, seg, clamp, lerp }); }
    else if (stage.dataset.marca) { delete stage.dataset.marca; if (window.RS_FOCINHOS) window.RS_FOCINHOS.unmount(stage); }
    stage.classList.toggle("no-subs", job.subtitles === false);
    stage.classList.toggle("ao-vivo", !!job.aoVivo); // aba "Ao vivo" do app: sem legenda/contador, balões do Guru
    stage.querySelector(".lv-balao")?.remove();
    // 16:9 = estúdio (vídeo longo): palco 1920x1080, cenas no telão, Guru 3D andando pelo cenário
    const wide = (S.wide = job.format === "16:9");
    document.documentElement.classList.toggle("wide", wide);
    stage.classList.toggle("wide", wide);
    if (window.RS_STUDIO) { if (wide) window.RS_STUDIO.mount(stage, job.cenario); else window.RS_STUDIO.unmount(stage); }
    const m = THEME_MOTION[theme];
    stage.querySelector(".handle").textContent = job.handle || "";
    const root = document.getElementById("scenes");
    root.innerHTML = "";
    if (window.RS_ILLU && !document.getElementById("rs-paper")) stage.insertAdjacentHTML("afterbegin", window.RS_ILLU.defs);
    if (window.RS_BIB) await window.RS_BIB.prepare(job, window.RS_DIAG && window.RS_DIAG.precisa ? window.RS_DIAG.precisa(job) : []); // desenhos da biblioteca (7.000+) que o roteiro usa
    // apresentador (Nino/Nina) — escolhido pela voz quando "auto"; montado antes das cenas (o layout encolhe)
    const FEM = /Francisca|Thalita|Ava|Emma|Vivienne|Seraphina/;
    // Guru 3D (modelo GLB) só no modo 💎 máxima qualidade; "auto" no estilo Guru usa o 3D quando o modo é 💎. Se não carregar → Guru 2D.
    // O Guru 3D é o apresentador PADRÃO (vídeo longo e Short). Só o modo ⚡ rápido (testes) usa o 2D, que carrega na hora.
    const want3d = ["auto", "guru", "guru3d", undefined, ""].includes(job.avatar) && (job.quality !== "fast" || job.aoVivo);
    let g3 = false;
    // apresentadoras 3D (Three.js): social (Bia), jovem (Lia), jornalista (Marina) — funcionam em qualquer modo
    const APR = { social: 1, jovem: 1, jornalista: 1, bia: "social", lia: "jovem", marina: "jornalista" };
    const BUILTIN = ["auto", "guru", "guru3d", "nino", "nina", "none"];
    // personagem NOVO: qualquer nome com arquivo models/<nome>.vrm (ver docs/PERSONAGENS.md). Sem o arquivo → cai no Guru 3D.
    const extra = typeof job.avatar === "string" && !APR[job.avatar] && !BUILTIN.includes(job.avatar) && /^[a-z0-9-]{2,24}$/.test(job.avatar);
    const quem = APR[job.avatar] === 1 ? job.avatar : APR[job.avatar] || (extra ? job.avatar : null);
    if (PET) { // pet shop: só o mascote Focinho (ou ninguém) — o Guru nunca aparece numa peça do pet
      if (window.RS_AVATAR) window.RS_AVATAR.unmount(stage);
      S.avatar = PET.mount(stage, job); S.avatar3d = false; S.a3 = null;
    } else {
    S.a3 = window.__guru3d;
    // primeiro o modelo VRM (bonito, rosto de verdade); se não carregar, a versão feita em código
    if (quem && window.__vrm3d) { try { g3 = await window.__vrm3d.mount(stage, { wide, quem, extra }); if (g3) S.a3 = window.__vrm3d; } catch (_) { g3 = false; } }
    if (quem && !g3 && !extra && window.__presenter3d) { try { g3 = await window.__presenter3d.mount(stage, { wide, quem }); if (g3) S.a3 = window.__presenter3d; } catch (_) { g3 = false; } }
    if (!g3 && (want3d || extra) && window.__guru3d) { try { g3 = await window.__guru3d.mount(stage, { wide }); } catch (_) { g3 = false; } }
    const av = g3 ? "guru" : quem ? "nina" : ["nino", "nina", "guru"].includes(job.avatar) ? job.avatar : job.avatar === "guru3d" ? "guru" : job.avatar === "auto" ? "guru" : null;
    if (window.RS_AVATAR) { if (av && !g3) window.RS_AVATAR.mount(stage, av); else window.RS_AVATAR.unmount(stage); }
    if (g3 && !wide) stage.classList.add("has-avatar");
    if (wide) stage.classList.remove("has-avatar"); // no estúdio o apresentador não divide a área das cenas
    S.avatar = !!((av && window.RS_AVATAR) || g3);
    S.avatar3d = g3;
    }
    S.pointPlan = null;
    // lado do Guru no Short ("palco"): sem o campo fica à esquerda, como sempre; "direita" fixa do outro lado;
    // "caminha" começa à esquerda e atravessa a tela andando a cada 2 cenas. Só com o Guru 3D.
    S.lados = !wide && S.avatar3d && S.a3 === window.__guru3d && ["direita", "caminha"].includes(job.palco)
      ? (job.scenes || []).map((_, i) => (job.palco === "direita" || Math.floor(i / 2) % 2 === 1 ? 1 : 0)) : null;
    stage.classList.remove("guru-dir");
    // estilo Guru: 2.800 cenários (fundo × motivo × moldura × posição); cada cena recebe um diferente
    S.guruPlan = null;
    if (wide && theme === "guru") stage.dataset.tone = "light"; // telão claro no estilo Guru
    if (window.RS_GURU) {
      if (theme === "guru" && !wide) {
        window.RS_GURU.mount(stage);
        const rg = rngFrom(`${job.id || "job"}:guru:${job.seed || 0}`), N = window.RS_GURU.count, used = new Set();
        let prevB = -1;
        S.guruPlan = (job.scenes || []).map(() => { let n, tries = 0; do { n = Math.floor(rg() * N); tries++; } while ((used.has(n) || window.RS_GURU.baseOf(n) === prevB) && tries < 50); used.add(n); prevB = window.RS_GURU.baseOf(n); return n; });
      } else window.RS_GURU.unmount(stage);
    }
    // carrega TODAS as fontes declaradas antes de medir qualquer texto (senão o "caber na tela" mede com a fonte reserva
    // e o texto real, mais largo, estoura a caixa — foi o que cortou o preço no telão)
    if (document.fonts) { try { await Promise.all([...document.fonts].map((f) => f.load().catch(() => null))); await document.fonts.ready; } catch (_) {} }

    const wins = windows(S.tl);
    const rnd = rngFrom(`${job.id || "job"}:${job.seed || 0}`);
    const pick = (arr) => arr[Math.floor(rnd() * arr.length) % arr.length];
    const acc = ACCENTS[theme];
    if (acc && job.accent !== "base") { const a = (job.seed || job.accent === "random") ? pick(acc) : acc[Math.floor(rnd() * acc.length)]; stage.style.setProperty("--accent", a[0]); stage.style.setProperty("--accent2", a[1]); }
    else { stage.style.removeProperty("--accent"); stage.style.removeProperty("--accent2"); }
    let prevT = "";
    S.scenes = (job.scenes || []).map((sc00, i) => {
      // cena incompleta nunca vira tela vazia: vira título com a frase principal
      const sc0 = { ...sc00 };
      const incomplete = (sc0.layout === "quiz" && !(sc0.options || []).length) || ((sc0.layout === "timeline" || sc0.layout === "ranking") && !(sc0.items || []).length)
        || (sc0.layout === "step-list" && !(sc0.steps || []).length) || (sc0.layout === "svg-diagram" && !(sc0.nodes || []).length) || (sc0.layout === "citacao" && !sc0.title);
      if (incomplete) { sc0.layout = "hook-title"; sc0.title = sc0.title || String(sc0.text).split(/(?<=[?.!])\s/)[0].slice(0, 70); }
      const lay = sc0.layout || "hook-title";
      const pool = wide && lay === "big-stat" ? ["center"] : theme === "guru" && lay === "hook-title" ? ["pena", "pena", "center", "left", "bottom", "giant"] : (COMP[lay] || ["plain"]);
      const sc = { ...sc0, __var: sc0.variant || pick(pool) };
      let tr = pick(TRANS); if (tr === prevT) tr = pick(TRANS); prevT = tr;
      const calm = theme === "caderno" || lay === "processo";
      if (theme === "caderno") tr = "fade-up";
      const cam = { dir: rnd() < 0.7 ? 1 : -1, px: calm ? 0 : (rnd() - 0.5) * 36, rot: calm ? 0 : (rnd() - 0.5) * 1.4 };
      const build = BUILDERS[lay] || (PET && PET.builders[lay]) || BUILDERS["default"];
      const b = build(sc, m);
      b.el.dataset.var = sc.__var;
      b.trans = i === 0 ? "fade-up" : (sc0.transition || tr);
      b.cam = cam;
      const w = wins[i] || { vs: 0, ve: 0, as: 0, ae: 0 };
      const words = sceneWords(sc0.text, S.tl.scenes[i], w.as, w.ae);
      const ctx = { dur: w.ve - w.vs, as: w.as, ae: w.ae, motion: m, words, wordAt: (q, after) => wordAt(words, q, after) };
      b.el.dataset.layout = sc.layout || "hook-title";
      b.live = !!sc0.__live && !["aovivo", "mapa-tempo", "satelite", "previsao", "capitais"].includes(lay); // o livro ao vivo já mostra a própria hora de gravação // cena com dado ao vivo → selo com a data na tela (registro histórico)
      // nível de foco da cena (0 = momento leve, 1 = dado/explicação): o roteiro pode forçar com "foco"
      const FOCUS = { grafico: 1, livro: 1, liquidez: 1, aovivo: 1, "mapa-tempo": 1, satelite: 1, previsao: 1, capitais: 1, "big-stat": 1, ranking: 1, processo: 1, timeline: 0.9, "comparison-cards": 0.9, "svg-diagram": 0.9, "step-list": 0.8, quiz: 0.7, cena: 0.7, ilustracao: 0.55, citacao: 0.2, "hook-title": 0 };
      const fz = { alto: 1, medio: 0.6, "médio": 0.6, baixo: 0 }[String(sc0.foco ?? "").toLowerCase()] ?? (sc0.foco != null && isFinite(Number(sc0.foco)) ? clamp(Number(sc0.foco)) : null);
      b.focus = fz ?? Math.max(FOCUS[lay] ?? 0.5, lay === "hook-title" && /\d/.test(sc0.title || "") ? 0.5 : 0);
      b.el.style.visibility = "hidden";
      root.appendChild(b.el);
      if (b.layout) b.layout(ctx);
      if (wide) fitTelao(b.el);
      b.el.style.visibility = "";
      b.el.style.display = "none";
      return { ...b, ctx, w, subs: chunkText(sc.text, ctx) };
    });
    // camada 3D (Three.js) — opcional: se não carregar, o tema continua 100% em CSS
    await Promise.all([...root.querySelectorAll("img")].map((im) => (im.decode ? im.decode().catch(() => {}) : null)));
    if (window.__glLoading) { try { await window.__glLoading; } catch (_) {} }
    // cenários: cada vídeo sorteia 3 cenários do estilo e alterna entre eles a cada cena
    const shuffle = (n) => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const nScenes = S.scenes.length, rot = (len) => S.scenes.map((_, i) => (i === 0 ? 0 : i % len));
    const n3d = (window.__gl && window.__gl.count) ? window.__gl.count(theme) : 0;
    const set3d = n3d ? shuffle(n3d).slice(0, Math.min(3, n3d, Math.max(1, nScenes))) : [];
    S.bgPlan = set3d.length ? rot(set3d.length) : null;
    const pool2d = BG2D[theme] || ["base"];
    const set2d = shuffle(pool2d.length).slice(0, Math.min(3, pool2d.length)).map((i) => pool2d[i]);
    S.bg2d = S.scenes.map((_, i) => set2d[i % set2d.length]);
    // ⚡ modo rápido: sem 3D (os temas caem no fundo 2D próprio, que renderiza muito mais rápido)
    const gl = !wide && job.quality !== "fast" && !job.aoVivo && !!(window.__gl && window.__gl.setup(theme, { starts: S.scenes.map((x) => x.w.vs), total: S.tl.total_ms, set: set3d, plan: S.bgPlan || [], quality: job.quality }));
    if (!gl && window.__gl) window.__gl.setup("none");
    stage.classList.toggle("gl-on", gl);
    // estúdio: marcação de palco do Guru (onde fica, quando anda) e capítulos
    if (wide && window.RS_STUDIO) {
      let chap = 0;
      const list = S.scenes.map((x, i) => {
        const cap = String((job.scenes[i] || {}).capitulo || "").trim();
        if (cap) chap++;
        return { vs: x.w.vs, ve: x.w.ve, as: x.ctx.as, layout: x.el.dataset.layout, chapter: chap, chapterTitle: cap, chapterStart: !!cap };
      });
      // o título de capítulo vale até o próximo
      let lastT = "";
      list.forEach((x) => { if (x.chapterTitle) lastT = x.chapterTitle; else x.chapterTitle = lastT; });
      window.RS_STUDIO.plan(list, S.tl.total_ms);
    }
    S.subs = stage.querySelector(".sub-line");
    S.lastSub = null;
    S.ready = true;
    S.hasIntro = (job.scenes || []).some((x) => x.layout === "intro");
    if (window.RS_INTRO) { if (S.hasIntro) window.RS_INTRO.mount(stage, job); else stage.querySelector(".rs-intro")?.remove(); }
    seekTo(0);
    return { total_ms: S.tl.total_ms, scenes: S.scenes.length };
  }

  function seekTo(ms) {
    if (!S.ready) return;
    const t = Math.max(0, ms);
    const tl = S.tl;
    const total = tl.total_ms || 1;
    const stage = S.stage;
    let idx = S.scenes.findIndex((s) => t >= s.w.vs && t < s.w.ve);
    if (idx < 0) idx = t >= total ? S.scenes.length - 1 : 0;
    const cur = S.scenes[idx];
    const ts = t - (cur ? cur.w.vs : 0);
    const sp = cur ? clamp(ts / Math.max(1, cur.ctx.dur)) : 0;

    // Variáveis CSS globais (usadas pelo fundo e por estilos dos temas)
    const rs = stage.style;
    rs.setProperty("--t", (t / 1000).toFixed(4));
    rs.setProperty("--global-progress", clamp(t / total).toFixed(5));
    rs.setProperty("--scene-index", String(idx));
    rs.setProperty("--scene-progress", sp.toFixed(5));
    // derivados para o fundo (trigonometria em JS = idêntico em qualquer navegador)
    const k = t / 1000;
    rs.setProperty("--gx1", (Math.sin(k * 0.35 + idx) * 140).toFixed(2) + "px");
    rs.setProperty("--gy1", (Math.cos(k * 0.27 + idx * 1.7) * 180).toFixed(2) + "px");
    rs.setProperty("--gx2", (Math.cos(k * 0.31 + idx * 0.9) * 160).toFixed(2) + "px");
    rs.setProperty("--gy2", (Math.sin(k * 0.22 + idx * 1.3) * 200).toFixed(2) + "px");
    rs.setProperty("--grid-shift", ((k * 18) % 72).toFixed(2) + "px");
    rs.setProperty("--stripe", ((k * 60) % 73.539).toFixed(2) + "px"); // período da listra a -45°
    // cenas ilustradas: o fundo 3D recua para a ilustração ser a protagonista (princípio de coerência)
    const cts = cur ? t - cur.w.vs : 0;
    stage.classList.toggle("lv-cur", !!cur && ["aovivo", "mapa-tempo", "satelite", "previsao", "capitais"].includes(cur.el.dataset.layout)); // livro ao vivo ocupa a tela: o Guru desce um pouco
    const DIM = { "hook-title": 0, "big-stat": 0.35, "citacao": 0.5 };
    const il = cur ? (DIM[cur.el.dataset.layout] ?? 1) * clamp(cts / 450) * clamp((cur.ctx.dur - cts) / 350) : 0;
    rs.setProperty("--illu", il.toFixed(3));
    // INTRO ÉPICA (vinheta do canal): cobre o palco inteiro durante a cena "intro"
    if (window.RS_INTRO && S.hasIntro) { const vi = cur && cur.el.dataset.layout === "intro"; window.RS_INTRO.update(vi ? t - S.tl.scenes[idx].start_ms : 0, vi ? S.tl.scenes[idx].end_ms - S.tl.scenes[idx].start_ms : 1, vi); }
    // SELO DE DATA: toda cena com dado ao vivo mostra quando o dado foi colhido (o vídeo vira registro histórico)
    if (S.job && S.job.__agora && !S.job.atemporal) {
      let se = stage.querySelector(".live-stamp");
      if (!se) { stage.insertAdjacentHTML("beforeend", `<div class="live-stamp"><svg viewBox="0 0 24 24" width="30" height="30"><rect x="3" y="5" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg><span>dados de ${S.job.__agora.data_curta} · ${S.job.__agora.hora}</span></div>`); se = stage.querySelector(".live-stamp"); }
      const lts0 = cur ? t - cur.w.vs : 0;
      se.style.opacity = cur && cur.live ? (clamp(lts0 / 400) * clamp((cur.ctx.dur - lts0) / 300)).toFixed(3) : "0";
    }
    // MODO FOCO: em momento de dado/explicação o fundo se acalma (enfeites somem); nos momentos leves, volta tudo
    if (cur) {
      const F = cur.focus ?? 0;
      const on = clamp((cts - (cur.ctx.as - 250)) / 500) * clamp((cur.ctx.dur - cts) / 380);
      rs.setProperty("--focus", (F * on).toFixed(3));
    }
    // troca de cenário: fundo 3D esmaece na saída e volta na entrada quando o cenário muda
    if (cur && S.bgPlan) {
      const pl = S.bgPlan, chgIn = idx > 0 && pl[idx - 1] !== pl[idx], chgOut = idx < pl.length - 1 && pl[idx + 1] !== pl[idx];
      rs.setProperty("--bgfade", ((chgIn ? clamp(cts / 420) : 1) * (chgOut ? clamp((cur.ctx.dur - cts) / 280) : 1)).toFixed(3));
    }
    if (cur && S.bg2d && stage.dataset.bg !== S.bg2d[idx]) stage.dataset.bg = S.bg2d[idx];
    if (S.wide && window.RS_STUDIO) { S.st = window.RS_STUDIO.at(t); window.RS_STUDIO.update(t, S.st); }
    if (cur && S.guruPlan) { const tone = window.RS_GURU.apply(S.guruPlan[idx]); if (stage.dataset.tone !== tone) stage.dataset.tone = tone; window.RS_GURU.update(t); }
    else if (stage.dataset.tone && !(S.wide && S.job.theme === "guru")) delete stage.dataset.tone;
    if (window.__gl) window.__gl.render(t);
    if (S.pet) S.pet.frame(t, { idx, lay: cur ? cur.el.dataset.layout : "", lts: cur ? t - cur.w.vs : 0, dur: cur ? cur.ctx.dur : 1, total });

    stage.querySelector(".progress i").style.transform = `scaleX(${clamp(t / total).toFixed(5)})`;
    stage.querySelector(".counter").textContent = S.scenes.length ? `${String(idx + 1).padStart(2, "0")}/${String(S.scenes.length).padStart(2, "0")}` : "";

    S.scenes.forEach((s, i) => {
      const on = i === idx;
      s.el.style.display = on ? "" : "none";
      if (!on) return;
      const lts = t - s.w.vs;
      s.anims.forEach((a) => applyIn(a.el, a.kind, seg(lts, a.at, a.at + a.dur)));
      if (s.update) s.update(lts, s.ctx);
      // CÂMERA POR INÍCIO DE INFORMAÇÃO: parada no resto do tempo; um empurrão curto (≈2%) no instante em que surge
      // cada informação nova. O que captura a atenção é o INÍCIO do movimento, não o movimento contínuo (Abrams & Christ, 2003).
      if (!s.onsets) {
        const ts0 = [...(s.anims || []).map((a) => a.at), ...((s.fx || []).map((x) => x.at))].filter((x) => x > 250 && x < s.ctx.dur - 600).sort((a, b) => a - b);
        s.onsets = []; for (const x of ts0) if (!s.onsets.length || x - s.onsets.at(-1) > 700) s.onsets.push(x);
        s.onsets = s.onsets.slice(0, 5);
      }
      let z = 1; for (const o of s.onsets) z += 0.018 * E.out3(clamp((lts - o) / 420));
      const last = i === S.scenes.length - 1;
      const next = S.scenes[i + 1];
      const xo = last ? 1 : clamp((s.ctx.dur - lts) / EXIT_MS);
      const xq = 1 - E.out3(xo);
      const st = s.el.style;
      st.clipPath = "";
      const en = i > 0 ? enterFx(s.trans, clamp(lts / 420), st) : { tr: "", op: 1 };
      const ex = xq > 0 ? exitFx(next ? next.trans : "fade-up", xq, st) : { tr: "", op: 1 };
      st.opacity = Math.min(en.op, ex.op).toFixed(4);
      st.transform = `${en.tr} ${ex.tr} scale(${z.toFixed(5)})`;
    });

    // Apresentador: gesto por cena + aponta para o item citado no momento em que a voz fala dele
    if (S.avatar && cur) {
      const lts = t - cur.w.vs, ctx = cur.ctx;
      const mouth = S.tl.mouth;
      let amp;
      if (mouth && mouth.length) amp = (mouth[Math.min(mouth.length - 1, Math.floor(t / (1000 / 30)))] || 0) / 99;
      else { const inSp = lts >= ctx.as && lts <= ctx.ae; amp = inSp ? clamp(0.55 + 0.45 * Math.sin(t * 0.031) * Math.sin(t * 0.0137 + 1.3)) : 0; }
      let speaking = lts >= ctx.as - 100 && lts <= ctx.ae + 150 ? 1 : 0;
      // ao vivo: o Guru fala só enquanto há balão na tela
      const vz = cur.voz ? cur.voz(lts) : null;
      if (vz != null) { speaking = vz; amp = vz ? clamp(0.55 + 0.45 * Math.sin(t * 0.031) * Math.sin(t * 0.0137 + 1.3)) : 0; }
      let gesture = "explain", gw = 0, target = null;
      if (S.wide) {
        // estúdio: acena ao chegar (depois de entrar andando) e no fim do vídeo
        const arrive = 1900, end = S.tl.total_ms;
        if (t < arrive + 2200) { gesture = "wave"; gw = E.out3(seg(t, arrive, arrive + 450)) * (1 - E.out3(seg(t, arrive + 1700, arrive + 2200))); }
        else if (t > end - 2600) { gesture = "wave"; gw = E.out3(seg(t, end - 2600, end - 2150)) * (1 - E.out3(seg(t, end - 500, end))); }
      } else if (idx === 0 && lts < 2200) { gesture = "wave"; gw = E.out3(seg(lts, 150, 600)) * (1 - E.out3(seg(lts, 1700, 2200))); }
      // aponta com parcimônia: 1 vez por cena, só em cenas visuais, e alternando as cenas (senão vira "mão levantada" o tempo todo)
      const POINTY = S.wide ? { grafico: 1, livro: 1, liquidez: 1, aovivo: 1, "mapa-tempo": 1, satelite: 1, previsao: 1, capitais: 1, ilustracao: 1, cena: 1, quiz: 1, "comparison-cards": 1, "big-stat": 1, processo: 1, "svg-diagram": 1, ranking: 1, timeline: 1 } : { grafico: 1, livro: 1, liquidez: 1, aovivo: 1, ilustracao: 1, cena: 1, quiz: 1, "comparison-cards": 1, "big-stat": 1 };
      if (!S.pointPlan) { let k = 0; S.pointPlan = S.scenes.map((x) => POINTY[x.el.dataset.layout] ? (S.wide || k++ % 2 === 0) : false); }
      const cues = S.pointPlan[idx] ? (cur.cues || []).slice(0, 1) : [];
      for (const c of cues) {
        const w = E.out3(seg(lts, c.at - 300, c.at + 150)) * (1 - E.out3(seg(lts, c.at + 1100, c.at + 1500)));
        if (w > gw && c.el) {
          gw = w; gesture = "point";
          const r = c.el.getBoundingClientRect(), sr = stage.getBoundingClientRect(), k = sr.width / (S.wide ? 1920 : 1080);
          target = { x: (r.left + r.width * 0.5 - sr.left) / k, y: (r.top + r.height * 0.5 - sr.top) / k };
        }
      }
      // não aponta enquanto anda
      if (S.wide && S.st && S.st.walk > 0.05 && gesture === "point") gw *= 1 - clamp(S.st.walk * 2);
      const pos = S.wide && S.st ? { x: S.st.x, walk: S.st.walk, phase: S.st.phase, yaw: S.st.yaw + (gesture === "point" ? S.st.toward * 24 * gw : 0) } : {};
      if (S.pet) S.pet.update({ t, amp, speaking, gesture, gw, target, lay: cur.el.dataset.layout, lts, dur: ctx.dur });
      else (S.avatar3d ? S.a3 : window.RS_AVATAR).update({ t, amp, speaking, gesture, gw, target, ...pos, ...(S.lados ? palco(t, idx) : {}) });
    }

    // Legendas sincronizadas com a janela de fala
    if (cur && S.subs) {
      const { as, ae } = cur.ctx;
      const p = (ts - as) / Math.max(1, ae - as);
      let chunk = null;
      if (p >= 0 && p <= 1.04) chunk = cur.subs.find((c) => p >= c.a && p < c.b) || cur.subs[cur.subs.length - 1];
      const key = chunk ? idx + ":" + chunk.text : null;
      if (key !== S.lastSub) { S.subs.textContent = chunk ? chunk.text : ""; S.lastSub = key; }
      const local = chunk ? (p - chunk.a) * (ae - as) : 0;
      const q = clamp(local / 180);
      S.subs.style.opacity = chunk ? (q * (S.lados ? 1 - palco(t, idx).walk : 1)).toFixed(3) : "0"; // a legenda espera o Guru passar
      S.subs.style.transform = `translateY(${((1 - E.out3(q)) * 18).toFixed(2)}px) scale(${lerp(0.94, 1, E.back(q)).toFixed(4)})`;
    }
  }

  /* Posição do Guru no Short com "palco": centro do corpo em x, e a caminhada na virada entre duas cenas de lados diferentes */
  const PALCO_X = [300, 780], PALCO_MS = 1000;
  function palco(t, idx) {
    const L = S.lados, lado = L[idx] || 0, w = S.scenes[idx].w;
    let de = lado, para = lado, p = 1;
    if (idx > 0 && L[idx - 1] !== lado && t < w.vs + PALCO_MS / 2) { de = L[idx - 1]; p = seg(t, w.vs - PALCO_MS / 2, w.vs + PALCO_MS / 2); }
    else if (idx < L.length - 1 && L[idx + 1] !== lado && t > w.ve - PALCO_MS / 2) { para = L[idx + 1]; p = seg(t, w.ve - PALCO_MS / 2, w.ve + PALCO_MS / 2); }
    const e = p * p * (3 - 2 * p), dir = para - de, andando = dir && p > 0 && p < 1;
    const dist = Math.abs(PALCO_X[1] - PALCO_X[0]) * e;
    S.stage.classList.toggle("guru-dir", lado === 1);
    const walk = andando ? Math.min(1, seg(p, 0, 0.18), 1 - seg(p, 0.82, 1)) : 0;
    return { x: lerp(PALCO_X[de], PALCO_X[para], e), esq: lado === 1, walk, phase: dist / 62, yaw: dir * 62 * walk };
  }

  /* metadados para a mixagem de som do vídeo longo: passos do Guru, capítulos, telão deslizando, ações dos diagramas */
  function meta() {
    const m = { steps: [], chapters: [], screenMoves: [], cues: [] };
    if (S.wide && window.RS_STUDIO) Object.assign(m, window.RS_STUDIO.meta());
    S.scenes.forEach((s) => (s.fx || []).forEach((c) => m.cues.push({ t: Math.round(s.w.vs + c.at), faz: c.faz })));
    return m;
  }

  /* MINIATURA DO YOUTUBE 2.0 (só 16:9) — três variantes para o teste A/B nativo do YouTube ("Testar e comparar", até 3):
   *   a = Guru de busto (rosto grande) + o ASSUNTO desenhado (a cena do vídeo) + 2 a 4 palavras + selo com o número
   *   b = número gigante + o assunto (sem o Guru) — "número grande/dinheiro" foi o que mais venceu em testes de criadores
   *   c = sem texto: Guru reagindo + o assunto, bem grande
   * Paleta por vídeo (não é mais tudo laranja): escolhida por "thumb.cor" ou sorteada pelo id, sempre fundo escuro e vivo
   * com texto branco/amarelo (contraste). O assunto vem de "thumb.cena", da 1ª cena animada do roteiro ou de um palpite. */
  const TH_PAL = {
    roxo: ["#14052E", "#6C2BD9", "#C084FC", "#FFE14D"], azul: ["#040F2B", "#1F5FD6", "#60A5FA", "#FFD23F"], vermelho: ["#2A0408", "#D62839", "#FF7A85", "#FFE14D"],
    verde: ["#021A12", "#0E9F6E", "#5EEAD4", "#FFE14D"], teal: ["#031E22", "#0B8F8A", "#67E8F9", "#FFD23F"], laranja: ["#3A1204", "#F08A1C", "#FFD23F", "#FFF3B0"],
  };
  function thPick(o) {
    const j = S.job || {}, tcfg = o.thumb || j.thumb || {};
    const scenes = j.scenes || [];
    const pedida = Array.isArray(tcfg.cenas) ? tcfg.cenas[{ a: 0, b: 1, c: 2 }[o.variante] ?? 0] || tcfg.cenas[0] : tcfg.cena;
    let cena = pedida && window.RS_CENA && window.RS_CENA.has(pedida) ? pedida : null;
    if (!cena) { const c = scenes.find((x) => x.layout === "cena" && window.RS_CENA && window.RS_CENA.has(x.cena)); if (c) cena = c.cena; }
    if (!cena && window.RS_CENA) { const g = window.RS_CENA.guess(`${o.title || ""} ${j.title || ""}`); if (g && window.RS_CENA.has(g)) cena = g; }
    let prop = null;
    if (tcfg.prop) { prop = String(tcfg.prop); if (!pedida) cena = null; } // objeto pedido no roteiro ganha do palpite
    else if (!cena) { const il = scenes.find((x) => x.layout === "ilustracao" && x.prop); prop = il ? il.prop : (window.RS_ILLU ? window.RS_ILLU.guess(`${o.title || ""} ${j.title || ""}`).prop : null); }
    let numero = tcfg.numero ? String(tcfg.numero) : "";
    if (!numero) { const m = String(o.title || "").replace(/\*/g, "").match(/(?:R\$|US\$)?\s?\d[\d.,]*(?:\s?(?:mil|mi|bi|%))?/i); if (m && /\d{2,}|%/.test(m[0])) numero = m[0].trim(); }
    if (!numero) { const bs = scenes.find((x) => x.layout === "big-stat" && Number.isFinite(+x.value) && +x.value > 0); if (bs) numero = `${bs.prefix ? bs.prefix + " " : ""}${(+bs.value).toLocaleString("pt-BR")}`; }
    const keys = Object.keys(TH_PAL); let h = 0; for (const ch of String(j.id || o.title || "")) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const cor = TH_PAL[tcfg.cor] ? tcfg.cor : keys[h % (keys.length - 1)]; // sorteio entre as 5 vivas (laranja só se pedir)
    const qs = Array.isArray(tcfg.qs) ? tcfg.qs[{ a: 0, b: 1, c: 2 }[o.variante] ?? 0] : tcfg.q;
    return { cena, prop, numero, rotulo: tcfg.rotulo ? String(tcfg.rotulo) : "", q: Number.isFinite(+qs) ? +qs : 0.9, pal: TH_PAL[cor] };
  }
  function thWords(t, max) {
    let words = String(t || "").replace(/#\S+/g, "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean).slice(0, max);
    if (!/\*/.test(words.join(" ")) && words.length) { let k = words.length - 1; while (k > 0 && words[k].replace(/[^\p{L}\p{N}]/gu, "").length < 4) k--; const m = words[k].match(/[?!.,]+$/); words[k] = `*${words[k].replace(/[?!.,]+$/, "")}*${m ? m[0] : ""}`; }
    return words;
  }
  // a mesma cena também está escondida no vídeo: na capa os ids (recortes, degradês) ganham outro nome, senão o recorte aponta para a cena escondida e falha
  const idsDaCapa = (svg) => svg.replace(/(\sid="|url\(#|href="#)([\w-]+)/g, "$1capa-$2");
  async function thumb(o) {
    if (!S.wide || !S.ready) return false;
    const stage = S.stage, v = ["a", "b", "c"].includes(o.variante) ? o.variante : "a";
    const P = thPick(o), [c0, c1, c2, mk] = P.pal;
    stage.querySelector(".thumb-layer")?.remove();
    stage.classList.remove("thumb-v2-b", "thumb-v2-c");
    const rays = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, b = a + Math.PI / 24, r = 2600, cx = 1300, cy = 600; return `<path d="M${cx} ${cy}L${(cx + Math.cos(a) * r).toFixed(0)} ${(cy + Math.sin(a) * r).toFixed(0)}L${(cx + Math.cos(b) * r).toFixed(0)} ${(cy + Math.sin(b) * r).toFixed(0)}Z"/>`; }).join("");
    let hero = "";
    if (P.cena) hero = `<svg viewBox="${window.RS_CENA.info(P.cena).capa}" width="100%" height="100%">${idsDaCapa(window.RS_CENA.svg(P.cena))}</svg>`;
    else if (P.prop && window.RS_ILLU) hero = `<svg viewBox="0 0 400 400" width="100%" height="100%">${window.RS_ILLU.svg(P.prop)}</svg>`;
    const words = thWords(o.title || S.job.title, v === "a" ? 4 : 3);
    const html = words.join(" ").replace(/\*([^*]+)\*/g, "<mark>$1</mark>");
    const big = v === "b" && P.numero ? P.numero : "";
    const semNum = words.filter((w) => !P.numero || w.replace(/\*/g, "") !== P.numero.split(" ").pop()).join(" ");
    stage.insertAdjacentHTML("beforeend", `<div class="thumb-layer th2 th2-${v}" style="--t0:${c0};--t1:${c1};--t2:${c2};--tm:${mk}">
      <svg class="th-rays" viewBox="0 0 1920 1080" width="1920" height="1080">${rays}</svg><div class="th2-glow"></div>
      ${hero ? `<div class="th2-hero${P.cena ? "" : " th2-prop"}">${hero}</div>` : ""}
      ${v === "a" && P.numero ? `<div class="th2-badge" style="font-size:${P.numero.length > 6 ? 84 : 108}px">${P.numero}</div>` : ""}
      ${big ? `<div class="th2-big"><b>${big}</b>${P.rotulo || semNum ? `<span>${(P.rotulo || semNum).replace(/\*([^*]+)\*/g, "<mark>$1</mark>")}</span>` : ""}</div>` : ""}
      ${v !== "c" && !big ? `<div class="th-text th2-text"><span>${html}</span></div>` : ""}</div>`);
    stage.classList.add("thumb-mode");
    // a cena do assunto parada no quadro mais forte da história
    const hEl = stage.querySelector(".th2-hero svg");
    if (hEl && P.cena) window.RS_CENA.act(hEl, P.cena, P.q, 2400);
    if (hEl && !P.cena && P.prop && window.RS_ILLU) { const acts = window.RS_ILLU.actions(P.prop); window.RS_ILLU.act(hEl, P.prop, acts[0], 0.6, 1200); }
    // título: o maior possível na caixa, sem quebrar palavra
    const box = stage.querySelector(".th2-text");
    if (box) {
      const el = box.querySelector("span"); let fs = 190; box.style.fontSize = fs + "px";
      while ((el.offsetHeight > box.clientHeight || el.scrollWidth > box.clientWidth + 2 || [...el.querySelectorAll("mark")].some((m) => m.offsetWidth > box.clientWidth)) && fs > 70) { fs -= 6; box.style.fontSize = fs + "px"; }
    }
    const bigEl = stage.querySelector(".th2-big b");
    if (bigEl) { let fs = 300; bigEl.style.fontSize = fs + "px"; while (bigEl.scrollWidth > 900 && fs > 120) { fs -= 10; bigEl.style.fontSize = fs + "px"; } }
    // Guru de busto: rosto grande (≈1/3 da altura), virado para o assunto; na variante b ele sai de cena
    const cv = stage.querySelector("canvas.guru3d");
    if (v === "b") { if (cv) cv.style.visibility = "hidden"; if (!S.avatar3d && window.RS_AVATAR) stage.classList.add("thumb-v2-b"); }
    else {
      if (cv) cv.style.visibility = "";
      const hr = stage.querySelector(".th2-hero"), sr = stage.getBoundingClientRect(), k = sr.width / 1920;
      const target = hr ? (() => { const r = hr.getBoundingClientRect(); return { x: (r.left - sr.left) / k + 120, y: (r.top - sr.top) / k + 220 }; })() : { x: 1300, y: 400 };
      if (S.avatar3d) {
        const x = v === "c" ? 360 : 330, sc = v === "c" ? 1.9 : 1.78, dy = v === "c" ? 700 : 650;
        S.a3.update({ t: 4200, amp: 0.85, speaking: 1, gesture: "point", gw: 1, target, x, walk: 0, phase: 0, yaw: 30, scale: sc });
        if (cv) { cv.style.transformOrigin = "50% 96%"; cv.style.transform = `translateX(${(x - 450).toFixed(0)}px) translateY(${dy}px) scale(${sc})`; }
      } else if (window.RS_AVATAR) { stage.classList.toggle("thumb-v2-c", v === "c"); window.RS_AVATAR.update({ t: 4200, amp: 0.85, speaking: 1, gesture: "point", gw: 1, target }); }
    }
    await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
    return true;
  }

  /* CAPA DO SHORT 2.0 ("thumb.estilo"): cinco composições, para a aba Shorts do canal não virar uma parede de capas iguais.
   * A cor ("thumb.cor") e o assunto ("thumb.cena" ou "thumb.prop") vêm do roteiro. O que não muda: a letra, o amarelo e o Guru.
   *   topo   = título em cima, assunto no meio, Guru no canto apontando      base   = assunto em cima, título embaixo, Guru espiando
   *   close  = rosto do Guru enorme + título                                  numero = número gigante + assunto (sem o Guru)
   *   objeto = o assunto toma a tela (sem o Guru)
   * guru = [x do centro, escala, deslocamento vertical, usa o braço esquerdo] */
  const CAPAS_V = {
    topo: { fundo: "raios", guru: [300, 1.12, 60, 0] }, base: { fundo: "faixas", guru: [775, 1.0, -640, 1] },
    close: { fundo: "circulo", guru: [540, 2.05, 350, 0] }, numero: { fundo: "pontos", guru: null }, objeto: { fundo: "corte", guru: null },
  };
  const FUNDOS_V = {
    raios: () => Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2, b = a + Math.PI / 20, r = 3000, cx = 640, cy = 1120; return `<path d="M${cx} ${cy}L${(cx + Math.cos(a) * r).toFixed(0)} ${(cy + Math.sin(a) * r).toFixed(0)}L${(cx + Math.cos(b) * r).toFixed(0)} ${(cy + Math.sin(b) * r).toFixed(0)}Z"/>`; }).join(""),
    faixas: () => Array.from({ length: 16 }, (_, i) => `<path d="M${i * 220 - 1900} 1920L${i * 220 - 790} 0h110L${i * 220 - 1790} 1920Z"/>`).join(""),
    circulo: () => [900, 700, 500].map((r) => `<circle cx="540" cy="1330" r="${r}"/>`).join(""),
    pontos: () => Array.from({ length: 24 * 14 }, (_, i) => { const x = i % 14, y = Math.floor(i / 14); return `<circle cx="${x * 84 + (y % 2) * 42}" cy="${y * 84}" r="${(4 + y * 1.1).toFixed(1)}"/>`; }).join(""),
    corte: () => `<path d="M0 1010L1080 700V1920H0Z"/>`,
  };
  async function thumbV2(o, html) {
    const stage = S.stage, estilo = o.thumb.estilo, C = CAPAS_V[estilo], P = thPick(o), [c0, c1, c2, mk] = P.pal;
    let hero = "";
    if (P.cena) hero = `<svg viewBox="${window.RS_CENA.info(P.cena).capa}" width="100%" height="100%">${idsDaCapa(window.RS_CENA.svg(P.cena))}</svg>`;
    else if (P.prop && window.RS_ILLU) hero = `<svg viewBox="0 0 400 400" width="100%" height="100%">${window.RS_ILLU.svg(P.prop)}</svg>`;
    stage.insertAdjacentHTML("beforeend", `<div class="thumb-layer thumb-v tv2 tv2-${estilo}" style="--t0:${c0};--t1:${c1};--t2:${c2};--tm:${mk}">
      <svg class="th-rays" viewBox="0 0 1080 1920" width="1080" height="1920">${FUNDOS_V[C.fundo]()}</svg>
      ${hero && estilo !== "close" ? `<div class="tv2-hero${P.cena ? " tv2-cena" : ""}">${hero}</div>` : ""}
      ${estilo === "numero" && P.numero ? `<div class="tv2-num"><b>${P.numero}</b></div>` : ""}
      <div class="th-text"><span>${html}</span></div></div>`);
    stage.classList.add("thumb-mode", "thumb-v");
    const hEl = stage.querySelector(".tv2-hero svg");
    if (hEl && P.cena) window.RS_CENA.act(hEl, P.cena, P.q, 2400);
    const cabe = (box, el, fs, min, passo) => { box.style.fontSize = fs + "px"; while ((el.offsetHeight > box.clientHeight || el.scrollWidth > box.clientWidth + 2 || [...el.querySelectorAll("mark")].some((m) => m.offsetWidth > box.clientWidth)) && fs > min) { fs -= passo; box.style.fontSize = fs + "px"; } };
    const box = stage.querySelector(".tv2 .th-text"); cabe(box, box.querySelector("span"), 230, 70, 6);
    const num = stage.querySelector(".tv2-num"); if (num) cabe(num, num.querySelector("b"), 460, 140, 10);
    const cv = stage.querySelector("canvas.guru3d");
    if (cv) cv.style.visibility = C.guru ? "" : "hidden";
    if (!C.guru) stage.classList.add("thumb-v2-b"); // esconde também o Guru 2D
    else if (S.avatar3d) {
      const [x, sc, dy, esq] = C.guru, aponta = estilo === "close" ? 0 : 1;
      const r = stage.querySelector(".tv2-hero")?.getBoundingClientRect(), sr = stage.getBoundingClientRect(), k = sr.width / 1080;
      const target = r ? { x: (r.left + r.width / 2 - sr.left) / k, y: (r.top + r.height / 2 - sr.top) / k } : { x: 540, y: 500 };
      S.a3.update({ t: 4200, amp: 0.8, speaking: 1, gesture: "point", gw: aponta, target, x, esq: !!esq, walk: 0, phase: 0, yaw: 0 });
      if (cv) { cv.style.scale = "1"; cv.style.transformOrigin = "300px 50%"; cv.style.transform = `translate(${x - 300}px, ${dy}px) scale(${sc})`; }
    } else if (window.RS_AVATAR) window.RS_AVATAR.update({ t: 4200, amp: 0.8, speaking: 1, gesture: "point", gw: 1, target: { x: 540, y: 520 } });
    await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
    return true;
  }

  /* capa do Short (vertical 9:16): título gigante em cima, Guru grande embaixo apontando */
  async function thumbV(o) {
    if (S.wide || !S.ready || S.pet) return false; // capa com o Guru: nunca no pet shop
    const stage = S.stage;
    let words = String(o.title || S.job.title || "").replace(/#\S+/g, "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean).slice(0, 5);
    while (words.length > 2 && words[words.length - 1].replace(/[^\p{L}\p{N}]/gu, "").length < 4 && !/\*/.test(words[words.length - 1])) words.pop();   // não termina em "na", "de", "o"…
    if (!/\*/.test(words.join(" "))) { let k = words.length - 1; while (k > 0 && words[k].replace(/[^\p{L}\p{N}]/gu, "").length < 4) k--; const m = words[k].match(/[?!.,]+$/); words[k] = `*${words[k].replace(/[?!.,]+$/, "")}*${m ? m[0] : ""}`; }
    const html = words.join(" ").replace(/\*([^*]+)\*/g, "<mark>$1</mark>");
    stage.querySelector(".thumb-layer")?.remove();
    if (CAPAS_V[o.thumb?.estilo]) return thumbV2(o, html);
    const rays = Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2, b = a + Math.PI / 20, r = 3000, cx = 540, cy = 1250; return `<path d="M${cx} ${cy}L${(cx + Math.cos(a) * r).toFixed(0)} ${(cy + Math.sin(a) * r).toFixed(0)}L${(cx + Math.cos(b) * r).toFixed(0)} ${(cy + Math.sin(b) * r).toFixed(0)}Z"/>`; }).join("");
    stage.insertAdjacentHTML("beforeend", `<div class="thumb-layer thumb-v"><svg class="th-rays" viewBox="0 0 1080 1920" width="1080" height="1920">${rays}</svg><div class="th-text"><span>${html}</span></div></div>`);
    stage.classList.add("thumb-mode", "thumb-v");
    const box = stage.querySelector(".th-text"), el = box.querySelector("span");
    let fs = 230; box.style.fontSize = fs + "px";
    while ((el.offsetHeight > box.clientHeight || el.scrollWidth > box.clientWidth + 2 || [...el.querySelectorAll("mark")].some((m) => m.offsetWidth > box.clientWidth)) && fs > 70) { fs -= 6; box.style.fontSize = fs + "px"; }
    if (S.avatar3d) {
      S.a3.update({ t: 4200, amp: 0.75, speaking: 1, gesture: "point", gw: 1, target: { x: 540, y: 520 } });
      const cv = stage.querySelector("canvas.guru3d"); if (cv) { cv.style.transformOrigin = "300px 100%"; cv.style.transform = "translateX(240px) scale(1.15)"; stage.classList.add("thumb-v3d"); }
      S.a3.update({ t: 4200, amp: 0.75, speaking: 1, gesture: "point", gw: 1, target: { x: 540, y: 520 } });
      if (cv) cv.style.transform = "translateX(240px) scale(1.15)";
    } else if (window.RS_AVATAR) window.RS_AVATAR.update({ t: 4200, amp: 0.75, speaking: 1, gesture: "point", gw: 1, target: { x: 540, y: 520 } });
    await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
    return true;
  }

  window.__load = load;
  window.__meta = meta;
  window.__thumb = thumb;
  window.__thumbV = thumbV;
  window.__seekTo = seekTo;
  window.__estimateTimeline = estimateTimeline;
  window.__ready = () => S.ready;
})();
