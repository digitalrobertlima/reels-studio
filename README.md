# Reels Studio

Gerador de **vídeos verticais narrados em português** (1080×1920, 9:16, até ~60 s).
Você escreve o roteiro no celular, o GitHub Actions narra, anima e codifica o MP4, e o vídeo
aparece na galeria do app pronto para baixar ou compartilhar.

- **Sem servidor**: o app é um PWA estático no GitHub Pages; o render roda no GitHub Actions.
- **Animações só com HTML, CSS e SVG**, capturadas quadro a quadro (30 fps) com Playwright.
- **Narração neural** (edge-tts) com **fallback offline** (Piper) — a voz nunca muda no meio do vídeo.
- **4 temas** × **5 layouts de cena**, legendas sincronizadas, trilha com auto-ducking.

---

## Ativação (uma vez só, ~5 minutos)

### 1. Ligar o GitHub Pages
1. No repositório: **Settings → Pages**.
2. Em *Build and deployment → Source*, escolha **GitHub Actions**.
3. Vá em **Actions → deploy-pwa → Run workflow** (botão à direita) e espere ficar verde (~1 min).

O app fica em: `https://<seu-usuario>.github.io/reels-studio/`

### 2. Criar o token (fica só no seu celular)
1. GitHub → foto do perfil → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. **Repository access**: *Only select repositories* → `reels-studio`.
3. **Permissions → Repository permissions**:
   - **Contents**: *Read and write* (para enviar o roteiro)
   - **Actions**: *Read-only* (para acompanhar o progresso)
4. Gere e copie (começa com `github_pat_`).

### 3. Primeiro vídeo
1. Abra o app no Chrome do celular → menu ⋮ → **Instalar app** (ou "Adicionar à tela inicial").
2. Na engrenagem ⚙: repositório `seu-usuario/reels-studio` + token → **Testar** → **Salvar**.
3. Cole um texto em **Texto corrido → Dividir em cenas**, ajuste os layouts, toque **▶ Preview** e depois **Renderizar**.
4. Acompanhe na aba **Renders** (~4–8 min por vídeo de 60 s). Quando terminar, ele aparece na **Galeria**.

---

## Como funciona

```
PWA (celular)
  │  PUT jobs/job_<timestamp>.json   (Contents API, token do usuário)
  ▼
push na main ──► render-video.yml
                   ├─ tts_engine.py  → um áudio por cena, timeline em amostras (48 kHz)
                   ├─ capture.js     → __seekTo(t) quadro a quadro → stdin do FFmpeg
                   │                   H.264 + AAC, música com sidechaincompress
                   ├─ branch `renders` (reescrita a cada vez: só os últimos 15 vídeos existem)
                   └─ deploy-pwa.yml → GitHub Pages (PWA + templates + vídeos)
```

### Decisões que evitam armadilhas
| Problema | Solução aqui |
|---|---|
| Commits com `GITHUB_TOKEN` não disparam o Pages | O site é publicado com `actions/deploy-pages` |
| Apagar vídeo não diminui o repositório (histórico) | Branch `renders` órfã, recriada com force-push |
| edge-tts devolve 403 em IPs de datacenter | Retry exponencial; se falhar, **o vídeo inteiro** vai para o Piper |
| Release assets sem CORS (download/share falham) | Vídeos servidos pelo Pages, mesma origem do app |
| Animação dependente do relógio real | Tudo é função de `t`; CSS animations congeladas via `document.getAnimations()` |
| Fila: o GitHub cancela execuções pendentes | Cada execução processa todos os jobs ainda sem resultado |

---

## Roteiro (formato do job)

O app gera isso para você, mas dá para escrever à mão (`examples/demo-job.json`):

```jsonc
{
  "title": "Por que o pastel estoura",
  "theme": "brutalist-tech",          // brutalist-tech | editorial-luxury | cyber-data | kinetic-impact
  "voice": "pt-BR-AntonioNeural",     // ou pt-BR-FranciscaNeural, pt-BR-ThalitaMultilingualNeural
  "rate": "+6%", "pause_ms": 250, "music": "auto", "subtitles": true, "handle": "@seuperfil",
  "scenes": [
    { "text": "narração da cena", "layout": "hook-title", "title": "Por que o pastel *estoura*?", "badge": "Ciência" },
    { "text": "...", "layout": "big-stat", "value": 70, "suffix": "%", "label": "vêm de *ar preso*" },
    { "text": "...", "layout": "comparison-cards", "mode": "mito-fato", "left": {"title": "..."}, "right": {"title": "..."} },
    { "text": "...", "layout": "step-list", "title": "Como evitar", "steps": ["...", "...", "..."] },
    { "text": "...", "layout": "svg-diagram", "title": "...", "nodes": ["...", "...", "..."] }
  ]
}
```

- `*palavra*` vira destaque animado (marca-texto) nos títulos e textos.
- `mode` do comparativo: `mito-fato`, `antes-depois` ou `vs`.
- Até 6 passos e 5 etapas de diagrama por cena.

## Opcionais

- **Trilha sonora**: coloque arquivos em `renderer/assets/music/` (veja o README da pasta).
- **Telegram**: crie os secrets `TELEGRAM_BOT_TOKEN` e `TELEGRAM_CHAT_ID` (Settings → Secrets → Actions) e cada vídeo pronto chega no seu chat.
- **Forçar motor de voz**: variável de repositório `TTS_ENGINE` = `edge` ou `piper` (padrão `auto`).
- **Vozes Google Gemini** (mais humanas, grátis): secret `GEMINI_API_KEY` (chave do aistudio.google.com/apikey). Sem a chave, a voz Gemini escolhida vira a neural do mesmo gênero.
- **Ilustração do gancho por IA**: secrets `CF_ACCOUNT_ID` + `CF_API_TOKEN` (Cloudflare Workers AI, modelo FLUX, cota grátis diária). Sem eles, o gancho usa o título e as ilustrações do app.

## Rodar localmente

```bash
cd renderer && npm install && npx playwright install chromium
pip install "edge-tts>=7.3.0" piper-tts
node run-jobs.mjs --job ../examples/demo-job.json --out ../out            # voz real
node run-jobs.mjs --job ../examples/demo-job.json --out ../out --engine silent   # sem voz (teste visual)

bash scripts/build-site.sh _site && python3 -m http.server -d _site 8000   # PWA em localhost:8000
```

## Limites
- Repositório **público** (exigência do Pages no plano gratuito): roteiros em `jobs/` e vídeos ficam públicos.
- GitHub Pages: até 1 GB publicado e ~100 GB/mês de banda — 15 vídeos de 60 s ficam bem abaixo disso.
- O Piper não tem voz feminina pt-BR oficial: no fallback, todas as vozes viram `pt_BR-faber-medium`.
- edge-tts usa um serviço não oficial da Microsoft; pode mudar ou ficar indisponível (por isso o fallback).


## Efeitos sonoros

Cada vídeo ganha efeitos de impacto **sintetizados pelo FFmpeg** (sem baixar nada, sem direitos autorais):
`boom` (impacto grave), `whoosh` (transição), `riser` (subida de tensão antes de um número) e `tick` (itens de lista).
Eles entram automaticamente conforme o layout de cada cena. No app: **Efeitos sonoros** → Épicos, Suaves ou Sem efeitos.
No job: `"sfx": "epic" | "soft" | "none"`; para silenciar uma cena só: `"sfx": "none"` dentro da cena.

## Tema Bitcoin (`crypto-epic`)

Identidade visual do canal: preto profundo, laranja Bitcoin (#F7931A) e ouro metálico; moeda ₿ gigante
girando ao fundo, grade hexagonal, poeira dourada subindo e uma corrente de blocos no rodapé. É o tema
padrão do app. Trilha automática desse tema busca músicas épicas/cinemáticas (clima `crypto-`).

## 3D (Three.js) e tema Prisma

`renderer/templates/gl3d.js` desenha uma camada 3D atrás do conteúdo, sincronizada quadro a quadro (função pura de t):
- **Bitcoin** (`crypto-epic`): moeda ₿ de ouro 3D que gira a cada troca de cena, blocos da blockchain orbitando e poeira dourada.
- **Prisma** (`prism-dream`): diamante iridescente com dispersão (arco-íris), anel cromado e bolhas de vidro sobre aurora pastel; cartões em Liquid Glass.
No GitHub Actions o WebGL roda por software (SwiftShader); o render fica ~2-3x mais lento nesses temas (60 s de vídeo ≈ 8-12 min).

## Versão 2 — estúdio didático (dez/2026)

Veja o plano completo e a base científica em [`docs/ROADMAP.md`](docs/ROADMAP.md).

| Recurso | Como usar |
|---|---|
| **Render em paralelo** | Mande vários roteiros: cada um renderiza numa máquina própria (até 20 ao mesmo tempo). |
| **Ilustrações de papel** (157 objetos) | Cena "Ilustração": escolha o objeto (cofre, impressora, gerente, btc…) e a ação (abrir, imprimir, apontar…). |
| **Apresentador Nino/Nina** | "Apresentador: Automático" — acena, explica e aponta para o objeto citado; boca sincronizada com a voz. |
| **Vídeos únicos** | Cada vídeo sorteia transições, câmera, composição e cores. Botão "🎲 Sortear outro visual" muda a combinação. |
| **10 estilos** | Bitcoin, Prisma, Papel, Synthwave, Jornal, Suíço, Cyber Data, Kinetic, Brutalist, Editorial. |
| **10 tipos de cena** | Título, Número, Comparativo, Passos, Diagrama, Ilustração, Linha do tempo, Ranking, Citação, Quiz. |
| **13 vozes** | 3 brasileiras + 10 multilíngues (ouça antes no "▶ ouvir voz real"). |
| **IA roteirista 2.0** | Uma IA para cada formato: cole [`docs/prompt-shorts.md`](docs/prompt-shorts.md) (Shorts verticais) ou [`docs/prompt-video-longo.md`](docs/prompt-video-longo.md) (vídeo longo 16:9) nas instruções de um Projeto no Claude (ou GPT/Gem) e cole o JSON que ela devolver no app. No app: Roteiro → *🤖 Instruções da IA roteirista* → copiar. |

## Versão 3 — explica como o NotebookLM (dez/2026)

| Recurso | Como funciona |
|---|---|
| **Diagrama vivo** (`"layout": "processo"`) | Um único desenho fica na tela e se constrói peça por peça **na palavra exata** em que a voz fala (rótulos, setas de força/pressão, calor, rachadura, número, encher/esvaziar, trocar objeto, certo/errado…). Bases: domo, pote, barras, linha, corrente ou qualquer objeto. |
| **Sincronia por palavra** | O motor de voz devolve o instante de cada palavra; legendas, ações das ilustrações e etapas do diagrama usam esse tempo. |
| **Modo foco** | Em cena de dado/explicação o fundo se acalma sozinho (enfeites, motivos e 3D somem); nos momentos leves o visual completo volta. Forçar: `"foco": "alto" \| "medio" \| "baixo"`. |
| **Estilo Caderno** | Papel creme, 3 cores, legenda manuscrita, sem enfeites — para vídeos muito explicativos. Nos outros estilos o diagrama vai para um quadro de papel (contraste garantido). |
| **Roteirista v3** | [`docs/prompt-shorts.md`](docs/prompt-shorts.md) e [`docs/prompt-video-longo.md`](docs/prompt-video-longo.md) ensinam a IA a escrever diagramas vivos com as palavras-gatilho. |

Créditos: ícones [Phosphor](https://phosphoricons.com) (MIT) · logos de moedas [cryptocurrency-icons](https://github.com/spothq/cryptocurrency-icons) (CC0) · [Three.js](https://threejs.org) (MIT) · músicas do [Openverse](https://openverse.org) (CC0/domínio público) ou compostas pelo próprio sistema.


## Recursos avançados (chaves de API) — desligados por padrão

No app, em ⚙ há o botão **Recursos avançados**. Desligado: vozes Gemini e imagens em aquarela ficam escondidas e são ignoradas (o job vai com `avancado:false`). Para ligar no futuro: crie os segredos `GEMINI_API_KEY` (e `CF_ACCOUNT_ID` + `CF_API_TOKEN` para imagens) no GitHub e marque o botão.

## Pesquisa e publicação (versão 4)

| Recurso | Como funciona |
|---|---|
| **Aba Pesquisa** | O app grava `pesquisas/req_<id>.json`; o workflow `pesquisa` busca no Google Notícias (RSS), Wikipédia e CoinGecko (sem chave) e grava `pesquisas/res_<id>.json`. O app mostra o resultado com fontes/datas e copia um *briefing* para a IA roteirista. Cada fonte falha sozinha, sem derrubar as outras. |
| **Dados ao vivo no render** | Tokens `{{bitcoin:preco_brl}}` no roteiro viram o valor real (CoinGecko) no momento do render, antes da narração. Reserva: `{{bitcoin:preco_brl\|500.000}}`. Em `big-stat`: `"value": "{{bitcoin:preco_usd}}"`. Sem dado e sem reserva, o job falha com mensagem clara (nunca sai `{{...}}` no vídeo). |
| **Painel Publicação** | Título (≤ 100 caracteres, 3 hashtags) e descrição (5 hashtags no fim) com contadores e avisos: tamanho, quantidade de hashtags, hashtag sem relação com o roteiro, promessa de ganho. Vêm do campo `youtube` do JSON da roteirista ou são gerados do roteiro. Ficam salvos em cada vídeo e podem ser copiados na galeria. |

## Estúdio 16:9 — vídeos longos para o YouTube (versão 5)

| Recurso | Como funciona |
|---|---|
| **Formato** | No app, em *Vídeo → Formato*, escolha **🖥️ Vídeo longo (16:9)**. No JSON: `"format": "16:9"`. Até 80 cenas. |
| **Estúdio + Guru 3D** | Palco 1920×1080 com parede, piso e holofote que segue o apresentador. As cenas aparecem num **telão**. O Guru 3D entra andando, vai até o telão nas explicações, aponta, volta para o centro e **atravessa o palco a cada capítulo** (o telão muda de lado). Caminhada procedural (pernas, braços, giro do corpo) — determinística. |
| **Capítulos** | `"capitulo": "Título"` na primeira cena de cada capítulo → cartão na tela, rótulo no topo e, depois do render, os capítulos com os minutos na descrição do YouTube (regras: começa em 00:00, ao menos 3, cada um ≥ 10 s). |
| **Render em paralelo** | `prep` (narração + dados ao vivo + imagens, uma vez) → `chunk` (o vídeo é dividido em pedaços de ~40 s, cada um numa máquina) → `assemble` (junta sem recodificar e mixa narração, trilha e efeitos). |
| **Onde fica o vídeo** | Nas **Releases** do GitHub (tag `videos`, arquivos até 2 GB), porque o Git bloqueia arquivos > 100 MB. A galeria do app toca e baixa de lá. |
| **Miniatura do YouTube** | 1280×720 gerada sozinha: fundo de raios, Guru grande apontando, título curto (`"thumb_text"`, 2 a 4 palavras, `*destaque*`). Botão "Miniatura do YouTube" no player. |
| **Efeitos sonoros** | Biblioteca sintetizada (sem direitos autorais): passos do Guru sincronizados com a caminhada, sino de capítulo, telão deslizando, pop/ding/baque/moedas nas ações dos diagramas, além de boom/whoosh/riser. Mixagem em memória (aguenta centenas de eventos). |
| **Roteiro automático** (avançado) | Aba Pesquisa → *✨ Vídeo completo com IA*: o workflow `roteiro` pesquisa o tema, a IA (Gemini, chave grátis `GEMINI_API_KEY`) escreve o roteiro com as regras do prompt do formato escolhido (`docs/prompt-shorts.md` ou `docs/prompt-video-longo.md`), valida e já manda renderizar. Sem a chave, o fluxo manual (colar o JSON da sua IA roteirista) continua igual. |

## Limite de armazenamento (v5.1)

O GitHub recomenda repositórios abaixo de 1 GB. O Reels Studio nunca passa disso:

- **Branch `renders`** (Shorts): máximo de 40 vídeos **e** 700 MB; ela é reescrita do zero a cada publicação, então o que é apagado some de verdade.
- **Vídeos longos 16:9** ficam nas Releases (fora do repositório): os 8 mais recentes, no máximo 3 GB. O que sai da galeria é apagado da Release automaticamente.
- **No app**, aba Renders, o medidor **Armazenamento** mostra quanto do 1 GB está em uso. Com 950 MB ou mais, novos envios ficam bloqueados até a limpeza liberar espaço.
- Os limites ficam no começo de `.github/workflows/render-video.yml` (`KEEP_RENDERS`, `KEEP_LONG`, `MAX_RENDERS_MB`, `MAX_RELEASE_MB`).

## v6.2 — Intro épica e indicadores de mercado
- **Intro épica do Guru Investidor** (`renderer/templates/intro.js`): partículas douradas, raios de luz, medalhão do Guru com onda de choque, "GURU" em ouro com brilho, "INVESTIDOR" letra a letra, frase do canal e selo "Edição de <data>", saída com clarão. A trilha de cinema marca cada instante (riser, impacto, sinos, tambores). Vídeo longo: ligada por padrão, 4,2 s depois do gancho. Short: opcional, 1,9 s.
- **Indicadores de mercado** no layout "grafico" (campo "indicador"): média de 200 e de 50 dias (com cruz dourada/da morte), média de 200 semanas, Múltiplo de Mayer, capitulação (queda da máxima histórica com os fundos de cada ciclo), RSI, volatilidade e escala log — calculados com preços diários reais (Yahoo Finance). A pesquisa já traz os números de hoje.

## v6.1 — Registro histórico e trilha de cinema
- **Datas no vídeo:** tokens `{{hoje}}`, `{{data}}`, `{{data_curta}}`, `{{dia_semana}}`, `{{mes}}`, `{{ano}}`, `{{hora}}` viram o dia real (horário de Brasília) na hora do render. Toda cena com dado ao vivo e todo gráfico ganham o selo "dados de 07/12/2026 · 16h" na tela.
- **Trilha de cinema adaptativa** (`renderer/score.mjs`): composta para cada vídeo, sem direitos autorais — cordas em tom menor com filtro que abre na emoção, coral nos picos, baixo pulsante, tambores graves, riser + impacto nos capítulos e revelações (gráfico, big-stat, ranking), final grandioso com cauda de reverberação.
- **Mixagem:** voz com tratamento de estúdio (EQ, compressão), loudness do YouTube (−14 LUFS), música abaixa ~10 dB quando o narrador fala e "respira" nas pausas; os efeitos não duplicam os impactos da trilha.

## v6 — "Guru Cinema", dados reais, cortes e conexões de IA

- **Gráfico com dados reais** (`"layout": "grafico"`, `"serie"`, `"periodo"`): Bitcoin e cripto (CoinGecko/Yahoo), Selic, IPCA, CDI (Banco Central), dólar, euro, Ibovespa, S&P 500, Nasdaq, ouro, petróleo e ações da B3. A linha é desenhada com a voz, com máxima, mínima, marcos, variação e fonte.
- **Direção visual baseada em evidência** (docs/ROADMAP-design.md): Guru só aponta (sem balançar os braços), câmera que se move só quando surge informação nova, enfeites discretos, apresentador recua nos momentos de foco, todos os temas nas cores do Guru, Guru 2D redesenhado.
- **✂️ Vídeo longo + 5 Shorts**: no Roteiro, com o formato Vídeo longo, ligue "Gerar também 5 Shorts". O app recorta um Short por capítulo (gancho → conteúdo → chamada para o vídeo completo) e manda os 6 vídeos juntos. No YouTube Studio, em cada Short, escolha o vídeo longo em **Vídeo relacionado**.
- **Conexões de IA** (docs/IA-PROPRIA.md): seu servidor (VPS), Ollama Cloud, Claude, ChatGPT e Gemini, com reserva automática.
- **Atalhos de pesquisa** do dia a dia (Bitcoin 24 h/7 d/30 d/6 m/1 a, cripto, dólar, euro, Selic, IPCA, Ibovespa, bolsa americana, Petrobras, Vale, ouro, petróleo e resumo do mercado), cada um com o gráfico real sugerido no briefing.
- **Vídeo longo toca no app**: além do arquivo completo (Releases, para baixar e postar), sai uma versão leve servida pelo próprio site.

## v6.3 — Fila e histórico de pesquisas
- Na aba **Pesquisa**, cada atalho/tema entra numa **fila** (pode tocar vários seguidos); o GitHub responde todos.
- A lista **🗂️ Fila e histórico** mostra o estado (⏫ enviando, ⏳ pesquisando, ✅ pronta, ⚠️ falhou) e permite **Abrir** ou **Copiar briefing** a qualquer hora.
- As **40 pesquisas mais recentes** ficam guardadas no repositório (`pesquisas/`, com `indice.json`) e aparecem em qualquer aparelho. As antigas são apagadas sozinhas (`scripts/pesquisa-limpar.mjs`, ordenando pela hora de criação).

## v6.4 — Mercado AO VIVO (livro de ordens com bonequinhos) + ⚡ Livro agora + 🌍 24 h + macro + livro
- **Aba "Ao vivo"** no app: o celular lê o livro de ordens e os negócios **direto da corretora** (Binance BTC/USDT, Binance BTC/BRL ou Kraken BTC/USD — sem servidor) e o mesmo motor dos vídeos desenha tudo, a ~30 quadros por segundo:
  - escada de faixas de preço: acima, a galera segurando ₿ para **vender**; abaixo, segurando dinheiro para **comprar** (cada bonequinho = uma quantidade fixa de BTC);
  - ordem nova → chega gente andando; ordem cancelada → vão embora; quando o preço muda de faixa, a escada desliza;
  - cada segundo de negócios vira um **aperto de mão** na faixa do preço (verde = comprador com pressa, vermelho = vendedor com pressa);
  - carimbos: 🧱 NOVO PAREDÃO, 💨 SUMIU (paredão cancelado = possível blefe), 💥 ROMPEU, 🐋 BALEIA;
  - rodapé: quem fechou negócio com pressa nos **últimos 30 minutos** (barras por minuto);
  - **Guru 3D** comenta em balões (🔊 "Voz do Guru" lê em voz alta).
- **⚡ Livro agora (60 s)**: grava 60 s do livro de verdade e manda virar Short narrado (texto montado por regras com os números da gravação, sem IA).
- **🌍 24 h + macro + livro**: grava 45 s do livro; a IA escreve a parte das últimas 24 h e do macro, e o livro gravado entra no fim (Short ou vídeo longo).
- Também pelo GitHub (sem celular): Actions → **livro-agora** → Run workflow (tipo `livro` ou `macro`).
- Código: `renderer/templates/live.js` (layout `aovivo`), `pwa/livefeed.js` (corretoras, gravação, narração), `scripts/livro-agora.mjs`.

## v6.5 — Jornal do tempo real + 5 Shorts do dia
- **Jornal do tempo** (layouts `mapa-tempo`, `satelite`, `previsao`): mapa real do Brasil (estados do IBGE) pintado pela máxima / chance de chuva / vento de cada capital (Open-Meteo), com ícones animados e alertas em vermelho; **imagem real de satélite** (NASA GIBS: GOES-16 infravermelho a cada 10 min, ou cor real do VIIRS); previsão de 5 dias de qualquer cidade. Clima explicado com "processo" vira jornal do tempo automaticamente.
- **📅 5 Shorts do dia** (aba Pesquisa): um toque gera 5 vídeos verticais de 30–60 s com os números reais do dia — 🌦️ tempo, 💵 dólar/Bitcoin/bolsa, 📖 livro do Bitcoin ao vivo, 📰 3 notícias do dia, 💰 quanto rende o dinheiro. Sem IA. Opção de fazer sozinho todo dia às 6h40 (`diario/config.json` → `"auto": true`). Workflow `shorts-do-dia`.

## v6.6 — Apresentadoras 3D (Three.js) + quadro das capitais
- Três apresentadoras 3D feitas 100% em código (`renderer/templates/presenter3d.js`): **Marina** (jornalista morena), **Bia** (social, elegante) e **Lia** (jovem, cachos). Piscam, mexem a boca com a voz, sobem as sobrancelhas, gesticulam enquanto falam, apontam para o conteúdo e acenam. No app: Apresentador → "Marina 3D · jornalista", "Bia 3D · social" ou "Lia 3D · jovem" (a voz vira a **Ava**).
- O Short do tempo dos "5 do dia" é apresentado pela Marina, com o mapa do Brasil, o quadro das **principais capitais** (layout `capitais`) e a previsão da sua cidade (até 2, ex.: "Contagem, Belo Horizonte").

## v6.7 — Notícias explicadas, período dos gráficos e "quando vai postar"
- Notícias: **1 vídeo por notícia** (3 vídeos), explicado de forma simples para qualquer pessoa (com IA conectada; sem IA, usa os fatos da matéria).
- Gráficos com período à escolha: **24 horas, 7 dias, 30 dias, desde o início do ano, 1 ano, 5 anos, máximo** (editor e Shorts do dia).
- **Quando vai postar**: agora / hoje à noite (o tempo fala de amanhã) / amanhã cedo (tudo com a data de amanhã).
- Números como "3.780,70" no big-stat não viram mais "0".
- Plano da programação semanal tipo TV: [docs/PROGRAMACAO.md](docs/PROGRAMACAO.md).

## v6.8 — Apresentadoras em VRM (bonitas, rosto de verdade, gestos calmos)
- As apresentadoras agora usam modelos **VRM** (o formato dos VTubers), com `@pixiv/three-vrm`: boca com as vogais A-E-I-O-U, piscar, sorriso leve, cabelo e roupa com física, olhar para a câmera. Braços em repouso; a mão só sobe nas ênfases fortes e aponta quando o roteiro pede.
- Modelo padrão: `renderer/templates/models/apresentadora.vrm` (amostra da pixiv, uso comercial e modificação liberados), com cabelo, pele e roupa trocados para cada uma.
- Para cada apresentadora ter rosto, cabelo e roupa próprios: crie no **VRoid Studio** (grátis), exporte em VRM e coloque em `renderer/templates/models/` como `marina.vrm`, `bia.vrm` ou `lia.vrm`. O app usa sozinho.

## 🎙️ Texto para voz (v6.9)
No Roteiro, toque no microfone (canto de cima). Cole o texto, escolha a voz e a velocidade, toque em **Gerar voz**. O GitHub gera um mp3 com a voz neural (edge-tts, textos de até 30 mil caracteres, volume nivelado) e o app mostra o player, o botão **Baixar mp3** e **Compartilhar**. Ficam guardadas as 20 vozes mais recentes. Arquivos: `scripts/texto-voz.py`, `.github/workflows/texto-voz.yml`, pasta `voz/`.

## 🐶 v7.0 — Segunda marca: Pet Shop Focinhos Amados (Fase 1)
Especificação: [`docs/PET-SHOP-FOCINHOS-AMADOS.md`](docs/PET-SHOP-FOCINHOS-AMADOS.md). **O Guru não muda nada**: job sem o campo `marca` renderiza exatamente como antes.
- **Seletor de marca no topo do app** (📈 Guru | 🐶 Focinhos). Cada marca tem o seu rascunho e o seu preset: tema `focinhos`, mascote **Focinho**, voz Francisca, `@petshopfocinhos`, trilha alegre própria e efeitos fofos. Gráficos, livro de ordens, tempo, Shorts do dia, Ao vivo e vídeo longo ficam só no Guru.
- **Tema `focinhos`** (cores medidas no logo, fonte Nunito, cartões arredondados com sombra verde, bolhas de sabão, louro do logo e patinhas) em `renderer/templates/themes.css`; o resto do pet em `renderer/templates/marcas/focinhos/`.
- **Mascote Focinho (2D, SVG)**: pisca, fala (boca na amplitude da voz), abana o rabo, mexe as orelhas, cheira e acena com a patinha. Nome numa constante (`NOME` em `focinhos.js`). `"avatar": "none"` = sem mascote (nunca cai para o Guru).
- **Cartão final automático** em todo vídeo do pet: logo, Focinho acenando, `"oferta"` (vazio = não aparece), WhatsApp (31) 98233-9672, focinhosamados.com.br, Nova Cintra · BH, seg a sáb 13h30 às 20h. A fala do cartão é editável (`"cartao_fala"`). Zona segura respeitada.
- **Cena `foto`** (só pet): foto real com Ken Burns lento e véu verde-noite. No app: cena "📷 Foto real do pet" → "Escolher foto da galeria" (comprime para ≤ 300 KB/1080 px e envia para `renderer/assets/marcas/focinhos-amados/fotos/`). Só com autorização do tutor: o repositório é público.
- **📚 Biblioteca** na aba Pesquisa: uma categoria por vez (revelação progressiva). No pet, cada pauta é um roteiro pronto com fontes veterinárias (`pwa/biblioteca-focinhos.json`).
- **IA roteirista do pet shop** (`docs/prompt-focinhos.md`): na marca Focinhos, Roteiro → "🤖 Instruções da IA roteirista" → "🐶 Copiar: roteirista do pet shop". Cole nas instruções de uma IA só do pet (Projeto no Claude, GPT ou Gem). O roteiro que ela devolve já traz a legenda do Instagram (até 5 hashtags, o limite do Instagram) e o texto do Status, que aparecem no cartão "Publicação (Instagram e Status)". Colar um roteiro do pet na marca Guru troca a marca sozinho (e o contrário pergunta antes).
- **Teste de regressão do Guru**: `node renderer/scripts/regressao.mjs conferir` compara 15 quadros (demo, Guru 2D, Guru 3D) e o validador de 187 jobs antigos com o gabarito `renderer/regressao-guru.json`. Rode antes de cada merge.

```json
{ "marca": "focinhos-amados", "oferta": "Vagas de 26/12 em diante", "scenes": [ { "text": "…", "layout": "hook-title", "title": "…" } ] }
```
