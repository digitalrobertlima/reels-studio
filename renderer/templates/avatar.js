/*
 * Reels Studio — apresentador de papel (Nino / Nina). Personagens ORIGINAIS, desenhados em SVG.
 * Base científica (princípio da incorporação): agente que gesticula, olha e APONTA para o item citado
 * melhora atenção e aprendizagem. Tudo é função pura do tempo (determinístico).
 *
 * RS_AVATAR.mount(stage, kind)          kind: "nino" | "nina"
 * RS_AVATAR.update({ t, amp, speaking, gesture, gw, target })
 *   amp: energia da voz 0..1 · gesture: "explain" | "wave" | "point" | "idle" · gw: peso 0..1 · target: {x,y} no palco
 */
(function () {
  "use strict";
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const f = (n) => (+n).toFixed(2);
  const BOX = { x: 6, y: 972, s: 500 / 440 }; // posição do SVG (440x440) no palco 1080x1920
  let SH_R = [306, 300], SH_L = [134, 300]; // ombros (coords do SVG) — o Guru tem ombros próprios
  let root = null, el = {}, kind = "nino";

  function svg(k) {
    const fem = k === "nina";
    const hairBack = fem ? `<path d="M128 200 Q122 92 220 88 Q318 92 312 200 L320 300 Q300 318 282 300 L282 210 L158 210 L158 300 Q140 318 120 300Z" class="k-browndark"/>` : "";
    const hair = fem
      ? `<path d="M146 186 Q150 116 220 112 Q292 116 296 186 Q270 150 232 152 Q214 168 176 166 Q160 172 146 186Z" class="k-browndark"/>`
      : `<path d="M148 182 Q146 112 222 110 Q290 112 294 176 Q276 150 250 146 Q252 160 236 158 Q214 140 186 150 Q160 160 148 182Z" class="k-ink"/>`;
    const arm = (side) => {
      const [sx, sy] = side === "r" ? SH_R : SH_L;
      return `<g data-a="${side}-up"><rect x="${sx - 19}" y="${sy - 10}" width="38" height="98" rx="19" class="k-acc"/>
        <g data-a="${side}-lo"><rect x="${sx - 16}" y="${sy + 70}" width="32" height="84" rx="16" class="k-acc"/>
          <g data-a="${side}-hand"><circle cx="${sx}" cy="${sy + 160}" r="21" class="k-skin"/><rect data-a="${side}-finger" x="${sx - 5}" y="${sy + 160}" width="11" height="40" rx="5.5" class="k-skin" opacity="0"/></g></g></g>`;
    };
    return `<g data-p="av-root">
      <g data-a="body"><path d="M98 450 L108 336 Q122 284 178 276 L262 276 Q318 284 332 336 L342 450Z" class="k-acc"/>
        <path d="M178 276 Q220 316 262 276 Q246 300 220 304 Q194 300 178 276Z" class="k-accdark"/>
        <rect x="204" y="300" width="5" height="44" rx="2.5" class="k-paper"/><rect x="231" y="300" width="5" height="44" rx="2.5" class="k-paper"/>
        <path d="M160 392 L280 392 L268 446 L172 446Z" class="k-accdark" opacity=".55"/></g>
      <rect x="198" y="244" width="44" height="40" rx="10" class="k-skin"/>
      <g data-a="head">${hairBack}
        <ellipse cx="142" cy="204" rx="14" ry="20" class="k-skin"/><ellipse cx="298" cy="204" rx="14" ry="20" class="k-skin"/>
        <circle cx="220" cy="196" r="80" class="k-skin"/>
        <circle cx="170" cy="226" r="13" class="k-pink" opacity=".55"/><circle cx="270" cy="226" r="13" class="k-pink" opacity=".55"/>
        <g data-a="eyes"><ellipse cx="190" cy="196" rx="17" ry="19" class="k-paper"/><ellipse cx="250" cy="196" rx="17" ry="19" class="k-paper"/>
          <g data-a="pupils"><circle cx="190" cy="198" r="9" class="k-ink"/><circle cx="250" cy="198" r="9" class="k-ink"/><circle cx="193" cy="194" r="3" class="k-paper"/><circle cx="253" cy="194" r="3" class="k-paper"/></g>
          <rect data-a="lid-l" x="170" y="176" width="40" height="42" class="k-skin"/><rect data-a="lid-r" x="230" y="176" width="40" height="42" class="k-skin"/></g>
        <rect data-a="brow-l" x="172" y="164" width="36" height="9" rx="4.5" class="k-ink"/><rect data-a="brow-r" x="232" y="164" width="36" height="9" rx="4.5" class="k-ink"/>
        ${hair}
        <g data-a="mouth"><ellipse data-a="mouth-o" cx="220" cy="240" rx="18" ry="3" class="k-ink"/><ellipse data-a="tongue" cx="220" cy="248" rx="9" ry="4" class="k-pinkdark" opacity="0"/>
          <path data-a="smile" d="M200 236 Q220 252 240 236" fill="none" class="s-ink" stroke-width="6" stroke-linecap="round"/></g>
      </g>
      ${arm("l")}${arm("r")}
    </g>`;
  }


  // O GURU (mascote do canal): turbante laranja, rosto sereno de olhos fechados, sobrancelhas e barba de cachos brancos.
  function spiralD(cx, cy, r, turns = 2, rot = 0) { let d = ""; const N = Math.round(turns * 20); for (let i = 0; i <= N; i++) { const q = i / N, a = rot + q * turns * Math.PI * 2; d += (i ? "L" : "M") + f(cx + Math.cos(a) * r * q) + " " + f(cy + Math.sin(a) * r * q); } return d; }
  function guruSVG() {
    // Guru v6 — redesenhado para ser ACOLHEDOR: rosto grande e visível, olhos com brilho, sobrancelhas fofas e arqueadas,
    // sorriso sempre presente, barba de nuvem (sem espirais), turbante redondo e alto com joia e pena dourada.
    const arm = (side) => {
      const [sx, sy] = side === "r" ? SH_R : SH_L, d = side === "r" ? 1 : -1;
      return `<g data-a="${side}-up"><path d="M${sx - 24} ${sy - 10} Q${sx} ${sy - 24} ${sx + 24} ${sy - 10} L${sx + 20} ${sy + 84} L${sx - 20} ${sy + 84} Z" class="k-g2robe ink"/>
        <g data-a="${side}-lo"><path d="M${sx - 20} ${sy + 70} L${sx + 20} ${sy + 70} L${sx + 28} ${sy + 146} Q${sx} ${sy + 156} ${sx - 28} ${sy + 146} Z" class="k-g2robe ink"/><path d="M${sx - 28} ${sy + 140} Q${sx} ${sy + 152} ${sx + 28} ${sy + 140} L${sx + 28} ${sy + 150} Q${sx} ${sy + 162} ${sx - 28} ${sy + 150} Z" class="k-g2trim ink"/>
          <g data-a="${side}-hand"><ellipse cx="${sx}" cy="${sy + 168}" rx="21" ry="19" class="k-g2skin ink"/><path d="M${sx - 10 * d} ${sy + 160} q${8 * d} 6 ${4 * d} 14" fill="none" class="s-g2line" stroke-width="3" stroke-linecap="round"/><rect data-a="${side}-finger" x="${sx - 6}" y="${sy + 166}" width="12" height="40" rx="6" class="k-g2skin ink" opacity="0"/></g></g></g>`;
    };
    const cloud = (pts) => "M" + pts.map((p, i) => (i ? `Q${p[2]} ${p[3]} ${p[0]} ${p[1]}` : `${p[0]} ${p[1]}`)).join(" ") + "Z";
    const beard = cloud([[138, 226], [128, 290, 112, 258], [150, 340, 118, 330], [186, 372, 158, 380], [220, 384, 202, 398], [254, 372, 238, 398], [290, 340, 282, 380], [312, 290, 322, 330], [302, 226, 328, 258], [220, 268, 268, 276], [138, 226, 172, 276]]);
    return `<g data-p="av-root">
      <g data-a="body"><path d="M84 452 Q92 352 150 318 Q184 302 220 302 Q256 302 290 318 Q348 352 356 452Z" class="k-g2robe ink"/>
        <path d="M184 306 L220 372 L256 306" fill="none" class="s-g2trim" stroke-width="16" stroke-linejoin="round"/>
        <circle cx="220" cy="398" r="7" class="k-g2gold ink"/><circle cx="220" cy="428" r="7" class="k-g2gold ink"/></g>
      <g data-a="head">
        <ellipse cx="140" cy="214" rx="14" ry="20" class="k-g2skin ink"/><ellipse cx="300" cy="214" rx="14" ry="20" class="k-g2skin ink"/>
        <ellipse cx="220" cy="214" rx="80" ry="74" class="k-g2skin ink"/>
        <g data-a="beard"><path d="${beard}" class="k-g2beard ink"/><path d="M168 330 q14 10 26 4 M232 350 q14 8 28 -2 M196 366 q12 6 24 2" fill="none" class="s-g2beardsh" stroke-width="4" stroke-linecap="round"/></g>
        <ellipse cx="174" cy="236" rx="16" ry="11" class="k-g2blush"/><ellipse cx="266" cy="236" rx="16" ry="11" class="k-g2blush"/>
        <g data-a="eyes"><ellipse cx="190" cy="204" rx="15" ry="17" class="k-paper ink"/><ellipse cx="250" cy="204" rx="15" ry="17" class="k-paper ink"/>
          <g data-a="pupils"><ellipse cx="190" cy="207" rx="10" ry="11.5" class="k-g2iris"/><ellipse cx="250" cy="207" rx="10" ry="11.5" class="k-g2iris"/><circle cx="194" cy="202" r="4" class="k-paper"/><circle cx="254" cy="202" r="4" class="k-paper"/><circle cx="187" cy="212" r="1.8" class="k-paper"/><circle cx="247" cy="212" r="1.8" class="k-paper"/></g>
          <rect data-a="lid-l" x="170" y="186" width="40" height="38" class="k-g2skin"/><rect data-a="lid-r" x="230" y="186" width="40" height="38" class="k-g2skin"/>
          </g>
        <g data-a="brow-l"><path d="M166 180 Q189 158 212 180 Q189 170 166 186 Z" class="k-g2beard ink"/></g>
        <g data-a="brow-r"><path d="M274 180 Q251 158 228 180 Q251 170 274 186 Z" class="k-g2beard ink"/></g>
        <ellipse cx="220" cy="232" rx="15" ry="12" class="k-g2nose ink"/><ellipse cx="215" cy="228" rx="5" ry="3.5" class="k-paper" opacity=".55"/>
        <g data-a="mouth"><ellipse data-a="mouth-o" cx="220" cy="262" rx="14" ry="3" class="k-g2mouth"/><ellipse data-a="tongue" cx="220" cy="268" rx="7" ry="3" class="k-pinkdark" opacity="0"/><path data-a="smile" d="M200 262 Q220 278 240 262" fill="none" class="s-g2line" stroke-width="5" stroke-linecap="round"/></g>
        <g data-a="stache"><path d="M220 246 C204 238 182 240 172 252 C166 260 170 268 180 266 C192 262 204 256 220 256 Z" class="k-g2beard ink"/><path d="M220 246 C236 238 258 240 268 252 C274 260 270 268 260 266 C248 262 236 256 220 256 Z" class="k-g2beard ink"/></g>
        <g data-a="turban"><path d="M132 176 C116 96 162 30 220 26 C278 30 324 96 308 176 C290 158 258 148 220 148 C182 148 150 158 132 176 Z" class="k-g2turban ink"/>
          <path d="M142 150 C178 120 262 116 300 148" fill="none" class="s-g2turbandk" stroke-width="10" stroke-linecap="round" opacity=".55"/>
          <path d="M150 104 C186 74 254 70 292 100" fill="none" class="s-g2turbanlt" stroke-width="10" stroke-linecap="round"/>
          <path d="M176 60 C204 46 240 46 266 62" fill="none" class="s-g2turbanlt" stroke-width="8" stroke-linecap="round" opacity=".8"/>
          <path d="M226 118 C248 70 278 44 300 22 C290 54 268 88 238 118 Z" class="k-g2gold ink"/><path d="M234 112 C256 76 276 54 296 30" fill="none" class="s-g2line" stroke-width="3"/>
          <circle cx="220" cy="128" r="17" class="k-g2gold ink"/><circle cx="220" cy="128" r="9" class="k-g2ruby"/><circle cx="216" cy="124" r="3" class="k-paper" opacity=".8"/></g>
      </g>
      ${arm("l")}${arm("r")}
    </g>`;
  }

  // ângulo do braço (graus, 0 = pendurado para baixo) que aponta do ombro para o alvo
  const aimDeg = (sx, sy, tx, ty) => Math.atan2(ty - sy, tx - sx) * 180 / Math.PI - 90;
  const rot = (e, a, cx, cy) => e && e.setAttribute("transform", `rotate(${f(a)} ${f(cx)} ${f(cy)})`);

  window.RS_AVATAR = {
    guruSVG() { const a = SH_R, b = SH_L; SH_R = [314, 330]; SH_L = [126, 330]; try { return guruSVG(); } finally { SH_R = a; SH_L = b; } },
    mount(stage, k) {
      kind = k === "nina" ? "nina" : k === "guru" ? "guru" : "nino";
      if (kind === "guru") { SH_R = [314, 330]; SH_L = [126, 330]; } else { SH_R = [306, 300]; SH_L = [134, 300]; }
      stage.querySelector(".avatar")?.remove();
      // 3 cópias REAIS (sombra, borda branca, cor) — sem <use>. Com <use> apontando para um grupo que muda a cada quadro,
      // o Chromium do render às vezes ligava o <use> de OUTRO desenho (o objeto da cena) ao Guru: aparecia um Guru
      // "fantasma" dentro do quadro. Agora não existe id nenhum para confundir.
      const inner = kind === "guru" ? guruSVG() : svg(kind);
      stage.insertAdjacentHTML("beforeend", `<div class="avatar"><svg viewBox="0 0 440 440" width="500" height="500" overflow="visible">
        <g class="illu-prop"><g class="shd" transform="translate(0 10)">${inner}</g><g class="stk">${inner}</g><g class="av-main">${inner}</g></g></svg></div>`);
      root = stage.querySelector(".avatar");
      el = {};
      const groups = {};
      root.querySelectorAll("[data-a]").forEach((n) => (groups[n.dataset.a] = groups[n.dataset.a] || []).push(n));
      for (const [k, list] of Object.entries(groups)) el[k] = { setAttribute: (a, v) => { for (const n of list) n.setAttribute(a, v); } };
      el.root = root.querySelector('.av-main [data-p="av-root"]');
      stage.classList.add("has-avatar");
    },
    unmount(stage) { stage.querySelector(".avatar")?.remove(); stage.classList.remove("has-avatar"); root = null; },
    update(o) {
      if (!root) return;
      const t = o.t, s = t / 1000, amp = clamp(o.amp || 0), sp = clamp(o.speaking || 0);
      // entrada: sobe do rodapé
      const ent = clamp(t / 650), eo = 1 - Math.pow(1 - ent, 3);
      root.style.transform = `translateY(${f((1 - eo) * 340)}px)`;
      // respiração + balanço de fala
      const breath = Math.sin(s * 2.1) * 2.2;
      el.body.setAttribute("transform", `translate(0 ${f(breath * .5)})`);
      // alvo em coordenadas do SVG
      const tgt = o.target ? { x: (o.target.x - BOX.x) / BOX.s, y: (o.target.y - BOX.y) / BOX.s } : { x: 380, y: -200 };
      const look = o.gesture === "point" ? o.gw : 0;
      const tilt = look * clamp((tgt.x - 220) / 600, -1, 1) * 7 + Math.sin(s * 1.3) * 1.5 + amp * Math.sin(s * 9) * 1.6;
      el.head.setAttribute("transform", `translate(0 ${f(-amp * 5 + breath)}) rotate(${f(tilt)} 220 250)`);
      // olhos: olham para o alvo quando aponta; senão para a câmera com microdesvios
      const gx = look * clamp((tgt.x - 220) / 300, -1, 1) * 6 + (1 - look) * Math.sin(s * 0.7) * 2;
      const gy = look * clamp((tgt.y - 196) / 300, -1, 1) * 6 + (1 - look) * Math.cos(s * 0.9) * 1.5;
      el.pupils.setAttribute("transform", `translate(${f(gx)} ${f(gy)})`);
      // piscar a cada ~3,7 s (determinístico)
      const bp = (s + 0.6) % 3.7, blink = bp < 0.13 ? Math.sin(bp / 0.13 * Math.PI) : 0;
      for (const k of ["lid-l", "lid-r"]) el[k].setAttribute("transform", `translate(0 ${f(-42 + 42 * blink)})`);
      // sobrancelhas sobem em ênfase (pico de voz) e ao apontar
      const brow = -Math.max(amp > .75 ? (amp - .75) * 24 : 0, look * 5);
      el["brow-l"].setAttribute("transform", `translate(0 ${f(brow)}) rotate(${f(-4 * look)} 190 168)`);
      el["brow-r"].setAttribute("transform", `translate(0 ${f(brow)}) rotate(${f(4 * look)} 250 168)`);
      // boca: abertura pela energia da voz
      const open = sp * amp;
      el["mouth-o"].setAttribute("ry", f(2 + 17 * open));
      el["mouth-o"].setAttribute("rx", f(18 - 5 * open));
      el["mouth-o"].setAttribute("opacity", open > 0.04 ? "1" : "0");
      el.tongue.setAttribute("opacity", open > 0.45 ? "1" : "0");
      el.smile.setAttribute("opacity", open > 0.04 ? "0" : "1");
      if (kind === "guru") {
        el.stache && el.stache.setAttribute("transform", `translate(0 ${f(-3 * open)}) rotate(${f(Math.sin(s * 7) * 2 * open)} 220 248)`);
        el.beard && el.beard.setAttribute("transform", `translate(0 ${f(5 * open)})`);
        el["mouth-o"].setAttribute("cy", f(264 + 4 * open));
      }
      // braços — mistura de poses
      const g = o.gesture, w = clamp(o.gw || 0);
      // braços em REPOUSO enquanto fala (gesticular sem parar distrai; só o gesto de apontar ajuda — Li, Wang, Mayer & Liu, 2019).
      // Mãos juntas à frente, paradas; só a respiração mexe de leve.
      const rest = Math.sin(s * 2.1) * 0.8;
      let lu = 14 + rest, ll = -26, ru = -14 - rest, rl = 26;
      let finger = 0;
      if (g === "point") {
        // braço na diagonal (para o lado e para cima), nunca reto para o alto
        const a = Math.max(-128, Math.min(-62, aimDeg(SH_R[0], SH_R[1], tgt.x, tgt.y)));
        ru = ru + (a - ru) * w; rl = rl * (1 - w); finger = w;
        lu = lu + (8 - lu) * w; ll = ll + (-20 - ll) * w;
      } else if (g === "wave") {
        ru = ru + (-155 - ru) * w; rl = rl + (Math.sin(s * 9) * 28 - 20 - rl) * w;
      }
      rot(el["l-up"], lu, SH_L[0], SH_L[1]); rot(el["l-lo"], ll, SH_L[0], SH_L[1] + 76);
      rot(el["r-up"], ru, SH_R[0], SH_R[1]); rot(el["r-lo"], rl, SH_R[0], SH_R[1] + 76);
      el["r-finger"].setAttribute("opacity", finger > .5 ? "1" : "0");
    },
  };
})();
