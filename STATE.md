# STATE.md — Jogo TDAH

Última atualização: 2026-11-30

## Estado Atual
- **Fase:** Fase 2 concluída (Painel Local de Evolução + Gráfico SVG + Cartão Imprimível A4/PDF "Primeiro → Depois" + Backup JSON + Mini-Modo de Memória de Trabalho).
- **Repositório:** `douglaspsadm/jogo-tdah` (privado).
- **Arquivos criados:**
  - `index.html`, `manifest.webmanifest`, `sw.js` (`v3`), `src/styles.css`, `src/main.js`
  - `src/config/profiles.js` (perfis `7–10`, `11–14` e `15+ / Adultos`, 3 biomas calmos e símbolos com dupla codificação Forma+Cor+Padrão)
  - `src/engine/adaptive.js` (escada psicofísica 75%–85% + progressão tangível 1.0x–2.6x + perseguição ao Guardião / *Turbo Lock-On* + BKT + $d'$)
  - `src/engine/game.js` (engine 2.5D Canvas 60fps com Guardião à frente, feixe de energia *Lock-On*, *speed lines*, rastros nos propulsores, *greyscale shift* em alta velocidade e explosão de captura)
  - `src/engine/memory.js` (mini-modo de Memória de Trabalho com sequências curtas de 2–4 símbolos sem cronômetro punitivo)
  - `src/engine/progress.js` (agregação local de evolução, gráfico SVG com faixa alvo 75%–85% e validação de backup JSON)
  - `src/engine/audio.js`, `src/engine/storage.js`
  - `scripts/serve.mjs`, `tests/adaptive.test.mjs`, `tests/phase2.test.mjs`, `tests/smoke.test.mjs`
  - `.agents/agents/guardiao-padrao-ouro.md` e `.agents/skills/auditoria-padrao-ouro/SKILL.md` (avaliação obrigatória de novas ideias contra o Padrão Ouro)
  - `docs/GDD-trilha-do-foco.md`, `docs/analise-pesquisas-e-jogo.md` e `docs/pesquisas/01..05`

## Decisões Arquiteturais Definidas
1. **Tela Inicial com Seletor de Idade:** `7 a 10 anos` (Explorador), `11 a 14 anos` (Navegador) e `15+ anos / Adultos` (Foco & Clareza), ajustando tom, velocidade inicial, troca de regra, métricas ($d'$ e RT) e teto diário saudável.
2. **Fases Infinitas & Progressão Limpa:** Fase 1 e 2 mantêm 1 foco fixo (escolhido pelo jogador); trocas de foco entram progressivamente a partir da Fase 3, com desbloqueios criativos transparentes (naves, biomas e insígnias).
3. **Progressão Tangível & Clímax do Guardião:** acertar Zonas de Fluxo + Alvos aumenta a velocidade (`1.0x → 2.6x+`) e aproxima a Nave-Guardiã; ao encostar (`>= 72%`), ativa **Modo Perseguição Turbo** (feixe conectado, *speed lines*, fundo em preto e branco para alto contraste) até a captura luminosa.
4. **Funções Executivas & Ponte Fora da Tela (Fase 2):** mini-modo de **Memória de Trabalho** (2–4 símbolos), **Painel Local de Evolução** com gráfico SVG e backup JSON, e **Cartão Imprimível A4 / PDF** com quadro **"Primeiro → Depois"**.
5. **Conformidade Legal (Brasil):** Posicionamento educacional/bem-estar (ANVISA RDC 657/2022), privacidade local sem cadastro (LGPD + ECA Digital Lei 15.211/2025), zero *dark patterns* e zero *chatbot* aberto de IA para menores.

## Validações Executadas
- `npm test` (13 testes unitários e de estrutura passando).

## Próximos Passos (Aguardando aprovação do criador)
1. Implementar **Mapa de Trilha estilo Overworld (Super Mario World / Mario 3)** limpo (5 fases por Mundo, personagem caminhando no mapa, possibilidade de rejogar fases anteriores) + **Descobertas/Curiosidades por Interesse** (100% curadas, locais, sem IA aberta, adaptadas à idade).
2. Validação visual responsiva (Mobile + Desktop) e polimento final.
