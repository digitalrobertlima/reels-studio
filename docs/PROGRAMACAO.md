# Guru Investidor TV — plano da programação semanal

**Status: plano de futuro.** Não está implementado ainda. A ideia é transformar o Reels Studio num estúdio de TV, com conteúdo programado de segunda a domingo, curto e longo, cada dia com um programa e um apresentador próprios.

## 1. A ideia em uma frase
Cada dia da semana tem **um programa fixo** (nome, vinheta, cenário, cor e apresentador próprios). Todo dia também saem os **Shorts do dia** (tempo, dinheiro, livro, notícias, quanto rende). O público passa a saber o que esperar de cada dia, como na TV, e esse hábito é o que segura a audiência.

## 2. Proposta de grade

| Dia | Programa (longo, 16:9, 3–6 min) | Apresentador | Assunto | Cortes (Shorts) |
|---|---|---|---|---|
| Segunda | **Abertura da Semana** | Marina (jornalista) | agenda econômica da semana, juros, dólar, o que pode mexer no bolso | 5 cortes |
| Terça | **Bitcoin na Real** | Guru | Bitcoin: preço, indicadores (média de 200 dias, Mayer, capitulação), livro de ordens ao vivo | 5 cortes |
| Quarta | **Bolso Cheio** | Bia (social) | finanças pessoais: quanto rende, dívidas, cartão, organização do mês | 5 cortes |
| Quinta | **O Mundo em 5 Minutos** | Marina | bolsas do mundo, petróleo, ouro, guerras e eleições que mexem no mercado | 5 cortes |
| Sexta | **Sextou com a Lia** | Lia (jovem) | primeiro emprego, salário, golpes do Pix, como começar a investir | 5 cortes |
| Sábado | **Resumo da Semana** | Guru | os gráficos da semana, o que subiu e o que caiu, a notícia que mais importou | 5 cortes |
| Domingo | **Domingo do Guru** | Guru | aula que não envelhece: o que é Bitcoin, juros compostos, inflação (vídeo "evergreen") | 5 cortes |

**Todo dia de manhã:** os Shorts do dia (🌦️ tempo com a Marina, 💵 dinheiro, 📖 livro ao vivo, 📰 notícias explicadas, 💰 quanto rende).

## 3. Por que essa estratégia funciona
- **Hábito.** Encontro marcado ("terça é dia de Bitcoin na Real") traz o público de volta sozinho.
- **Rostos diferentes para públicos diferentes.** A Lia fala com o jovem, a Bia com quem cuida da casa e do bolso, a Marina com quem quer notícia séria e o Guru com quem quer cripto e sabedoria. Cada programa vira uma porta de entrada para o canal.
- **Um longo gera cinco curtos.** Cada programa vira 5 Shorts ligados a ele como "vídeo relacionado" no YouTube. São 7 longos + 35 cortes + 35 a 49 Shorts do dia por semana.
- **Dados reais, todo dia.** Gráficos, mapas e livro de ordens ao vivo são difíceis de copiar e passam credibilidade.

## 4. Como construir (em etapas)
1. **Grade no app.** Arquivo `programacao/grade.json` editável no app: dia, nome do programa, apresentador, tema, formato, horário e cores.
2. **Vinheta por programa.** Intro de 3 a 4 s com o nome do programa e o apresentador, cada um com sua cor e cenário (hoje a intro é só do Guru).
3. **Agendador.** Um workflow diário que, no horário marcado:
   - faz a pesquisa do tema do dia;
   - pede o roteiro à IA (a da sua VPS);
   - renderiza o programa longo e os 5 cortes;
   - gera os Shorts do dia.
4. **IA própria na VPS.** A sua Oracle (24 GB) roda o modelo de linguagem só para isso, e o app já sabe conversar com ela. Veja a seção "Seu próprio servidor" em [IA-PROPRIA.md](IA-PROPRIA.md).
5. **Calendário de postagem.** Uma tela "Semana" no app mostra o que já está pronto e o que falta, com o horário sugerido de cada post e o título, a descrição e a capa prontos para copiar.
6. **Aprovação rápida.** Tudo sai como rascunho, e você aprova com um toque antes de postar.
7. **Métricas.** Mais para frente, ler as visualizações do YouTube e ajustar a grade com o que dá mais resultado.

## 5. O que precisa decidir
- Os nomes finais dos programas e quem apresenta cada um.
- Os horários de postagem de cada dia.
- Se os programas longos saem já prontos para postar ou passam pela sua aprovação.
