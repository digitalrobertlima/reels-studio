# Tecnologia do Zero — roadmap da série (e do futuro curso)

**Promessa:** toda segunda-feira, às 18h, uma aula nova de tecnologia básica, do zero, para todo mundo, no canal Guru Investidor. Conteúdo atemporal: vira playlist no YouTube e, depois, curso.

## Por que essa série

- **Há demanda real.** Na TIC Domicílios 2025 (CGI.br/Cetic.br), 29% dos usuários de internet no Brasil não relataram nenhuma das habilidades digitais investigadas. Só 46% adotam medidas de segurança para proteger contas e aparelhos. E só 50% verificam se uma informação online é verdadeira.
- **Tem base reconhecida.** O roteiro segue o DigComp 2.2, o quadro europeu de competências digitais (Comissão Europeia, 2022), que tem 5 áreas: informação e dados, comunicação e colaboração, criação de conteúdo, segurança e resolução de problemas. Isso dá ao futuro curso uma base que dá para explicar e defender.
- **Conversa com o canal.** O público do Guru quer proteger o próprio dinheiro, e segurança digital, golpes, Pix e o próprio Bitcoin são tecnologia. Toda aula fecha mostrando como aquilo protege a vida e o bolso da pessoa.
- **Risco e como medir.** Um canal de finanças com aulas de tecnologia pode atrair outro público. Depois de janeiro, comparar no YouTube Studio a retenção e os inscritos vindos da playlist com os dos vídeos de quinta. Se a série puxar outro público demais, ela pode ganhar canal próprio, com estas aulas já prontas.

## Formato fixo de cada aula (padrão para virar curso)

- 7 a 8 minutos, 16:9, Guru 3D como professor, voz Antonio.
- **Título:** "Tema com palavra de busca | Tecnologia do Zero #N" (a palavra que as pessoas pesquisam vem primeiro).
- **Vinheta sem data:** campo `"atemporal": true` e `"selo": "Tecnologia do Zero · Aula N"`. O `intro_frase` é "Tecnologia explicada do zero, para todo mundo".
- **Estrutura da aula:**
  1. gancho com uma situação do dia a dia;
  2. "A aula de hoje" com 4 itens;
  3. 3 ou 4 capítulos;
  4. 1 quiz no meio;
  5. um mito e verdade por capítulo;
  6. resumo;
  7. **tarefa de casa**;
  8. citação;
  9. chamada para a próxima aula;
  10. "toda segunda, 18h".
- **Miniatura:** sempre na cor teal, que é a cor da série, com a cena da aula e um número ou palavra-chave nas variantes A, B e C.
- A tarefa de casa vira a "atividade" de cada aula no curso. O resumo vira a apostila.

## Calendário — módulo 1: Os fundamentos (janeiro de 2027)

| Segunda 18h | Aula | Job |
|---|---|---|
| 04/01 | #1 Como o celular funciona por dentro | job_tz01_celular_por_dentro |
| 11/01 | #2 Como a internet funciona de verdade | job_tz02_como_internet_funciona |
| 18/01 | #3 Memória cheia? Entenda bits e bytes | job_tz03_bits_bytes_memoria |
| 25/01 | #4 O que é a nuvem e o backup 3-2-1 | job_tz04_nuvem_backup |

A sequência é encadeada: aparelho → como os dados viajam → como são guardados → onde guardar com segurança. A aula 4 já apresenta o módulo 2.

## Roadmap de 12 módulos (4 aulas por mês = 48 aulas)

| Mês | Módulo | Área DigComp | Aulas previstas |
|---|---|---|---|
| Jan | 1. Os fundamentos | Resolução de problemas / dados | Celular por dentro · Internet · Bits e bytes · Nuvem e backup |
| Fev | 2. Segurança digital | Segurança | Senhas fortes e gerenciador · Verificação em duas etapas · Como reconhecer golpes (phishing, falso suporte) · Atualizações e antivírus: o que importa |
| Mar | 3. Celular no dia a dia | Resolução de problemas | Configurar um celular novo com segurança · Permissões dos apps · Bateria: mitos e verdades · Acessibilidade (letra maior, leitura em voz alta) |
| Abr | 4. Informação de verdade | Informação e dados | Pesquisar bem no Google · Como checar se é fake news · Fontes confiáveis · Golpes com notícia falsa |
| Mai | 5. Comunicação | Comunicação e colaboração | E-mail do zero · WhatsApp além do básico · Videochamada sem sofrimento · Etiqueta digital |
| Jun | 6. Dinheiro digital | Segurança + cidadania | Pix com segurança · Banco pelo app · Compras online seguras · Golpes financeiros mais comuns |
| Jul | 7. Inteligência artificial do zero | Resolução de problemas | O que é IA · Como pedir bem para uma IA · Limites e erros da IA · Golpes com voz e rosto falsos |
| Ago | 8. Criar conteúdo | Criação de conteúdo | Foto boa no celular · Vídeo simples · Documento e PDF · Planilha básica |
| Set | 9. Privacidade | Segurança | Seus dados valem dinheiro · Configurações de privacidade · Rastreamento e cookies · LGPD para leigos |
| Out | 10. Trabalho e renda | Comunicação + criação | Currículo digital · Perfil profissional · Estudar online de graça · Vender pela internet |
| Nov | 11. Resolver problemas | Resolução de problemas | Celular lento · Wi-Fi ruim · Computador travando · Quando chamar o técnico |
| Dez | 12. Tecnologia e o futuro | Todas | O que é blockchain · Bitcoin sem mistério · Carteira com segurança · O que vem por aí |

O roadmap é um plano e pode mudar: as dúvidas nos comentários de cada aula ajudam a escolher as próximas. As aulas de cada mês são roteirizadas e renderizadas na segunda quinzena do mês anterior.

## Do YouTube para o curso

1. **Playlist "Tecnologia do Zero"** (uma só, em ordem), com descrição que explica o curso.
2. **Ao fim de cada módulo:** um resumo do módulo, juntando os 4 resumos e tarefas, como material de apoio.
3. **Curso pago (depois de alguns módulos):** as aulas organizadas, a apostila (resumos), as tarefas com checklist e o certificado de conclusão. As aulas continuam grátis no YouTube; o valor do curso está na organização, no material e no acompanhamento.

## Cenas animadas criadas para a série

`renderer/templates/cenas-tz.js`:
- `tz-celular`: processador, RAM e armazenamento (cérebro, mesa e armário).
- `tz-pacotes`: a mensagem vira pacotes que viajam por caminhos diferentes.
- `tz-memoria`: o armazenamento enchendo até "CHEIO!" e liberando espaço com a nuvem.
- `tz-nuvem`: a nuvem vira um centro de dados, depois a regra 3-2-1.
