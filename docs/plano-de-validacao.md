# Plano de Validação — Trilha do Foco

> **Status do documento:** plano inicial de qualidade e validação  
> **Última atualização:** 30/11/2026  
> **Objetivo:** verificar segurança técnica, usabilidade, acessibilidade, integridade dos dados e coerência da experiência antes de considerar uma mudança concluída.

Este plano descreve como validar o **Trilha do Foco** durante o desenvolvimento e antes de publicar alterações. Ele não é um protocolo de pesquisa clínica nem demonstra eficácia terapêutica. Testes de software, testes de usabilidade e estudos de eficácia respondem a perguntas diferentes e não devem ser confundidos.

---

## 1. O que este plano pretende demonstrar

A validação deve permitir responder, com evidências observáveis, às seguintes perguntas:

1. O jogo inicia, pausa, retoma e encerra sem loops, callbacks ou efeitos duplicados?
2. A pessoa consegue entender o que fazer, navegar pela interface e interromper a sessão sem constrangimento?
3. Os alvos, a pista e as instruções continuam legíveis em diferentes tamanhos de tela e modos de acessibilidade?
4. As imagens de biomas e personagens carregam sem encobrir elementos jogáveis ou comprometer o funcionamento offline?
5. A campanha, os desbloqueios e as preferências permanecem consistentes depois de jogar, atualizar, recarregar ou restaurar um backup?
6. Os indicadores apresentados correspondem aos dados realmente coletados e não criam uma impressão enganosa de precisão?
7. As experiências por faixa etária usam linguagem e apresentação adequadas, sem pressupor maior velocidade ou dificuldade para adultos?
8. A experiência evita mecanismos de pressão, excesso de estímulos e promessas clínicas?

## 2. Tipos de validação — não misturar resultados

### 2.1 Testes automatizados de software

Verificam regras determinísticas do código: funções, estado, persistência, compatibilidade, renderização por contrato e fluxos de conclusão. São executáveis repetidamente e devem integrar a rotina do repositório.

### 2.2 Testes manuais de fluxo e interface

Verificam navegação, leitura, controles, feedback, responsividade, compreensão das mensagens e comportamento em condições reais de uso.

### 2.3 Testes de usabilidade

Observam se pessoas conseguem utilizar o produto, onde sentem dificuldade, o que interpretam incorretamente e como percebem ritmo, repetição e encerramento. Uma rodada pequena de usabilidade pode revelar problemas de interface, mas não demonstra eficácia cognitiva ou clínica.

### 2.4 Avaliação de eficácia ou transferência

Exigiria desenho de pesquisa apropriado, hipótese definida, medidas válidas, critérios de inclusão, controle de vieses, consentimento e análise adequada. Não pode ser inferida a partir de testes automatizados, métricas internas do jogo, depoimentos isolados ou melhora ao longo de uma campanha.

**Regra de comunicação:** até que exista pesquisa adequada, descrever o produto como uma experiência/jogo de prática cognitiva e não como tratamento, terapia digital validada ou intervenção comprovadamente eficaz.

---

## 3. Portões de qualidade

Uma etapa não deve ser considerada concluída se falhar em um dos portões críticos abaixo.

| Portão | Condição para aprovação |
|---|---|
| Integridade técnica | Sem exceções não tratadas, loops órfãos, callbacks duplicados ou travamentos nos fluxos testados. |
| Integridade de dados | Progresso, preferências e histórico permanecem coerentes; importação inválida não corrompe dados existentes. |
| Acessibilidade | Controles e informações essenciais continuam disponíveis sem depender exclusivamente de cor, áudio, movimento ou inclinação do aparelho. |
| Bem-estar | Pausar e encerrar é simples; não há punição por ausência ou pressão para continuar. |
| Clareza de métricas | Toda métrica tem definição e amostra; dados ausentes não são apresentados como 100% ou sucesso. |
| Funcionamento offline | Fluxos essenciais funcionam depois do primeiro carregamento e com os assets necessários disponíveis no cache. |
| Direitos dos assets | Todo asset de produção tem origem e permissão de uso registradas. |

## 4. Matriz de testes funcionais

### 4.1 Ciclo de vida da sessão

| ID | Cenário | Resultado esperado | Tipo |
|---|---|---|---|
| LIFE-01 | Iniciar uma sessão nova | Um único loop de jogo é iniciado. | Automatizado/manual |
| LIFE-02 | Pausar a sessão | O estado de jogo congela; não são gerados novos alvos ou atualizações indevidas. | Automatizado/manual |
| LIFE-03 | Retomar a sessão | A sessão volta a atualizar uma única vez, sem duplicação de loop. | Automatizado/manual |
| LIFE-04 | Concluir uma missão | O loop de gameplay é interrompido e o callback de conclusão ocorre uma única vez. | Automatizado |
| LIFE-05 | Encerrar antes do fim | A sessão termina sem mensagem de derrota, som de vitória ou desbloqueio de conclusão. | Automatizado/manual |
| LIFE-06 | Sair da tela durante a sessão | Listeners, timers e loop associados à sessão são encerrados conforme o ciclo de vida definido. | Automatizado/manual |
| LIFE-07 | Iniciar outra sessão após concluir | Novo loop é criado; não há efeitos remanescentes da sessão anterior. | Automatizado/manual |
| LIFE-08 | Acionar repetidamente o controle de concluir | Registro, som, callback e desbloqueio não são duplicados. | Automatizado |

### 4.2 Conclusão, campanha e desbloqueios

| ID | Cenário | Resultado esperado | Tipo |
|---|---|---|---|
| CAMP-01 | Concluir uma etapa pela primeira vez | Progresso é gravado e desbloqueio esperado ocorre uma vez. | Automatizado |
| CAMP-02 | Rejogar etapa concluída | Histórico pode receber novo registro, mas recompensa única não é concedida novamente. | Automatizado |
| CAMP-03 | Encerrar antecipadamente | Não avança a campanha, salvo regra explicitamente aprovada. | Automatizado |
| CAMP-04 | Concluir última etapa de um mundo | Tela do marco correto é exibida; avanço depende de ação explícita. | Automatizado/manual |
| CAMP-05 | Recarregar a página | Etapa atual e desbloqueios persistem. | Automatizado/manual |
| CAMP-06 | Carregar save anterior | Dados reconhecidos são preservados; versão antiga não é interpretada como nova sem migração definida. | Automatizado |
| CAMP-07 | Mapa e campanha | Quantidade, título e ordem das etapas representam a mesma estrutura. | Automatizado/manual |
| CAMP-08 | Falha durante gravação | Interface informa o problema sem afirmar que progresso foi salvo quando não foi. | Manual |

A campanha atualmente apresenta uma divergência a ser resolvida entre a organização de cinco etapas por mundo no mapa e a nomenclatura/estrutura de estágios da campanha. Os testes finais de campanha devem ser atualizados depois que uma decisão for auditada e aprovada. Não modificar IDs ou saves apenas para fazer o teste passar.

### 4.3 Dados locais, aliases e backup

| ID | Cenário | Resultado esperado | Tipo |
|---|---|---|---|
| DATA-01 | Exibir alias com caracteres especiais | O conteúdo é exibido como texto, sem executar marcação ou código. | Automatizado |
| DATA-02 | Exibir histórico com campos inesperados | A interface não interpreta HTML inserido nos campos. | Automatizado |
| DATA-03 | Importar backup válido | Dados permitidos são restaurados e os campos reconhecidos permanecem coerentes. | Automatizado/manual |
| DATA-04 | Importar arquivo vazio ou JSON inválido | Importação é recusada com mensagem clara; dados existentes permanecem intactos. | Automatizado |
| DATA-05 | Importar estrutura com tipos inesperados | Validação rejeita ou normaliza somente o que estiver explicitamente previsto. | Automatizado |
| DATA-06 | Importar valores fora dos limites | Limites são aplicados sem travamento nem corrupção. | Automatizado |
| DATA-07 | Exportar e importar novamente | O ciclo preserva os campos suportados pelo schema. | Automatizado |
| DATA-08 | Preferência de bioma | A escolha persiste localmente e não altera campanha ou dificuldade. | Automatizado/manual |
| DATA-09 | Atualizar versão do cache | Dados locais de progresso não são apagados pela atualização de assets. | Manual |

Nunca realizar uma importação destrutiva antes de validar o arquivo inteiro. Quando uma migração não puder ser concluída com segurança, preservar o dado original e explicar o problema.

## 5. Validação de métricas e painel

### 5.1 Regras obrigatórias

- Não converter ausência de dados em 100%, zero ou sucesso.
- Mostrar numerador e denominador sempre que a métrica for uma proporção.
- Diferenciar “zero ocorrências” de “nenhuma observação disponível”.
- Indicar quando o tamanho da amostra é insuficiente.
- Separar progresso de campanha de indicadores de sessão.
- Não comparar jogadores nem criar ranking público.
- Não chamar métricas de diagnóstico, teste clínico ou avaliação neuropsicológica.
- Não mostrar a faixa adaptativa de 75–85% como objetivo geral para todos os indicadores.
- Explicar d' de maneira acessível caso a métrica seja mantida, inclusive limitações e quantidade de observações necessárias.

### 5.2 Casos de teste

| ID | Cenário | Resultado esperado |
|---|---|---|
| MET-01 | Sessão sem alvos válidos para determinada métrica | Exibir “dados insuficientes” ou “não disponível”. |
| MET-02 | Dez alvos, oito acertos | Exibir 8/10 e 80%, se essa for a definição da métrica. |
| MET-03 | Nenhuma resposta inadequada observada em amostra válida | Exibir zero ocorrências e o denominador correspondente. |
| MET-04 | Campo histórico ausente | Não fabricar valor padrão com aparência de resultado medido. |
| MET-05 | Abrir painel de progresso | Campanha e desempenho aparecem em seções distintas. |
| MET-06 | Abrir gráfico de evolução | Não apresentar 75–85% como faixa ideal universal. |
| MET-07 | d' com poucas observações | Não exibir valor enganoso; informar insuficiência de dados. |
| MET-08 | Comparar sessões com durações/amostras diferentes | Apresentar contexto suficiente para não sugerir equivalência indevida. |

Cada indicador deve ter sua definição registrada no GDD ou na documentação técnica: evento contado, fórmula, denominador, tratamento de omissões, janela de observação e condições para não exibir resultado.

## 6. Acessibilidade e experiência cognitiva

A auditoria deve seguir os requisitos de acessibilidade já adotados pelo projeto e consultar a referência W3C COGA indicada nos documentos de governança. Esta seção traduz esses princípios em verificações práticas, sem substituir a auditoria formal.

### 6.1 Controles

- [ ] Ações essenciais podem ser realizadas por teclado.
- [ ] Ações essenciais podem ser realizadas por toque.
- [ ] Controles alternativos previstos no projeto continuam disponíveis.
- [ ] Inclinação do aparelho não é o único método para realizar uma ação.
- [ ] Foco de teclado é visível e segue uma ordem compreensível.
- [ ] Botões têm rótulos claros e áreas de toque adequadas.

### 6.2 Informação visual

- [ ] A informação não depende somente de cor.
- [ ] Formas, ícones ou rótulos complementam diferenças cromáticas.
- [ ] Contraste entre alvo, cenário, pista e interface é suficiente.
- [ ] Textos não são incorporados em imagens de fundo.
- [ ] Instruções são curtas, concretas e apresentadas no momento necessário.
- [ ] A tela não acumula elementos desnecessários fora da área de jogo ativo; respeitar a diretriz interna de 1–3 instruções ou decisões principais por tela quando aplicável.

### 6.3 Movimento e áudio

- [ ] Áudio pode ser desligado sem perda de informação essencial.
- [ ] Movimento reduzido diminui animações não essenciais.
- [ ] Não há flashes intensos ou alternância rápida de luminância.
- [ ] Efeitos de conquista não provocam tremor ou clarão desnecessário.
- [ ] Pausa e encerramento não dependem de animação para serem percebidos.
- [ ] O modo de baixa estimulação mantém a tarefa compreensível.

### 6.4 Compreensão e previsibilidade

- [ ] A pessoa entende o objetivo antes de iniciar uma tarefa nova.
- [ ] Mudanças de regra são comunicadas antes de serem exigidas.
- [ ] O feedback explica o que aconteceu sem humilhar ou culpar.
- [ ] É possível pausar e retomar sem perder progresso de forma inesperada.
- [ ] A pessoa sabe quando uma sessão terminou.
- [ ] Encerrar antes do fim não é apresentado como falha moral ou pessoal.

## 7. Validação por perfil etário

A direção em avaliação é separar 7–10, 11–14, 15–17 e 18+. Essa divisão só deve ser ativada depois de auditoria, revisão do GDD e análise de compatibilidade com dados existentes.

| Aspecto | 7–10 | 11–14 | 15–17 | 18+ |
|---|---|---|---|---|
| Linguagem | Concreta e direta | Direta, sem infantilização | Respeitosa e adequada à adolescência | Adulta, objetiva e sem tom infantil |
| Explicação da tarefa | Passos curtos e exemplos | Instruções claras e contexto | Maior autonomia sem pressupor domínio | Controles e regras explicados sem excesso de simplificação |
| Resumo | Feedback simples e acolhedor | Feedback claro e não comparativo | Leitura contextualizada | Painel detalhado, com limites das métricas explicados |
| Pressão/progressão | Sem pressão por continuidade | Sem punição por pausa | Sem FOMO ou cobrança | Sem gamificação coercitiva |

Esta tabela orienta testes de linguagem e usabilidade; não autoriza criar mecânicas clínicas diferentes nem pressupor que a idade determine habilidade individual.

### Testes específicos

- [ ] Nenhuma faixa recebe linguagem infantilizada indevidamente.
- [ ] A faixa 18+ tem apresentação adulta, sem aumento artificial de velocidade/dificuldade.
- [ ] A faixa 15–17 não é automaticamente tratada como adulta.
- [ ] O perfil antigo `adults` é tratado conforme regra de compatibilidade documentada, sem inferir idade exata.
- [ ] Dados de um perfil não aparecem em outro.
- [ ] A troca de perfil não apaga histórico sem aviso e migração aprovados.

## 8. Validação visual dos biomas e guardiões

### 8.1 Fundos dos biomas

Para cada bioma (`river`, `clouds`, `forest`, `nebula`):

- [ ] Fundo carrega no primeiro acesso.
- [ ] Fundo aparece na camada correta do Canvas.
- [ ] Pista e alvos continuam legíveis.
- [ ] Elementos centrais do fundo não parecem alvos ou obstáculos.
- [ ] Recorte funciona em telas largas e estreitas.
- [ ] Não há distorção visível da proporção.
- [ ] Falha do asset aciona fallback e não impede jogar.
- [ ] Modo de baixa estimulação reduz ou remove movimento ambiental não essencial.
- [ ] Fundo está presente no cache offline.

### 8.2 Guardiões e celebrações

- [ ] Sprite de gameplay permanece nítido em seu tamanho de uso.
- [ ] Retrato de celebração é um asset próprio, não ampliação de sprite pequeno.
- [ ] Retrato não tem texto, controles ou interface achatados.
- [ ] Animação de sincronização é suave e não usa flash intenso.
- [ ] O guardião é apresentado como marco narrativo, não como inimigo a destruir.
- [ ] Encerramento antecipado não usa a arte de vitória de maneira enganosa.
- [ ] O mapeamento visual corresponde ao mundo correto.

## 9. Responsividade e dispositivos

Testar, no mínimo, os seguintes contextos:

- desktop com mouse e teclado;
- notebook com viewport reduzida;
- smartphone estreito em orientação retrato;
- smartphone em orientação paisagem;
- tablet;
- dispositivo de desempenho modesto, quando disponível.

Verificar:

- [ ] Nenhum controle essencial fica fora da tela.
- [ ] A interface não sobrepõe a área essencial do jogo.
- [ ] Texto permanece legível sem zoom horizontal.
- [ ] Canvas mantém proporção e escala coerentes.
- [ ] Toque não dispara ações acidentais por sobreposição.
- [ ] A orientação suportada é comunicada sem bloquear indevidamente a pessoa.
- [ ] O jogo não exige hardware ou sensor específico como única forma de interação.

Registrar aparelho/navegador, dimensão de viewport, sistema operacional, método de entrada e limitações observadas. Não declarar compatibilidade universal com base em um único dispositivo.

## 10. Offline, cache e desempenho

### 10.1 Offline

- [ ] Depois do primeiro carregamento bem-sucedido, abrir o jogo sem conexão.
- [ ] Iniciar e concluir uma sessão offline.
- [ ] Abrir telas de campanha e resumo offline.
- [ ] Verificar disponibilidade de todos os assets essenciais.
- [ ] Confirmar que dados locais persistem após fechar e reabrir.
- [ ] Atualizar a versão do cache sem limpar progresso.
- [ ] Simular asset ausente e verificar fallback.

### 10.2 Desempenho

Medir em dispositivo representativo, não apenas em desktop de desenvolvimento:

- tempo até a primeira tela utilizável;
- tempo até iniciar uma partida;
- fluidez percebida durante gameplay;
- uso de memória e impacto do conjunto de imagens;
- tempo de abertura de telas com retratos e fundos;
- comportamento após sessões repetidas.

O objetivo é evitar travamentos, congelamentos, recarregamentos inesperados e queda de responsividade. Quando houver orçamento técnico de desempenho definido, registrá-lo aqui com dispositivo, navegador, método de medição e justificativa. Não inventar um número de referência sem medição.

## 11. Repetitividade, fadiga e dosagem

Testes de usabilidade devem observar, sem pressionar a pessoa a continuar:

- se a tarefa parece repetitiva;
- se a regra fica clara ou confusa;
- se a pessoa percebe cansaço, desconforto, enjoo ou sobrecarga sensorial;
- se deseja pausar ou encerrar;
- se a tela de pausa é fácil de encontrar;
- se a duração e o ritmo parecem adequados;
- se a pessoa entende que pode parar sem perder valor ou ser punida.

Não converter a duração média de uso em objetivo de retenção. Uma sessão mais longa não é automaticamente melhor. O jogo deve respeitar a dose e os limites definidos pelo processo de governança, sem importar diretamente a dosagem de outro produto ou protocolo.

## 12. Testes de comunicação e entendimento

Verificar se a pessoa interpreta corretamente:

- o que o jogo está pedindo em cada etapa;
- o que significa concluir uma missão;
- a diferença entre guardião alcançado e inimigo derrotado;
- a diferença entre progresso da campanha e resultado de uma sessão;
- a natureza descritiva e limitada das métricas;
- que os indicadores não constituem diagnóstico;
- que encerrar uma sessão é uma escolha válida.

Mensagens que sugerem cura, tratamento, melhora clínica comprovada ou diagnóstico devem ser rejeitadas até que exista base e autorização apropriadas. A linguagem do produto deve manter a distinção entre experiência lúdica, hipótese de design e evidência científica.

## 13. Segurança, privacidade e dados

- [ ] Não há chatbot aberto ou canal de conversa não moderado destinado a menores.
- [ ] Não são solicitados dados pessoais desnecessários.
- [ ] Não há publicidade ou rastreamento incorporado sem decisão formal e revisão.
- [ ] Dados locais são tratados como não confiáveis ao serem lidos e apresentados.
- [ ] Backups são validados antes de substituir dados existentes.
- [ ] A interface explica de modo compreensível o que é salvo localmente.
- [ ] Não há envio remoto implícito de desempenho ou identificação.
- [ ] A experiência não incentiva exposição pública de resultados pessoais.

Qualquer proposta de conta, sincronização, analytics remoto, compartilhamento social ou coleta de dados deve abrir uma decisão própria e passar pela governança antes de implementação.

## 14. Procedimento de execução a cada mudança

Para cada etapa ou conjunto coerente de alterações:

1. **Registrar a intenção.** Identificar decisões de design afetadas e riscos previstos.
2. **Auditar antes de implementar.** Usar o Guardião do Padrão Ouro quando a mudança tocar mecânica, progressão, perfis, personalização, dados, dosagem ou conteúdo.
3. **Implementar em escopo limitado.** Evitar misturar mudanças independentes que dificultem localizar regressões.
4. **Executar testes automatizados.** Rodar `npm test` e registrar o resultado real.
5. **Executar verificações manuais pertinentes.** Não marcar itens que não foram efetivamente testados.
6. **Revisar regressões.** Conferir acessibilidade, responsividade, offline, dados e efeitos colaterais.
7. **Atualizar documentação.** Atualizar GDD, decisões, guia de assets e `STATE.md` conforme aplicável.
8. **Registrar limitações.** Se um teste não pôde ser executado, declarar exatamente o que falta e por quê.
9. **Concluir somente com evidência.** Não marcar uma funcionalidade como validada porque o código foi escrito ou porque os testes antigos passaram.

## 15. Modelo de relatório de validação

```markdown
# Relatório de Validação — [mudança/versão]

- **Data:** AAAA-MM-DD
- **Responsável:**
- **Commit/revisão:**
- **Escopo testado:**
- **Ambiente:** navegador, sistema, dispositivo, viewport
- **Decisões relacionadas:** D-XXX
- **Auditoria do Padrão Ouro:** veredito e referência

## Testes automatizados
- Comando executado:
- Resultado:
- Testes adicionados/alterados:
- Falhas e limitações:

## Testes manuais
| ID | Resultado | Evidência/observação |
|---|---|---|
| | PASSOU / FALHOU / NÃO EXECUTADO | |

## Acessibilidade e responsividade
- Resultado:
- Barreiras encontradas:
- Correções pendentes:

## Dados, campanha e offline
- Resultado:
- Compatibilidade de dados:
- Cache e fallback:

## Riscos conhecidos
- [ ] Nenhum conhecido
- Descrever:

## Pendências
- [ ] Nenhuma
- Descrever:

## Veredito
- [ ] VALIDADO NO ESCOPO TESTADO
- [ ] VALIDADO COM RESSALVAS
- [ ] NÃO VALIDADO

**Observação:** este relatório não representa evidência de eficácia clínica ou transferência cognitiva.
```

## 16. Critério final de qualidade

Uma mudança está pronta quando o comportamento foi testado, os dados permanecem íntegros, a experiência continua acessível, os assets têm procedência conhecida, o funcionamento offline foi preservado quando aplicável e a documentação descreve com honestidade o que foi feito.

**O jogador não precisa provar que consegue continuar. O jogo precisa oferecer uma experiência que faça sentido enquanto ele está aqui.**

---

## 17. Registro de Execução — Validação Final (Etapa 9 · 30/11/2026)

### O que foi executado e verificado
1. **Suíte automatizada (`npm test`):** **56/56 testes passando** (`tests/adaptive.test.mjs`, `tests/ergonomics.test.mjs`, `tests/phase2.test.mjs`, `tests/phase3_map.test.mjs`, `tests/smoke.test.mjs`, `tests/sprites.test.mjs`, `tests/stage1_security_lifecycle.test.mjs`, `tests/stage2_celebration.test.mjs`, `tests/stage3_campaign.test.mjs`, `tests/stage4_profiles_migration.test.mjs`, `tests/stage5_progress_panel.test.mjs`, `tests/stage6_biomes.test.mjs`, `tests/stage7_guardians.test.mjs`, `tests/stage8_customization.test.mjs`, `tests/stage9_validation.test.mjs`).
2. **Integridade do Service Worker (`sw.js` `trilha-do-foco-v15`):** 35/35 arquivos de `src/` + `index.html`, `manifest.webmanifest` e `./` presentes no precache; 0 caminhos quebrados; limpeza de caches antigos validada no evento `activate`.
3. **Validação responsiva e funcional em navegador real (Google Chrome headless via Playwright contra `scripts/serve.mjs`):**
   - **Desktop (`1280×800`):** fluxo completo (criação de tripulante → check-in de energia → mapa → início de missão → alternância de Modo Baixo Estímulo → teclado `ArrowRight` + `Escape` para Pausa Segura), `0` erros de página (`pageerror`), `0` overflow horizontal.
   - **Mobile Retrato (`390×844`):** fluxo completo validado, `0` erros de página, `0` overflow horizontal.
   - **Mobile Paisagem (`844×390`):** fluxo completo validado, `0` erros de página, `0` overflow horizontal.
   - *Observação honesta:* o navegador registrou 404 automático para `/favicon.ico` (recurso opcional não declarado em `<head>`), sem impacto em nenhum asset do jogo.

### O que NÃO foi executado nesta etapa (pendências para ciclos futuros)
1. **Testes presenciais de usabilidade com usuários reais** (crianças 7–10, adolescentes 11–17, adultos 18+ e pessoas com daltonismo/baixa visão).
2. **Testes em aparelhos móveis físicos** (sensação tátil de toque, desempenho térmico/FPS em Android de entrada real, acelerômetro/inclinação real e instalação PWA offline em modo avião no celular).
3. **Estudos científicos de eficácia:** este documento e a suíte automatizada validam qualidade técnica e ergonomia, **não** demonstram eficácia clínica ou terapêutica.



---

## 18. Registro de Execução — Plano de Correção P0–P2 e Validação Reproduzível (01/12/2026)

1. **ESLint rigoroso (`npm run lint`):** **0 erros** em `src/`, `sw.js`, `scripts/` e `tests/` (`eslint` versionado em `devDependencies` + `package-lock.json`).
2. **Suíte unitária e de contratos (`npm run test:unit`):** **165/165 testes passando** em 29 arquivos (`node --test`), cobrindo:
   - **PRIV-01..06 + M-07 (`tests/storage_privacy.test.mjs`):** exclusão persistente verificável (`principal`, `_bak`, `_corrupt`, chave legada), falhas de cota/segurança, IDs robustos e deduplicação na hidratação.
   - **ADP-01..06 + RT SD (`tests/adaptive.test.mjs`):** blocos independentes de 4 estímulos, rejeição de eventos desconhecidos, ausência de dupla penalização e desvio-padrão amostral sobre média exata.
   - **DOS-01..07 (`tests/dosage_retention.test.mjs`):** retenção dos 366 dias de calendário mais recentes, rejeição de datas inválidas, teto de 86.400s/dia e poda imediata em `addPlayedSeconds()`.
   - **MET-01..06 + Memória unitária (`tests/progress_data_integrity.test.mjs`):** recálculo estrito de percentuais e `d'` pelos contadores e registro unitário (`roundsCompleted: 1`) na Memória de Trabalho.
   - **M-02, M-03, M-04, M-08 (`tests/ui_races_hud_tilt.test.mjs`):** inclinação sustentada (`tiltEngaged`), `--primary-hover` nos 4 temas, `getDailyDosageStatus()` e semântica ARIA do HUD.
   - **M-05, M-09, TTS, Symlink (`tests/sw_lifecycle.test.mjs`, `tests/audio_tts.test.mjs`, `tests/serve.test.mjs`):** `waitUntil` síncrono no `sw.js v23`, cancelamento de osciladores via `GainNode` mestre, TTS estritamente local (`localService === true`) e proteção contra travessia por link simbólico (`fs.realpath`).
3. **Smoke E2E estrito (`npm run test:e2e` / `scripts/smoke-e2e.mjs`):** executado em Playwright Chromium real (`1280×800`, `390×844` e `844×390` + cenários C-01 exclusão após reload, M-03 `--primary-hover` nos 4 temas, M-04 diálogo gentil de meta diária e M-08 semântica do HUD) com falha obrigatória caso `playwright` não esteja instalado.
4. **Pendências para selo final:** validação manual em hardware físico (leitor de tela, zoom 200%, reduced motion, inclinação real, áudio e benchmark de 60 fps em Android de entrada).

---

## 19. Plano Modular de Validação E2E (`E2E-01`..`E2E-06`) e Benchmark em Dispositivo Real

### 19.1 Cenários E2E em Navegador Real (Playwright / Chromium + WebKit)

| ID | Fluxo Validado | Critérios de Aceite Observáveis |
|---|---|---|
| **E2E-01** | Onboarding e tripulação | Criar tripulante em cada uma das 4 faixas (`kids`, `teens`, `teens_plus`, `adults`), confirmar criação em 2 passos, verificar tema adulto e `Nave Limpa` padrão em `15–17`/`18+`, e excluir tripulante via modal acessível `openConfirmModal` (`role="alertdialog"`, sem `window.confirm`) com verificação pós-reload (C-01). |
| **E2E-02** | Ciclo completo de missão, pausa e troca de foco | Iniciar missão, atravessar aquecimento (`tutorial1`), escolher símbolo-alvo (`intro2`), responder Go/No-Go, acionar Pausa Segura (`P`/`Esc`/botão), retomar sem duplicação de `rAF`, atravessar troca de foco (`rule_switch`) e concluir em `celebration → summary`. |
| **E2E-03** | Persistência após reload e resiliência de storage | Recarregar a página após concluir fase e alterar preferências (`lowStim`, bioma, nave, limite diário); confirmar restauração integral via `localStorage` e recuperação automática via `_bak` + quarentena `_corrupt` quando `trilha_do_foco_crew_v2` é corrompido. |
| **E2E-04** | Exportação, importação e corridas assíncronas | Exportar `.json`, limpar storage ou criar novo perfil, importar o backup e confirmar restauração de fase, insígnias, sessões, Memória de Trabalho e totais; testar rejeição segura de JSON inválido, payload > 512 KB e cancelamento seguro sob troca de perfil durante leitura assíncrona (M-06). |
| **E2E-05** | Acessibilidade, teclado e zoom 200% | Navegar por teclado (`Tab`/`Shift+Tab`/`Enter`/`Esc`) verificando Focus Trap e `inert` em modais, alvos táteis `>= 44×44 px` em retrato/paisagem, reflow sem scroll horizontal sob zoom 200%, `prefers-reduced-motion` dinâmico, semântica do HUD (`role="progressbar"`, M-08) e pré-visualização `@media print` A4. |
| **E2E-06** | Offline real e atualização de Service Worker | Carregar online, registrar `sw.js v23`, ativar modo offline no navegador, recarregar a página e completar uma missão + abrir Painel de Evolução; simular atualização de versão de cache verificando limpeza de caches antigos sem perda de dados locais. |

### 19.2 Protocolo Objetivo de Benchmark em Dispositivo Real (Hardware Físico)

> **Nota metodológica:** os resultados de `npm test` (unitários/estáticos em Node.js) **não** medem fluidez térmica, alocação de GPU ou comportamento real de Safari iOS/Android. O benchmark abaixo deve ser executado em aparelhos físicos antes de declarações de desempenho móvel:

- **Dispositivos-alvo mínimos:**
  1. **Android de entrada** (ex.: 3–4 GB RAM, Chrome Mobile atualizado, tela 60 Hz).
  2. **iPhone com Safari iOS** (WebKit real, modo retrato e paisagem com *notch* / `safe-area-inset`).
- **Métricas obrigatórias e coleta:**
  1. **Frame time p95 (ms):** medir durante 2 minutos de gameplay contínuo com Guardião ativo (`bossLockOn`), registrando p50/p95 via DevTools Performance / Web Inspector (meta prática: p95 ≤ 20 ms em 60 Hz, sem quedas sustentadas abaixo de 45 fps).
  2. **Memória em rotação de tela:** alternar retrato ↔ paisagem 10 vezes consecutivas durante gameplay e pausa, verificando estabilização do heap JS e ausência de vazamento de canvas offscreen (`tintedCache` limitado a 16 entradas).
  3. **Retomada de `AudioContext` e TTS após background:** enviar o navegador para segundo plano por 30 s, bloquear/desbloquear a tela, retornar à aba, confirmar Auto-Pausa Segura e validar retomada limpa de som procedural (`GentleAudio`) e leitura PT-BR (`speakPtBr`) sem travar a fila.
  4. **Consumo de CPU/bateria em pausa:** deixar a tela na **Pausa Segura** por 5 minutos confirmando `0` chamadas de `requestAnimationFrame` ativas e queda imediata do uso de CPU/GPU.
