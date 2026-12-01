# Trilha do Foco — Jogo Neuroafirmativo para TDAH

**Trilha do Foco** é um jogo web **PWA, offline-first, gratuito, sem cadastro e baseado em evidências científicas** (em português brasileiro) criado para apoiar atenção sustentada/seletiva, controle de impulso, flexibilidade cognitiva, memória de trabalho e regulação emocional em pessoas com TDAH — de crianças a adultos.

> **Aviso de Escopo Regulatório (Brasil):** Este projeto foi concebido como ferramenta estritamente **educacional, lúdica e de bem-estar**, sem finalidade diagnóstica, curativa ou terapêutica; seu enquadramento regulatório frente à **ANVISA RDC nº 657/2022** deve ser confirmado conforme a finalidade pretendida e as funcionalidades efetivamente disponibilizadas. Não constitui nem substitui avaliação psicológica (**CFP Res. nº 31/2022**), acompanhamento médico, psicoterapêutico ou educacional (**Lei nº 14.254/2021**). Opera 100% localmente no dispositivo, sem nuvem, sem anúncios e sem coleta de dados pessoais (**LGPD, incluindo Art. 14 sobre crianças e adolescentes**, e **ECA Digital — Lei nº 15.211/2025**).

---

## O que o jogo oferece hoje

### 1. Motor Adaptativo *Closed-Loop* (Dupla Tarefa)
- **Navegação contínua + Go/No-Go:** o jogador pilota a nave por zonas de fluxo enquanto identifica símbolos-alvo e inibe distratores com dupla codificação (**forma + cor + detalhe interno**, acessível a daltonismo).
- **Calibração psicofísica 75%–85%:** a escada adaptativa controla o ritmo e o intervalo de estímulos em tempo real em **blocos independentes de 4 estímulos** Go/No-Go, sem *Game Over* punitivo.
- **Encontro com Guardiões:** na segunda metade de cada missão, o Guardião do mundo aparece no horizonte com aproximação progressiva, histerese suave (`0.72` / `0.62`) e feixe de sintonia sem saltos bruscos de estímulo.
- **Trocas anunciadas de foco:** fases intermediárias e avançadas introduzem pausas anunciadas para trocar o símbolo-alvo (flexibilidade cognitiva).

### 2. Campanha em 4 Mundos + Constelações Infinitas
- **4 Mundos × 5 Fases base (Fases 1 a 20)** + **Constelações Infinitas (Fase 21+)**:
  1. **Vale dos Vagalumes** (`river`) — Guardião Vagalume
  2. **Ilhas das Nuvens** (`clouds`) — Guardião Manta
  3. **Bosque dos Ventos** (`forest`) — Guardião do Bosque
  4. **Nebulosa Calma** (`nebula`) — Guardião Prisma
- **Personalização desacoplada:** escolha livre entre biomas, naves e pilotos desbloqueados (incluindo modo **Nave Limpa**) preservando o Guardião canônico do mundo e o progresso da campanha, com botão para restaurar o bioma original.
- **Celebrações e encerramentos diferenciados:** fluxos dedicados para conclusão de missão, conclusão de mundo, encerramento voluntário (sem punição) e modo minimalista adulto.

### 3. Quatro Faixas Etárias e Tripulação Local
- **4 perfis etários:** `kids` (7–10 anos), `teens` (11–14 anos), `teens_plus` (15–17 anos) e `adults` (18+ **Foco & Clareza**, com tema minimalista e reflexão opcional pós-sessão estritamente local).
- **Até 6 tripulantes independentes no mesmo aparelho:** cada perfil guarda seu próprio avanço, preferências, tempo diário (retenção dos 366 dias mais recentes) e histórico, com confirmação em 2 passos para criação e **exclusão persistente e verificável de dados locais** (`deleteCrewMemberPersisted`, removendo cópias em principal, `_bak`, `_corrupt` e chave legada, condicionada à confirmação de escrita no armazenamento local).

### 4. Mini-Modo Memória de Trabalho & Curiosidades com TTS Local
- **Memória de Trabalho Visual:** sequências curtas (2 a 4 símbolos, padrão W3C COGA) com reforço gentil, registro unitário por rodada concluída e cancelamento seguro ao sair.
- **Curiosidades personalizadas:** temas escolhidos pelo usuário com leitura em voz alta **exclusivamente quando o aparelho possui voz local PT-BR verificável (`localService === true`)**, sem fallback para vozes remotas/nuvem.

### 5. Painel de Evolução Local, Backup e Dosagem Saudável
- **Separação clara:** **A. Progresso da Expedição** (mundos, fases, Guardiões alcançados, insígnias, desbloqueios e próximo destino), **B. Registro de Sessões** (contagens `n/N`, percentuais e `d'` recalculados estritamente pelos contadores, tempo de reação ± variabilidade amostral e gráfico SVG acessível com 3 séries) e **C. Memória de Trabalho** (histórico separado).
- **Backup 100% local:** exportação e importação JSON sanitizada (protegida contra *prototype pollution*, corridas assíncronas e adulteração de métricas, com quarentena `_corrupt` e cópia de segurança `_bak`), além de versão pronta para impressão A4/PDF.
- **Dosagem saudável configurável (soft limit gentil):** micro-missões de 1 a 4 min (`kids`) ou 1 a 5 min (`11+`), check-in de energia que respeita o modo de baixo estímulo salvo, aviso de higiene do sono noturno e recomendação gentil antes de iniciar nova missão quando a meta diária (`10` a `30 min/dia`) é alcançada, sem bloqueio punitivo.

### 6. Acessibilidade Cognitiva (W3C COGA / WCAG 2.2 AA) e PWA Offline
- **Zero *dark patterns*:** sem *loot boxes*, sem *streaks* punitivos, sem perda de vidas, sem cronômetro punitivo em leitura/reflexão e sem anúncios.
- **Controles híbridos inclusivos:** toque/arrastar, botões na tela (≥ 44×44 px, com suporte a `click` para leitores de tela e *switch access*), teclado (`←`/`→`/`A`/`D`, `Espaço`/`Enter`/`↑`, `P`/`Esc`) e inclinação opcional (com `DeviceOrientationEvent.requestPermission()` no iOS e detecção de inclinação sustentada).
- **Conforto sensorial em 1 toque:** alternância imediata de áudio (com cancelamento de osciladores agendados via `GainNode` mestre) e **Modo Baixo Estímulo**, reação dinâmica a `prefers-reduced-motion`, **Pausa Segura** com respiração guiada (e auto-pausa ao trocar de aba/app), zoom liberado (WCAG 1.4.4), modais com `inert` + Focus Trap (sem `window.alert`/`window.confirm`), semântica completa no HUD (`role="progressbar"`, `aria-label` dinâmico de som), anúncios via `aria-live`, e filtros offscreen sem dependência de `ctx.filter`.
- **Núcleo offline vs. recursos opcionais do aparelho:** todo o núcleo jogável, armazenamento local, áudio procedural e painel de evolução operam **100% offline** via PWA (`manifest.webmanifest`, `sw.js v23` com precache atômico e `waitUntil` síncrono); recursos opcionais como **leitura em voz alta (TTS)** e **controle por inclinação** dependem do suporte nativo local do aparelho/navegador (voz local PT-BR instalada ou sensor de orientação).

---

## Como Rodar, Validar e Testar Localmente

Requisitos: **Node.js 22+** (zero dependências externas de produção; `eslint` e `playwright` versionados em `devDependencies` para validação reproduzível).

```bash
# Instalar dependências de desenvolvimento (lint + E2E)
npm ci
npx playwright install chromium

# Abrir o jogo localmente em http://127.0.0.1:4173
npm run dev

# Executar validação completa (ESLint + suíte unitária + E2E Playwright)
npm run validate

# Ou executar etapas individuais:
npm run lint
npm run test:unit
npm run test:e2e
```

---

## Estrutura Principal do Projeto

```text
├── index.html                    # Casca semântica acessível, meta CSP e folha A4
├── manifest.webmanifest          # Manifesto PWA com ícones any e maskable dedicados
├── sw.js                         # Service Worker offline-first (v23, precache atômico)
├── eslint.config.mjs             # Configuração flat ESLint rigorosa
├── scripts/serve.mjs             # Servidor estático local seguro com headers CSP/nosniff e proteção realpath
├── scripts/smoke-e2e.mjs         # Suíte E2E estrita via Playwright (1280x800, 390x844, 844x390 + C-01/M-03/M-04/M-08)
├── src/
│   ├── main.js                   # Ponto de entrada e bindings da aplicação
│   ├── styles.css                # Design system claro calmo + tema adulto + A4 + landscape
│   ├── state/app-state.js        # Fonte única de verdade (SSOT) em memória
│   ├── config/
│   │   ├── worlds.js             # Fonte única dos 4 Mundos, Biomas, Guardiões e STAGES_PER_WORLD
│   │   └── profiles.js           # 4 faixas etárias, estados de energia, dicas e símbolos
│   ├── data/curiosities.js       # Curiosidades por interesse e 4 faixas etárias (com rng)
│   ├── ui/
│   │   ├── a11y-modal.js         # Modais empilháveis (inert + Focus Trap), confirm e toast
│   │   ├── screen-controller.js  # Navegação, foco/scroll e hooks isolados onExit por tela
│   │   ├── mission-controller.js # Ciclo completo de missão, overlays, celebração e resumo
│   │   ├── memory-controller.js  # Controlador do Mini-Modo Memória de Trabalho
│   │   └── progress-panel.js     # Renderização modular do Painel de Evolução e A4
│   ├── assets/                   # Sprites 2D, 4 biomas WebP, 4 retratos de Guardiões e ícones PWA
│   └── engine/                   # Motor adaptativo, gameplay Canvas, game-renderer.js, ids.js, campanha, celebração, memória, áudio, TTS local e storage
├── tests/                        # Suíte de testes unitários e de regressão (Node test runner — ver STATE.md)
└── docs/                         # GDD, decisões de design, guia de assets, plano de validação e 5 pesquisas base
```

---

## Documentação e Base Científica

- **[Game Design Document (GDD — Trilha do Foco)](docs/GDD-trilha-do-foco.md)**
- **[Decisões de Design e Auditoria Padrão Ouro](docs/decisoes-de-design.md)**
- **[Guia de Assets Visuais](docs/guia-de-assets-visuais.md)**
- **[Plano de Validação](docs/plano-de-validacao.md)**
- **[Análise Integrada das Pesquisas + Blueprint](docs/analise-pesquisas-e-jogo.md)**
- Pesquisas originais de referência:
  - [01 — EndeavorRx e EndeavorOTC](docs/pesquisas/01-endeavorrx-e-endeavorotc.md)
  - [02 — Ensino e Plataformas para TDAH](docs/pesquisas/02-ensino-e-plataformas-tdah.md)
  - [03 — Jogos Terapêuticos e Aprendizagem TDAH](docs/pesquisas/03-jogos-terapeuticos-e-aprendizagem-tdah.md)
  - [04 — Neurociência: Mecanismos e Aplicação Prática](docs/pesquisas/04-neurociencia-mecanismos-e-aplicacao.md)
  - [05 — Neurociência do Aplicativo EndeavorRx e EndeavorOTC](docs/pesquisas/05-neurociencia-endeavorrx-e-endeavorotc.md)
- [Estado Atual e Próximos Passos](STATE.md)
- [Regras de Produto e Engenharia para Agentes](AGENTS.md)

---

## Licença

**Todos os direitos reservados** — Copyright © 2026 Douglas Pereira da Silva.  
Este repositório é público apenas para visualização. É proibido copiar, modificar, redistribuir ou utilizar qualquer parte do código, documentação ou ativos visuais sem autorização prévia por escrito. Consulte o arquivo [LICENSE](LICENSE).
