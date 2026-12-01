/**
 * Acervo 100% curado, offline e determinístico de curiosidades por tema de interesse
 * (Estratégia #2 UFSM 2025: contextualização e motivação sem IA aberta e sem perfilamento comercial).
 * Textos curtos (1–2 frases, W3C COGA) adaptados por faixa etária.
 */

export const INTEREST_TOPICS = [
  { id: 'space', label: 'Espaço', icon: '🌌' },
  { id: 'animals', label: 'Animais', icon: '🐾' },
  { id: 'dinos', label: 'Dinossauros', icon: '🦕' },
  { id: 'music', label: 'Música', icon: '🎵' },
  { id: 'tech', label: 'Tecnologia', icon: '🤖' },
  { id: 'nature', label: 'Natureza', icon: '🌿' },
];

export const CURIOSITIES = [
  // ESPAÇO
  {
    id: 'space_1',
    topic: 'space',
    kids: 'Um dia em Vênus demora mais tempo do que um ano inteiro lá! Ele gira bem devagarinho.',
    teens: 'Vênus gira tão devagar sobre si mesmo que um dia venusiano (243 dias terrestres) é maior que o ano dele (225 dias).',
    teens_plus: 'Vênus gira no sentido contrário e tão lentamente (243 dias terrestres) que um dia por lá dura mais do que o próprio ano orbital (225 dias).',
    adults: 'Em Vênus, a rotação retrógrada é tão lenta (243 dias terrestres) que um dia sideral supera seu próprio ano orbital (225 dias).',
  },
  {
    id: 'space_2',
    topic: 'space',
    kids: 'As pegadas dos astronautas na Lua podem ficar lá por milhões de anos porque não existe vento para apagá-las.',
    teens: 'Sem atmosfera nem vento na Lua, as pegadas deixadas pelas missões Apollo podem permanecer intactas por milhões de anos.',
    teens_plus: 'Como a Lua não tem atmosfera nem erosão por vento ou chuva, as pegadas das missões Apollo podem resistir por milhões de anos até serem apagadas por micrometeoritos.',
    adults: 'Pela ausência de atmosfera e erosão eólica na Lua, as marcas das missões Apollo só sofrem desgaste lento por micrometeoritos.',
  },
  {
    id: 'space_3',
    topic: 'space',
    kids: 'Saturno é tão leve para o tamanho dele que, se existisse uma banheira gigante, ele flutuaria na água!',
    teens: 'A densidade média de Saturno é menor que a da água (0,69 g/cm³), pois ele é formado quase todo por gases leves.',
    teens_plus: 'Composto em grande parte por hidrogênio e hélio, Saturno tem densidade média de 0,69 g/cm³ — menor que a da água líquida.',
    adults: 'Com densidade média de 0,687 g/cm³, Saturno é o único planeta do Sistema Solar menos denso que a água líquida.',
  },
  // ANIMAIS
  {
    id: 'animals_1',
    topic: 'animals',
    kids: 'Os polvos têm três corações e sangue azul! Dois corações mandam sangue para respirar e um para o resto do corpo.',
    teens: 'Polvos possuem três corações e sangue azulado por causa da hemocianina, uma proteína rica em cobre que transporta oxigênio.',
    teens_plus: 'Polvos têm três corações e sangue azul porque usam hemocianina (à base de cobre) em vez de hemoglobina — um sistema mais eficiente em águas frias.',
    adults: 'Polvos usam hemocianina (à base de cobre) em vez de hemoglobina, o que torna seu sangue azul e mais eficiente em águas frias e pobres em oxigênio.',
  },
  {
    id: 'animals_2',
    topic: 'animals',
    kids: 'As lontras-marinhas dão as mãos enquanto dormem na água para não se separarem com as ondas.',
    teens: 'Lontras-marinhas costumam entrelaçar as patas ou se enrolar em algas enquanto dormem para não derivar com a correnteza.',
    teens_plus: 'Enquanto dormem boiando, lontras-marinhas formam grupos de patas dadas ou se ancoram em algas para não serem levadas pela correnteza.',
    adults: 'O comportamento de "rafting" em lontras-marinhas — segurar as patas em grupo durante o sono — reduz a deriva por correntes e conserva calor.',
  },
  {
    id: 'animals_3',
    topic: 'animals',
    kids: 'Os golfinhos dão "nomes" uns aos outros usando assobios únicos que só eles reconhecem!',
    teens: 'Cada golfinho-nariz-de-garrafa desenvolve um assobio-assinatura único nos primeiros meses de vida, usado como nome pelo grupo.',
    teens_plus: 'Golfinhos-nariz-de-garrafa criam um assobio-assinatura exclusivo logo no início da vida e o usam para chamar uns aos outros no grupo.',
    adults: 'Golfinhos-nariz-de-garrafa utilizam assobios-assinatura aprendidos vocalmente, funcionando como identificadores individuais em redes sociais complexas.',
  },
  // DINOSSAUROS
  {
    id: 'dinos_1',
    topic: 'dinos',
    kids: 'Muitos dinossauros tinham penas coloridas parecidas com as das aves de hoje — bem antes de aprenderem a voar!',
    teens: 'Fósseis mostram que diversos dinossauros terópodes tinham penas usadas primeiro para aquecimento e camuflagem, antes do voo.',
    teens_plus: 'O registro fóssil mostra que as penas surgiram em dinossauros terópodes para isolamento térmico e comunicação visual muito antes de servirem para o voo.',
    adults: 'Evidências fósseis indicam que penas evoluíram inicialmente para termorregulação e sinalização em dinossauros terópodes, precedendo o voo aerodinâmico.',
  },
  {
    id: 'dinos_2',
    topic: 'dinos',
    kids: 'O Tiranossauro Rex tinha um olfato super poderoso e conseguia sentir cheiros de muito longe.',
    teens: 'Estudos do crânio do T. rex mostram bulbos olfatórios enormes, dando a ele um dos melhores olfatos entre os predadores terrestres.',
    teens_plus: 'Análises de crânios fossilizados revelam que o T. rex tinha bulbos olfatórios gigantes, sugerindo uma capacidade de farejar presas a longas distâncias.',
    adults: 'Tomografias endocranianas do Tyrannosaurus rex revelam bulbos olfatórios proporcionalmente gigantes, sugerindo navegação olfativa altamente apurada.',
  },
  // MÚSICA
  {
    id: 'music_1',
    topic: 'music',
    kids: 'Ouvir uma música de que você gosta faz o cérebro liberar sinais de bem-estar quase na hora!',
    teens: 'Ritmos musicais constantes ajudam o cérebro a sincronizar a atenção, criando uma espécie de "trilho sonoro" previsível.',
    teens_plus: 'Batidas regulares funcionam como um metrônomo externo para o cérebro, facilitando manter o ritmo de atenção em tarefas repetitivas.',
    adults: 'A previsibilidade rítmica na música ativa circuitos fronto-estriatais ligados à temporização motora e à regulação dopaminérgica do foco.',
  },
  {
    id: 'music_2',
    topic: 'music',
    kids: 'O som viaja cerca de quatro vezes mais rápido debaixo da água do que no ar!',
    teens: 'Como as moléculas da água são mais próximas que as do ar, ondas sonoras viajam a cerca de 1.480 m/s na água contra 343 m/s no ar.',
    teens_plus: 'Por ser um meio muito mais denso que o ar, a água propaga ondas sonoras a ~1.480 m/s — mais de quatro vezes mais rápido que os 343 m/s no ar.',
    adults: 'Na água, a maior densidade e menor compressibilidade permitem que o som se propague a ~1.480 m/s — mais de quatro vezes mais rápido que no ar.',
  },
  // TECNOLOGIA
  {
    id: 'tech_1',
    topic: 'tech',
    kids: 'O primeiro "bug" de computador da história foi uma mariposa de verdade encontrada dentro de uma máquina em 1947!',
    teens: 'Em 1947, a equipe da pioneira Grace Hopper encontrou uma mariposa real travando um relé do computador Harvard Mark II e registrou o primeiro "bug".',
    teens_plus: 'Em 1947, a equipe de Grace Hopper encontrou uma mariposa travando um relé do Harvard Mark II e colou o inseto no caderno de registros — consolidando o termo "bug" na computação.',
    adults: 'Embora o termo "bug" já existisse na engenharia, o registro de 1947 no Harvard Mark II (com uma mariposa colada no diário técnico) popularizou o termo na computação.',
  },
  {
    id: 'tech_2',
    topic: 'tech',
    kids: 'O celular que cabe no seu bolso hoje é milhões de vezes mais rápido do que o computador que levou humanos à Lua.',
    teens: 'O computador de bordo da Apollo 11 tinha apenas 72 KB de memória fixa — menos espaço do que uma única foto simples de celular hoje.',
    teens_plus: 'O computador de navegação da Apollo 11 tinha só 72 KB de memória fixa — menos do que uma única imagem comprimida enviada em uma mensagem hoje.',
    adults: 'O Apollo Guidance Computer operava a ~0,043 MHz com 72 KB de ROM; um smartphone atual de entrada supera essa capacidade em ordens de magnitude.',
  },
  // NATUREZA
  {
    id: 'nature_1',
    topic: 'nature',
    kids: 'As árvores de uma floresta trocam nutrientes e avisos pelas raízes usando uma rede secreta de fungos no solo!',
    teens: 'Redes micorrízicas subterrâneas conectam raízes de árvores diferentes, permitindo a troca de água, carbono e sinais químicos de defesa.',
    teens_plus: 'Sob o solo das florestas, fungos micorrízicos conectam raízes de árvores diferentes e permitem a troca de nutrientes e alertas químicos contra pragas.',
    adults: 'As redes micorrízicas (fungos simbióticos) formam canais subterrâneos de troca de nutrientes e sinalização química entre plantas de uma mesma floresta.',
  },
  {
    id: 'nature_2',
    topic: 'nature',
    kids: 'Os vagalumes produzem luz fria quase sem gastar calor — muito mais eficiente que uma lâmpada comum!',
    teens: 'A bioluminescência dos vagalumes converte quase 100% da energia química em luz fria, sem desperdiçar energia aquecendo o corpo.',
    teens_plus: 'A reação química que ilumina os vagalumes converte quase toda a energia em luz fria (acima de 90% de eficiência), sem aquecer o inseto.',
    adults: 'A reação da luciferina com luciferase em vagalumes possui eficiência luminosa próxima de 90%–98%, emitindo praticamente zero radiação térmica.',
  },
];

/**
 * Seleciona uma curiosidade curada alinhada aos interesses do jogador, evitando repetições recentes.
 */
export function pickCuriosity({
  interests = [],
  profileId = 'kids',
  seenIds = [],
  rng = Math.random,
} = {}) {
  const activeTopics = Array.isArray(interests) && interests.length > 0 ? interests : ['space', 'animals', 'nature'];
  const pool = CURIOSITIES.filter((c) => activeTopics.includes(c.topic));
  const candidates = pool.length > 0 ? pool : CURIOSITIES;

  const unseen = candidates.filter((c) => !seenIds.includes(c.id));
  const poolExhausted = unseen.length === 0;
  let finalPool = unseen;
  if (poolExhausted) {
    const lastSeenId = Array.isArray(seenIds) && seenIds.length > 0 ? seenIds[seenIds.length - 1] : null;
    const withoutLast = candidates.filter((c) => c.id !== lastSeenId);
    finalPool = withoutLast.length > 0 ? withoutLast : candidates;
  }
  const rawRoll = typeof rng === 'function' ? Number(rng()) : Math.random();
  const safeRoll = Number.isFinite(rawRoll) ? Math.max(0, Math.min(0.999999, rawRoll)) : 0;
  const chosen = finalPool[Math.floor(safeRoll * finalPool.length)];
  const topicMeta = INTEREST_TOPICS.find((t) => t.id === chosen.topic) || INTEREST_TOPICS[0];

  const text =
    profileId === 'teens_plus'
      ? chosen.teens_plus || chosen.teens || chosen.adults || chosen.kids
      : chosen[profileId] || chosen.kids;

  return {
    id: chosen.id,
    topicId: chosen.topic,
    topicLabel: topicMeta.label,
    topicIcon: topicMeta.icon,
    text,
    poolExhausted,
  };
}
