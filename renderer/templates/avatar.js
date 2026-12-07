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
    const curls = [[176, 300, 24, 0], [222, 292, 22, 1.2], [266, 302, 24, 2.4], [150, 340, 22, 0.6], [198, 340, 26, 2], [246, 338, 26, 3], [292, 342, 22, 1], [172, 384, 24, 2.2], [222, 384, 26, 0.3], [270, 384, 24, 1.6], [198, 424, 22, 2.8], [246, 424, 22, 0.9]];
    const arm = (side) => {
      const [sx, sy] = side === "r" ? SH_R : SH_L;
      return `<g data-a="${side}-up"><rect x="${sx - 22}" y="${sy - 12}" width="44" height="100" rx="22" class="k-robe ink"/>
        <g data-a="${side}-lo"><rect x="${sx - 19}" y="${sy + 68}" width="38" height="86" rx="19" class="k-robe ink"/><rect x="${sx - 19}" y="${sy + 134}" width="38" height="14" rx="6" class="k-robetrim ink"/>
          <g data-a="${side}-hand"><circle cx="${sx}" cy="${sy + 162}" r="22" class="k-guruskin ink"/><rect data-a="${side}-finger" x="${sx - 6}" y="${sy + 162}" width="12" height="42" rx="6" class="k-guruskin ink" opacity="0"/></g></g></g>`;
    };
    return `<g data-p="av-root">
      <g data-a="body"><path d="M92 452 L104 352 Q118 300 178 292 L262 292 Q322 300 336 352 L348 452Z" class="k-robe ink"/>
        <path d="M150 452 L170 330 L270 330 L290 452Z" class="k-robetrim ink"/></g>
      <g data-a="head">
        <g data-a="beard"><path d="M132 232 Q112 330 150 400 Q186 456 220 462 Q254 456 290 400 Q328 330 308 232 Q262 262 220 262 Q178 262 132 232Z" class="k-beard ink"/>
          ${curls.map(([x, y, r, a]) => `<path d="${spiralD(x, y, r, 2.1, a)}" fill="none" class="s-beardshade" stroke-width="5" stroke-linecap="round"/>`).join("")}</g>
        <ellipse cx="220" cy="210" rx="68" ry="58" class="k-guruskin ink"/>
        <circle cx="180" cy="220" r="15" class="k-pink" opacity=".75"/><circle cx="260" cy="220" r="15" class="k-pink" opacity=".75"/>
        <g data-a="eyes"><ellipse cx="187" cy="211" rx="14" ry="14" class="k-paper ink"/><ellipse cx="253" cy="211" rx="14" ry="14" class="k-paper ink"/>
          <g data-a="pupils"><circle cx="187" cy="212" r="8.5" class="k-browndark"/><circle cx="253" cy="212" r="8.5" class="k-browndark"/><circle cx="187" cy="212" r="4.5" class="k-ink"/><circle cx="253" cy="212" r="4.5" class="k-ink"/><circle cx="190" cy="208" r="2.6" class="k-paper"/><circle cx="256" cy="208" r="2.6" class="k-paper"/></g>
          <rect data-a="lid-l" x="168" y="192" width="38" height="40" class="k-guruskin"/><rect data-a="lid-r" x="234" y="192" width="38" height="40" class="k-guruskin"/></g>
        <g data-a="brow-l"><ellipse cx="190" cy="186" rx="27" ry="12" class="k-beard ink"/><path d="${spiralD(176, 186, 10, 1.6, 0)}" fill="none" class="s-beardshade" stroke-width="4"/></g>
        <g data-a="brow-r"><ellipse cx="250" cy="186" rx="27" ry="12" class="k-beard ink"/><path d="${spiralD(264, 186, 10, 1.6, 3.1)}" fill="none" class="s-beardshade" stroke-width="4"/></g>
        <ellipse cx="220" cy="222" rx="17" ry="14" class="k-gurunose ink"/>
        <g data-a="mouth"><ellipse data-a="mouth-o" cx="220" cy="262" rx="14" ry="3" class="k-ink"/><ellipse data-a="tongue" cx="220" cy="266" rx="7" ry="3" class="k-pinkdark" opacity="0"/><path data-a="smile" d="M210 258 Q220 264 230 258" fill="none" class="s-ink" stroke-width="4" stroke-linecap="round"/></g>
        <g data-a="stache"><path d="M220 236 C198 230 166 232 156 252 C150 266 166 276 178 266 C188 258 200 252 220 252Z" class="k-beard ink"/><path d="M220 236 C242 230 274 232 284 252 C290 266 274 276 262 266 C252 258 240 252 220 252Z" class="k-beard ink"/>
          <path d="${spiralD(166, 260, 11, 1.5, 3.5)}" fill="none" class="s-beardshade" stroke-width="4"/><path d="${spiralD(274, 260, 11, 1.5, 0.2)}" fill="none" class="s-beardshade" stroke-width="4"/></g>
        <g data-a="turban"><path d="M118 184 C96 102 148 34 220 30 C292 34 344 102 322 184 C298 164 262 156 220 156 C178 156 142 164 118 184Z" class="k-turban ink"/>
          <path d="M134 128 C176 90 248 82 306 118" fill="none" class="s-turbandark" stroke-width="14" stroke-linecap="round"/>
          <path d="M128 162 C170 122 262 114 316 152" fill="none" class="s-turbanlight" stroke-width="10" stroke-linecap="round"/>
          <path d="M160 74 C200 54 252 56 286 82" fill="none" class="s-turbanlight" stroke-width="9" stroke-linecap="round"/>
          <path d="M210 38 C190 88 196 128 232 156" fill="none" class="s-turbandark" stroke-width="8" stroke-linecap="round"/></g>
      </g>
      ${arm("l")}${arm("r")}
    </g>`;
  }
  // ângulo do braço (graus, 0 = pendurado para baixo) que aponta do ombro para o alvo
  const aimDeg = (sx, sy, tx, ty) => Math.atan2(ty - sy, tx - sx) * 180 / Math.PI - 90;
  const rot = (e, a, cx, cy) => e && e.setAttribute("transform", `rotate(${f(a)} ${f(cx)} ${f(cy)})`);

  window.RS_AVATAR = {
    mount(stage, k) {
      kind = k === "nina" ? "nina" : k === "guru" ? "guru" : "nino";
      if (kind === "guru") { SH_R = [312, 318]; SH_L = [128, 318]; } else { SH_R = [306, 300]; SH_L = [134, 300]; }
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
        el["mouth-o"].setAttribute("cy", f(258 + 4 * open));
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
