# STATE.md — Jogo TDAH

Última atualização: 2026-12-01

## Estado Atual
- **Branch de desenvolvimento:** `feat/desenvolvimento` (ativa e sincronizada; `main` protegida).
- **Marco atual:** **Etapas 0 a 10 concluídas e validadas** em `feat/desenvolvimento`. Backlog completo das **Etapas 11 a 14** consolidado a partir da auditoria do documento `passos` (todos os itens verificados contra o código atual e deduplicados).
- **Repositório:** `douglaspsadm/jogo-tdah` (público — *Todos os direitos reservados*, consulte `LICENSE`).
- **Service Worker:** `sw.js` em `trilha-do-foco-v16` (100% dos arquivos de `src/` + ícones PWA em precache, estratégia network-first para código/HTML e stale-while-revalidate para assets, limpeza de caches antigos no `activate`).
- **Documentação ativa:** `docs/GDD-trilha-do-foco.md`, `docs/decisoes-de-design.md`, `docs/guia-de-assets-visuais.md`, `docs/plano-de-validacao.md`, `docs/analise-pesquisas-e-jogo.md`, `docs/pesquisas/01..05`.
- **Referências visuais (Drive — NÃO copiar para `src/assets/`):** pasta `biomas telas e etc` (`id: 1pOOWXZixejNfZPnWQgTUwZS5FTHbC6Tr`) com 25 imagens de referência de direção de arte (toda a arte em produção é original conforme `docs/guia-de-assets-visuais.md`).

## Validações Executadas
- `npm run lint`: **0 erros** (`eslint.config.mjs` com `no-undef: error` em `src/`, `sw.js` e `scripts/`).
- `npm test`: **65/65 testes passando** (56 anteriores + 9 novos em `tests/audit_fixes.test.mjs`).
- **Smoke Test E2E em Google Chrome headless (Playwright contra `scripts/serve.mjs` em `390×844`):** criação de tripulante em 2 passos → check-in de energia preservando `lowStim` → duração `240s` → `Escape` fechando modal → reload retomando último perfil ativo → gameplay + Pausa Segura → celebração → botão Voltar ao mapa (zero `ReferenceError`) → importação de backup com `currentStage: 12` → **0 erros de página**.

## Etapas Concluídas (0 a 10)
- [x] **Etapas 0 a 9:** auditoria científica, segurança/ciclo de vida, celebrações, campanha 4×5 + Constelações, 4 faixas etárias, Painel de Evolução, 4 biomas WebP, 4 Guardiões + retratos, personalização desacoplada e documentação consolidada.
- [x] **Etapa 10 — Correções da Auditoria Técnica, Acessibilidade, Safari/iOS e PWA:**
  - **Runtime, dados e motor adaptativo:** `renderStagePrep()` no botão de voltar ao mapa da celebração; roundtrip completo e sanitizado em `parseBackupJson()` + `revokeObjectURL` adiado; check-in de energia só ativa `lowStim` (nunca desliga preferência salva); duração `240s` no `<select>`; contadores acumulados `totals` além do corte de 40 sessões e exclusão de sessões sem estímulos; escada Go/No-Go 75–85% como única controladora da velocidade; histerese `0.72`/`0.62` + rampa contínua no lock-on do Guardião; `computeDPrime()` retorna `null` se faltar alvo ou distrator; timer de captura do Guardião pausável (`pendingBossSwitchMs`); `playMemorySequence()` cancelável + tratamento de `'idle'`; `e.repeat` ignorado nas teclas de ação.
  - **Acessibilidade WCAG/COGA e LGPD:** removida trava `user-scalable=no` do viewport (WCAG 1.4.4); suporte a `click` (leitores de tela/switch) nos controles do HUD; `showRuleOverlay()` atualiza DOM in-place sem perder foco; gerenciamento de foco + `Escape` nos modais e bloqueio de vazamento de setas em modais/`<select>`; confirmação em 2 passos para criar tripulante + exclusão local de tripulante (`removeCrewMember`, LGPD); teto diário configurável (`#select-daily-limit`); retomada automática do último perfil ativo ao carregar.
  - **Safari/iOS, Canvas e PWA/Infra:** tint de naves e biomas em escala de cinza pré-renderizados via `ImageData` offscreen (sem `ctx.filter` por frame); `DeviceOrientationEvent.requestPermission()` no iOS; banner do canvas com quebra de linha + anúncio via `#hud-live-region`; ícones PWA (`icon.svg`, `icon-192.png`, `icon-512.png`), `favicon`, `apple-touch-icon` e `manifest.webmanifest`; `sw.js` `v16` network-first para código/HTML; aviso gentil em erro de cota no `saveRegistry()`; `serve.mjs` com MIME `.webp`/`.ico` e guarda `ROOT + path.sep`; fonte única de desbloqueios derivada de `FIXED_STAGES` e `STAGES_PER_WORLD = 5`; `eslint.config.mjs` (`no-undef`) + `tests/audit_fixes.test.mjs`.

## Backlog Consolidado — Próximos Passos (Etapas 11 a 14)

> **Regra de governança (`AGENTS.md §1.1`):** Itens `[BUG]`, `[REFATORAÇÃO]` e `[AJUSTE]` podem ser implementados diretamente (documentando decisões relevantes em `docs/decisoes-de-design.md`). Itens `[NOVA MECÂNICA]` **exigem** parecer prévio do `guardiao-padrao-ouro` (matriz de 6 pilares + veredito `✅ APROVADA` / `⚠️ APROVADA COM GUARDRAILS` / `🚫 RECUSADA`) registrado como `D-013+` em `docs/decisoes-de-design.md` antes de qualquer código.

### Etapa 11 — Correções de Bugs Técnicos (Auditoria Aprofundada)
**Críticos**
- [ ] `[BUG]` **Toggle `◐ Foco` apagado na missão seguinte (`src/main.js`):** tratar `store.preferences` como fonte única da verdade em `startMission()` e sincronizar `el.chkLowStim.checked` e `document.body.dataset.lowStim` em toda alteração.
- [ ] `[BUG]` **Teclado durante missão bloqueando botões do HUD (`src/engine/game.js`):** em `handleKeyDown`, ignorar `Space`/`Enter` quando `e.target` for elemento interativo diferente do canvas (`BUTTON`, `A`, `INPUT`, `SELECT`, `TEXTAREA`).
- [ ] `[BUG]` **Botão "Importar" backup inacessível por teclado/leitor de tela (`index.html`, `src/styles.css`):** trocar `hidden` por `.sr-only` em `#input-import-json`, adicionar `.file-btn:focus-within` e incluir `textarea:focus-visible` e `summary:focus-visible`.
- [ ] `[BUG]` **Importação de backup JSON dessincronizada com DOM e `totals` (`src/main.js`):** sincronizar todos os controles do DOM após importar, recalcular `store.totals` quando `imported.totals === null` e normalizar `dailyLimitMin` para o valor suportado mais próximo no `<select>`.
- [ ] `[BUG]` **Reflexão pós-sessão (18+) sobrescrevendo sessão anterior com 0 estímulos (`src/main.js`, `src/engine/storage.js`):** retornar ID recém-criado (ou `null` quando ignorada) em `recordCompletedSession()` e ocultar `#summary-reflection-box` quando `lastRecordedSessionId === null`.
- [ ] `[BUG]` **Escada adaptativa 75–85% com *integral windup* e saturação prematura (`src/engine/adaptive.js`):** introduzir ajuste por blocos ou cooldown/amortecimento na janela móvel de 8 eventos mantendo calibração estável em 75%–85%.

**Alta prioridade**
- [ ] `[BUG]` **CSS quebrado e tokens indefinidos (`src/styles.css`, `src/main.js`):** trocar `var(--surface-alt)` → `var(--surface-2)` e `var(--muted)` → `var(--text-muted)`; sincronizar `document.body.dataset.lowStim`; ajustar `.age-grid` para `repeat(2, 1fr)` em desktop (4 perfis sem órfão); estilizar `.btn:disabled`.
- [ ] `[BUG]` **Teto diário ignorado na pílula do mapa (`src/main.js` — `updateDosagePill`):** ler `Number(store.preferences?.dailyLimitMin) || currentProfile.dailyLimitMin`.
- [ ] `[BUG]` **Captura do Guardião perdida silenciosamente em `spec.z >= 1.0` e colisão de frame com zonas (`src/engine/game.js`):** tratar `{ bossCapturedNow }` no retorno de `recordStimulusOutcome()` e centralizar o gatilho (`triggerBossCaptureFx()` + `pendingBossSwitchMs = 850`).
- [ ] `[BUG]` **Tela de criação de tripulante travada via "+ Adicionar novo tripulante" (`src/main.js`):** resetar `pendingAgeId = null`, `selectedHomePilotId = 'raposa'`, `homePilotTouched = false` e chamar `renderAgeSelector()` em `btnNewCrewFromModal`.
- [ ] `[BUG]` **Modal de Ajustes desatualizado no Resumo/Evolução e "Restaurar bioma" descartando edições (`src/main.js`):** sincronizar campos ao abrir `btnOpenSettings` e em `btnSettingsRestoreBiome` atualizar apenas o bioma sem resetar os demais `<select>`.
- [ ] `[BUG]` **Painel de Evolução ignorando restrições etárias de `d'` e `TR` (`src/ui/progress-panel.js`):** respeitar `profile.showDPrime` e `profile.showReactionMs` nos KPIs e histórico.
- [ ] `[BUG]` **Modo Memória tocando áudio em segundo plano ao sair pela topbar (`src/main.js`):** chamar `cancelMemorySequence()` e `clearInterval(breathTimer)` em `showScreen()`.
- [ ] `[BUG]` **Controles presos em `intro2`/`rule_switch` e tilt invertido em landscape-right (`src/engine/game.js`):** limpar `keys`/`buttonDir`/`pointerActive` nas pausas automáticas, ignorar direcionais em `handleKeyDown` quando `paused === true`, e inverter `e.beta` quando `screen.orientation.angle === 270`.
- [ ] `[BUG]` **Banner de higiene do sono promete `lowStim`, mas não ativa (`src/main.js`):** entre 21h e 5h, ativar `store.preferences.lowStim = true` ao continuar pelo check-in (ou alinhar o texto para recomendação).

**Média / Baixa prioridade**
- [ ] `[BUG]` **Persistência, agregação e curiosidades (`src/engine/progress.js`, `src/engine/storage.js`, `src/main.js`, `src/data/curiosities.js`):** inicializar `bestPeak = null`; merge profundo + validação de arrays na migração v1→v2; sufixo aleatório no `id` da sessão; `audio.setMuted()` em `syncActiveCrewToUI()`; `engine = null` pós-`onComplete`; resetar pool de `seenCuriosities` quando esgotado sem repetir o último.
- [ ] `[BUG]` **Sprites e TTS (`src/engine/sprites.js`, `src/engine/tts.js`):** permitir retentativa de chaves ausentes em `preloadSprites()`; registrar fallback `voiceschanged` em `tts.js`.

### Etapa 12 — Performance/Bateria, Arquitetura, Segurança/CSP e Acessibilidade WCAG 2.2 AA / COGA
**Performance, Memória e Bateria (Android de entrada / iOS)**
- [ ] `[REFATORAÇÃO]` **Interromper `requestAnimationFrame` durante a pausa (`src/engine/game.js`):** renderizar um último frame estático e zerar `rafId` quando `paused === true`; re-renderizar em `handleResize()` e religar o loop apenas ao retomar.
- [ ] `[REFATORAÇÃO]` **Eliminar alocações caras por frame no Canvas (`src/engine/game.js`):** cachear `skyGrad`/`waterGrad`, substituir `ctx.shadowBlur` por traços sobrepostos, cachear quebra de linha do `feedbackBanner` e limitar `particles` (40), `hitRings` (12) e `speedLines` (24).
- [ ] `[REFATORAÇÃO]` **Sprites grayscale sem jank e LRU em `tintedCache` (`src/engine/sprites.js`):** gerar grayscale em máx. `960px` fora do loop crítico e limitar `tintedCache` (máx. 16 canvases, zerando `width`/`height` ao descartar para liberar VRAM no Safari/iOS).
- [ ] `[REFATORAÇÃO]` **Scheduler determinístico e limpeza de nós no Web Audio (`src/engine/audio.js`):** substituir `setTimeout` pelo relógio do `AudioContext`, desconectar nós em `osc.onended` e retomar estado `'interrupted'` no Safari/iOS.

**Arquitetura, Modularização e Fonte Única de Verdade**
- [ ] `[REFATORAÇÃO]` **Desmembrar `src/main.js` (~60 KB) em módulos ES nativos (sem bundler):** extrair `src/state/app-state.js`, `src/ui/crew-view.js`, `src/ui/map-view.js`, `src/ui/memory-view.js`, `src/ui/mission-view.js` e `src/ui/settings-modal.js` + atualizar `ASSETS` e versão no `sw.js`.
- [ ] `[REFATORAÇÃO]` **Consolidar fonte única de Mundos e Biomas (`src/config/worlds.js`):** eliminar duplicação/divergência entre `WORLD_DEFINITIONS`, `WORLD_THEMES` e `BIOMES` (`Vale/Rio dos Vagalumes`, `Ilhas/Trilha das Nuvens`).
- [ ] `[REFATORAÇÃO]` **Limpeza de código morto e DI (`src/engine/game.js`, `src/engine/adaptive.js`):** remover bloco órfão `pendingTimers`, suportar `options.audio` injetável em `FocusGameEngine` e documentar/definir o papel real de `mastery`/`masteryPct` (BKT).

**Segurança Client-Side, Hardening e CSP**
- [ ] `[REFATORAÇÃO]` **Eliminar `innerHTML` desnecessário (`src/main.js`, `src/engine/progress.js`):** usar DOM API (`createElement`/`textContent`) em `renderAgeSelector()` e `renderEnergyChoices()`, `createElementNS` no `#world-map-svg` e helper `escapeXml()` em `buildProgressSvg()`.
- [ ] `[REFATORAÇÃO]` **Hardening de backup JSON (`src/engine/progress.js` + UI):** limitar arquivo a 512 KB antes de `file.text()`, validar chaves `dailySeconds` com `/^\d{4}-\d{2}-\d{2}$/` (anti-*prototype pollution*) e validar `craftSkinId`/`interests` contra IDs reais.
- [ ] `[REFATORAÇÃO]` **Preparação para CSP estrita (`index.html`, `src/styles.css`, `scripts/serve.mjs`):** remover `style` inline em `#btn-new-crew-from-modal` e adicionar headers `X-Content-Type-Options: nosniff` e `Referrer-Policy: no-referrer` em `serve.mjs`.

**Acessibilidade Real (WCAG 2.2 AA & W3C COGA)**
- [ ] `[AJUSTE]` **Isolamento real de modais/overlays (`inert`) + Focus Trap (`Tab`/`Shift+Tab`)** em `#modal-settings`, `#modal-crew`, `#overlay-rule` e `#overlay-pause`.
- [ ] `[AJUSTE]` **Alvos de toque ≥ 44×44px** em `.btn--sm`, `.craft-chip`, `.interest-chip` e `.hud-btn` (inclusive em landscape estreito).
- [ ] `[AJUSTE]` **`data-low-stim` global, emojis com `aria-hidden="true"`, `aria-current="step"` no mapa, anúncios `aria-live` e `feedbackBanner` responsivo à altura da `.hud-top`/`safe-area-inset-top`**.

### Etapa 13 — Rigor Psicométrico, Conformidade/Docs, Testes/ESLint/E2E e PWA/Impressão A4
**Rigor Psicométrico e Honestidade Estatística**
- [ ] `[AJUSTE]` **Amostra mínima obrigatória para `d'` (`MET-07`/`D-007`):** exportar `MIN_DPRIME_TRIALS_PER_TYPE` (4 ou 5) em `adaptive.js`, retornar `null` abaixo do mínimo e explicar amostra insuficiente na UI (sem mostrar `0`).
- [ ] `[AJUSTE]` **Qualidade do TR e variabilidade (`adaptive.js`, `game.js`):** filtrar cliques antecipatórios `< 150ms` do cálculo de latência (sem punir o acerto), usar desvio padrão amostral (`n - 1`) e exigir `rts.length >= 3` para `rtVariabilityMs`.
- [ ] `[AJUSTE]` **Comparabilidade entre sessões (`MET-08`) e transparência do BKT:** manter médias apenas sobre amostras válidas, informar no Painel de Evolução a combinação de durações distintas e alinhar GDD/`decisoes-de-design.md` sobre BKT vs escada 75–85% e `consecutiveImpulsive`.

**Conformidade Regulatória BR e Sincronia 100% Documentação × Código**
- [ ] `[AJUSTE]` **Auditoria de copy (ANVISA RDC 657/2022, CFP Res. 31/2022, LGPD, ECA Digital):** trocar afirmações de efeito cerebral direto em `profiles.js`/`GDD` por linguagem educacional/lúdica, adicionar micro-nota educacional no resumo (`d'`/`TR`) e orientação de exclusão LGPD no modal de Tripulação.
- [ ] `[AJUSTE]` **Sincronizar documentação:** atualizar `docs/GDD-trilha-do-foco.md` (4 faixas, parâmetros, 4 Guardiões, fórmulas/denominadores das métricas), `docs/decisoes-de-design.md` (`Estado:` de `D-001`..`D-012` + Etapa 10+), `docs/plano-de-validacao.md` (renumerar `## 13` duplicada → `## 17`), `docs/guia-de-assets-visuais.md` (ícones PWA + nomes reais) e `README.md`.

**Qualidade de Testes, ESLint Rigoroso e Smoke Test E2E Versionado**
- [ ] `[REFATORAÇÃO]` **Fortalecer `eslint.config.mjs`:** ativar `no-unused-vars`, `eqeqeq`, `no-unreachable`, `no-duplicate-imports`, `no-shadow`, incluir `tests/**/*.mjs` no lint e corrigir resolução de `eslint` em `tests/audit_fixes.test.mjs`.
- [ ] `[REFATORAÇÃO]` **Fechar lacunas de cobertura unitária:** criar `tests/audio_tts.test.mjs`, `tests/progress_panel_ui.test.mjs`, `tests/serve.test.mjs` e `tests/integrity_assets_docs.test.mjs` (+ testes de regressão das Etapas 11–14).
- [ ] `[REFATORAÇÃO]` **Versionar Smoke Test E2E:** criar `scripts/smoke-e2e.mjs` (`1280×800`, `390×844`, `844×390`) e script `"test:e2e"` em `package.json`.

**PWA, Impressão A4 e Cross-Browser (Safari iOS / Android)**
- [ ] `[AJUSTE]` **Resiliência do Service Worker e Manifest (`sw.js`, `manifest.webmanifest`):** fallback para cache em `resp.status >= 500` + `ignoreSearch: true` + fallback `./index.html`; `Response.error()` em SWR; atualização segura sem recarregar durante gameplay; bump de `CACHE_NAME`; alinhar `manifest.webmanifest` (`#FAF8F4`, `id`, `scope`, ícones `any`/`maskable` separados).
- [ ] `[AJUSTE]` **Impressão A4 / PDF robusta (`index.html`, `src/styles.css`, `src/main.js`, `src/ui/progress-panel.js`):** listener `beforeprint` renderizando o painel, `@page { size: A4; margin: 12mm; }`, `break-inside: avoid`, `print-color-adjust: exact` e `#print-meta` com apelido, faixa etária, data e restrições etárias.
- [ ] `[AJUSTE]` **Ciclo de vida mobile e feedback não bloqueante (`src/engine/game.js`, `src/main.js`):** salvar `autosaveAccMs` em `pagehide`, ajuste complementar de resize pós-`orientationchange` no Safari iOS e substituir `window.alert()` por toast/banner acessível (`role="status"`/`role="alert"`).

### Etapa 14 — Evolução da Progressão por Faixa Etária, Campanha e Novas Mecânicas
**P1 `[AJUSTE]` — Textos por Faixa Etária e Campos Não Utilizados**
- [ ] `[AJUSTE]` **Textos das fases adaptados às 4 faixas (`src/engine/campaign.js`):** `getStageConfig(stageNumber, profileId)` com variantes de `title`, `description` e `narrativeGoal` (fases 1–20 + Constelações 21+) e **zero jargão** para `kids` (7–10).
- [ ] `[AJUSTE]` **Resolver 100% dos campos não usados:** ligar ou remover `enableRuleSwitch`, `showDPrime`, `guideName`, `welcomeTitle`, `copy.ruleSwitch`, `gameplayGoal` e `narrativeGoal`, documentando em `docs/decisoes-de-design.md`.

**P2 `[AJUSTE]` — Insígnias, Participação Mínima e Coerência de Campanha/Gameplay**
- [ ] `[AJUSTE]` **Exibir insígnias (`store.badges`) no Painel de Evolução (seção A):** via DOM API, sem streaks/FOMO, sem duplicação em replay e preservadas no backup JSON.
- [ ] `[AJUSTE]` **Participação mínima contra progressão AFK + pausa gentil por inatividade:** `didMeetStageCompletionCriteria(summary, completedFully)` exigindo interação mínima real para avançar `currentStage`/desbloqueios (encerramento acolhedor sem punição se não atingida) + detector de inatividade (25–30s) acionando Pausa Segura.
- [ ] `[AJUSTE]` **Documentar intenção de `teens_plus` vs `adults` (`D-006`) e ritmo/duração esperada da campanha por faixa.**
- [ ] `[AJUSTE]` **Bioma personalizado (`selectedBiomeId`) não sequestrar estreia de novos Mundos:** restaurar `selectedBiomeId = null` ao desbloquear um novo Mundo pela primeira vez (ou indicar claramente no cartão).
- [ ] `[AJUSTE]` **Redistribuir desbloqueio de biomas (`clouds`, `forest`, `nebula`) entre os Mundos 1–4** (ou documentar decisão caso permaneça precoce).
- [ ] `[AJUSTE]` **Diferenciação real do Guardião (Fase 5 vs Fases 1–4) e celebração fiel:** passar `bossCaptures` e `isReplay` para `buildCelebrationViewModel()` e avaliar Fase 1 limpa sem Guardião.
- [ ] `[AJUSTE]` **Desacoplar `switchMilestones` da captura do Guardião (`src/engine/game.js`):** separar cota de trocas temporais da troca pós-captura e adaptar texto do overlay.
- [ ] `[AJUSTE]` **Tutorial de 12s adaptável/pulável após Fase 1 + teto seguro de velocidade do estímulo (`spec.z`) nas fases 15–20** (evitando janela ~700 ms em touch).

**P3 `[AJUSTE]` — Dosagem Saudável por Faixa Etária**
- [ ] `[AJUSTE]` **Duração permitida por faixa (`src/config/profiles.js`, `#select-duration`):** revisar/limitar oferta de `5 min (300s)` para `kids` (7–10 anos), atualizando `<option>` dinamicamente com fallback seguro para perfis antigos.

**P2/P3 `[NOVA MECÂNICA]` — Exigem Auditoria `guardiao-padrao-ouro` (`D-013+`) ANTES de implementar**
- [ ] `[NOVA MECÂNICA]` **Check-in de energia sugerindo ajustes gentis em 1 toque:** opção não impositiva de missão mais curta (`1–3 min`) e/ou ritmo inicial suavizado (`0.90x`) para "Cansado" ou "Agitado".
- [ ] `[NOVA MECÂNICA]` **Integração do Mini-Modo Memória de Trabalho ao histórico/progresso local:** bloco separado no Painel de Evolução (sem misturar com Go/No-Go, sem linguagem clínica) + roundtrip em `parseBackupJson()`.
- [ ] `[NOVA MECÂNICA]` **Regulação emocional e Ponte para o Cotidiano (`near → far transfer`):** ampliar `dailyTip` para acervo curado (4–6 micro-ações por faixa sem repetição imediata); avaliar check-in emocional 1 toque (3 ícones, sem texto aberto para <18) e apoio leve a planejamento/percepção de tempo.
- [ ] `[NOVA MECÂNICA]` **Proporção Go/No-Go progressiva (`src/engine/game.js`):** evoluir de 50/50 para 60–70% Go / 30–40% No-Go em fases intermediárias/avançadas para treino inibitório com prepotência real.
- [ ] `[NOVA MECÂNICA]` **Continuidade adaptativa suave entre sessões (`src/engine/adaptive.js`, `src/engine/storage.js`):** avaliar ponto de partida adaptativo conservador por perfil vs. reset limpo por sessão.

### Critérios de Aceite Gerais das Próximas Rodadas
1. Zero jargão em textos de fase exibidos para `kids` (7–10 anos) nas fases 1–25.
2. Todos os campos de `AGE_PROFILES` e `campaign.js` efetivamente utilizados ou removidos e documentados.
3. Documentação (`GDD`, `decisoes-de-design.md`, `plano-de-validacao.md`, `guia-de-assets-visuais.md`, `README.md`) 100% sincronizada com o código, incluindo vereditos `guardiao-padrao-ouro` (`D-013+`).
4. Insígnias visíveis no Painel de Evolução (seção A), sem streaks/FOMO, preservadas no backup.
5. Missão sem participação mínima (0 estímulos respondidos) não libera a próxima fase nem concede desbloqueio, com encerramento acolhedor.
6. Dosagem de duração respeita a faixa etária (`kids` sem oferta acima da micro-missão recomendada).
7. `npm run lint` e `npm test` (e `npm run test:e2e` quando Playwright disponível) passando com 0 erros; `sw.js` atualizado (versão + 100% dos arquivos em `src/`).
8. Entrega no formato do `AGENTS.md §3` (8 itens), mantendo identidade Git do usuário e espelho no Google Drive (`Jogo Atual`).


