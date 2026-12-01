# Guia de Assets Visuais — Trilha do Foco

> **Status do documento:** catálogo inicial e especificação de produção  
> **Última atualização:** 01/12/2026  
> **Objetivo:** manter consistência visual, técnica, legal e de acessibilidade dos recursos gráficos do jogo.

Este guia define como criar, nomear, armazenar, integrar e validar imagens e outros recursos visuais do **Trilha do Foco**. Ele diferencia referências visuais de assets prontos para produção. Uma imagem encontrada na internet ou enviada como referência não passa a ser automaticamente autorizada para uso no jogo.

---

## 1. Princípios gerais

1. **Referência não é asset de produção.** Moodboards, capturas de tela e imagens de inspiração servem para orientar forma, paleta, composição e linguagem. Não devem ser copiadas para o produto sem verificação de autoria e licença.
2. **Preferir arte original.** Para conteúdo final, utilizar arte criada para o projeto, encomendada com cessão/licença compatível ou obtida em fonte cuja licença permita claramente o uso pretendido.
3. **Registrar procedência.** Todo arquivo final deve ter autor/origem, licença, data de inclusão e status documentados.
4. **Separar imagem e interface.** Texto, botões, menus, controles, indicadores e informações essenciais devem ser elementos reais de interface, não parte achatada de uma imagem.
5. **Não comprometer a tarefa.** Cenários e efeitos são subordinados à legibilidade da pista, dos alvos e das instruções.
6. **Pensar em telas pequenas e dispositivos modestos.** Otimizar peso, dimensões, formato e número de arquivos carregados.
7. **Acessibilidade visual.** Não comunicar informação apenas por cor; evitar flashes, tremores e animação indispensável; oferecer alternativa com movimento reduzido quando aplicável.

## 2. Estrutura sugerida de pastas

A estrutura abaixo é uma referência. Antes de criar ou mover arquivos, o agente deve conferir a organização real do repositório e respeitar os imports existentes.

```text
src/
  assets/
    biomes/
      biome-river-bg.webp
      biome-clouds-bg.webp
      biome-forest-bg.webp
      biome-nebula-bg.webp
    guardians/
      gameplay/
        boss-vagalume.png
        boss-manta.png
        boss-prisma.png
      portraits/
        guardian-vagalume-portrait.png
        guardian-manta-portrait.png
        guardian-floresta-portrait.png
        guardian-prisma-portrait.png
    ships/
      nave-casco.png
      nave-cupula.png
      nave-fogo.png
    pilots/
      piloto-raposa.png
      piloto-golfinho.png
      piloto-coruja.png
    ui/
    effects/
```

> Observação: nomes e caminhos são sugestões de organização, não autorização para renomear arquivos existentes. O caminho real deve ser compatibilizado com `src/engine/sprites.js`, imports, testes e cache do service worker.

Referências recebidas durante a criação podem ficar fora da pasta de produção, por exemplo:

```text
docs/
  referencias-visuais/
    biomas/
    naves/
    pilotos/
    guardioes/
    interfaces/
```

A pasta de referências deve conter apenas material que possa ser mantido legalmente no repositório. Caso a licença não permita redistribuição, registrar a referência por URL, autor e descrição, sem copiar o arquivo para o Git.

## 3. Padrão de nomes

Usar nomes descritivos, estáveis e em minúsculas, com hífens. Evitar nomes vagos como `final2.png`, `novo.png`, `imagem-certa.webp` ou nomes dependentes de uma pessoa.

| Tipo | Padrão | Exemplo |
|---|---|---|
| Fundo de bioma | `biome-{id}-bg.webp` | `biome-river-bg.webp` |
| Sprite de guardião | `boss-{id}.png` ou padrão legado mantido | `boss-manta.png` |
| Retrato de guardião | `guardian-{id}-portrait.png` | `guardian-manta-portrait.png` |
| Parte de nave | `nave-{parte}.png` | `nave-casco.png` |
| Piloto | `piloto-{animal}.png` | `piloto-coruja.png` |
| Ícone de interface | `ui-{conceito}.svg` ou `.png` | `ui-pausa.svg` |
| Efeito | `fx-{conceito}.{ext}` | `fx-sincronizacao.webp` |

Não renomear um asset já referenciado sem atualizar todas as referências, testes, documentação e lista de precache. Quando um nome legado precisar permanecer por compatibilidade, documentar o nome público e o identificador interno.

## 4. Especificações dos biomas

### 4.1 Formato e dimensões de referência

- **Formato preferencial:** WebP para fundos estáticos.
- **Dimensão de referência:** 1920×1080 px, proporção 16:9.
- **Composição:** paisagem horizontal, horizonte ajustável, leitura clara em recortes menores.
- **Centro:** reservar aproximadamente 55% da largura central com detalhe baixo ou moderado. A pista e os elementos jogáveis devem continuar dominantes.
- **Laterais:** concentrar estruturas ambientais, vegetação, rochas, plataformas e outros detalhes decorativos.
- **Conteúdo proibido no fundo:** pista, alvos, nave do jogador, guardião, HUD, texto, botão, contador ou instrução.
- **Contraste:** evitar pontos muito brilhantes exatamente atrás dos alvos ou de informações essenciais.

As dimensões acima são especificações iniciais de arte, não exigência de que todos os dispositivos renderizem a imagem integralmente. O sistema deve adaptar enquadramento e escala sem distorcer a proporção.

### 4.2 Direção de arte por bioma

#### Rio — `river`

**Identidade:** Vale dos Vagalumes. Ambiente natural, acolhedor e luminoso, com água tranquila, margens orgânicas, vegetação e pontos de luz âmbar.

**Elementos sugeridos:** rio ao fundo, pedras e plantas nas margens, reflexos suaves e pequenos vagalumes. Manter partículas discretas e preferencialmente estáticas no fundo principal.

**Evitar:** reflexos muito contrastantes no centro, muitas partículas piscando e movimento contínuo da água que concorra com os alvos.

#### Nuvens — `clouds`

**Identidade:** Ilhas das Nuvens. Ambiente amplo, leve e com sensação de altura e descoberta.

**Elementos sugeridos:** ilhas suspensas, plataformas distantes, nuvens volumétricas e horizonte com profundidade.

**Evitar:** excesso de nuvens pequenas, detalhes de alto contraste atrás da pista ou sensação de queda/perigo exagerada.

#### Floresta — `forest`

**Identidade:** Bosque dos Ventos. Ambiente orgânico, com árvores estilizadas, folhas e profundidade de mata.

**Elementos sugeridos:** troncos e copas nas laterais, clareira central, folhas ocasionais e luz atravessando a vegetação.

**Evitar:** galhos que se confundam com obstáculos, folhas em movimento rápido ou excesso de pequenos elementos contrastantes.

#### Nebulosa — `nebula`

**Identidade:** Nebulosa Calma. Ambiente cósmico, contemplativo e estilizado.

**Elementos sugeridos:** nuvens de nebulosa, estruturas distantes, estrelas espaçadas e gradientes suaves.

**Evitar:** flashes, cintilação acelerada, ruído pontilhado, fundos excessivamente escuros que prejudiquem contraste ou efeitos de profundidade que simulem velocidade adicional.

## 5. Naves, pilotos e composição de sprites

O projeto possui uma composição de nave em partes separadas. A lista de arquivos atualmente documentada é:

- `nave-casco.png`
- `nave-cupula.png`
- `nave-fogo.png`

Pilotos documentados:

- `piloto-raposa.png`
- `piloto-golfinho.png`
- `piloto-coruja.png`

Diretrizes:

- manter transparência real ao redor do sprite;
- preservar pivô, escala e alinhamento entre as partes da nave;
- não incorporar fundo aos sprites;
- manter proporções consistentes entre pilotos;
- garantir que a silhueta permaneça reconhecível em tamanho reduzido;
- não depender apenas de cor para distinguir personagens;
- verificar se a composição continua correta em proporções de tela diferentes.

O catálogo deve ser conferido com o conteúdo real de `src/engine/sprites.js` e com a implementação de renderização. Os nomes acima refletem o inventário documentado até esta atualização, não substituem a inspeção dos arquivos.

## 6. Guardiões: sprite de jogo e retrato de celebração

Os guardiões têm dois usos distintos:

1. **Sprite de gameplay:** pequeno, econômico e otimizado para aparecer durante a fase.
2. **Retrato de celebração:** ilustração maior, com detalhe suficiente para uma tela de marco narrativo.

Não ampliar artificialmente um sprite pequeno para produzir o retrato. Criar uma ilustração própria de retrato, preservando identidade, paleta e silhueta do sprite de jogo.

### Direção visual proposta

| Guardião | Identidade | Elementos visuais |
|---|---|---|
| Vagalume | Luz e acolhimento | Núcleo dourado, asas translúcidas, tons âmbar e teal. |
| Manta | Elegância e fluidez | Asas largas e curvas, simetria, branco-prateado e azul-índigo com linhas ciano/magenta. |
| Floresta | Natureza e estabilidade | Silhueta orgânica, folhas, raízes e núcleo verde. |
| Prisma | Descoberta e síntese | Facetas translúcidas, formas geométricas, violeta/ciano/magenta. |

### Especificação sugerida para retratos

- PNG com transparência.
- Prancheta de referência: 512×512 px.
- Personagem totalmente dentro da área segura, sem corte de asas, pontas ou elementos importantes.
- Silhueta legível em escala menor.
- Sem texto, moldura, botão ou fundo de interface.
- Iluminação suave; evitar flashes e brilhos estourados.

Antes de associar um novo retrato a um estágio, conferir o mapeamento real em `getBossSpriteConfig` e a lógica de campanha. Não alterar chaves persistidas, como `bossCaptures`, somente por uma decisão de nomenclatura visual.

## 7. Ilustrações de interface

Ilustrações para telas de missão concluída, fim de mundo, encerramento antecipado, resumo ou seleção de bioma devem ser assets separados. A interface deve ser montada em HTML/CSS.

**Não entregar uma imagem única contendo a tela inteira.** Textos devem permanecer como texto real; botões devem ser controles operáveis por teclado e toque; elementos informativos devem continuar legíveis em zoom e telas pequenas.

Uma ilustração de celebração pode ocupar parte da composição, mas não deve transmitir que encerrar a sessão antes do fim é fracasso. Para o encerramento antecipado, utilizar imagem neutra ou acolhedora, sem troféu de vitória nem sinal de derrota.

## 8. Formatos e otimização

| Uso | Formato recomendado | Observações |
|---|---|---|
| Fundos fotográficos/ilustrados sem transparência | WebP | Ajustar qualidade e dimensões ao uso real. |
| Sprites com transparência | PNG ou WebP com alpha, conforme suporte validado | Conferir bordas e transparência em fundos claros e escuros. |
| Ícones simples | SVG ou PNG | SVG deve ser controlado e seguro; PNG para pipeline já existente. |
| Animações | Spritesheet ou sequência otimizada | Não criar animação obrigatória para compreender a tarefa. |

Não estabelecer um limite de bytes universal sem medir o conjunto real. Como regra operacional, registrar o tamanho final de cada asset e verificar o impacto no primeiro carregamento, no armazenamento de cache e em dispositivos modestos. Evitar duplicação de imagens em resoluções quase iguais sem benefício demonstrado.

## 9. Acessibilidade e estímulos

Todo asset deve ser revisado considerando:

- contraste suficiente entre alvos, pista e cenário;
- formas e ícones além da cor para identificar elementos;
- ausência de texto essencial embutido em imagem;
- inexistência de flashes intensos ou alternância rápida de luminância;
- movimento ambiental reduzido ou desativável quando aplicável;
- possibilidade de distinguir personagens e objetos em escala pequena;
- modo de baixa estimulação sem perda de informação essencial.

A arte não pode introduzir novos obstáculos visuais que pareçam alvos válidos, nem criar semelhança acidental entre elementos do cenário e os estímulos da tarefa.

## 10. Carregamento, cache e funcionamento offline

Ao adicionar, renomear ou remover assets:

1. conferir o mecanismo de preload em `src/engine/sprites.js`;
2. conferir caminhos usados pelo renderizador e pela interface;
3. revisar `sw.js` e a lista de arquivos em precache;
4. atualizar a versão do cache quando necessário, sem apagar dados locais do usuário;
5. testar primeira carga, recarga offline e atualização de versão;
6. lidar com falha de carregamento sem travar o jogo ou deixar a interface inutilizável.

Se um fundo falhar, o jogo deve manter um fallback visual procedural ou uma cor de fundo segura. Um asset decorativo não pode bloquear o início da sessão.

## 11. Direitos autorais e procedência

Antes de integrar um asset final, registrar:

- nome do arquivo;
- autor ou criador;
- origem (criado para o projeto, encomendado, biblioteca, URL etc.);
- licença ou autorização específica;
- restrições de uso e redistribuição;
- data de obtenção;
- modificações realizadas;
- status de aprovação para uso no repositório público.

Não considerar uma imagem livre para uso apenas porque pode ser visualizada, baixada ou foi retornada em uma busca. Não remover marca d'água. Não incluir imagens cuja licença seja desconhecida. Quando não for possível confirmar autorização, manter somente a descrição textual da referência ou substituí-la por arte original.

## 12. Catálogo de assets

Manter a tabela abaixo atualizada. Um arquivo só deve receber status `PRODUÇÃO` quando sua origem/licença, integração e validação estiverem concluídas.

| Arquivo | Categoria | Dimensões | Origem/autor | Licença/autorização | Status | Observações |
|---|---|---:|---|---|---|---|
| `src/assets/biomes/biome-river-bg.webp` | Fundo do bioma rio | 1920×1080 | Arte original do projeto | Todos os direitos reservados (`LICENSE`) | `PRODUÇÃO` | 40.3 KB; sem pista ou UI; cache `v15`. |
| `src/assets/biomes/biome-clouds-bg.webp` | Fundo do bioma nuvens | 1920×1080 | Arte original do projeto | Todos os direitos reservados (`LICENSE`) | `PRODUÇÃO` | 44.2 KB; centro calmo; cache `v15`. |
| `src/assets/biomes/biome-forest-bg.webp` | Fundo do bioma floresta | 1920×1080 | Arte original do projeto | Todos os direitos reservados (`LICENSE`) | `PRODUÇÃO` | 80.9 KB; vegetação nas laterais; cache `v15`. |
| `src/assets/biomes/biome-nebula-bg.webp` | Fundo do bioma nebulosa | 1920×1080 | Arte original do projeto | Todos os direitos reservados (`LICENSE`) | `PRODUÇÃO` | 30.0 KB; sem cintilação intensa; cache `v15`. |
| `src/assets/nave-casco.png` | Nave | 256×256 RGBA | Arte original do projeto | Todos os direitos reservados (`LICENSE`) | `PRODUÇÃO` | Camada base da nave; cache `v15`. |
| `src/assets/nave-cupula.png` | Nave | 256×256 RGBA | Arte original do projeto | Todos os direitos reservados (`LICENSE`) | `PRODUÇÃO` | Camada de vidro/cúpula; cache `v15`. |
| `src/assets/nave-fogo.png` | Nave | 256×256 RGBA | Arte original do projeto | Todos os direitos reservados (`LICENSE`) | `PRODUÇÃO` | Camada de propulsor; cache `v15`. |
| `src/assets/piloto-raposa.png` | Piloto | 256×256 RGBA | Arte original do projeto | Todos os direitos reservados (`LICENSE`) | `PRODUÇÃO` | Sprite de piloto; cache `v15`. |
| `src/assets/piloto-golfinho.png` | Piloto | 256×256 RGBA | Arte original do projeto | Todos os direitos reservados (`LICENSE`) | `PRODUÇÃO` | Sprite de piloto; cache `v15`. |
| `src/assets/piloto-coruja.png` | Piloto | 256×256 RGBA | Arte original do projeto | Todos os direitos reservados (`LICENSE`) | `PRODUÇÃO` | Sprite de piloto; cache `v15`. |
| `src/assets/boss-vagalume.png` | Guardião/gameplay | 256×256 RGBA | Arte original do projeto | Todos os direitos reservados (`LICENSE`) | `PRODUÇÃO` | Mundo 1 (nome legado preservado); cache `v15`. |
| `src/assets/boss-manta.png` | Guardião/gameplay | 256×256 RGBA | Arte original do projeto | Todos os direitos reservados (`LICENSE`) | `PRODUÇÃO` | Mundo 2 (nome legado preservado); cache `v15`. |
| `src/assets/boss-forest.png` | Guardião/gameplay | 512×512 RGBA | Arte original do projeto | Todos os direitos reservados (`LICENSE`) | `PRODUÇÃO` | Mundo 3 (Bosque dos Ventos); 245.2 KB; cache `v15`. |
| `src/assets/boss-prisma.png` | Guardião/gameplay | 256×256 RGBA | Arte original do projeto | Todos os direitos reservados (`LICENSE`) | `PRODUÇÃO` | Mundo 4 (nome legado preservado); cache `v15`. |
| `src/assets/guardians/guardian-vagalume-portrait.png` | Retrato de celebração | 512×512 RGBA | Arte original do projeto | Todos os direitos reservados (`LICENSE`) | `PRODUÇÃO` | 188.8 KB; Mundo 1; cache `v15`. |
| `src/assets/guardians/guardian-manta-portrait.png` | Retrato de celebração | 512×512 RGBA | Arte original do projeto | Todos os direitos reservados (`LICENSE`) | `PRODUÇÃO` | 99.6 KB; Mundo 2; cache `v15`. |
| `src/assets/guardians/guardian-forest-portrait.png` | Retrato de celebração | 512×512 RGBA | Arte original do projeto | Todos os direitos reservados (`LICENSE`) | `PRODUÇÃO` | 365.5 KB; Mundo 3; cache `v15`. |
| `src/assets/guardians/guardian-prism-portrait.png` | Retrato de celebração | 512×512 RGBA | Arte original do projeto | Todos os direitos reservados (`LICENSE`) | `PRODUÇÃO` | 233.4 KB; Mundo 4; cache `v23`. |
| `src/assets/icons/icon.svg` | Ícone PWA vetorial | Vetorial (`any`) | Arte original do projeto | Todos os direitos reservados (`LICENSE`) | `PRODUÇÃO` | Ícone escalável do manifesto; cache `v23`. |
| `src/assets/icons/icon-192.png` | Ícone PWA (`any`) | 192×192 PNG | Arte original do projeto | Todos os direitos reservados (`LICENSE`) | `PRODUÇÃO` | Uso padrão (`purpose: "any"`); cache `v23`. |
| `src/assets/icons/icon-512.png` | Ícone PWA (`any`) | 512×512 PNG | Arte original do projeto | Todos os direitos reservados (`LICENSE`) | `PRODUÇÃO` | Uso padrão e `apple-touch-icon` (`purpose: "any"`); cache `v23`. |
| `src/assets/icons/icon-192-maskable.png` | Ícone PWA (`maskable`) | 192×192 PNG | Arte original do projeto | Todos os direitos reservados (`LICENSE`) | `PRODUÇÃO` | Fundo sólido `#0F172A` com arte na *safe zone* de 80%; cache `v23`. |
| `src/assets/icons/icon-512-maskable.png` | Ícone PWA (`maskable`) | 512×512 PNG | Arte original do projeto | Todos os direitos reservados (`LICENSE`) | `PRODUÇÃO` | Fundo sólido `#0F172A` com arte na *safe zone* de 80%; cache `v23`. |

### Status permitidos para o catálogo

- `PLANEJADO`: ainda não criado.
- `REFERÊNCIA`: inspiração, não integrar como asset final.
- `EM CRIAÇÃO`: produção em andamento.
- `AGUARDANDO LICENÇA`: origem ou direito de uso não confirmado.
- `VALIDAÇÃO TÉCNICA`: arquivo criado, aguardando integração/testes.
- `PRODUÇÃO`: direitos e validações concluídos.
- `LEGADO`: mantido por compatibilidade, sem uso novo.
- `REMOVIDO`: retirado do produto; manter histórico quando necessário.

## 13. Checklist para adicionar um asset

- [ ] O arquivo tem nome descritivo e está na pasta adequada.
- [ ] A origem, autoria e licença estão registradas.
- [ ] O arquivo é original ou há autorização de uso e redistribuição.
- [ ] Dimensões, formato, transparência e peso foram verificados.
- [ ] A imagem não contém texto ou controles que deveriam ser interface.
- [ ] O asset não prejudica contraste ou leitura dos alvos.
- [ ] O modo de baixa estimulação foi considerado.
- [ ] O carregamento tem tratamento de falha/fallback.
- [ ] O precache offline foi atualizado, quando necessário.
- [ ] O render foi verificado em telas pequenas e grandes.
- [ ] `npm test` foi executado.
- [ ] `STATE.md` e este catálogo foram atualizados.

## 14. Modelo de registro de asset

```markdown
### nome-do-arquivo.ext

- **Categoria:**
- **Uso no jogo:**
- **Dimensões:**
- **Formato e transparência:**
- **Tamanho final:**
- **Autor/criador:**
- **Origem/URL:**
- **Licença/autorização:**
- **Modificações:**
- **Caminho no repositório:**
- **Referências no código:**
- **Incluído no precache:** sim/não/não aplicável
- **Fallback:**
- **Validação visual:**
- **Validação de acessibilidade:**
- **Status:**
- **Data:**
```

---

## 15. Inventário de Produção — Fundos de Biomas (Etapa 6 · 30/11/2026)

Todos os 4 fundos abaixo são arte original criada para o projeto (**Todos os direitos reservados**, conforme `LICENSE`), sem pista, nave, Guardião, estímulos, UI ou texto, com ~55% centrais limpos e detalhes concentrados nas margens, otimizados em WebP (1920×1080, `quality=80`) para Android de entrada.

| Arquivo | Bioma (`id`) | Dimensões | Formato | Peso | Referência no código | Precache (`sw.js`) | Fallback | Status |
|---|---|---|---|---|---|---|---|---|
| `src/assets/biomes/biome-river-bg.webp` | Vale dos Vagalumes (`river`) | 1920×1080 (16:9) | WebP (opaco) | 40.3 KB | `BIOME_BG_PATHS.river` (`sprites.js`), `FocusGameEngine.render()` (`game.js`) | Sim (`v13`) | Céu + margens procedurais | **Produção** |
| `src/assets/biomes/biome-clouds-bg.webp` | Ilhas das Nuvens (`clouds`) | 1920×1080 (16:9) | WebP (opaco) | 44.2 KB | `BIOME_BG_PATHS.clouds` (`sprites.js`), `FocusGameEngine.render()` (`game.js`) | Sim (`v13`) | Céu + margens procedurais | **Produção** |
| `src/assets/biomes/biome-forest-bg.webp` | Bosque dos Ventos (`forest`) | 1920×1080 (16:9) | WebP (opaco) | 80.9 KB | `BIOME_BG_PATHS.forest` (`sprites.js`), `FocusGameEngine.render()` (`game.js`) | Sim (`v13`) | Céu + margens procedurais | **Produção** |
| `src/assets/biomes/biome-nebula-bg.webp` | Nebulosa Calma (`nebula`) | 1920×1080 (16:9) | WebP (opaco) | 30.0 KB | `BIOME_BG_PATHS.nebula` (`sprites.js`), `FocusGameEngine.render()` (`game.js`) | Sim (`v13`) | Céu + margens procedurais | **Produção** |

- **Modo de baixo estímulo (`lowStim`) e `prefers-reduced-motion`:** a paisagem WebP estática é preservada com suavização visual (`greyscaleBlend`), enquanto `speedLines`, partículas decorativas, fluxo animado da pista e brilho pulsante do feixe são desativados.
- **Validação automatizada:** `tests/stage6_biomes.test.mjs` (integridade RIFF/WEBP, peso < 250 KB, fallback procedural sem DOM, ordem de camadas sem encobrimento opaco e precache `sw.js` `v13`).

---

## 16. Inventário de Produção — Guardiões e Retratos de Celebração (Etapa 7 · 30/11/2026)

Todos os 5 novos arquivos abaixo são arte original criada para o projeto (**Todos os direitos reservados**, conforme `LICENSE`), sem texto/UI/moldura, em PNG 512×512 RGBA transparente, preservando os sprites legados (`boss-vagalume.png`, `boss-manta.png`, `boss-prisma.png`) e a chave interna `bossCaptures` por retrocompatibilidade.

| Arquivo | Mundo / Uso | Dimensões | Formato | Peso | Referência no código | Precache (`sw.js`) | Status |
|---|---|---|---|---|---|---|---|
| `src/assets/boss-forest.png` | Mundo 3 · Bosque dos Ventos (sprite gameplay) | 512×512 | PNG RGBA | 245.2 KB | `SPRITE_PATHS['boss-forest']`, `campaign.js`, `game.js` | Sim (`v14`) | **Produção** |
| `src/assets/guardians/guardian-vagalume-portrait.png` | Mundo 1 · Vale dos Vagalumes (retrato celebração) | 512×512 | PNG RGBA | 188.8 KB | `GUARDIAN_PORTRAIT_PATHS['boss-vagalume']`, `celebration.js` | Sim (`v14`) | **Produção** |
| `src/assets/guardians/guardian-manta-portrait.png` | Mundo 2 · Ilhas das Nuvens (retrato celebração) | 512×512 | PNG RGBA | 99.6 KB | `GUARDIAN_PORTRAIT_PATHS['boss-manta']`, `celebration.js` | Sim (`v14`) | **Produção** |
| `src/assets/guardians/guardian-forest-portrait.png` | Mundo 3 · Bosque dos Ventos (retrato celebração) | 512×512 | PNG RGBA | 365.5 KB | `GUARDIAN_PORTRAIT_PATHS['boss-forest']`, `celebration.js` | Sim (`v14`) | **Produção** |
| `src/assets/guardians/guardian-prism-portrait.png` | Mundo 4 · Nebulosa Calma (retrato celebração) | 512×512 | PNG RGBA | 233.4 KB | `GUARDIAN_PORTRAIT_PATHS['boss-prisma']`, `celebration.js` | Sim (`v14`) | **Produção** |

- **Linguagem e estímulos (COGA):** substituída atmosfera agressiva de combate/turbo por linguagem de encontro, conexão e sintonia (`triggerBossCaptureFx()` com no máximo 16 partículas suaves no modo normal, 0 partículas e 0 flash no modo `lowStim`/`reducedMotion`).
- **Validação automatizada:** `tests/stage7_guardians.test.mjs`, `tests/sprites.test.mjs` e `tests/stage2_celebration.test.mjs`.




---

## 17. Atualização do Catálogo de Produção (PWA e Cache `v23` · 01/12/2026)
- **Ícones PWA em produção (`src/assets/icons/`):** `icon.svg`, `icon-192.png` (`any`), `icon-512.png` (`any`), `icon-192-maskable.png` (`maskable`, *safe zone* 80%) e `icon-512-maskable.png` (`maskable`, *safe zone* 80%).
- **Guardiões e retratos reais:** `src/assets/boss-vagalume.png`, `boss-manta.png`, `boss-forest.png`, `boss-prisma.png` e `src/assets/guardians/guardian-vagalume-portrait.png`, `guardian-manta-portrait.png`, `guardian-forest-portrait.png`, `guardian-prism-portrait.png`.
- **Service Worker:** `sw.js` em `trilha-do-foco-v23` com precache de 100% dos assets e módulos de `src/`.
