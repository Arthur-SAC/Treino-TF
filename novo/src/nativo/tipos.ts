import { PERFIL } from "@perfil";
import type { Id } from "../catalogo/tipos";
import type { TipoMedir } from "../medir/calendario";

// Tipos dos lembretes (E6). A Task 1 criou a lista e a configuração que o Perfil precisa; a Task 22 acrescentou o
// estado, o lembrete, o padrão e a janela. A lista é a fonte única dos tipos: o backup e a tela importam daqui,
// nunca escrevem de novo (G6). Um lembrete por coisa (G7): cada tipo abre o seu item e se desliga sozinho.
// "beber" (água, item do dia) e "lanchar" (lanche antes do treino) entraram na Task 22: os nomes são verbos, como
// "ler", pra não colidir com id de item de perfil.

export const TIPOS_LEMBRETE = ["manha", "pausa", "treino", "pc", "ler", "medir", "beber", "lanchar"] as const;
export type TipoLembrete = (typeof TIPOS_LEMBRETE)[number];

/** Os tipos que não abrem item do perfil: o motor monta a rota (`/treino/<id>`, `/medir`). */
export const TIPOS_SEM_ITEM: readonly TipoLembrete[] = ["treino", "medir"];
/** Os tipos de hora fixa (os outros tocam a cada intervalo ou pela rampa do sono). */
export const TIPOS_DE_HORA_FIXA: readonly TipoLembrete[] = ["manha", "treino", "medir", "lanchar"];

/** Uma linha da tabela `lembretes`: "geral" liga e desliga todos; as outras, um tipo. */
export interface ConfigLembrete { id: TipoLembrete | "geral"; ligado: boolean; hora?: string; intervaloMin?: number }

/**
 * A configuração inteira, já mesclada sobre o padrão do perfil. `hora` só existe quando ela ajustou à mão (carry da
 * Task 22 → 23): a hora do padrão e a do dia (`horaPorDia`) ficam no perfil, e o planejador nunca deduz o ajuste
 * pela diferença do padrão.
 */
export interface ConfigLembretes { geral: boolean; porTipo: Record<TipoLembrete, { ligado: boolean; hora?: string; intervaloMin?: number }> }

/** O retrato do estado que o planejador recebe pronto (quem lê o banco é a Task 23; o planejador nunca grava). */
export interface EstadoLembretes {
  faseAtual: Id;
  /** Marcações de `hojeISO()`. */
  feitosHoje: ReadonlySet<Id>;
  /** Marcações de `hojeDaNoite()`: valem pros itens do período `PERFIL.periodos.noiteLivre` (G9). */
  feitosNaNoite: ReadonlySet<Id>;
  treinouHoje: boolean;
  /** O que `lerRampaDoSono()` devolve; a hora do PC sai de `situacaoDaRampa`, a mesma conta da tela. */
  rampa: { inicio: string | null; noites: string[] };
  /**
   * De `proximaMedicao(hojeDeMedir())` (E4), nunca de `proximoDiaDeMedir`. `null` quando o banco falhou ao ler: sem
   * lembrete de medir naquele agendamento, nunca um palpite (Task 23).
   */
  proximoMedir: { tipo: TipoMedir; data: string } | null;
}

export interface Lembrete {
  id: number;
  quando: Date;
  titulo: string;
  corpo: string;
  rota: string;
  /** AAAA-MM-DD do dia do lembrete (dos da noite, a data da noite, que pode tocar depois da meia-noite). */
  dia: string;
}

const TUDO_DESLIGADO: ConfigLembretes = {
  geral: false,
  porTipo: Object.fromEntries(TIPOS_LEMBRETE.map((t) => [t, { ligado: false }])) as ConfigLembretes["porTipo"],
};

/** O padrão do perfil sem as horas (hora na configuração é só ajuste explícito); perfil sem lembretes = tudo desligado. */
export const PADRAO_LEMBRETES: ConfigLembretes = semHoras(PERFIL.lembretes?.padrao ?? TUDO_DESLIGADO);

function semHoras(c: ConfigLembretes): ConfigLembretes {
  const porTipo = Object.fromEntries(
    TIPOS_LEMBRETE.map((t) => {
      const { ligado, intervaloMin } = c.porTipo[t] ?? { ligado: false };
      return [t, intervaloMin === undefined ? { ligado } : { ligado, intervaloMin }];
    }),
  ) as ConfigLembretes["porTipo"];
  return { geral: c.geral, porTipo };
}

/** Quantos dias à frente o planejador agenda. */
export const JANELA_DIAS = 7;
