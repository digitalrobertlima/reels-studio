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

## Calendário — módulo 2: Segurança digital (fevereiro de 2027)

| Segunda 18h | Aula | Job | Cena e miniatura |
|---|---|---|---|
| 01/02 | #5 Senhas fortes que você não esquece | job_tz05_senhas | tz-senha · "123456" |
| 08/02 | #6 Celular roubado ou perdido: o que fazer | job_tz06_celular_roubado | tz-golpe · "15 min" |
| 15/02 | #7 Verificação em duas etapas, a 2ª fechadura | job_tz07_duas_etapas | tz-2fa · "99%" |
| 22/02 | #8 Como reconhecer um golpe em segundos | job_tz08_golpes | tz-golpe · "258" |

- **Carnaval:** 08/02/2027 é a segunda-feira de Carnaval (terça, 09/02). Por isso a aula de celular roubado foi para essa data: é quando mais se fala em roubo de celular em bloco e multidão. A aula 5 termina chamando a 6 "bem a tempo do Carnaval".
- A aula 8 fecha o módulo e anuncia o módulo 3.

## Calendário — módulo 3: Celular no dia a dia (março de 2027)

Março de 2027 tem **5 segundas**, então o módulo 3 tem 5 aulas.

| Segunda 18h | Aula | Job | Cena e miniatura |
|---|---|---|---|
| 01/03 | #9 Como configurar um celular novo do jeito certo | job_tz09_celular_novo | tz-celular · "20 min" |
| 08/03 | #10 Permissões dos apps: quem vê sua câmera? | job_tz10_permissoes | tz-permissoes · "5" |
| 15/03 | #11 Bateria do celular: mitos e verdades | job_tz11_bateria | tz-bateria · "80%" |
| 22/03 | #12 Atualizações e antivírus: o que importa | job_tz12_atualizacoes_antivirus | tz-celular · "5" |
| 29/03 | #13 Acessibilidade: o celular mais fácil | job_tz13_acessibilidade | tz-acess · "A+" |

- **Reorganização em relação ao plano original:** "Atualizações e antivírus" saiu de fevereiro e foi para março; "Celular roubado ou perdido" entrou em fevereiro por causa do Carnaval. A aula 13 fecha o módulo e anuncia abril, "Informação de verdade".
- As aulas se citam: a 9 retoma as proteções das aulas 4, 6 e 7; a 10 retoma o maestro da aula 1; a 12 junta os hábitos das aulas 7, 8 e 10.

### Fontes usadas em fevereiro e março

- **Senhas:** NIST SP 800-63B-4 (julho de 2025): tamanho vale mais que complicação, 15 caracteres quando a senha é o único fator, sem troca periódica obrigatória, sem regras de composição e sem perguntas de segurança.
- **Duas etapas:** Microsoft (2023, arXiv 2305.00945): a verificação em várias etapas reduz o risco de invasão em 99,22% (98,56% com senha vazada); aplicativos autenticadores protegem mais que SMS.
- **Golpes:** Anuário Brasileiro de Segurança Pública 2026 (FBSP): 2.261.055 estelionatos em 2025, 258 por hora, +429,8% desde 2018. Pesquisa FBSP: 26,3 milhões de pessoas (15,8% de quem tem 16+) sofreram golpe em 2025.
- **Celular roubado:** Celular Seguro (governo federal): gratuito, pessoa de confiança, bloqueio mesmo sem o app (desde dez/2025), política permanente desde junho de 2026.
- **Bateria:** íon de lítio sem efeito memória; calor e extremos aceleram o desgaste; proteção da bateria (Samsung), limitar a 80% (Pixel), carregamento otimizado e limite de 80% (iPhone).
- **Acessibilidade:** Censo 2022 (IBGE): 32,1 milhões de pessoas com 60 anos ou mais; 14,4 milhões de pessoas com deficiência (2 anos ou mais).
- Os caminhos de menu (Configurações, Ajustes) mudam de modelo para modelo; as aulas sempre avisam isso.

## Roadmap de 12 módulos (4 ou 5 aulas por mês, conforme as segundas do mês)

| Mês | Módulo | Área DigComp | Aulas previstas |
|---|---|---|---|
| Jan | 1. Os fundamentos | Resolução de problemas / dados | Celular por dentro · Internet · Bits e bytes · Nuvem e backup |
| Fev | 2. Segurança digital | Segurança | Senhas fortes e gerenciador · Celular roubado ou perdido · Verificação em duas etapas · Como reconhecer golpes |
| Mar | 3. Celular no dia a dia | Resolução de problemas | Configurar um celular novo · Permissões dos apps · Bateria: mitos e verdades · Atualizações e antivírus · Acessibilidade (5 segundas) |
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
- `tz-senha`: 123456 → Maria1980 → M@ria#80 → uma frase comprida; a barra do tempo para adivinhar cresce e o cadeado fecha.
- `tz-2fa`: a porta com duas fechaduras; o ladrão abre a da senha e trava na do código.
- `tz-permissoes`: a lanterna pede câmera, microfone, localização e contatos; você desliga o que não faz sentido.
- `tz-bateria`: a carga sobe de 20% para 80% e o calor leva um X.
- `tz-golpe`: mensagem de número novo pedindo Pix; acendem os 4 ingredientes do golpe e cai o carimbo GOLPE.
- `tz-acess`: a letra cresce, a lupa amplia a bula e a legenda instantânea escreve o áudio.
