# Adendo — Marca "Pet Shop Focinhos Amados" no Reels Studio

**Status:** especificação aprovada pelo Robert em 17/12/2026, pronta para implementar.
**Escopo:** tudo neste documento é **exclusivo do Pet Shop Focinhos Amados**. Não muda nada do Guru Investidor.

---

## 0. Regra de ouro: isolamento total

O Reels Studio passa a ter **duas marcas**: Guru Investidor (padrão, como hoje) e Focinhos Amados (nova).

1. **Nada do Guru muda.** Tema padrão continua `guru`, apresentador padrão continua o Guru 3D, voz e handle padrão continuam os mesmos. Jobs antigos sem o campo `marca` renderizam exatamente como antes.
2. **Nada do pet vaza para o Guru, e vice-versa.** O tema `focinhos`, o mascote e o cartão final do pet shop só aparecem quando a marca ativa é Focinhos Amados. O Guru nunca aparece em vídeo do pet shop.
3. **Código e arquivos do pet ficam em pastas próprias.** Sugestão:
   - `renderer/assets/marcas/focinhos-amados/` → logo, fotos reais, áudio do mascote (já tem `logo-oficial.webp` e `logo-1024.png`)
   - `renderer/templates/marcas/focinhos/` → mascote e qualquer JS/CSS que só o pet usa
   - Bloco `[data-theme="focinhos"]` em `themes.css` (igual ao bloco do Guru)
4. **Teste de regressão obrigatório** antes de cada merge: renderizar `examples/demo-job.json` (e um job Guru recente) e conferir que saiu igual.
5. **Limite de 1 GB do repositório continua valendo.** Fotos entram comprimidas (JPEG ~1080 px no lado maior, alvo ≤ 300 KB). Vídeos renderizados seguem a regra atual da branch `renders`.

---

## 1. Seletor de marca no app (PWA)

Um seletor simples no topo do app: **"Guru Investidor | Focinhos Amados"**. Trocar a marca aplica um *preset* (o usuário ainda pode mudar cada item à mão):

| Campo | Guru Investidor (hoje) | Focinhos Amados (novo) |
|---|---|---|
| `theme` | `guru` | `focinhos` |
| `avatar` | `auto` / `guru3d` | `focinho` (mascote, ver seção 3) |
| `voice` | `pt-BR-AntonioNeural` | `pt-BR-FranciscaNeural` (voz feminina e calorosa; a dona é a "tia Ju") |
| `handle` | o atual | `@petshopfocinhos` |
| `music` | atual | trilha alegre e leve (sem "epic") |
| `sfx` | `epic` | suave (latido curto, "pop", sininho) |
| cartão final | atual | cartão do pet shop (seção 4) |
| temas dos Shorts do dia | clima, mercado, livro… | temas do pet (seção 6) |
| cidade padrão | Contagem, BH | **Belo Horizonte (Nova Cintra)** |

- Gravar no job um campo novo: `"marca": "focinhos-amados"` (ausente = Guru, para compatibilidade).
- O validador (`renderer/run-jobs.mjs` e `pwa/app.js`) precisa aceitar `theme: "focinhos"`, `avatar: "focinho"` e `marca`.
- O assistente de IA do app (ação `configurar`) deve conhecer a marca nova.

---

## 2. Tema visual `focinhos`

Base: a **logomarca oficial** enviada pelo Robert em 17/12/2026 (fonte da verdade das cores) e a identidade do site em produção (`digitalrobertlima/focinhos-amados`, branch `v0.4.x`, `assets/css/app.css`).

### A logomarca oficial
Arquivos: `renderer/assets/marcas/focinhos-amados/logo-oficial.webp` (original, 2500 × 2500 px, fundo branco) e `logo-1024.png` (versão leve para o render).
O que tem nela: silhuetas pretas de um **cachorro sentado** (orelha caída, rabo enrolado para cima) e de um **gato** à frente dele; um **coração vermelho** à esquerda; dois **ramos de folhas verde-limão** com traço preto e espirais, formando um louro em volta; uma **faixa verde** com contorno preto e o texto branco **"Pet Shop / Focinhos Amados"** em fonte **arredondada e geométrica**; embaixo, em **cursiva preta**, o slogan *"Seu melhor amigo sendo bem tratado"*. Estilo geral: ilustração com traço preto à mão, aconchegante, nada "corporativo".
- O logo tem fundo branco (não é transparente). Para usar sobre cor, recortar o fundo ou colocar o logo dentro de um cartão branco arredondado.
- Nunca esticar, recolorir ou mudar o slogan.

### Tokens (cores medidas na logomarca oficial; copiar exatamente)
```css
[data-theme="focinhos"] {
  --verde: #039a47;        /* faixa do logo — cor principal (o site usa #029935, quase igual) */
  --verde-escuro: #01661f;
  --verde-noite: #013d14;  /* fundo do tom escuro */
  --folha: #a8be36;        /* verde-limão das folhas do louro — destaques e grafismos */
  --coracao: #c6302c;      /* vermelho do coração — usar pouco (carinho, "favorito") */
  --tinta: #221e20;        /* preto do traço e das silhuetas — contornos finos, slogan */
  --menta: #e9f9ee;        /* fundo do tom claro */
  --menta-2: #d3f3dd;
  --fundo: #f6fbf7;
  --texto: #10261a;
  --suave: #5b6e63;
  --sol: #f5b400;          /* destaque quente do site, usar raramente */
  --raio: 20px; --raio-g: 28px;
}
```
- **Contorno à mão:** o logo inteiro tem traço preto irregular. Reproduzir isso em detalhes do tema (sublinhados, setas, molduras de cartão com traço `--tinta` levemente tremido), o que liga os vídeos ao logo sem precisar mostrá-lo o tempo todo.
- **Fonte dos títulos:** arredondada e geométrica como a da faixa (Nunito 800–900 é a mais próxima entre as livres; testar também Fredoka). **Nenhuma das duas vem instalada hoje** (o renderer tem Caveat, Dancing Script, Fraunces, JetBrains Mono, Plus Jakarta Sans e Space Grotesk): adicionar em `renderer/scripts/setup-fonts.mjs` e `renderer/fonts/fonts.css` (Google Fonts, licença OFL). **Slogan e "assinaturas":** cursiva (Dancing Script, que já existe no projeto).
- Mapear para as variáveis que o renderer já usa (`--bg`, `--fg`, `--muted`, `--accent`, `--accent2`, `--card`, `--line`…), como o bloco `[data-theme="guru"]` faz.
- **Tom claro como padrão** (fundo menta/off-white, texto verde-noite): passa limpeza, que é o produto (banho). Tom escuro (verde-noite) opcional.
- **Forma:** cantos bem arredondados (`--raio`), cartões com sombra verde suave (`0 10px 30px -12px rgba(1,61,20,.28)`), nada de bordas pretas grossas (isso é do Guru).
- **Grafismos do tema:** folhas verde-limão do louro (com o traço preto e as espirais do logo), coração vermelho, patinhas, bolhas de sabão. Movimento leve (bolhas subindo, patinhas entrando), nunca agressivo.
- **Marca-texto** (`mark.hl`): pincel verde-menta com texto verde-noite.
- **Número grande** (`.stat`): verde com contorno verde-noite, sem a sombra dura do Guru.

---

## 3. O mascote no lugar do Guru

### Por quê (base científica)
- **Personagem recorrente é um dos ativos de marca mais fortes.** A System1 chama isso de *fluent device* e mostra que campanhas com personagem recorrente têm mais chance de gerar ganho de lucro e de participação de mercado; no banco de anúncios dos EUA, marcas com personagem memorável tiveram bem mais chance de tirar notas altas no indicador deles. Fonte: [System1 via LBBOnline](https://lbbonline.com/news/research-by-system1-shows-memorable-characters-in-ads-boost-chances-of-profit-by-30), [IPA](https://ipa.co.uk/news/new-evidence-on-tangible-value-of-creativity).
- **Regra de uso:** o mesmo personagem, sempre igual, em todo lugar (vídeo, Status, Instagram, cartão, site). A força vem da repetição. Ver [System1: Creating Memorable Characters](https://system1group.com/blog/creating-memorable-characters-in-advertising).
- **Design "fofo" com base em pesquisa:** traços de *baby schema* (cabeça grande, rosto redondo, olhos grandes, focinho curto) aumentam a percepção de fofura e a motivação de cuidado em adultos (Glocker et al., 2009, *Ethology*: [PDF](https://www.cceb.upenn.edu/csa/assets/user-content/documents/BabySchemainInfantFacesInducesCutenessPerceptionandMotivationforCaretakinginAdults.pdf)). O efeito também aparece com cães e gatos (Borgi et al., 2014, *Frontiers in Psychology*: [artigo](https://pmc.ncbi.nlm.nih.gov/articles/PMC4019884)).

### Quem é
- **Nome provisório: "Focinho"** (id `focinho`). *O nome final é decisão do Robert* — deixar fácil de trocar (uma constante).
- **Espécie:** cachorro, derivado da **silhueta do cachorro sentado do logo**. O gato do logo pode virar um coadjuvante numa fase futura (não agora).
- **Aparência:** a versão "viva" e colorida do cachorro do logo: sentado, **orelha caída e rabo enrolado para cima** (os dois traços que fazem a silhueta ser reconhecida). Pelagem clara e **visivelmente limpa e fofa** (é o "depois do banho"), cabeça grande em relação ao corpo, olhos grandes e brilhantes, focinho curto. **Bandana verde `#039a47`** no pescoço com um **coraçãozinho `#c6302c`**. Traço de contorno preto à mão, igual ao do logo. Pode ter uma toalhinha na cabeça em cenas de banho.
- **Personalidade:** alegre, carinhoso, um pouco desastrado, nunca sarcástico. Fala com o tutor, não com o cachorro.
- **Expressões mínimas:** feliz, falando (boca abre/fecha com a narração), surpreso, piscando, rabo abanando, "cheirando" (focinho mexe), coração subindo.

### Como construir (recomendação técnica, em fases)
1. **Fase 1 — mascote 2D em SVG** (rápido, combina com o motor HTML/CSS/SVG do renderer, renderiza rápido). Partes separadas (cabeça, orelhas, olhos, boca, rabo, corpo) animadas em função de `t`, com a boca sincronizada à amplitude do áudio da cena, como o Guru já faz. Seguir o mesmo contrato de `avatar` (`"avatar": "focinho"`) e o mesmo posicionamento do apresentador nas cenas.
2. **Fase 2 — mascote 3D** no estilo do Guru (`.glb` próprio + adaptação de `guru3d.js` para ler outro arquivo e outras regiões, como descrito em `docs/PERSONAGENS.md`).
- Se o arquivo/código do mascote não existir, o vídeo sai **sem apresentador** (nunca cair para o Guru numa peça do pet shop).

---

## 4. Cartão final e chamada (todos os vídeos do pet)

Últimos ~3 s de todo vídeo da marca:
- Logo, mascote acenando e **uma frase de oferta editável por job**, campo novo `"oferta"`, ex.: `"Vagas de 26/12 em diante"`. Vazio = não mostra.
- Chamada fixa: **"Chama no WhatsApp: (31) 98233-9672"** e **"focinhosamados.com.br"**.
- Endereço curto: **"Nova Cintra · BH"**. Horário: **"Seg a sáb · 13h30 às 20h"**.
- **Zona segura:** nenhum texto importante no terço de baixo nem colado no topo (no Instagram e no Status o botão/interface cobre essas áreas). Conferir com o guia oficial de zonas seguras de Reels do Meta.
- **Marca cedo, sem logo gigante no começo:** a pesquisa do Meta sobre Reels mostra que marca e mensagem nos primeiros 5 s ajudam ([Search Engine Land](https://searchengineland.com/meta-native-reels-ads-can-lift-purchase-intent-5-3x-465615)), mas abrir com logo grande ou texto pesado derrubou a taxa de clique numa análise de milhões de anúncios ([Advertising Week](https://advertisingweek.com/how-brands-can-unlock-the-power-of-story-reel-ads-on-meta/)). Solução: o **mascote** é a marca nos primeiros segundos; o logo fica pequeno num canto e grande só no cartão final.

---

## 5. Cena nova: foto real de fundo (`layout: "foto"`)

Hoje o renderer só usa imagem no satélite do clima. O pet shop precisa mostrar **cachorros de verdade** (é o que mais engaja no perfil: o reel real da Cristal teve 49 curtidas, enquanto 16 dos 24 últimos posts tiveram menos de 10).

- Campo `imagem`: caminho de arquivo dentro de `renderer/assets/marcas/focinhos-amados/fotos/` (ou URL da mesma origem). Liberar fora do modo avançado só para a marca Focinhos.
- Enviar foto pelo app: escolher da galeria do celular → o PWA comprime (≤ 300 KB, 1080 px) → sobe pela Contents API (mesmo token) → já fica disponível para o job.
- Visual: foto ocupando a tela com **Ken Burns lento** (zoom/pan suave em função de `t`), véu verde-noite leve embaixo do texto para legibilidade, legenda sincronizada por cima, mascote opcional num canto "comentando" a foto.
- Variações úteis: `antes-depois` (duas fotos com divisória deslizando) e `cliente-do-dia` (foto + nome do pet + selo "cliente real").
- **Permissão:** só usar foto de pet de cliente com autorização do tutor. O app pode mostrar um lembrete ao subir a foto.

Fotos reais já disponíveis no Instagram @petshopfocinhos para o primeiro lote: Cristal (reel de 30/09/2026), Zaya e Kyra (posts de 23/06/2026). O Robert/tia Ju mandam os arquivos originais.

---

## 6. Programação de conteúdo (o "Focinhos TV")

### Por quê
- **Frequência:** em 2,1 milhões de posts, postar 3–5 vezes por semana mais que dobrou o crescimento de seguidores em relação a 1–2 vezes ([Buffer](https://buffer.com/resources/how-often-to-post-on-instagram/)). O Reels Studio resolve justamente o volume.
- **Conta pequena alcança pouco no começo** (mediana de ~33 pessoas por post em contas de até 1 mil seguidores, [Buffer](https://buffer.com/resources/instagram-engagement-rate/)). Por isso o **Status do WhatsApp da tia Ju** é o canal nº 1 (quem salvou o número dela são clientes e vizinhos), e o Instagram cresce junto, usando **"Reels de teste"**, que mostram o vídeo primeiro para quem não segue o perfil ([Instagram](https://creators.instagram.com/blog/instagram-trial-reels)).
- **Originalidade:** o Instagram tira das recomendações quem só reposta conteúdo dos outros ([Instagram](https://creators.instagram.com/recommendations-and-originality)). Vídeo feito aqui é original. Nunca reaproveitar vídeo de outros perfis.

### Shorts do dia — versão pet (aba "Shorts do dia" com a marca Focinhos)
Temas fixos, cidade **Belo Horizonte**:
| Tema id | O que é | Layouts |
|---|---|---|
| `clima-pet` | Previsão de hoje em BH + 1 cuidado com o pet ligado ao clima (calor, chuva, frio) | `previsao` / `mapa-tempo` + `step-list` |
| `dica` | Uma dica curta de cuidado, com o mascote | `hook-title` + `step-list` |
| `mito-fato` | Um mito comum sobre banho/tosa/higiene | `comparison-cards` (modo `mito-fato`) |
| `agenda` | Vagas da semana e Táxi Dog | `hook-title` + `big-stat` + cartão final com `oferta` |
| `cliente` | Cliente do dia (foto real autorizada) | `foto` / `cliente-do-dia` |

### Grade semanal sugerida
| Dia | Peça |
|---|---|
| Segunda | Mito ou fato |
| Terça | Antes e depois (fotos reais) |
| Quarta | Dica do Focinho |
| Quinta | Táxi Dog / bastidores |
| Sexta | Cliente da semana (foto real) |
| Sábado | Agenda da semana / vagas |
| Todo dia | Clima Pet BH (Status do WhatsApp) |

### Primeiro lote (prioridade: semana pós-Natal, 26/12 a 02/01)
1. **Calor em BH: 3 cuidados com o pet** (`clima-pet`).
2. **Mito ou fato: dar banho demais faz mal?**
3. **Fogos de Réveillon: como deixar seu cão mais tranquilo** — postar entre 28 e 30/12.
4. **Táxi Dog: a gente busca, dá banho e leva.**
5. **De quanto em quanto tempo o cachorro deve tomar banho?**
Todos com `"oferta": "Vagas de 26/12 em diante"` no cartão final.
Dias de atendimento da semana pós-Natal: **26, 28, 29 e 30/12 e 02/01** (não abre domingo, 31/12 nem 01/01).

### Regras de conteúdo (obrigatórias)
- **Saúde:** toda dica de saúde/comportamento precisa de **fonte veterinária** (ex.: CFMV, WSAVA, AVMA, RSPCA, faculdades de veterinária). Sem fonte, não entra. Nada de diagnóstico, remédio ou dose.
- **Escassez só verdadeira:** frases como "agenda quase lotada" só quando for verdade.
- **Preço:** não citar preço. O processo real é: o tutor manda um vídeo do pet no WhatsApp e recebe o valor.
- **Tom:** carinhoso, simples, frases curtas. Público: tutores do bairro, muitos acima de 50 anos.

---

## 7. Roteirista (IA) — instruções para a marca Focinhos

Criar `docs/prompt-focinhos.md` (equivalente ao `prompt-shorts.md`) com:
- Quem fala: o mascote Focinho (voz Francisca) em 1ª pessoa, às vezes citando a "tia Ju".
- Estrutura de 20–40 s: **gancho com pergunta ou situação do dia a dia (0–3 s)** → 2–3 cenas de conteúdo → cartão final com oferta.
- Proibido: inventar números, inventar depoimento, usar foto de banco de imagem ou pet gerado por IA como se fosse cliente.
- Sempre gerar junto: legenda para Instagram (até ~5 hashtags locais, ex.: #PetShopBH #BanhoETosaBH #NovaCintra) e texto curto para o Status.

---

## 8. Ordem de entrega e critérios de pronto

**Fase 1 — urgente (meta: até 19/12/2026, para pegar a semana pós-Natal)**
- [x] Seletor de marca + preset Focinhos (seção 1), sem mudar nada do Guru.
- [x] Tema `focinhos` (seção 2).
- [x] Cartão final com `oferta` (seção 4).
- [x] Layout `foto` com upload pela galeria (seção 5).
- [x] Mascote 2D básico: aparece, pisca, fala (boca), abana o rabo (seção 3, fase 1).
- [ ] 3 primeiros vídeos do lote renderizados e conferidos no celular.
- [x] Regressão: job Guru renderiza igual a antes (`node renderer/scripts/regressao.mjs conferir`).

**Notas da implementação da Fase 1 (17/12/2026)**
- O vídeo de calor do primeiro lote não mostra a previsão do dia: gravado antes e postado depois, o número ficaria errado. A previsão diária entra nos Shorts do dia pet (Fase 2).
- O vídeo de banho diz "depende" (pelagem, rotina e pele), sem número fixo: as fontes veterinárias não têm uma regra única.
- Fontes de cada dica ficam no campo `fontes` de cada pauta em `pwa/biblioteca-focinhos.json` e dos jobs em `examples/focinhos/`.

**17/12/2026 (tarde):** segunda mascote, a **Lessie** (cachorrinha creme de lacinho rosa, voz Ava); o Focinho passou a falar com a voz do Antonio. `"avatar": "focinho" | "lessie"`. Na Galeria, cada vídeo tem "📝 Editar este roteiro" e "📋 Copiar roteiro". Estratégia de Natal: oferta "Ainda tem horário antes do Natal" (verdade: agenda com espaço todos os dias).

**Fase 2**
- [ ] Shorts do dia versão pet + grade semanal.
- [x] `docs/prompt-focinhos.md` (botão "🐶 Copiar: roteirista do pet shop" no Roteiro, na marca Focinhos).
- [ ] Variações `antes-depois` e `cliente-do-dia`.
- [ ] Mascote com todas as expressões.

**Fase 3**
- [ ] Mascote 3D (.glb) e gato coadjuvante.

---

## 9. Decisões que são do Robert (já com padrão, para não travar)
| Decisão | Padrão usado até ele decidir |
|---|---|
| Nome do mascote | "Focinho" |
| Voz | Francisca (fem.) |
| Só cachorro ou cachorro + gato | Só cachorro na fase 1 |
| Logo | Resolvido: logomarca oficial em alta já está no repositório |

---

## 10. Contexto de negócio (para quem implementa)
- Pet shop de banho e tosa no 2º piso, Av. Padre José Maurício, 572, Nova Cintra, BH. Atende seg a sáb, 13h30–20h. A dona trabalha quase sempre sozinha (até 2 cães ao mesmo tempo).
- Agendamento: site `focinhosamados.com.br/agendar.html` ou WhatsApp (31) 98233-9672.
- Objetivo imediato: encher a agenda da semana pós-Natal sem verba de anúncio. Há uma campanha paga montada como rascunho no Meta Ads, parada por falta de verba.
- O Instagram @petshopfocinhos é postado pela dona, sem conhecimento de design: o Reels Studio vai ser a "agência" dela.
