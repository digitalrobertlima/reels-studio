/*
 * Reels Studio — CORTES: transforma um vídeo longo (16:9, com capítulos) em N Shorts (9:16), sem IA.
 * Cada Short = um capítulo (ou metade de um capítulo grande): gancho → cenas do capítulo (≤ ~60 s) → chamada para o vídeo completo.
 * Funciona no app (window.RS_CORTES) e no GitHub (globalThis.RS_CORTES, via import).
 */
(function () {
  "use strict";
  const G = typeof window !== "undefined" ? window : globalThis;
  const nw = (t) => String(t || "").split(/\s+/).filter(Boolean).length;
  const frases = (t) => String(t || "").split(/(?<=[.!?…])\s+/).map((x) => x.trim()).filter(Boolean);
  const FIM = /inscrev|próximo vídeo|proximo video|até a próxima|ate a proxima|deixa (o )?like|link (aqui )?(na|da) descri/i;
  const RESUMO = /resumo|o que levar|conclus|recapitul/i;
  const FOCO = { grafico: 3, processo: 3, "big-stat": 2, "comparison-cards": 2, ranking: 2, timeline: 2, quiz: 2, "svg-diagram": 1, ilustracao: 1 };
  const destacar = (t) => { const w = String(t).trim().split(/\s+/); if (w.length < 2) return `*${t}*`; w[w.length - 1] = `*${w[w.length - 1]}*`; return w.join(" "); };

  function blocos(job) {
    const out = []; let cur = { nome: "Introdução", cenas: [], intro: true };
    for (const s of job.scenes || []) {
      if (s.capitulo) { if (cur.cenas.length) out.push(cur); cur = { nome: String(s.capitulo), cenas: [] }; }
      cur.cenas.push(s);
    }
    if (cur.cenas.length) out.push(cur);
    return out.map((b) => ({ ...b, cenas: b.cenas.filter((s) => !FIM.test(s.text || "")) })).filter((b) => b.cenas.length);
  }
  const palavrasDe = (b) => b.cenas.reduce((n, s) => n + nw(s.text), 0);
  const nota = (b) => b.cenas.reduce((n, s) => n + (FOCO[s.layout] || 0), 0) + Math.min(3, palavrasDe(b) / 40);

  /** Escolhe n trechos: capítulos (sem introdução e resumo, se der), partindo os maiores ao meio quando faltar. */
  function escolher(job, n) {
    const todos = blocos(job);
    let cands = todos.filter((b) => !b.intro && !RESUMO.test(b.nome));
    const partir = () => {
      const maior = cands.filter((b) => b.cenas.length >= 4 && palavrasDe(b) >= 110).sort((a, b) => palavrasDe(b) - palavrasDe(a))[0];
      if (!maior) return false;
      const i = cands.indexOf(maior), meio = Math.ceil(maior.cenas.length / 2);
      cands.splice(i, 1, { nome: maior.nome, cenas: maior.cenas.slice(0, meio), parte: 1 }, { nome: maior.nome, cenas: maior.cenas.slice(meio), parte: 2 });
      return true;
    };
    while (cands.length < n && partir());
    if (cands.length < n) { const r = todos.find((b) => RESUMO.test(b.nome) && palavrasDe(b) >= 60); if (r) cands.push(r); }
    if (cands.length < n) { const intro = todos.find((b) => b.intro); if (intro) cands.unshift(intro); }
    if (cands.length > n) { const top = new Set([...cands].sort((a, b) => nota(b) - nota(a)).slice(0, n)); cands = cands.filter((b) => top.has(b)); }
    return cands.slice(0, n);
  }

  function hashtags(job) {
    const desc = String(job.youtube?.descricao || "");
    const tags = (desc.match(/#[\p{L}\p{N}_]+/gu) || []).filter((t) => !/^#shorts$/i.test(t));
    return [...new Set(tags)];
  }

  function montar(job, b, k, n) {
    const MAX = 128; // palavras de conteúdo (+ gancho e chamada ≈ 150 = ~60 s)
    const cenas = []; let total = 0;
    for (const s0 of b.cenas) {
      const s = JSON.parse(JSON.stringify(s0)); delete s.capitulo;
      const w = nw(s.text);
      if (cenas.length >= 2 && total + w > MAX) { if (FOCO[s.layout] >= 3 && total + w <= MAX + 25) { cenas.push(s); total += w; } break; }
      cenas.push(s); total += w;
    }
    // gancho: a 1ª frase do trecho quando ela é "leve" (sem número/etapas); senão uma frase de abertura com o tema do capítulo
    let gancho = null;
    const c0 = cenas[0];
    if (c0 && ["hook-title", "ilustracao", "citacao", "comparison-cards"].includes(c0.layout) && frases(c0.text).length >= 2) {
      const fs = frases(c0.text); gancho = fs.shift(); c0.text = fs.join(" ");
    } else if (c0 && c0.layout === "hook-title") { gancho = null; }
    const nomeTitulo = b.parte ? `${b.nome} (parte ${b.parte})` : b.nome;
    const tituloLongo = String(job.youtube?.titulo || job.title || "").replace(/#\S+/g, "").replace(/\s*\(.*?\)\s*/g, " ").trim().replace(/[.!]+$/, "");
    const pergunta = /^(por que|porque|como|o que|quanto|qual|quais|quando|onde|quem|será|vale)\b/i.test(tituloLongo) || /\?$/.test(tituloLongo);
    const abre = tituloLongo ? `${tituloLongo.replace(/\?$/, "")}${pergunta ? "?" : "."} Parte ${k}: ${b.nome.charAt(0).toLowerCase() + b.nome.slice(1)}.` : `${b.nome}.`;
    const hook = { layout: "hook-title", text: gancho || abre, title: destacar(b.nome), badge: `Parte ${k} de ${n}` };
    const scenes = c0 && c0.layout === "hook-title" && !gancho ? [{ ...c0, badge: c0.badge || `Parte ${k} de ${n}` }, ...cenas.slice(1)] : [hook, ...cenas];
    scenes.push({ layout: "hook-title", text: "Isso é só um pedaço. O vídeo completo está no link aqui embaixo.", title: "Vídeo *completo* no canal", badge: "Guru Investidor" });
    const tags = hashtags(job), t3 = [...tags.slice(0, 2), "#Shorts"];
    const base = nomeTitulo.length > 60 ? nomeTitulo.slice(0, 57) + "…" : nomeTitulo;
    const longo = String(job.youtube?.titulo || job.title || "").replace(/#\S+/g, "").trim();
    return {
      id: `${job.id}_c${k}`,
      title: `${nomeTitulo} · corte ${k}/${n}`,
      format: "9:16", theme: job.theme, voice: job.voice, ...(job.voice_style ? { voice_style: job.voice_style } : {}),
      rate: "+6%", sfx: job.sfx || "epic", avatar: "auto", quality: job.quality === "fast" ? "fast" : job.quality || "normal",
      music: job.music || "auto", handle: job.handle || "", seed: ((job.seed || 0) * 7 + k * 131) % 9999, ...(job.avancado ? { avancado: true } : {}),
      relacionado: job.id,
      checar: job.checar || [],
      youtube: {
        titulo: `${base} ${t3.join(" ")}`.slice(0, 100),
        descricao: `${gancho || nomeTitulo}\n\nVídeo completo: ${longo} — toque em "vídeo relacionado" aqui em cima.\n\nSiga o canal para mais.\nConteúdo educativo. Não é recomendação de investimento.\n\n${[...t3, ...tags.slice(2)].slice(0, 5).join(" ")}`,
      },
      scenes,
    };
  }

  /** Vídeo longo → n Shorts. Lança erro se o vídeo não tiver conteúdo suficiente. */
  function derivar(job0, n = 5) {
    const job = { ...job0, id: job0 && /^job_[\w-]{1,48}$/.test(job0.id || "") ? job0.id : `job_${Date.now()}` };
    if (!job || !Array.isArray(job.scenes) || job.scenes.length < 6) throw new Error("vídeo longo curto demais para recortar");
    return escolher(job, n).map((b, i, arr) => montar(job, b, i + 1, arr.length));
  }
  G.RS_CORTES = { derivar, blocos };
})();
