/*
 * Reels Studio — BIBLIOTECA DE ILUSTRAÇÕES (7.000+ desenhos: Phosphor duotone, Tabler e Flat Color, todos MIT).
 * O roteiro pede o objeto pelo nome, em português ou inglês ("servidor", "roteador", "satelite", "impressao digital",
 * "server", "ph:wallet"…) e a busca acha o desenho mais parecido. Só os pedaços usados são carregados (lib/sNN.json).
 *   RS_BIB.prepare(job) → carrega o catálogo e os desenhos que o roteiro usa (antes de montar as cenas)
 *   RS_BIB.resolve(nome) → id ("tb:server") ou null      RS_BIB.svg(nome) → desenho no espaço 400×400 dos objetos
 * Funciona no render (file://, Chromium com --allow-file-access-from-files) e no preview do app (http).
 */
(function () {
  "use strict";
  const G = typeof window !== "undefined" ? window : globalThis;
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9:]+/g, "-").replace(/^-+|-+$/g, "");

  /* Português → nomes usados nas bibliotecas (inglês). Cada palavra pode ter vários sinônimos; o 1º é o preferido. */
  const DIC = {
    // computação e internet
    computador: ["device-desktop", "desktop", "computer", "desktop-tower", "monitor"], pc: ["device-desktop", "desktop-tower"], desktop: ["device-desktop", "desktop"],
    notebook: ["laptop", "device-laptop"], laptop: ["laptop", "device-laptop"], celular: ["device-mobile", "phone"], smartphone: ["device-mobile"], telefone: ["phone", "phone-call"],
    tablet: ["device-tablet"], monitor: ["monitor", "device-desktop"], tela: ["monitor", "screencast"], teclado: ["keyboard"], mouse: ["mouse"], impressora: ["printer"],
    servidor: ["server", "hard-drives"], servidores: ["hard-drives", "server-2"], "data-center": ["hard-drives", "server-2", "building-cog"], datacenter: ["hard-drives", "server-2"],
    roteador: ["router"], modem: ["router"], rede: ["network", "share-network", "affiliate", "topology-star"], internet: ["world-www", "globe", "world"], web: ["world-www", "globe"], site: ["world-www", "browser"],
    navegador: ["browser", "app-window"], nuvem: ["cloud"], cloud: ["cloud"], wifi: ["wifi", "wifi-high"], "wi-fi": ["wifi"], sinal: ["antenna-bars-5", "cell-signal-full", "signal"], antena: ["antenna", "broadcast"],
    satelite: ["satellite"], cabo: ["plug", "cable", "plug-connected"], fibra: ["network", "plug"], conexao: ["plugs-connected", "plug-connected", "link"], conectar: ["plugs-connected", "plug-connected"],
    "banco-de-dados": ["database"], dados: ["database", "chart-bar"], arquivo: ["file", "file-text"], arquivos: ["files", "folders"], pasta: ["folder"], documento: ["file-text", "file"],
    chip: ["cpu"], processador: ["cpu"], cpu: ["cpu"], gpu: ["graphics-card", "cpu"], "placa-de-video": ["graphics-card"], memoria: ["memory", "device-sd-card"], ram: ["memory"], disco: ["hard-drive", "disc"],
    hd: ["hard-drive"], pendrive: ["usb", "device-usb"], usb: ["usb"], bateria: ["battery-full", "battery"], carregador: ["charging-station", "battery-charging"], tomada: ["plug"], energia: ["lightning", "bolt", "plug"],
    eletricidade: ["lightning", "bolt"], codigo: ["code", "brackets-angle", "code-block"], programacao: ["code", "terminal-window"], programador: ["code", "terminal-window"], software: ["code", "app-window"],
    terminal: ["terminal-window", "terminal"], app: ["app-window", "device-mobile"], aplicativo: ["app-window", "device-mobile"], algoritmo: ["flow-arrow", "binary", "code"], binario: ["binary"],
    bug: ["bug"], virus: ["virus", "bug"], hacker: ["detective", "incognito", "spy", "skull"], ataque: ["sword", "target", "lightning"], invasao: ["detective", "lock-open"], espiao: ["spy", "detective"],
    ia: ["robot", "brain", "sparkle"], "inteligencia-artificial": ["robot", "brain", "sparkle"], robo: ["robot"], bot: ["robot"], automacao: ["robot", "gear"], engrenagem: ["gear"], configuracao: ["gear", "settings"],
    pesquisa: ["magnifying-glass", "search"], busca: ["magnifying-glass", "search"], lupa: ["magnifying-glass", "search"], download: ["download", "cloud-arrow-down"], upload: ["upload", "cloud-arrow-up"],
    sincronizar: ["arrows-clockwise", "refresh"], atualizar: ["arrows-clockwise", "refresh"], pacote: ["package", "packages"], pacotes: ["packages", "package"], api: ["plugs-connected", "api"],
    email: ["envelope", "mail"], mensagem: ["chat-circle", "message"], chat: ["chats", "chat-circle"], notificacao: ["bell", "bell-ringing"], alerta: ["warning", "alert-triangle", "siren"],
    camera: ["camera"], video: ["video-camera", "video"], foto: ["image", "photo"], imagem: ["image", "photo"], microfone: ["microphone"], fone: ["headphones"], musica: ["music-notes", "music"], som: ["speaker-high", "volume"],
    qr: ["qr-code", "qrcode"], "qr-code": ["qr-code", "qrcode"], "codigo-de-barras": ["barcode"], boleto: ["barcode", "receipt"],
    // segurança
    cadeado: ["lock", "lock-key"], trancado: ["lock"], aberto: ["lock-open"], chave: ["key"], chaves: ["key", "keys"], senha: ["password", "lock-key", "asterisk"], "chave-privada": ["key", "lock-key"],
    "chave-publica": ["key", "share"], assinatura: ["signature", "pen"], "impressao-digital": ["fingerprint"], biometria: ["fingerprint", "face-id"], escudo: ["shield-check", "shield"], seguranca: ["shield-check", "lock"],
    protecao: ["shield-check", "shield"], criptografia: ["lock-key", "lock", "password"], identidade: ["identification-card", "id"], cofre: ["vault", "safe"], firewall: ["wall", "shield"],
    golpe: ["fish", "warning", "mask-happy"], phishing: ["fish", "envelope"], fraude: ["warning", "mask-sad", "detective"], ladrao: ["mask-happy", "detective", "spy"], perigo: ["warning", "skull", "alert-triangle"],
    // cripto e finanças
    bitcoin: ["currency-btc", "coin-bitcoin", "currency-bitcoin"], btc: ["currency-btc", "coin-bitcoin"], ethereum: ["currency-eth", "currency-ethereum"], cripto: ["currency-btc", "coins"], criptomoeda: ["currency-btc", "coins"],
    blockchain: ["blocks", "cube", "link", "stack"], bloco: ["cube", "package"], blocos: ["blocks", "stack", "cubes"], corrente: ["link", "link-simple"], elo: ["link"], token: ["coin", "token", "coins"], nft: ["image", "certificate", "seal-check"],
    carteira: ["wallet"], moeda: ["coin", "coin-vertical"], moedas: ["coins"], dinheiro: ["money", "cash", "currency-dollar"], nota: ["money", "cash"], dolar: ["currency-dollar"], real: ["currency-real", "money"],
    euro: ["currency-euro"], ouro: ["coin", "diamond", "crown"], banco: ["bank", "building-bank"], corretora: ["building-bank", "storefront", "chart-line-up"], exchange: ["arrows-left-right", "building-bank"],
    pagamento: ["credit-card", "contactless-payment"], pagar: ["credit-card", "hand-coins"], pix: ["qr-code", "lightning"], cartao: ["credit-card"], transferencia: ["arrows-left-right", "transfer"], transacao: ["arrows-left-right", "receipt"],
    troca: ["swap", "arrows-left-right"], recibo: ["receipt"], fatura: ["invoice", "receipt"], imposto: ["receipt-tax", "receipt", "percent"], taxa: ["percent", "receipt"], juros: ["percent", "trend-up"], porcentagem: ["percent"],
    grafico: ["chart-line-up", "chart-line", "chart-bar"], "grafico-de-velas": ["chart-candle", "chart-line"], velas: ["chart-candle"], alta: ["trend-up", "chart-line-up", "arrow-up"], queda: ["trend-down", "chart-line-down", "arrow-down"],
    subir: ["trend-up", "arrow-up"], cair: ["trend-down", "arrow-down"], lucro: ["trend-up", "coins", "money"], prejuizo: ["trend-down", "money"], investimento: ["chart-line-up", "coins", "piggy-bank"], poupanca: ["piggy-bank"],
    cofrinho: ["piggy-bank"], reserva: ["vault", "piggy-bank"], inflacao: ["trend-up", "money", "printer"], calculadora: ["calculator"], balanca: ["scales"], contrato: ["file-text", "signature", "handshake"],
    "contrato-inteligente": ["file-code", "code", "file-text"], acordo: ["handshake"], negocio: ["briefcase", "handshake"], empresa: ["buildings", "building", "briefcase"], loja: ["storefront", "building-store"],
    compra: ["shopping-cart", "shopping-bag"], venda: ["tag", "storefront"], preco: ["tag", "currency-dollar"], etiqueta: ["tag"], presente: ["gift"], mineracao: ["pick", "shovel", "hammer", "cpu"], minerador: ["pick", "cpu"],
    picareta: ["pick", "shovel"], pa: ["shovel"], martelo: ["hammer"], ferramenta: ["wrench", "tool", "hammer"], halving: ["scissors", "chart-pie"], escassez: ["hourglass", "diamond"], baleia: ["fish", "whale"],
    // pessoas e corpo
    pessoa: ["user", "person"], pessoas: ["users", "users-three"], usuario: ["user"], grupo: ["users-three", "users-group"], comunidade: ["users-three", "users-group"], homem: ["man", "user"], mulher: ["woman", "user"],
    crianca: ["baby", "user"], familia: ["users-three", "users"], cerebro: ["brain"], ideia: ["lightbulb", "bulb"], lampada: ["lightbulb", "bulb"], olho: ["eye"], mao: ["hand", "hand-palm"], coracao: ["heart"],
    joinha: ["thumbs-up"], aprovado: ["thumbs-up", "check-circle", "seal-check"], reprovado: ["thumbs-down", "x-circle"], certo: ["check-circle", "check"], errado: ["x-circle", "x"], duvida: ["question", "help"],
    pergunta: ["question", "help"], estudante: ["student", "school"], professor: ["chalkboard-teacher", "presentation"], escola: ["graduation-cap", "school"], livro: ["book", "book-open"], diploma: ["certificate", "graduation-cap"],
    // lugares, governo, mundo
    mundo: ["globe", "world"], globo: ["globe", "world"], mapa: ["map-trifold", "map"], local: ["map-pin"], casa: ["house", "home"], predio: ["building", "buildings"], predios: ["buildings"], cidade: ["city", "buildings"],
    fabrica: ["factory"], governo: ["bank", "building-bank", "gavel"], lei: ["gavel", "scales"], justica: ["scales", "gavel"], juiz: ["gavel"], tribunal: ["gavel", "scales"], policia: ["police-car", "shield"], prisao: ["handcuffs", "lock"],
    bandeira: ["flag"], brasil: ["flag"], eleicao: ["check-square", "flag"], voto: ["check-square", "box"],
    // tempo, natureza, transporte
    relogio: ["clock", "alarm"], tempo: ["clock", "hourglass"], ampulheta: ["hourglass"], calendario: ["calendar"], data: ["calendar"], cronometro: ["timer"], historia: ["clock-counter-clockwise", "book"],
    sol: ["sun"], lua: ["moon"], estrela: ["star"], fogo: ["fire", "flame"], agua: ["drop", "droplet"], planta: ["plant", "leaf"], arvore: ["tree"], semente: ["plant", "seedling"], raio: ["lightning", "bolt"], tempestade: ["cloud-lightning", "storm"],
    foguete: ["rocket", "rocket-launch"], aviao: ["airplane", "plane"], carro: ["car"], caminhao: ["truck"], navio: ["boat", "ship"], trem: ["train"], bicicleta: ["bicycle", "bike"], petroleo: ["drop", "gas-pump", "barrel"],
    gasolina: ["gas-pump"], combustivel: ["gas-pump"], comida: ["fork-knife", "tools-kitchen"], cafe: ["coffee"], pizza: ["pizza"],
    // ideias abstratas
    alvo: ["target"], trofeu: ["trophy"], medalha: ["medal"], microchip: ["cpu"], oculos: ["eyeglasses", "goggles"], "realidade-virtual": ["virtual-reality", "badge-vr"], drone: ["drone"], radar: ["radar"],
    sucesso: ["trophy", "medal", "crown"], vitoria: ["trophy"], premio: ["trophy", "medal", "gift"], meta: ["target"], objetivo: ["target"], foco: ["target", "crosshair"], estrategia: ["strategy", "chess-knight"],
    risco: ["warning", "dice-five"], sorte: ["dice-five", "clover"], aposta: ["dice-five"], crescimento: ["trend-up", "plant"], liberdade: ["bird", "lock-open"], verdade: ["seal-check", "check-circle"], mentira: ["mask-sad", "x-circle"],
    noticia: ["newspaper"], jornal: ["newspaper"], anuncio: ["megaphone"], marketing: ["megaphone"], video_aula: ["video"], lista: ["list-checks", "list"], tarefa: ["list-checks", "checkbox"], passo: ["footprints", "steps"],
    escada: ["steps", "stairs"], ponte: ["bridge"], caminho: ["path", "road"], porta: ["door", "door-open"], muro: ["wall"], caixa: ["package", "box"], ima: ["magnet"], atomo: ["atom"], ciencia: ["flask", "atom"], dna: ["dna"],
    saude: ["heartbeat", "first-aid"], hospital: ["hospital", "first-aid"], remedio: ["pill"], fantasma: ["ghost"], caveira: ["skull"], coroa: ["crown"], diamante: ["diamond"], chama: ["fire", "flame"],
  };
  const PARE = new Set("de da do das dos e com para pra o a os as um uma no na em".split(" "));
  const RUIM = new Set(["off", "x", "slash", "cancel", "minus", "plus", "dashed", "question", "exclamation", "search", "heart", "star", "dollar", "up", "down", "check", "share", "pause", "pin", "cog", "spark", "bolt", "code", "2", "3", "4"]);

  const B = G.RS_BIB = {
    ready: false, base: "", catalogo: null, idx: null, dados: {}, cache: {},
    /** id da ilustração mais parecida com o nome (ou null). Precisa do catálogo. */
    resolve(nome) {
      if (!nome) return null;
      const n0 = String(nome).trim();
      if (this.cache[n0] !== undefined) return this.cache[n0];
      const r = this._resolve(n0); this.cache[n0] = r; return r;
    },
    _resolve(n0) {
      if (!this.catalogo) return null;
      const q = norm(n0);
      if (/^(ph|tb|fc):/.test(q)) return this.catalogo.has(q) ? q : null;
      // conceitos: a frase inteira (se estiver no dicionário) ou palavra por palavra
      let conceitos;
      if (DIC[q]) conceitos = [DIC[q]];
      else conceitos = q.split("-").filter((w) => w && !PARE.has(w)).map((w) => DIC[w] || DIC[w.replace(/s$/, "")] || [w]);
      if (!conceitos.length) return null;
      if (!this.idx) this.idx = [...this.catalogo.keys()].map((id) => [id, id.slice(3).split("-")]);
      let best = null, bs = 0;
      for (const [id, partes] of this.idx) {
        let s = 0, usadas = 0;
        for (const alts of conceitos) {
          let ok = 0;
          for (let k = 0; k < alts.length && !ok; k++) {
            const a = alts[k], ap = a.split("-");
            if (id.slice(3) === a) ok = 6 - k * 1.2;
            else if (ap.every((w) => partes.includes(w))) ok = 3 - k * 0.4;
          }
          if (ok) { s += ok; usadas++; }
        }
        if (!usadas) continue;
        const extra = partes.filter((w) => !conceitos.some((alts) => alts.some((a) => a.split("-").includes(w))));
        s -= extra.length * 0.45 + extra.filter((w) => RUIM.has(w)).length * 1.4;
        s += id.startsWith("ph:") ? 0.6 : id.startsWith("fc:") ? 0.35 : 0;
        if (id.endsWith("-cheio")) s -= 0.3;
        if (s > bs) { bs = s; best = id; }
      }
      return bs >= 1.8 ? best : null;
    },
    has(nome) { const id = this.resolve(nome); return !!(id && this.dados[id]); },
    /** Desenho no espaço 400×400 (mesmo encaixe dos objetos da casa): adesivo de papel + ilustração. */
    svg(nome) {
      const id = this.resolve(nome), d = id && this.dados[id];
      if (!d) return null;
      const cor = corDe(id);
      if (id.startsWith("ph:")) return `<g data-p="body0"><circle cx="200" cy="192" r="156" class="k-paper"/><g transform="translate(76 68) scale(.97)"><g class="k-${cor}">${d[0]}</g><g class="k-ink">${d[1]}</g></g></g>`;
      if (id.startsWith("tb:")) {
        const cheio = d[0] === 1;
        return `<g data-p="body0"><circle cx="200" cy="192" r="156" class="k-paper"/><circle cx="200" cy="192" r="118" class="k-${cor}" opacity=".28"/><g transform="translate(76 68) scale(10.33)" ${cheio ? `class="k-${cor}"` : `fill="none" class="s-ink" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"`}>${d[1]}</g></g>`;
      }
      return `<g data-p="body0"><circle cx="200" cy="192" r="156" class="k-paper"/><g transform="translate(76 68) scale(5.17)">${d}</g></g>`;
    },
    /** Nomes que o roteiro usa (objetos, 2º objeto, base do diagrama, objetos de etapas, ícones de listas). */
    nomesDo(job) {
      const out = new Set();
      for (const s of job?.scenes || []) {
        for (const k of ["prop", "prop2", "base", "icone"]) if (s[k]) out.add(String(s[k]));
        for (const e of s.etapas || []) if (e.objeto) out.add(String(e.objeto));
        for (const x of [...(s.icones || []), ...(s.nodes || []), ...(s.steps || []), ...(s.items || [])]) if (x && typeof x === "object" && x.icone) out.add(String(x.icone));
        if (Array.isArray(s.nos)) for (const x of s.nos) if (x && x.icone) out.add(String(x.icone));
      }
      if (job?.thumb?.prop) out.add(String(job.thumb.prop)); // objeto pedido só na capa
      return [...out];
    },
    /** Carrega catálogo + só os pedaços com os desenhos que o roteiro usa. Nunca falha (sem biblioteca → objetos da casa). */
    async prepare(job, extra = []) {
      try {
        if (!this.catalogo) { const c = await getJSON(this.base + "lib/catalogo.json"); this.catalogo = new Map(c.itens); }
        const precisa = new Set();
        for (const n of [...this.nomesDo(job), ...extra]) {
          if (G.RS_ILLU && G.RS_ILLU.hasHouse && G.RS_ILLU.hasHouse(n)) continue;
          const id = this.resolve(n); if (id && !this.dados[id]) precisa.add(this.catalogo.get(id));
        }
        await Promise.all([...precisa].map(async (k) => Object.assign(this.dados, await getJSON(`${this.base}lib/s${String(k).padStart(2, "0")}.json`))));
        this.ready = true;
      } catch (e) { console.warn("biblioteca:", e && e.message); }
    },
    /** Busca para o app (lista de ids parecidos). */
    buscar(q, max = 60) {
      if (!this.catalogo) return [];
      const n = norm(q); if (!n) return [];
      const termos = n.split("-").filter((w) => w && !PARE.has(w)).map((w) => [w, ...(DIC[w] || [])]);
      const r = [];
      for (const id of this.catalogo.keys()) { const nome = id.slice(3); if (termos.every((alts) => alts.some((a) => nome.includes(a)))) r.push(id); if (r.length >= max * 3) break; }
      const top = this.resolve(q);
      return [...new Set([top, ...r].filter(Boolean))].slice(0, max);
    },
    async carregar(ids) { const ks = new Set(ids.filter((id) => !this.dados[id]).map((id) => this.catalogo.get(id))); await Promise.all([...ks].map(async (k) => Object.assign(this.dados, await getJSON(`${this.base}lib/s${String(k).padStart(2, "0")}.json`)))); },
    dic: DIC, norm,
  };

  // cor do adesivo pelo assunto (dinheiro dourado, perigo vermelho, tecnologia azul/roxo…)
  const CORES = [[/coin|money|cash|currency|bank|wallet|piggy|vault|gold|crown|trophy|medal|diamond|tag|receipt|invoice/, "gold"], [/warning|alert|skull|virus|bug|fire|flame|siren|x-circle|danger|trend-down|chart-line-down|arrow-down/, "red"],
    [/trend-up|chart-line-up|check|seal|shield|plant|leaf|tree|arrow-up|recycle/, "green"], [/cpu|server|hard-drive|database|code|terminal|binary|robot|circuit|memory|router|network|wifi|antenna|satellite|cloud|globe|world|plug/, "blue"],
    [/lock|key|password|fingerprint|eye|detective|spy|incognito|mask/, "purple"], [/user|users|person|man|woman|baby|hand|heart|smiley/, "pink"], [/sun|lightning|bolt|lightbulb|bulb|star|sparkle/, "yellow"],
    [/rocket|airplane|car|truck|train|boat|bicycle|gas|drop/, "orange"]];
  const PALETA = ["teal", "blue", "purple", "orange", "green", "gold"];
  function corDe(id) { for (const [re, c] of CORES) if (re.test(id)) return c; let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0; return PALETA[Math.abs(h) % PALETA.length]; }

  // XHR funciona em file:// (render) e http (app); fetch não abre file://
  function getJSON(url) {
    return new Promise((res, rej) => {
      if (typeof XMLHttpRequest === "undefined") return rej(new Error("sem XHR"));
      const x = new XMLHttpRequest();
      x.open("GET", url, true);
      x.onload = () => { try { if (x.status && x.status >= 400) throw new Error("HTTP " + x.status); res(JSON.parse(x.responseText)); } catch (e) { rej(e); } };
      x.onerror = () => rej(new Error("falha ao carregar " + url));
      x.send();
    });
  }
})();
