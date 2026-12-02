# Game Design Document (GDD) — Trilha do Foco

> **Versão:** 1.2 (Sincronizada com Etapas 0–14 e Auditoria Técnica Blocos 1–9)  
> **Escopo:** Jogo digital **educacional, lúdico e de bem-estar** (offline-first, PWA, PT-BR) para apoiar atenção sustentada/seletiva, funções executivas e regulação emocional no TDAH.  
> **Aviso Regulatório:** Projetado como ferramenta estritamente educacional, lúdica e de bem-estar, sem finalidade diagnóstica, curativa ou terapêutica; o enquadramento regulatório frente à **ANVISA RDC nº 657/2022** deve ser confirmado conforme a finalidade pretendida e as funcionalidades disponibilizadas. Não constitui nem substitui avaliação psicológica (**CFP Res. nº 31/2022**), acompanhamento médico, medicação ou psicoterapia, e opera 100% localmente sem nuvem (**LGPD, incluindo Art. 14**, e **ECA Digital — Lei nº 15.211/2025**).

---

## 1. Fundação Neurocientífica (O "Porquê" de Cada Mecânica)

O design do **Trilha do Foco** traduz diretamente cinco mecanismos consolidados nos 5 documentos de pesquisa:

| Mecanismo Neurocientífico | Base Empírica | Como Vira Mecânica no Jogo |
|---|---|---|
| **Gestão de Interferência (*Interference Management*)** | *NeuroRacer* (Anguera & Gazzaley, *Nature*, 2013); Gazzaley, Clapp & Nobre | **Dupla tarefa simultânea:** manter a nave nas **Zonas de Fluxo** (rede de alerta / controle visuomotor contínuo) **enquanto** responde a estímulos *Go/No-Go* (rede executiva / resolução de conflito). |
| **Modulação *Top-Down* (Amplificação + Supressão)** | Gazzaley & Nobre; EEG de Teta Frontal Medial (MFT, 4–7 Hz; Gallen et al., 2021) | Treina separadamente **amplificação** (clicar rápido no símbolo-alvo = reduzir omissões) e **supressão** (ignorar distratores visuais = reduzir falsos alarmes). |
| **Escada Psicofísica *Closed-Loop* (75%–85%)** | Mishra & Gazzaley (2014); Stamatis et al. (*Translational Psychiatry*, 2024) | O algoritmo ajusta velocidade e cadência continuamente para manter o jogador na **zona ótima de 75%–85% de sucesso**, monitorando **$d'$ (sensibilidade discriminativa)**, tempo de reação e precisão de navegação — **sem *Game Over***. |
| **BKT com Deslize Impulsivo $P(S)$ e Esquecimento $P(F)$** | Benchmarks *pyBKT* (AUC 0,83–0,85); aversão ao atraso (Mies et al., 2018) | **Sinal experimental interno (`state.mastery`):** calculado em memória sem controlar velocidade, progressão ou revisão nesta versão (que usa a escada 75%–85% em blocos independentes de 4 estímulos). Mantém feedback imediato **informacional** (evitando o efeito de superjustificação de Deci, Koestner & Ryan, 1999, $d = -0{,}40$). |
| **Superação do Hiato de Transferência (*Near* → *Far*)** | EAGG (Westwood et al., 2023); Oh et al. (2024); Lee et al. (2025); Lin et al. (2025) | Reconhece que treino cognitivo abstrato (*bottom-up*) não basta sozinho: acopla **regulação emocional explícita (Pausa Segura)**, **troca de regra (flexibilidade cognitiva)** e **Ponte para o Cotidiano** (micro-ação real fora da tela). |

---

## 2. Jornada Completa do Jogador (Tela por Tela)

### Tela 1 — Tripulação Local & Seletor de Idade (Entrada Única e Limpa — W3C COGA)
Ao abrir o jogo, a tela exibe **4 faixas etárias** (sem cadastro, sem anúncios, sem poluição visual) e permite até **6 tripulantes independentes** no mesmo aparelho:
1. **`kids` — 7 a 10 anos (`Explorador`):**
   - Tom lúdico com personagem-guia (*Luma*), frases curtas e zero jargão clínico, velocidade inicial calma (`0.42`), `0` trocas de foco no Mundo 1, durações `60/180/240s` (sem oferta de 5 min), meta diária recomendada (soft limit) de **15 min/dia**.
2. **`teens` — 11 a 14 anos (`Navegador`):**
   - Tom de aventura equilibrado (*Vega*), velocidade inicial (`0.52`), **troca anunciada de foco**, durações `60/180/240/300s`, exibição de **Tempo de Reação (ms)**, meta diária recomendada de **20 min/dia**.
3. **`teens_plus` — 15 a 17 anos (`Adolescente`):**
   - Linguagem direta e maior autonomia (*Vega*), **Nave Limpa** como padrão, velocidade inicial `0.60`, troca anunciada de foco, durações `60/180/240/300s`, exibição de **Tempo de Reação (ms)** (sem texto aberto pós-sessão, conforme ECA Digital), meta diária recomendada de **25 min/dia**.
4. **`adults` — 18+ anos (`Foco & Clareza`):**
   - Visual limpo e adulto (`[data-age-profile="adults"]`), **Nave Limpa** padrão, mesma velocidade inicial de `teens_plus` (`0.60`, sem penalização por idade), troca de foco ativa, exibição de **Tempo de Reação (ms)**, **Índice de Discriminação ($d'$)** com contexto educacional e reflexão voluntária estritamente local (18+), meta diária recomendada de **25 min/dia**.

### Tela 2 — Preparação, Check-in de Energia & Higiene do Sono
Antes de jogar (leva menos de 10 segundos):
- **Check-in de Energia e Conforto (`D-013`):** *Calmo e pronto*, *Agitado / acelerado* ou *Cansado / sem energia*. Se o jogador escolher *Agitado* ou *Cansado*, o jogo ativa o **Modo Baixo Estímulo** e oferece opcionalmente uma sessão mais calma (`1 min`, ritmo `0.9x`).
- **Alerta de Higiene do Sono (Automático após 21h):** seguindo a IFU e a Sociedade Brasileira de Pediatria (SBP), entre 21h e 5h aparece um aviso gentil recomendando evitar telas 1–2h antes de dormir.
- **Dica Ambiental (1 linha):** *"Sente-se confortável, silencie notificações e use fones se puder."*
- **4 Mundos / Biomas (fonte única `src/config/worlds.js`) + Constelações Infinitas:** *Vale dos Vagalumes* (`river`), *Ilhas das Nuvens* (`clouds`), *Bosque dos Ventos* (`forest`) e *Nebulosa Calma* (`nebula`), evitando fadiga de cenário único.
- **Duração da Micro-Missão:** `1 min`, `3 min`, `4 min` (para todas as faixas) e `5 min` (apenas `11+`).
- **Controles Acessíveis:** Toque/Arrastar, Botões `◀ ▶` (≥ 44×44 px) e Teclado ativos por padrão; **Inclinar aparelho (acelerômetro)** disponível apenas como **opção voluntária** (eliminando náusea vestibular e atendendo limitações motoras).
- **Leitura em Voz Alta (TTS Local Condicional):** os botões `🔊 Ouvir` aparecem exclusivamente quando o navegador disponibiliza voz PT-BR local verificável (`localService === true`), sem fallback para vozes remotas/nuvem.

### Tela 3 — Gameplay 2.5D (Onboarding Escalonado + Dupla Tarefa)
O fluxo dentro da missão segue o *scaffolding* (uma regra por vez):
1. **Aquecimento de Navegação (`12s` na Fase 1 longa; `6s` em fases 2+ ou missões de 1 min):** o jogador apenas conduz a nave pelas **Zonas de Fluxo roxas** na pista em perspectiva 2.5D, sem estímulos distrativos.
2. **Pausa Explicativa da Regra *Go/No-Go*:** o cenário escurece e mostra os **3 símbolos com dupla codificação** (Forma + Cor + Padrão interno, 100% acessível para daltonismo):
   - **Estrela Dourada** (5 pontas + ponto central)
   - **Losango Azul** (losango + losango interno)
   - **Hexágono Coral** (6 lados + anel interno)
   - O símbolo-alvo aparece destacado por um anel verde brilhante (e pode ser escolhido pelo jogador na entrada da missão).
3. **Missão Adaptativa em Ciclo Fechado:**
   - O jogador mantém a nave passando pelas Zonas de Fluxo enquanto símbolos surgem em perspectiva acima da pista (proporção Go/No-Go progressiva `D-016`: 50% no Mundo 1, até 60% para `kids` e 65% para `11+` no Mundo 3+).
   - Deve acionar **`ALVO`** (botão grande no canto inferior direito ou tecla `Espaço`) **apenas** quando aparecer o símbolo-alvo, inibindo o clique nos distratores.
   - **Escada Psicofísica (75%–85% em blocos independentes de 4 estímulos):**
     - Ao completar 4 estímulos válidos, calcula a acurácia exclusivamente sobre esse bloco e limpa integralmente o buffer após a decisão (inclusive na faixa de manutenção 75%–85%, sem carregar resultados do bloco anterior):
     - Acurácia `> 85%` → aumenta suavemente velocidade e frequência.
     - Acurácia entre `75% e 85%` → mantém na zona ótima de calibração.
     - Acurácia `< 75%` ou 2 cliques impulsivos seguidos (sem duplicar redução já aplicada pela escada) → desacelera suavemente e ativa o **Modo Foco (*Greyscale Shift*)**: o cenário de fundo fica dessaturado (versão pré-renderizada sem `ctx.filter`), deixando em cor viva apenas o alvo, a trilha e a nave!
   - **Troca de Foco Anunciada:** nas fases que habilitam troca de foco, um aviso pausa a pista e anuncia o novo símbolo-alvo, exercitando flexibilidade cognitiva sem surpresa punitiva.

### Tela 4 — HUD Ultralimpo e Pausa Segura
- **HUD mínimo:** apenas botão **Pausa Segura (`❚❚`)**, lembrete visual do símbolo-alvo, barra de progresso semântica (`role="progressbar"`, sem contagem regressiva ansiosa), botão **1-toque Modo Foco (`◐`)** e **1-toque Som (`🔊/🔇` com `aria-label` dinâmico e cancelamento de osciladores agendados)**.
- **Pausa Segura (sempre acessível + auto-pausa em background e após 28s de inatividade):** abre um círculo animado de **respiração visual guiada (ritmo 4-4)**, lembrete corporal (*"alongue ombros e mãos"*) e opção de retomar ou encerrar gentilmente sem perder o progresso salvo.

### Tela 5 — Encerramento Gentil + Ponte para a Vida Real
- Mensagem acolhedora (nunca "Game Over" ou nota escolar).
- **Métricas transparentes (feedback informacional):**
  - *Fluxo na Trilha (%)* — precisão visuomotora (`n de N`)
  - *Atenção Seletiva (%)* — amplificação / taxa de acertos (`n de N`)
  - *Controle do Impulso (%)* — supressão / rejeição correta de distratores (`n de N`)
  - Para `teens`, `teens_plus` e `adults`: *Tempo de Reação Médio (ms ± DP amostral sobre média exata)*
  - Para `adults` (18+): *Discriminação ($d'$)* — métrica educacional de Teoria de Detecção de Sinal (`>= 4` alvos e `>= 4` distratores)
- **Check-in Emocional 1 Toque (`D-015`) e Ponte para o Cotidiano:** 1 micro-ação concreta fora da tela (`dailyTips` curados sem repetição imediata).
- **Contador de Dosagem Diária (soft limit gentil):** exibe minutos focados hoje frente à meta recomendada da faixa etária (`10`–`30 min/dia`) e apresenta recomendação gentil antes de iniciar nova missão quando a meta é alcançada, sem bloqueio punitivo.

---

## 3. O Que É Proibido no Jogo (Regras Inegociáveis)
- **Zero *dark patterns*:** sem *loot boxes*, sem *streaks* que punem faltas, sem perda de vidas, sem cronômetro regressivo estressante, sem anúncios, sem *FOMO*.
- **Zero *chatbot* aberto de IA** conversando com crianças ou adolescentes (diretrizes APA e American Psychiatric Association, 2025–2026).
- **Zero coleta de dados na nuvem:** o núcleo do jogo opera 100% offline no aparelho (PWA + `localStorage`), projetado com práticas alinhadas à LGPD (incluindo Art. 14) e ao ECA Digital (Lei nº 15.211/2025) — o que representa desenho técnico de privacidade local, não certificação jurídica formal.
- **Zero dependência exclusiva de cor ou acelerômetro:** acessível para daltonismo e limitações motoras; sem aceleração sonora estressante ou flashes fotossensíveis.

---

## 4. Evolução Planejada (Fases 2 e 3)
- **Fase 2 — Funções Executivas & Família (Concluída):**
  - Painel local de evolução (Expedição + Insígnias + Registro de Sessões + Memória de Trabalho separada).
  - Cartão imprimível A4 em PDF (*"Ponte de Conversa / Rotina Primeiro → Depois"*).
  - Mini-modo opcional de **Memória de Trabalho** (sequências curtas sem cronômetro).
- **Fase 3 — Co-Design e Validação em Campo:**
  - Testes em celulares Android de entrada e Safari iOS (portrait e landscape) + validação de usabilidade com pessoas com TDAH (crianças, famílias e adultos).

---

## 5. Upgrade Visual 2D Animado (Conformidade `guardiao-padrao-ouro` + W3C COGA)
- **Nave em 3 camadas + Pilotos (`src/engine/sprites.js` + `src/assets/`):**
  - Ordem exata de renderização em `renderPlayer()`: rastros + `nave-fogo.png` (pulsando com `effSpeed` e brilho dourado no `bossLockOn`) → `piloto-*.png` (Raposa `🦊`, Golfinho `🐬`, Coruja `🦉` com *follow-through* nas curvas) → `nave-casco.png` → `nave-cupula.png`.
  - Inclinação lateral (*banking* até `±14°`), flutuação senoidal suave e *squash & stretch* ao cruzar Zonas de Fluxo.
  - **Variação de cor via canvas offscreen** (`CRAFT_SKINS`: `classic`, `comet`, `aurora`, `emerald`, `solar`, `sapphire`) gerada uma única vez por skin (LRU 16) para manter 60fps em Android de entrada.
  - **Guardrail Adolescentes/Adultos (`teens_plus` 15–17 e `adults` 18+):** opção **"Nave Limpa (sem mascote)"** disponível no seletor de piloto, Ajustes e como padrão limpo para `15–17` e `18+`.
- **4 Guardiões Distintos por Mundo + Constelações Infinitas:**
  - Mundo 1 (`boss-vagalume.png`), Mundo 2 (`boss-manta.png`), Mundo 3 (`boss-forest.png`), Mundo 4 (`boss-prisma.png`) e Mundos 5+ (Constelações Infinitas) ciclando os 4 modelos com variação de cor offscreen distinta por Mundo.
- **Cenário Paralaxe Suave (`BIOMES`) & Baixo Estímulo:**
  - 4 cenários WebP otimizados + detalhes ambientais apenas nas margens externas e horizonte (baixo contraste, dessaturados no `greyscaleBlend`).
  - Quando `lowStim` ou `prefers-reduced-motion` (inclusive mudança dinâmica em tempo real) está ativo, a flutuação é reduzida, chamas ficam estáveis e partículas/detalhes decorativos são ocultados. Alvos `SPECIMENS` mantêm formas geométricas puras com dupla codificação.

---

## 6. Evolução Estrutural — Etapas 0 a 3 (Concluídas)
- **Auditoria & Decisões (`docs/decisoes-de-design.md`):** propostas A–H avaliadas sob os 6 pilares do Guardião Padrão Ouro, separando explicitamente evidência científica de hipótese de UX.
- **Ciclo de Vida, Segurança HTML e Integridade de Métricas (Etapa 1):**
  - `FocusGameEngine` encerra `requestAnimationFrame`, listeners, `resizeReflowTimer` e `pendingBossSwitchMs` de forma idempotente ao concluir ou sair da missão.
  - Renderização de tripulação, resumo, KPIs e histórico via DOM API segura (`textContent`) e sanitização estruturada em `parseBackupJson()`.
  - Métricas sem observações preservam `null` (exibem *"Dados insuficientes"*), nunca são plotadas como `0%` no SVG de evolução e exibem contagem `n de N` + contexto explicativo não clínico para $d'$ e Tempo de Reação.
- **Sistema de Celebrações e Encerramentos (Etapa 2):**
  - Fluxo `GAMEPLAY → CELEBRAÇÃO → RESUMO → ESCOLHA` sem espera obrigatória nem auto-avanço (`src/engine/celebration.js`, `screen-celebration` com foco acessível e `sw.js` `v10`).
  - Quatro variantes: **A** (Missão concluída), **B** (Mundo concluído na 5ª fase), **C** (Encerramento voluntário respeitoso, sem som de vitória nem desbloqueio indevido) e **D** (Experiência adulta minimalista).
- **Campanha 4 Mundos × 5 Fases + Infinito Coerente (Etapa 3):**
  - `src/engine/campaign.js` alinhado a `STAGES_PER_WORLD = 5` (Fases 1–20 + Constelações 21+) com metadados completos (`worldNumber`, `stageInWorld`, `worldName`, `originalBiome`, `guardianKey`, `narrativeGoal`, `gameplayGoal`, `ruleSwitches`, `speedScale`, `unlock`).
  - `speedScale` contido (`1.00` a `1.22`, reiniciando suavemente na entrada de cada novo mundo) para que a dificuldade real continue calibrada individualmente pela escada adaptativa 75%–85%.
- **Identidade Adolescente (15–17) e Adulta (18+ "Foco & Clareza") (Etapa 4):**
  - Quatro faixas em `src/config/profiles.js` (`kids` 7–10, `teens` 11–14, `teens_plus` 15–17, `adults` 18+) compartilhando o mesmo motor adaptativo (sem aumentar velocidade automaticamente para adultos).
  - Tema CSS minimalista `[data-age-profile="adults"]`, Nave Limpa padrão para 15–17 e 18+, e confirmação voluntária não destrutiva para perfis `adults` legados (`confirmLegacyAgeProfile()` em `src/engine/crew.js` + banner `#legacy-age-banner`).
- **Novo Painel de Evolução Modularizado & Ergonomia Mobile (Etapa 5):**
  - Separação explícita no Painel (`src/ui/progress-panel.js` + `src/engine/progress.js`) entre **A. Progresso da Expedição** (mundos explorados, fases concluídas, Guardiões alcançados, naves/biomas desbloqueados e próximo destino) e **B. Registro de Sessões** (contagens `n/N`, duração, fase, bioma, TR±variabilidade e $d'$ educacional).
  - Gráfico histórico SVG acessível com 3 séries (atenção seletiva, rejeição de distratores e navegação) esclarecendo que a faixa 75%–85% é referência de calibração do motor adaptativo, não meta normativa universal.
  - Reflexão pós-sessão voluntária e 100% local (`saveSessionReflection()`), estritamente restrita a adultos (`18+`).
  - Ergonomia mobile: `safe-area-inset-*`, layout compacto em modo paisagem, `touch-action: none`, Auto-Pausa Segura em `visibilitychange`/`blur`, compensação de `spawnedAt` na pausa e atualização imediata de `reducedMotion` em `setLowStim()`.
- **Evolução Visual dos Quatro Biomas (Etapa 6):**
  - 4 cenários originais 16:9 em WebP otimizado (`src/assets/biomes/biome-{river,clouds,forest,nebula}-bg.webp`, 30–81 KB cada), com ~55% centrais calmos e detalhes nas margens, sem pista, nave, Guardião, UI ou texto.
  - Refatoração de `FocusGameEngine.render()` (`src/engine/game.js`) em camadas explícitas (fundo WebP com *cover* proporcional ou fallback procedural → pista central limpa semitransparente → elementos dinâmicos), preservando a paisagem estática no modo de baixo estímulo (`lowStim`) e `prefers-reduced-motion` sem partículas nem `speedLines`.
  - Pré-carregamento assíncrono em `src/engine/sprites.js`, precache offline em `sw.js` (`v13`) e catálogo atualizado em `docs/guia-de-assets-visuais.md`.
- **Nova Identidade dos Quatro Guardiões (Etapa 7):**
  - 4 Guardiões distintos para os 4 Mundos: `boss-vagalume` (Vale dos Vagalumes), `boss-manta` (Ilhas das Nuvens), `boss-forest` (novo sprite 512×512 RGBA para Bosque dos Ventos) e `boss-prisma` (Nebulosa Calma), mantendo retrocompatibilidade com nomes legados e chave `bossCaptures`.
  - 4 retratos dedicados 512×512 RGBA (`src/assets/guardians/guardian-{vagalume,manta,forest,prism}-portrait.png`) integrados na tela de celebração (`src/engine/celebration.js`) e em cache offline (`sw.js` `v14+`).
  - Linguagem acolhedora de encontro/conexão/sintonia e efeitos suaves em `triggerBossCaptureFx()`, `renderBoss()` e feixe harmônico (`game.js`), sem flashes intensos nem partículas no modo baixo estímulo.
- **Sistema de Personalização Desacoplado (Etapa 8):**
  - Separação explícita de `originalBiome`, `selectedBiome`, `selectedCraft` e `worldGuardian` (`resolveMissionCustomization()` em `src/engine/campaign.js` e `FocusGameEngine` em `src/engine/game.js`), preservando o Guardião do mundo mesmo ao trocar o cenário.
  - Seletor rápido de bioma e nave desbloqueados antes de qualquer fase disponível, com botão **"Restaurar bioma original do mundo"** e persistência local sem alterar o progresso da campanha (`src/engine/storage.js`).
- **Validação Final e Documentação Completa (Etapa 9):**
  - Integridade 100% verificada entre `src/` e `sw.js` (`v15`), 56/56 testes automatizados passando e validação responsiva em navegador headless (Desktop, Mobile Retrato e Mobile Paisagem), documentados em `docs/plano-de-validacao.md` e `docs/guia-de-assets-visuais.md`.



---

## 7. Sincronia Consolidada com o Código Atual (Etapas 10 a 14 · 01/12/2026)

- **4 Faixas Etárias reais (`src/config/profiles.js`):** `kids` (7–10, `initialSpeed 0.42`, durações `60/180/240s`, teto `15 min`, `maxSpecimenAdvanceRate 0.78`, `chaseSpawnFactor 0.85`, sem `TR`/`d'`, zero jargão e `0` trocas de foco no Mundo 1), `teens` (11–14, `0.52`, `60/180/240/300s`, teto `20 min`, `maxSpecimenAdvanceRate 0.92`, `chaseSpawnFactor 0.78`, `TR` visível), `teens_plus` (15–17, `0.60`, `maxSpecimenAdvanceRate 1.05`, `chaseSpawnFactor 0.72`, `Nave Limpa` padrão, `TR` visível) e `adults` (18+, `0.60`, `maxSpecimenAdvanceRate 1.05`, `chaseSpawnFactor 0.72`, `Nave Limpa` padrão, `TR`, `d'` educacional e reflexão local privada).
- **4 Mundos, 4 Biomas e 4 Guardiões (fonte única `src/config/worlds.js`):** Vale dos Vagalumes (`river` / `boss-vagalume`), Ilhas das Nuvens (`clouds` / `boss-manta`), Bosque dos Ventos (`forest` / `boss-forest`) e Nebulosa Calma (`nebula` / `boss-prisma`), com Constelações Infinitas na Fase 21+.
- **Métricas Educacionais — Fórmulas, Denominadores e Amostra Mínima:**
  - `navigationAccuracy`: `round((zonesHit / zonesTotal) * 100)` (`null` se `zonesTotal === 0`).
  - `selectiveAttention`: `round((hits / targetsShown) * 100)` (`null` se `targetsShown === 0`).
  - `impulseControl`: `round((correctRejections / distractorsShown) * 100)` (`null` se `distractorsShown === 0`).
  - `avgReactionMs`: média dos RTs de acertos válidos no intervalo `150 <= reactionTimeMs <= 10000` (`null` se vazio).
  - `rtVariabilityMs`: desvio padrão **amostral** (`n - 1`) para `rts.length >= 3` (`null` abaixo de 3).
  - `dPrime`: Teoria de Detecção de Sinal (correção log-linear `+0.5 / +1`), exigindo `MIN_DPRIME_TRIALS_PER_TYPE = 4` alvos e 4 distratores (`null` abaixo disso).
- **Observação regulatória (ANVISA RDC 657/2022 / CFP Res. 31/2022):** a faixa 75–85% é referência teórica da literatura usada apenas como parâmetro interno de calibração adaptativa — nunca promessa clínica ou diagnóstica.
- **Recursos Implementados (Etapas 10–14 + Auditoria Técnica Rodadas 1–3 + Plano de Correção P0–P2):** Painel de Evolução (Expedição + Insígnias + Registro de Sessões com métricas recalculadas pelos contadores + Memória de Trabalho unitária), exclusão persistente verificável (`deleteCrewMemberPersisted`), retenção dos 366 dias mais recentes, Cartão A4 PDF (`beforeprint` + `@page`), check-in de energia gentil (`D-013`), check-in emocional 1 toque e `dailyTips` curados (`D-015`), proporção Go/No-Go progressiva (`D-016`), continuidade adaptativa conservadora (`D-017`), critério anti-AFK + pausa por inatividade (28s) com `tiltEngaged`, `inert` + Focus Trap, toast acessível sem `alert()`, TTS estritamente local (`localService === true`), cancelamento de áudio via `GainNode` mestre, ícones PWA `maskable` dedicados e `sw.js v23`.

---

## 8. Direção de Áudio — Paisagem Sonora da Nave (Auditada pelo `guardiao-padrao-ouro` · ⚠️ Aprovada com Guardrails)

- **Princípio geral:** o áudio faz o jogador sentir que está viajando pelo espaço sem competir com outras experiências sonoras (como audiobooks/podcasts), valorizando também o silêncio. 100% procedural via Web Audio API (`src/engine/audio.js`, zero arquivos MP3/WAV no cache offline).
- **Hierarquia em 4 camadas:**
  1. **Ambiente (Nave e propulsores):** grafo persistente único (zero alocação por frame) com ruído marrom filtrado em passa-baixa (`lowpass ≤ 250 Hz`) + sub-oscilador senoidal discreto (`68–88 Hz`), modulando suavemente com velocidade e manobras laterais — mantendo limpa a faixa da voz humana (`300 Hz–3,4 kHz`).
  2. **Interação (Acerto de alvo):** resposta rápida e satisfatória ("ver + ouvir + sentir") combinando dois tons curtos suaves com vibração tátil breve (`navigator.vibrate(18)` com *cooldown* de 120ms e fallback silencioso no iOS).
  3. **Eventos (Portais e Mudança de mundo):** portais comuns permanecem silenciosos para evitar repetição; portais especiais (início da sintonia com o Guardião) têm assinatura cristalina própria; desbloqueio/chegada a um novo mundo dispara sequência ascendente de 3 tempos (*transição → descoberta → novo ambiente*).
  4. **Perigo / Encontro (Boss / Guardião):** presença grave suave ao surgir no horizonte (~48% da missão), pulsos discretos progressivos de carregamento do feixe/laser (3 patamares limpos sem zumbido estridente) e assinatura expressiva de disparo/impacto/sincronização na captura.
- **Guardrails de Acessibilidade e Convivência:**
  - `navigator.audioSession.type = 'ambient'` quando suportado (não interrompe audiobooks/podcasts no mobile).
  - Limitador suave (`DynamicsCompressorNode`) + 3 controles independentes no Modal de Ajustes (W3C COGA): **Som da nave (ambiente)**, **Efeitos de ação** e **Vibração (toque tátil)**, além do **Mudo em 1 toque (`🔊/🔇`)** no HUD.
  - Desligamento automático do som contínuo da nave e da vibração no **Modo Baixo Estímulo (`lowStim`)**, `prefers-reduced-motion`, **Pausa Segura**, `visibilitychange` e `pagehide`.

