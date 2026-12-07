/*
 * Reels Studio — estilo GURU INVESTIDOR (identidade do canal @guruinvestidorbrasil).
 * Traço de nanquim, amarelo + laranja + preto, cachos da barba como ornamento.
 * Cenário = FUNDO (10) × MOTIVO (14) × MOLDURA (5) × POSIÇÃO (4) = 2.800 combinações.
 * Cada cena do vídeo recebe um cenário diferente (sorteio por vídeo, sem repetir).
 * Tudo é função pura de t (determinístico).
 */
(function () {
  "use strict";
  const Y = "#F2C40F", O = "#F08A1C", OD = "#C9561A", INK = "#141414", CREAM = "#F4EAD5", RED = "#B8321A";
  const f = (n) => (+n).toFixed(1);
  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

  // espiral de Arquimedes (o "cacho" da barba do Guru)
  function spiral(cx, cy, r, turns = 2.2, rot = 0) {
    let d = ""; const N = Math.round(turns * 22);
    for (let i = 0; i <= N; i++) { const q = i / N, a = rot + q * turns * Math.PI * 2, rr = r * q; d += (i ? "L" : "M") + f(cx + Math.cos(a) * rr) + " " + f(cy + Math.sin(a) * rr); }
    return d;
  }
  // borda irregular de pincel (faixa)
  function brushBand(x0, y0, x1, y1, w, seed) {
    const r = rng(seed), N = 40, top = [], bot = [];
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
    for (let i = 0; i <= N; i++) { const q = i / N, x = x0 + dx * q, y = y0 + dy * q, j1 = (r() - 0.5) * w * 0.18, j2 = (r() - 0.5) * w * 0.18; top.push([x + nx * (w / 2 + j1), y + ny * (w / 2 + j1)]); bot.push([x - nx * (w / 2 + j2), y - ny * (w / 2 + j2)]); }
    return "M" + top.map((p) => p.map(f).join(" ")).join("L") + "L" + bot.reverse().map((p) => p.map(f).join(" ")).join("L") + "Z";
  }
  let GRUNGE = null;
  function grunge() { // textura granulada gerada uma vez (canvas → PNG)
    if (GRUNGE) return GRUNGE;
    const c = document.createElement("canvas"); c.width = c.height = 360; const g = c.getContext("2d"), r = rng(77), im = g.createImageData(360, 360);
    for (let i = 0; i < im.data.length; i += 4) { const v = r() < 0.5 ? 255 : 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = r() * 26; }
    g.putImageData(im, 0, 0); return (GRUNGE = c.toDataURL());
  }

  /* ---------------- FUNDOS (tone: claro/escuro decide a cor do texto) ---------------- */
  const BASES = [
    { id: "breu", tone: "dark", svg: () => `<rect width="1080" height="1920" fill="#121010"/><rect width="1080" height="1920" fill="url(#gp-grunge)"/>` },
    { id: "amarelo", tone: "light", svg: () => `<rect width="1080" height="1920" fill="${Y}"/><rect width="1080" height="1920" fill="url(#gp-dots)"/>` },
    { id: "pincel", tone: "dark", svg: (r) => `<rect width="1080" height="1920" fill="#121010"/><rect width="1080" height="1920" fill="url(#gp-grunge)"/><path d="${brushBand(-80, 1500, 1160, 380, 520, 3 + r)}" fill="${Y}" opacity=".92"/>` },
    { id: "raios", tone: "dark", svg: () => `<rect width="1080" height="1920" fill="${OD}"/><g data-g="spin" data-sp="2" data-cx="540" data-cy="820">${Array.from({ length: 18 }, (_, i) => { const a = i / 18 * Math.PI * 2, b = a + Math.PI / 18; return `<path d="M540 820L${f(540 + Math.cos(a) * 2200)} ${f(820 + Math.sin(a) * 2200)}L${f(540 + Math.cos(b) * 2200)} ${f(820 + Math.sin(b) * 2200)}Z" fill="${O}"/>`; }).join("")}</g><rect width="1080" height="1920" fill="url(#gp-grunge)"/>` },
    { id: "papel", tone: "light", svg: () => `<rect width="1080" height="1920" fill="${CREAM}"/><rect width="1080" height="1920" fill="url(#gp-inkdots)"/>` },
    { id: "por-do-sol", tone: "dark", svg: () => `<rect width="1080" height="1920" fill="url(#gp-sunset)"/><circle cx="540" cy="1180" r="300" fill="${Y}" opacity=".9"/>${Array.from({ length: 6 }, (_, i) => `<rect x="200" y="${1220 + i * 46}" width="680" height="${8 + i * 4}" fill="#B8321A"/>`).join("")}` },
    { id: "noite", tone: "dark", svg: (r) => { const R = rng(11 + r); return `<rect width="1080" height="1920" fill="#0E0B1A"/>${Array.from({ length: 70 }, () => `<circle cx="${f(R() * 1080)}" cy="${f(R() * 1920)}" r="${f(1 + R() * 2.6)}" fill="#FFF3C4" data-g="tw" data-ph="${f(R() * 6)}"/>`).join("")}<g data-g="L-moon"><circle cx="960" cy="1640" r="64" fill="${Y}" opacity=".85"/><circle cx="988" cy="1624" r="58" fill="#0E0B1A"/></g>`; } },
    { id: "laranja", tone: "light", svg: () => `<rect width="1080" height="1920" fill="${O}"/><rect width="1080" height="1920" fill="url(#gp-swirl)"/>` },
    { id: "diagonal", tone: "dark", svg: () => `<rect width="1080" height="1920" fill="#121010"/><path d="M0 1920L1080 900V1920Z" fill="${Y}"/><rect width="1080" height="1920" fill="url(#gp-grunge)"/>` },
    { id: "holofote", tone: "dark", svg: () => `<rect width="1080" height="1920" fill="#0B0A09"/><path d="M420 0H660L1020 1520H60Z" fill="url(#gp-beam)"/><ellipse cx="540" cy="1520" rx="470" ry="70" fill="${Y}" opacity=".25"/>` },
  ];

  /* ---------------- MOTIVOS (ornamentos animados) ---------------- */
  const col = (tone, k) => (tone === "light" ? [INK, OD, RED][k % 3] : [Y, O, "#FFF3C4"][k % 3]);
  const MOTIFS = [
    { id: "mandala", svg: (tone, k, pos) => { const c = col(tone, k), [cx, cy] = pos; let s = `<g data-g="spin" data-sp="6" data-cx="${cx}" data-cy="${cy}" opacity=".32" fill="none" stroke="${c}" stroke-width="4">`; [120, 210, 300, 400].forEach((R, j) => { const n = 8 + j * 4; s += `<circle cx="${cx}" cy="${cy}" r="${R}"/>`; for (let i = 0; i < n; i++) { const a = (i / n) * 360; s += `<ellipse cx="${cx}" cy="${cy - R + 34}" rx="${16 + j * 4}" ry="${40 + j * 6}" transform="rotate(${f(a)} ${cx} ${cy})"/>`; } }); return s + `</g>`; } },
    { id: "cachos", svg: (tone, k) => { const c = col(tone, k), R = rng(5 + k); return `<g fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" opacity=".45">${Array.from({ length: 14 }, () => { const x = R() < 0.5 ? R() * 260 : 820 + R() * 260, y = R() * 1920, r = 30 + R() * 50; return `<path data-g="spin" data-sp="${f((R() - 0.5) * 30)}" data-cx="${f(x)}" data-cy="${f(y)}" d="${spiral(x, y, r, 2.2, R() * 6)}"/>`; }).join("")}</g>`; } },
    { id: "incenso", svg: (tone, k) => { const c = col(tone, k + 2); return `<g fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" opacity=".38">${Array.from({ length: 6 }, (_, i) => { const x = 90 + i * 180; return `<path data-g="rise" data-ph="${i * 0.37}" d="M${x} 2000 C${x - 70} 1850 ${x + 70} 1720 ${x} 1600 C${x - 70} 1480 ${x + 70} 1360 ${x} 1240 C${x - 50} 1140 ${x + 40} 1060 ${x - 10} 980"/>`; }).join("")}</g>`; } },
    { id: "moedas", svg: (tone, k) => { const R = rng(9 + k); return `<g>${Array.from({ length: 9 }, (_, i) => { const x = 80 + R() * 920, y = 150 + R() * 1600, r = 34 + R() * 40; return `<g data-g="bob" data-ph="${f(R() * 6)}" opacity=".85"><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${Y}" stroke="${INK}" stroke-width="5"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.72)}" fill="none" stroke="${OD}" stroke-width="4"/><text x="${f(x)}" y="${f(y + r * 0.32)}" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="900" font-size="${f(r * 0.95)}" fill="${INK}">₿</text></g>`; }).join("")}</g>`; } },
    { id: "lotus", svg: (tone, k) => { const c1 = tone === "light" ? OD : O, c2 = tone === "light" ? INK : Y; let s = `<g data-g="sway" opacity=".55">`; [180, 540, 900].forEach((x, i) => { const y = 1820 - (i % 2) * 40; for (let p = -3; p <= 3; p++) s += `<ellipse cx="${x}" cy="${y - 70}" rx="34" ry="90" fill="${c1}" stroke="${c2}" stroke-width="4" transform="rotate(${p * 22} ${x} ${y})"/>`; }); return s + `</g>`; } },
    { id: "paisley", svg: (tone, k) => { const c = col(tone, k), R = rng(13 + k); return `<g fill="none" stroke="${c}" stroke-width="5" opacity=".35">${Array.from({ length: 12 }, () => { const x = R() * 1080, y = R() * 1920, s = 0.6 + R() * 0.9, a = R() * 360; return `<g data-g="spin" data-sp="${f((R() - 0.5) * 16)}" data-cx="${f(x)}" data-cy="${f(y)}"><path transform="translate(${f(x)} ${f(y)}) rotate(${f(a)}) scale(${f(s)})" d="M0 -80 C60 -60 70 30 10 60 C-40 80 -70 30 -40 0 C-20 -20 10 -10 0 10 M0 -80 C-30 -40 -50 -10 -40 0"/></g>`; }).join("")}</g>`; } },
    { id: "raios-tinta", svg: (tone, k, pos) => { const c = col(tone, k), [cx, cy] = pos; return `<g data-g="spin" data-sp="3" data-cx="${cx}" data-cy="${cy}" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity=".4">${Array.from({ length: 36 }, (_, i) => { const a = i / 36 * Math.PI * 2, r0 = 200 + (i % 2) * 60, r1 = 900; return `<path d="M${f(cx + Math.cos(a) * r0)} ${f(cy + Math.sin(a) * r0)}L${f(cx + Math.cos(a) * r1)} ${f(cy + Math.sin(a) * r1)}"/>`; }).join("")}</g>`; } },
    { id: "brilhos", svg: (tone, k) => { const c = col(tone, k), R = rng(17 + k); return `<g fill="${c}">${Array.from({ length: 16 }, () => { const x = R() * 1080, y = R() * 1920, s = 14 + R() * 26; return `<path data-g="tw" data-ph="${f(R() * 6)}" data-cx="${f(x)}" data-cy="${f(y)}" d="M${f(x)} ${f(y - s)}Q${f(x)} ${f(y)} ${f(x + s)} ${f(y)}Q${f(x)} ${f(y)} ${f(x)} ${f(y + s)}Q${f(x)} ${f(y)} ${f(x - s)} ${f(y)}Q${f(x)} ${f(y)} ${f(x)} ${f(y - s)}Z"/>`; }).join("")}</g>`; } },
    { id: "respingos", svg: (tone, k) => { const c = tone === "light" ? INK : Y, R = rng(23 + k); return `<g fill="${c}" opacity=".5">${Array.from({ length: 5 }, () => { const x = R() * 1080, y = R() * 1920, r = 40 + R() * 70; let s = `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`; for (let i = 0; i < 9; i++) { const a = R() * 6.28, d = r + 20 + R() * 90; s += `<circle cx="${f(x + Math.cos(a) * d)}" cy="${f(y + Math.sin(a) * d)}" r="${f(4 + R() * 14)}"/>`; } return s; }).join("")}</g>`; } },
    { id: "geometria", svg: (tone, k, pos) => { const c = col(tone, k), [cx, cy] = pos; const tri = (r, a) => [0, 1, 2].map((i) => { const t = a + i * 2.094; return `${f(cx + Math.cos(t) * r)} ${f(cy + Math.sin(t) * r)}`; }).join("L"); return `<g data-g="spin" data-sp="-4" data-cx="${cx}" data-cy="${cy}" fill="none" stroke="${c}" stroke-width="5" opacity=".35"><circle cx="${cx}" cy="${cy}" r="420"/><circle cx="${cx}" cy="${cy}" r="300"/><path d="M${tri(420, -1.571)}Z"/><path d="M${tri(420, 1.571)}Z"/><path d="M${tri(300, -1.571)}Z"/><path d="M${tri(300, 1.571)}Z"/><circle cx="${cx}" cy="${cy}" r="60"/></g>`; } },
    // etéreos: penas, nuvens, arco-íris, diamantes iridescentes
    { id: "penas", svg: (tone, k) => { const R = rng(41 + k), c = tone === "light" ? "#FFFDF6" : "#FFF3C4"; return `<g>${Array.from({ length: 9 }, (_, i) => { const x = R() * 1080, y = R() * 1920, sc = 0.7 + R() * 0.9; return `<g data-g="drift" data-ph="${f(R() * 6)}" data-x="${f(x)}" data-y="${f(y)}" data-s="${f(sc)}"><path d="M0 -110 C46 -70 50 40 6 110 C-36 50 -44 -60 0 -110Z" fill="${c}" stroke="${INK}" stroke-width="4" opacity=".92"/><path d="M0 -100 C2 -20 3 50 4 128" fill="none" stroke="${INK}" stroke-width="4"/>${[-60, -30, 0, 30, 60].map((yy) => `<path d="M2 ${yy} L${yy % 60 ? 30 : -28} ${yy - 26}" stroke="${INK}" stroke-width="2.5" opacity=".5"/>`).join("")}</g>`; }).join("")}</g>`; } },
    { id: "nuvens", svg: (tone, k) => { const R = rng(43 + k), c = tone === "light" ? "#FFFDF6" : "#FFF6DC"; return `<g opacity="${tone === "light" ? ".95" : ".55"}">${Array.from({ length: 6 }, (_, i) => { const y = 160 + i * 300 + R() * 80, w = 220 + R() * 200, sp = 18 + R() * 30; return `<g data-g="cloud" data-y="${f(y)}" data-sp="${f(sp)}" data-ph="${f(R() * 1400)}"><path d="M0 0 C-20 -50 40 -80 80 -50 C100 -110 200 -110 220 -50 C260 -70 ${f(w)} -40 ${f(w - 10)} 0Z" fill="${c}" stroke="${INK}" stroke-width="4" transform="scale(${f(w / 300)})"/></g>`; }).join("")}</g>`; } },
    { id: "arco-iris", svg: (tone, k, pos) => { const cs = ["#FF6FB5", "#FFA86B", "#FFD86B", "#7BF0B8", "#6BCBFF", "#A57CFF"], cx = pos[0], cy = pos[1] + 520; return `<g data-g="breathe" data-cx="${cx}" data-cy="${cy}" opacity=".55" fill="none" stroke-linecap="round">${cs.map((c, i) => `<path d="M${cx - 620 + i * 34} ${cy} A${620 - i * 34} ${620 - i * 34} 0 0 1 ${cx + 620 - i * 34} ${cy}" stroke="${c}" stroke-width="32"/>`).join("")}</g>`; } },
    { id: "diamantes", svg: (tone, k) => { const R = rng(47 + k); return `<g>${Array.from({ length: 8 }, (_, i) => { const x = 80 + R() * 920, y = 150 + R() * 1620, s = 40 + R() * 60; return `<g data-g="gem" data-ph="${f(R() * 6)}" data-cx="${f(x)}" data-cy="${f(y)}"><path d="M${f(x - s)} ${f(y - s * 0.35)}L${f(x - s * 0.5)} ${f(y - s * 0.8)}H${f(x + s * 0.5)}L${f(x + s)} ${f(y - s * 0.35)}L${f(x)} ${f(y + s)}Z" fill="url(#gp-iri)" stroke="${INK}" stroke-width="4"/><path d="M${f(x - s)} ${f(y - s * 0.35)}H${f(x + s)}M${f(x - s * 0.5)} ${f(y - s * 0.8)}L${f(x - s * 0.3)} ${f(y - s * 0.35)}L${f(x)} ${f(y + s)}L${f(x + s * 0.3)} ${f(y - s * 0.35)}L${f(x + s * 0.5)} ${f(y - s * 0.8)}" fill="none" stroke="${INK}" stroke-width="2.5" opacity=".6"/></g>`; }).join("")}</g>`; } },
  ];

  /* ---------------- MOLDURAS ---------------- */
  const FRAMES = [
    { id: "nenhuma", svg: () => "" },
    { id: "arco", svg: (tone) => { const c = tone === "light" ? INK : Y; return `<path d="M120 1700V760C120 520 330 400 540 230C750 400 960 520 960 760V1700" fill="none" stroke="${c}" stroke-width="10" opacity=".55"/><path d="M150 1700V770C150 545 350 430 540 272C730 430 930 545 930 770V1700" fill="none" stroke="${c}" stroke-width="3" opacity=".45"/>`; } },
    { id: "moldura", svg: (tone) => { const c = tone === "light" ? INK : Y; return `<rect x="40" y="120" width="1000" height="1660" rx="24" fill="none" stroke="${c}" stroke-width="8" opacity=".6"/><rect x="62" y="142" width="956" height="1616" rx="16" fill="none" stroke="${c}" stroke-width="2.5" opacity=".5"/>${[[70, 150], [1010, 150], [70, 1750], [1010, 1750]].map(([x, y], i) => `<path d="${spiral(x, y, 46, 1.8, i * 1.57)}" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"/>`).join("")}`; } },
    { id: "rasgado", svg: (tone, k) => { const r = rng(31 + k), c = tone === "light" ? INK : CREAM; let top = "M0 0H1080V150", bot = "M0 1920H1080V1760"; for (let x = 1080; x >= 0; x -= 36) top += `L${x} ${f(150 + r() * 34)}`; for (let x = 1080; x >= 0; x -= 36) bot += `L${x} ${f(1760 - r() * 34)}`; return `<path d="${top}Z" fill="${c}"/><path d="${bot}Z" fill="${c}"/>`; } },
    { id: "circulo", svg: (tone) => `<circle cx="540" cy="760" r="430" fill="${tone === "light" ? INK : Y}" opacity="${tone === "light" ? ".08" : ".14"}"/><circle cx="540" cy="760" r="430" fill="none" stroke="${tone === "light" ? INK : Y}" stroke-width="6" opacity=".5"/>` },
  ];

  // Espaço combinatório: FUNDO × MOTIVO × MOLDURA × POSIÇÃO (10 × 14 × 5 × 4 = 2.800 cenários).
  const POS = [[540, 760], [540, 560], [300, 1000], [780, 640]];
  const COUNT = BASES.length * MOTIFS.length * FRAMES.length * POS.length;
  function decode(n) {
    n = ((n % COUNT) + COUNT) % COUNT;
    const b = n % BASES.length, m0 = Math.floor(n / BASES.length) % MOTIFS.length, fr = Math.floor(n / (BASES.length * MOTIFS.length)) % FRAMES.length, pi = Math.floor(n / (BASES.length * MOTIFS.length * FRAMES.length)) % POS.length;
    const m = BASES[b].id === "raios" && MOTIFS[m0].id === "raios-tinta" ? (m0 + 1) % MOTIFS.length : m0;
    return { b, m, fr, k: (b + m + fr) % 3, pos: POS[pi] };
  }

  const DEFS = `<defs>
    <pattern id="gp-grunge" width="360" height="360" patternUnits="userSpaceOnUse"><image href="" width="360" height="360" data-g="grunge"/></pattern>
    <pattern id="gp-dots" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="13" cy="13" r="4" fill="${OD}" opacity=".18"/></pattern>
    <pattern id="gp-inkdots" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="20" cy="20" r="2.4" fill="${INK}" opacity=".22"/></pattern>
    <pattern id="gp-swirl" width="240" height="240" patternUnits="userSpaceOnUse"><path d="${spiral(120, 120, 70, 2.4)}" fill="none" stroke="${OD}" stroke-width="5" opacity=".35"/></pattern>
    <linearGradient id="gp-sunset" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A0E06"/><stop offset=".45" stop-color="${RED}"/><stop offset=".7" stop-color="${O}"/><stop offset="1" stop-color="${Y}"/></linearGradient>
    <linearGradient id="gp-iri" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFD1EC"/><stop offset=".3" stop-color="#C9F3FF"/><stop offset=".55" stop-color="#FFF6B8"/><stop offset=".8" stop-color="#D9C8FF"/><stop offset="1" stop-color="#FFC6A8"/></linearGradient>
    <linearGradient id="gp-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${Y}" stop-opacity=".5"/><stop offset="1" stop-color="${Y}" stop-opacity="0"/></linearGradient>
  </defs>`;

  let svgEl = null, curId = -1;
  window.RS_GURU = {
    count: COUNT,
    baseOf(n) { return decode(n).b; },
    mount(stage) {
      stage.querySelector(".guru-bg")?.remove();
      stage.querySelector(".bg").insertAdjacentHTML("afterbegin", `<svg class="guru-bg" viewBox="0 0 1080 1920" width="1080" height="1920">${DEFS}<g data-g="layers"></g></svg>`);
      svgEl = stage.querySelector(".guru-bg"); curId = -1;
      svgEl.querySelector('[data-g="grunge"]').setAttribute("href", grunge());
    },
    unmount(stage) { stage.querySelector(".guru-bg")?.remove(); svgEl = null; curId = -1; },
    /** Aplica o cenário n (0..49) e devolve o tom ("dark" | "light"). */
    apply(n) {
      const p = decode(n), base = BASES[p.b];
      if (svgEl && curId !== n) {
        svgEl.querySelector('[data-g="layers"]').innerHTML = `<g data-g="L-base">${base.svg(n)}</g><g data-g="L-motif">${MOTIFS[p.m].svg(base.tone, p.k, p.pos)}</g><g data-g="L-frame">${FRAMES[p.fr].svg(base.tone, n)}</g>`;
        curId = n;
      }
      return base.tone;
    },
    update(t) {
      if (!svgEl) return;
      const s = t / 1000;
      svgEl.querySelectorAll('[data-g="spin"]').forEach((e) => e.setAttribute("transform", `rotate(${f(s * Number(e.dataset.sp))} ${e.dataset.cx} ${e.dataset.cy})`));
      svgEl.querySelectorAll('[data-g="bob"]').forEach((e) => e.setAttribute("transform", `translate(0 ${f(Math.sin(s * 1.3 + Number(e.dataset.ph)) * 16)})`));
      svgEl.querySelectorAll('[data-g="rise"]').forEach((e) => { const q = (s * 0.18 + Number(e.dataset.ph)) % 1; e.setAttribute("transform", `translate(0 ${f(-q * 500)})`); e.setAttribute("opacity", f(Math.sin(q * Math.PI))); });
      svgEl.querySelectorAll('[data-g="sway"]').forEach((e) => e.setAttribute("transform", `rotate(${f(Math.sin(s * 0.8) * 1.5)} 540 1800)`));
      svgEl.querySelectorAll('[data-g="drift"]').forEach((e) => { const ph = Number(e.dataset.ph), x = Number(e.dataset.x) + Math.sin(s * 0.7 + ph) * 60, y = ((Number(e.dataset.y) + s * 45) % 2100) - 90; e.setAttribute("transform", `translate(${f(x)} ${f(y)}) rotate(${f(Math.sin(s * 1.1 + ph) * 28 + 20)}) scale(${e.dataset.s})`); });
      svgEl.querySelectorAll('[data-g="cloud"]').forEach((e) => { const x = ((Number(e.dataset.ph) + s * Number(e.dataset.sp)) % 1500) - 360; e.setAttribute("transform", `translate(${f(x)} ${e.dataset.y})`); });
      svgEl.querySelectorAll('[data-g="breathe"]').forEach((e) => { const k = 1 + Math.sin(s * 0.6) * 0.03; e.setAttribute("transform", `translate(${e.dataset.cx} ${e.dataset.cy}) scale(${f(k)}) translate(${-e.dataset.cx} ${-e.dataset.cy})`); });
      svgEl.querySelectorAll('[data-g="gem"]').forEach((e) => { const ph = Number(e.dataset.ph), cx = Number(e.dataset.cx), cy = Number(e.dataset.cy); e.setAttribute("transform", `translate(0 ${f(Math.sin(s * 1.2 + ph) * 18)}) translate(${cx} ${cy}) scale(${f(Math.cos(s * 0.9 + ph))} 1) translate(${-cx} ${-cy})`); });
      const iri = svgEl.querySelector("#gp-iri"); if (iri) iri.setAttribute("gradientTransform", `rotate(${f(s * 40)} .5 .5)`);
      svgEl.querySelectorAll('[data-g="tw"]').forEach((e) => { const v = 0.35 + 0.65 * Math.abs(Math.sin(s * 1.7 + Number(e.dataset.ph))); if (e.dataset.cx) e.setAttribute("transform", `translate(${e.dataset.cx} ${e.dataset.cy}) scale(${f(v)}) translate(${-e.dataset.cx} ${-e.dataset.cy})`); else e.setAttribute("opacity", f(v)); });
    },
  };
})();
