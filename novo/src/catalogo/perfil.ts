import type { Academia, Catalogo, Grupo, Id, IdMedida, Periodo } from "./tipos";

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
  verbaCuidadoMes: number; // R$ por mês de cuidado e estilo (comida fica fora)
}

// O tipo é do motor, os dados são do perfil (novo/src/perfil/, lido só por @perfil).
export interface Perfil {
  catalogo: Catalogo;
  partida: { data: string /* AAAA-MM-DD */; medidas: Readonly<Record<IdMedida, number>> };
  expoe(texto: string): boolean;
  contrariaObjetivo(e: { id: Id; nome: string }): string[];
  academias: { ids: readonly Academia[]; nomes: Readonly<Record<Academia, string>>; padrao: Academia };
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
  };
  atributoComida: Id; // produto com este atributo é comida; o resto é cuidado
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
