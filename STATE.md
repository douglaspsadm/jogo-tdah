# STATE.md — Jogo TDAH

Última atualização: 2026-11-30

## Estado Atual
- **Fase:** Fase 0 concluída (Pesquisa, Análise Técnica do Vídeo de Referência, Blueprint e Bootstrap do Repositório Privado).
- **Repositório:** `douglaspsadm/jogo-tdah` (privado).
- **Arquivos criados:**
  - `docs/pesquisas/01-endeavorrx-e-endeavorotc.md`
  - `docs/pesquisas/02-ensino-e-plataformas-tdah.md`
  - `docs/pesquisas/03-jogos-terapeuticos-e-aprendizagem-tdah.md`
  - `docs/analise-pesquisas-e-jogo.md` (análise completa das 3 pesquisas + dissecação frame a frame da gravação de 5m06s + blueprint v0.1)
  - `README.md`, `AGENTS.md`, `.gitignore`, `package.json`, `tests/smoke.test.mjs`
  - `scripts/setup-perf-tools.sh`, `.agents/skills/perf-stack/SKILL.md`

## Decisões Arquiteturais Definidas
1. **Stack do MVP:** PWA offline-first leve (HTML5 Canvas 2D + Vanilla ES Modules / Vite + IndexedDB), otimizado para rodar a 60fps em celulares Android de entrada, tablets e desktops.
2. **Controles Híbridos:** Toque/Arrastar e Botões/Teclado como padrão acessível + Inclinação (acelerômetro) opcional.
3. **Acessibilidade Obrigatória:** Dupla codificação Forma + Cor + Ícone (daltonismo), Modo Foco / dessaturação de fundo (inspirado no *greyscale shift* observado no vídeo), controle sensorial em 1 toque e Botão de Pausa Segura (respiração guiada).
4. **Conformidade Legal (Brasil):** Posicionamento educacional/bem-estar (ANVISA RDC 657/2022), privacidade local sem cadastro (LGPD + ECA Digital Lei 15.211/2025), zero *dark patterns* e zero *chatbot* aberto de IA para menores.

## Validações Executadas
- `npm test` (smoke test de estrutura e documentação).

## Próximos Passos (Fase 1 — MVP Jogável)
1. Definir com o usuário o público prioritário da Fase 1 (Infantojuvenil, Adultos ou ambos com seletor) e o estilo visual/tema inicial.
2. Implementar o motor adaptativo *closed-loop* (`src/engine/adaptive.js`) com testes unitários (`node --test`).
3. Implementar o protótipo jogável em Canvas 2D com tutorial escalonado (Navegação → Dupla Tarefa *Go/No-Go*), Pausa Segura, Modo Baixo Estímulo e encerramento gentil.
4. Validar visualmente em Mobile (landscape/portrait) e Desktop via Playwright.
