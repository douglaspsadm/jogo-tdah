# Decisões de Design — Trilha do Foco

> **Status do documento:** documento inicial de trabalho  
> **Última atualização:** 01/12/2026  
> **Escopo:** decisões de produto, experiência, arquitetura visual, progressão, acessibilidade e apresentação de resultados.

Este documento registra decisões de design do **Trilha do Foco** e, principalmente, o motivo de cada escolha. Ele deve impedir que mudanças aparentemente pequenas introduzam regressões de acessibilidade, segurança, integridade dos dados, coerência pedagógica ou bem-estar.

Nenhuma proposta registrada aqui deve ser considerada aprovada apenas por estar documentada. Mudanças que afetem mecânicas, progressão, personalização, coleta ou apresentação de métricas, perfis etários ou conteúdo devem passar pela auditoria definida em:

- `.agents/agents/guardiao-padrao-ouro.md`
- `.agents/skills/auditoria-padrao-ouro/SKILL.md`
- documentos de pesquisa em `docs/pesquisas/`
- `docs/analise-pesquisas-e-jogo.md`
- `docs/GDD-trilha-do-foco.md`

O resultado da auditoria deve ser registrado como **APROVADO**, **APROVADO COM RESSALVAS** ou **REJEITADO**, conforme o processo vigente do repositório. Até que isso aconteça, os registros abaixo são propostas de direção e não autorização automática para implementação.

---

## 1. Princípios que não podem ser negociados

1. **Não é ferramenta de diagnóstico.** O jogo não diagnostica TDAH, não substitui acompanhamento profissional, terapia ou medicação e não deve prometer tratar, prevenir ou curar qualquer condição.
2. **Não confundir desempenho no jogo com capacidade na vida real.** Resultados representam somente comportamentos observados durante tarefas específicas do jogo. Não são laudos, testes neuropsicológicos ou medidas clínicas.
3. **Não usar pressão para manter a pessoa jogando.** Não introduzir sequência diária obrigatória, punição por ausência, vidas escassas, perda de progresso por pausa, contagem regressiva coercitiva, loot boxes ou recompensas imprevisíveis desenhadas para prolongar sessões.
4. **A pessoa pode parar.** A interrupção deve ser simples, respeitosa e sem constrangimento. Pausar ou encerrar não deve produzir mensagens de fracasso.
5. **Acessibilidade faz parte da mecânica.** Instruções claras, contraste, redundância visual, alternativas de controle, redução de movimento e controle de áudio devem ser considerados desde o desenho.
6. **Privacidade e funcionamento local são padrões.** Priorizar operação offline e armazenamento local. Não adicionar coleta remota, publicidade, rastreamento ou serviços externos sem uma justificativa explícita e uma revisão própria.
7. **Evidência não é hipótese.** Separar o que os estudos citados sustentam, o que é uma hipótese de design e o que ainda precisa ser validado com usuários.
8. **Progresso não deve ser apagado por mudanças de interface.** Alterações de campanha, perfis ou armazenamento precisam preservar os dados já existentes ou oferecer migração verificável e reversível.

## 2. Como registrar e aprovar uma decisão

Toda decisão relevante deve conter:

- **Problema:** qual necessidade ou risco motivou a mudança.
- **Decisão proposta:** o que será feito, em termos observáveis.
- **Alternativas consideradas:** inclusive a opção de não alterar nada.
- **Justificativa:** evidência dos documentos do projeto e/ou raciocínio de produto.
- **Natureza da justificativa:** evidência, requisito, hipótese ou preferência visual.
- **Impactos:** código, interface, conteúdo, dados persistidos, acessibilidade e operação offline.
- **Riscos e salvaguardas:** o que pode dar errado e como será prevenido.
- **Critérios de aceite:** como saber que a implementação respeitou a decisão.
- **Auditoria:** veredito, ressalvas, data e referência ao registro produzido pelo Guardião do Padrão Ouro.

Uma decisão aprovada pode ser revisada. Se a implementação revelar um efeito não previsto, o registro deve ser atualizado e a auditoria refeita quando a mudança afetar qualquer um dos seis pilares de qualidade.

### Estados permitidos

| Estado | Significado |
|---|---|
| `RASCUNHO` | Ideia ainda sem avaliação suficiente. |
| `AGUARDANDO AUDITORIA` | Proposta descrita, ainda não autorizada para implementação. |
| `APROVADO` | Pode ser implementada dentro do escopo e das condições registrados. |
| `APROVADO COM RESSALVAS` | Pode ser implementada somente com as salvaguardas indicadas. |
| `REJEITADO` | Não implementar. Registrar o motivo e, quando útil, uma alternativa segura. |
| `IMPLEMENTADO` | Implementação concluída e validada pelos critérios de aceite. |
| `SUBSTITUÍDO` | Decisão antiga substituída por uma decisão posterior; manter histórico. |

---

## 3. Registro inicial de decisões propostas

Os registros a seguir consolidam as direções discutidas para a evolução do jogo. Todos começam como **AGUARDANDO AUDITORIA**. O agente deve conferir o estado real do código e dos documentos antes de implementá-los.

### D-001 — Separação entre cenário, jogo e interface

- **Estado:** `IMPLEMENTADO` (consolidado em 30/11/2026 — ver seção 7)
- **Problema:** imagens de referência podem ser confundidas com telas inteiras ou colocadas atrás de camadas opacas, sem aparecer corretamente. Também há risco de produzir imagens achatadas que substituam componentes interativos.
- **Decisão proposta:** manter o jogo ativo no Canvas; construir menus, textos, botões, painéis e telas de resultado em HTML/CSS; utilizar imagens como assets independentes de cenário, personagens, objetos e ilustrações.
- **Diretriz:** não transformar uma imagem contendo texto, botões ou menus em uma tela inteira do produto. Elementos interativos e textos devem continuar acessíveis, selecionáveis e responsivos.
- **Impactos:** sistema de renderização, CSS, carregamento de assets, telas de conclusão e responsividade.
- **Critérios de aceite:** interface continua utilizável sem depender de texto embutido em imagem; Canvas permanece responsável pela cena jogável; camadas não encobrem controles ou elementos essenciais.

### D-002 — Fundos ambientais dos biomas

- **Estado:** `IMPLEMENTADO` (consolidado em 30/11/2026 — ver seção 7)
- **Problema:** os biomas precisam ter identidade visual mais rica, mas o fundo atual é desenhado proceduralmente e há áreas opacas que podem ocultar uma imagem adicionada por baixo.
- **Decisão proposta:** criar uma imagem-base original por bioma, inicialmente em WebP, proporção 16:9 e resolução de referência de 1920×1080. Os nomes sugeridos são:
  - `biome-river-bg.webp`
  - `biome-clouds-bg.webp`
  - `biome-forest-bg.webp`
  - `biome-nebula-bg.webp`
- **Composição:** preservar baixa complexidade visual na região central da pista e no eixo de navegação. Concentrar árvores, rochas, nuvens, estruturas e outros detalhes ambientais no horizonte e nas laterais. A imagem não deve conter pista, nave, guardião, HUD, texto, botões ou indicadores de missão.
- **Implementação:** revisar a ordem de desenho, os preenchimentos opacos, as máscaras e os recortes do Canvas. Não basta chamar `drawImage()` antes do render atual se as camadas seguintes cobrirem o fundo.
- **Critérios de aceite:** os quatro biomas têm identidade própria; pista e alvos permanecem legíveis; o cenário não compete com estímulos da tarefa; o modo de baixa estimulação continua funcional; assets são carregados no cache offline.

### D-003 — Biomas e direção de arte

- **Estado:** `IMPLEMENTADO` (consolidado em 30/11/2026 — ver seção 7)
- **Biomas existentes no projeto:** `river`, `clouds`, `forest` e `nebula`.
- **Direção proposta:**
  - **Rio / Vale dos Vagalumes:** água tranquila, margens naturais, luzes quentes e pequenos pontos luminosos; evitar excesso de partículas na área de atenção.
  - **Nuvens / Ilhas das Nuvens:** plataformas e ilhas suspensas, nuvens volumétricas e horizonte amplo; preservar a sensação de profundidade sem criar ruído no centro.
  - **Floresta / Bosque dos Ventos:** vegetação estilizada, folhas e formas orgânicas nas bordas; movimento ambiental discreto e opcional.
  - **Nebulosa Calma:** estruturas cósmicas suaves, nebulosas e estrelas espaçadas; evitar cintilação rápida, flashes ou excesso de contraste.
- **Regra:** cada bioma deve oferecer ambientação, não uma nova camada de dificuldade. A aparência do cenário não deve alterar silenciosamente velocidade, frequência de alvos ou regras.
- **Critérios de aceite:** identidade visual reconhecível sem introduzir estímulos que prejudiquem a leitura da tarefa; nenhuma animação ambiental indispensável para compreender o jogo.

### D-004 — Telas de conclusão e encerramento

- **Estado:** `IMPLEMENTADO` (consolidado em 30/11/2026 — ver seção 7)
- **Problema:** conclusão normal, fim de mundo e encerramento antecipado não devem ser apresentados como o mesmo evento.
- **Decisão proposta:** criar estados visuais e textuais distintos:
  1. **Missão concluída:** reconhecer a participação e informar o que foi concluído, sem exagerar o significado do resultado.
  2. **Marco de mundo concluído:** celebrar o marco narrativo e apresentar o próximo mundo como possibilidade, sem avançar automaticamente.
  3. **Sessão encerrada antes da conclusão:** mensagem acolhedora, por exemplo: “Sessão encerrada. Está tudo bem parar por aqui.” Não exibir derrota, culpa, som de vitória ou desbloqueio indevido.
  4. **Resumo da sessão:** apresentar observações da partida com contexto, denominadores e limitações.
- **Fluxo:** a conclusão deve interromper o loop de jogo de maneira segura; a tela de celebração pode oferecer acesso ao resumo. O botão de continuar deve ser uma escolha explícita.
- **Critérios de aceite:** callbacks são executados uma única vez; não há `requestAnimationFrame` órfão; encerramento antecipado não concede recompensa de conclusão; replay não concede novamente desbloqueios já recebidos.

### D-005 — Organização da campanha em mundos de cinco etapas

- **Estado:** `IMPLEMENTADO` (consolidado em 30/11/2026 — ver seção 7)
- **Problema:** o mapa de mundos trabalha com cinco etapas por mundo, mas a campanha tem estágios nomeados de maneira não totalmente alinhada e, depois das primeiras etapas, recorre a uma fase genérica. Há também uma diferença de interpretação no estágio 6, que aparece como marco de domínio apesar de iniciar o segundo mundo.
- **Decisão proposta:** adotar uma estrutura narrativa coerente de cinco etapas por mundo, com papéis claros para cada etapa e um marco de guardião ao final do ciclo. Antes de alterar a campanha, mapear todos os IDs, desbloqueios, saves e referências existentes.
- **Papéis sugeridos para o ciclo:** apresentação do ambiente/regra; prática guiada; combinação ou variação da regra; consolidação; marco narrativo/guardião. Essa estrutura é uma proposta de organização, não justificativa para aumentar a dificuldade em todos os estágios.
- **Regra de progressão:** não aumentar velocidade, densidade ou exigência apenas para que fases posteriores pareçam mais difíceis. A progressão deve decorrer das regras já previstas no GDD e da adaptação documentada.
- **Migração:** não renumerar ou apagar estágios persistidos sem estratégia compatível. Preservar a relação entre `currentStage`, etapas concluídas, desbloqueios e marcos de mundo.
- **Critérios de aceite:** mapa e campanha contam a mesma história; IDs antigos continuam interpretáveis; nenhum jogador perde progresso; o marco de guardião ocorre no fechamento correto de cada mundo.

### D-006 — Diferenciação de experiência por faixa etária

- **Estado:** `IMPLEMENTADO` (consolidado em 30/11/2026 — ver seção 7)
- **Problema:** o agrupamento atual de 15+ pode juntar adolescentes e adultos em uma mesma apresentação, embora possam existir necessidades distintas de linguagem, autonomia, contexto e leitura de resultados.
- **Decisão proposta para avaliação:** distinguir quatro faixas de experiência: 7–10, 11–14, 15–17 e 18+. O motor central pode compartilhar mecânicas, mas a apresentação, as explicações e os resumos devem ser adequados à faixa escolhida.
- **Importante:** não presumir que adultos precisam de jogo mais rápido, mais estímulos ou maior dificuldade. Diferenciar a experiência adulta não significa tornar a tarefa mais punitiva.
- **Dados existentes:** o identificador atual `adults` pode incluir pessoas cadastradas sob a regra antiga de 15+. Não reclassificar automaticamente registros antigos como 18+ sem uma base confiável. Planejar compatibilidade e migração antes de qualquer mudança no perfil persistido.
- **Critérios de aceite:** seleção e persistência do perfil são consistentes; linguagem é adequada; dados anteriores não são perdidos nem reinterpretados silenciosamente; não há promessa de eficácia específica por idade.

### D-007 — Painel adulto: campanha e desempenho são coisas diferentes

- **Estado:** `IMPLEMENTADO` (consolidado em 30/11/2026 — ver seção 7)
- **Problema:** progresso narrativo (fases e mundos) e métricas de sessão (respostas e tempos) respondem a perguntas diferentes e podem induzir interpretações erradas quando misturados.
- **Decisão proposta:** separar o painel em duas áreas:
  - **Expedição:** mundos visitados, etapas concluídas e conteúdos desbloqueados.
  - **Sessões:** quantidade de alvos ou tentativas, acertos, omissões, respostas inadequadas, tempos e demais indicadores realmente coletados.
- **Apresentação:** mostrar numerador e denominador sempre que aplicável, por exemplo, “8 acertos em 10 alvos”, além da porcentagem. Quando não houver amostra suficiente ou denominador válido, exibir “dados insuficientes” ou “não disponível”, nunca preencher com 100% por padrão.
- **Métrica d':** se mantida, deve ter explicação acessível, requisitos mínimos de observações e aviso de que é um indicador derivado do desempenho nessa tarefa, não um teste clínico ou diagnóstico.
- **Gráficos:** a faixa de 75–85% pode ser usada internamente como referência do mecanismo adaptativo, conforme definição do GDD. Não deve ser mostrada como faixa ideal universal de todos os indicadores do painel.
- **Critérios de aceite:** cada métrica tem definição e denominador; ausências não viram sucesso artificial; campanha e desempenho têm rótulos separados; não há ranking ou comparação entre jogadores.

### D-008 — Guardiões como marcos narrativos, não inimigos

- **Estado:** `IMPLEMENTADO` (consolidado em 30/11/2026 — ver seção 7)
- **Problema:** a linguagem de chefes e captura pode sugerir combate, destruição ou pressão desnecessária.
- **Decisão proposta:** apresentar os guardiões como entidades ou marcos que sincronizam com a nave e ajudam a abrir o caminho. A interação representa alcançar/sincronizar, não derrotar ou destruir.
- **Direção visual proposta:**
  - **Vagalume:** núcleo dourado, asas translúcidas e luz âmbar/teal.
  - **Arraia-manta:** silhueta simétrica de asas curvas, casco branco-prateado e azul-índigo, linhas ciano/magenta.
  - **Entidade da floresta:** formas orgânicas de folhas e madeira, com núcleo verde.
  - **Prisma cósmico:** facetas translúcidas e cores violeta/ciano/magenta.
- **Assets:** manter sprites pequenos de gameplay separados de retratos de celebração. Sugestão para retratos: PNG transparente de aproximadamente 512×512. Não ampliar sprites de 84 px para produzir imagens de celebração.
- **Compatibilidade:** conferir o mapeamento real de `getBossSpriteConfig` e dos registros de progresso antes de associar ou renomear assets. Chaves internas existentes, como `bossCaptures`, não devem ser alteradas apenas para trocar o texto visível.
- **Efeitos:** preferir brilho gradual, anéis suaves e abertura de caminho. Evitar flashes intensos e tremores de tela.
- **Critérios de aceite:** nenhum guardião é representado como algo a ser destruído; o feedback é perceptível com movimento reduzido; nomes e desbloqueios mantêm compatibilidade.

### D-009 — Personalização de biomas desbloqueados

- **Estado:** `IMPLEMENTADO` (consolidado em 30/11/2026 — ver seção 7)
- **Problema:** desbloqueio de biomas e associação bioma/mundo podem limitar a escolha estética do jogador.
- **Decisão proposta:** o bioma original do mundo continua como padrão narrativo. Depois que um bioma for desbloqueado, o jogador poderá escolhê-lo como ambientação das etapas disponíveis, sem mudar regras, dificuldade, progresso ou guardião associado ao mundo.
- **Separação de conceitos:** mundo/campanha/guardião representam progressão; bioma escolhido representa preferência visual. Não misturar essas duas informações no save.
- **Persistência:** salvar a preferência localmente e oferecer retorno claro ao bioma padrão. Não resetar desbloqueios.
- **Critérios de aceite:** só biomas desbloqueados podem ser selecionados; a escolha não altera parâmetros da tarefa; o save existente continua válido; a preferência funciona offline.

### D-010 — Ciclo de vida do jogo e encerramento idempotente

- **Estado:** `IMPLEMENTADO` (consolidado em 30/11/2026 — ver seção 7)
- **Problema:** o loop pode continuar renderizando mesmo após pausa ou conclusão, e callbacks de encerramento podem gerar efeitos repetidos.
- **Decisão proposta:** centralizar início, pausa, retomada e encerramento do loop; guardar e cancelar o identificador de `requestAnimationFrame`; impedir múltiplas conclusões da mesma sessão; remover listeners e timers pertencentes à sessão ao encerrá-la.
- **Critérios de aceite:** depois de conclusão, encerramento antecipado ou saída da tela, não há loop de gameplay ativo; reiniciar cria exatamente um loop; nenhum callback, áudio, registro ou desbloqueio é duplicado.

### D-011 — Segurança na apresentação de dados locais

- **Estado:** `IMPLEMENTADO` (consolidado em 30/11/2026 — ver seção 7)
- **Problema:** apelidos, campos de histórico e dados importados podem ser inseridos na interface por `innerHTML`, abrindo espaço para interpretação de marcação não confiável. Backups também podem conter estruturas inesperadas.
- **Decisão proposta:** tratar todos os campos persistidos/importados como dados não confiáveis. Para conteúdo textual, preferir `textContent` e criação explícita de elementos. Validar formato, tipos, limites e versões dos backups antes de aceitar a importação.
- **Critérios de aceite:** apelidos e campos de histórico são exibidos como texto literal; payloads malformados são rejeitados com mensagem compreensível; importação não sobrescreve dados válidos antes de concluir a validação; exportação e restauração preservam os campos reconhecidos.

### D-012 — Repetição, adaptação e transferência

- **Estado:** `IMPLEMENTADO` (consolidado em 30/11/2026 — ver seção 7)
- **Problema:** uma tarefa repetitiva pode cansar o jogador; ganhos dentro de uma tarefa não devem ser apresentados como prova de transferência para outras áreas da vida.
- **Decisão proposta:** manter tarefas curtas e adaptativas; usar pausas seguras; introduzir variações de regra de forma explícita e gradual; quando fizer sentido, oferecer uma ponte opcional para uma microação fora do jogo, sem afirmar que o jogo causou melhora nessa habilidade.
- **Regra de comunicação:** ganhos observados no jogo são ganhos observados no jogo. Qualquer hipótese de transferência deve ser identificada como hipótese e validada separadamente.
- **Critérios de aceite:** não há promessa clínica; a pessoa pode pular reflexões; não há punição por parar; a repetição é monitorada em testes de usabilidade para identificar tédio, fadiga e confusão.

---

## 4. Decisões que exigem cuidado especial

As mudanças abaixo não devem ser feitas como refatorações automáticas:

- alterar IDs ou estrutura de etapas já persistidas;
- converter perfis antigos para novas faixas etárias;
- mudar a interpretação ou fórmula de métricas históricas;
- mudar o schema de backup ou apagar dados locais;
- alterar a mecânica adaptativa ou a frequência de estímulos;
- introduzir telemetria, contas, sincronização remota ou serviços externos;
- publicar imagens de terceiros sem licença comprovada;
- acrescentar afirmações de benefício terapêutico ou eficácia.

Antes dessas mudanças, registrar plano, compatibilidade, teste de migração e possibilidade de recuperação. Quando não houver informação suficiente para migrar com segurança, preservar o registro antigo e adotar uma interpretação conservadora.

## 5. Modelo para novas decisões

Copie o bloco abaixo para cada nova decisão relevante:

```markdown
### D-XXX — Título objetivo

- **Estado:** `RASCUNHO`
- **Data:** AAAA-MM-DD
- **Responsável:** pessoa/agente
- **Problema:**
- **Decisão proposta:**
- **Alternativas consideradas:**
- **Justificativa:**
- **Base:** evidência / requisito / hipótese / preferência visual
- **Pilares afetados:**
- **Arquivos afetados:**
- **Impactos em dados persistidos:**
- **Riscos:**
- **Salvaguardas:**
- **Critérios de aceite:**
- **Auditoria do Padrão Ouro:** aguardando
- **Veredito e ressalvas:**
- **Data da implementação:**
- **Testes executados:**
- **Estado final:**
```

## 6. Atualização obrigatória

Ao implementar uma decisão aprovada:

1. atualizar este documento com o veredito e o estado real;
2. atualizar `docs/GDD-trilha-do-foco.md` quando a decisão alterar experiência, regra ou progressão;
3. atualizar `STATE.md` com o que mudou, o que foi testado e o que ficou pendente;
4. atualizar `docs/guia-de-assets-visuais.md` quando houver inclusão, substituição ou remoção de assets;
5. atualizar `docs/plano-de-validacao.md` quando novos riscos ou fluxos forem introduzidos;
6. executar `npm test` e registrar o resultado;
7. revisar regressões de acessibilidade, funcionamento offline e integridade dos dados.

A documentação deve descrever o produto que realmente existe, não apenas a intenção do desenvolvimento.

---

## 7. Registro Histórico de Auditoria e Execução — Etapas 1 a 9 (30/11/2026 · `feat/desenvolvimento`)

> **Nota histórica:** a tabela abaixo registra o marco concluído na Etapa 9 (`30/11/2026`, quando a suíte possuía `56/56` testes). Para o estado e totais atuais de validação, consulte `STATE.md` e `docs/plano-de-validacao.md §18`.

Resumo dos pareceres do Guardião Padrão Ouro (6 pilares) e do marco verificado ao final da Etapa 9:

| Etapa | Escopo | Parecer Padrão Ouro | Estado Real |
|---|---|---|---|
| **Etapa 0** | Auditoria científica, funcional e arquitetural (Propostas A–H) | Concluída | **Implementada** (`docs/decisoes-de-design.md`, `docs/guia-de-assets-visuais.md`, `docs/plano-de-validacao.md`) |
| **Etapa 1** | Ciclo de vida do motor (`game.js`), segurança HTML (`main.js`, `progress.js`), preservação de `null` (incluindo omissão em `buildProgressSvg`), contagem `n de N` e contexto não clínico | **✅ APROVADA** | **Implementada e corrigida** (`tests/stage1_security_lifecycle.test.mjs`) |
| **Etapa 2** | Fluxo `GAMEPLAY → CELEBRAÇÃO → RESUMO → ESCOLHA`, 4 tipos de encerramento (A, B, C, D), foco acessível, Guardiões corretos por mundo e cache offline (`sw.js` `v10`) | **⚠️ APROVADA COM GUARDRAILS** | **Implementada e corrigida** (`tests/stage2_celebration.test.mjs`) |
| **Etapa 3** | Campanha 4 mundos × 5 fases (`FIXED_STAGES` 1..20) + infinito coerente (`21+`), metadados completos (`worldNumber`, `stageInWorld`, `originalBiome`, `guardianKey`, `narrativeGoal`, `gameplayGoal`) e `speedScale` contido (`1.00`–`1.22`) | **⚠️ APROVADA COM GUARDRAILS** | **Implementada e corrigida** (`tests/stage3_campaign.test.mjs`) |
| **Etapa 4** | Identidade adolescente (15–17) e adulta (18+ "Foco & Clareza") + confirmação não destrutiva de `adults` legados | **⚠️ APROVADA COM GUARDRAILS** | **Implementada** (`tests/stage4_profiles_migration.test.mjs`, `sw.js` `v11`) |
| **Etapa 5** | Novo painel de evolução modularizado (`src/ui/progress-panel.js`): Expedição vs. Sessões, `n/N` + RT±var + `d'` educacional, gráfico 3 séries (calibração 75–85%) e reflexão opcional restrita a 18+ local | **⚠️ APROVADA COM GUARDRAILS** | **Implementada** (`tests/stage5_progress_panel.test.mjs`, `sw.js` `v12`) |
| **Etapa 6** | Evolução visual híbrida dos 4 biomas (4 WebPs 1920×1080 leves + refatoração de camadas em `game.js` + paisagem estática no baixo estímulo + fallback procedural) | **⚠️ APROVADA COM GUARDRAILS** | **Implementada** (`tests/stage6_biomes.test.mjs`, `sw.js` `v13`) |
| **Etapa 7** | Nova identidade dos 4 Guardiões (`boss-forest.png` 512×512 RGBA + 4 retratos dedicados `guardian-*-portrait.png` 512×512 RGBA + efeitos suaves de conexão/sintonia sem flashes) | **⚠️ APROVADA COM GUARDRAILS** | **Implementada** (`tests/stage7_guardians.test.mjs`, `sw.js` `v14`) |
| **Etapa 8** | Personalização desacoplada (`originalBiome`, `selectedBiome`, `selectedCraft`, `worldGuardian`) + seletor rápido antes de qualquer fase + botão "Restaurar bioma original do mundo" | **✅ APROVADA** | **Implementada** (`tests/stage8_customization.test.mjs`, `sw.js` `v15`) |
| **Etapa 9** | Validação final (56/56 testes automatizados + auditoria 100% do `sw.js` + validação responsiva em navegador headless) e documentação completa | — | **Concluída** (`tests/stage9_validation.test.mjs`) |


---

## 8. Pareceres do Guardião Padrão Ouro e Consolidação das Etapas 11 a 14 (01/12/2026)

### Decisões de Arquitetura, Psicometria e Campanha
- **Rigor psicométrico (`MET-07`, `MET-08`, `D-007`):**
  - `MIN_DPRIME_TRIALS_PER_TYPE = 4`: `computeDPrime()` retorna `null` abaixo de 4 alvos e 4 distratores; a UI adulta exibe `—` com explicação de amostra insuficiente.
  - Cliques biologicamente antecipatórios (`reactionTimeMs < 150`) são excluídos das estatísticas de latência sem penalizar o acerto do jogador.
  - Variabilidade de TR (`rtVariabilityMs`) usa desvio padrão **amostral** (`n - 1`) calculado sobre a média exata (arredondando apenas o resultado final) com mínimo `rts.length >= 3`.
  - **Papel do BKT vs. Escada 75–85%:** a velocidade base é controlada exclusivamente pela escada psicofísica 75–85% em **blocos independentes de 4 estímulos** (buffer limpo após cada bloco, inclusive na faixa de manutenção); a desaceleração por impulsividade é feita por `consecutiveImpulsive >= 2` (sem duplicar a redução da escada). O BKT (`state.mastery`) permanece classificado como **sinal experimental interno** sem efeito sobre dificuldade, revisão ou progressão (e `masteryPct` foi removido do resumo persistido até existir desenho psicométrico validado).
- **Paridade numérica `teens_plus` vs. `adults` (`D-006`):** mantida intencionalmente (`initialSpeed: 0.60`, `maxSpeed: 1.50`, `spawnIntervalMs: 1650`) — diferenciar a experiência adulta significa clareza visual, tom sóbrio, `d'` e reflexão local, nunca um jogo mais punitivo.
- **Desbloqueio precoce de biomas:** mantido no Mundo 1 para liberar liberdade estética de personalização desde cedo, mas com restauração automática de `selectedBiomeId = null` ao desbloquear um novo Mundo pela primeira vez para preservar a estreia visual do capítulo.

### Pareceres Formais — `[NOVA MECÂNICA]` (Matriz de 6 Pilares)

| ID | Proposta | Veredito `guardiao-padrao-ouro` | Guardrails Aplicados & Estado |
|---|---|---|---|
| **D-013** | Check-in de energia sugerindo ajustes gentis em 1 toque (duração curta 1 min + ritmo inicial `0.90x`) | **⚠️ APROVADA COM GUARDRAILS** | 100% opcional (nunca imposição), override apenas para a sessão atual sem alterar preferência salva ou progressão. **IMPLEMENTADO**. |
| **D-014** | Integração do Mini-Modo Memória de Trabalho ao histórico/progresso local (`store.memoryHistory`) | **⚠️ APROVADA COM GUARDRAILS** | Exibido em bloco separado (`C. Memória de Trabalho`) sem misturar com Go/No-Go, sem linguagem clínica e com roundtrip sanitizado em `parseBackupJson()`. **IMPLEMENTADO**. |
| **D-015** | Regulação emocional & Ponte para o Cotidiano (`dailyTips` curado + check-in emocional 1 toque) | **⚠️ APROVADA COM GUARDRAILS** | 5 micro-ações curadas por faixa (zero jargão para `kids`), sem repetição imediata; check-in emocional opcional de 1 toque (3 ícones), estritamente sem campo de texto aberto para `< 18`. **IMPLEMENTADO**. |
| **D-016** | Proporção Go/No-Go progressiva (`getGoProbability`) | **⚠️ APROVADA COM GUARDRAILS** | 50% Go no Mundo 1 (Fases 1–5); progressão suave até máx. 60% (`kids`) ou 65% (11+) no Mundo 2+, garantindo sempre ≥ 35% de distratores para integridade inibitória e de `d'`. **IMPLEMENTADO**. |
| **D-017** | Continuidade adaptativa suave entre sessões (`adaptiveBaselineScale`) | **⚠️ APROVADA COM GUARDRAILS** | Teto conservador `[1.0, 1.12]`, nunca desce abaixo de `1.0` (sem punição) e é anulado por `0.90x` quando o usuário aceita sessão calma no check-in (`D-013`). **IMPLEMENTADO**. |
