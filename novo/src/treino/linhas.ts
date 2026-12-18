// Monta as linhas da sessão a partir do treino, da academia, das escolhas e do rascunho. Puro.
import type { Academia, Catalogo, Exercicio, Id, PrescricaoExercicio, Treino } from "../catalogo/tipos";
import { formatarTempo } from "../rotina/contagem";
import { formatarKg, lerKg, lerReps } from "./numeros";
import type { Serie } from "./tipos";

type Carga = { kg: number; reps: number };

export interface Linha {
  ordem: number;
  prescricao: Id; // o `exercicio` da prescrição (chave da linha no banco, com a ordem)
  exercicio: Exercicio; // feita: o que foi feito; pendente: o escolhido do bloco
  ultima: Carga | null;
  kgTexto: string;
  repsTexto: string;
  feito: boolean;
  lado?: "direito" | "esquerdo";
  parciais: boolean;
}

export interface Bloco {
  prescricao: PrescricaoExercicio;
  exercicio: Exercicio; // o escolhido agora (vale pras linhas pendentes)
  opcoes: Exercicio[]; // preferida + alternativas que existem na academia
  linhas: Linha[];
}

function opcoesDa(p: PrescricaoExercicio, c: Catalogo, academia: Academia): Exercicio[] {
  const out: Exercicio[] = [];
  for (const id of [p.exercicio, ...p.alternativas]) {
    const e = c.exercicios.find((x) => x.id === id);
    if (e && (!e.academias || e.academias.includes(academia)) && !out.includes(e)) out.push(e);
  }
  return out;
}

/** Escolhido válido e disponível → ele; senão o 1º de [preferida, ...alternativas] que existe na academia. */
export function exercicioDaPrescricao(p: PrescricaoExercicio, c: Catalogo, academia: Academia, escolhido?: Id): Exercicio {
  const opcoes = opcoesDa(p, c, academia);
  return opcoes.find((e) => e.id === escolhido) ?? opcoes[0];
}

export function montarBlocos(
  treino: Treino, c: Catalogo, academia: Academia, variantes: Record<Id, Id>,
  rascunho: Serie[], ultimas: Record<Id, Carga[] | null>,
): Bloco[] {
  return treino.exercicios.map((p) => {
    const opcoes = opcoesDa(p, c, academia);
    const escolhido = exercicioDaPrescricao(p, c, academia, variantes[p.exercicio]);
    const doBloco = rascunho.filter((s) => s.prescricao === p.exercicio);
    const vistos: Record<Id, number> = {}; // k-ésima linha de cada exercício → ultimas[X][k]
    const linhas: Linha[] = Array.from({ length: p.series }, (_, ordem) => {
      const s = doBloco.find((x) => x.ordem === ordem);
      const feito = s?.feitoEm !== undefined;
      const exercicio = (feito && c.exercicios.find((e) => e.id === s!.exercicio)) || escolhido;
      const k = vistos[exercicio.id] ?? 0;
      vistos[exercicio.id] = k + 1;
      return {
        ordem,
        prescricao: p.exercicio,
        exercicio,
        ultima: ultimas[exercicio.id]?.[k] ?? null,
        kgTexto: s?.kg != null ? formatarKg(s.kg) : "",
        repsTexto: s?.reps != null ? String(s.reps) : "",
        feito,
        ...(p.ladoExtra ? { lado: p.ladoExtra } : {}),
        // Parciais valem pro exercício da linha (o feito ou o escolhido), não só pra prescrição.
        parciais: !!p.parciaisNaUltima && !exercicio.semParciais && ordem === p.series - 1,
      };
    });
    return { prescricao: p, exercicio: escolhido, opcoes, linhas };
  });
}

/**
 * O que gravar ao marcar a linha. Campo vazio assume a última vez; kg vazio sem última vez vira 0
 * (peso do corpo). Reps vazio sem última vez, ou texto inválido, não marca.
 */
export function valoresAoMarcar(l: Linha): Carga | { falta: "reps" | "kg-invalido" | "reps-invalido" } {
  const kg = lerKg(l.kgTexto);
  if (kg === "invalido") return { falta: "kg-invalido" };
  const reps = lerReps(l.repsTexto);
  if (reps === "invalido") return { falta: "reps-invalido" };
  if (reps === "vazio" && !l.ultima) return { falta: "reps" };
  return {
    kg: kg === "vazio" ? (l.ultima?.kg ?? 0) : kg,
    reps: reps === "vazio" ? l.ultima!.reps : reps,
  };
}

/** "3 séries de 8–12 · descanso 1:30", com "· só lado direito" quando há lado extra. */
export function prescricaoEmTexto(p: PrescricaoExercicio): string {
  const reps = p.repsMin === p.repsMax ? String(p.repsMin) : `${p.repsMin}–${p.repsMax}`;
  const partes = [`${p.series} ${p.series === 1 ? "série" : "séries"} de ${reps}`, `descanso ${formatarTempo(p.descansoS * 1000)}`];
  if (p.ladoExtra) partes.push(`só lado ${p.ladoExtra}`);
  return partes.join(" · ");
}
