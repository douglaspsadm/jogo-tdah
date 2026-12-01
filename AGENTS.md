# AGENTS.md — Jogo TDAH

Regras obrigatórias para agentes de IA neste repositório.

## 1. Missão e Regras de Produto (INEGOCIÁVEIS)
Desenvolver um jogo digital neuroafirmativo, offline-first, baseado em evidências científicas e adaptado ao português brasileiro para apoiar atenção, funções executivas e regulação emocional em pessoas com TDAH (crianças, adolescentes e adultos).

1. **Zero *Dark Patterns*:** proibido implementar *loot boxes*, *streaks* que punem faltas, perda de "vidas", cronômetros punitivos em leitura/reflexão, *FOMO*, anúncios ou rolagem infinita.
2. **Posicionamento Regulatório (Brasil):** ferramenta estritamente **educacional, lúdica e de bem-estar** (não diagnóstica e não substitutiva de psicoterapia/medicação), respeitando **ANVISA RDC nº 657/2022**, **CFP Res. 31/2022**, **LGPD**, **Lei nº 14.254/2021** e **ECA Digital (Lei nº 15.211/2025)**.
3. **Acessibilidade Cognitiva (W3C COGA) e Ergonomia Real:**
   - Máximo de 1 a 3 instruções ou decisões principais por tela fora do gameplay ativo.
   - Tipografia *sans-serif* limpa, sem itálico, alto contraste e fundos limpos atrás de texto.
   - Controles alternativos obrigatórios: suporte a **toque/setas/teclado/botões na tela** além de acelerômetro/inclinação (mitigando náusea, fadiga e limitações motoras).
   - Controle sensorial em 1 toque (áudio, redução de movimento/efeitos, contraste) e **Pausa Segura** sempre acessível.
   - Tolerância a daltonismo: nunca depender apenas de cor para distinguir alvos de distratores (usar **forma + cor + ícone/padrão**).
4. **Dosagem Saudável:** micro-missões curtas (**1–4 min em `kids` e 1–5 min em `11+`**) com encerramento gentil (*wrap-up*) e teto diário configurável para prevenir hiperestimulação e *Internet Gaming Disorder* (IGD).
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

## 3. Governança Git e Fluxo de Validação e Entrega

**Princípio:** os agentes podem desenvolver e registrar localmente o próprio trabalho em branches de desenvolvimento. O usuário mantém o controle sobre publicação (`push`), integração (`merge`) e estabilidade da branch principal (`main`).

1. **Branch principal (`main`):**
   - Não desenvolver funcionalidades diretamente na `main`.
   - Não criar commits na `main` automaticamente.
   - Não integrar branches à `main` nem alterar o histórico da `main` sem autorização explícita.
2. **Preservação antes de começar:**
   - Verificar a branch atual, `git status`, alterações pendentes e commits locais ainda não publicados.
   - Preservar arquivos modificados pelo usuário; nunca sobrescrever ou descartar alterações preexistentes sem autorização.
3. **Convenções de branches:**
   - `main`: versão principal (protegida).
   - `feat/desenvolvimento`: **branch ativa de desenvolvimento** do projeto (`push` permitido diretamente nesta branch).
   - `feat/nome`, `fix/nome`, `docs/nome`, `refactor/nome`: branches auxiliares quando necessário.
   - Não criar uma branch `develop` obrigatória neste momento.
4. **Commits em branches de desenvolvimento:**
   - **Identidade Git obrigatória (NUNCA usar o padrão do ambiente/agente):** antes de qualquer `git commit` ou `git push`, garantir no repositório local:
     - `git config user.name "Douglas Pereira da Silva"`
     - `git config user.email "40028713+douglaspsadm@users.noreply.github.com"`
     (nunca commitar ou publicar como `Antigravity <noreply@github.com>`).
   - Os agentes estão **autorizados** a criar commits locais nas branches de desenvolvimento sem solicitar autorização individual (pontos de recuperação).
   - Verificar a branch atual antes de qualquer commit; se estiver na `main`, não realizar alterações de código nem criar commits — informar a situação e solicitar orientação.
   - Criar commits pequenos, coerentes e descritivos após etapas funcionais concluídas ou correções importantes.
   - Não incluir alterações do usuário que não pertençam à tarefa e não usar `git add .` indiscriminadamente quando houver alterações alheias.
5. **Push, publicação e integração:**
   - Na branch `feat/desenvolvimento`, o `git push origin feat/desenvolvimento` é **permitido** após concluir e validar as etapas (sempre com os commits assinados pelo usuário original configurado acima).
   - **Espelho obrigatório no Google Drive (`Jogo Atual`):** sempre que um `git push` for realizado, subir/atualizar os arquivos do projeto também na pasta do Google Drive **[Jogo Atual](https://drive.google.com/drive/folders/14rYZ9kgX3rPkC81xBG5PJTzpm-UjhOFn)** (ID: `14rYZ9kgX3rPkC81xBG5PJTzpm-UjhOFn`), preservando a estrutura de diretórios do repositório (atualizando arquivos existentes com `gdrive mutate update` e enviando novos com `gdrive mutate upload`, excluindo `.git/` e `node_modules/`).
   - `git push` para a `main`, `git push --all`, `git push --tags` e `merge` na `main` exigem **autorização explícita** do usuário.
6. **Segurança do histórico:**
   - Não executar sem autorização explícita: `git reset --hard`, `git push --force`, `git push --force-with-lease`, rebase que reescreva histórico compartilhado, exclusão de branches remotas, exclusão de commits ou operações que descartem alterações locais.
   - Não apagar branches de desenvolvimento automaticamente após a conclusão.
7. **Validação e finalização das tarefas:**
   - Antes de concluir: execute `npm test` e atualize `STATE.md` com o que foi feito e os próximos passos.
   - Ao concluir, informe: (1) o que foi implementado, (2) arquivos alterados, (3) testes executados, (4) branch atual, (5) commits locais criados, (6) se existem alterações pendentes, (7) se existem commits ainda não publicados e (8) problemas e pendências.
   - Não realizar `push` para `main` ou `merge` na `main` automaticamente (na `feat/desenvolvimento`, o `push` é permitido).
