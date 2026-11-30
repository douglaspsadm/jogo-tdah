# STATE.md — Jogo TDAH

Última atualização: 2026-11-30

## Estado Atual
- **Fase:** Tripulação Local Multi-Perfil (`crew.js`) + Seletor Rápido de Nave no Mapa + Guardião nos 50% Finais (após calibração 0%–48%).
- **Repositório:** `douglaspsadm/jogo-tdah` (privado).
- **Arquivos criados:**
  - `index.html`, `manifest.webmanifest`, `sw.js` (`v8`), `src/styles.css` (paleta clara calma `#FAF8F4` / `#FFFFFF` / `#1E293B`), `src/main.js`
  - `src/config/profiles.js`, `src/data/curiosities.js`, `src/engine/tts.js` (leitura PT-BR local `🔊 Ouvir`)
  - `src/engine/crew.js` (até 6 tripulantes locais independentes, sem cadastro, com migração automática v1→v2)
  - `src/engine/worldmap.js`, `src/engine/campaign.js`, `src/engine/adaptive.js` (calibração 0%–48% sem Boss → perseguição gradual 48%–100%), `src/engine/game.js`, `src/engine/memory.js`, `src/engine/progress.js`, `src/engine/audio.js`, `src/engine/storage.js`
  - `scripts/serve.mjs`, `tests/adaptive.test.mjs`, `tests/phase2.test.mjs`, `tests/phase3_map.test.mjs`, `tests/smoke.test.mjs`
  - `.agents/agents/guardiao-padrao-ouro.md` e `.agents/skills/auditoria-padrao-ouro/SKILL.md`
  - `docs/GDD-trilha-do-foco.md`, `docs/analise-pesquisas-e-jogo.md` e `docs/pesquisas/01..05`

## Validações Executadas
- `npm test` (16 testes unitários e de estrutura passando).

## Próximos Passos
1. Validação visual responsiva (Mobile + Desktop) e polimento fino pós-teste do usuário.
2. Novas ideias do usuário avaliadas sempre pelo agente `guardiao-padrao-ouro`.
