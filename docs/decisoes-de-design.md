# Decisões de Design — Trilha do Foco

Registro oficial das decisões de produto, UX, arquitetura e revisão científica do **Trilha do Foco**, seguindo os 6 pilares do Guardião Padrão Ouro (`.agents/agents/guardiao-padrao-ouro.md`) e as evidências em `docs/pesquisas/01..05`.

> **Regra de honestidade científica:** hipóteses de Game Design e UX são explicitamente separadas de evidências empíricas documentadas. O Trilha do Foco é uma ferramenta **educacional, lúdica e de bem-estar** (ANVISA RDC nº 657/2022) e não realiza diagnóstico nem tratamento clínico.

---

## DEC-001 · Fluxo de Conclusão Separado (`GAMEPLAY → CELEBRAÇÃO → RESUMO → ESCOLHA`)
- **Data:** 2026-11-30
- **Estado:** Implementada (Etapa 2 — corrigida)
- **Problema identificado:** ao concluir a missão, o jogo saltava diretamente para o resumo de métricas, misturando reconhecimento narrativo e leitura analítica.
- **Solução escolhida:** inserir uma tela intermediária de celebração/encerramento (`screen-celebration`) com motor de gameplay já destruído (`FocusGameEngine.destroy()`), zero espera obrigatória e escolha explícita do jogador para ver o resumo ou voltar ao mapa.
- **Alternativas avaliadas:** manter resumo único com banner no topo (descartada por sobrecarregar a tela de resumo e violar W3C COGA de 1–3 elementos focais).
- **Evidência científica relacionada:** autonomia da Teoria da Autodeterminação (SDT, `docs/pesquisas/02` e `03`) e baixa carga cognitiva por tela (W3C COGA).
- **Hipótese de UX:** separar o fechamento emocional/narrativo da análise numérica reduz fadiga cognitiva ao final da sessão.
- **Parecer do Guardião:** **⚠️ APROVADA COM GUARDRAILS** — sem tempo de espera obrigatório, sem auto-avanço, foco acessível no cabeçalho/ação principal e inclusão de `src/engine/celebration.js` no cache offline (`sw.js`).
- **Riscos e limitações:** exige cuidado para não adicionar atrito em sessões curtas; o jogador sempre pode ir direto ao mapa.

## DEC-002 · Quatro Tipos de Encerramento (A: Missão, B: Mundo, C: Voluntário, D: Adulto)
- **Data:** 2026-11-30
- **Estado:** Implementada (Etapa 2 — corrigida)
- **Problema identificado:** sessões interrompidas voluntariamente exibiam título de missão concluída, e adultos recebiam a mesma linguagem infantilizada de crianças.
- **Solução escolhida:** modelar 4 variantes em `src/engine/celebration.js` (`mission`, `world`, `voluntary`, `adult`) e sincronizar o resumo (`renderSummary`) para respeitar encerramento voluntário sem desbloqueio indevido, sem som de vitória e sem culpa.
- **Alternativas avaliadas:** usar apenas 2 telas (vitória vs. saída) — descartada por não distinguir conclusão de capítulo (5ª fase) nem perfil adulto.
- **Evidência científica relacionada:** abordagem neuroafirmativa sem punição nem efeito de superjustificação ($d = -0{,}40$, `docs/pesquisas/02` e `03`).
- **Hipótese de UX:** encerramento C acolhedor reduz desistência culposa; encerramento D minimalista aumenta adesão adulta.
- **Parecer do Guardião:** **⚠️ APROVADA COM GUARDRAILS** — ilustrações independentes de texto/botões, respeito a `prefers-reduced-motion` e baixo estímulo, proibição de som de vitória ou desbloqueio em encerramento voluntário.
- **Riscos e limitações:** ainda utiliza sprites dos Guardiões atuais até a entrega dos retratos dedicados na Etapa 7.

## DEC-003 · Integridade de Métricas Nulas e Contagem de Observações (`n/N`)
- **Data:** 2026-11-30
- **Estado:** Implementada (Etapa 1 — corrigida)
- **Problema identificado:** ausência de estímulos convertia percentuais em `100%` (falso sucesso) e, após mudança para `null`, o gráfico SVG convertia `null / 100` em `0%` (falsa queda).
- **Solução escolhida:** preservar `null` em `summarizeSession()` e `aggregateProgress()`, exibir `"Dados insuficientes"`, omitir pontos nulos no gráfico SVG em `buildProgressSvg()` e apresentar contagem explícita de observações (`hits/targetsShown`, `correctRejections/distractorsShown`, `zonesHit/zonesTotal`) com explicação contextual de $d'$ e Tempo de Reação.
- **Alternativas avaliadas:** ocultar cards sem dados (descartada por reduzir transparência em sessões encerradas cedo).
- **Evidência científica relacionada:** $d'$ e tempo de reação como medidas psicométricas de discriminação (`docs/pesquisas/01`, `04` e `05`); honestidade estatística.
- **Hipótese de UX:** mostrar `"80% (8 de 10 alvos)"` evita interpretações exageradas em sessões curtas.
- **Parecer do Guardião:** **✅ APROVADA (Padrão Ouro)** — elimina métricas enganosas e reforça posicionamento não clínico.
- **Riscos e limitações:** a separação completa do Painel de Evolução (Expedição vs. Sessões) e o novo gráfico adulto detalhado ficam para a Etapa 5.

## DEC-004 · Reestruturação da Campanha em 4 Mundos × 5 Fases + Infinito Coerente (Sem Escalada Arbitrária de `speedScale`)
- **Data:** 2026-11-30
- **Estado:** Implementada (Etapa 3 — corrigida)
- **Problema identificado:** `worldmap.js` organizava mundos de 5 fases, mas `campaign.js` tinha apenas 6 fases fixas e, numa tentativa anterior, escalou `speedScale` linearmente até `1.84x`, violando a calibração da escada adaptativa 75%–85%.
- **Solução escolhida:** estruturar 20 fases fixas (4 mundos × 5 fases) e fases infinitas (21+) com metadados completos (`worldNumber`, `stageInWorld`, `worldName`, `originalBiome`, `guardianKey`, `narrativeGoal`, `gameplayGoal`, `ruleSwitches`, `speedScale`, `unlock`), mantendo `speedScale` contido (`1.00` a `1.22`) para que a dificuldade real continue calibrada individualmente pela escada adaptativa 75%–85%.
- **Alternativas avaliadas:** aumentar `speedScale` monotonicamente a cada fase (rejeitada por comprometer a zona ótima 75%–85% e punir jogadores em mundos avançados).
- **Evidência científica relacionada:** escada psicofísica 75%–85% (`docs/pesquisas/01`, `04`, `05`) e flexibilidade cognitiva com trocas anunciadas de regra.
- **Hipótese de UX:** arco de 5 fases por mundo (ambientação → atenção sustentada → troca anunciada → consolidação → encontro com o Guardião) gera propósito identificável sem inflar regras novas.
- **Parecer do Guardião:** **⚠️ APROVADA COM GUARDRAILS** — `speedScale` contido (≤ 1.25), Fases 1 e 2 mantidas com `0` trocas de regra, e compatibilidade 100% preservada com progresso salvo e desbloqueios existentes.
- **Riscos e limitações:** a distinção de 4 Guardiões individuais (incluindo Bosque) será concluída na Etapa 7; por ora, `guardianKey` mantém compatibilidade com os 3 modelos existentes.

## DEC-005 · Identidade por Faixa Etária (7–10, 11–14, 15–17, 18+ "Foco & Clareza")
- **Data:** 2026-11-30
- **Estado:** Aprovada (pendente — Etapa 4)
- **Problema identificado:** perfis de 15–17 anos e adultos 18+ compartilham `adults`, e a experiência adulta carece de identidade visual madura.
- **Solução escolhida:** separar `teens_plus` (15–17) e `adults` (18+ "Foco & Clareza") mantendo o mesmo motor adaptativo, sem aumentar velocidade automaticamente para adultos e **sem migração forçada** de perfis `adults` legados (oferecendo confirmação voluntária não destrutiva).
- **Evidência científica relacionada:** EndeavorOTC confirma viabilidade da mesma dupla tarefa adaptativa em adultos (`docs/pesquisas/01` e `05`), sem importar prescrição clínica.
- **Hipótese de UX:** linguagem, estética minimalista e autonomia de dados melhoram a aderência adolescente e adulta.
- **Parecer do Guardião:** **⚠️ APROVADA COM GUARDRAILS** — zero promessa clínica, migração não destrutiva com confirmação explícita, mesmo núcleo adaptativo.

## DEC-006 · Novo Painel de Evolução (Expedição vs. Registro de Sessões + Reflexão Opcional 18+)
- **Data:** 2026-11-30
- **Estado:** Aprovada (pendente — Etapa 5)
- **Problema identificado:** progresso de campanha e desempenho por sessão estão misturados, e o gráfico atual trata a faixa 75%–85% como meta normativa visual de todas as métricas.
- **Solução escolhida:** separar "Progresso da Expedição" de "Registro de Sessões", criar gráfico adulto legível (atenção seletiva, rejeição de distratores e navegação) explicando que 75%–85% é apenas referência de calibração adaptativa, e adicionar reflexão opcional 100% local **restrita a adultos (18+)**.
- **Parecer do Guardião:** **⚠️ APROVADA COM GUARDRAILS** — nunca ativar campo de texto aberto para menores (ECA Digital / LGPD), preservar `null`, zero comparação social.

## DEC-007 · Evolução Visual Híbrida dos 4 Biomas (WebP + Canvas)
- **Data:** 2026-11-30
- **Estado:** Aprovada (pendente — Etapa 6)
- **Problema identificado:** os fundos procedurais atuais têm baixa identidade ambiental, mas sobrepor imagens sem revisar `render()` do `game.js` esconderia o cenário ou poluiria os estímulos.
- **Solução escolhida:** produzir 4 cenários 16:9 em WebP otimizado (centro limpo, detalhes nas margens, sem pista/UI/texto), refatorar a ordem de camadas em `game.js` (fundo → margens → pista → elementos dinâmicos) e manter a paisagem estática no modo baixo estímulo (removendo apenas partículas/oscilação).
- **Parecer do Guardião:** **⚠️ APROVADA COM GUARDRAILS** — W3C COGA (pista central limpa, baixo estímulo sem flashes), fallback procedural obrigatório e registro no `sw.js` e `docs/guia-de-assets-visuais.md`.

## DEC-008 · Evolução Visual e Narrativa dos Guardiões (Encontro e Conexão)
- **Data:** 2026-11-30
- **Estado:** Aprovada (pendente — Etapa 7)
- **Problema identificado:** faltam um 4º Guardião dedicado ao Bosque dos Ventos, retratos em alta resolução para celebrações e uma linguagem visual de conexão em vez de combate.
- **Solução escolhida:** criar sprites 512×512 e retratos separados (`guardian-*-portrait.png`) para os 4 Guardiões (Vagalumes, Nuvens, Bosque, Nebulosa), revisar `triggerBossCaptureFx()` para sincronização suave sem flashes e manter `bossCaptures` internamente por retrocompatibilidade.
- **Parecer do Guardião:** **⚠️ APROVADA COM GUARDRAILS** — manter retrocompatibilidade de métricas e sprites legados, evitar flashes intensos.

## DEC-009 · Sistema de Personalização Desacoplado (Bioma Original vs. Escolhido vs. Nave vs. Guardião)
- **Data:** 2026-11-30
- **Estado:** Aprovada (pendente — Etapa 8)
- **Problema identificado:** bioma da campanha, bioma selecionado pelo jogador e Guardião do mundo precisam operar de forma desacoplada, permitindo escolher qualquer bioma/nave desbloqueado em qualquer fase e restaurar o bioma original do mundo.
- **Parecer do Guardião:** **✅ APROVADA (Padrão Ouro)** — autonomia plena sem perda de progresso nem *dark patterns*.
