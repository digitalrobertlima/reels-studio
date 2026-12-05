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
  const SH_R = [306, 300], SH_L = [134, 300]; // ombros (coords do SVG)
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

  // ângulo do braço (graus, 0 = pendurado para baixo) que aponta do ombro para o alvo
  const aimDeg = (sx, sy, tx, ty) => Math.atan2(ty - sy, tx - sx) * 180 / Math.PI - 90;
  const rot = (e, a, cx, cy) => e && e.setAttribute("transform", `rotate(${f(a)} ${f(cx)} ${f(cy)})`);

  window.RS_AVATAR = {
    mount(stage, k) {
      kind = k === "nina" ? "nina" : "nino";
      stage.querySelector(".avatar")?.remove();
      const id = "rsav";
      stage.insertAdjacentHTML("beforeend", `<div class="avatar"><svg viewBox="0 0 440 440" width="500" height="500" overflow="visible">
        <g class="illu-prop"><use href="#${id}" class="shd" transform="translate(0 10)"/><use href="#${id}" class="stk"/><g id="${id}">${svg(kind)}</g></g></svg></div>`);
      root = stage.querySelector(".avatar");
      el = {};
      root.querySelectorAll("[data-a]").forEach((n) => (el[n.dataset.a] = n));
      el.root = root.querySelector('[data-p="av-root"]');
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
      // braços — mistura de poses
      const g = o.gesture, w = clamp(o.gw || 0);
      const beat = Math.sin(s * 4.2) * amp * 8;
      // pose de explicar (padrão enquanto fala)
      let lu = 34 + beat * .5, ll = -38 - beat, ru = -34 - beat * .5, rl = 38 + beat;
      if (sp < 0.2) { lu = 6 + Math.sin(s) * 2; ll = -8; ru = -6 - Math.sin(s) * 2; rl = 8; }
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
