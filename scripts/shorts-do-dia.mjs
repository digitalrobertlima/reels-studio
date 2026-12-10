#!/usr/bin/env node
/*
 * 5 SHORTS DO DIA — um botão, cinco vídeos verticais de 30 a 60 s (status do WhatsApp / Instagram / Shorts),
 * sempre com os números REAIS do dia (sem depender de IA):
 *   clima     🌦️ jornal do tempo (mapa real, satélite real, previsão da sua cidade)
 *   mercado   💵 dólar, Bitcoin e bolsa
 *   livro     📖 livro de ordens do Bitcoin gravado ao vivo (60 s)
 *   noticias  📰 as 3 notícias do dia
 *   rende     💰 quanto rende o seu dinheiro hoje (Selic, CDI, poupança, inflação)
 *
 *   node scripts/shorts-do-dia.mjs [diario/req_x.json]     (sem pedido: usa diario/config.json)
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { pesquisar, limpa } from "./pesquisa.mjs";
import { dadosMapa, dadosPrevisao } from "../renderer/weather.mjs";
import { escrever, iasAtivas } from "./roteiro.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const TEMAS = ["clima", "mercado", "livro", "noticias", "rende"];
const n = (v, c = 1) => Number(v).toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
const inteiro = (v) => Math.round(v).toLocaleString("pt-BR");
const pct = (v, c = 1) => `${n(Math.abs(v), c)} por cento`;
const sobeCai = (v) => (v > 0.05 ? "sobe" : v < -0.05 ? "cai" : "fica estável,");
const agora = () => new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
const DIAS_SEM = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const hojeTxt = () => { const d = agora(); return `${d.getDate()}/${String(d.getMonth() + 1).padStart(2, "0")}`; };
const log = (...a) => console.log("[5 do dia]", ...a);
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
// quando o vídeo vai ser visto: "agora" (hoje), "noite" (hoje à noite: o tempo fala de amanhã) ou "amanha" (amanhã cedo: tudo com a data de amanhã)
function quando(cfg) {
  const postar = ["noite", "amanha"].includes(cfg.postar) ? cfg.postar : "agora";
  const hoje = agora(), amanha = new Date(hoje.getTime() + 864e5);
  const ext = (d) => `${DIAS_SEM[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
  const curta = (d) => `${d.getDate()}/${String(d.getMonth() + 1).padStart(2, "0")}`;
  return {
    postar, diaTempo: postar === "agora" ? "hoje" : "amanha", inicioPrev: postar === "agora" ? 0 : 1,
    // como dizer o dia dos dados de mercado/notícias para quem assiste
    abre: postar === "amanha" ? `Ontem, ${ext(hoje)}` : postar === "noite" ? `Nesta ${ext(hoje)}` : "{{hoje}}",
    tempoAbre: postar === "agora" ? "{{hoje}}" : postar === "noite" ? `Amanhã, ${ext(amanha)}` : `Hoje, ${ext(amanha)}`,
    tempoPalavra: postar === "noite" ? "amanhã" : "hoje", dataTempo: curta(postar === "agora" ? hoje : amanha), dataDados: curta(hoje),
  };
}

const APRES = ["social", "jovem", "jornalista"];
function base(cfg, tema, titulo) {
  const id = `job_${Date.now()}_dia_${tema}`;
  // o jornal do tempo é apresentado pelo Guru 3D (ou outro personagem) (dá para trocar em diario/config.json → "apresentador_tempo")
  const avatar = tema === "clima" ? cfg.apresentador_tempo || "auto" : cfg.apresentador || "auto";
  const voice = APRES.includes(avatar) && !/Ava|Francisca|Thalita|Emma/.test(cfg.voz || "") ? "en-US-AvaMultilingualNeural" : cfg.voz || "pt-BR-AntonioNeural";
  return { id, title: titulo, theme: cfg.tema_visual || "guru", format: "9:16", voice, avatar, quality: cfg.qualidade || "normal",
    music: "auto", sfx: "epic", handle: cfg.handle || "", intro: false, created_at: new Date().toISOString(), serie_diaria: tema };
}
const fecho = (frase) => ({ layout: "hook-title", title: "Salve e *compartilhe*", text: frase });
const yt = (titulo, desc, tags) => ({ titulo: `${titulo} #shorts`, descricao: `${desc}\n\nInformação do dia, não é recomendação.\n\n${tags}` });

/* ---------------- 🌦️ TEMPO ---------------- */
async function clima(cfg) {
  // cidades escolhidas (até 2): "Contagem, Belo Horizonte"
  const escolhidas = (Array.isArray(cfg.cidades) ? cfg.cidades : String(cfg.cidade || "São Paulo").split(/[,;]/)).map((x) => String(x).trim()).filter(Boolean).slice(0, 2);
  const Q = quando(cfg);
  const M = await dadosMapa({ regiao: "brasil", mostrar: "temperatura", dia: Q.diaTempo });
  const C = M.cidades.filter((c) => c.max != null);
  const quente = [...C].sort((a, b) => b.max - a.max)[0], ameno = [...C].sort((a, b) => a.max - b.max)[0];
  const tempestade = C.filter((c) => c.cod >= 95 || (c.rajada >= 65 && c.prob >= 60));
  const ufsAlerta = [...new Set(tempestade.map((c) => c.uf))];
  const regAlerta = (() => { const r = {}; for (const c of tempestade) { const k = { RS: "sul", SC: "sul", PR: "sul", SP: "sudeste", RJ: "sudeste", MG: "sudeste", ES: "sudeste", BA: "nordeste", PE: "nordeste", CE: "nordeste", AM: "norte", PA: "norte", GO: "centro-oeste", MT: "centro-oeste", MS: "centro-oeste", DF: "centro-oeste" }[c.uf]; if (k) r[k] = (r[k] || 0) + 1; } return Object.entries(r).sort((a, b) => b[1] - a[1])[0]?.[0] || null; })();
  // principais capitais: as 5 mais faladas na narração (o quadro mostra 8)
  const PR = ["São Paulo", "Rio de Janeiro", "Belo Horizonte", "Brasília", "Salvador", "Recife", "Fortaleza", "Porto Alegre"];
  const cap = PR.map((nm) => C.find((c) => c.n === nm)).filter(Boolean);
  const curto = { "Rio de Janeiro": "no Rio", "Belo Horizonte": "em BH", "São Paulo": "em São Paulo", "Brasília": "em Brasília", "Salvador": "em Salvador", "Porto Alegre": "em Porto Alegre", "Recife": "no Recife", "Fortaleza": "em Fortaleza" };
  const chuva = cap.filter((c) => c.prob >= 70).map((c) => c.n === "Rio de Janeiro" ? "Rio" : c.n === "Belo Horizonte" ? "BH" : c.n);
  const prevs = [];
  for (const cid of escolhidas) { try { prevs.push(await dadosPrevisao({ cidade: cid, inicio: Q.inicioPrev })); } catch (e) { log(`previsão de ${cid}: ${e.message}`); } }
  const j = base(cfg, "clima", `O tempo ${Q.tempoPalavra} no Brasil · ${Q.dataTempo}`);
  j.thumb_text = `O tempo *${Q.tempoPalavra}*`;
  j.scenes = [
    { layout: "hook-title", title: `O tempo *${Q.tempoPalavra}*`, badge: Q.dataTempo, text: `${Q.tempoAbre}: o tempo no Brasil, nas capitais${escolhidas.length ? ` e em ${escolhidas.join(" e ")}` : ""}.` },
    { layout: "mapa-tempo", regiao: "brasil", mostrar: "temperatura", dia: Q.diaTempo, title: `O Brasil *${Q.tempoPalavra}*`, ...(ufsAlerta.length ? { alerta: { estados: ufsAlerta, texto: "Risco de temporais" } } : {}),
      text: `No mapa do Brasil, o calor mais forte é em ${quente.n}, com ${inteiro(quente.max)} graus de máxima, e a máxima mais baixa é em ${ameno.n}, ${inteiro(ameno.max)} graus.${ufsAlerta.length ? " O que pisca em vermelho tem risco de temporais." : ""}` },
    { layout: "capitais", dia: Q.diaTempo, title: "Nas *capitais*",
      text: `Nas principais capitais: ${cap.slice(0, 5).map((c) => `${curto[c.n]}, ${inteiro(c.max)}`).join("; ")} graus.${chuva.length ? ` Leva guarda-chuva em ${chuva.slice(0, 3).join(", ")}.` : " Pouca chance de chuva forte nas capitais."}` },
    ...(tempestade.length && Q.postar === "agora" ? [{ layout: "satelite", regiao: regAlerta || "brasil", modo: "tempestade", title: "As *tempestades* agora", text: "Na imagem real de satélite, as manchas coloridas são as nuvens de tempestade de agora." }] : []),
    ...prevs.map((P) => {
      const h0 = P.dias[0], h1 = P.dias[1], nm = P.cidade.replace(/\s*\(.*\)$/, "");
      return { layout: "previsao", cidade: nm, inicio: Q.inicioPrev, title: `${nm}: *5 dias*`, text: `Em ${nm}, ${Q.tempoPalavra} a máxima é de ${inteiro(h0.max)} graus e a mínima de ${inteiro(h0.min)}, com ${Math.round(h0.prob ?? 0)} por cento de chance de chuva. ${Q.tempoPalavra === "amanhã" ? "Depois de amanhã" : "Amanhã"}, máxima de ${inteiro(h1.max)}.` };
    }),
    fecho(`Manda para quem vai sair de casa ${Q.tempoPalavra}. ${Q.tempoPalavra === "hoje" ? "Amanhã" : "Depois"} tem mais.`),
  ];
  j.youtube = yt(`O tempo ${Q.tempoPalavra} (${Q.dataTempo}): Brasil, capitais${escolhidas.length ? ` e ${escolhidas[0]}` : ""}`, `Previsão do tempo para ${Q.tempoPalavra}, ${Q.dataTempo}: o mapa do Brasil, as principais capitais${tempestade.length ? ", a imagem real de satélite" : ""}${escolhidas.length ? ` e a previsão de ${escolhidas.join(" e ")}` : ""}. Dados: Open-Meteo e NASA/NOAA.`, "#previsaodotempo #clima #tempo #brasil #shorts");
  return j;
}

/* ---------------- 💵 MERCADO ---------------- */
async function mercado(cfg) {
  const r = await pesquisar("Dólar, Bitcoin e bolsas do mundo hoje", 1);
  const dol = r.cambio?.dolar, btc = r.mercado, ix = r.bolsas?.indices || [];
  const ibov = ix.find((x) => /Ibovespa/i.test(x.nome)), sp = ix.find((x) => /S&P/.test(x.nome));
  if (!dol && !btc && !ibov) throw new Error("sem dados de mercado agora");
  const j = base(cfg, "mercado", `Dólar, Bitcoin e bolsa hoje · ${hojeTxt()}`);
  j.thumb_text = "Dólar, Bitcoin e *bolsa*";
  const Q = quando(cfg), per = cfg.periodo_graficos || "30d", perTxt = { "24h": "24 horas", "7d": "7 dias", "30d": "30 dias", ano: "no ano", "1a": "1 ano", "5a": "5 anos", max: "toda a história" }[per] || "30 dias";
  const tit = (nm) => `${nm} ${per === "ano" ? "*no ano*" : `em *${perTxt}*`}`;
  j.scenes = [{ layout: "hook-title", title: "O dinheiro *hoje*", badge: Q.dataDados, text: `${Q.abre}: dólar, Bitcoin e bolsa, em menos de um minuto.` }];
  if (dol) j.scenes.push({ layout: "grafico", serie: "dolar", periodo: per, title: tit("Dólar"), text: `O dólar está em ${n(dol.valor, 2)} reais e ${sobeCai(dol.var_dia)} ${Math.abs(dol.var_dia) > 0.05 ? pct(dol.var_dia) : ""} hoje.${dol.var_30d != null && per === "30d" ? ` Em 30 dias, ${dol.var_30d >= 0 ? "subiu" : "caiu"} ${pct(dol.var_30d)}.` : ""}`.replace(/\s+/g, " ") });
  if (btc && btc.preco_usd) j.scenes.push({ layout: "grafico", serie: "bitcoin", periodo: per, title: tit("Bitcoin"), text: `O Bitcoin vale ${inteiro(btc.preco_usd)} dólares${btc.preco_brl ? `, ou ${inteiro(btc.preco_brl)} reais` : ""}, e ${btc.var24h >= 0 ? "sobe" : "cai"} ${pct(btc.var24h)} em 24 horas.` });
  if (ibov) j.scenes.push({ layout: "big-stat", value: n(Math.abs(ibov.var_dia), 2).replace(".", ""), prefix: ibov.var_dia >= 0 ? "+" : "−", decimals: 2, suffix: "%", label: `Ibovespa ${ibov.var_dia >= 0 ? "*sobe*" : "*cai*"} hoje`,
    text: `A bolsa brasileira, o Ibovespa, ${ibov.var_dia >= 0 ? "sobe" : "cai"} ${pct(ibov.var_dia, 2)}, aos ${inteiro(ibov.pontos)} pontos.${sp ? ` Nos Estados Unidos, o S&P 500 ${sp.var_dia >= 0 ? "sobe" : "cai"} ${pct(sp.var_dia, 2)}.` : ""}` });
  j.scenes.push(fecho("Isso é informação, não recomendação. Segue a gente para o resumo do dinheiro todo dia."));
  j.youtube = yt(`Dólar, Bitcoin e bolsa hoje (${hojeTxt()})`, `Resumo do mercado de ${hojeTxt()}: dólar, Bitcoin e Ibovespa com os números do dia e os gráficos de 30 dias.`, "#dolar #bitcoin #ibovespa #mercado #shorts");
  return j;
}

/* ---------------- 📖 LIVRO DO BITCOIN AO VIVO ---------------- */
async function livro(cfg) {
  globalThis.window = globalThis;
  await import(join(ROOT, "renderer/templates/live.js"));
  await import(join(ROOT, "pwa/livefeed.js"));
  const s = new window.RS_FEED.Sessao(cfg.fonte_livro || "binance-usdt", "medio");
  await s.iniciar();
  const ini = Date.now() - s.t0;
  log("gravando 60 s do livro…");
  await new Promise((r) => setTimeout(r, 62600));
  s.parar();
  const R = window.RS_FEED.recortar(s.D, ini, ini + 60000);
  const b = base(cfg, "livro", "");
  return { ...window.RS_FEED.jobLivro(R, b, { curto: true }), id: b.id, created_at: b.created_at, serie_diaria: "livro" };
}

/* ---------------- 📰 3 NOTÍCIAS DO DIA ---------------- */
async function noticias(cfg) {
  const xml = await (await fetch("https://news.google.com/rss?hl=pt-BR&gl=BR&ceid=BR:pt-419", { headers: { "user-agent": "Mozilla/5.0 reels-studio" } })).text();
  const itens = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => {
    const t = limpa((/<title>([\s\S]*?)<\/title>/.exec(m[1]) || [])[1] || ""), f = limpa((/<source[^>]*>([\s\S]*?)<\/source>/.exec(m[1]) || [])[1] || "");
    return { titulo: t.replace(new RegExp(`\\s+-\\s+${f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`), "").replace(/\s+[—–-]\s+[^—–-]{3,40}$/, "").trim(), fonte: f };
  }).filter((x) => x.titulo.length > 25 && x.titulo.length < 140)
    // status é para compartilhar: evita tragédia e violência (fica para o jornal de verdade)
    .filter((x) => !/assassin|morre|morte|mort[oa]s?\b|homic|estupr|tirote|baleado|esfaque|chacina|suic|cad[aá]ver|corpo de|ped[oó]fil|sequestr|feminic|massacre|atentado/i.test(x.titulo));
  // 3 assuntos diferentes (nada de duas manchetes sobre a mesma coisa)
  const pal = (t) => new Set(t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length > 4));
  const top = [];
  for (const it of itens) { const a = pal(it.titulo); if (top.every((o) => { const b = pal(o.titulo); let k = 0; for (const w of a) if (b.has(w)) k++; return k < 2; })) top.push(it); if (top.length === 3) break; }
  if (top.length < 3) throw new Error("poucas manchetes agora");
  const Q = quando(cfg), temIA = iasAtivas().length > 0, jobs = [];
  for (const [i, x] of top.entries()) {
    const j = base(cfg, `noticia${i + 1}`, "");
    try {
      if (temIA) {
        const r = await escrever({ tema: x.titulo, dias: 1, formato: "9:16", instrucoes: [
          `Explique ESTA notícia (manchete: "${x.titulo}", fonte: ${x.fonte || "imprensa"}) para o brasileiro médio, inclusive quem lê pouco: frases curtas, palavras do dia a dia, nada de sigla ou termo técnico sem explicar com um exemplo da vida real.`,
          "Estrutura: 1) o que aconteceu, em uma frase simples; 2) explique como se fosse para um vizinho (quem, o quê, por quê); 3) o que isso muda na vida de quem assiste (bolso, saúde, trabalho, cidade); 4) o que acontece agora. 30 a 55 segundos, 5 a 7 cenas.",
          `Diga a fonte (${x.fonte || "a imprensa"}). Seja neutro: sem opinião política, sem adjetivos de torcida. Use só o que está no briefing; se faltar informação, diga que ainda não se sabe.`,
          Q.postar === "agora" ? "" : `O vídeo vai ao ar ${Q.postar === "noite" ? "hoje à noite" : "amanhã cedo"}: fale "${Q.abre}" em vez de "hoje".`,
        ].filter(Boolean).join(" ") });
        Object.assign(j, { ...r.job, id: j.id, voice: j.voice, avatar: j.avatar, quality: j.quality, theme: j.theme, handle: j.handle, created_at: j.created_at, serie_diaria: j.serie_diaria, intro: false });
        j.title = r.job.title || x.titulo;
      } else {
        // sem IA: o que as matérias dizem (frases com números), em cenas curtas
        const p = await pesquisar(x.titulo, 1);
        // sem IA: só 1 fato curto e completo da matéria (o resto, a pessoa lê na fonte)
        const fatos = (p.fatos || []).map((f) => f.texto).filter((t) => t.split(/\s+/).length <= 30 && !/\.\.\.|…/.test(t)).slice(0, 1);
        j.title = x.titulo;
        j.scenes = [
          { layout: "hook-title", title: "Notícia do *dia*", badge: `${i + 1} de 3`, text: `${Q.abre}, a notícia ${["número um", "número dois", "número três"][i]}.` },
          { layout: "citacao", title: x.titulo.replace(/^(\S+(?:\s+\S+){0,1})/, "*$1*"), label: x.fonte || "manchete do dia", text: `${x.titulo.replace(/[.!]?$/, ".")}${x.fonte ? ` Fonte: ${x.fonte}.` : ""}` },
          ...fatos.map((t, k) => ({ layout: "hook-title", title: k ? "E *mais*" : "O que se *sabe*", text: t.replace(/[.!]?$/, ".") })),
          fecho("Manda para quem ainda não viu. Segue para as notícias do dia, todo dia."),
        ];
      }
      j.thumb_text = j.thumb_text || "Notícia do *dia*";
      j.youtube = j.youtube && j.youtube.titulo ? j.youtube : yt(x.titulo.slice(0, 80), `${x.titulo} (${x.fonte || "imprensa"}), explicado em menos de um minuto.`, "#noticias #brasil #hoje #explicado #shorts");
      jobs.push(j);
    } catch (e) { log(`notícia ${i + 1}: ${e.message}`); }
    await new Promise((r) => setTimeout(r, 5)); // ids diferentes
  }
  if (!jobs.length) throw new Error("não deu para montar as notícias");
  return jobs;
}

/* ---------------- 💰 QUANTO RENDE ---------------- */
async function rende(cfg) {
  const r = await pesquisar("Selic, CDI, poupança e inflação hoje", 7);
  const selic = r.economia?.selic?.valor, ipca = r.economia?.ipca_12m?.valor;
  if (!selic) throw new Error("sem a Selic agora");
  const valores = [1000, 5000, 10000, 2000, 500, 3000, 20000], V = valores[agora().getDay()];
  const cdi = selic - 0.1, mesCDI = Math.pow(1 + cdi / 100, 1 / 12) - 1;
  const poup = selic > 8.5 ? 0.005 : (0.7 * selic / 100) / 12; // regra da poupança (sem a TR)
  const bruto = V * mesCDI, liquido = bruto * (1 - 0.225), rp = V * poup;
  const j = base(cfg, "rende", `Quanto rende R$ ${inteiro(V)} hoje · ${hojeTxt()}`);
  j.thumb_text = `Quanto rende *R$ ${inteiro(V)}*?`;
  j.scenes = [
    { layout: "hook-title", title: `Quanto rende *R$ ${inteiro(V)}*?`, badge: hojeTxt(), text: `Quanto rendem ${inteiro(V)} reais em um mês, com os juros de ${quando(cfg).postar === "agora" ? "{{hoje}}" : `${agora().getDate()} de ${MESES[agora().getMonth()]}`}?` },
    { layout: "big-stat", value: n(selic, 2), decimals: 2, suffix: "%", label: "Selic: os *juros* do Brasil ao ano", text: `A Selic, a taxa básica de juros, está em ${pct(selic, 2)} ao ano. É ela que puxa o rendimento de quase tudo.` },
    { layout: "ranking", title: `R$ ${inteiro(V)} em *1 mês*`, prefix: "R$ ", decimals: 2, items: [{ label: "CDB 100% do CDI (líquido)", value: +liquido.toFixed(2) }, { label: "Poupança", value: +rp.toFixed(2) }],
      text: `Num CDB que paga cem por cento do CDI, rende uns ${n(liquido, 2)} reais no mês, já descontado o imposto. Na poupança, uns ${n(rp, 2)} reais.` },
    ...(ipca ? [{ layout: "big-stat", value: n(ipca, 2), decimals: 2, suffix: "%", label: "inflação de *12 meses*", text: `E a inflação de 12 meses está em ${pct(ipca, 2)}. Se o seu dinheiro rende menos que isso, ele perde poder de compra.` }] : []),
    fecho("Conta aproximada, não é recomendação. Manda para quem ainda deixa o dinheiro parado."),
  ];
  j.youtube = yt(`Quanto rende R$ ${inteiro(V)} hoje? Poupança x CDB (${hojeTxt()})`, `Com a Selic de ${n(selic, 2)}% (${hojeTxt()}): quanto rendem R$ ${inteiro(V)} em um mês na poupança e num CDB de 100% do CDI, e a inflação de 12 meses.`, "#poupanca #selic #investimentos #dinheiro #shorts");
  return j;
}

const GERA = { clima, mercado, livro, noticias, rende };

export async function shortsDoDia(cfg) {
  const temas = (Array.isArray(cfg.temas) && cfg.temas.length ? cfg.temas : TEMAS).filter((t) => GERA[t]).slice(0, 5);
  mkdirSync(join(ROOT, "jobs"), { recursive: true });
  const feitos = [], falhas = [];
  // o livro grava 60 s: roda junto com os outros
  await Promise.all(temas.map(async (t) => {
    try {
      const r = await GERA[t](cfg);
      for (const j of Array.isArray(r) ? r : [r]) {
        writeFileSync(join(ROOT, "jobs", `${j.id}.json`), JSON.stringify(j));
        feitos.push({ tema: t, job_id: j.id, titulo: j.title });
        log(`✅ ${t}: ${j.title}`);
        j.scenes.forEach((s) => log(`   [${s.layout}] ${s.text}`));
      }
    } catch (e) { falhas.push({ tema: t, erro: e.message }); log(`⚠️ ${t}: ${e.message}`); }
  }));
  return { feitos, falhas };
}

if (process.argv[1] && process.argv[1].endsWith("shorts-do-dia.mjs")) {
  const arq = process.argv[2];
  const cfgPath = join(ROOT, "diario/config.json");
  const cfg0 = existsSync(cfgPath) ? JSON.parse(readFileSync(cfgPath, "utf8")) : {};
  const req = arq && existsSync(arq) ? JSON.parse(readFileSync(arq, "utf8")) : {};
  if (!arq && process.env.AGENDADO && !cfg0.auto) { log("modo automático desligado (diario/config.json → auto: false)"); process.exit(0); }
  const cfg = { ...cfg0, ...req };
  const r = await shortsDoDia(cfg);
  if (req.id) writeFileSync(join(ROOT, "diario", `res_${req.id}.json`), JSON.stringify({ id: req.id, ok: r.feitos.length > 0, ...r, gerado_em: new Date().toISOString() }));
  if (!r.feitos.length) process.exit(1);
}
