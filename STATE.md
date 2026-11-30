# STATE.md — Jogo TDAH

Última atualização: 2026-11-30

## Estado Atual
- **Branch de desenvolvimento:** `feat/desenvolvimento` (criada e ativa; `git push origin feat/desenvolvimento` permitido).
- **Fase:** Upgrade Visual 2D Animado (Nave em 3 camadas + Pilotos + Guardiões por Mundo + Paralaxe COGA) mantendo 100% de conformidade com `AGENTS.md` e `guardiao-padrao-ouro`.
- **Repositório:** `douglaspsadm/jogo-tdah` (público — *Todos os direitos reservados*, consulte `LICENSE`).
- **Arquivos criados/atualizados:**
  - `index.html`, `manifest.webmanifest`, `sw.js` (`v9`, cacheando os 9 PNGs e `sprites.js`), `src/styles.css` (paleta clara calma `#FAF8F4` / `#FFFFFF` / `#1E293B`), `src/main.js`
  - `src/assets/`: 9 PNGs transparentes padronizados (`nave-casco.png`, `nave-cupula.png`, `nave-fogo.png`, `piloto-raposa.png`, `piloto-golfinho.png`, `piloto-coruja.png`, `boss-vagalume.png`, `boss-manta.png`, `boss-prisma.png`)
  - `src/config/profiles.js`, `src/data/curiosities.js`, `src/engine/tts.js` (leitura PT-BR local `🔊 Ouvir`)
  - `src/engine/sprites.js` (pré-carregador assíncrono, cache em canvas offscreen, fallback sem DOM, mapeamento de piloto e `Nave Limpa`)
  - `src/engine/crew.js` (até 6 tripulantes locais independentes com vínculo automático de piloto e opção `Nave Limpa` para `adults`)
  - `src/engine/worldmap.js`, `src/engine/campaign.js` (`CRAFT_SKINS` com filtros offscreen e skins infinitas Fase 10+), `src/engine/adaptive.js`, `src/engine/game.js`, `src/engine/memory.js`, `src/engine/progress.js`, `src/engine/audio.js`, `src/engine/storage.js`
  - `scripts/serve.mjs`, `tests/adaptive.test.mjs`, `tests/phase2.test.mjs`, `tests/phase3_map.test.mjs`, `tests/sprites.test.mjs`, `tests/smoke.test.mjs`
  - `.agents/agents/guardiao-padrao-ouro.md` e `.agents/skills/auditoria-padrao-ouro/SKILL.md`
  - `docs/GDD-trilha-do-foco.md`, `docs/analise-pesquisas-e-jogo.md` e `docs/pesquisas/01..05`

## Validações Executadas
- `npm test` (25 testes unitários e de estrutura passando).
- **Etapa 1 concluída (`feat/desenvolvimento`):** ciclo de vida do motor (`game.js`), sanitização de `innerHTML` (`main.js`) e integridade de métricas nulas (`adaptive.js`, `progress.js`).
- **Etapa 2 concluída (`feat/desenvolvimento`):** sistema de celebrações e encerramentos (`celebration.js`, `screen-celebration` em `index.html`, estilos em `styles.css` e fluxo em `main.js`).
- **Etapa 3 concluída (`feat/desenvolvimento`):** reestruturação da campanha em 4 mundos × 5 fases (`FIXED_STAGES` 1..20 em `src/engine/campaign.js`) + infinito coerente a partir da Fase 21 (`Constelação N (k/5)`), `npm test` (25/25 passando).

## Próximos Passos
1. **Etapa 4+:** Seguir o plano das Etapas 4 a 9 conforme auditoria da Etapa 0.
