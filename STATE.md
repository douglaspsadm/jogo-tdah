# STATE.md — Jogo TDAH

Última atualização: 2026-12-01

## Estado Atual
- **Branch de desenvolvimento:** `feat/desenvolvimento` (`main` protegida; commits locais ainda não publicados via `push`).
- **Status do Selo:** **⚠️ APROVADA COM GUARDRAILS** — todas as correções técnicas **P0, P1, P2**, toolchain reproduzível e sincronização documental foram implementadas e validadas em `feat/desenvolvimento`, porém o selo **"Padrão Ouro validado"** permanece pendente da validação manual em hardware físico (leitor de tela, zoom 200%, reduced motion, inclinação real, áudio, uso offline real e benchmark de 60 fps em Android de entrada).
- **Repositório:** `douglaspsadm/jogo-tdah` (público — *Todos os direitos reservados*, consulte `LICENSE`).
- **Service Worker:** `sw.js` em `trilha-do-foco-v23` (precache atômico de 100% de `src/` incluindo `src/engine/ids.js`, `event.waitUntil()` síncrono no caminho *stale-while-revalidate*, `cache.put()` aguardado em `respondWith()` no caminho *network-first*, `isCacheableResponse` bloqueando 4xx/5xx/opacas, fallback offline inclusive em 5xx).
- **Documentação sincronizada:** `README.md`, `AGENTS.md`, `docs/GDD-trilha-do-foco.md`, `docs/decisoes-de-design.md`, `docs/guia-de-assets-visuais.md`, `docs/plano-de-validacao.md`, `docs/analise-pesquisas-e-jogo.md`, `docs/pesquisas/01..05`.

## Validações Executadas (`npm run validate`)
- `npm run lint`: **0 erros** (`eslint` versionado em `devDependencies` em `src/`, `sw.js`, `scripts/` e `tests/`).
- `npm run test:unit`: **161/161 testes passando** em 28 arquivos (`node --test`).
- `npm run test:e2e`: **0 erros** no Playwright Chromium real (`1280×800`, `390×844`, `844×390` + cenários C-01 exclusão após reload, M-03 `--primary-hover` nos 4 temas, M-04 diálogo gentil de meta diária e M-08 semântica do HUD), com falha estrita caso `playwright` não esteja instalado.

## Plano de Correção P0 / P1 / P2 — Blocos Implementados
- [x] **Bloco 1 — Toolchain reproduzível:** `package.json` (`devDependencies`: `eslint`, `playwright`; scripts `test:unit`, `test:e2e`, `validate`), `package-lock.json`, `.github/workflows/ci.yml`, `scripts/smoke-e2e.mjs` estrito e remoção do teste de lint com `t.skip` em `tests/audit_fixes.test.mjs`.
- [x] **Bloco 2 — Privacidade e IDs (`C-01`, `M-07`):**
  - `deleteCrewMemberPersisted()` em `src/engine/storage.js` gravando registro expurgado sem snapshot anterior, removendo integralmente `_bak`, `_corrupt` e `LEGACY_KEY`, recriando backup expurgado (ou `backupDegraded: true`) e relendo chaves para verificação; UI em `src/main.js` só muta estado e anuncia sucesso após `ok: true`.
  - `src/engine/ids.js` centralizado (`crypto.randomUUID()` + fallback monotônico + verificação de conjunto de IDs usados) e deduplicação determinística em `hydrateRegistry()`.
  - Suíte `tests/storage_privacy.test.mjs` (`PRIV-01`..`PRIV-06` + `M-07`).
- [x] **Bloco 3 — Integridade do motor e dados (`A-01`, `D-01`, `M-01`, RT SD exato, Memória unitária):**
  - `src/engine/adaptive.js`: `VALID_STIMULUS_OUTCOMES`, blocos decisórios estritamente independentes de 4 estímulos (limpeza completa do buffer após cada bloco, inclusive na faixa 75–85%, sem `slice(-2)`), variância de RT calculada sobre a média exata e remoção de `masteryPct` experimental do resumo persistido (`state.mastery` documentado como sinal interno sem efeito sobre o jogo).
  - `src/engine/progress.js` e `src/engine/storage.js`: validação de data de calendário (`isValidIsoDateKey`), retenção dos **366 dias mais recentes** com teto de `86.400s/dia`, poda imediata em `addPlayedSeconds()` e recálculo estrito de `selectiveAttention`, `impulseControl`, `navigationAccuracy` e `dPrime` pelos contadores saneados.
  - `src/ui/memory-controller.js`: gravação unitária (`roundsCompleted: 1`) por rodada concluída.
  - Suítes `tests/adaptive.test.mjs` (`ADP-01`..`ADP-06` + RT SD), `tests/dosage_retention.test.mjs` (`DOS-01`..`DOS-07`) e `tests/progress_data_integrity.test.mjs` (`MET-01`..`MET-06` + Memória).
- [x] **Bloco 4 — Interface e corridas assíncronas (`M-02`, `M-03`, `M-04`, `M-06`, `M-08`):**
  - `src/engine/game.js`: `tiltEngaged` com zona morta documentada (`4°`), zerando inatividade em inclinação sustentada e limpando estado ao pausar, desativar tilt ou destruir motor.
  - `src/styles.css`: `--primary-hover: #174A78` no `:root` para `kids`/`teens` preservando overrides de `adults` e `teens_plus`.
  - `src/engine/storage.js` e `src/main.js`: `getDailyDosageStatus()` + diálogo gentil antes de iniciar nova missão acima da meta (com registro em memória por tripulante e data).
  - `src/main.js`: tokens de operação e verificação de `capturedCrewId` em importação JSON e `DeviceOrientationEvent.requestPermission()`, com reversão em falha de persistência e reabilitação garantida em `finally`.
  - `index.html`, `src/ui/mission-controller.js` e `src/main.js`: `role="progressbar"` (`aria-valuemin`/`max`/`now`) no HUD e sincronização centralizada do botão de som (`Silenciar som` / `Ativar som`).
  - Suíte `tests/ui_races_hud_tilt.test.mjs`.
- [x] **Bloco 5 — Plataforma e mídia (`M-05`, `M-09`, TTS local, `serve.mjs`):**
  - `sw.js` (`v23`): `event.waitUntil()` síncrono em *stale-while-revalidate* e `cache.put()` aguardado em *network-first*; suíte `tests/sw_lifecycle.test.mjs`.
  - `src/engine/audio.js`: `GainNode` mestre + conjunto `activeNodes` com cancelamento imediato de osciladores agendados ao silenciar.
  - `src/engine/tts.js` e `src/main.js`: separação de API vs. voz local PT-BR (`localService === true`), sem fallback remoto, e atualização reativa em `voiceschanged`.
  - `scripts/serve.mjs`: verificação de confinamento pós-`fs.realpath` bloqueando travessia por link simbólico (`403`) mantendo `404` para inexistentes; testes em `tests/serve.test.mjs`.
- [x] **Bloco 6 — Documentação e revalidação final:** `README.md`, `STATE.md`, `AGENTS.md`, `docs/GDD-trilha-do-foco.md`, `docs/decisoes-de-design.md`, `docs/plano-de-validacao.md`, `docs/analise-pesquisas-e-jogo.md`, `src/styles.css` e `scripts/smoke-e2e.mjs` sincronizados e validados com `npm run validate`.

## Próximos Passos (Critérios pendentes para o selo "Padrão Ouro validado")
1. Testar instalação e uso offline em navegador real após atualização de versão do `sw.js v23`.
2. Executar validação manual com leitor de tela (NVDA/VoiceOver/TalkBack), zoom 200%, `prefers-reduced-motion`, inclinação real em smartphone e áudio/mudo em iOS Safari e Android Chrome.
3. Medir o benchmark objetivo de 60 fps (`p95 <= 20 ms`) em Android de entrada físico conforme `docs/plano-de-validacao.md §19.2`.
4. Quando o usuário autorizar explicitamente, publicar `feat/desenvolvimento` (`git push`) e/ou integrar na `main` (`AGENTS.md §3.1`).
