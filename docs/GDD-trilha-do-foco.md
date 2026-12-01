# Game Design Document (GDD) — Trilha do Foco

> **Versão:** 1.0 (Integrando as 5 pesquisas científicas + análise da gravação de tela)  
> **Escopo:** Jogo digital **educacional, lúdico e de bem-estar** (offline-first, PWA, PT-BR) para apoiar atenção sustentada/seletiva, funções executivas e regulação emocional no TDAH.  
> **Aviso Regulatório:** Não é dispositivo médico (fora de SaMD na ANVISA RDC nº 657/2022), não aplica testes psicológicos privativos (CFP Res. nº 31/2022) e não substitui acompanhamento médico, medicação ou psicoterapia.

---

## 1. Fundação Neurocientífica (O "Porquê" de Cada Mecânica)

O design do **Trilha do Foco** traduz diretamente cinco mecanismos consolidados nos 5 documentos de pesquisa:

| Mecanismo Neurocientífico | Base Empírica | Como Vira Mecânica no Jogo |
|---|---|---|
| **Gestão de Interferência (*Interference Management*)** | *NeuroRacer* (Anguera & Gazzaley, *Nature*, 2013); Gazzaley, Clapp & Nobre | **Dupla tarefa simultânea:** manter a nave nas **Zonas de Fluxo** (rede de alerta / controle visuomotor contínuo) **enquanto** responde a estímulos *Go/No-Go* (rede executiva / resolução de conflito). |
| **Modulação *Top-Down* (Amplificação + Supressão)** | Gazzaley & Nobre; EEG de Teta Frontal Medial (MFT, 4–7 Hz; Gallen et al., 2021) | Treina separadamente **amplificação** (clicar rápido no símbolo-alvo = reduzir omissões) e **supressão** (ignorar distratores visuais = reduzir falsos alarmes). |
| **Escada Psicofísica *Closed-Loop* (75%–85%)** | Mishra & Gazzaley (2014); Stamatis et al. (*Translational Psychiatry*, 2024) | O algoritmo ajusta velocidade e cadência continuamente para manter o jogador na **zona ótima de 75%–85% de sucesso**, monitorando **$d'$ (sensibilidade discriminativa)**, tempo de reação e precisão de navegação — **sem *Game Over***. |
| **BKT com Deslize Impulsivo $P(S)$ e Esquecimento $P(F)$** | Benchmarks *pyBKT* (AUC 0,83–0,85); aversão ao atraso (Mies et al., 2018) | Impede que um único clique impulsivo regrida o progresso; usa feedback imediato **informacional** (evitando o efeito de superjustificação de Deci, Koestner & Ryan, 1999, $d = -0{,}40$). |
| **Superação do Hiato de Transferência (*Near* → *Far*)** | EAGG (Westwood et al., 2023); Oh et al. (2024); Lee et al. (2025); Lin et al. (2025) | Reconhece que treino cognitivo abstrato (*bottom-up*) não basta sozinho: acopla **regulação emocional explícita (Pausa Segura)**, **troca de regra (flexibilidade cognitiva)** e **Ponte para o Cotidiano** (micro-ação real fora da tela). |

---

## 2. Jornada Completa do Jogador (Tela por Tela)

### Tela 1 — Seletor de Idade (Entrada Única e Limpa — W3C COGA)
Ao abrir o jogo, a tela exibe **apenas 3 cartões grandes** (sem cadastro, sem anúncios, sem poluição visual):
1. **7 a 10 anos (`Explorador`):**
   - Tom lúdico com personagem-guia (*Luma*), frases curtas, velocidade inicial mais calma (`0.32`), sem troca abrupta de regra na primeira missão, teto diário saudável de **15 min/dia**.
2. **11 a 14 anos (`Navegador`):**
   - Tom de aventura equilibrado (*Vega*), velocidade intermediária (`0.42`), **troca anunciada de regra** na metade da missão (flexibilidade cognitiva), teto diário de **20 min/dia**.
3. **15+ anos / Adultos (`Foco & Clareza`):**
   - Visual limpo e adulto (sem estética infantilizada), velocidade inicial `0.48`, troca de regra ativa, exibição de **Tempo de Reação (ms)** e **Índice de Discriminação ($d'$)** no resumo, teto diário de **25 min/dia**.

### Tela 2 — Preparação, Check-in de Energia & Higiene do Sono
Antes de jogar (leva menos de 10 segundos):
- **Check-in de Energia e Conforto:** *Calmo e pronto*, *Agitado / acelerado* ou *Cansado / sem energia*. Se o jogador escolher *Agitado* ou *Cansado*, o jogo sugere automaticamente ativar o **Modo Baixo Estímulo**.
- **Alerta de Higiene do Sono (Automático após 21h):** seguindo a IFU e a Sociedade Brasileira de Pediatria (SBP), se o relógio local passar das 21h, aparece um aviso gentil recomendando evitar telas 1–2h antes de dormir.
- **Dica Ambiental (1 linha):** *"Sente-se confortável, silencie notificações e use fones se puder."*
- **Escolha do Bioma (antimonotonia):** *Rio dos Vagalumes*, *Trilha das Nuvens* ou *Bosque dos Ventos* (evita a fadiga de cenário único relatada após 2 semanas no EndeavorRx).
- **Duração da Micro-Missão:** `1 min` (teste rápido), `3 min` (micro-missão padrão) ou `5 min` (completa).
- **Controles Acessíveis:** Toque/Arrastar, Botões `◀ ▶` e Teclado ativos por padrão; **Inclinar aparelho (acelerômetro)** disponível apenas como **opção voluntária** (eliminando náusea vestibular e atendendo limitações motoras).

### Tela 3 — Gameplay 2.5D (Onboarding Escalonado + Dupla Tarefa)
O fluxo dentro da missão segue o *scaffolding* (uma regra por vez):
1. **Aquecimento de Navegação (14 segundos):** o jogador apenas conduz a nave pelas **Zonas de Fluxo roxas** na pista em perspectiva 2.5D, sem estímulos distrativos.
2. **Pausa Explicativa da Regra *Go/No-Go*:** o cenário escurece e mostra os **3 símbolos com dupla codificação** (Forma + Cor + Padrão interno, 100% acessível para daltonismo):
   - **Estrela Dourada** (5 pontas + ponto central)
   - **Losango Azul** (losango + losango interno)
   - **Hexágono Coral** (6 lados + anel interno)
   - O símbolo-alvo aparece destacado por um anel verde brilhante.
3. **Missão Adaptativa em Ciclo Fechado:**
   - O jogador mantém a nave passando pelas Zonas de Fluxo enquanto símbolos surgem em perspectiva acima da pista.
   - Deve acionar **`ALVO`** (botão grande no canto inferior direito ou tecla `Espaço`) **apenas** quando aparecer o símbolo-alvo, inibindo o clique nos distratores.
   - **Escada Psicofísica (75%–85%):**
     - Acurácia recente `> 85%` → aumenta suavemente velocidade e frequência.
     - Acurácia entre `75% e 85%` → mantém na zona ótima de neuroplasticidade.
     - Acurácia `< 75%` ou 2 cliques impulsivos seguidos → desacelera suavemente e ativa o **Modo Foco (*Greyscale Shift*)**: o cenário de fundo fica dessaturado (preto e branco suave), deixando em cor viva apenas o alvo, a trilha e a nave!
   - **Troca de Regra Anunciada (11–14 e 15+):** na metade da missão, um aviso pausa a pista e anuncia o novo símbolo-alvo, exercitando flexibilidade cognitiva sem surpresa punitiva.

### Tela 4 — HUD Ultralimpo e Pausa Segura
- **HUD mínimo:** apenas botão **Pausa Segura (`❚❚`)**, lembrete visual do símbolo-alvo, barra de progresso suave (sem contagem regressiva ansiosa), botão **1-toque Modo Foco (`◐`)** e **1-toque Som (`🔊/🔇`)**.
- **Pausa Segura (sempre acessível):** abre um círculo animado de **respiração visual guiada (ritmo 4-4)**, lembrete corporal (*"alongue ombros e mãos"*) e opção de retomar ou encerrar gentilmente sem perder o progresso salvo.

### Tela 5 — Encerramento Gentil + Ponte para a Vida Real
- Mensagem acolhedora (nunca "Game Over" ou nota escolar).
- **Métricas transparentes (feedback informacional):**
  - *Fluxo na Trilha (%)* — precisão visuomotora
  - *Atenção Seletiva (%)* — amplificação / taxa de acertos
  - *Controle do Impulso (%)* — supressão / rejeição correta de distratores
  - Para 11–14 e 15+: *Tempo de Reação Médio (ms)*
  - Para 15+: *Discriminação ($d'$)* — métrica real de Teoria de Detecção de Sinal
- **Ponte para o Cotidiano:** 1 micro-ação concreta fora da tela (ex.: *"Escolha apenas 1 tarefa para começar pelos próximos 5 minutos"*).
- **Contador de Dosagem Diária:** exibe minutos focados hoje frente ao teto saudável da faixa etária (prevenção de IGD e fadiga).

---

## 3. O Que É Proibido no Jogo (Regras Inegociáveis)
- **Zero *dark patterns*:** sem *loot boxes*, sem *streaks* que punem faltas, sem perda de vidas, sem cronômetro regressivo estressante, sem anúncios, sem *FOMO*.
- **Zero *chatbot* aberto de IA** conversando com crianças ou adolescentes (diretrizes APA e American Psychiatric Association, 2025–2026).
- **Zero coleta de dados na nuvem:** tudo roda 100% offline no aparelho (PWA + `localStorage` / `IndexedDB`), em conformidade com LGPD e ECA Digital (Lei nº 15.211/2025).
- **Zero dependência exclusiva de cor ou acelerômetro:** acessível para daltonismo e limitações motoras; sem aceleração sonora estressante ou flashes fotossensíveis.

---

## 4. Evolução Planejada (Fases 2 e 3)
- **Fase 2 — Funções Executivas & Família:**
  - Painel local de evolução (gráfico simples de consistência e $d'$ ao longo das semanas, sem dados na nuvem).
  - Cartão imprimível em PDF (*"Ponte de Conversa / Rotina Primeiro → Depois"*) para pais, professores ou organização pessoal.
  - Mini-modo opcional de **Memória de Trabalho** (recordar 2–3 símbolos em sequência entre trechos).
- **Fase 3 — Co-Design e Validação:**
  - Testes em celulares Android de entrada e tablets (portrait e landscape) + validação de usabilidade com pessoas com TDAH (crianças, famílias e adultos).

---

## 5. Upgrade Visual 2D Animado (Conformidade `guardiao-padrao-ouro` + W3C COGA)
- **Nave em 3 camadas + Pilotos (`src/engine/sprites.js` + `src/assets/`):**
  - Ordem exata de renderização em `renderPlayer()`: rastros + `nave-fogo.png` (pulsando com `effSpeed` e brilho dourado no `bossLockOn`) → `piloto-*.png` (Raposa `🦊`, Golfinho `🐬`, Coruja `🦉` com *follow-through* nas curvas) → `nave-casco.png` → `nave-cupula.png`.
  - Inclinação lateral (*banking* até `±14°`), flutuação senoidal suave e *squash & stretch* ao cruzar Zonas de Fluxo.
  - **Variação de cor via canvas offscreen** (`CRAFT_SKINS`: `classic`, `comet`, `aurora`, `emerald`, `solar`, `sapphire`) gerada uma única vez por skin para manter 60fps em Android de entrada.
  - **Guardrail Adultos (15+):** opção **"Nave Limpa (sem mascote)"** disponível no seletor de piloto, Ajustes e como padrão limpo para adultos.
- **Guardiões / Bosses por Mundo:**
  - Mundo 1 (`boss-vagalume.png`), Mundo 2 (`boss-manta.png`), Mundo 3 (`boss-prisma.png`) e Mundos 4+ ciclando os 3 modelos com variação de cor offscreen distinta por Mundo/Constelação.
- **Cenário Paralaxe Suave (`BIOMES`) & Baixo Estímulo:**
  - Detalhes ambientais apenas nas margens externas e horizonte (baixo contraste, dessaturados no `greyscaleBlend`).
  - Quando `lowStim` ou `prefers-reduced-motion` está ativo, a flutuação é reduzida, chamas ficam estáveis e detalhes decorativos de cenário são ocultados. Alvos `SPECIMENS` mantêm formas geométricas puras com dupla codificação.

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

- **4 Faixas Etárias reais (`src/config/profiles.js`):** `kids` (7–10, `initialSpeed 0.42`, durações `60/180/240s`, teto `15 min`, sem `TR`/`d'`, zero jargão e `0` trocas de foco no Mundo 1), `teens` (11–14, `0.52`, `60/180/240/300s`, teto `20 min`, `TR` visível), `teens_plus` (15–17, `0.60`, `Nave Limpa` padrão, `TR` visível) e `adults` (18+, `0.60`, `Nave Limpa` padrão, `TR`, `d'` educacional e reflexão local privada).
- **4 Mundos, 4 Biomas e 4 Guardiões (fonte única `src/config/worlds.js`):** Vale dos Vagalumes (`river` / `boss-vagalume`), Ilhas das Nuvens (`clouds` / `boss-manta`), Bosque dos Ventos (`forest` / `boss-forest`) e Nebulosa Calma (`nebula` / `boss-prisma`), com Constelações Infinitas na Fase 21+.
- **Métricas Educacionais — Fórmulas, Denominadores e Amostra Mínima:**
  - `navigationAccuracy`: `round((zonesHit / zonesTotal) * 100)` (`null` se `zonesTotal === 0`).
  - `selectiveAttention`: `round((hits / targetsShown) * 100)` (`null` se `targetsShown === 0`).
  - `impulseControl`: `round((correctRejections / distractorsShown) * 100)` (`null` se `distractorsShown === 0`).
  - `avgReactionMs`: média dos RTs de acertos válidos com `reactionTimeMs >= 150` (`null` se vazio).
  - `rtVariabilityMs`: desvio padrão **amostral** (`n - 1`) para `rts.length >= 3` (`null` abaixo de 3).
  - `dPrime`: Teoria de Detecção de Sinal (correção log-linear `+0.5 / +1`), exigindo `MIN_DPRIME_TRIALS_PER_TYPE = 4` alvos e 4 distratores (`null` abaixo disso).
- **Observação regulatória (ANVISA RDC 657/2022 / CFP Res. 31/2022):** a faixa 75–85% é referência teórica da literatura usada apenas como parâmetro interno de calibração adaptativa — nunca promessa clínica ou diagnóstica.
- **Recursos Implementados (Etapas 10–14):** Painel de Evolução (Expedição + Insígnias + Registro de Sessões + Memória de Trabalho separada), Cartão A4 PDF (`beforeprint` + `@page`), check-in de energia gentil (`D-013`), check-in emocional 1 toque e `dailyTips` curados (`D-015`), proporção Go/No-Go progressiva (`D-016`), continuidade adaptativa conservadora (`D-017`), critério anti-AFK + pausa por inatividade (28s), `inert` + Focus Trap, toast acessível sem `alert()` e `sw.js v18`.
