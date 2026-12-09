// Jornal do tempo: busca, na hora de gerar o vídeo, os dados reais das cenas "mapa-tempo", "satelite" e "previsao".
//  · Open-Meteo (gratuito, sem chave): tempo agora e previsão das capitais / da cidade.
//  · NASA GIBS (gratuito, sem chave): imagem real de satélite (GOES-16 infravermelho a cada 10 min, ou cor real do VIIRS).
// Se algo falhar, a cena vira um título (o vídeo nunca quebra por causa disso).
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
let GEO = null;
function geo() {
  if (GEO) return GEO;
  const ctx = { window: {} }; vm.createContext(ctx);
  vm.runInContext(readFileSync(join(HERE, "templates/geo-br.js"), "utf8"), ctx);
  return (GEO = ctx.window.RS_GEO);
}
const SIG_REG = { N: "norte", NE: "nordeste", CO: "centro-oeste", SE: "sudeste", S: "sul" };
const REG_ALIAS = { brasil: "brasil", "o brasil": "brasil", pais: "brasil", "país": "brasil", sul: "sul", sudeste: "sudeste", nordeste: "nordeste", norte: "norte", "centro-oeste": "centro-oeste", centrooeste: "centro-oeste", "centro oeste": "centro-oeste" };
const REG_BBOX = { brasil: [-74.2, -33.9, -34.6, 5.4], sul: [-57.8, -33.9, -48.0, -22.4], sudeste: [-53.2, -25.4, -39.6, -14.2], nordeste: [-48.8, -18.4, -34.6, -1.0], norte: [-74.2, -13.7, -46.0, 5.4], "centro-oeste": [-61.7, -24.1, -45.8, -7.3] };
// capitais que aparecem com nome no mapa do Brasil inteiro (o resto aparece no mapa da região)
const PRINCIPAIS = ["São Paulo", "Rio de Janeiro", "Belo Horizonte", "Brasília", "Salvador", "Recife", "Fortaleza", "Manaus", "Belém", "Porto Alegre", "Curitiba", "Cuiabá", "Goiânia", "Florianópolis", "São Luís", "Porto Velho", "Campo Grande", "Palmas", "Natal", "Teresina", "Boa Vista", "Rio Branco", "Macapá"];
const CURTO = { "Rio de Janeiro": "Rio", "Belo Horizonte": "BH", "São Paulo": "SP", "Porto Alegre": "P. Alegre", "Florianópolis": "Florianópolis", "Campo Grande": "C. Grande" };
const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const DIAS_L = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

async function getJSON(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(url, { headers: { "user-agent": "reels-studio" } }); if (r.ok) return await r.json(); if (r.status < 500 && r.status !== 429) throw new Error(`HTTP ${r.status}`); }
    catch (e) { if (i === tries - 1) throw e; }
    await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
  }
  throw new Error("sem resposta");
}
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const agoraSP = () => new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
const dataCurta = (d) => `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;

function estadosDe(sc) {
  const G = geo(), siglas = new Set(G.estados.map((e) => e.s));
  const lst = (Array.isArray(sc.estados) ? sc.estados : typeof sc.estados === "string" ? sc.estados.split(/[,\s]+/) : []).map((x) => String(x).toUpperCase().trim()).filter((x) => siglas.has(x));
  return lst;
}
function regiaoDe(sc) { return REG_ALIAS[norm(sc.regiao)] || "brasil"; }

/* mapa-tempo: capitais da região, com a máxima (ou agora), chance de chuva e rajada */
export async function dadosMapa(sc) {
  const G = geo(), regiao = regiaoDe(sc), estados = estadosDe(sc);
  const dia = ["amanha", "amanhã"].includes(norm(sc.dia)) ? 1 : norm(sc.dia) === "agora" ? -1 : 0;
  const mostrar = ["chuva", "vento"].includes(norm(sc.mostrar)) ? norm(sc.mostrar) : "temperatura";
  let caps = G.capitais.map(([n, uf, lat, lon]) => ({ n, uf, lat, lon, r: G.estados.find((e) => e.s === uf).r }));
  const destaque = new Set((Array.isArray(sc.cidades) ? sc.cidades : []).map(norm));
  if (estados.length) caps = caps.filter((c) => estados.includes(c.uf) || destaque.has(norm(c.n)));
  else if (regiao !== "brasil") caps = caps.filter((c) => SIG_REG[c.r] === regiao || destaque.has(norm(c.n)));
  // previsão de TODAS as capitais (para pintar os estados), numa chamada só
  const todas = G.capitais;
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${todas.map((c) => c[2]).join(",")}&longitude=${todas.map((c) => c[3]).join(",")}&current=temperature_2m,weather_code,wind_speed_10m,wind_gusts_10m,precipitation&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max,precipitation_sum,wind_gusts_10m_max&timezone=America%2FSao_Paulo&forecast_days=3`;
  const R = await getJSON(u);
  const arr = Array.isArray(R) ? R : [R];
  const cidades = todas.map(([n, uf, lat, lon], i) => {
    const o = arr[i] || {}, d = o.daily || {}, c = o.current || {}, k = Math.max(0, dia);
    const max = d.temperature_2m_max?.[k], min = d.temperature_2m_min?.[k];
    const cod = dia < 0 ? c.weather_code : d.weather_code?.[k], prob = d.precipitation_probability_max?.[k], rajada = dia < 0 ? c.wind_gusts_10m : d.wind_gusts_10m_max?.[k];
    const v = mostrar === "chuva" ? prob : mostrar === "vento" ? rajada : dia < 0 ? c.temperature_2m : max;
    return { n, uf, lat, lon, v: v == null ? null : Math.round(v * 10) / 10, max, min, cod, prob, rajada, mm: d.precipitation_sum?.[k], agora: c.temperature_2m };
  }).filter((c) => c.v != null);
  const mostrarN = new Set(caps.map((c) => c.n));
  const nomeados = regiao === "brasil" && !estados.length ? PRINCIPAIS.filter((n) => mostrarN.has(n)) : [...mostrarN];
  const vis = cidades.filter((c) => nomeados.includes(c.n) || destaque.has(norm(c.n))).map((c) => ({ ...c, curto: regiao === "brasil" ? CURTO[c.n] || c.n : c.n, destaque: destaque.has(norm(c.n)), pop: 30 - PRINCIPAIS.indexOf(c.n) }));
  // cidades fora do mapa ainda pintam o estado: manda todas, com as visíveis primeiro
  const pinta = cidades.filter((c) => !vis.some((v) => v.n === c.n)).map((c) => ({ ...c, lat: null }));
  const hoje = agoraSP(), alvo = new Date(hoje.getTime() + Math.max(0, dia) * 864e5);
  const legenda = `${mostrar === "temperatura" ? (dia < 0 ? "Temperatura agora" : "Máxima") : mostrar === "chuva" ? "Chance de chuva" : "Rajadas de vento"} · ${dia < 0 ? `hoje, ${hoje.getHours()}h` : dia === 1 ? `amanhã, ${DIAS[alvo.getDay()]} ${dataCurta(alvo)}` : `hoje, ${DIAS[alvo.getDay()]} ${dataCurta(alvo)}`}`;
  const alerta = sc.alerta && typeof sc.alerta === "object" ? { estados: estadosDe({ estados: sc.alerta.estados }), texto: String(sc.alerta.texto || "").slice(0, 40) } : null;
  return { regiao, estados: estados.length ? estados : null, mostrar, quando: dia < 0 ? "agora" : dia ? "amanha" : "hoje", cidades: [...vis, ...pinta], alerta: alerta && alerta.estados.length ? alerta : null,
    legenda, fonte: `Previsão: Open-Meteo · ${dataCurta(hoje)} ${String(hoje.getHours()).padStart(2, "0")}h` };
}

/* satélite: imagem real (GOES-16 infravermelho com nuvens de tempestade coloridas, ou cor real do VIIRS) */
async function imagemSat(bbox, modo) {
  const W = 1000, H = Math.round(1000 * (bbox[3] - bbox[1]) / ((bbox[2] - bbox[0]) * Math.cos(((bbox[1] + bbox[3]) / 2) * Math.PI / 180)));
  const pedidos = [];
  const base = (layer, time) => `https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&STYLES=&FORMAT=image/jpeg&CRS=EPSG:4326&BBOX=${bbox[1]},${bbox[0]},${bbox[3]},${bbox[2]}&WIDTH=${W}&HEIGHT=${Math.min(1400, Math.max(300, H))}&LAYERS=${layer}&TIME=${time}`;
  const agora = Date.now();
  if (modo !== "cor") for (const atraso of [40, 60, 90, 130]) { const t = new Date(agora - atraso * 60000); t.setUTCMinutes(Math.floor(t.getUTCMinutes() / 10) * 10, 0, 0); pedidos.push({ u: base("GOES-East_ABI_Band13_Clean_Infrared", t.toISOString().replace(".000", "")), quando: t, tipo: "infravermelho (GOES-16)" }); }
  const utcH = new Date().getUTCHours();
  for (const d of utcH >= 20 ? [0, 1] : [1, 2]) { const t = new Date(agora - d * 864e5); pedidos.push({ u: base("VIIRS_NOAA20_CorrectedReflectance_TrueColor", t.toISOString().slice(0, 10)), quando: t, tipo: "cor real (VIIRS)", diario: true }); }
  if (modo === "cor") pedidos.sort((a, b) => (b.diario ? 1 : 0) - (a.diario ? 1 : 0));
  for (const p of pedidos) {
    try {
      const r = await fetch(p.u); if (!r.ok || !/image/.test(r.headers.get("content-type") || "")) continue;
      const b = Buffer.from(await r.arrayBuffer());
      if (b.length < 30000) continue; // imagem vazia (ainda não chegou)
      const q = new Date(p.quando.toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
      return { src: `data:image/jpeg;base64,${b.toString("base64")}`, bbox, tipo: p.tipo,
        quando: p.diario ? `${dataCurta(q)}` : `${dataCurta(q)} ${String(q.getHours()).padStart(2, "0")}h${String(q.getMinutes()).padStart(2, "0")}` };
    } catch {}
  }
  throw new Error("satélite sem imagem agora");
}
async function dadosSatelite(sc) {
  const regiao = regiaoDe(sc), estados = estadosDe(sc);
  let bbox = REG_BBOX[regiao];
  if (estados.length) { const G = geo(), b = [180, 90, -180, -90]; for (const e of G.estados) if (estados.includes(e.s)) for (const r of e.g) for (let i = 0; i < r.length; i += 2) { b[0] = Math.min(b[0], r[i]); b[1] = Math.min(b[1], r[i + 1]); b[2] = Math.max(b[2], r[i]); b[3] = Math.max(b[3], r[i + 1]); } bbox = b; }
  // a imagem cobre o quadro inteiro do mapa (proporção ~1,25 : 1), com folga para o zoom
  const cosL = Math.cos(((bbox[1] + bbox[3]) / 2) * Math.PI / 180), A = 1.25;
  let w = (bbox[2] - bbox[0]) * cosL, h = bbox[3] - bbox[1];
  if (w / h < A) w = h * A; else h = w / A;
  const cx = (bbox[0] + bbox[2]) / 2, cy = (bbox[1] + bbox[3]) / 2, hw = (w / cosL / 2) * 1.12, hh = (h / 2) * 1.12;
  const bb = [cx - hw, cy - hh, cx + hw, cy + hh];
  const modo = norm(sc.modo) === "cor" || norm(sc.modo) === "cor real" ? "cor" : "tempestade";
  const imagem = await imagemSat(bb, modo);
  let cidades = [];
  try { const m = await dadosMapa({ ...sc, mostrar: "temperatura", dia: "agora" }); cidades = m.cidades.filter((c) => c.lat != null); } catch {}
  return { regiao, estados: estados.length ? estados : null, bbox, imagem, cidades, mostrar: "temperatura", quando: "agora",
    alerta: sc.alerta && typeof sc.alerta === "object" ? { estados: estadosDe({ estados: sc.alerta.estados }), texto: String(sc.alerta.texto || "").slice(0, 40) } : null,
    legenda: `Imagem real de satélite · ${imagem.tipo} · ${imagem.quando}`, fonte: "NASA GIBS / NOAA · temperaturas agora: Open-Meteo" };
}

/* previsão de uma cidade: 5 dias */
export async function dadosPrevisao(sc) {
  const nome = String(sc.cidade || "São Paulo").trim();
  const G = geo(), cap = G.capitais.find((c) => norm(c[0]) === norm(nome));
  let lat, lon, rot = nome;
  if (cap) { [, , lat, lon] = cap; rot = cap[0]; }
  else {
    const g = (await getJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(nome)}&count=5&language=pt&format=json&countryCode=BR`))?.results?.[0];
    if (!g) throw new Error(`não achei a cidade ${nome}`);
    lat = g.latitude; lon = g.longitude; rot = `${g.name}${g.admin1 ? ` (${g.admin1})` : ""}`;
  }
  const f = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max,precipitation_sum&timezone=America%2FSao_Paulo&forecast_days=7`);
  const d = f.daily, ini = Math.max(0, Math.min(2, +sc.inicio || 0)); // inicio 1 = começa amanhã (vídeo postado à noite / no dia seguinte)
  const dias = d.time.map((t, i) => { const dt = new Date(t + "T12:00:00"); return { nome: i === 0 ? "Hoje" : i === 1 ? "Amanhã" : DIAS_L[dt.getDay()].slice(0, 3), data: dataCurta(dt), max: d.temperature_2m_max[i], min: d.temperature_2m_min[i], cod: d.weather_code[i], prob: d.precipitation_probability_max?.[i], mm: d.precipitation_sum?.[i] }; }).slice(ini, ini + 5);
  const hoje = agoraSP();
  return { cidade: rot, dias, legenda: `${rot} · próximos ${dias.length} dias`, fonte: `Previsão: Open-Meteo · ${dataCurta(hoje)} ${String(hoje.getHours()).padStart(2, "0")}h` };
}

/* principais capitais: quadro com máxima, mínima e chance de chuva */
const PRINC = ["São Paulo", "Rio de Janeiro", "Belo Horizonte", "Brasília", "Salvador", "Recife", "Fortaleza", "Porto Alegre", "Curitiba", "Manaus"];
export async function dadosCapitais(sc) {
  const M = await dadosMapa({ regiao: "brasil", mostrar: "temperatura", dia: sc.dia || "hoje" });
  const quer = (Array.isArray(sc.cidades) && sc.cidades.length ? sc.cidades : PRINC).map(norm);
  const cidades = quer.map((q) => M.cidades.find((c) => norm(c.n) === q)).filter((c) => c && c.max != null).slice(0, 8)
    .map((c) => ({ n: c.n, uf: c.uf, max: c.max, min: c.min, cod: c.cod, prob: c.prob }));
  if (!cidades.length) throw new Error("sem capitais");
  return { cidades, legenda: M.legenda.replace(/^Máxima/, "Principais capitais"), fonte: M.fonte };
}

export async function resolveTempo(job) {
  for (const sc of job.scenes || []) {
    if (!["mapa-tempo", "satelite", "previsao", "capitais"].includes(sc.layout)) continue;
    try {
      sc.dados = sc.layout === "mapa-tempo" ? await dadosMapa(sc) : sc.layout === "satelite" ? await dadosSatelite(sc) : sc.layout === "capitais" ? await dadosCapitais(sc) : await dadosPrevisao(sc);
      sc.__live = true;
      console.log(`[tempo] ${sc.layout}: ok (${sc.dados.legenda})`);
    } catch (e) {
      console.log(`[tempo] ${sc.layout} falhou (${e.message}) → vira título`);
      sc.layout = "hook-title"; sc.title = sc.title || "Previsão do *tempo*"; delete sc.dados;
    }
  }
  return job;
}

// teste rápido: node renderer/weather.mjs
if (process.argv[1] && process.argv[1].endsWith("weather.mjs")) {
  const j = { scenes: [{ layout: "mapa-tempo", regiao: "brasil" }, { layout: "previsao", cidade: "Porto Alegre" }, { layout: "satelite", regiao: "sul", alerta: { estados: ["RS", "SC"], texto: "Temporais" } }] };
  await resolveTempo(j);
  for (const s of j.scenes) console.log(s.layout, s.dados ? JSON.stringify({ ...s.dados, imagem: s.dados.imagem ? { ...s.dados.imagem, src: s.dados.imagem.src.length } : undefined }).slice(0, 600) : "sem dados");
}
