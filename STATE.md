# STATE.md — Jogo TDAH

Última atualização: 2026-12-01

## Estado Atual
- **Branch de desenvolvimento:** `feat/desenvolvimento` (ativa e sincronizada; `main` protegida).
- **Marco atual:** **Etapas 0 a 14 + Auditoria Técnica (Rodada 1: Blocos 1–9 + Rodada 2: Blocos 1, 3, 4 e 5 + Rodada 3: Blocos 1–6) concluídos e validados** em `feat/desenvolvimento`.
- **Repositório:** `douglaspsadm/jogo-tdah` (público — *Todos os direitos reservados*, consulte `LICENSE`).
- **Service Worker:** `sw.js` em `trilha-do-foco-v22` (precache atômico de 100% de `src/` incluindo `memory-controller.js`, `game-renderer.js` e ícones `maskable` dedicados `icon-192-maskable.png` e `icon-512-maskable.png`, `event.waitUntil()` protegendo `cache.put()`, `isCacheableResponse` bloqueando 4xx/5xx/opacas, fallback offline inclusive em 5xx + `ignoreSearch` + `./index.html`).
- **Documentação sincronizada:** `docs/GDD-trilha-do-foco.md`, `docs/decisoes-de-design.md` (`D-001`..`D-017`), `docs/guia-de-assets-visuais.md`, `docs/plano-de-validacao.md`, `docs/analise-pesquisas-e-jogo.md`, `docs/pesquisas/01..05`, `README.md`.
- **Referências visuais (Drive — NÃO copiar para `src/assets/`):** pasta `biomas telas e etc` (`id: 1pOOWXZixejNfZPnWQgTUwZS5FTHbC6Tr`) com 25 imagens de referência de direção de arte.

## Validações Executadas
- `npm run lint`: **0 erros** (`eslint.config.mjs` rigoroso em `src/`, `sw.js`, `scripts/` e `tests/`).
- `npm test`: **119/119 testes passando** em 24 arquivos (zero falhas), incluindo `tests/audit_round3_regressions.test.mjs`.
- `npm run test:e2e`: `scripts/smoke-e2e.mjs` versionado para `1280×800`, `390×844` e `844×390` (com falha estrita em `CI=true`/`--strict` quando `playwright` faltar) + plano modular `E2E-01`..`E2E-06` e protocolo de benchmark em dispositivo real documentados em `docs/plano-de-validacao.md §19`.

## Etapas Concluídas (0 a 14 + Auditoria Técnica Rodadas 1–3)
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
- [x] **Auditoria Técnica Rodada 1 (Blocos 1–9) e Rodada 2 (Blocos 1, 3, 4 e 5):** concluídos e consolidados em `feat/desenvolvimento`.
- [x] **Auditoria Técnica Rodada 3 — Bloco 1 (`[C-01]`, `[C-02]`, `[A-04]`, `[A-05]`, `[B-02]`, `[M-02]`):**
  - Guarda de `phase` em `setPaused(false)`, botão secundário `"Encerrar missão agora"` em `#overlay-rule` e `Escape` seguro; paridade cinemática lateral escalada com `effSpeed` e limite de salto de `lane` em alta velocidade; cota estrita de `ruleSwitches` + espaçamento mínimo de `10s`; `setButtonHold(side, active)` sem corte cruzado + zero falso positivo de inatividade em entrada sustentada; `consumeBossCaptureIfReady()` encapsulado e `referenceInitialSpeed` em `createAdaptiveState`.
- [x] **Auditoria Técnica Rodada 3 — Bloco 2 (`[A-02]`, `[A-06]`, `[M-01]`, `[M-02]`, `[A-03]`, `[B-01]`):**
  - `applyImportedBackupToMemberData()` sem merge sujo + `selectedAge`/`totals` normalizados em `parseBackupJson()`; `skipBackupSnapshot` no autosave de 10s; `chkTilt` persistido em `finally` sem corrida ao fechar Ajustes; fechamento não destrutivo de Ajustes em `summary`; `lowStim` noturno/energia com escopo de sessão; `aggregateProgress()` ponderado por denominadores com `totalMinutes: 0` em 0s; `setStorageWarningHandler()` desacoplado e toast de `getLastStorageLoadStatus()` no boot.
- [x] **Auditoria Técnica Rodada 3 — Bloco 3 (`[A-01]`, `[A-03]`, `[M-03]`, `[M-04]`, `[M-07]`):**
  - Overlays roláveis e compactos em Mobile Landscape; topbar ativa na tela de Energia; `tabindex="-1"`, `scrollTo(0, 0)` e foco silencioso em transições de tela; foco restaurado apenas em nós conectados/visíveis, IDs incrementais em `openConfirmModal`, `.app-toast__close` oculto sob modais; remoção de `src=""` em `#celebration-guardian-img`, `aria-label` em `#btn-mute-toggle`, `overflow-x: clip` apenas em `body`, `.specimen-row` com `flex-wrap: wrap`, `.legal-details summary` ≥ 44px, `--primary-hover` ativo e unificação de `prefers-reduced-motion` + `[data-low-stim='true']`.
- [x] **Auditoria Técnica Rodada 3 — Bloco 4 (`[M-06]`, `[B-01]`, `[B-03]`):**
  - `prewarmMissionSprites()` pré-aquecendo offscreen bioma grayscale, casco/chama, chama `lockon` e Guardião fora dos 60fps; cancelamento de timers de destaque `220ms` em `memory-controller.js`; `pickCuriosity` determinístico com `rng` e cobertura explícita `teens_plus` nos 14 itens.
- [x] **Auditoria Técnica Rodada 3 — Bloco 5 (Refatoração Pura):**
  - `STAGES_PER_WORLD` e `BASE_CAMPAIGN_STAGES` centralizados em `src/config/worlds.js`, desduplicando `campaign.js` e `worldmap.js` e removendo regex legado `constellation_` de `sanitizePreferences()`.
- [x] **Auditoria Técnica Rodada 3 — Bloco 6 (`[M-05]`, `[B-03]`, `[B-04]`):**
  - Ícones `maskable` reais (`icon-192-maskable.png`, `icon-512-maskable.png`) com *safe zone* de 80%, `manifest.webmanifest`, `sw.js v22`, script `test` portável em `package.json`, suíte `tests/audit_round3_regressions.test.mjs` (119/119 testes) e sincronização factual da documentação.

## Próximos Passos
- Executar a suíte E2E (`E2E-01`..`E2E-06`) em ambiente com `playwright` instalado e o benchmark em hardware físico (Android de entrada + Safari iOS) conforme `docs/plano-de-validacao.md §19`.
- Quando o usuário autorizar explicitamente, integrar `feat/desenvolvimento` na `main` (`AGENTS.md §3.1`).
