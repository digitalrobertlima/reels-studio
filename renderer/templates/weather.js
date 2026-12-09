/*
 * JORNAL DO TEMPO — cenas reais, desenhadas ao vivo:
 *  · "mapa-tempo": mapa de verdade do Brasil (estados do IBGE), pintado pela máxima/chance de chuva/vento de cada capital,
 *     com ícones animados (sol girando, chuva caindo, raio piscando), alertas em vermelho e legenda de cores.
 *  · "satelite": imagem REAL de satélite do dia (NASA/NOAA), com os estados e as capitais por cima, zoom lento.
 *  · "previsao": a previsão dos próximos dias de uma cidade, com curva de máxima e mínima desenhada.
 * Os dados (sc.dados) são buscados na hora de gerar o vídeo (renderer/weather.mjs).
 */
(function () {
  "use strict";
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const out3 = (p) => 1 - Math.pow(1 - p, 3);
  const back = (p) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
  const f = (n) => (+n).toFixed(1);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const G = () => window.RS_GEO;

  /* ---------- cores (escala de TV) ---------- */
  const ESC = {
    temperatura: [[8, "#2B59FF"], [14, "#2AA7FF"], [19, "#2FD18C"], [24, "#F2D20A"], [29, "#FF9A1A"], [34, "#FF4B2B"], [40, "#B5122B"]],
    chuva: [[0, "#EEF3F8"], [30, "#A9D3FF"], [60, "#4B9BFF"], [85, "#1E4FD9"], [100, "#16237A"]],
    vento: [[0, "#E8FFF6"], [30, "#9BE8C9"], [50, "#F2D20A"], [70, "#FF8A1A"], [100, "#C2185B"]],
  };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  function cor(esc, v) {
    const s = ESC[esc] || ESC.temperatura;
    if (v == null || !Number.isFinite(+v)) return "#5B6577";
    if (v <= s[0][0]) return s[0][1];
    for (let i = 1; i < s.length; i++) if (v <= s[i][0]) {
      const p = (v - s[i - 1][0]) / (s[i][0] - s[i - 1][0]), a = hex(s[i - 1][1]), b = hex(s[i][1]);
      return `rgb(${a.map((x, k) => Math.round(x + (b[k] - x) * p)).join(",")})`;
    }
    return s[s.length - 1][1];
  }

  /* ---------- regiões e projeção ---------- */
  const REG = { brasil: [-74.2, -33.9, -34.6, 5.4], sul: [-57.8, -33.9, -48.0, -22.4], sudeste: [-53.2, -25.4, -39.6, -14.2], nordeste: [-48.8, -18.4, -34.6, -1.0],
    norte: [-74.2, -13.7, -46.0, 5.4], "centro-oeste": [-61.7, -24.1, -45.8, -7.3] };
  const SIG_REG = { N: "norte", NE: "nordeste", CO: "centro-oeste", SE: "sudeste", S: "sul" };
  function bboxDe(dados) {
    if (Array.isArray(dados.bbox) && dados.bbox.length === 4) return dados.bbox;
    if (dados.estados && dados.estados.length) {
      const b = [180, 90, -180, -90];
      for (const e of G().estados) if (dados.estados.includes(e.s)) for (const r of e.g) for (let i = 0; i < r.length; i += 2) { b[0] = Math.min(b[0], r[i]); b[1] = Math.min(b[1], r[i + 1]); b[2] = Math.max(b[2], r[i]); b[3] = Math.max(b[3], r[i + 1]); }
      return b;
    }
    return REG[dados.regiao] || REG.brasil;
  }
  function projecao(bb, X0, Y0, W, H, pad = 0.05) {
    const latc = ((bb[1] + bb[3]) / 2) * Math.PI / 180, kx = Math.cos(latc);
    const w = (bb[2] - bb[0]) * kx, h = bb[3] - bb[1], s = Math.min(W / (w * (1 + 2 * pad)), H / (h * (1 + 2 * pad)));
    const cx = X0 + W / 2, cy = Y0 + H / 2, lc = (bb[0] + bb[2]) / 2, la = (bb[1] + bb[3]) / 2;
    const P = (lon, lat) => [cx + (lon - lc) * kx * s, cy - (lat - la) * s];
    return { P, s, kx };
  }
  const caminho = (r, P) => { let d = ""; for (let i = 0; i < r.length; i += 2) { const [x, y] = P(r[i], r[i + 1]); d += (i ? "L" : "M") + f(x) + " " + f(y); } return d + "Z"; };
  const centro = (e, P) => { let sx = 0, sy = 0, n = 0, best = null, area = -1; for (const r of e.g) { const a = r.length; if (a > area) { area = a; best = r; } } for (let i = 0; i < best.length; i += 2) { sx += best[i]; sy += best[i + 1]; n++; } return P(sx / n, sy / n); };

  /* ---------- ícones do tempo (animados pelo tempo t) ---------- */
  function tipo(cod) {
    cod = +cod;
    if (cod >= 95) return "raio"; if ((cod >= 71 && cod <= 77) || cod === 85 || cod === 86) return "neve";
    if ((cod >= 51 && cod <= 67) || (cod >= 80 && cod <= 82)) return "chuva"; if (cod === 3 || cod === 45 || cod === 48) return "nuvem";
    if (cod === 2) return "solnuvem"; return "sol";
  }
  const NUVEM = `<path d="M-30 14 Q-44 14 -44 0 Q-44 -14 -29 -14 Q-25 -32 -5 -32 Q13 -32 18 -16 Q36 -18 38 -1 Q40 14 24 14 Z" class="wx-nuvem"/>`;
  function iconeSVG(tp) {
    const sol = `<g class="wx-sol"><g class="wx-raios">${Array.from({ length: 8 }, (_, k) => `<path d="M0 -30 V-40" transform="rotate(${k * 45})"/>`).join("")}</g><circle r="21" class="wx-solc"/></g>`;
    if (tp === "sol") return `<g class="wx-ic">${sol}</g>`;
    if (tp === "solnuvem") return `<g class="wx-ic"><g transform="translate(14 -14) scale(.8)">${sol}</g><g class="wx-nv">${NUVEM}</g></g>`;
    if (tp === "nuvem") return `<g class="wx-ic"><g class="wx-nv2" transform="translate(12 -12) scale(.7)" opacity=".7">${NUVEM}</g><g class="wx-nv">${NUVEM}</g></g>`;
    const gotas = tp === "neve" ? [-22, -6, 10, 26].map((x, k) => `<circle cx="${x}" cy="${24 + (k % 2) * 6}" r="4" class="wx-floco"/>`).join("")
      : [-22, -8, 6, 20].map((x) => `<path d="M${x} 20 l-5 14" class="wx-gota"/>`).join("");
    const raio = tp === "raio" ? `<path d="M2 6 L-10 30 L0 30 L-6 50 L14 22 L4 22 L10 6 Z" class="wx-raio"/>` : "";
    return `<g class="wx-ic"><g class="wx-chuva">${gotas}</g>${raio}<g class="wx-nv wx-escura">${NUVEM}</g></g>`;
  }
  function animarIcone(g, tp, t, seed = 0) {
    if (!g) return;
    const r = g.querySelector(".wx-raios"); if (r) r.setAttribute("transform", `rotate(${f((t * 0.03 + seed * 40) % 360)})`);
    const nv = g.querySelector(".wx-nv"); if (nv) nv.setAttribute("transform", `translate(${f(Math.sin(t * 0.0014 + seed) * 4)} 0)`);
    const ch = g.querySelector(".wx-chuva"); if (ch) { const k = ((t * 0.05 + seed * 7) % 16); ch.setAttribute("transform", `translate(${f(-k * 0.3)} ${f(k)})`); ch.setAttribute("opacity", f(1 - k / 22)); }
    const ry = g.querySelector(".wx-raio"); if (ry) { const ph = (t + seed * 377) % 1700; ry.setAttribute("opacity", ph < 90 || (ph > 170 && ph < 240) ? "1" : "0"); }
  }

  /* ---------- etiquetas sem se atropelar ---------- */
  function colocar(boxes, x, y, w, h) {
    for (const [dx, dy] of [[14, -h / 2], [-14 - w, -h / 2], [-w / 2, -h - 30], [-w / 2, 30], [14, 10], [-14 - w, -h - 6]]) {
      const b = [x + dx, y + dy, w, h];
      if (!boxes.some((o) => b[0] < o[0] + o[2] && b[0] + b[2] > o[0] && b[1] < o[1] + o[3] && b[1] + b[3] > o[1])) { boxes.push(b); return b; }
    }
    return null;
  }

  /* ================= mapa-tempo e satélite ================= */
  function mapa(sc, H, modoSat) {
    const D = sc.dados, geo = G();
    const mostrar = ["chuva", "vento"].includes(D.mostrar) ? D.mostrar : "temperatura";
    const uid = "wx" + Math.random().toString(36).slice(2, 7);
    const MX = 20, MY = 128, MW = 960, MH = 772;
    const bb = bboxDe(D), { P } = projecao(bb, MX, MY, MW, MH, modoSat ? 0.02 : 0.05);
    const foco = D.estados && D.estados.length ? new Set(D.estados) : D.regiao && D.regiao !== "brasil" ? new Set(geo.estados.filter((e) => SIG_REG[e.r] === D.regiao).map((e) => e.s)) : null;
    const porUF = {}; for (const c of D.cidades || []) if (c.uf && porUF[c.uf] == null) porUF[c.uf] = c;
    const alerta = D.alerta && Array.isArray(D.alerta.estados) ? new Set(D.alerta.estados) : null;
    let sat = "";
    if (modoSat && D.imagem && D.imagem.src) {
      const ib = D.imagem.bbox, [x0, y0] = P(ib[0], ib[3]), [x1, y1] = P(ib[2], ib[1]);
      sat = `<image href="${D.imagem.src}" x="${f(x0)}" y="${f(y0)}" width="${f(x1 - x0)}" height="${f(y1 - y0)}" preserveAspectRatio="none" class="wx-satimg"/>`;
    }
    const viz = geo.vizinhos.map((v) => v.g.map((r) => `<path d="${caminho(r, P)}" class="wx-viz"/>`).join("")).join("");
    const est = geo.estados.map((e) => {
      const c = porUF[e.s], v = c ? c.v : null, dentro = !foco || foco.has(e.s);
      const fill = modoSat ? "none" : dentro ? cor(mostrar, v) : "#3A4252";
      return `<g class="wx-uf${dentro ? "" : " fora"}${alerta && alerta.has(e.s) ? " alerta" : ""}" data-uf="${e.s}" data-r="${e.r}">${e.g.map((r) => `<path d="${caminho(r, P)}" pathLength="1" class="wx-ufp" style="--fill:${fill}"/>`).join("")}</g>`;
    }).join("");
    const alertaSVG = alerta ? geo.estados.filter((e) => alerta.has(e.s)).map((e) => e.g.map((r) => `<path d="${caminho(r, P)}" class="wx-alh" fill="url(#${uid}h)"/>`).join("")).join("") : "";
    // capitais: ícone + valor
    const boxes = [];
    const cidades = (D.cidades || []).filter((c) => c.lat != null).map((c, i) => ({ ...c, i, xy: P(c.lon, c.lat) }))
      .filter((c) => c.xy[0] > MX + 10 && c.xy[0] < MX + MW - 10 && c.xy[1] > MY + 10 && c.xy[1] < MY + MH - 10)
      .sort((a, b) => (b.destaque ? 1 : 0) - (a.destaque ? 1 : 0) || (b.pop || 0) - (a.pop || 0));
    const mk = cidades.map((c, k) => {
      const lab = mostrar === "chuva" ? `${Math.round(c.prob ?? 0)}%` : mostrar === "vento" ? `${Math.round(c.rajada ?? c.vento ?? 0)}` : `${Math.round(c.v)}°`;
      const nome = c.curto || c.n;
      const w = Math.max(lab.length * 25 + 30, nome.length * 13.5 + 24) + 52, h = 64;
      const b = colocar(boxes, c.xy[0], c.xy[1], w, h);
      const tp = tipo(c.cod);
      if (!b) return { c, k, svg: `<g class="wx-cid só" data-k="${k}"><circle cx="${f(c.xy[0])}" cy="${f(c.xy[1])}" r="7" class="wx-pin"/></g>`, tp };
      return { c, k, tp, svg: `<g class="wx-cid" data-k="${k}"><line x1="${f(c.xy[0])}" y1="${f(c.xy[1])}" x2="${f(b[0] + (b[0] < c.xy[0] ? b[2] : 0))}" y2="${f(b[1] + b[3] / 2)}" class="wx-lead"/>
        <circle cx="${f(c.xy[0])}" cy="${f(c.xy[1])}" r="8" class="wx-pin"/>
        <g class="wx-tag" transform="translate(${f(b[0])} ${f(b[1])})"><rect width="${f(b[2])}" height="${h}" rx="18" class="wx-tagb"/>
          <g transform="translate(32 ${h / 2}) scale(.62)">${iconeSVG(tp)}</g>
          <text x="62" y="30" class="wx-val" style="fill:${mostrar === "temperatura" ? cor("temperatura", c.v) : "#fff"}">${esc(lab)}${mostrar === "vento" ? '<tspan class="wx-un"> km/h</tspan>' : ""}</text>
          <text x="62" y="54" class="wx-nome">${esc(nome)}</text></g></g>` };
    });
    const leg = (() => {
      if (modoSat) return "";
      const s = ESC[mostrar], lo = s[0][0], hi = s[s.length - 1][0], X = 230, W = 520, Y = 948;
      const stops = s.map(([v, c]) => `<stop offset="${f(((v - lo) / (hi - lo)) * 100)}%" stop-color="${c}"/>`).join("");
      const ticks = (mostrar === "temperatura" ? [10, 20, 30, 40] : mostrar === "chuva" ? [0, 50, 100] : [0, 50, 100]).map((v) => `<text x="${f(X + ((v - lo) / (hi - lo)) * W)}" y="${Y + 46}" text-anchor="middle" class="wx-tick">${v}${mostrar === "temperatura" ? "°" : mostrar === "chuva" ? "%" : ""}</text>`).join("");
      const nome = mostrar === "temperatura" ? (D.quando === "agora" ? "Temperatura agora" : "Máxima") : mostrar === "chuva" ? "Chance de chuva" : "Rajada de vento (km/h)";
      return `<defs><linearGradient id="${uid}l">${stops}</linearGradient></defs><text x="${X - 18}" y="${Y + 20}" text-anchor="end" class="wx-legt">${nome}</text>
        <rect x="${X}" y="${Y}" width="${W}" height="24" rx="12" fill="url(#${uid}l)" class="wx-legb"/>${ticks}`;
    })();
    const sub = esc(D.legenda || "");
    const svg = `<svg class="dg-svg wx-svg${modoSat ? " sat" : ""}" viewBox="0 0 1000 1000">
      <defs><clipPath id="${uid}c"><rect x="${MX}" y="${MY}" width="${MW}" height="${MH}" rx="28"/></clipPath>
        <pattern id="${uid}h" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="16" height="16" fill="rgba(229,40,40,.18)"/><rect width="7" height="16" fill="rgba(229,40,40,.55)"/></pattern>
        <radialGradient id="${uid}o" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="#173A5E"/><stop offset="1" stop-color="#0A1A2E"/></radialGradient></defs>
      <text x="30" y="62" class="wx-title">${H.richSVG(sc.title || "")}</text>
      <text x="30" y="104" class="wx-sub">${sub}</text>
      <g clip-path="url(#${uid}c)"><rect x="${MX}" y="${MY}" width="${MW}" height="${MH}" fill="url(#${uid}o)"/>
        <g class="wx-cam">${sat}<g class="wx-vizg">${viz}</g><g class="wx-ufs">${est}</g><g class="wx-alg">${alertaSVG}</g><g class="wx-cids">${mk.map((m) => m.svg).join("")}</g></g></g>
      <rect x="${MX}" y="${MY}" width="${MW}" height="${MH}" rx="28" class="wx-moldura"/>
      ${alerta && D.alerta.texto ? `<g class="wx-alt"><rect x="${MX + 18}" y="${MY + 18}" rx="20" height="56" width="${Math.min(MW - 36, 70 + String(D.alerta.texto).length * 17)}" class="wx-altb"/><text x="${MX + 40}" y="${MY + 56}" class="wx-altt">⚠ ${esc(D.alerta.texto)}</text></g>` : ""}
      ${leg}
      <text x="980" y="926" text-anchor="end" class="wx-src">${esc(D.fonte || "")}</text>
    </svg>`;
    const el = H.h(`<section class="scene l-proc l-chart l-wx${modoSat ? " l-sat" : ""}">${svg}</section>`);
    const ufs = [...el.querySelectorAll(".wx-uf")], cids = [...el.querySelectorAll(".wx-cid")], cam = el.querySelector(".wx-cam");
    const alg = el.querySelector(".wx-alg"), alt = el.querySelector(".wx-alt"), legs = el.querySelectorAll(".wx-legb, .wx-tick, .wx-legt");
    const ordemReg = { S: 0, SE: 1, CO: 2, NE: 3, N: 4 };
    const icons = mk.map((m) => ({ g: el.querySelector(`.wx-cid[data-k="${m.k}"] .wx-ic`), tp: m.tp, k: m.k }));
    const cx0 = MX + MW / 2, cy0 = MY + MH / 2;
    return {
      el, anims: [],
      layout(ctx) { this.dur = ctx.dur; },
      update(ts) {
        const dur = this.dur || 8000;
        // câmera: aproximação lenta (no satélite, um pouco mais)
        const z = modoSat ? 1 + 0.14 * clamp(ts / dur) : 1 + 0.05 * clamp(ts / dur);
        cam.setAttribute("transform", `translate(${f(cx0)} ${f(cy0)}) scale(${z.toFixed(4)}) translate(${f(-cx0)} ${f(-cy0)})`);
        // estados: o contorno se desenha (por região), depois a cor entra
        ufs.forEach((u, i) => {
          const d0 = 150 + (ordemReg[u.dataset.r] ?? 2) * 160 + (i % 5) * 30, p = clamp((ts - d0) / 900), fp = clamp((ts - d0 - 500) / 700);
          for (const pth of u.children) { pth.style.strokeDashoffset = f(1 - out3(p)); pth.style.fillOpacity = (modoSat ? 0 : out3(fp) * (u.classList.contains("fora") ? 0.75 : 0.93)).toFixed(3); }
        });
        // alerta: hachura vermelha pulsando
        if (alg) { const a = clamp((ts - 1700) / 500); alg.setAttribute("opacity", (a * (0.75 + 0.25 * Math.sin(ts * 0.006))).toFixed(3)); }
        if (alt) { const a = clamp((ts - 1900) / 380); alt.setAttribute("opacity", a.toFixed(3)); alt.setAttribute("transform", `translate(0 ${f((1 - out3(a)) * -20)})`); }
        legs.forEach((l) => l.setAttribute("opacity", clamp((ts - 1200) / 500).toFixed(3)));
        // capitais entram uma a uma
        cids.forEach((c, i) => {
          const a = clamp((ts - 1500 - i * 140) / 420);
          c.setAttribute("opacity", clamp(a * 3).toFixed(3));
          const tag = c.querySelector(".wx-tag"); if (tag) { const tr = tag.getAttribute("transform").replace(/ scale\(.*\)$/, ""); tag.setAttribute("transform", `${tr} scale(${Math.max(0.001, back(a)).toFixed(3)})`); }
        });
        icons.forEach((ic) => animarIcone(ic.g, ic.tp, ts, ic.k));
      },
    };
  }

  /* ================= previsão dos próximos dias ================= */
  function previsao(sc, H) {
    const D = sc.dados, dias = (D.dias || []).slice(0, 5), n = dias.length || 1;
    const X0 = 30, W = 940, cw = W / n, Y0 = 150;
    const mx = Math.max(...dias.map((d) => d.max)), mn = Math.min(...dias.map((d) => d.min)), rg = Math.max(4, mx - mn);
    const yT = (v) => 610 - ((v - mn) / rg) * 170;
    const pts = (k) => dias.map((d, i) => [X0 + cw * (i + 0.5), yT(d[k])]);
    const linha = (p) => p.map((q, i) => `${i ? "L" : "M"}${f(q[0])} ${f(q[1])}`).join(" ");
    const cards = dias.map((d, i) => {
      const x = X0 + cw * i, tp = tipo(d.cod);
      return `<g class="wx-dia" data-i="${i}"><rect x="${f(x + 8)}" y="${Y0}" width="${f(cw - 16)}" height="770" rx="26" class="wx-card${i === 0 ? " hoje" : ""}"/>
        <text x="${f(x + cw / 2)}" y="${Y0 + 56}" text-anchor="middle" class="wx-dnome">${esc(d.nome)}</text>
        <text x="${f(x + cw / 2)}" y="${Y0 + 90}" text-anchor="middle" class="wx-ddata">${esc(d.data)}</text>
        <g transform="translate(${f(x + cw / 2)} ${Y0 + 185}) scale(${n > 4 ? 1.25 : 1.45})">${iconeSVG(tp)}</g>
        <text x="${f(x + cw / 2)}" y="${f(yT(d.max) - 26)}" text-anchor="middle" class="wx-tmax">${Math.round(d.max)}°</text>
        <text x="${f(x + cw / 2)}" y="${f(yT(d.min) + 58)}" text-anchor="middle" class="wx-tmin">${Math.round(d.min)}°</text>
        <g transform="translate(${f(x + cw / 2)} 790)"><path d="M0 -26 C10 -12 16 -4 16 6 A16 16 0 0 1 -16 6 C-16 -4 -10 -12 0 -26Z" class="wx-drop"/>
          <text y="58" text-anchor="middle" class="wx-prob">${Math.round(d.prob ?? 0)}%</text>
          <text y="88" text-anchor="middle" class="wx-mm">${d.mm != null ? `${(+d.mm).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mm` : ""}</text></g></g>`;
    }).join("");
    const svg = `<svg class="dg-svg wx-svg wx-prev" viewBox="0 0 1000 1000">
      <text x="30" y="62" class="wx-title">${H.richSVG(sc.title || D.cidade || "")}</text>
      <text x="30" y="104" class="wx-sub">${esc(D.legenda || "")}</text>
      ${cards}
      <path d="${linha(pts("max"))}" pathLength="1" class="wx-lmax"/><path d="${linha(pts("min"))}" pathLength="1" class="wx-lmin"/>
      ${pts("max").map((p) => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="9" class="wx-pmax"/>`).join("")}${pts("min").map((p) => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="9" class="wx-pmin"/>`).join("")}
      <text x="980" y="996" text-anchor="end" class="wx-src">${esc(D.fonte || "")}</text></svg>`;
    const el = H.h(`<section class="scene l-proc l-chart l-wx">${svg}</section>`);
    const cardsEl = [...el.querySelectorAll(".wx-dia")], lmax = el.querySelector(".wx-lmax"), lmin = el.querySelector(".wx-lmin");
    const pmax = [...el.querySelectorAll(".wx-pmax")], pmin = [...el.querySelectorAll(".wx-pmin")];
    const icons = cardsEl.map((c, i) => ({ g: c.querySelector(".wx-ic"), tp: tipo(dias[i].cod) }));
    return {
      el, anims: [],
      layout() {},
      update(ts) {
        cardsEl.forEach((c, i) => { const a = clamp((ts - 200 - i * 180) / 450); c.setAttribute("opacity", clamp(a * 2.5).toFixed(3)); c.setAttribute("transform", `translate(0 ${f((1 - out3(a)) * 60)})`); });
        const l = clamp((ts - 300 - n * 180) / 1400);
        lmax.style.strokeDashoffset = f(1 - out3(l)); lmin.style.strokeDashoffset = f(1 - out3(clamp(l * 1.1 - 0.1)));
        [...pmax, ...pmin].forEach((p, i) => p.setAttribute("opacity", clamp((l - (i % n) / n) * 4).toFixed(3)));
        icons.forEach((ic, i) => animarIcone(ic.g, ic.tp, ts, i));
      },
    };
  }

  /* ================= tempo nas principais capitais (quadro de TV) ================= */
  function capitais(sc, H) {
    const D = sc.dados, L = (D.cidades || []).slice(0, 8), n = L.length || 1;
    const Y0 = 150, RH = Math.min(96, 760 / n);
    const rows = L.map((c, i) => {
      const y = Y0 + i * RH, tp = tipo(c.cod);
      return `<g class="wx-cap" data-i="${i}"><rect x="24" y="${f(y + 4)}" width="952" height="${f(RH - 10)}" rx="22" class="wx-caprow"/>
        <g transform="translate(78 ${f(y + RH / 2)}) scale(.9)">${iconeSVG(tp)}</g>
        <text x="140" y="${f(y + RH / 2 + 12)}" class="wx-capn">${esc(c.n)}</text>
        <text x="${f(700)}" y="${f(y + RH / 2 + 14)}" text-anchor="end" class="wx-capmax" style="fill:${cor("temperatura", c.max)}">${Math.round(c.max)}°</text>
        <text x="${f(712)}" y="${f(y + RH / 2 + 14)}" class="wx-capmin">${Math.round(c.min)}°</text>
        <path d="M0 -15 C6 -7 10 -2 10 4 A10 10 0 0 1 -10 4 C-10 -2 -6 -7 0 -15Z" transform="translate(842 ${f(y + RH / 2 - 2)})" class="wx-drop"/>
        <text x="958" y="${f(y + RH / 2 + 12)}" text-anchor="end" class="wx-capp">${Math.round(c.prob ?? 0)}%</text></g>`;
    }).join("");
    const svg = `<svg class="dg-svg wx-svg" viewBox="0 0 1000 1000">
      <text x="30" y="62" class="wx-title">${H.richSVG(sc.title || "Tempo nas *capitais*")}</text>
      <text x="30" y="104" class="wx-sub">${esc(D.legenda || "")}</text>
      <text x="700" y="136" text-anchor="end" class="wx-capth">máx</text><text x="712" y="136" class="wx-capth">mín</text><text x="958" y="136" text-anchor="end" class="wx-capth">chuva</text>
      ${rows}<text x="980" y="${f(Math.min(996, Y0 + n * RH + 34))}" text-anchor="end" class="wx-src">${esc(D.fonte || "")}</text></svg>`;
    const el = H.h(`<section class="scene l-proc l-chart l-wx">${svg}</section>`);
    const rs = [...el.querySelectorAll(".wx-cap")], icons = rs.map((r, i) => ({ g: r.querySelector(".wx-ic"), tp: tipo(L[i].cod) }));
    let at = [];
    return {
      el, anims: [],
      layout(ctx) { const span = Math.max(1500, (ctx.ae || ctx.dur || 6000) - (ctx.as || 0)); at = rs.map((_, i) => Math.max(200, (ctx.as || 0) + span * (i / rs.length) * 0.85)); },
      update(ts) {
        rs.forEach((r, i) => { const a = clamp((ts - at[i]) / 420); r.setAttribute("opacity", clamp(a * 2.5).toFixed(3)); r.setAttribute("transform", `translate(${f((1 - out3(a)) * 120)} 0)`); });
        icons.forEach((ic, i) => animarIcone(ic.g, ic.tp, ts, i));
        this.cues = rs.map((x, i) => ({ at: at[i], el: x }));
      },
    };
  }

  window.RS_TEMPO = { capitais, mapa: (sc, H) => mapa(sc, H, false), satelite: (sc, H) => mapa(sc, H, true), previsao, tipo, cor, REG };
})();
