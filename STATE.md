# STATE.md — Jogo TDAH

Última atualização: 2026-11-30

## Estado Atual
- **Branch de desenvolvimento:** `feat/desenvolvimento` (ativa e sincronizada; `main` protegida).
- **Marco atual:** **Etapas 0 a 9 + Auditoria Técnica de Estabilidade, Acessibilidade WCAG/COGA e PWA concluídas e validadas** em `feat/desenvolvimento`.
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

## Próximo Passo — Avaliação da Progressão por Faixa Etária (`kids`, `teens`, `teens_plus`, `adults`)

> **Regra de governança:** Antes de implementar qualquer item marcado `[NOVA MECÂNICA]`, aplicar o protocolo `guardiao-padrao-ouro` (`AGENTS.md §1.1`) e registrar o veredito em `docs/decisoes-de-design.md`. Itens `[AJUSTE]` são correções de coerência e não exigem veredito.

### Achados priorizados para a próxima rodada
- **P1 `[AJUSTE]` Texto das fases não se adapta à idade:** `getStageConfig(stage)` não recebe o perfil; `stageCfg.description` exibe jargão ("controle inibitório", "flexibilidade cognitiva") para crianças 7–10 anos (contrariando COGA) e títulos infantis para `18+`. Criar variantes de `description`/`narrativeGoal` por faixa e resolver por perfil.
- **P1 `[AJUSTE]` Campos de perfil e campanha não usados:** `enableRuleSwitch`, `showDPrime`, `guideName` (Luma/Vega), `welcomeTitle`, `copy.ruleSwitch`, `gameplayGoal`/`narrativeGoal` não chegam à UI (hoje `kids` recebe trocas de foco a partir da fase 3 mesmo com `enableRuleSwitch: false`). Decidir ligar ou remover cada campo e registrar em `docs/decisoes-de-design.md`.
- **P1 `[AJUSTE]` Documentação diverge do código:** sincronizar `docs/GDD-trilha-do-foco.md`, `docs/decisoes-de-design.md` e `docs/plano-de-validacao.md` com as 4 faixas reais, velocidades (`0.42 / 0.52 / 0.60 / 0.60`) e regras de troca de foco.
- **P2 `[AJUSTE]` `teens_plus` e `adults` com parâmetros numéricos idênticos:** confirmar e documentar a intenção (incluindo por que 15–17 tem o mesmo teto de velocidade que 18+).
- **P2 `[AJUSTE]` Ritmo de progressão idêntico e curto (~4 dias para 20 fases):** avaliar ritmo por faixa (ex.: mais ambientação para `kids`) e documentar duração esperada da campanha por perfil.
- **P2 `[AJUSTE]` Recompensas e insígnias invisíveis:** cosméticos acabam na fase 13 e `store.badges` não é exibido em nenhuma tela. Exibir insígnias no Painel de Evolução (seção A) sem streaks/FOMO.
- **P2 `[AJUSTE]` Progressão por tempo e não por participação:** missão com 0 estímulos respondidos não deve liberar a próxima fase (sem punição: manter fase disponível com mensagem gentil) + avaliar pausa gentil por inatividade.
- **P2 `[NOVA MECÂNICA]` Check-in de energia ajustando a sessão:** no estado "cansado"/"agitado", sugerir (nunca impor) duração mais curta (1–3 min) e ritmo inicial mais suave (requer `guardiao-padrao-ouro`).
- **P3 `[NOVA MECÂNICA]` Lacunas em funções executivas e regulação emocional:** integrar modo Memória ao histórico/progresso, explorar planejamento/percepção de tempo, check-in emocional antes/depois e ampliar `dailyTip` contextual (requer `guardiao-padrao-ouro`).
- **P3 `[AJUSTE]` Dosagem diária por faixa:** revisar oferta de 5 min no seletor de duração para crianças de 7–10 anos (acima da micro-missão padrão de 3 min).

### Critérios de aceite da próxima rodada
1. Nenhum texto de fase exibido a 7–10 anos contém jargão ("controle inibitório", "flexibilidade cognitiva").
2. Todo campo de perfil e de campanha restante é usado na interface ou foi removido.
3. GDD, `decisoes-de-design.md` e `plano-de-validacao.md` descrevem exatamente as 4 faixas e os valores do código.
4. Insígnias visíveis no Painel de Evolução.
5. Missão com 0 estímulos respondidos não libera a próxima fase.
6. `npm test` passando, com testes novos cobrindo resolução de texto por faixa e regra de 0 estímulos.
7. Entrega no formato do `AGENTS.md §3` (8 itens).

