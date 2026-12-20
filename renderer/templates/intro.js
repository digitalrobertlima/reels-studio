/*
 * INTRO ÉPICA DO GURU INVESTIDOR (vinheta fixa, já formatada).
 * Partículas douradas convergem → raios de luz → medalhão do Guru com onda de choque → "GURU" revelado do centro →
 * "INVESTIDOR" letra a letra → brilho que atravessa o ouro → frase do canal + selo com a data da edição → clarão de saída.
 * Tudo é função do tempo (determinístico para o render quadro a quadro). A trilha de cinema marca os mesmos instantes.
 * Vídeo longo: entra depois do gancho (cold open → marca). Short: versão de 1,8 s (opcional, desligada por padrão).
 */
(function () {
  "use strict";
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => clamp((t - a) / Math.max(1, b - a));
  const out3 = (p) => 1 - Math.pow(1 - p, 3);
  const out5 = (p) => 1 - Math.pow(1 - p, 5);
  const back = (p) => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // instantes da vinheta longa (ms); a curta usa os mesmos, comprimidos
  const T = { pop: 650, choque: 760, guru: 1050, inv: 1350, brilho: 1850, frase: 2150, data: 2450, saida: 3750, fim: 4200 };
  let root = null, els = null, dur = 4200, k = 1;

  // medalhão: rosto do Guru (o mesmo do apresentador), recortado na altura da cabeça
  function medalhao() {
    const g = (window.RS_AVATAR && window.RS_AVATAR.guruSVG ? window.RS_AVATAR.guruSVG() : "").replace(/data-a="lid-(l|r)"/g, 'data-a="lid-$1" transform="translate(0 -42)"'); // olhos abertos
    return `<svg class="in-med" viewBox="0 0 400 400">
      <defs><linearGradient id="in-ouro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF1A8"/><stop offset=".45" stop-color="#F2C40F"/><stop offset="1" stop-color="#C46A0A"/></linearGradient>
        <radialGradient id="in-fundo" cx=".5" cy=".42" r=".6"><stop offset="0" stop-color="#3A2A06"/><stop offset="1" stop-color="#120C02"/></radialGradient>
        <clipPath id="in-clip"><circle cx="200" cy="200" r="168"/></clipPath></defs>
      <circle cx="200" cy="200" r="190" fill="url(#in-ouro)"/>
      <circle cx="200" cy="200" r="172" fill="url(#in-fundo)" stroke="#7A4A00" stroke-width="4"/>
      <g clip-path="url(#in-clip)"><g class="illu-prop" transform="translate(200 226) scale(1.08) translate(-220 -215)">${g}</g></g>
      <circle cx="200" cy="200" r="181" fill="none" stroke="#FFF6C8" stroke-width="2" stroke-dasharray="2 14" opacity=".7"/>
    </svg>`;
  }

  function mount(stage, job) {
    stage.querySelector(".rs-intro")?.remove();
    const wide = job.format === "16:9";
    const frase = job.intro_frase || "Dinheiro explicado com dados reais";
    // vídeo atemporal (série, aula, calendário): sem "Edição de <data>"; "selo" troca a data por um texto fixo (ex.: "Tecnologia do Zero · Aula 1")
    const dataTxt = job.selo ? String(job.selo) : job.atemporal ? "" : job.__agora && job.__agora.data ? `Edição de ${job.__agora.data}` : "";
    // partículas com posições fixas (semente fixa = mesmo resultado em qualquer máquina)
    let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const parts = Array.from({ length: 54 }, () => { const a = rnd() * Math.PI * 2, r = 0.55 + rnd() * 0.6; return { x: Math.cos(a) * r, y: Math.sin(a) * r, z: 0.4 + rnd() * 0.9, d: rnd() * 260 }; });
    const letras = "INVESTIDOR".split("").map((c, i) => `<span data-i="${i}">${c}</span>`).join("");
    stage.insertAdjacentHTML("beforeend", `<div class="rs-intro${wide ? " wide" : ""}" style="opacity:0">
      <div class="in-bg"></div><div class="in-rays"></div>
      <div class="in-parts">${parts.map((p) => `<i style="--x:${p.x.toFixed(3)};--y:${p.y.toFixed(3)};--z:${p.z.toFixed(2)}" data-d="${p.d.toFixed(0)}"></i>`).join("")}</div>
      <div class="in-wave"></div><div class="in-wave w2"></div>
      <div class="in-stack">
        <div class="in-medw">${medalhao()}</div>
        <div class="in-guru"><span>GURU</span><b class="in-shine"></b></div>
        <div class="in-inv">${letras}</div>
        <div class="in-frase">${esc(frase)}</div>
        ${dataTxt ? `<div class="in-data">${esc(dataTxt)}</div>` : ""}
      </div>
      <div class="in-flash"></div>
    </div>`);
    root = stage.querySelector(".rs-intro");
    const q = (x) => root.querySelector(x);
    els = { bg: q(".in-bg"), rays: q(".in-rays"), parts: [...root.querySelectorAll(".in-parts i")], waves: [...root.querySelectorAll(".in-wave")], stack: q(".in-stack"), med: q(".in-medw"),
      guru: q(".in-guru span"), shine: q(".in-shine"), inv: [...root.querySelectorAll(".in-inv span")], frase: q(".in-frase"), data: q(".in-data"), flash: q(".in-flash") };
  }

  /** t = ms desde o início da cena de intro; d = duração da cena. Fora da intro: visible=false. */
  function update(t, d, visible) {
    if (!root) return;
    if (!visible) { root.style.opacity = "0"; root.style.display = "none"; return; }
    root.style.display = "block"; dur = d; k = Math.min(1, d / T.fim); // vinheta curta: tudo comprimido
    const u = t / k; // tempo "da vinheta longa"
    const E = els;
    root.style.opacity = String(clamp(t / 90)); // entra cortando (sem fade longo)
    // fundo e raios
    E.bg.style.opacity = "1";
    E.rays.style.opacity = (0.85 * seg(u, 150, 900) * (1 - seg(u, T.saida, T.fim))).toFixed(3);
    E.rays.style.transform = `translate(-50%,-50%) rotate(${(u * 0.012).toFixed(3)}deg) scale(${(0.8 + 0.4 * out3(seg(u, 0, 1400))).toFixed(3)})`;
    // partículas convergindo para o centro e depois flutuando para fora
    E.parts.forEach((p, i) => {
      const dd = +p.dataset.d, c = out5(seg(u, dd, T.pop)), fora = out3(seg(u, T.pop, T.saida + 300));
      const r = (1 - c) * 1 + 0.18 + fora * 0.55 * (0.6 + (i % 5) * 0.12);
      p.style.transform = `translate(calc(var(--x) * ${(r * 820).toFixed(1)}px), calc(var(--y) * ${(r * 820).toFixed(1)}px)) scale(${(1 + 1.2 * (1 - c)).toFixed(3)})`;
      p.style.opacity = (seg(u, dd - 100, dd + 120) * (c < 1 ? 1 : 0.55) * (1 - seg(u, T.saida - 200, T.fim))).toFixed(3);
    });
    // medalhão com mola e onda de choque
    const pm = seg(u, T.pop - 260, T.pop + 260);
    E.med.style.transform = `scale(${Math.max(0.001, back(pm)).toFixed(4)}) rotate(${((1 - out3(pm)) * -24).toFixed(2)}deg)`;
    E.med.style.opacity = clamp(pm * 4).toFixed(3);
    E.waves.forEach((w, i) => { const p = seg(u, T.choque + i * 140, T.choque + 900 + i * 140); w.style.transform = `translate(-50%,-50%) scale(${(0.2 + 3.2 * out3(p)).toFixed(3)})`; w.style.opacity = (p > 0 ? (1 - p) * 0.9 : 0).toFixed(3); });
    // GURU revelado do centro para as bordas, com leve aproximação
    const pg = out5(seg(u, T.guru, T.guru + 420));
    E.guru.style.clipPath = `inset(0 ${(50 * (1 - pg)).toFixed(2)}% 0 ${(50 * (1 - pg)).toFixed(2)}%)`;
    E.guru.style.transform = `scale(${(1.25 - 0.25 * pg).toFixed(4)})`; E.guru.style.letterSpacing = `${(0.18 - 0.12 * pg).toFixed(3)}em`;
    // brilho atravessando o ouro
    const ps = seg(u, T.brilho, T.brilho + 650); E.shine.style.transform = `translateX(${(-130 + 260 * ps).toFixed(1)}%) skewX(-20deg)`; E.shine.style.opacity = ps > 0 && ps < 1 ? "1" : "0";
    // INVESTIDOR letra a letra
    E.inv.forEach((l, i) => { const p = out3(seg(u, T.inv + i * 45, T.inv + i * 45 + 300)); l.style.opacity = p.toFixed(3); l.style.transform = `translateY(${((1 - p) * 40).toFixed(1)}px)`; });
    const pf = out3(seg(u, T.frase, T.frase + 400)); E.frase.style.opacity = pf.toFixed(3); E.frase.style.transform = `translateY(${((1 - pf) * 24).toFixed(1)}px)`;
    if (E.data) { const pd = back(seg(u, T.data, T.data + 420)); E.data.style.opacity = clamp(pd).toFixed(3); E.data.style.transform = `scale(${Math.max(0.001, pd).toFixed(3)})`; }
    // respiração lenta do conjunto e saída: avança para a câmera e some num clarão dourado
    const px = seg(u, T.saida, T.fim);
    E.stack.style.transform = `translate(-50%,-50%) scale(${(1 + 0.025 * seg(u, T.pop, T.saida) + 0.5 * px * px).toFixed(4)})`;
    E.stack.style.filter = px > 0 ? `blur(${(px * 10).toFixed(1)}px)` : "none";
    E.stack.style.opacity = (1 - out3(px)).toFixed(3);
    const fl = Math.max(seg(u, T.pop - 40, T.pop) * (1 - seg(u, T.pop, T.pop + 260)) * 0.55, seg(u, T.fim - 380, T.fim - 120) * (1 - seg(u, T.fim - 120, T.fim)));
    E.flash.style.opacity = fl.toFixed(3);
    root.style.opacity = String(clamp(t / 90) * (1 - seg(t, d - 110, d)));
  }

  window.RS_INTRO = { mount, update, T };
})();
