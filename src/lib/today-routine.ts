// src/lib/today-routine.ts
// Define o dia como blocos por horário. Módulo puro — Today.tsx só apresenta.
// Itens com estado próprio (skincare/treino) usam control:"link" + linkKey e
// NÃO são marcados aqui; refletem o estado do módulo correspondente.
import type { ModoCaminhada } from "./objetivo";

export type RoutineBlock = "manha" | "trabalho" | "tarde" | "noite" | "semana";
export type RoutineControl = "check" | "water" | "walk" | "breaks" | "link" | "recipe" | "skincare" | "dela";
/** Item "dela" (spec 2026-11-19): tempo que é só dela — sem caixinha, nunca
 *  conta em adesão, revisão nem lembrete. Os consumidores não chamam esta
 *  função: a adesão, a revisão, a sequência e os lembretes contam por id (listas
 *  fechadas, como `ITENS_CAMINHADA`), e a tela decide pelo `control` ("dela"
 *  não tem caixinha em RoutineRow). Fica como o nome da regra, pra teste. */
export function ehDela(i: RoutineItem): boolean {
  return i.control === "dela";
}
export type RoutineLinkKey = "skincareMorning" | "skincareNight" | "workout" | "pelvic" | "flexManha" | "flexNoite" | "rebolado" | "postura";
export type RoutineMealType = "cafe" | "almoco" | "lanche" | "jantar";

export interface RoutineItem {
  id: string;
  block: RoutineBlock;
  label: string;
  subtitle?: string;
  note?: string;
  to?: string;
  control?: RoutineControl;
  optional?: boolean;
  linkKey?: RoutineLinkKey;
  mealType?: RoutineMealType; // itens control:"recipe" abrem a receita dessa refeição
  skincareTime?: "morning" | "evening"; // itens control:"skincare" abrem o roteiro do período
  /** Horário padrão "HH:MM". A usuária ajusta em /hoje/horarios; o ajuste fica
   *  no setting `routineTimes` e vence este valor (ver `routine-times.ts`).
   *  Itens sem horário (água) são de dia inteiro, de propósito. */
  defaultTime?: string;
  /** Qual pausa do dia este item é (0-indexado). Só nos itens de micro-pausa:
   *  o modal serve os movimentos da pausa nº n, num rodízio do catálogo, e sem
   *  o índice as seis pausas do dia abririam os mesmos três movimentos. */
  breakIndex?: number;
}

export interface RoutineBlockGroup {
  id: RoutineBlock;
  label: string;
  timeHint?: string;
  items: RoutineItem[];
}

export interface DayRoutine {
  dayOfWeek: number;
  blocks: RoutineBlockGroup[];
}

/** Os dois itens que mudam com o modo das caminhadas. Exportado porque a
 *  adesão (src/lib/adesao.ts) conta os dias de cardio por estes ids — e um
 *  teste prende os dois aqui, pra renomear um não zerar a conta em silêncio. */
export const ITENS_CAMINHADA = ["caminhada-trabalho", "caminhada-fds"] as const;

/** O item de caminhada no modo atual: igual, trocado pela esteira, ou fora do
 *  dia. Esteira mantém `control: "walk"` e o mesmo `to` — é a mesma zona 2,
 *  só que parada no lugar. */
function noModo(item: RoutineItem, modo: ModoCaminhada): RoutineItem | null {
  if (modo === "pausada") return null;
  // De carro não há caminhada até a academia; a do fim de semana segue igual.
  if (modo === "carro" && item.id === "caminhada-trabalho") return null;
  if (modo === "esteira") {
    // Dia útil: a esteira é logo depois da força (decisão dela, 2026-10-02;
    // na Smart Fit: treino 17:00 → 1 h de esteira às 18:00 → jantar 20:30).
    // Quem monta o bloco da
    // noite é `buildBlocks`; aqui só o texto e o horário do item.
    if (item.id === "caminhada-trabalho") {
      return {
        ...item,
        block: "noite",
        label: "Esteira inclinada · 1 h",
        subtitle: "Logo depois da força: ~6% a 5 km/h, 1 h, ofegante mas falando em frases curtas",
        defaultTime: "18:00",
      };
    }
    return {
      ...item,
      label: "Esteira inclinada · 45–60 min (fim de semana)",
      subtitle: "6–10% a 4,5–5,5 km/h, ou bike nível 5–6 · ofegante, mas falando em frases curtas",
    };
  }
  return item;
}

/** A meta de minutos de caminhada do dia. Ela soma duas caminhadas de 60 min
 *  (ver `walkGoalMin` em settings-helpers.ts); com a caminhada pausada sobra
 *  só o passeio com os cães, e a meta cheia ficaria vermelha todo dia por uma
 *  coisa que ela decidiu não fazer. */
export function metaCaminhadaMin(walkGoalMin: number, modo: ModoCaminhada, dayOfWeek?: number): number {
  // De carro, em dia útil só sobra o passeio com os cães: a meta cheia ficaria
  // vermelha toda segunda a sexta por uma caminhada que o modo tirou.
  const semCaminhadaDoTrabalho = modo === "carro" && dayOfWeek !== undefined && dayOfWeek >= 1 && dayOfWeek <= 5;
  return modo === "pausada" || semCaminhadaDoTrabalho ? Math.max(0, walkGoalMin - 60) : walkGoalMin;
}

const BARBA: RoutineItem = {
  id: "barba", block: "manha", label: "Barba", subtitle: "Rente, no sentido do pelo · depois o corretivo alaranjado se precisar", to: "/beleza/depilacao", defaultTime: "06:15",
};

/** Barba é dia sim, dia não. `dayOfYear` decide a alternância — vem de quem
 *  chama `buildDayRoutine`, então a função continua pura (nada de `new Date()` aqui). */
function isBarbaDay(dayOfYear: number): boolean {
  return dayOfYear % 2 === 0;
}

// Alongamento da manhã, com progressão: era sequência FIXA (mesma coisa no
// dia 1 e no dia 200), e alongamento sem progressão para de render depois das
// primeiras semanas — o tecido adapta. `to`, label e subtitle daqui são só o
// fallback de quem lista o item fora do Hoje (a tela de ajuste de horários);
// eram "· 15 min" fixo e a sequência de fase 1 cravada no `to`, os dois
// falsos a partir da quarta semana. Este módulo é puro e não conhece o
// catálogo nem a trilha (`flex-progression.ts`), então quem deriva a verdade
// é Today.tsx, mesma camada que já resolve o item pélvico.
/** Creatina 3 g no café, todo dia. O horário é o do café porque o efeito vem
 *  do acúmulo, não da hora — amarrar a um hábito que já existe é o que faz
 *  lembrar. O aviso de água das primeiras 2 semanas é derivado em Today.tsx
 *  (precisa do histórico de marcações; este módulo é puro). */
const CREATINA: RoutineItem = {
  id: "creatina", block: "manha", label: "Creatina · 3 g",
  subtitle: "No café, todo dia, com água ou na vitamina — funciona pelo acúmulo, não pelo horário",
  defaultTime: "06:35",
};

/** Os 5 km também no sábado e no domingo (decisão dela, 2026-09-23): é o
 *  acelerador que tira ~1 mês da fase 1 sem cortar comida. De manhã, antes
 *  do calor de Aracaju. Credita os 60 min como a do trabalho. */
const CAMINHADA_FDS: RoutineItem = {
  id: "caminhada-fds", block: "manha", label: "Caminhada · 5 km (fim de semana)",
  subtitle: "~1h em ritmo de zona 2 — o mesmo da volta do trabalho",
  control: "walk", to: "/treino/exercicio/cardio-zona2", defaultTime: "07:30",
};

function manhaItems(dayOfYear: number, fimDeSemana: boolean, modo: ModoCaminhada): RoutineItem[] {
  const items: RoutineItem[] = [
    { id: "alongamento-manha", block: "manha", label: "Alongamento manhã", subtitle: "Desperta quadril e coluna · inclui o vacuum", to: "/treino/movimento", linkKey: "flexManha", defaultTime: "06:00" },
  ];
  if (isBarbaDay(dayOfYear)) items.push(BARBA);
  items.push(
    { id: "skincare-manha", block: "manha", label: "Skincare manhã", subtitle: "Toque pro roteiro guiado", control: "skincare", linkKey: "skincareMorning", skincareTime: "morning", defaultTime: "06:25" },
    { id: "cafe-marmita", block: "manha", label: "Café · montar marmita", subtitle: "Toque pra ver a receita · não esquece a marmita", control: "recipe", mealType: "cafe", defaultTime: "06:35" },
    CREATINA,
    { id: "sol-manha", block: "manha", label: "Sol · 10–15 min", subtitle: "Braços e pernas — a pele produz vitamina D", note: "Rosto com protetor. No fim de semana ou no almoço, sem pressa.", optional: true },
  );
  const fds = fimDeSemana ? noModo(CAMINHADA_FDS, modo) : null;
  if (fds) items.push(fds);
  return items;
}

const ALMOCO: RoutineItem = { id: "almoco", block: "trabalho", label: "Almoço", subtitle: "Toque pra ver a receita", control: "recipe", mealType: "almoco", defaultTime: "12:00" };
const AGUA: RoutineItem = { id: "agua", block: "trabalho", label: "Água", control: "water" };
// Assoalho pélvico como micro-dose diária, no bloco do dia (existe nos 7 dias).
// O que constrói é frequência, não duração. `to`, `label` e `subtitle` são
// resolvidos em Today.tsx pela progressão (ver `pelvic-progression.ts`), que
// tem QUATRO fases: identificar a contração -> achar a soltura -> Kegel
// clássico alternado com contrair↔soltar -> rotação de variações.
//
// O label e o subtitle daqui são só o fallback de quem lista o item fora do
// Hoje (a tela de ajuste de horários). Eram "Assoalho pélvico · 5 min" e
// "Invisível, dá pra fazer sentada" fixos — falsos na maioria dos dias, já
// que a rotina tem sequências de 3 a 7 minutos e nem todas dão pra fazer
// sentada. Este módulo é puro e não conhece o catálogo, então quem deriva a
// verdade é `rotuloPelvicoDoDia`, aplicado por Today.tsx.
//
// A rotação servida aqui também não contém nada sexual explícito ou
// pré-íntimo: start-stop, preparo pra receber e a sequência pré-prazer são
// oferecidos pela página Vitalidade (`ofertasDaVitalidade`).
//
// MORA NA NOITE, e não mais às 10h no expediente. Ela apontou a contradição em
// 2026-08-17: metade da progressão é deitada no chão — o próprio app diz
// "Deitada, precisa de chão" por sequência — e as deitadas são justamente as
// PRIMEIRAS, que é onde ela está. Agendar isso no meio do trabalho é pedir o
// impossível, e item impossível some da vida em uma semana.
//
// Fica logo DEPOIS do alongamento da noite (spec 2026-11-19) de propósito: os dois pedem o mesmo
// chão e o mesmo momento de privacidade, então é uma ida ao chão em vez de
// duas. O custo caro não é a duração, é começar.
const ASSOALHO: RoutineItem = { id: "assoalho-pelvico", block: "noite", label: "Assoalho pélvico", subtitle: "A sequência do dia diz a duração", to: "/treino/movimento", linkKey: "pelvic", defaultTime: "21:05" };
/** Uma linha por pausa, cada uma com a própria caixinha e o próprio horário.
 *
 *  Era um item só ("Micro-pausas de postura") com um contador "0 de 6" ao
 *  lado. Ela pediu a troca em 2026-08-19, e o motivo é prático: com uma
 *  caixinha só, marcar significava "fiz as pausas" em bloco, o que não diz
 *  quais já foram nem lembra da próxima. Seis linhas com hora funcionam como o
 *  resto da rotina — é olhar e ver o que falta.
 *
 *  Os horários vêm de fora porque dependem da configuração dela (início, fim e
 *  intervalo do expediente) e este módulo é puro. Sem horários, nenhuma linha:
 *  caixinha sem hora seria pior que o item antigo. */
function microPausas(horarios: readonly string[]): RoutineItem[] {
  return horarios.map((hora, i) => ({
    id: `micro-pausa-${hora.replace(":", "")}`,
    block: "trabalho" as const,
    label: "Micro-pausa",
    subtitle: "Toque pra ver o que fazer",
    control: "breaks" as const,
    defaultTime: hora,
    breakIndex: i,
  }));
}

type TipoDeDia = "semana" | "sabado" | "domingo";

/** O lanche existe nos sete dias, mas horário e motivo mudam: em dia de semana
 *  é às 15:30, a janela pré-treino comida ainda no trabalho, meia hora antes
 *  de ela sair a pé pra Smart Fit às 16h; no fim de semana é às 16h — no sábado é antes da
 *  dança, no domingo não há nem trabalho nem treino. Mesmo `id` sempre — o
 *  check do dia e o horário ajustado seguem o item, não a copy. */
function lanche(dia: TipoDeDia, modo: ModoCaminhada = "caminhada"): RoutineItem {
  const base = {
    id: "lanche-saida",
    block: "tarde",
    control: "recipe",
    mealType: "lanche",
    // Na semana o lanche antecede a caminhada até a academia das 16h — comido
    // na mesa, meia hora antes, pra não sair do trabalho em jejum depois de
    // 9 h e prestes a andar 4 km. Fim de semana não tem essa pressa, então mantém as 16h.
    defaultTime: dia === "semana" ? "15:30" : "16:00",
  } as const;
  if (dia === "sabado") {
    return { ...base, label: "Lanche pré-dança", subtitle: "Toque pra ver a receita · come antes de sair, pra não dançar nem passear em jejum" };
  }
  if (dia === "domingo") {
    return { ...base, label: "Lanche da tarde", subtitle: "Toque pra ver a receita · segura a fome até o jantar, mesmo num dia parado" };
  }
  // De carro ela sai do trabalho às 16h e come o lanche parada no carro (tem
  // vergonha de comer no trabalho): às 16:00, antes de dirigir.
  if (modo === "carro") {
    return { ...base, defaultTime: "16:00", label: "Lanche no carro", subtitle: "No carro, parada, antes de dirigir" };
  }
  // Na esteira e na pausa não há caminhada de 5 km antes dos cães: o texto não
  // pode afirmar uma que o modo trocou ou tirou.
  if (modo === "esteira" || modo === "pausada") {
    return { ...base, label: "Lanche pré-treino", subtitle: "Toque pra ver a receita · come ainda no trabalho — é o combustível até o treino das 17h" };
  }
  return { ...base, label: "Lanche pré-treino", subtitle: "Toque pra ver a receita · coma antes de sair às 16h — você treina depois de 9 h de trabalho e 50 min a pé" };
}

/** Passeio com os cães. Acontece nos sete dias da semana — e no fim de semana
 *  é o movimento do dia inteiro, já que não há treino. `control: "walk"` dá o
 *  botão de +10 min, pra ela creditar movimento avulso que não veio de nenhum
 *  item da lista (ex.: uma volta extra, um mandado a pé). Com a meta em 120
 *  min (ver settings-helpers.ts), o passeio de 60 min sozinho NÃO fecha a
 *  conta — e não fechar é o ponto: no fim de semana o medidor mostrar 60/120
 *  é informação verdadeira sobre um dia mais parado, não falha.
 *
 *  Dia de semana e fim de semana usam IDS DIFERENTES (`caes` × `caes-fds`) de
 *  propósito: o passeio de semana é às 18:45, mas no sábado precisa ser às
 *  18:15 (depois da dança das 17:30, pra não colidir com ela). Com um id só
 *  pros sete dias, a tela /hoje/horarios deduplicava e mostrava uma linha
 *  única — ajustar aquele horário reescrevia o override pros sete dias,
 *  inclusive o sábado, e o passeio de 1h voltava a cair em cima da dança (o
 *  bug que o commit b8c6b30 tinha acabado de corrigir). `caes` continua com o
 *  mesmo id de sempre — preserva o histórico de `routineChecks` de quem já
 *  marcou o passeio de semana; o id novo (`caes-fds`) é só do fim de semana.
 *
 *  Domingo passa a usar `caes-fds` também, no mesmo 18:15 do sábado: como os
 *  dois compartilham id (e portanto o mesmo ajuste em /hoje/horarios), dar a
 *  eles o mesmo horário padrão evita que a tela de ajuste mostre 18:15
 *  enquanto o domingo de verdade ainda usasse 18:45 — não há dança no domingo
 *  pra colidir, então a mudança de horário não tem custo. */
function caes(dia: TipoDeDia, modo: ModoCaminhada = "caminhada"): RoutineItem {
  const fimDeSemana = dia === "sabado" || dia === "domingo";
  const base = {
    id: fimDeSemana ? "caes-fds" : "caes",
    block: "tarde",
    label: fimDeSemana ? "Passear com os cães · 1h (fim de semana)" : "Passear com os cães · 1h",
    control: "walk",
    // Dia útil: ela só chega da academia ~18:15, então os cães são às 18:45;
    // na esteira o treino é em casa de passagem e os cães vêm depois da esteira.
    // De carro ela chega da academia ~18:00 (treino 16:30), então 18:15.
    defaultTime: fimDeSemana || modo === "carro" ? "18:15" : modo === "esteira" ? "19:15" : "18:45",
  } as const;
  if (dia === "sabado") {
    return { ...base, subtitle: "NEAT — depois da dança, pra soltar; é ele que fecha o movimento do dia" };
  }
  // Com a caminhada pausada não houve caminhada pra "somar em cima": o texto
  // não pode afirmar um passeio que o modo tirou da rotina.
  if (dia === "domingo") {
    return {
      ...base,
      subtitle:
        modo === "pausada"
          ? "NEAT — eles não sabem que é domingo; com a caminhada pausada, é o único passeio do dia"
          : modo === "esteira"
            ? "NEAT — eles não sabem que é domingo; soma em cima da esteira da manhã"
            : "NEAT — eles não sabem que é domingo; soma em cima dos 5 km da manhã",
    };
  }
  if (modo === "pausada") {
    return { ...base, subtitle: "Movimento leve — com a caminhada até a academia pausada, é o único passeio da rotina." };
  }
  if (modo === "esteira") {
    return { ...base, subtitle: "NEAT — lento, com paradas; é o movimento fácil que soma em cima da esteira" };
  }
  return { ...base, subtitle: "Quando chegar em casa" };
}

/** A caminhada de 5 km do trabalho para casa, todos os dias úteis. São ~370
 *  kcal/dia que o app não contava, e é ela que empurra todo o resto da tarde.
 *  `to` aponta para o exercício de zona 2 porque a prescrição (tempo, ritmo,
 *  teste da conversa) saiu do fim do treino e passou a valer aqui — ver o
 *  comentário no topo de cycles-seed.ts. */
const CAMINHADA_TRABALHO: RoutineItem = {
  id: "caminhada-trabalho",
  block: "tarde",
  label: "Caminhada até a academia",
  subtitle: "~4 km até lá e ~1 km na volta · antes de sair: protetor de novo e boné",
  control: "walk",
  to: "/treino/exercicio/cardio-zona2",
  defaultTime: "16:00",
};

/** O "sem cardio no fim" só vale se houve cardio antes: na pausada não houve. */
function subtituloTreino(modo: ModoCaminhada): string {
  if (modo === "esteira") return "Força primeiro; a esteira vem logo depois";
  if (modo === "carro") return "Aquecimento, força, cardio e alongamento";
  if (modo === "pausada") return "A caminhada está pausada; se quiser compensar, 20–30 min de esteira inclinada depois da força.";
  return "Força até 60 min + cardio leve no fim";
}

function tardeSemana(modo: ModoCaminhada): RoutineItem[] {
  const caminhada = noModo(CAMINHADA_TRABALHO, modo);
  return [
    ...(caminhada && caminhada.block === "tarde" ? [caminhada] : []),
    { id: "treino", block: "tarde", label: "Treino do dia", subtitle: subtituloTreino(modo), to: "/treino", control: "link", linkKey: "workout", defaultTime: modo === "carro" ? "16:30" : "17:00" },
    // Na esteira os cães (19:15) vêm depois da esteira (18:00), que mora no
    // bloco da noite: ficam lá também, pra ordem na tela ser a ordem do dia.
    ...(modo === "esteira" ? [] : [caes("semana", modo)]),
  ];
}

/** Noite de dia útil no modo esteira: treino 17:00 → esteira 18:00 → cães 19:15
 *  (até 20:15) → jantar 20:30 → bloco do app (skincare 21:00, alongamento
 *  21:05, postura/voz/assoalho 21:05) → com ela 21:30 → leitura 22:15 → dormir
 *  22:30. É o horário normal (jantar 20:15, app 20:45, com ela 21:15) empurrado
 *  15 min, pra o jantar não cair antes de os cães acabarem (spec 2026-11-19). */
const HORARIO_NOITE_ESTEIRA: Readonly<Record<string, string>> = {
  jantar: "20:30", "skincare-noite": "21:00", "alongamento-noite": "21:05",
  postura: "21:05", voz: "21:05", "assoalho-pelvico": "21:05", "com-ela": "21:30",
};

/** O horário que o Hoje mostra pra um item da noite quando o modo esteira o
 *  empurra (dia útil); `null` fora disso. Os lembretes leem daqui, pra não
 *  tocarem meia hora antes do que o Hoje diz. */
export function horarioNoiteEsteira(itemId: string, dayOfWeek: number, modo: ModoCaminhada): string | null {
  if (modo !== "esteira" || dayOfWeek < 1 || dayOfWeek > 5) return null;
  return HORARIO_NOITE_ESTEIRA[itemId] ?? null;
}

/** Sexta e sábado à noite são dela (spec 2026-11-19): o app não põe nada além
 *  do jantar e do sono. Também vale pros lembretes. */
export function noiteLivre(dayOfWeek: number): boolean {
  return dayOfWeek === 5 || dayOfWeek === 6;
}

const NOITE_LIVRE: RoutineItem = { id: "noite-livre", block: "noite", label: "Noite livre", subtitle: "Desenho, escrita, RPG ou conversa", control: "dela", defaultTime: "18:00" };

/** Blocos dela da noite de segunda a quinta e domingo. Ficam fora do app. */
const NOITE_DELA: RoutineItem[] = [
  { id: "com-ela", block: "noite", label: "Noite livre", subtitle: "Desenho, escrita, RPG ou conversa", control: "dela", defaultTime: "21:15" },
  { id: "leitura", block: "noite", label: "Leitura", subtitle: "Na cama, até dormir", control: "dela", defaultTime: "22:15" },
];

/** Sexta e sábado ela sai com a noiva (e domingo, de 15 em 15): o jantar
 *  lembra que existe plano pra isso, no lugar de fingir que ela janta a
 *  marmita (auditoria 2026-09-23). */
function noiteDoDia(dayOfWeek: number, modo: ModoCaminhada): RoutineItem[] {
  const fora = dayOfWeek === 5 || dayOfWeek === 6 || dayOfWeek === 0;
  const diaUtil = dayOfWeek >= 1 && dayOfWeek <= 5;
  const livre = noiteLivre(dayOfWeek);
  // Sexta e sábado: só o jantar, a noite dela e o sono.
  const doApp = livre ? NOITE.filter((i) => i.id === "jantar" || i.id === "dormir") : NOITE;
  const dela = livre ? [NOITE_LIVRE] : NOITE_DELA;
  const dormir = doApp.filter((i) => i.id === "dormir");
  const semDormir = doApp.filter((i) => i.id !== "dormir");
  // Ordem da tela = ordem do horário: a noite livre de sexta/sábado (18:00)
  // vem antes do jantar; nos outros dias os blocos dela vêm depois do bloco do app.
  let base: RoutineItem[] = livre ? [...dela, ...semDormir, ...dormir] : [...semDormir, ...dela, ...dormir];
  if (modo === "esteira" && diaUtil) {
    // Sexta: a noite livre (18:00) abre a noite, junto da esteira.
    base = [
      ...base.filter((i) => i.id === "noite-livre"),
      noModo(CAMINHADA_TRABALHO, modo)!,
      { ...caes("semana", modo), block: "noite" },
      ...base.filter((i) => i.id !== "noite-livre").map((i) => (HORARIO_NOITE_ESTEIRA[i.id] ? { ...i, defaultTime: HORARIO_NOITE_ESTEIRA[i.id] } : i)),
    ];
  } else if (dayOfWeek === 5) {
    // Sexta mantém o jantar das 20:00 (chega da academia, cães às 18:45).
    base = base.map((i) => (i.id === "jantar" ? { ...i, defaultTime: "20:00" } : i));
  }
  // Dia útil fora da sexta e domingo: o jantar é o padrão do NOITE (20:15);
  // sábado também sai do NOITE, mas com o horário próprio abaixo.
  if (dayOfWeek === 6) base = base.map((i) => (i.id === "jantar" ? { ...i, defaultTime: "19:30" } : i));
  if (!fora) return base;
  return base.map((i) =>
    i.id === "jantar"
      ? { ...i, note: "Vai jantar fora? A verba da semana cobre — o que pedir está em Alimentação, no plano de comer fora." }
      : i,
  );
}

const NOITE: RoutineItem[] = [
  { id: "jantar", block: "noite", label: "Jantar (pós-treino)", subtitle: "Toque para ver a receita — deixe pronto de manhã, decidir com fome nunca dá certo", control: "recipe", mealType: "jantar", defaultTime: "20:15" },
  { id: "skincare-noite", block: "noite", label: "Skincare noite", subtitle: "Rosto + clareamentos num roteiro só", control: "skincare", linkKey: "skincareNight", skincareTime: "evening", defaultTime: "20:45" },
  // Mesma progressão do alongamento da manhã, trilha própria (ver
  // flex-progression.ts): a noite trabalha flexão profunda e rotação, e
  // misturar a contagem com a manhã faria uma trilha mascarar a outra.
  { id: "alongamento-noite", block: "noite", label: "Alongamento noite", subtitle: "Flexibilidade profunda de quadril", to: "/treino/movimento", linkKey: "flexNoite", defaultTime: "20:50" },
  ASSOALHO,
  // Sentar ficou nas micro-pausas; aqui é andar, 8 e gingado (decisão dela,
  // 2026-10-02: cada prática no momento em que ela é usada). Rótulo neutro de
  // propósito — o Hoje fica aberto em ambiente não receptivo.
  { id: "postura", block: "noite", label: "Postura", subtitle: "Andar, 8 com o quadril e gingado, um por dia", to: "/treino/movimento", linkKey: "postura", defaultTime: "21:05" },
  { id: "voz", block: "noite", label: "Voz · 5 min", subtitle: "Só melhora com frequência — igual à mobilidade", to: "/beleza/voz", defaultTime: "21:05" },
  // O alvo NÃO fica escrito aqui: quem monta o subtítulo é a tela Hoje, a
  // partir do horário do próprio item (que a usuária ajusta em /hoje/horarios).
  { id: "dormir", block: "noite", label: "Dormir", subtitle: "Meta: 7–7,5 h até as 6h · marcar registra a hora real que você deitou — sono curto sobe o cortisol e guarda gordura na barriga", defaultTime: "22:30" },
];

function buildBlocks(
  dayOfWeek: number,
  dayOfYear: number,
  horariosDePausa: readonly string[],
  modo: ModoCaminhada,
): RoutineBlockGroup[] {
  const isSaturday = dayOfWeek === 6;
  const isSunday = dayOfWeek === 0;

  const tarde: RoutineBlockGroup = isSaturday
    ? {
        // O passeio (id `caes-fds`, 18:15) já nasce depois da dança das
        // 17h30 — sem precisar de override na hora de montar o bloco, e sem
        // colocar dois itens de movimento somando na mesma meta.
        id: "tarde", label: "Fim de tarde", items: [
          lanche("sabado"),
          { id: "danca-sabado", block: "tarde", label: "Dança / rebolado", subtitle: "A sessão divertida da semana", to: "/treino/movimento", linkKey: "rebolado", defaultTime: "17:30" },
          caes("sabado", modo),
        ],
      }
    : isSunday
      ? { id: "tarde", label: "Fim de tarde", items: [
          lanche("domingo"),
          caes("domingo", modo),
          // Sem control:"walk" de propósito: é descanso, não movimento. Desde
          // 2026-09-23 (spec Chun-Li macia) o domingo tem DUAS caminhadas reais
          // — os 5 km da manhã (`caminhada-fds`) e o passeio — e cada uma
          // credita as suas, igual ao dia útil.
          //
          // Em dia de semana também: `tardeSemana()` dá control:"walk" a
          // DOIS itens de propósito (`caminhada-trabalho` e `caes`), porque
          // ali são duas caminhadas reais e distintas (5 km do trabalho +
          // passeio com os cães) e as duas devem creditar — daí a meta padrão
          // de `walkGoalMin` ter subido para 120 (ver settings-helpers.ts).
          { id: "descanso-domingo", block: "tarde", label: "Descanso", subtitle: "Dia livre — o passeio já conta; o resto do dia é seu" },
        ] }
      : { id: "tarde", label: "Saída", timeHint: "a partir das 15h30", items: [lanche("semana", modo), ...tardeSemana(modo)] };

  const trabalho: RoutineBlockGroup = isSaturday || isSunday
    ? { id: "trabalho", label: "Durante o dia", items: [ALMOCO, AGUA] }
    : { id: "trabalho", label: "No trabalho", timeHint: "7h–16h", items: [ALMOCO, ...microPausas(horariosDePausa), AGUA] };

  const semanaItems: RoutineItem[] = [];
  if (!isSaturday && !isSunday) semanaItems.push({ id: "lembrete-sabado-danca", block: "semana", label: "Sábado · dança / rebolado", to: "/treino/movimento" });
  if (!isSunday) semanaItems.push({ id: "lembrete-domingo-marmita", block: "semana", label: "Domingo · marmita da semana", to: "/trilha/alimentacao/domingo" });
  if (isSunday) {
    // Era um subtítulo vago com a lista de ingredientes ("Frango + ovos +
    // feijão…"), que não dizia por onde começar — e começar é a parte cara num
    // dia de folga. Agora aponta pro roteiro com a ordem do fogo.
    semanaItems.unshift({ id: "marmita-domingo", block: "semana", label: "Marmita da semana", subtitle: "Roteiro de 62 min com a ordem do fogo — depois dele, a semana é só esquentar", to: "/trilha/alimentacao/domingo" });
    // Vitamina D semanal: tomada no domingo junto da marmita (refeição com gordura).
    semanaItems.push({ id: "vitamina-d", block: "semana", label: "Vitamina D · 10.000 UI (semanal)", subtitle: "Toma junto de uma refeição com gordura — é a dose semanal de manutenção que você escolheu" });
  }

  return [
    { id: "manha", label: "Manhã", timeHint: "a partir das 6h", items: manhaItems(dayOfYear, isSaturday || isSunday, modo) },
    trabalho,
    tarde,
    { id: "noite", label: "Noite", timeHint: "do jantar em diante", items: noiteDoDia(dayOfWeek, modo) },
    { id: "semana", label: "Esta semana", items: semanaItems },
  ];
}

/** `dayOfYear` decide itens em dias alternados (ex.: barba). `horariosDePausa`
 *  vira uma linha de micro-pausa cada, com caixinha própria — vem de fora
 *  porque depende da configuração de expediente dela, e este módulo é puro.
 *  Quem calcula os dois é a tela; a função continua determinística.
 *  `modo` vem do setting `modoCaminhada` — a tela lê, este módulo continua puro. */
export function buildDayRoutine(
  dayOfWeek: number,
  dayOfYear: number,
  horariosDePausa: readonly string[] = [],
  modo: ModoCaminhada = "caminhada",
): DayRoutine {
  return { dayOfWeek, blocks: buildBlocks(dayOfWeek, dayOfYear, horariosDePausa, modo) };
}
