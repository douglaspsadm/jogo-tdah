# STATE.md — Jogo TDAH

Última atualização: 2026-11-30

## Estado Atual
- **Fase:** Mapa Overworld (estilo *Super Mario World / Mario 3*) + Interesses & Curiosidades Curadas implementados seguindo todos os guardrails do `guardiao-padrao-ouro`.
- **Repositório:** `douglaspsadm/jogo-tdah` (privado).
- **Arquivos criados:**
  - `index.html`, `manifest.webmanifest`, `sw.js` (`v6`), `src/styles.css`, `src/main.js`
  - `src/config/profiles.js`, `src/data/curiosities.js` (6 temas de interesse + acervo curado adaptado às 3 faixas etárias, zero IA aberta)
  - `src/engine/worldmap.js` (Mundos infinitos de 5 fases em trilha sinuosa com avatar deslizante e rejogabilidade sem punição)
  - `src/engine/campaign.js` (Fases infinitas: Fase 1–2 limpas com 1 foco fixo; Fase 3+ com trocas progressivas e desbloqueios de naves, biomas e insígnias)
  - `src/engine/adaptive.js`, `src/engine/game.js`, `src/engine/memory.js`, `src/engine/progress.js`, `src/engine/audio.js`, `src/engine/storage.js`
  - `scripts/serve.mjs`, `tests/adaptive.test.mjs`, `tests/phase2.test.mjs`, `tests/phase3_map.test.mjs`, `tests/smoke.test.mjs`
  - `.agents/agents/guardiao-padrao-ouro.md` e `.agents/skills/auditoria-padrao-ouro/SKILL.md`
  - `docs/GDD-trilha-do-foco.md`, `docs/analise-pesquisas-e-jogo.md` e `docs/pesquisas/01..05`

## Validações Executadas
- `npm test` (15 testes unitários e de estrutura passando).

## Próximos Passos
1. Validação visual responsiva (Mobile + Desktop) e polimento fino pós-teste do usuário.
2. Novas ideias do usuário avaliadas sempre pelo agente `guardiao-padrao-ouro`.
