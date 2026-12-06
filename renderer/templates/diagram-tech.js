/*
 * Reels Studio — CENAS DE TECNOLOGIA do diagrama vivo ("layout": "processo", "base": ...).
 * Desenhadas à mão em SVG e animadas pelo tempo (determinístico). Cada base entende ações próprias:
 *   blockchain (corrente, blocos)  → adicionar (novo bloco), adulterar/rachar (quebra a corrente), validar/certo, minerar, destacar (alvo)
 *   rede (p2p)                     → enviar (propaga pela rede), desconectar/riscar (nó cai, rede segue), consenso/certo, multiplicar, destacar
 *   rede-central (centralizada)    → enviar, desconectar/rachar (o centro cai e derruba todos), destacar
 *   internet (pacotes)             → enviar (ida e volta), criptografar (cadeado nos pacotes), desconectar/riscar, destacar
 *   mineracao (asic)               → minerar/certo (acha o bloco), calor, multiplicar (mais máquinas), destacar
 *   transacao (mempool)            → enviar (vai para a fila), minerar/adicionar (entra no bloco), validar/certo (chega ao destino)
 *   chaves (chave privada → pública → endereço) → riscar (volta impossível), criptografar (protege a privada), destacar
 * Registra-se em window.RS_DIAG_EXTRA (o diagram.js procura aqui as bases que não conhece).
 */
(function () {
  "use strict";
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => (b <= a ? (t >= b ? 1 : 0) : clamp((t - a) / (b - a)));
  const out3 = (p) => 1 - Math.pow(1 - p, 3);
  const io = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const back = (p) => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
  const f = (n) => (+n).toFixed(1);
  const pop = (p) => Math.max(0.001, back(clamp(p)));
  const HEX = "0123456789abcdef";
  const hash = (n, len = 6) => { let x = (n * 2654435761) >>> 0, s = ""; for (let i = 0; i < len; i++) { x = (x ^ (x << 13)) >>> 0; x = (x ^ (x >>> 17)) >>> 0; x = (x ^ (x << 5)) >>> 0; s += HEX[x & 15]; } return s; };
  const q = (g, s) => g.querySelector(s), qa = (g, s) => [...g.querySelectorAll(s)];
  const tr = (el, x, y, s = 1, r = 0) => el && el.setAttribute("transform", `translate(${f(x)} ${f(y)})${r ? ` rotate(${f(r)})` : ""} scale(${s.toFixed ? s.toFixed(3) : s})`);
  const op = (el, v) => el && (el.style.opacity = clamp(v).toFixed(3));
  const ev = (st, nomes) => (st.ev || []).filter((e) => nomes.includes(e.faz));
  const first = (st, nomes) => ev(st, nomes)[0];
  const since = (st, e) => (e ? st.t - e.t : -1);
  const CHAIN_COLORS = ["#FF9F1C", "#3A86FF", "#2BC48A", "#8338EC", "#FF5A5F", "#2EC4B6"];

  /* ------------------------------ aparelhos (desenhados à mão, centro em 0,0, ~150 px) ------------------------------ */
  const DEV = {
    laptop: () => `<rect x="-66" y="-58" width="132" height="86" rx="10" class="tk-dark"/><rect x="-55" y="-48" width="110" height="64" rx="4" class="tk-scr"/>
      <path d="M-40 -32 h36 M-40 -18 h56 M-40 -4 h28" class="tk-code"/><path d="M-88 30 H88 L76 46 H-76 Z" class="tk-body"/>`,
    desktop: () => `<rect x="-70" y="-64" width="140" height="96" rx="10" class="tk-dark"/><rect x="-59" y="-54" width="118" height="72" rx="4" class="tk-scr"/>
      <path d="M-36 -30 l18 -10 v20 z M-6 -36 h40 M-6 -22 h30" class="tk-code"/><path d="M-14 32 h28 l8 22 h-44 z" class="tk-body"/><rect x="-44" y="52" width="88" height="10" rx="5" class="tk-body"/>`,
    phone: () => `<rect x="-38" y="-66" width="76" height="132" rx="16" class="tk-dark"/><rect x="-29" y="-52" width="58" height="100" rx="6" class="tk-scr"/>
      <rect x="-12" y="-62" width="24" height="5" rx="2.5" class="tk-notch"/><path d="M-17 -30 h34 M-17 -16 h22 M-17 -2 h28" class="tk-code"/><circle cx="0" cy="56" r="4" class="tk-notch"/>`,
    server: () => [0, 1, 2].map((k) => `<rect x="-62" y="${-62 + k * 42}" width="124" height="36" rx="8" class="tk-body"/><circle cx="-40" cy="${-44 + k * 42}" r="6" class="tk-led" data-led="${k}"/><path d="M-20 ${-44 + k * 42} h52" class="tk-slot"/>`).join(""),
    router: () => `<path d="M-40 -14 L-56 -66 M40 -14 L56 -66" class="tk-wire2"/><circle cx="-56" cy="-66" r="7" class="tk-acc"/><circle cx="56" cy="-66" r="7" class="tk-acc"/>
      <rect x="-76" y="-16" width="152" height="52" rx="14" class="tk-body"/>${[0, 1, 2, 3].map((k) => `<circle cx="${-44 + k * 22}" cy="10" r="6" class="tk-led" data-led="${k}"/>`).join("")}
      <path d="M-26 -40 a36 36 0 0 1 52 0 M-14 -28 a18 18 0 0 1 28 0" class="tk-wifi"/>`,
    cloud: () => `<path d="M-96 34 a40 40 0 0 1 6 -79 a56 56 0 0 1 104 -16 a46 46 0 0 1 80 40 a36 36 0 0 1 -6 55 z" class="tk-cloud"/>`,
    globe: () => `<circle r="62" class="tk-globe"/><ellipse rx="26" ry="62" class="tk-meri"/><path d="M-62 0 H62 M-54 -30 H54 M-54 30 H54" class="tk-meri"/>`,
    wallet: () => `<rect x="-72" y="-46" width="144" height="100" rx="16" class="tk-wal"/><path d="M-72 -22 H50 a22 22 0 0 1 22 22" class="tk-wal-l"/><rect x="18" y="-8" width="56" height="38" rx="10" class="tk-body"/><circle cx="38" cy="11" r="8" class="tk-acc"/>`,
    bank: () => `<path d="M-80 -24 L0 -74 L80 -24 Z" class="tk-body"/>${[-56, -20, 16, 52].map((x) => `<rect x="${x}" y="-18" width="16" height="66" class="tk-body"/>`).join("")}<rect x="-88" y="48" width="176" height="16" rx="4" class="tk-body"/>`,
    key: (c = "tk-acc") => `<circle cx="-34" cy="0" r="30" class="${c}"/><circle cx="-34" cy="0" r="11" class="tk-hole"/><path d="M-6 -9 H72 V9 H58 V26 H42 V9 H-6 Z" class="${c}"/>`,
    asic: () => `<rect x="-180" y="-100" width="360" height="200" rx="22" class="tk-dark"/><rect x="-166" y="-86" width="332" height="172" rx="14" class="tk-asic"/>
      ${[-80, 80].map((x, k) => `<circle cx="${x}" cy="0" r="66" class="tk-fanring"/><g data-fan="${k}" transform="translate(${x} 0)">${[0, 72, 144, 216, 288].map((a) => `<path d="M0 0 C 18 -20 46 -24 56 -6 C 40 -4 20 4 0 0 Z" transform="rotate(${a})" class="tk-blade"/>`).join("")}<circle r="13" class="tk-hub"/></g>`).join("")}
      ${[0, 1, 2, 3, 4].map((k) => `<circle cx="${-60 + k * 30}" cy="-70" r="0" class="tk-led" data-led="${k}"/>`).join("")}<path d="M180 40 C 230 40 236 100 290 110" class="tk-wire2"/>`,
    qr: () => { let s = `<rect x="-62" y="-62" width="124" height="124" rx="10" class="tk-body"/>`; for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { const corner = (x < 3 && y < 3) || (x > 5 && y < 3) || (x < 3 && y > 5); const on = corner ? !(x % 3 === 1 && y % 3 === 1) : (parseInt(hash(x * 13 + y * 7 + 5, 1), 16) & 1); if (on) s += `<rect x="${-50 + x * 11.2}" y="${-50 + y * 11.2}" width="10.6" height="10.6" class="tk-qr"/>`; } return s; },
    lock: () => `<path d="M-26 -8 v-20 a26 26 0 0 1 52 0 v20" class="tk-shackle"/><rect x="-38" y="-10" width="76" height="62" rx="12" class="tk-acc"/><circle cy="16" r="8" class="tk-hole"/><path d="M0 18 v14" class="tk-holel"/>`,
  };
  const dev = (type, x, y, s = 1, attrs = "") => `<g ${attrs} transform="translate(${x} ${y}) scale(${s})">${(DEV[type] || DEV.laptop)()}</g>`;
  const badge = (type, x, y, r = 82, attrs = "") => `<g class="tk-node" ${attrs} data-x="${x}" data-y="${y}"><circle cx="${x}" cy="${y}" r="${r}" class="tk-badge"/>${dev(type, x, y + 4, r / 128)}<g class="tk-off" opacity="0"><circle cx="${x}" cy="${y}" r="${r}" class="tk-dim"/><path d="M${x - 34} ${y - 34} L${x + 34} ${y + 34} M${x + 34} ${y - 34} L${x - 34} ${y + 34}" class="tk-xs"/></g><g class="tk-chk" opacity="0" transform="translate(${x + r * 0.72} ${y - r * 0.72})"><circle r="26" class="tk-okc"/><path d="M-12 1 l8 9 l16 -18" class="tk-okp"/></g><circle cx="${x}" cy="${y}" r="${r + 18}" class="tk-ring" opacity="0"/></g>`;
  const cubePath = (x, y, s) => { const w = s * 0.866, h = s / 2; return { top: `M${x} ${y - h * 2}L${x + w} ${y - h}L${x} ${y}L${x - w} ${y - h}Z`, left: `M${x - w} ${y - h}L${x} ${y}L${x} ${y + s}L${x - w} ${y + s - h}Z`, right: `M${x} ${y}L${x + w} ${y - h}L${x + w} ${y + s - h}L${x} ${y + s}Z` }; };
  const linkIcon = (x, y, k) => `<g class="tk-link" data-k="${k}" transform="translate(${x} ${y})"><g class="tk-la"><rect x="-30" y="-13" width="38" height="26" rx="13" class="tk-chain"/></g><g class="tk-lb"><rect x="-8" y="-13" width="38" height="26" rx="13" class="tk-chain"/></g></g>`;
  // ponto ao longo de uma poligonal [[x,y]...] (p de 0 a 1)
  function along(pts, p) {
    const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; }
    let d = clamp(p) * tot; for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const k = L[i] ? d / L[i] : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } d -= L[i]; }
    return pts[pts.length - 1];
  }
  const bez = (a, c1, c2, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * b[0], u * u * u * a[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * b[1]]; });
  const ptsD = (pts) => "M" + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join(" L");

  // efeitos comuns dos nós (aparecer, cair, conferir, destacar)
  function nodeFx(nodes, st, t0, gap, offIdx, okEv, hiIdx) {
    nodes.forEach((n, k) => {
      const x = +n.dataset.x, y = +n.dataset.y;
      n.setAttribute("transform", `translate(${x} ${y}) scale(${pop(seg(st.t, t0 + k * gap, t0 + k * gap + 550)).toFixed(3)}) translate(${-x} ${-y})`);
      const off = offIdx.has(k) ? seg(st.t, offIdx.get(k), offIdx.get(k) + 500) : 0;
      op(q(n, ".tk-off"), off);
      const ck = q(n, ".tk-chk"); const okP = okEv ? seg(st.t, okEv.t + k * 140, okEv.t + k * 140 + 380) : 0;
      op(ck, off ? 0 : okP); if (ck) ck.setAttribute("transform", `translate(${f(x + 59)} ${f(y - 59)}) scale(${pop(okP).toFixed(3)})`);
      const ring = q(n, ".tk-ring"); const hi = hiIdx.get(k);
      op(ring, hi != null ? seg(st.t, hi, hi + 300) * (0.75 + 0.25 * Math.sin(st.t / 180)) : 0);
    });
  }
  const alvoMap = (st, nomes, def) => { const m = new Map(); for (const e of ev(st, nomes)) m.set(e.alvo != null ? +e.alvo : def, e.t); return m; };

  const EXTRA = {
    /* ================================ BLOCKCHAIN ================================ */
    blockchain(sc) {
      const etapas = sc.etapas || [];
      const N = etapas.some((e) => /adicionar|novo-bloco|minerar/.test(String(e.faz))) ? 5 : 4;
      const s = N === 5 ? 92 : 108, gap = N === 5 ? 170 : 215, dy = N === 5 ? -92 : -118, x0 = 500 - gap * (N - 1) / 2, y0 = 560 - dy * (N - 1) / 2;
      const Y = (i) => y0 + i * dy, y = 560;
      const blocks = Array.from({ length: N }, (_, i) => {
        const x = x0 + i * gap, y = Y(i), P = cubePath(x, y, s), c = CHAIN_COLORS[i % 6], cp = i ? CHAIN_COLORS[(i - 1) % 6] : "#A9AFC2";
        const w = s * 0.866, h = s / 2;
        // rótulos "pintados" nas faces (perspectiva isométrica)
        const L = `matrix(0.866 0.5 0 1 ${f(x - w)} ${f(y - h)})`, R = `matrix(0.866 -0.5 0 1 ${f(x)} ${f(y)})`;
        return `<g class="tk-block" data-i="${i}" data-x="${x}" data-y="${y}">
          <ellipse cx="${x}" cy="${y + s + 18}" rx="${f(w * 1.05)}" ry="16" class="tk-shadow"/>
          <path d="${P.left}" class="tk-face-l"/><path d="${P.right}" class="tk-face-r"/><path d="${P.top}" class="tk-face-t"/>
          <g transform="${L}"><rect x="${f(w * 0.1)}" y="${f(s * 0.16)}" width="${f(w * 0.94)}" height="${f(s * 0.28)}" rx="5" fill="${c}" class="tk-chip"/><text x="${f(w * 0.57)}" y="${f(s * 0.37)}" text-anchor="middle" class="tk-hash" data-h="${i}">${hash(i * 7 + 3, 5)}</text>
            <rect x="${f(w * 0.1)}" y="${f(s * 0.56)}" width="${f(w * 0.94)}" height="${f(s * 0.24)}" rx="5" fill="${cp}" class="tk-chip prev"/><text x="${f(w * 0.57)}" y="${f(s * 0.74)}" text-anchor="middle" class="tk-hash sm">${i ? "↖ " + hash((i - 1) * 7 + 3, 4) : "000000"}</text></g>
          <g transform="${R}">${[0, 1, 2].map((k) => `<rect x="${f(w * 0.14)}" y="${f(s * (0.2 + k * 0.24))}" width="${f(w * (0.72 - k * 0.12))}" height="${f(s * 0.1)}" rx="3" class="tk-tx"/>`).join("")}</g>
          <path d="${P.top} ${P.left} ${P.right}" class="tk-cube-line"/>
          <g class="tk-bad" opacity="0"><path d="${P.left}" class="tk-badf"/><path d="${P.right}" class="tk-badf"/><path d="${P.top}" class="tk-badf"/></g>
          <g class="tk-chk" opacity="0"><circle r="26" class="tk-okc"/><path d="M-12 1 l8 9 l16 -18" class="tk-okp"/></g>
          <g class="tk-spark" opacity="0">${[0, 1, 2, 3, 4, 5, 6, 7].map((k) => `<path d="M0 -${s * 1.3} v-26" transform="rotate(${k * 45} ${x} ${y})" class="tk-sparkl" data-k="${k}"/>`).join("")}</g>
          <ellipse cx="${x}" cy="${y + s * 0.2}" rx="${f(w + 26)}" ry="${f(s + 34)}" class="tk-ring" opacity="0"/>
        </g>`;
      });
      const links = Array.from({ length: N - 1 }, (_, i) => linkIcon(x0 + i * gap + gap / 2, Y(i) + dy / 2 + s * 0.35, i));
      const svg = `<path d="M${x0 - 60} ${Y(0) + s + 70} L${x0 + gap * (N - 1) + 60} ${Y(N - 1) + s + 70}" class="tk-timeline"/>
        <g class="tk-links">${links.join("")}</g><g class="tk-blocks">${blocks.slice().reverse().join("")}</g>`;
      return {
        svg, geo: { x: 500, y: 590, rx: gap * (N - 1) / 2 + s, ry: 300, mx: 500, my: 590, top: Y(N - 1) - s - 60 },
        handles: new Set(["adicionar", "adulterar", "rachar", "explodir", "validar", "certo", "minerar", "destacar"]),
        set(g, st) {
          const bl = qa(g, ".tk-block").sort((a, b) => a.dataset.i - b.dataset.i), lk = qa(g, ".tk-link").sort((a, b) => a.dataset.k - b.dataset.k);
          const add = first(st, ["adicionar", "minerar"]), bad = first(st, ["adulterar", "rachar", "explodir"]), ok = first(st, ["validar", "certo"]);
          const badI = bad ? clamp(bad.alvo != null ? +bad.alvo : 1, 0, N - 1) : -1, hi = alvoMap(st, ["destacar"], N - 1);
          const runT = st.t - st.t0;
          bl.forEach((b, i) => {
            const x = +b.dataset.x, yy = +b.dataset.y;
            const tin = i === N - 1 && add && N === 5 ? add.t : st.t0 + i * 260;
            const p = seg(st.t, tin, tin + 650), drop = (1 - out3(p)) * -260, sq = p < 1 ? 1 : 1 + 0.06 * Math.sin(Math.min(1, (st.t - tin - 650) / 300) * Math.PI) * (1 - seg(st.t, tin + 650, tin + 950));
            let shake = 0;
            const bp = bad && i === badI ? seg(st.t, bad.t, bad.t + 500) : 0;
            if (bad && i === badI) shake = Math.sin(st.t / 22) * 9 * (1 - seg(st.t, bad.t, bad.t + 700)) * (st.t > bad.t ? 1 : 0);
            b.setAttribute("transform", `translate(${f(shake)} ${f(drop)}) translate(${x} ${yy + s}) scale(1 ${sq.toFixed(3)}) translate(${-x} ${-yy - s})`);
            op(b, seg(st.t, tin - 10, tin + 120));
            // adulteração: o bloco fica vermelho; os seguintes ficam inválidos em cascata
            const casc = bad && i >= badI ? seg(st.t, bad.t + (i - badI) * 260, bad.t + (i - badI) * 260 + 400) : 0;
            op(q(b, ".tk-bad"), casc * (i === badI ? 0.55 : 0.32));
            if (i === badI && bp > 0.5) { const h = q(b, '.tk-hash[data-h]'); if (h) h.textContent = "x" + hash(99 + i, 4) + "!"; }
            // validação: check em cada bloco válido
            const ck = q(b, ".tk-chk"), okP = ok ? seg(st.t, ok.t + i * 160, ok.t + i * 160 + 380) : 0, valido = !(bad && i >= badI && st.t >= bad.t);
            op(ck, valido ? okP : 0); if (ck) ck.setAttribute("transform", `translate(${x} ${f(yy - s * 1.35)}) scale(${pop(okP).toFixed(3)})`);
            // mineração do bloco novo: faíscas
            const spk = q(b, ".tk-spark"), mp = add && i === N - 1 ? seg(st.t, add.t + 300, add.t + 1100) : 0;
            op(spk, mp > 0 && mp < 1 ? 1 - mp : 0); qa(spk, ".tk-sparkl").forEach((l) => l.setAttribute("stroke-dashoffset", f(30 - 30 * mp)));
            const ring = q(b, ".tk-ring"), ht = hi.get(i); op(ring, ht != null ? seg(st.t, ht, ht + 300) * (0.7 + 0.3 * Math.sin(st.t / 170)) : 0);
            // pulso que percorre a corrente (mostra que cada bloco aponta para o anterior)
            const pulse = runT > N * 260 + 600 ? Math.max(0, 1 - Math.abs(((runT / 1000) % 3.2) - i * 0.55 - 0.3) * 3) : 0;
            qa(b, ".tk-chip").forEach((c) => c.style.filter = pulse > 0.05 ? `brightness(${(1 + pulse * 0.5).toFixed(2)})` : "");
          });
          lk.forEach((l, k) => {
            const tin = st.t0 + (k + 1) * 260 + 300, tadd = k === N - 2 && add && N === 5 ? add.t + 500 : tin, p = pop(seg(st.t, tadd, tadd + 420));
            const broken = bad && k >= badI - 1 && k >= 0 && (k === badI - 1 || k === badI) ? seg(st.t, bad.t + 250 + Math.max(0, k - badI + 1) * 260, bad.t + 650 + Math.max(0, k - badI + 1) * 260) : 0;
            const xx = x0 + k * gap + gap / 2;
            l.setAttribute("transform", `translate(${f(xx)} ${f(Y(k) + dy / 2 + s * 0.35)}) scale(${p.toFixed(3)}) rotate(${f(Math.atan2(dy, gap) * 57.3)})`);
            tr(q(l, ".tk-la"), -broken * 22, broken * 14, 1, -broken * 25); tr(q(l, ".tk-lb"), broken * 22, -broken * 10, 1, broken * 20);
            l.classList.toggle("is-broken", broken > 0.3);
          });
        },
      };
    },

    /* ================================ REDE P2P ================================ */
    rede(sc) {
      const P = [[250, 300], [500, 225], [755, 305], [840, 555], [720, 790], [470, 845], [235, 770], [150, 530]];
      const T = ["laptop", "server", "phone", "desktop", "server", "laptop", "phone", "desktop"];
      const E = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [0, 3], [1, 5], [2, 6], [4, 7], [1, 7]];
      const EX = [[110, 230, 0], [890, 230, 2], [910, 780, 4], [100, 860, 6]];
      const edges = E.map(([a, b], k) => `<path d="M${P[a][0]} ${P[a][1]} L${P[b][0]} ${P[b][1]}" class="tk-edge" data-k="${k}" pathLength="100"/>`).join("");
      const exE = EX.map(([x, y, a], k) => `<path d="M${x} ${y} L${P[a][0]} ${P[a][1]}" class="tk-edge ex" data-x="${k}" pathLength="100"/>`).join("");
      const pk = E.map((_, k) => `<g class="tk-pkt" data-k="${k}"><rect x="-11" y="-11" width="22" height="22" rx="6" class="tk-pktb"/></g>`).join("");
      const wave = E.map((_, k) => `<g class="tk-wpkt" data-k="${k}" opacity="0"><rect x="-14" y="-10" width="28" height="20" rx="4" class="tk-mail"/><path d="M-14 -8 l14 10 l14 -10" class="tk-mailf"/></g>`).join("");
      const svg = `<g class="tk-edges">${edges}${exE}</g><g>${pk}${wave}</g>${P.map(([x, y], k) => badge(T[k], x, y, 86, `data-n="${k}"`)).join("")}${EX.map(([x, y], k) => badge(["phone", "laptop", "desktop", "server"][k], x, y, 52, `data-xn="${k}"`)).join("")}`;
      const adj = P.map((_, i) => E.map(([a, b], k) => (a === i ? [b, k, 0] : b === i ? [a, k, 1] : null)).filter(Boolean));
      return {
        svg, geo: { x: 500, y: 540, rx: 360, ry: 330, mx: 500, my: 540, top: 200 },
        handles: new Set(["enviar", "desconectar", "riscar", "consenso", "validar", "certo", "multiplicar", "destacar", "mostrar"]),
        set(g, st) {
          const nodes = qa(g, ".tk-node[data-n]").sort((a, b) => a.dataset.n - b.dataset.n), ex = qa(g, ".tk-node[data-xn]");
          const off = alvoMap(st, ["desconectar", "riscar"], 3), ok = first(st, ["consenso", "validar", "certo"]), hi = alvoMap(st, ["destacar"], 0);
          nodeFx(nodes, st, st.t0, 110, off, ok, hi);
          const edgeT = st.t0 + 8 * 110 + 200;
          qa(g, ".tk-edge:not(.ex)").forEach((e) => { const k = +e.dataset.k, [a, b] = E[k]; const dead = (off.has(a) && st.t >= off.get(a)) || (off.has(b) && st.t >= off.get(b)); e.setAttribute("stroke-dashoffset", f(100 - 100 * out3(seg(st.t, edgeT + k * 50, edgeT + k * 50 + 500)))); e.classList.toggle("dead", dead); });
          // pacotes circulando (ambiente)
          qa(g, ".tk-pkt").forEach((p) => { const k = +p.dataset.k, [a, b] = E[k]; const dead = (off.has(a) && st.t >= off.get(a)) || (off.has(b) && st.t >= off.get(b)); const u = ((st.t / (1500 + k * 90) + k * 0.37) % 1), dir = k % 2; const A = P[dir ? b : a], B = P[dir ? a : b]; tr(p, A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, 1); op(p, dead ? 0 : seg(st.t, edgeT + 900, edgeT + 1400) * 0.9 * Math.sin(Math.PI * u)); });
          // transmissão: a mensagem se espalha de nó em nó (busca em largura)
          const send = first(st, ["enviar"]);
          const dist = P.map(() => Infinity), via = P.map(() => null); const src = send && send.alvo != null ? +send.alvo : 0; dist[src] = 0; const fila = [src];
          while (fila.length) { const u = fila.shift(); for (const [v, k] of adj[u]) if (dist[v] === Infinity && !(off.has(v) && send && off.get(v) <= send.t)) { dist[v] = dist[u] + 1; via[v] = [u, k]; fila.push(v); } }
          qa(g, ".tk-wpkt").forEach((w) => op(w, 0));
          if (send) P.forEach((_, v) => {
            if (!via[v]) return; const [u, k] = via[v], t1 = send.t + (dist[v] - 1) * 520, pp = seg(st.t, t1, t1 + 520);
            const w = q(g, `.tk-wpkt[data-k="${k}"]`); if (pp > 0 && pp < 1) { tr(w, P[u][0] + (P[v][0] - P[u][0]) * io(pp), P[u][1] + (P[v][1] - P[u][1]) * io(pp), 1.2); op(w, 1); }
            const ring = q(nodes[v], ".tk-ring"); if (st.t > t1 + 520 && st.t < t1 + 1100 && !hi.has(v)) op(ring, 1 - seg(st.t, t1 + 520, t1 + 1100));
          });
          // mais participantes entrando na rede
          const mult = first(st, ["multiplicar"]);
          ex.forEach((n, k) => { const x = +n.dataset.x, y = +n.dataset.y, p = mult ? seg(st.t, mult.t + k * 180, mult.t + k * 180 + 500) : 0; n.setAttribute("transform", `translate(${x} ${y}) scale(${(p ? pop(p) : 0.001).toFixed(3)}) translate(${-x} ${-y})`); op(n, p ? 1 : 0); });
          qa(g, ".tk-edge.ex").forEach((e) => { const k = +e.dataset.x, p = mult ? seg(st.t, mult.t + k * 180 + 300, mult.t + k * 180 + 800) : 0; e.setAttribute("stroke-dashoffset", f(100 - 100 * p)); op(e, p ? 1 : 0); });
        },
      };
    },

    /* ================================ REDE CENTRALIZADA ================================ */
    "rede-central"(sc) {
      const C = [500, 545], R = 315;
      const P = Array.from({ length: 7 }, (_, k) => { const a = (-90 + k * (360 / 7)) * Math.PI / 180; return [Math.round(C[0] + Math.cos(a) * R * 1.08), Math.round(C[1] + Math.sin(a) * R)]; });
      const T = ["phone", "laptop", "desktop", "phone", "laptop", "desktop", "phone"];
      const spokes = P.map(([x, y], k) => `<path d="M${C[0]} ${C[1]} L${x} ${y}" class="tk-edge" data-k="${k}" pathLength="100"/>`).join("");
      const pk = P.map((_, k) => `<g class="tk-pkt" data-k="${k}"><rect x="-11" y="-11" width="22" height="22" rx="6" class="tk-pktb"/></g>`).join("");
      const svg = `<g>${spokes}</g><g>${pk}</g>${P.map(([x, y], k) => badge(T[k], x, y, 64, `data-n="${k}"`)).join("")}${badge("bank", C[0], C[1], 112, `data-c="1"`)}
        <g class="tk-crack" opacity="0"><path d="M${C[0] - 60} ${C[1] - 80} l30 50 l-22 30 l40 40 l-14 42" class="tk-crackl" pathLength="100"/></g>`;
      return {
        svg, geo: { x: 500, y: 545, rx: 360, ry: 330, mx: 500, my: 545, top: 200 },
        handles: new Set(["enviar", "desconectar", "riscar", "rachar", "explodir", "destacar", "mostrar"]),
        set(g, st) {
          const nodes = qa(g, ".tk-node[data-n]").sort((a, b) => a.dataset.n - b.dataset.n), ctr = q(g, ".tk-node[data-c]");
          const down = first(st, ["desconectar", "riscar", "rachar", "explodir"]), dt = down && (down.alvo == null || down.alvo === "centro" || +down.alvo < 0) ? down.t : null;
          const offC = new Map(); if (dt != null) offC.set(0, dt);
          const offN = new Map(); if (dt != null) P.forEach((_, k) => offN.set(k, dt + 300 + k * 90)); else if (down) offN.set(+down.alvo, down.t);
          const hi = alvoMap(st, ["destacar"], -1);
          nodeFx([ctr], st, st.t0, 0, offC, null, new Map(hi.has(-1) ? [[0, hi.get(-1)]] : []));
          nodeFx(nodes, st, st.t0 + 350, 90, offN, null, hi);
          const eT = st.t0 + 350 + 7 * 90;
          qa(g, ".tk-edge").forEach((e) => { const k = +e.dataset.k; e.setAttribute("stroke-dashoffset", f(100 - 100 * out3(seg(st.t, eT + k * 60, eT + k * 60 + 450)))); e.classList.toggle("dead", offN.has(k) && st.t >= offN.get(k)); });
          const send = first(st, ["enviar"]);
          qa(g, ".tk-pkt").forEach((p) => { const k = +p.dataset.k; const u = ((st.t / 1700 + k * 0.29) % 1), toC = k % 2 === 0; const A = toC ? P[k] : C, B = toC ? C : P[k]; tr(p, A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, send && st.t > send.t ? 1.35 : 1); op(p, (offN.has(k) && st.t >= offN.get(k)) ? 0 : seg(st.t, eT + 700, eT + 1200) * Math.sin(Math.PI * u)); });
          const cr = q(g, ".tk-crack"); op(cr, dt != null ? seg(st.t, dt, dt + 200) : 0); if (cr) q(cr, "path").setAttribute("stroke-dashoffset", f(dt != null ? 100 - 100 * seg(st.t, dt, dt + 400) : 100));
          if (dt != null && ctr) { const sh = Math.sin(st.t / 20) * 10 * (1 - seg(st.t, dt, dt + 700)) * (st.t > dt ? 1 : 0); ctr.style.transform = `translateX(${f(sh)}px)`; }
        },
      };
    },

    /* ================================ INTERNET (pacotes) ================================ */
    internet(sc) {
      const A = [165, 690], Rt = [365, 690], Cl = [560, 360], S = [835, 690];
      const path = [...bez(A, [240, 690], [290, 690], Rt, 6), ...bez(Rt, [420, 560], [440, 380], Cl, 14).slice(1), ...bez(Cl, [700, 360], [760, 560], S, 14).slice(1)];
      const pk = Array.from({ length: 6 }, (_, k) => `<g class="tk-ipkt" data-k="${k}" opacity="0"><g class="tk-env"><rect x="-17" y="-12" width="34" height="24" rx="5" class="tk-mail"/><path d="M-17 -10 l17 12 l17 -12" class="tk-mailf"/></g><g class="tk-lck" opacity="0" transform="translate(0 -2) scale(.42)">${DEV.lock()}</g></g>`).join("");
      const svg = `<g transform="translate(500 560) scale(1.1) translate(-500 -560)"><path d="${ptsD(path)}" class="tk-route" pathLength="100"/><path d="${ptsD(path)}" class="tk-route-dash"/>
        ${badge("laptop", A[0], A[1], 92, `data-n="0"`)}${badge("router", Rt[0], Rt[1], 80, `data-n="1"`)}
        <g class="tk-node" data-n="2" data-x="${Cl[0]}" data-y="${Cl[1]}">${dev("cloud", Cl[0] - 6, Cl[1] + 10, 1.25)}${dev("globe", Cl[0], Cl[1] + 4, 0.72)}<g class="tk-off" opacity="0"></g><g class="tk-chk" opacity="0"><circle r="26" class="tk-okc"/><path d="M-12 1 l8 9 l16 -18" class="tk-okp"/></g><circle cx="${Cl[0]}" cy="${Cl[1]}" r="150" class="tk-ring" opacity="0"/></g>
        ${badge("server", S[0], S[1], 92, `data-n="3"`)}
        <g>${pk}</g><g class="tk-cut" opacity="0"><path d="M${f(path[14][0] - 30)} ${f(path[14][1] - 30)} l60 60 M${f(path[14][0] + 30)} ${f(path[14][1] - 30)} l-60 60" class="tk-xs big"/></g>
        <g class="tk-shield" opacity="0" transform="translate(${Rt[0]} ${Rt[1] - 120})">${DEV.lock()}</g></g>`;
      return {
        svg, geo: { x: 500, y: 560, rx: 380, ry: 280, mx: 500, my: 560, top: 230 },
        handles: new Set(["enviar", "criptografar", "desconectar", "riscar", "destacar", "mostrar", "certo", "validar"]),
        set(g, st) {
          const nodes = qa(g, ".tk-node").sort((a, b) => a.dataset.n - b.dataset.n);
          nodeFx(nodes, st, st.t0, 220, new Map(), first(st, ["certo", "validar"]), alvoMap(st, ["destacar"], 1));
          const rT = st.t0 + 4 * 220 + 100; q(g, ".tk-route").setAttribute("stroke-dashoffset", f(100 - 100 * io(seg(st.t, rT, rT + 900))));
          const send = first(st, ["enviar"]), cut = first(st, ["desconectar", "riscar"]), enc = first(st, ["criptografar"]);
          op(q(g, ".tk-cut"), cut ? seg(st.t, cut.t, cut.t + 250) : 0);
          const sh = q(g, ".tk-shield"); op(sh, enc ? seg(st.t, enc.t, enc.t + 300) : 0); if (sh) sh.setAttribute("transform", `translate(${Rt[0]} ${Rt[1] - 128}) scale(${(enc ? pop(seg(st.t, enc.t, enc.t + 500)) : 0.001).toFixed(3)})`);
          qa(g, ".tk-ipkt").forEach((p) => {
            const k = +p.dataset.k; let u, vis;
            if (send) { const t1 = send.t + k * 260, goP = seg(st.t, t1, t1 + 1900), backP = seg(st.t, t1 + 2300, t1 + 4200); u = goP < 1 ? io(goP) : 1 - io(backP); vis = st.t >= t1 && backP < 1 ? 1 : 0; }
            else { u = ((st.t / 3800) + k / 6) % 1; vis = seg(st.t, rT + 900, rT + 1400) * Math.sin(Math.PI * u) * (k % 2 ? 0 : 0.9); }
            if (cut && st.t > cut.t && u > 0.48) { u = 0.48; vis *= 1 - seg(st.t, cut.t + 300, cut.t + 800); }
            const [x, y] = along(path, u); tr(p, x, y, 1); op(p, vis);
            const locked = enc && st.t > enc.t + 200; op(q(p, ".tk-lck"), locked ? 1 : 0); op(q(p, ".tk-env"), locked ? 0 : 1);
          });
        },
      };
    },

    /* ================================ MINERAÇÃO ================================ */
    mineracao(sc) {
      const svg = `<g class="tk-heat">${[0, 1, 2, 3].map((k) => `<path d="M${340 + k * 105} 520 q 18 -26 0 -52 q -18 -26 0 -52" class="tk-heatl" data-k="${k}"/>`).join("")}</g>
        <g class="tk-rig" data-x="500" data-y="700">${dev("asic", 500, 700, 1.3)}</g>
        ${[-1, 1].map((sd) => `<g class="tk-rig2" data-s="${sd}" opacity="0">${dev("asic", 500 + sd * 330, 820, 0.45)}</g>`).join("")}
        <g class="tk-screen"><rect x="230" y="250" width="540" height="150" rx="20" class="tk-dark"/><rect x="246" y="266" width="508" height="118" rx="12" class="tk-term"/>
          <text x="500" y="320" text-anchor="middle" class="tk-roll">00000000</text><text x="500" y="364" text-anchor="middle" class="tk-target">alvo: começa com 0000</text></g>
        <g class="tk-newblock" opacity="0" transform="translate(500 175)">${(() => { const P = cubePath(0, 0, 52); return `<path d="${P.left}" class="tk-face-l gold"/><path d="${P.right}" class="tk-face-r gold"/><path d="${P.top}" class="tk-face-t gold"/><path d="${P.top} ${P.left} ${P.right}" class="tk-cube-line"/>`; })()}</g>
        <g class="tk-coins">${Array.from({ length: 8 }, (_, k) => `<g class="tk-coin" data-k="${k}" opacity="0"><circle r="20" class="tk-coinc"/><circle r="12" class="tk-coini"/></g>`).join("")}</g>`;
      return {
        svg, geo: { x: 500, y: 640, rx: 300, ry: 260, mx: 500, my: 600, top: 240 },
        handles: new Set(["minerar", "certo", "validar", "calor", "multiplicar", "destacar", "moedas"]),
        set(g, st) {
          const found = first(st, ["minerar", "certo", "validar"]), heat = first(st, ["calor"]), mult = first(st, ["multiplicar"]);
          const rig = q(g, ".tk-rig"); rig.setAttribute("transform", `translate(500 700) scale(${pop(seg(st.t, st.t0, st.t0 + 600)).toFixed(3)}) translate(-500 -700)`);
          const spin = st.t * (heat && st.t > heat.t ? 0.9 : 0.55); qa(g, "[data-fan]").forEach((fn, k) => fn.setAttribute("transform", `translate(${k ? 80 : -80} 0) rotate(${f(spin * (k ? 1 : -1))})`));
          qa(g, ".tk-led").forEach((l, k) => l.style.opacity = (Math.floor(st.t / 120 + k * 1.7) % 3 ? 1 : 0.25));
          const scr = q(g, ".tk-screen"); scr.setAttribute("transform", `translate(500 325) scale(${pop(seg(st.t, st.t0 + 300, st.t0 + 900)).toFixed(3)}) translate(-500 -325)`);
          const roll = q(g, ".tk-roll"), win = found ? found.t + 1300 : Infinity;
          if (st.t < win) { roll.textContent = hash(Math.floor(st.t / 70) + 11, 8); roll.classList.remove("win"); }
          else { roll.textContent = "0000" + hash(4242, 4); roll.classList.add("win"); }
          op(roll, seg(st.t, st.t0 + 700, st.t0 + 900));
          const hp = heat ? seg(st.t, heat.t, heat.t + 600) : 0.25 * seg(st.t, st.t0 + 900, st.t0 + 1500);
          qa(g, ".tk-heatl").forEach((h, k) => { h.setAttribute("stroke-dashoffset", f(-((st.t / 12 + k * 25) % 100))); op(h, hp * 0.9); });
          const nb = q(g, ".tk-newblock"), bp = st.t >= win ? seg(st.t, win, win + 600) : 0;
          op(nb, bp); nb.setAttribute("transform", `translate(500 ${f(190 - 30 * out3(bp))}) scale(${pop(bp).toFixed(3)})`);
          qa(g, ".tk-coin").forEach((c) => { const k = +c.dataset.k, a = (-160 + k * 20) * Math.PI / 180, pp = st.t >= win ? seg(st.t, win + 200 + k * 50, win + 1300 + k * 50) : 0; tr(c, 500 + Math.cos(a) * 240 * out3(pp), 175 + Math.sin(a) * 120 * out3(pp) + 300 * pp * pp, Math.abs(Math.cos(st.t / 150 + k)) * 0.8 + 0.2); op(c, pp > 0 && pp < 1 ? 1 : 0); });
          qa(g, ".tk-rig2").forEach((r) => { const sd = +r.dataset.s, p = mult ? seg(st.t, mult.t + (sd > 0 ? 200 : 0), mult.t + 700 + (sd > 0 ? 200 : 0)) : 0; op(r, p); r.setAttribute("transform", `translate(${500 + sd * 330} 820) scale(${(p ? pop(p) : 0.001).toFixed(3)}) translate(${-(500 + sd * 330)} -820)`); });
        },
      };
    },

    /* ================================ TRANSAÇÃO (carteira → fila → bloco → destino) ================================ */
    transacao(sc) {
      const A = [185, 765], M = [470, 330], Bk = [800, 330], D = [800, 765];
      const path1 = bez(A, [185, 560], [300, 340], [M[0] - 70, M[1] + 20], 16), path2 = [[M[0] + 60, M[1]], [Bk[0] - 90, Bk[1]]], path3 = bez([Bk[0], Bk[1] + 90], [Bk[0] + 20, Bk[1] + 200], [D[0] - 20, D[1] - 200], [D[0], D[1] - 90], 12);
      const chips = Array.from({ length: 7 }, (_, k) => `<rect x="-26" y="-11" width="52" height="22" rx="7" class="tk-pend" data-k="${k}"/>`).join("");
      const P = cubePath(Bk[0], Bk[1] - 48, 88);
      const svg = `<path d="${ptsD(path1)}" class="tk-route sm" pathLength="100" data-r="0"/><path d="${ptsD(path2)}" class="tk-route sm" pathLength="100" data-r="1"/><path d="${ptsD(path3)}" class="tk-route sm" pathLength="100" data-r="2"/>
        <g class="tk-node" data-n="0" data-x="${A[0]}" data-y="${A[1]}">${dev("wallet", A[0], A[1], 1.05)}<text x="${A[0]}" y="${A[1] + 100}" text-anchor="middle" class="tk-cap">sua carteira</text><g class="tk-off" opacity="0"></g><g class="tk-chk" opacity="0"><circle r="26" class="tk-okc"/><path d="M-12 1 l8 9 l16 -18" class="tk-okp"/></g><circle cx="${A[0]}" cy="${A[1]}" r="115" class="tk-ring" opacity="0"/></g>
        <g class="tk-node" data-n="1" data-x="${M[0]}" data-y="${M[1]}">${dev("cloud", M[0] - 4, M[1] + 14, 1.15)}<g class="tk-chips">${chips}</g><text x="${M[0]}" y="${M[1] + 112}" text-anchor="middle" class="tk-cap">fila de espera</text><g class="tk-off" opacity="0"></g><g class="tk-chk" opacity="0"><circle r="26" class="tk-okc"/><path d="M-12 1 l8 9 l16 -18" class="tk-okp"/></g><circle cx="${M[0]}" cy="${M[1]}" r="150" class="tk-ring" opacity="0"/></g>
        <g class="tk-node" data-n="2" data-x="${Bk[0]}" data-y="${Bk[1]}"><path d="${P.left}" class="tk-face-l"/><path d="${P.right}" class="tk-face-r"/><path d="${P.top}" class="tk-face-t"/><path d="${P.top} ${P.left} ${P.right}" class="tk-cube-line"/><text x="${Bk[0]}" y="${Bk[1] + 120}" text-anchor="middle" class="tk-cap">bloco</text><g class="tk-off" opacity="0"></g><g class="tk-chk" opacity="0"><circle r="26" class="tk-okc"/><path d="M-12 1 l8 9 l16 -18" class="tk-okp"/></g><circle cx="${Bk[0]}" cy="${Bk[1]}" r="130" class="tk-ring" opacity="0"/></g>
        <g class="tk-node" data-n="3" data-x="${D[0]}" data-y="${D[1]}">${dev("wallet", D[0], D[1], 1.05)}<text x="${D[0]}" y="${D[1] + 100}" text-anchor="middle" class="tk-cap">destino</text><g class="tk-off" opacity="0"></g><g class="tk-chk" opacity="0"><circle r="26" class="tk-okc"/><path d="M-12 1 l8 9 l16 -18" class="tk-okp"/></g><circle cx="${D[0]}" cy="${D[1]}" r="115" class="tk-ring" opacity="0"/></g>
        <g class="tk-coin big" opacity="0"><circle r="30" class="tk-coinc"/><circle r="19" class="tk-coini"/></g>`;
      return {
        svg, geo: { x: 500, y: 560, rx: 360, ry: 300, mx: 500, my: 560, top: 230 },
        handles: new Set(["enviar", "minerar", "adicionar", "validar", "certo", "destacar", "mostrar"]),
        layoutDur: true,
        set(g, st) {
          const nodes = qa(g, ".tk-node").sort((a, b) => a.dataset.n - b.dataset.n);
          const dur = Math.max(4000, (st.dur || 8000) - st.t0);
          const tS = first(st, ["enviar"])?.t ?? st.t0 + dur * 0.18, tM = first(st, ["minerar", "adicionar"])?.t ?? st.t0 + dur * 0.48, tV = first(st, ["validar", "certo"])?.t ?? st.t0 + dur * 0.74;
          nodeFx(nodes, st, st.t0, 200, new Map(), null, alvoMap(st, ["destacar"], 1));
          qa(g, ".tk-route").forEach((r) => { const k = +r.dataset.r; r.setAttribute("stroke-dashoffset", f(100 - 100 * io(seg(st.t, st.t0 + 800 + k * 300, st.t0 + 1400 + k * 300)))); });
          qa(g, ".tk-pend").forEach((c) => { const k = +c.dataset.k, a = k * 0.9 + st.t / 900; tr(c, M[0] - 20 + Math.cos(a) * 62 + (k % 3) * 18 - 18, M[1] + 4 + Math.sin(a * 1.3) * 22, 1); const into = seg(st.t, tM, tM + 700); if (into > 0) tr(c, M[0] + (Bk[0] - M[0]) * io(into) + Math.cos(a) * 62 * (1 - into), M[1] + (Bk[1] - 40 - M[1]) * io(into), 1 - 0.6 * into); op(c, (1 - seg(st.t, tM + 500, tM + 800)) * seg(st.t, st.t0 + 500, st.t0 + 900)); });
          const coin = q(g, ".tk-coin.big"); let pos = A, vis = 0;
          if (st.t >= tS) { vis = 1; const p1 = seg(st.t, tS, tS + 1300); pos = along(path1, io(p1)); if (p1 >= 1) pos = [M[0] - 10 + Math.sin(st.t / 220) * 14, M[1] + 6]; }
          if (st.t >= tM) { const p2 = seg(st.t, tM, tM + 900); pos = along(path2, io(p2)); if (p2 >= 1) pos = [Bk[0], Bk[1] - 40]; }
          if (st.t >= tV) { const p3 = seg(st.t, tV, tV + 1200); pos = along(path3, io(p3)); if (p3 >= 1) pos = [D[0] + 38, D[1] - 4]; }
          tr(coin, pos[0], pos[1], st.t >= tV + 1200 ? 0.8 : 1); op(coin, vis);
          const ck = q(nodes[3], ".tk-chk"), okP = seg(st.t, tV + 1200, tV + 1600); op(ck, okP); ck.setAttribute("transform", `translate(${D[0] + 70} ${D[1] - 70}) scale(${pop(okP).toFixed(3)})`);
          const blk = nodes[2]; const glow = seg(st.t, tM + 700, tM + 1000) * (1 - seg(st.t, tM + 1400, tM + 2000)); blk.style.filter = glow ? `drop-shadow(0 0 ${f(24 * glow)}px #F7B32B)` : "";
        },
      };
    },

    /* ================================ CHAVES (privada → pública → endereço) ================================ */
    chaves(sc) {
      const X = [190, 500, 810], Y = 520;
      const arrow = (x1, x2, y, cls, k) => `<path d="M${x1} ${y} H${x2} M${x2 - 22} ${y - 18} L${x2} ${y} L${x2 - 22} ${y + 18}" class="${cls}" pathLength="100" data-a="${k}"/>`;
      const svg = `<g transform="translate(500 560) scale(1.06) translate(-500 -560)">${badge("key", X[0], Y, 108, `data-n="0"`).replace('class="tk-acc"', 'class="tk-keypriv"').replace(/class="tk-acc"/, 'class="tk-keypriv"')}
        ${badge("key", X[1], Y, 108, `data-n="1"`)}${badge("qr", X[2], Y, 108, `data-n="2"`)}
        <text x="${X[0]}" y="${Y + 160}" text-anchor="middle" class="tk-cap">chave privada</text><text x="${X[1]}" y="${Y + 160}" text-anchor="middle" class="tk-cap">chave pública</text><text x="${X[2]}" y="${Y + 160}" text-anchor="middle" class="tk-cap">endereço</text>
        <text x="${X[0]}" y="${Y + 200}" text-anchor="middle" class="tk-cap sm">segredo: só você</text><text x="${X[2]}" y="${Y + 200}" text-anchor="middle" class="tk-cap sm">pode mostrar a todos</text>
        ${arrow(X[0] + 120, X[1] - 124, Y - 20, "tk-oneway", 0)}${arrow(X[1] + 120, X[2] - 124, Y - 20, "tk-oneway", 1)}
        <g class="tk-back" opacity="0">${arrow(X[1] - 124, X[0] + 120, Y + 60, "tk-backw", 2).replace(`M${X[0] + 120 - 22}`, `M${X[0] + 120 + 22}`).replace(`L${X[0] + 120 - 22}`, `L${X[0] + 120 + 22}`)}<path d="M${(X[0] + X[1]) / 2 - 26} ${Y + 34} l52 52 M${(X[0] + X[1]) / 2 + 26} ${Y + 34} l-52 52" class="tk-xs"/></g>
        <g class="tk-shield" opacity="0" transform="translate(${X[0]} ${Y - 150})">${DEV.lock()}</g></g>`;
      return {
        svg, geo: { x: 500, y: 580, rx: 400, ry: 220, mx: 500, my: 560, top: 360 },
        handles: new Set(["riscar", "desconectar", "criptografar", "destacar", "mostrar", "certo", "validar"]),
        set(g, st) {
          const nodes = qa(g, ".tk-node").sort((a, b) => a.dataset.n - b.dataset.n);
          nodeFx(nodes, st, st.t0, 380, new Map(), first(st, ["certo", "validar"]), alvoMap(st, ["destacar"], 0));
          qa(g, ".tk-oneway").forEach((a) => { const k = +a.dataset.a; a.setAttribute("stroke-dashoffset", f(100 - 100 * out3(seg(st.t, st.t0 + 500 + k * 380, st.t0 + 1000 + k * 380)))); });
          const no = first(st, ["riscar", "desconectar"]); const bk = q(g, ".tk-back"); op(bk, no ? seg(st.t, no.t, no.t + 300) : 0); const bw = q(g, ".tk-backw"); if (bw) bw.setAttribute("stroke-dashoffset", f(no ? 100 - 100 * seg(st.t, no.t, no.t + 600) : 100));
          const enc = first(st, ["criptografar"]), sh = q(g, ".tk-shield"); op(sh, enc ? seg(st.t, enc.t, enc.t + 300) : 0); if (sh) sh.setAttribute("transform", `translate(190 ${520 - 168}) scale(${(enc ? pop(seg(st.t, enc.t, enc.t + 500)) : 0.001).toFixed(3)})`);
        },
      };
    },
  };
  // nomes alternativos que a IA pode usar
  const ALIAS = { corrente: "blockchain", cadeia: "blockchain", blocos: "blockchain", "cadeia-de-blocos": "blockchain", p2p: "rede", descentralizada: "rede", descentralizado: "rede", nos: "rede", "rede-p2p": "rede",
    centralizada: "rede-central", centralizado: "rede-central", "rede-centralizada": "rede-central", pacotes: "internet", web: "internet", conexao: "internet", minerar: "mineracao", "mineração": "mineracao", asic: "mineracao", mineradora: "mineracao",
    "transação": "transacao", mempool: "transacao", transferencia: "transacao", "transferência": "transacao", "chave-privada": "chaves", "chave-publica": "chaves", endereco: "chaves", "endereço": "chaves", assinatura: "chaves" };
  window.RS_DIAG_EXTRA = EXTRA;
  window.RS_DIAG_ALIAS = ALIAS;
})();
