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
  /**
   * E6 (Task 5b): o h1 de /guia/:id e o que a busca indexa. Exigido (não vazio, sem expor: é rótulo visível) em toda
   * instrução usada como guia de atributo, posição (PERFIL.posicoes.ordem) ou instrução de produto.
   */
  titulo?: string;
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
  /**
   * E6 (Task 26): desenho do perfil (SVG inline, como `Medida.figura`), mostrado no "Passo a passo", antes dos passos.
   * Só onde o desenho evita um erro que o texto sozinho deixa passar. O validador recusa desenho com código.
   */
  figura?: string;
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
  /**
   * E6 (Task 12): item sem cobrança. Aparece e marca como os outros, mas não entra no "x de y" nem segura o "feito"
   * do período, e marcá-lo não fecha período. Não pode ser o item de `dias-feitos` (o validador acusa).
   */
  opcional?: true;
  /** O que o toque abre (E3: treino e medir; E6: refeição do momento, sono, posição da vez, tom). */
  alvo?:
    | { tipo: "treino"; treino: Id }
    | { tipo: "medir" }
    | { tipo: "refeicao"; momento: Momento }
    | { tipo: "sono" }
    | { tipo: "posicao" }
    | { tipo: "tom" };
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
  // `treinos`: só sessões desses treinos contam (datas distintas); sem ele, qualquer treino.
  | { tipo: "treinos-semana"; minimo: number; semanasSeguidas: number; treinos?: Id[] }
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
export interface Fase {
  id: Id;
  nome: string;
  descricao: string;
  atributos: Id[];
  itens: Id[];
  criteriosSaida: Criterio[];
  /** O conteúdo é a melhor estimativa de hoje: ao chegar na fase, o app mostra PERFIL.textos.revisarAoChegar (E6). */
  revisarAoChegar?: true;
}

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
  // Comida que muda de peso no preparo: peso pronto ÷ peso cru e como fica ("cozido", "grelhado"). A receita e a
  // compra contam cru; a tela de comer mostra o pronto, que é o que vai pra balança na hora de montar o prato.
  pronto?: { fator: number; estado: string };
  /** E6: só entra na compra com o atributo do produto nesse nível (inteiro ≥ 2, até o último nível do atributo). */
  nivelMin?: number;
  /**
   * Fila de compra: só entra na compra quando todos estes produtos já foram comprados num mês anterior ao da semana
   * (o mês da segunda-feira). Reparte uma verba mês a mês sem mostrar tudo de uma vez.
   */
  depoisDe?: Id[];
  /**
   * O que comprar, visível na Compras e na tela do produto: a marca e o tamanho de referência, ou o que pedir no balcão
   * ("Anasol FPS 50 toque seco, 60 g"). Neutro como o nome. As alternativas e o porquê ficam na `instrucao`.
   */
  compra?: string;
  /** E6: instrução própria (com título), aberta na tela do produto: alternativas, o que conferir e o porquê. */
  instrucao?: Id;
  /**
   * Produto contado em doses, não em gramas (suplemento em cápsula): na receita, `gramas` do ingrediente é o número
   * inteiro de doses, e a tela mostra "1 cápsula". Exige `duraDias` (a compra repõe pela unidade); sem `pronto` e sem
   * `embalagemG`.
   */
  dose?: { singular: string; plural: string };
}

export interface Receita {
  id: Id;
  nome: string;
  porcoes: number; // quantas porções a panela rende
  /**
   * `gramas`: da panela inteira, cru (pra comprar). O peso "no prato" (pronto, pra pesar a marmita) não é campo da
   * receita: sai do `Produto.pronto` de cada ingrediente (E6 Task 5: vence `pronto`, o `noPrato` saiu).
   */
  ingredientes: { produto: Id; gramas: number }[];
  passos: string[];
  kcalPorcao: number;
  proteinaPorcao: number;
}

export type Momento = "cafe" | "almoco" | "lanche" | "jantar" | "sobremesa";

export interface Refeicao {
  id: Id;
  momento: Momento;
  dias: number[]; // 0 = domingo
  porcoes: number; // porções que ela come naquele dia (kcal e proteína do dia contam só estas)
  porcoesCasal?: number; // E6: porções a mais compradas pra outra pessoa (inteiro ≥ 1); entram só na compra
  receita?: Id; // exatamente um de receita e rodizio
  rodizio?: Id[];
  fimDeSemana?: "A" | "B"; // só com dias em sábado/domingo
}

/** Um por fase. Jantar nunca na sexta (noite livre). */
export interface Cardapio { fase: Id; refeicoes: Refeicao[] }

export type Secao =
  | "treino" | "cardapio" | "receitas" | "rotina" | "produtos" | "mural"
  | "guias" /* E6: os guias dos atributos da área */
  | "trocas" /* lote 5: as listas de troca */;

export interface Area {
  id: Id; // nunca "compras" (é rota)
  nome: string;
  resumo: string;
  cor: Cor;
  atributos: Id[];
  secoes: Secao[];
  murais?: Id[];
}

// ─── Listas de troca (correção do objetivo, lote 5) ──────────────────────────
// Um grupo junta alimentos que se trocam um pelo outro: cada um, na sua `gramas` (cru), entrega UMA porção do grupo,
// equivalente nas kcal e no macro principal do grupo (a proteína nas carnes, o carboidrato no arroz). A troca na
// refeição é só consulta: o ingrediente da receita vira o alimento do mesmo grupo com a grama já feita (as porções do
// grupo que ela come × a `gramas` do alimento), e nunca muda o cardápio nem a compra.

/** O macro que define o grupo, além das kcal. */
export type MacroDeTroca = "proteina" | "carboidrato";

export interface AlimentoDeTroca {
  /**
   * O produto do catálogo, quando é um: é ele que casa o ingrediente da receita com o grupo, e o nome e o peso pronto
   * vêm do produto. Um produto fica em um grupo só.
   */
  produto?: Id;
  /** Sem `produto`: o nome visível (exigido) e, se muda no preparo, o peso pronto ÷ cru (como `Produto.pronto`). */
  nome?: string;
  pronto?: { fator: number; estado: string };
  gramas: number; // cru, UMA porção do grupo
  kcal: number; // da porção
  proteina: number; // g, da porção
  carboidrato: number; // g, da porção
}

export interface GrupoDeTroca {
  id: Id;
  nome: string; // rótulo visível, neutro
  macro: MacroDeTroca;
  /** UMA porção do grupo: as kcal e os gramas do macro que todo alimento entrega na sua `gramas`. */
  porcao: { kcal: number; macro: number };
  /** Quanto cada alimento pode se afastar da porção, em fração dela (0,1 = 10%): nas kcal e no macro. */
  tolerancia: { kcal: number; macro: number };
  alimentos: AlimentoDeTroca[];
  /** Receitas em que o grupo não troca (prato montado, em que o alimento é a massa ou o recheio). */
  foraDe?: Id[];
  /** Uma linha visível sobre como pesar (ex.: a parte que se come), na lista e no "Trocar por…". */
  nota?: string;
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
  /** Lote 5: as listas de troca. Opcional: catálogo sem elas não oferece troca. */
  trocas?: GrupoDeTroca[];
}
