# STATE.md — Jogo TDAH

Última atualização: 2026-11-30

## Estado Atual
- **Fase:** Fase 1 concluída (MVP Jogável PWA *offline-first* com seletor de idade na tela inicial).
- **Repositório:** `douglaspsadm/jogo-tdah` (privado).
- **Arquivos criados:**
  - `index.html`, `manifest.webmanifest`, `sw.js`, `src/styles.css`, `src/main.js`
  - `src/config/profiles.js` (perfis `7–10`, `11–14` e `15+ / Adultos`, 3 biomas calmos e símbolos com dupla codificação Forma+Cor+Padrão)
  - `src/engine/adaptive.js` (escada psicofísica 75%–85% + BKT com $P(S)$/$P(F)$ + sensibilidade discriminativa real $d'$ + *Focus Shift* automático)
  - `src/engine/game.js` (engine 2.5D Canvas 60fps com controles híbridos: arrastar, botões, teclado e inclinação opcional; tutorial escalonado; troca de regra anunciada)
  - `src/engine/audio.js` (Web Audio procedural suave com mudo em 1 toque)
  - `src/engine/storage.js` (persistência local LGPD/ECA Digital + dosagem diária saudável)
  - `scripts/serve.mjs`, `tests/adaptive.test.mjs`, `tests/smoke.test.mjs`
  - `docs/GDD-trilha-do-foco.md`, `docs/analise-pesquisas-e-jogo.md` e `docs/pesquisas/01..05` (incluindo os 2 documentos de neurociência)

## Decisões Arquiteturais Definidas
1. **Tela Inicial com Seletor de Idade:** `7 a 10 anos` (Explorador), `11 a 14 anos` (Navegador) e `15+ anos / Adultos` (Foco & Clareza), ajustando tom, velocidade inicial, troca de regra, métricas ($d'$ e RT) e teto diário saudável.
2. **Base Neurocientífica Aplicada no Código:** Escada psicofísica calibrada em **75%–85%** (Mishra & Gazzaley, 2014), cálculo real de **$d'$** (Stamatis et al., 2024), modulação *top-down* (amplificação vs. supressão) e alerta automático de **higiene do sono** após as 21h.
3. **Controles Híbridos & Acessibilidade:** Toque/Arrastar, Botões e Teclado + Inclinação opcional; dupla codificação Forma + Cor + Padrão (daltonismo); Modo Foco / dessaturação de fundo; controle sensorial em 1 toque e Pausa Segura.
4. **Conformidade Legal (Brasil):** Posicionamento educacional/bem-estar (ANVISA RDC 657/2022), privacidade local sem cadastro (LGPD + ECA Digital Lei 15.211/2025), zero *dark patterns* e zero *chatbot* aberto de IA para menores.

## Validações Executadas
- `npm test` (8 testes unitários e de estrutura: perfis etários, dupla codificação, escada psicofísica 75%–85%, $d'$, *focus shift*, resumo e dosagem diária).

## Próximos Passos (Fase 2 — Expansão & Polimento)
1. Adicionar painel local de histórico e progresso (para adultos e responsáveis) com exportação de cartão de conversa / relatório imprimível (PDF).
2. Expandir funções executivas com mini-desafio opcional de memória de trabalho (sequência visual curta entre trechos).
3. Realizar validação visual E2E (Mobile portrait/landscape + Desktop) e testes com usuários neurodivergentes.
