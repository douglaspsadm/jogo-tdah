# Jogo TDAH

Jogo digital **neuroafirmativo, offline-first e baseado em evidências científicas** (em português brasileiro) para apoiar atenção sustentada/seletiva, funções executivas e regulação emocional em pessoas com TDAH (crianças, adolescentes e adultos).

> **Aviso de Escopo:** Este projeto é uma ferramenta estritamente **educacional, lúdica e de bem-estar**. Não realiza diagnóstico clínico, não constitui dispositivo médico (ANVISA RDC nº 657/2022) e não substitui acompanhamento médico, psicoterapêutico ou educacional.

## Documentação e Base Científica

- **[Game Design Document Completo (GDD — Trilha do Foco)](docs/GDD-trilha-do-foco.md)**
- [Análise Integrada das Pesquisas + Gravação de Tela + Blueprint](docs/analise-pesquisas-e-jogo.md)
- Pesquisas originais de referência:
  - [01 — EndeavorRx e EndeavorOTC](docs/pesquisas/01-endeavorrx-e-endeavorotc.md)
  - [02 — Ensino e Plataformas para TDAH](docs/pesquisas/02-ensino-e-plataformas-tdah.md)
  - [03 — Jogos Terapêuticos e Aprendizagem TDAH](docs/pesquisas/03-jogos-terapeuticos-e-aprendizagem-tdah.md)
  - [04 — Neurociência: Mecanismos e Aplicação Prática](docs/pesquisas/04-neurociencia-mecanismos-e-aplicacao.md)
  - [05 — Neurociência do Aplicativo EndeavorRx e EndeavorOTC](docs/pesquisas/05-neurociencia-endeavorrx-e-endeavorotc.md)
- [Estado Atual e Próximos Passos](STATE.md)
- [Regras de Produto e Engenharia para Agentes](AGENTS.md)

## Princípios de Design

- **Dupla tarefa adaptativa (*closed-loop*):** navegação contínua + discriminação seletiva (*Go/No-Go*), com dificuldade calibrada em tempo real e sem *Game Over* punitivo.
- **Acessibilidade nativa (W3C COGA):** controles híbridos (toque/arrastar, botões, teclado e inclinação opcional), dupla codificação (Forma + Cor + Ícone para daltonismo), modo de baixo estímulo em 1 toque e Pausa Segura integrada.
- **Gamificação ética (ECA Digital / Lei 15.211/2025):** zero *dark patterns* (sem *loot boxes*, *streaks* punitivos, perda de vidas, anúncios ou trackers) e funcionamento 100% offline sem cadastro obrigatório.

## Como Rodar e Testar Localmente

```bash
# Rodar testes automatizados (motor adaptativo, perfis e estrutura)
npm test

# Abrir o jogo localmente em http://127.0.0.1:4173
npm run dev
```

## Licença

**Todos os direitos reservados** — Copyright © 2026 Douglas Pereira da Silva.  
Este repositório é público apenas para visualização. É proibido copiar, modificar, redistribuir ou utilizar qualquer parte do código, documentação ou ativos visuais sem autorização prévia por escrito. Consulte o arquivo [LICENSE](LICENSE).
