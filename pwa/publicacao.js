/* Título, descrição e hashtags para YouTube Shorts — funções puras (sem DOM), usadas pelo app.
 * Regras (YouTube): título ≤ 100 caracteres; descrição ≤ 5.000; até 3 hashtags aparecem junto ao título;
 * mais de 60 hashtags = todas ignoradas; hashtag sem relação com o conteúdo = metadado enganoso. */
(function (root) {
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const BRAND = "#GuruInvestidor";
  /* [hashtag, regex sobre texto normalizado (sem acento)] — só entra se o assunto aparece no roteiro */
  const DIC = [
    ["#Bitcoin", /\bbitcoin\b|\bbtc\b/], ["#Ethereum", /\bethereum\b|\beth\b/], ["#Solana", /\bsolana\b/], ["#XRP", /\bxrp\b|\bripple\b/],
    ["#Stablecoins", /stablecoin|\busdt\b|\busdc\b|moeda estavel/], ["#Halving", /halving/], ["#DeFi", /\bdefi\b|financas descentralizadas/],
    ["#NFT", /\bnfts?\b/], ["#Altcoins", /altcoin/], ["#Blockchain", /blockchain/], ["#Autocustódia", /autocustodia|carteira fria|hardware wallet|chave privada|seed phrase|frase de recuperacao/],
    ["#Golpes", /golpe|fraude|pirâmide|piramide|phishing/], ["#Selic", /\bselic\b/], ["#Juros", /\bjuros\b/], ["#Inflação", /inflacao|\bipca\b/], ["#Dólar", /\bdolar\b|\bdolares\b/],
    ["#RendaFixa", /renda fixa|tesouro direto|\bcdb\b/], ["#Ações", /\bacoes\b|bolsa de valores|\bb3\b/], ["#Criptomoedas", /criptomoeda|\bcripto\b|criptoativo/],
    ["#Investimentos", /investiment|investir|investidor/], ["#EducaçãoFinanceira", /educacao financeira|financas pessoais|\bdinheiro\b|financeir/],
  ];
  const STOP = "de da do das dos e o a os as um uma que em no na nos nas por para com se ao aos mais mas como foi sao ser tem ja nao sim seu sua isso esse essa este esta".split(" ");

  const limpaTokens = (s) => String(s || "").replace(/\{\{[^}|]*\|([^}]*)\}\}/g, "$1");
  const temToken = (s) => /\{\{[^}]*\}\}/.test(s);
  const semMarcas = (s) => limpaTokens(s).replace(/\*/g, "").replace(/\s+/g, " ").trim();
  const frases = (t) => (String(t || "").replace(/(\d)\.(\d)/g, "$1\u0001$2").match(/[^.!?…]+[.!?…]*/g) || []).map((x) => x.replace(/\u0001/g, ".").replace(/\*/g, "").trim()).filter((x) => x && !temToken(x));
  const corta = (s, n) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "").replace(/[,;:\-–]$/, "") + "…");
  const tagsDoTexto = (s) => (String(s).match(/#[\p{L}\p{N}_]+/gu) || []);

  function textoBase(job) {
    return norm([job.title, ...(job.scenes || []).flatMap((s) => [s.text, s.title, s.label])].map((x) => limpaTokens(x || "")).join(" . "));
  }

  /** Hashtags relevantes ao roteiro, mais específicas primeiro. Sempre devolve `n` (completa com #Shorts e a marca do canal). */
  function hashtagsDe(job, n = 5) {
    const longo = job.format === "16:9";
    const t = textoBase(job), achadas = [];
    for (const [tag, re] of DIC) if (re.test(t)) achadas.push(tag);
    // específicas (moedas/temas) antes das genéricas
    const generic = new Set(["#Criptomoedas", "#Investimentos", "#EducaçãoFinanceira"]);
    const ordem = [...achadas.filter((x) => !generic.has(x)), ...achadas.filter((x) => generic.has(x))];
    const cripto = ["#Bitcoin", "#Ethereum", "#Solana", "#XRP", "#Stablecoins", "#Halving", "#DeFi", "#NFT", "#Altcoins", "#Blockchain", "#Autocustódia"];
    if (ordem.some((x) => cripto.includes(x)) && !ordem.includes("#Criptomoedas")) ordem.push("#Criptomoedas");
    const out = [...new Set(ordem)].slice(0, n);
    const fin = /dinheiro|financ|invest|cripto|bitcoin|ethereum|juros|inflacao/.test(t);
    for (const extra of [longo ? "" : "#Shorts", fin ? "#EducaçãoFinanceira" : "", BRAND, longo ? "#Criptomoedas" : "", longo ? "#Investimentos" : ""].filter(Boolean)) if (out.length < n && !out.includes(extra)) out.push(extra);
    if (!longo && !out.includes("#Shorts")) out.splice(Math.min(2, out.length), 0, "#Shorts");
    return [...new Set(out)].slice(0, n);
  }

  function gerar(job) {
    const sc = job.scenes || [];
    const tags5 = hashtagsDe(job, 5), tags3 = tags5.slice(0, 3);
    const hook = sc.find((s) => s.layout === "hook-title") || sc[0] || {};
    const tit = job.title && !temToken(job.title) ? job.title : "";   // título com número ao vivo ficaria desatualizado no YouTube
    const semNada = !tit && !(hook.title && !temToken(hook.title)) && !frases(hook.text || "")[0];
    const tema = tags5.find((x) => !["#Shorts", "#EducaçãoFinanceira", BRAND, "#Criptomoedas", "#Investimentos"].includes(x));
    let base = semNada ? (tema ? `${tema.slice(1)} hoje: entenda em 1 minuto` : "Entenda em 1 minuto") : semMarcas(tit || (hook.title && !temToken(hook.title) ? hook.title : "") || frases(hook.text || "")[0] || "Vídeo");
    base = base.replace(/#\S+/g, "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim();
    const longo = job.format === "16:9";
    // vídeo longo: título limpo (sem hashtags); as 3 primeiras hashtags da descrição aparecem acima do título
    const sufixo = longo ? "" : " " + tags3.join(" ");
    base = corta(base, (longo ? 90 : 100) - sufixo.length);
    const titulo = base + sufixo;

    const prim = (String(sc[0]?.text || "").replace(/(\d)\.(\d)/g, "$1\u0001$2").match(/[^.!?…]+[.!?…]*/g) || [""])[0].replace(/\u0001/g, ".").replace(/\*/g, "").trim();
    const f1 = prim && !temToken(prim) ? prim : base; // frase com número ao vivo não vai na descrição (ficaria desatualizada)
    const resumo = sc.slice(1, 4).map((s) => frases(s.text)[0]).filter(Boolean).join(" ");
    const handle = String(job.handle || "").trim();
    const linhas = [
      corta(f1, 150),
      resumo ? corta(resumo, 260) : "",
      "",
      longo ? "Os capítulos (com os minutos de cada parte) entram aqui sozinhos depois que o vídeo fica pronto." : "",
      handle ? `${longo ? "Inscreva-se em" : "Siga"} ${handle} para aprender mais sobre cripto sem enrolação.` : "Inscreva-se no canal para aprender mais sobre cripto sem enrolação.",
      "Conteúdo educativo. Não é recomendação de investimento.",
      "",
      tags5.join(" "),
    ];
    const descricao = linhas.filter((l, i, a) => !(l === "" && (a[i - 1] === "" || i === 0))).join("\n").replace(/\n{3,}/g, "\n\n").trim();
    return { titulo, descricao };
  }

  /** Lista de avisos: {n: "erro"|"aviso"|"ok", m: texto} */
  function validar(job, yt) {
    const out = [], titulo = String(yt?.titulo || ""), desc = String(yt?.descricao || "");
    const semTags = titulo.replace(/#[\p{L}\p{N}_]+/gu, "").replace(/\s+/g, " ").trim();
    const tT = tagsDoTexto(titulo), tD = tagsDoTexto(desc), base = textoBase(job) + " " + norm(semTags) + " " + norm(desc.split("\n").filter((l) => !/^\s*#/.test(l)).join(" "));
    if (!titulo.trim()) out.push({ n: "erro", m: "Escreva um título." });
    if (titulo.length > 100) out.push({ n: "erro", m: `Título com ${titulo.length} caracteres: o YouTube aceita no máximo 100.` });
    if (/[<>]/.test(titulo)) out.push({ n: "erro", m: "O título não pode ter os sinais < ou >." });
    if (desc.length > 5000) out.push({ n: "erro", m: `Descrição com ${desc.length} caracteres: o máximo é 5.000.` });
    const longo = job.format === "16:9";
    if (longo && tT.length) out.push({ n: "aviso", m: "Em vídeo longo, deixe o título sem hashtags: as 3 primeiras da descrição já aparecem acima do título." });
    if (!longo && titulo.trim() && tT.length !== 3) out.push({ n: "aviso", m: `O título tem ${tT.length} hashtag(s); o combinado é 3.` });
    if (desc.trim() && tD.length !== 5) out.push({ n: "aviso", m: `A descrição tem ${tD.length} hashtag(s); o combinado é 5.` });
    if (semTags.length > 70) out.push({ n: "aviso", m: `O título sem hashtags tem ${semTags.length} caracteres. Acima de ~70 o YouTube corta na tela; o ideal é 20–40.` });
    if (tD.length && desc.trim().split("\n").pop().indexOf("#") !== 0) out.push({ n: "aviso", m: "Deixe as hashtags no fim da descrição, em uma linha só." });
    if (tT.length + tD.length > 15) out.push({ n: "aviso", m: "Muitas hashtags. Mais de 60 faz o YouTube ignorar todas; mais de 15 já parece spam." });
    for (const h of new Set([...tT, ...tD])) {
      if (h === "#Shorts" || h === BRAND || h === "#EducaçãoFinanceira" || h === "#Criptomoedas") continue; // reservas do app, ligadas ao contexto financeiro
      const k = norm(h.slice(1)).slice(0, 6);
      if (k.length >= 3 && !base.includes(k)) out.push({ n: "aviso", m: `${h} não aparece no roteiro. Hashtag sem relação com o vídeo conta como metadado enganoso.` });
    }
    if (/garantid|lucro certo|sem risco|100% seguro|dobre seu dinheiro|ficar rico|enriquec(a|er) r[aá]pido/i.test(titulo + " " + desc))
      out.push({ n: "aviso", m: "Promessa de ganho no texto: pode violar as regras de golpes/spam e contraria o conteúdo educativo." });
    if (!out.some((x) => x.n === "erro" || x.n === "aviso")) out.push({ n: "ok", m: "Tudo certo para colar no YouTube." });
    return out;
  }

  const api = { gerar, validar, hashtagsDe, tagsDoTexto };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.RSPub = api;
})(typeof window !== "undefined" ? window : globalThis);
