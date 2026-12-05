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
  const EXIT_MS = 260;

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
  const richHTML = (text) => esc(text).replace(/\*([^*]+)\*/g, '<mark class="hl static">$1</mark>');

  const nf = {};
  function fmtNumber(v, decimals) {
    const key = decimals | 0;
    nf[key] = nf[key] || new Intl.NumberFormat("pt-BR", { minimumFractionDigits: key, maximumFractionDigits: key });
    return nf[key].format(v);
  }

  // Ajusta a fonte para caber (busca binária). Rodado uma vez no __load.
  function fit(el, max, min, maxH) {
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
    "prism-dream":      { word: "blur",  card: "rise",  item: "rise",    stagger: 85,  dur: 820, zoom: 0.03 },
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

  /* ---------------- construtores de cena ---------------- */
  // Cada construtor devolve { el, anims:[{el,kind,at,dur}], update(ts, ctx) }
  // ctx: { dur, as, ae, motion } — as/ae = início/fim da fala relativos à cena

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

    ilustracao(sc, m) {
      const I = window.RS_ILLU;
      const prop = sc.prop || "lampada", two = !!(sc.prop2 && I && I.has(sc.prop2));
      const el = h(`<section class="scene l-illu">
        ${sc.kicker ? `<div class="kicker">${esc(sc.kicker)}</div>` : ""}
        ${sc.title ? `<h2 class="ill-title fit">${wordsHTML(sc.title)}</h2>` : ""}
        <div class="ill-stage ${two ? "two" : ""}">
          <svg class="ill-svg a" viewBox="0 0 400 400">${I ? I.svg(prop) : ""}</svg>
          ${two ? `<svg class="ill-arrow" viewBox="0 0 110 80"><path d="M8 40 H96 M74 16 L98 40 L74 64" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/></svg><svg class="ill-svg b" viewBox="0 0 400 400">${I.svg(sc.prop2)}</svg>` : ""}
        </div>
        ${sc.label ? `<p class="label">${richHTML(sc.label)}</p>` : ""}
      </section>`);
      const anims = [];
      const k = el.querySelector(".kicker"); if (k) anims.push({ el: k, kind: "rise-sm", at: 0, dur: 500 });
      const t = el.querySelector(".ill-title");
      const tw = t ? titleWords(t, m, 80) : { anims: [], marks: [], markAt: 0 };
      anims.push(...tw.anims);
      const A = el.querySelector(".ill-svg.a"), B = el.querySelector(".ill-svg.b"), arrow = el.querySelector(".ill-arrow path");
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
          const at = Math.max(700, ctx.as + clamp(sc.action_at ?? 0.25) * span);
          const dur = LONG.includes(sc.action) ? 2600 : 1600;
          const q = seg(ts, at, at + dur);
          if (I) I.act(A, prop, sc.action || "pulsar", q, ts);
          if (B && I) I.act(B, sc.prop2, sc.action2 || "pulsar", seg(ts, at + 700, at + 700 + dur), ts);
          if (arrow) arrow.setAttribute("stroke-dashoffset", (100 * (1 - E.out3(seg(ts, at - 300, at + 400)))).toFixed(2));
          const bob = Math.sin(ts / 520) * 8;
          // câmera de sinalização: aproxima o objeto durante a ação (princípio de sinalização)
          stage.style.transform = `translateY(${bob.toFixed(2)}px) scale(${(1 + 0.06 * E.inout(seg(ts, at - 200, at + 500)) - 0.03 * E.inout(seg(ts, at + dur, at + dur + 800))).toFixed(4)})`;
        },
      };
    },
    "hook-title"(sc, m) {
      const el = h(`<section class="scene l-hook">
        ${sc.badge ? `<div class="badge"><span class="dot"></span>${esc(sc.badge)}</div>` : ""}
        <h1 class="title fit">${wordsHTML(sc.title || sc.text)}</h1>
        ${sc.subtitle ? `<p class="lede">${richHTML(sc.subtitle)}</p>` : ""}
        <div class="rule"></div>
      </section>`);
      const anims = [];
      const badge = el.querySelector(".badge");
      if (badge) anims.push({ el: badge, kind: "rise-sm", at: 0, dur: 520 });
      const tw = titleWords(el.querySelector(".title"), m, badge ? 140 : 60);
      anims.push(...tw.anims);
      const lede = el.querySelector(".lede");
      if (lede) anims.push({ el: lede, kind: "rise-sm", at: tw.markAt, dur: 600 });
      const rule = el.querySelector(".rule");
      return {
        el, anims,
        layout() { fit(el.querySelector(".title"), m === THEME_MOTION["kinetic-impact"] ? 210 : m === THEME_MOTION["crypto-epic"] ? 186 : 168, 64, 900); },
        update(ts) { updateMarks(tw.marks, ts, tw.markAt); rule.style.transform = `scaleX(${E.out5(seg(ts, 200, 1400))})`; },
      };
    },

    "big-stat"(sc, m) {
      const value = Number(String(sc.value ?? 0).replace(",", ".")) || 0;
      const decimals = sc.decimals != null ? +sc.decimals : (Number.isInteger(value) ? 0 : 1);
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
          fit(el.querySelector(".stat"), 300, 110, 420);
          num.textContent = fmtNumber(0, decimals);
        },
        update(ts, ctx) {
          const countEnd = Math.min(Math.max(1400, (ctx.ae - ctx.as) * 0.55), 2600);
          const p = E.expo(seg(ts, 150, 150 + countEnd));
          num.textContent = fmtNumber(value * p, decimals);
          if (ringFg) ringFg.style.strokeDashoffset = String(1000 - 1000 * (value / 100) * p);
          if (meterFg) meterFg.style.strokeDashoffset = String(1000 - 1000 * p);
        },
      };
    },

    "comparison-cards"(sc, m) {
      const mode = sc.mode || "mito-fato";
      const def = mode === "antes-depois" ? ["Antes", "Depois"] : mode === "vs" ? ["Opção A", "Opção B"] : ["Mito", "Fato"];
      const L = sc.left || {}, R = sc.right || {};
      const icon = (good) => good
        ? `<svg class="ico" viewBox="0 0 48 48"><path pathLength="100" d="M10 25 L20 35 L39 14"/></svg>`
        : `<svg class="ico" viewBox="0 0 48 48"><path pathLength="100" d="M13 13 L35 35 M35 13 L13 35"/></svg>`;
      const card = (side, d, label, good) => `<div class="card ${side} ${good ? "good" : "bad"}">
          <div class="card-head">${icon(good)}<span class="card-label">${esc(d.label || label)}</span></div>
          <div class="card-title">${richHTML(d.title || "")}</div>
          ${d.text ? `<div class="card-text">${richHTML(d.text)}</div>` : ""}
        </div>`;
      const el = h(`<section class="scene l-compare">
        ${sc.title ? `<h2 class="sec-title">${richHTML(sc.title)}</h2>` : ""}
        ${card("a", L, def[0], false)}
        <div class="vs"><span>${mode === "antes-depois" ? "→" : "VS"}</span></div>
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
          bAt = Math.max(900, ctx.as + (ctx.ae - ctx.as) * 0.45);
          anims.push({ el: ca, kind: m.card, at: 150, dur: m.dur + 100 });
          anims.push({ el: vs, kind: "pop", at: bAt - 260, dur: 420 });
          anims.push({ el: cb, kind: m.card, at: bAt, dur: m.dur + 100 });
          el.querySelectorAll(".card-title").forEach((ct) => fit(ct, 64, 38, 260));
        },
        update(ts) {
          const pa = ca.querySelector(".ico path"), pb = cb.querySelector(".ico path");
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
          at = items.map((_, i) => Math.max(t ? 300 : 100, ctx.as + span * (i / items.length) * 0.92));
          items.forEach((it, i) => anims.push({ el: it, kind: m.item, at: at[i], dur: m.dur }));
          const ol = el.querySelector(".steps");
          const size = items.length <= 3 ? 74 : items.length <= 4 ? 64 : 54;
          ol.style.setProperty("--step-size", size + "px");
          const budget = el.clientHeight - (t ? t.offsetHeight + 44 : 0);
          let guard = 0;
          while (ol.offsetHeight > budget && guard++ < 24) ol.style.setProperty("--step-size", (size - guard * 2) + "px");
        },
        update(ts) {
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
      const areaH = 1160 - titleH;
      const nodeW = 600, nodeH = 170;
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
          at = nodeEls.map((_, i) => Math.max(t ? 300 : 100, ctx.as + span * (i / n) * 0.92));
          nodeEls.forEach((ne, i) => anims.push({ el: ne, kind: i % 2 ? "slide-r" : "slide-l", at: at[i], dur: m.dur }));
          nodeEls.forEach((ne) => fit(ne.querySelector(".node-t"), 54, 30, 140));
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
  BUILDERS["default"] = BUILDERS["hook-title"];

  /* ---------------- legendas ---------------- */
  function chunkText(text) {
    const words = plain(text).split(/\s+/).filter(Boolean);
    const chunks = [];
    let cur = [];
    for (const w of words) {
      cur.push(w);
      const len = cur.join(" ").length;
      if (cur.length >= 4 || len >= 22 || /[.!?;:]$/.test(w)) { chunks.push(cur.join(" ")); cur = []; }
    }
    if (cur.length) chunks.push(cur.join(" "));
    // tempo proporcional ao nº de caracteres (+ peso para pontuação)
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
      const audio = Math.max(1200, Math.round((words / 2.6) * 1000 / (1 + rate / 100)) + 250);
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
    stage.classList.toggle("no-subs", job.subtitles === false);
    const m = THEME_MOTION[theme];
    stage.querySelector(".handle").textContent = job.handle || "";
    const root = document.getElementById("scenes");
    root.innerHTML = "";
    if (window.RS_ILLU && !document.getElementById("rs-paper")) stage.insertAdjacentHTML("afterbegin", window.RS_ILLU.defs);
    if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (_) {} }

    const wins = windows(S.tl);
    S.scenes = (job.scenes || []).map((sc, i) => {
      const build = BUILDERS[sc.layout] || BUILDERS["default"];
      const b = build(sc, m);
      const w = wins[i] || { vs: 0, ve: 0, as: 0, ae: 0 };
      const ctx = { dur: w.ve - w.vs, as: w.as, ae: w.ae, motion: m };
      b.el.dataset.layout = sc.layout || "hook-title";
      b.el.style.visibility = "hidden";
      root.appendChild(b.el);
      if (b.layout) b.layout(ctx);
      b.el.style.visibility = "";
      b.el.style.display = "none";
      return { ...b, ctx, w, subs: chunkText(sc.text) };
    });
    // camada 3D (Three.js) — opcional: se não carregar, o tema continua 100% em CSS
    if (window.__glLoading) { try { await window.__glLoading; } catch (_) {} }
    const gl = !!(window.__gl && window.__gl.setup(theme, { starts: S.scenes.map((x) => x.w.vs), total: S.tl.total_ms }));
    stage.classList.toggle("gl-on", gl);
    S.subs = stage.querySelector(".sub-line");
    S.lastSub = null;
    S.ready = true;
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
    const il = cur && cur.el.dataset.layout === "ilustracao" ? clamp(cts / 450) * clamp((cur.ctx.dur - cts) / 350) : 0;
    rs.setProperty("--illu", il.toFixed(3));
    if (window.__gl) window.__gl.render(t);

    stage.querySelector(".progress i").style.transform = `scaleX(${clamp(t / total).toFixed(5)})`;
    stage.querySelector(".counter").textContent = S.scenes.length ? `${String(idx + 1).padStart(2, "0")}/${String(S.scenes.length).padStart(2, "0")}` : "";

    S.scenes.forEach((s, i) => {
      const on = i === idx;
      s.el.style.display = on ? "" : "none";
      if (!on) return;
      const lts = t - s.w.vs;
      s.anims.forEach((a) => applyIn(a.el, a.kind, seg(lts, a.at, a.at + a.dur)));
      if (s.update) s.update(lts, s.ctx);
      // "câmera": zoom lento + saída
      const z = 1 + s.ctx.motion.zoom * E.inout(clamp(lts / Math.max(1, s.ctx.dur)));
      const last = i === S.scenes.length - 1;
      const xo = last ? 1 : clamp((s.ctx.dur - lts) / EXIT_MS);
      const xq = 1 - E.out3(xo);
      s.el.style.opacity = xo.toFixed(4);
      s.el.style.transform = `translateY(${(-40 * xq).toFixed(2)}px) scale(${(z - 0.04 * xq).toFixed(5)})`;
    });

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
      S.subs.style.opacity = chunk ? q.toFixed(3) : "0";
      S.subs.style.transform = `translateY(${((1 - E.out3(q)) * 18).toFixed(2)}px) scale(${lerp(0.94, 1, E.back(q)).toFixed(4)})`;
    }
  }

  window.__load = load;
  window.__seekTo = seekTo;
  window.__estimateTimeline = estimateTimeline;
  window.__ready = () => S.ready;
})();
