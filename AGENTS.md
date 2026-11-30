# AGENTS.md — Jogo TDAH

Regras obrigatórias para agentes de IA neste repositório.

## 1. Missão e Regras de Produto (INEGOCIÁVEIS)
Desenvolver um jogo digital neuroafirmativo, offline-first, baseado em evidências científicas e adaptado ao português brasileiro para apoiar atenção, funções executivas e regulação emocional em pessoas com TDAH (crianças, adolescentes e adultos).

1. **Zero *Dark Patterns*:** proibido implementar *loot boxes*, *streaks* que punem faltas, perda de "vidas", cronômetros punitivos em leitura/reflexão, *FOMO*, anúncios ou rolagem infinita.
2. **Posicionamento Regulatório (Brasil):** ferramenta estritamente **educacional, lúdica e de bem-estar** (não diagnóstica e não substitutiva de psicoterapia/medicação), respeitando **ANVISA RDC nº 657/2022**, **CFP Res. 31/2022**, **LGPD**, **Lei nº 14.254/2021** e **ECA Digital (Lei nº 15.211/2025)**.
3. **Acessibilidade Cognitiva (W3C COGA) e Ergonomia Real:**
   - Máximo de 1 a 3 elementos/instruções por tela fora do gameplay ativo.
   - Tipografia *sans-serif* limpa, sem itálico, alto contraste e fundos limpos atrás de texto.
   - Controles alternativos obrigatórios: suporte a **toque/setas/teclado/botões na tela** além de acelerômetro/inclinação (mitigando náusea, fadiga e limitações motoras).
   - Controle sensorial em 1 toque (áudio, redução de movimento/efeitos, contraste) e **Pausa Segura** sempre acessível.
   - Tolerância a daltonismo: nunca depender apenas de cor para distinguir alvos de distratores (usar **forma + cor + ícone/padrão**).
4. **Dosagem Saudável:** micro-missões de 3–5 minutos com encerramento gentil (*wrap-up*) e teto diário configurável para prevenir hiperestimulação e *Internet Gaming Disorder* (IGD).
5. **Privacidade e Offline-First:** zero cadastro obrigatório, armazenamento 100% local (IndexedDB/localStorage), zero envio de dados pessoais ou áudio infantil à nuvem, zero *chatbot* aberto de IA para menores.

## 1.1 Avaliação Obrigatória de Novas Ideias (`guardiao-padrao-ouro`)
Antes de implementar qualquer nova mecânica, sistema de progressão, personalização ou conteúdo sugerido:
- Aplique o protocolo do agente `.agents/agents/guardiao-padrao-ouro.md` e da skill `.agents/skills/auditoria-padrao-ouro/SKILL.md`.
- Emita sempre um veredito explícito (**✅ APROVADA**, **⚠️ APROVADA COM GUARDRAILS** ou **🚫 RECUSADA**) cruzando a ideia com as 5 pesquisas (`docs/pesquisas/01..05`), W3C COGA e o marco legal brasileiro.

## 2. Stack de Economia de Tokens (`perf-stack`)
1. **Retomada rápida:** leia `STATE.md` primeiro ao iniciar qualquer sessão para recuperar o contexto sem varrer o repositório.
2. **Ferramentas:** garanta `rtk`, `graphify`, `context-mode` e `headroom` em `$HOME/.local/bin`; se faltarem, rode `bash scripts/setup-perf-tools.sh`.
3. **Ponytail:** faça a menor mudança completa que resolve a tarefa, reutilize padrões existentes e mantenha respostas diretas.
4. **RTK:** prefixe comandos barulhentos (`git status`, `git diff`, `git log`, `ls`, `npm test`) com `rtk` quando disponível.
5. **Graphify:** mantenha `graphify-out/graph.json` atualizado (`graphify extract .`) e consulte o grafo antes de buscas amplas.
6. **Context Mode & Headroom:** leia apenas trechos direcionados (`StartLine`/`EndLine`) e filtre logs extensos.

## 3. Fluxo de Validação e Entrega
Antes de concluir qualquer alteração:
1. Execute `npm test`.
2. Atualize `STATE.md` com o que foi feito e os próximos passos.
3. Faça `git add`, `git commit` e `git push origin main` — nunca deixe trabalho sem commit na VM.
