// Estado da sessão de treino: rascunho, última vez, academia e variantes, com as ações da tela.
// A sessão no banco só nasce na primeira edição ou check. Toda gravação é imediata (sem debounce).
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { PERFIL } from "@perfil";
import { CATALOGO } from "../catalogo";
import { itemDoTreino } from "../catalogo/consultas";
import type { Academia, Id, ItemRotina, Treino } from "../catalogo/tipos";
import { lerVariantes, salvarAcademia, salvarVariante, useAcademia, useVariantes } from "../dados/academia";
import { lerMarcadas, useMarcacoesOtimistas } from "../dados/marcacoes";
import {
  concluirSessao,
  criarSessao,
  descartarSessao,
  gravarSerie,
  rascunhoDoTreino,
  reabrirSessao,
  trocarVarianteNaSessao,
  ultimaVez,
} from "../dados/sessoes";
import { pausarContagem, retomarContagem } from "../rotina/contagem";
import { agoraMs, hojeISO } from "../rotina/data";
import { gestoFechaPeriodo } from "../rotina/do-dia";
import { rotuloPeriodo } from "../rotina/fim-de-semana";
import { useDia } from "../rotina/useDia";
import { useFestaPeriodo } from "../rotina/useFestaPeriodo";
import { useHoje } from "../rotina/useHoje";
import { useDesfazer } from "../ui/Desfazer";
import { AVISO_FALHA_AO_SALVAR } from "../ui/texto";
import { iniciarDescanso, type Descanso } from "./descanso";
import { exercicioDaPrescricao, montarBlocos, valoresAoMarcar, type Bloco, type Linha } from "./linhas";
import { lerKg, lerReps } from "./numeros";
import { resumir, type Resumo } from "./resumo";
import type { Serie, Sessao } from "./tipos";

export type Campo = "kg" | "reps";
type Carga = { kg: number; reps: number };

/** O aviso da linha que não marcou: qual campo focar e o texto. `seq` refoca a cada tentativa. */
export interface ErroLinha {
  prescricao: Id;
  ordem: number;
  campo: Campo;
  texto: string;
  seq: number;
}

export const AVISO_NENHUMA_SERIE = "Nenhuma série marcada. Marque ao menos uma ou descarte o treino.";

const TEXTO_FALTA: Record<"reps" | "kg-invalido" | "reps-invalido", { campo: Campo; texto: string }> = {
  reps: { campo: "reps", texto: "Digite as repetições" },
  "kg-invalido": { campo: "kg", texto: "Peso inválido" },
  "reps-invalido": { campo: "reps", texto: "Repetições inválidas" },
};

const chave = (prescricao: Id, ordem: number) => `${prescricao}|${ordem}`;
const nomeDe = (id: Id) => CATALOGO.exercicios.find((e) => e.id === id)?.nome ?? id;

/** Todos os exercícios que o treino pode usar (preferidas e alternativas, de qualquer academia). */
function exerciciosDoTreino(t: Treino | undefined): Id[] {
  return t ? [...new Set(t.exercicios.flatMap((p) => [p.exercicio, ...p.alternativas]))] : [];
}

export interface EstadoSessao {
  treino: Treino | undefined;
  item: ItemRotina | undefined;
  academia: Academia | undefined;
  /** `undefined` enquanto carrega. */
  blocos: Bloco[] | undefined;
  /** O rascunho é de outro dia e ela ainda não escolheu "Continuar" ou "Descartar e começar de novo". */
  rascunhoDeOutroDia: string | null;
  continuar(): void;
  descartarEComecar(): Promise<void>;
  trocarAcademia(a: Academia): Promise<void>;
  trocarVariante(prescricao: Id, exercicio: Id): Promise<void>;
  editar(prescricao: Id, ordem: number, campo: Campo, texto: string): void;
  soltarCampo(prescricao: Id, ordem: number, campo: Campo): void;
  marcarSerie(prescricao: Id, ordem: number): Promise<void>;
  desmarcarSerie(prescricao: Id, ordem: number, comDesfazer?: boolean): Promise<void>;
  erro: ErroLinha | null;
  descanso: Descanso | null;
  pausarDescanso(): void;
  retomarDescanso(): void;
  fecharDescanso(): void;
  /** Sem `forcar`, pede confirmação quando faltam séries (`faltam`). */
  terminar(forcar?: boolean): Promise<void>;
  faltam: number | null;
  cancelarTerminar(): void;
  concluindo: boolean;
  descartar(): Promise<void>;
  resumo: Resumo | null;
  /** A comemoração curta do período (fechou a tarde ao concluir), pra tela renderizar. */
  festa: ReactNode;
}

export function useSessao(treinoId: Id): EstadoSessao {
  const treino = CATALOGO.treinos.find((t) => t.id === treinoId);
  const item = itemDoTreino(CATALOGO, treinoId);
  const hoje = useHoje();
  const dia = useDia(hoje);
  const { avisar } = useDesfazer();
  const { comemorar, tirar, festa } = useFestaPeriodo();

  const academiaLida = useAcademia();
  const variantesLidas = useVariantes(academiaLida);
  // Academia e variantes andam juntas: ao trocar de academia, a tela segue com o par anterior até as
  // escolhas da nova chegarem (sem a lista sumir e voltar, sem fechar a folha aberta).
  const par = useRef<{ academia: Academia; variantes: Record<Id, Id> } | null>(null);
  if (academiaLida !== undefined && variantesLidas !== undefined && (par.current?.academia !== academiaLida || par.current.variantes !== variantesLidas)) {
    par.current = { academia: academiaLida, variantes: variantesLidas };
  }
  const academia = par.current?.academia;
  const variantes = par.current?.variantes;
  const lido = useLiveQuery(async () => ({ treinoId, r: await rascunhoDoTreino(treinoId) }), [treinoId]);
  const lidoAgora = lido && lido.treinoId === treinoId ? lido.r : undefined;
  // O liveQuery chega um instante depois da gravação: a sessão descartada some na hora (nada grava
  // nela de novo) e a reaberta pelo Desfazer conta como carregando até aparecer (sem piscar vazia).
  const [descartada, setDescartada] = useState<number | null>(null);
  const [reabrindo, setReabrindo] = useState<{ id: number; data: string } | null>(null);
  const rascunho =
    lidoAgora === undefined
      ? undefined
      : lidoAgora && lidoAgora.sessao.id === descartada
        ? null
        : reabrindo && lidoAgora?.sessao.id !== reabrindo.id
          ? undefined
          : lidoAgora;
  useEffect(() => {
    if (reabrindo && lidoAgora?.sessao.id === reabrindo.id) setReabrindo(null);
  }, [reabrindo, lidoAgora]);
  const ids = useMemo(() => exerciciosDoTreino(treino), [treino]);
  const ultimasLidas = useLiveQuery(async () => {
    const out: Record<Id, Carga[] | null> = {};
    for (const id of ids) out[id] = await ultimaVez(id);
    return { treinoId, out };
  }, [ids, treinoId]);
  const ultimas = ultimasLidas && ultimasLidas.treinoId === treinoId ? ultimasLidas.out : undefined;

  // Texto digitado por linha (o campo mostra isso, mesmo "42," que ainda não é número): só o válido grava.
  const [textos, setTextos] = useState<Record<string, Partial<Record<Campo, string>>>>({});
  const [erro, setErro] = useState<ErroLinha | null>(null);
  const [descanso, setDescanso] = useState<Descanso | null>(null);
  const [faltam, setFaltam] = useState<number | null>(null);
  const [concluindo, setConcluindo] = useState(false);
  const [resumo, setResumo] = useState<(Resumo & { data: string }) | null>(null);
  const [decidido, setDecidido] = useState(false);
  const seqErro = useRef(0);
  const travaTerminar = useRef(false);

  // Uma única promessa de criação: duas edições rápidas antes da sessão existir criam UMA sessão.
  const criando = useRef<Promise<number> | null>(null);
  const rascunhoAtual = useRef(rascunho);
  rascunhoAtual.current = rascunho;
  const academiaAtual = useRef(academia);
  academiaAtual.current = academia;

  // A data em que a sessão vale: a do rascunho (ou do treino concluído) — senão, hoje.
  const dataSessao = resumo?.data ?? reabrindo?.data ?? rascunho?.sessao.data ?? hoje;
  const { marcadas, alternar } = useMarcacoesOtimistas(dataSessao);

  // Rascunho de hoje (ou criado nesta tela) não pergunta nada; o de outro dia pergunta uma vez.
  useEffect(() => {
    if (!decidido && rascunho !== undefined && (rascunho === null || rascunho.sessao.data === hoje)) setDecidido(true);
  }, [decidido, rascunho, hoje]);

  const garantirSessao = useCallback(async (): Promise<number> => {
    const r = rascunhoAtual.current;
    if (r?.sessao.id !== undefined) return r.sessao.id;
    if (!criando.current) {
      setDecidido(true);
      criando.current = criarSessao(treinoId, hojeISO(), academiaAtual.current ?? PERFIL.academias.padrao, agoraMs());
      criando.current.catch(() => {
        criando.current = null;
      });
    }
    return criando.current;
  }, [treinoId]);

  const sessaoExistente = useCallback(async (): Promise<number | null> => {
    const r = rascunhoAtual.current;
    if (r?.sessao.id !== undefined) return r.sessao.id;
    return criando.current ? criando.current.catch(() => null) : null;
  }, []);

  const blocosBase = useMemo(() => {
    if (!treino || academia === undefined || variantes === undefined || rascunho === undefined || ultimas === undefined) return undefined;
    return montarBlocos(treino, CATALOGO, academia, variantes, rascunho?.series ?? [], ultimas);
  }, [treino, academia, variantes, rascunho, ultimas]);

  const blocos = useMemo(
    () =>
      blocosBase?.map((b) => ({
        ...b,
        linhas: b.linhas.map((l) => {
          const t = textos[chave(l.prescricao, l.ordem)];
          return t ? { ...l, kgTexto: t.kg ?? l.kgTexto, repsTexto: t.reps ?? l.repsTexto } : l;
        }),
      })),
    [blocosBase, textos],
  );
  const blocosAtuais = useRef(blocos);
  blocosAtuais.current = blocos;

  const acharLinha = (prescricao: Id, ordem: number): { bloco: Bloco; linha: Linha } | null => {
    const bloco = blocosAtuais.current?.find((b) => b.prescricao.exercicio === prescricao);
    const linha = bloco?.linhas.find((l) => l.ordem === ordem);
    return bloco && linha ? { bloco, linha } : null;
  };

  const esquecerTextos = useCallback((filtro: (k: string) => boolean) => {
    setTextos((t) => {
      const fora = Object.keys(t).filter(filtro);
      if (fora.length === 0) return t;
      const n = { ...t };
      for (const k of fora) delete n[k];
      return n;
    });
  }, []);
  const esquecerPendentes = (prescricao: Id) => {
    const b = blocosAtuais.current?.find((x) => x.prescricao.exercicio === prescricao);
    const pendentes = new Set(b?.linhas.filter((l) => !l.feito).map((l) => chave(prescricao, l.ordem)) ?? []);
    esquecerTextos((k) => pendentes.has(k));
  };

  const falhou = useCallback(() => avisar(AVISO_FALHA_AO_SALVAR), [avisar]);

  function editar(prescricao: Id, ordem: number, campo: Campo, texto: string) {
    const k = chave(prescricao, ordem);
    setTextos((t) => ({ ...t, [k]: { ...t[k], [campo]: texto } }));
    setErro((e) => (e && e.prescricao === prescricao && e.ordem === ordem ? null : e));
    const lido = campo === "kg" ? lerKg(texto) : lerReps(texto);
    if (lido === "invalido") return;
    const valor = lido === "vazio" ? null : lido;
    const achado = acharLinha(prescricao, ordem);
    if (!achado) return;
    // Série feita nunca fica sem número: apagar o campo não grava (ao sair do campo, volta o valor gravado).
    if (valor === null && achado.linha.feito) return;
    const exercicio = achado.linha.exercicio.id;
    void (async () => {
      const id = valor === null ? await sessaoExistente() : await garantirSessao();
      if (id === null) return;
      await gravarSerie(id, prescricao, ordem, exercicio, { [campo]: valor });
    })().catch(falhou);
  }

  /** Ao sair do campo de uma série feita: texto vazio ou inválido some e volta o número gravado. */
  function soltarCampo(prescricao: Id, ordem: number, campo: Campo) {
    const achado = acharLinha(prescricao, ordem);
    if (!achado?.linha.feito) return;
    const texto = campo === "kg" ? achado.linha.kgTexto : achado.linha.repsTexto;
    const lido = campo === "kg" ? lerKg(texto) : lerReps(texto);
    if (lido !== "vazio" && lido !== "invalido") return;
    const k = chave(prescricao, ordem);
    setTextos((t) => {
      if (t[k]?.[campo] === undefined) return t;
      const resto = { ...t[k] };
      delete resto[campo];
      return { ...t, [k]: resto };
    });
  }

  async function marcarSerie(prescricao: Id, ordem: number) {
    const achado = acharLinha(prescricao, ordem);
    if (!achado) return;
    const { bloco, linha } = achado;
    const v = valoresAoMarcar(linha);
    if ("falta" in v) {
      setErro({ prescricao, ordem, ...TEXTO_FALTA[v.falta], seq: ++seqErro.current });
      return;
    }
    setErro(null);
    const agora = agoraMs();
    try {
      const id = await garantirSessao();
      await gravarSerie(id, prescricao, ordem, linha.exercicio.id, { kg: v.kg, reps: v.reps, feitoEm: agora });
    } catch {
      falhou();
      return;
    }
    esquecerTextos((k) => k === chave(prescricao, ordem));
    setDescanso(iniciarDescanso(agora, bloco.prescricao.descansoS, { prescricao, ordem }));
    avisar(`Série ${ordem + 1} de ${linha.exercicio.nome}: feita`, () => void desmarcarSerie(prescricao, ordem, false));
  }

  /** `comDesfazer`: o toast "desmarcada" devolve a linha como estava (o Desfazer do marcar passa `false`). */
  async function desmarcarSerie(prescricao: Id, ordem: number, comDesfazer = true) {
    // Desmarcar a linha que começou o descanso cancela o descanso; outra linha não mexe nele.
    setDescanso((d) => (d && d.origem.prescricao === prescricao && d.origem.ordem === ordem ? null : d));
    const achado = acharLinha(prescricao, ordem);
    const id = await sessaoExistente();
    if (!achado || id === null) return;
    const { bloco, linha } = achado;
    // Volta a ser pendente: fica no exercício atual do bloco; o kg/reps de outra variante não vale.
    const outra = linha.exercicio.id !== bloco.exercicio.id;
    const antes = rascunhoAtual.current?.series.find((x) => x.prescricao === prescricao && x.ordem === ordem);
    try {
      await gravarSerie(id, prescricao, ordem, bloco.exercicio.id, outra ? { feitoEm: undefined, kg: null, reps: null } : { feitoEm: undefined });
    } catch {
      falhou();
      return;
    }
    esquecerTextos((k) => k === chave(prescricao, ordem));
    if (!comDesfazer || antes?.feitoEm === undefined) return;
    // Desmarcar também é marcação: o Desfazer devolve exercício, kg, reps e a hora em que foi feita.
    avisar(`Série ${ordem + 1} de ${linha.exercicio.nome}: desmarcada`, () => {
      esquecerTextos((k) => k === chave(prescricao, ordem));
      void gravarSerie(id, prescricao, ordem, antes.exercicio, { kg: antes.kg, reps: antes.reps, feitoEm: antes.feitoEm }).catch(falhou);
    });
  }

  /** Move as pendentes da prescrição pro exercício `novo`; devolve as linhas como estavam (pro Desfazer). */
  async function moverPendentes(prescricao: Id, novo: Id): Promise<Serie[]> {
    const id = await sessaoExistente();
    esquecerPendentes(prescricao);
    return id === null ? [] : trocarVarianteNaSessao(id, prescricao, novo);
  }

  async function regravar(linhas: Serie[]) {
    for (const s of linhas) await gravarSerie(s.sessaoId, s.prescricao, s.ordem, s.exercicio, { kg: s.kg, reps: s.reps });
  }

  async function trocarVariante(prescricao: Id, escolhido: Id) {
    const a = academiaAtual.current;
    const bloco = blocosAtuais.current?.find((b) => b.prescricao.exercicio === prescricao);
    if (a === undefined || !bloco || bloco.exercicio.id === escolhido) return;
    const anterior = bloco.exercicio.id;
    try {
      const devolvidas = await moverPendentes(prescricao, escolhido);
      await salvarVariante(a, prescricao, escolhido);
      avisar(`Trocado por ${nomeDe(escolhido)}`, () => {
        void (async () => {
          esquecerPendentes(prescricao);
          // Toda pendente volta pra variante anterior (inclusive linha que nasceu depois da troca,
          // com kg da outra variante: sai limpa); depois as devolvidas voltam com o que tinham.
          const id = await sessaoExistente();
          if (id !== null) await trocarVarianteNaSessao(id, prescricao, anterior);
          await regravar(devolvidas);
          await salvarVariante(a, prescricao, anterior);
        })().catch(falhou);
      });
    } catch {
      falhou();
    }
  }

  async function trocarAcademia(nova: Academia) {
    if (!treino || nova === academiaAtual.current) return;
    try {
      // Reaplica as escolhas daquela academia às linhas pendentes; as feitas nunca mudam.
      const escolhas = await lerVariantes(nova);
      for (const p of treino.exercicios) {
        const agora = blocosAtuais.current?.find((b) => b.prescricao.exercicio === p.exercicio)?.exercicio.id;
        const depois = exercicioDaPrescricao(p, CATALOGO, nova, escolhas[p.exercicio]).id;
        if (agora !== depois) await moverPendentes(p.exercicio, depois);
      }
      await salvarAcademia(nova);
    } catch {
      falhou();
    }
  }

  const ultimasAtuais = useRef(ultimas);
  ultimasAtuais.current = ultimas;
  const diaAtual = useRef(dia);
  diaAtual.current = dia;
  const marcadasAtuais = useRef(marcadas);
  marcadasAtuais.current = marcadas;

  async function terminar(forcar = false) {
    if (!treino || travaTerminar.current) return;
    travaTerminar.current = true;
    try {
      // Lido agora do banco: o check de um instante atrás já conta.
      const r = await rascunhoDoTreino(treinoId);
      const feitas = r ? r.series.filter((s) => s.feitoEm !== undefined).length : 0;
      if (!r || feitas === 0) {
        avisar(AVISO_NENHUMA_SERIE);
        return;
      }
      const total = treino.exercicios.reduce((n, p) => n + p.series, 0);
      if (!forcar && feitas < total) {
        setFaltam(total - feitas);
        return;
      }
      // Daqui até gravar, o botão fica travado: o toque duplo conclui uma vez.
      setFaltam(null);
      setConcluindo(true);
      await concluir(r.sessao, r.series);
    } catch {
      falhou();
    } finally {
      travaTerminar.current = false;
      setConcluindo(false);
    }
  }

  async function concluir(sessao: Sessao, series: Serie[]) {
    const id = sessao.id!;
    const fim = agoraMs();
    const ok = await concluirSessao(id, fim).catch(() => false);
    if (!ok) {
      falhou();
      return;
    }
    const res = { ...resumir(treino!, CATALOGO, series, ultimasAtuais.current ?? {}, sessao.inicioEm, fim), data: sessao.data };
    setDescanso(null);
    setResumo(res);
    if (!item) {
      avisar("Treino concluído", () => void desfazerConclusao(id, sessao.data, false));
      return;
    }
    const d = diaAtual.current;
    // As marcações do dia ainda carregando: lê do banco agora, senão a festa e o "já marcado" erram.
    const m = marcadasAtuais.current ?? (await lerMarcadas(sessao.data).catch(() => undefined));
    // Já marcado (check da lista antes, ou outra sessão do mesmo treino hoje): não marca de novo,
    // não comemora de novo, e o Desfazer não pode apagar a marcação que já existia.
    if (m?.has(item.id)) {
      avisar("Treino concluído", () => void desfazerConclusao(id, sessao.data, false));
      return;
    }
    // Mesma regra do Início e do item aberto: só no dia de hoje, e o toque que fecha o período comemora.
    const fechou = sessao.data === hojeISO() && !!d && !!m && gestoFechaPeriodo(d.doDia[item.periodo], m, item.id);
    alternar(item.id, true, () => {
      // A marcação falhou: a sessão volta a ser rascunho, pra nada ficar pela metade.
      tirar(item.id);
      void voltarARascunho(id, sessao.data).then(falhou);
    });
    if (fechou) comemorar(item.id, `${rotuloPeriodo(item.periodo, sessao.data)} fechado`);
    avisar("Treino concluído", () => void desfazerConclusao(id, sessao.data, true));
  }

  /** Reabre a sessão e volta pra tela do treino quando o rascunho reaparecer. `false` se não deu. */
  async function voltarARascunho(id: number, data: string): Promise<boolean> {
    setReabrindo({ id, data });
    setResumo(null);
    try {
      await reabrirSessao(id);
      return true;
    } catch {
      setReabrindo(null);
      return false;
    }
  }

  /** `marcou`: esta conclusão marcou o item (só aí o Desfazer desmarca). */
  async function desfazerConclusao(id: number, data: string, marcou: boolean) {
    if (item && marcou) {
      tirar(item.id);
      alternar(item.id, false, falhou);
    }
    if (!(await voltarARascunho(id, data))) falhou();
  }

  async function descartar() {
    const id = await sessaoExistente();
    if (id !== null) {
      await descartarSessao(id);
      setDescartada(id);
    }
    criando.current = null;
    setTextos({});
    setDescanso(null);
    setErro(null);
  }

  async function descartarEComecar() {
    try {
      await descartar();
      setDecidido(true);
    } catch {
      falhou();
    }
  }

  return {
    treino,
    item,
    academia,
    blocos,
    rascunhoDeOutroDia: !decidido && rascunho ? rascunho.sessao.data : null,
    continuar: () => setDecidido(true),
    descartarEComecar,
    trocarAcademia,
    trocarVariante,
    editar,
    soltarCampo,
    marcarSerie,
    desmarcarSerie,
    erro,
    descanso,
    pausarDescanso: () => setDescanso((d) => d && pausarContagem(d, agoraMs())),
    retomarDescanso: () => setDescanso((d) => d && retomarContagem(d, agoraMs())),
    fecharDescanso: () => setDescanso(null),
    terminar,
    faltam,
    cancelarTerminar: () => setFaltam(null),
    concluindo,
    descartar,
    resumo,
    festa,
  };
}
