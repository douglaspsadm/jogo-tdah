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
  - `docs/GDD-trilha-do-foco.md`, `docs/analise-pesquisas-e-jogo.md` e `docs/pesquisas/01..05`

## Decisões Arquiteturais Definidas
1. **Tela Inicial com Seletor de Idade:** `7 a 10 anos` (Explorador), `11 a 14 anos` (Navegador) e `15+ anos / Adultos` (Foco & Clareza), ajustando tom, velocidade inicial, troca de regra, métricas ($d'$ e RT) e teto diário saudável.
2. **Progressão Tangível & Clímax do Guardião:** acertar Zonas de Fluxo + Alvos aumenta a velocidade de forma claramente perceptível (`1.0x → 2.6x+`) e aproxima a Nave-Guardiã; ao encostar (`>= 72%`), ativa **Modo Perseguição Turbo** (feixe energético conectado, *speed lines*, fundo em preto e branco para alto contraste e spawns acelerados) até a captura luminosa.
3. **Funções Executivas & Ponte Fora da Tela (Fase 2):** mini-modo de **Memória de Trabalho** (2–4 símbolos com dupla codificação), **Painel Local de Evolução** com gráfico SVG e backup JSON, e **Cartão Imprimível A4 / PDF** com quadro **"Primeiro → Depois"** e perguntas de co-regulação adaptadas por idade.
4. **Conformidade Legal (Brasil):** Posicionamento educacional/bem-estar (ANVISA RDC 657/2022), privacidade local sem cadastro (LGPD + ECA Digital Lei 15.211/2025), zero *dark patterns* e zero *chatbot* aberto de IA para menores.

## Validações Executadas
- `npm test` (12 testes unitários e de estrutura passando: perfis, dupla codificação, escada 75%–85%, $d'$, progressão > 1.8x com *Turbo Lock-On*, memória de trabalho, painel de evolução/SVG, backup JSON e documentação).

## Próximos Passos (Fase 3 — Validação Visual, Polimento & Co-Design)
1. Validação visual e E2E automatizada (Mobile portrait/landscape + Desktop) e auditoria de contraste/W3C COGA.
2. Refinamento fino da sensação de controles táteis/acelerômetro e sons opcionais em dispositivos Android reais.
3. Empacotamento opcional Android (TWA/Capacitor) caso o usuário queira distribuir como APK no futuro.
