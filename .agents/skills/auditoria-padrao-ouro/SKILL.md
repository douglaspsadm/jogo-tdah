---
name: auditoria-padrao-ouro
description: Checklist estruturado de viabilidade científica, neuroafirmativa, W3C COGA e regulatória (Brasil) para avaliar novas ideias de mecânicas e conteúdos antes do desenvolvimento no Trilha do Foco.
---
# Skill: Auditoria Padrão Ouro (`auditoria-padrao-ouro`)

Use esta skill sempre que o usuário propuser uma nova funcionalidade, mecânica de progressão, sistema de recompensas ou recurso de personalização.

## Passos Obrigatórios
1. **Confrontar com os 5 documentos base** em `docs/pesquisas/01..05` e `docs/GDD-trilha-do-foco.md`.
2. **Aplicar os 6 pilares** do agente `.agents/agents/guardiao-padrao-ouro.md`:
   - Neurociência (escada 75%–85%, dupla tarefa, funções executivas, ponte *far transfer*)
   - Motivação ética (autonomia/competência, sem *dark patterns* ou superjustificação)
   - Acessibilidade W3C COGA (carga cognitiva baixa, daltonismo, controle sensorial)
   - Blindagem legal BR (ANVISA RDC 657/2022, CFP Res. 31/2022, LGPD, ECA Digital Lei 15.211/2025, APA 2026)
   - Segurança & dosagem (sono, anti-IGD, anti-náusea)
   - Engenharia offline-first leve (PWA, Android de entrada)
3. **Emitir parecer claro** (✅ APROVADA / ⚠️ APROVADA COM GUARDRAILS / 🚫 RECUSADA) com as adaptações concretas antes de iniciar o código.
4. **Registrar decisões aprovadas** em `docs/GDD-trilha-do-foco.md` e `STATE.md` ao implementar.
