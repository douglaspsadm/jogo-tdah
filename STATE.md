# STATE.md — Jogo TDAH

Última atualização: 2026-12-01

## Estado Atual
- **Branch de desenvolvimento:** `feat/desenvolvimento` (ativa e sincronizada; `main` protegida).
- **Marco atual:** **Etapas 0 a 14 + Auditoria Técnica (Blocos 1–9 anteriores + Rodada 2: Blocos 1, 3, 4 e 5) concluídos e validados** em `feat/desenvolvimento`.
- **Repositório:** `douglaspsadm/jogo-tdah` (público — *Todos os direitos reservados*, consulte `LICENSE`).
- **Service Worker:** `sw.js` em `trilha-do-foco-v21` (precache atômico de 100% de `src/` incluindo `memory-controller.js` e `game-renderer.js`, `event.waitUntil()` protegendo `cache.put()`, `isCacheableResponse` bloqueando 4xx/5xx/opacas, fallback offline inclusive em 5xx + `ignoreSearch` + `./index.html`).
- **Documentação sincronizada:** `docs/GDD-trilha-do-foco.md`, `docs/decisoes-de-design.md` (`D-001`..`D-017`), `docs/guia-de-assets-visuais.md`, `docs/plano-de-validacao.md`, `docs/analise-pesquisas-e-jogo.md`, `docs/pesquisas/01..05`, `README.md`.
- **Referências visuais (Drive — NÃO copiar para `src/assets/`):** pasta `biomas telas e etc` (`id: 1pOOWXZixejNfZPnWQgTUwZS5FTHbC6Tr`) com 25 imagens de referência de direção de arte.

## Validações Executadas
- `npm run lint`: **0 erros** (`eslint.config.mjs` rigoroso em `src/`, `sw.js`, `scripts/` e `tests/` com `no-undef`, `no-unused-vars`, `eqeqeq`, `no-unreachable`, `no-duplicate-imports`, `no-shadow`; `alert` e `confirm` removidos dos globals).
- `npm test`: **112/112 testes passando** em 23 arquivos (zero falhas).
- `npm run test:e2e`: `scripts/smoke-e2e.mjs` versionado para `1280×800`, `390×844` e `844×390` (com falha estrita em `CI=true`/`--strict` quando `playwright` faltar) + plano modular `E2E-01`..`E2E-06` e protocolo de benchmark em dispositivo real documentados em `docs/plano-de-validacao.md §19`.

## Etapas Concluídas (0 a 14 + Auditoria Técnica Blocos 1–9)
- [x] **Etapas 0 a 10:** fundação científica, segurança/ciclo de vida, celebrações, campanha 4×5 + Constelações, 4 faixas etárias, Painel de Evolução, 4 biomas WebP, 4 Guardiões + retratos, personalização desacoplada e auditoria técnica inicial.
- [x] **Etapa 11 — Correções de Bugs Técnicos (17 itens consolidados):**
  - `store.preferences` como fonte única em `startMission()` + `syncPreferencesToDom()` (`data-low-stim`, `audio.setMuted`, `dailyLimitMin` normalizado, recálculo de `totals` na importação).
  - `handleKeyDown()` não bloqueia botões do HUD e ignora direcionais quando pausado; `clearInputs()` em `intro2`/`rule_switch`; tilt corrigido em `angle === 270`; captura do Guardião tratada em `spec.z >= 1.0` e `recordZoneEvent()`.
  - Escada 75–85% em blocos de 4 estímulos com amortecimento (sem *integral windup*).
  - `#input-import-json` acessível via `.sr-only` + `.file-btn:focus-within`, tokens CSS `--surface-2`/`--text-muted`, `.age-grid` 2 colunas, `.btn:disabled`; `recordCompletedSessionWithMeta()` ocultando reflexão com 0 estímulos; `updateDosagePill()` respeitando `dailyLimitMin`; reset em `btnNewCrewFromModal`; `btnOpenSettings` e `btnSettingsRestoreBiome` sincronizados; `progress-panel.js` respeitando `showDPrime`/`showReactionMs`; `showScreen()` cancelando Memória e `breathTimer`; banner noturno ativando `lowStim`; `bestPeak = null`, migração v1→v2 segura, pool de `seenCuriosities`, retentativa em `preloadSprites()` e `voiceschanged` em `tts.js`.
- [x] **Etapa 12 — Performance/Bateria, Arquitetura, Segurança/CSP e Acessibilidade WCAG 2.2 AA / COGA:**
  - `requestAnimationFrame` interrompido em pausa; cache de `skyGrad`/`waterGrad` e `feedbackBanner` (com posição responsiva ao HUD); `shadowBlur` substituído por traços sobrepostos; limites em `particles`/`hitRings`/`speedLines`; grayscale de biomas em máx. `960px` + LRU (16) em `tintedCache`; Web Audio no relógio do `AudioContext` com `osc.onended` disconnect e retomada de `'interrupted'`.
  - Fonte única de Mundos/Biomas em `src/config/worlds.js`; módulos `src/state/app-state.js` e `src/ui/a11y-modal.js` (`inert` + Focus Trap + toast acessível sem `window.alert()`); `options.audio` DI; remoção de `pendingTimers`.
  - DOM API segura (sem `innerHTML` em idade/energia/SVG do mapa + `escapeXml` no gráfico); hardening de `parseBackupJson()` (512 KB, regex `YYYY-MM-DD` anti-*prototype pollution*, validação de `craftSkinId`/`interests`); remoção de `style` inline e headers defensivos em `scripts/serve.mjs`; alvos ≥ 44×44 px, `[data-low-stim='true']` reduzindo animações, `aria-current="step"` e `aria-live`.
- [x] **Etapa 13 — Rigor Psicométrico, Conformidade/Docs, Testes/ESLint/E2E e PWA/Impressão A4:**
  - `MIN_DPRIME_TRIALS_PER_TYPE = 4`, filtro `< 150ms` em RTs, desvio padrão amostral (`n - 1`, `n >= 3`), nota de comparabilidade `MET-08`.
  - Auditoria de copy ANVISA/CFP/LGPD/ECA; ESLint rigoroso + `tests/**/*.mjs`; 4 novas suítes (`audio_tts`, `progress_panel_ui`, `serve`, `integrity_assets_docs`) + `scripts/smoke-e2e.mjs`.
  - `sw.js v18`, `manifest.webmanifest` (`#FAF8F4`, `id`, `scope`, ícones `any`/`maskable` separados), `beforeprint` + `@page` A4 + `#print-meta` com apelido local, `pagehide` flush de autosave e reflow pós-`orientationchange` no Safari iOS.
- [x] **Etapa 14 — Progressão por Faixa Etária, Campanha e Novas Mecânicas (`D-013`..`D-017`):**
  - `getStageConfig(stage, profileId)` com textos adaptados às 4 faixas e **zero jargão para `kids` (fases 1–25)** + `0` trocas de foco para `kids` no Mundo 1; todos os campos de perfil conectados (`enableRuleSwitch`, `showDPrime`, `guideName`, `welcomeTitle`, `copy.ruleSwitch`).
  - Insígnias (`store.badges`) visíveis na seção A do Painel de Evolução; critério anti-AFK (`didMeetStageCompletionCriteria`) + pausa gentil por inatividade (28s); celebração fiel a `bossCaptures`/`isReplay`/AFK; reset automático de `selectedBiomeId` na estreia de novos Mundos; desacoplamento entre `switchMilestones` e captura do Guardião; tutorial 6s em fases 2+/sessões 1 min e teto seguro de `spec.z`; `kids` sem oferta de 5 min (`300s`).
  - Pareceres `guardiao-padrao-ouro` (`D-013`..`D-017`) registrados e implementados: check-in de energia gentil opcional (`D-013`), histórico separado de Memória de Trabalho com backup (`D-014`), acervo curado `dailyTips` + check-in emocional 1 toque sem texto aberto para `< 18` (`D-015`), proporção Go/No-Go progressiva (`D-016`) e continuidade adaptativa conservadora `[1.0, 1.12]` (`D-017`).
- [x] **Auditoria Técnica — Bloco 1 (`[A-04]`, `[M-01]`, `[M-02]`, `[D-02]`, `[N-A02]`, `[N-A04]`):**
  - `src/engine/progress.js` e `src/engine/storage.js`: `safeJsonParse()`, `sanitizeDailySeconds()`, invariantes relacionais em `sanitizeSessionRecord()`, quarentena `_corrupt`, backup `_bak`, `getLastStorageLoadStatus()`, tratamento de `SecurityError`, schema estrito e `generateLocalId()`.
- [x] **Auditoria Técnica — Bloco 2 (`[A-03]`, `[M-05]`, `[N-A03]`, `[N-M01]`, `[N-M04]`):**
  - `src/engine/game.js`, `src/engine/audio.js`, `src/engine/tts.js`: FSM explícita (`ALLOWED_PHASE_TRANSITIONS`), idempotência de lifecycle, `prefers-reduced-motion` dinâmico, cache de `cachedHudBottom`/`beamGradCache` e hardening Web Audio / TTS iOS.
- [x] **Auditoria Técnica — Bloco 3 (`[D-01]`, `[N-A05]`, `[N-D02]`):**
  - `src/engine/adaptive.js` e `src/config/profiles.js`: `computeDPrime` blindado contra extremos/NaN, filtro de RTs outliers `[150, 10000]ms`, invariantes explícitos de velocidade/mastery/peakSpeed, proteção `initialSpeed <= 0` e injeção determinística de `rng` em `pickDailyTip()`.
- [x] **Auditoria Técnica — Bloco 4 (`[A-01]`):**
  - `src/state/app-state.js` consolidado como SSOT único em memória (`setRegistry`, `refreshActiveState`, `persistRegistry`); estado global paralelo e `saveStore()` removidos de `src/main.js`.
- [x] **Auditoria Técnica — Bloco 5 (`[A-02]`, `[M-06]`, `[M-07]`, `[D-04]`, `[N-M06]`):**
  - Criados `src/ui/screen-controller.js` e `src/ui/mission-controller.js`, enxugando `src/main.js`.
- [x] **Auditoria Técnica — Bloco 6 (`[M-09]`, `[N-A02]`, `[N-M02]`, `[N-M03]`):**
  - `src/styles.css`, `src/ui/a11y-modal.js` (`openConfirmModal` + empilhamento seguro de modais), `src/ui/progress-panel.js` (`textContent = ''`).
- [x] **Auditoria Técnica — Bloco 7 (`[M-03]`, `[M-04]`, `[M-08]`, `[M-10]`, `[D-03]`, `[N-A03]`):**
  - `window.confirm()` substituído por `openConfirmModal()`, `setLowStimPreference()` centralizado, camada semântica throttled (`announceEvent`) no Canvas, soft limit gentil explícito, `getSpriteLoadStatus()` com retry em `sprites.js`, e `URL.revokeObjectURL` em `try/finally`.
- [x] **Auditoria Técnica — Bloco 8 (`[A-05]`, `[N-A01]`, `[N-C02]`):**
  - `sw.js v19` (precache atômico anti-*version-skew*, `isCacheableResponse` bloqueando 4xx/5xx/opacas) e CSP estrita em `scripts/serve.mjs` e `<meta http-equiv="Content-Security-Policy">` em `index.html`.
- [x] **Auditoria Técnica — Bloco 9 (`[A-06]`, `[D-06]`, `[D-07]`, `[D-08]`, `[M-11]`, `[M-12]`, `[N-A06]`, `[N-M05]`):**
  - `eslint.config.mjs` sem `alert`/`confirm` nos globals; `README.md` e `docs/GDD-trilha-do-foco.md` alinhados ao enquadramento regulatório (ANVISA RDC 657/2022, CFP Res. 31/2022, LGPD Art. 14, ECA Digital) e às 4 faixas etárias vigentes; `docs/plano-de-validacao.md` atualizado com cenários `E2E-01`..`E2E-06` e protocolo de benchmark em hardware físico.
- [x] **Auditoria Técnica Rodada 2 — Bloco 1 (`[C-01]`, `[A-01]`, `[A-02]`, `[M-01]`, `[M-08]`):**
  - `markUserActivity()` em todos os meios de entrada (`game.js`), fallback `drawRoundedRect` sem `ctx.roundRect`, `maxSpecimenAdvanceRate`/`chaseSpawnFactor` por perfil em `profiles.js`, `getEffectiveSpeed()` 100% pura + `recordEffectiveSpeedPeak()` e eliminação de penalização dupla em `recordStimulusOutcome()`.
- [x] **Auditoria Técnica Rodada 2 — Bloco 3 (`[A-04]`, `[M-03]`, `[M-04]`, `[M-05]`, `[M-06]`):**
  - Recálculo seguro de `inert` e `getVisibleFocusables()` sem `offsetParent` em `a11y-modal.js`, fechamento de overlays em `onExitByScreen.game`, `chkTilt` sem race condition no iOS e ressincronização ao fechar Ajustes, `AudioContext.suspend()` ao mutar e proteção contra osciladores empilhados em `suspended`, `profile.showDPrime` em `renderSummary()`, remoção total de `.innerHTML` e inclusão de `d' Médio` em `printStats`.
- [x] **Auditoria Técnica Rodada 2 — Bloco 4 (`[A-05]`, `[M-07]`, `[M-09]`, `[B-03]`, `[B-04]`):**
  - `sw.js v20` com `event.waitUntil()` em `cache.put()` e auditoria de 100% dos `.js`/`.css` de `src/`, `#btn-start-mission` acima da dobra + `<details class="prep-customize-details">` no Mapa, consolidação de `.btn--sm`/`@media print`/`@media landscape` e `min-height: 44px` em `.toggle-chip`, rigor de `smoke-e2e.mjs` (`CI=true`/`--strict`) e `t.skip` no teste ESLint, e sincronização de `docs/GDD-trilha-do-foco.md §7`.
- [x] **Auditoria Técnica Rodada 2 — Bloco 5 (Refatoração Pura):**
  - Extração de `src/ui/memory-controller.js` (`createMemoryController`) de `src/main.js` e `src/engine/game-renderer.js` (`renderFrame`, `drawSpecimenShape`, `drawRoundedRect`, `drawBiomeCover`, `renderBiomeBackdrop`, `renderBoss`, `renderPlayer`) de `src/engine/game.js`, com reexportação retrocompatível de `drawSpecimenShape` e `sw.js v21`.

## Próximos Passos
- Executar a suíte E2E (`E2E-01`..`E2E-06`) em ambiente com `playwright` instalado e o benchmark em hardware físico (Android de entrada + Safari iOS) conforme `docs/plano-de-validacao.md §19`.
- Quando o usuário autorizar explicitamente, integrar `feat/desenvolvimento` na `main` (`AGENTS.md §3.1`).
