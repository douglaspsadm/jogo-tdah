# Análise Integrada das 3 Pesquisas Iniciais e da Gravação de Tela — Base para o Desenvolvimento do Jogo TDAH

Este documento consolida a análise crítica das **3 pesquisas científicas e de mercado iniciais** (`docs/pesquisas/01..03`, posteriormente complementadas pelas pesquisas `04` e `05` no acervo de 5 documentos do repositório) e a **dissecação técnica da gravação de tela** do jogo de referência (`EndeavorRx` — versão demo, 5m06s, 2340×1080 @ 60fps), convertendo todos os achados em **decisões concretas de Game Design, Arquitetura e Conformidade Legal** para desenvolver um jogo próprio, gratuito/acessível, neuroafirmativo e em português brasileiro.

---

## 1. Síntese Crítica das 3 Pesquisas

### 1.1 Pesquisa 1 — *EndeavorRx e EndeavorOTC: Funcionamento, FDA, Evidências e Uso Real*
- **O que funciona (mecanismo ativo):** Motor adaptativo *closed-loop* (SSME™) baseado em **dupla tarefa motora-perceptiva simultânea** (navegação contínua + discriminação seletiva *Go/No-Go*), recalibrando velocidade e complexidade em tempo real para manter o jogador na borda superior da sua capacidade atencional.
- **Evidência real (sem exageros):** Autorizado pela FDA como adjuvante para melhorar atenção medida em teste computadorizado (TOVA), com **0% de eventos adversos graves**. Contudo, meta-análises independentes (EAGG / Westwood et al., 2023; Oh et al., 2024; Lin et al., 2025) mostram o **"hiato de transferência"**: treino cognitivo abstrato melhora escores laboratoriais, mas tem efeito pequeno/limitado em funções executivas cotidianas (BRIEF) e hiperatividade, sendo **complementar** (nunca substituto de terapia/medicação).
- **Dores reais dos usuários (oportunidades diretas para o nosso jogo):**
  1. **Monotonia e fadiga cognitiva** após ~2 semanas (falta de narrativa, variedade de biomas/desafios e pausas regulatórias).
  2. **Ergonomia e eventos adversos vestibulares:** inclinar celular pequeno causa toques acidentais, náusea (1,8% em adultos), cefaleia (1,4%–1,9%) e exclusão de quem tem limitação motora.
  3. **Instabilidade no Android** (nota cai de 4,0 no iOS para 2,7–3,0 em celulares Android — plataforma majoritária no Brasil).
  4. **Barreiras de acesso:** inglês, custo elevado (US$ 99/mês Rx; US$ 24,99/mês OTC), renovação automática silenciosa (que penaliza especialmente pessoas com TDAH) e ausência de liberação comercial no Brasil (ainda sob análise da Anvisa via Eurofarma).
  5. **Acessibilidade:** cautela/exclusão para **daltonismo** (alvos diferenciados principalmente por cor) e **epilepsia fotossensível** (efeitos piscantes/aceleração sonora estressante).

### 1.2 Pesquisa 2 — *Plano Científico, Tecnológico e Regulatório para Plataforma Gratuita de Apoio ao TDAH*
- **Por que só "treino de atenção" não basta:** O TDAH envolve déficits nas três funções executivas nucleares (**memória de trabalho, controle inibitório e flexibilidade cognitiva**), alta comorbidade com **dislexia (22,6%–40%)** e **desregulação emocional estrutural** (g = 1,17–1,20).
- **Diretrizes de UX e Acessibilidade (W3C COGA + Evidência Tipográfica):**
  - Máximo de **1 a 3 elementos/instruções por tela** nos menus e tutoriais.
  - Fontes *sans-serif* limpas e familiares, **zero itálico** (OpenDyslexic apenas opcional, pois não supera sans-serif comum em estudos experimentais).
  - Fundos limpos com alto contraste atrás de texto; salvamento contínuo local (evitar perda de progresso ao bloquear a tela, falha crítica relatada no GraphoGame).
  - **Personagens-guia fixos** como sinalizadores de transição mental (modelo Khan Academy Kids).
- **Gamificação Ética (Zero *Dark Patterns*):**
  - Proibir *loot boxes*, *streaks* que punem faltas, perda de vidas, cronômetros regressivos punitivos em leitura/reflexão, *FOMO* e rolagem infinita.
  - Usar **micro-missões de 5 minutos**, progresso transparente por domínio (*mastery*), aviso gentil de encerramento (*wrap-up*, inspirado no Mightier) e controle sensorial em 1 toque.
- **Motor Adaptativo e Stack Aberta:**
  - *Bayesian Knowledge Tracing* (BKT) com parâmetro de **deslize/impulsividade** $P(S)$ e **esquecimento** $P(F)$ (evita punir um clique impulsivo e agenda revisões espaçadas).
  - Arquitetura **PWA *offline-first* + empacotamento Android (TWA/Capacitor)** + IndexedDB + voz local (Web Speech / Piper TTS) para rodar bem em celulares Android simples no Brasil sem depender de internet ou APIs pagas.

### 1.3 Pesquisa 3 — *Ecossistema de Jogos Terapêuticos, Transferência Real e Governança Legal*
- **O que transfere melhor para a vida real:** Jogos que ensinam **habilidades explícitas** (estratégias emocionais de TCC/TREC como *REThink* e *SPARX*, regulação fisiológica/pausa como *Mightier*, organização/planejamento como *Plan-It Commander*) superam treinos cognitivos puramente abstratos em desfechos cotidianos.
- **Quatro salvaguardas obrigatórias:**
  1. **Prevenção de *Internet Gaming Disorder* (IGD):** teto diário saudável (ex.: 15–25 min/dia em micro-missões) + encerramento gentil + alinhamento às diretrizes da SBP.
  2. **Efeito de superjustificação vs. aversão ao atraso:** evitar recompensas extrínsecas controladoras (moedas/prêmios obrigatórios que corroem motivação intrínseca, $d = -0{,}40$); usar **feedback imediato informacional** focado em progresso, domínio e escolha criativa.
  3. **Zero *chatbot* aberto de IA para menores:** diretrizes APA e American Psychiatric Association (2025–2026) — a IA pode ajudar a desenvolver o software, mas o jogo deve usar **narrativas determinísticas e curadas**, nunca conversa aberta com IA sobre sofrimento infantil.
  4. **Blindagem Regulatória no Brasil (2026):**
     - **ANVISA RDC nº 657/2022:** posicionar estritamente como jogo **educacional, lúdico e de bem-estar** (não diagnóstico, não dispositivo médico/SaMD, não substituto de tratamento).
     - **CFP Res. nº 31/2022 (SATEPSI):** não aplicar testes psicológicos psicométricos restritos.
     - **ECA Digital (Lei nº 15.211/2025, em vigor desde mar/2026) e LGPD:** privacidade máxima por padrão, zero anúncios, zero trackers, zero *loot boxes*, zero perfilamento emocional comercial, uso sem cadastro obrigatório.

---

## 2. Análise Técnica da Gravação de Tela (`EndeavorRx Demo` — 5m06s)

A gravação analisada (`Screen_Recording_20261130_065527_Ende...`, 2340×1080 landscape, 60fps, duração 5m06s) captura uma sessão completa de onboarding e calibração da versão demo do **EndeavorRx** em smartphone Android.

### 2.1 Linha do Tempo Observada (Frame a Frame)

| Tempo | Fase da Sessão | O Que Acontece na Tela | Análise de Design & UX |
|---|---|---|---|
| **00:00 – 00:18** | Abertura & Regra 1 | Ambiente 3D de rio congelado (*Icy River*), piloto em hovercraft. Mentora exibe instrução curta: *"Try to hit the purple Power Zones, and avoid the walls"* + botão `→`. | **Acerto:** onboarding em 1 frase (COGA) sem parede de texto. Ensina uma mecânica de cada vez (*scaffolding*). |
| **00:24 – 00:42** | Treino Isolado (Tarefa 1) | Navegação pelo rio cruzando *Power Zones* triangulares roxas. Ícone `"Tilt to move!"` no topo direito; apenas botão Pausa (`||`) no topo esquerdo. | **Acerto:** HUD ultralimpo (sem placar, vidas ou cronômetro). **Risco:** exige inclinação física exclusiva (*tilt*), sem alternativa tátil. |
| **00:48 – 01:00** | Introdução da Tarefa 2 (*Go/No-Go*) | Tela escurecida pausa o jogo: *"Target Only The Highlighted Specimen"* mostrando 3 criaturas (azul, vermelha destacada, amarela). Surge botão `"Target"` no canto inferior direito. | **Acerto:** pausa clara para nova regra e botão grande para polegar. **Falha crítica:** as 3 criaturas têm **silhueta quase idêntica**, diferenciando-se quase só por cor (barreira para daltonismo). |
| **01:00 – 01:42** | Dupla Tarefa Guiada | Jogador navega nas *Power Zones* enquanto criaturas surgem sobre o rio (azul = ignorar em 01:00; vermelho = tocar em 01:24 → partículas verdes em 01:36). | **Acerto:** erro não gera *Game Over* nem trava a fase; feedback de acerto é imediato e suave. |
| **01:48** | Transição de Calibração | Mentora de jaleco aparece: *"This step tailors the experience to your child, ensuring the treatment is as effective as possible."* | **Acerto:** explica o propósito da adaptação de forma acolhedora e transparente. |
| **02:28 – 03:49** | Perseguição ao "Boss" (Medidor Vivo de Progressão) | Uma nave-chefe ("Boss") surge no horizonte à frente. Conforme o jogador acerta *Power Zones* e alvos, os rastros nos propulsores crescem, a velocidade sobe e o Boss se aproxima; quando erra/perde ritmo (`03:13–03:22`), o Boss se afasta de volta. | **Insight central de progressão:** o Boss funciona como **termômetro espacial de ritmo** — o jogador *enxerga* sua aceleração e aproximação sem precisar de placar numérico. |
| **03:58, 04:16 e 04:34** | Clímax: **Perseguição Turbo (*Lock-On* + *Greyscale Shift*)** | Quando o jogador encosta no Boss, a **velocidade dispara**, surgem **linhas brancas de velocidade (*speed lines*)**, um **feixe roxo de energia** conecta a nave ao Boss e **o fundo inteiro fica em preto e branco**, mantendo coloridos apenas o Boss, o feixe, as zonas e o alvo vermelho. Se perder o combo (`04:07`, `04:25`), o feixe solta e a cor volta. | **Mecanismo genial:** o preto e branco entra no **pico de alta velocidade** (não em modo lento) para preservar contraste figura-fundo enquanto a velocidade e a cadência atingem o máximo. |
| **04:43 – 05:00** | Captura do Boss + Encerramento Gentil | Em `04:43`, o feixe completa a carga e o Boss **explode em luz azul/dourada** (clímax de vitória). Em `04:48`, fechamento positivo: *"Great job explorer! Looking forward to having you back!"*, seguido da tela comercial da demo. | **Acerto:** entrega sensação real de conquista e clímax antes do encerramento gentil, sem punição. |

### 2.2 O Que Aproveitar vs. O Que Superar no Nosso Jogo

| Aspecto | O que funciona bem na referência (princípio científico) | O que o nosso jogo fará diferente e melhor (100% original) |
|---|---|---|
| **Mecânica Núcleo** | Dupla tarefa adaptativa (*tracking* motor + discriminação *Go/No-Go*) com ajuste *closed-loop* sem *Game Over*. | Manter o princípio científico de dupla tarefa + adaptação *closed-loop*, **adicionando modos de flexibilidade cognitiva (troca de regra anunciada) e memória de trabalho** para reduzir monotonia e ampliar funções executivas. |
| **Controles e Ergonomia** | Apenas inclinação (*Tilt*) + toque no botão `Target`. | **Controles híbridos configuráveis:** Arrastar/Botões na tela (padrão acessível), Teclado/Setas (desktop/tablet) **e** Inclinação opcional — eliminando náusea vestibular e atendendo limitações motoras. |
| **Acessibilidade Visual (Daltonismo)** | Criaturas quase idênticas diferenciadas principalmente por cor (vermelho/amarelo/azul). | **Dupla codificação obrigatória:** todo alvo e distrator combina **Forma Geométrica Única + Cor de Alto Contraste + Ícone/Padrão** (ex.: Estrela Dourada vs. Losango Roxo vs. Círculo Azul). |
| **Sobrecarga Sensorial** | Aceleração de áudio e efeitos 3D pesados (trava em Android básico). | **2D/2.5D leve em Canvas 2D (meta mensurável de 60 fps em Android de entrada, pendente de benchmark em hardware físico)** + **Modo Baixo Estímulo em 1 toque** (inspirado no *greyscale shift* observado em 04:00, reduzindo saturação do fundo para destacar alvos) + controle independente de som/efeitos. |
| **Transferência para a Vida Real** | Apenas treino abstrato de atenção; sem módulo emocional ou rotina. | **Ciclo Completo de 5 minutos:** (1) Check-in rápido de Energia/Conforto (5s) → (2) Micro-missão jogável (3–4 min) com **Botão de Pausa Segura** (respiração visual 60s) → (3) Encerramento gentil com **Ponte para o Cotidiano** (ex.: 1 micro-ação de foco/calma fora da tela). |
| **Dosagem & Ética** | Bloqueio rígido e assinatura cara em inglês. | **100% em PT-BR, gratuito/aberto, offline-first (PWA)**, teto diário configurável com *wrap-up* gentil, zero *dark patterns*, zero cadastro obrigatório. |

---

## 3. Proposta Inicial de Arquitetura e Game Design (Blueprint v0.1)

### 3.1 Conceito Original (Clean-Room)
- **Proposta:** Um jogo de exploração leve em **biomas variados e calmos** (ex.: *Trilha das Nuvens*, *Rio dos Vagalumes*, *Bosque dos Ventos* — trocando de tema para combater a monotonia das 2 semanas), onde o jogador guia um **veículo/companheiro estilizado** por uma rota suave (2.5D/top-down em HTML5 Canvas) executando micro-missões de **3 a 5 minutos**.
- **Públicos-alvo com adaptação de tom:**
  - **Infantojuvenil (7–14 anos):** visual lúdico, personagem-guia acolhedor, feedback encorajador.
  - **Jovens e Adultos (15+):** visual limpo/minimalista, métricas transparentes de consistência de foco e tempo de reação (sem estética infantilizada).

### 3.2 Motor Adaptativo (*Closed-Loop* + Anti-Impulsividade)
O motor de dificuldade ajusta em janelas móveis (a cada 10–15 segundos ou 5 estímulos):
1. **Desempenho na Navegação:** porcentagem de tempo na trilha / passagem por zonas de fluxo.
2. **Discriminação Seletiva (*Go/No-Go*):** taxa de acertos (*hits*), falsos alarmes (*commission errors* = impulsividade) e omissões (*omission errors* = desatenção) + variabilidade do tempo de reação (*RT variability*, marcador clássico de atenção no TDAH).
3. **Regra de Adaptação Gentil:**
   - Acertos consistentes → aumenta suavemente velocidade da trilha, frequência de estímulos ou ativa um desafio de **flexibilidade cognitiva** (troca anunciada do símbolo-alvo com pausa de 2 segundos).
   - Queda de precisão ou rajada de erros impulsivos → reduz ritmo automaticamente, ativa **suporte de saliência visual** (dessaturação suave do fundo para destacar o alvo) e nunca exibe tela de derrota.

### 3.3 Stack Técnica Recomendada (MVP Offline-First)
- **Frontend / Engine:** Web App **PWA (HTML5 Canvas 2D + ES Modules Vanilla JS)** — arquitetura leve, zero dependência pesada de produção, projetada com **meta mensurável de 60 fps (p95 ≤ 20 ms) em Android de entrada, tablet e desktop (pendente de medição em aparelho físico conforme `docs/plano-de-validacao.md §19.2`)**, 100% offline via Service Worker.
- **Persistência:** `IndexedDB` / `localStorage` com salvamento contínuo (à prova de bloqueio de tela) + exportação/importação local em JSON (sem servidor, privacidade total).
- **Áudio:** Web Audio API procedural suave (tons calmos sem estresse) + opção de mudo em 1 toque.
- **Testes:** `node --test` para lógica pura do motor adaptativo (*closed-loop* / BKT) + Playwright para validação visual e de responsividade (Mobile landscape/portrait e Desktop).

### 3.4 Roteiro de Desenvolvimento (Fases)
1. **Fase 0 (Concluída):** Análise das 3 pesquisas + análise da gravação de tela + criação do repositório privado `douglaspsadm/jogo-tdah` com documentação e guardrails.
2. **Fase 1 — MVP Jogável (Core Loop):**
   - Tela inicial minimalista (COGA) + escolha de perfil (Infantojuvenil / Jovem-Adulto) + Check-in rápido de Energia.
   - Tutorial escalonado em 2 passos (Navegação → Dupla Tarefa *Go/No-Go* com Forma+Cor).
   - Micro-missão de 3–5 min com controles híbridos (Toque/Arrastar, Botões, Teclado, Inclinação opcional), motor adaptativo *closed-loop*, **Modo Foco (dessaturação de fundo)** e **Botão de Pausa Segura** (respiração guiada).
   - Encerramento gentil com métricas claras de consistência (sem *dark patterns*) e teto diário configurável.
3. **Fase 2 — Variedade & Funções Executivas:**
   - 3 biomas visuais distintos, módulo de **Flexibilidade Cognitiva** (troca de regra anunciada) e **Memória de Trabalho** (sequência curta visual).
   - Painel opcional de acompanhamento local (pais/adulto) com histórico offline e exportação de relatório/cartão de conversa imprimível (PDF).
4. **Fase 3 — Polimento PWA, Testes e Co-Design:**
   - Instalação PWA offline + testes em celulares Android reais + validação com usuários neurodivergentes.
