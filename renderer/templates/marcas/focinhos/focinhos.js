/*
 * MARCA "Pet Shop Focinhos Amados" — tudo que só o pet shop usa no vídeo (o Guru nunca passa por aqui).
 * O motion.js chama este módulo SÓ quando o job tem "marca": "focinhos-amados".
 *
 *   RS_FOCINHOS.prepare(helpers)      → recebe as utilidades do motion.js (h, esc, wordsHTML, fit…)
 *   RS_FOCINHOS.mount(stage, job)     → fundo (bolhas, folhas, patinhas) + mascote; devolve true se o mascote entrou
 *   RS_FOCINHOS.update({ t, amp, speaking, gesture, gw, target, lay, lts, dur })  → mascote (boca, piscar, rabo, aceno)
 *   RS_FOCINHOS.frame(t, { idx, lay, lts, dur, total })  → fundo e cartão final, a cada quadro
 *   RS_FOCINHOS.builders.foto / .cartao  → cenas exclusivas do pet
 * Tudo é função pura do tempo (determinístico): o mesmo job renderiza igual.
 *
 * MASCOTE "Focinho": versão viva do cachorro sentado do logo (orelha caída, rabo enrolado para cima),
 * pelagem clara e fofa ("depois do banho"), cabeça grande, olhos grandes, focinho curto (baby schema),
 * bandana verde #039a47 com coraçãozinho #c6302c. Desenho ORIGINAL em SVG.
 */
(function () {
  "use strict";
  // PERSONAGENS do pet shop (decisão do Robert): Focinho (macho, voz Antonio) e Lessie (fêmea, voz Ava).
  // Mesmo desenho-base; muda pelagem, orelhas, topete com lacinho e cílios. "avatar": "focinho" | "lessie".
  const PERSONAGENS = {
    focinho: { nome: "Focinho", pelo: "#FFFBF3", pelo2: "#F4E9D8", orelha: "#E9B676", orelhaRisco: "#C98F4E", mancha: "#F3D2A2", femea: false },
    lessie: { nome: "Lessie", pelo: "#FFF4E6", pelo2: "#F6E0C4", orelha: "#F1C99A", orelhaRisco: "#D9A56C", mancha: null, femea: true },
  };
  let P = PERSONAGENS.focinho;
  const NOME = P.nome;
  const LOGO = "../assets/marcas/focinhos-amados/logo-1024.png";
  const FOTOS = "../assets/marcas/focinhos-amados/fotos/";
  const CONTATO = { whats: "(31) 98233-9672", site: "focinhosamados.com.br", bairro: "Nova Cintra · BH", horario: "Seg a sáb · 13h30 às 20h" };
  const W = 1080, H = 1920;
  let U = null; // utilidades do motion.js
  let stage = null, mascote = null, el = {}, bg = null, bolhas = [], patas = [], job = null;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const f2 = (n) => (+n).toFixed(2);
  function rngFrom(str) {
    let h = 2166136261 >>> 0;
    for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
    return () => { h = (h + 0x6D2B79F5) >>> 0; let x = h; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  }
  const out3 = (p) => 1 - Math.pow(1 - clamp(p), 3);
  const back = (p) => { p = clamp(p); const c1 = 1.55, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
  const seg = (t, a, b) => clamp((t - a) / Math.max(1, b - a));

  /* ---------------- desenhos ---------------- */
  const TINTA = "#221e20";
  const CORACAO = (x, y, s, cls = "") => `<path class="${cls}" transform="translate(${x} ${y}) scale(${s})" d="M0 6 C-2 -4 -16 -6 -16 6 C-16 14 -6 20 0 26 C6 20 16 14 16 6 C16 -6 2 -4 0 6Z"/>`;

  function svgMascote() {
    const PELO = P.pelo, PELO2 = P.pelo2, CARAMELO = P.orelha, CARAMELO2 = P.mancha;
    // Lessie: orelhas fofas (pelo encaracolado), topete preso com lacinho e cílios
    const cachos = (x, dir) => P.femea ? [0, 1, 2, 3].map((i) => `<path d="M${x + dir * (i % 2 ? 6 : -4)} ${150 + i * 26} q${dir * 10} 8 0 16" fill="none" stroke="${P.orelhaRisco}" stroke-width="3.5" stroke-linecap="round" opacity=".75"/>`).join("") : "";
    const cilios = (cx, dir) => P.femea ? `<path d="M${cx + dir * 16} 142 l${dir * 9} -9 M${cx + dir * 20} 150 l${dir * 11} -5 M${cx + dir * 21} 159 l${dir * 11} -1" fill="none" class="pt-traco fino"/>` : "";
    const topo = P.femea
      ? `<path d="M178 80 Q186 40 214 52 Q222 22 246 42 Q268 38 264 70 Q246 60 220 66 Q198 68 178 80 Z" class="pt-pelo pt-traco"/>
         <g data-p="laco" transform="translate(232 44) rotate(-12)">
           <path d="M0 0 C-14 -22 -46 -18 -40 4 C-36 22 -12 16 0 0 Z" fill="#EF6A8A" class="pt-traco fino"/>
           <path d="M0 0 C14 -22 46 -18 40 4 C36 22 12 16 0 0 Z" fill="#EF6A8A" class="pt-traco fino"/>
           <circle cx="-22" cy="-3" r="3.2" fill="#fff" opacity=".9"/><circle cx="24" cy="-5" r="3.2" fill="#fff" opacity=".9"/><circle cx="-30" cy="6" r="2.4" fill="#fff" opacity=".9"/><circle cx="30" cy="5" r="2.4" fill="#fff" opacity=".9"/>
           <ellipse cx="0" cy="1" rx="9" ry="10" fill="#D94A6E" class="pt-traco fino"/></g>`
      : `<path d="M188 76 Q196 52 214 66 Q224 44 240 64 Q254 56 256 74" class="pt-pelo pt-traco" />`;
    const pata = (cx) => `<ellipse cx="${cx}" cy="424" rx="31" ry="14" class="pt-pelo"/><path d="M${cx - 9} 416 v12 M${cx + 9} 416 v12" fill="none" class="pt-traco fino"/>`;
    return `<svg viewBox="0 0 440 460" width="500" height="523" aria-hidden="true">
      <defs>
        <filter id="pt-mao" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="2.6"/></filter>
        <radialGradient id="pt-brilho" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="${PELO}"/></radialGradient>
      </defs>
      <ellipse cx="226" cy="438" rx="150" ry="14" fill="rgba(1,61,20,.16)"/>
      <g filter="url(#pt-mao)">
      <g data-p="corpo">
        <g data-p="rabo"><path d="M318 380 C372 380 398 336 386 300 C378 274 350 268 340 288" class="pt-rabo-c"/><path d="M318 380 C372 380 398 336 386 300 C378 274 350 268 340 288" class="pt-rabo"/></g>
        <path d="M148 270 C124 304 110 362 116 418 Q118 432 140 432 L320 432 Q344 432 346 410 C352 358 322 302 292 270 Z" class="pt-pelo" fill="url(#pt-brilho)"/>
        <ellipse cx="216" cy="372" rx="52" ry="58" fill="${PELO2}" opacity=".55"/>
        <ellipse cx="306" cy="392" rx="54" ry="44" class="pt-pelo"/>
        <path d="M282 360 Q300 352 318 362" fill="none" class="pt-traco fino" opacity=".45"/>
        ${pata(330)}
        <g data-p="perna-e"><rect x="158" y="318" width="48" height="110" rx="24" class="pt-pelo"/>${pata(182)}</g>
      </g>
      <g data-p="perna-d"><rect x="232" y="318" width="48" height="110" rx="24" class="pt-pelo"/>${pata(256)}</g>
      <g data-p="braco" opacity="0"><path d="M256 330 L256 410" class="pt-rabo-c" style="stroke-width:52px"/><path d="M256 330 L256 410" class="pt-rabo" style="stroke-width:40px"/>
        <g data-p="palma"><circle cx="256" cy="428" r="31" class="pt-pelo"/><ellipse cx="256" cy="436" rx="13" ry="10" fill="#F49A9A"/>
        <ellipse cx="238" cy="419" rx="6" ry="7" fill="#F49A9A"/><ellipse cx="256" cy="414" rx="6" ry="7" fill="#F49A9A"/><ellipse cx="274" cy="419" rx="6" ry="7" fill="#F49A9A"/></g></g>
      <g data-p="bandana">
        <path d="M144 262 Q220 296 296 262 L288 290 Q256 302 240 338 Q222 356 204 338 Q188 302 152 290 Z" fill="#039a47" class="pt-traco"/>
        <path d="M160 282 Q220 306 280 282" fill="none" stroke="#01661f" stroke-width="3" opacity=".6"/>
        ${CORACAO(222, 300, 0.9, "pt-cor")}
      </g>
      <g data-p="cabeca">
        <g data-p="orelha-e"><path d="M146 104 C106 112 84 188 98 246 C104 272 142 272 150 246 C158 214 162 158 162 124 Z" fill="${CARAMELO}" class="pt-traco"/><path d="M134 140 C120 176 116 214 122 240" fill="none" stroke="${P.orelhaRisco}" stroke-width="4" stroke-linecap="round" opacity=".6"/>${cachos(116, -1)}</g>
        <g data-p="orelha-d"><path d="M294 104 C334 112 356 188 342 246 C336 272 298 272 290 246 C282 214 278 158 278 124 Z" fill="${CARAMELO}" class="pt-traco"/><path d="M306 140 C320 176 324 214 318 240" fill="none" stroke="${P.orelhaRisco}" stroke-width="4" stroke-linecap="round" opacity=".6"/>${cachos(324, 1)}</g>
        <ellipse cx="220" cy="160" rx="104" ry="94" class="pt-pelo" fill="url(#pt-brilho)"/>
        ${CARAMELO2 ? `<ellipse cx="264" cy="150" rx="38" ry="34" fill="${CARAMELO2}" opacity=".9"/>` : ""}
        ${topo}
        <g data-p="sobr"><path d="M164 122 Q182 112 198 120" fill="none" class="pt-traco fino"/><path d="M242 120 Q258 112 276 122" fill="none" class="pt-traco fino"/></g>
        <g data-p="olho-e"><ellipse cx="182" cy="160" rx="19" ry="23" fill="${TINTA}"/><circle cx="189" cy="151" r="7.5" fill="#fff"/><circle cx="176" cy="169" r="3" fill="#fff" opacity=".85"/>${cilios(182, -1)}</g>
        <g data-p="olho-d"><ellipse cx="258" cy="160" rx="19" ry="23" fill="${TINTA}"/><circle cx="265" cy="151" r="7.5" fill="#fff"/><circle cx="252" cy="169" r="3" fill="#fff" opacity=".85"/>${cilios(258, 1)}</g>
        <ellipse cx="156" cy="200" rx="17" ry="10" fill="#F49A9A" opacity=".45"/><ellipse cx="284" cy="200" rx="17" ry="10" fill="#F49A9A" opacity=".45"/>
        <ellipse cx="220" cy="210" rx="48" ry="36" fill="#FFFFFF"/>
        <g data-p="boca"><path data-p="boca-a" d="" fill="#7A1F2B" class="pt-traco fino"/><path data-p="lingua" d="" fill="#F28C9B"/><path data-p="sorriso" d="M220 214 v6 M220 220 Q209 232 197 223 M220 220 Q231 232 243 223" fill="none" class="pt-traco fino"/></g>
        <g data-p="nariz"><path d="M203 190 Q220 183 237 190 Q239 199 229 206 Q220 212 211 206 Q201 199 203 190 Z" fill="${TINTA}"/><ellipse cx="214" cy="192" rx="5.5" ry="3" fill="#fff" opacity=".8"/></g>
      </g>
      </g>
      <g data-p="cor-voa">${CORACAO(0, 0, 1.6, "pt-cor")}</g>
    </svg>`;
  }

  // ramo de louro do logo (folhas verde-limão com traço preto e espiral)
  function louro(flip) {
    const folha = (x, y, r) => `<path transform="translate(${x} ${y}) rotate(${r})" d="M0 0 C10 -16 34 -18 46 -4 C34 10 12 12 0 0Z" fill="#a8be36" stroke="#221e20" stroke-width="3.5" stroke-linejoin="round"/>`;
    return `<svg viewBox="0 0 220 320" width="220" height="320" style="${flip ? "transform:scaleX(-1)" : ""}"><path d="M40 310 C70 230 110 150 190 40" fill="none" stroke="#221e20" stroke-width="4" stroke-linecap="round"/>
      <path d="M150 92 C172 84 182 64 168 56 C158 52 152 62 160 68" fill="none" stroke="#221e20" stroke-width="3.5" stroke-linecap="round"/>
      ${folha(70, 240, -70)}${folha(70, 240, 20)}${folha(98, 180, -80)}${folha(98, 180, 10)}${folha(130, 124, -88)}${folha(130, 124, 0)}${folha(170, 66, -60)}</svg>`;
  }
  const PATA = `<svg viewBox="0 0 60 60" width="60" height="60"><ellipse cx="30" cy="40" rx="15" ry="12"/><ellipse cx="14" cy="24" rx="6.5" ry="8.5"/><ellipse cx="25" cy="15" rx="6.5" ry="8.5"/><ellipse cx="37" cy="15" rx="6.5" ry="8.5"/><ellipse cx="47" cy="25" rx="6.5" ry="8.5"/></svg>`;

  /* ---------------- montagem ---------------- */
  function unmount(st) {
    (st || stage)?.querySelector(".pt-fundo")?.remove();
    (st || stage)?.querySelector(".pt-mascote")?.remove();
    (st || stage)?.classList.remove("has-avatar", "pt-cartao-on");
    mascote = null; bg = null;
  }

  function mount(st, j) {
    stage = st; job = j;
    unmount(st);
    planoPiscar(j.id || "pet");
    st.dataset.tone = j.tom === "escuro" ? "escuro" : "";
    if (!st.dataset.tone) delete st.dataset.tone;
    // fundo: bolhas de sabão subindo, folhas do louro nos cantos, rastro de patinhas
    const r = rngFrom(`${j.id || "pet"}:fundo`);
    bolhas = Array.from({ length: 11 }, (_, i) => ({ x: 40 + ((i * 97 + r() * 60) % 1000), s: 26 + r() * 70, v: 0.045 + r() * 0.05, o: r() * 2400, osc: r() * 6.28 }));
    patas = Array.from({ length: 6 }, (_, i) => ({ x: 760 + i * 46 + (i % 2) * 26, y: 1720 - i * 150, r: -18 + (i % 2) * 16, at: 600 + i * 420 }));
    const div = document.createElement("div");
    div.className = "pt-fundo";
    div.innerHTML = `<div class="pt-louro e">${louro(false)}</div><div class="pt-louro d">${louro(true)}</div>`
      + patas.map((p) => `<i class="pt-pata" style="left:${p.x}px;top:${p.y}px;transform:rotate(${p.r}deg)">${PATA}</i>`).join("")
      + bolhas.map((b) => `<i class="pt-bolha" style="width:${f2(b.s)}px;height:${f2(b.s)}px"></i>`).join("");
    st.querySelector(".bg").appendChild(div);
    bg = { div, bolhas: [...div.querySelectorAll(".pt-bolha")], patas: [...div.querySelectorAll(".pt-pata")] };
    if (j.avatar === "none") return false;
    const m = document.createElement("div");
    m.className = "pt-mascote";
    P = PERSONAGENS[j.avatar] || PERSONAGENS.focinho;
    m.setAttribute("data-nome", P.nome);
    m.style.setProperty("--pt-pelo", P.pelo);
    P = PERSONAGENS[j.avatar] || PERSONAGENS.focinho;
    m.innerHTML = svgMascote();
    st.appendChild(m);
    mascote = m;
    el = {};
    m.querySelectorAll("[data-p]").forEach((x) => { el[x.dataset.p] = x; });
    st.classList.add("has-avatar");
    return true;
  }

  /* ---------------- mascote: tudo em função de t ---------------- */
  function setT(node, tr) { if (node) node.setAttribute("transform", tr); }
  let piscadas = [];
  function planoPiscar(id) {
    // piscadas em intervalos irregulares (2,6–4,4 s), às vezes duas seguidas
    const r = rngFrom(`${id}:piscar`);
    piscadas = [];
    for (let at = 900; at < 600000; at += 2600 + r() * 1800) { piscadas.push(at); if (r() < 0.2) piscadas.push(at + 330); }
  }
  function piscar(t) {
    for (const at of piscadas) { if (at > t) break; const d = t - at; if (d < 150) return 1 - Math.sin((d / 150) * Math.PI) * 0.92; }
    return 1;
  }

  function update(o) {
    if (!mascote) return;
    const { t = 0, amp = 0, speaking = 0, gesture = "explain", gw = 0, target = null, lay = "", lts = 0, dur = 1 } = o;
    const cartao = lay === "cartao";
    // no cartão final: o mascote vai para o centro, embaixo, e acena o tempo todo
    const kc = cartao ? out3(seg(lts, 0, 650)) : 0;
    mascote.style.transform = `translate(${f2(284 * kc)}px, ${f2(250 * kc)}px)`;
    const aceno = cartao ? clamp(seg(lts, 500, 900)) : gesture === "wave" ? gw : 0;
    const feliz = Math.max(aceno, speaking ? 0.4 : 0);
    // respiração e balanço
    const resp = Math.sin(t * 0.0026);
    setT(el.corpo, `translate(0 ${f2(-resp * 1.5)})`);
    // rabo abanando (mais rápido quando está feliz)
    const rabo = Math.sin(t * (0.016 + 0.01 * feliz)) * (12 + 10 * feliz);
    setT(el.rabo, `rotate(${f2(rabo)} 318 380)`);
    // cabeça: balança enquanto fala, inclina para o item citado
    let inc = 0;
    if (gesture === "point" && target) inc = clamp((target.x - 256) / 500, -1, 1) * 9 * gw;
    const fala = speaking ? 1 : 0;
    const cab = Math.sin(t * 0.0055) * 2.6 * fala + Math.sin(t * 0.0017) * 1.4 + inc + (cartao ? Math.sin(t * 0.004) * 3 : 0);
    const sobe = -amp * 3 - resp * 1.2;
    setT(el.cabeca, `translate(0 ${f2(sobe)}) rotate(${f2(cab)} 220 262)`);
    // orelhas: atraso em relação à cabeça (parecem macias)
    const orl = -cab * 0.7 + Math.sin(t * 0.0042 + 1) * 2.2;
    setT(el["orelha-e"], `rotate(${f2(orl + amp * 3)} 154 112)`);
    setT(el["orelha-d"], `rotate(${f2(orl - amp * 3)} 286 112)`);
    // olhos: piscam; sobrancelhas sobem quando fala forte
    const pk = piscar(t);
    setT(el["olho-e"], `translate(182 160) scale(1 ${f2(pk)}) translate(-182 -160)`);
    setT(el["olho-d"], `translate(258 160) scale(1 ${f2(pk)}) translate(-258 -160)`);
    setT(el.sobr, `translate(0 ${f2(-amp * 6 - aceno * 3)})`);
    if (el.laco) setT(el.laco, `translate(232 44) rotate(${f2(-12 + Math.sin(t * 0.006) * 4 * (fala || aceno ? 1 : 0.3))})`); // lacinho balança
    // boca sincronizada com a amplitude da voz
    const ab = clamp(amp * 1.25) * fala;
    if (ab > 0.06) {
      const y = 222 + ab * 30, w = 17 + ab * 7;
      el["boca-a"].setAttribute("d", `M${f2(220 - w)} 221 Q220 ${f2(y + 10)} ${f2(220 + w)} 221 Q220 ${f2(226 + ab * 4)} ${f2(220 - w)} 221Z`);
      el.lingua.setAttribute("d", `M${f2(220 - w * 0.55)} ${f2(y - 4 + ab * 2)} Q220 ${f2(y + 8)} ${f2(220 + w * 0.55)} ${f2(y - 4 + ab * 2)} Q220 ${f2(y - 10)} ${f2(220 - w * 0.55)} ${f2(y - 4 + ab * 2)}Z`);
      el.sorriso.setAttribute("opacity", "0");
    } else { el["boca-a"].setAttribute("d", ""); el.lingua.setAttribute("d", ""); el.sorriso.setAttribute("opacity", "1"); }
    // focinho "cheirando" quando está quieto
    const cheira = fala ? 0 : Math.max(0, Math.sin(t * 0.021)) * (Math.sin(t * 0.0009) > 0.6 ? 1 : 0);
    setT(el.nariz, `translate(0 ${f2(-cheira * 2.2)})`);
    // aceno com a patinha direita
    // a perna da frente vira um "bracinho" levantado mostrando a almofadinha da pata
    const ang = -aceno * (128 + Math.sin(t * 0.017) * 15);
    el["perna-d"].setAttribute("opacity", aceno > 0.08 ? "0" : "1");
    el.braco.setAttribute("opacity", aceno > 0.08 ? "1" : "0");
    setT(el.braco, `rotate(${f2(ang)} 256 330)`);
    setT(el.palma, `rotate(${f2(-ang * 0.85)} 256 428)`); // a almofadinha fica virada para quem assiste
    // coraçãozinho subindo quando acena
    const cv = el["cor-voa"];
    if (cv) {
      const c = cartao ? (lts % 1800) / 1800 : gesture === "wave" ? clamp(gw) * ((t % 1800) / 1800) : 0;
      const vis = c > 0 && c < 1 ? Math.sin(c * Math.PI) : 0;
      cv.setAttribute("transform", `translate(${f2(330 + Math.sin(c * 9) * 10)} ${f2(90 - c * 90)}) scale(${f2(0.6 + c * 0.5)})`);
      cv.setAttribute("opacity", f2(vis));
    }
  }

  /* ---------------- fundo e cartão: a cada quadro ---------------- */
  function frame(t, o) {
    if (!stage) return;
    stage.classList.toggle("pt-cartao-on", o.lay === "cartao");
    if (job && job.tom === "escuro" && stage.dataset.tone !== "escuro") stage.dataset.tone = "escuro"; // o motion.js limpa o tom a cada quadro
    if (!bg) return;
    bg.bolhas.forEach((n, i) => {
      const b = bolhas[i];
      const y = H + 120 - ((t * b.v + b.o) % (H + 300));
      const x = b.x + Math.sin(t * 0.0011 + b.osc) * 22;
      n.style.transform = `translate(${f2(x)}px, ${f2(y)}px)`;
    });
    bg.patas.forEach((n, i) => { n.style.opacity = f2(0.5 * out3(seg(t, patas[i].at, patas[i].at + 500))); });
  }

  /* ---------------- cenas exclusivas do pet ---------------- */
  const builders = {
    // FOTO REAL de fundo, com Ken Burns lento e véu verde-noite embaixo do texto
    foto(sc, m) {
      const { h, esc, richHTML } = U;
      const r = rngFrom(`${sc.foto}:${sc.text}`);
      const dir = { x: (r() - 0.5) * 60, y: (r() - 0.5) * 50, z0: 1.04, z1: 1.14 + r() * 0.04 };
      const el = h(`<section class="scene l-foto">
        <div class="ft-img"><img src="${FOTOS}${encodeURIComponent(sc.foto)}" alt=""></div>
        <div class="ft-veu"></div>
        ${sc.title ? `<h2 class="ft-titulo">${richHTML(sc.title)}</h2>` : ""}
        ${sc.label ? `<div class="ft-nome">${esc(sc.label)}</div>` : ""}
      </section>`);
      const img = el.querySelector(".ft-img img"), tt = el.querySelector(".ft-titulo"), nm = el.querySelector(".ft-nome");
      const anims = [];
      if (tt) anims.push({ el: tt, kind: "pop", at: 250, dur: 650 });
      if (nm) anims.push({ el: nm, kind: "rise-sm", at: 700, dur: 600 });
      return {
        el, anims,
        update(ts, ctx) {
          const p = clamp(ts / Math.max(1, ctx.dur));
          const z = dir.z0 + (dir.z1 - dir.z0) * p;
          img.style.transform = `scale(${z.toFixed(4)}) translate(${f2(dir.x * p)}px, ${f2(dir.y * p)}px)`;
        },
      };
    },

    // CARTÃO FINAL: logo, oferta, WhatsApp, site, endereço e horário (o mascote vem para o centro e acena)
    cartao(sc, m) {
      const { h, esc } = U;
      const oferta = job && job.oferta ? String(job.oferta) : "";
      const zap = `<svg viewBox="0 0 48 48" width="58" height="58"><path d="M24 5C13.5 5 5 13 5 23c0 3.6 1.1 7 3 9.8L6 43l10.6-2.8c2.3 1 4.8 1.6 7.4 1.6 10.5 0 19-8 19-18S34.5 5 24 5z" fill="#039a47"/><path d="M17 15c-1 0-2.2 1.2-2.2 3.1 0 4.6 6.2 12.2 13.4 13.8 2.4.5 4-1 4.2-2.2l.2-1.4-4.4-2-1.8 1.8c-2.6-1-5.2-3.6-6.2-6.2l1.8-1.8-2-4.4z" fill="#fff"/></svg>`;
      const pin = `<svg viewBox="0 0 24 24" width="38" height="38"><path d="M12 2.5c-4 0-7 3-7 7 0 5.2 7 12 7 12s7-6.8 7-12c0-4-3-7-7-7z" fill="#039a47"/><circle cx="12" cy="9.5" r="2.6" fill="#fff"/></svg>`;
      const rel = `<svg viewBox="0 0 24 24" width="38" height="38"><circle cx="12" cy="12" r="9.5" fill="#039a47"/><path d="M12 7v5.4l3.4 2" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>`;
      const el = h(`<section class="scene l-cartao">
        <img class="ct-logo" src="${LOGO}" alt="Pet Shop Focinhos Amados">
        ${oferta ? `<div class="ct-oferta"><span>${esc(oferta)}</span></div>` : ""}
        <div class="ct-zap">${zap}<div><small>Chama no WhatsApp:</small><b>${esc(CONTATO.whats)}</b></div></div>
        <div class="ct-site">${esc(CONTATO.site)}</div>
        <div class="ct-info"><span>${pin}${esc(CONTATO.bairro)}</span><span>${rel}${esc(CONTATO.horario)}</span></div>
      </section>`);
      const anims = [
        { el: el.querySelector(".ct-logo"), kind: "pop", at: 0, dur: 700 },
        ...(oferta ? [{ el: el.querySelector(".ct-oferta"), kind: "pop", at: 320, dur: 650 }] : []),
        { el: el.querySelector(".ct-zap"), kind: "rise-sm", at: 560, dur: 600 },
        { el: el.querySelector(".ct-site"), kind: "rise-sm", at: 760, dur: 600 },
        { el: el.querySelector(".ct-info"), kind: "rise-sm", at: 940, dur: 600 },
      ];
      const of = el.querySelector(".ct-oferta");
      return {
        el, anims,
        layout() { if (of) U.fit(of.querySelector("span"), 64, 40, 160); },
        update(ts) { if (of) of.querySelector("span").style.setProperty("--pulso", f2(1 + 0.025 * Math.sin(ts * 0.006) * clamp((ts - 1000) / 400))); },
      };
    },
  };

  window.RS_FOCINHOS = { NOME, PERSONAGENS, CONTATO, prepare(helpers) { U = helpers; }, mount, unmount, update, frame, builders };
})();
