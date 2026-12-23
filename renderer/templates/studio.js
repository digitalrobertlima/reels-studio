/*
 * Reels Studio — ESTÚDIO 16:9 (vídeos longos 1920×1080).
 *
 * Cenário de estúdio (parede, piso, holofote que segue o apresentador), um TELÃO onde as cenas do roteiro
 * aparecem e a "marcação de palco" do Guru: onde ele fica, quando anda, para que lado olha.
 * Tudo é função pura do tempo (determinístico no render quadro a quadro).
 *
 *   RS_STUDIO.mount(stage, cenario)            monta cenário + telão (move #scenes para dentro do telão)
 *   RS_STUDIO.plan(list, total)                list = [{ vs, ve, as, layout, chapter, chapterTitle, chapterStart }]
 *   RS_STUDIO.at(t) → { x, yaw, walk, phase, side, screenX, chapter }
 *   RS_STUDIO.update(t, st)                    posiciona telão, holofote, sombra, cartão de capítulo
 */
(function () {
  "use strict";
  const W = 1920, H = 1080;
  const SCREEN = { w: 880, h: 880, top: 70, right: 960, left: 80 }; // telão: 880x880; à direita (x=960) ou à esquerda (x=80)
  const SPOT = { R: { home: 470, beside: 800 }, L: { home: 1450, beside: 1120 } }; // onde o Guru fica conforme o lado do telão
  const SPEED = 520;      // px/s andando (≈1,2 m/s para um personagem de 760 px)
  const STEP = 270;       // px por passo
  const FEET = 950;       // y dos pés no palco
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const sine = (p) => 0.5 - Math.cos(Math.PI * clamp(p)) / 2;
  const out3 = (p) => 1 - Math.pow(1 - clamp(p), 3);
  const f = (n) => (Math.round(n * 10) / 10).toString();

  let stage = null, telao = null, card = null, chapLbl = null, spot = null, shadow = null, cone = null;
  let moves = [], screenMoves = [], chapters = [], sceneList = [], intro = null;

  function setSVG(cenario) {
    const cen = cenario && window.RS_CENARIO && window.RS_CENARIO.has(cenario) ? window.RS_CENARIO.svg(cenario) : ""; // sem "cenario" = palco de sempre
    // parede com painéis e brilho atrás do telão; piso em perspectiva; holofote e sombra que seguem o Guru
    const lines = [];
    for (let x = 0; x <= W; x += 160) lines.push(`<rect x="${x}" y="0" width="2" height="872" fill="var(--studio-line)"/>`);
    const floor = [];
    for (let i = -12; i <= 12; i++) floor.push(`<path d="M${960 + i * 40} 872 L${960 + i * 260} ${H}" stroke="var(--studio-line)" stroke-width="2"/>`);
    for (let k = 0; k < 4; k++) { const y = 872 + Math.pow(k + 1, 1.6) * 22; floor.push(`<path d="M0 ${f(y)} H${W}" stroke="var(--studio-line)" stroke-width="2"/>`); }
    return `<svg class="studio-set" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">
      <defs>
        <linearGradient id="st-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--studio-wall2)"/><stop offset="1" stop-color="var(--studio-wall)"/></linearGradient>
        <linearGradient id="st-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--studio-floor)"/><stop offset="1" stop-color="var(--studio-floor2)"/></linearGradient>
        <radialGradient id="st-halo"><stop offset="0" stop-color="var(--accent)" stop-opacity=".22"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></radialGradient>
        <radialGradient id="st-pool"><stop offset="0" stop-color="#fff6dc" stop-opacity=".30"/><stop offset=".6" stop-color="#fff6dc" stop-opacity=".08"/><stop offset="1" stop-color="#fff6dc" stop-opacity="0"/></radialGradient>
        <linearGradient id="st-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6dc" stop-opacity=".14"/><stop offset="1" stop-color="#fff6dc" stop-opacity="0"/></linearGradient>
        <radialGradient id="st-shadow"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="${W}" height="872" fill="url(#st-wall)"/>
      ${lines.join("")}${cen}
      <g class="st-halo"><ellipse cx="1400" cy="510" rx="760" ry="560" fill="url(#st-halo)"/></g>
      ${cen ? "" : `<rect y="872" width="${W}" height="${H - 872}" fill="url(#st-floor)"/>
      ${floor.join("")}
      <rect y="868" width="${W}" height="5" fill="var(--accent)" opacity=".55"/>`}
      <g class="st-cone"><path d="M-70 0 H70 L300 ${FEET} H-300 Z" fill="url(#st-cone)"/></g>
      <g class="st-pool"><ellipse cx="0" cy="${FEET - 4}" rx="330" ry="64" fill="url(#st-pool)"/></g>
      <g class="st-dust">${Array.from({ length: 28 }, (_, i) => `<circle r="${(1.6 + (i * 37 % 10) / 4).toFixed(1)}" fill="#fff3c4"/>`).join("")}</g>
      <g class="st-shadow"><ellipse cx="0" cy="${FEET - 2}" rx="150" ry="22" fill="url(#st-shadow)"/></g>
    </svg>`;
  }

  window.RS_STUDIO = {
    SCREEN, FEET,
    mount(st, cenario) {
      stage = st;
      stage.querySelector(".studio-set")?.remove();
      stage.querySelector(".bg").insertAdjacentHTML("afterbegin", setSVG(cenario));
      cone = stage.querySelector(".st-cone"); spot = stage.querySelector(".st-pool"); shadow = stage.querySelector(".st-shadow");
      // telão: moldura + as cenas dentro (escala 880/1080)
      telao = stage.querySelector(".telao");
      if (!telao) {
        telao = document.createElement("div"); telao.className = "telao";
        telao.innerHTML = `<div class="telao-bg"></div><div class="telao-glass"></div><div class="telao-sweep"></div>`;
        stage.insertBefore(telao, stage.querySelector("#scenes"));
        telao.insertBefore(stage.querySelector("#scenes"), telao.querySelector(".telao-glass"));
      }
      card = stage.querySelector(".chap-card");
      if (!card) { stage.insertAdjacentHTML("beforeend", `<div class="chap-card"><span class="cc-n"></span><span class="cc-t"></span></div>`); card = stage.querySelector(".chap-card"); }
      chapLbl = stage.querySelector(".chap-label");
      if (!chapLbl) { stage.querySelector(".hud-row").insertAdjacentHTML("beforeend", `<span class="chap-label"></span>`); chapLbl = stage.querySelector(".chap-label"); }
    },
    unmount(st) {
      const s = st || stage; if (!s) return;
      s.querySelector(".studio-set")?.remove(); s.querySelector(".chap-card")?.remove(); s.querySelector(".chap-label")?.remove();
      const tl = s.querySelector(".telao");
      if (tl) { s.insertBefore(s.querySelector("#scenes"), tl); tl.remove(); }
      telao = card = chapLbl = null;
    },
    /** Marcação de palco do vídeo inteiro. */
    plan(list, total) {
      sceneList = list; moves = []; screenMoves = []; chapters = [];
      const EXPLAIN = { processo: 1, ilustracao: 1, "comparison-cards": 1, "svg-diagram": 1, "big-stat": 1, ranking: 1, timeline: 1 };
      let side = "R", x = SPOT.R.home, cur = "home", lastMove = -1e9;
      // entrada: o Guru entra andando pela esquerda
      const x0 = -260;
      intro = { t0: 250, t1: 250 + ((SPOT.R.home - x0) / SPEED) * 1000, x0, x1: SPOT.R.home };
      moves.push({ ...intro });
      lastMove = intro.t1;
      x = SPOT.R.home;
      list.forEach((s, i) => {
        if (s.chapterStart) chapters.push({ t: s.vs, idx: s.chapter, title: s.chapterTitle || "" });
        // troca de capítulo (exceto o primeiro): o telão muda de lado e o Guru atravessa o palco
        if (s.chapterStart && i > 0) {
          const nside = side === "R" ? "L" : "R";
          const t0 = s.vs + 80;
          screenMoves.push({ t0, t1: t0 + 1100, from: side, to: nside });
          side = nside;
          const nx = SPOT[side].home;
          const t1 = t0 + 200 + (Math.abs(nx - x) / SPEED) * 1000;
          moves.push({ t0: t0 + 200, t1, x0: x, x1: nx });
          x = nx; cur = "home"; lastMove = t1;
          return;
        }
        // dentro do capítulo: vai para perto do telão nas explicações; volta ao centro nos momentos leves
        const want = EXPLAIN[s.layout] ? "beside" : "home";
        const dur = s.ve - s.vs;
        if (want !== cur && dur > 3500 && s.vs - lastMove > 2500) {
          const nx = SPOT[side][want], t0 = Math.max(s.vs + 120, lastMove + 300);
          const t1 = t0 + (Math.abs(nx - x) / SPEED) * 1000;
          if (t1 < s.ve - 600) { moves.push({ t0, t1, x0: x, x1: nx }); x = nx; cur = want; lastMove = t1; }
        }
      });
      if (!chapters.length || chapters[0].t > 0) chapters.unshift({ t: 0, idx: 0, title: "" });
      this.total = total;
    },
    sideAt(t) {
      let side = "R", q = 1, from = "R";
      for (const m of screenMoves) { if (t >= m.t0) { from = m.from; side = m.to; q = clamp((t - m.t0) / (m.t1 - m.t0)); } }
      return { side, from, q };
    },
    at(t) {
      // posição: último movimento iniciado; fase da caminhada = distância percorrida / passo
      let x = moves.length ? moves[0].x0 : SPOT.R.home, walk = 0, dir = 0, dist = 0;
      for (const m of moves) {
        const len = Math.abs(m.x1 - m.x0);
        if (t >= m.t1) { x = m.x1; dist += len; continue; }
        if (t >= m.t0) {
          const p = (t - m.t0) / (m.t1 - m.t0), e = sine(p);
          x = m.x0 + (m.x1 - m.x0) * e; dist += len * e;
          dir = Math.sign(m.x1 - m.x0);
          walk = clamp(Math.min(p, 1 - p) * 7); // entra e sai da caminhada suavemente
        }
        break;
      }
      const s = this.sideAt(t);
      const scrSide = s.q < 1 ? (s.q < 0.5 ? s.from : s.side) : s.side;
      const screenCenter = (scrSide === "R" ? SCREEN.right : SCREEN.left) + SCREEN.w / 2;
      // olhar: andando → para onde anda; parado → de frente, levemente virado para o telão
      const toward = Math.sign(screenCenter - x) || 1;
      const turn = walk > 0 ? dir * 78 * clamp(walk * 1.4) : 0;
      const yaw = turn + (1 - clamp(walk * 1.4)) * toward * 14;
      const sx = this.screenX(t);
      let ch = chapters[0];
      for (const c of chapters) if (t >= c.t) ch = c;
      return { x, yaw, walk, phase: (dist / STEP) * Math.PI, toward, side: s.side, screenX: sx, chapter: ch };
    },
    screenX(t) {
      const s = this.sideAt(t);
      const a = s.from === "R" ? SCREEN.right : SCREEN.left, b = s.side === "R" ? SCREEN.right : SCREEN.left;
      return a + (b - a) * sine(s.q);
    },
    /** instantes dos passos (pé tocando o chão), capítulos e deslizes do telão — para os efeitos sonoros */
    meta() {
      const steps = [];
      for (const m of moves) {
        const len = Math.abs(m.x1 - m.x0); if (len < 20) continue;
        let last = 0;
        for (let t = m.t0; t <= m.t1; t += 8) {
          const d = len * sine((t - m.t0) / (m.t1 - m.t0)), k = Math.floor(d / STEP + 0.5);
          if (k > last) { steps.push(Math.round(t)); last = k; }
        }
        steps.push(Math.round(m.t1)); // pé que fecha a parada
      }
      return { steps, chapters: chapters.filter((c) => c.idx > 0).map((c) => ({ t: Math.round(c.t), idx: c.idx, title: c.title })), screenMoves: screenMoves.map((m) => Math.round(m.t0)) };
    },
    update(t, st) {
      if (!telao) return;
      telao.style.transform = `translate(${st.screenX.toFixed(1)}px, ${SCREEN.top}px)`;
      const gx = st.x;
      cone.setAttribute("transform", `translate(${f(gx)} 0)`);
      spot.setAttribute("transform", `translate(${f(gx)} 0)`);
      const lift = st.walk * Math.abs(Math.sin(st.phase)) * 0.12;
      shadow.setAttribute("transform", `translate(${f(gx)} 0) scale(${(1 - lift).toFixed(3)} 1)`);
      // poeira dourada flutuando no facho do holofote (determinística: só depende de t)
      const dust = stage.querySelectorAll(".st-dust circle"), s = t / 1000;
      dust.forEach((c, i) => {
        const r1 = ((i * 9301 + 49297) % 233280) / 233280, r2 = ((i * 4421 + 1663) % 9973) / 9973;
        const yy = 900 - ((r1 * 900 + s * (14 + r2 * 22)) % 900);
        const spread = 40 + (yy / FEET) * 230;
        const xx = gx + (r2 - 0.5) * 2 * spread + Math.sin(s * (0.4 + r1) + i) * 18;
        c.setAttribute("cx", f(xx)); c.setAttribute("cy", f(yy));
        c.setAttribute("opacity", (0.18 + 0.5 * Math.abs(Math.sin(s * (0.7 + r2) + i * 1.7))).toFixed(2));
      });
      // brilho que atravessa o telão no começo de cada capítulo
      const sw = telao.querySelector(".telao-sweep");
      if (sw) { const ch0 = st.chapter, lt = ch0 ? t - ch0.t : 1e9, q = clamp((lt - 350) / 900); sw.style.transform = `translateX(${(-120 + q * 260).toFixed(1)}%) skewX(-18deg)`; sw.style.opacity = q > 0 && q < 1 ? "1" : "0"; }
      // halo da parede acompanha o telão
      stage.querySelector(".st-halo").setAttribute("transform", `translate(${f(st.screenX + SCREEN.w / 2 - 1400)} 0)`);
      // capítulo: rótulo no topo + cartão que entra no começo de cada capítulo
      const ch = st.chapter;
      if (chapLbl) { const txt = ch && ch.title ? `${String(ch.idx).padStart(2, "0")} · ${ch.title}` : ""; if (chapLbl.textContent !== txt) chapLbl.textContent = txt; }
      if (card) {
        const lt = ch ? t - ch.t : 1e9, on = ch && ch.title && ch.idx > 0 && lt < 3400;
        if (on) {
          const qin = out3(lt / 520), qout = out3((lt - 2800) / 520);
          card.querySelector(".cc-n").textContent = `Capítulo ${ch.idx}`;
          if (card.querySelector(".cc-t").textContent !== ch.title) card.querySelector(".cc-t").textContent = ch.title;
          card.style.opacity = (qin * (1 - qout)).toFixed(3);
          const cx = st.screenX + SCREEN.w / 2;
          card.style.transform = `translate(${(cx - 400).toFixed(1)}px, ${(SCREEN.top + 30 + (1 - qin) * -40).toFixed(1)}px) scaleX(${(0.9 + 0.1 * qin).toFixed(3)})`;
        } else card.style.opacity = "0";
      }
    },
  };
})();
