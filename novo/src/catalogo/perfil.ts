import type { ConfigLembretes, TipoLembrete } from "../nativo/tipos";
import type { Academia, Catalogo, Grupo, Id, IdMedida, Periodo } from "./tipos";
import type { LimitesDeTroca } from "./trocas";

export interface CoresTema {
  creme: string; // fundo
  card: string;
  acao: string; // única cor de ação
  concluido: string; // concluído e "pra render mais"
  concluidoFundo: string; // fundo da linha de série feita (sessão de treino)
  texto: string;
  textoSecundario: string;
  trilho: string; // fundo de barra de progresso
  divisoria: string; // linha entre itens de um card
}

/** O que o app gerado tem da cara dela; os arquivos de build leem daqui na hora do build. */
export interface Marca {
  nome: string; // name e short_name do manifesto
  titulo: string; // <title> do index.html
  descricao: string; // description do manifesto
  cores: CoresTema;
  coresAtributo: Readonly<Record<string, string>>; // as chaves são o tipo Cor do perfil
  festa: { cores: readonly string[]; onda: string };
  fontes: { titulo: readonly string[]; corpo: readonly string[] };
  classes: { rotulo: string }; // classe Tailwind dos rótulos de voltar e de seção
}

/** Números-alvo que o motor lê (os do perfil dela moram em novo/src/perfil/objetivo/metas.ts). */
export interface MetasDoMotor {
  cadencia: { pesoDias: number /* sempre 7 */; fitaEFotosDias: number /* múltiplo de 7 */ };
  perdaKgSemana: readonly [number, number];
  verbaCuidadoMes: number; // R$ por mês de cuidado (comida fica fora; sem verbaSeparada, todo produto que não é comida)
  /**
   * Uma segunda verba, separada da de cuidado: os produtos desses atributos contam só nela (ex.: estilo com verba
   * própria). Sem ela, tudo que não é comida conta na de cuidado. Exige `textos.verbaSeparada`.
   */
  verbaSeparada?: { limite: number; atributos: readonly Id[] };
  /**
   * A verba de cuidado sobe com o nível de um atributo: vale o maior degrau já alcançado (nível atual ≥ nivelMin);
   * abaixo do primeiro, `verbaCuidadoMes`.
   */
  verbaCuidadoPorNivel?: { atributo: Id; degraus: readonly { nivelMin: number; limite: number }[] };
  /**
   * Subir de nível pede aceite: o nível que vale é o aceito (dados/niveis.ts). "Agora não" silencia o aviso daquele
   * atributo por estes dias, contando o dia do toque (inteiro ≥ 1).
   */
  nivelAgoraNaoDias: number;
  sonoRampa?: { inicio: string; alvo: string; passoMin: number; diasPraAvancar: number; leituraMin: number }; // E6: horários "HH:MM"
  vozHz?: readonly [number, number]; // E6: faixa de tom do medidor
  /**
   * Lote 5: o dia que nenhuma troca da lista de troca pode quebrar (piso de proteína, teto de kcal por fase). Sem ele,
   * a refeição não oferece troca.
   */
  trocas?: LimitesDeTroca;
}

// O tipo é do motor, os dados são do perfil (novo/src/perfil/, lido só por @perfil).
export interface Perfil {
  catalogo: Catalogo;
  partida: { data: string /* AAAA-MM-DD */; medidas: Readonly<Record<IdMedida, number>> };
  expoe(texto: string): boolean;
  /** Os motivos pelos quais o exercício contraria o objetivo NA FASE dada (vazio = pode). */
  contrariaObjetivo(e: { id: Id; nome: string }, fase: Id): string[];
  academias: {
    ids: readonly Academia[]; nomes: Readonly<Record<Academia, string>>; padrao: Academia;
    /**
     * Ids antigos → novos (revisão da E6), indexado pelo `resumoDoId` do id antigo (dados/academias-renomeadas.ts: o
     * nome antigo não fica em texto no repositório). O upgrade do banco (v6) e o restaurar do backup traduzem a
     * academia atual, as variantes e as sessões gravadas com o id antigo. Renomear de novo pede outra versão do banco.
     */
    renomeadas?: Readonly<Record<string, Academia>>;
  };
  grupos: readonly Grupo[];
  medidas: { ids: readonly IdMedida[]; unidade: Readonly<Record<IdMedida, "kg" | "cm">>; pesoCorporal: IdMedida };
  faseInicial: Id;
  faseDaGrande: Id; // a fase cujo fechamento dispara "Você chegou lá"
  periodos: {
    ids: readonly Periodo[];
    rotulos: { util: Readonly<Record<Periodo, string>>; fimDeSemana: Readonly<Record<Periodo, string>> };
    noiteLivre: Periodo; // o período que some na noite livre
  };
  marca: Marca;
  icones: Readonly<Record<string, string>>; // "atributo:<id>" → miolo do SVG 24×24 (sem a tag <svg>)
  textos: {
    chegouLa: string; // título da comemoração grande
    verba: string; // rótulo da linha da verba na Compras (E5)
    verbaSeparada?: string; // rótulo da linha da verba separada; exigido com `metas.verbaSeparada`
    revisarAoChegar?: string; // E6: aviso das fases com revisarAoChegar; exigido se alguma fase tem a marca
    praVoces?: string; // E6: título da seção de praVoces da instrução; exigido se alguma instrução tem praVoces
  };
  // E6: opcionais até a task que os preenche; o validarPerfil confere os ids quando existem.
  posicoes?: { ordem: readonly Id[] /* instruções */; inicioMin: number; intervaloMin: number };
  sono?: { itemLuz: Id };
  lembretes?: {
    padrao: ConfigLembretes;
    itens: Partial<Record<TipoLembrete, Id>>; // o item que cada lembrete abre e que, feito hoje, cala o lembrete
    pausa: { inicio: string; fim: string; fimPorDia?: Partial<Record<number, string>> };
    horaPorDia?: Partial<Record<TipoLembrete, Partial<Record<number, string>>>>;
    /** O tipo só toca nesses dias da semana (0 = domingo), mesmo com o item em outros dias. Sem a chave: todo dia do item. */
    diasPorTipo?: Partial<Record<TipoLembrete, readonly number[]>>;
    /**
     * Pausa e água num aviso só: no dia em que a pausa toca, a água não toca separada e o texto da pausa lembra a água
     * (`TEXTOS_LEMBRETE.pausa.comAgua`). Sem pausa no dia, com a pausa desligada ou fora da fase, a água toca sozinha.
     */
    beberNaPausa?: boolean;
  };
  instrucoesDeTela?: { naoPerturbe: Id };
  atributoComida: Id; // produto com este atributo é comida; o resto é cuidado
  diaDasCompras: number; // 0 = domingo … 6 = sábado: desse dia até o domingo, a Compras já mostra a semana seguinte (1 = segunda, sem antecipar)
  metas: MetasDoMotor;
  medir: {
    fotos: { instrucao: Id; figura: string; lado: "direito" | "esquerdo" /* o lado virado pro celular */ };
    fita: { instrucao: Id; figura: string };
    faixas: Readonly<Record<IdMedida, readonly [number, number]>>; // plausibilidade do que se digita, não é meta
    minutos: { pesagem: number; completo: number }; // quanto a abertura promete ("Antes de tudo, n minutos")
  };
  progresso: {
    destaque: { medida: IdMedida; rotulo: string }; // 2º número do topo e contagem "Medição n" (o 1º é medidas.pesoCorporal)
    razao: { num: IdMedida; den: IdMedida; rotulo: string }; // 3º número do topo
    resumo: readonly { rotulo: string; medidas: readonly IdMedida[] }[]; // card de medidas
  };
}
