import { PERFIL } from "@perfil";
import type { Perfil } from "../catalogo/perfil";
import { itemDoTreino } from "../catalogo/consultas";
import type { Catalogo, Id, ItemRotina } from "../catalogo/tipos";
import { dataDaNoite, dataLocal, HHMM, minutosDoDia } from "../rotina/data";
import { posicaoDaVez } from "../rotina/posicao";
import { rotaDoItem } from "../rotina/rota-item";
import { situacaoDaRampa } from "../rotina/sono";
import { TEXTOS_LEMBRETE } from "./textos";
import { JANELA_DIAS, type ConfigLembretes, type EstadoLembretes, type Lembrete, type TipoLembrete } from "./tipos";

// O planejador dos lembretes (E6, Task 22; port de src/lib/lembretes/planejar.ts). Puro: recebe o instante, a
// configuração, o retrato do estado e o catálogo, e devolve tudo o que deve tocar de agora até JANELA_DIAS dias.
// Não lê relógio nem banco e nunca grava (a Task 23 monta o estado e agenda). Os horários, a janela e o item de cada
// tipo vêm de PERFIL.lembretes; aqui não mora nada de perfil.
//
// Regras:
// - um lembrete por coisa (G7): cada tipo abre o seu item (`rotaDoItem`) e se desliga sozinho; treino e medir têm a
//   rota montada aqui;
// - o tipo toca no dia se o item existe, está na fase atual e cai no dia da semana (`ItemRotina.dias`); feito hoje,
//   não toca hoje, menos a pausa (TIPOS_RECORRENTES: o item é "uma posição por pausa", marcar não cala as outras). Item do período da noite (`PERFIL.periodos.noiteLivre`) conta pela data da noite (a mesma conta
//   de `hojeDaNoite`), toca depois da meia-noite quando a hora é de madrugada, e cala quando a luz daquela noite
//   (`PERFIL.sono.itemLuz`) já foi marcada;
// - PC e leitura pela rampa do sono (`situacaoDaRampa`, a mesma conta da tela); a leitura toca LER_DEPOIS_DO_PC_MIN
//   depois do PC quando o PC toca naquela noite, pra nunca serem duas notificações no mesmo minuto;
// - hora ajustada à mão (a que está na configuração: a mesclada só traz hora quando ela ajustou, Task 23) vence a
//   hora própria do dia (`horaPorDia`), mesmo igual à do padrão; hora apagada ("") ou torta usa o padrão;
// - pausa e água a cada intervalo (mínimo INTERVALO_MIN) dentro da janela do expediente (`PERFIL.lembretes.pausa`);
//   com `beberNaPausa`, no dia em que a pausa toca, a água vai no texto da pausa e não toca separada;
// - `diasPorTipo` restringe os dias da semana do tipo (vale pra todos, treino e medir incluídos);
// - medir no dia de `proximoMedir` e todo dia depois, até medir (quem chama replaneja depois de medir, G46); sem
//   `proximoMedir` (o banco falhou), nenhum lembrete de medir.
// Sem água de meta em ml, vitamina D, backup, botões de ação, modo foco nem silêncio (saíram no port).

type LembretesDoPerfil = NonNullable<Perfil["lembretes"]>;

/** O número do tipo abre o id: tipo · aammdd · sequência. 8 99 12 31 99 = 899123199 < 2^31. */
export const NUMERO_DO_TIPO: Readonly<Record<TipoLembrete, number>> = { manha: 1, pausa: 2, treino: 3, pc: 4, ler: 5, medir: 6, beber: 7, lanchar: 8 };

/** Intervalo mínimo da pausa e da água: menos que isso vira barulho e estoura a sequência do id. */
const INTERVALO_MIN = 30;
/** A leitura toca depois do PC, nunca no mesmo minuto (G7: um lembrete por coisa). */
const LER_DEPOIS_DO_PC_MIN = 5;
const MEIO_DIA_MIN = 12 * 60;
const DIA_MIN = 24 * 60;
const SEQ_MAX = 99;
/** Tipos que tocam várias vezes por dia pelo mesmo item: marcar o item não cala o resto do dia. */
const TIPOS_RECORRENTES: readonly TipoLembrete[] = ["pausa"];

const dois = (n: number) => String(n).padStart(2, "0");
const hhmm = (min: number) => `${dois(Math.floor(min / 60) % 24)}:${dois(min % 60)}`;

/** Mesmo tipo, dia e sequência dão o mesmo id: reagendar não duplica. */
export function idLembrete(tipo: TipoLembrete, dia: Date, seq: number): number {
  return NUMERO_DO_TIPO[tipo] * 1e8 + (dia.getFullYear() % 100) * 1e6 + (dia.getMonth() + 1) * 1e4 + dia.getDate() * 100 + seq;
}

/**
 * O intervalo do tipo (pausa, água): o configurado, senão o do padrão do perfil, nunca menos que INTERVALO_MIN. O
 * `<BlocoPosicao>` usa o mesmo da pausa, pra o "Agora:" da notificação bater com a tela (G8).
 */
export function intervaloDoTipo(cfg: ConfigLembretes, t: TipoLembrete, p: LembretesDoPerfil): number {
  const v = cfg.porTipo[t]?.intervaloMin ?? p.padrao.porTipo[t]?.intervaloMin;
  return v !== undefined && Number.isFinite(v) ? Math.max(INTERVALO_MIN, v) : INTERVALO_MIN;
}

/** O instante de `min` minutos depois da meia-noite de `dia` (passa pro dia seguinte se `min` ≥ 24 h). */
const naHora = (dia: Date, min: number) => new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), Math.floor(min / 60), min % 60);

/**
 * As regras de um plano (o instante, a configuração e o estado já dados): quais tipos estão ligados, a hora de cada um
 * no dia, se o item toca naquele dia e a hora do PC e da leitura. O `planejar` e a tela de /ajustes
 * (`horaDeHojeDaRampa`) usam as mesmas, pra a tela nunca mostrar uma hora que não toca.
 */
function regras(agora: Date, cfg: ConfigLembretes, estado: EstadoLembretes, c: Catalogo, p: LembretesDoPerfil) {
  const hoje = dataLocal(agora);
  const noite = dataDaNoite(agora.getTime());
  const naFase = new Set<Id>(c.fases.find((f) => f.id === estado.faseAtual)?.itens ?? []);
  const porId = new Map(c.itens.map((i) => [i.id, i]));
  const noiteLivre = PERFIL.periodos.noiteLivre;
  const itemLuz = PERFIL.sono?.itemLuz;
  const rampa = PERFIL.metas.sonoRampa;

  const ligado = (t: TipoLembrete) => cfg.porTipo[t]?.ligado === true;
  /** O tipo toca nesse dia da semana (`diasPorTipo`; sem a chave, todo dia). */
  const noDiaDoTipo = (t: TipoLembrete, dow: number) => p.diasPorTipo?.[t]?.includes(dow) ?? true;

  /** A hora do tipo no dia da semana: a ajustada à mão vence; senão a do dia, senão a do padrão. */
  const hora = (t: TipoLembrete, dow: number): string | undefined => {
    const escolhida = cfg.porTipo[t]?.hora;
    if (escolhida && HHMM.test(escolhida)) return escolhida;
    const h = p.horaPorDia?.[t]?.[dow] ?? p.padrao.porTipo[t]?.hora;
    return h && HHMM.test(h) ? h : undefined;
  };

  const daNoite = (item: ItemRotina) => item.periodo === noiteLivre;

  /** O item do tipo, se ele toca nesse dia (da noite, nessa noite). */
  const itemQueToca = (t: TipoLembrete, dia: Date): ItemRotina | undefined => {
    const id = p.itens[t];
    const item = id === undefined ? undefined : porId.get(id);
    if (!item || !naFase.has(item.id) || !item.dias.includes(dia.getDay()) || !noDiaDoTipo(t, dia.getDay())) return undefined;
    const iso = dataLocal(dia);
    if (daNoite(item)) {
      const feita = estado.feitosNaNoite.has(item.id) || (itemLuz !== undefined && estado.feitosNaNoite.has(itemLuz));
      return iso === noite && feita ? undefined : item;
    }
    return iso === hoje && estado.feitosHoje.has(item.id) && !TIPOS_RECORRENTES.includes(t) ? undefined : item;
  };

  /** Item da noite com hora de madrugada toca no dia seguinte do calendário. */
  const quandoDoItem = (item: ItemRotina, dia: Date, min: number) =>
    naHora(dia, daNoite(item) && min < MEIO_DIA_MIN ? min + DIA_MIN : min);

  /**
   * PC e leitura no dia: pela rampa (a mesma conta da tela) ou, sem rampa no perfil, pela hora configurada. Só vem
   * o que toca (ligado e com item que toca nesse dia); a leitura anda LER_DEPOIS_DO_PC_MIN quando o PC toca no mesmo
   * minuto.
   */
  const pcELeitura = (dia: Date) => {
    const iso = dataLocal(dia);
    const dow = dia.getDay();
    const sit = rampa ? situacaoDaRampa(rampa, estado.rampa.inicio, iso, estado.rampa.noites) : undefined;
    const horaPc = sit ? sit.pc : hora("pc", dow);
    const horaLer = sit ? sit.pc : hora("ler", dow);
    const pcMin = horaPc === undefined ? undefined : minutosDoDia(horaPc);
    const pcItem = ligado("pc") ? itemQueToca("pc", dia) : undefined;
    let lerMin = horaLer === undefined ? undefined : minutosDoDia(horaLer);
    if (pcItem && lerMin !== undefined && lerMin === pcMin) lerMin += LER_DEPOIS_DO_PC_MIN;
    const lerItem = ligado("ler") ? itemQueToca("ler", dia) : undefined;
    return {
      sit,
      pc: pcItem && pcMin !== undefined ? { item: pcItem, min: pcMin } : undefined,
      ler: lerItem && lerMin !== undefined ? { item: lerItem, min: lerMin } : undefined,
    };
  };

  return { ligado, noDiaDoTipo, hora, itemQueToca, quandoDoItem, pcELeitura };
}

/**
 * A hora em que o PC e a leitura tocam na noite de `agora` (a data de `hojeDaNoite`), pelas mesmas regras do
 * `planejar`: `null` quando o tipo não toca nessa noite (desligado, fora dos dias do item, já feito ou sem item).
 * Só pra o que segue a rampa do sono; perfil sem rampa devolve `null` nos dois.
 */
export function horaDeHojeDaRampa(
  agora: Date,
  cfg: ConfigLembretes,
  estado: EstadoLembretes,
  c: Catalogo,
  p: LembretesDoPerfil | undefined = PERFIL.lembretes,
): { pc: string | null; ler: string | null } {
  if (!p || !cfg.geral || !PERFIL.metas.sonoRampa) return { pc: null, ler: null };
  const noite = dataDaNoite(agora.getTime());
  const dia = new Date(Number(noite.slice(0, 4)), Number(noite.slice(5, 7)) - 1, Number(noite.slice(8, 10)));
  const { pc, ler } = regras(agora, cfg, estado, c, p).pcELeitura(dia);
  return { pc: pc ? hhmm(pc.min) : null, ler: ler ? hhmm(ler.min) : null };
}

export function planejar(
  agora: Date,
  cfg: ConfigLembretes,
  estado: EstadoLembretes,
  c: Catalogo,
  p: LembretesDoPerfil | undefined = PERFIL.lembretes,
): Lembrete[] {
  if (!p || !cfg.geral) return [];
  const { ligado, noDiaDoTipo, hora, itemQueToca, quandoDoItem, pcELeitura } = regras(agora, cfg, estado, c, p);
  const hoje = dataLocal(agora);
  const saida: Lembrete[] = [];

  const add = (tipo: TipoLembrete, dia: Date, seq: number, quando: Date, titulo: string, corpo: string, rota: string) => {
    if (seq <= SEQ_MAX) saida.push({ id: idLembrete(tipo, dia, seq), quando, titulo, corpo, rota, dia: dataLocal(dia) });
  };

  const corpoDaPausa = (iso: string, min: number, passo: number): string => {
    const pos = PERFIL.posicoes;
    if (!pos || pos.ordem.length === 0) return TEXTOS_LEMBRETE.pausa.semPosicao;
    const { agora: id } = posicaoDaVez({ ...pos, intervaloMin: passo }, iso, hhmm(min));
    const titulo = c.instrucoes[id]?.titulo;
    return titulo ? TEXTOS_LEMBRETE.pausa.corpo(titulo) : TEXTOS_LEMBRETE.pausa.semPosicao;
  };

  // Um dia antes de hoje: o item da noite de ontem pode tocar de madrugada.
  for (let i = -1; i <= JANELA_DIAS; i++) {
    const dia = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + i);
    const dow = dia.getDay();
    const iso = dataLocal(dia);

    // Hora fixa: o item da manhã e o lanche antes do treino.
    for (const t of ["manha", "lanchar"] as const) {
      const item = ligado(t) ? itemQueToca(t, dia) : undefined;
      const h = hora(t, dow);
      if (item && h) add(t, dia, 0, quandoDoItem(item, dia, minutosDoDia(h)), item.nome, item.resumo, rotaDoItem(item));
    }

    // Na janela do expediente, a cada intervalo: a pausa (com a posição da vez) e a água. Com `beberNaPausa`, no dia
    // em que a pausa toca, a água vai no texto dela e não toca separada.
    const inicio = minutosDoDia(p.pausa.inicio);
    const fim = minutosDoDia(p.pausa.fimPorDia?.[dow] ?? p.pausa.fim);
    const itemPausa = ligado("pausa") ? itemQueToca("pausa", dia) : undefined;
    const itemAgua = ligado("beber") ? itemQueToca("beber", dia) : undefined;
    const passoPausa = intervaloDoTipo(cfg, "pausa", p);
    const aguaNaPausa = p.beberNaPausa === true && itemPausa !== undefined && itemAgua !== undefined && inicio + passoPausa < fim;
    for (const t of ["pausa", "beber"] as const) {
      const item = t === "pausa" ? itemPausa : itemAgua;
      if (!item || (t === "beber" && aguaNaPausa)) continue;
      const passo = intervaloDoTipo(cfg, t, p);
      let seq = 0;
      for (let m = inicio + passo; m < fim; m += passo) {
        const daPausa = () => {
          const corpo = corpoDaPausa(iso, m, passo);
          return aguaNaPausa ? TEXTOS_LEMBRETE.pausa.comAgua(corpo) : corpo;
        };
        const titulo = t === "pausa" ? TEXTOS_LEMBRETE.pausa.titulo : item.nome;
        const corpo = t === "pausa" ? daPausa() : item.resumo;
        add(t, dia, seq++, naHora(dia, m), titulo, corpo, rotaDoItem(item));
      }
    }

    // O treino do dia da fase atual.
    if (ligado("treino") && noDiaDoTipo("treino", dow)) {
      const treino = c.treinos.find((t) => t.fase === estado.faseAtual && t.diaSemana === dow);
      const doItem = treino && itemDoTreino(c, treino.id);
      const feito = iso === hoje && (estado.treinouHoje || (doItem !== undefined && estado.feitosHoje.has(doItem.id)));
      const h = hora("treino", dow);
      if (treino && !feito && h) add("treino", dia, 0, naHora(dia, minutosDoDia(h)), TEXTOS_LEMBRETE.treino.titulo, treino.nome, `/treino/${treino.id}`);
    }

    // PC e leitura: pela rampa (a mesma conta da tela) ou, sem rampa no perfil, pela hora configurada.
    const { sit, pc, ler } = pcELeitura(dia);
    if (pc) add("pc", dia, 0, quandoDoItem(pc.item, dia, pc.min), pc.item.nome, sit ? TEXTOS_LEMBRETE.pc.corpo(sit.deitar) : pc.item.resumo, rotaDoItem(pc.item));
    if (ler) add("ler", dia, 0, quandoDoItem(ler.item, dia, ler.min), ler.item.nome, sit ? TEXTOS_LEMBRETE.ler.corpo(sit.deitar) : ler.item.resumo, rotaDoItem(ler.item));

    // Medir: no dia da próxima medição e nos seguintes, até medir.
    const hMedir = hora("medir", dow);
    if (ligado("medir") && noDiaDoTipo("medir", dow) && hMedir && estado.proximoMedir && iso >= estado.proximoMedir.data) {
      add("medir", dia, 0, naHora(dia, minutosDoDia(hMedir)), TEXTOS_LEMBRETE.medir.titulo[estado.proximoMedir.tipo], TEXTOS_LEMBRETE.medir.corpo, "/medir");
    }
  }

  const limite = agora.getTime() + JANELA_DIAS * 86_400_000;
  return saida
    .filter((l) => l.quando.getTime() > agora.getTime() && l.quando.getTime() <= limite)
    .sort((a, b) => a.quando.getTime() - b.quando.getTime() || a.id - b.id);
}
