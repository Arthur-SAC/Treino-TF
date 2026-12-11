import Dexie, { type Table } from "dexie";
import type { Execucao } from "./execucao";
import type { GrupoTroca } from "./listas-de-troca";

export interface Measurement {
  id?: number;
  date: string;
  weightKg?: number;
  neckCm?: number;
  shouldersCm?: number;
  chestCm?: number;
  waistCm?: number;
  hipCm?: number;
  thighLeftCm?: number;
  thighRightCm?: number;
  armCm?: number;
  forearmCm?: number;
  calfCm?: number;
  notes?: string;
}

export interface ProgressPhoto {
  id?: number;
  date: string;
  blob: Blob;
  tag: "front" | "side" | "back" | "custom";
  bodyPart?: string;
  category: "self" | "goal";
  notes?: string;
}

export interface Exercise {
  id: string;
  name: string;
  category: string;
  equipment: string[];
  difficulty: "iniciante" | "intermediario" | "avancado";
  videoUrl?: string;
  gifPath?: string;
  description: string;
  commonMistakes: string[];
  easierVariation?: string;
  harderVariation?: string;
  exposureLevel: 1 | 2 | 3 | 4 | 5;
  startLoadKg?: number; // peso sugerido inicial (só exercícios com carga externa)
  proTips?: string[]; // dicas pra maximizar resultado
  successCue?: string; // "fez certo se sentir X" — sensação-alvo
  execucao?: Execucao; // formato fixo; quando existe substitui description/erros/dicas na tela
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  dayOfWeek: number;
  exercises: Array<{
    exerciseId: string;
    sets: number;
    repsTarget: string;
    restSec: number;
    notes?: string;
    /** Bloco da sessão. `aquecimento`, `final` e `alongamento` são âncoras: o
     *  aquecimento abre; `final` e depois `alongamento` fecham, sempre na ordem
     *  autorada. Só `maquina` e `solo` — o miolo — podem trocar de lugar, pra
     *  quando a área está ocupada. */
    block?: "aquecimento" | "maquina" | "solo" | "final" | "alongamento";
    /** Marca o primeiro exercício pesado do miolo: antes dele entram 2 séries
     *  leves de preparação (12 e 6 reps), que não são registradas. Só um item
     *  por sessão, e ele passa para o substituto quando o original está ausente. */
    preparacao?: true;
    /** Exercício que entra no lugar quando o aparelho está ocupado ou não existe
     *  na academia. Um nível só: o substituto não declara outro substituto. */
    substitutoId?: string;
  }>;
  durationMin: number;
  purpose?: string; // frase curta: o que esta sessão faz pelo objetivo da usuária
  cycle?: "entrada-1" | "entrada-2" | "entrada-3" | "adaptacao" | "variacao" | "hipertrofia" | "refinamento" | "manutencao";
}

export interface WorkoutSession {
  id?: number;
  date: string;
  templateId?: string;
  exercises: Array<{
    exerciseId: string;
    sets: Array<{ reps: number; weight: number; rpe?: number }>;
    notes?: string;
  }>;
  durationMin?: number;
  difficultySelf?: "easy" | "medium" | "hard";
}

export interface Meal {
  id?: number;
  date: string;
  mealType: "cafe" | "almoco" | "lanche" | "jantar";
  foods: Array<{ name: string; qtyG: number; kcal: number; proteinG?: number; carbG?: number; fatG?: number; preparation?: string; troca?: { grupo: GrupoTroca; porcoes: number }; ondeVai?: "panela" }>;
  notes?: string;
  checked: boolean;
  /** A opção do cardápio escolhida (`MealVariant.id`). As linhas podem ter sido
   *  trocadas, então a identidade vem daqui e não da comparação das linhas. */
  variantId?: string;
}

export type IngredientCategory =
  | "proteina"
  | "carboidrato"
  | "hortifruti"
  | "laticinio"
  | "gordura"
  | "mercearia";

export interface Ingredient {
  item: string;        // "Ovos", "Peito de frango", "Arroz integral"
  qty: number;         // quantidade numérica
  unit: string;        // "un", "g", "ml", "colher de sopa"
  category: IngredientCategory;
}

export interface MealVariant {
  id: string;                 // "cafe-1", "cafe-2"...
  label: string;              // nome neutro: "Opção 1 · Ovos & pão integral"
  foods: Meal["foods"];       // mesmo shape atual (name, qtyG, kcal, macros, preparation)
  ingredients: Ingredient[];  // ingredientes crus pra lista de compras
  /** Custo de preparo, mostrado como etiqueta na escolha da refeição. Existe
   *  porque a usuária declarou que não quer cozinhar — o cardápio já era
   *  acessível, faltava o esforço ficar legível na hora de decidir. */
  effort?: "zero-preparo" | "5-min" | "air-fryer" | "lote-domingo";
  /** A opção que o cardápio recomenda dentro deste período. Uma por slot, e as
   *  quatro juntas formam a COMBINAÇÃO recomendada do dia — que é o que ela
   *  pediu ("se existe melhor e pior, marca a melhor pra eu seguir").
   *
   *  O critério não é gosto: é o dia que entrega mais proteína entre os que
   *  respeitam o piso de gordura, carregam nitrato e cabem na semana inteira
   *  sem estragar. Está cobrado em tests/data/combinacao-recomendada.test.ts —
   *  se um alimento mudar e outra combinação passar a ser melhor, o teste
   *  quebra em vez de a marca continuar apontando para o lugar errado. */
  recomendada?: boolean;
  /** Dias da semana (0 = domingo) em que esta é a refeição do cardápio. O Hoje
   *  mostra a opção do dia e a lista de compras conta a semana por estes dias.
   *  Opção sem `dias` é troca livre: aparece pra escolher, mas não entra na
   *  semana montada. (Cardápio por dia pedido por ela em 2026-11-10.) */
  dias?: number[];
  /** Kcal que esta opção tira da verba de comer fora, por cima do `targetKcal`
   *  do slot. Só o café de fim de semana tem: é o "café caprichado" que ela
   *  paga com a verba do dia, e por isso o alvo dele é `targetKcal + verbaKcal`.
   *  Fica só em opção com `dias` dentro de sáb/dom — em dia útil seria déficit
   *  gasto em silêncio toda semana (tests/data/cardapio-em-porcoes.test.ts). */
  verbaKcal?: number;
}

export interface MealSlot {
  mealType: Meal["mealType"]; // "cafe" | "almoco" | "lanche" | "jantar"
  targetKcal: number;
  variants: MealVariant[];    // 3 opções por período (café tem 5)
}

export interface MealPlan {
  id?: number;
  name: string;
  goal: "deficit" | "manutencao" | "superavit";
  kcalDaily: number;
  proteinG: number;
  carbG: number;
  fatG: number;
  slots: MealSlot[];              // fonte de verdade
  defaultMeals: Meal["foods"][];  // derivado (variante 0 de cada slot) — retrocompat
}

export interface SkincareRoutine {
  id?: number;
  name: string;
  time: "morning" | "evening";
  target: "face" | "back" | "armpit" | "intimate" | "general";
  steps: Array<{ productName: string; technique: string; waitMin: number }>;
}

export interface SkincareLog {
  id?: number;
  date: string;
  routineId: number;
  completed: boolean;
}

export interface HaircareEntry {
  id?: number;
  date: string;
  type: "hidratacao" | "nutricao" | "reconstrucao";
  products: string[];
  completed: boolean;
}

export interface Product {
  id?: number;
  name: string;
  category: "skincare" | "haircare" | "supplements" | "makeup";
  boughtAt?: string;
  endDate?: string;
  notes?: string;
}

export interface MakeupRoutine {
  id?: number;
  name: string;
  occasion: "diario" | "trabalho" | "sensual" | "saida" | "festa";
  durationMin: number;
  steps: Array<{ productName: string; technique: string; areaOfFace?: string }>;
  notes?: string;
}

export interface StylePalette {
  id?: number;
  subtone: "warm" | "cool" | "neutral";
  contrast: "low" | "medium" | "high";
  favorableColors: string[];
  unfavorableColors: string[];
  reanalyzed: boolean;
}

/** Contexto em que a peça é usada. Substitui o par discreto/livre, que não
 *  cobria o que ela descreveu: são três contextos, não dois — e o antigo
 *  "livre" agrupava casa e íntimo como se fossem a mesma coisa. */
export type StyleMode = "publico" | "casa" | "intimo";

export interface Garment {
  id: string;
  name: string;
  category: "top" | "bottom" | "dress" | "outerwear" | "intimate";
  occasion: string[];
  whyItWorks: string;
  cautions?: string;
  imagePath?: string;
  mode: StyleMode;
  fitTip?: string;                     // dica de corte/caimento/tamanho
  /** Só no modo Casa. Ela nomeou as duas técnicas sem perceber que eram duas:
   *  "justas ou folgadas mas que marquem bem". Justa marca por CONTATO;
   *  folgada marca por CONTRASTE (ombro solto sobre cintura marcada faz o
   *  quadril parecer maior). Servem à mesma meta por mecanismos opostos, e
   *  saber qual é qual é o que deixa ela escolher pelo efeito. */
  homeEffect?: "contato" | "contraste";
  /** Só no modo Íntimo. "De ver" é para ela olhar; "de usar" é para grinding e
   *  sexo. A peça mais funcional é a menos glamourosa — renda rala em 15-25 min
   *  de atrito contínuo e machuca a noiva —, e o app precisa dizer isso em vez
   *  de deixar ela descobrir doendo. */
  intimateUse?: "ver" | "usar";
}

export interface Look {
  id?: number;
  date: string;
  blob: Blob;
  occasion: string;
  rating: "love" | "ok" | "no";
  notes?: string;
}

export interface WishlistItem {
  id?: number;
  name: string;
  category: string;
  url?: string;
  imagePath?: string;
  notes?: string;
}

export interface Outfit {
  id?: number;
  name: string;
  context: "discreto" | "livre";       // dia a dia × casa/noiva
  occasion: string;                    // trabalho, casual, sair, casa…
  pieces: string[];                    // peças que compõem o look (texto livre)
  whyItWorks: string;
  silhouetteNote: string;              // efeito na silhueta (cria cintura / disfarça barriga)
  status: "ideia" | "comprando" | "tenho" | "testei";
  notes?: string;
  lookId?: number;                     // status "testei" pode linkar a um Look
}

export interface Milestone {
  id?: number;
  datePlanned: string;
  dateCompleted?: string;
  title: string;
  category: "medico" | "fisico" | "social" | "fertilidade" | "voz";
  notes?: string;
}

export interface DailyLog {
  date: string;
  mood?: 1 | 2 | 3 | 4 | 5;
  notes?: string;
  activeBreakCount: number;
  waterMl: number;
  walkMin?: number;
  /** Hora "HH:MM" em que ela deitou. Campo novo em objeto existente — o Dexie
   *  não precisa de bump de versão para isso. */
  sleepAt?: string;
  /** Dia em que houve gasto automático — pornografia ou masturbação no
   *  automático. Quebra o streak de Vitalidade. Sessão de `pelvic-start-stop`
   *  NÃO marca aqui: ela é o tratamento, e é registrada em `practiceLogs` como
   *  qualquer outra prática. Campo novo em objeto existente — o Dexie não
   *  precisa de bump de versão para isso. */
  gastoAutomatico?: boolean;
}

export interface Setting {
  key: string;
  value: unknown;
}

export interface DanceMove {
  name: string;
  description: string;
  durationSec: number;
  repeat?: number;
  execucao?: Execucao;
}

export interface DanceSequence {
  id: string;
  name: string;
  category: "mobilidade" | "danca" | "pelvic" | "sensual" | "flexibilidade" | "twerk" | "apresentacao" | "intimidade";
  level: "iniciante" | "intermediario" | "avancado";
  durationMin: number;
  focus: string;
  videoUrl?: string;
  moves: DanceMove[];
}

export interface PracticeLog {
  id?: number;
  date: string;
  sequenceId: string;
  completed: boolean;
  durationMin?: number;
  notes?: string;
}

export interface VoiceExercise {
  id: string;
  name: string;
  category: "aquecimento" | "passing" | "sensual" | "articulacao";
  level: "iniciante" | "intermediario" | "avancado";
  durationMin: number;
  focus: string;
  description: string;
  steps: Array<{ instruction: string; durationSec: number; repeat?: number }>;
  videoUrl?: string;
}

export interface VoiceRecording {
  id?: number;
  date: string;
  blob: Blob;
  durationSec: number;
  exerciseId?: string;
  notes?: string;
  avgPitchHz?: number;
}

export interface VoicePracticeLog {
  id?: number;
  date: string;
  exerciseId: string;
  completed: boolean;
  durationMin?: number;
}

export interface HairRemovalSession {
  id?: number;
  date: string;
  area: "rosto" | "axila" | "pernas" | "intima" | "bracos" | "costas" | "buco" | "outra";
  method: "laser" | "luz-pulsada" | "cera" | "fio" | "navalha" | "creme" | "pinca" | "eletrolise";
  cost?: number;
  painLevel?: 1 | 2 | 3 | 4 | 5;
  notes?: string;
}

export interface RoutineCheck {
  date: string;
  itemId: string;
  done: boolean;
}

export class TreinFinalDB extends Dexie {
  measurements!: Table<Measurement, number>;
  photos!: Table<ProgressPhoto, number>;
  exercises!: Table<Exercise, string>;
  workoutTemplates!: Table<WorkoutTemplate, string>;
  workoutSessions!: Table<WorkoutSession, number>;
  meals!: Table<Meal, number>;
  mealPlans!: Table<MealPlan, number>;
  skincareRoutines!: Table<SkincareRoutine, number>;
  skincareLogs!: Table<SkincareLog, number>;
  haircare!: Table<HaircareEntry, number>;
  products!: Table<Product, number>;
  stylePalette!: Table<StylePalette, number>;
  garments!: Table<Garment, string>;
  looks!: Table<Look, number>;
  wishlist!: Table<WishlistItem, number>;
  outfits!: Table<Outfit, number>;
  milestones!: Table<Milestone, number>;
  dailyLog!: Table<DailyLog, string>;
  settings!: Table<Setting, string>;
  danceSequences!: Table<DanceSequence, string>;
  practiceLogs!: Table<PracticeLog, number>;
  makeupRoutines!: Table<MakeupRoutine, number>;
  voiceExercises!: Table<VoiceExercise, string>;
  voiceRecordings!: Table<VoiceRecording, number>;
  voicePracticeLogs!: Table<VoicePracticeLog, number>;
  hairRemovalSessions!: Table<HairRemovalSession, number>;
  routineChecks!: Table<RoutineCheck, [string, string]>;

  constructor() {
    super("trein-final");
    this.version(1).stores({
      measurements: "++id, date",
      photos: "++id, date, category, tag, [category+tag]",
      exercises: "id, category, exposureLevel",
      workoutTemplates: "id, dayOfWeek",
      workoutSessions: "++id, date, templateId",
      meals: "++id, date, mealType",
      mealPlans: "++id",
      skincareRoutines: "++id, time, target",
      skincareLogs: "++id, date, routineId",
      haircare: "++id, date",
      products: "++id, category",
      stylePalette: "++id",
      garments: "id, category",
      looks: "++id, date, occasion",
      wishlist: "++id, category",
      milestones: "++id, datePlanned, category",
      dailyLog: "date",
      settings: "key",
    });
    this.version(2).stores({
      danceSequences: "id, category, level",
      practiceLogs: "++id, date, sequenceId",
    });
    this.version(3).stores({
      makeupRoutines: "++id, occasion",
    });
    this.version(5).stores({
      workoutTemplates: "id, dayOfWeek, cycle",
    });
    this.version(6).stores({
      voiceExercises: "id, category, level",
      voiceRecordings: "++id, date",
      voicePracticeLogs: "++id, date, exerciseId",
    });
    this.version(7).stores({
      hairRemovalSessions: "++id, date, area, method",
    });
    this.version(8).stores({
      outfits: "++id, context, status",
    });
    this.version(9).stores({
      routineChecks: "[date+itemId], date",
    });
  }
}

export const db = new TreinFinalDB();
