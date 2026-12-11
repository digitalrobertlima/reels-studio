// IA no celular: Gemma 4 (E2B ou E4B) rodando no navegador com LiteRT-LM (WebGPU).
// - O modelo é baixado UMA vez para o armazenamento privado do navegador (OPFS), com retomada.
// - A biblioteca vem do CDN na primeira vez e o service worker guarda para funcionar offline.
// - Depois disso, nada sai do aparelho.

export const LIB_URL = "https://cdn.jsdelivr.net/npm/@litert-lm/core/+esm";
export const MODELOS = {
  e2b: { id: "e2b", nome: "Gemma 4 E2B", resumo: "rápido e leve", bytes: 2.4e9, repo: "litert-community/gemma-4-E2B-it-litert-lm", files: ["gemma-4-E2B-it-gpu.litertlm", "gemma-4-E2B-it-web.litertlm"], arquivo: "reels-gemma-4-e2b.litertlm", minMem: 6 },
  e4b: { id: "e4b", nome: "Gemma 4 E4B", resumo: "mais esperto, mais lento", bytes: 3.4e9, repo: "litert-community/gemma-4-E4B-it-litert-lm", files: ["gemma-4-E4B-it-gpu.litertlm", "gemma-4-E4B-it-web.litertlm"], arquivo: "reels-gemma-4-e4b.litertlm", minMem: 8 },
};
const ESCOLHA_KEY = "rs-ia-escolha";
const metaKey = (id) => `rs-ia-modelo-${id}`;
export const ISOLATE_KEY = "rs-isolar";

export const escolhido = () => { try { const v = localStorage.getItem(ESCOLHA_KEY); return MODELOS[v] ? v : "e2b"; } catch { return "e2b"; } };
export function escolher(id) { if (!MODELOS[id]) return; if (id !== escolhido()) { unload(); } try { localStorage.setItem(ESCOLHA_KEY, id); } catch { /* sem localStorage */ } }

const urlFor = (m, f) => `https://huggingface.co/${m.repo}/resolve/main/${f}`;
const readMeta = (id) => { try { return JSON.parse(localStorage.getItem(metaKey(id)) || "null") || {}; } catch { return {}; } };
const writeMeta = (id, m) => { try { localStorage.setItem(metaKey(id), JSON.stringify(m)); } catch { /* sem localStorage */ } };

export function fmtBytes(n) {
  if (!n && n !== 0) return "?";
  if (n >= 1e9) return `${(n / 1e9).toFixed(2).replace(".", ",")} GB`;
  return `${Math.round(n / 1e6)} MB`;
}

/** O que este aparelho suporta. */
export async function checkSupport(id = escolhido()) {
  const M = MODELOS[id];
  const r = { webgpu: false, opfs: false, worker: typeof Worker !== "undefined", memory: navigator.deviceMemory || null, free: null, reasons: [], warnings: [] };
  try { if (navigator.gpu) r.webgpu = Boolean(await navigator.gpu.requestAdapter()); } catch { r.webgpu = false; }
  r.opfs = Boolean(navigator.storage?.getDirectory);
  try { const est = await navigator.storage?.estimate?.(); if (est?.quota) r.free = est.quota - (est.usage || 0); } catch { /* desconhecido */ }
  if (!r.webgpu) r.reasons.push("Este navegador não liberou a placa de vídeo (WebGPU). No Android, use o Chrome atualizado (Android 12 ou mais novo).");
  if (!r.opfs || !r.worker) r.reasons.push("Este navegador não permite guardar arquivos grandes.");
  const m = readMeta(id);
  if (!m.done && r.free != null && r.free < M.bytes * 1.1 - (m.loaded || 0)) r.reasons.push(`Falta espaço: precisa de uns ${fmtBytes(M.bytes)} livres no celular.`);
  if (r.memory && r.memory < M.minMem) r.warnings.push(`Seu celular reporta pouca memória para o ${M.nome}: ele pode ficar lento ou o navegador pode fechar a aba. ${id === "e4b" ? "Considere o E2B." : ""}`);
  if (navigator.connection?.type === "cellular" || navigator.connection?.saveData) r.warnings.push(`Você parece estar nos dados móveis: o download tem cerca de ${fmtBytes(M.bytes)}. Prefira o Wi-Fi.`);
  r.ok = r.reasons.length === 0;
  return r;
}

export function modelStatus(id = escolhido()) {
  const m = readMeta(id);
  return { done: Boolean(m.done), loaded: m.loaded || 0, total: m.total || null, size: m.size || 0, url: m.url || null };
}

let worker = null;

/** Baixa (ou continua baixando) o modelo escolhido. onEvent recebe {type:'progress'|'done'|'paused'|'error', ...}. */
export function downloadModel(onEvent, id = escolhido()) {
  if (worker) return;
  const M = MODELOS[id];
  try { navigator.storage?.persist?.(); } catch { /* opcional */ }
  const meta = readMeta(id);
  const all = M.files.map((f) => urlFor(M, f));
  const ordered = meta.failedUrl ? [...all.filter((u) => u !== meta.failedUrl), meta.failedUrl] : all;
  const urls = meta.url && !meta.failedUrl ? [meta.url, ...ordered.filter((u) => u !== meta.url)] : ordered;
  worker = new Worker(new URL("./ia-worker.js", import.meta.url));
  worker.onmessage = (e) => {
    const m = e.data;
    const cur = readMeta(id);
    if (m.type === "start") writeMeta(id, { ...cur, url: m.url, total: m.total || cur.total || null, loaded: m.offset });
    if (m.type === "progress" || m.type === "paused") writeMeta(id, { ...cur, loaded: m.loaded, total: m.total || cur.total || null });
    if (m.type === "done") writeMeta(id, { ...cur, done: true, size: m.size, loaded: m.size, total: m.size, url: m.url, at: new Date().toISOString() });
    if (m.type === "error") writeMeta(id, { ...cur, loaded: m.loaded ?? cur.loaded });
    if (["done", "paused", "error"].includes(m.type)) { worker.terminate(); worker = null; }
    onEvent(m);
  };
  worker.onerror = (err) => { worker?.terminate(); worker = null; onEvent({ type: "error", message: err.message || "Não deu para iniciar o download neste navegador." }); };
  worker.postMessage({ cmd: "start", urls, fileName: M.arquivo, minBytes: 1e9 });
}
export const pauseDownload = () => worker?.postMessage({ cmd: "pause" });
export const isDownloading = () => Boolean(worker);

export async function deleteModel(id = escolhido()) {
  if (id === escolhido()) await unload();
  const failedUrl = readMeta(id).failedUrl || null;
  try { const root = await navigator.storage.getDirectory(); await root.removeEntry(MODELOS[id].arquivo); } catch { /* não existia */ }
  writeMeta(id, failedUrl ? { failedUrl } : {});
}

// ---------------------------------------------------------------- motor

let lib = null, engine = null, engineId = null, loading = null;
const loadLib = async () => (lib ||= await import(/* webpackIgnore: true */ LIB_URL));

/** Carrega a biblioteca + o modelo escolhido na memória (alguns segundos; mais na primeira vez). */
export function loadEngine({ maxNumTokens } = {}) {
  const id = escolhido();
  if (engine && engineId === id) return Promise.resolve(engine);
  if (loading) return loading;
  loading = (async () => {
    if (engine) await unload();
    const M = MODELOS[id], meta = readMeta(id);
    if (!meta.done) throw new Error("O modelo ainda não foi baixado.");
    const L = await loadLib();
    const root = await navigator.storage.getDirectory();
    const file = await (await root.getFileHandle(M.arquivo)).getFile();
    // roteiro precisa de bastante espaço (pedido + resposta em JSON): mais do que um chat curto
    const tokens = maxNumTokens || ((navigator.deviceMemory || 8) <= 4 ? 4096 : 8192);
    try { engine = await L.Engine.create({ model: file, mainExecutorSettings: { maxNumTokens: tokens } }); }
    catch (first) {
      try { engine = await L.Engine.create({ model: file.stream(), mainExecutorSettings: { maxNumTokens: tokens } }); } catch { throw first; }
    }
    engine.__tokens = tokens; engineId = id;
    return engine;
  })().catch((err) => {
    engine = null;
    const m = readMeta(id);
    if (!/carregar o motor|internet|ISOLAR/i.test(friendlyError(err)) && m.url) writeMeta(id, { ...m, failedUrl: m.url });
    throw new Error(friendlyError(err));
  }).finally(() => { loading = null; });
  return loading;
}

export async function unload() { const e = engine; engine = null; engineId = null; try { await e?.delete?.(); } catch { /* ignore */ } }
export const engineReady = () => Boolean(engine);
export const needsIsolation = (msg) => /SharedArrayBuffer|crossOriginIsolated|cross-origin isol|Atomics/i.test(String(msg)) && !globalThis.crossOriginIsolated;

function friendlyError(err) {
  const m = String(err?.message || err);
  if (needsIsolation(m)) return `ISOLAR: ${m.slice(0, 120)}`;
  if (/fetch|network|Failed to load module|import/i.test(m)) return "Não consegui carregar o motor da IA. Na primeira vez ele precisa de internet; depois funciona offline.";
  if (/memory|OOM|allocation|out of/i.test(m)) return "Faltou memória no celular para a IA. Feche outros apps e tente de novo (ou use o E2B, que é mais leve).";
  if (/gpu|adapter|device/i.test(m)) return "A placa de vídeo do celular não aceitou a IA (WebGPU).";
  return `A IA não abriu: ${m.slice(0, 160)}`;
}

/**
 * Uma geração: manda (sistema + pedido) e devolve o texto inteiro, chamando onPiece com o que já saiu.
 * Cria uma conversa nova a cada uso (roteiros não dividem memória entre si).
 */
export async function gerar(systemPrompt, pedido, { onPiece, maxOut = 3000, temperature = 0.5, signal } = {}) {
  const L = await loadLib();
  const eng = await loadEngine();
  const c = { preface: { messages: [{ role: "system", content: systemPrompt }], extra_context: { enable_thinking: false } }, sessionConfig: { maxOutputTokens: maxOut }, prefillPrefaceOnInit: true };
  if (L.SamplerType?.TOP_P) c.sessionConfig.samplerParams = { type: L.SamplerType.TOP_P, temperature, p: 0.9, k: 40 };
  const conv = await eng.createConversation(c);
  signal?.addEventListener("abort", () => { try { conv.cancel?.(); } catch { /* ignore */ } });
  let out = "";
  for await (const chunk of conv.sendMessageStreaming(pedido)) {
    const piece = typeof chunk === "string" ? chunk
      : Array.isArray(chunk?.content) ? chunk.content.map((x) => (x && (x.type === "text" || x.text != null) ? x.text || "" : "")).join("") : chunk?.text || "";
    if (piece) { out += piece; onPiece?.(out); }
  }
  try { conv.cancel?.(); } catch { /* ignore */ }
  return out;
}

/** Conversa de várias mensagens (para a aba Conversar). Recomeça sozinha quando o contexto enche. */
export async function conversar(systemPrompt) {
  const L = await loadLib();
  const eng = await loadEngine();
  const config = () => {
    const c = { preface: { messages: [{ role: "system", content: systemPrompt }], extra_context: { enable_thinking: false } }, sessionConfig: { maxOutputTokens: 700 }, prefillPrefaceOnInit: true };
    if (L.SamplerType?.TOP_P) c.sessionConfig.samplerParams = { type: L.SamplerType.TOP_P, temperature: 0.3, p: 0.9, k: 40 };
    return c;
  };
  let conv = await eng.createConversation(config());
  const limit = (eng.__tokens || 4096) * 0.7;
  return {
    async *send(text) {
      try { const n = await conv.getTokenCount?.(); if (n && n > limit) { try { conv.cancel?.(); } catch { /* ignore */ } conv = await eng.createConversation(config()); } } catch { /* sem contagem */ }
      for await (const chunk of conv.sendMessageStreaming(text)) {
        const piece = typeof chunk === "string" ? chunk
          : Array.isArray(chunk?.content) ? chunk.content.map((x) => (x && (x.type === "text" || x.text != null) ? x.text || "" : "")).join("") : chunk?.text || "";
        if (piece) yield piece;
      }
    },
    cancel() { try { conv.cancel?.(); } catch { /* ignore */ } },
    async reset() { try { conv.cancel?.(); } catch { /* ignore */ } conv = await eng.createConversation(config()); },
  };
}
