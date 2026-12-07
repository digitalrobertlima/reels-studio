# Roadmap de transformação visual (v6) — "Guru Cinema", baseado em evidência

Princípios (cada um com base científica):
- **Gesto que aponta, não que balança** — pedagogical agents: gestos de apontar específicos melhoram a aprendizagem (Li, Wang, Mayer & Liu, 2019); frequência alta de gestos tem efeito conflitante.
- **Sem detalhes sedutores** — enfeites e animações decorativas reduzem memória e compreensão (Rey 2012; meta-análise 2025 com 50 estudos).
- **Movimento só no início da informação** — o início do movimento captura a atenção; movimento contínuo não (Abrams & Christ, 2003).
- **Desenho dinâmico** — aprende-se mais vendo o desenho ser feito (Fiorella & Mayer, 2016).
- **Olhar guia o olhar** — o instrutor alterna o olhar entre público e quadro (gaze guidance).
- **Primeira impressão em 50 ms** — baixa complexidade + identidade reconhecível (Tuch et al., 2012; Reinecke et al., 2013).
- **Dados reais** — gráficos com séries históricas verdadeiras (CoinGecko, Yahoo Finance, Banco Central), com fonte e período na tela.

| # | Entrega | Estado |
|---|---------|--------|
| A | Guru: braços em repouso; só aponta (na palavra) e faz ênfase rara; olha para o que aponta (2D e 3D) | ✅ braços em repouso (2D e 3D); aponta na palavra; Guru 2D redesenhado (acolhedor) |
| B | Fim dos enfeites que distraem nas cenas de foco (luas, redemoinhos, partículas) | ✅ enfeites a 60% e somem no foco; lua fora do caminho dos títulos; poeira do estúdio some no foco |
| C | Gráficos com DADOS REAIS: layout "grafico" (preço, variação, Selic, IPCA, dólar, ações, ouro), marcos com data, fonte na tela, desenho sincronizado com a fala | ✅ layout "grafico" (renderer/series.mjs + templates/chart.js); testado na nuvem com Bitcoin e Selic reais |
| D | Câmera por início de informação (empurrão curto na novidade; parada no resto) | ✅ zoom contínuo trocado por empurrão de ~2% em cada novidade |
| E | Regra de foco: Guru recua nos momentos de explicação, volta nos momentos leves | ✅ apresentador recua 20% nos momentos de foco (Shorts) |
| F | Desenho dinâmico: pena dourada que desenha linhas, setas e gráficos | ✅ pena dourada no gráfico; diagramas e caderno já desenham traço a traço |
| G | Temas alinhados à paleta do Guru; foco em Guru, Bitcoin e Caderno | ✅ todos os temas e variações na família de cores do Guru |
| H | Identidade: assinatura de abertura (1 s), tipografia fixa, primeiro quadro limpo | ⚖️ cores e tipografia unificadas; vinheta de abertura NÃO adicionada de propósito (os 2 primeiros segundos do Short são do gancho) |
| I | Vídeo longo: estúdio sem distrações, plano de câmera por capítulo, miniatura mais forte | ✅ estúdio sem distrações no foco; gráfico real no telão (miniatura mantida) |
| J | Prompts das IAs com as novas regras e o layout "grafico" | ✅ prompts com "grafico", 3 estilos do canal e regras de direção visual |
| K | Prova: Short e vídeo longo renderizados na nuvem, antes × depois | ✅ Short (34 s) e vídeo longo (2:10) renderizados na nuvem e conferidos |
