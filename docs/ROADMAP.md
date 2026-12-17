# Reels Studio — Roadmap "extraordinário"

Objetivo: transformar o Reels Studio de "narrador de slides" em um **estúdio de vídeos didáticos únicos**,
com ilustrações 3D, apresentador que aponta e gesticula, 10 estilos visuais e render em massa — tudo grátis,
sem servidor próprio, comandado pelo celular.

## Base científica (o porquê de cada decisão)

| Princípio | O que diz a pesquisa | Como vira recurso no app |
|---|---|---|
| Multimídia (Mayer) | Aprende-se melhor com palavras **e** imagens do que só com palavras | Toda cena tem uma imagem que **explica** (objeto 3D, gráfico, fluxo), não só texto |
| Coerência | Material decorativo/irrelevante atrapalha | Fundo 3D discreto atrás do conteúdo; 1 ideia por cena; IA proibida de "encher" |
| Sinalização | Destacar o essencial ajuda a organizar | Palavra-chave destacada, ponteiro do apresentador, câmera que aproxima o objeto citado |
| Contiguidade temporal | Imagem e fala ao mesmo tempo, não uma depois da outra | Ação do objeto (cofre abre) sincronizada com a frase da narração |
| Segmentação | Blocos curtos e bem delimitados | Cenas de 4–8 s com transição marcada e contador de cena |
| Modalidade / redundância | Gráfico + narração > gráfico + texto longo na tela | Tela com manchete curta; o texto completo vai na voz (legenda opcional) |
| Personalização | Linguagem de conversa ("você") rende mais que formal | IA roteirista escreve em 2ª pessoa, tom de conversa |
| Voz | Voz humana/natural > voz robótica | Vozes neurais; prévia "ouvir voz real" |
| Incorporação (embodiment) | Agente com gestos, olhar e expressão faz aprender mais fundo; **apontar para o item citado** é o ingrediente ativo | Avatar que **aponta** para o objeto/gráfico mencionado e olha para ele |
| Gancho de 3 s (retenção) | A decisão de continuar acontece nos primeiros ~3 s | Cena 1 sempre com movimento forte + pergunta/contraste concreto |

Fontes: Mayer, *Research-Based Principles for Designing Multimedia Instruction* (UNH);
lista dos 12 princípios (NUS Medicine, 2025); Mayer et al. sobre gestos de apontar em agentes pedagógicos (2020);
meta-análise de agentes pedagógicos no *Cambridge Handbook of Multimedia Learning* (efeito g=.45 em transferência);
estudo de 2023 sobre apontar/olhar de agentes (retenção e transferência maiores);
"Hook Engineering: the first 3 seconds" (2026). Links ao final.

## Status (05/12/2026)
Todas as 7 fases entregues e testadas com render real. Próximas ideias: mais objetos com ações próprias, cenários 3D por cena, avatares extras.

## Fases

| # | Fase | Entrega | Pronto quando |
|---|---|---|---|
| 1 | **Render em massa** | Cada vídeo da fila vira um job paralelo no GitHub (até 20 ao mesmo tempo, grátis em repo público) e uma etapa final publica todos | 4 vídeos enviados juntos terminam no tempo de 1 |
| 2 | **Cenas ilustradas (2D papel/colagem)** | Layout `ilustracao` com biblioteca de ilustrações vetoriais estilo papel recortado (cofre, banco, gerente, carteira, cofrinho, cadeado, celular, gráfico, moedas, casa, documento, foguete…) e **ações** (abrir, cair, subir, crescer, trancar, chover moedas) sincronizadas com a fala. 2D = render rápido; o 3D fica no fundo dos temas Bitcoin e Prisma | A IA pede "cofre abrindo" e o vídeo mostra o cofre abrindo enquanto a voz fala |
| 3 | **Vídeos únicos** | Motor de variação com semente por vídeo: composição, câmera, transições, tratamento do título; novos layouts (linha do tempo, ranking, citação, gráfico de velas, contador) | Dois vídeos com o mesmo tema visual não parecem o mesmo vídeo |
| 4 | **10 estilos** | 4 temas novos com identidade própria (total 10) | Cada tema muda forma, tipografia, movimento e 3D — não só cor |
| 5 | **Mais vozes** | Vozes multilíngues da Microsoft com amostras no app | Você escolhe ouvindo |
| 6 | **Apresentador (boneco de papel articulado)** | Personagem original 2D, com boca sincronizada pela energia da voz, piscadas, respiração, **gestos de apontar** para o objeto da cena, contar nos dedos, braços abertos no gancho | Ele aponta para o cofre quando a voz fala do cofre |
| 7 | **IA roteirista 2.0 + verificação** | Prompt com os princípios acima e os novos campos (objeto, ação, gesto); app com os novos campos; renders reais de teste | Roteiro colado → vídeo didático pronto, sem ajuste manual |

## Futuro: Guru Investidor TV (programação semanal)
Transformar o estúdio numa grade de TV: um programa por dia da semana, cada um com o seu apresentador (Guru, Marina, Bia, Lia), mais os Shorts do dia, gerados sozinhos pela IA da VPS. Plano completo: [PROGRAMACAO.md](PROGRAMACAO.md).

## Fora do escopo (e por quê)
- Vozes "clonadas"/ElevenLabs: exigem conta e chave; podem entrar depois como opção.
- Servidor próprio (Oracle): os 20 jobs paralelos gratuitos do GitHub rendem mais que 2 núcleos ARM e não exigem manutenção.
- Avatares realistas (deepfake/vídeo humano): pesados, sem modelo livre que rode sem GPU; o personagem estilizado cumpre o papel pedagógico (gesto + olhar) que a pesquisa aponta.

## Marcas
- **Pet Shop Focinhos Amados** (exclusivo do pet shop, isolado do Guru): [PET-SHOP-FOCINHOS-AMADOS.md](PET-SHOP-FOCINHOS-AMADOS.md)

## Links
- https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf
- https://medicine.nus.edu.sg/medixperience/scholarly-article/mayers-12-principles-of-multimedia-instruction/
- https://moodle2.units.it/pluginfile.php/317864/mod_resource/content/1/MAYER%202020.pdf
- https://resolve.cambridge.org/core/books/cambridge-handbook-of-multimedia-learning/multimedia-learning-with-animated-pedagogical-agents/B629E8948494D949DB818B4AB31F3B4F
- https://eld.bl.uk/catalog/100175079339_0x000001
- https://dev.to/bulkdl/hook-engineering-the-science-of-the-first-3-seconds-in-short-form-video-2026-2jp9
- https://docs.github.com/en/actions/reference/limits
