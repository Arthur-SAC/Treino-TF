import type { Academia, Cor, Grupo, IdMedida, Periodo } from "@perfil";

// O vocabulário (academias, grupos, medidas, períodos) é do perfil: novo/src/perfil/vocabulario.ts;
// as cores de atributo são da marca dele (novo/src/perfil/marca.ts).
export type { Academia, Cor, Grupo, IdMedida, Periodo };
export type Id = string;

export interface Video {
  url: string; // só YouTube (a E6 valida)
  mostra: string; // variação que aparece
  conferidoEm: string; // AAAA-MM-DD
  conferidoPor: "ela";
  trecho?: { inicioS: number; fimS: number };
}

export interface Instrucao {
  praQueServe: string;
  quanto: string;
  ajusteAparelho?: string;
  passos: string[];
  praRenderMais: string;
  evidenciaFraca?: boolean;
  comoSaberSeEstaCerto: string;
  errosComuns: string[];
  adaptar: { maisFacil: string; maisDificil: string };
  video?: Video;
  esperas?: { passo: number /* índice 0-based em passos */; segundos: number /* inteiro 5..3600 */ }[];
  praVoces?: string; // E6 preenche: aparece sob "Pra vocês duas", só com a tela aberta
}

export interface ItemRotina {
  id: Id;
  nome: string;
  resumo: string;
  periodo: Periodo;
  dias: number[]; // 0 = domingo
  instrucao: Id;
  atributo: Id;
  variante?: "A" | "B"; // E2 valida e filtra: só em itens de sábado/domingo
  alvo?: { tipo: "treino"; treino: Id } | { tipo: "medir" }; // E3: o que o toque abre (a E6 estende a união)
}

export interface Exercicio {
  id: Id;
  nome: string;
  instrucao: Id;
  grupo: Grupo;
  notaAcademia?: Partial<Record<Academia, string>>;
  academias?: Academia[]; // onde existe; ausente = em todas
  /** Peso livre em que ir à falha e fazer meias repetições é risco pra iniciante: a linha nunca mostra "+ parciais". */
  semParciais?: true;
}

export interface PrescricaoExercicio {
  exercicio: Id; // a preferida
  /**
   * Exercícios equivalentes (mesmo grupo, mesmo objetivo) que ela faz no lugar da preferida
   * quando o aparelho está ocupado ou não existe, com a mesma prescrição (séries, reps, descanso).
   * Obrigatório, com ao menos 1 item. Cada variante é um Exercicio próprio, com instrução e histórico próprios.
   */
  alternativas: Id[];
  series: number;
  repsMin: number;
  repsMax: number;
  descansoS: number;
  /** Todas as séries dessa prescrição são feitas só naquele lado. É trabalho extra pro lado, por isso aparece destacado. */
  ladoExtra?: "direito" | "esquerdo";
  parciaisNaUltima?: boolean;
}

export interface Treino { id: Id; nome: string; diaSemana: number; fase: Id; exercicios: PrescricaoExercicio[] }

export type RegraCalculada =
  | { tipo: "medida-max"; medida: IdMedida; valor: number }
  | { tipo: "medida-min"; medida: IdMedida; valor: number }
  | { tipo: "razao-max"; num: IdMedida; den: IdMedida; valor: number }
  | { tipo: "carga-relativa"; exercicio: Id; fatorPeso: number; reps: number }
  | { tipo: "treinos-semana"; minimo: number; semanasSeguidas: number }
  | { tipo: "dias-feitos"; item: Id; dias: number; janelaDias: number }
  | { tipo: "qualquer"; regras: RegraCalculada[] };

export interface Criterio { id: Id; descricao: string; tipo: "calculado" | "declarado"; regra?: RegraCalculada }
export interface Nivel { numero: number; nome: string; criterios: Criterio[] }
export interface Atributo {
  id: Id;
  nome: string; // rótulo visível, neutro
  cor: Cor;
  niveis: Nivel[];
  guias?: Id[]; // E6 preenche: instruções avulsas do atributo
}
export interface Fase { id: Id; nome: string; descricao: string; atributos: Id[]; itens: Id[]; criteriosSaida: Criterio[] }

/** As 3 fotos do dia de medir; o rótulo visível de "tras" é "Costas". */
export type Vista = "frente" | "lado" | "tras";

export interface Medida {
  id: IdMedida;
  nome: string;
  unidade: "kg" | "cm";
  instrucao: Id;
  figura?: string; // SVG inline que mostra onde medir (validarCatalogo exige)
}

// ─── Lista (E5): comida, cuidado, áreas e murais ─────────────────────────────

export type Lugar = "mercado" | "farmacia" | "online";

export interface Produto {
  id: Id;
  nome: string; // rótulo visível, neutro
  lugar: Lugar;
  precoRef: number; // R$ de 1 `unidade`
  unidade: string; // "kg" = vendido a peso; qualquer outra é pacote
  atributo: Id; // o atributo de comida do perfil (PERFIL.atributoComida) = comida; o resto é cuidado e conta na verba
  duraDias?: number; // reposição: quantos dias 1 unidade dura
  embalagemG?: number; // gramas de 1 pacote; obrigatório em pacote usado em receita
}

export interface Receita {
  id: Id;
  nome: string;
  porcoes: number; // quantas porções a panela rende
  ingredientes: { produto: Id; gramas: number /* da panela inteira, cru */ }[];
  passos: string[];
  kcalPorcao: number;
  proteinaPorcao: number;
}

export type Momento = "cafe" | "almoco" | "lanche" | "jantar" | "sobremesa";

export interface Refeicao {
  id: Id;
  momento: Momento;
  dias: number[]; // 0 = domingo
  porcoes: number; // porções que ela come naquele dia
  receita?: Id; // exatamente um de receita e rodizio
  rodizio?: Id[];
  fimDeSemana?: "A" | "B"; // só com dias em sábado/domingo
}

/** Um por fase. Jantar nunca na sexta (noite livre). */
export interface Cardapio { fase: Id; refeicoes: Refeicao[] }

export type Secao = "treino" | "cardapio" | "receitas" | "rotina" | "produtos" | "mural";

export interface Area {
  id: Id; // nunca "compras" (é rota)
  nome: string;
  resumo: string;
  cor: Cor;
  atributos: Id[];
  secoes: Secao[];
  murais?: Id[];
}

export interface Pino { id: Id; titulo: string; nota?: string; cores?: string[] /* #RRGGBB */; link?: string /* https, abre fora */ }
export interface Mural { id: Id; nome: string; pinos: Pino[] }

export interface Catalogo {
  fases: Fase[];
  atributos: Atributo[];
  itens: ItemRotina[];
  exercicios: Exercicio[];
  treinos: Treino[];
  medidas: Medida[]; // na ordem de medir
  instrucoes: Record<Id, Instrucao>;
  produtos: Produto[];
  receitas: Receita[];
  cardapios: Cardapio[];
  areas: Area[];
  murais: Mural[];
}
