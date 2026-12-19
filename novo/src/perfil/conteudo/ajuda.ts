import type { Criterio, Nivel, RegraCalculada } from "@/catalogo/tipos";

/** Número no formato pt-BR (vírgula decimal). */
export const num = (x: number): string => String(Number(x.toFixed(2))).replace(".", ",");

export const decl = (id: string, descricao: string): Criterio => ({ id, descricao, tipo: "declarado" });
export const calc = (id: string, descricao: string, regra: RegraCalculada): Criterio => ({ id, descricao, tipo: "calculado", regra });

export const diasFeitos = (id: string, item: string, h: { dias: number; janelaDias: number }): Criterio =>
  calc(id, `${h.dias} de ${h.janelaDias} dias feitos`, { tipo: "dias-feitos", item, dias: h.dias, janelaDias: h.janelaDias });

export const medidaMax = (id: string, medida: "cinturaFina" | "peso" | "ombro", valor: number): Criterio => {
  const rotulo = medida === "cinturaFina" ? "Cintura fina" : medida === "peso" ? "Peso" : "Ombro";
  return calc(id, `${rotulo} até ${num(valor)} ${medida === "peso" ? "kg" : "cm"}`, { tipo: "medida-max", medida, valor });
};

export const treinosSemana = (id: string, minimo: number, semanasSeguidas: number): Criterio =>
  calc(id, `${semanasSeguidas} semanas seguidas com ${minimo} treinos`, { tipo: "treinos-semana", minimo, semanasSeguidas });

/** Só os treinos dados contam; `qual` completa o texto ("de baixo"). */
export const treinosSemanaDe = (id: string, minimo: number, semanasSeguidas: number, treinos: string[], qual: string): Criterio =>
  calc(id, `${semanasSeguidas} semanas seguidas com ${minimo} treinos ${qual}`, { tipo: "treinos-semana", minimo, semanasSeguidas, treinos });

const NOMES = ["Base", "Rotina", "Firme", "Pleno"];

/** Nível 1 é sempre "Partida", sem critério; o resto vem de `criterios` (N2, N3…). */
export function niveis(criterios: Criterio[][], nomes: string[] = NOMES): Nivel[] {
  return [
    { numero: 1, nome: "Partida", criterios: [] },
    ...criterios.map((c, i) => ({ numero: i + 2, nome: nomes[i] ?? `Nv ${i + 2}`, criterios: c })),
  ];
}
