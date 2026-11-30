# STATE.md — Jogo TDAH

Última atualização: 2026-11-30

## Estado Atual
- **Branch de desenvolvimento:** `feat/desenvolvimento` (ativa; `git push origin feat/desenvolvimento` permitido; `main` protegida).
- **Marco atual:** **Etapas 0, 1, 2 e 3 concluídas, auditadas e corrigidas.** Pronto para iniciar a **Etapa 4** quando autorizado.
- **Repositório:** `douglaspsadm/jogo-tdah` (público — *Todos os direitos reservados*, consulte `LICENSE`).
- **Service Worker:** `sw.js` em `trilha-do-foco-v10` (incluindo `./src/engine/celebration.js` e todos os 9 PNGs atuais).
- **Documentação ativa:** `docs/GDD-trilha-do-foco.md`, `docs/decisoes-de-design.md`, `docs/guia-de-assets-visuais.md`, `docs/plano-de-validacao.md`, `docs/analise-pesquisas-e-jogo.md`, `docs/pesquisas/01..05`.
- **Referências visuais (Drive — NÃO copiar para `src/assets/`):** pasta `biomas telas e etc` (`id: 1pOOWXZixejNfZPnWQgTUwZS5FTHbC6Tr`) com 25 imagens de referência de direção de arte para consulta nas Etapas 6 e 7 (produzir sempre arte original conforme `docs/guia-de-assets-visuais.md`).

## Validações Executadas
- `npm test`: **32/32 testes passando** (`tests/adaptive.test.mjs`, `tests/phase2.test.mjs`, `tests/phase3_map.test.mjs`, `tests/smoke.test.mjs`, `tests/sprites.test.mjs`, `tests/stage1_security_lifecycle.test.mjs`, `tests/stage2_celebration.test.mjs`, `tests/stage3_campaign.test.mjs`).

## Etapas Concluídas (0 a 3)
- [x] **Etapa 0 — Auditoria científica, funcional e arquitetural:** registrada em `docs/decisoes-de-design.md` (propostas A–H sob os 6 pilares do `guardiao-padrao-ouro`, separando evidência científica de hipótese de UX).
- [x] **Etapa 1 — Correções técnicas, segurança e ciclo de vida:**
  - `FocusGameEngine` (`src/engine/game.js`) encerra `rAF`, listeners e `pendingTimers` em `destroy()`/`completeMission()` sem callbacks duplicados.
  - DOM API segura (`textContent`) em tripulação, histórico, resumo e KPIs (`src/main.js`) + sanitização profunda em `parseBackupJson()` (`src/engine/progress.js`).
  - Métricas nulas preservadas (`adaptive.js`, `progress.js`), omissão de `null` em `buildProgressSvg()` (nunca plota `0%` falso) e exibição de contagem `n de N` + contexto de `d'` e Tempo de Reação no resumo.
- [x] **Etapa 2 — Sistema de celebrações e encerramentos:**
  - Fluxo `GAMEPLAY → CELEBRAÇÃO → RESUMO → ESCOLHA` (`src/engine/celebration.js`, `screen-celebration` com foco acessível, `sw.js` `v10`).
  - Tipos A (Missão), B (Mundo/5ª fase), C (Voluntário sem som de vitória/desbloqueio e resumo coerente) e D (Adulto minimalista).
  - Mapeamento corrigido de sprites e nomes dos Guardiões por mundo (sem fallback forçado nem `undefined`).
- [x] **Etapa 3 — Progressão dos mundos e fases:**
  - Campanha reestruturada em 4 mundos × 5 fases (`FIXED_STAGES` 1..20) + Constelações Infinitas (`21+`) em `src/engine/campaign.js`.
  - Metadados completos (`worldNumber`, `stageInWorld`, `worldName`, `originalBiome`, `guardianKey`, `narrativeGoal`, `gameplayGoal`, `ruleSwitches`, `speedScale`, `unlock`).
  - `speedScale` contido (`1.00`–`1.22`, reiniciando suavemente na entrada de cada mundo) para preservar a calibração da escada adaptativa 75%–85%.

---

## Checklist Obrigatório das Etapas Subsequentes (4 a 9)

> **Regra para qualquer agente:** execute **uma etapa por vez**, nesta ordem exata. Antes de marcar uma etapa como concluída: (1) rode `npm test`, (2) atualize `sw.js` sempre que adicionar arquivos/assets novos, (3) atualize `docs/decisoes-de-design.md`, `docs/GDD-trilha-do-foco.md` e `STATE.md`, e (4) crie commits pequenos e descritivos apenas em `feat/desenvolvimento`. **Nunca** inicie a etapa seguinte se houver falha na anterior.

### [ ] Etapa 4 — Identidade Adolescente e Adulta (`profiles.js`, `crew.js`, `storage.js`, `main.js`, `styles.css`, `index.html`)
- [ ] Avaliar e implementar 4 faixas etárias mantendo o **mesmo núcleo adaptativo** (sem aumentar velocidade automaticamente para adultos):
  - `kids` (7–10 · Explorador)
  - `teens` (11–14 · Navegador)
  - `teens_plus` (15–17 · Adolescente — menos mascotes, maior autonomia, narrativa mais madura)
  - `adults` (18+ · **Foco & Clareza** — interface minimalista, Nave Limpa como padrão, tipografia limpa, sem infantilização)
- [ ] **Migração segura (CRÍTICO):** não migrar perfis `adults` legados automaticamente para uma faixa presumida; manter dados intactos e oferecer confirmação voluntária não destrutiva no perfil/início.
- [ ] Garantir zero promessa clínica e zero protocolo de prescrição do EndeavorOTC.
- [ ] Criar testes em `tests/stage4_profiles_migration.test.mjs` cobrindo as 4 faixas, retrocompatibilidade de perfis `adults` legados e preservação de progresso.

### [ ] Etapa 5 — Novo Painel de Evolução e Métricas (`progress.js`, `adaptive.js`, `storage.js`, `main.js`, `index.html`, `styles.css`)
- [ ] Separar explicitamente **A. Progresso da Expedição** (mundos explorados, fases concluídas, Guardiões alcançados, naves/biomas desbloqueados, próximo destino) de **B. Registro de Sessões**.
- [ ] No Registro de Sessões, exibir contagens `n/N` junto dos percentuais, duração, fase, bioma, tempo de reação médio + variabilidade e `d'` com contexto educacional (nunca clínico).
- [ ] Criar **gráfico histórico adulto** distinguindo atenção seletiva, rejeição de distratores e navegação, com legenda/valores acessíveis e sem tratar `75%–85%` como meta normativa universal de todas as métricas (explicar que é referência de calibração adaptativa).
- [ ] Implementar **reflexão opcional pós-sessão** (*"O que você percebeu durante esta sessão?"*): **restrita a adultos (18+)**, voluntária, 100% local e privada (nunca habilitar diário aberto para crianças/adolescentes).
- [ ] Criar testes em `tests/stage5_progress_panel.test.mjs` cobrindo separação Expedição vs. Sessões, métricas `null`, gráfico com 3 séries e restrição etária da reflexão.

### [ ] Etapa 6 — Evolução Visual dos Quatro Biomas (`src/assets/biomes/`, `sprites.js`, `game.js`, `sw.js`, `docs/guia-de-assets-visuais.md`)
- [ ] Produzir 4 cenários 16:9 em WebP otimizado (1920×1080 ou otimizado leve para Android de entrada), com **região central limpa**, detalhes nas margens, sem pista, nave, Guardião, estímulos, UI ou texto:
  - Bioma 1: Vale dos Vagalumes
  - Bioma 2: Ilhas das Nuvens
  - Bioma 3: Bosque dos Ventos
  - Bioma 4: Nebulosa Calma
- [ ] Refatorar a ordem de camadas em `FocusGameEngine.render()` (`src/engine/game.js`) para que os fundos WebP não fiquem encobertos por gradientes opacos (fundo → margens → pista → elementos dinâmicos), mantendo pista central limpa e fallback procedural.
- [ ] Ajustar **modo de baixo estímulo** e `prefers-reduced-motion` para preservar a paisagem estática dos biomas removendo partículas, oscilação, brilho excessivo e efeitos rápidos.
- [ ] Atualizar `sw.js` (incrementar versão do cache + incluir os 4 WebPs) e registrar inventário em `docs/guia-de-assets-visuais.md`.
- [ ] Criar testes em `tests/stage6_biomes.test.mjs` validando pré-carregamento, fallback procedural, arquivos existentes e cache no `sw.js`.

### [ ] Etapa 7 — Nova Identidade dos Guardiões (`src/assets/`, `sprites.js`, `campaign.js`, `game.js`, `celebration.js`, `sw.js`)
- [ ] Adotar linguagem de encontro/conexão/sincronização (evitando atmosfera agressiva de combate), preservando `bossCaptures` internamente por retrocompatibilidade e exibindo *"Guardiões alcançados"* na UI.
- [ ] Criar/integrar 4 Guardiões distintos (sprites 512×512 transparentes + retratos dedicados para celebração):
  - `guardian-vagalume-portrait.png` (Vale dos Vagalumes)
  - `guardian-manta-portrait.png` (Ilhas das Nuvens)
  - Guardião do Bosque (novo sprite 512×512 + `guardian-forest-portrait.png` para Bosque dos Ventos)
  - `guardian-prism-portrait.png` (Nebulosa Calma)
- [ ] Manter compatibilidade com os nomes legados (`boss-vagalume.png`, `boss-manta.png`, `boss-prisma.png`) ou migração explícita documentada.
- [ ] Revisar `triggerBossCaptureFx()` e `renderBoss()` para efeito de conexão/sincronização suave sem flashes intensos nem excesso de partículas.
- [ ] Atualizar `sw.js`, `docs/guia-de-assets-visuais.md` e criar testes em `tests/stage7_guardians.test.mjs`.

### [ ] Etapa 8 — Sistema de Personalização Desacoplado (`campaign.js`, `storage.js`, `main.js`, `game.js`, `index.html`)
- [ ] Desacoplar explicitamente as 4 variáveis:
  1. `originalBiome` (bioma original da campanha/mundo)
  2. `selectedBiome` (bioma escolhido pelo jogador entre os desbloqueados)
  3. `selectedCraft` (nave escolhida pelo jogador entre as desbloqueadas)
  4. `worldGuardian` (Guardião associado ao mundo, preservado mesmo ao trocar o cenário)
- [ ] Permitir escolher qualquer bioma ou nave já desbloqueado antes de **qualquer fase disponível** (não apenas replays) e adicionar botão **"Restaurar bioma original do mundo"**.
- [ ] Garantir persistência local sem alterar o progresso da campanha ao trocar bioma/nave.
- [ ] Criar testes em `tests/stage8_customization.test.mjs`.

### [ ] Etapa 9 — Validação Final e Documentação Completa (`docs/`, `sw.js`, `STATE.md`, testes)
- [ ] Criar `docs/plano-de-validacao.md` (distinguindo testes de usabilidade de estudos científicos de eficácia).
- [ ] Finalizar `docs/guia-de-assets-visuais.md` (origem, dimensões, formato, licença, estado e dependências de todos os assets).
- [ ] Atualizar `docs/decisoes-de-design.md`, `docs/GDD-trilha-do-foco.md` e `STATE.md`.
- [ ] Validar `sw.js` (todos os arquivos e assets em cache, sem resíduos de versões antigas).
- [ ] Executar `npm test` completo e realizar validação visual/responsiva real (Desktop, mobile retrato/paisagem, baixo estímulo, teclado) reportando honestamente o que foi e o que não foi executado.
